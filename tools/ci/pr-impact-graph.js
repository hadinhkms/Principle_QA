'use strict';

const path = require('node:path');

const TS_FILE = /\.ts$/;
const SPEC_FILE = /\.spec\.ts$/;
const IMPORT_RE = /(?:from|import)\s+['"]([^'"]+)['"]/g;

const posix = (p) => String(p || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
const stripTs = (p) => p.replace(/\.ts$/, '');

/**
 * Đọc `qa.config.json` (nếu có) để xác định `projectDir` và `testsDir`.
 */
function loadQaLayout(readFile) {
  let projectDir = 'playwright';
  try {
    const raw = readFile('qa.config.json');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.projectDir === 'string' && parsed.projectDir.trim()) {
        projectDir = posix(parsed.projectDir.trim()).replace(/\/$/, '') || '.';
      }
    }
  } catch {
    // Giữ mặc định 'playwright' nếu qa.config.json không hợp lệ
  }
  const testsDir = projectDir === '.' ? 'tests' : `${projectDir}/tests`;
  return { projectDir, testsDir };
}

/**
 * Đọc `compilerOptions.paths` từ `<projectDir>/tsconfig.json` thành danh sách prefix alias.
 */
function loadTsAliases(readFile, projectDir) {
  const tsconfigPath = projectDir === '.' ? 'tsconfig.json' : `${projectDir}/tsconfig.json`;
  const aliases = [];
  try {
    const raw = readFile(tsconfigPath);
    if (!raw) return aliases;
    const parsed = JSON.parse(raw);
    const co = parsed && parsed.compilerOptions;
    const baseUrl = co && typeof co.baseUrl === 'string' ? co.baseUrl : '.';
    const baseRoot = posix(path.posix.normalize(path.posix.join(projectDir === '.' ? '' : projectDir, baseUrl)));
    const paths = (co && co.paths) || {};
    for (const [pattern, targets] of Object.entries(paths)) {
      if (!Array.isArray(targets) || !targets.length) continue;
      const starIdx = pattern.indexOf('*');
      const prefix = starIdx >= 0 ? pattern.slice(0, starIdx) : pattern;
      const targetRaw = String(targets[0] || '');
      const tStar = targetRaw.indexOf('*');
      const targetPrefix = tStar >= 0 ? targetRaw.slice(0, tStar) : targetRaw;
      const resolvedPrefix = posix(path.posix.normalize(path.posix.join(baseRoot, targetPrefix)));
      aliases.push({ prefix, exact: starIdx < 0, target: resolvedPrefix });
    }
  } catch {
    // Bỏ qua nếu tsconfig.json không tồn tại hoặc không parse được
  }
  return aliases;
}

function resolveSpecifier(file, spec, aliases) {
  if (spec.startsWith('./') || spec.startsWith('../')) {
    return stripTs(path.posix.normalize(path.posix.join(path.posix.dirname(file), spec)));
  }
  for (const alias of aliases) {
    if (alias.exact && spec === alias.prefix) {
      return stripTs(alias.target);
    }
    if (!alias.exact && spec.startsWith(alias.prefix)) {
      const rest = spec.slice(alias.prefix.length);
      return stripTs(path.posix.normalize(path.posix.join(alias.target, rest)));
    }
  }
  return null;
}

/**
 * Module (đường dẫn từ gốc repo, bỏ `.ts`) mà `file` import/re-export theo đường dẫn tương đối hoặc alias.
 */
function importTargets(file, text, options = {}) {
  const aliases = options.aliases || [];
  const knownFiles = options.knownFiles || null;
  const targets = [];
  for (const [, spec] of String(text || '').matchAll(IMPORT_RE)) {
    const rawResolved = resolveSpecifier(posix(file), spec, aliases);
    if (!rawResolved) continue;
    const resolved = rawResolved.replace(/\/+$/, '');
    if (knownFiles && !knownFiles.has(resolved) && knownFiles.has(`${resolved}/index`)) {
      targets.push(`${resolved}/index`);
    } else {
      targets.push(resolved);
    }
  }
  return targets;
}

/**
 * Dựng đồ thị reverse-import 1 lần O(V + E) trên toàn bộ file `.ts` trong `testsDir`.
 */
function buildReverseGraph(io, aliases = []) {
  const files = io.listFiles().map(posix);
  const knownFiles = new Set(files.map(stripTs));
  const importers = new Map();
  for (const file of files) {
    for (const target of importTargets(file, io.readFile(file), { aliases, knownFiles })) {
      if (!importers.has(target)) importers.set(target, []);
      importers.get(target).push(file);
    }
  }
  return { importers, knownFiles };
}

/**
 * Tìm mọi spec đi tới được từ `moduleFile` qua đồ thị reverse-import (có chống lặp vòng).
 */
function specsReachingFromGraph(moduleFile, graph) {
  const start = stripTs(posix(moduleFile));
  const seen = new Set([start]);
  const specs = new Set();
  const queue = [start];
  while (queue.length) {
    const current = queue.shift();
    for (const importer of graph.importers.get(current) || []) {
      const key = stripTs(importer);
      if (seen.has(key)) continue;
      seen.add(key);
      if (SPEC_FILE.test(importer)) specs.add(importer);
      queue.push(key);
    }
  }
  return [...specs];
}

module.exports = {
  TS_FILE,
  SPEC_FILE,
  posix,
  stripTs,
  loadQaLayout,
  loadTsAliases,
  importTargets,
  buildReverseGraph,
  specsReachingFromGraph,
};
