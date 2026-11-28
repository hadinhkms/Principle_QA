# Phase 5 — Nhất quán giữa rule, skill, template và tool

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `IN_PROGRESS` (Đợt 1 xong 2026-11-07; Đợt 2–3 Stage 2; Đợt 4 chờ Owner)  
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
- `GAP-20-3` (blocking cho Đợt 4 — chờ Owner qua `npm run decisions`): 7 câu hỏi chính sách: quarantine vs gate, `test.skip`, thứ tự selector, số lần tái hiện bug (2 vs 3), giá trị XSS `Not applicable`, bộ trạng thái `qa-ui-review`, mã `Q-01` vs `Q-001`. Đợt 2–3 tự chủ không bị chặn.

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
- [ ] **Đợt 2:** Unit test guardrail đồng bộ template/skill/DH-PA duy nhất/chữ ký `expectXxx(`; xử lý 2 cặp mã DH/PA (`scaffold.test.js:225`).
- [ ] **Đợt 2:** Bỏ con số lặp ở `CLAUDE.md`, `AGENTS.md`, skill → link tới Rule 15.
- [ ] **Đợt 3:** CI job `traceability` chạy thêm `node tools/qa/limits --strict`.
- [ ] **Đợt 3:** Thiết lập `.githooks/pre-commit` + `core.hooksPath` chạy `qa:limits --staged`, hoặc xoá hẳn câu "pre-commit chặn cứng".
- [ ] **Đợt 3:** `Page exposure: Public/Customer` bắt buộc XSS; `Exempt` phải có lý do.
- [ ] **Đợt 4 (chờ Owner):** Chốt 7 quyết định chính sách qua `npm run decisions` và cập nhật docs tương ứng.
- [ ] **Đợt 4:** Phạm vi Rule 15 cho `tools/` → nối sang Phase 3.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Đợt 1 (2026-11-07, commit `1a5a600`):** `npm test` 281/281 pass; `npm run qa:check` pass; `playwright: npm run verify` pass (61 tests).
- **Đợt 2–4:** Chưa thực thi (Đợt 2–3 đưa vào Backlog Stage 2; Đợt 4 thuộc Nhóm C chờ Owner).
