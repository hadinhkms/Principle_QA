'use strict';

const { loadRequirements, loadTestCases, loadAutomatedTests } = require('./sources');
const { specPath } = require('./commands-rules');

/**
 * `loadAutomated` là khe cắm cho test: mặc định chạy `playwright --list` thật.
 */
function collect(root, options) {
  const loadAutomated = (options && options.loadAutomated) || loadAutomatedTests;
  let requirements = loadRequirements(root, options);
  let testCases = loadTestCases(root, options);
  const automated = loadAutomated(root, options);
  let realTests = (automated.tests || []).filter((t) => !t.isSetup);

  if (options && (options.filterReq || options.filterDomain || options.filterTag)) {
    if (options.filterReq) {
      const targetReq = options.filterReq.toUpperCase();
      requirements = requirements.filter((r) => r.id && r.id.toUpperCase() === targetReq);
      testCases = {
        ...testCases,
        links: testCases.links.filter((l) => l.reqId && l.reqId.toUpperCase() === targetReq),
      };
      realTests = realTests.filter((t) => {
        return (t.tags && t.tags.includes(`@${targetReq}`)) || (t.reqId && t.reqId.toUpperCase() === targetReq);
      });
    }
    if (options.filterDomain) {
      const dom = options.filterDomain.toLowerCase();
      realTests = realTests.filter((t) => {
        const p = (t.path || t.file || '').toLowerCase();
        return p.includes(`/${dom}/`) || p.startsWith(`${dom}/`);
      });
      const activeTcIds = new Set(realTests.map((t) => t.tcId).filter(Boolean));
      testCases = {
        ...testCases,
        links: testCases.links.filter((l) => {
          const sp = (l.spec || '').toLowerCase();
          return sp.includes(`/${dom}/`) || sp.startsWith(`${dom}/`) || activeTcIds.has(l.tcId);
        }),
      };
      const activeReqIds = new Set(testCases.links.map((l) => l.reqId).filter(Boolean));
      if (activeReqIds.size > 0) {
        requirements = requirements.filter((r) => activeReqIds.has(r.id));
      }
    }
    if (options.filterTag) {
      const rawTag = options.filterTag;
      const tag = rawTag.startsWith('@') ? rawTag : `@${rawTag}`;
      realTests = realTests.filter((t) => t.tags && t.tags.includes(tag));
      const activeTcIds = new Set(realTests.map((t) => t.tcId).filter(Boolean));
      testCases = {
        ...testCases,
        links: testCases.links.filter((l) => activeTcIds.has(l.tcId)),
      };
      const activeReqIds = new Set(testCases.links.map((l) => l.reqId).filter(Boolean));
      if (activeReqIds.size > 0) {
        requirements = requirements.filter((r) => activeReqIds.has(r.id));
      }
    }
  }

  return { requirements, testCases, automated, realTests };
}

function coverage(root, options) {
  const { requirements, testCases, automated, realTests } = collect(root, options);
  const byAc = new Map();
  for (const link of testCases.links) {
    const key = `${link.reqId}/${link.acId}`;
    if (!byAc.has(key)) byAc.set(key, []);
    byAc.get(key).push(link);
  }
  const automatedTcIds = new Set(realTests.map((t) => t.tcId).filter(Boolean));
  const wipTcIds = new Set(
    realTests.filter((t) => t.tags && t.tags.includes('@wip')).map((t) => t.tcId).filter(Boolean),
  );

  const rows = [];
  for (const req of requirements) {
    if (!req.id) continue;
    for (const ac of req.acs) {
      const links = byAc.get(`${req.id}/${ac.id}`) || [];
      const tcs = links.map((l) => l.tcId);
      const done = tcs.filter((tc) => automatedTcIds.has(tc) && !wipTcIds.has(tc));
      const wipDone = tcs.filter((tc) => automatedTcIds.has(tc) && wipTcIds.has(tc));
      rows.push({
        reqId: req.id,
        status: req.status,
        acId: ac.id,
        acTitle: ac.title,
        testCases: tcs,
        automated: done,
        wip: wipDone,
        manualOnly: links.filter((l) => l.automation === 'No').map((l) => l.tcId),
        candidates: links.filter((l) => l.automation === 'Candidate').map((l) => l.tcId),
      });
    }
  }
  return {
    requirements: requirements.filter((r) => r.id).length,
    acceptanceCriteria: rows.length,
    testCases: testCases.links.length,
    automatedTests: realTests.length,
    playwrightError: automated.error,
    emptySpecs: Boolean(automated.emptyResult),
    emptyMessage: automated.emptyMessage || null,
    ignoredSpecs: automated.ignoredCount || 0,
    ignorePrefixes: automated.ignorePrefixes || [],
    rows,
  };
}

function impact(root, reqId, options) {
  const { requirements, testCases, realTests } = collect(root, options);
  const automated = { tests: realTests };
  const req = requirements.find((r) => r.id === reqId);
  if (!req) return { error: `Không tìm thấy ${reqId} trong requirements/` };

  const testsByTc = new Map();
  for (const t of automated.tests) if (t.tcId) {
    if (!testsByTc.has(t.tcId)) testsByTc.set(t.tcId, []);
    testsByTc.get(t.tcId).push(t);
  }

  const acs = req.acs.map((ac) => {
    const links = testCases.links.filter((l) => l.reqId === reqId && l.acId === ac.id);
    return {
      acId: ac.id,
      title: ac.title,
      testCases: links.map((l) => ({
        tcId: l.tcId,
        automation: l.automation,
        priority: l.priority,
        specs: (testsByTc.get(l.tcId) || []).map((t) => specPath(options, t)),
      })),
    };
  });

  const files = new Set();
  for (const ac of acs) {
    for (const tc of ac.testCases) {
      for (const s of tc.specs) files.add(s);
    }
  }

  return {
    requirement: { id: req.id, title: req.title, status: req.status, version: req.version, file: req.file },
    acs,
    filesToReview: [req.file, req.testCaseFile, ...files].filter(Boolean),
  };
}

module.exports = { collect, coverage, impact };
