# Automation Strategy

## Chọn case để automation

Ưu tiên automation khi case:

- Chạy lặp lại trong mỗi PR/release.
- Có expected result ổn định và quan sát được.
- Có rủi ro hoặc chi phí hồi quy cao.
- Là smoke, critical path, permission hoặc data integrity.
- Có dữ liệu tạo/xóa được và môi trường kiểm soát được.

Không ưu tiên automation khi case:

- Chỉ đánh giá cảm quan hoặc nội dung thay đổi thường xuyên.
- Phụ thuộc CAPTCHA, OTP thật, thanh toán thật hoặc bên thứ ba không ổn định.
- Cần exploratory testing, usability hoặc đánh giá con người.
- Chi phí bảo trì selector/dữ liệu cao hơn giá trị phát hiện lỗi.

## Tiêu chí quyết định

Chấm mỗi case từ 1 đến 5:

- `Frequency`: tần suất chạy.
- `Risk`: tác động nếu lỗi lọt.
- `Stability`: độ ổn định của môi trường và expected result.
- `Feasibility`: khả năng tạo dữ liệu và kiểm chứng tự động.
- `Maintenance`: chi phí bảo trì, chấm ngược.

Automation đề xuất khi tổng điểm từ 17/25 hoặc là P0/P1 critical path. Case dưới ngưỡng vẫn có thể automation nếu là regression bắt buộc.

## Nguyên tắc Playwright

- Dùng `getByRole` → `getByLabel` / `getByPlaceholder` → `getByText` → `getByTestId` (`data-testid`); tránh CSS/XPath mong manh phụ thuộc layout.
- Mỗi test độc lập, không phụ thuộc thứ tự chạy.
- Tạo dữ liệu bằng API/fixture khi có thể; UI chỉ kiểm chứng UI.
- Không dùng `waitForTimeout`; chờ theo web-first assertion hoặc `waitForResponse` cho đúng request cần chờ (không dùng `networkidle`, ESLint chặn).
- Assert cả kết quả chính và side effect quan trọng.
- Dùng trace/video/screenshot khi retry hoặc failure.
- Page Object chỉ gom locator và hành vi dùng lại; không che khuất assertion nghiệp vụ.
- Với lỗi backend, kiểm chứng thông báo người dùng và không làm mất dữ liệu.

## Tổ chức module và giới hạn kích thước file (Rule 15)

Toàn bộ trần dòng cứng, mốc vùng vàng 80%, độ dài dòng và quy ước đặt tên file được định nghĩa tập trung tại **[.github/copilot-instructions.md](../.github/copilot-instructions.md)** (mục 15 — nguồn chuẩn duy nhất; thực thi bởi `tools/qa/lib/code-limits.js`).

- Khi viết mới hoặc thêm test/logic, chủ động tách spec theo nhóm luồng/chiều kiểm thử (`*.happy.spec.ts`, `*.validation.spec.ts`, `*.security.spec.ts`, `*.resilience.spec.ts`, giữ `{ tag: '@REQ-xxx' }` ở `test.describe`), tách Page Object theo khối UI con và tách `ApiClient` theo domain resource để luôn ở dưới vùng vàng 80%.
- Chạy `npm run qa:limits -- --strict` (đã tích hợp trong `npm run qa:check`, `playwright` `npm run verify` và CI job `traceability`; có thể bật hook cục bộ opt-in bằng `git config core.hooksPath .githooks`).

## Visual Craft Gate & SARIF tĩnh (Tùy chọn cho repo sản phẩm)

- **Browser Visual Craft Gate (DOM/CSSOM, zero baseline):** dùng `runVisualCraftChecks` / `expectVisualCraft(page, options)` từ `playwright/tests/support/visual-craft-checks.ts` (và bộ luật thuần `visual-craft-rules.ts`) để kiểm 6 chỉ số thị giác trên 4 viewport (`1440 / 1024 / 768 / 390px`), hỗ trợ `archetype: 'workspace' | 'studio'` và guard cho tiếng Việt có dấu. Kiểm tra này tách biệt hoàn toàn với opt-in visual baseline regression (`playwright/visual.config.ts`, `npm run test:visual`). Các hành vi phụ thuộc phần cứng thật (bàn phím ảo iOS, safe-area vật lý, pinch-zoom) luôn giữ nhãn `NOT_VERIFIED_EMULATION_ONLY`.
- **Cổng SARIF tĩnh tùy chọn trong CI (repo sản phẩm):** dự án sản phẩm có thể bổ sung bước phân tích tĩnh không bắt buộc trong GitHub Actions bằng lệnh `npx impeccable detect --format sarif > impeccable.sarif` và upload qua `github/codeql-action/upload-sarif`. Playwright trong workspace không phụ thuộc gói ngoài này để chạy.
