'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { coverage, gaps, impact, drift, matrix, summary, SEVERITY_RANK } = require('./commands');
const {
  withRepo,
  spec,
  opts,
  only,
  kindSet,
  mustReplace,
  TC_002_YES,
  REQ,
  TC,
  DOCS,
  CLEAN_TESTS,
} = require('./commands.fixture');

test('gaps: phát hiện spec thiếu assertion (assertionCount = 0)', () => {
  withRepo(DOCS, (root) => {
    const tests = [
      spec('TC-001 - AC-001 login', { assertionCount: 0 }),
      spec('TC-002 - AC-002 wrong pass', { assertionCount: 1 }),
    ];
    const findings = gaps(root, opts(tests));
    const f = findings.find((x) => x.kind === 'spec-thieu-assertion');
    assert.ok(f, 'phải có finding spec-thieu-assertion');
    assert.equal(f.severity, 'major');
    assert.match(f.message, /TC-001/);
  });
});

test('gaps: phát hiện test bị skip âm thầm không có @wip', () => {
  withRepo(DOCS, (root) => {
    const tests = [
      spec('TC-001 - AC-001 login', { isSkipped: true }),
      spec('TC-002 - AC-002 wrong pass', { isSkipped: true, reqId: 'REQ-001' }),
    ];
    // Gắn tag @wip cho TC-002
    tests[1].tags = ['@wip'];
    const findings = gaps(root, opts(tests));
    const skippedFindings = findings.filter((x) => x.kind === 'test-bi-skip-am-tham');
    assert.equal(skippedFindings.length, 1);
    assert.match(skippedFindings[0].message, /TC-001/);
  });
});

test('gaps: phát hiện rule có nhiều giá trị biên nhưng chỉ gán 1 test case', () => {
  const repoWithMultiBoundary = {
    ...DOCS,
    'requirements/REQ-001.md': `---
id: REQ-001
status: Ready for Test
test_cases: test-cases/REQ-001.md
---
# REQ-001
## Acceptance criteria
### AC-001: Happy path
### AC-002: Error
## Rules and validation
| Field/rule | Valid | Invalid | Boundary | Expected | Test cases |
|---|---|---|---|---|---|
| Age | 18-65 | <18, >65 | 17, 18, 65, 66 | Valid/Invalid | TC-001 |
`,
  };
  withRepo(repoWithMultiBoundary, (root) => {
    const findings = gaps(root, { ...opts(CLEAN_TESTS), checkBoundaryRules: true });
    const f = findings.find((x) => x.kind === 'rule-thieu-boundary-test');
    assert.ok(f, 'phải có finding rule-thieu-boundary-test mức minor');
    assert.equal(f.severity, 'minor');
    assert.match(f.message, /Age/);
  });
});

