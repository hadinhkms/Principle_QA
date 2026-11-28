'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  loadRequirements,
  loadTestCases,
  loadAutomatedTests,
  findMissingAwaits,
  extractTestCallbackBody,
  extractVerifiedHelperImports,
  analyzeTestAssertions,
  PLAYWRIGHT_SAFE_CALL_WHITELIST,
} = require('./sources');

function makeRepo(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-sources-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  }
  return root;
}

const withRepo = (files, fn) => {
  const root = makeRepo(files);
  try { return fn(root); } finally { fs.rmSync(root, { recursive: true, force: true }); }
};

// ===========================================================================
// Plan 13 Phase 5: Navigation Assertion Heuristic & Callback Scanner (S01–S07)
// ===========================================================================

test('S01: chỉ toHaveURL, chỉ toHaveTitle, hoặc cả hai trên page/alias -> navigation-only', () => {
  assert.ok(PLAYWRIGHT_SAFE_CALL_WHITELIST.has('goto'));
  assert.ok(PLAYWRIGHT_SAFE_CALL_WHITELIST.has('fill'));
  assert.ok(PLAYWRIGHT_SAFE_CALL_WHITELIST.has('click'));

  const urlOnly = analyzeTestAssertions(`
    await page.goto('/login');
    await page.getByLabel('Email').fill('user@example.com');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\\/dashboard/);
  `);
  assert.equal(urlOnly.kind, 'navigation-only');
  assert.deepEqual(urlOnly.matchers, ['toHaveURL']);

  const titleOnly = analyzeTestAssertions(`
    await page.goto('/dashboard');
    await expect(page).toHaveTitle('Dashboard');
  `);
  assert.equal(titleOnly.kind, 'navigation-only');
  assert.deepEqual(titleOnly.matchers, ['toHaveTitle']);

  const bothWithAlias = analyzeTestAssertions(
    `
    test('TC-001 - AC-001 redirect', async ({ page: userPage }) => {
      const activePage = userPage;
      await activePage.goto('/login');
      await expect(userPage).toHaveURL('/dashboard');
      await expect(activePage).toHaveTitle(/Dashboard/);
    });
  `,
  );
  assert.equal(bothWithAlias.kind, 'navigation-only');
  assert.deepEqual(bothWithAlias.matchers, ['toHaveURL', 'toHaveTitle']);
});

test('S02: URL + UI/data matcher -> mixed; zero assertion với thao tác Playwright chuẩn -> none', () => {
  const mixed = analyzeTestAssertions(`
    await page.goto('/login');
    await expect(page).toHaveURL('/dashboard');
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
  `);
  assert.equal(mixed.kind, 'mixed');
  assert.deepEqual(mixed.matchers, ['toHaveURL', 'toBeVisible']);

  const syncDataMixed = analyzeTestAssertions(`
    await expect(page).toHaveURL('/dashboard');
    const cookies = await page.context().cookies();
    expect(cookies.length).toBeGreaterThan(0);
  `);
  assert.equal(syncDataMixed.kind, 'mixed');
  assert.deepEqual(syncDataMixed.matchers, ['toHaveURL', 'toBeGreaterThan']);

  const none = analyzeTestAssertions(`
    await page.goto('/login');
    await page.getByLabel('Email').fill('user@example.com');
    await page.getByRole('button', { name: 'Sign in' }).click();
  `);
  assert.equal(none.kind, 'none');
  assert.deepEqual(none.matchers, []);
});

test('S03: multiline expect, expect.soft, .not, .resolves, .rejects parse đúng', () => {
  const multilineSoftNot = analyzeTestAssertions(`
    await expect
      .soft(
        page
      )
      .not
      .toHaveURL('/login');
    await expect(
      page
    ).toHaveTitle(
      /Dashboard/
    );
  `);
  assert.equal(multilineSoftNot.kind, 'navigation-only');
  assert.deepEqual(multilineSoftNot.matchers, ['toHaveURL', 'toHaveTitle']);

  const resolvesMixed = analyzeTestAssertions(`
    await expect(page).toHaveURL('/dashboard');
    await expect(page.title()).resolves.toBe('Dashboard');
  `);
  assert.equal(resolvesMixed.kind, 'mixed');
  assert.deepEqual(resolvesMixed.matchers, ['toHaveURL', 'toBe']);

  const rejectsMixed = analyzeTestAssertions(`
    await expect(Promise.reject(new Error('fail'))).rejects.toThrow('fail');
  `);
  assert.equal(rejectsMixed.kind, 'mixed');
  assert.deepEqual(rejectsMixed.matchers, ['toThrow']);
});

