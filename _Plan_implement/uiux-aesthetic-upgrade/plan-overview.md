# QA Aesthetic Critique & Browser Visual Craft Gate — Plan Overview

> **Plan ID:** `PLAN-QA-uiux-aesthetic-upgrade-2026-12-19` · **Revision:** `R2` (`DEC-WAVE2-03`) · **Baseline:** `377d032` · **Cấp độ:** L3  
> **Trạng thái:** `IMPLEMENTED — READY FOR GATE 3/4`  
> **Research:** `RES-52` (`PASS`) · `D:\_Master_Process\research\RES-50-uiux-aesthetic-skills\report.md`

---

## 1. Bối Cảnh & Mục Tiêu Kinh Doanh
- `Principle_QA` hiện có:
  - `.agents/skills/qa-ui-review/references/ui-review-rubric.md` (116 dòng, **5 nhóm A–E, 19 mục**, trong đó mục 16–19 là Dashboard/Data Grid/Workflows; `qa-ui-review/SKILL.md` đang dẫn `the 19-point rubric`).
  - `.agents/skills/qa-user-perspective` (persona, 4 câu cognitive walkthrough, 10 heuristic Nielsen, checklist design & Dashboard/Admin trong `references/personas-and-heuristics.md`, mã `UXF-xx` thang `0–4`).
  - `playwright/tests/support/ui-checks.ts` (overflow, occlusion, broken images, interactive names), `a11y-flows.ts` / `a11y-scan.ts` / `a11y-screenshot-pair.ts`, `evidence.ts`, và `visual-assert/baseline/env.ts` (opt-in visual baseline regression).
- Khoảng trống lớn: QA hiện chỉ bắt được lỗi "vỡ khung / hỏng nút", **chưa bắt được giao diện nặng tải nhận thức (cognitive overload), mùi AI-slop, hay mất nhất quán thị giác** (bo góc ảnh lệch nhau, độ dài dòng khó đọc, header quá tải link, chữ xám chìm trên nền màu).
- Mục tiêu: Mở rộng rubric lên **Section F — Aesthetic Craft & Anti-AI-Slop (mục 20)** (giữ nguyên Mục 1–19, cập nhật `qa-ui-review/SKILL.md` sang `the 20-point rubric`), bổ sung Cognitive Load 8 mục (ánh xạ `UXF-xx`) vào `qa-user-perspective`, và xây Playwright Visual Craft Gate theo chuẩn thực chiến từ `pbakaus/impeccable` (`SRC-48`, Apache-2.0) và `Leonxlnx/taste-skill` (`SRC-49`, MIT) + nguyên lý clean-room grayscale-first.

## 2. WBS & Dependency Graph
| Phase | Tên | Phụ thuộc | Chủ (BA / TL) | Trạng Thái |
|---|---|---|---|---|
| 1 | [phase-1-aesthetic-critique-rubric.md](phase-1-aesthetic-critique-rubric.md) | — | @ba / @tl | `IMPLEMENTED — READY FOR GATE 3/4` |
| 2 | [phase-2-browser-visual-craft-gate.md](phase-2-browser-visual-craft-gate.md) | Phase 1 | @ba / @tl | `IMPLEMENTED — READY FOR GATE 3/4` |

```text
Phase 1 (Section F Rubric & Cognitive Load Skills) ──► Phase 2 (Playwright Visual Craft Gate & SARIF CI)
```

## 3. Research Impact
> Research: `RES-52` · `D:\_Master_Process\research\RES-50-uiux-aesthetic-skills\report.md`

| IMP | Chủ | Xử lý | Lý do | Áp dụng ở | Kiểm chứng |
|---|---|---|---|---|---|
| `IMP-4` | BA/TL | ADOPT | Mở rộng Section F (mục 20), Cognitive Load 8 mục (ánh xạ `UXF-xx`), phân loại `UI-SLOP-xx` (`P0–P3`, gắn Rule 14), grayscale-first, và Playwright Visual Craft Gate (`runVisualCraftChecks` / `expectVisualCraft`, `1440/1024/768/390`, guard CAD/NLE & tiếng Việt). | Phase 1 & Phase 2 | `TC-1.1..2.3` |
| `IMP-1` | TL | REJECT | Registry nguồn thuộc `Design_Lab`; `Principle_QA` chỉ dẫn chiếu Legal Firewall từ `Design_Lab`. | — | — |
| `IMP-2` | BA | REJECT | Tri thức Craft Floor & Steering Verbs đặt tại `Design_Lab` (Hub không nhân bản knowledge thiết kế). | — | — |
| `IMP-3` | BA | REJECT | Nâng cấp Prompt A2 thuộc `_Master_Process`. | — | — |
| `IMP-5` | TL | REJECT | Nâng cấp `frontend-engineering` thuộc `Principle_developer`. | — | — |
| `IMP-6` | BA | REJECT | Plan ứng dụng đặt tại từng repo sản phẩm. | — | — |

## 4. Điều Kiện Mang Theo
- **Legal Firewall:** Giữ nguyên ngôn ngữ nội bộ clean-room; 0 copy text từ `kasonye/ui-aesthetics-skill` và không dùng `extension/walks/consent-rules.js`.
- **Cổng Kiến Trúc & Ranh Giới (`DEC-WAVE2-03`):**
  - Không đặt self-check spec trong `playwright/tests/` (tránh gãy `qa:boundary`, `eslint`, `qa:gaps`/`qa:drift`): Phase 1 test đặt tại `tools/skills/aesthetic-rubric.test.js`; Phase 2 harness đặt tại `playwright/deep-engine-tests/visual-craft.spec.ts` (`HM-xx - <mô tả>`).
  - Chuẩn tên export `runVisualCraftChecks` & `expectVisualCraft` (0 hàm `assert*`, khớp ESLint `^expect[A-Z]`, `tools/skills/checks.js`, `docs-consistency.test.js` `P5-W2-04`); giữ `visual-craft-*.ts < 120` dòng/file (xanh cả `qa:limits --strict` 250L/200L module và `master.py audit` 150L/120L utils).
  - Trong `.agents/skills/*`: cấm link thoát repo và backtick `scripts/...` không tồn tại cục bộ; bảo toàn `Q-001` & `Pass / Risk / Fail / Not verified / N/A`. Trong `docs/automation-strategy.md` (`ship`): cấm tham chiếu `_Plan_implement/` (`own`).

## 5. Checklist Tổng Thể
- [x] Gate 1 & Gate 2 R2 — 3 file plan đạt `master plan-check` và review `Principal-BA` + `Tech-Lead`
- [x] Phase 1 & Phase 2 triển khai xong (`IMPLEMENTED — READY FOR GATE 3/4`) với `npm run qa:ci`, `npm run verify`, `npm run test:deep-engine` (72/72 PASS), `master.py verify` PASS
- [ ] Gate 3/4 sign-off (UAT & QA release sign-off — chờ Reviewer/Lead ký)
- [ ] Đồng bộ `qa-ui-review` & `visual-craft-checks/rules` sang `_Master_Process` (theo `DEC-WAVE2-02` khi áp dụng)
- [ ] `master plan-archive` sau khi hoàn tất
