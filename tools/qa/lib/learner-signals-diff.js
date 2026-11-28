'use strict';

const { loadConfig } = require('./config');
const { MAX_EXCERPT_LENGTH, MAX_SIGNALS, LearnerError } = require('./learner-constants');
const { sha256, redactSensitiveText } = require('./learner-text');
const { classifyRepoFile } = require('./learner-git-exec');
const {
  isCommentOrBlankLine,
  isConfigOrEnvOnlyLine,
  parseUnifiedDiffHunks,
  analyzeRiskIndicators,
} = require('./learner-diff-parse');
const { extractSpecHunkSignal } = require('./learner-signals-spec');

const HEADING_RE = /^\s{0,3}#{2,6}\s*((?:AC|TC)-\d{3})\b\s*[:\-–—]?\s*(.*?)\s*$/;

function extractDocHunkSignal(filePath, cls, hunk, nonBlankAdded) {
  const fullHunkText = hunk.allNewAndContext.join('\n');
  const addedText = hunk.added.join('\n');

  const headings = [];
  for (const l of hunk.allNewAndContext) {
    const hm = l.match(HEADING_RE);
    if (hm) headings.push({ id: hm[1], title: hm[2] });
  }

  const tableRowsAdded = hunk.added
    .filter((l) => l.trim().startsWith('|') && !/^\s*\|[\s:-]+\|\s*$/.test(l))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()))
    .filter((cells) => cells.length >= 3 && !/^(?:Field\/rule|ID|REQ|TC)$/i.test(cells[0] || ''));

  const hasExpectedInContext =
    /\bexpected\b\s*[:|]/i.test(fullHunkText) ||
    /kết\s+quả\s+mong\s+đợi/i.test(fullHunkText) ||
    tableRowsAdded.some((cells) => cells.length >= 5 && Boolean(cells[4]));

  const riskInfo = analyzeRiskIndicators(addedText + '\n' + hunk.sectionHint);
  const hasTypeKeywordOnly =
    /\b(?:Type\s*:\s*Security|Security|Edge|Boundary|Negative)\b/i.test(addedText) &&
    riskInfo.tags.length === 0;

  const headingSummary = headings.length > 0 ? `${headings[0].id}: ${headings[0].title}` : '';
  const redactedAdded = redactSensitiveText(addedText.trim());
  const redactedContext = redactSensitiveText(fullHunkText.trim());

  const onlyHeadingAdded =
    nonBlankAdded.length === 1 && HEADING_RE.test(nonBlankAdded[0]) && !hasExpectedInContext;

  return {
    source: `git-diff:${cls.kind}`,
    file: filePath,
    line: hunk.newStart,
    targetCatalog: 'defect',
    isNoise: false,
    headingSummary,
    hasExpectedInContext,
    onlyHeadingAdded,
    hasTypeKeywordOnly,
    riskTags: riskInfo.tags,
    suggestedCategory: riskInfo.suggestedCategory || 'Data & BVA',
    tableRowsAdded,
    addedText: redactedAdded,
    contextText: redactedContext,
    rawExcerpt: redactedAdded.slice(0, MAX_EXCERPT_LENGTH),
    sourceHash: sha256(`${filePath}:${hunk.newStart}:${addedText}`),
  };
}

function extractSignalsFromDiff(diffInput, options = {}) {
  const cfg = { ...loadConfig(options.root || process.cwd()), ...options };
  const diffText = typeof diffInput === 'string' ? diffInput : (diffInput && diffInput.diffText) || '';
  const skipped = Array.isArray(diffInput && diffInput.skipped) ? [...diffInput.skipped] : [];
  const parsedFiles = parseUnifiedDiffHunks(diffText);
  const signals = [];

  for (const f of parsedFiles) {
    const filePath = (f.newPath || f.oldPath || '').replace(/\\/g, '/');
    if (!filePath) continue;

    if (f.isDeletedFile && !f.newPath) {
      skipped.push({ file: filePath, reason: 'deleted-file' });
      continue;
    }

    const cls = classifyRepoFile(filePath, cfg);
    if (!cls.eligible) {
      if (cls.skipReason) skipped.push({ file: filePath, reason: cls.skipReason });
      continue;
    }

    for (const hunk of f.hunks) {
      if (hunk.added.length === 0 && hunk.removed.length === 0) continue;

      const changedLines = [...hunk.added, ...hunk.removed];
      if (changedLines.every((l) => isCommentOrBlankLine(l, cls.kind))) {
        signals.push({
          source: `git-diff:${cls.kind}`,
          file: filePath,
          line: hunk.newStart,
          targetCatalog: cls.kind === 'playwright-spec' ? 'antipattern' : 'defect',
          isNoise: true,
          noiseReason: 'comment-or-whitespace-only',
          rawExcerpt: redactSensitiveText(hunk.added.join('\n').slice(0, MAX_EXCERPT_LENGTH)),
          sourceHash: sha256(`${filePath}:${hunk.newStart}:${hunk.added.join('\n')}`),
        });
        continue;
      }

      const normAdded = hunk.added.map((l) => l.trim()).filter(Boolean).join(' ');
      const normRemoved = hunk.removed.map((l) => l.trim()).filter(Boolean).join(' ');
      if (normAdded && normAdded === normRemoved) {
        signals.push({
          source: `git-diff:${cls.kind}`,
          file: filePath,
          line: hunk.newStart,
          targetCatalog: cls.kind === 'playwright-spec' ? 'antipattern' : 'defect',
          isNoise: true,
          noiseReason: 'formatting-only',
          rawExcerpt: redactSensitiveText(normAdded.slice(0, MAX_EXCERPT_LENGTH)),
          sourceHash: sha256(`${filePath}:${hunk.newStart}:${normAdded}`),
        });
        continue;
      }

      const nonBlankAdded = hunk.added.filter((l) => l.trim() !== '');
      if (nonBlankAdded.length > 0 && nonBlankAdded.every((l) => isConfigOrEnvOnlyLine(l))) {
        signals.push({
          source: `git-diff:${cls.kind}`,
          file: filePath,
          line: hunk.newStart,
          targetCatalog: cls.kind === 'playwright-spec' ? 'antipattern' : 'defect',
          isNoise: true,
          noiseReason: 'config-or-env-only',
          rawExcerpt: redactSensitiveText(nonBlankAdded.join('\n').slice(0, MAX_EXCERPT_LENGTH)),
          sourceHash: sha256(`${filePath}:${hunk.newStart}:${nonBlankAdded.join('\n')}`),
        });
        continue;
      }

      if (cls.kind === 'requirement' || cls.kind === 'test-case') {
        signals.push(extractDocHunkSignal(filePath, cls, hunk, nonBlankAdded));
      } else if (cls.kind === 'playwright-spec') {
        signals.push(extractSpecHunkSignal(filePath, f, hunk));
      }

      if (signals.length > MAX_SIGNALS) {
        throw new LearnerError(
          `Số lượng tín hiệu bóc tách vượt quá giới hạn an toàn (${MAX_SIGNALS}). Hãy thu hẹp phạm vi --since.`,
          'SIGNAL_LIMIT_EXCEEDED',
        );
      }
    }
  }

  return { signals, skipped };
}

module.exports = { extractSignalsFromDiff };