test('S04: comment/string/template giả không đếm; syntax mơ hồ hoặc template interpolation gọi hàm -> unknown', () => {
  const fakeInCommentAndString = analyzeTestAssertions(`
    await page.goto(\`\${baseUrl}/login\`);
    // await expect(page.getByRole('heading')).toBeVisible();
    /* await expect(page.locator('#toast')).toHaveText('Saved'); */
    const note = "await expect(page.getByRole('alert')).toBeVisible()";
    const tpl = \`await expect(page.locator('.card')).toHaveCount(3)\`;
    await expect(page).toHaveURL('/dashboard');
  `);
  assert.equal(fakeInCommentAndString.kind, 'navigation-only');
  assert.deepEqual(fakeInCommentAndString.matchers, ['toHaveURL']);

  const ambiguousTemplateCall = analyzeTestAssertions(`
    const msg = \`\${await verifyDashboard(page)}\`;
    await expect(page).toHaveURL('/dashboard');
  `);
  assert.equal(ambiguousTemplateCall.kind, 'unknown');
  assert.match(ambiguousTemplateCall.reason, /ambiguous-template-interpolation/);

  const unclosedBrace = analyzeTestAssertions(`
    if (true) {
      await expect(page).toHaveURL('/dashboard');
  `);
  assert.equal(unclosedBrace.kind, 'unknown');
  assert.match(unclosedBrace.reason, /unclosed-delimiter/);

  const unclosedString = analyzeTestAssertions(`
    const s = "unclosed string
    await expect(page).toHaveURL('/dashboard');
  `);
  assert.equal(unclosedString.kind, 'unknown');
  assert.match(unclosedString.reason, /unclosed-string-literal/);
});

test('S05: hai test liên tiếp, nested callback, hook trước/sau, sâu indentation không lẫn body', () => {
  const specSource = [
    "import { test, expect } from '@playwright/test';",
    'test.describe("Outer", () => {',
    '  test.describe("Inner", () => {',
    '    test.beforeEach(async ({ page }) => {',
    '      await expect(page.getByTestId("ready")).toBeVisible();',
    '    });',
    '',
    '    test("TC-001 - AC-001 nav only", { tag: "@smoke" }, async ({ page }) => {',
    '      await page.route("**/api/**", (route) => {',
    '        route.continue();',
    '      });',
    '      await page.goto("/login");',
    '      await expect(page).toHaveURL("/dashboard");',
    '    });',
    '        test("TC-002 - AC-001 deep indent UI assert", async ({ page }) => {',
    '          await expect(page.getByRole("heading")).toBeVisible();',
    '        });',
    '',
    '    test.afterEach(async ({ page }) => {',
    '      await expect(page.getByTestId("footer")).toBeVisible();',
    '    });',
    '  });',
    '});',
  ];

  const tc1Line = specSource.findIndex((l) => l.includes('TC-001 - AC-001')) + 1;
  const tc2Line = specSource.findIndex((l) => l.includes('TC-002 - AC-001')) + 1;

  const ext1 = extractTestCallbackBody(specSource, tc1Line);
  assert.equal(ext1.ok, true);
  assert.ok(!ext1.bodyText.includes('toBeVisible'), 'TC-001 không được hút assertion từ hook hoặc TC-002');
  const prof1 = analyzeTestAssertions(ext1.bodyText, { paramsText: ext1.paramsText });
  assert.equal(prof1.kind, 'navigation-only');
  assert.deepEqual(prof1.matchers, ['toHaveURL']);

  const ext2 = extractTestCallbackBody(specSource, tc2Line);
  assert.equal(ext2.ok, true);
  const prof2 = analyzeTestAssertions(ext2.bodyText, { paramsText: ext2.paramsText });
  assert.equal(prof2.kind, 'mixed');
  assert.deepEqual(prof2.matchers, ['toBeVisible']);
});

