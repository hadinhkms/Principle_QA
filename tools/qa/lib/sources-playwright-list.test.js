'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { fetchPlaywrightListJson, resolvePlaywrightCli } = require('./sources-playwright-list');

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');

test('resolvePlaywrightCli finds @playwright/test CLI in playwright workspace', () => {
  const pwDir = path.join(REPO_ROOT, 'playwright');
  const cliPath = resolvePlaywrightCli(pwDir);
  assert.ok(fs.existsSync(cliPath), `Expected CLI to exist at ${cliPath}`);
  assert.match(cliPath, /cli\.js$/);
});

test('resolvePlaywrightCli throws clear error when @playwright/test is missing', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-missing-cli-'));
  try {
    assert.throws(
      () => resolvePlaywrightCli(tmpDir),
      (err) => err instanceof Error && err.message.includes('@playwright/test'),
    );
    const result = fetchPlaywrightListJson(tmpDir, { projectDir: '.' });
    assert.equal(result.json, null);
    assert.match(result.error, /@playwright\/test/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('fetchPlaywrightListJson runs without DEP0190 shell warning in stderr', () => {
  const script = [
    "const { fetchPlaywrightListJson } = require('./tools/qa/lib/sources-playwright-list');",
    'const res = fetchPlaywrightListJson(process.cwd());',
    "if (res.error) { console.error(res.error); process.exit(1); }",
    'console.log(JSON.stringify({ suites: Array.isArray(res.json?.suites) }));',
  ].join(' ');
  const res = spawnSync(process.execPath, ['-e', script], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  assert.equal(res.status, 0, res.stderr);
  assert.doesNotMatch(res.stderr, /DEP0190/);
  const parsed = JSON.parse(res.stdout.trim());
  assert.equal(parsed.suites, true);
});

test('fetchPlaywrightListJson parses inline listJson and rejects malformed JSON', () => {
  const ok = fetchPlaywrightListJson(REPO_ROOT, { listJson: '{"suites":[]}' });
  assert.equal(ok.error, null);
  assert.deepEqual(ok.json, { suites: [] });

  const bad = fetchPlaywrightListJson(REPO_ROOT, { listJson: '{invalid' });
  assert.equal(bad.json, null);
  assert.match(bad.error, /JSON/);
});
