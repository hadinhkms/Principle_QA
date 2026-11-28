import type { Page } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { evaluateInteractiveA11yInScope, isActiveFocusInViewport } from './ui-a11y-dom';

export interface A11yPairResult {
  screenshotPath: string;
  a11yTreePath: string;
  focusInViewport: boolean;
  visibleInteractiveCount: number;
  violations: string[];
}

export interface A11yPairOptions {
  outDir: string;
  name: string;
  fullPage?: boolean;
  maxElements?: number;
}

/**
 * Capture a paired PNG screenshot and Accessibility Tree JSON snapshot (BR-01, AC-01).
 * Composes without mutating `evidence-collector.ts`; fails loudly if either output is missing.
 */
export async function captureA11yScreenshotPair(
  page: Page,
  options: A11yPairOptions,
): Promise<A11yPairResult> {
  const safeName = options.name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/\.png$/i, '');
  if (!safeName) {
    throw new Error('A11Y_PAIR_INVALID_NAME: name must contain at least one safe character');
  }
  fs.mkdirSync(options.outDir, { recursive: true });
  const screenshotPath = path.join(options.outDir, `${safeName}.png`);
  const a11yTreePath = path.join(options.outDir, `${safeName}.a11y.json`);

  await page.screenshot({ path: screenshotPath, fullPage: options.fullPage ?? false });
  const domA11y = await evaluateInteractiveA11yInScope(page, options.maxElements ?? 200);
  const focusCheck = await isActiveFocusInViewport(page);

  let ariaYaml: string | null = null;
  try {
    ariaYaml = await page.locator('body').ariaSnapshot();
  } catch {
    ariaYaml = null;
  }

  const payload = {
    schemaVersion: 'a11y-pair/1',
    name: safeName,
    url: page.url(),
    viewport: page.viewportSize(),
    focus: focusCheck,
    interactive: domA11y,
    ariaSnapshot: ariaYaml,
  };
  fs.writeFileSync(a11yTreePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');

  if (!fs.existsSync(screenshotPath) || !fs.existsSync(a11yTreePath)) {
    throw new Error('A11Y_PAIR_INCOMPLETE: expected both PNG screenshot and A11y JSON artifact');
  }
  return {
    screenshotPath,
    a11yTreePath,
    focusInViewport: focusCheck.inViewport,
    visibleInteractiveCount: domA11y.visibleInteractiveCount,
    violations: domA11y.violations,
  };
}
