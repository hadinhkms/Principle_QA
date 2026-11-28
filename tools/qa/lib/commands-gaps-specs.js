'use strict';

const { CAPABILITY_GUARD_RULES, specPath, emptySpecFinding } = require('./commands-rules');
const { collect } = require('./commands-collect');
const { checkIdAndLinkGaps, checkTestCaseLinksGaps } = require('./commands-gaps-ids');
const { checkRequirementsGaps } = require('./commands-gaps-req');

function checkSpecQualityGaps({ realTests, detailsByTc, deepSeverity, options, findings }) {
  for (const t of realTests) {
    const profileKind = t.assertionProfile && t.assertionProfile.kind;
    const isWip = Boolean(t.tags && t.tags.includes('@wip'));
    if (t.assertionCount === 0 && profileKind !== 'unknown') {
      findings.push({
        severity: 'major',
        kind: 'spec-thieu-assertion',
        where: specPath(options, t),
        message: `${t.tcId || t.title} không chứa bất kỳ lệnh assert/expect nào (assertionCount = 0).`,
        action: 'Bổ sung assertion expect(...) để kiểm chứng kết quả mong đợi, tránh test rỗng.',
      });
    }
    const isNavOnly = profileKind
      ? profileKind === 'navigation-only'
      : Boolean(t.onlyNavigationAssert);
    if (isNavOnly && !t.isSkipped && !isWip) {
      const matchersList =
        t.assertionProfile &&
        Array.isArray(t.assertionProfile.matchers) &&
        t.assertionProfile.matchers.length > 0
          ? t.assertionProfile.matchers.join(', ')
          : 'toHaveURL/toHaveTitle';
      findings.push({
        severity: 'minor',
        kind: 'spec-chi-assert-url',
        where: specPath(options, t),
        message: `${t.tcId || t.title} chỉ assert điều hướng trên page (${matchersList}) mà chưa kiểm chứng trạng thái UI/dữ liệu nghiệp vụ.`,
        action:
          'Đối chiếu Expected Result của test case; bổ sung assertion đúng kết quả nghiệp vụ nếu TC yêu cầu (không thêm đại một toBeVisible bất kỳ chỉ để tắt cảnh báo).',
      });
    }
    const isWeakExistenceOnly = Boolean(
      (t.assertionProfile && t.assertionProfile.weakExistenceOnly) || t.weakExistenceOnly,
    );
    if (isWeakExistenceOnly && !t.isSkipped && !isWip) {
      const matchersList =
        t.assertionProfile &&
        Array.isArray(t.assertionProfile.matchers) &&
        t.assertionProfile.matchers.length > 0
          ? t.assertionProfile.matchers.join(', ')
          : 'toBeDefined/toBeTruthy';
      findings.push({
        severity: deepSeverity,
        kind: 'weak-existence-assertion',
        where: specPath(options, t),
        message: `${t.tcId || t.title} chỉ dùng assertion kiểm tra tồn tại yếu (${matchersList}) mà chưa đối chiếu giá trị hoặc trạng thái cụ thể.`,
        action:
          'Thay toBeDefined()/toBeTruthy() bằng assertion kiểm tra giá trị/trạng thái cụ thể (toBe, toEqual, toHaveText, toBeVisible, hoặc deep helper).',
      });
    }
    const tcDetail = t.tcId ? detailsByTc.get(t.tcId) : null;
    const tcCapabilities =
      tcDetail && Array.isArray(tcDetail.capabilities) ? tcDetail.capabilities : [];
    const matchers = (t.assertionProfile && t.assertionProfile.matchers) || [];
    const requiresIdempotency = Boolean(
      t.requiresIdempotencyGuard ||
        (t.tags && t.tags.includes('@idempotency')) ||
        tcCapabilities.includes('idempotency'),
    );
    if (requiresIdempotency && !t.isSkipped && !isWip) {
      if (
        !matchers.includes('helper:expectIdempotentSubmit') &&
        !matchers.includes('helper:expectIdempotentApiMutation')
      ) {
        findings.push({
          severity: deepSeverity,
          kind: 'missing-idempotency-guard',
          where: specPath(options, t),
          message: `${t.tcId || t.title} yêu cầu kiểm chứng chống gửi trùng (idempotency) nhưng chưa sử dụng helper expectIdempotentSubmit hoặc expectIdempotentApiMutation.`,
          action:
            'Sử dụng expectIdempotentSubmit (support/deep-guards) hoặc expectIdempotentApiMutation (support/api-guards) để kiểm chứng chống gửi trùng.',
        });
      }
    }
    if (!t.isSkipped && !isWip && tcCapabilities.length > 0) {
      for (const rule of CAPABILITY_GUARD_RULES) {
        if (tcCapabilities.includes(rule.capability) && !rule.satisfies(matchers, t)) {
          findings.push({
            severity: deepSeverity,
            kind: rule.kind,
            where: specPath(options, t),
            message: `${t.tcId || t.title} yêu cầu kiểm chứng ${rule.messageLabel} nhưng chưa sử dụng helper ${rule.helperHint}.`,
            action: rule.action,
          });
        }
      }
    }
    if (t.isSkipped && !isWip) {
      findings.push({
        severity: 'major',
        kind: 'test-bi-skip-am-tham',
        where: specPath(options, t),
        message: `${t.tcId || t.title} đang bị test.skip hoặc test.fixme mà không gắn tag @wip để cách ly.`,
        action: 'Gắn tag @wip hoặc phục hồi lại test nếu đã sẵn sàng.',
      });
    }
    if (t.missingAwaits && t.missingAwaits.length > 0) {
      for (const ma of t.missingAwaits) {
        findings.push({
          severity: 'major',
          kind: 'assertion-thieu-await',
          where: `${t.path || t.file}:${ma.line}`,
          message: `${t.tcId || t.title} gọi matcher bất đồng bộ của Playwright mà thiếu "await": "${ma.text}". Test có nguy cơ pass giả hoặc flaky.`,
          action: 'Thêm await trước expect(...).',
        });
      }
    }
  }
}

