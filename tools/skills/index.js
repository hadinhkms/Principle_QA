#!/usr/bin/env node
'use strict';

/**
 * QA Skills Catalog Gate (`npm run skills:check`) — Plan 19 Phase 3.
 * Zero-dependency Node.js core validator cho `.agents/skills/*`.
 *
 *   node tools/skills/index.js             kiểm tra toàn bộ skills, exit 1 khi có lỗi
 *   node tools/skills/index.js --json      xuất JSON sạch (không ANSI)
 *   node tools/skills/index.js --strict    cờ tường minh (fail-closed mặc định)
 */

const path = require('node:path');
const { validateSkillsCatalog } = require('./checks');

const ROOT = path.resolve(__dirname, '..', '..');
const COLOR = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (COLOR ? `\u001b[${code}m${s}\u001b[0m` : s);
const red = (s) => c('31', s);
const yellow = (s) => c('33', s);
const green = (s) => c('32', s);
const dim = (s) => c('2', s);
const bold = (s) => c('1', s);

const SEVERITY_RANK = { blocker: 3, major: 2, minor: 1 };

function parseArgs(argv) {
  const flags = { json: false, strict: true, skillsDir: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') flags.json = true;
    else if (arg === '--strict') flags.strict = true;
    else if (arg.startsWith('--skills-dir=')) {
      const val = arg.slice('--skills-dir='.length).trim();
      if (!val || val.startsWith('-')) {
        throw new Error('Cờ --skills-dir thiếu đường dẫn thư mục hợp lệ.');
      }
      flags.skillsDir = val;
    } else if (arg === '--skills-dir') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-') || !next.trim()) {
        throw new Error('Cờ --skills-dir thiếu đường dẫn thư mục hợp lệ.');
      }
      flags.skillsDir = next.trim();
      i += 1;
    } else {
      throw new Error(`Cờ không hợp lệ cho skills:check: ${arg}`);
    }
  }
  return flags;
}

function renderHuman(result) {
  console.log(
    bold(
      `Skills Catalog Gate — quét ${result.scannedSkills} skills (${result.scannedFiles} file .md) trong "${result.skillsDir}"`,
    ),
  );
  if (result.findings.length === 0) {
    console.log(green('  ✓ Tất cả skills hợp lệ (frontmatter, links, npm scripts, helper APIs).'));
    return;
  }

  for (const f of result.findings) {
    const badge =
      f.severity === 'blocker'
        ? red('[BLOCKER]')
        : f.severity === 'major'
          ? red('[MAJOR]')
          : yellow('[MINOR]');
    console.log(`  ${badge} ${bold(f.kind)} — ${f.where}`);
    console.log(`    ${f.message}`);
    if (f.action) console.log(`    ${dim(`-> ${f.action}`)}`);
  }
}

function main(opts = {}) {
  const rootDir = opts.root ? path.resolve(opts.root) : ROOT;
  const argv = Array.isArray(opts.argv) ? opts.argv : process.argv.slice(2);
  const preJson = argv.includes('--json');
  process.exitCode = 0;

  let flags;
  try {
    flags = parseArgs(argv);
  } catch (err) {
    if (preJson) console.log(JSON.stringify({ ok: false, error: err.message }, null, 2));
    else console.error(red(`Lỗi tham số: ${err.message}`));
    process.exitCode = 2;
    return 2;
  }

  const result = validateSkillsCatalog(rootDir, {
    skillsDir: flags.skillsDir || undefined,
  });
  const blockingCount = result.findings.filter((f) => (SEVERITY_RANK[f.severity] || 0) >= 2).length;
  const payload = { ok: blockingCount === 0, ...result, blockingCount };

  if (flags.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    renderHuman(result);
  }

  if (flags.strict && blockingCount > 0) {
    process.exitCode = 1;
    return 1;
  }
  return 0;
}

if (require.main === module) {
  main();
}

module.exports = {
  ROOT,
  parseArgs,
  validateSkillsCatalog,
  main,
};
