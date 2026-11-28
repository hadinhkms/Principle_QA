'use strict';
/**
 * Unit & integration tests cho QA Skills Catalog Gate (`npm run skills:check`).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { ROOT, validateSkillsCatalog, main } = require('./index');

function makeFixtureRepo(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-skills-check-'));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

function runMainCaptured(root, argv = []) {
  const out = [];
  const err = [];
  const origLog = console.log;
  const origErr = console.error;
  const prevExitCode = process.exitCode;
  console.log = (...a) => out.push(a.join(' '));
  console.error = (...a) => err.push(a.join(' '));
  let code;
  try {
    code = main({ root, argv });
  } finally {
    console.log = origLog;
    console.error = origErr;
    process.exitCode = prevExitCode;
  }
  return { code, stdout: out.join('\n'), stderr: err.join('\n') };
}

test('skills:check positive — toàn bộ .agents/skills/ thật của Hub PASS 0 lỗi', () => {
  const res = validateSkillsCatalog(ROOT);
  assert.ok(res.scannedSkills >= 9, `Kỳ vọng >= 9 skills, nhận ${res.scannedSkills}`);
  assert.ok(res.scannedFiles >= 30, `Kỳ vọng >= 30 file .md, nhận ${res.scannedFiles}`);
  assert.deepEqual(res.findings, [], `Phát hiện lỗi trong catalog thật: ${JSON.stringify(res.findings, null, 2)}`);

  const cli = runMainCaptured(ROOT, ['--json']);
  assert.equal(cli.code, 0);
  const parsed = JSON.parse(cli.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.blockingCount, 0);
  assert.equal(parsed.scannedSkills, res.scannedSkills);
});

test('skills:check negative — bắt thiếu SKILL.md, sai frontmatter name, thiếu description và description vượt 1024 ký tự', () => {
  const dir = makeFixtureRepo({
    'package.json': JSON.stringify({ scripts: { 'qa:check': 'echo ok' } }),
    '.agents/skills/empty-skill/notes.md': '# không có SKILL.md\n',
    '.agents/skills/wrong-name/SKILL.md': '---\nname: other-name\ndescription: Mô tả hợp lệ\n---\n# Body\n',
    '.agents/skills/no-desc/SKILL.md': '---\nname: no-desc\n---\n# Body\n',
    '.agents/skills/long-desc/SKILL.md': `---\nname: long-desc\ndescription: ${'a'.repeat(1030)}\n---\n# Body\n`,
    '.agents/skills/no-fm/SKILL.md': '# Không có frontmatter\n',
  });
  try {
    const res = validateSkillsCatalog(dir);
    const byKind = new Map(res.findings.map((f) => [`${f.kind}:${f.where.split(':')[0]}`, f]));
    assert.ok(byKind.has('missing-skill-md:.agents/skills/empty-skill'));
    assert.ok(byKind.has('name-mismatch:.agents/skills/wrong-name/SKILL.md'));
    assert.ok(byKind.has('missing-description:.agents/skills/no-desc/SKILL.md'));
    assert.ok(byKind.has('description-too-long:.agents/skills/long-desc/SKILL.md'));
    assert.ok(byKind.has('missing-frontmatter:.agents/skills/no-fm/SKILL.md'));

    const cli = runMainCaptured(dir, ['--json']);
    assert.equal(cli.code, 1);
    const parsed = JSON.parse(cli.stdout);
    assert.equal(parsed.ok, false);
    assert.ok(parsed.blockingCount >= 5);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('skills:check negative — bắt link tương đối hỏng, file tham chiếu nội bộ hỏng và đường dẫn thoát repo', () => {
  const dir = makeFixtureRepo({
    'package.json': JSON.stringify({ scripts: { 'qa:check': 'echo ok' } }),
    '.agents/skills/link-probe/SKILL.md': [
      '---',
      'name: link-probe',
      'description: >- ',
      '  Skill test link hỏng.',
      '---',
      '',
      '- Link tốt: [ok](references/real.md)',
      '- Link hỏng: [bad](references/missing.md)',
      '- Link ngoài repo: [escape](../../../../outside.md)',
      '- Inline ref hỏng: đọc `workflows/ghost.md` trước khi chạy.',
      '- External URL: [docs](https://playwright.dev/docs/intro)',
      '```markdown',
      '[link-trong-fence](references/ignored-in-code-block.md)',
      '```',
      '',
    ].join('\n'),
    '.agents/skills/link-probe/references/real.md': '# Real reference\n',
  });
  try {
    const res = validateSkillsCatalog(dir);
    const kinds = res.findings.map((f) => f.kind);
    assert.ok(kinds.includes('broken-relative-link'));
    assert.ok(kinds.includes('link-escapes-repo'));
    assert.ok(kinds.includes('broken-file-reference'));
    assert.equal(res.findings.length, 3, 'Link trong fenced code block và URL ngoài không được báo lỗi');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('skills:check negative — bắt lệnh npm run không tồn tại và helper API chưa export, bỏ qua prerequisite ngoài', () => {
  const dir = makeFixtureRepo({
    'package.json': JSON.stringify({ scripts: { 'qa:check': 'echo ok' } }),
    'playwright/package.json': JSON.stringify({ scripts: { verify: 'echo verify' } }),
    'playwright/tests/support/ui-checks.ts': 'export async function expectNoHorizontalScroll(page: unknown) {}\n',
    '.agents/skills/cmd-probe/SKILL.md': [
      '---',
      'name: cmd-probe',
      'description: Skill test command và helper.',
      '---',
      '',
      '- Hợp lệ: `npm run qa:check` và `npm run verify`.',
      '- Lỗi script: `npm run qa:does-not-exist`.',
      '- External prerequisite (consumer): `npm run custom:consumer-only`.',
      '- Hợp lệ helper: `expectNoHorizontalScroll(page)`.',
      '- Lỗi helper: `expectGhostLayoutGuard(page)`.',
      '',
    ].join('\n'),
  });
  try {
    const res = validateSkillsCatalog(dir);
    assert.equal(res.findings.length, 2);
    const scriptErr = res.findings.find((f) => f.kind === 'unknown-npm-script');
    const helperErr = res.findings.find((f) => f.kind === 'unknown-helper-api');
    assert.ok(scriptErr && scriptErr.message.includes('qa:does-not-exist'));
    assert.ok(helperErr && helperErr.message.includes('expectGhostLayoutGuard'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('skills:check CLI — cờ lạ hoặc --skills-dir nuốt cờ kế tiếp trả exit 2 kèm JSON sạch khi có --json', () => {
  const cli = runMainCaptured(ROOT, ['--unknown-flag', '--json']);
  assert.equal(cli.code, 2);
  const parsed = JSON.parse(cli.stdout);
  assert.equal(parsed.ok, false);
  assert.match(parsed.error, /Cờ không hợp lệ/);

  const missingDir = runMainCaptured(ROOT, ['--skills-dir', '--json']);
  assert.equal(missingDir.code, 2);
  const parsedMissing = JSON.parse(missingDir.stdout);
  assert.equal(parsedMissing.ok, false);
  assert.match(parsedMissing.error, /--skills-dir/);
});

test('skills:check negative — frontmatter không đóng nhầm bởi "---text" bên trong block và inline backtick chặn ".." thoát repo', () => {
  const dir = makeFixtureRepo({
    'package.json': JSON.stringify({ scripts: { 'qa:check': 'echo ok' } }),
    '.agents/skills/edge-probe/SKILL.md': [
      '---',
      'name: edge-probe',
      'description: >-',
      '  Dòng đầu mô tả',
      '---not-a-closing-delimiter',
      '---',
      '',
      '- Inline ref thoát repo: `references/../../../../../outside.md`',
      '',
    ].join('\n'),
  });
  try {
    const res = validateSkillsCatalog(dir);
    assert.equal(res.findings.length, 1);
    assert.equal(res.findings[0].kind, 'link-escapes-repo');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
