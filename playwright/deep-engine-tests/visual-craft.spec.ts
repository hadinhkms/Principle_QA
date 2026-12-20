import { test, expect } from '../tests/fixtures/test-fixtures';
import {
  expectVisualCraft,
  REAL_DEVICE_BOUNDARY_LABEL,
  runVisualCraftChecks,
  VISUAL_CRAFT_VIEWPORTS,
} from '../tests/support/visual-craft-checks';
import {
  CLEAN_LANDING_HTML,
  EMPTY_H1_ONLY_HTML,
  SLOP_LANDING_HTML,
  WORKSPACE_CAD_VN_HTML,
} from './visual-craft.pages';

test.describe('Phase 2 - Automated Browser Visual Craft Gate (HM-18)', () => {
  test('HM-18 - TC-2.1 clean landing passes expectVisualCraft across 1440/1024/768/390 viewports', async ({
    page,
  }) => {
    expect(REAL_DEVICE_BOUNDARY_LABEL).toBe('NOT_VERIFIED_EMULATION_ONLY');
    expect(VISUAL_CRAFT_VIEWPORTS.map((v) => v.width)).toEqual([1440, 1024, 768, 390]);

    for (const vp of VISUAL_CRAFT_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.setContent(CLEAN_LANDING_HTML);
      await expectVisualCraft(page, { archetype: 'landing', failOn: ['P0', 'P1', 'P2'] });
    }
  });

  test('HM-18 - TC-2.2 slop fixture triggers all 6 visual craft rules with selector and computedValue', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.setContent(SLOP_LANDING_HTML);

    const report = await runVisualCraftChecks(page, { archetype: 'landing' });
    const rules = new Set(report.violations.map((v) => v.rule));

    expect(rules.has('headingHierarchy')).toBe(true);
    expect(rules.has('readableMeasure')).toBe(true);
    expect(rules.has('navBudget')).toBe(true);
    expect(rules.has('imageRadiusConsistency')).toBe(true);
    expect(rules.has('noNestedCardSlop')).toBe(true);
    expect(rules.has('reducedMotion')).toBe(true);

    for (const v of report.violations) {
      expect(v.selector.length).toBeGreaterThan(0);
      expect(v.computedValue.length).toBeGreaterThan(0);
      expect(v.expected.length).toBeGreaterThan(0);
    }

    let failureMsg = '';
    try {
      await expectVisualCraft(page, { archetype: 'landing' });
    } catch (err) {
      failureMsg = String(err);
    }
    expect(failureMsg).toMatch(/Visual Craft Gate failed/);
    expect(failureMsg).toMatch(/#inner-card/);
    expect(failureMsg).toMatch(/#noisy-anim/);
  });

  test('HM-18 - TC-2.3 dense workspace/CAD/NLE, Vietnamese prose, empty h1-only page, and reducedMotion restore pass without false positives', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.setContent(WORKSPACE_CAD_VN_HTML);

    const wsReport = await runVisualCraftChecks(page, { archetype: 'workspace', maxNavLinks: 10 });
    expect(wsReport.violations).toEqual([]);
    await expectVisualCraft(page, { archetype: 'workspace', maxNavLinks: 10, failOn: ['P0', 'P1', 'P2'] });

    // Confirm try/finally restored prefers-reduced-motion back to default after check.
    const reducedStillOn = await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    expect(reducedStillOn).toBe(false);

    await page.setContent(EMPTY_H1_ONLY_HTML);
    const emptyReport = await runVisualCraftChecks(page, { archetype: 'landing' });
    expect(emptyReport.violations).toEqual([]);
    expect(emptyReport.skippedRules).toContain('readableMeasure');
    expect(emptyReport.skippedRules).toContain('imageRadiusConsistency');
    expect(emptyReport.skippedRules).toContain('reducedMotion');
    await expectVisualCraft(page, { archetype: 'landing', failOn: ['P0', 'P1', 'P2'] });
  });
});
