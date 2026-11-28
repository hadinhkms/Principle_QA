import type { Page } from '@playwright/test';
import { captureA11yScreenshotPair, type A11yPairResult } from './a11y-screenshot-pair';

export interface InteractiveStateTarget {
  label: string;
  triggerSelector: string;
  expectedOpenSelector?: string;
  closeKey?: string;
}

export interface CapturedStateEntry {
  label: string;
  status: 'captured' | 'disabled' | 'missing' | 'not_opened';
  reason?: string;
  pair?: A11yPairResult;
}

/**
 * Open interactive menus, dialogs, or tabs and capture paired PNG + A11y evidence (BR-03, AC-03).
 * Explicitly reports disabled/missing triggers instead of silently swallowing them.
 */
export async function captureInteractiveStates(
  page: Page,
  targets: InteractiveStateTarget[],
  outDir: string,
): Promise<CapturedStateEntry[]> {
  const results: CapturedStateEntry[] = [];
  for (const target of targets) {
    const trigger = page.locator(target.triggerSelector).first();
    const count = await trigger.count();
    if (count === 0) {
      results.push({
        label: target.label,
        status: 'missing',
        reason: `trigger not found: ${target.triggerSelector}`,
      });
      continue;
    }
    const disabled = await trigger.isDisabled();
    if (disabled) {
      results.push({
        label: target.label,
        status: 'disabled',
        reason: `trigger is disabled: ${target.triggerSelector}`,
      });
      continue;
    }

    await trigger.click();
    if (target.expectedOpenSelector) {
      const opened = page.locator(target.expectedOpenSelector).first();
      const visible = await opened.isVisible().catch(() => false);
      if (!visible) {
        results.push({
          label: target.label,
          status: 'not_opened',
          reason: `expected selector not visible: ${target.expectedOpenSelector}`,
        });
        continue;
      }
    }

    const pair = await captureA11yScreenshotPair(page, {
      outDir,
      name: `state-${target.label}`,
    });
    results.push({ label: target.label, status: 'captured', pair });

    if (target.closeKey) {
      await page.keyboard.press(target.closeKey);
    }
  }
  return results;
}
