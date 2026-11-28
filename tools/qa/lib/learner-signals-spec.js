'use strict';

const { MAX_EXCERPT_LENGTH } = require('./learner-constants');
const { sha256, redactSensitiveText } = require('./learner-text');

function extractSpecHunkSignal(filePath, f, hunk) {
  const oldCode = hunk.removed.join('\n');
  const newCode = hunk.added.join('\n');
  const fullSpecHunk = hunk.allNewAndContext.join('\n');

  const oldHasExpect = /\bexpect(?:\.soft)?\s*\(/.test(oldCode);
  const newHasExpect = /\bexpect(?:\.soft)?\s*\(/.test(newCode);
  const oldMissingAwait =
    oldHasExpect &&
    !/\b(?:await|return)\s+expect/.test(oldCode) &&
    /\bawait\s+expect/.test(newCode);
  const oldUrlOnly =
    oldHasExpect &&
    /\btoHave(?:URL|Title)\s*\(/.test(oldCode) &&
    !/\bto(?:BeVisible|HaveText|ContainText|HaveValue|BeDisabled|HaveAttribute)\s*\(/.test(oldCode);
  const newAddsDeeperAssert =
    newHasExpect &&
    /\bto(?:BeVisible|HaveText|ContainText|HaveValue|BeDisabled|HaveAttribute|HaveCount)\s*\(/.test(newCode);
  const newAddsNegativeSideEffectCheck =
    /\b(?:waitForRequest|on\(['"]request|toBeDisabled|aria-busy|requestCount)\b/.test(newCode);
  const newAddsParallelIsolation =
    /\b(?:test\.describe\.configure|unique|randomUUID|createIsolated|seedUser)\b/i.test(newCode);

  const isAssertionFix =
    !f.isNewFile &&
    ((oldHasExpect && newHasExpect && oldCode.trim() !== newCode.trim()) ||
      (oldUrlOnly && newAddsDeeperAssert) ||
      newAddsNegativeSideEffectCheck ||
      newAddsParallelIsolation);

  const isPureMissingAwaitFix =
    oldMissingAwait &&
    oldCode.replace(/\bawait\s+/g, '').trim() === newCode.replace(/\bawait\s+/g, '').trim();

  const isNewSpecOrAssertionOnly =
    (f.isNewFile || !oldHasExpect) &&
    newHasExpect &&
    !newAddsNegativeSideEffectCheck &&
    !newAddsParallelIsolation;

  const hasOpaqueHelperCall =
    !oldHasExpect &&
    !newHasExpect &&
    /\b(?:verify|assert|check)[A-Z][A-Za-z0-9_]*\s*\(/.test(newCode);

  let suggestedCategory = 'Superficial Assertion';
  if (newAddsNegativeSideEffectCheck) suggestedCategory = 'Negative Side Effects';
  else if (newAddsParallelIsolation) suggestedCategory = 'Parallel Isolation';
  else if (oldMissingAwait) suggestedCategory = 'Async & Timing';

  const redactedNew = redactSensitiveText(newCode.trim());
  const redactedOld = redactSensitiveText(oldCode.trim());

  return {
    source: 'git-diff:playwright-spec',
    file: filePath,
    line: hunk.newStart,
    targetCatalog: 'antipattern',
    isNoise: false,
    isNewFile: f.isNewFile,
    isAssertionFix,
    isPureMissingAwaitFix,
    isNewSpecOrAssertionOnly,
    hasOpaqueHelperCall,
    suggestedCategory,
    oldCode: redactedOld,
    addedText: redactedNew,
    contextText: redactSensitiveText(fullSpecHunk.trim()),
    rawExcerpt: redactedNew.slice(0, MAX_EXCERPT_LENGTH),
    sourceHash: sha256(`${filePath}:${hunk.newStart}:${oldCode}->${newCode}`),
  };
}

module.exports = { extractSpecHunkSignal };
