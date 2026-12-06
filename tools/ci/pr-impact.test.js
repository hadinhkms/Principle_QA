'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { impactedReqs, grepFragment, importTargets, repoIo } = require('./pr-impact');

// Mô phỏng layout thật: spec -> fixtures/test-fixtures -> pages/* -> pages/base.page.
const FILES = {
  'playwright/tests/auth/login.spec.ts':
    "import { test } from '../fixtures/test-fixtures';\ntest.describe('x', { tag: '@REQ-001' }, () => {});",
  'playwright/tests/orders/orders.spec.ts':
    "import { users } from '../data/users';\ntest.describe('y', { tag: '@REQ-007' }, () => {});",
  'playwright/tests/misc/untagged.spec.ts': "import { LoginPage } from '../pages/login.page';",
  'playwright/tests/fixtures/test-fixtures.ts':
    "import { LoginPage } from '../pages/login.page';\nimport {\n  DashboardPage,\n} from '../pages/dashboard.page';",
  'playwright/tests/pages/login.page.ts': "import { BasePage } from './base.page';",
  'playwright/tests/pages/dashboard.page.ts': "import { BasePage } from './base.page';",
  'playwright/tests/pages/base.page.ts': "import type { Page } from '@playwright/test';",
  'playwright/tests/data/users.ts': "export * from '../support/env';",
  'playwright/tests/support/env.ts': '',
};
const io = {
  readFile: (p) => FILES[p] ?? null,
  listFiles: () => Object.keys(FILES),
};

test('requirement and test-case files map to their REQ id', () => {
  const files = ['requirements/REQ-001-sign-in.md', 'test-cases/REQ-002-sign-up.automation-plan.md'];
  assert.deepEqual(impactedReqs(files, io), ['REQ-001', 'REQ-002']);
});

test('a changed spec maps to the @REQ tags it declares', () => {
  assert.deepEqual(impactedReqs(['playwright/tests/orders/orders.spec.ts'], io), ['REQ-007']);
});

test('a page reached only through a fixture still selects the spec (fixture -> page -> spec)', () => {
  assert.deepEqual(impactedReqs(['playwright/tests/pages/dashboard.page.ts'], io), ['REQ-001']);
});

test('a deep shared module selects every REQ that reaches it, including via re-exports', () => {
  assert.deepEqual(impactedReqs(['playwright/tests/pages/base.page.ts'], io), ['REQ-001']);
  assert.deepEqual(impactedReqs(['playwright/tests/support/env.ts'], io), ['REQ-007']);
});

test('unrelated, deleted or traceability-only changes select nothing', () => {
  const files = ['README.md', 'test-cases/traceability.md', 'playwright/tests/gone/deleted.spec.ts', ''];
  assert.deepEqual(impactedReqs(files, io), []);
  assert.equal(grepFragment([]), '');
});

test('Windows separators and ./ prefixes are normalised', () => {
  assert.deepEqual(impactedReqs(['.\\requirements\\REQ-003-x.md'], io), ['REQ-003']);
});

test('grep fragment anchors each id so REQ-001 does not match REQ-0010', () => {
  const fragment = grepFragment(['REQ-001', 'REQ-007']);
  assert.equal(fragment, '@REQ-001\\b|@REQ-007\\b');
  const re = new RegExp(fragment);
  assert.ok(re.test('REQ-001 - Sign in @REQ-001 @p1'));
  assert.ok(!re.test('@REQ-0010'));
});

test('importTargets resolves relative paths and ignores package imports', () => {
  const file = 'playwright/tests/auth/login.spec.ts';
  const text = "import { a } from '../pages/login.page';\nimport { b } from '@playwright/test';\nexport * from './x.ts';";
  assert.deepEqual(importTargets(file, text), ['playwright/tests/pages/login.page', 'playwright/tests/auth/x']);
});

test('against the real repo, page objects behind test-fixtures select REQ-001', () => {
  for (const file of ['playwright/tests/pages/login.page.ts', 'playwright/tests/pages/dashboard.page.ts']) {
    assert.deepEqual(impactedReqs([file], repoIo()), ['REQ-001'], file);
  }
});

test('resolves tsconfig path aliases (@pages/*, @fixtures/*, @support/*, @data/*, @api/*)', () => {
  const tsconfig = JSON.stringify({
    compilerOptions: {
      baseUrl: '.',
      paths: {
        '@fixtures/*': ['./tests/fixtures/*'],
        '@pages/*': ['./tests/pages/*'],
        '@api/*': ['./tests/api/*'],
        '@data/*': ['./tests/data/*'],
        '@support/*': ['./tests/support/*'],
      },
    },
  });
  const aliasFiles = {
    'playwright/tsconfig.json': tsconfig,
    'playwright/tests/auth/a.spec.ts':
      "import { test } from '@fixtures/app';\ntest.describe('a', { tag: '@REQ-011' }, () => {});",
    'playwright/tests/fixtures/app.ts': "import { PageA } from '@pages/page-a';",
    'playwright/tests/pages/page-a.ts': "import { apiCall } from '@api/client';",
    'playwright/tests/api/client.ts': "import { cfg } from '@support/cfg';",
    'playwright/tests/support/cfg.ts': "import { seed } from '@data/seed';",
    'playwright/tests/data/seed.ts': 'export const seed = 1;',
  };
  const aliasIo = {
    readFile: (p) => aliasFiles[p] ?? null,
    listFiles: () => Object.keys(aliasFiles).filter((k) => k.endsWith('.ts')),
  };
  assert.deepEqual(impactedReqs(['playwright/tests/data/seed.ts'], aliasIo), ['REQ-011']);
});

test('resolves barrel index.ts imports, custom qa.config.json projectDir and circular imports', () => {
  const customFiles = {
    'qa.config.json': JSON.stringify({ projectDir: 'e2e' }),
    'e2e/tests/orders/order.spec.ts':
      "import { helper } from '../support';\ntest.describe('o', { tag: '@REQ-022' }, () => {});",
    'e2e/tests/support/index.ts': "export * from './cycle-a';",
    'e2e/tests/support/cycle-a.ts': "import { b } from './cycle-b'; export const helper = b;",
    'e2e/tests/support/cycle-b.ts': "import { helper } from './cycle-a'; export const b = helper;",
  };
  const customIo = {
    readFile: (p) => customFiles[p] ?? null,
    listFiles: () => Object.keys(customFiles).filter((k) => k.endsWith('.ts')),
  };
  assert.deepEqual(impactedReqs(['e2e/tests/support/cycle-b.ts'], customIo), ['REQ-022']);

  const trailingFiles = {
    ...customFiles,
    'e2e/tests/orders/trailing.spec.ts':
      "import { helper } from '../support/';\ntest.describe('t', { tag: '@REQ-023' }, () => {});",
  };
  const trailingIo = {
    readFile: (p) => trailingFiles[p] ?? null,
    listFiles: () => Object.keys(trailingFiles).filter((k) => k.endsWith('.ts')),
  };
  assert.deepEqual(impactedReqs(['e2e/tests/support/cycle-b.ts'], trailingIo), ['REQ-022', 'REQ-023']);
});
