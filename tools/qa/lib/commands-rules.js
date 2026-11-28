'use strict';

/**
 * Thang mức độ nghiêm trọng, khai MỘT lần cho cả bộ công cụ.
 */
const SEVERITY_RANK = { blocker: 3, major: 2, minor: 1 };

const CAPABILITY_GUARD_RULES = [
  {
    capability: 'persistence',
    kind: 'missing-persistence-guard',
    satisfies: (matchers) => matchers.includes('helper:expectStatePersistence'),
    messageLabel: 'bền vững trạng thái (persistence)',
    helperHint: 'expectStatePersistence từ support/deep-guards',
    action:
      'Sử dụng expectStatePersistence từ support/deep-guards để chứng minh trạng thái không mất sau page.reload().',
  },
  {
    capability: 'resilience',
    kind: 'missing-resilience-guard',
    satisfies: (matchers) => matchers.includes('helper:expectNetworkFaultRecovery'),
    messageLabel: 'chịu lỗi mạng (resilience)',
    helperHint: 'expectNetworkFaultRecovery từ support/deep-guards',
    action:
      'Sử dụng expectNetworkFaultRecovery từ support/deep-guards để kiểm chứng form bảo toàn dữ liệu và khôi phục sau lỗi 5xx/rớt mạng.',
  },
  {
    capability: 'concurrency',
    kind: 'missing-concurrency-guard',
    satisfies: (matchers) => matchers.includes('helper:expectMultiTabConcurrency'),
    messageLabel: 'đồng thời đa tab (concurrency)',
    helperHint: 'expectMultiTabConcurrency từ support/deep-guards',
    action:
      'Sử dụng expectMultiTabConcurrency từ support/deep-guards để kiểm chứng chống ghi đè hoặc cách ly trạng thái giữa 2 tab.',
  },
  {
    capability: 'boundary',
    kind: 'missing-boundary-guard',
    satisfies: (matchers) =>
      matchers.includes('helper:expectBoundaryRejected') ||
      matchers.includes('helper:expectMaxLengthEnforced'),
    messageLabel: 'kiểm thử biên (boundary)',
    helperHint: 'expectBoundaryRejected hoặc expectMaxLengthEnforced',
    action:
      'Sử dụng expectBoundaryRejected (support/deep-guards) hoặc expectMaxLengthEnforced (support/ui-checks) để kiểm chứng từ chối dữ liệu biên.',
  },
  {
    capability: 'xss',
    kind: 'missing-xss-guard',
    satisfies: (matchers) => matchers.includes('helper:expectSafeXssRender'),
    messageLabel: 'chống thực thi XSS (xss)',
    helperHint: 'expectSafeXssRender từ support/deep-guards',
    action:
      'Sử dụng expectSafeXssRender từ support/deep-guards với XSS_PAYLOADS để kiểm chứng escape an toàn trên vùng hiển thị.',
  },
  {
    capability: 'ui-geometry',
    kind: 'missing-ui-geometry-guard',
    satisfies: (matchers) =>
      matchers.some((m) =>
        /^helper:expect(?:NoHorizontalScroll|NoHorizontalOverflow|NoTextOverflow|PairwiseNoOverlap|NoOverlap|ContainedIn|ContainedWithin|NotOccluded)$/.test(
          m,
        ),
      ),
    messageLabel: 'hình học giao diện (ui-geometry)',
    helperHint: 'expectNoHorizontalScroll / expectNoTextOverflow / expectNotOccluded từ support/ui-checks',
    action:
      'Sử dụng các helper kiểm tra hình học từ support/ui-checks (expectNoHorizontalScroll, expectNoTextOverflow, expectNotOccluded...).',
  },
  {
    capability: 'a11y',
    kind: 'missing-a11y-guard',
    satisfies: (matchers) => matchers.includes('helper:expectInteractiveA11y'),
    messageLabel: 'khả năng tiếp cận tương tác (a11y)',
    helperHint: 'expectInteractiveA11y từ support/ui-checks',
    action:
      'Sử dụng expectInteractiveA11y từ support/ui-checks để kiểm chứng tên tiếp cận và vai trò tương tác.',
  },
  {
    capability: 'responsive',
    kind: 'missing-responsive-guard',
    satisfies: (matchers) => matchers.includes('helper:expectResponsiveIntegrity'),
    messageLabel: 'tương thích đa khung nhìn (responsive)',
    helperHint: 'expectResponsiveIntegrity từ support/ui-checks',
    action:
      'Sử dụng expectResponsiveIntegrity từ support/ui-checks để kiểm chứng bố cục nguyên vẹn qua Desktop, Tablet và Mobile.',
  },
  {
    capability: 'api-security',
    kind: 'missing-api-security-guard',
    satisfies: (matchers) =>
      matchers.includes('helper:expectBolaForbidden') ||
      matchers.includes('helper:expectMassAssignmentIgnored'),
    messageLabel: 'bảo mật API chuyên sâu (api-security)',
    helperHint: 'expectBolaForbidden hoặc expectMassAssignmentIgnored từ support/api-guards',
    action:
      'Sử dụng expectBolaForbidden hoặc expectMassAssignmentIgnored từ support/api-guards để kiểm chứng chống BOLA/IDOR và Mass Assignment.',
  },
  {
    capability: 'api-contract',
    kind: 'missing-api-contract-guard',
    satisfies: (matchers) => matchers.includes('helper:expectApiSchemaContract'),
    messageLabel: 'hợp đồng schema API (api-contract)',
    helperHint: 'expectApiSchemaContract từ support/api-guards',
    action:
      'Sử dụng expectApiSchemaContract từ support/api-guards để kiểm chứng kiểu dữ liệu bắt buộc và các trường cấm lộ.',
  },
  {
    capability: 'tracking',
    kind: 'missing-tracking-guard',
    satisfies: (matchers) =>
      matchers.includes('helper:expectMixpanelEvent') ||
      matchers.includes('helper:expectNoMixpanelEvent'),
    messageLabel: 'tracking analytics (tracking)',
    helperHint: 'expectMixpanelEvent / expectNoMixpanelEvent từ support/mixpanel-capture',
    action:
      'Sử dụng startMixpanelCapture + expectMixpanelEvent (hoặc expectNoMixpanelEvent cho case không được bắn) từ support/mixpanel-capture để kiểm chứng event và property bắt buộc.',
  },
];

