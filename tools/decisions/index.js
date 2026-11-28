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
const DATA = path.join(ROOT, 'decisions.json');
const OUT = path.join(ROOT, 'DECISIONS.md');

const COLOR = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (COLOR ? `\u001b[${code}m${s}\u001b[0m` : s);
const red = (s) => c('31', s);
const yellow = (s) => c('33', s);
const green = (s) => c('32', s);
const dim = (s) => c('2', s);
const bold = (s) => c('1', s);

const KNOWN_SEVERITY = new Set(Object.keys(SEVERITY_RANK));

function load() {
  if (!fs.existsSync(DATA)) {
    console.error(red(`Không thấy ${path.relative(ROOT, DATA)}`));
    process.exit(2);
  }
  let data;
  try {
    data = JSON.parse(fs.readFileSync(DATA, 'utf8').replace(/^﻿/, ''));
  } catch (err) {
    console.error(red(`decisions.json không phải JSON hợp lệ: ${err.message}`));
    process.exit(2);
  }
  // Dashboard ghi ngược vào file này: một lần ghi dở hoặc merge hỏng phải thành lỗi
  // có địa chỉ, không phải stack trace, và tuyệt đối không phải "OK tất cả 0 quyết định".
  if (!data || typeof data !== 'object' || !Array.isArray(data.decisions)) {
    console.error(red('decisions.json thiếu mảng "decisions" — file hỏng hoặc bị ghi dở.'));
    process.exit(2);
  }
  if (data.decisions.length === 0) {
    console.error(red('decisions.json có mảng "decisions" rỗng — nhiều khả năng bị ghi đè hỏng.'));
    process.exit(2);
  }
  const bad = data.decisions.filter((d) => !d || !d.id || !KNOWN_SEVERITY.has(d.severity));
  if (bad.length > 0) {
    const ids = bad.map((d) => (d && d.id) || '(thiếu id)').join(', ');
    console.error(
      red(`decisions.json có mục sai schema: ${ids}. severity phải là ${[...KNOWN_SEVERITY].join(' | ')}.`),
    );
    process.exit(2);
  }
  return data;
}

function main() {
  const args = process.argv.slice(2);
  // Cờ gõ sai bị nuốt im lặng nghĩa là gate tắt vĩnh viễn: `--stict` sẽ luôn exit 0.
  const KNOWN_FLAGS = new Set(['--json', '--strict']);
  const unknown = args.filter((a) => a.startsWith('-') && !KNOWN_FLAGS.has(a));
  if (unknown.length > 0) {
    console.error(red(`Cờ không hợp lệ: ${unknown.join(', ')}. Chỉ nhận: --json, --strict`));
    process.exitCode = 2;
    return;
  }
  const asJson = args.includes('--json');
  const strict = args.includes('--strict');
  const command = args.find((a) => !a.startsWith('-')) || 'list';

  const data = load();
  const pending = data.decisions.filter((d) => !isAnswered(d));
  const blockingPending = pending.filter((d) => d.severity === 'blocking' || d.severity === 'urgent');

  if (command === 'render') {
    fs.writeFileSync(OUT, renderMarkdown(data) + '\n', 'utf8');
    console.log(`${green('OK')} Đã sinh ${path.relative(ROOT, OUT)} từ decisions.json`);
    console.log(dim(`   ${data.decisions.length} quyết định · ${pending.length} chờ xác nhận`));
    // `render --strict` từng return sớm và bỏ qua cổng -> dòng CI dạng đó luôn xanh.
    if (strict && blockingPending.length > 0) process.exitCode = 1;
    return;
  }

  if (command !== 'list') {
    console.error(`Lệnh không hợp lệ: ${command}. Dùng: list | render`);
    process.exitCode = 2;
    return;
  }

  if (asJson) {
    console.log(JSON.stringify({ total: data.decisions.length, pending: pending.map((d) => d.id), decisions: data.decisions }, null, 2));
  } else if (pending.length === 0) {
    console.log(`\n${green('OK')} Tất cả ${data.decisions.length} quyết định đã được xác nhận.\n`);
  } else {
    console.log(bold(`\nQuyết định chờ xác nhận — ${pending.length}/${data.decisions.length}\n`));
    for (const d of [...pending].sort((a, b) => (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0))) {
      const tag = d.severity === 'blocking' ? red('CHẶN  ') : d.severity === 'urgent' ? yellow('GẤP   ') : dim('SỚM   ');
      console.log(`${tag} ${bold(d.id)} ${d.title}`);
      console.log(`        ${dim('đang chặn: ' + d.blocks)}`);
      if (d.recommended) console.log(`        ${dim('-> đề xuất: ' + optionLabel(d, d.recommended))}`);
      console.log('');
    }
    console.log(dim(`Xác nhận qua dashboard, hoặc điền answer.optionId + answer.confirmedBy trong decisions.json`));
  }

  if (strict && blockingPending.length > 0) process.exitCode = 1;
}

main();
