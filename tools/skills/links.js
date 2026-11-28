'use strict';

/**
 * Kiểm tra liên kết tương đối và file tham chiếu nội bộ trong các file Markdown của skill.
 */

const fs = require('node:fs');
const path = require('node:path');
const { normalizeText } = require('./frontmatter');

function walkMarkdownFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdownFiles(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) out.push(full);
  }
  return out.sort();
}

function checkMarkdownLinks(root, absFile, relFile, skillDirAbs, rawText) {
  const findings = [];
  const lines = normalizeText(rawText).split('\n');
  let inFence = false;
  const realRoot = path.resolve(root);

  lines.forEach((line, idx) => {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;

    const linkRe = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let m;
    while ((m = linkRe.exec(line)) !== null) {
      const rawHref = m[1].trim();
      if (/^(?:https?:|mailto:|#|<|\{)/i.test(rawHref)) continue;
      const cleanHref = rawHref.split('#')[0].split('?')[0];
      if (!cleanHref || /[<>*{}]/.test(cleanHref)) continue;

      const resolved = path.resolve(path.dirname(absFile), cleanHref);
      const relToRoot = path.relative(realRoot, resolved).replace(/\\/g, '/');
      if (relToRoot.startsWith('..') || path.isAbsolute(relToRoot)) {
        findings.push({
          severity: 'blocker',
          kind: 'link-escapes-repo',
          where: `${relFile}:${idx + 1}`,
          message: `Đường dẫn tương đối "${rawHref}" trỏ ra ngoài gốc repo.`,
          action: 'Chỉ liên kết file nội bộ nằm trong phạm vi repository.',
        });
        continue;
      }
      if (!fs.existsSync(resolved)) {
        findings.push({
          severity: 'blocker',
          kind: 'broken-relative-link',
          where: `${relFile}:${idx + 1}`,
          message: `Liên kết tương đối "${rawHref}" không tồn tại trên đĩa.`,
          action: 'Cập nhật lại đường dẫn hoặc tạo file đích tương ứng.',
        });
      }
    }

    const refRe = /`((?:references|workflows|templates|scripts)\/[A-Za-z0-9._/-]+\.[A-Za-z0-9]+)`/g;
    const isInsideRoot = (p) => {
      const rel = path.relative(realRoot, p).replace(/\\/g, '/');
      return rel !== '..' && !rel.startsWith('../') && !path.isAbsolute(rel);
    };
    while ((m = refRe.exec(line)) !== null) {
      const refPath = m[1];
      if (/[<>*{}]/.test(refPath)) continue;
      const fromSkill = path.resolve(skillDirAbs, refPath);
      const fromFile = path.resolve(path.dirname(absFile), refPath);
      const fromRoot = refPath.startsWith('templates/') ? path.resolve(realRoot, refPath) : null;
      if (!isInsideRoot(fromSkill) || !isInsideRoot(fromFile) || (fromRoot && !isInsideRoot(fromRoot))) {
        findings.push({
          severity: 'blocker',
          kind: 'link-escapes-repo',
          where: `${relFile}:${idx + 1}`,
          message: `Đường dẫn tham chiếu "${refPath}" trỏ ra ngoài gốc repo.`,
          action: 'Chỉ tham chiếu file nội bộ nằm trong phạm vi repository.',
        });
        continue;
      }
      const exists =
        fs.existsSync(fromSkill) ||
        fs.existsSync(fromFile) ||
        (fromRoot !== null && fs.existsSync(fromRoot));
      if (!exists) {
        findings.push({
          severity: 'blocker',
          kind: 'broken-file-reference',
          where: `${relFile}:${idx + 1}`,
          message: `File tham chiếu "${refPath}" không tồn tại trong thư mục skill hoặc templates/ gốc.`,
          action: 'Kiểm tra lại tên file trong references/, workflows/, templates/ hoặc scripts/.',
        });
      }
    }
  });

  return findings;
}

module.exports = {
  walkMarkdownFiles,
  checkMarkdownLinks,
};
