'use strict';

function renderTestCaseTemplate({ reqId, slug, title, specRelPath }) {
  const cleanTitle = title || `Feature ${reqId}`;
  const cleanSlug = slug || 'feature';
  const cleanSpec = specRelPath || `playwright/tests/auth/${cleanSlug}.spec.ts`;

  return `# Test Cases: ${reqId} ${cleanTitle}

Requirement: \`requirements/${reqId}-${cleanSlug}.md\` (v1.0)

## Traceability

| Requirement | Acceptance criterion | Test case | Automation | Spec | Priority |
|---|---|---|---|---|---|
| ${reqId} | AC-001 | TC-001 | Candidate | \`${cleanSpec}\` | P0 |
| ${reqId} | AC-002 | TC-002 | Candidate | \`${cleanSpec}\` | P1 |
| ${reqId} | AC-003 | TC-003 | Candidate | \`${cleanSpec}\` | P1 |
| ${reqId} | AC-004 | TC-004 | Candidate | \`${cleanSpec}\` | P1 |
| ${reqId} | AC-005 | TC-005 | Candidate | \`${cleanSpec}\` | P2 |
| ${reqId} | AC-006 | TC-006 | Candidate | \`${cleanSpec}\` | P1 |

> Lưu ý: Cập nhật Priority thật (P0/P1) và chuyển Automation thành Yes khi hoàn thiện test.

## Case không automation

| Test case | Lý do | Cách bù đắp |
|---|---|---|

## Test cases

### TC-001: Kiểm chứng luồng chính và bền vững trạng thái sau reload cho ${cleanTitle}

- **Type**: Functional | **Priority**: P0 | **Technique**: State Transition
- **Automation**: Candidate | **Tags**: \`@wip @p0 @smoke\`
- **Capabilities**: persistence
- **Preconditions**: Người dùng hợp lệ và môi trường sẵn sàng

| Step | Action | Expected result |
|---|---|---|
| 1 | Điền dữ liệu hợp lệ và thực hiện thao tác chính | Hệ thống cập nhật thành công |
| 2 | Gọi \`expectStatePersistence\` tải lại trang | Trạng thái vẫn được bảo toàn sau reload |

### TC-002: Kiểm chứng từ chối giá trị biên và dữ liệu không hợp lệ cho ${cleanTitle}

- **Type**: Negative & Boundary | **Priority**: P1 | **Technique**: Boundary Value Analysis
- **Automation**: Candidate | **Tags**: \`@wip @p1\`
- **Capabilities**: boundary
- **Preconditions**: Màn hình nhập liệu sẵn sàng

| Step | Action | Expected result |
|---|---|---|
| 1 | Thử từng giá trị biên qua \`expectBoundaryRejected\` | Hiển thị lỗi và không gửi request thành công |

### TC-003: Kiểm chứng chống gửi trùng khi nhấn liên tiếp cho ${cleanTitle}

- **Type**: Concurrency & Idempotency | **Priority**: P1 | **Technique**: Race Condition Probe
- **Automation**: Candidate | **Tags**: \`@wip @p1\`
- **Capabilities**: idempotency
- **Preconditions**: Biểu mẫu đã điền dữ liệu hợp lệ

| Step | Action | Expected result |
|---|---|---|
| 1 | Kích hoạt \`expectIdempotentSubmit\` trên nút gửi | Tối đa 1 mutation request được gửi đi |

### TC-004: Kiểm chứng hình học giao diện và khả năng tiếp cận cho ${cleanTitle}

- **Type**: UI/UX & Accessibility | **Priority**: P1 | **Technique**: DOM Geometry & A11y Audit
- **Automation**: Candidate | **Tags**: \`@wip @p1\`
- **Capabilities**: ui-geometry, a11y
- **Preconditions**: Màn hình đã render ổn định

| Step | Action | Expected result |
|---|---|---|
| 1 | Chạy \`expectNoHorizontalScroll\`, \`expectNoTextOverflow\`, \`expectNotOccluded\`, \`expectInteractiveA11y\` | Không lỗi tràn ngang, cắt chữ, che khuất hoặc thiếu tên tiếp cận |

### TC-005: Kiểm chứng hiển thị đa kích thước màn hình cho ${cleanTitle}

- **Type**: Responsive UI | **Priority**: P2 | **Technique**: Multi-Viewport Matrix
- **Automation**: Candidate | **Tags**: \`@wip @p2\`
- **Capabilities**: responsive
- **Preconditions**: Màn hình đã render ổn định

| Step | Action | Expected result |
|---|---|---|
| 1 | Chạy \`expectResponsiveIntegrity\` qua Desktop/Tablet/Mobile | Các phần tử bắt buộc hiển thị nguyên vẹn |

### TC-006: Kiểm chứng chống thực thi XSS trên vùng hiển thị cho ${cleanTitle}

- **Type**: Security | **Priority**: P1 | **Technique**: Fault Injection (XSS)
- **Automation**: Candidate | **Tags**: \`@wip @p1\`
- **Capabilities**: xss
- **Preconditions**: Có trường nhập liệu phản chiếu lên giao diện

| Step | Action | Expected result |
|---|---|---|
| 1 | Chạy \`expectSafeXssRender\` với \`XSS_PAYLOADS\` | Không phát sinh dialog hay phần tử HTML độc hại |
`;
}

module.exports = { renderTestCaseTemplate };
