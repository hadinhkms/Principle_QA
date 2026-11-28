'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { loadConfig } = require('./config');
const { MAX_DIFF_BYTES, LearnerError } = require('./learner-constants');
const { resolveAndValidateRepoPath } = require('./learner-paths');
const { runGit, classifyRepoFile } = require('./learner-git-exec');

/**
 * Thu thập Git diff an toàn (không dùng shell, hỗ trợ NUL-delimited path inventory).
 */
function collectDiff(root, options = {}) {
  const cfg = { ...loadConfig(root), ...options };

  for (const dirRel of [cfg.requirementsDir, cfg.testCasesDir, cfg.projectDir]) {
    if (dirRel && fs.existsSync(path.join(root, dirRel))) {
      resolveAndValidateRepoPath(root, dirRel);
    }
  }

  const checkRepo = runGit(root, ['rev-parse', '--is-inside-work-tree'], options);
  if (checkRepo.status !== 0 || checkRepo.stdout.trim() !== 'true') {
    throw new LearnerError(
      `Thư mục "${root}" không phải là một Git repository hợp lệ: ${checkRepo.stderr.trim()}`,
      'NOT_A_GIT_REPO',
    );
  }

  let baseSha = null;
  let scopeMode = 'working-tree';
  const sinceRef = options.since !== undefined && options.since !== null ? String(options.since).trim() : null;

  if (sinceRef !== null) {
    if (!sinceRef || sinceRef.startsWith('-')) {
      throw new LearnerError(`Giá trị --since không hợp lệ: "${options.since}"`, 'INVALID_SINCE_REF');
    }
    const rev = runGit(root, ['rev-parse', '--verify', '--end-of-options', `${sinceRef}^{commit}`], options);
    if (rev.status !== 0) {
      throw new LearnerError(
        `Không tìm thấy Git ref "${sinceRef}": ${rev.stderr.trim() || 'ref không tồn tại'}`,
        'UNKNOWN_GIT_REF',
      );
    }
    baseSha = rev.stdout.trim();
    scopeMode = 'since';
  } else {
    const headRev = runGit(root, ['rev-parse', '--verify', 'HEAD^{commit}'], options);
    if (headRev.status === 0 && headRev.stdout.trim()) {
      baseSha = headRev.stdout.trim();
      scopeMode = 'working-tree';
    } else {
      const emptyTree = runGit(root, ['hash-object', '-t', 'tree', '--stdin'], {
        ...options,
        stdinBuffer: Buffer.alloc(0),
      });
      if (emptyTree.status !== 0) {
        throw new LearnerError(`Không tạo được empty tree SHA: ${emptyTree.stderr.trim()}`, 'GIT_EMPTY_TREE_ERROR');
      }
      baseSha = emptyTree.stdout.trim();
      scopeMode = 'unborn-head';
    }
  }

  const pathspecs = [cfg.requirementsDir || 'requirements', cfg.testCasesDir || 'test-cases'];
  const projDir = cfg.projectDir || 'playwright';
  if (projDir === '.') pathspecs.push('.');
  else pathspecs.push(projDir);

  const untrackedRes = runGit(
    root,
    ['ls-files', '--others', '--exclude-standard', '-z', '--', ...pathspecs],
    options,
  );
  const untrackedRaw = untrackedRes.rawStdout.toString('utf8').split('\0').filter(Boolean);
  const untrackedEligible = [];
  for (const uFile of untrackedRaw) {
    const cls = classifyRepoFile(uFile, cfg);
    if (cls.eligible) untrackedEligible.push(uFile.replace(/\\/g, '/'));
  }

  const statusRes = runGit(
    root,
    ['diff', '--name-status', '--no-renames', '--no-ext-diff', '--no-color', '-z', baseSha, '--', ...pathspecs],
    options,
  );
  if (statusRes.status !== 0) {
    throw new LearnerError(`Lỗi khi lấy danh sách diff từ Git: ${statusRes.stderr.trim()}`, 'GIT_DIFF_ERROR');
  }

  const tokens = statusRes.rawStdout.toString('utf8').split('\0').filter(Boolean);
  const changedItems = [];
  for (let i = 0; i < tokens.length; i += 2) {
    const st = tokens[i];
    const filePath = tokens[i + 1];
    if (!st || !filePath) continue;
    changedItems.push({ status: st[0], file: filePath.replace(/\\/g, '/') });
  }

  const skipped = [];
  const diffChunks = [];
  let totalDiffBytes = 0;

  for (const item of changedItems) {
    const cls = classifyRepoFile(item.file, cfg);
    if (!cls.eligible) {
      if (cls.skipReason) skipped.push({ file: item.file, reason: cls.skipReason });
      continue;
    }

    resolveAndValidateRepoPath(root, item.file);

    if (item.status === 'D') {
      skipped.push({ file: item.file, reason: 'deleted-file' });
      continue;
    }

    const fileDiff = runGit(
      root,
      [
        'diff',
        '--no-ext-diff',
        '--no-textconv',
        '--no-color',
        '--no-renames',
        '--unified=8',
        baseSha,
        '--',
        item.file,
      ],
      options,
    );
    if (fileDiff.status !== 0) {
      throw new LearnerError(`Lỗi diff file "${item.file}": ${fileDiff.stderr.trim()}`, 'GIT_FILE_DIFF_ERROR');
    }

    const chunkBuf = fileDiff.rawStdout;
    totalDiffBytes += chunkBuf.length;
    if (totalDiffBytes > MAX_DIFF_BYTES) {
      throw new LearnerError(
        `Tổng dung lượng diff (${totalDiffBytes} bytes) vượt quá giới hạn an toàn (${MAX_DIFF_BYTES} bytes / 8 MiB).`,
        'DIFF_SIZE_LIMIT_EXCEEDED',
      );
    }

    const chunkText = chunkBuf.toString('utf8');
    if (/^Binary files .* differ$/m.test(chunkText) || chunkBuf.includes(0)) {
      skipped.push({ file: item.file, reason: 'binary-file' });
      continue;
    }

    if (chunkText.trim()) diffChunks.push(chunkText);
  }

  return {
    diffText: diffChunks.join('\n'),
    totalDiffBytes,
    skipped,
    scope: {
      mode: scopeMode,
      since: sinceRef,
      resolvedBaseSha: baseSha,
      layout: {
        requirementsDir: cfg.requirementsDir,
        testCasesDir: cfg.testCasesDir,
        projectDir: cfg.projectDir,
        ignoreSpecs: cfg.ignoreSpecs,
      },
      untrackedSkippedCount: untrackedEligible.length,
      untrackedFiles: untrackedEligible,
    },
  };
}

module.exports = { collectDiff };
