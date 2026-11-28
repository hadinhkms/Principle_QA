# Phase 1 — Relational Assertions, A11y-Screenshot Pairing & HAR Stand-In Helper

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE`  
> **Tác giả Nghiệp vụ:** @ba-agent · **Tác giả Kỹ thuật:** @tl-agent · **Research Gate:** R1 inline  
> **Cấp độ:** L2

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `.agents/skills/qa-logic-gaps/SKILL.md` (223 dòng — chỉ thêm 1–2 dòng link), `.agents/skills/qa-ui-review/references/ui-review-rubric.md` (90 dòng), `.agents/skills/qa-api-testing/SKILL.md` (159 dòng), `playwright/tests/support/ui-a11y-dom.ts` (61 dòng), `playwright/tests/support/visual-assert.ts` (116 dòng). Giữ nguyên `evidence-collector.ts` (191 dòng).
- **Behavior hiện tại:** `Principle_QA` đã có `ui-a11y-dom.ts`, `ui-box-checks.ts`, `visual-assert.ts` và `evidence-collector.ts`, nhưng chưa bắt buộc cặp đôi screenshot + accessibility snapshot, chưa có helper duyệt mở trạng thái menu/dialog/tab và chưa có chuẩn HAR stand-in server.
- **Data flow hiện tại:** `Playwright spec → tests/support/* → evidence-collector.ts → evidence manifest`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** (1) Tài liệu chuẩn Relational Assertions & Stand-in Mock trong skills; (2) Helper `a11y-screenshot-pair.ts` & `ui-state-capture.ts`; (3) Helper `har-standin-server.ts` phát lại HAR đã redact và ghi nhận request đã gọi.
- **Out-of-Scope:** Không viết lại `evidence-collector.ts` (đã 191 dòng, vùng vàng) hay `learner.js`.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-01` (dẫn `IMP-1`): Chuẩn hóa hướng dẫn Relational Assertions (ưu tiên quan hệ hình học/trạng thái thay vì con số cứng/timing) và quy tắc bug-fix đỏ-trước-xanh-sau.
- `REQ-02` (dẫn `IMP-2`): Cung cấp helper chụp screenshot luôn gắn kèm accessibility snapshot + kiểm tra focus trong viewport, và helper quét mở trạng thái menu/dialog/tab.
- `REQ-03` (dẫn `IMP-3`): Cung cấp `har-standin-server.ts` phát lại HAR cục bộ trên `127.0.0.1` và cho phép test truy vấn danh sách request thực tế đã gửi tới stand-in.
- `BR-01`: Mọi lần gọi `captureA11yScreenshotPair` phải xuất đồng thời PNG + JSON accessibility tree; thiếu 1 trong 2 trả lỗi tường minh.
- `BR-02`: `har-standin-server` chỉ lắng nghe trên loopback (`127.0.0.1`), tự động loại bỏ header nhạy cảm (`Authorization`, `Cookie`) khi nạp HAR nếu chưa redact và từ chối HAR hỏng cấu trúc.
- `BR-03`: Khi `ui-state-capture` gặp trigger bị disabled hoặc biến mất trong lúc duyệt trạng thái, phải ghi nhận trạng thái cụ thể thay vì nuốt lỗi im lặng.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Spec nạp HAR vào har-standin-server → chạy luồng UI → gọi captureA11yScreenshotPair & captureInteractiveStates → assert request log của stand-in`.
- Error Path: HAR sai JSON / đường dẫn không tồn tại / cổng bận → ném lỗi rõ mã nguyên nhân và tự giải phóng server trong `finally`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-01`: File HAR có UTF-8 BOM ở đầu hoặc entry thiếu `response.content.text` → parse chuẩn không văng lỗi giải mã.
- `EDGE-02`: Request gửi tới stand-in không khớp route nào trong HAR → trả HTTP 404 kèm bản ghi vào `unmatchedRequests`.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-01` (dẫn `BR-01`): Given trang Playwright fixture When gọi `captureA11yScreenshotPair` Then sinh đủ file PNG, file A11y JSON và báo kết quả kiểm tra focus trong viewport.
- `AC-02` (dẫn `BR-02`): Given file HAR hợp lệ (có BOM) và file HAR hỏng When khởi chạy `har-standin-server` Then HAR hợp lệ phục vụ trên `127.0.0.1` và ghi nhận đủ request; HAR hỏng bị từ chối với lỗi rõ ràng.
- `AC-03` (dẫn `BR-03`): Given trang fixture có 1 dialog hợp lệ và 1 trigger disabled When gọi `captureInteractiveStates` Then chụp được trạng thái dialog mở và báo rõ trigger disabled.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-01`:
  - **Mục tiêu nghiệp vụ:** QA Engineer chạy được kịch bản kiểm thử UI/API hoàn toàn cô lập bằng HAR và thu đủ cặp bằng chứng hình ảnh + A11y tree.
  - **Vai trò / Persona:** Senior QA Engineer.
  - **Dữ liệu tiền đề:** File HAR fixture mẫu và trang HTML fixture có menu/dialog.
  - **Các bước thao tác:** Khởi chạy `har-standin-server` → mở fixture → chạy `captureInteractiveStates` + `captureA11yScreenshotPair` → kiểm tra request log.
  - **Kết quả mong đợi:** Không gọi ra mạng ngoài, thu đủ PNG + A11y snapshot, log request khớp 100%.
  - **Truy vết:** `REQ-01`–`REQ-03`, `BR-01`–`BR-03`, phủ `AC-01`–`AC-03`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-01` (dẫn `REQ-02`, `IMP-2`): Tách `a11y-screenshot-pair.ts` và `ui-state-capture.ts` thành module riêng nhằm giữ `evidence-collector.ts` (191 dòng) dưới trần 200 dòng.
- `TECH-02` (dẫn `REQ-03`, `IMP-3`): Dùng `node:http` chuẩn cho `har-standin-server.ts` vì không cần thêm package ngoài và dễ kiểm soát bind `127.0.0.1:0` (ephemeral port).

### B2. Bản Đồ File & Ngân Sách Dòng (File Splitting Budget)
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `.agents/skills/qa-logic-gaps/references/relational-assertions-guide.md` | Module | Tạo | 250 | 110 |
| `.agents/skills/qa-logic-gaps/SKILL.md` | Module | Sửa | 250 | 226 |
| `.agents/skills/qa-ui-review/references/ui-review-rubric.md` | Module | Sửa | 250 | 115 |
| `.agents/skills/qa-api-testing/references/standin-mock-pattern.md` | Module | Tạo | 250 | 100 |
| `.agents/skills/qa-api-testing/SKILL.md` | Module | Sửa | 250 | 162 |
| `playwright/tests/support/a11y-screenshot-pair.ts` | Utils | Tạo | 150 | 110 |
| `playwright/tests/support/ui-state-capture.ts` | Utils | Tạo | 150 | 135 |
| `playwright/tests/support/har-standin-server.ts` | Service | Tạo | 200 | 160 |
| `playwright/tests/support/ui-a11y-dom.ts` | Utils | Sửa | 150 | 75 |
| `playwright/tests/support/visual-assert.ts` | Utils | Sửa | 150 | 125 |
| `playwright/deep-engine-tests/craft-patterns.spec.ts` | Test | Tạo | 800 | 185 |

### B3. Contract & Schemas
- `StandinHandle`: `{ baseUrl, recordedRequests(), unmatchedRequests(), close() }`.
- `A11yPairResult`: `{ screenshotPath, a11yTreePath, focusInViewport: boolean }`.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- `har-standin-server` luôn bind `127.0.0.1` cổng ngẫu nhiên (`0`) để chạy song song nhiều worker không đụng cổng.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rò rỉ server không đóng khi test fail → cung cấp fixture cleanup tự động trong `finally`.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)

| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-01` | `TC-01` | `integration` | Yes | `playwright/deep-engine-tests/craft-patterns.spec.ts` | Kiểm đủ cặp PNG + A11y JSON + focus |
| `AC-02` | `TC-02` | `integration` | Yes | `playwright/deep-engine-tests/craft-patterns.spec.ts` | Rejection + Boundary: HAR BOM, HAR hỏng, route 404 |
| `AC-03` | `TC-03` | `integration` | Yes | `playwright/deep-engine-tests/craft-patterns.spec.ts` | Dialog mở + trigger disabled |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cấu trúc JSON chi tiết của `recordedRequests` và tên helper nội bộ trong 3 file support mới.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn (zero blocking).

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] `TC-01`–`TC-03` PASS qua Playwright test runner (`deep-engine.config.ts`, `HM-17`).
- [x] `UAT-01` đạt `UAT ACCEPTED` (`HM-17 - UAT-01` thực thi end-to-end cô lập qua HAR stand-in, 0 external calls).
- [x] Không vượt trần số dòng ở mọi file tạo/sửa (`qa:limits -- --strict`: 94/94 file an toàn; support files 69–132 dòng < 200; spec 185 dòng < 640).

---

## H. Nhật Ký Thay Đổi Kế Hoạch (Plan Deviation Requests - PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|
| `PDR-01` | TECH | Đặt `craft-patterns.spec.ts` ở `playwright/tests/a11y/` | Chuyển sang `playwright/deep-engine-tests/craft-patterns.spec.ts` (tiền tố `HM-17`) và thêm case `UAT-01` để chạy độc lập không phụ thuộc `auth.setup.ts` và không gây 3 MAJOR `test-khong-co-ma-tc` ở `tools/qa drift` | §B2, §C, spec path | `APPROVED` |

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Ngày nghiệm thu:** 2026-11-29 · **Base Revision:** `b763275c984f14c2b8bb0627b9c77902ceeb3fa9` · **Working Tree:** Stage 1 acceptance commit (move spec → `deep-engine-tests/`, add `UAT-01`, close plan)
- **Playwright Harness (`TC-01`–`TC-03`, `UAT-01` & `evidence-manifest`):**
  - Lệnh: `cd playwright && npx playwright test -c deep-engine.config.ts craft-patterns.spec.ts evidence-contract.spec.ts`
  - Exit code: `0` · Kết quả: `7 passed (2.0s)` (`HM-17`: `TC-01`, `TC-02`, `TC-03`, `UAT-01`; `HM-09`: `TC-16-P0-01..03`), `run-receipt.json verdict=COMPLETE`.
- **Playwright Static Verify:**
  - Lệnh: `cd playwright && npm run verify` → Exit `0` (`tsc --noEmit` PASS, `eslint . --max-warnings=0` PASS, `limits --strict` 94/94 files PASS, `test:list` 61 tests in 5 files).
- **Traceability, Boundary & Limits Gate:**
  - Lệnh: `npm run qa:check` → Exit `0` (`boundary --strict` OK, `drift --strict` 0 findings, `gaps --strict` 0 findings, `limits --strict` 94/94 files OK).
- **Plan Validation & Line Budget:**
  - Lệnh: `python .master_process/master.py plan-check _Plan_implement/craft-anything-patterns/plan-overview.md` → Exit `0` (`PLAN-CHECK: PASS (1 phase(s) checked)`).
  - Độ dài file tạo/sửa: `a11y-screenshot-pair.ts` (69), `ui-state-capture.ts` (74), `har-standin-server.ts` (132), `ui-a11y-dom.ts` (77), `visual-assert.ts` (117), `craft-patterns.spec.ts` (185), skills/references (12–224).
- **UAT Verdict:** `UAT ACCEPTED` (`UAT-01` xác minh flow cô lập HAR stand-in + `captureInteractiveStates` + `captureA11yScreenshotPair`, 0 unmatched/external requests).
