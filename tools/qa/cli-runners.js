'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { coverage, impact, summary } = require('./lib/commands');
const { fixTraceability } = require('./lib/fixer');
const {
  learn,
  resolveAndValidateReviewOutputPath,
  exportReviewArtifact,
} = require('./lib/learner');
const { c, red, yellow, green, dim, bold, emitCliError } = require('./cli-args');
const { renderLearnReport } = require('./cli-render');

function runLearn(rootDir, options, flags) {
  if (flags.output) {
    resolveAndValidateReviewOutputPath(rootDir, flags.output, options);
  }
  const learnOpts = {
    ...options,
    since: flags.since,
    apply: flags.apply,
    review: flags.review,
    dryRun: flags.dryRun,
  };
  const report = learn(rootDir, learnOpts);
  if (flags.output) {
    const exported = exportReviewArtifact(rootDir, flags.output, report, options);
    report.reviewFile = exported.outputPath;
  }
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    renderLearnReport(report);
  }
  return report;
}

function runCoverage(rootDir, options, flags) {
  const result = coverage(rootDir, options);
  if (flags.json) return console.log(JSON.stringify(result, null, 2));

  if (result.playwrightError) console.log(yellow(`! ${result.playwrightError}\n`));
  // Đọc được 0 spec là chế độ hỏng trông giống hệt chế độ sạch -> phải hét lên.
  if (result.emptySpecs) console.log(red(`!! ${result.emptyMessage}\n`));
  // Không bao giờ giấu số test bị khoanh vùng: một gate im lặng bỏ qua là gate nói dối.
  if (result.ignoredSpecs > 0) {
    console.log(
      yellow(
        `! Đã bỏ qua ${result.ignoredSpecs} test theo ignoreSpecs: ${result.ignorePrefixes.join(', ')}\n`,
      ),
    );
  }
  console.log(
    bold(
      `\n${result.requirements} requirement · ${result.acceptanceCriteria} AC · ` +
        `${result.testCases} test case · ${result.automatedTests} test đã automation\n`,
    ),
  );
  const width = Math.max(10, ...result.rows.map((r) => r.acTitle.length > 42 ? 42 : r.acTitle.length));
  console.log(dim(`${'REQ/AC'.padEnd(18)}${'Mô tả'.padEnd(width + 2)}Test case -> đã automation`));
  console.log(dim('-'.repeat(18 + width + 30)));
  for (const row of result.rows) {
    const key = `${row.reqId}/${row.acId}`;
    const desc = row.acTitle.length > 42 ? row.acTitle.slice(0, 39) + '...' : row.acTitle;
    const tcs = row.testCases.length ? row.testCases.join(',') : '-';
    const auto = row.automated.length ? green(row.automated.join(',')) : red('chưa có');
    const extra = [];
    if (row.manualOnly.length) extra.push(dim(`thủ công: ${row.manualOnly.join(',')}`));
    if (row.candidates.length) extra.push(dim(`candidate: ${row.candidates.join(',')}`));
    console.log(`${key.padEnd(18)}${desc.padEnd(width + 2)}${tcs} -> ${auto} ${extra.join(' ')}`);
  }
  console.log('');
}

function runImpact(rootDir, reqId, options, flags) {
  if (!reqId) {
    return emitCliError('Thiếu mã requirement. Ví dụ: node tools/qa impact REQ-001', flags.json);
  }
  const result = impact(rootDir, reqId, options);
  if (result.error) {
    return emitCliError(result.error, flags.json);
  }
  if (flags.json) return console.log(JSON.stringify(result, null, 2));

  const r = result.requirement;
  console.log(bold(`\n${r.id} — ${r.title}`));
  console.log(dim(`status: ${r.status} · version: ${r.version} · ${r.file}\n`));
  console.log(bold('Nếu requirement này đổi, rà lại:\n'));
  for (const ac of result.acs) {
    console.log(`  ${bold(ac.acId)} ${ac.title}`);
    if (ac.testCases.length === 0) console.log(`    ${red('chưa có test case nào')}`);
    for (const tc of ac.testCases) {
      const tag = tc.automation === 'Yes' ? green(tc.automation) : yellow(tc.automation || '?');
      console.log(`    ${tc.tcId} [${tc.priority}] ${tag}`);
      for (const s of tc.specs) console.log(`      ${dim(s)}`);
      if (tc.automation === 'Yes' && tc.specs.length === 0) {
        console.log(`      ${red('khai Yes nhưng không tìm thấy script')}`);
      }
    }
    console.log('');
  }
  console.log(bold('File cần mở:'));
  const uniqueFiles = [...new Set(result.filesToReview.map((f) => f.split(':')[0]))];
  for (const f of uniqueFiles) console.log(`  ${f}`);
  console.log('');
  return 0;
}

