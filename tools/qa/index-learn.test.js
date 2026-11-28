'use strict';
/**
 * Integration & CLI Tests cho tools/qa/index.js (lệnh learn) — C04, C05, C06, C07.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  hashDirectoryState,
  createCliRepo,
  runCli,
  runCliInProcess,
} = require('./index.fixture');

// ============================================================================
// C04: Terminal/JSON apply cùng knowledge bytes/IDs
// ============================================================================
test('C04: Chạy --apply ở chế độ Terminal và --json tạo ra knowledge.json có cùng IDs và cấu trúc dữ liệu chuẩn', (t) => {
  const rootTerminal = createCliRepo(t);
  const rootJson = createCliRepo(t);

  const reviewRel = 'test-cases/_learning/review.json';

  for (const repo of [rootTerminal, rootJson]) {
    const exp = runCliInProcess(repo, ['learn', '--since', 'HEAD~1', `--output=${reviewRel}`]);
    assert.equal(exp.status, 0, exp.stderr);
    const reviewAbs = path.join(repo, reviewRel);
    const reviewData = JSON.parse(fs.readFileSync(reviewAbs, 'utf8'));
    assert.ok(reviewData.candidates.length >= 1);
    for (const c of reviewData.candidates) {
      c.review = {
        status: 'approved',
        by: 'QA Reviewer',
        at: '2026-10-22T16:00:00.000Z',
        rationale: 'Phê duyệt đồng bộ cho C04.',
      };
    }
    fs.writeFileSync(reviewAbs, JSON.stringify(reviewData, null, 2), 'utf8');
  }

  // Real subprocess check cho cả Terminal và --json apply
  const termApply = runCli(rootTerminal, ['learn', '--apply', '--review', reviewRel]);
  const jsonApply = runCli(rootJson, ['learn', '--apply', `--review=${reviewRel}`, '--json']);

  assert.equal(termApply.status, 0, termApply.stderr);
  assert.equal(jsonApply.status, 0, jsonApply.stderr);

  const knowledgeTermRaw = fs.readFileSync(
    path.join(rootTerminal, 'test-cases', '_learning', 'knowledge.json'),
    'utf8',
  );
  const knowledgeJsonRaw = fs.readFileSync(
    path.join(rootJson, 'test-cases', '_learning', 'knowledge.json'),
    'utf8',
  );

  const kTerm = JSON.parse(knowledgeTermRaw);
  const kJson = JSON.parse(knowledgeJsonRaw);

  assert.deepEqual(kTerm.nextIds, kJson.nextIds);
  assert.deepEqual(
    kTerm.entries.map((e) => ({
      id: e.id,
      type: e.type,
      targetCatalog: e.targetCatalog,
      title: e.title,
      category: e.category,
      fingerprint: e.fingerprint,
    })),
    kJson.entries.map((e) => ({
      id: e.id,
      type: e.type,
      targetCatalog: e.targetCatalog,
      title: e.title,
      category: e.category,
      fingerprint: e.fingerprint,
    })),
  );

  for (const e of kTerm.entries) e.appliedAt = 'FIXED_TIME';
  for (const e of kJson.entries) e.appliedAt = 'FIXED_TIME';
  for (const p of kTerm.processed) p.reviewedAt = 'FIXED_TIME';
  for (const p of kJson.processed) p.reviewedAt = 'FIXED_TIME';
  assert.equal(JSON.stringify(kTerm, null, 2), JSON.stringify(kJson, null, 2));
});

// ============================================================================
// C05: Preview/dry-run read-only; output tạo artifact pending, không overwrite
// ============================================================================
test('C05: Preview và --dry-run tuyệt đối read-only; --output chỉ ghi dưới _learning, giữ trạng thái pending và chặn overwrite', (t) => {
  const root = createCliRepo(t);

  fs.writeFileSync(
    path.join(root, 'requirements', 'REQ-099-untracked.md'),
    '---\nid: REQ-099\nstatus: Draft\n---\n### AC-001: Untracked\n',
    'utf8',
  );

  const hashBefore = hashDirectoryState(root);

  const prevTerm = runCli(root, ['learn', '--since=HEAD~1']);
  assert.equal(prevTerm.status, 0);
  assert.match(prevTerm.stdout, /Shared Catalog \(ship\)/);
  assert.match(prevTerm.stdout, /Project Overlay \(own\)/);
  assert.match(prevTerm.stdout, /Effective Knowledge/);
  assert.match(prevTerm.stdout, /Untracked skipped\s*:\s*1/);
  assert.match(prevTerm.stdout, /CHƯA học \/ CHƯA ghi vào kho tri thức/);
  assert.doesNotMatch(prevTerm.stdout, /Đã học thành công/);

  const prevDry = runCliInProcess(root, ['learn', '--since=HEAD~1', '--dry-run', '--json']);
  assert.equal(prevDry.status, 0);
  assert.equal(fs.existsSync(path.join(root, 'test-cases', '_learning')), false);
  assert.equal(hashDirectoryState(root), hashBefore, 'Cây thư mục phải giữ nguyên hash sau preview');

  assert.equal(runCliInProcess(root, ['learn', '--output=review.json']).status, 2);
  assert.equal(runCliInProcess(root, ['learn', '--output=test-cases/review.json']).status, 2);
  assert.equal(runCliInProcess(root, ['learn', '--output=test-cases/_learning/knowledge.json']).status, 2);
  assert.equal(runCliInProcess(root, ['learn', '--output=test-cases/_learning/knowledge.lock']).status, 2);
  assert.equal(fs.existsSync(path.join(root, 'test-cases', '_learning')), false);

  const reviewRel = 'test-cases/_learning/review-batch-1.json';
  const outRes = runCliInProcess(root, ['learn', '--since=HEAD~1', `--output=${reviewRel}`]);
  assert.equal(outRes.status, 0, outRes.stderr);
  const reviewAbs = path.join(root, reviewRel);
  assert.equal(fs.existsSync(reviewAbs), true);
  const artifact = JSON.parse(fs.readFileSync(reviewAbs, 'utf8'));
  assert.ok(artifact.candidates.length >= 1);
  assert.ok(artifact.candidates.every((c) => c.review && c.review.status === 'pending'));

  fs.writeFileSync(reviewAbs, JSON.stringify({ ...artifact, customNote: 'reviewer-work-in-progress' }), 'utf8');
  const overwriteRes = runCliInProcess(root, ['learn', '--since=HEAD~1', `--output=${reviewRel}`]);
  assert.equal(overwriteRes.status, 2);
  assert.equal(
    JSON.parse(fs.readFileSync(reviewAbs, 'utf8')).customNote,
    'reviewer-work-in-progress',
    'Tuyệt đối không được ghi đè làm mất công review cũ',
  );

  const dryApplyRes = runCliInProcess(root, ['learn', '--apply', `--review=${reviewRel}`, '--dry-run', '--json']);
  assert.equal(dryApplyRes.status, 0);
  assert.equal(fs.existsSync(path.join(root, 'test-cases', '_learning', 'knowledge.json')), false);
});

// ============================================================================
// C06: Thiếu review/metadata không ghi; approved ghi entry, pending skipped, rejected ghi processed
// ============================================================================
test('C06: Kiểm tra chặt metadata duyệt: thiếu metadata báo lỗi exit 2; approved ghi entry, pending bị skip, rejected chỉ ghi vào processed', (t) => {
  const root = createCliRepo(t);
  const reviewRel = 'test-cases/_learning/review.json';

  const expRes = runCliInProcess(root, ['learn', '--since=HEAD~1', `--output=${reviewRel}`]);
  assert.equal(expRes.status, 0, expRes.stderr);

  const reviewAbs = path.join(root, reviewRel);
  const baseArtifact = JSON.parse(fs.readFileSync(reviewAbs, 'utf8'));
  assert.ok(baseArtifact.candidates.length >= 2, 'Cần tối thiểu 2 candidates từ diff + decisions');

  const allPendingRes = runCliInProcess(root, ['learn', '--apply', `--review=${reviewRel}`, '--json']);
  assert.equal(allPendingRes.status, 0);
  const allPendingReport = JSON.parse(allPendingRes.stdout);
  assert.equal(allPendingReport.applied.length, 0);
  assert.equal(allPendingReport.skipped.length, baseArtifact.candidates.length);
  assert.equal(fs.existsSync(path.join(root, 'test-cases', '_learning', 'knowledge.json')), false);

  const brokenArtifact = JSON.parse(JSON.stringify(baseArtifact));
  brokenArtifact.candidates[0].review = { status: 'approved', by: '', at: '2026-10-22', rationale: '' };
  fs.writeFileSync(reviewAbs, JSON.stringify(brokenArtifact, null, 2), 'utf8');
  const missingMetaRes = runCliInProcess(root, ['learn', '--apply', `--review=${reviewRel}`, '--json']);
  assert.equal(missingMetaRes.status, 2);
  assert.equal(fs.existsSync(path.join(root, 'test-cases', '_learning', 'knowledge.json')), false);

  const mixedArtifact = JSON.parse(JSON.stringify(baseArtifact));
  mixedArtifact.candidates[0].review = {
    status: 'approved',
    by: 'Alice QA',
    at: '2026-10-22T10:00:00Z',
    rationale: 'Heuristic biên có tính tổng quát cao.',
  };
  mixedArtifact.candidates[1].review = {
    status: 'rejected',
    by: 'Alice QA',
    at: '2026-10-22T10:05:00Z',
    rationale: 'Đã có rule tương đương trong checklist nội bộ.',
  };
  fs.writeFileSync(reviewAbs, JSON.stringify(mixedArtifact, null, 2), 'utf8');

  const mixedRes = runCliInProcess(root, ['learn', '--apply', `--review=${reviewRel}`, '--json']);
  assert.equal(mixedRes.status, 0, mixedRes.stderr);
  const mixedReport = JSON.parse(mixedRes.stdout);
  assert.equal(mixedReport.applied.length, 1);
  assert.equal(mixedReport.rejected.length, 1);
  assert.equal(mixedReport.skipped.length, mixedArtifact.candidates.length - 2);

  const knowledgePath = path.join(root, 'test-cases', '_learning', 'knowledge.json');
  const knowledge = JSON.parse(fs.readFileSync(knowledgePath, 'utf8'));
  assert.equal(knowledge.entries.length, 1);
  assert.equal(knowledge.entries[0].fingerprint, mixedArtifact.candidates[0].fingerprint);
  assert.equal(knowledge.processed.length, 2);
  const procApproved = knowledge.processed.find((p) => p.fingerprint === mixedArtifact.candidates[0].fingerprint);
  const procRejected = knowledge.processed.find((p) => p.fingerprint === mixedArtifact.candidates[1].fingerprint);
  assert.equal(procApproved.resolution, 'applied');
  assert.equal(procRejected.resolution, 'rejected');
});

// ============================================================================
// C07: Replay no-op; stale/cap/lock/I/O exit 2, không partial write
// ============================================================================
test('C07: Replay trả về no-op giữ nguyên byte-identical; chặn stale snapshot/source, vượt trần cap 25 và lock contention với exit 2', (t) => {
  const root = createCliRepo(t);
  const reviewRel = 'test-cases/_learning/review.json';

  runCliInProcess(root, ['learn', '--since=HEAD~1', `--output=${reviewRel}`]);
  const reviewAbs = path.join(root, reviewRel);
  const artifact = JSON.parse(fs.readFileSync(reviewAbs, 'utf8'));
  for (const c of artifact.candidates) {
    c.review = {
      status: 'approved',
      by: 'Bob QA',
      at: '2026-10-22T11:00:00Z',
      rationale: 'Duyệt toàn bộ để test Replay.',
    };
  }
  fs.writeFileSync(reviewAbs, JSON.stringify(artifact, null, 2), 'utf8');

  const firstApply = runCliInProcess(root, ['learn', '--apply', `--review=${reviewRel}`, '--json']);
  assert.equal(firstApply.status, 0, firstApply.stderr);
  const knowledgeAbs = path.join(root, 'test-cases', '_learning', 'knowledge.json');
  const bytesAfterFirst = fs.readFileSync(knowledgeAbs, 'utf8');

  const replayApply = runCliInProcess(root, ['learn', '--apply', `--review=${reviewRel}`, '--json']);
  assert.equal(replayApply.status, 0, replayApply.stderr);
  assert.equal(JSON.parse(replayApply.stdout).replayNoOp, true);
  assert.equal(fs.readFileSync(knowledgeAbs, 'utf8'), bytesAfterFirst);

  const reviewStaleRel = 'test-cases/_learning/review-stale.json';
  fs.appendFileSync(
    path.join(root, 'requirements', 'REQ-001-sign-in.md'),
    '| Timeout session | <= 15m | > 15m | đúng 15m và 16m | Hết phiên đăng nhập | TC-001 |\n',
    'utf8',
  );
  const staleOutRes = runCliInProcess(root, ['learn', `--output=${reviewStaleRel}`]);
  assert.equal(staleOutRes.status, 0, staleOutRes.stderr);
  const staleAbs = path.join(root, reviewStaleRel);
  const staleArtifact = JSON.parse(fs.readFileSync(staleAbs, 'utf8'));
  for (const c of staleArtifact.candidates) {
    c.review = {
      status: 'approved',
      by: 'Bob QA',
      at: '2026-10-22T11:30:00Z',
      rationale: 'Duyệt trước khi source bị đổi.',
    };
  }
  fs.writeFileSync(staleAbs, JSON.stringify(staleArtifact, null, 2), 'utf8');

  fs.appendFileSync(
    path.join(root, 'requirements', 'REQ-001-sign-in.md'),
    '| OTP retry | <= 3 | >= 4 | 3 và 4 lần | Khoá OTP | TC-002 |\n',
    'utf8',
  );
  const staleRes = runCliInProcess(root, ['learn', '--apply', `--review=${reviewStaleRel}`, '--json']);
  assert.equal(staleRes.status, 2);
  assert.match(JSON.parse(staleRes.stdout).error, /Stale/i);
  assert.equal(fs.readFileSync(knowledgeAbs, 'utf8'), bytesAfterFirst, 'Stale apply không được sửa knowledge.json');

  const lockAbs = path.join(root, 'test-cases', '_learning', 'knowledge.lock');
  fs.writeFileSync(lockAbs, 'locked-by-another-pid', 'utf8');
  try {
    const lockRes = runCliInProcess(root, ['learn', '--apply', `--review=${reviewStaleRel}`, '--json']);
    assert.equal(lockRes.status, 2);
    assert.match(JSON.parse(lockRes.stdout).error, /knowledge\.lock/i);
    assert.equal(fs.readFileSync(knowledgeAbs, 'utf8'), bytesAfterFirst);
  } finally {
    fs.unlinkSync(lockAbs);
  }

  const reviewCapRel = 'test-cases/_learning/review-cap.json';
  const kData = JSON.parse(bytesAfterFirst);
  kData.entries = [];
  kData.processed = [];
  for (let i = 1; i <= 24; i++) {
    kData.entries.push({
      id: `PDH-${String(i).padStart(3, '0')}`,
      type: 'DH',
      targetCatalog: 'defect',
      title: `Existing heuristic number ${i} for cap test`,
      category: 'Data & BVA',
      trigger: `Trigger condition unique ${i}`,
      failureMode: `Failure mode unique ${i}`,
      actionableCheck: `Actionable check unique ${i}`,
      evidence: `requirements/REQ-001-sign-in.md:${i}`,
      status: 'active',
      appliedAt: '2026-10-22T00:00:00.000Z',
      fingerprint: `fp-cap-${i}`,
      provenance: [
        {
          source: 'git-diff-req-tc',
          file: 'requirements/REQ-001-sign-in.md',
          line: i,
          sourceHash: `sh-${i}`,
          excerpt: `excerpt ${i}`,
        },
      ],
    });
  }
  kData.nextIds.DH = 25;
  kData.nextIds.PA = 1;
  const fullKnowledgeBytes = JSON.stringify(kData, null, 2) + '\n';
  fs.writeFileSync(knowledgeAbs, fullKnowledgeBytes, 'utf8');

  const capOutRes = runCliInProcess(root, ['learn', `--output=${reviewCapRel}`]);
  assert.equal(capOutRes.status, 0, capOutRes.stderr);
  const capAbs = path.join(root, reviewCapRel);
  const capArt = JSON.parse(fs.readFileSync(capAbs, 'utf8'));
  const dhCandidates = capArt.candidates.filter((c) => c.targetCatalog === 'defect');
  assert.ok(dhCandidates.length >= 2, 'Cần tối thiểu 2 DH candidates để thử vượt trần 24 + 2 > 25');
  for (const c of dhCandidates) {
    c.review = {
      status: 'approved',
      by: 'Bob QA',
      at: '2026-10-22T12:00:00Z',
      rationale: 'Thử vượt trần 24 + 2 > 25.',
    };
  }
  fs.writeFileSync(capAbs, JSON.stringify(capArt, null, 2), 'utf8');

  const capRes = runCliInProcess(root, ['learn', '--apply', `--review=${reviewCapRel}`, '--json']);
  assert.equal(capRes.status, 2);
  assert.match(JSON.parse(capRes.stdout).error, /25/);
  assert.equal(fs.readFileSync(knowledgeAbs, 'utf8'), fullKnowledgeBytes, 'Khi vượt cap không được ghi một phần');
});
