export type VisualCraftArchetype = 'landing' | 'workspace' | 'studio';
export type VisualCraftSeverity = 'P0' | 'P1' | 'P2';
export type VisualCraftRuleName =
  | 'headingHierarchy' | 'readableMeasure' | 'navBudget'
  | 'imageRadiusConsistency' | 'noNestedCardSlop' | 'reducedMotion';

export interface VisualCraftViolation {
  rule: VisualCraftRuleName;
  selector: string;
  computedValue: string;
  expected: string;
  severity: VisualCraftSeverity;
}

export interface VisualCraftOptions {
  archetype?: VisualCraftArchetype;
  maxNavLinks?: number;
  allowlist?: string[];
  disabledRules?: VisualCraftRuleName[];
  failOn?: VisualCraftSeverity[];
}

export interface VisualCraftReport {
  archetype: VisualCraftArchetype;
  violations: VisualCraftViolation[];
  skippedRules: VisualCraftRuleName[];
}

export interface DomCraftSnapshot {
  viewportWidth: number;
  headings: Array<{ level: number; fontSize: number; selector: string }>;
  prose: Array<{ selector: string; charsPerLine: number; lineHeightRatio: number; clipped: boolean; widthRatio: number; inColumn?: boolean }>;
  navs: Array<{ selector: string; directLinks: number }>;
  imageGroups: Array<{ container: string; items: Array<{ selector: string; radiusPx: number }> }>;
  nestedCards: Array<{ selector: string; depth: number }>;
  motion: { totalAnimated: number; offenders: Array<{ selector: string; durationMs: number; kind: string }> };
}

export function evaluateVisualCraftSnapshot(snap: DomCraftSnapshot, options?: VisualCraftOptions): VisualCraftReport {
  const archetype: VisualCraftArchetype = options?.archetype ?? 'landing';
  const allowlist = options?.allowlist ?? [];
  const disabled = new Set(options?.disabledRules ?? []);
  const violations: VisualCraftViolation[] = [];
  const skippedRules: VisualCraftRuleName[] = [];
  const push = (v: VisualCraftViolation): void => {
    if (!disabled.has(v.rule) && !allowlist.some((p) => v.selector.includes(p))) violations.push(v);
  };

  if (!disabled.has('headingHierarchy')) {
    if (snap.headings.length === 0) skippedRules.push('headingHierarchy');
    else {
      for (let i = 1; i < snap.headings.length; i += 1) {
        const [prev, curr] = [snap.headings[i - 1], snap.headings[i]];
        if (curr.level > prev.level + 1) push({ rule: 'headingHierarchy', selector: curr.selector, computedValue: `h${prev.level}->h${curr.level}`, expected: `<= h${prev.level + 1}`, severity: 'P1' });
      }
      const h1s = snap.headings.filter((h) => h.level === 1);
      const h2s = snap.headings.filter((h) => h.level === 2);
      if (h1s.length > 0 && h2s.length > 0) {
        const minH1 = Math.min(...h1s.map((h) => h.fontSize));
        const maxH2 = Math.max(...h2s.map((h) => h.fontSize));
        const relaxed = archetype === 'workspace' || archetype === 'studio';
        if (relaxed ? minH1 < maxH2 : minH1 <= maxH2) {
          push({ rule: 'headingHierarchy', selector: h1s[0].selector, computedValue: `h1=${minH1}px, h2=${maxH2}px`, expected: relaxed ? 'h1 >= h2' : 'h1 > h2', severity: relaxed ? 'P2' : 'P1' });
        }
      }
    }
  }

  if (!disabled.has('readableMeasure')) {
    if (snap.prose.length === 0) skippedRules.push('readableMeasure');
    for (const p of snap.prose) {
      const checkMin = snap.viewportWidth >= 520 || p.widthRatio < 0.75;
      if (p.charsPerLine > 80 || (checkMin && p.charsPerLine < 45)) {
        push({ rule: 'readableMeasure', selector: p.selector, computedValue: `${p.charsPerLine}ch`, expected: '45–80ch', severity: p.charsPerLine < 45 && p.inColumn ? 'P2' : 'P1' });
      }
      if (p.lineHeightRatio < 1.45) {
        push({ rule: 'readableMeasure', selector: p.selector, computedValue: `line-height=${p.lineHeightRatio}${p.clipped ? ' (clipped)' : ''}`, expected: 'line-height >= 1.45', severity: p.clipped ? 'P0' : 'P1' });
      }
    }
  }

  if (!disabled.has('navBudget')) {
    const maxLinks = options?.maxNavLinks ?? (archetype === 'landing' ? 7 : 10);
    if (snap.navs.length === 0) skippedRules.push('navBudget');
    for (const nav of snap.navs) {
      if (nav.directLinks > maxLinks) push({ rule: 'navBudget', selector: nav.selector, computedValue: `${nav.directLinks} links`, expected: `<= ${maxLinks} links`, severity: 'P1' });
    }
  }

  if (!disabled.has('imageRadiusConsistency')) {
    const eligible = snap.imageGroups.filter((g) => g.items.length >= 2);
    if (eligible.length === 0) skippedRules.push('imageRadiusConsistency');
    for (const g of eligible) {
      const radii = g.items.map((i) => i.radiusPx);
      if (Math.min(...radii) <= 2 && Math.max(...radii) >= 12) {
        push({ rule: 'imageRadiusConsistency', selector: g.container, computedValue: `radius ${Math.min(...radii)}px..${Math.max(...radii)}px`, expected: 'consistent image corner radius in group', severity: 'P2' });
      }
    }
  }

  if (!disabled.has('noNestedCardSlop')) {
    for (const card of snap.nestedCards) {
      if (card.depth >= 2) push({ rule: 'noNestedCardSlop', selector: card.selector, computedValue: `nested depth=${card.depth}`, expected: 'card nesting depth < 2', severity: 'P1' });
    }
  }

  if (!disabled.has('reducedMotion')) {
    if (snap.motion.totalAnimated === 0) skippedRules.push('reducedMotion');
    for (const m of snap.motion.offenders) {
      push({ rule: 'reducedMotion', selector: m.selector, computedValue: `${m.kind} ${m.durationMs}ms`, expected: 'reduced or opacity fade <= 150ms', severity: m.durationMs >= 500 ? 'P0' : 'P1' });
    }
  }

  return { archetype, violations, skippedRules };
}
