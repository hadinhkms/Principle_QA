#!/usr/bin/env node
'use strict';
/**
 * Quyết định đang chờ xác nhận — đọc decisions.json, làm 2 việc:
 *
 *   node tools/decisions              liệt kê mục chưa xác nhận
 *   node tools/decisions render       sinh lại DECISIONS.md từ JSON
 *   node tools/decisions --json       xuất JSON đã chuẩn hoá (cho dashboard)
 *   node tools/decisions --strict     exit 1 nếu còn mục `blocking` chưa trả lời
 *
 * Vì sao JSON là nguồn sự thật chứ không phải Markdown: dashboard đọc và GHI NGƯỢC
 * phần `answer` qua resourceRoutes (nó validate JSON.parse trước khi lưu). Parse ngược
 * Markdown do người sửa tay là cách chắc chắn nhất để hỏng dữ liệu.
 *
 * Zero dependency, giống tools/qa và tools/boundary.
 */

const fs = require('node:fs');
const path = require('node:path');
const { SEVERITY_RANK, isAnswered, optionLabel, renderMarkdown } = require('./render');

const ROOT = path.resolve(__dirname, '..', '..');

const COLOR = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (COLOR ? `\u001b[${code}m${s}\u001b[0m` : s);
const red = (s) => c('31', s);
const yellow = (s) => c('33', s);
const green = (s) => c('32', s);
const dim = (s) => c('2', s);
const bold = (s) => c('1', s);

const KNOWN_SEVERITY = new Set(Object.keys(SEVERITY_RANK));
const KNOWN_FLAGS = new Set(['--json', '--strict']);

class DecisionsError extends Error {
  constructor(message, exitCode = 2) {
    super(message);
    this.name = 'DecisionsError';
    this.exitCode = exitCode;
  }
}

function loadDecisions(root = ROOT) {
  const dataPath = path.join(root, 'decisions.json');
  if (!fs.existsSync(dataPath)) {
    throw new DecisionsError(`Không thấy ${path.relative(root, dataPath)}`, 2);
  }
  let data;
  try {
    data = JSON.parse(fs.readFileSync(dataPath, 'utf8').replace(/^\uFEFF/, ''));
  } catch (err) {
    throw new DecisionsError(`decisions.json không phải JSON hợp lệ: ${err.message}`, 2);
  }
  // Dashboard ghi ngược vào file này: một lần ghi dở hoặc merge hỏng phải thành lỗi
  // có địa chỉ, không phải stack trace, và tuyệt đối không phải "OK tất cả 0 quyết định".
  if (!data || typeof data !== 'object' || !Array.isArray(data.decisions)) {
    throw new DecisionsError('decisions.json thiếu mảng "decisions" — file hỏng hoặc bị ghi dở.', 2);
  }
  if (data.decisions.length === 0) {
    throw new DecisionsError('decisions.json có mảng "decisions" rỗng — nhiều khả năng bị ghi đè hỏng.', 2);
  }
  const bad = data.decisions.filter((d) => !d || !d.id || !KNOWN_SEVERITY.has(d.severity));
  if (bad.length > 0) {
    const ids = bad.map((d) => (d && d.id) || '(thiếu id)').join(', ');
    throw new DecisionsError(
      `decisions.json có mục sai schema: ${ids}. severity phải là ${[...KNOWN_SEVERITY].join(' | ')}.`,
      2,
    );
  }
  return data;
}

function runDecisions({ root = ROOT, argv = [], stdout = console.log, stderr = console.error } = {}) {
  const args = Array.isArray(argv) ? argv : [];
  // Cờ gõ sai bị nuốt im lặng nghĩa là gate tắt vĩnh viễn: `--stict` sẽ luôn exit 0.
  const unknown = args.filter((a) => a.startsWith('-') && !KNOWN_FLAGS.has(a));
  if (unknown.length > 0) {
    const msg = `Cờ không hợp lệ: ${unknown.join(', ')}. Chỉ nhận: --json, --strict`;
    stderr(red(msg));
    return { exitCode: 2, error: msg };
  }
  const asJson = args.includes('--json');
  const strict = args.includes('--strict');
  const command = args.find((a) => !a.startsWith('-')) || 'list';

  if (command !== 'list' && command !== 'render') {
    const msg = `Lệnh không hợp lệ: ${command}. Dùng: list | render`;
    stderr(msg);
    return { exitCode: 2, error: msg };
  }

  let data;
  try {
    data = loadDecisions(root);
  } catch (err) {
    stderr(red(err.message));
    return { exitCode: err.exitCode || 2, error: err.message };
  }

  const pending = data.decisions.filter((d) => !isAnswered(d));
  const blockingPending = pending.filter((d) => d.severity === 'blocking' || d.severity === 'urgent');
  const exitCode = strict && blockingPending.length > 0 ? 1 : 0;

  if (command === 'render') {
    const outPath = path.join(root, 'DECISIONS.md');
    fs.writeFileSync(outPath, renderMarkdown(data) + '\n', 'utf8');
    stdout(`${green('OK')} Đã sinh ${path.relative(root, outPath)} từ decisions.json`);
    stdout(dim(`   ${data.decisions.length} quyết định · ${pending.length} chờ xác nhận`));
    return { exitCode, data, pending, blockingPending, renderedPath: outPath };
  }

  const payload = {
    total: data.decisions.length,
    pending: pending.map((d) => d.id),
    decisions: data.decisions,
  };
  if (asJson) {
    stdout(JSON.stringify(payload, null, 2));
  } else if (pending.length === 0) {
    stdout(`\n${green('OK')} Tất cả ${data.decisions.length} quyết định đã được xác nhận.\n`);
  } else {
    stdout(bold(`\nQuyết định chờ xác nhận — ${pending.length}/${data.decisions.length}\n`));
    for (const d of [...pending].sort((a, b) => (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0))) {
      const tag = d.severity === 'blocking' ? red('CHẶN  ') : d.severity === 'urgent' ? yellow('GẤP   ') : dim('SỚM   ');
      stdout(`${tag} ${bold(d.id)} ${d.title}`);
      stdout(`        ${dim('đang chặn: ' + d.blocks)}`);
      if (d.recommended) stdout(`        ${dim('-> đề xuất: ' + optionLabel(d, d.recommended))}`);
      stdout('');
    }
    stdout(dim(`Xác nhận qua dashboard, hoặc điền answer.optionId + answer.confirmedBy trong decisions.json`));
  }

  return { exitCode, data, pending, blockingPending, ...(asJson ? { json: payload } : {}) };
}

function main(argv = process.argv.slice(2)) {
  const result = runDecisions({ root: ROOT, argv });
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
  return result;
}

if (require.main === module) {
  main();
}

module.exports = { ROOT, loadDecisions, runDecisions, main };
