'use strict';

const {
  NAVIGATION_MATCHERS,
  WEAK_EXISTENCE_MATCHERS,
  KNOWN_NON_NAVIGATION_MATCHERS,
  SAFE_EXPECT_HELPERS,
} = require('./sources-constants');
const { findMatchingDelimiter } = require('./sources-delimiter');
const { normalizePageReceiver } = require('./sources-imports');

function scanExpectChains(cleanText, pageAliases) {
  const allMatchers = [];
  const navMatchers = [];
  const nonNavMatchers = [];
  const strongNonNavMatchers = [];
  const consumedSpans = [];

  const expectWordRe = /(?<![A-Za-z0-9_$.])\bexpect\b/g;
  let m;
  while ((m = expectWordRe.exec(cleanText)) !== null) {
    const idx = m.index;
    const afterExpect = cleanText.slice(idx + 6);

    const mProp = afterExpect.match(/^\s*\.\s*([A-Za-z_$][A-Za-z0-9_$]*)/);
    let openParen = -1;
    if (mProp) {
      const prop = mProp[1];
      if (prop === 'soft') {
        const afterSoft = afterExpect.slice(mProp[0].length);
        const mParen = afterSoft.match(/^\s*\(/);
        if (!mParen) {
          return { earlyReturn: { kind: 'unknown', matchers: allMatchers, reason: 'incomplete-expect-soft', weakExistenceOnly: false } };
        }
        openParen = idx + 6 + mProp[0].length + mParen[0].length - 1;
      } else if (SAFE_EXPECT_HELPERS.has(prop)) {
        const afterHelper = afterExpect.slice(mProp[0].length);
        const mParen = afterHelper.match(/^\s*\(/);
        if (mParen) {
          const hOpen = idx + 6 + mProp[0].length + mParen[0].length - 1;
          const hClose = findMatchingDelimiter(cleanText, hOpen, '(', ')');
          if (hClose === -1) {
            return { earlyReturn: { kind: 'unknown', matchers: allMatchers, reason: 'unclosed-expect-helper', weakExistenceOnly: false } };
          }
          consumedSpans.push([idx, hClose + 1]);
          continue;
        }
        return { earlyReturn: { kind: 'unknown', matchers: allMatchers, reason: `unsupported-expect-property:${prop}`, weakExistenceOnly: false } };
      } else {
        return { earlyReturn: { kind: 'unknown', matchers: allMatchers, reason: `unsupported-expect-variant:expect.${prop}`, weakExistenceOnly: false } };
      }
    } else {
      const mParen = afterExpect.match(/^\s*\(/);
      if (!mParen) {
        return { earlyReturn: { kind: 'unknown', matchers: allMatchers, reason: 'unsupported-expect-usage', weakExistenceOnly: false } };
      }
      openParen = idx + 6 + mParen[0].length - 1;
    }

    const closeParen = findMatchingDelimiter(cleanText, openParen, '(', ')');
    if (closeParen === -1) {
      return { earlyReturn: { kind: 'unknown', matchers: allMatchers, reason: 'unclosed-expect-paren', weakExistenceOnly: false } };
    }

    const receiver = normalizePageReceiver(cleanText.slice(openParen + 1, closeParen));
    const afterTarget = cleanText.slice(closeParen + 1);
    const tailMatch = afterTarget.match(
      /^(?:\s*\.\s*(?:not|resolves|rejects))*\s*\.\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/,
    );
    if (!tailMatch) {
      return {
        earlyReturn: {
          kind: 'unknown',
          matchers: allMatchers,
          reason: 'dynamic-or-incomplete-expect-chain',
          weakExistenceOnly: false,
        },
      };
    }

    const chainPrefix = tailMatch[0];
    const hasNotModifier = /\.\s*not\b/.test(chainPrefix);
    const matcher = tailMatch[1];
    const matcherOpenParen = closeParen + 1 + tailMatch[0].length - 1;
    const matcherCloseParen = findMatchingDelimiter(cleanText, matcherOpenParen, '(', ')');
    if (matcherCloseParen === -1) {
      return { earlyReturn: { kind: 'unknown', matchers: allMatchers, reason: 'unclosed-matcher-paren', weakExistenceOnly: false } };
    }

    consumedSpans.push([idx, closeParen + 1]);
    consumedSpans.push([closeParen + 1, matcherOpenParen + 1]);

    if (NAVIGATION_MATCHERS.has(matcher)) {
      if (!pageAliases.has(receiver)) {
        return {
          earlyReturn: {
            kind: 'unknown',
            matchers: [...allMatchers, matcher],
            reason: `non-page-navigation-receiver:${receiver || 'unknown'}`,
            weakExistenceOnly: false,
          },
        };
      }
      navMatchers.push(matcher);
      allMatchers.push(matcher);
    } else if (KNOWN_NON_NAVIGATION_MATCHERS.has(matcher)) {
      nonNavMatchers.push(matcher);
      allMatchers.push(matcher);
      const isWeakExistence =
        (!hasNotModifier && WEAK_EXISTENCE_MATCHERS.has(matcher)) ||
        (hasNotModifier && (matcher === 'toBeNull' || matcher === 'toBeUndefined'));
      if (!isWeakExistence) {
        strongNonNavMatchers.push(matcher);
      }
    } else {
      return {
        earlyReturn: {
          kind: 'unknown',
          matchers: [...allMatchers, matcher],
          reason: `custom-or-unknown-matcher:${matcher}`,
          weakExistenceOnly: false,
        },
      };
    }
  }

  return {
    earlyReturn: null,
    allMatchers,
    navMatchers,
    nonNavMatchers,
    strongNonNavMatchers,
    consumedSpans,
  };
}

function scanVerifiedHelperCalls(cleanText, verifiedHelpers, state) {
  const verifiedHelperCalls = [];
  if (verifiedHelpers.size === 0) return verifiedHelperCalls;

  const helperCallRe = /(\.\s*)?\b([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
  let hm;
  while ((hm = helperCallRe.exec(cleanText)) !== null) {
    const isMethod = Boolean(hm[1]);
    const callName = hm[2];
    if (isMethod || !verifiedHelpers.has(callName)) continue;
    const prefix = cleanText.slice(0, hm.index);
    if (/\b(?:function|new)\s+$/.test(prefix)) continue;
    const canonical = verifiedHelpers.get(callName);
    const tag = `helper:${canonical}`;
    state.allMatchers.push(tag);
    state.nonNavMatchers.push(tag);
    state.strongNonNavMatchers.push(tag);
    verifiedHelperCalls.push(canonical);
    state.consumedSpans.push([hm.index, hm.index + hm[0].length - 1]);
  }
  return verifiedHelperCalls;
}

module.exports = {
  scanExpectChains,
  scanVerifiedHelperCalls,
};