test('S06: helper call, custom expect, custom matcher, expect.poll, expect.configure, dynamic call -> unknown', () => {
  const withHelper = analyzeTestAssertions(`
    await page.goto('/login');
    await expect(page).toHaveURL('/dashboard');
    await verifyDashboardWidgets(page);
  `);
  assert.equal(withHelper.kind, 'unknown');
  assert.match(withHelper.reason, /unresolved-helper-call:verifyDashboardWidgets/);

  const customExpect = analyzeTestAssertions(`
    await customExpect(page.getByRole('heading')).toBeVisible();
  `);
  assert.equal(customExpect.kind, 'unknown');
  assert.match(customExpect.reason, /unresolved-helper-call:customExpect/);

  const customMatcher = analyzeTestAssertions(`
    await expect(page).toHaveValidSessionCookie();
  `);
  assert.equal(customMatcher.kind, 'unknown');
  assert.match(customMatcher.reason, /custom-or-unknown-matcher:toHaveValidSessionCookie/);

  const expectPoll = analyzeTestAssertions(`
    await expect.poll(async () => page.url()).toContain('/dashboard');
  `);
  assert.equal(expectPoll.kind, 'unknown');
  assert.match(expectPoll.reason, /unsupported-expect-variant:expect\.poll/);

  const expectConfigure = analyzeTestAssertions(`
    const softExpect = expect.configure({ soft: true });
    await softExpect(page).toHaveURL('/dashboard');
  `);
  assert.equal(expectConfigure.kind, 'unknown');
  assert.match(expectConfigure.reason, /unsupported-expect-variant:expect\.configure/);

  const dynamicMatcher = analyzeTestAssertions(`
    await expect(page)[matcherName]('/dashboard');
  `);
  assert.equal(dynamicMatcher.kind, 'unknown');
  assert.match(dynamicMatcher.reason, /dynamic-or-incomplete-expect-chain/);
});

test('S07: toHaveTitle/toHaveURL trên locator hoặc custom receiver không rõ -> unknown (không coi là page navigation)', () => {
  const locatorTitle = analyzeTestAssertions(`
    await page.goto('/dashboard');
    await expect(page.locator('.card-header')).toHaveTitle('Account Overview');
  `);
  assert.equal(locatorTitle.kind, 'unknown');
  assert.match(locatorTitle.reason, /non-page-navigation-receiver/);

  const customReceiverTitle = analyzeTestAssertions(`
    await expect(customPopupPage).toHaveTitle('Popup');
  `);
  assert.equal(customReceiverTitle.kind, 'unknown');
  assert.match(customReceiverTitle.reason, /non-page-navigation-receiver:customPopupPage/);

  const customReceiverUrl = analyzeTestAssertions(
    `
    test('TC-001 - AC-001 no page fixture', async ({ browser }) => {
      const popup = await browser.newPage();
      await expect(popup).toHaveURL('/popup');
    });
  `,
  );
  assert.equal(customReceiverUrl.kind, 'unknown');
  assert.match(customReceiverUrl.reason, /non-page-navigation-receiver:popup/);
});

test('loadAutomatedTests: gắn đúng assertionProfile và onlyNavigationAssert từ file spec thật trên đĩa', () => {
  const specContent = [
    "import { test, expect } from '@playwright/test';",
    'test.describe("Auth", { tag: "@REQ-001" }, () => {',
    '  test("TC-001 - AC-001 chỉ assert URL", async ({ page }) => {',
    '    await page.goto("/login");',
    '    await expect(page).toHaveURL("/dashboard");',
    '  });',
    '  test("TC-002 - AC-001 assert URL + UI", async ({ page }) => {',
    '    await page.goto("/login");',
    '    await expect(page).toHaveURL("/dashboard");',
    '    await expect(page.getByRole("heading")).toBeVisible();',
    '  });',
    '});',
  ].join('\n');

  withRepo({ 'playwright/tests/auth.spec.ts': specContent }, (root) => {
    const listJson = {
      config: { rootDir: path.join(root, 'playwright/tests') },
      suites: [
        {
          specs: [
            {
              title: 'TC-001 - AC-001 chỉ assert URL',
              file: 'auth.spec.ts',
              line: 3,
              tags: ['@REQ-001'],
            },
            {
              title: 'TC-002 - AC-001 assert URL + UI',
              file: 'auth.spec.ts',
              line: 7,
              tags: ['@REQ-001'],
            },
          ],
        },
      ],
    };

    const res = loadAutomatedTests(root, { listJson });
    assert.equal(res.error, null);
    assert.equal(res.tests.length, 2);

    const tc1 = res.tests.find((t) => t.tcId === 'TC-001');
    assert.equal(tc1.onlyNavigationAssert, true);
    assert.equal(tc1.assertionProfile.kind, 'navigation-only');
    assert.deepEqual(tc1.assertionProfile.matchers, ['toHaveURL']);
    assert.equal(tc1.assertionCount, 1);

    const tc2 = res.tests.find((t) => t.tcId === 'TC-002');
    assert.equal(tc2.onlyNavigationAssert, false);
    assert.equal(tc2.assertionProfile.kind, 'mixed');
    assert.deepEqual(tc2.assertionProfile.matchers, ['toHaveURL', 'toBeVisible']);
    assert.equal(tc2.assertionCount, 2);
  });
});

