'use strict';

const { SEVERITY_RANK } = require('./lib/commands');
const { red, yellow, green, dim, bold } = require('./cli-args');

function severityLabel(s) {
  if (s === 'blocker') return red('BLOCKER');
  if (s === 'major') return yellow('MAJOR  ');
  return dim('MINOR  ');
}

function printFindings(title, findings) {
  if (findings.length === 0) {
    console.log(`${green('OK')} ${title}: không phát hiện vấn đề.`);
    return;
  }
  const sorted = [...findings].sort(
    (a, b) => (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0),
  );
  console.log(bold(`\n${title} — ${findings.length} phát hiện\n`));
  for (const f of sorted) {
    console.log(`${severityLabel(f.severity)} ${bold(f.kind)}`);
    console.log(`         ${f.message}`);
    console.log(`         ${dim(f.where)}`);
    if (f.action) console.log(`         ${dim('-> ' + f.action)}`);
    console.log('');
  }
  const counts = sorted.reduce((acc, f) => ({ ...acc, [f.severity]: (acc[f.severity] || 0) + 1 }), {});
  console.log(
    dim(
      `Tổng: ${counts.blocker || 0} blocker, ${counts.major || 0} major, ${counts.minor || 0} minor`,
    ),
  );
}

function formatCandidateReason(item) {
  if (item.reason) return item.reason;
  if (item.gates && typeof item.gates === 'object') {
    const unknowns = Object.entries(item.gates)
      .filter(([, g]) => g && (g.status === 'unknown' || g.status === 'warn'))
      .map(([k, g]) => `${k} [${g.reasonCode || 'unknown'}]: ${g.reason}`);
    if (unknowns.length > 0) return unknowns.join(' | ');
    const passes = Object.entries(item.gates)
      .filter(([, g]) => g && g.status === 'pass')
      .map(([k, g]) => `${k}: ${g.reasonCode || 'pass'}`);
    if (passes.length > 0) return `Đạt 4 cổng (${passes.join(', ')})`;
  }
  return '-';
}

function formatCandidateSource(item) {
  const p = Array.isArray(item.provenance) && item.provenance[0] ? item.provenance[0] : null;
  if (!p) return item.source || '-';
  const loc = p.line ? `${p.file}:${p.line}` : p.file || '-';
  return `${p.source} @ ${loc}`;
}

