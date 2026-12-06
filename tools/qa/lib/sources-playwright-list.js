'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

/**
 * Tìm đường dẫn CLI JS của `@playwright/test` trong `projectDir` để gọi trực tiếp qua `process.execPath`
 * (tránh `npx` và `shell: true` gây cảnh báo Node 24 DEP0190).
 */
function resolvePlaywrightCli(projectDir) {
  try {
    const pkgJsonPath = require.resolve('@playwright/test/package.json', { paths: [projectDir] });
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    const binRel = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin && pkg.bin.playwright;
    if (binRel) {
      const resolved = path.resolve(path.dirname(pkgJsonPath), binRel);
      if (fs.existsSync(resolved)) return resolved;
    }
  } catch {
    // Fallback xuống node_modules/@playwright/test/cli.js bên dưới
  }

  const fallback = path.join(projectDir, 'node_modules', '@playwright', 'test', 'cli.js');
  if (fs.existsSync(fallback)) return fallback;

  throw new Error(
    `Không tìm thấy CLI @playwright/test trong "${projectDir}" — hãy cài dependency (npm ci) trước khi chạy.`,
  );
}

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

  let cliPath;
  try {
    cliPath = resolvePlaywrightCli(projectDir);
  } catch (err) {
    return { json: null, rel, project, error: err.message };
  }

  const args = [
    cliPath, 'test', '--list', '--reporter=json',
    `--project=${project}`, '--pass-with-no-tests',
  ];

  let raw;
  try {
    raw = execFileSync(process.execPath, args, {
      cwd: projectDir,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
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

module.exports = { fetchPlaywrightListJson, resolvePlaywrightCli };
