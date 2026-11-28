'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { loadConfig } = require('./config');
const { SCHEMA_VERSION, LearnerError } = require('./learner-constants');
const { resolveAndValidateRepoPath } = require('./learner-paths');
const { loadCatalog } = require('./learner-catalog-load');
const { loadAndValidateReviewArtifact, validateReviewCandidates } = require('./learner-apply-validate');
const { checkReplayOrConflict, verifyStaleHashes } = require('./learner-apply-verify');
const { applyCandidateMutations, writeKnowledgeAtomically } = require('./learner-apply-mutate');

/**
 * Batch Apply Transaction:
 *   1. Validate review artifact & đường dẫn own.
 *   2. Khóa độc quyền wx (knowledge.lock) khi không phải dryRun.
 *   3. Reload catalog/knowledge, kiểm tra Replay No-op / Conflict, đối chiếu snapshotHash & sourceHash.
 *   4. Validate toàn bộ batch trước khi ghi (cap 25, schema, dedup, length, redaction).
 *   5. Cấp ID đơn điệu (PDH-001 / PPA-001) và ghi nguyên tử qua temp sibling + fsync + rename.
 */
function applyReviewedCandidates(root, reviewInput, options = {}) {
  const cfg = { ...loadConfig(root), ...options };
  const dryRun = Boolean(options.dryRun);

  const reviewObj = loadAndValidateReviewArtifact(root, reviewInput, cfg);
  const learningRelDir = `${cfg.testCasesDir || 'test-cases'}/_learning`;
  const { absPath: learningAbsDir } = resolveAndValidateRepoPath(root, learningRelDir, { requireOwn: true });
  const knowledgeAbsPath = path.join(learningAbsDir, 'knowledge.json');
  const lockAbsPath = path.join(learningAbsDir, 'knowledge.lock');

  const { actionable, skipped } = validateReviewCandidates(reviewObj);

  let lockFd = null;
  let tempAbsPath = null;
  const fsOps = options.fsAdapter || fs;

  try {
    if (!dryRun && actionable.length > 0) {
      fsOps.mkdirSync(learningAbsDir, { recursive: true });
      try {
        lockFd = fsOps.openSync(lockAbsPath, 'wx');
        fsOps.writeFileSync(
          lockFd,
          JSON.stringify({ pid: process.pid, createdAt: new Date().toISOString() }),
          'utf8',
        );
      } catch (err) {
        if (err && err.code === 'EEXIST') {
          throw new LearnerError(
            `Không thể lấy khoá ghi "${path.relative(root, lockAbsPath).replace(/\\/g, '/')}" (đang có tiến trình khác chạy hoặc lock cũ bị sót sau sự cố).`,
            'LOCK_CONTENTION',
          );
        }
        throw new LearnerError(`Lỗi khi tạo file lock: ${err.message}`, 'LOCK_ERROR');
      }
    }

    const currentCatalog = loadCatalog(root, { ...cfg, requireOwnOverlay: true });
    const knowledge = JSON.parse(JSON.stringify(currentCatalog.project));
    const processedMap = new Map(knowledge.processed.map((p) => [p.fingerprint, p]));

    const replayNoOpReport = checkReplayOrConflict({
      actionable,
      processedMap,
      reviewObj,
      currentCatalog,
      dryRun,
      skipped,
    });
    if (replayNoOpReport) return replayNoOpReport;

    verifyStaleHashes({ root, cfg, options, reviewObj, currentCatalog, actionable });

    const { appliedItems, rejectedItems } = applyCandidateMutations({
      actionable,
      knowledge,
      processedMap,
      currentCatalog,
    });

    if (!dryRun && (appliedItems.length > 0 || rejectedItems.length > 0)) {
      writeKnowledgeAtomically({
        fsOps,
        learningAbsDir,
        knowledgeAbsPath,
        knowledge,
        setTempPath: (p) => { tempAbsPath = p; },
      });
    }

    const updatedCatalog = dryRun
      ? currentCatalog
      : loadCatalog(root, { ...cfg, requireOwnOverlay: true });

    return {
      schemaVersion: SCHEMA_VERSION,
      mode: dryRun ? 'apply-dry-run' : 'apply',
      replayNoOp: false,
      scope: reviewObj.scope || null,
      snapshotHash: updatedCatalog.snapshotHash,
      sourceHash: reviewObj.sourceHash,
      catalogStats: updatedCatalog.stats,
      proposed: [],
      needsReview: [],
      rejected: rejectedItems,
      applied: appliedItems,
      skipped,
      errors: [],
    };
  } finally {
    if (tempAbsPath && fsOps.existsSync(tempAbsPath)) {
      try { fsOps.unlinkSync(tempAbsPath); } catch { /* ignore */ }
    }
    if (lockFd !== null) {
      try { fsOps.closeSync(lockFd); } catch { /* ignore */ }
      try { if (fsOps.existsSync(lockAbsPath)) fsOps.unlinkSync(lockAbsPath); } catch { /* ignore */ }
    }
  }
}

module.exports = { applyReviewedCandidates };
