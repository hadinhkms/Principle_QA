'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync, execFileSync } = require('node:child_process');
const cliModule = require('./index');
const {
  DEFAULT_MANIFEST,
  DEFAULT_QA_CONFIG,
  REQ_V1,
  REQ_V2,
  TC_V1,
  SPEC_V1,
  SPEC_V2,
  DEFAULT_DECISIONS,
} = require('./index.fixture-data');

const WORKSPACE_ROOT = path.resolve(__dirname, '..', '..');
const QA_DIR = __dirname;
const LIB_DIR = path.join(__dirname, 'lib');
const BOUNDARY_DIR = path.join(WORKSPACE_ROOT, 'tools', 'boundary');
const REFS_DIR = path.join(WORKSPACE_ROOT, '.agents', 'skills', 'qa-logic-gaps', 'references');
const ANSI_REGEX = /\u001b\[[0-9;]*m/;

let cachedTemplateRepo = null;

function git(cwd, args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function hashDirectoryState(dir) {
  const entries = [];
  function walk(curr) {
    const items = fs.readdirSync(curr, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const item of items) {
      if (item.name === '.git') continue;
      const full = path.join(curr, item.name);
      const rel = path.relative(dir, full).replace(/\\/g, '/');
      if (item.isDirectory()) {
        entries.push(`D:${rel}`);
        walk(full);
      } else if (item.isFile()) {
        const hash = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
        entries.push(`F:${rel}:${hash}`);
      }
    }
  }
  walk(dir);
  return crypto.createHash('sha256').update(entries.join('\n')).digest('hex');
}

function copyNonTestJs(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const f of fs.readdirSync(srcDir)) {
    if (f.endsWith('.js') && !f.endsWith('.test.js') && !f.includes('.fixture')) {
      fs.copyFileSync(path.join(srcDir, f), path.join(destDir, f));
    }
  }
}

function buildCliRepoDir(root, options = {}) {
  copyNonTestJs(QA_DIR, path.join(root, 'tools', 'qa'));
  copyNonTestJs(LIB_DIR, path.join(root, 'tools', 'qa', 'lib'));
  if (fs.existsSync(BOUNDARY_DIR)) {
    copyNonTestJs(BOUNDARY_DIR, path.join(root, 'tools', 'boundary'));
  }

  const targetRefsDir = path.join(root, '.agents', 'skills', 'qa-logic-gaps', 'references');
  fs.mkdirSync(targetRefsDir, { recursive: true });
  for (const f of fs.readdirSync(REFS_DIR)) {
    fs.copyFileSync(path.join(REFS_DIR, f), path.join(targetRefsDir, f));
  }

  const manifest = options.manifest || DEFAULT_MANIFEST;
  const qaConfig = options.qaConfig || DEFAULT_QA_CONFIG;
  fs.writeFileSync(path.join(root, 'sync-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  fs.writeFileSync(path.join(root, 'qa.config.json'), JSON.stringify(qaConfig, null, 2), 'utf8');

  const reqDir = path.join(root, qaConfig.requirementsDir || 'requirements');
  const tcDir = path.join(root, qaConfig.testCasesDir || 'test-cases');
  const specDir = path.join(root, qaConfig.projectDir || 'playwright', 'tests', 'auth');
  fs.mkdirSync(reqDir, { recursive: true });
  fs.mkdirSync(tcDir, { recursive: true });
  fs.mkdirSync(specDir, { recursive: true });

  fs.writeFileSync(path.join(reqDir, 'REQ-001-sign-in.md'), REQ_V1, 'utf8');
  fs.writeFileSync(path.join(tcDir, 'REQ-001-sign-in.md'), TC_V1, 'utf8');
  fs.writeFileSync(path.join(specDir, 'sign-in.spec.ts'), SPEC_V1, 'utf8');
  fs.writeFileSync(path.join(root, 'decisions.json'), JSON.stringify(DEFAULT_DECISIONS, null, 2), 'utf8');

  if (options.initGit !== false) {
    git(root, ['init']);
    git(root, ['config', 'user.name', 'QA Test Bot']);
    git(root, ['config', 'user.email', 'qa-bot@example.local']);
    git(root, ['config', 'commit.gpgsign', 'false']);
    git(root, ['add', '.']);
    git(root, ['commit', '-m', 'Initial baseline commit']);

    if (options.createSecondCommit !== false) {
      fs.writeFileSync(path.join(reqDir, 'REQ-001-sign-in.md'), REQ_V2, 'utf8');
      fs.writeFileSync(path.join(specDir, 'sign-in.spec.ts'), SPEC_V2, 'utf8');
      git(root, ['add', '.']);
      git(root, ['commit', '-m', 'Add boundary rate limit rule and replace weak toBeTruthy assertion']);
    }
  }
}

function getDefaultTemplateRepo() {
  if (!cachedTemplateRepo || !fs.existsSync(cachedTemplateRepo)) {
    cachedTemplateRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-cli-tpl-'));
    buildCliRepoDir(cachedTemplateRepo, {});
    process.once('exit', () => {
      try { fs.rmSync(cachedTemplateRepo, { recursive: true, force: true }); } catch { /* ignore */ }
    });
  }
  return cachedTemplateRepo;
}

function createCliRepo(t, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-cli-p3-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const isDefault =
    !options.manifest &&
    !options.qaConfig &&
    options.initGit !== false &&
    options.createSecondCommit !== false;

  if (isDefault) {
    fs.cpSync(getDefaultTemplateRepo(), root, { recursive: true });
    return root;
  }

  buildCliRepoDir(root, options);
  return root;
}

function runCli(root, args = [], opts = {}) {
  const cliPath = path.join(root, 'tools', 'qa', 'index.js');
  const env = { ...process.env, ...opts.env };
  if (opts.forceColor) {
    delete env.NO_COLOR;
    env.FORCE_COLOR = '1';
  }
  const res = spawnSync(process.execPath, [cliPath, ...args], {
    cwd: opts.cwd || root,
    encoding: 'utf8',
    env,
  });
  assert.equal(res.error, undefined, `Lỗi spawn CLI: ${res.error}`);
  return { status: res.status, stdout: res.stdout || '', stderr: res.stderr || '' };
}

function runCliInProcess(root, args = []) {
  const out = [];
  const err = [];
  const origLog = console.log;
  const origErr = console.error;
  const prevExitCode = process.exitCode;
  console.log = (...a) => out.push(a.join(' '));
  console.error = (...a) => err.push(a.join(' '));
  let status;
  try {
    status = cliModule.main({ root, argv: args });
  } finally {
    console.log = origLog;
    console.error = origErr;
    process.exitCode = prevExitCode;
  }
  return {
    status: typeof status === 'number' ? status : 0,
    stdout: out.length ? `${out.join('\n')}\n` : '',
    stderr: err.length ? `${err.join('\n')}\n` : '',
  };
}

module.exports = {
  WORKSPACE_ROOT,
  ANSI_REGEX,
  hashDirectoryState,
  createCliRepo,
  runCli,
  runCliInProcess,
};
