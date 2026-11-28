'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { main: boundaryMain } = require('./index');

const BOUNDARY_SOURCES = fs
  .readdirSync(__dirname)
  .filter((f) => f.endsWith('.js') && !f.endsWith('.test.js') && !f.includes('.fixture'));

function makeRepo(files) {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'boundary-'));
  const root = path.join(sandbox, 'project');
  fs.mkdirSync(path.join(root, 'tools', 'boundary'), { recursive: true });
  for (const file of BOUNDARY_SOURCES) {
    fs.copyFileSync(path.join(__dirname, file), path.join(root, 'tools', 'boundary', file));
  }
  for (const [rel, content] of Object.entries(files)) {
    const full = path.resolve(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  }
  return { sandbox, root };
}

const withRepo = (files, fn) => {
  const { sandbox, root } = makeRepo(files);
  try {
    return fn(root);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
};

function runSpawn(root, args = [], opts = {}) {
  const env = { ...process.env, NO_COLOR: '1' };
  if (opts.defaultHub) delete env.HUB_SYNC_SCRIPT;
  else env.HUB_SYNC_SCRIPT = opts.hub ? path.resolve(root, opts.hub) : path.join(root, 'khong-co-hub.js');
  const r = spawnSync(process.execPath, [path.join(root, 'tools', 'boundary', 'index.js'), ...args], {
    cwd: opts.cwd || root,
    encoding: 'utf8',
    env,
  });
  assert.equal(r.error, undefined, 'không spawn được công cụ');
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function run(root, args = [], opts = {}) {
  if (opts.spawn || opts.cwd) {
    return runSpawn(root, args, opts);
  }
  const prevHub = process.env.HUB_SYNC_SCRIPT;
  const prevExitCode = process.exitCode;
  const origLog = console.log;
  const origErr = console.error;
  const out = [];
  const err = [];

  if (opts.defaultHub) delete process.env.HUB_SYNC_SCRIPT;
  else process.env.HUB_SYNC_SCRIPT = opts.hub ? path.resolve(root, opts.hub) : path.join(root, 'khong-co-hub.js');

  console.log = (...a) => out.push(a.join(' '));
  console.error = (...a) => err.push(a.join(' '));
  let status;
  try {
    status = boundaryMain({ root, argv: args });
  } finally {
    console.log = origLog;
    console.error = origErr;
    process.exitCode = prevExitCode;
    if (prevHub === undefined) delete process.env.HUB_SYNC_SCRIPT;
    else process.env.HUB_SYNC_SCRIPT = prevHub;
  }

  return {
    status: typeof status === 'number' ? status : 0,
    stdout: out.length ? `${out.join('\n')}\n` : '',
    stderr: err.length ? `${err.join('\n')}\n` : '',
  };
}

function runJson(root, args = [], opts = {}) {
  const r = run(root, ['--json', ...args], opts);
  return { ...r, report: JSON.parse(r.stdout) };
}

const manifest = (o) => JSON.stringify({
  ship: [{ path: 'tools/boundary', reason: 'tool' }],
  seed: [{ path: 'docs', reason: 'chuẩn QA' }],
  own: [{ path: 'requirements', reason: 'business', hubModule: 'requirements' }],
  ...o,
}, null, 2);

const kinds = (report, kind) => report.problems.filter((p) => p.kind === kind);
const wheres = (report, kind) => kinds(report, kind).map((p) => p.where);

const CLEAN = {
  'sync-manifest.json': manifest({}),
  'docs/test-design.md': '# chuẩn',
  'requirements/REQ-001.md': '# REQ-001',
};

const hubFile = (modules) =>
  `const FORBIDDEN_SYNC_MODULES = [${modules.map((m) => `'${m}'`).join(', ')}];\n`;

module.exports = {
  makeRepo,
  withRepo,
  run,
  runSpawn,
  runJson,
  manifest,
  kinds,
  wheres,
  CLEAN,
  hubFile,
};
