'use strict';

const { REGEX_PRECEDING_KEYWORDS, REGEX_PRECEDING_PUNCT } = require('./sources-constants');

function canStartRegex(prevToken) {
  return (
    prevToken === '' ||
    REGEX_PRECEDING_PUNCT.has(prevToken) ||
    REGEX_PRECEDING_KEYWORDS.has(prevToken)
  );
}

/**
 * Tìm vị trí đóng cho delimiter mở tại `openIdx` (ví dụ `(` -> `)` hoặc `{` -> `}`),
 * có nhận biết comment, string, template literal và regex literal.
 */
function findMatchingDelimiter(code, openIdx, openChar = '(', closeChar = ')') {
  const len = code.length;
  if (code[openIdx] !== openChar) return -1;
  const stack = [openChar];
  let prevToken = openChar;
  let i = openIdx + 1;

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1];

    if (ch === '\n' || ch === '\r' || ch === ' ' || ch === '\t') { i++; continue; }
    if (ch === '/' && next === '/') {
      const nl = code.indexOf('\n', i + 2);
      if (nl === -1) return -1;
      i = nl + 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      const close = code.indexOf('*/', i + 2);
      if (close === -1) return -1;
      i = close + 2;
      continue;
    }
    if (ch === "'" || ch === '"') {
      const quote = ch;
      let j = i + 1;
      let closed = false;
      while (j < len) {
        if (code[j] === '\\') { if (j + 1 >= len) return -1; j += 2; continue; }
        if (code[j] === '\n' || code[j] === '\r') return -1;
        if (code[j] === quote) { closed = true; i = j + 1; prevToken = '"'; break; }
        j++;
      }
      if (!closed) return -1;
      continue;
    }
    if (ch === '`') {
      let j = i + 1;
      let closed = false;
      while (j < len) {
        if (code[j] === '\\') { if (j + 1 >= len) return -1; j += 2; continue; }
        if (code[j] === '$' && code[j + 1] === '{') {
          const exprEnd = findMatchingDelimiter(code, j + 1, '{', '}');
          if (exprEnd === -1) return -1;
          j = exprEnd + 1;
          continue;
        }
        if (code[j] === '`') { closed = true; i = j + 1; prevToken = '"'; break; }
        j++;
      }
      if (!closed) return -1;
      continue;
    }
    if (ch === '/' && canStartRegex(prevToken)) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < len) {
        if (code[j] === '\\') {
          if (j + 1 >= len || code[j + 1] === '\n' || code[j + 1] === '\r') return -1;
          j += 2;
          continue;
        }
        if (code[j] === '\n' || code[j] === '\r') return -1;
        if (code[j] === '[') inClass = true;
        else if (code[j] === ']') inClass = false;
        else if (code[j] === '/' && !inClass) {
          let k = j + 1;
          while (k < len && /[A-Za-z0-9_$]/.test(code[k])) k++;
          closed = true;
          i = k;
          prevToken = '"';
          break;
        }
        j++;
      }
      if (!closed) return -1;
      continue;
    }
    if (ch === '(' || ch === '{' || ch === '[') { stack.push(ch); prevToken = ch; i++; continue; }
    if (ch === ')' || ch === '}' || ch === ']') {
      const expected = ch === ')' ? '(' : ch === '}' ? '{' : '[';
      if (stack.length === 0 || stack[stack.length - 1] !== expected) return -1;
      stack.pop();
      prevToken = ch;
      if (stack.length === 0) return i;
      i++;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_$]/.test(code[j])) j++;
      prevToken = code.slice(i, j);
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[0-9A-Za-z_.]/.test(code[j])) j++;
      prevToken = '0';
      i = j;
      continue;
    }
    prevToken = ch;
    i++;
  }
  return -1;
}

function matchingParen(text, open) {
  let depth = 0;
  let quote = null;
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i);
      if (nl === -1) return -1;
      i = nl;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function blankOutImports(text) {
  return String(text || '').replace(
    /\bimport\s+(?:type\s+)?\{[\s\S]*?\}\s*from\s*['"][^'"]+['"]\s*;?|\bimport\s+[^;\n]+from\s*['"][^'"]+['"]\s*;?/g,
    (match) => match.replace(/[^\n]/g, ' '),
  );
}

function isInsidePromiseCombinator(text, targetIdx) {
  const combRe = /\bPromise\s*\.\s*(?:all|allSettled)\s*\(/g;
  let m;
  while ((m = combRe.exec(text)) !== null) {
    if (m.index >= targetIdx) break;
    const open = text.indexOf('(', m.index);
    if (open === -1 || open >= targetIdx) continue;
    const close = matchingParen(text, open);
    if (close !== -1 && close > targetIdx) return true;
  }
  return false;
}

module.exports = {
  canStartRegex,
  findMatchingDelimiter,
  matchingParen,
  blankOutImports,
  isInsidePromiseCombinator,
};
