'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { norm } = require('./scan');

const DEFAULT_ROOT = path.resolve(__dirname, '..', '..');

/**
 * Đối chiếu nhóm `own` với FORBIDDEN_SYNC_MODULES của Hub, nếu tìm thấy Hub.
 * Hằng số này từng nằm trong sync-satellites.js, sau được tách sang lib/sync-manifest.js.
 * Dò cả hai nơi: chỉ tìm đúng một file rồi bỏ cuộc sẽ khiến lớp kiểm tra này im lặng
 * không chạy, đúng lúc nó cần báo động nhất.
 */
function crossCheckHub(manifest, root = DEFAULT_ROOT) {
  const candidates = process.env.HUB_SYNC_SCRIPT
    ? [process.env.HUB_SYNC_SCRIPT]
    : [
        path.resolve(root, '..', '_Automation-Project', 'scripts', 'lib', 'sync-manifest.js'),
        path.resolve(root, '..', '_Automation-Project', 'scripts', 'sync-satellites.js'),
      ];

  let hubScript = null;
  let m = null;
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const found = fs
      .readFileSync(file, 'utf8')
      .match(/const\s+FORBIDDEN_SYNC_MODULES\s*=\s*\[([^\]]*)\]/);
    if (found) {
      hubScript = file;
      m = found;
      break;
    }
  }
  if (!m) return null;
  // Đọc cả nháy đơn lẫn nháy kép: một lần Prettier đổi singleQuote ở Hub không được
  // phép làm CI của mọi satellite đỏ cùng lúc vì hiểu nhầm là Hub chưa cấm gì.
  const forbidden = new Set(
    (m[1].match(/['"`]([^'"`]+)['"`]/g) || []).map((x) => x.slice(1, -1)),
  );

  // Chỉ đối chiếu những mục có khai `hubModule`. Suy ra từ đường dẫn sẽ sai:
  // `playwright/tests/pages` có segment đầu là `playwright`, nhưng thứ Hub cấm là `pages`.
  const mapped = (manifest.own || []).filter((i) => i.hubModule);
  // 0 mục được đối chiếu KHÔNG phải là "đối chiếu đạt". Một vòng lặp không chạy lần nào
  // mà in ra OK là đúng loại lỗi im lặng nguy hiểm nhất.
  if (mapped.length === 0) {
    return { hubScript, forbidden: [...forbidden], mapped: [], missing: [], notCompared: true };
  }
  const missing = mapped.filter((i) => !forbidden.has(i.hubModule)).map((i) => i.hubModule);
  return {
    hubScript,
    forbidden: [...forbidden],
    mapped: mapped.map((i) => `${norm(i.path)} -> ${i.hubModule}`),
    missing,
  };
}

module.exports = { crossCheckHub };
