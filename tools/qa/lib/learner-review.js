'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { loadConfig } = require('./config');
const { SCHEMA_VERSION, MAX_SIGNALS, LearnerError } = require('./learner-constants');
const { computeScopeSourceHash } = require('./learner-text');
const { resolveAndValidateRepoPath } = require('./learner-paths');
const { loadCatalog } = require('./learner-catalog-load');
const { collectDiff } = require('./learner-git');
const { extractSignalsFromDiff } = require('./learner-signals-diff');
const { extractSignalsFromDecisions } = require('./learner-signals-decisions');
const { evaluateGatekeeper } = require('./learner-gatekeeper');
const { applyReviewedCandidates } = require('./learner-apply');

function learn(root, options = {}) {
  const cfg = { ...loadConfig(root), ...options };

  if (options.apply) {
    if (!options.review) {
      throw new LearnerError('Chế độ --apply bắt buộc phải chỉ định --review=<path>.', 'MISSING_REVIEW_FLAG');
    }
    return applyReviewedCandidates(root, options.review, cfg);
  }

  const catalog = loadCatalog(root, cfg);
  let diffResult;
  if (options.diffText !== undefined) {
    diffResult = {
      diffText: options.diffText,
      skipped: [],
      scope: {
        mode: options.since ? 'since' : 'injected-diff',
        since: options.since || null,
        resolvedBaseSha: 'injected',
        layout: {
          requirementsDir: cfg.requirementsDir,
          testCasesDir: cfg.testCasesDir,
          projectDir: cfg.projectDir,
          ignoreSpecs: cfg.ignoreSpecs,
        },
        untrackedSkippedCount: 0,
        untrackedFiles: [],
      },
    };
  } else {
    diffResult = collectDiff(root, cfg);
  }

  const diffExtracted = extractSignalsFromDiff(diffResult, { ...cfg, root });
  const decExtracted = extractSignalsFromDecisions(root);

  const allSignals = [...diffExtracted.signals, ...decExtracted.signals];
  if (allSignals.length > MAX_SIGNALS) {
    throw new LearnerError(`Tổng số tín hiệu (${allSignals.length}) vượt quá giới hạn ${MAX_SIGNALS}.`, 'SIGNAL_LIMIT_EXCEEDED');
  }

  const sourceHash = computeScopeSourceHash(allSignals);
  const evaluated = evaluateGatekeeper(allSignals, catalog);
  const allSkipped = [...diffExtracted.skipped, ...decExtracted.skipped];

  return {
    schemaVersion: SCHEMA_VERSION,
    mode: options.dryRun ? 'preview-dry-run' : 'preview',
    scope: diffResult.scope,
    snapshotHash: catalog.snapshotHash,
    sourceHash,
    catalogStats: catalog.stats,
    proposed: evaluated.proposed,
    needsReview: evaluated.needsReview,
    rejected: evaluated.rejected,
    applied: [],
    skipped: allSkipped,
    errors: [],
  };
}

function buildReviewArtifact(learnReport) {
  const clonedCandidates = JSON.parse(
    JSON.stringify([...(learnReport.proposed || []), ...(learnReport.needsReview || [])]),
  );
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    scope: learnReport.scope ? JSON.parse(JSON.stringify(learnReport.scope)) : null,
    snapshotHash: learnReport.snapshotHash,
    sourceHash: learnReport.sourceHash,
    candidates: clonedCandidates,
  };
}

function resolveAndValidateReviewOutputPath(root, outputFlag, options = {}) {
  if (!outputFlag || typeof outputFlag !== 'string' || !outputFlag.trim()) {
    throw new LearnerError('Cờ --output thiếu đường dẫn file đích.', 'INVALID_OUTPUT_PATH');
  }
  const testCasesDir = String(options.testCasesDir || 'test-cases')
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '');
  const learningRelDir = `${testCasesDir}/_learning`;

  const validatedLearning = resolveAndValidateRepoPath(root, learningRelDir, { requireOwn: true });
  const validatedOut = resolveAndValidateRepoPath(root, outputFlag.trim(), { requireOwn: true });

  const relToLearning = path.relative(validatedLearning.absPath, validatedOut.absPath).replace(/\\/g, '/');
  if (!relToLearning || relToLearning.startsWith('..') || path.isAbsolute(relToLearning)) {
    throw new LearnerError(`Đường dẫn --output phải nằm bên trong "${learningRelDir}": ${outputFlag}`, 'OUTPUT_OUTSIDE_LEARNING_DIR');
  }

  const baseLower = path.basename(validatedOut.absPath).toLowerCase();
  if (
    baseLower === 'knowledge.json' ||
    baseLower === 'knowledge.lock' ||
    baseLower === 'knowledge' ||
    baseLower === 'lock' ||
    baseLower.endsWith('.lock') ||
    baseLower.startsWith('knowledge.json.')
  ) {
    throw new LearnerError(
      `Đường dẫn --output không được trùng với file hệ thống (knowledge.json / knowledge.lock): ${outputFlag}`,
      'OUTPUT_RESERVED_FILENAME',
    );
  }

  if (fs.existsSync(validatedOut.absPath)) {
    throw new LearnerError(
      `File review artifact đã tồn tại: ${outputFlag}. Vui lòng dùng tên file khác để giữ công review cũ.`,
      'OUTPUT_ALREADY_EXISTS',
    );
  }

  return validatedOut;
}

function exportReviewArtifact(root, outputFlag, learnReport, options = {}) {
  const validatedOut = resolveAndValidateReviewOutputPath(root, outputFlag, options);
  const artifact = buildReviewArtifact(learnReport);
  const parentDir = path.dirname(validatedOut.absPath);
  fs.mkdirSync(parentDir, { recursive: true });
  resolveAndValidateRepoPath(root, path.relative(fs.realpathSync(root), parentDir), { requireOwn: true });
  try {
    fs.writeFileSync(validatedOut.absPath, `${JSON.stringify(artifact, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
    });
  } catch (err) {
    if (err && err.code === 'EEXIST') {
      throw new LearnerError(
        `File review artifact đã tồn tại: ${outputFlag}. Vui lòng dùng tên file khác để giữ công review cũ.`,
        'OUTPUT_ALREADY_EXISTS',
      );
    }
    throw new LearnerError(`Không thể ghi review artifact "${outputFlag}": ${err.message}`, 'OUTPUT_IO_ERROR');
  }
  return {
    outputPath: validatedOut.relPath,
    artifact,
  };
}

module.exports = {
  learn,
  buildReviewArtifact,
  resolveAndValidateReviewOutputPath,
  exportReviewArtifact,
};
