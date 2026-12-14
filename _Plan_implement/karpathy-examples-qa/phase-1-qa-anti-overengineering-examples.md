# Phase 1 — Ví Dụ Đối Chiếu Chống Over-Engineering Cho Playwright QA

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Cấp độ:** L1 · **Status:** `DONE` (Commit `7bb7331` · Gate 3/4 `PASS 309/309` · `0` push)  
> **Tác giả Nghiệp vụ:** @ba-agent · **Tác giả Kỹ thuật:** @tl-agent · **Research:** R0

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline (`b75b96b`)
- **File bị ảnh hưởng:** `docs/qa-test-design-standard.md` (hoặc tạo `docs/qa-simplicity-examples.md`), `.github/copilot-instructions.md` (175L — chỉ thêm 1 dòng tham chiếu nếu cần), `_Plan_implement/README.md` (40L).
- **Behavior hiện tại:** `Principle_QA` có luật đầy đủ về traceability, deep guards và code size budget, nhưng chưa có tài liệu ví dụ `❌ / ✅` chuyên cho việc giữ Page Object / helper Playwright tối giản.
- **Data flow hiện tại:** `.github/copilot-instructions.md` + `.agents/skills/*` → AI sinh spec và support helper trong `playwright/`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Tạo tài liệu ví dụ ngắn `docs/qa-simplicity-examples.md` (≤ 100 dòng) gồm 3 cặp `❌ / ✅`: (1) Tránh bọc Page Object / wrapper cho thao tác dùng 1 lần; (2) Tránh tự sửa format file spec cũ khi chỉ thêm 1 TC; (3) Tái hiện bug qua `--repeat-each` trước khi viết fix/report.
- **Out-of-Scope:** Không sửa luật trong `tools/qa`, không sửa bất kỳ test spec nào trong `playwright/`.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-01` (IMP-1): Tài liệu ví dụ ≤ 100 dòng, đặt tại `docs/qa-simplicity-examples.md` và khai báo đúng phân loại trong `sync-manifest.json` nếu cần theo `qa:boundary`.
- `BR-01`: Ví dụ `✅` không được vi phạm `selector-convention.md` (`getByRole`/`getByLabel`/`getByTestId`) hay làm suy yếu `deep-guards.ts`/`ui-checks.ts`.

### A3. User Flow & Nhánh Lỗi/Hủy
- Luồng chính: AI hoặc QA mới tham khảo `docs/qa-simplicity-examples.md` khi viết Page Object/spec mới.
- Nhánh lỗi: Nếu thêm file mới ở `docs/` mà quên cập nhật `sync-manifest.json` → `npm run qa:boundary` sẽ báo `unclassified` (cần kiểm ngay bằng `npm run qa:check`).

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-01`: Kiểm tra `sync-manifest.json` xem `docs/**` đã được bao phủ hay phải thêm entry cho `docs/qa-simplicity-examples.md`.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-01`: Given `docs/qa-simplicity-examples.md` được tạo When kiểm tra nội dung Then có đủ 3 cặp ví dụ `❌ / ✅` tuân thủ `selector-convention.md`, độ dài ≤ 100 dòng (`REQ-01`, `BR-01`).
- `AC-02`: Given trạng thái repo sau cập nhật When chạy `npm run skills:check` và `npm run qa:check` Then cả hai trả exit `0` (`REQ-01`).

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-01`:
  - **Mục tiêu nghiệp vụ:** Giảm tình trạng AI sinh thừa lớp wrapper/Page Object cồng kềnh khi tự động hóa Playwright.
  - **Vai trò / Persona:** QA Automation Engineer.
  - **Dữ liệu tiền đề:** Repo `Principle_QA` tại `b75b96b`.
  - **Các bước thao tác:** Kiểm tra `docs/qa-simplicity-examples.md`, chạy `npm run skills:check` và `npm run qa:check`.
  - **Kết quả mong đợi:** Tài liệu rõ ràng, không gây cảnh báo `qa:boundary` hay `skills:check`.
  - **Truy vết:** `REQ-01`, `BR-01`, phủ `AC-01`, `AC-02`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-01` (REQ-01): Đặt ví dụ trong `docs/qa-simplicity-examples.md` thay vì nhồi vào `.github/copilot-instructions.md` (vốn đã 175 dòng) để giữ file rule chính gọn nhẹ.

### B2. Bản Đồ File & Ngân Sách Dòng (File Splitting Budget)
| Path | Loại File | Thao Tác (Tạo/Sửa) | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `docs/qa-simplicity-examples.md` | Docs | Tạo | ≤ 150 | 85 |
| `sync-manifest.json` | Config | Sửa (nếu cần) | — | +1 dòng |
| `_Plan_implement/README.md` | Docs | Sửa | ≤ 100 | 42 |
| `tools/qa/simplicity-docs.test.js` | Test | Tạo | ≤ 800 | 45 |

### B3. Contract & Schemas
- Không đổi helper Playwright hay schema JSON của `tools/qa`.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Tài liệu đọc nhanh < 1 phút, không tăng tải context thường trực.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rủi ro `npm run qa:boundary` báo file chưa phân loại nếu tạo mới trong `docs/`: chạy `npm run qa:check` để xác minh ngay và khai báo vào `sync-manifest.json` nếu cần.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)

| AC ID | TC ID | Mức (unit/integration/e2e) | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-01` | `TC-01` | `unit` | Yes | `tools/qa/simplicity-docs.test.js` | 3 cặp ❌ / ✅ ≤ 100L, đúng selector chuẩn |
| `AC-02` | `TC-02` | `integration` | Yes | `tools/qa/simplicity-docs.test.js` | Chạy cùng `npm run skills:check && npm run qa:check` (0 lỗi) |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Lựa chọn 3 tình huống Playwright cụ thể (locator wrapper, sửa lan spec, helper generic 1 lần dùng) miễn sát thực tế `Principle_QA`.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn. Giả định: `docs/qa-simplicity-examples.md` thuộc nhóm `ship` hoặc `own` trong `sync-manifest.json` sẽ được chốt lúc kiểm tra `qa:boundary`.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] `docs/qa-simplicity-examples.md` đạt ngân sách dòng §B2 (65 dòng ≤ 100/150).
- [x] `npm run skills:check` và `npm run qa:check` trả exit `0`.
- [x] `UAT-01` đạt `UAT ACCEPTED` (Commit `7bb7331`, Gate 3/4 `PASS 309/309`, `0` push).

---

## H. Nhật Ký Thay Đổi Kế Hoạch (Plan Deviation Requests - PDR)
| PDR ID | Loại (BUSINESS / TECH) | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng (AC / File) | Trạng Thái (PENDING / APPROVED / REJECTED) |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Commit merged (`main`):** `7bb7331b47ec9792cb6a470c1237a3f17e2b59b2` (`7bb7331`, fast-forward từ `b75b96b`)
- **Gate 3/4:** `PASS 309/309` · **Remote push:** `0` push (local-only integration)
- **Post-merge checks:** `npm run skills:check` (exit 0, 9 skills / 36 file `.md`), `npm run qa:check` (exit 0, 202 file automation trong ngưỡng an toàn, 0 drift, 0 gaps)
