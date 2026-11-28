'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { loadConfig, slugify, findDuplicateReqId } = require('./args');
const {
  generateRequirementContent,
  generateTestCaseContent,
  generateSpecContent,
} = require('./generators');

function generateScaffold({ root, reqId, slug, title, acCount, domain, force, inputPathsToCheck = [] }) {
  if (!reqId || !/^REQ-\d{3}$/.test(reqId)) {
    throw new Error(`Mã requirement không hợp lệ: "${reqId}" (yêu cầu dạng REQ-001)`);
  }
  const cleanTitle = title || `Feature ${reqId}`;
  const cleanSlug = slug || slugify(cleanTitle);
  const cleanDomain = domain || cleanSlug.split('-')[0] || 'general';
  const cleanAcs = Math.max(1, parseInt(acCount, 10) || 1);

  const config = loadConfig(root);
  const reqDir = path.resolve(root, config.requirementsDir);
  const tcDir = path.resolve(root, config.testCasesDir);
  const projectDir = path.resolve(root, config.projectDir);

  const reqFile = path.resolve(reqDir, `${reqId}-${cleanSlug}.md`);
  const tcFile = path.resolve(tcDir, `${reqId}-${cleanSlug}.md`);
  const specRel = path.posix.join('tests', cleanDomain, `${cleanSlug}.spec.ts`);
  const specFile = path.resolve(projectDir, specRel);

  const targets = [reqFile, tcFile, specFile];

  // Invariant 1: Targets must not collide with each other
  const uniqueTargets = new Set(targets);
  if (uniqueTargets.size !== targets.length) {
    throw new Error('Đường dẫn ghi bị trùng lặp giữa các file đích.');
  }

  // Invariant 2: Targets must not overwrite any input path
  for (const inputPath of inputPathsToCheck) {
    const absInput = path.resolve(inputPath);
    if (targets.includes(absInput)) {
      throw new Error(`Đường dẫn ghi trùng với đường dẫn nguồn đầu vào: "${absInput}"`);
    }
  }

  // Invariant 3: No duplicate requirement ID in existing requirements
  const existingReq = findDuplicateReqId(reqDir, reqId, reqFile);
  if (existingReq) {
    throw new Error(`Mã requirement "${reqId}" đã tồn tại trong "${existingReq}". Mỗi requirement phải có mã duy nhất.`);
  }

  if (!force) {
    const existing = targets.filter((f) => fs.existsSync(f));
    if (existing.length > 0) {
      throw new Error(
        `File đã tồn tại (dùng --force để ghi đè):\n  ${existing.map((f) => path.relative(root, f)).join('\n  ')}`
      );
    }
  }

  fs.mkdirSync(path.dirname(reqFile), { recursive: true });
  fs.mkdirSync(path.dirname(tcFile), { recursive: true });
  fs.mkdirSync(path.dirname(specFile), { recursive: true });

  const reqContent = generateRequirementContent({ reqId, title: cleanTitle, slug: cleanSlug, acCount: cleanAcs });
  const tcContent = generateTestCaseContent({
    reqId,
    title: cleanTitle,
    slug: cleanSlug,
    acCount: cleanAcs,
    specRelPath: path.relative(root, specFile).replace(/\\/g, '/'),
  });
  const specContent = generateSpecContent({
    reqId,
    title: cleanTitle,
    slug: cleanSlug,
    acCount: cleanAcs,
    specDomain: cleanDomain,
  });

  fs.writeFileSync(reqFile, reqContent, 'utf8');
  fs.writeFileSync(tcFile, tcContent, 'utf8');
  fs.writeFileSync(specFile, specContent, 'utf8');

  return {
    ok: true,
    created: [
      path.relative(root, reqFile).replace(/\\/g, '/'),
      path.relative(root, tcFile).replace(/\\/g, '/'),
      path.relative(root, specFile).replace(/\\/g, '/'),
    ],
  };
}

