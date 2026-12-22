import { expect, type Page } from '@playwright/test';
import { collectStaticCraftSnapshot } from './visual-craft-dom';
import { scanMotionElements } from './visual-craft-motion';
import {
  evaluateVisualCraftSnapshot,
  type DomCraftSnapshot,
  type VisualCraftArchetype,
  type VisualCraftOptions,
  type VisualCraftReport,
  type VisualCraftRuleName,
  type VisualCraftSeverity,
  type VisualCraftViolation,
} from './visual-craft-rules';

export {
  evaluateVisualCraftSnapshot,
  type DomCraftSnapshot,
  type VisualCraftArchetype,
  type VisualCraftOptions,
  type VisualCraftReport,
  type VisualCraftRuleName,
  type VisualCraftSeverity,
  type VisualCraftViolation,
};

export const VISUAL_CRAFT_VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
] as const;

export const REAL_DEVICE_BOUNDARY_LABEL = 'NOT_VERIFIED_EMULATION_ONLY';

/**
 * Collect DOM/CSSOM visual-craft metrics on a live Playwright page and evaluate
 * all 6 craft rules (zero baseline, pure DOM/CSSOM, < 150ms/viewport).
 */
export async function runVisualCraftChecks(
  page: Page,
  options?: VisualCraftOptions,
): Promise<VisualCraftReport> {
  await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
  const base = await collectStaticCraftSnapshot(page);

  let motion: DomCraftSnapshot['motion'] = { totalAnimated: 0, offenders: [] };
  if (!options?.disabledRules?.includes('reducedMotion')) {
    const baseline = await scanMotionElements(page, false);
    if (baseline.totalAnimated > 0) {
      // Playwright cannot read the emulated value back, so read it from the page and restore exactly that.
      const wasReduced = await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      try {
        const reduced = await scanMotionElements(page, true);
        motion = { totalAnimated: baseline.totalAnimated, offenders: reduced.offenders };
      } finally {
        await page.emulateMedia({ reducedMotion: wasReduced ? 'reduce' : 'no-preference' });
      }
    }
  }

  return evaluateVisualCraftSnapshot({ ...base, motion }, options);
}

/**
 * Assert that a Playwright page passes visual craft checks at the configured
 * severity threshold (default: fails on P0 and P1 violations).
 */
export async function expectVisualCraft(
  page: Page,
  options?: VisualCraftOptions,
): Promise<void> {
  const report = await runVisualCraftChecks(page, options);
  const failOn = new Set<VisualCraftSeverity>(options?.failOn ?? ['P0', 'P1']);
  const blocking = report.violations.filter((v) => failOn.has(v.severity));
  const detail = blocking
    .map((v) => `[${v.severity}] ${v.rule} (${v.selector}): ${v.computedValue} — expected ${v.expected}`)
    .join('\n');

  expect(blocking, `Visual Craft Gate failed (${report.archetype}):\n${detail}`).toEqual([]);
}
