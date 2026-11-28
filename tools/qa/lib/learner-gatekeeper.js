'use strict';

const { MAX_EXCERPT_LENGTH } = require('./learner-constants');
const { sha256, redactSensitiveText, canonicalBusinessText } = require('./learner-text');
const { buildProposedDraft } = require('./learner-draft');
const { evaluateNoveltyGate, evaluateImpactAndDistillGates } = require('./learner-gatekeeper-gates');

/**
 * Bộ lọc 4 Cổng (Gatekeeper): Generality, Novelty, Impact, Distillability.
 * Không bao giờ ghi file. Trả về proposed / needsReview / rejected kèm lý do từng cổng.
 */
function evaluateGatekeeper(signals, catalog) {
  const proposed = [];
  const needsReview = [];
  const rejected = [];

  const allExistingEntries = [
    ...(catalog && catalog.shared ? catalog.shared.defects : []),
    ...(catalog && catalog.shared ? catalog.shared.antipatterns : []),
    ...((catalog && catalog.project && catalog.project.entries) || []).filter((e) => e.status === 'active'),
  ];
  const processedList = (catalog && catalog.project && catalog.project.processed) || [];
  const processedByFp = new Map(processedList.map((p) => [p.fingerprint, p]));

  const batchAcceptedByContent = new Map();
  const batchEntriesForDedup = [];

  for (const sig of signals || []) {
    const draft = buildProposedDraft(sig);
    const normEvidence = String(sig.rawExcerpt || sig.addedText || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
    const normBusiness = canonicalBusinessText(draft);

    const fingerprint = sha256(`${sig.source}|${normEvidence}|${normBusiness}`);
    const candidateId = `CAND-${fingerprint.slice(0, 12)}`;

    const provenanceItem = {
      source: sig.source,
      file: sig.file || null,
      line: sig.line || null,
      decisionId: sig.decisionId || null,
      sourceHash: sig.sourceHash || sha256(normEvidence),
      excerpt: redactSensitiveText(sig.rawExcerpt || '').slice(0, MAX_EXCERPT_LENGTH),
    };

    const gates = {
      generality: { status: 'pass', reasonCode: 'reusable-pattern', reason: 'Có ngữ cảnh kiểm thử có thể tái sử dụng.' },
      novelty: { status: 'pass', reasonCode: 'novel-signal', reason: 'Chưa trùng với catalog hoặc lịch sử xử lý.' },
      impact: { status: 'pass', reasonCode: 'risk-evidence-present', reason: 'Có bằng chứng rủi ro kiểm thử.' },
      distillability: {
        status: 'pass',
        reasonCode: 'schema-valid',
        reason: 'Đủ trường dữ liệu chuẩn và đã redact thông tin nhạy cảm.',
      },
    };

    if (sig.isNoise) {
      gates.generality = {
        status: 'fail',
        reasonCode: sig.noiseReason || 'trivial-noise',
        reason: `Thay đổi cục bộ (${sig.noiseReason || 'comment/format/config'}), không có tính tổng quát để học.`,
      };
    }

    if (gates.generality.status !== 'fail') {
      const noveltyOverride = evaluateNoveltyGate({
        sig,
        draft,
        fingerprint,
        normBusiness,
        provenanceItem,
        processedByFp,
        batchAcceptedByContent,
        allExistingEntries,
        batchEntriesForDedup,
      });
      if (noveltyOverride) gates.novelty = noveltyOverride;
      evaluateImpactAndDistillGates(sig, gates);
    }

    const gateStatuses = [
      gates.generality.status,
      gates.novelty.status,
      gates.impact.status,
      gates.distillability.status,
    ];

    let classification = 'proposed';
    if (gateStatuses.includes('fail')) classification = 'rejected';
    else if (gateStatuses.includes('unknown')) classification = 'needsReview';

    const candidateRecord = {
      candidateId,
      fingerprint,
      sourceHash: provenanceItem.sourceHash,
      status: classification,
      targetCatalog: draft.targetCatalog,
      type: draft.type,
      title: draft.title,
      category: draft.category,
      trigger: draft.trigger,
      failureMode: draft.failureMode,
      actionableCheck: draft.actionableCheck,
      evidence: provenanceItem.excerpt,
      provenance: [provenanceItem],
      gates,
      review: { status: 'pending', by: '', at: '', rationale: '' },
    };

    if (classification === 'rejected') {
      const failedEntry = Object.entries(gates).find(([, g]) => g.status === 'fail');
      rejected.push({
        ...candidateRecord,
        failedGate: failedEntry ? failedEntry[0] : 'unknown',
        reasonCode: failedEntry ? failedEntry[1].reasonCode : 'rejected',
        reason: failedEntry ? failedEntry[1].reason : 'Không vượt qua bộ lọc 4 cổng.',
      });
    } else if (classification === 'needsReview') {
      batchAcceptedByContent.set(normBusiness, candidateRecord);
      batchEntriesForDedup.push(candidateRecord);
      needsReview.push(candidateRecord);
    } else {
      batchAcceptedByContent.set(normBusiness, candidateRecord);
      batchEntriesForDedup.push(candidateRecord);
      proposed.push(candidateRecord);
    }
  }

  const sortCandidates = (arr) =>
    arr.sort((a, b) => {
      const pA = a.provenance[0] || {};
      const pB = b.provenance[0] || {};
      return (
        String(pA.source || '').localeCompare(String(pB.source || '')) ||
        String(pA.file || '').localeCompare(String(pB.file || '')) ||
        (pA.line || 0) - (pB.line || 0) ||
        String(a.fingerprint || '').localeCompare(String(b.fingerprint || ''))
      );
    });

  return {
    proposed: sortCandidates(proposed),
    needsReview: sortCandidates(needsReview),
    rejected: sortCandidates(rejected),
  };
}

module.exports = { evaluateGatekeeper };
