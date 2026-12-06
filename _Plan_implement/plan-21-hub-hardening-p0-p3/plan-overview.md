# Plan 21 — Hub Hardening (P0 → P3) — Plan Overview

> **Plan ID:** `PLAN-21-HUB-HARDENING-P0-P3` · **Trạng thái:** `GATE2_LOCKED / READY_FOR_EXECUTION`  
> **Gate 2 Review:** `Tech-Lead: PASS_WITH_NOTES` · `Principal-QA: PASS_WITH_NOTES` (0 Blocker; toàn bộ Notes đã tích hợp)  
> **Repo:** `D:\Principle_QA` · **Baseline:** `d139c27` · **Cấp độ:** `L2`  
> **Owner:** `@qa-owner` / `@principal-ba` · **Execution Order:** `Phase 0 → Phase 1 → Phase 2 → Phase 3`  
> **Research Gate:** R0 Internal Maintenance (bảo trì, sửa lỗi thực tế & hardening nội bộ QA Hub)

---

## 1. Bối Cảnh, Mục Tiêu & Phạm Vi
- **Executive Summary:** Đóng toàn bộ lỗ hổng P0–P3 phát hiện sau audit Hub `D:\Principle_QA`: gỡ blocker `skills:check` fail (P0), khắc phục deprecation Node 24 + nâng cấp `pr-impact` + phủ lint/typecheck `visual.config.ts` + dọn file nháp AI + đồng bộ gate CI (P1), chuẩn hóa docs/skills/regex ID 4+ chữ số/`decisions` API (P2), và rà soát handoffs + lockfile `npm ci` (P3).
- **Scope In:** Toàn bộ file trong `D:\Principle_QA` gồm `.agents/skills/`, `tools/`, `playwright/`, `.github/workflows/playwright.yml`, `package.json`, `docs/`, `README.md`, `_Plan_implement/`.
- **Scope Out:**
  - **Không `git push` / tạo PR / xóa remote branch** khi chưa có xác nhận trực tiếp từ Owner (`NO-PUSH`).
  - **Không tự sửa `config/quality-policy.json`** hay nới lỏng trần dòng / rule kiểm tra của Master Process (`NO-POLICY-EDIT`).
  - **Không sửa repo satellite/consumer** (`_Automation-Project`, `CarThings`, `Vieclam24h`) và không chỉnh sửa các hạng mục ngoài Hub tại `_Plan_implement/EXTERNAL_HANDOFFS.md` (chỉ cập nhật trạng thái/owner).

---

## 2. Quyết Định Kiến Trúc (ADR-01..ADR-04)

| ADR | Hạng mục | Quyết định đã chọn | Phương án loại bỏ & Lý do |
|---|---|---|---|
| `ADR-01` | P0 (`skills:check`) | Xóa thư mục rỗng `.agents/skills/qa-security-testing/` (Phương án B), giữ catalog 9 skills sạch. | Loại bỏ viết vội `SKILL.md` vì trùng phạm vi với `qa-api-testing` & `docs/security-test-matrix.md`. |
| `ADR-02` | P1.1 (Node 24) | Thêm `resolvePlaywrightCli(projectDir)` trong `tools/qa/lib/sources-playwright-list.js`, gọi `execFileSync(process.execPath, [cliPath, ...])`, bỏ hẳn `shell: true` & `npx`. | Loại bỏ giữ `npx` + `shell: true` vì kích hoạt Node 24 `[DEP0190]` và rủi ro shell injection trên Windows. |
| `ADR-03` | P1.2 (`pr-impact`) | Tách `tools/ci/pr-impact-graph.js` (~110L) khỏi `tools/ci/pr-impact.js` (~110L); đọc `qa.config.json`, resolve alias `playwright/tsconfig.json` (`@pages/*`, `@fixtures/*`, `@support/*`, `@data/*`, `@api/*`) + barrel `index.ts`, dựng reverse-import graph 1 lần $O(V+E)$. | Loại bỏ dồn thêm logic vào `pr-impact.js` (chạm vùng vàng 200L Rule 15) và quét lặp $O(V^2)$ theo từng file. |
| `ADR-04` | P1.5 & P2.2 | Thêm `qa:matrix:check` + `qa:ci` đồng bộ 1 nguồn sự thật với CI job `traceability` (gộp `skills:check` vào `qa:check`); refactor `tools/decisions/index.js` xuất `loadDecisions(root)` / `runDecisions({ root, argv })` / `main()` không gọi `process.exit(2)` khi import. | Loại bỏ nhân bản lệnh giữa `package.json` và `playwright.yml` và giữ CLI side-effect khi import unit test. |

---

## 3. Rule 15 Line-Limit Budget

