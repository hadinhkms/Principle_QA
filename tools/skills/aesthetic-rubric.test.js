'use strict';
/**
 * Phase 1 unit tests — Aesthetic Craft Section F (20-point rubric), Rule 14,
 * UI-SLOP-xx classification, and Cognitive Load 8-item UXF-xx mapping.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { ROOT, validateSkillsCatalog } = require('./index');

const readRepo = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

test('TC-1.1: ui-review-rubric.md preserves items 1..19 (Sections A..E) and adds Section F item 20', () => {
  const rubric = readRepo('.agents/skills/qa-ui-review/references/ui-review-rubric.md');
  const uiSkill = readRepo('.agents/skills/qa-ui-review/SKILL.md');

  for (const heading of [
    '## A. Layout, responsive, and content',
    '## B. Mobile and input ergonomics',
    '## C. States, interaction, and async behavior',
    '## D. Overlays, stability, motion, and themes',
    '## E. Dashboard, data grid, and workflows',
    '## F. Aesthetic craft and anti-AI-slop',
  ]) {
    assert.ok(rubric.includes(heading), `Missing section heading: ${heading}`);
  }

  for (let i = 1; i <= 20; i += 1) {
    const re = new RegExp(`^${i}\\.\\s+\\*\\*`, 'm');
    assert.match(rubric, re, `Missing numbered rubric item ${i}.`);
  }

  assert.match(rubric, /Grayscale-First/i);
  assert.match(rubric, /Anti-AI-slop/i);
  assert.match(rubric, /prefers-reduced-transparency/);
  assert.match(rubric, /WCAG AA/);
  assert.match(rubric, /remove/i);

  assert.match(uiSkill, /\[the 20-point rubric\]\(references\/ui-review-rubric\.md\)/);
  assert.doesNotMatch(uiSkill, /the 19-point rubric/);
  assert.match(uiSkill, /F aesthetic craft/);
});

test('TC-1.2: qa-ui-review/SKILL.md separates UI-SLOP-xx from BUG-xx via Rule 14 and passes skills:check', () => {
  const uiSkill = readRepo('.agents/skills/qa-ui-review/SKILL.md');

  assert.match(uiSkill, /UI-SLOP-xx/);
  assert.match(uiSkill, /P0–P3/);
  assert.match(uiSkill, /Rule 14/i);
  assert.match(uiSkill, /UI-SLOP-xx \(Static\)/);
  assert.match(uiSkill, /Q-001/);
  assert.match(uiSkill, /Pass \/ Risk \/ Fail \/ Not verified \/ N\/A/);

  assert.match(uiSkill, /visual-craft-checks\.ts/);
  assert.match(uiSkill, /visual-craft-rules\.ts/);
  assert.match(uiSkill, /visual-assert\.ts/);
  assert.match(uiSkill, /visual-baseline\.ts/);
  assert.match(uiSkill, /visual-env\.ts/);
  assert.doesNotMatch(uiSkill, /visual-\*\.ts/);
  assert.doesNotMatch(uiSkill, /assertVisualCraft/);

  const res = validateSkillsCatalog(ROOT);
  assert.deepEqual(res.findings, [], `skills:check reported findings: ${JSON.stringify(res.findings)}`);
});

test('TC-1.3: qa-user-perspective integrates Cognitive Load 8 items mapped to UXF-xx (0-4)', () => {
  const ref = readRepo('.agents/skills/qa-user-perspective/references/personas-and-heuristics.md');
  const skill = readRepo('.agents/skills/qa-user-perspective/SKILL.md');

  assert.match(ref, /### 6\.2\./);
  for (const criterion of [
    'Single focus',
    'Chunking ≤ 4',
    'Grouping',
    'Visual hierarchy',
    'One decision at a time',
    '≤ 4 choices',
    'Working memory',
    'Progressive disclosure',
  ]) {
    assert.ok(ref.includes(criterion), `Missing Cognitive Load criterion: ${criterion}`);
  }

  assert.match(ref, /0–1/);
  assert.match(ref, /2–3/);
  assert.match(ref, /4\+/);
  assert.match(ref, /UXF-xx/);
  assert.match(ref, /0–4/);

  assert.match(skill, /mục 6\.2/);
  assert.match(skill, /Cognitive Load 8 mục/);
});