// ===========================================================================
// Plan 14 Phase 3: Verified Helper Imports, Missing Awaits & Canonical Metadata (TC-14-P3-05)
// ===========================================================================

test('TC-14-P3-05: extractVerifiedHelperImports, analyzeTestAssertions và findMissingAwaits nhận diện alias/multiline import và bắt thiếu await (AC-14-P3-04)', () => {
  const specLines = [
    'import {',
    '  expectNoTextOverflow as checkOverflow,',
    '  expectResponsiveIntegrity,',
    "} from '../../src/support/ui-checks';",
    "import { expectIdempotentSubmit } from '../support/deep-guards';",
    "import { expectNoTextOverflow as fakeLocal } from './local-helper';",
    'test("TC-001 - AC-001 check UI and idempotency", async ({ page }) => {',
    '  checkOverflow(page);',
    '  await expectIdempotentSubmit(page, page.locator("#btn"), "/api/login");',
    '  await Promise.all([expectResponsiveIntegrity(page)]);',
    '});',
  ];

  const verifiedMap = extractVerifiedHelperImports(specLines);
  assert.equal(verifiedMap.get('checkOverflow'), 'expectNoTextOverflow');
  assert.equal(verifiedMap.get('expectResponsiveIntegrity'), 'expectResponsiveIntegrity');
  assert.equal(verifiedMap.get('expectIdempotentSubmit'), 'expectIdempotentSubmit');
  assert.equal(verifiedMap.has('fakeLocal'), false, 'không được nhận diện import từ module không phải support/ui-checks hoặc support/deep-guards');

  const profile = analyzeTestAssertions(specLines);
  assert.equal(profile.kind, 'mixed');
  assert.equal(profile.weakExistenceOnly, false);
  assert.deepEqual(profile.matchers, [
    'helper:expectNoTextOverflow',
    'helper:expectIdempotentSubmit',
    'helper:expectResponsiveIntegrity',
  ]);

  const missing = findMissingAwaits(specLines, 1, undefined, verifiedMap);
  assert.equal(missing.length, 1, 'chỉ checkOverflow(page) thiếu await; Promise.all và await không bị báo');
  assert.equal(missing[0].line, 8);
  assert.equal(missing[0].matcher, 'helper:expectNoTextOverflow');

  // Hàm nội bộ trùng tên nhưng không import từ support/ui-checks -> bị từ chối công nhận là verified helper
  const unverifiedLocal = analyzeTestAssertions(`
    await page.goto('/login');
    await expectNoTextOverflow(page);
  `);
  assert.equal(unverifiedLocal.kind, 'unknown');
  assert.match(unverifiedLocal.reason, /unresolved-helper-call:expectNoTextOverflow/);

  // Weak existence assertion detection
  const weakOnly = analyzeTestAssertions(`
    const res = { ok: true };
    expect(res).toBeDefined();
    expect(res.ok).toBeTruthy();
  `);
  assert.equal(weakOnly.kind, 'mixed');
  assert.equal(weakOnly.weakExistenceOnly, true);
});