| File Path | Loại | Trần (Vàng 80%) | Hiện tại → Dự kiến | Ghi chú Rule 15 |
|---|---|:---:|:---:|---|
| `tools/qa/lib/sources-playwright-list.js` | Module | 250 (200) | 69 → ~95 | Thêm `resolvePlaywrightCli`, dưới vùng vàng |
| `tools/qa/lib/sources-playwright-list.test.js` | Test | 800 (640) | Mới → ~120 | Unit test Node 24 không `[DEP0190]` + lỗi thiếu CLI |
| `tools/ci/pr-impact.js` | Module | 250 (200) | 104 → ~110 | Chủ động tách graph sang `pr-impact-graph.js` |
| `tools/ci/pr-impact-graph.js` | Module | 250 (200) | Mới → ~110 | Resolve `qa.config.json`, tsconfig aliases, barrel, $O(V+E)$ |
| `tools/ci/pr-impact.test.js` | Test | 800 (640) | 73 → ~200 | Bổ sung case alias, barrel, reverse-graph |
| `playwright/eslint.config.mjs` | Module | 250 (200) | 164 → 165 | Sửa nhỏ +1 dòng đưa `visual.config.ts` vào type-aware |
| `.github/workflows/playwright.yml` | Workflow | N/A | 253 → ~255 | Đồng bộ job `traceability` với `qa:ci` |
| `tools/qa/lib/sources-constants.js` | Module | 250 (200) | 176 → ~185 | Fix typo `'describe'`, export tập trung `RE_*` (`\d{3,}`), < 200L |
| `tools/qa/lib/sources-req-tc.js` | Module | 250 (200) | 191 → ≤195 | Chỉ sửa nhỏ ≤5 dòng thay regex inline bằng import `RE_*` |
| `tools/qa/lib/sources-playwright.js` | Module | 250 (200) | ~150 → ~152 | Import `RE_*` (`\d{3,}`) tại L114 |
| `tools/qa/lib/commands-gaps-req.js` | Module | 250 (200) | 139 → ~140 | Cập nhật thông báo L54 thành tối thiểu 3 chữ số (không dùng regex) |
| `tools/qa/lib/sources.test.js` | Test | 800 (640) | 460 → ~490 | Đổi `nearMiss` L337-346 sang `AC-12` + thêm positive `REQ/AC/TC-1000` |
| `tools/qa/docs-consistency.test.js` | Test | 800 (640) | 321 → ~345 | Bổ sung check broken relative link & chặn link `ship→own` |
| `tools/decisions/index.js` | Module | 250 (200) | 121 → ~165 | Tách `loadDecisions`/`runDecisions`/`main`, dưới vùng vàng |
| `tools/decisions/index.test.js` | Test | 800 (640) | 529 → 529 | Giữ nguyên subprocess tests (tránh chạm vùng vàng 640L) |
| `tools/decisions/index-api.test.js` | Test | 800 (640) | Mới → ~120 | Tạo thẳng cho in-process unit tests `loadDecisions`/`runDecisions` |

---

## 4. WBS, Phase Map & Dependency Graph

| Phase | Sub-Plan | Ưu tiên | Phụ thuộc | Chủ (BA / TL) | Trạng thái |
|---|---|:---:|---|---|:---:|
| 0 | [phase-0-p0-blocker.md](phase-0-p0-blocker.md) | P0 | — | `@principal-ba` / `@tl` | `DONE` |
| 1 | [phase-1-p1-tools-playwright.md](phase-1-p1-tools-playwright.md) | P1 | Phase 0 | `@principal-ba` / `@tl` | `LOCKED` |
| 2 | [phase-2-p2-skills-docs-maintainability.md](phase-2-p2-skills-docs-maintainability.md) | P2 | Phase 1 | `@principal-ba` / `@tl` | `LOCKED` |
| 3 | [phase-3-p3-handoffs-deps.md](phase-3-p3-handoffs-deps.md) | P3 | Phase 2 | `@principal-ba` / `@tl` | `LOCKED` |

```text
Phase 0 (P0 Blocker) ──► Phase 1 (P1 Tools & Playwright) ──► Phase 2 (P2 Skills/Docs/Tools) ──► Phase 3 (P3 Handoffs & Deps)
```

---

## 5. Research Impact & Điều Kiện Mang Theo
> Research: Không áp dụng (L2 bảo trì & hardening nội bộ dựa trên kiểm định thực tế repo `D:\Principle_QA`).

| Mục | Loại | Xử lý trong plan |
|---|---|---|
| `NO-PUSH` | Repo Policy | Mọi thao tác `git push` / PR / dọn remote branch chỉ chạy khi Owner xác nhận rõ. |
| `NO-POLICY-EDIT` | Governance | Giữ nguyên `config/quality-policy.json`; giải quyết giới hạn dòng bằng tách module theo Rule 15. |
| `BOUNDARY-SHIP` | Hub Boundary | Mọi link trong `docs/` (nhóm `ship`) không trỏ vào file `_Plan_implement/` (nhóm `own`) để consumer không broken link. |

---

## 6. Global Exit Criteria & Gate Checklist
- [ ] **Gate 1 (Plan Check):** Tất cả 5 file plan ≤ 200 dòng và `plan-check` đạt Exit `0`.
- [ ] **Gate 2 (Contract Lock):** BA + Tech Lead + QA duyệt ADR-01..ADR-04, AC/TC và Line-Limit Budget.
- [ ] **Gate 3 (Code Review):** Độc lập soát code Phase 0 → Phase 3, tuân thủ Rule 15, không mã mồ côi, không regression.
- [ ] **Gate 4 (QA Verification):** `npm run qa:ci`, `npm test`, `cd playwright && npm run verify && npm run test:deep-engine` pass 100% kèm Evidence Block 5 yếu tố.
- [ ] **Gate 4.5 (UAT & Archive):** Owner nghiệm thu, cập nhật `_Plan_implement/README.md` và chạy `master plan-archive` khi đóng plan.
