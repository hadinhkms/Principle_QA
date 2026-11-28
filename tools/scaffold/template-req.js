'use strict';

function renderRequirementTemplate({
  reqId,
  slug,
  title,
  pageExposure = 'Authenticated',
  uiCoverage = 'Required',
  xssApplicability = 'Applicable',
}) {
  const cleanTitle = title || `Feature ${reqId}`;
  const cleanSlug = slug || 'feature';
  const today = new Date().toISOString().slice(0, 10);

  return `---
id: ${reqId}
title: ${cleanTitle}
status: Draft
version: 1.0
risk: High
owner: QA Team
slug: ${cleanSlug}
test_cases: test-cases/${reqId}-${cleanSlug}.md
---

# ${reqId}: ${cleanTitle}

- **Status**: Draft
- **Owner**: QA Team
- **Version**: 1.0
- **Risk**: High
- **Related pages/modules**: \`/${cleanSlug}\`
- **Source**: Product requirement
- **Page exposure**: ${pageExposure}
- **UI coverage**: ${uiCoverage}
- **XSS applicability**: ${xssApplicability}

## Business goal

Đảm bảo tính năng ${cleanTitle} hoạt động chính xác về mặt nghiệp vụ, bền vững trạng thái sau khi tải lại trang, an toàn trước thao tác lặp/race condition, hiển thị nguyên vẹn trên đa kích thước màn hình và miễn nhiễm với các payload XSS/Injection.

## Coverage notes

| Aspect | Status | Notes |
|---|---|---|
| UI/UX Geometry | ${uiCoverage} | \`expectNoHorizontalScroll\`, \`expectNoTextOverflow\`, \`expectNotOccluded\`, \`expectInteractiveA11y\`, \`expectResponsiveIntegrity\` |
| XSS Security | ${xssApplicability} | \`expectSafeXssRender\` với \`XSS_PAYLOADS\` trên sink hiển thị |
| Idempotency | Required | \`expectIdempotentSubmit\` khóa nút hoặc chặn nhân bản mutation khi double-click |
| State Persistence | Required | \`expectStatePersistence\` kiểm chứng dữ liệu bền vững sau \`page.reload()\` |

## Acceptance criteria

### AC-001: Luồng thành công và bền vững trạng thái (Happy Path & State Persistence)

**Given** người dùng hợp lệ đang ở màn hình \`/${cleanSlug}\`
**When** thực hiện thao tác nghiệp vụ chính với dữ liệu chuẩn và tải lại trang (\`reload\`)
**Then** hệ thống cập nhật trạng thái thành công và giữ nguyên dữ liệu sau khi reload

### AC-002: Từ chối dữ liệu biên và định dạng không hợp lệ (Negative & Boundary Validation)

**Given** người dùng đang nhập liệu tại màn hình \`/${cleanSlug}\`
**When** gửi các giá trị biên hoặc sai định dạng (rỗng, quá dài, khoảng trắng, Unicode tràn)
**Then** hệ thống hiển thị thông báo lỗi rõ ràng và không phát sinh mutation request thành công

### AC-003: Chống gửi trùng khi thao tác liên tiếp (Idempotency & Race Condition Guard)

**Given** người dùng đã điền dữ liệu hợp lệ tại màn hình \`/${cleanSlug}\`
**When** nhấn liên tiếp vào nút hành động chính (double-submit / rapid click)
**Then** hệ thống chỉ phát sinh tối đa 1 mutation request và không tạo bản ghi trùng lặp

### AC-004: Toàn vẹn bố cục hình học và khả năng tiếp cận (UI Geometry & Interactive A11y)

**Given** màn hình \`/${cleanSlug}\` đã hiển thị đầy đủ
**When** kiểm tra hình học phần tử chính và cây Accessibility của các điều khiển tương tác
**Then** không có thanh cuộn ngang, không tràn/cắt chữ, không bị che khuất tâm điểm và có đủ accessible name

### AC-005: Tương thích đa kích thước màn hình (Responsive Integrity Across Viewports)

**Given** người dùng truy cập màn hình \`/${cleanSlug}\` trên Desktop, Tablet và Mobile
**When** thay đổi kích thước viewport qua các mốc chuẩn
**Then** các phần tử bắt buộc vẫn hiển thị, không tràn ngang hoặc chồng lấp

### AC-006: Hiển thị an toàn trước mã độc tiêm nhiễm (XSS Safe Sink Rendering)

**Given** người dùng nhập chuỗi chứa thẻ HTML/script vào trường văn bản tại \`/${cleanSlug}\`
**When** hệ thống xử lý và hiển thị lại dữ liệu trên giao diện
**Then** dữ liệu được escape dạng văn bản thuần, không kích hoạt dialog hay tạo phần tử thực thi

## Rules and validation

| Field/rule | Valid | Invalid | Boundary | Expected | Test cases |
|---|---|---|---|---|---|
| Rule 1 (Persistence) | Dữ liệu chuẩn | Mất state sau reload | Reload ngay sau lưu | Giữ nguyên state | TC-001 |
| Rule 2 (Boundary) | Trong ngưỡng cho phép | Rỗng / quá dài / ký tự lạ | Min-1, Max+1 | Báo lỗi & chặn gửi | TC-002 |
| Rule 3 (Idempotency) | 1 lần nhấn | Nhấn đúp < 50ms | 2-3 lần nhấn liên tiếp | Tối đa 1 mutation | TC-003 |
| Rule 4 (UI & A11y) | Hiển thị rõ, đủ label | Tràn chữ, thiếu label | Nội dung dài | Không lỗi geometry/a11y | TC-004 |
| Rule 5 (Responsive) | Desktop/Tablet/Mobile | Vỡ khung mobile | 375px - 1440px | Hiển thị nguyên vẹn | TC-005 |
| Rule 6 (XSS Safety) | Văn bản thuần | Payload \`<script>\` / \`onerror\` | Chuỗi chứa thẻ HTML | Escape an toàn | TC-006 |

## Evidence and confidence

| Statement/rule | Evidence | Confidence | Status |
|---|---|---|---|
| Bộ 6 AC chuẩn Deep Bug Hunting cho ${cleanTitle} | Khởi tạo từ Deep Template Engine | High | Confirmed |

## Change log

| Version | Date | Change | Impacted AC/TC | Regression needed |
|---|---|---|---|---|
| 1.0 | ${today} | Khởi tạo tài liệu chuẩn Deep Bug Hunting | AC-001..AC-006 | Full |
`;
}

module.exports = { renderRequirementTemplate };
