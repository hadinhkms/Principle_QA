# Phase 1 — P1 Tools, Playwright & CI Gate Hardening

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE`  
> **Tác giả Nghiệp vụ:** `@principal-ba` · **Tác giả Kỹ thuật:** `@tl` · Research Gate: R0 Không áp dụng (L2)  
> **Cấp độ:** `L2` · **Ưu tiên:** `P1` · **Phụ thuộc:** Phase 0

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `tools/qa/lib/sources-playwright-list.js`, `tools/ci/pr-impact.js`, `tools/ci/pr-impact-graph.js` (mới), `playwright/tsconfig.json`, `playwright/eslint.config.mjs`, `playwright/package.json`, `playwright/deep-engine-tests/p1-review.ai-test.spec.ts`, `package.json`, `.github/workflows/playwright.yml`.
- **Behavior hiện tại:** (1) `sources-playwright-list.js:35-50` gọi `npx` với `shell: true` gây cảnh báo Node 24 `[DEP0190]`; (2) `pr-impact.js` chưa đọc `qa.config.json`, chưa resolve alias `tsconfig.json` & barrel `index.ts`, quét lặp; (3) `visual.config.ts` nằm ngoài `tsconfig.json`/`eslint.config.mjs` và thiếu script `test:visual`; (4) còn file untracked `p1-review.ai-test.spec.ts`; (5) `qa:check` lệch với CI job `traceability` (thiếu `skills:check` & `qa:matrix:check`).
- **Data flow hiện tại:** `Changed files / Playwright specs → tools/qa + tools/ci/pr-impact → package.json scripts → .github/workflows/playwright.yml`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Triển khai đầy đủ 5 hạng mục P1 (`P1.1` Node 24 CLI exec, `P1.2` `pr-impact` modular graph + alias/barrel, `P1.3` `visual.config.ts` lint/typecheck/script, `P1.4` đối chiếu & xóa `p1-review.ai-test.spec.ts`, `P1.5` đồng bộ `qa:check` / `qa:matrix:check` / `qa:ci` với CI).
- **Out-of-Scope:** Mở rộng regex `\d{3,}` (Phase 2), refactor `tools/decisions` (Phase 2), sửa `SKILL.md`/`docs/` (Phase 2), `npm ci` lockfile check (Phase 3).
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-21-P1-01` (P1.1): Bỏ `shell: true` và `npx` trong `sources-playwright-list.js`, gọi trực tiếp CLI `@playwright/test` qua `process.execPath`.
- `REQ-21-P1-02` (P1.2): Nâng cấp `pr-impact` đọc `qa.config.json`, resolve alias `playwright/tsconfig.json` (`@pages/*`, `@fixtures/*`, `@support/*`, `@data/*`, `@api/*`) + barrel `index.ts`, dựng reverse-import graph 1 lần $O(V+E)$, giữ tương thích ngược exports `{ impactedReqs, grepFragment, importTargets, repoIo }`.
- `REQ-21-P1-03` (P1.3): Phủ `visual.config.ts` trong `tsconfig.json` và `eslint.config.mjs` (type-aware), bổ sung `"test:visual": "playwright test -c visual.config.ts"`.
- `REQ-21-P1-04` (P1.4): Đối chiếu `HM-91..93` trong `p1-review.ai-test.spec.ts` với suite chính thức (chuyển assertion chưa trùng đúng regex `^HM-[0-9]{2}\s+-\s+` nếu cần), sau đó xóa file untracked.
- `REQ-21-P1-05` (P1.5): Đồng bộ 1 nguồn sự thật giữa `package.json` (`qa:check` gồm `skills:check`, thêm `qa:matrix:check` & `qa:ci`) và `.github/workflows/playwright.yml` job `traceability`.
- `BR-21-P1-01`: Mọi file sửa/tạo mới tuân thủ Rule 15 (`pr-impact.js` và `pr-impact-graph.js` mỗi file < 200L vùng vàng; `eslint.config.mjs` 164→165L).