test('TC-14-P3-05b: loadRequirements và loadTestCases đọc đúng Canonical Metadata (Page exposure, UI coverage, XSS applicability, Coverage notes, Capabilities)', () => {
  const reqMd = `---
id: REQ-101
title: Deep Sign In
status: Ready for Test
test_cases: test-cases/REQ-101.md
---
# REQ-101
- **Page exposure**: Public
- **UI coverage**: Required
- **XSS applicability**: Applicable

## Coverage notes
| Aspect | Status | Notes |
|---|---|---|
| Idempotency | Required | Chống double-submit |

## Acceptance criteria
### AC-001: Sign in
`;
  const tcMd = `# TC REQ-101
## Traceability
| Requirement | Acceptance criterion | Test case | Automation | Spec | Priority |
|---|---|---|---|---|---|
| REQ-101 | AC-001 | TC-001 | Yes | \`tests/login.spec.ts\` | P0 |

## Test cases
### TC-001: Sign in
- **Capabilities**: ui-geometry, xss, idempotency
`;

  withRepo({ 'requirements/REQ-101.md': reqMd, 'test-cases/REQ-101.md': tcMd }, (root) => {
    const [req] = loadRequirements(root);
    assert.equal(req.pageExposure, 'Public');
    assert.deepEqual(req.uiCoverage, { status: 'Required', reason: null });
    assert.deepEqual(req.xssApplicability, { status: 'Applicable', reason: null });
    assert.equal(req.coverageNotes.length, 1);
    assert.equal(req.coverageNotes[0].aspect, 'Idempotency');

    const tcs = loadTestCases(root);
    assert.equal(tcs.details.length, 1);
    assert.deepEqual(tcs.details[0].capabilities, ['ui-geometry', 'xss', 'idempotency']);
  });
});

test('TC-14-P3-05c: extractVerifiedHelperImports nhận diện expectNetworkFaultRecovery, expectMultiTabConcurrency và CommonJS require từ core/deep-testing', () => {
  const cjsSpec = [
    "const { expectNoTextOverflow, expectNetworkFaultRecovery: checkFault, expectMultiTabConcurrency } = require('../../core/deep-testing');",
    "test('TC-001 - AC-001 resilience check', async ({ page }) => {",
    "  await expectNoTextOverflow(page);",
    "  await checkFault(page, async () => {}, { urlPattern: '**/api', errorLocator: page.locator('#err') });",
    "  await expectMultiTabConcurrency(page, { setupBothTabs: async () => {}, tabAAction: async () => {}, tabBConflictingAction: async () => {}, verifyConflictOrIsolation: async () => {} });",
    "});",
  ];
  const map = extractVerifiedHelperImports(cjsSpec);
  assert.equal(map.get('expectNoTextOverflow'), 'expectNoTextOverflow');
  assert.equal(map.get('checkFault'), 'expectNetworkFaultRecovery');
  assert.equal(map.get('expectMultiTabConcurrency'), 'expectMultiTabConcurrency');

  const profile = analyzeTestAssertions(cjsSpec);
  assert.equal(profile.kind, 'mixed');
  assert.deepEqual(profile.matchers, [
    'helper:expectNoTextOverflow',
    'helper:expectNetworkFaultRecovery',
    'helper:expectMultiTabConcurrency',
  ]);
});

// ===========================================================================
// Plan 15 Phase 1 & 4: Metadata Sync & API Deep Guards (TC-15-01, TC-15-02)
// ===========================================================================

test('TC-15-01: loadRequirements nhận diện đầy đủ Page exposure (Customer, Admin) và XSS applicability: Exempt (reason: ...)', () => {
  const reqCustomerMd = `---
id: REQ-201
title: Customer Portal
status: Ready for Test
test_cases: test-cases/REQ-201.md
---
# REQ-201
- **Page exposure**: Customer
- **UI coverage**: Required
- **XSS applicability**: Applicable
### AC-001: View order
`;
  const reqAdminMd = `---
id: REQ-202
title: Admin Internal Tool
status: Ready for Test
test_cases: test-cases/REQ-202.md
---
# REQ-202
- **Page exposure**: Admin
- **UI coverage**: Exempt (reason: Headless API service)
- **XSS applicability**: Exempt (reason: Internal admin RBAC with strict CSP)
### AC-001: Sync catalog
`;

  withRepo(
    {
      'requirements/REQ-201.md': reqCustomerMd,
      'requirements/REQ-202.md': reqAdminMd,
    },
    (root) => {
      const reqs = loadRequirements(root);
      const r201 = reqs.find((r) => r.id === 'REQ-201');
      const r202 = reqs.find((r) => r.id === 'REQ-202');

      assert.equal(r201.pageExposure, 'Customer');
      assert.deepEqual(r201.xssApplicability, { status: 'Applicable', reason: null });

      assert.equal(r202.pageExposure, 'Admin');
      assert.deepEqual(r202.uiCoverage, { status: 'Exempt', reason: 'Headless API service' });
      assert.deepEqual(r202.xssApplicability, {
        status: 'Exempt',
        reason: 'Internal admin RBAC with strict CSP',
      });
    },
  );
});

