import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { captureA11yScreenshotPair } from '../tests/support/a11y-screenshot-pair';
import { startHarStandinServer } from '../tests/support/har-standin-server';
import { captureInteractiveStates } from '../tests/support/ui-state-capture';

const FIXTURE_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Craft Patterns Fixture</title></head>
<body>
  <button id="open-dialog" type="button">Open Dialog</button>
  <button id="disabled-btn" type="button" disabled>Disabled Action</button>
  <div id="demo-dialog" role="dialog" aria-label="Demo Dialog" hidden>
    <p>Dialog Content</p>
    <button id="close-dialog" type="button">Close</button>
  </div>
  <script>
    const dlg = document.getElementById('demo-dialog');
    document.getElementById('open-dialog').addEventListener('click', () => { dlg.hidden = false; });
    document.getElementById('close-dialog').addEventListener('click', () => { dlg.hidden = true; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') dlg.hidden = true; });
  </script>
</body></html>`;

test.describe('Craft-Anything QA Patterns (HM-17)', { tag: '@a11y' }, () => {
  test('HM-17 - TC-01 - AC-01 captureA11yScreenshotPair outputs PNG + A11y JSON + focus check', async ({ page }) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-a11y-pair-'));
    try {
      await page.setContent(FIXTURE_HTML);
      await page.getByRole('button', { name: 'Open Dialog' }).focus();
      const result = await captureA11yScreenshotPair(page, { outDir: tmpDir, name: 'home-focus' });
      expect(fs.existsSync(result.screenshotPath)).toBe(true);
      expect(fs.existsSync(result.a11yTreePath)).toBe(true);
      expect(result.focusInViewport).toBe(true);
      expect(result.visibleInteractiveCount).toBeGreaterThanOrEqual(1);
      const doc = JSON.parse(fs.readFileSync(result.a11yTreePath, 'utf-8'));
      expect(doc.schemaVersion).toBe('a11y-pair/1');
      expect(doc.focus.hasFocus).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  test('HM-17 - TC-02 - AC-02 har-standin-server handles BOM, redacts secrets, rejects broken HAR, tracks 404', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-har-standin-'));
    const validHar = path.join(tmpDir, 'valid-bom.har');
    const brokenHar = path.join(tmpDir, 'broken.har');
    try {
      const harDoc = {
        log: {
          version: '1.2',
          entries: [
            {
              request: { method: 'GET', url: 'https://api.example.test/v1/items?page=1' },
              response: {
                status: 200,
                headers: [
                  { name: 'content-type', value: 'application/json' },
                  { name: 'set-cookie', value: 'session=SECRET_VAL' },
                ],
                content: { text: JSON.stringify({ items: ['alpha'] }), mimeType: 'application/json' },
              },
            },
          ],
        },
      };
      // Prefix with UTF-8 BOM (EDGE-01)
      fs.writeFileSync(validHar, `\uFEFF${JSON.stringify(harDoc)}`, 'utf-8');
      fs.writeFileSync(brokenHar, '{not-valid-json', 'utf-8');

      await expect(startHarStandinServer(brokenHar)).rejects.toThrow(/HAR_INVALID_JSON/);

      const standin = await startHarStandinServer(validHar);
      try {
        expect(standin.baseUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
        const okResp = await fetch(`${standin.baseUrl}/v1/items?page=1`, {
          headers: { Authorization: 'Bearer TOP_SECRET', Cookie: 'sid=123', 'X-Trace': 'ok' },
        });
        expect(okResp.status).toBe(200);
        expect(okResp.headers.get('set-cookie')).toBeNull();
        expect(await okResp.json()).toEqual({ items: ['alpha'] });

        const missResp = await fetch(`${standin.baseUrl}/v1/unknown`);
        expect(missResp.status).toBe(404);

        const logged = standin.recordedRequests();
        expect(logged).toHaveLength(2);
        expect(logged[0].headers.authorization).toBeUndefined();
        expect(logged[0].headers.cookie).toBeUndefined();
        expect(logged[0].headers['x-trace']).toBe('ok');
        expect(standin.unmatchedRequests()).toHaveLength(1);
      } finally {
        await standin.close();
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  test('HM-17 - TC-03 - AC-03 captureInteractiveStates captures open dialog and reports disabled trigger', async ({ page }) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-states-'));
    try {
      await page.setContent(FIXTURE_HTML);
      const states = await captureInteractiveStates(
        page,
        [
          {
            label: 'demo-dialog',
            triggerSelector: '#open-dialog',
            expectedOpenSelector: '#demo-dialog',
            closeKey: 'Escape',
          },
          {
            label: 'disabled-action',
            triggerSelector: '#disabled-btn',
          },
        ],
        tmpDir,
      );
      expect(states).toHaveLength(2);
      expect(states[0].status).toBe('captured');
      expect(states[0].pair && fs.existsSync(states[0].pair.screenshotPath)).toBe(true);
      expect(states[1].status).toBe('disabled');
      expect(states[1].reason).toContain('disabled');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  test('HM-17 - UAT-01 isolated UI and API flow via HAR stand-in with state and A11y pair evidence', async ({ page }) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-craft-uat-'));
    const harFile = path.join(tmpDir, 'uat.har');
    const uatHtml = FIXTURE_HTML.replace(
      '</body>',
      '<div id="api-status">loading</div><script>fetch("/v1/items?page=1").then((r) => r.json()).then((d) => { document.getElementById("api-status").textContent = d.items.join(","); });</script></body>',
    );
    const harDoc = {
      log: {
        version: '1.2',
        entries: [
          {
            request: { method: 'GET', url: 'http://127.0.0.1/app' },
            response: { status: 200, content: { text: uatHtml, mimeType: 'text/html; charset=utf-8' } },
          },
          {
            request: { method: 'GET', url: 'http://127.0.0.1/v1/items?page=1' },
            response: {
              status: 200,
              content: { text: JSON.stringify({ items: ['alpha', 'beta'] }), mimeType: 'application/json' },
            },
          },
        ],
      },
    };
    fs.writeFileSync(harFile, JSON.stringify(harDoc), 'utf-8');
    const standin = await startHarStandinServer(harFile);
    try {
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
      await page.goto(`${standin.baseUrl}/app`);
      await expect(page.locator('#api-status')).toHaveText('alpha,beta');
      await page.getByRole('button', { name: 'Open Dialog' }).focus();
      const homePair = await captureA11yScreenshotPair(page, { outDir: tmpDir, name: 'uat-home' });
      const states = await captureInteractiveStates(
        page,
        [
          { label: 'uat-dialog', triggerSelector: '#open-dialog', expectedOpenSelector: '#demo-dialog', closeKey: 'Escape' },
          { label: 'uat-disabled', triggerSelector: '#disabled-btn' },
        ],
        tmpDir,
      );
      expect(fs.existsSync(homePair.screenshotPath) && fs.existsSync(homePair.a11yTreePath)).toBe(true);
      expect(homePair.focusInViewport).toBe(true);
      expect(states.map((s) => s.status)).toEqual(['captured', 'disabled']);
      expect(standin.recordedRequests().map((r) => `${r.method} ${r.url}`)).toEqual([
        'GET /app',
        'GET /v1/items?page=1',
      ]);
      expect(standin.unmatchedRequests()).toHaveLength(0);
    } finally {
      await standin.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
