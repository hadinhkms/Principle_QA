'use strict';

const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { GIT_TIMEOUT_MS, LearnerError } = require('./learner-constants');

function runGit(root, args, options = {}) {
  const runner = options.gitRunner || spawnSync;
  const res = runner('git', args, {
    cwd: root,
    shell: false,
    timeout: options.gitTimeoutMs || GIT_TIMEOUT_MS,
    maxBuffer: 16 * 1024 * 1024,
    encoding: 'buffer',
    input: options.stdinBuffer || undefined,
    windowsHide: true,
  });

  if (res.error) {
    if (res.error.code === 'ETIMEDOUT') {
      throw new LearnerError(`Lệnh git quá thời gian chờ (${GIT_TIMEOUT_MS}ms): git ${args.join(' ')}`, 'GIT_TIMEOUT');
    }
    throw new LearnerError(`Không chạy được git: ${res.error.message}`, 'GIT_EXEC_ERROR');
  }
  const stdout = res.stdout ? res.stdout.toString('utf8') : '';
  const stderr = res.stderr ? res.stderr.toString('utf8') : '';
  return { status: res.status, stdout, stderr, rawStdout: res.stdout || Buffer.alloc(0) };
}

function classifyRepoFile(relPath, cfg) {
  const p = String(relPath || '').replace(/\\/g, '/').replace(/^\.\//, '');
  const reqDir = (cfg.requirementsDir || 'requirements').replace(/\\/g, '/').replace(/\/+$/, '');
  const tcDir = (cfg.testCasesDir || 'test-cases').replace(/\\/g, '/').replace(/\/+$/, '');
  const projDir = (cfg.projectDir || 'playwright').replace(/\\/g, '/').replace(/\/+$/, '');
  const ignorePrefixes = (cfg.ignoreSpecs || []).map((x) => x.replace(/\\/g, '/').replace(/\/+$/, ''));

  if (p === `${tcDir}/traceability.md`) {
    return { eligible: false, skipReason: 'generated-traceability' };
  }
  if (p === `${tcDir}/_learning` || p.startsWith(`${tcDir}/_learning/`)) {
    return { eligible: false, skipReason: 'learning-overlay-artifact' };
  }
  if (ignorePrefixes.some((pref) => pref && (p === pref || p.startsWith(`${pref}/`)))) {
    return { eligible: false, skipReason: 'ignored-spec-prefix' };
  }

  if (p.startsWith(`${reqDir}/`) && p.toLowerCase().endsWith('.md')) {
    if (path.basename(p).toLowerCase() === 'readme.md') return { eligible: false, skipReason: 'readme-doc' };
    return { eligible: true, kind: 'requirement' };
  }
  if (p.startsWith(`${tcDir}/`) && p.toLowerCase().endsWith('.md')) {
    if (path.basename(p).toLowerCase() === 'readme.md') return { eligible: false, skipReason: 'readme-doc' };
    return { eligible: true, kind: 'test-case' };
  }
  const inProj = projDir === '.' ? true : p.startsWith(`${projDir}/`);
  if (inProj && /\.spec\.[jt]sx?$/i.test(p) && !/\.setup\.(?:spec\.)?[jt]sx?$/i.test(p)) {
    return { eligible: true, kind: 'playwright-spec' };
  }

  return { eligible: false, skipReason: null };
}

module.exports = { runGit, classifyRepoFile };
