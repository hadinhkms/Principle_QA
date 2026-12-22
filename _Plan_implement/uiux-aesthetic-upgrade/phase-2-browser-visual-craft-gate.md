# Phase 2 — Automated Browser Visual Craft Gate & SARIF CI Integration

> **Tác giả Nghiệp vụ:** @ba · **Tác giả Kỹ thuật:** @tl · **Research:** `RES-52` · **Revision:** `R2` (`DEC-WAVE2-03`)  
> **Cấp độ:** L3 · **Trạng thái:** `IMPLEMENTED — READY FOR GATE 3/4`

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `playwright/tests/support/` (hiện có `ui-checks.ts`, `a11y-flows.ts`, `a11y-scan.ts`, `a11y-screenshot-pair.ts`, `evidence.ts`, `visual-assert.ts`, `visual-baseline.ts`, `visual-env.ts`), `playwright/deep-engine-tests/` (harness `HM-xx`, nhóm `seed` trong `sync-manifest.json`), `.agents/skills/qa-ui-review/SKILL.md`, `docs/automation-strategy.md`.
- **Behavior hiện tại:** `ui-checks.ts` kiểm overflow ngang, text overflow, occlusion, accessible names, responsive integrity và ảnh lỗi; `a11y-flows.ts` / `a11y-scan.ts` kiểm focus/reflow/axe; `visual-assert/baseline/env.ts` phục vụ opt-in visual regression baseline. Chưa có helper đo 6 chỉ số thị giác trên DOM thật hay hướng dẫn tùy chọn xuất `impeccable detect --format sarif`.
- **Data flow hiện tại:** `Playwright Spec → ui-checks.ts / a11y-flows.ts → Pass/Fail + Annotated Bug Evidence (evidence.ts)`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:**
  1. Tạo bộ helper Visual Craft Gate tại `playwright/tests/support/visual-craft-checks.ts` & `visual-craft-rules.ts` (và tách thêm `visual-craft-dom.ts` nếu cần — **mỗi file `< 120` dòng**, giữ tên đồng bộ `_Master_Process` Phase 2 theo `DEC-WAVE2-02`), export **`runVisualCraftChecks(page, options): Promise<VisualCraftReport>`** và **`expectVisualCraft(page, options): Promise<void>`** (0 hàm `assert*`) kiểm 6 tiêu chí trên Chromium thật tại 4 viewport (`1440px`, `1024px`, `768px`, `390px`) kèm false-positive guards cho dense workspace/CAD/NLE & tiếng Việt:
     - `headingHierarchy`: xét visible headings (`display !== 'none'`, `aria-hidden !== 'true'`), không nhảy cấp (`h1→h3`), không fail trang chỉ có `h1` + `body`; hỗ trợ `archetype: 'workspace' | 'studio'` nới tỷ lệ `fontSize` `h1 > h2`.
     - `readableMeasure`: chỉ áp cho prose container (`p` dài `>= 120` ký tự ngoài `table`/`pre`/`aside`), mở biên `45–80ch`, kiểm thêm `line-height >= 1.45` cho body tiếng Việt có dấu không bị cắt bởi `overflow: hidden`.
     - `navBudget`: thanh điều hướng chính không quá 6–7 link trực tiếp cạnh CTA chính (cấu hình `maxNavLinks` theo archetype).
     - `imageRadiusConsistency`: so trong cùng container/grid, loại trừ avatar tròn (`border-radius >= 50%` hoặc ô vuông `<= 48px`) và viewport/canvas NLE/CAD.
     - `noNestedCardSlop`: kiểm card thực (`width >= 180px`, `height >= 80px`, cùng có `border`/`box-shadow`/`radius` lồng `>= 2` cấp), loại trừ portal/overlay (`dialog`, `[role="dialog"]`, `[role="menu"]`, `fixed`/`absolute` z-index cao) và workspace shell (`main`, `aside`, `table`, `pre`, `canvas`, `video`) + hỗ trợ `allowlist`/opt-out.
     - `reducedMotion`: bọc `page.emulateMedia({ reducedMotion: 'reduce' })` trong `try/finally` để luôn khôi phục, trả `skipped` khi trang không có animation/transition, cho phép `role="progressbar"`/`[aria-busy="true"]` spinner và fade opacity nhẹ (`<= 150ms`).
  2. Viết harness Chromium tự kiểm chứng tại **`playwright/deep-engine-tests/visual-craft.spec.ts`** với tiêu đề **`HM-xx - <mô tả>`** (chạy qua `npm run test:deep-engine`); HTML fixtures (clean PASS, slop FAIL, workspace/CAD/NLE + tiếng Việt guards) dùng `page.setContent(...)` hoặc tách **`playwright/deep-engine-tests/visual-craft.pages.ts`** (`< 150` dòng; KHÔNG tạo file trong `playwright/tests/` hay `playwright/tests/fixtures/`).
  3. Cập nhật `.agents/skills/qa-ui-review/SKILL.md` dẫn chiếu `runVisualCraftChecks` / `expectVisualCraft` và **tách mô tả rõ ràng** bộ `visual-craft-checks.ts` & `visual-craft-rules.ts` (DOM craft gate) khỏi opt-in visual baseline regression (`visual-assert.ts`, `visual-baseline.ts`, `visual-env.ts`, `npm run test:visual`).
  4. Cập nhật `docs/automation-strategy.md` hướng dẫn tùy chọn chạy `npx impeccable detect --format sarif` trong GitHub Actions cho repo sản phẩm (tuyệt đối KHÔNG trỏ `_Plan_implement/`).
