'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { RE_TC_AC_TITLE, RE_SETUP_FILE, RE_REQ_TAG, ASYNC_MATCHERS } = require('./sources-constants');
const { readText } = require('./sources-markdown');
const { extractTestCallbackBody } = require('./sources-callback');
const { extractVerifiedHelperImports } = require('./sources-imports');
const { analyzeTestAssertions } = require('./sources-assertions');
const { findMissingAwaits } = require('./sources-awaits');
const { fetchPlaywrightListJson } = require('./sources-playwright-list');

function inspectSpecSource(fileLines, specLine, options) {
  const verifiedHelpers = extractVerifiedHelperImports(fileLines);
  const start = specLine - 1;
  const lineText = fileLines[start] || '';
  const isSkipped = /test\.(?:skip|fixme)\b/.test(lineText);

  const extracted = extractTestCallbackBody(fileLines, specLine);
  let end = fileLines.length;
  let assertionProfile;

  if (extracted.ok) {
    end = extracted.endLine;
    assertionProfile = analyzeTestAssertions(extracted.bodyText, {
      paramsText: extracted.paramsText,
      verifiedHelpers,
    });
  } else {
    assertionProfile = {
      kind: 'unknown',
      matchers: [],
      reason: extracted.reason,
    };
    for (let i = start; i < fileLines.length; i++) {
      const l = fileLines[i];
      if (i > start && /^\s{0,6}test(?:\.describe|\.only|\.skip|\.fixme)?\s*\(/.test(l)) {
        end = i;
        break;
      }
    }
  }

  const onlyNavigationAssert = assertionProfile.kind === 'navigation-only';
  let count = 0;
  for (let i = start; i < end; i++) {
    const l = fileLines[i] || '';
    const mExpect = l.match(/\bexpect(?:\.soft)?\s*\(/g);
    if (mExpect) count += mExpect.length;
  }
  const assertionCount =
    assertionProfile.kind !== 'unknown' ? assertionProfile.matchers.length : count;

  const missingAwaits = findMissingAwaits(
    fileLines.slice(start, end),
    start + 1,
    (options && options.asyncMatchers) || ASYNC_MATCHERS,
    verifiedHelpers,
  );

  return { assertionCount, assertionProfile, onlyNavigationAssert, isSkipped, missingAwaits };
}

function loadAutomatedTests(root, options = {}) {
  const { json, rel, project, error } = fetchPlaywrightListJson(root, options);
  if (error) return { tests: [], error };

  let rootRel = '';
  if (json.config && json.config.rootDir) {
    rootRel = path.relative(root, json.config.rootDir).replace(/\\/g, '/');
    if (rootRel === '.' || rootRel.startsWith('..')) rootRel = '';
  }
  const toRepoPath = (file) => {
    const f = (file || '').replace(/\\/g, '/');
    return rootRel ? `${rootRel}/${f}` : f;
  };

  const fileCache = new Map();
  const getFileLines = (relPath) => {
    if (!fileCache.has(relPath)) {
      const absPath = path.resolve(root, relPath);
      if (fs.existsSync(absPath)) {
        try {
          fileCache.set(relPath, readText(absPath).split('\n'));
        } catch {
          fileCache.set(relPath, null);
        }
      } else {
        fileCache.set(relPath, null);
      }
    }
    return fileCache.get(relPath);
  };

  const tests = [];
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      const m = spec.title.match(RE_TC_AC_TITLE);
      const tags = spec.tags || [];
      const testPath = toRepoPath(spec.file);
      const fileLines = getFileLines(testPath);

      let inspection = {
        assertionCount: null,
        assertionProfile: { kind: 'unknown', matchers: [], reason: 'no-source-file' },
        onlyNavigationAssert: false,
        isSkipped: false,
        missingAwaits: [],
      };
      if (fileLines && spec.line > 0) {
        inspection = inspectSpecSource(fileLines, spec.line, options);
      }

      const reqTag = tags.find((t) => RE_REQ_TAG.test(t));
      const reqId = reqTag ? (reqTag.startsWith('@') ? reqTag.slice(1) : reqTag) : null;

      tests.push({
        title: spec.title,
        tcId: m ? m[1] : null,
        acId: m ? m[2] : null,
        reqId,
        tags,
        file: (spec.file || '').replace(/\\/g, '/'),
        path: testPath,
        isSetup: RE_SETUP_FILE.test(spec.file || ''),
        line: spec.line || 0,
        ...inspection,
      });
    }
    for (const child of suite.suites || []) walk(child);
  };
  for (const suite of json.suites || []) walk(suite);

  const ignorePrefixes = (options.ignoreSpecs || []).filter(Boolean);
  const kept = ignorePrefixes.length
    ? tests.filter((t) => !ignorePrefixes.some((p) => t.path === p || t.path.startsWith(p.endsWith('/') ? p : `${p}/`)))
    : tests;
  const ignoredCount = tests.length - kept.length;
  const emptyResult = tests.length === 0;

  return {
    tests: kept,
    error: null,
    emptyResult,
    emptyMessage: emptyResult
      ? `Đọc được 0 test từ "${rel}" với project "${project}". Playwright chạy được nhưng không ` +
        'thấy spec nào — nhiều khả năng sai "projectDir" hoặc "project" trong qa.config.json. ' +
        'Mọi báo cáo dưới đây sẽ xanh giả vì không có gì để đối chiếu.'
      : null,
    ignoredCount,
    ignorePrefixes,
  };
}

module.exports = { loadAutomatedTests };