function renderLearnReport(report) {
  const modeLabels = {
    preview: 'Preview (Read-Only — chưa ghi vào kho tri thức)',
    'preview-dry-run': 'Preview Dry-Run (Read-Only — chưa ghi vào kho tri thức)',
    apply: 'Apply (Cập nhật Project Overlay)',
    'apply-dry-run': 'Apply Dry-Run (Read-Only — không ghi đĩa)',
  };
  const modeLabel = modeLabels[report.mode] || report.mode;
  const stats = report.catalogStats || {
    shared: { DH: 0, PA: 0, total: 0 },
    project: { DH: 0, PA: 0, active: 0, retired: 0, processed: 0 },
    effective: { DH: 0, PA: 0, total: 0, shadowedCount: 0 },
  };
  const scope = report.scope || {};
  const layout = scope.layout || {};

  console.log(bold(`\nQA Selective Learning — ${modeLabel}\n`));
  console.log(
    `  Shared Catalog (ship)  : ${bold(stats.shared.DH)} DH · ${bold(stats.shared.PA)} PA (tổng: ${stats.shared.total})`,
  );
  console.log(
    `  Project Overlay (own)  : ${bold(stats.project.DH)} DH · ${bold(stats.project.PA)} PA ` +
      `(active: ${stats.project.active}, retired: ${stats.project.retired}, processed: ${stats.project.processed})`,
  );
  console.log(
    `  Effective Knowledge    : ${bold(stats.effective.DH)} DH · ${bold(stats.effective.PA)} PA ` +
      `(tổng: ${stats.effective.total}, shadowed: ${stats.effective.shadowedCount || 0})`,
  );
  console.log(
    `  Scope                  : mode=${scope.mode || report.mode} · since=${scope.since || '(working tree)'} · base=${scope.resolvedBaseSha || '-'}`,
  );
  console.log(
    `  Layout                 : req=${layout.requirementsDir || 'requirements'} · tc=${layout.testCasesDir || 'test-cases'} · spec=${layout.projectDir || 'playwright'}`,
  );
  if (Array.isArray(layout.ignoreSpecs) && layout.ignoreSpecs.length > 0) {
    console.log(`  Ignore Specs           : ${layout.ignoreSpecs.join(', ')}`);
  }
  console.log(
    `  Untracked skipped      : ${scope.untrackedSkippedCount || 0}` +
      (Array.isArray(scope.untrackedFiles) && scope.untrackedFiles.length > 0
        ? ` (${scope.untrackedFiles.join(', ')})`
        : ''),
  );

  if (report.replayNoOp) {
    console.log(
      yellow('\n  [REPLAY NO-OP] Toàn bộ candidate trong review artifact đã được xử lý trước đó — không ghi lại kho tri thức.'),
    );
  }

  console.log(
    bold(
      `\n  Tóm tắt: Proposed ${report.proposed.length} · Needs Review ${report.needsReview.length} · ` +
        `Rejected ${report.rejected.length} · Applied ${report.applied.length} · Skipped ${report.skipped.length}\n`,
    ),
  );

  if (report.proposed.length > 0) {
    console.log(bold('  Proposed (Đề xuất chờ duyệt — CHƯA học / CHƯA ghi vào kho tri thức):'));
    for (const item of report.proposed) {
      console.log(`    ${green('[PROPOSED]')} ${bold(item.candidateId)} [${item.type}/${item.category}] ${item.title}`);
      console.log(`      source: ${dim(formatCandidateSource(item))}`);
      console.log(`      reason: ${dim(formatCandidateReason(item))}`);
    }
    console.log('');
  }

  if (report.needsReview.length > 0) {
    console.log(bold('  Needs Review (Cần người/agent kiểm tra bổ sung — CHƯA học / CHƯA ghi vào kho tri thức):'));
    for (const item of report.needsReview) {
      console.log(`    ${yellow('[NEEDS_REVIEW]')} ${bold(item.candidateId)} [${item.type}/${item.category}] ${item.title}`);
      console.log(`      source: ${dim(formatCandidateSource(item))}`);
      console.log(`      reason: ${dim(formatCandidateReason(item))}`);
    }
    console.log('');
  }

  if (report.rejected.length > 0) {
    console.log(bold('  Rejected (Bị từ chối):'));
    for (const item of report.rejected) {
      const tag = item.type || item.targetCatalog || 'rejected';
      console.log(`    ${red('[REJECTED]')} ${bold(item.candidateId)} [${tag}] ${item.title || '-'}`);
      console.log(`      source: ${dim(formatCandidateSource(item))}`);
      console.log(`      reason: ${dim(`[${item.failedGate || 'review'}/${item.reasonCode || 'rejected'}] ${item.reason || '-'}`)}`);
    }
    console.log('');
  }

  if (report.applied.length > 0) {
    const label = report.mode === 'apply-dry-run' ? '[DRY-RUN APPLIED]' : '[APPLIED]';
    console.log(bold('  Applied (Cập nhật vào Project Overlay):'));
    for (const item of report.applied) {
      console.log(`    ${green(label)} ${bold(item.id)} <- ${item.candidateId} [${item.targetCatalog}] ${item.title}`);
      console.log(`      action: ${dim(item.action || 'created')} · reason: ${dim('Đã được reviewer phê duyệt (approved)')}`);
    }
    console.log('');
  }

  if (report.skipped.length > 0) {
    console.log(bold('  Skipped (Đã bỏ qua):'));
    for (const item of report.skipped) {
      const target = item.candidateId || item.decisionId || item.file || '-';
      const src = item.source || item.file || item.reasonCode || 'skip';
      console.log(`    ${dim('[SKIPPED]')} ${bold(target)} (${src}) — reason: ${dim(item.reason || '-')}`);
    }
    console.log('');
  }

  if (report.reviewFile) {
    console.log(green(`  Đã xuất Review Artifact (trạng thái pending) ra: ${report.reviewFile}\n`));
  }
}

module.exports = {
  printFindings,
  renderLearnReport,
};
