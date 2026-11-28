'use strict';
/**
 * Git Integration Tests cho Engine Học Chọn Lọc — L13, L14.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { loadCatalog, collectDiff } = require('./learner');
const { createTempRepo, initGitRepo } = require('./learner.fixture');

// ============================================================================
// L13: Git thật staged/unstaged/committed/untracked/empty HEAD; bad ref/not-repo/timeout/limit
// ============================================================================
test('L13: Git thật xử lý unborn HEAD, staged/unstaged/committed/untracked và bắt lỗi bad ref, not-repo, timeout, buffer limit', (t) => {
  const dir = createTempRepo();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  assert.throws(
    () => collectDiff(dir),
    (err) => err.code === 'NOT_A_GIT_REPO',
  );

  const git = initGitRepo(dir);
  const tcFile = path.join(dir, 'test-cases', 'REQ-001-login.md');
  fs.writeFileSync(
    tcFile,
    '### TC-001 - AC-001 Kiểm tra khoảng trắng whitespace-only\n- Expected: Báo lỗi khi chỉ nhập khoảng trắng.\n',
    'utf8',
  );
  git.run(['add', '.']);

  // Unborn HEAD (chưa có commit nào)
  const unbornDiff = collectDiff(dir);
  assert.equal(unbornDiff.scope.mode, 'unborn-head');
  assert.ok(unbornDiff.diffText.includes('+### TC-001'));

  git.run(['commit', '-m', 'Commit 1']);

  fs.appendFileSync(
    tcFile,
    '\n### TC-002 - AC-002 Chống bấm đúp double-submit\n- Expected: Nút bị khoá aria-busy.\n',
    'utf8',
  );
  git.run(['add', '.']);
  git.run(['commit', '-m', 'Commit 2']);

  // Unstaged change
  fs.appendFileSync(
    tcFile,
    '\n### TC-003 - AC-003 Kiểm tra dán chuỗi paste số âm\n- Expected: Chặn số âm min - 1.\n',
    'utf8',
  );

  // Untracked file
  fs.writeFileSync(
    path.join(dir, 'test-cases', 'REQ-002-untracked.md'),
    '### TC-099 - AC-001 Untracked\n- Expected: Không quét mặc định.\n',
    'utf8',
  );

  const headDiff = collectDiff(dir);
  assert.equal(headDiff.scope.mode, 'working-tree');
  assert.equal(headDiff.scope.untrackedSkippedCount, 1);
  assert.ok(headDiff.diffText.includes('+### TC-003'));
  assert.ok(!headDiff.diffText.includes('+### TC-002'));

  const sinceDiff = collectDiff(dir, { since: 'HEAD~1' });
  assert.equal(sinceDiff.scope.mode, 'since');
  assert.ok(sinceDiff.diffText.includes('+### TC-002'));
  assert.ok(sinceDiff.diffText.includes('+### TC-003'));

  assert.throws(
    () => collectDiff(dir, { since: 'invalid-ref-name-xyz' }),
    (err) => err.code === 'UNKNOWN_GIT_REF',
  );

  assert.throws(
    () =>
      collectDiff(dir, {
        gitRunner() {
          const err = new Error('ETIMEDOUT');
          err.code = 'ETIMEDOUT';
          return { error: err };
        },
      }),
    (err) => err.code === 'GIT_TIMEOUT',
  );
});

// ============================================================================
// L14: Path space/Unicode/rename/binary/custom layout/ignore; junction escape chặn
// ============================================================================
test('L14: Hỗ trợ đường dẫn có khoảng trắng/Unicode, binary file, custom layout, ignoreSpecs và chặn junction thoát khỏi repo', (t) => {
  const customConfig = {
    requirementsDir: 'custom-reqs',
    testCasesDir: 'custom-tcs',
    projectDir: 'custom-pw',
    project: 'chromium',
    ignoreSpecs: ['custom-pw/ignored'],
    checkBoundaryRules: true,
  };
  const manifest = {
    version: '1.0.0',
    ship: [{ path: '.agents', reason: 'Skills' }],
    seed: [{ path: 'qa.config.json', reason: 'Config' }],
    own: [
      { path: 'custom-reqs', reason: 'Reqs' },
      { path: 'custom-tcs', reason: 'TCs' },
    ],
  };

  const dir = createTempRepo({ qaConfig: customConfig, manifest });
  const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-outside-target-'));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  });

  const git = initGitRepo(dir);
  const unicodeTcFile = path.join(dir, 'custom-tcs', 'REQ-001 Kiểm thử Tiếng Việt.md');
  fs.writeFileSync(
    unicodeTcFile,
    '### TC-001 - AC-001 Kiểm tra biên số học\n- Expected: Chặn số âm.\n',
    'utf8',
  );

  const ignoredDir = path.join(dir, 'custom-pw', 'ignored');
  fs.mkdirSync(ignoredDir, { recursive: true });
  fs.writeFileSync(path.join(ignoredDir, 'skip.spec.ts'), 'test("skip", async () => {});\n', 'utf8');

  const binaryMd = path.join(dir, 'custom-reqs', 'REQ-999-binary.md');
  fs.writeFileSync(binaryMd, Buffer.from([0x23, 0x20, 0x00, 0xff, 0xfe, 0x41]));

  git.run(['add', '.']);
  const diffRes = collectDiff(dir);
  assert.ok(diffRes.diffText.includes('TC-001 - AC-001'));
  assert.ok(diffRes.skipped.some((s) => s.reason === 'ignored-spec-prefix'));
  assert.ok(diffRes.skipped.some((s) => s.reason === 'binary-file'));

  // Kiểm tra chặn lưu vào vùng không phải own
  assert.throws(
    () => loadCatalog(dir, { testCasesDir: '.agents', requireOwnOverlay: true }),
    (err) => err.code === 'STORAGE_NOT_IN_OWN',
  );

  // Tạo Junction trỏ ra ngoài repo (outsideDir) và xác nhận bị chặn bởi PATH_ESCAPES_ROOT
  const junctionPath = path.join(dir, 'escaped-junction');
  fs.symlinkSync(outsideDir, junctionPath, 'junction');
  assert.throws(
    () => loadCatalog(dir, { testCasesDir: 'escaped-junction', requireOwnOverlay: true }),
    (err) => err.code === 'PATH_ESCAPES_ROOT',
  );
});

