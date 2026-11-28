'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { AUTOMATION_ALIASES } = require('./sources-constants');

/** Doc file va chuan hoa CRLF + BOM. Repo Windows rat hay co CRLF. */
function readText(file) {
  return fs
    .readFileSync(file, 'utf8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n');
}

/** Front-matter phẳng `key: value`. Đủ dùng và không cần thư viện YAML. */
function parseFrontMatter(text) {
  if (!text.startsWith('---')) return { data: {}, body: text, offset: 0 };
  const end = text.indexOf('\n---', 3);
  if (end === -1) return { data: {}, body: text, offset: 0 };
  const raw = text.slice(3, end);
  const body = text.slice(end + 4);
  const data = {};
  for (const line of raw.split('\n')) {
    const m = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
    if (m) data[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return { data, body, offset: text.slice(0, end + 4).split('\n').length - 1 };
}

/**
 * Chuẩn hoá cột Automation. Trả về null khi không nhận ra, để commands.js báo thành finding.
 */
function normalizeAutomation(raw) {
  const original = String(raw || '').trim();
  const undecorated = original.replace(/[*`_~]/g, '').trim();
  const cleaned = undecorated
    .replace(/[^\p{L}\p{N}\/ ]/gu, ' ')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!cleaned) return { value: undecorated ? null : '', raw: original };
  const hit = AUTOMATION_ALIASES.get(cleaned);
  return { value: hit || null, raw: original };
}

/** Tách các dòng dữ liệu của bảng markdown nằm dưới một heading. */
function tableRowsUnder(lines, headingRe) {
  const out = [];
  let inSection = false;
  for (const line of lines) {
    if (/^#{2,3}\s/.test(line)) inSection = headingRe.test(line);
    if (!inSection) continue;
    if (!line.trim().startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 2) continue;
    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
    out.push(cells);
  }
  return out;
}

function listMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.md') && f.toLowerCase() !== 'readme.md')
    .map((f) => path.join(dir, f));
}

module.exports = {
  readText,
  parseFrontMatter,
  normalizeAutomation,
  tableRowsUnder,
  listMarkdown,
};