function runSummary(rootDir, options, flags) {
  const res = summary(rootDir, options);
  if (flags.output) {
    const outPath = path.resolve(rootDir, flags.output);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(res, null, 2), 'utf8');
  }
  if (flags.json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    const m = res.metrics;
    const h = res.health;
    const b = res.boundary;
    const d = res.decisions;
    const healthColor = h.status === 'HEALTHY' ? green : h.status === 'WARNING' ? yellow : red;

    console.log(bold('\n┌─────────────────────────────────────────────────────────────┐'));
    console.log(bold(`│  ${c('36;1', 'QA TRACEABILITY & HEALTH DASHBOARD SUMMARY')}                │`));
    console.log(bold('├─────────────────────────────────────────────────────────────┤'));
    console.log(`│  Trạng thái hệ thống: ${healthColor(bold(h.status.padEnd(9)))}                           │`);
    console.log(`│  Độ phủ Automation  : ${bold(String(m.coveragePercent + '%').padEnd(7))} (${m.coveredAcCount}/${m.acceptanceCriteria} ACs có script)         │`);
    console.log(`│  Requirements       : ${bold(String(m.requirements).padEnd(4))}  · Test Cases       : ${bold(String(m.testCases).padEnd(5))}     │`);
    console.log(`│  Automated Tests    : ${bold(String(m.automatedTests).padEnd(4))}  · WIP / Stub Tests : ${bold(String(m.wipTests).padEnd(5))}     │`);
    console.log(`│  Vấn đề (Findings)  : ${red(h.blockers)} blocker · ${yellow(h.majors)} major · ${dim(h.minors)} minor    │`);
    console.log(`│  Quyết định chờ duyệt: ${bold(String(d.pending).padEnd(3))} (Chặn: ${d.blocking > 0 ? red(d.blocking) : green(0)})                   │`);
    console.log(`│  Ranh giới Hub-Repo : ${b.status === 'ALIGNED' ? green('ALIGNED') : red('DRIFTED')} (ship ${b.shipCount}, seed ${b.seedCount}, own ${b.ownCount})  │`);
    console.log(bold('└─────────────────────────────────────────────────────────────┘\n'));
    if (flags.output) {
      console.log(dim(`(Đã xuất báo cáo JSON ra: ${flags.output})\n`));
    }
  }
  return res.findings;
}

function runFix(rootDir, options, flags) {
  const res = fixTraceability(rootDir, options);
  if (flags.json) {
    console.log(JSON.stringify(res, null, 2));
    return;
  }
  const prefix = res.dryRun ? '[DRY-RUN] ' : '';
  if (res.fixedCount === 0) {
    console.log(green(`\n${prefix}OK: Toàn bộ bảng traceability đã đồng bộ, không phát hiện lỗi cần sửa.\n`));
    return;
  }
  console.log(bold(`\n${prefix}🔧 Đã xử lý ${res.fixedCount} vấn đề truy vết (${res.modifiedFilesCount} file):\n`));
  for (const chg of res.changes) {
    if (chg.kind === 'chuan-hoa-duong-dan-spec') {
      console.log(`  - [${chg.file}:${chg.line}] Chuẩn hoá đường dẫn: ${dim(chg.from)} -> ${green(chg.to)}`);
    } else if (chg.kind === 'them-test-case-chua-khai-bao') {
      console.log(`  + [${chg.file}:${chg.line}] Tự động bổ sung test case: ${bold(chg.tcId)} (${chg.acId}) -> ${dim(chg.spec)}`);
    }
  }
  if (res.dryRun) {
    console.log(yellow('\n(Đây là chế độ dry-run: không có file nào trên đĩa bị thay đổi. Bỏ cờ --dry-run để áp dụng).\n'));
  } else {
    console.log(green('\n(Đã cập nhật file và đồng bộ lại test-cases/traceability.md).\n'));
  }
}

module.exports = {
  runLearn,
  runCoverage,
  runImpact,
  runSummary,
  runFix,
};
