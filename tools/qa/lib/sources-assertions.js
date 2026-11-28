'use strict';

const {
  PLAYWRIGHT_SAFE_CALL_WHITELIST,
  SAFE_STANDALONE_CALLS,
  JS_CONTROL_KEYWORDS,
} = require('./sources-constants');
const { blankOutImports } = require('./sources-delimiter');
const { tokenizeAndSanitize } = require('./sources-lexer');
const { extractTestCallbackBody } = require('./sources-callback');
const { extractVerifiedHelperImports, extractPageAliases } = require('./sources-imports');
const { scanExpectChains, scanVerifiedHelperCalls } = require('./sources-assertions-expect');

/**
 * Phân tích hồ sơ assertion của một test Playwright theo hợp đồng Phase 5 & Plan 14 Phase 3.
 */
function analyzeTestAssertions(bodyInput, options = {}) {
  const rawText = Array.isArray(bodyInput) ? bodyInput.join('\n') : String(bodyInput || '');
  const verifiedHelpers = extractVerifiedHelperImports(rawText);
  if (options && options.fileLines) {
    for (const [k, v] of extractVerifiedHelperImports(options.fileLines)) {
      verifiedHelpers.set(k, v);
    }
  }
  if (options && options.fileText) {
    for (const [k, v] of extractVerifiedHelperImports(options.fileText)) {
      verifiedHelpers.set(k, v);
    }
  }
  if (options && options.verifiedHelpers instanceof Map) {
    for (const [k, v] of options.verifiedHelpers) {
      verifiedHelpers.set(k, v);
    }
  }

  let bodyText = blankOutImports(rawText);
  let paramsText = options.paramsText;

  if (paramsText === undefined) {
    const bodyLines = bodyText.split('\n');
    const testStartLineIdx = bodyLines.findIndex((l) =>
      /^\s*(?:test|it)(?:\s*\.\s*(?:only|skip|fixme|fail))?\s*\(/.test(l),
    );
    if (testStartLineIdx !== -1) {
      const extracted = extractTestCallbackBody(bodyLines, testStartLineIdx + 1);
      if (!extracted.ok) {
        return { kind: 'unknown', matchers: [], reason: extracted.reason, weakExistenceOnly: false };
      }
      bodyText = extracted.bodyText;
      paramsText = extracted.paramsText;
    }
  }

  const sanitized = tokenizeAndSanitize(bodyText);
  if (!sanitized.ok) {
    return { kind: 'unknown', matchers: [], reason: sanitized.reason, weakExistenceOnly: false };
  }

  const cleanText = sanitized.cleanText;
  const pageAliases = extractPageAliases(paramsText, cleanText);
  const state = scanExpectChains(cleanText, pageAliases);
  if (state.earlyReturn) return state.earlyReturn;

  const verifiedHelperCalls = scanVerifiedHelperCalls(cleanText, verifiedHelpers, state);
  const { allMatchers, navMatchers, nonNavMatchers, strongNonNavMatchers, consumedSpans } = state;

  if (nonNavMatchers.length > 0) {
    const weakExistenceOnly = strongNonNavMatchers.length === 0;
    return {
      kind: 'mixed',
      matchers: allMatchers,
      reason: weakExistenceOnly ? 'only-weak-existence-matchers' : 'has-non-navigation-matchers',
      weakExistenceOnly,
      verifiedHelperCalls,
    };
  }

  const maskedChars = Array.from(cleanText);
  for (const [s, e] of consumedSpans) {
    for (let k = s; k < e; k++) {
      if (maskedChars[k] !== '\n') maskedChars[k] = ' ';
    }
  }
  const remainderText = maskedChars.join('');

  if (/\]\s*\(/.test(remainderText)) {
    return {
      kind: 'unknown',
      matchers: allMatchers,
      reason: 'dynamic-bracket-call',
      weakExistenceOnly: false,
    };
  }

  const callRe = /(\.\s*)?\b([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
  let cm;
  while ((cm = callRe.exec(remainderText)) !== null) {
    const isMethod = Boolean(cm[1]);
    const name = cm[2];

    if (!isMethod && JS_CONTROL_KEYWORDS.has(name)) continue;

    const prefix = remainderText.slice(0, cm.index);
    if (!isMethod && /\b(?:function|new)\s+$/.test(prefix)) continue;

    if (isMethod) {
      if (!PLAYWRIGHT_SAFE_CALL_WHITELIST.has(name)) {
        return {
          kind: 'unknown',
          matchers: allMatchers,
          reason: `unresolved-method-call:${name}`,
          weakExistenceOnly: false,
        };
      }
    } else if (!SAFE_STANDALONE_CALLS.has(name)) {
      return {
        kind: 'unknown',
        matchers: allMatchers,
        reason: `unresolved-helper-call:${name}`,
        weakExistenceOnly: false,
      };
    }
  }

  if (navMatchers.length > 0) {
    return {
      kind: 'navigation-only',
      matchers: allMatchers,
      reason: 'only-page-navigation-matchers',
      weakExistenceOnly: false,
    };
  }

  return {
    kind: 'none',
    matchers: [],
    reason: 'no-assertions',
    weakExistenceOnly: false,
  };
}

module.exports = { analyzeTestAssertions };
