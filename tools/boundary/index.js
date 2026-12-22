#!/usr/bin/env node
'use strict';
/**
 * Kiểm tra sync-manifest.json có còn khớp với thực tế repo không.
 *
 *   node tools/boundary            in phân loại + vấn đề
 *   node tools/boundary --strict   exit 1 khi có vấn đề (dùng cho CI)
 *   node tools/boundary --json
 *
 * Bắt 5 loại sai:
 *   1. Path khai trong manifest nhưng không tồn tại  -> manifest đã cũ
 *   2. Path nằm ở hơn một nhóm                       -> mâu thuẫn
 *   3. Path `own` nằm trong path `ship`              -> sẽ bị ghi đè khi sync
 *   4. Thư mục/file chưa được phân loại              -> ai đó thêm mà quên khai
 *   5. Nhóm `own` lệch với FORBIDDEN của Hub         -> hai bên nói khác nhau
 *
 * Zero dependency, giống tools/qa.
 */

const fs = require('node:fs');
const path = require('node:path');
const { norm, isUnder, inventory, scanBusinessDirs } = require('./scan');
const { crossCheckHub } = require('./hub-check');
const { CATEGORIES, red, countByCategory, printHuman } = require('./format');

const ROOT = path.resolve(__dirname, '..', '..');
// Tên file manifest để riêng: mọi hàm nhận `root` nên không được chốt cứng đường dẫn
// tuyệt đối, nếu không tool chỉ chạy đúng cho repo chứa chính nó.
const MANIFEST_FILE = 'sync-manifest.json';
const manifestPathOf = (root) => path.join(root, MANIFEST_FILE);

function loadManifest(root = ROOT) {
  const manifest = manifestPathOf(root);
  if (!fs.existsSync(manifest)) {
    return { error: `Không thấy ${path.relative(root, manifest)}` };
  }
  try {
    return { manifest: JSON.parse(fs.readFileSync(manifest, 'utf8').replace(/^﻿/, '')) };
  } catch (err) {
    return { error: `${MANIFEST_FILE} không phải JSON hợp lệ: ${err.message}` };
  }
}

function analyse(manifest, root = ROOT) {
  const problems = [];
  const declared = new Map(); // path -> [categories]

  for (const cat of CATEGORIES) {
    for (const item of manifest[cat] || []) {
      const p = norm(item.path);
      if (!declared.has(p)) declared.set(p, []);
      declared.get(p).push(cat);
      // `optional` chỉ có hiệu lực ở nhóm own: liên kết cục bộ (junction) không commit nên máy khác và CI không có.
      const mayBeAbsent = cat === 'own' && item.optional === true;
      if (!mayBeAbsent && !fs.existsSync(path.join(root, p))) {
        problems.push({
          kind: 'path-khong-ton-tai',
          severity: 'major',
          where: p,
          message: `Manifest khai "${p}" ở nhóm ${cat} nhưng path không tồn tại.`,
        });
      }
    }
  }

  for (const [p, cats] of declared) {
    if (cats.length > 1) {
      problems.push({
        kind: 'path-o-nhieu-nhom',
        severity: 'blocker',
        where: p,
        message: `"${p}" được khai ở cả ${cats.join(' và ')}. Phải chọn đúng một nhóm.`,
      });
    }
  }

  const shipPaths = (manifest.ship || []).map((i) => norm(i.path));
  for (const item of manifest.own || []) {
    const p = norm(item.path);
    const parent = shipPaths.find((s) => p !== s && isUnder(p, s));
    if (parent) {
      problems.push({
        kind: 'own-nam-trong-ship',
        severity: 'blocker',
        where: p,
        message: `"${p}" là business nhưng nằm trong "${parent}" (nhóm ship) -> sẽ bị ghi đè khi sync.`,
      });
    }
  }

  scanBusinessDirs(manifest, root, problems);

  const classified = (p) => {
    for (const d of declared.keys()) if (isUnder(p, d)) return true;
    return false;
  };
  const unclassified = inventory([...declared.keys()], root).filter((p) => !classified(p));
  for (const p of unclassified) {
    problems.push({
      kind: 'chua-phan-loai',
      severity: 'major',
      where: p,
      message: `"${p}" chưa được phân loại vào ship/seed/own trong sync-manifest.json.`,
    });
  }

  return { problems, declared };
}

const KNOWN_FLAGS = new Set(['--json', '--strict']);

function main(opts = {}) {
  const root = opts.root ? path.resolve(opts.root) : ROOT;
  const args = Array.isArray(opts.argv) ? opts.argv : process.argv.slice(2);
  process.exitCode = 0;
  // Cờ gõ sai mà bị nuốt im lặng nghĩa là gate tắt vĩnh viễn: `--stict` sẽ luôn exit 0.
  const unknown = args.filter((a) => a.startsWith('-') && !KNOWN_FLAGS.has(a));
  if (unknown.length > 0) {
    console.error(red(`Cờ không hợp lệ: ${unknown.join(', ')}. Chỉ nhận: --json, --strict`));
    process.exitCode = 2;
    return 2;
  }
  const asJson = args.includes('--json');
  const strict = args.includes('--strict');

  const { manifest, error } = loadManifest(root);
  if (error) {
    console.error(red(error));
    process.exitCode = 2;
    return 2;
  }

  const { problems } = analyse(manifest, root);
  const hub = crossCheckHub(manifest, root);
  if (hub && hub.missing.length > 0) {
    problems.push({
      kind: 'lech-voi-forbidden-cua-hub',
      severity: 'blocker',
      where: hub.hubScript,
      message: `Nhóm own có ${hub.missing.join(', ')} nhưng FORBIDDEN_SYNC_MODULES của Hub chưa có -> Hub có thể ghi đè business.`,
    });
  }
  if (hub && hub.notCompared) {
    problems.push({
      kind: 'khong-doi-chieu-duoc-hub',
      severity: 'major',
      where: hub.hubScript,
      message: '0 mục có hubModule để đối chiếu với Hub. sync-manifest.json cần khai hubModule cho các mục own.',
    });
  }

  if (asJson) {
    console.log(JSON.stringify({ problems, hub, counts: countByCategory(manifest) }, null, 2));
  } else {
    printHuman(manifest, problems, hub);
  }

  const hasBlocking = problems.some((p) => p.severity === 'blocker' || p.severity === 'major');
  if (strict && hasBlocking) process.exitCode = 1;
  return process.exitCode || 0;
}

if (require.main === module) main();

module.exports = {
  analyse,
  loadManifest,
  crossCheckHub,
  countByCategory,
  main,
  MANIFEST_FILE,
  CATEGORIES,
};
