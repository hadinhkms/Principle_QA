'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SCHEMA_VERSION, LearnerError } = require('./learner-constants');
const { stripBomAndNormalizeLf } = require('./learner-text');

/**
 * Kiểm tra một đường dẫn không thoát khỏi repo root (kể cả qua symlink/junction)
 * và nếu kiểm tra vùng `own`, xác nhận nằm trong nhóm `own` của sync-manifest.json.
 */
function resolveAndValidateRepoPath(root, relPath, options = {}) {
  const realRoot = fs.realpathSync(root);
  const targetAbs = path.resolve(realRoot, relPath);

  let probe = targetAbs;
  const tailSegments = [];
  while (!fs.existsSync(probe)) {
    const parent = path.dirname(probe);
    if (parent === probe) break;
    tailSegments.unshift(path.basename(probe));
    probe = parent;
  }
  const realExisting = fs.realpathSync(probe);
  const resolvedReal = tailSegments.length > 0 ? path.join(realExisting, ...tailSegments) : realExisting;

  const relFromRoot = path.relative(realRoot, resolvedReal).replace(/\\/g, '/');
  if (relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) {
    throw new LearnerError(
      `Đường dẫn "${relPath}" trỏ ra ngoài phạm vi repo root (phát hiện symlink/junction hoặc path traversal).`,
      'PATH_ESCAPES_ROOT',
    );
  }

  if (options.requireOwn) {
    const manifestPath = path.join(realRoot, 'sync-manifest.json');
    if (fs.existsSync(manifestPath)) {
      let manifest;
      try {
        manifest = JSON.parse(stripBomAndNormalizeLf(fs.readFileSync(manifestPath, 'utf8')));
      } catch (err) {
        throw new LearnerError(`Không đọc được sync-manifest.json: ${err.message}`, 'INVALID_MANIFEST');
      }
      const ownPaths = (manifest.own || []).map((item) =>
        String(item.path || '')
          .replace(/\\/g, '/')
          .replace(/\/+$/, ''),
      );
      const normalizedRel = relFromRoot.replace(/\/+$/, '');
      const isInsideOwn = ownPaths.some(
        (ownP) => ownP && (normalizedRel === ownP || normalizedRel.startsWith(`${ownP}/`)),
      );
      if (!isInsideOwn) {
        throw new LearnerError(
          `Đường dẫn lưu trữ bài học "${relFromRoot}" không thuộc vùng "own" trong sync-manifest.json. Cấm ghi bài học vào vùng ship/seed.`,
          'STORAGE_NOT_IN_OWN',
        );
      }
    }
  }

  return { absPath: resolvedReal, relPath: relFromRoot };
}

function emptyProjectKnowledge() {
  return {
    schemaVersion: SCHEMA_VERSION,
    nextIds: { DH: 1, PA: 1 },
    entries: [],
    processed: [],
    graduations: [],
  };
}

module.exports = {
  resolveAndValidateRepoPath,
  emptyProjectKnowledge,
};
