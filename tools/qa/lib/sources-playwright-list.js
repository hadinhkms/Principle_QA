'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

/**
 * Chạy `playwright test --list --reporter=json` hoặc parse `options.listJson`.
 */
function fetchPlaywrightListJson(root, options = {}) {
  const rel = options.projectDir || 'playwright';
  const project = options.project || 'chromium';
  const projectDir = path.resolve(root, rel);

  if (options && options.listJson) {
    try {
      const json = typeof options.listJson === 'string' ? JSON.parse(options.listJson) : options.listJson;
      return { json, rel, project, error: null };
    } catch {
      return { json: null, rel, project, error: 'Output của playwright --list không phải JSON hợp lệ' };
    }
  }

  if (!fs.existsSync(projectDir)) {
    return {
      json: null,
      rel,
      project,
      error:
        `Không thấy thư mục Playwright "${rel}" — khai "projectDir" trong qa.config.json ` +
        'hoặc chạy lại với --project-dir=<đường dẫn>',
    };
  }

  const useShell = process.platform === 'win32';
  const args = [
    'playwright', 'test', '--list', '--reporter=json',
    `--project=${project}`, '--pass-with-no-tests',
  ];
  const argv = useShell ? args.map((a) => (/\s/.test(a) ? `"${a}"` : a)) : args;

  let raw;
  try {
    raw = execFileSync('npx', argv, {
      cwd: projectDir,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: useShell,
    });
  } catch (err) {
    return {
      json: null,
      rel,
      project,
      error:
        `Không chạy được playwright --list trong "${rel}": ${String(err.message).split(/\r?\n/)[0]} ` +
        `(project đang dùng: "${project}" — đổi "project" trong qa.config.json nếu tên khác)`,
    };
  }

  try {
    return { json: JSON.parse(raw), rel, project, error: null };
  } catch {
    return { json: null, rel, project, error: 'Output của playwright --list không phải JSON hợp lệ' };
  }
}

module.exports = { fetchPlaywrightListJson };