- **Out-of-Scope:** Không thay thế `ui-checks.ts`, `a11y-flows.ts`, `a11y-scan.ts`, hay `visual-baseline.ts`; không bắt buộc dự án sản phẩm cài `impeccable` mới chạy được Playwright.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-03` (`IMP-4`): `runVisualCraftChecks(page, options)` trả `VisualCraftReport` gồm `violations` (`rule`, `selector`, `computedValue`, `expected`, `severity: 'P0'|'P1'|'P2'`) và `skippedRules`; `expectVisualCraft(page, options)` fail rõ theo ngưỡng severity.
- `REQ-04` (`IMP-4`): Hỗ trợ `options` (`archetype: 'landing' | 'workspace' | 'studio'`, `maxNavLinks`, `allowlist`, `disabledRules`) và guard tiếng Việt (`line-height >= 1.45`) để không báo lỗi giả trên dense workspace/CAD/NLE.
- `BR-02` (Real-Device Boundary & Doc Boundary): Giữ nguyên nhãn `NOT_VERIFIED_EMULATION_ONLY` cho bàn phím ảo iOS, safe-area vật lý và pinch-zoom; `docs/automation-strategy.md` (`ship`) cấm trỏ `_Plan_implement/` (`own`, được khóa bởi `tools/qa/docs-consistency.test.js`).

### A3. User Flow & Nhánh Lỗi/Hủy
- `Playwright spec gọi expectVisualCraft(page, options) (hoặc runVisualCraftChecks(page, options)) trên 4 viewport → gom vi phạm P0/P1 + skippedRules → fail test nếu có vi phạm chặn và xuất annotation`.
- Nhánh lỗi: Trang chưa load xong font/DOM hoặc container không tồn tại → báo lỗi rõ ràng, không trả PASS rỗng; lỗi giữa chừng ở `reducedMotion` vẫn khôi phục media state trong `finally`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-02`: Trang dashboard/empty không có ảnh, không có prose `p >= 120` ký tự, hoặc không có animation/transition → check tương ứng trả `skipped`; trang chỉ có `h1` + `body` không fail `headingHierarchy`.
- `EDGE-03`: App dense toolbar / CAD / NLE (`archetype: 'workspace' | 'studio'`, `maxNavLinks: 10`), portal/dialog overlay, avatar tròn (`<= 48px` / `>= 50%`), spinner `role="progressbar"` / `[aria-busy="true"]`, fade `<= 150ms`, và prose tiếng Việt có dấu (`line-height >= 1.45`) → qua guard/allowlist không phát sinh false positive.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-04`: `visual-craft-checks.ts`, `visual-craft-rules.ts` (và `visual-craft-dom.ts` nếu tách) đều **`< 120` dòng/file**, export đúng `runVisualCraftChecks` & `expectVisualCraft` (0 hàm `assert*`) với TypeScript strict và đủ 6 rule kèm false-positive guards (`REQ-03`, `REQ-04`).
- `AC-05`: Harness `playwright/deep-engine-tests/visual-craft.spec.ts` (`HM-xx - <mô tả>`) chứng minh Rejection Case (slop fixture FAIL đúng rule/selector/computedValue), Positive Case (clean fixture PASS ở `1440/1024/768/390px`), và Guard/Edge Cases (empty/`h1`-only, `workspace`/`studio` CAD/NLE, tiếng Việt, `reducedMotion` `try/finally`) qua `npm run test:deep-engine`; giữ nhãn `NOT_VERIFIED_EMULATION_ONLY` (`BR-02`).
- `AC-06`: Toàn bộ 3 cổng PASS 100%: **`npm run qa:ci`** (root: `npm test` + `qa:check` [`qa:boundary --strict`, `qa:drift --strict`, `qa:gaps --strict`, `qa:limits --strict`, `skills:check`] + `qa:matrix:check`), **`npm run verify`** và **`npm run test:deep-engine`** (`playwright/`); `qa-ui-review/SKILL.md` tách bạch craft gate khỏi `visual-assert/baseline/env.ts`; `docs/automation-strategy.md` có mục `impeccable detect --format sarif` và 0 tham chiếu `_Plan_implement/`.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-02`: **Mục tiêu:** Chứng minh Browser Visual Craft Gate bắt lỗi thẩm mỹ tự động trên trình duyệt thật và không báo lỗi giả trên workspace CAD/NLE + tiếng Việt. **Vai trò:** QA Automation Lead. **Các bước:** Chạy `npm run test:deep-engine` trên fixture sạch, fixture lỗi, và fixture workspace/CAD/tiếng Việt tại 4 viewport. **Kết quả:** Fixture lỗi fail rõ selector & giá trị computed; fixture sạch & guard cases pass. **Truy vết:** `REQ-03`, `REQ-04`, `AC-04`, `AC-05`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-02` (`IMP-4`, `REQ-03`): Chạy kiểm tra qua `page.evaluate()` thuần DOM/CSSOM (`getComputedStyle`, `getBoundingClientRect`) vì zero dependency mới và giữ tốc độ `< 150ms/viewport`; tách rõ orchestration (`visual-craft-checks.ts`), luật thuần (`visual-craft-rules.ts`), và DOM collector (`visual-craft-dom.ts` nếu cần) để mỗi file `< 120` dòng.
- `TECH-04` (`IMP-4`, `REQ-03`, `BR-02`): Đặt self-check tại `playwright/deep-engine-tests/visual-craft.spec.ts` (`HM-xx - <mô tả>`, nhóm `seed` `playwright/deep-engine-tests` trong `sync-manifest.json`) + `visual-craft.pages.ts` (`< 150L`) và export `expectVisualCraft` (thay `assert*`) vì phải khớp `playwright/eslint.config.mjs` (`^expect[A-Z]`), `tools/skills/checks.js`, và `docs-consistency.test.js` `P5-W2-04` (`P0-QA-2`, `P0-QA-3`).

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `playwright/tests/support/visual-craft-checks.ts` | Util | Tạo | `< 120` | ~95 |
| `playwright/tests/support/visual-craft-rules.ts` | Util | Tạo | `< 120` | ~105 |
| `playwright/tests/support/visual-craft-dom.ts` | Util (tùy chọn tách) | Tạo | `< 120` | ~90 |
| `playwright/deep-engine-tests/visual-craft.spec.ts` | Harness Spec | Tạo | ≤ 250 | ~150 |
| `playwright/deep-engine-tests/visual-craft.pages.ts` | Fixture HTML | Tạo | `< 150` | ~110 |
| `.agents/skills/qa-ui-review/SKILL.md` | Skill | Sửa | ≤ 240 | ~230 |
| `docs/automation-strategy.md` | Doc | Sửa | ≤ 200 | ~80 |

### B3. Contract & Schemas
- Export types & functions: `VisualCraftArchetype`, `VisualCraftOptions`, `VisualCraftViolation`, `VisualCraftReport`, `runVisualCraftChecks(page, options): Promise<VisualCraftReport>`, `expectVisualCraft(page, options): Promise<void>`.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Thời gian chạy 4 viewport trên fixture `< 5s`; zero flaky selectors.
- Ngân sách dòng support `< 120` dòng/file để xanh cả `qa:limits --strict` (trần module `250L`, vùng vàng `200L`) lẫn `master.py audit` (trần utils `150L`, vùng vàng `120L` khi đồng bộ sang repo app).

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- False positive trên thư viện UI (Radix/MUI), portal/dialog, dense CAD/NLE, avatar tròn, chữ tiếng Việt → áp đủ guard tại §A1/§A4 (`dialog`/`[role="dialog"]`/`[role="menu"]`, `fixed`/`absolute` z-index cao, workspace shell `main`/`aside`/`table`/`pre`/`canvas`/`video`, avatar `<= 48px`/`>= 50%`, `line-height >= 1.45`, `allowlist`).
- Rò rỉ trạng thái `reducedMotion` giữa các test song song → bọc `page.emulateMedia({ reducedMotion: 'reduce' })` trong `try/finally` khôi phục `reducedMotion: null`.
- Đụng glob `playwright/tests/support/visual-*.ts` trong `qa-ui-review/SKILL.md` → tách mô tả rõ `visual-assert/baseline/env.ts` (visual baseline regression) khỏi `visual-craft-checks/rules.ts` (DOM craft gate).

---

## C. Ma Trận Kiểm Thử

| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-04` | `TC-2.1` | `unit` | Yes | `playwright/deep-engine-tests/visual-craft.spec.ts` | Typecheck + ESLint (`^expect[A-Z]`, `HM-xx`) + `< 120L/file` (`npm run verify` + `npm run qa:ci`) |
| `AC-05` | `TC-2.2` | `e2e` | Yes | `playwright/deep-engine-tests/visual-craft.spec.ts` | Rejection case (slop fixture) + Positive case 4 viewports `1440/1024/768/390px` (`npm run test:deep-engine`) |
| `AC-06` | `TC-2.3` | `integration` | Yes | `playwright/deep-engine-tests/visual-craft.spec.ts` | Guards: empty/`h1`-only, `workspace`/`studio` CAD/NLE, portal/avatar/spinner/fade, tiếng Việt, `try/finally` + `npm run qa:ci` |

