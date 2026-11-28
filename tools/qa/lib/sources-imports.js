'use strict';

const {
  VERIFIED_UI_HELPERS,
  VERIFIED_GUARD_HELPERS,
  VERIFIED_TRACKING_HELPERS,
  VERIFIED_DEEP_HELPERS,
} = require('./sources-constants');
const { findMatchingDelimiter } = require('./sources-delimiter');

/**
 * Phân giải danh sách helper được import hợp lệ từ `support/ui-checks`, `support/deep-guards`,
 * `support/resilience-guards`, `support/api-guards`, `deep-testing/*`, hoặc `fixtures/base.fixture` / `fixtures/test-fixtures`.
 * Trả về `Map<localName, canonicalName>`.
 */
function extractVerifiedHelperImports(fileInput) {
  const raw = Array.isArray(fileInput) ? fileInput.join('\n') : String(fileInput || '');
  const map = new Map();
  if (!raw) return map;

  const stripped = raw
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ');

  const importPatterns = [
    /\bimport\s+(?!type\b)\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g,
    /\b(?:const|let|var)\s+\{([\s\S]*?)\}\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const importRe of importPatterns) {
    let m;
    while ((m = importRe.exec(stripped)) !== null) {
      const specifiersBlock = m[1];
      const modulePath = m[2].trim().replace(/\\/g, '/');

      let allowedSet = null;
      if (/(?:^|\/|@)(?:support|deep-testing)\/ui-checks(?:\.[jt]s)?$/.test(modulePath)) {
        allowedSet = VERIFIED_UI_HELPERS;
      } else if (
        /(?:^|\/|@)(?:support|deep-testing)\/(?:deep-guards|resilience-guards|state-boundary-guards|api-guards)(?:\.[jt]s)?$/.test(
          modulePath,
        )
      ) {
        allowedSet = VERIFIED_GUARD_HELPERS;
      } else if (/(?:^|\/|@)(?:support|deep-testing)\/mixpanel-capture(?:\.[jt]s)?$/.test(modulePath)) {
        allowedSet = VERIFIED_TRACKING_HELPERS;
      } else if (/(?:^|\/|@)(?:fixtures\/(?:base\.fixture|test-fixtures)|deep-testing(?:\/index)?)(?:\.[jt]s)?$/.test(modulePath)) {
        allowedSet = VERIFIED_DEEP_HELPERS;
      }
      if (!allowedSet) continue;

      for (const part of specifiersBlock.split(',')) {
        const cleaned = part.trim();
        if (!cleaned || /^type\s+/.test(cleaned)) continue;
        const mSpec = cleaned.match(/^([A-Za-z_$][A-Za-z0-9_$]*)(?:(?:\s+as\s+|\s*:\s*)([A-Za-z_$][A-Za-z0-9_$]*))?$/);
        if (!mSpec) continue;
        const canonical = mSpec[1];
        const local = mSpec[2] || mSpec[1];
        if (allowedSet.has(canonical)) {
          map.set(local, canonical);
        }
      }
    }
  }
  return map;
}

/**
 * Rút tập tên biến đại diện cho `page` fixture của Playwright từ danh sách tham số
 * callback và các phép gán alias trực tiếp trong thân test.
 */
function extractPageAliases(paramsText, cleanBodyText) {
  const aliases = new Set();
  const rawParams = paramsText === undefined ? '{ page }' : String(paramsText).trim();

  if (rawParams.includes('{')) {
    const braceOpen = rawParams.indexOf('{');
    const braceClose = findMatchingDelimiter(rawParams, braceOpen, '{', '}');
    const destructured = braceClose !== -1 ? rawParams.slice(braceOpen + 1, braceClose) : rawParams;
    const mAlias = destructured.match(/(?:^|[,{\s])page\s*:\s*([A-Za-z_$][A-Za-z0-9_$]*)/);
    if (mAlias) {
      aliases.add(mAlias[1]);
    } else if (/(?:^|[,{\s])page(?:\s*=|\s*[,}\s]|$)/.test(destructured)) {
      aliases.add('page');
    }
  } else if (rawParams === 'page') {
    aliases.add('page');
  }

  const declRe = /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*([^;,\n]+)/g;
  let m;
  while ((m = declRe.exec(cleanBodyText)) !== null) {
    const lhs = m[1];
    const rhs = m[2].trim();
    if (aliases.has(rhs)) {
      aliases.add(lhs);
    } else if (aliases.has(lhs)) {
      aliases.delete(lhs);
    }
  }

  return aliases;
}

function normalizePageReceiver(rawReceiver) {
  let r = String(rawReceiver || '').trim();
  while (r.startsWith('(') && r.endsWith(')') && findMatchingDelimiter(r, 0, '(', ')') === r.length - 1) {
    r = r.slice(1, -1).trim();
  }
  r = r.replace(/\s+as\s+[A-Za-z_$][A-Za-z0-9_$.<>]*$/, '').trim();
  return r;
}

module.exports = {
  extractVerifiedHelperImports,
  extractPageAliases,
  normalizePageReceiver,
};
