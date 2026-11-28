'use strict';
/**
 * Plan 19 Phase 1 — Smoke test onboarding trên fixture repo consumer sạch (offline).
 * Xác minh cài bộ `ship` skills sạch, provenance hợp lệ, 0 link hỏng và không lẫn fixture `own` của Hub.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { validateSkillsCatalog } = require('../skills/checks');
const { analyse, loadManifest } = require('../boundary');

const HUB_ROOT = path.resolve(__dirname, '..', '..');

const SHIP_DIRS = [
  '.agents/skills',
  'docs',
  'templates',
  'tools/skills',
  'tools/boundary',
];

const SHIP_FILES = [
  'AGENTS.md',
  'CLAUDE.md',
  'GEMINI.md',
  '.github/copilot-instructions.md',
];

const FORBIDDEN_HUB_OWN_PATHS = [
  'requirements/REQ-001-sign-in.md',
  'test-cases/REQ-001-sign-in.md',
  'playwright/tests/auth/login.spec.ts',
  'decisions.json',
  '_Plan_implement',
];

function copyTree(src, dest) {
  fs.cpSync(src, dest, { recursive: true });
}

test('TC-19-P1-01: Consumer fixture sạch cài bộ ship skills — 0 link hỏng, provenance đủ, không lẫn own của Hub', () => {
  const consumerRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-consumer-onboard-'));
  try {
    // 1. Copy các gói `ship` chuẩn từ Hub (không copy vùng `own` của Hub)
    for (const relDir of SHIP_DIRS) {
      copyTree(path.join(HUB_ROOT, relDir), path.join(consumerRoot, relDir));
    }
    for (const relFile of SHIP_FILES) {
      const dest = path.join(consumerRoot, relFile);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(path.join(HUB_ROOT, relFile), dest);
    }

    // Copy seed support/fixtures + scripts để kiểm chứng đầy đủ helper & command refs
    copyTree(
      path.join(HUB_ROOT, 'playwright', 'tests', 'support'),
      path.join(consumerRoot, 'playwright', 'tests', 'support'),
    );
    copyTree(
      path.join(HUB_ROOT, 'playwright', 'tests', 'fixtures'),
      path.join(consumerRoot, 'playwright', 'tests', 'fixtures'),
    );

    const hubPkg = JSON.parse(fs.readFileSync(path.join(HUB_ROOT, 'package.json'), 'utf8'));
    const hubPwPkg = JSON.parse(fs.readFileSync(path.join(HUB_ROOT, 'playwright', 'package.json'), 'utf8'));
    fs.writeFileSync(
      path.join(consumerRoot, 'package.json'),
      JSON.stringify({ name: 'sample-consumer-app', private: true, scripts: hubPkg.scripts }, null, 2),
      'utf8',
    );
    fs.writeFileSync(
      path.join(consumerRoot, 'playwright', 'package.json'),
      JSON.stringify({ name: 'sample-consumer-pw', private: true, scripts: hubPwPkg.scripts }, null, 2),
      'utf8',
    );

    // 2. Tạo business folder riêng của consumer + provenance + sync-manifest sạch
    fs.mkdirSync(path.join(consumerRoot, 'requirements'), { recursive: true });
    fs.writeFileSync(
      path.join(consumerRoot, 'requirements', 'REQ-100-checkout.md'),
      '---\nid: REQ-100\ntitle: Consumer Checkout\nstatus: Draft\n---\n### AC-001: Place order\n',
      'utf8',
    );

    const installedSkills = fs
      .readdirSync(path.join(consumerRoot, '.agents', 'skills'), { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();

    const provenance = {
      sourceRepo: 'https://github.com/hadinhkms/Principle_QA',
      ref: 'v1.0.0',
      commitSha: '6fa7934000000000000000000000000000000000',
      installedAt: '2026-11-29',
      skills: installedSkills,
    };
    fs.writeFileSync(
      path.join(consumerRoot, '.agents', 'skills-provenance.json'),
      JSON.stringify(provenance, null, 2),
      'utf8',
    );

    const consumerManifest = {
      version: '1.0.0',
      ship: [
        { path: '.agents', reason: 'skills' },
        { path: 'docs', reason: 'standards' },
        { path: 'templates', reason: 'templates' },
        { path: 'tools/skills', reason: 'skills gate' },
        { path: 'tools/boundary', reason: 'boundary gate' },
        { path: 'AGENTS.md', reason: 'entry' },
        { path: 'CLAUDE.md', reason: 'entry' },
        { path: 'GEMINI.md', reason: 'entry' },
        { path: '.github/copilot-instructions.md', reason: 'rules' },
      ],
      seed: [
        { path: 'playwright/package.json', reason: 'seed' },
        { path: 'playwright/tests/support', reason: 'seed' },
        { path: 'playwright/tests/fixtures', reason: 'seed' },
      ],
      own: [
        { path: 'requirements', reason: 'consumer business', hubModule: 'requirements' },
      ],
    };
    fs.writeFileSync(
      path.join(consumerRoot, 'sync-manifest.json'),
      JSON.stringify(consumerManifest, null, 2),
      'utf8',
    );

    // 3. Khẳng định 0 fixture `own` của Hub bị lọt sang consumer
    for (const forbidden of FORBIDDEN_HUB_OWN_PATHS) {
      assert.equal(
        fs.existsSync(path.join(consumerRoot, forbidden)),
        false,
        `Consumer sạch không được chứa fixture own của Hub: ${forbidden}`,
      );
    }

    // 4. Khẳng định toàn bộ skills trên consumer qua skills:check (0 link hỏng, 0 lỗi)
    const skillsReport = validateSkillsCatalog(consumerRoot);
    assert.ok(skillsReport.scannedSkills >= 9);
    assert.deepEqual(skillsReport.findings, []);

    // 5. Khẳng định ranh giới sync-manifest của consumer sạch 0 lỗi
    const loaded = loadManifest(consumerRoot);
    assert.equal(loaded.error, undefined);
    const boundaryRes = analyse(loaded.manifest, consumerRoot);
    assert.deepEqual(boundaryRes.problems, []);

    // 6. Khẳng định provenance đọc lại khớp danh sách skills đã cài
    const readProv = JSON.parse(
      fs.readFileSync(path.join(consumerRoot, '.agents', 'skills-provenance.json'), 'utf8'),
    );
    assert.equal(readProv.sourceRepo, 'https://github.com/hadinhkms/Principle_QA');
    assert.ok(readProv.commitSha.length >= 7);
    assert.deepEqual(readProv.skills, skillsReport.skills);
  } finally {
    fs.rmSync(consumerRoot, { recursive: true, force: true });
  }
});

test('TC-19-P1-02: docs/consumer-onboarding.md tồn tại, được liên kết từ README.md và nêu đủ provenance, local overrides & ma trận agent trung thực', () => {
  const onboardingPath = path.join(HUB_ROOT, 'docs', 'consumer-onboarding.md');
  assert.equal(fs.existsSync(onboardingPath), true, 'Thiếu docs/consumer-onboarding.md');

  const doc = fs.readFileSync(onboardingPath, 'utf8');
  assert.match(doc, /Provenance/i);
  assert.match(doc, /Local Overrides/i);
  assert.match(doc, /Đã kiểm chứng thực tế/i);
  assert.match(doc, /Chưa xác minh độc lập/i);

  const readme = fs.readFileSync(path.join(HUB_ROOT, 'README.md'), 'utf8');
  assert.match(readme, /docs\/consumer-onboarding\.md/);
});

test('TC-19-P2-01: Ngữ nghĩa seed (copy-if-missing) & kênh phát hành nhất quán giữa sync-manifest.json và docs/consumer-onboarding.md', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(HUB_ROOT, 'sync-manifest.json'), 'utf8'));
  assert.match(manifest.categories.seed, /Chỉ copy khi project chưa có\. Không bao giờ ghi đè/i);

  const onboarding = fs.readFileSync(path.join(HUB_ROOT, 'docs', 'consumer-onboarding.md'), 'utf8');
  assert.match(onboarding, /Khởi tạo một lần nếu consumer chưa có/);
  assert.match(onboarding, /sync-manifest\.json/);
  assert.match(onboarding, /npx skills.*opt-in/i);
});