---

## D. Phạm Vi Dev Được Tự Quyết
- Chọn HTML inline qua `page.setContent(...)` hoặc tách `playwright/deep-engine-tests/visual-craft.pages.ts` (`< 150L`), và tách `playwright/tests/support/visual-craft-dom.ts` (`< 120L`) nếu `visual-craft-checks.ts` hoặc `visual-craft-rules.ts` tiệm cận 110 dòng (KHÔNG đặt HTML trong `playwright/tests/fixtures/`).

## E. Câu Hỏi Mở & Giả Định
- 0 câu hỏi chặn.

## F. Tiêu Chí Ra Phase
- [x] `TC-2.1` .. `TC-2.3`, `npm run verify`, `npm run test:deep-engine` (`playwright/`), và `npm run qa:ci` (root) PASS 100% kèm Evidence Block 5 yếu tố.
- [ ] `UAT-02` đạt `UAT ACCEPTED` (chờ Gate 3/4).
- [ ] Đồng bộ `visual-craft-checks.ts` / `visual-craft-rules.ts` (và `visual-craft-dom.ts` nếu có) sang `_Master_Process` theo `DEC-WAVE2-02` nếu áp dụng.

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Lệnh & Exit:** `npm run verify` (`playwright/`) `EXIT 0`; `npm run test:deep-engine` (`playwright/`) `EXIT 0` (`72 passed`, `HM-18` 3/3 PASS, `verdict=COMPLETE`); `npm run qa:ci` (root) `EXIT 0`; `python D:\_Master_Process\master.py verify D:\Principle_QA` `EXIT 0`.
- **Phạm vi:** `visual-craft-checks.ts` (78L), `visual-craft-dom.ts` (111L), `visual-craft-rules.ts` (115L), `visual-craft.pages.ts` (114L), `visual-craft.spec.ts` (84L), `docs/automation-strategy.md` (53L).
- **Môi trường / Unverified Scope:** 2026-12-20, Chromium headless (`1440/1024/768/390px`). Thiết bị vật lý iOS (virtual keyboard, safe-area, pinch-zoom) giữ `NOT_VERIFIED_EMULATION_ONLY`; Gate 3/4 (`UAT-02` sign-off) chờ duyệt độc lập; 0 commit/push.