function gaps(root, options) {
  const { requirements, testCases, automated, realTests } = collect(root, options);
  const automatedTcIds = new Set(realTests.map((t) => t.tcId).filter(Boolean));
  const wipTcIds = new Set(
    realTests.filter((t) => t.tags && t.tags.includes('@wip')).map((t) => t.tcId).filter(Boolean),
  );

  const linksByAc = new Map();
  for (const link of testCases.links) {
    const k = `${link.reqId}/${link.acId}`;
    if (!linksByAc.has(k)) linksByAc.set(k, []);
    linksByAc.get(k).push(link);
  }
  const detailsByTc = new Map((testCases.details || []).map((d) => [d.tcId, d]));
  const activeTestsByReq = new Map();
  for (const t of realTests) {
    const isWip = Boolean(t.tags && t.tags.includes('@wip'));
    if (t.isSkipped || isWip || !t.reqId) continue;
    if (!activeTestsByReq.has(t.reqId)) activeTestsByReq.set(t.reqId, []);
    activeTestsByReq.get(t.reqId).push(t);
  }
  const deepSeverity = options && options.checkDeepCoverage ? 'major' : 'minor';
  const findings = [];

  checkIdAndLinkGaps({ root, requirements, testCases, automated, automatedTcIds, options, findings });
  checkRequirementsGaps({
    requirements,
    testCases,
    automatedTcIds,
    wipTcIds,
    linksByAc,
    activeTestsByReq,
    deepSeverity,
    options,
    findings,
  });
  checkTestCaseLinksGaps({ root, testCases, automated, automatedTcIds, options, findings });
  checkSpecQualityGaps({ realTests, detailsByTc, deepSeverity, options, findings });

  const empty = emptySpecFinding(testCases, automated, options);
  if (empty) findings.push(empty);

  if (automated.error) {
    findings.push({
      severity: 'blocker',
      kind: 'khong-doc-duoc-playwright',
      where: (options && options.projectDir) || 'playwright',
      message: automated.error,
      action: `Chạy npm install trong ${(options && options.projectDir) || 'playwright'} rồi thử lại.`,
    });
  }
  return findings;
}

module.exports = { gaps };
