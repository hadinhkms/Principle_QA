'use strict';
/**
 * Integration & CLI Tests cho tools/qa/index.js — C01, C02, C03, C08.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  WORKSPACE_ROOT,
  ANSI_REGEX,
  createCliRepo,
  runCli,
  runCliInProcess,
} = require('./index.fixture');

// ============================================================================
// C01: Import không chạy; root injection dùng repo tạm; default root không đổi
// ============================================================================
test('C01: Import tools/qa/index.js không tự thực thi; hỗ trợ root injection qua main({root, argv}) và giữ nguyên default ROOT', (t) => {
  const prevExitCode = process.exitCode;
  t.after(() => {
    process.exitCode = prevExitCode;
  });

  const cliModule = require('./index');
  assert.equal(typeof cliModule.main, 'function');
  assert.equal(typeof cliModule.parseArgs, 'function');
  assert.equal(typeof cliModule.renderLearnReport, 'function');
  assert.equal(cliModule.ROOT, WORKSPACE_ROOT, 'Default ROOT phải giữ nguyên path.resolve(__dirname, "..", "..")');

  const tmpRepo = createCliRepo(t);
  const res = runCliInProcess(tmpRepo, ['learn', '--since=HEAD~1', '--json']);

  assert.equal(res.status, 0);
  const report = JSON.parse(res.stdout);
  assert.equal(report.mode, 'preview');
  assert.equal(report.scope.since, 'HEAD~1');
  assert.ok(report.proposed.length >= 1, 'Phải có tối thiểu 1 proposed candidate');
  assert.ok(report.needsReview.length >= 1, 'Phải có tối thiểu 1 needsReview candidate');
});

// ============================================================================
// C02: Hai cú pháp since; unknown/empty/missing value/tổ hợp sai exit 2
// ============================================================================
test('C02: Hỗ trợ --since=REF và --since REF; từ chối cờ lạ, giá trị thiếu/rỗng và tổ hợp cờ sai với exit 2', (t) => {
  const root = createCliRepo(t);

  // Real subprocess smoke check cho cả 2 cú pháp --since=REF và --since REF
  const eqRun = runCli(root, ['learn', '--since=HEAD~1', '--json']);
  const spaceRun = runCliInProcess(root, ['learn', '--since', 'HEAD~1', '--json']);
  assert.equal(eqRun.status, 0);
  assert.equal(spaceRun.status, 0);
  const eqReport = JSON.parse(eqRun.stdout);
  const spaceReport = JSON.parse(spaceRun.stdout);
  assert.equal(eqReport.sourceHash, spaceReport.sourceHash);
  assert.equal(eqReport.proposed.length, spaceReport.proposed.length);

  // Real subprocess check exit code 2 cho cờ sai
  assert.equal(runCli(root, ['learn', '--unknown-flag']).status, 2);

  // Ma trận đầy đủ các tổ hợp cờ lỗi chạy in-process (nhanh, cùng logic parseArgs/validateCommandFlags)
  const invalidFlagCases = [
    ['learn', '--unknown-flag'],
    ['learn', '--since'],
    ['learn', '--since='],
    ['learn', '--since', '   '],
    ['learn', '--since', '--json'],
    ['learn', '--review'],
    ['learn', '--review='],
    ['learn', '--review', '   '],
    ['learn', '--output'],
    ['learn', '--output='],
    ['learn', 'unexpected-arg'],
    ['learn', '--apply'],
    ['learn', '--review=test-cases/_learning/review.json'],
    ['learn', '--apply', '--review=test-cases/_learning/review.json', '--since=HEAD~1'],
    ['learn', '--apply', '--review=test-cases/_learning/review.json', '--output=test-cases/_learning/out.json'],
    ['learn', '--dry-run', '--output=test-cases/_learning/out.json'],
    ['learn', '--req=REQ-001'],
    ['learn', '--domain=auth'],
    ['learn', '--tag=@smoke'],
    ['learn', '--strict'],
    ['learn', '--boundary-rules'],
    ['learn', '--no-boundary-rules'],
    ['gaps', '--apply'],
    ['coverage', '--since=HEAD~1'],
  ];

  for (const args of invalidFlagCases) {
    const res = runCliInProcess(root, args);
    assert.equal(
      res.status,
      2,
      `Kỳ vọng exit 2 cho bộ tham số [${args.join(' ')}], nhưng nhận được status=${res.status}`,
    );
  }
});

// ============================================================================
// C03: JSON success/error parse được, không ANSI/banner/stack trace
// ============================================================================
test('C03: Chế độ --json luôn xuất đúng 1 JSON object cho cả success lẫn error, không lẫn ANSI, banner hay stack trace', (t) => {
  const root = createCliRepo(t);

  // 1. Success JSON với FORCE_COLOR thật qua subprocess
  const okRes = runCli(root, ['learn', '--since=HEAD~1', '--json'], { forceColor: true });
  assert.equal(okRes.status, 0);
  assert.equal(ANSI_REGEX.test(okRes.stdout), false, 'stdout JSON không được chứa mã màu ANSI');
  assert.equal(okRes.stdout.includes('ignoreSpecs đang bật'), false, 'stdout JSON không được lẫn banner');
  const parsedOk = JSON.parse(okRes.stdout);
  assert.equal(parsedOk.schemaVersion, '1.0.0');
  assert.equal(parsedOk.mode, 'preview');

  // 2. Error JSON khi sai cờ CLI (real subprocess với FORCE_COLOR)
  const flagErrRes = runCli(root, ['learn', '--unknown-xyz', '--json'], { forceColor: true });
  assert.equal(flagErrRes.status, 2);
  assert.equal(ANSI_REGEX.test(flagErrRes.stdout), false);
  assert.doesNotMatch(flagErrRes.stdout, /\n\s*at\s+/, 'stdout JSON không được chứa stack trace');
  assert.doesNotMatch(flagErrRes.stderr, /\n\s*at\s+/, 'stderr không được chứa stack trace');
  const parsedFlagErr = JSON.parse(flagErrRes.stdout);
  assert.equal(parsedFlagErr.ok, false);
  assert.match(parsedFlagErr.error, /Cờ không hợp lệ/);

  // 3. Error JSON khi truyền Git ref không tồn tại
  const gitErrRes = runCliInProcess(root, ['learn', '--since=non-existent-ref-999', '--json']);
  assert.equal(gitErrRes.status, 2);
  const parsedGitErr = JSON.parse(gitErrRes.stdout);
  assert.equal(parsedGitErr.ok, false);
  assert.ok(parsedGitErr.error.length > 0);
  assert.doesNotMatch(gitErrRes.stderr, /\n\s*at\s+/);

  // 4. Error JSON khi qa.config.json bị hỏng
  fs.writeFileSync(path.join(root, 'qa.config.json'), '{ broken json ', 'utf8');
  const cfgErrRes = runCliInProcess(root, ['learn', '--json']);
  assert.equal(cfgErrRes.status, 2);
  const parsedCfgErr = JSON.parse(cfgErrRes.stdout);
  assert.equal(parsedCfgErr.ok, false);
  assert.match(parsedCfgErr.error, /qa\.config\.json/);
});

// ============================================================================
// C08: Regression coverage/gaps/drift/summary/fix và flag cũ không đổi
// ============================================================================
test('C08: Các lệnh truyền thống (coverage, gaps, drift, impact, matrix, summary, fix) và cờ cũ hoạt động không hồi quy', (t) => {
  const root = createCliRepo(t);

  const mockBinDir = path.join(root, '.mock-bin');
  fs.mkdirSync(mockBinDir, { recursive: true });
  const mockPlaywrightJson = JSON.stringify({
    config: { rootDir: path.join(root, 'playwright', 'tests') },
    suites: [
      {
        title: 'auth/sign-in.spec.ts',
        file: 'auth/sign-in.spec.ts',
        suites: [
          {
            title: 'REQ-001 - Sign in',
            specs: [
              {
                title: 'TC-001 - AC-001 valid login',
                tags: ['@REQ-001', '@smoke', '@p0'],
                file: 'auth/sign-in.spec.ts',
                line: 3,
              },
            ],
          },
        ],
      },
    ],
  });
  const mockScriptJs = path.join(mockBinDir, 'pw-list.js');
  fs.writeFileSync(mockScriptJs, `process.stdout.write(${JSON.stringify(mockPlaywrightJson)});\n`, 'utf8');
  if (process.platform === 'win32') {
    fs.writeFileSync(
      path.join(mockBinDir, 'npx.cmd'),
      `@echo off\r\n"${process.execPath}" "${mockScriptJs}"\r\n`,
      'utf8',
    );
  } else {
    const shPath = path.join(mockBinDir, 'npx');
    fs.writeFileSync(shPath, `#!/bin/sh\n"${process.execPath}" "${mockScriptJs}"\n`, 'utf8');
    fs.chmodSync(shPath, 0o755);
  }

  const prevPath = process.env.PATH || '';
  const fastEnv = { PATH: `${mockBinDir}${path.delimiter}${prevPath}` };
  t.after(() => {
    process.env.PATH = prevPath;
  });

  // Real subprocess smoke check với mock npx
  const impRes = runCli(root, ['impact', 'REQ-001', '--json'], { env: fastEnv });
  assert.equal(impRes.status, 0, impRes.stderr);
  assert.equal(JSON.parse(impRes.stdout).requirement.id, 'REQ-001');

  // Phần còn lại chạy in-process với PATH đã chèn mockBinDir (khôi phục trong t.after)
  process.env.PATH = fastEnv.PATH;

  const impMissing = runCliInProcess(root, ['impact', '--json']);
  assert.equal(impMissing.status, 2);
  assert.equal(JSON.parse(impMissing.stdout).ok, false);

  const matRes = runCliInProcess(root, ['matrix', '--json']);
  assert.equal(matRes.status, 0, matRes.stderr);
  assert.equal(fs.existsSync(path.join(root, 'test-cases', 'traceability.md')), true);

  const fixRes = runCliInProcess(root, ['fix', '--dry-run', '--json']);
  assert.equal(fixRes.status, 0, fixRes.stderr);
  assert.equal(JSON.parse(fixRes.stdout).dryRun, true);

  const covRes = runCliInProcess(root, ['coverage', '--req=REQ-001', '--json']);
  assert.equal(covRes.status, 0, covRes.stderr);
  assert.equal(JSON.parse(covRes.stdout).requirements, 1);

  const gapsRes = runCliInProcess(root, ['gaps', '--no-boundary-rules', '--json']);
  assert.equal(gapsRes.status, 0, gapsRes.stderr);
  assert.ok(Array.isArray(JSON.parse(gapsRes.stdout)));

  const driftRes = runCliInProcess(root, ['drift', '--domain=auth', '--json']);
  assert.equal(driftRes.status, 0, driftRes.stderr);
  assert.ok(Array.isArray(JSON.parse(driftRes.stdout)));

  const sumOutRel = 'test-cases/summary-report.json';
  const sumRes = runCliInProcess(root, ['summary', `--output=${sumOutRel}`, '--json']);
  assert.equal(sumRes.status, 0, sumRes.stderr);
  assert.equal(fs.existsSync(path.join(root, sumOutRel)), true);
  assert.ok(JSON.parse(sumRes.stdout).metrics);

  const deepRes = runCliInProcess(root, ['gaps', '--deep-coverage', '--json']);
  assert.equal(deepRes.status, 0, deepRes.stderr);
  assert.ok(Array.isArray(JSON.parse(deepRes.stdout)));

  const noDeepRes = runCliInProcess(root, ['gaps', '--no-deep-coverage', '--json']);
  assert.equal(noDeepRes.status, 0, noDeepRes.stderr);
  assert.ok(Array.isArray(JSON.parse(noDeepRes.stdout)));

  const learnWithDeep = runCliInProcess(root, ['learn', '--deep-coverage', '--json']);
  assert.equal(learnWithDeep.status, 2);
  assert.match(JSON.parse(learnWithDeep.stdout).error, /--deep-coverage/);
});
