#!/usr/bin/env node
'use strict';

/**
 * PR impact selection: danh sách file đổi (stdin, mỗi dòng 1 path) -> regex grep `@REQ-xxx\b|...`
 * cho các REQ bị ảnh hưởng, để gate PR chạy thêm test của chúng bên cạnh `@smoke|@p0`.
 *
 * Ánh xạ:
 *   requirements/REQ-xxx-*.md, test-cases/REQ-xxx-*.md   -> REQ-xxx
 *   <testsDir>/** /*.spec.ts                               -> tag @REQ-xxx trong file
 *   module .ts khác trong <testsDir>                       -> tag của mọi spec import nó (trực tiếp,
 *                                                            qua alias tsconfig, barrel index.ts hoặc gián tiếp)
 * Không suy được REQ nào -> in chuỗi rỗng; workflow giữ nguyên `@smoke|@p0`.
 */
const fs = require('node:fs');
const path = require('node:path');
const {
  TS_FILE,
  SPEC_FILE,
  posix,
  loadQaLayout,
  loadTsAliases,
  importTargets,
  buildReverseGraph,
  specsReachingFromGraph,
} = require('./pr-impact-graph');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const REQ_FILE = /^(?:requirements|test-cases)\/(REQ-\d{3,})[-.]/;
const REQ_TAG = /@(REQ-\d{3,})\b/g;

function tagsIn(text) {
  return [...String(text || '').matchAll(REQ_TAG)].map((m) => m[1]);
}

/**
 * @param {string[]} changedFiles đường dẫn tính từ gốc repo
 * @param {{ readFile(p: string): string | null, listFiles(): string[] }} io listFiles: mọi .ts trong testsDir
 */
function impactedReqs(changedFiles, io) {
  const { projectDir, testsDir } = loadQaLayout(io.readFile);
  const aliases = loadTsAliases(io.readFile, projectDir);
  const normalized = changedFiles.map(posix).filter(Boolean);
  const needsGraph = normalized.some(
    (f) => f.startsWith(`${testsDir}/`) && TS_FILE.test(f) && !SPEC_FILE.test(f),
  );
  const graph = needsGraph ? buildReverseGraph(io, aliases) : null;

  const reqs = new Set();
  for (const file of normalized) {
    const reqFile = REQ_FILE.exec(file);
    if (reqFile) {
      reqs.add(reqFile[1]);
    } else if (file.startsWith(`${testsDir}/`) && SPEC_FILE.test(file)) {
      tagsIn(io.readFile(file)).forEach((r) => reqs.add(r));
    } else if (graph && file.startsWith(`${testsDir}/`) && TS_FILE.test(file)) {
      for (const spec of specsReachingFromGraph(file, graph)) {
        tagsIn(io.readFile(spec)).forEach((r) => reqs.add(r));
      }
    }
  }
  return [...reqs].sort();
}

function grepFragment(reqs) {
  return reqs.map((r) => `@${r}\\b`).join('|');
}

function repoIo(root = REPO_ROOT) {
  const readFile = (p) => {
    const full = path.join(root, p);
    return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
  };
  const { testsDir } = loadQaLayout(readFile);
  const listFiles = (dir = testsDir) => {
    const abs = path.join(root, dir);
    if (!fs.existsSync(abs)) return [];
    return fs.readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return listFiles(rel);
      return TS_FILE.test(entry.name) ? [rel] : [];
    });
  };
  return { readFile, listFiles: () => listFiles() };
}

if (require.main === module) {
  const input = fs.readFileSync(0, 'utf8').split(/\r?\n/);
  process.stdout.write(grepFragment(impactedReqs(input, repoIo())));
}

module.exports = { impactedReqs, grepFragment, importTargets, repoIo };
