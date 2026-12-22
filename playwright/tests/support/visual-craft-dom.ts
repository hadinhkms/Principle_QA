import type { Page } from '@playwright/test';
import type { DomCraftSnapshot } from './visual-craft-rules';

export async function collectStaticCraftSnapshot(page: Page): Promise<Omit<DomCraftSnapshot, 'motion'>> {
  return page.evaluate(() => {
    const sel = (el: Element): string => {
      if (el.id) return `#${el.id}`;
      const tid = el.getAttribute('data-testid');
      if (tid) return `[data-testid="${tid}"]`;
      const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
      return cls ? `${el.tagName.toLowerCase()}.${cls}` : el.tagName.toLowerCase();
    };
    const isVisible = (cs: CSSStyleDeclaration, r: DOMRect): boolean =>
      cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    const vw = window.innerWidth || document.documentElement.clientWidth || 1440;
    const ctx = document.createElement('canvas').getContext('2d');

    const headings: DomCraftSnapshot['headings'] = [];
    for (const el of Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'))) {
      const [cs, r] = [getComputedStyle(el), el.getBoundingClientRect()];
      if (!isVisible(cs, r) || el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]')) continue;
      headings.push({ level: Number(el.tagName[1]), fontSize: parseFloat(cs.fontSize) || 0, selector: sel(el) });
    }

    // Text sits in a column when it, or an ancestor below body, has a sibling beside it on the same row.
    const inColumn = (el: Element): boolean => {
      for (let a: Element | null = el; a && a !== document.body; a = a.parentElement) {
        const ar = a.getBoundingClientRect();
        for (const o of Array.from(a.parentElement?.children ?? [])) {
          const or = o.getBoundingClientRect();
          if (o !== a && or.width > 0 && or.height > 0 && or.top < ar.bottom - 1 && or.bottom > ar.top + 1 && (or.right <= ar.left + 1 || or.left >= ar.right - 1)) return true;
        }
      }
      return false;
    };
    const prose: DomCraftSnapshot['prose'] = [];
    for (const el of Array.from(document.querySelectorAll('p'))) {
      if ((el.textContent || '').trim().length < 120 || el.closest('table,pre,aside')) continue;
      const [cs, r] = [getComputedStyle(el), el.getBoundingClientRect()];
      if (!isVisible(cs, r)) continue;
      const fs = parseFloat(cs.fontSize) || 16;
      if (ctx) ctx.font = cs.font || `${fs}px sans-serif`;
      const measured = ctx ? ctx.measureText('0').width : 0;
      const chPx = measured > 2 ? measured : fs * 0.55;
      const lhPx = cs.lineHeight === 'normal' ? fs * 1.2 : parseFloat(cs.lineHeight) || fs * 1.2;
      const clipped = (cs.overflow === 'hidden' || cs.overflowY === 'hidden') && el.scrollHeight > el.clientHeight + 1;
      prose.push({ selector: sel(el), charsPerLine: Math.round(r.width / chPx), lineHeightRatio: Number((lhPx / fs).toFixed(2)), clipped, widthRatio: Number((r.width / vw).toFixed(2)), inColumn: inColumn(el) });
    }

    const navs: DomCraftSnapshot['navs'] = [];
    for (const el of Array.from(document.querySelectorAll('nav'))) {
      if (el.closest('footer') || el.parentElement?.closest('nav') || !isVisible(getComputedStyle(el), el.getBoundingClientRect())) continue;
      let directLinks = 0;
      for (const link of Array.from(el.querySelectorAll('a,button'))) {
        if (!link.closest('[role="menu"],[aria-hidden="true"]') && isVisible(getComputedStyle(link), link.getBoundingClientRect())) directLinks += 1;
      }
      navs.push({ selector: sel(el), directLinks });
    }

    const groupMap = new Map<Element, Array<{ selector: string; radiusPx: number }>>();
    for (const el of Array.from(document.querySelectorAll('img'))) {
      if (el.closest('canvas,video,[data-craft-viewport],[data-craft-ignore]')) continue;
      const [cs, r] = [getComputedStyle(el), el.getBoundingClientRect()];
      if (!isVisible(cs, r)) continue;
      const radiusPx = parseFloat(cs.borderTopLeftRadius) || 0;
      const isSquare = Math.abs(r.width - r.height) <= 4;
      if ((isSquare && Math.max(r.width, r.height) <= 48) || radiusPx >= Math.min(r.width, r.height) * 0.45) continue;
      const container = el.parentElement?.closest('[data-craft-group],ul,ol,section,article,main,div') || document.body;
      const list = groupMap.get(container) ?? [];
      list.push({ selector: sel(el), radiusPx: Math.round(radiusPx) });
      groupMap.set(container, list);
    }
    const imageGroups = Array.from(groupMap.entries()).map(([c, items]) => ({ container: sel(c), items }));

    const SHELL = new Set(['MAIN', 'ASIDE', 'TABLE', 'PRE', 'CANVAS', 'VIDEO', 'DIALOG', 'NAV', 'HEADER', 'FOOTER', 'BODY', 'HTML']);
    const isExcluded = (el: Element, cs: CSSStyleDeclaration): boolean =>
      SHELL.has(el.tagName) || el.matches('[role="dialog"],[role="menu"],[role="listbox"],[aria-modal="true"],[data-craft-ignore]') ||
      ((cs.position === 'fixed' || cs.position === 'absolute') && (parseInt(cs.zIndex, 10) || 0) >= 10);
    const SIDES = ['top', 'right', 'bottom', 'left'];
    const isClear = (v: string): boolean => /transparent|rgba\([^)]*,\s*0\)|\/\s*0%?\s*\)/.test(v);
    // Split layers on commas outside color functions; Tailwind `shadow-none` computes to transparent layers, not 'none'.
    // A hairline rule (blur 0, spread 0, one axis offset <= 2px) draws a divider, not a card edge.
    const isRule = (l: string): boolean => {
      const [x, y, b = 0, sp = 0] = (l.replace(/\([^)]*\)/g, '').match(/-?[\d.]+px/g) || []).map(parseFloat);
      return b === 0 && sp === 0 && (x === 0) !== (y === 0) && Math.abs(x) + Math.abs(y) <= 2;
    };
    const hasVisibleShadow = (v: string): boolean => v !== 'none' && v.split(/,(?![^(]*\))/).some((layer) => !isClear(layer) && !isRule(layer));
    const isCard = (el: Element, cs: CSSStyleDeclaration, r: DOMRect): boolean =>
      isVisible(cs, r) && !isExcluded(el, cs) && r.width >= 180 && r.height >= 80 &&
      (hasVisibleShadow(cs.boxShadow) || SIDES.filter((s) => (parseFloat(cs.getPropertyValue(`border-${s}-width`)) || 0) >= 1 && !isClear(cs.getPropertyValue(`border-${s}-color`))).length >= 3);

    const nestedCards: DomCraftSnapshot['nestedCards'] = [];
    for (const el of Array.from(document.querySelectorAll('div,section,article,li'))) {
      if (!isCard(el, getComputedStyle(el), el.getBoundingClientRect())) continue;
      let ancestors = 0;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const pcs = getComputedStyle(p);
        if (isExcluded(p, pcs)) break;
        if (isCard(p, pcs, p.getBoundingClientRect())) ancestors += 1;
      }
      if (ancestors >= 1) nestedCards.push({ selector: sel(el), depth: ancestors + 1 });
    }
    return { viewportWidth: vw, headings, prose, navs, imageGroups, nestedCards };
  });
}