test('TC-15-02: extractVerifiedHelperImports nhận diện 4 hàm từ support/api-guards và bắt thiếu await', () => {
  const apiSpecLines = [
    'import {',
    '  expectApiSchemaContract as assertContract,',
    '  expectBolaForbidden,',
    '  expectMassAssignmentIgnored,',
    '  expectIdempotentApiMutation,',
    "} from '../support/api-guards';",
    'test("TC-001 - AC-001 API security and contract checks", async ({ request }) => {',
    '  const res = await request.get("/api/orders/1");',
    '  assertContract(res, { expectedStatus: 200 });',
    '  await expectBolaForbidden(res);',
    '  await expectMassAssignmentIgnored(res, async () => {});',
    '  await expectIdempotentApiMutation(async () => request.post("/api/orders"));',
    '});',
  ];

  const verifiedMap = extractVerifiedHelperImports(apiSpecLines);
  assert.equal(verifiedMap.get('assertContract'), 'expectApiSchemaContract');
  assert.equal(verifiedMap.get('expectBolaForbidden'), 'expectBolaForbidden');
  assert.equal(verifiedMap.get('expectMassAssignmentIgnored'), 'expectMassAssignmentIgnored');
  assert.equal(verifiedMap.get('expectIdempotentApiMutation'), 'expectIdempotentApiMutation');

  const profile = analyzeTestAssertions(apiSpecLines);
  assert.equal(profile.kind, 'mixed');
  assert.deepEqual(profile.matchers, [
    'helper:expectApiSchemaContract',
    'helper:expectBolaForbidden',
    'helper:expectMassAssignmentIgnored',
    'helper:expectIdempotentApiMutation',
  ]);

  const missing = findMissingAwaits(apiSpecLines, 1, undefined, verifiedMap);
  assert.equal(missing.length, 1, 'assertContract thiếu await phải bị phát hiện');
  assert.equal(missing[0].matcher, 'helper:expectApiSchemaContract');
});

test('TC-17-P3-01: extractVerifiedHelperImports nhận diện helper tracking từ support/mixpanel-capture', () => {
  const lines = [
    'import {',
    '  startMixpanelCapture,',
    '  expectMixpanelEvent as expectEvent,',
    '  expectNoMixpanelEvent,',
    "} from '../support/mixpanel-capture';",
    'test("TC-030 - AC-011 sign in fires tracking", async ({ page }) => {',
    '  const capture = startMixpanelCapture(page);',
    '  expectEvent(capture, "Sign In Completed", { count: 1 });',
    '  await expectNoMixpanelEvent(capture, "Sign In Failed");',
    '});',
  ];

  const verifiedMap = extractVerifiedHelperImports(lines);
  assert.equal(verifiedMap.get('expectEvent'), 'expectMixpanelEvent');
  assert.equal(verifiedMap.get('expectNoMixpanelEvent'), 'expectNoMixpanelEvent');
  assert.equal(verifiedMap.has('startMixpanelCapture'), false, 'startMixpanelCapture không phải assertion');

  const profile = analyzeTestAssertions(lines);
  assert.equal(profile.kind, 'mixed');
  assert.deepEqual(profile.matchers, ['helper:expectMixpanelEvent', 'helper:expectNoMixpanelEvent']);

  const missing = findMissingAwaits(lines, 1, undefined, verifiedMap);
  assert.equal(missing.length, 1, 'expectEvent thiếu await phải bị phát hiện');
  assert.equal(missing[0].matcher, 'helper:expectMixpanelEvent');

  const otherModule = extractVerifiedHelperImports([
    "import { expectMixpanelEvent } from '../support/analytics';",
  ]);
  assert.equal(otherModule.size, 0, 'chỉ tin helper import từ support/mixpanel-capture');
});