test('matrix: sinh file traceability.md với đầy đủ cột và đúng số dòng', () => {
  withRepo(DOCS, (root) => {
    const res = matrix(root, opts(CLEAN_TESTS));
    assert.equal(res.ok, true);
    assert.equal(res.rowsCount, 2);
    const traceFile = path.join(root, 'test-cases/traceability.md');
    assert.ok(fs.existsSync(traceFile));
    const content = fs.readFileSync(traceFile, 'utf8');
    assert.match(content, /# Ma Trận Truy Vết Kiểm Thử/);
    assert.match(content, /TC-001.*Yes \(Automated\)/);
    assert.match(content, /TC-002.*Yes \(Automated\)/);
  });
});

test('matrix: hoàn toàn tất định (không có timestamp, 2 lần sinh cho kết quả byte khớp 100%)', () => {
  withRepo(DOCS, (root) => {
    matrix(root, opts(CLEAN_TESTS));
    const traceFile = path.join(root, 'test-cases/traceability.md');
    const content1 = fs.readFileSync(traceFile, 'utf8');
    assert.equal(content1.includes('Sinh tự động lúc:'), false, 'không được chứa timestamp ISO');

    // Chạy lại lần 2
    matrix(root, opts(CLEAN_TESTS));
    const content2 = fs.readFileSync(traceFile, 'utf8');
    assert.equal(content1, content2, 'hai lần sinh phải cho byte giống hệt nhau');
  });
});

test('gaps: hai file cùng id REQ -> ma-req-trung mức blocker', () => {
  const repo = {
    ...DOCS,
    'requirements/REQ-001-dup.md': REQ.replace('title: Đăng nhập', 'title: Đăng nhập bản sao'),
  };
  withRepo(repo, (root) => {
    const findings = gaps(root, opts(CLEAN_TESTS));
    const f = findings.find((x) => x.kind === 'ma-req-trung');
    assert.ok(f, 'phải có finding ma-req-trung');
    assert.equal(f.severity, 'blocker');
    assert.match(f.message, /REQ-001/);
  });
});

test('gaps: trùng mã TC trong bảng traceability -> ma-tc-trung mức major', () => {
  const dupTcDoc = TC.replace('| REQ-001 | AC-002 | TC-002 |', '| REQ-001 | AC-002 | TC-001 |');
  const repo = {
    ...DOCS,
    'test-cases/REQ-001.md': dupTcDoc,
  };
  withRepo(repo, (root) => {
    const findings = gaps(root, opts(CLEAN_TESTS));
    const f = findings.find((x) => x.kind === 'ma-tc-trung');
    assert.ok(f, 'phải có finding ma-tc-trung');
    assert.equal(f.severity, 'major');
    assert.match(f.message, /TC-001/);
  });
});

test('gaps: trùng mã AC trong cùng một requirement -> ma-ac-trung mức major', () => {
  const dupAcReq = mustReplace(REQ, '### AC-002: Sai mật khẩu bị từ chối', '### AC-001: Sai mật khẩu bị từ chối');
  const repo = {
    ...DOCS,
    'requirements/REQ-001.md': dupAcReq,
  };
  withRepo(repo, (root) => {
    const findings = gaps(root, opts(CLEAN_TESTS));
    const f = findings.find((x) => x.kind === 'ma-ac-trung');
    assert.ok(f, 'phải có finding ma-ac-trung');
    assert.equal(f.severity, 'major');
    assert.match(f.message, /AC-001/);
  });
});

test('gaps: AC chỉ có script mang tag @wip -> ac-chi-co-script-wip mức minor', () => {
  const wipTests = [
    { ...spec('TC-001 - AC-001 valid'), tags: ['@REQ-001', '@wip'] },
    { ...spec('TC-002 - AC-002 invalid'), tags: ['@REQ-001', '@wip'] },
  ];
  withRepo(DOCS, (root) => {
    const findings = gaps(root, opts(wipTests));
    const f = findings.find((x) => x.kind === 'ac-chi-co-script-wip');
    assert.ok(f, 'phải có finding ac-chi-co-script-wip');
    assert.equal(f.severity, 'minor');
  });
});

test('drift: requirement Draft có script nhưng toàn bộ mang tag @wip -> requirement-moi-scaffold-chua-hoan-thien mức minor', () => {
  const draftReq = REQ.replace('status: Ready for Test', 'status: Draft');
  const wipTests = [
    { ...spec('TC-001 - AC-001 valid'), tags: ['@REQ-001', '@wip'] },
    { ...spec('TC-002 - AC-002 invalid'), tags: ['@REQ-001', '@wip'] },
  ];
  const repo = {
    ...DOCS,
    'requirements/REQ-001.md': draftReq,
  };
  withRepo(repo, (root) => {
    const findings = drift(root, opts(wipTests));
    const f = findings.find((x) => x.kind === 'requirement-moi-scaffold-chua-hoan-thien');
    assert.ok(f, 'phải có finding requirement-moi-scaffold-chua-hoan-thien');
    assert.equal(f.severity, 'minor');
    const major = findings.find((x) => x.kind === 'requirement-draft-nhung-da-co-script');
    assert.equal(major, undefined, 'không được báo major khi script toàn @wip');
  });
});

test('gaps: rule có nhiều giá trị Invalid (phân tách bởi dấu phẩy) chỉ gán 1 TC -> rule-thieu-boundary-test', () => {
  const repoWithMultiInvalid = {
    ...DOCS,
    'requirements/REQ-001.md': `---
id: REQ-001
title: Đăng nhập
status: Ready for Test
test_cases: test-cases/REQ-001.md
---
# REQ-001
## Acceptance criteria
### AC-001: Happy path
### AC-002: Error
## Rules and validation
| Field/rule | Valid | Invalid | Boundary | Expected | Test cases |
|---|---|---|---|---|---|
| Email | user@example.com | missing-at, missing-domain, spaces | - | Báo lỗi định dạng | TC-002 |
`,
  };
  withRepo(repoWithMultiInvalid, (root) => {
    const findings = gaps(root, { ...opts(CLEAN_TESTS), checkBoundaryRules: true });
    const f = findings.find((x) => x.kind === 'rule-thieu-boundary-test');
    assert.ok(f, 'phải có finding rule-thieu-boundary-test khi Invalid có nhiều giá trị');
    assert.equal(f.severity, 'minor');
    assert.match(f.message, /Email/);
    assert.match(f.message, /nhiều giá trị không hợp lệ/);
  });
});

test('gaps: spec khai đường dẫn không tồn tại -> spec-khong-ton-tai mức major', () => {
  const ghostSpecTc = mustReplace(TC, '`tests/login.spec.js`', '`tests/ghost-file.spec.js`');
  const repo = {
    ...DOCS,
    'test-cases/REQ-001.md': ghostSpecTc,
  };
  withRepo(repo, (root) => {
    const findings = gaps(root, opts(CLEAN_TESTS));
    const f = findings.find((x) => x.kind === 'spec-khong-ton-tai');
    assert.ok(f, 'phải có finding spec-khong-ton-tai');
    assert.equal(f.severity, 'major');
    assert.match(f.message, /ghost-file\.spec\.js/);
  });
});

test('summary: trả về đúng cấu trúc schema và các metrics cơ bản', () => {
  withRepo(DOCS, (root) => {
    const res = summary(root, opts(CLEAN_TESTS));
    assert.equal(res.schemaVersion, '1.0.0');
    assert.ok(res.timestamp);
    assert.equal(typeof res.metrics.coveragePercent, 'number');
    assert.equal(res.metrics.requirements, 1);
    assert.equal(res.metrics.acceptanceCriteria, 2);
    assert.ok(res.health);
    assert.ok(res.boundary);
    assert.ok(res.decisions);
    assert.ok(Array.isArray(res.findings));
  });
});

test('summary: phân loại HEALTHY khi không có blocker/major và decisions sạch', () => {
  // Manifest phải khai đúng những gì DOCS tạo ra. Trước đây test dùng manifest RỖNG
  // và vẫn xanh, vì summary() không hề chạy analyse() — chính là lỗi đang sửa.
  const cleanManifest = JSON.stringify({
    ship: [],
    seed: [],
    own: [
      { path: 'requirements', reason: 'x' },
      { path: 'test-cases', reason: 'x' },
      { path: 'decisions.json', reason: 'x' },
    ],
  });
  const repo = {
    ...DOCS,
    'sync-manifest.json': cleanManifest,
    'decisions.json': JSON.stringify({ decisions: [{ id: 'D-1', severity: 'soon', answer: { optionId: 'opt-1' } }] }),
  };
  withRepo(repo, (root) => {
    const res = summary(root, opts(CLEAN_TESTS));
    assert.equal(res.health.status, 'HEALTHY');
    assert.equal(res.systemHealth, 'HEALTHY');
  });
});

test('summary: phân loại WARNING khi có major finding hoặc blocking decision chờ duyệt', () => {
  const repo = {
    ...DOCS,
    'sync-manifest.json': JSON.stringify({
      ship: [],
      seed: [],
      own: [
      { path: 'requirements', reason: 'x' },
      { path: 'test-cases', reason: 'x' },
      { path: 'decisions.json', reason: 'x' },
    ],
    }),
    'decisions.json': JSON.stringify({ decisions: [{ id: 'D-1', severity: 'blocking', answer: null }] }),
  };
  withRepo(repo, (root) => {
    const res = summary(root, opts(CLEAN_TESTS));
    assert.equal(res.health.status, 'WARNING');
    assert.equal(res.systemHealth, 'WARNING');
    assert.equal(res.decisions.blocking, 1);
  });
});

test('gaps: phát hiện finding assertion-thieu-await khi matcher async thiếu await', () => {
  withRepo(DOCS, (root) => {
    const testsWithMissingAwait = [
      ...CLEAN_TESTS,
      spec('TC-004 - AC-001 kiểm tra thiếu await', {
        missingAwaits: [{ line: 20, text: "expect(page.locator('#btn')).toBeVisible();" }],
      }),
    ];
    const findings = gaps(root, opts(testsWithMissingAwait));
    const f = findings.find((x) => x.kind === 'assertion-thieu-await');
    assert.ok(f, 'phải có finding assertion-thieu-await');
    assert.equal(f.severity, 'major');
    assert.match(f.message, /thiếu "await"/);
  });
});

test('collect/coverage: bộ lọc filterReq chỉ tính requirement được chỉ định', () => {
  const repoWithTwoReqs = {
    ...DOCS,
    'requirements/REQ-002.md': '---\nid: REQ-002\ntitle: Hai\nstatus: Approved\n---\n\n### AC-001\n',
    'test-cases/REQ-002.md': '# TC 2\n\n## Traceability\n| Req | AC | TC | Status | Spec | Priority |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n| REQ-002 | AC-001 | TC-020 | Yes | `tests/two.spec.js` | P1 |\n',
  };
  withRepo(repoWithTwoReqs, (root) => {
    const res = coverage(root, { ...opts(CLEAN_TESTS), filterReq: 'REQ-002' });
    assert.equal(res.requirements, 1);
    assert.equal(res.rows[0].reqId, 'REQ-002');
  });
});

test('collect/coverage: bộ lọc filterDomain chỉ tính các test thuộc domain', () => {
  const tests = [
    spec('TC-001 - AC-001 login', { file: 'playwright/tests/auth/login.spec.js' }),
    spec('TC-002 - AC-002 cart', { file: 'playwright/tests/cart/cart.spec.js' }),
  ];
  withRepo(DOCS, (root) => {
    const res = coverage(root, { ...opts(tests), filterDomain: 'auth' });
    const tcIds = res.rows.flatMap((r) => r.testCases);
    assert.ok(tcIds.includes('TC-001'));
  });
});

test('collect/coverage: bộ lọc filterTag chỉ tính các test có tag chỉ định', () => {
  const tests = [
    spec('TC-001 - AC-001 login', { tags: ['@smoke', 'REQ-001'] }),
    spec('TC-002 - AC-002 other', { tags: ['@regression', 'REQ-001'] }),
  ];
  withRepo(DOCS, (root) => {
    const res = coverage(root, { ...opts(tests), filterTag: '@smoke' });
    const automatedIds = res.rows.flatMap((r) => r.automated);
    assert.ok(automatedIds.includes('TC-001'));
    assert.equal(automatedIds.includes('TC-002'), false);
  });
});




// --- Plan 13 / fix 1: summary phải CHẠY kiểm tra ranh giới, không được mặc định ---
// Bản cũ chỉ đếm số mục ship/seed/own rồi luôn báo 'ALIGNED', nên `boundary --strict`
// exit 1 mà dashboard vẫn in đèn xanh.

const MANIFEST_OK = JSON.stringify({
  ship: [{ path: 'templates', reason: 'x' }],
  seed: [{ path: 'qa.config.json', reason: 'x' }],
  own: [{ path: 'requirements', reason: 'x' }, { path: 'test-cases', reason: 'x' }],
});

test('summary: manifest khớp thực tế -> boundary ALIGNED, không có problem', () => {
  withRepo(
    {
      'sync-manifest.json': MANIFEST_OK,
      'templates/a.md': 'x',
      'qa.config.json': '{}',
      'requirements/REQ-001-x.md': '---\nid: REQ-001\n---\n\n## AC-001: a\n',
      'test-cases/REQ-001-x.md': '# t\n\n## Traceability\n\n| R | A | T | Au | S | P |\n|---|---|---|---|---|---|\n| REQ-001 | AC-001 | TC-001 | Yes | `x` | P0 |\n',
    },
    (root) => {
      const res = summary(root, opts([
        { tcId: 'TC-001', acId: 'AC-001', reqId: 'REQ-001', tags: ['@REQ-001'], path: 'x.spec.ts', line: 1, assertionCount: 1 },
      ]));
      assert.equal(res.boundary.status, 'ALIGNED');
      assert.deepEqual(res.boundary.problems, []);
      assert.equal(res.boundary.ownCount, 2);
    },
  );
});

test('summary: có thư mục business nằm trong vùng sync -> DRIFTED kèm lý do', () => {
  withRepo(
    {
      'sync-manifest.json': MANIFEST_OK,
      // `templates` là ship; nhét một thư mục business vào trong -> Hub sẽ ghi đè.
      'templates/requirements/leak.md': 'x',
      'qa.config.json': '{}',
      'requirements/REQ-001-x.md': '---\nid: REQ-001\n---\n\n## AC-001: a\n',
      'test-cases/REQ-001-x.md': '# t\n\n## Traceability\n\n| R | A | T | Au | S | P |\n|---|---|---|---|---|---|\n| REQ-001 | AC-001 | TC-001 | Yes | `x` | P0 |\n',
    },
    (root) => {
      const res = summary(root, opts([
        { tcId: 'TC-001', acId: 'AC-001', reqId: 'REQ-001', tags: ['@REQ-001'], path: 'x.spec.ts', line: 1, assertionCount: 1 },
      ]));
      assert.equal(res.boundary.status, 'DRIFTED');
      assert.ok(res.boundary.problems.some((p) => p.kind === 'business-nam-trong-vung-sync'));
      // Ranh giới hỏng phải kéo sức khoẻ hệ thống xuống, không chỉ đổi một nhãn.
      assert.equal(res.health.status, 'CRITICAL');
    },
  );
});

test('summary: thiếu sync-manifest.json -> MISSING, không phải ALIGNED', () => {
  withRepo(
    {
      'requirements/REQ-001-x.md': '---\nid: REQ-001\n---\n\n## AC-001: a\n',
      'test-cases/REQ-001-x.md': '# t\n\n## Traceability\n\n| R | A | T | Au | S | P |\n|---|---|---|---|---|---|\n| REQ-001 | AC-001 | TC-001 | Yes | `x` | P0 |\n',
    },
    (root) => {
      const res = summary(root, opts([
        { tcId: 'TC-001', acId: 'AC-001', reqId: 'REQ-001', tags: ['@REQ-001'], path: 'x.spec.ts', line: 1, assertionCount: 1 },
      ]));
      assert.equal(res.boundary.status, 'MISSING');
    },
  );
});

