import * as fs from 'node:fs';
import * as http from 'node:http';

const SENSITIVE_HEADERS = new Set(['authorization', 'cookie', 'set-cookie', 'x-api-key', 'proxy-authorization']);

export interface RecordedStandinRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  matched: boolean;
}

export interface StandinHandle {
  baseUrl: string;
  recordedRequests: () => RecordedStandinRequest[];
  unmatchedRequests: () => RecordedStandinRequest[];
  close: () => Promise<void>;
}

interface HarRouteEntry {
  method: string;
  pathWithQuery: string;
  pathname: string;
  status: number;
  headers: Record<string, string>;
  body: Buffer;
}

function redactHeaders(raw: Record<string, string | string[] | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const low = k.toLowerCase();
    if (SENSITIVE_HEADERS.has(low) || v === undefined) continue;
    out[low] = Array.isArray(v) ? v.join(', ') : v;
  }
  return out;
}

interface RawHarEntry {
  request?: { method?: string; url?: string };
  response?: {
    status?: number;
    headers?: Array<{ name?: string; value?: string }>;
    content?: { text?: string; encoding?: string; mimeType?: string };
  };
}

function parseHarEntries(harPath: string): HarRouteEntry[] {
  const rawText = fs.readFileSync(harPath, 'utf-8').replace(/^\uFEFF/, '');
  let parsed: { log?: { entries?: unknown } };
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`HAR_INVALID_JSON: ${err instanceof Error ? err.message : String(err)}`);
  }
  const entries = parsed?.log?.entries;
  if (!Array.isArray(entries)) {
    throw new Error('HAR_INVALID_SCHEMA: missing log.entries array');
  }
  return entries.map((e: RawHarEntry, idx) => {
    const method = String(e.request?.method ?? '').toUpperCase();
    const rawUrl = String(e.request?.url ?? '');
    if (!method || !rawUrl) {
      throw new Error(`HAR_INVALID_ENTRY[${idx}]: missing request.method or request.url`);
    }
    const u = new URL(rawUrl, 'http://127.0.0.1');
    const respHeaders: Record<string, string> = {};
    for (const h of e.response?.headers ?? []) {
      const name = String(h.name ?? '').toLowerCase();
      if (!name || name.startsWith(':') || SENSITIVE_HEADERS.has(name) || name === 'content-length') continue;
      respHeaders[name] = String(h.value ?? '');
    }
    if (!respHeaders['content-type'] && e.response?.content?.mimeType) {
      respHeaders['content-type'] = e.response.content.mimeType;
    }
    const text = e.response?.content?.text ?? '';
    const body =
      e.response?.content?.encoding === 'base64' ? Buffer.from(text, 'base64') : Buffer.from(text, 'utf-8');
    return {
      method,
      pathWithQuery: `${u.pathname}${u.search}`,
      pathname: u.pathname,
      status: Number(e.response?.status ?? 200),
      headers: respHeaders,
      body,
    };
  });
}

/**
 * Start a loopback-only (127.0.0.1:0) HAR replay server with secret redaction & request ledger (BR-02, AC-02).
 */
export async function startHarStandinServer(harPath: string): Promise<StandinHandle> {
  const routes = parseHarEntries(harPath);
  const recorded: RecordedStandinRequest[] = [];

  const server = http.createServer((req, res) => {
    const method = (req.method ?? 'GET').toUpperCase();
    const urlStr = req.url ?? '/';
    const parsedUrl = new URL(urlStr, 'http://127.0.0.1');
    const hit =
      routes.find((r) => r.method === method && r.pathWithQuery === `${parsedUrl.pathname}${parsedUrl.search}`) ??
      routes.find((r) => r.method === method && r.pathname === parsedUrl.pathname);

    recorded.push({
      method,
      url: urlStr,
      headers: redactHeaders(req.headers),
      matched: Boolean(hit),
    });

    if (!hit) {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'HAR_STANDIN_UNMATCHED', method, url: urlStr }));
      return;
    }
    res.writeHead(hit.status, hit.headers);
    res.end(hit.body);
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('HAR_STANDIN_BIND_ERROR: expected TCP server address');
  }
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    recordedRequests: () => recorded.slice(),
    unmatchedRequests: () => recorded.filter((r) => !r.matched),
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}
