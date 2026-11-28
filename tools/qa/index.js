#!/usr/bin/env node
'use strict';
/**
 * QA traceability analyzer.
 *
 *   node tools/qa coverage              bức tranh tổng REQ -> AC -> TC -> script
 *   node tools/qa gaps                  nên THÊM script nào
 *   node tools/qa impact REQ-001        requirement đổi thì phải SỬA file nào
 *   node tools/qa drift                 traceability mục ở đâu
 *
 * Cờ dùng chung:
 *   --json           in JSON thay vì bảng (cho CI hoặc agent đọc)
 *   --strict         exit 1 khi có finding từ mức major trở lên
 *   --project=X      project Playwright dùng để liệt kê test
 *   --project-dir=X  thư mục chứa playwright.config (`.` = gốc repo)
 *
 * Hai cờ cuối mặc định lấy từ qa.config.json ở gốc repo, xem lib/config.js.
 * Không dùng dependency ngoài để chạy được ở cả repo JavaScript lẫn TypeScript.
 */

const path = require('node:path');
const { gaps, drift, matrix, SEVERITY_RANK } = require('./lib/commands');
const { loadConfig } = require('./lib/config');
const { dim, bold, parseArgs, validateCommandFlags, emitCliError } = require('./cli-args');
const { printFindings, renderLearnReport } = require('./cli-render');
const { runLearn, runCoverage, runImpact, runSummary, runFix } = require('./cli-runners');

const ROOT = path.resolve(__dirname, '..', '..');

function main(opts = {}) {
  const rootDir = opts.root ? path.resolve(opts.root) : ROOT;
  const argv = Array.isArray(opts.argv) ? opts.argv : process.argv.slice(2);
  const preDetectedJson = argv.some((a) => a === '--json');
  process.exitCode = 0;

  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (err) {
    return emitCliError(err.message, preDetectedJson);
  }
  const { flags, positional } = parsed;
  const command = positional[0] || 'coverage';

  try {
    validateCommandFlags(command, flags, positional);
  } catch (err) {
    return emitCliError(err.message, flags.json);
  }

  let config;
  try {
    config = loadConfig(rootDir);
  } catch (err) {
    return emitCliError(err.message, flags.json);
  }
  const options = {
    project: flags.project || config.project,
    projectDir: flags.projectDir || config.projectDir,
    ignoreSpecs: config.ignoreSpecs || [],
    requirementsDir: config.requirementsDir,
    testCasesDir: config.testCasesDir,
    checkBoundaryRules: flags.checkBoundaryRules !== null ? flags.checkBoundaryRules : config.checkBoundaryRules,
    checkDeepCoverage: flags.checkDeepCoverage !== null ? flags.checkDeepCoverage : config.checkDeepCoverage,
    filterDomain: flags.domain,
    filterReq: flags.req,
    filterTag: flags.tag,
    dryRun: flags.dryRun,
  };
  if (options.ignoreSpecs.length > 0 && !flags.json && command !== 'learn') {
    console.log(dim(`(ignoreSpecs đang bật: ${options.ignoreSpecs.join(', ')})`));
  }
  if ((options.filterDomain || options.filterReq || options.filterTag) && !flags.json && command !== 'learn') {
    const filters = [];
    if (options.filterDomain) filters.push(`domain: ${options.filterDomain}`);
    if (options.filterReq) filters.push(`req: ${options.filterReq}`);
    if (options.filterTag) filters.push(`tag: ${options.filterTag}`);
    console.log(dim(`(Đang lọc theo ${filters.join(', ')})`));
  }

  let findings = null;
  try {
    switch (command) {
      case 'coverage':
        runCoverage(rootDir, options, flags);
        break;
      case 'gaps':
        findings = gaps(rootDir, options);
        if (flags.json) console.log(JSON.stringify(findings, null, 2));
        else printFindings('Gaps — nên thêm script nào', findings);
        break;
      case 'drift':
        findings = drift(rootDir, options);
        if (flags.json) console.log(JSON.stringify(findings, null, 2));
        else printFindings('Drift — traceability mục ở đâu', findings);
        break;
      case 'impact':
        runImpact(rootDir, positional[1], options, flags);
        break;
      case 'matrix': {
        const res = matrix(rootDir, options);
        if (flags.json) console.log(JSON.stringify(res, null, 2));
        else {
          console.log(bold(`\n✅ Đã tự động cập nhật ma trận truy vết (${res.rowsCount} dòng):`));
          console.log(`   -> ${res.file}\n`);
        }
        break;
      }
      case 'summary':
        findings = runSummary(rootDir, options, flags);
        break;
      case 'fix':
        runFix(rootDir, options, flags);
        break;
      case 'learn':
        runLearn(rootDir, options, flags);
        break;
      default:
        return emitCliError(
          `Lệnh không hợp lệ: ${command}\nDùng: coverage | gaps | impact <REQ-xxx> | drift | matrix | summary | fix | learn`,
          flags.json,
        );
    }
  } catch (err) {
    return emitCliError(err.message || String(err), flags.json);
  }

  if (flags.strict && findings) {
    const blocking = findings.filter((f) => (SEVERITY_RANK[f.severity] || 0) >= SEVERITY_RANK.major);
    if (blocking.length > 0) process.exitCode = 1;
  }

  return process.exitCode || 0;
}

if (require.main === module) {
  main();
}

module.exports = {
  ROOT,
  parseArgs,
  validateCommandFlags,
  renderLearnReport,
  main,
};
