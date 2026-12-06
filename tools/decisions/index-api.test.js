'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ROOT, loadDecisions, runDecisions, main } = require('./index');

function withTempDecisions(content, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'decisions-api-'));
  try {
    if (content !== null) {
      const text = typeof content === 'string' ? content : JSON.stringify(content);
      fs.writeFileSync(path.join(dir, 'decisions.json'), text, 'utf8');
    }
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('importing tools/decisions/index exports ROOT, loadDecisions, runDecisions, main without exiting', () => {
  assert.equal(typeof ROOT, 'string');
  assert.equal(typeof loadDecisions, 'function');
  assert.equal(typeof runDecisions, 'function');
  assert.equal(typeof main, 'function');
});

test('loadDecisions loads valid repo decisions.json and rejects missing/corrupt files with exitCode 2', () => {
  const repoData = loadDecisions(ROOT);
  assert.ok(Array.isArray(repoData.decisions));
  assert.ok(repoData.decisions.length > 0);

  withTempDecisions(null, (dir) => {
    assert.throws(() => loadDecisions(dir), (err) => err.exitCode === 2 && /Không thấy/.test(err.message));
  });

  withTempDecisions('{bad-json', (dir) => {
    assert.throws(() => loadDecisions(dir), (err) => err.exitCode === 2 && /JSON hợp lệ/.test(err.message));
  });

  withTempDecisions({ decisions: [] }, (dir) => {
    assert.throws(() => loadDecisions(dir), (err) => err.exitCode === 2 && /rỗng/.test(err.message));
  });
});

test('runDecisions returns exitCode 0/1/2 in-process without calling process.exit', () => {
  const sample = {
    decisions: [
      {
        id: 'D-99',
        title: 'Test blocking decision',
        severity: 'blocking',
        blocks: 'Gate test',
        options: [{ id: 'a', label: 'Option A' }],
      },
    ],
  };

  withTempDecisions(sample, (dir) => {
    const logs = [];
    const errs = [];
    const okJson = runDecisions({ root: dir, argv: ['--json'], stdout: (s) => logs.push(s), stderr: (s) => errs.push(s) });
    assert.equal(okJson.exitCode, 0);
    assert.deepEqual(okJson.json.pending, ['D-99']);
    assert.equal(errs.length, 0);

    const strictFail = runDecisions({ root: dir, argv: ['--strict'], stdout: () => {}, stderr: () => {} });
    assert.equal(strictFail.exitCode, 1);

    const renderStrict = runDecisions({ root: dir, argv: ['render', '--strict'], stdout: () => {}, stderr: () => {} });
    assert.equal(renderStrict.exitCode, 1);
    assert.ok(fs.existsSync(path.join(dir, 'DECISIONS.md')));

    const badFlag = runDecisions({ root: dir, argv: ['--unknown'], stdout: () => {}, stderr: (s) => errs.push(s) });
    assert.equal(badFlag.exitCode, 2);

    const badCmd = runDecisions({ root: dir, argv: ['bogus'], stdout: () => {}, stderr: (s) => errs.push(s) });
    assert.equal(badCmd.exitCode, 2);
  });

  withTempDecisions(null, (dir) => {
    const errs = [];
    const missing = runDecisions({ root: dir, argv: [], stdout: () => {}, stderr: (s) => errs.push(s) });
    assert.equal(missing.exitCode, 2);
    assert.match(missing.error, /Không thấy/);
  });
});