/** Đường dẫn hiển thị của một test, đã được sources.js tính sẵn từ gốc repo. */
function specPath(options, t) {
  return `${t.path || t.file}:${t.line}`;
}

function emptySpecFinding(testCases, automated, options) {
  if (!automated.emptyResult || automated.error) return null;
  if (testCases.links.length === 0) return null;
  return {
    severity: 'blocker',
    kind: 'doc-duoc-0-spec',
    where: (options && options.projectDir) || 'playwright',
    message: automated.emptyMessage,
    action: 'Sửa projectDir/project trong qa.config.json, hoặc chạy --project-dir=<đường dẫn>.',
  };
}

/** Sinh danh sách case tối thiểu mà một dòng rule đòi hỏi (EP + BVA). */
function expectedCasesFromRule(rule) {
  const wanted = [];
  if (rule.valid && rule.valid !== '-') wanted.push(`${rule.field}: lớp hợp lệ`);
  if (rule.invalid && rule.invalid !== '-') wanted.push(`${rule.field}: lớp không hợp lệ`);
  if (rule.boundary && rule.boundary !== '-') wanted.push(`${rule.field}: giá trị biên (${rule.boundary})`);
  return wanted;
}

module.exports = {
  SEVERITY_RANK,
  CAPABILITY_GUARD_RULES,
  specPath,
  emptySpecFinding,
  expectedCasesFromRule,
};
