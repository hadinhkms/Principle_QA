import type { Page } from '@playwright/test';
import type { DomCraftSnapshot } from './visual-craft-rules';

export async function scanMotionElements(page: Page, reducedPhase: boolean): Promise<DomCraftSnapshot['motion']> {
  return page.evaluate((inReduced) => {
    const parseMaxMs = (v: string): number =>
      Math.max(0, ...v.split(',').map((t) => { const s = t.trim(); return s.endsWith('ms') ? parseFloat(s) || 0 : s.endsWith('s') ? (parseFloat(s) || 0) * 1000 : 0; }));
    const sel = (el: Element): string => (el.id ? `#${el.id}` : el.getAttribute('data-testid') ? `[data-testid="${el.getAttribute('data-testid')}"]` : el.tagName.toLowerCase());
    let totalAnimated = 0;
    const offenders: Array<{ selector: string; durationMs: number; kind: string }> = [];
    for (const el of Array.from(document.querySelectorAll('*'))) {
      if (el.closest('[role="progressbar"],[aria-busy="true"]')) continue;
      const [cs, r] = [getComputedStyle(el), el.getBoundingClientRect()];
      if (cs.display === 'none' || cs.visibility === 'hidden' || (r.width === 0 && r.height === 0)) continue;
      const animMs = cs.animationName !== 'none' ? parseMaxMs(cs.animationDuration) : 0;
      const transMs = cs.transitionProperty !== 'none' ? parseMaxMs(cs.transitionDuration) : 0;
      if (animMs === 0 && transMs === 0) continue;
      totalAnimated += 1;
      if (!inReduced) continue;
      if (animMs > 150) offenders.push({ selector: sel(el), durationMs: Math.round(animMs), kind: 'animation' });
      const props = cs.transitionProperty.split(',').map((p) => p.trim());
      if (transMs > 150 && !(props.length > 0 && props.every((p) => p === 'opacity') && transMs <= 150)) {
        offenders.push({ selector: sel(el), durationMs: Math.round(transMs), kind: 'transition' });
      }
    }
    return { totalAnimated, offenders };
  }, reducedPhase);
}
