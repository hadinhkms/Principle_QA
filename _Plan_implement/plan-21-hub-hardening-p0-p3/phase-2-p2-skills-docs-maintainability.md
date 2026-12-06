# Phase 2 — P2 Skills, Docs Drift & Tools Maintainability

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE`  
> **Tác giả Nghiệp vụ:** `@principal-ba` · **Tác giả Kỹ thuật:** `@tl` · Research Gate: R0 Không áp dụng (L2)  
> **Cấp độ:** `L2` · **Ưu tiên:** `P2` · **Phụ thuộc:** Phase 1

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** 4 file `SKILL.md` (`qa-contract-testing`, `qa-api-testing`, `qa-ui-review`, `qa-test-execution`), `tools/qa/lib/sources-constants.js`, `sources-req-tc.js`, `sources-playwright.js`, `commands-gaps-req.js`, `tools/ci/pr-impact.js`, `playwright/eslint.config.mjs`, `tools/decisions/index.js`, `tools/decisions/index.test.js` (và `index-api.test.js` nếu cần), `docs/adr/testing-evidence.md`, `docs/testing-capability-inventory.md`, `docs/hub-and-project-boundary.md`.
- **Behavior hiện tại:** (1) 4 skill thiếu cập nhật helper mới hoặc lặp bảng Rule 15; (2) `sources-constants.js:96` typo `' describe'`, regex ID cứng `\d{3}` chặn `REQ-1000`/`TC-1000`, `tools/decisions/index.js` gọi `process.exit(2)` trực tiếp khó test in-process; (3) 3 tài liệu `docs/` bị drift link/trạng thái capability/ranh giới Hub.
- **Data flow hiện tại:** `SKILL.md + docs/ → skills:check & docs-consistency.test.js`; `sources-constants.js → qa/ci/eslint regex`; `tools/decisions/index.js → CLI & unit tests`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:**
  - `P2.1` Cập nhật 4 `SKILL.md` không trùng lặp, khớp `docs-consistency.test.js` (`P5-W2-04` export + arity).
  - `P2.2` Sửa typo `'describe'`, mở rộng regex ID `\d{3}` → `\d{3,}` tập trung qua `sources-constants.js`, refactor `tools/decisions/index.js` chạy được cả CLI lẫn in-process API.
  - `P2.3` Sửa drift ở `docs/adr/testing-evidence.md`, `docs/testing-capability-inventory.md`, `docs/hub-and-project-boundary.md`.
- **Out-of-Scope:** Không thay đổi logic kiểm thử Playwright spec thực tế; không xóa file archive plan; không sửa `EXTERNAL_HANDOFFS.md` (Phase 3).
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-21-P2-01` (P2.1): Chuẩn hóa 4 `SKILL.md`: `qa-contract-testing` (Progressive Disclosure, link `../qa-system-testing/references/async-verification.md`, `contract-async-guards.ts`: `expectContractSchema`, `expectIdempotentDelivery`, `expectAsyncDeadlineGuard`, Rule 14/15 & lệnh cuối); `qa-api-testing` (đưa `references/standin-mock-pattern.md` lên `## Progressive Disclosure References`, thay lặp bảng Rule 15 L39 bằng link `.github/copilot-instructions.md`, link `docs/security-test-matrix.md`); `qa-ui-review` (`a11y-flows.ts`: `checkDialogFocus`, `checkFormErrors`, `checkReflow`, `expectA11yFlow` + `a11y-screenshot-pair.ts`: `captureA11yScreenshotPair` + 1 dòng opt-in `visual-*.ts`/`visual.config.ts`); `qa-test-execution` (1 mục ngắn opt-in fixture `evidence` từ `evidence.fixture.ts` trong `test-fixtures.ts`).
- `REQ-21-P2-02` (P2.2): Sửa typo `' describe'` → `'describe'` (`sources-constants.js:96`); export tập trung `RE_REQ_ID`, `RE_TC_ID`, `RE_TC_ID_GLOBAL`, `RE_REQ_TAG` dùng `\d{3,}` cho `sources-req-tc.js` (≤195L), `sources-playwright.js:114`, `pr-impact.js`, `eslint.config.mjs:127`; cập nhật thông báo `commands-gaps-req.js:L54` thành tối thiểu 3 chữ số (không dùng regex); cập nhật `tools/qa/lib/sources.test.js:L337-346` (đổi mẫu `nearMiss` từ `AC-0012` sang 2 chữ số như `AC-12` + thêm positive `REQ-1000`/`AC-1000`/`TC-1000`).
- `REQ-21-P2-03` (P2.2): Refactor `tools/decisions/index.js` xuất `{ ROOT, loadDecisions, runDecisions, main }`, nhận `{ root, argv }`, không gọi `process.exit(2)` khi import, giữ nguyên `tools/decisions/index.test.js` (529L) và tạo thẳng `tools/decisions/index-api.test.js` cho in-process unit tests.
- `REQ-21-P2-04` (P2.3): Sửa `docs/adr/testing-evidence.md:5` (gỡ link gãy `ship→own` tới `_Plan_implement/plan-16-testing-professionalization/evidence-contract.md`, cập nhật neo `evidence.fixture.ts`, `evidence-collector.ts`, `evidence-reporter.ts`); cập nhật `docs/testing-capability-inventory.md` (`CAP-10` `Partial (Opt-in Harness)`, `CAP-11` `Partial (Opt-in Local Harness)` neo 4 file `playwright/tests/support/perf-{profile,metrics,loadgen,compare}.ts` + `playwright/deep-engine-tests/performance-adapter.spec.ts`, `CAP-12` neo `contract-async-guards.ts` + `api-contract-async.spec.ts`, `CAP-13` `Existing` + neo `evidence-*`, `CAP-14` chỉ neo `playwright/tests/support/evidence-reporter.ts` + `.github/copilot-instructions.md` Rule 14 — không link sang `_Plan_implement/archive/.../reproduction-protocol.md`); cập nhật `docs/hub-and-project-boundary.md` (L6, L44, L81-87 làm rõ `Principle_QA` tách biệt `_Automation-Project`).
- `BR-21-P2-01`: Mọi helper/export ghi trong `SKILL.md` phải khớp tên và số tham số (arity) mà `docs-consistency.test.js` (`P5-W2-04`) kiểm tra; `sources-req-tc.js` chỉ sửa nhỏ ≤5 dòng, giữ ≤195L (<200L).

