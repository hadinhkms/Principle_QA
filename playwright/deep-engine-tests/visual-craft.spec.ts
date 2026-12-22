import type { Page } from '@playwright/test';
import { test, expect } from '../tests/fixtures/test-fixtures';
import { collectStaticCraftSnapshot } from '../tests/support/visual-craft-dom';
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

// Wrap a page so the reduced-phase motion scan (the only evaluate() call passing `true`) throws.
function withFailingReducedScan(page: Page): Page {
  const failing = (...args: unknown[]): Promise<unknown> =>
    args[1] === true ? Promise.reject(new Error('scan boom')) : Reflect.apply(page.evaluate, page, args);
  return new Proxy(page, {
    get: (target, key) => (key === 'evaluate' ? failing : Reflect.get(target, key, target)),
  });
}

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

  test('HM-18 - TC-2.4 dividers and fully transparent shadows are not cards; visible borders and shadows still are', async ({
    page,
  }) => {
    const wrap = async (style: string): Promise<string[]> => {
      await page.setContent(
        `<main><section id="outer" style="padding:16px;width:600px;${style}">
          <article id="inner" style="border:1px solid #ccc;width:300px;height:120px">Card</article>
        </section></main>`,
      );
      const report = await runVisualCraftChecks(page);
      return report.violations.filter((v) => v.rule === 'noNestedCardSlop').map((v) => v.selector);
    };

    for (const style of [
      'border-top:1px solid #ccc',
      'border-block:1px solid #ccc',
      'box-shadow:0 0 #0000,0 0 #0000',
      'box-shadow:0 1px 3px rgb(0 0 0 / 0)',
      'border:1px solid transparent',
    ]) {
      expect(await wrap(style), `not a card: ${style}`).toEqual([]);
    }
    for (const style of [
      'border:1px solid #ccc',
      'border:1px solid #ccc;border-left:0',
      'box-shadow:0 0 #0000,0 1px 3px rgb(0 0 0 / 0.1)',
      'box-shadow:0 1px 3px rgb(255, 0, 0)',
    ]) {
      expect(await wrap(style), `is a card: ${style}`).toEqual(['#inner']);
    }
  });

  test('HM-18 - TC-01 hairline box-shadow rules are not cards; ring, blur and mixed-layer shadows still are', async ({
    page,
  }) => {
    const wrap = async (shadow: string): Promise<string[]> => {
      await page.setContent(
        `<main><section id="outer" style="padding:16px;width:600px;box-shadow:${shadow}">
          <article id="inner" style="border:1px solid #ccc;width:300px;height:120px">Card</article>
        </section></main>`,
      );
      const report = await runVisualCraftChecks(page);
      return report.violations.filter((v) => v.rule === 'noNestedCardSlop').map((v) => v.selector);
    };
    for (const shadow of ['inset 0 -1px 0 #ccc', 'inset 0 1px 0 #ccc', '0 1px 0 #ccc']) {
      expect(await wrap(shadow), `not a card: ${shadow}`).toEqual([]);
    }
    for (const shadow of [
      '0 0 0 1px #ccc',
      'inset 0 0 0 1px #ccc',
      '0 1px 3px rgb(0 0 0 / 0.2)',
      '0 1px 0 #ccc, 0 4px 12px rgb(0 0 0 / 0.2)',
    ]) {
      expect(await wrap(shadow), `is a card: ${shadow}`).toEqual(['#inner']);
    }
  });

  test('HM-18 - TC-02 prefers-reduced-motion is restored on page, on context, when off, and when the scan throws', async ({
    page,
    browser,
  }) => {
    const html = '<main><h1>Title</h1><div style="transition:transform 400ms">x</div></main>';
    const isReduced = (p: typeof page): Promise<boolean> =>
      p.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    await page.setContent(html);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await runVisualCraftChecks(page);
    expect(await isReduced(page), 'page-level reduce kept').toBe(true);

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await runVisualCraftChecks(page);
    expect(await isReduced(page), 'off stays off').toBe(false);

    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const ctxPage = await ctx.newPage();
    await ctxPage.setContent(html);
    await runVisualCraftChecks(ctxPage);
    expect(await isReduced(ctxPage), 'context-level reduce kept').toBe(true);
    await ctx.close();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(runVisualCraftChecks(withFailingReducedScan(page))).rejects.toThrow('scan boom');
    expect(await isReduced(page), 'restored after throw').toBe(true);
  });

  test('HM-18 - TC-03 narrow text columns are P2, a lone narrow column stays P1, stacked grid is not a column', async ({
    page,
  }) => {
    const para = 'Đây là một đoạn mô tả đủ dài để vượt ngưỡng một trăm hai mươi ký tự, giúp bộ kiểm đo độ rộng dòng chữ trong thẻ. '.repeat(2);
    const grid = (cols: string, extra = ''): string =>
      `<style>p{line-height:1.6;margin:0}${extra}</style><main><h1>Title</h1>
       <div style="display:grid;grid-template-columns:${cols};gap:16px">
         ${'<div><p>' + para + '</p></div>'.repeat(1)}${'<div><p>' + para + '</p></div>'}
         ${'<div><p>' + para + '</p></div>'}${'<div><p>' + para + '</p></div>'}
       </div></main>`;
    const measure = async (html: string): Promise<{ rules: string[]; sev: string[] }> => {
      await page.setContent(html);
      const r = await runVisualCraftChecks(page);
      const v = r.violations.filter((x) => x.rule === 'readableMeasure');
      return { rules: v.map((x) => x.selector), sev: v.map((x) => x.severity) };
    };

    await page.setViewportSize({ width: 1440, height: 900 });
    const four = await measure(grid('repeat(4,1fr)'));
    expect(four.sev.length).toBeGreaterThan(0);
    expect(new Set(four.sev)).toEqual(new Set(['P2']));
    await page.setContent(grid('repeat(4,1fr)'));
    await expectVisualCraft(page);

    const side = await measure(
      `<style>p{line-height:1.6;margin:0}</style><main><h1>Title</h1><div style="display:grid;grid-template-columns:1fr 280px;gap:16px">
        <div><p style="max-width:70ch">${para}</p></div><div><p>${para}</p></div></div></main>`,
    );
    expect(side.sev).toEqual(['P2']);

    const lone = await measure(
      `<style>p{line-height:1.6;margin:0}</style><main><h1>Title</h1><p style="width:280px">${para}</p></main>`,
    );
    expect(lone.sev).toEqual(['P1']);
    await expect(expectVisualCraft(page)).rejects.toThrow(/readableMeasure/);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.setContent(grid('repeat(4,1fr)', '@media(max-width:600px){div[style*=grid]{grid-template-columns:1fr!important}}'));
    const snap = await collectStaticCraftSnapshot(page);
    expect(snap.prose).toHaveLength(4);
    expect(snap.prose.every((p) => !p.inColumn)).toBe(true);
  });
});
