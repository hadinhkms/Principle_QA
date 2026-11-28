'use strict';

/**
 * Kiểm tra toàn vẹn catalog `.agents/skills/*`:
 *   1. Frontmatter hợp lệ (`name == thư mục`, `description` không rỗng, đúng giới hạn Spec)
 *   2. Đường dẫn tương đối & file tham chiếu nội bộ đều tồn tại (delegated sang `./links`)
 *   3. Lệnh `npm run <script>` và helper API `expectXxx(...)` khớp thực tế trong repo
 */

const fs = require('node:fs');
const path = require('node:path');
const { normalizeText, validateSkillFrontmatter } = require('./frontmatter');
const { walkMarkdownFiles, checkMarkdownLinks } = require('./links');

const EXTERNAL_SCRIPT_PLACEHOLDER_RE = /^(?:<[^>]+>|\{[^}]+\}|your-|example-|my-|test:e2e)/i;
const IGNORED_HELPERS = new Set(['expectXxx']);

function readJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

function collectRepoContext(root) {
  const npmScripts = new Set();
  for (const rel of ['package.json', 'playwright/package.json']) {
    const pkg = readJsonSafe(path.join(root, rel));
    if (pkg && pkg.scripts && typeof pkg.scripts === 'object') {
      for (const name of Object.keys(pkg.scripts)) npmScripts.add(name);
    }
  }

  const helperExports = new Set();
  const helperDirs = [
    path.join(root, 'playwright', 'tests', 'support'),
    path.join(root, 'playwright', 'tests', 'fixtures'),
  ];
  for (const dir of helperDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !/\.[cm]?[jt]s$/.test(entry.name)) continue;
      const src = fs.readFileSync(path.join(dir, entry.name), 'utf8');
      const fnRe = /export\s+(?:async\s+)?function\s+(expect[A-Z][A-Za-z0-9_]*)\s*\(/g;
      let m;
      while ((m = fnRe.exec(src)) !== null) helperExports.add(m[1]);
      const constRe = /export\s+const\s+(expect[A-Z][A-Za-z0-9_]*)\b/g;
      while ((m = constRe.exec(src)) !== null) helperExports.add(m[1]);
    }
  }

  return { npmScripts, helperExports };
}

function checkCommandsAndHelpers(relFile, rawText, repoCtx) {
  const findings = [];
  const lines = normalizeText(rawText).split('\n');

  lines.forEach((line, idx) => {
    const isExternalNote = /\b(?:external|prerequisite|consumer|repo đích|tuỳ chọn|tùy chọn)\b/i.test(line);

    if (repoCtx.npmScripts.size > 0 && !isExternalNote) {
      const npmRe = /\bnpm\s+run\s+([A-Za-z0-9:_-]+)/g;
      let m;
      while ((m = npmRe.exec(line)) !== null) {
        const scriptName = m[1];
        if (EXTERNAL_SCRIPT_PLACEHOLDER_RE.test(scriptName)) continue;
        if (!repoCtx.npmScripts.has(scriptName)) {
          findings.push({
            severity: 'major',
            kind: 'unknown-npm-script',
            where: `${relFile}:${idx + 1}`,
            message: `Lệnh "npm run ${scriptName}" không tồn tại trong package.json hoặc playwright/package.json.`,
            action: 'Sửa về script có thật trong package.json hoặc ghi rõ là lệnh external/consumer prerequisite.',
          });
        }
      }
    }

    if (repoCtx.helperExports.size > 0) {
      const helperRe = /\b(expect[A-Z][A-Za-z0-9_]*)\s*\(/g;
      let m;
      while ((m = helperRe.exec(line)) !== null) {
        const fnName = m[1];
        if (IGNORED_HELPERS.has(fnName)) continue;
        if (!repoCtx.helperExports.has(fnName)) {
          findings.push({
            severity: 'major',
            kind: 'unknown-helper-api',
            where: `${relFile}:${idx + 1}`,
            message: `Helper "${fnName}(...)" được nhắc trong skill nhưng không có export trong playwright/tests/support/ hoặc fixtures/.`,
            action: 'Sửa đúng tên helper đã export hoặc bổ sung export tương ứng.',
          });
        }
      }
    }
  });

  return findings;
}

function validateSkillsCatalog(root, options = {}) {
  const skillsRelDir = (options.skillsDir || '.agents/skills').replace(/\\/g, '/').replace(/\/+$/, '');
  const skillsAbsDir = path.resolve(root, skillsRelDir);
  const findings = [];

  if (!fs.existsSync(skillsAbsDir)) {
    findings.push({
      severity: 'blocker',
      kind: 'missing-skills-dir',
      where: skillsRelDir,
      message: `Không tìm thấy thư mục skills "${skillsRelDir}".`,
      action: 'Tạo thư mục .agents/skills/<skill>/SKILL.md theo chuẩn QA Hub.',
    });
    return { skillsDir: skillsRelDir, scannedSkills: 0, scannedFiles: 0, skills: [], findings };
  }

  const repoCtx = collectRepoContext(root);
  const skillDirs = fs
    .readdirSync(skillsAbsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();

  let scannedFiles = 0;
  for (const dirName of skillDirs) {
    const skillAbs = path.join(skillsAbsDir, dirName);
    const skillMdAbs = path.join(skillAbs, 'SKILL.md');
    const skillMdRel = path.relative(root, skillMdAbs).replace(/\\/g, '/');

    if (!fs.existsSync(skillMdAbs)) {
      findings.push({
        severity: 'blocker',
        kind: 'missing-skill-md',
        where: `${skillsRelDir}/${dirName}`,
        message: `Thư mục skill "${dirName}" thiếu file SKILL.md bắt buộc.`,
        action: `Tạo ${skillsRelDir}/${dirName}/SKILL.md kèm frontmatter name/description.`,
      });
      continue;
    }

    const skillText = fs.readFileSync(skillMdAbs, 'utf8');
    const fmRes = validateSkillFrontmatter(dirName, skillMdRel, skillText);
    findings.push(...fmRes.findings);

    for (const mdAbs of walkMarkdownFiles(skillAbs)) {
      scannedFiles += 1;
      const mdRel = path.relative(root, mdAbs).replace(/\\/g, '/');
      const mdText = mdAbs === skillMdAbs ? skillText : fs.readFileSync(mdAbs, 'utf8');
      findings.push(...checkMarkdownLinks(root, mdAbs, mdRel, skillAbs, mdText));
      findings.push(...checkCommandsAndHelpers(mdRel, mdText, repoCtx));
    }
  }

  return {
    skillsDir: skillsRelDir,
    scannedSkills: skillDirs.length,
    scannedFiles,
    skills: skillDirs,
    findings,
  };
}

module.exports = {
  collectRepoContext,
  checkMarkdownLinks,
  checkCommandsAndHelpers,
  validateSkillsCatalog,
};
