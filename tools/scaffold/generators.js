'use strict';

const { generateSpecContent } = require('./generators-spec');

function generateRequirementContent({ reqId, title, slug, acCount, isInferred = false, acList = null }) {
  const acBlocks = [];
  const ruleRows = [];
  const evidenceRows = [];

  const items = acList || Array.from({ length: acCount }, (_, i) => ({
    acId: `AC-${String(i + 1).padStart(3, '0')}`,
    num: i + 1,
  }));

  items.forEach((item, idx) => {
    const acId = item.acId;
    const num = item.num || (idx + 1);
    const tcNum = String(num).padStart(3, '0');

    if (isInferred) {
      acBlocks.push(
        `### ${acId}: Tiêu chí chấp nhận ${num} của ${title}\n\n` +
        `**Given** tiền điều kiện hệ thống ban đầu (suy luận từ spec)\n` +
        `**When** người dùng thực hiện thao tác kiểm thử\n` +
        `**Then** hệ thống xử lý chính xác và trả về kết quả mong đợi\n`
      );
      evidenceRows.push(`| Tiêu chí ${acId} của ${title} | Suy luận từ automation spec | Low | Needs confirmation |`);
    } else {
      acBlocks.push(
        `### ${acId}: Tiêu chí chấp nhận ${num} của ${title}\n\n` +
        `**Given** tiền điều kiện hệ thống ban đầu\n` +
        `**When** người dùng thực hiện thao tác kiểm thử\n` +
        `**Then** hệ thống xử lý chính xác và trả về kết quả mong đợi\n`
      );
    }
    ruleRows.push(`| Rule ${num} | Giá trị hợp lệ | Giá trị không hợp lệ | Biên | Xử lý đúng | TC-${tcNum} |`);
  });

  const sourceDesc = isInferred ? 'Inferred from automation' : 'Product requirement';
  const defaultEvidence = `| Quy tắc chính của ${title} | Tài liệu phân tích nghiệp vụ | High | Confirmed |`;

  return `---
id: ${reqId}
title: ${title}
status: Draft
version: 1.0
risk: Medium
owner: QA Team
slug: ${slug}
test_cases: test-cases/${reqId}-${slug}.md
---

# ${reqId}: ${title}

- Status: Draft
- Owner: QA Team
- Version: 1.0
- Risk: Medium
- Related pages/modules: \`/${slug}\`
- Source: ${sourceDesc}
- **Page exposure**: Authenticated
- **UI coverage**: Required
- **XSS applicability**: Applicable

## Business goal

Mô tả mục tiêu nghiệp vụ của tính năng ${title}.

## Coverage notes

| Aspect | Status | Notes |
|---|---|---|
| UI/UX Geometry | Required | \`expectNoHorizontalScroll\`, \`expectNoTextOverflow\`, \`expectNotOccluded\`, \`expectInteractiveA11y\`, \`expectResponsiveIntegrity\` |
| XSS Security | Applicable | \`expectSafeXssRender\` với \`XSS_PAYLOADS\` trên sink hiển thị |
| Idempotency | Required | \`expectIdempotentSubmit\` chống gửi trùng khi thao tác liên tiếp |
| State Persistence | Required | \`expectStatePersistence\` kiểm chứng trạng thái bền vững sau \`page.reload()\` |

## Acceptance criteria

${acBlocks.join('\n')}
## Rules and validation

| Field/rule | Valid | Invalid | Boundary | Expected | Test cases |
|---|---|---|---|---|---|
${ruleRows.join('\n')}

## Evidence and confidence

| Statement/rule | Evidence | Confidence | Status |
|---|---|---|---|
${isInferred ? evidenceRows.join('\n') : defaultEvidence}

## Change log

| Version | Date | Change | Impacted AC/TC | Regression needed |
|---|---|---|---|---|
| 1.0 | ${new Date().toISOString().slice(0, 10)} | Khởi tạo tài liệu từ scaffold | - | - |
`;
}

function generateTestCaseContent({ reqId, title, slug, acCount, specRelPath, links = null }) {
  const traceRows = [];
  const tcBlocks = [];

  if (links && links.length > 0) {
    links.forEach((link) => {
      traceRows.push(`| ${reqId} | ${link.acId} | ${link.tcId} | Candidate | \`${specRelPath}\` | P2 |`);
      tcBlocks.push(
        `### ${link.tcId}: Kiểm thử ${link.acId} cho ${title}\n\n` +
        `- Type: Functional | Priority: P2 | Technique: Equivalence Partitioning\n` +
        `- Automation: Candidate | Tags: \`@wip @p2\`\n` +
        `- Preconditions: Môi trường sẵn sàng\n\n` +
        `| Step | Action | Expected result |\n` +
        `|---|---|---|\n` +
        `| 1 | Truy cập màn hình tính năng | Trang hiển thị đầy đủ |\n` +
        `| 2 | Thực hiện thao tác: ${link.title || 'kiểm thử'} | Phản hồi đúng theo ${link.acId} |\n`
      );
    });
  } else {
    for (let i = 1; i <= acCount; i++) {
      const acNum = String(i).padStart(3, '0');
      const tcNum = String(i).padStart(3, '0');
      traceRows.push(`| ${reqId} | AC-${acNum} | TC-${tcNum} | Candidate | \`${specRelPath}\` | P2 |`);

      tcBlocks.push(
        `### TC-${tcNum}: Kiểm thử AC-${acNum} cho ${title}\n\n` +
        `- Type: Functional | Priority: P2 | Technique: Equivalence Partitioning\n` +
        `- Automation: Candidate | Tags: \`@wip @p2\`\n` +
        `- Preconditions: Môi trường sẵn sàng\n\n` +
        `| Step | Action | Expected result |\n` +
        `|---|---|---|\n` +
        `| 1 | Truy cập màn hình tính năng | Trang hiển thị đầy đủ |\n` +
        `| 2 | Thực hiện thao tác kiểm thử | Phản hồi đúng theo AC-${acNum} |\n`
      );
    }
  }

  return `# Test Cases: ${reqId} ${title}

Requirement: \`requirements/${reqId}-${slug}.md\` (v1.0)

## Traceability

| Requirement | Acceptance criterion | Test case | Automation | Spec | Priority |
|---|---|---|---|---|---|
${traceRows.join('\n')}

> Lưu ý: Cập nhật Priority thật (P0/P1) và chuyển Automation thành Yes khi hoàn thiện test.

## Case không automation

| Test case | Lý do | Cách bù đắp |
|---|---|---|

## Test cases

${tcBlocks.join('\n')}
`;
}

module.exports = {
  generateRequirementContent,
  generateTestCaseContent,
  generateSpecContent,
};