### A3. User Flow & Nhánh Lỗi/Hủy
- **Happy Path:** `P2.1 (4 SKILL.md) → P2.2 (regex + decisions API) → P2.3 (3 docs) → chạy skills:check + npm test + qa:check + playwright verify`.
- **Error Path:** Nếu tên/arity helper trong `SKILL.md` lệch code thật → `docs-consistency.test.js` fail; nếu `runDecisions` nhận lệnh/tham số sai → trả exit code `2` trong kết quả thay vì kill process caller.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-21-P2-01`: ID 4–5 chữ số (`REQ-1000`, `TC-1000`, `TC-12345`) phải match; ID 2 chữ số (`REQ-01`, `TC-99`) vẫn bị từ chối theo chuẩn tối thiểu 3 chữ số.
- `EDGE-21-P2-02`: `tools/decisions/index.test.js` đang 529L → giữ nguyên subprocess tests và tạo thẳng `tools/decisions/index-api.test.js` cho in-process tests nhằm tránh chạm vùng vàng 640L.
- `EDGE-21-P2-03`: Link trong `docs/adr/testing-evidence.md` (nhóm `ship`) chỉ trỏ tới file trong nhóm `ship` (hoặc mô tả hợp đồng inline), không trỏ ngược vào `_Plan_implement/`.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-P2-01` (dẫn `REQ-21-P2-01`, `BR-21-P2-01`): Given 4 file `SKILL.md` đã cập nhật When chạy `npm run skills:check` và `docs-consistency.test.js` Then pass 100%, không còn bảng Rule 15 nhân bản, mọi export/arity khớp code thật.
- `AC-P2-02` (dẫn `REQ-21-P2-02`, `BR-21-P2-01`): Given `RE_REQ_ID`/`RE_TC_ID`/`RE_TC_ID_GLOBAL`/`RE_REQ_TAG` dùng `\d{3,}` và sửa typo `'describe'` When chạy unit test ID 3 & 4+ chữ số và `qa:limits -- --strict` Then match đúng `REQ-1000`/`TC-1000`, từ chối 2 chữ số, `sources-req-tc.js` ≤ 195L.
- `AC-P2-03` (dẫn `REQ-21-P2-03`): Given `tools/decisions/index.js` xuất `{ ROOT, loadDecisions, runDecisions, main }` When import và gọi in-process với case hợp lệ & lỗi Then không gọi `process.exit(2)` trực tiếp và 100% subprocess + in-process tests pass.
- `AC-P2-04` (dẫn `REQ-21-P2-04`): Given 3 file `docs/` đã sửa drift When kiểm tra link nội bộ và `npm run qa:boundary` Then 0 broken link `ship→own`, capability `CAP-10..14` và ranh giới `_Automation-Project` phản ánh đúng thực tế.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-21-P2-01`:
  - **Mục tiêu nghiệp vụ:** Agent AI đọc đúng helper hiện có khi kích hoạt skill, dự án lớn >999 REQ/TC không vỡ parser, và tài liệu kiến trúc không còn lệch hiện trạng.
  - **Vai trò / Persona:** Principal QA / AI Agent Maintainer.
  - **Dữ liệu tiền đề:** Repo `D:\Principle_QA` sau Phase 1.
  - **Các bước thao tác:** Chạy `npm run skills:check`, `npm test`, `npm run qa:check`, `cd playwright && npm run verify`.
  - **Kết quả mong đợi:** 100% pass, không còn broken link `ship→own`, ID 4 chữ số pass parser & ESLint.
  - **Truy vết:** `REQ-21-P2-01..04`, `BR-21-P2-01`, phủ `AC-P2-01..04`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx) & Danh Sách Task
- `TECH-21-P2-01` (dẫn `REQ-21-P2-02`, `BR-21-P2-01`): Tập trung hóa 4 hằng regex ID (`\d{3,}`) tại `tools/qa/lib/sources-constants.js` và đồng bộ `eslint.config.mjs:127`, lý do loại bỏ phân mảnh regex và giữ `sources-req-tc.js` ≤ 195L.
- `TECH-21-P2-02` (dẫn `REQ-21-P2-03`, `ADR-04`): Tách pure/injectable API (`loadDecisions(root)`, `runDecisions({ root, argv })`) khỏi CLI entrypoint `main()`, lý do cho phép in-process unit test không bị `process.exit(2)` trực tiếp khi import.
- **Tasks:** `T2.1` (4 `SKILL.md`) → `T2.2` (typo + regex `\d{3,}` + `commands-gaps-req.js:L54` + cập nhật `sources.test.js:L337-346`) → `T2.3` (`tools/decisions/index.js` + tạo `index-api.test.js`) → `T2.4` (3 file `docs/` + bổ sung test broken relative link & chặn `ship→own` trong `docs-consistency.test.js`).

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `.agents/skills/{qa-contract-testing,qa-api-testing,qa-ui-review,qa-test-execution}/SKILL.md` | Docs | Sửa | N/A | Gọn |
| `tools/qa/lib/sources-constants.js` | Module | Sửa | 250 | 176 → ~185 |
| `tools/qa/lib/sources-req-tc.js` | Module | Sửa nhỏ | 250 | 191 → ≤195 |
| `tools/qa/lib/sources-playwright.js` | Module | Sửa | 250 | ~150 → ~152 |
| `tools/qa/lib/commands-gaps-req.js` | Module | Sửa | 250 | 139 → ~140 |
| `tools/ci/pr-impact.js` | Module | Sửa | 250 | 104 → ~112 |
| `playwright/eslint.config.mjs` | Module | Sửa | 250 | 164 → 165 |
| `tools/decisions/index.js` | Module | Sửa | 250 | 121 → ~165 |
| `tools/decisions/index.test.js` | Test | Kiểm chứng | 800 | 529 (giữ nguyên) |
| `tools/decisions/index-api.test.js` | Test | Tạo | 800 | ~120 |
| `tools/qa/docs-consistency.test.js` | Test | Sửa nhẹ | 800 | 321 → ~345 |
| `tools/qa/lib/sources.test.js` | Test | Sửa | 800 | 460 → ~490 |
| `docs/adr/testing-evidence.md` | Docs | Sửa | N/A | Gọn |
| `docs/testing-capability-inventory.md` | Docs | Sửa | N/A | Gọn |
| `docs/hub-and-project-boundary.md` | Docs | Sửa | N/A | Gọn |

### B3. Contract & Schemas
- `tools/decisions/index.js` exports mới: `{ ROOT, loadDecisions, runDecisions, main }`; CLI exit codes giữ nguyên: **`0` ok, `1` blocking/urgent pending (`--strict`), `2` invalid CLI/data** (không gộp `1` và `2`).

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- `sources-req-tc.js` tuyệt đối không vượt 200L (vùng vàng Rule 15); mọi regex không gây catastrophic backtracking (ReDoS).

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rủi ro `docs-consistency.test.js` (`P5-W2-04`) fail do khác tên/arity hàm trong `SKILL.md` → đối chiếu trực tiếp export trong `playwright/tests/support/` trước khi sửa và chạy `npm test` ngay sau `T2.1`.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)

| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-P2-01` | `TC-P2-01` | `integration` | Yes | `tools/qa/docs-consistency.test.js` | `P5-W2-04` export + arity khớp 4 `SKILL.md`; `skills:check` exit `0` |
| `AC-P2-02` | `TC-P2-02` | `unit` | Yes | `tools/qa/lib/sources.test.js` | Cập nhật L337-346 (đổi `nearMiss` từ `AC-0012` sang `AC-12`) + positive `REQ-1000`/`AC-1000`/`TC-1000` |
| `AC-P2-03` | `TC-P2-03` | `unit` | Yes | `tools/decisions/index-api.test.js` | In-process `loadDecisions`/`runDecisions` không gọi `process.exit(2)`; exit `0`/`1`/`2` đúng chuẩn |
| `AC-P2-03` | `TC-P2-04` | `integration` | Yes | `tools/decisions/index.test.js` | Regression: 100% subprocess CLI tests (529L) pass nguyên vẹn |
| `AC-P2-04` | `TC-P2-05` | `integration` | Yes | `tools/qa/docs-consistency.test.js` | Test tự động kiểm broken relative link & chặn link `ship→own` (`docs/` → `_Plan_implement/`), `qa:boundary` pass |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cách diễn đạt đoạn mô tả ngắn trong 4 `SKILL.md` và 3 `docs/` miễn giữ nguyên đường dẫn, tên hàm, arity và ý nghĩa kỹ thuật.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn (zero blocking).

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] `T2.1`..`T2.4` hoàn tất; 0 broken link trong `docs/` và `.agents/skills/`.
- [x] `npm run skills:check`, `npm test`, `npm run qa:check`, `npm run qa:limits -- --strict` exit `0`.
- [x] `cd playwright && npm run verify` exit `0`.
- [x] `sources-req-tc.js` ≤ 195L (< 200L); mọi file chạm tuân thủ Rule 15.
- [x] Đính kèm Evidence Block 5 yếu tố tại mục `§I`.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
1. **Exact Commands:** `npm run qa:ci` (`npm test` + `qa:check` + `qa:matrix:check`) · `cd playwright && npm run verify`
2. **Exit Codes:** `0` · `0`
3. **Quantitative Metrics:** `npm test`: `309/309` pass (`11.72s`); `qa:limits --strict`: `202` files pass (`sources-req-tc.js`: `194L`); `skills:check`: `9` skills / `36` files pass; `playwright verify`: `58` tests listed, `0` lint/typecheck errors
4. **Terminal Output Snippet:**
   - `ℹ tests 309 | ℹ pass 309 | ℹ fail 0 | ℹ duration_ms 11716.3643`
   - `QA Code Limits — quét 202 file trong "playwright, tools" ✓ Tất cả file automation đều nằm trong ngưỡng an toàn`
5. **Git Revision & Working Tree:** `ca8891253210e23c786d5e2c530553bb92863267` (`hadinhkms/mizuchi`, Phase 2 changes ready to commit)
