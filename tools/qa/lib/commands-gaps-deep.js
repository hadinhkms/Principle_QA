'use strict';

function checkRequirementDeepCoverage(req, reqActiveTests, deepSeverity, findings) {
  if (req.uiCoverage && req.uiCoverage.status === 'Required') {
    const hasUiHelperOrTag = reqActiveTests.some((t) => {
      const tags = t.tags || [];
      const matchers = (t.assertionProfile && t.assertionProfile.matchers) || [];
      return (
        tags.includes('@visual') ||
        tags.includes('@ui') ||
        matchers.some((m) =>
          /^helper:expect(?:NoHorizontalScroll|NoHorizontalOverflow|NoTextOverflow|PairwiseNoOverlap|NoOverlap|ContainedIn|ContainedWithin|NotOccluded|InteractiveA11y|ResponsiveIntegrity)$/.test(
            m,
          ),
        )
      );
    });
    if (!hasUiHelperOrTag) {
      findings.push({
        severity: deepSeverity,
        kind: 'missing-ui-coverage',
        where: req.file,
        message: `${req.id} khai UI coverage = Required nhưng chưa có test nào gắn @visual/@ui hoặc gọi helper kiểm tra bố cục (support/ui-checks).`,
        action:
          'Bổ sung kịch bản kiểm thử UI/UX với helper từ support/ui-checks hoặc khai Exempt (reason: ...) nếu không áp dụng.',
      });
    }
  }

  const isPublicOrCustomer = req.pageExposure === 'Public' || req.pageExposure === 'Customer';
  const xssStatus = req.xssApplicability ? req.xssApplicability.status : null;
  const xssReason = req.xssApplicability ? req.xssApplicability.reason : null;
  const xssExemptWithoutReason =
    (xssStatus === 'Exempt' || xssStatus === 'Not applicable') && !xssReason;

  if (xssExemptWithoutReason) {
    findings.push({
      severity: deepSeverity,
      kind: 'missing-xss-coverage',
      where: req.file,
      message: `${req.id} khai XSS applicability = ${xssStatus} nhưng thiếu lý do (reason: ...).`,
      action:
        'Bổ sung lý do tường minh theo mẫu Exempt (reason: ...) hoặc viết kịch bản @security gọi expectSafeXssRender.',
    });
  } else if (xssStatus === 'Applicable' || (isPublicOrCustomer && !xssStatus)) {
    const hasXssGuard = reqActiveTests.some((t) => {
      const matchers = (t.assertionProfile && t.assertionProfile.matchers) || [];
      return matchers.includes('helper:expectSafeXssRender');
    });
    if (!hasXssGuard) {
      const reasonLabel =
        xssStatus === 'Applicable'
          ? 'khai XSS applicability = Applicable'
          : `có Page exposure = ${req.pageExposure}`;
      findings.push({
        severity: deepSeverity,
        kind: 'missing-xss-coverage',
        where: req.file,
        message: `${req.id} ${reasonLabel} nhưng chưa có test nào gọi expectSafeXssRender.`,
        action:
          'Bổ sung kịch bản @security gọi expectSafeXssRender từ support/deep-guards hoặc khai Exempt (reason: ...) nếu không áp dụng.',
      });
    }
  }
}

module.exports = { checkRequirementDeepCoverage };