### A3. User Flow & Nhánh Lỗi/Hủy
- **Happy Path:** `P1.1 → P1.2 → P1.3 → P1.4 → P1.5 → chạy npm test + qa:check + qa:limits --strict + playwright verify + test:deep-engine`.
- **Error Path:** Thiếu `@playwright/test` khi chạy `resolvePlaywrightCli` → trả thông báo lỗi rõ ràng, không fallback `shell: true`; `qa:matrix:check` phát hiện drift → exit khác `0`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-21-P1-01`: Dự án consumer không cài `@playwright/test` tại `projectDir/node_modules` → `resolvePlaywrightCli` ném lỗi có kiểm soát, không crash mơ hồ.
- `EDGE-21-P1-02`: Import vòng (circular import) hoặc barrel re-export nhiều cấp (`index.ts`) trong `pr-impact-graph.js` → BFS/DFS có `visited` set, không lặp vô hạn.
- `EDGE-21-P1-03`: Assertion trong `HM-91..93` nếu đã được phủ ở spec chính thức thì không nhân bản; nếu chưa phủ phải mang tiêu đề khớp `^HM-[0-9]{2}\s+-\s+`.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-P1-01` (dẫn `REQ-21-P1-01`): Given `sources-playwright-list.js` dùng `resolvePlaywrightCli(projectDir)` + `execFileSync(process.execPath, ...)` When chạy trên Node 24 Then stderr không có `[DEP0190]` và báo lỗi rõ khi thiếu `@playwright/test`.
- `AC-P1-02` (dẫn `REQ-21-P1-02`, `BR-21-P1-01`): Given `pr-impact-graph.js` tách khỏi `pr-impact.js` (cả hai < 200L) When chạy `pr-impact` với thay đổi qua `@pages/*`/`@fixtures/*`/`@support/*`/`@data/*`/`@api/*` và barrel `index.ts` Then xác định đúng `impactedReqs` theo reverse-graph $O(V+E)$ và giữ đủ exports cũ.
- `AC-P1-03` (dẫn `REQ-21-P1-03`): Given `visual.config.ts` nằm trong `tsconfig.json` & `eslint.config.mjs` và có script `test:visual` When chạy `cd playwright && npm run verify` Then `tsc --noEmit` & `eslint --max-warnings=0` pass 0 lỗi.
- `AC-P1-04` (dẫn `REQ-21-P1-04`): Given `HM-91..93` đã đối chiếu (chuyển assertion thiếu nếu có) và xóa `p1-review.ai-test.spec.ts` When chạy `git status` và `test:deep-engine` Then không còn file `*.ai-test.*` và deep-engine pass 100%.
- `AC-P1-05` (dẫn `REQ-21-P1-05`): Given `qa:check`, `qa:matrix:check`, `qa:ci` đồng bộ với job `traceability` When chạy `npm run qa:ci` Then chạy đủ boundary, drift, gaps, limits, skills:check, matrix:check và exit `0`.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-21-P1-01`:
  - **Mục tiêu nghiệp vụ:** Loại cảnh báo Node 24, đảm bảo PR impact không bỏ sót test qua alias/barrel, và gate local khớp 100% với CI.
  - **Vai trò / Persona:** QA Automation Lead / CI Maintainer.
  - **Dữ liệu tiền đề:** Repo `D:\Principle_QA` sau Phase 0.
  - **Các bước thao tác:** Chạy `npm test`, `npm run qa:ci`, `npm run qa:limits -- --strict`, `cd playwright && npm run verify && npm run test:deep-engine`.
  - **Kết quả mong đợi:** Toàn bộ exit `0`, không còn `[DEP0190]`, không còn file `.ai-test.`, CI workflow dùng chung lệnh với `package.json`.
  - **Truy vết:** `REQ-21-P1-01..05`, `BR-21-P1-01`, phủ `AC-P1-01..05`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx) & Danh Sách Task
- `TECH-21-P1-01` (dẫn `REQ-21-P1-01`, `ADR-02`): `resolvePlaywrightCli(projectDir)` ưu tiên `require.resolve('@playwright/test/package.json', { paths: [projectDir] })` đọc `pkg.bin.playwright` (nối với thư mục package), kèm fallback `path.join(projectDir, 'node_modules', '@playwright', 'test', 'cli.js')`, rồi gọi `execFileSync(process.execPath, [cliPath, 'test', '--list', ...])`; lý do loại bỏ hẳn `shell: true` & `npx` gây Node 24 `[DEP0190]`.
- `TECH-21-P1-02` (dẫn `REQ-21-P1-02`, `BR-21-P1-01`, `ADR-03`): Tách `tools/ci/pr-impact-graph.js` xử lý config, tsconfig paths, barrel resolution và reverse adjacency map $O(V+E)$; lý do giữ mỗi file < 200L theo Rule 15 và giữ nguyên exports `{ impactedReqs, grepFragment, importTargets, repoIo }`.
- **Tasks:** `T1.1` (P1.1 CLI + unit test) → `T1.2` (P1.2 tách graph + unit test) → `T1.3` (P1.3 `visual.config.ts` + `test:visual`) → `T1.4` (P1.4 đối chiếu & xóa `p1-review.ai-test.spec.ts`) → `T1.5` (P1.5 `qa:check`/`qa:matrix:check`/`qa:ci` + `playwright.yml`).

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `tools/qa/lib/sources-playwright-list.js` | Module | Sửa | 250 | 69 → ~95 |
| `tools/qa/lib/sources-playwright-list.test.js` | Test | Tạo | 800 | ~120 |
| `tools/ci/pr-impact.js` | Module | Sửa | 250 | 104 → ~110 |
| `tools/ci/pr-impact-graph.js` | Module | Tạo | 250 | ~110 |
| `tools/ci/pr-impact.test.js` | Test | Sửa | 800 | 73 → ~200 |
| `playwright/tsconfig.json` | Config | Sửa | 250 | ~45 |
| `playwright/eslint.config.mjs` | Module | Sửa | 250 | 164 → 165 |
| `playwright/package.json` | Config | Sửa | 250 | ~45 |
| `playwright/deep-engine-tests/p1-review.ai-test.spec.ts` | Test | Xóa | N/A | 0 |
| `package.json` | Config | Sửa | 250 | ~65 |
| `.github/workflows/playwright.yml` | Workflow | Sửa | N/A | ~245 (gộp lệnh từ baseline 253L vào `qa:ci`) |

### B3. Contract & Schemas
- Giữ nguyên backward-compatible exports của `tools/ci/pr-impact.js`: `{ impactedReqs, grepFragment, importTargets, repoIo }`.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- `pr-impact-graph.js` xây reverse graph 1 lần $O(V+E)$; không dùng `shell: true` để tránh shell injection & Node 24 deprecation.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rủi ro `eslint.config.mjs` báo lỗi type-aware trên `visual.config.ts` → chạy `cd playwright && npm run verify` ngay sau `T1.3` và xử lý sạch trước khi sang `T1.4`.
- Rủi ro `playwright/deep-engine-tests/` cần bổ sung assertion từ `HM-91..93` → chỉ chuyển vào spec hiện có dưới 640L (vùng vàng 80%) và khớp regex `^HM-[0-9]{2}\s+-\s+`.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)

| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-P1-01` | `TC-P1-01` | `unit` | Yes | `tools/qa/lib/sources-playwright-list.test.js` | Positive: chạy trên Node 24, stderr không chứa `[DEP0190]` |
| `AC-P1-01` | `TC-P1-02` | `unit` | Yes | `tools/qa/lib/sources-playwright-list.test.js` | Negative: `projectDir` thiếu `@playwright/test` → báo lỗi rõ |
| `AC-P1-02` | `TC-P1-03` | `unit` | Yes | `tools/ci/pr-impact.test.js` | Positive: resolve `@pages/*`, `@fixtures/*`, `@support/*`, `@data/*`, `@api/*` |
| `AC-P1-02` | `TC-P1-04` | `unit` | Yes | `tools/ci/pr-impact.test.js` | Boundary: barrel `index.ts`, circular import, giữ backward exports |
| `AC-P1-03` | `TC-P1-05` | `integration` | Yes | `playwright/eslint.config.mjs` | `cd playwright && npm run verify` phủ `visual.config.ts` |
| `AC-P1-04` | `TC-P1-06` | `integration` | Yes | `playwright/package.json` | `npm run test:deep-engine` pass sau khi xóa `p1-review.ai-test.spec.ts` |
| `AC-P1-05` | `TC-P1-07` | `integration` | Yes | `package.json` | Regression + Negative: `npm run qa:ci` khớp CI `traceability`; khi `test-cases/traceability.md` stale/lệch thì `npm run qa:matrix:check` trả exit ≠ `0` (chống fail-open) |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cấu trúc hàm nội bộ trong `pr-impact-graph.js` và thứ tự sắp xếp script trong `package.json` miễn giữ nguyên hợp đồng CLI và exports.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn (zero blocking).

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] `T1.1`..`T1.5` hoàn tất; mọi file mới/sửa đạt ngân sách dòng Rule 15 (`npm run qa:limits -- --strict` exit `0`).
- [x] `npm test` exit `0` (gồm `sources-playwright-list.test.js` và `pr-impact.test.js`).
- [x] `npm run qa:check` và `npm run qa:ci` exit `0`.
- [x] `cd playwright && npm run verify` và `cd playwright && npm run test:deep-engine` exit `0`; `p1-review.ai-test.spec.ts` đã xóa sạch.
- [x] Đính kèm Evidence Block 5 yếu tố tại mục `§I`.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
1. **Exact Commands:** `node --test tools/qa/lib/sources-playwright-list.test.js` · `npm run qa:ci` · `cd playwright && npm run verify && npm run test:deep-engine`
2. **Exit Codes:** `0` · `0` · `0`
3. **Quantitative Metrics:** `sources-playwright-list.test.js`: `4/4` pass (`2.60s`), 0 `[DEP0190]`; `qa:ci`: `npm test` + `qa:check` (`201` files limits pass, `9` skills/`36` files pass) + `qa:matrix:check` (`24s`); `playwright verify + test:deep-engine`: `66/66` pass (`2.0m`)
4. **Terminal Output Snippet:**
   - `QA Code Limits — quét 201 file trong "playwright, tools" ✓ Tất cả file automation đều nằm trong ngưỡng an toàn`
   - `66 passed (2.0m) | run-receipt.json verdict=COMPLETE`
5. **Git Revision & Working Tree:** `bcee608107db56c62125a6479fa248d3cd25ae85` (`hadinhkms/mizuchi`, Phase 1 files modified/added, ready to commit)
