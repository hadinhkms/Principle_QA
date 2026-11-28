'use strict';

function renderSpecTemplate({ reqId, slug, title }) {
  const cleanTitle = title || `Feature ${reqId}`;
  const cleanSlug = slug || 'feature';

  return `import { test, expect } from '../fixtures/test-fixtures';
import {
  expectNoHorizontalScroll,
  expectNoTextOverflow,
  expectNotOccluded,
  expectInteractiveA11y,
  expectResponsiveIntegrity,
} from '../support/ui-checks';
import {
  expectIdempotentSubmit,
  expectSafeXssRender,
  expectStatePersistence,
  expectBoundaryRejected,
  XSS_PAYLOADS,
} from '../support/deep-guards';

/**
 * ${reqId} - ${cleanTitle}
 * Requirement : requirements/${reqId}-${cleanSlug}.md
 */
test.describe('${reqId} - ${cleanTitle}', { tag: '@${reqId}' }, () => {
  test.fixme(
    'TC-001 - AC-001 verify state persistence after reload',
    { tag: ['@wip', '@p0', '@smoke'] },
    async ({ page }) => {
      await page.goto('/${cleanSlug}');
      await page.getByRole('button', { name: /save|submit|lưu/i }).click();
      await expectStatePersistence(page, async () => {
        await expect(page.getByRole('status')).toBeVisible();
      });
    },
  );

  test.fixme(
    'TC-002 - AC-002 verify boundary and invalid input rejection',
    { tag: ['@wip', '@p1'] },
    async ({ page }) => {
      await page.goto('/${cleanSlug}');
      await expectBoundaryRejected(
        page,
        async () => {
          await page.getByRole('textbox').first().fill('');
          await page.getByRole('button', { name: /save|submit|lưu/i }).click();
        },
        page.getByRole('alert'),
        { mutationUrlPattern: '/api/${cleanSlug}' },
      );
    },
  );

  test.fixme(
    'TC-003 - AC-003 verify idempotent submit under rapid clicks',
    { tag: ['@wip', '@p1'] },
    async ({ page }) => {
      await page.goto('/${cleanSlug}');
      await expectIdempotentSubmit(
        page,
        page.getByRole('button', { name: /save|submit|lưu/i }),
        '/api/${cleanSlug}',
        { methods: ['POST', 'PUT', 'PATCH'] },
      );
    },
  );

  test.fixme(
    'TC-004 - AC-004 verify UI geometry and interactive accessibility',
    { tag: ['@wip', '@p1'] },
    async ({ page }) => {
      await page.goto('/${cleanSlug}');
      const mainRegion = page.locator('main, [role="main"], form').first();
      await expectNoHorizontalScroll(page);
      await expectNoTextOverflow(mainRegion);
      await expectNotOccluded(page.getByRole('button').first());
      await expectInteractiveA11y(mainRegion);
    },
  );

  test.fixme(
    'TC-005 - AC-005 verify responsive integrity across viewports',
    { tag: ['@wip', '@p2'] },
    async ({ page }) => {
      await page.goto('/${cleanSlug}');
      await expectResponsiveIntegrity(page, {
        requiredLocators: [page.locator('main, [role="main"], form').first()],
        optionalLocators: [page.locator('aside, nav').first()],
      });
    },
  );

  test.fixme(
    'TC-006 - AC-006 verify safe XSS sink rendering',
    { tag: ['@wip', '@p1'] },
    async ({ page }) => {
      await page.goto('/${cleanSlug}');
      await expectSafeXssRender(
        page,
        async (payload) => {
          await page.getByRole('textbox').first().fill(payload);
          await page.getByRole('button', { name: /save|submit|lưu/i }).click();
        },
        {
          sinkLocator: page.locator('main, [role="main"]').first(),
          payloads: XSS_PAYLOADS.slice(0, 3),
        },
      );
    },
  );
});
`;
}

module.exports = { renderSpecTemplate };
