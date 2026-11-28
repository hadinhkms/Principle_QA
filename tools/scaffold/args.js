'use strict';

const fs = require('node:fs');
const path = require('node:path');

let loadConfig;
try {
  loadConfig = require('../qa/lib/config').loadConfig;
} catch {
  loadConfig = () => ({
    requirementsDir: 'requirements',
    testCasesDir: 'test-cases',
    projectDir: 'playwright',
  });
}

function slugify(text) {
  return String(text || '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'feature';
}

function parseArgs(argv) {
  const flags = {
    req: null,
    slug: null,
    title: null,
    acs: 2,
    domain: null,
    infer: null,
    force: false,
    json: false,
    wizard: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--force') flags.force = true;
    else if (arg === '--json') flags.json = true;
    else if (arg.startsWith('--req=')) flags.req = arg.slice(6);
    else if (arg === '--req' && argv[i + 1]) flags.req = argv[++i];
    else if (arg.startsWith('--slug=')) flags.slug = arg.slice(7);
    else if (arg === '--slug' && argv[i + 1]) flags.slug = argv[++i];
    else if (arg.startsWith('--title=')) flags.title = arg.slice(8);
    else if (arg === '--title' && argv[i + 1]) flags.title = argv[++i];
    else if (arg.startsWith('--acs=')) flags.acs = parseInt(arg.slice(6), 10);
    else if (arg === '--acs' && argv[i + 1]) flags.acs = parseInt(argv[++i], 10);
    else if (arg.startsWith('--domain=')) flags.domain = arg.slice(9);
    else if (arg === '--domain' && argv[i + 1]) flags.domain = argv[++i];
    else if (arg === '--infer=' || arg.startsWith('--infer=')) flags.infer = arg.slice(8);
    else if (arg === '--infer' && argv[i + 1]) flags.infer = argv[++i];
    else if (arg === '--wizard' || arg === '-w') flags.wizard = true;
    else {
      throw new Error(`Tùy chọn không hợp lệ: "${arg}". Chạy không cờ để xem hướng dẫn.`);
    }
  }
  return flags;
}

function suggestNextReqId(reqDir) {
  if (!fs.existsSync(reqDir)) return 'REQ-001';
  const files = fs.readdirSync(reqDir).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md');
  const ids = [];
  for (const file of files) {
    const fullPath = path.join(reqDir, file);
    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      const m = content.match(/^id:\s*REQ-(\d+)/im);
      if (m) {
        ids.push(parseInt(m[1], 10));
      }
    } catch {
      // ignore read error
    }
  }
  if (ids.length === 0) return 'REQ-001';
  const max = Math.max(...ids);
  return `REQ-${String(max + 1).padStart(3, '0')}`;
}

function listExistingDomains(projectDir) {
  const testsDir = path.join(projectDir, 'tests');
  if (!fs.existsSync(testsDir)) return ['auth'];
  const reserved = new Set(['support', 'fixtures', 'api', 'pages', 'data']);
  try {
    const entries = fs.readdirSync(testsDir, { withFileTypes: true });
    const domains = entries
      .filter((e) => e.isDirectory() && !reserved.has(e.name))
      .map((e) => e.name);
    return domains.length > 0 ? domains : ['auth'];
  } catch {
    return ['auth'];
  }
}

function findDuplicateReqId(reqDir, reqId, ignoreFilePath = null) {
  if (!fs.existsSync(reqDir)) return null;
  const files = fs.readdirSync(reqDir).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md');
  const normalizedIgnore = ignoreFilePath ? path.resolve(ignoreFilePath) : null;

  for (const file of files) {
    const fullPath = path.resolve(reqDir, file);
    if (normalizedIgnore && fullPath === normalizedIgnore) continue;
    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      const match = content.match(/^id:\s*([A-Za-z0-9_-]+)/m);
      if (match && match[1].trim().toUpperCase() === reqId.toUpperCase()) {
        return path.relative(path.resolve(reqDir, '..'), fullPath).replace(/\\/g, '/');
      }
    } catch {
      // Bỏ qua lỗi đọc file đơn lẻ
    }
  }
  return null;
}

module.exports = {
  loadConfig,
  slugify,
  parseArgs,
  suggestNextReqId,
  listExistingDomains,
  findDuplicateReqId,
};
