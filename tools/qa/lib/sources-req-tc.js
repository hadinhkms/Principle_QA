'use strict';

const path = require('node:path');
const {
  RE_AC_HEADING,
  RE_TC_HEADING,
  RE_ID_NEAR_MISS,
  RE_ID_CANONICAL,
  RE_REQ_ID,
  RE_TC_ID,
  RE_TC_ID_GLOBAL,
} = require('./sources-constants');
const {
  readText,
  parseFrontMatter,
  normalizeAutomation,
  tableRowsUnder,
  listMarkdown,
} = require('./sources-markdown');

/** requirements/*.md -> [{ id, title, status, acs: [...], rules: [...] }] */
function loadRequirements(root, options = {}) {
  const reqs = [];
  const dir = options.requirementsDir || 'requirements';
  for (const file of listMarkdown(path.join(root, dir))) {
    const text = readText(file);
    const { data, body, offset } = parseFrontMatter(text);
    const rel = path.relative(root, file).replace(/\\/g, '/');
    if (!data.id) {
      reqs.push({ id: null, file: rel, missingFrontMatter: true, acs: [], rules: [] });
      continue;
    }
    const lines = body.split('\n');
    const acs = [];
    const nearMisses = [];
    lines.forEach((line, i) => {
      const m = line.match(RE_AC_HEADING);
      if (m) {
        acs.push({ id: m[1], title: m[2], line: i + 1 + (offset || 0) });
        return;
      }
      const near = line.match(RE_ID_NEAR_MISS);
      if (near && !RE_ID_CANONICAL.test(near[1])) {
        nearMisses.push({ raw: near[1], line: i + 1 + (offset || 0) });
      }
    });
    const rules = tableRowsUnder(lines, /Rules and validation/i)
      .filter((cells) => !/^Field\/rule$/i.test(cells[0]))
      .map((cells) => ({
        field: cells[0],
        valid: cells[1] || '',
        invalid: cells[2] || '',
        boundary: cells[3] || '',
        expected: cells[4] || '',
        testCases: (cells[5] || '').match(RE_TC_ID_GLOBAL) || [],
      }));

    let pageExposure = null;
    let uiCoverage = null;
    let xssApplicability = null;
    for (const line of lines) {
      const mExp = line.match(
        /^\s*-\s*\*\*Page exposure\*\*\s*:\s*(Public|Customer|Authenticated|Admin)\b/i,
      );
      if (mExp) {
        const rawExp = mExp[1].toLowerCase();
        pageExposure = rawExp.charAt(0).toUpperCase() + rawExp.slice(1);
      }
      const mUi = line.match(
        /^\s*-\s*\*\*UI coverage\*\*\s*:\s*(Required|Exempt)(?:\s*\(\s*reason\s*:\s*([^)]+?)\s*\))?/i,
      );
      if (mUi) {
        uiCoverage = {
          status: /^required$/i.test(mUi[1]) ? 'Required' : 'Exempt',
          reason: mUi[2] ? mUi[2].trim() : null,
        };
      }
      const mXss = line.match(
        /^\s*-\s*\*\*XSS applicability\*\*\s*:\s*(Applicable|Exempt|Not applicable)(?:\s*\(\s*reason\s*:\s*([^)]+?)\s*\))?/i,
      );
      if (mXss) {
        const rawXss = mXss[1].toLowerCase();
        xssApplicability = {
          status:
            rawXss === 'applicable'
              ? 'Applicable'
              : rawXss === 'exempt'
                ? 'Exempt'
                : 'Not applicable',
          reason: mXss[2] ? mXss[2].trim() : null,
        };
      }
    }

    const coverageNotes = tableRowsUnder(lines, /Coverage notes/i)
      .filter((cells) => !/^Aspect$/i.test(cells[0]))
      .map((cells) => ({
        aspect: cells[0] || '',
        status: cells[1] || '',
        notes: cells[2] || '',
      }));

    reqs.push({
      id: data.id,
      title: data.title || '',
      status: data.status || 'Unknown',
      version: data.version || '',
      risk: data.risk || '',
      owner: data.owner || '',
      testCaseFile: data.test_cases || '',
      file: rel,
      acs,
      nearMisses,
      rules,
      pageExposure,
      uiCoverage,
      xssApplicability,
      coverageNotes,
    });
  }
  return reqs;
}

/** test-cases/*.md -> [{ reqId, acId, tcId, automation, spec, priority }] + chi tiết TC */
function loadTestCases(root, options = {}) {
  const dir = options.testCasesDir || 'test-cases';
  const links = [];
  const nearMisses = [];
  const details = [];
  const noAutomationReasons = new Set();

  for (const file of listMarkdown(path.join(root, dir))) {
    const base = path.basename(file).toLowerCase();
    if (base === 'traceability.md') continue;
    const text = readText(file);
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const lines = text.split('\n');

    for (const cells of tableRowsUnder(lines, /^##\s+Traceability/i)) {
      const [reqId, acId, tcId, automation, spec, priority] = cells;
      if (!RE_REQ_ID.test(reqId || '')) {
        const looksLikeData =
          /^req[-_ ]?\d+/i.test(reqId || '') || /^tc[-_]?\d+/i.test(tcId || '');
        if (looksLikeData) nearMisses.push({ raw: `${reqId} | ${tcId}`, file: rel });
        continue;
      }
      const auto = normalizeAutomation(automation);
      links.push({
        reqId,
        acId,
        tcId,
        automation: auto.value,
        automationRaw: auto.raw,
        spec: (spec || '').replace(/`/g, '').trim(),
        priority: (priority || '').trim(),
        file: rel,
      });
    }

    for (const cells of tableRowsUnder(lines, /Case không automation/i)) {
      const m = (cells[0] || '').match(RE_TC_ID);
      if (m && (cells[1] || '').trim()) noAutomationReasons.add(m[0]);
    }

    let currentDetail = null;
    lines.forEach((line, i) => {
      const m = line.match(RE_TC_HEADING);
      if (m) {
        currentDetail = { tcId: m[1], title: m[2], file: rel, line: i + 1, capabilities: [] };
        details.push(currentDetail);
        return;
      }
      if (/^\s{0,3}#{2,6}\s/.test(line)) {
        currentDetail = null;
        return;
      }
      if (currentDetail) {
        const mCap = line.match(/^\s*-\s*\*\*Capabilities\*\*\s*:\s*(.+)$/i);
        if (mCap) {
          currentDetail.capabilities = mCap[1]
            .split(',')
            .map((c) => c.trim().toLowerCase())
            .filter(Boolean);
        }
      }
    });
  }
  return { links, details, noAutomationReasons, nearMisses };
}

module.exports = {
  loadRequirements,
  loadTestCases,
};
