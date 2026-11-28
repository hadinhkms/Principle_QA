# Phase 5 — Nhất quán giữa rule, skill, template và tool

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE` (Đợt 1–4 hoàn tất 2026-11-29)  
> **Tác giả Nghiệp vụ:** @qa-owner · **Tác giả Kỹ thuật:** @tl · **Research:** Không áp dụng (L2)  
> **Cấp độ:** L2 · **Ưu tiên:** P1 · **Phụ thuộc:** không (Đợt 4 chờ Owner chốt quyết định)

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `tools/**/*.test.js`, `.github/workflows/playwright.yml`, `.github/copilot-instructions.md`, `CLAUDE.md`, `AGENTS.md`, `.agents/skills/*`, `templates/*`, `.githooks/pre-commit` (đề xuất).
- **Behavior hiện tại:** Đợt 1 đã sửa 8 nhóm lỗi làm hỏng artifact (commit `1a5a600`); còn lại Đợt 2 (unit test guardrail chống lệch docs↔code & khử số lặp), Đợt 3 (bật `limits --strict` trong CI, quyết định `.githooks/pre-commit`, `Page exposure: Public/Customer` bắt buộc XSS), và Đợt 4 (7 quyết định chính sách chờ Owner).
- **Data flow hiện tại:** `copilot-instructions.md / skills / templates ↔ tools/qa parser & limits & CI`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Đợt 1 (đã xong); Đợt 2 (unit test đồng bộ template/skill/catalog/helper signature + thay con số lặp bằng link tới Rule 15); Đợt 3 (gate thật trên CI/pre-commit & `Page exposure` XSS); Đợt 4 (cập nhật docs sau khi Owner chốt 7 câu hỏi chính sách).
- **Out-of-Scope:** Không sửa repo satellite; không tự chốt 7 câu hỏi chính sách Đợt 4 thay Owner.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-20-P5`: Mỗi quy ước (trần dòng, thứ tự cột, format truy vết, chữ ký helper, mã DH/PA) chỉ định nghĩa ở một nguồn duy nhất và có test tự động phát hiện khi tài liệu lệch code.
- `BR-20-P5-01`: Test Đợt 2 phải FAIL ngay nếu header template, ví dụ truy vết, mã DH/PA hoặc chữ ký `expectXxx(` trong `.md` lệch với code thực tế.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Đợt 1 (xong) → viết guardrail test Đợt 2 & khử số lặp → kích hoạt gate thật Đợt 3 → Owner chốt 7 câu hỏi Đợt 4 → cập nhật docs`.
- Error Path: Hai cặp file DH/PA dùng cùng mã khác nghĩa (`scaffold.test.js:225`) → gộp vào catalog chuẩn hoặc đổi tiền tố + cập nhật test chặn trùng mã.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-20-P5-01`: `Page exposure: Exempt` không kèm lý do → parser/gate phải từ chối fail-closed, không im lặng bỏ qua kiểm tra XSS.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-20-P5-01` (dẫn `BR-20-P5-01`): Given các guardrail Đợt 2–3 được cài đặt When tài liệu/template/skill lệch cột, mã DH/PA trùng hoặc sai chữ ký helper Then `npm test` hoặc CI job `traceability` FAIL rõ nguyên nhân.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-20-P5-01`:
  - **Mục tiêu nghiệp vụ:** Loại bỏ hoàn toàn hiện tượng docs nói một đằng, tool/CI chạy một nẻo.
  - **Vai trò / Persona:** QA Lead / AI Agent Operator.
  - **Dữ liệu tiền đề:** Toàn bộ `.agents/skills/`, `templates/`, `tools/qa/`, `.github/workflows/playwright.yml`.
  - **Các bước thao tác:** Chạy `npm test`, `npm run qa:check`, `cd playwright && npm run verify`.
  - **Kết quả mong đợi:** 100% pass; thay đổi thử 1 cột template hoặc chữ ký helper làm test Đợt 2 fail ngay.
  - **Truy vết:** `REQ-20-P5`, `BR-20-P5-01`, phủ `AC-20-P5-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-20-P5-01` (dẫn `REQ-20-P5`): Bổ sung contract test ngay trong `npm test` (Node core, zero-dependency) thay vì review thủ công để phát hiện drift docs↔code ngay lúc phát triển.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `tools/qa/docs-consistency.test.js` | Test | Tạo | 800 | 220 |
| `tools/scaffold/scaffold.test.js` | Test | Sửa | 800 | 260 |
| `.github/workflows/playwright.yml` | Module | Sửa | 250 | 225 |
| `CLAUDE.md` | Module | Sửa | 250 | 115 |
| `AGENTS.md` | Module | Sửa | 250 | 115 |

### B3. Contract & Schemas
- Thứ tự cột `test-cases` template khớp `tools/qa/lib/sources.js`; mã DH/PA duy nhất toàn catalog.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Guardrail test chạy nhanh (< 2s) trong `npm test`.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Bật `limits --strict` ở CI khi `tools/` chưa tách → chỉ bật cho phạm vi `playwright/` trước (khớp `qa:check` hiện tại), mở rộng sang `tools/` sau Phase 3.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-20-P5-01` | `TC-20-P5-01` | `unit` | Yes | `tools/qa/docs-consistency.test.js` | Kiểm cột template, dòng ví dụ, mã DH/PA duy nhất, chữ ký `expectXxx(` |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Tổ chức test case trong `docs-consistency.test.js` và cách trích xuất chữ ký export từ `playwright/tests/support/*.ts`.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- `GAP-20-3` (`CLOSED` — 2026-11-29): CEO (Owner-delegated) đã chốt toàn bộ 7 xung đột chính sách Đợt 4:
  1. **Quarantine vs Gate:** Quarantine tối đa **7 ngày** (bắt buộc gắn mã issue + owner) cho test flaky ngoài tầm kiểm soát, **cấm** quarantine test security/blocker, vẫn báo rõ trong summary.
  2. **`test.skip`:** Cấm `test.skip` không lý do/không mã issue; chỉ dùng `test.fixme(condition, 'ISS-xxx: lý do')` hoặc điều kiện môi trường rõ ràng.
  3. **Thứ tự selector:** `getByRole` → `getByLabel` / `getByPlaceholder` → `getByText` → `getByTestId` (`data-testid`), tránh CSS/XPath mong manh.
  4. **Số lần tái hiện bug:** **2 lần liên tiếp** (`--repeat-each=2`) cho bug deterministic, **3 lần** (`--repeat-each=3`) cho bug intermittent/flaky.
  5. **Giá trị XSS:** Thống nhất dùng `Exempt` (bắt buộc kèm lý do rõ ràng, đã kiểm tự động bởi `tools/qa/lib/commands.js`).
  6. **Bộ trạng thái `qa-ui-review`:** Thống nhất 1 bộ chuẩn `Pass` / `Risk` / `Fail` / `Not verified` / `N/A`.
  7. **Định dạng mã câu hỏi:** Thống nhất 3 chữ số **`Q-001`** (`Q-xxx`, khớp `REQ-001`, `TC-001`, `AC-001`, `ISS-001`).

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] **Đợt 1 (xong 2026-11-07, `1a5a600`):** `templates/automation-plan-template.md` (`AC-yyy`, `@REQ`, `qa:matrix`).
- [x] **Đợt 1:** `copilot-instructions.md` Rule 7 bỏ "hoặc comment"; bỏ đường dẫn cứng ổ đĩa Master Process.
- [x] **Đợt 1:** `qa-test-execution` đúng thứ tự cột, Automation `Yes/Candidate/No`, evidence gắn Playwright report.
- [x] **Đợt 1:** `qa-logic-gaps`, `qa-api-testing`, `qa-system-testing` khớp chữ ký helper & mã DH/PA catalog chuẩn.
- [x] **Đợt 1:** `qa-api-testing` ApiClient trong `tests/` = `module` 250; ví dụ ID ghi placeholder.
- [x] **Đợt 1:** Thống nhất vùng vàng 640/200/160/120 theo `code-limits.js:46`.
- [x] **Đợt 1:** Đồng bộ docs lệnh (`qa:check`, `verify`, gate PR, `qa:boundary -- --strict`, `--grep-invert @wip`).
- [x] **Đợt 1:** Sửa các lỗi nhỏ (path test case template, `REQ-16-P6`, anchor Rule 14, `networkidle`, `README.md:84`, pre-commit).
- [x] **Đợt 2 (xong 2026-11-29):** Tạo `tools/qa/docs-consistency.test.js` (6 test: header template == cột parser, bảng ví dụ parse được, mã `DH`/`PA` duy nhất toàn `.agents/skills/`, mọi lời gọi `expectXxx(` khớp export & arity thật, đồng bộ `CLAUDE.md`/`AGENTS.md`); đổi tiền tố 2 file hướng dẫn sang `SDH`/`SPA` & cập nhật `tools/scaffold/scaffold.test.js`.
- [x] **Đợt 2:** Bỏ con số lặp Rule 15 ở `CLAUDE.md`, `AGENTS.md`, `docs/automation-strategy.md`, `docs/testing-capability-inventory.md` và 4 skills → link về nguồn chuẩn `.github/copilot-instructions.md` mục 15.
- [x] **Đợt 3 (xong 2026-11-29):** CI job `traceability` chạy thêm `node tools/qa/limits --strict`.
- [x] **Đợt 3:** Thêm `.githooks/pre-commit` (opt-in qua `git config core.hooksPath .githooks`, khai `seed` trong `sync-manifest.json`) chạy `node tools/qa/limits --staged --strict`; bỏ câu tuyên bố sai "pre-commit chặn cứng mặc định" ở docs/skills.
- [x] **Đợt 3:** `tools/qa/lib/commands.js` bắt buộc XSS cho `Page exposure: Public/Customer` và bắt buộc `Exempt` có `(reason: ...)` (kiểm chứng bởi `P5-W3-01`).
- [x] **Đợt 4 (xong 2026-11-29):** Chốt 7 quyết định chính sách và đồng bộ toàn bộ `.github/copilot-instructions.md`, `docs/`, `.agents/skills/` kèm guardrail `P5-W4-01`.
- [x] **Đợt 4:** Phạm vi Rule 15 cho `tools/` đã bật mặc định ở Phase 3.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Đợt 1 (2026-11-07, commit `1a5a600`):** `npm test` 281/281 pass; `npm run qa:check` pass; `playwright: npm run verify` pass (61 tests).
- **Đợt 2 & Đợt 3 (2026-11-29, Stage 2 Wave 1, nhánh `hadinhkms/pqa-plan-std`, base `aa5c956`):**
  - `node --test tools/qa/docs-consistency.test.js` → Exit `0` (6/6 pass, 247ms).
  - Kiểm chứng đột biến âm (hoán đổi 2 cột đầu `templates/test-case-template.md`) → `MUTATION_EXIT=1` (`P5-W2-01` & `P5-W2-02` FAIL đúng như kỳ vọng), đã khôi phục sạch.
  - `npm test` → Exit `0` (**287/287 pass**, 28.4s); `npm run qa:check` → Exit `0`; `playwright verify` → Exit `0`; `deep-engine` → **63/63 pass** (3.0m).
- **Đợt 4 (2026-11-29):** Chốt 7 quyết định chính sách, đồng bộ `.github/copilot-instructions.md`, `docs/flaky-test-policy.md`, `docs/automation-strategy.md`, `.agents/skills/*`, thêm guardrail `P5-W4-01` trong `tools/qa/docs-consistency.test.js` (`7/7 PASS`).
