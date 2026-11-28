# Craft-Anything Pattern Adoption (Principle QA) — Plan Overview

> **Plan ID:** `PLAN-QA-craft-anything-patterns-2026-11-28` · **Trạng thái:** `DONE` (2026-11-29) · **Baseline Commit:** `0dac5b2` · **Cấp độ:** L2  
> **Research Gate:** R1 inline (đối chiếu `storytold/craft-anything` ngày 2026-11-28; mở rộng Deep Test Engine & QA Skills)

---

## 1. Bối Cảnh & Mục Tiêu Kinh Doanh
- `Principle_QA` là QA Skills Hub cung cấp bộ chuẩn & Playwright support helpers cho các repo sản phẩm (`_Automation-Project`, `_SieuVietGroup`, `Design_Lab`).
- Rút 3 pattern kiểm thử thực chiến từ `craft-anything` (Đợt 2B): (1) Relational Assertions & quy tắc đỏ-trước-xanh-sau; (2) Screenshot luôn cặp đôi Accessibility Tree + Multi-state capture (menu/dialog/tab); (3) HAR Stand-in Mock server cục bộ có API truy vấn request đã nhận.

## 2. WBS & Dependency Graph
| Phase | Tên | Phụ thuộc | Chủ (BA / TL) | Trạng thái |
|---|---|---|---|---|
| 1 | [phase-1-qa-skills-and-helpers.md](phase-1-qa-skills-and-helpers.md) | `_Master_Process` Đợt 1 | @ba-agent / @tl-agent | `DONE` |

```text
_Master_Process Đợt 1 ──► Phase 1 (QA Skills + A11y-Screenshot Pair + HAR Stand-in Helper)
```

## 3. Research Impact
> Research Gate: R1 inline (tham chiếu `AGENTS.md` #21/#27–29, `web_page_states_capture`, `web_standin_*`, `a11y_floor.rs`).

| IMP | Chủ | Xử lý | Lý do | Áp dụng ở | Kiểm chứng |
|---|---|---|---|---|---|
| IMP-1 | BA | ADOPT | Giảm flaky test bằng assertion quan hệ & hostile-input sweep | Phase 1 / REQ-01 | unit/spec test |
| IMP-2 | TL | ADOPT | Ghép cặp PNG + A11y tree + multi-state capture trong Deep Engine | Phase 1 / REQ-02 | unit/spec test |
| IMP-3 | TL | ADOPT | Cô lập test UI/API bằng HAR stand-in server cục bộ | Phase 1 / REQ-03 | unit/spec test |

## 4. Checklist Tổng Thể
- [x] Gate 1 — Đạt `master.py plan-check` (`PLAN-CHECK: PASS (1 phase(s) checked)`)
- [x] Unit tests & Playwright smoke của 3 helper mới PASS (`HM-17`: `TC-01`–`TC-03` + `UAT-01` + `HM-09` 7/7 passed, `verdict=COMPLETE`), `npm run qa:check` & `playwright verify` PASS, không vỡ `evidence-manifest`