function inferFromSpec({ root, specFile, force }) {
  const absSpec = path.isAbsolute(specFile) ? path.resolve(specFile) : path.resolve(root, specFile);
  if (!fs.existsSync(absSpec)) {
    throw new Error(`Không tìm thấy file spec: "${specFile}"`);
  }
  const content = fs.readFileSync(absSpec, 'utf8');
  const tagMatch = content.match(/tag:\s*['"]?@(REQ-\d{3})['"]?/i);
  const reqId = tagMatch ? tagMatch[1].toUpperCase() : 'REQ-999';

  const titleMatch = content.match(/test\.describe\(\s*['"]([^'"]+)['"]/);
  const describeTitle = titleMatch ? titleMatch[1].replace(/^REQ-\d{3}\s*[-–:]\s*/i, '').trim() : 'Inferred Feature';

  const baseName = path.basename(specFile).replace(/\.spec\.[jt]sx?$/, '');
  const slug = slugify(baseName);

  // Parse genuine TC - AC pairings preserving order and jump numbers
  const tcMatches = [...content.matchAll(/test(?:\.(?:skip|fixme))?\(\s*['"]\s*(TC-\d{3})\s*[-–:]\s*(AC-\d{3})\s*(?:[-–:]\s*)?([^'"]*)['"]/g)];
  if (tcMatches.length === 0) {
    throw new Error(`Không tìm thấy cặp (TC-xxx - AC-xxx) nào trong spec "${specFile}". Không thể suy luận traceability.`);
  }

  const links = tcMatches.map((m) => ({
    tcId: m[1].toUpperCase(),
    acId: m[2].toUpperCase(),
    title: m[3].trim(),
  }));

  const uniqueAcIds = [...new Set(links.map((l) => l.acId))].sort();

  const config = loadConfig(root);
  const reqDir = path.resolve(root, config.requirementsDir);
  const tcDir = path.resolve(root, config.testCasesDir);

  const reqFile = path.resolve(reqDir, `${reqId}-${slug}.md`);
  const tcFile = path.resolve(tcDir, `${reqId}-${slug}.md`);

  // Invariant: Do not overwrite source spec
  if (reqFile === absSpec || tcFile === absSpec) {
    throw new Error(`Đích ghi trùng đường dẫn đọc: "${absSpec}"`);
  }

  // Guard against duplicate REQ id
  const existingReq = findDuplicateReqId(reqDir, reqId, reqFile);
  if (existingReq) {
    throw new Error(`Mã requirement "${reqId}" đã tồn tại trong "${existingReq}". Mỗi requirement phải có mã duy nhất.`);
  }

  if (!force && (fs.existsSync(reqFile) || fs.existsSync(tcFile))) {
    const existing = [reqFile, tcFile].filter((f) => fs.existsSync(f));
    throw new Error(
      `File nháp đã tồn tại cho ${reqId} (dùng --force để ghi đè):\n  ${existing.map((f) => path.relative(root, f)).join('\n  ')}`
    );
  }

  fs.mkdirSync(path.dirname(reqFile), { recursive: true });
  fs.mkdirSync(path.dirname(tcFile), { recursive: true });

  const specRelPath = path.relative(root, absSpec).replace(/\\/g, '/');

  const reqContent = generateRequirementContent({
    reqId,
    title: describeTitle,
    slug,
    acCount: uniqueAcIds.length,
    isInferred: true,
    acList: uniqueAcIds.map((acId, idx) => ({ acId, num: idx + 1 })),
  });

  const tcContent = generateTestCaseContent({
    reqId,
    title: describeTitle,
    slug,
    acCount: uniqueAcIds.length,
    specRelPath,
    links,
  });

  fs.writeFileSync(reqFile, reqContent, 'utf8');
  fs.writeFileSync(tcFile, tcContent, 'utf8');

  return {
    ok: true,
    inferredFrom: specFile,
    created: [
      path.relative(root, reqFile).replace(/\\/g, '/'),
      path.relative(root, tcFile).replace(/\\/g, '/'),
    ],
  };
}

module.exports = {
  generateScaffold,
  inferFromSpec,
};
