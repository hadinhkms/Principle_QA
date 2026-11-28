'use strict';

/**
 * Parser & validator frontmatter YAML tối giản (zero-dependency) theo Agent Skills Spec
 * cho `.agents/skills/<skill>/SKILL.md`.
 */

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_NAME_LEN = 64;
const MAX_DESC_LEN = 1024;

function normalizeText(raw) {
  return String(raw || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n');
}

function parseSkillFrontmatter(rawText) {
  const text = normalizeText(rawText);
  if (!text.startsWith('---\n')) {
    return { present: false, data: {}, body: text, offset: 0 };
  }
  const restText = text.slice(3);
  const closeMatch = /\n---[ \t]*(?:\n|$)/.exec(restText);
  if (!closeMatch) {
    return { present: false, data: {}, body: text, offset: 0 };
  }

  const endIdx = 3 + closeMatch.index;
  const afterCloseIdx = endIdx + closeMatch[0].length;
  const rawFm = text.slice(4, endIdx);
  const body = text.slice(afterCloseIdx);
  const offset = text.slice(0, afterCloseIdx).split('\n').length - 1;
  const lines = rawFm.split('\n');
  const data = {};

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || /^\s*#/.test(line)) {
      i += 1;
      continue;
    }
    const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!m) {
      i += 1;
      continue;
    }
    const key = m[1].trim();
    const rest = m[2].trim();

    if (/^[>|][+-]?$/.test(rest)) {
      const folded = rest.startsWith('>');
      const blockLines = [];
      i += 1;
      while (i < lines.length && (/^\s+/.test(lines[i]) || lines[i].trim() === '')) {
        blockLines.push(lines[i].trim());
        i += 1;
      }
      data[key] = folded
        ? blockLines.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
        : blockLines.join('\n').trim();
      continue;
    }

    data[key] = rest.replace(/^["']|["']$/g, '').trim();
    i += 1;
  }

  return { present: true, data, body, offset };
}

function validateSkillFrontmatter(skillDirName, relFile, rawText) {
  const findings = [];
  const parsed = parseSkillFrontmatter(rawText);

  if (!parsed.present) {
    findings.push({
      severity: 'blocker',
      kind: 'missing-frontmatter',
      where: `${relFile}:1`,
      message: `Skill "${skillDirName}" thiếu YAML frontmatter "--- ... ---" ở đầu SKILL.md.`,
      action: 'Thêm frontmatter gồm name và description theo Agent Skills Spec.',
    });
    return { parsed, findings };
  }

  const name = String(parsed.data.name || '').trim();
  const description = String(parsed.data.description || '').trim();

  if (!name) {
    findings.push({
      severity: 'blocker',
      kind: 'missing-name',
      where: `${relFile}:2`,
      message: `Skill "${skillDirName}" thiếu trường bắt buộc "name" trong frontmatter.`,
      action: `Khai báo "name: ${skillDirName}" trong frontmatter.`,
    });
  } else {
    if (name !== skillDirName) {
      findings.push({
        severity: 'blocker',
        kind: 'name-mismatch',
        where: `${relFile}:2`,
        message: `Frontmatter name "${name}" không khớp tên thư mục "${skillDirName}".`,
        action: `Đổi frontmatter name thành "${skillDirName}" hoặc đổi tên thư mục cho khớp.`,
      });
    }
    if (!SLUG_RE.test(name) || name.length > MAX_NAME_LEN) {
      findings.push({
        severity: 'blocker',
        kind: 'invalid-name-format',
        where: `${relFile}:2`,
        message: `Frontmatter name "${name}" sai định dạng kebab-case (a-z0-9-, tối đa ${MAX_NAME_LEN} ký tự).`,
        action: 'Dùng chữ thường, số và dấu gạch ngang theo Agent Skills Spec.',
      });
    }
  }

  if (!description) {
    findings.push({
      severity: 'blocker',
      kind: 'missing-description',
      where: `${relFile}:3`,
      message: `Skill "${skillDirName}" thiếu trường "description" hoặc description đang rỗng.`,
      action: 'Bổ sung mô tả ngắn nêu rõ khi nào AI agent cần kích hoạt skill này.',
    });
  } else if (description.length > MAX_DESC_LEN) {
    findings.push({
      severity: 'major',
      kind: 'description-too-long',
      where: `${relFile}:3`,
      message: `Description dài ${description.length} ký tự, vượt trần ${MAX_DESC_LEN} ký tự của Agent Skills Spec.`,
      action: 'Rút gọn description dưới 1024 ký tự và chuyển chi tiết vào references/.',
    });
  }

  return { parsed, findings };
}

module.exports = {
  normalizeText,
  parseSkillFrontmatter,
  validateSkillFrontmatter,
};
