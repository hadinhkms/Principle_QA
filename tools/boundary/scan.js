'use strict';

const fs = require('node:fs');
const path = require('node:path');

/** Thư mục/file không thuộc phạm vi phân loại. */
const IGNORED = new Set([
  'node_modules', '.git', 'playwright-report', 'test-results', 'blob-report', '.auth',
  'sync-manifest.json', 'package.json', 'package-lock.json', '.env',
  '.ai', 'ai', 'scratch', 'tmp', '.claude',
]);

const BUSINESS_DIR_NAMES = new Set(['requirements', 'test-cases', 'data', 'tests', 'pages']);
const MAX_DEPTH = 8;

function norm(p) {
  return p.replace(/\\/g, '/').replace(/\/+$/, '');
}

/** a có nằm trong b không (b là thư mục cha). */
function isUnder(a, b) {
  return a === b || a.startsWith(b + '/');
}

/**
 * Liệt kê các mục cần phân loại. Tự động đi sâu vào thư mục nào có path được khai
 * bên trong nó, thay vì hard-code danh sách thư mục bị chia đôi.
 */
function inventory(declaredPaths, root) {
  const out = [];
  const hasDeclaredInside = (rel) => declaredPaths.some((d) => d !== rel && isUnder(d, rel));
  const walk = (rel) => {
    const abs = rel ? path.join(root, rel) : root;
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      if (IGNORED.has(entry.name)) continue;
      const child = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory() && hasDeclaredInside(child)) walk(child);
      else out.push(child);
    }
  };
  walk('');
  return out;
}

/**
 * Quét riêng những tên thư mục mà Hub cấm sync, ở mọi độ sâu bên trong ship/seed.
 */
function scanBusinessDirs(manifest, root, problems) {
  const syncedRoots = [...(manifest.ship || []), ...(manifest.seed || [])].map((i) => norm(i.path));
  const ownPaths = (manifest.own || []).map((i) => norm(i.path));
  // Khai `own` là khai có chủ ý cho cả cây bên dưới. So khớp ĐÚNG BẰNG sẽ báo động giả
  // với mọi thư mục con, buộc người dùng khai thừa từng cái mới dập được.
  const isDeclaredOwn = (p) => ownPaths.some((o) => isUnder(p, o));
  const seenBusiness = new Set();

  const scanForBusiness = (rel, depth = 0) => {
    const abs = path.join(root, rel);
    let entries;
    try {
      entries = fs.readdirSync(abs, { withFileTypes: true });
    } catch {
      return;
    }
    if (depth >= MAX_DEPTH) {
      // Cắt im lặng cũng là một chế độ fail-open. Nói ra chỗ đã ngừng.
      problems.push({
        kind: 'quet-business-bi-cat-do-qua-sau',
        severity: 'minor',
        where: rel,
        message: `Ngừng quét ở độ sâu ${MAX_DEPTH}; thư mục business sâu hơn sẽ không được kiểm.`,
      });
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || IGNORED.has(entry.name)) continue;
      const child = norm(`${rel}/${entry.name}`);
      if (isDeclaredOwn(child)) continue; // đã khai own -> cả cây bên dưới là có chủ ý
      if (BUSINESS_DIR_NAMES.has(entry.name) && !seenBusiness.has(child)) {
        seenBusiness.add(child);
        problems.push({
          kind: 'business-nam-trong-vung-sync',
          severity: 'blocker',
          where: child,
          message:
            `"${child}" mang tên thư mục business (${entry.name}) nhưng nằm trong vùng được ` +
            'sync -> Hub sẽ ghi đè lên nó.',
        });
      }
      scanForBusiness(child, depth + 1);
    }
  };

  // Đặt tên `syncedRoot`: dùng lại `root` ở đây sẽ che mất tham số `root` của hàm,
  // và mọi path bên trong vòng lặp sẽ tính từ nhầm gốc.
  for (const syncedRoot of syncedRoots) {
    const abs = path.join(root, syncedRoot);
    // `.` (gốc repo) khai là ship thì norm() phải cho ra chuỗi rỗng, nếu không mọi
    // `where` sinh ra sẽ mang tiền tố "./" và không khớp được với mục own nào.
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
      scanForBusiness(syncedRoot === '.' ? '' : syncedRoot);
    }
  }
}

module.exports = {
  IGNORED,
  norm,
  isUnder,
  inventory,
  scanBusinessDirs,
};
