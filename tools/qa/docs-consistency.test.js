'use strict';

/**
 * Plan 20 Phase 5 (Đợt 2 & Đợt 3) — Guardrail kiểm tra tài liệu, skill, template
 * khớp 100% với parser/helper/code thực tế để ngăn drift âm thầm.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { loadTestCases } = require('./lib/sources');
const { gaps } = require('./lib/commands');
const { parseCatalogMarkdown } = require('./lib/learner');
const { renderTestCaseTemplate } = require('../scaffold/template');

const ROOT = path.resolve(__dirname, '..', '..');
const EXPECTED_TRACE_HEADERS = [
  'Requirement',
  'Acceptance criterion',
  'Test case',
  'Automation',
  'Spec',
  'Priority',
];

function walkMarkdown(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdown(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function splitCells(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

/** Tách tham số mức đỉnh (bỏ qua dấu phẩy bên trong chuỗi và {}, (), [], <>). */
function splitTopLevelParams(paramList) {
  const items = [];
  let depth = 0;
  let quote = null;
  let current = '';
  for (let i = 0; i < paramList.length; i += 1) {
    const ch = paramList[i];
    if (quote) {
      if (ch === '\\' && i + 1 < paramList.length) {
        current += ch + paramList[i + 1];
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      current += ch;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      current += ch;
      continue;
    }
    if ('({[<'.includes(ch)) depth += 1;
    else if (')}]>'.includes(ch)) depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      if (current.trim()) items.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) items.push(current.trim());
  return items;
}

function extractSupportExpectExports() {
  const supportDir = path.join(ROOT, 'playwright', 'tests', 'support');
  const map = new Map();
  for (const file of fs.readdirSync(supportDir).filter((f) => f.endsWith('.ts'))) {
    const src = fs.readFileSync(path.join(supportDir, file), 'utf8');
    const re = /export\s+(?:async\s+)?function\s+(expect[A-Z][A-Za-z0-9_]*)\s*\(/g;
    let m;
    while ((m = re.exec(src)) !== null) {
      const name = m[1];
      let idx = m.index + m[0].length;
      let depth = 1;
      while (idx < src.length && depth > 0) {
        if (src[idx] === '(') depth += 1;
        else if (src[idx] === ')') depth -= 1;
        idx += 1;
      }
      const rawParams = src.slice(m.index + m[0].length, idx - 1).trim();
      const params = splitTopLevelParams(rawParams);
      const minArgs = params.filter((p) => !p.includes('?:') && !p.includes('=')).length;
      map.set(name, { file, minArgs, maxArgs: params.length });
    }
  }
  return map;
}

test('P5-W2-01: Header bảng Traceability trong template & scaffold khớp đúng thứ tự cột parser', () => {
  const tpl = fs.readFileSync(path.join(ROOT, 'templates', 'test-case-template.md'), 'utf8');
  const headerLine = tpl.split(/\r?\n/).find((l) => /^\|\s*Requirement\s*\|/i.test(l));
  assert.ok(headerLine, 'templates/test-case-template.md phải có header bảng Traceability');
  assert.deepEqual(splitCells(headerLine), EXPECTED_TRACE_HEADERS);

  const generated = renderTestCaseTemplate({
    reqId: 'REQ-099',
    slug: 'sample',
    title: 'Sample',
    specRelPath: 'playwright/tests/sample/sample.spec.ts',
  });
  const genHeader = generated.split(/\r?\n/).find((l) => /^\|\s*Requirement\s*\|/i.test(l));
  assert.ok(genHeader, 'renderTestCaseTemplate phải sinh header bảng Traceability');
  assert.deepEqual(splitCells(genHeader), EXPECTED_TRACE_HEADERS);
});

test('P5-W2-02: Mọi bảng Traceability ví dụ trong templates/ và .agents/skills/ đều parse được qua loadTestCases', () => {
  const targets = [
    ...walkMarkdown(path.join(ROOT, 'templates')),
    ...walkMarkdown(path.join(ROOT, '.agents', 'skills')),
  ];
  let checkedTables = 0;

  for (const file of targets) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      if (!/^\s*\|\s*Requirement\s*\|/i.test(lines[i])) continue;
      checkedTables += 1;
      const headers = splitCells(lines[i]);
      assert.deepEqual(
        headers,
        EXPECTED_TRACE_HEADERS,
        `${path.relative(ROOT, file)}:${i + 1} sai thứ tự cột Traceability`,
      );
      const dataRows = [];
      for (let j = i + 2; j < lines.length && /^\s*\|/.test(lines[j]); j += 1) {
        const normalized = lines[j]
          .replace(/REQ-XXX/gi, 'REQ-001')
          .replace(/Yes\s*\/\s*Candidate\s*\/\s*No/i, 'Candidate');
        dataRows.push(normalized.trim());
      }
      assert.ok(dataRows.length > 0, `${path.relative(ROOT, file)}:${i + 1} bảng ví dụ không có dòng dữ liệu`);
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-doc-trace-'));
      try {
        fs.mkdirSync(path.join(tmp, 'test-cases'), { recursive: true });
        fs.writeFileSync(
          path.join(tmp, 'test-cases', 'REQ-001-sample.md'),
          `## Traceability\n\n${lines[i].trim()}\n|---|---|---|---|---|---|\n${dataRows.join('\n')}\n`,
          'utf8',
        );
        const parsed = loadTestCases(tmp);
        assert.equal(parsed.nearMisses.length, 0, `${path.relative(ROOT, file)} có dòng near-miss`);
        assert.equal(parsed.links.length, dataRows.length, `${path.relative(ROOT, file)} parse thiếu dòng`);
        for (const link of parsed.links) {
          assert.ok(
            ['Yes', 'Candidate', 'No'].includes(link.automation),
            `${path.relative(ROOT, file)}: cột Automation "${link.automationRaw}" không hợp lệ`,
          );
          assert.match(link.priority, /^P[0-3]$/, `${path.relative(ROOT, file)}: Priority "${link.priority}" không hợp lệ`);
        }
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    }
  }
  assert.ok(checkedTables >= 2, 'Phải kiểm ít nhất 2 bảng Traceability mẫu trong templates/ & skills/');
});

test('P5-W2-03: Mã DH-xx và PA-xx là duy nhất trên toàn bộ .agents/skills/ và catalog chuẩn parse sạch', () => {
  const seen = new Map();
  for (const file of walkMarkdown(path.join(ROOT, '.agents', 'skills'))) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    let inFence = false;
    lines.forEach((line, idx) => {
      if (/^\s*(`{3,}|~{3,})/.test(line)) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;
      const m = line.match(/^###\s+\[((?:DH|PA)-\d{2,3})\]/);
      if (!m) return;
      const id = m[1];
      assert.equal(
        seen.has(id),
        false,
        `Trùng mã catalog ${id}: đã định nghĩa ở ${seen.get(id)}, lặp lại tại ${rel}:${idx + 1}`,
      );
      seen.set(id, `${rel}:${idx + 1}`);
    });
  }
  const dhPath = path.join(ROOT, '.agents/skills/qa-logic-gaps/references/defect-heuristics-catalog.md');
  const paPath = path.join(ROOT, '.agents/skills/qa-logic-gaps/references/playwright-antipatterns-catalog.md');
  assert.ok(parseCatalogMarkdown(fs.readFileSync(dhPath, 'utf8'), 'DH', 'defect-heuristics-catalog.md').length >= 11);
  assert.ok(parseCatalogMarkdown(fs.readFileSync(paPath, 'utf8'), 'PA', 'playwright-antipatterns-catalog.md').length >= 7);
});

test('P5-W2-04: Mọi lời gọi expectXxx(...) trong copilot-instructions, docs và skills khớp export & arity thật', () => {
  const exportsMap = extractSupportExpectExports();
  assert.ok(exportsMap.size >= 15, 'Phải tìm thấy đủ helper expectXxx export từ playwright/tests/support/');

  const files = [
    path.join(ROOT, '.github', 'copilot-instructions.md'),
    ...walkMarkdown(path.join(ROOT, 'docs')),
    ...walkMarkdown(path.join(ROOT, '.agents', 'skills')),
  ];
  let checkedCalls = 0;

  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      const re = /\b(expect[A-Z][A-Za-z0-9_]*)\s*\(([^)\n]*)\)/g;
      let m;
      while ((m = re.exec(line)) !== null) {
        const [, fnName, argText] = m;
        if (fnName === 'expectXxx' || fnName === 'expectExpectedError') continue;
        checkedCalls += 1;
        const spec = exportsMap.get(fnName);
        assert.ok(spec, `${rel}:${idx + 1} gọi "${fnName}(...)" nhưng không có export tương ứng trong playwright/tests/support/`);
        if (argText.includes('...')) continue;
        const args = splitTopLevelParams(argText.trim());
        assert.ok(
          args.length >= spec.minArgs && args.length <= spec.maxArgs,
          `${rel}:${idx + 1} gọi ${fnName}(${argText}) có ${args.length} tham số, nhưng ${spec.file} nhận [${spec.minArgs}..${spec.maxArgs}]`,
        );
      }
    });
  }
  assert.ok(checkedCalls >= 25, 'Phải kiểm chứng ít nhất 25 lời gọi expectXxx trong docs/skills');
});

test('P5-W2-05: CLAUDE.md và AGENTS.md đồng bộ, có qa:learn và không lặp bảng số Rule 15', () => {
  const agents = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8').replace(/\r\n/g, '\n');
  const claude = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(claude.replace(/^# CLAUDE\.md/, '# AGENTS.md'), agents);
  assert.match(agents, /npm run qa:learn/);
  assert.doesNotMatch(agents, /vùng vàng \$\\ge 640\$/);
});

test('P5-W3-01: Page exposure Public/Customer bắt buộc XSS và Exempt bắt buộc có lý do', () => {
  const mkCase = (metaLines) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-xss-gate-'));
    try {
      fs.mkdirSync(path.join(tmp, 'requirements'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'test-cases'), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, 'requirements', 'REQ-050-profile.md'),
        `---\nid: REQ-050\ntitle: Profile\nstatus: Ready for Test\n---\n# REQ-050: Profile\n${metaLines}\n## Acceptance criteria\n### AC-001: View\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(tmp, 'test-cases', 'REQ-050-profile.md'),
        `## Traceability\n| Requirement | Acceptance criterion | Test case | Automation | Spec | Priority |\n|---|---|---|---|---|---|\n| REQ-050 | AC-001 | TC-001 | Yes | tests/p.spec.ts | P1 |\n`,
        'utf8',
      );
      return gaps(tmp, {
        checkDeepCoverage: true,
        loadAutomated: () => ({
          tests: [
            {
              title: 'TC-001 - AC-001 view profile',
              tcId: 'TC-001',
              acId: 'AC-001',
              reqId: 'REQ-050',
              tags: ['@REQ-050'],
              file: 'tests/p.spec.ts',
              isSetup: false,
              assertionCount: 1,
              assertionProfile: { matchers: ['toHaveText'], weakExistenceOnly: false },
            },
          ],
          error: null,
        }),
      });
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  };

  const publicNoXss = mkCase('- **Page exposure**: Public');
  assert.ok(publicNoXss.some((f) => f.kind === 'missing-xss-coverage'), 'Public không khai XSS phải báo missing-xss-coverage');

  const exemptNoReason = mkCase('- **Page exposure**: Customer\n- **XSS applicability**: Exempt');
  assert.ok(exemptNoReason.some((f) => f.kind === 'missing-xss-coverage' && /thiếu lý do/.test(f.message)));

  const exemptWithReason = mkCase('- **Page exposure**: Customer\n- **XSS applicability**: Exempt (reason: Read-only static page)');
  assert.equal(exemptWithReason.some((f) => f.kind === 'missing-xss-coverage'), false);
});

test('P5-W4-01: 7 quyết định chính sách Đợt 4 & Rule 15 mặc định tools/ đồng bộ xuyên suốt docs & skills', () => {
  const copilot = fs.readFileSync(path.join(ROOT, '.github', 'copilot-instructions.md'), 'utf8');
  const flaky = fs.readFileSync(path.join(ROOT, 'docs', 'flaky-test-policy.md'), 'utf8');
  const trackingTpl = fs.readFileSync(
    path.join(ROOT, '.agents', 'skills', 'qa-tracking-analytics', 'templates', 'tracking-review-report.md'),
    'utf8',
  );
  const uiReview = fs.readFileSync(path.join(ROOT, '.agents', 'skills', 'qa-ui-review', 'SKILL.md'), 'utf8');

  assert.match(flaky, /tối đa 7 ngày/);
  assert.doesNotMatch(flaky, /tối đa 2 tuần/);
  assert.match(flaky, /security/i);
  assert.match(flaky, /test\.fixme/);
  assert.match(copilot, /getByRole.*getByLabel.*getByPlaceholder.*getByText.*getByTestId/);
  assert.match(copilot, /--repeat-each=2.*deterministic/i);
  assert.match(copilot, /--repeat-each=3.*intermittent/i);
  assert.match(copilot, /mặc định quét cả.*playwright.*tools/);
  assert.match(trackingTpl, /Q-001/);
  assert.doesNotMatch(trackingTpl, /`Q-01`/);
  assert.match(uiReview, /Q-001/);
  assert.match(uiReview, /Pass \/ Risk \/ Fail \/ Not verified \/ N\/A/);
});

test('AC-P2-04: docs/ (ship) không có broken relative link và không trỏ vào _Plan_implement/ (own)', () => {
  const docsDir = path.join(ROOT, 'docs');
  const docFiles = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.md')) docFiles.push(full);
    }
  };
  walk(docsDir);

  for (const file of docFiles) {
    const relFile = path.relative(ROOT, file).replace(/\\/g, '/');
    const raw = fs.readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');

    for (const [, codeRef] of raw.matchAll(/`([^`]*_Plan_implement\/[^`\s]+)`/g)) {
      assert.fail(`${relFile} (ship) không được tham chiếu inline tới _Plan_implement/ (own): "${codeRef}"`);
    }

    for (const [, targetRaw] of raw.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const target = targetRaw.split('#')[0].trim();
      if (!target || /^(https?:|mailto:|#)/.test(target)) continue;
      assert.doesNotMatch(
        target,
        /(?:^|\/)_Plan_implement(?:\/|$)/,
        `${relFile} (ship) không được link tới _Plan_implement/ (own): "${targetRaw}"`,
      );
      const resolved = path.resolve(path.dirname(file), target);
      assert.ok(fs.existsSync(resolved), `${relFile}: broken relative link "${targetRaw}"`);
    }
  }
});
