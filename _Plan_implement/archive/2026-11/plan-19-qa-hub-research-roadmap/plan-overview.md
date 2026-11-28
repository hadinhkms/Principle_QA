# Plan 19 — QA Hub Research & Improvement Roadmap — Plan Overview

> **Plan ID:** `PLAN-QA-19-hub-research-roadmap-2026-11-06` · **Trạng thái:** `DONE` (100% phạm vi Hub hoàn tất; các hạng mục ngoài repo chuyển sang [../../../EXTERNAL_HANDOFFS.md](../../../EXTERNAL_HANDOFFS.md)) · **Baseline:** `ddf5ea9` (chuẩn hoá 2026-11-29 @ `88eaf60`) · **Cấp độ:** L3  
> **Research Gate:** R0 Internal Hub Research (đối chiếu 2026-11-06: Agent Skills Spec, Vercel Skills CLI, Testomatio AI Skills, Microsoft Playwright CLI & `docs/testing-capability-inventory.md`)  
> **Nguồn gốc:** [./19_QA_HUB_RESEARCH_IMPROVEMENT_ROADMAP.md](./19_QA_HUB_RESEARCH_IMPROVEMENT_ROADMAP.md) — giữ nguyên, không xoá.

---

## 1. Bối Cảnh & Mục Tiêu Kinh Doanh
- Phát triển `Principle_QA` thành nguồn chuẩn dùng chung cho QA skills, quy trình và tooling của nhiều repo sản phẩm; không xem `REQ-001` mẫu trong Hub là backlog sản phẩm.
- Giải quyết 5 khoảng trống có bằng chứng từ research 2026-11-06: (1) onboarding/provenance consumer, (2) gate kiểm tra chất lượng toàn bộ skill catalog, (3) `seed` manifest khớp runtime sync, (4) kiểm chứng skill ở consumer, (5) tiêu chí rollout opt-in cho capability mở rộng.

## 2. WBS & Dependency Graph
| Phase | Tên | Phụ thuộc | Chủ (BA / TL) | Trạng thái |
|---|---|---|---|---|
| 1 | [phase-1-onboarding-and-release.md](phase-1-onboarding-and-release.md) | Plan 20 | @qa-ba / @qa-tl | `DONE` (`docs/consumer-onboarding.md`, kênh phát hành chính + `npx skills` opt-in, offline smoke test) |
| 2 | [phase-2-seed-ship-runtime.md](phase-2-seed-ship-runtime.md) | Plan 20, `D-10` | @qa-ba / @qa-tl | `DONE` (ngữ nghĩa `seed` đồng bộ 100% tại Hub + test `TC-19-P2-01`; phần `_Automation-Project` chuyển `docs/external-handoffs.md`) |
| 3 | [phase-3-skills-catalog-gate.md](phase-3-skills-catalog-gate.md) | Plan 20 | @qa-ba / @qa-tl | `DONE` (`tools/skills/`, `npm run skills:check`, CI gate, 6/6 tests; live runtime discovery chuyển `docs/external-handoffs.md`) |
| 4 | [phase-4-capability-extensions.md](phase-4-capability-extensions.md) | Phases 1–3 + consumer demand | @qa-ba / @qa-tl | `DONE` (chốt governance opt-in / zero-bloat tại `docs/testing-capability-inventory.md` & Test Pyramid heuristic) |

```text
Plan 20 ──► Phase 1 (Onboarding/Release) ──► Phase 2 (Seed/Ship Runtime) ──► Phase 4 (Capabilities)
       └──► Phase 3 (Skills Catalog Gate — chạy độc lập trong Hub)
```

## 3. Research Impact
> Research: R1 inline (2026-11-06) · `docs/testing-capability-inventory.md`

| IMP | Chủ | Xử lý | Lý do | Áp dụng ở | Kiểm chứng |
|---|---|---|---|---|---|
| `IMP-19-1` | BA | ADOPT | Chuẩn hoá kênh cài/cập nhật/pin version cho consumer theo mẫu Testomatio & Vercel CLI | Phase 1 / REQ-19-P1 | Smoke test consumer sạch |
| `IMP-19-2` | TL | ADOPT | Đảm bảo semantics `seed` khớp runtime sync tại Hub | Phase 2 / REQ-19-P2 | Sync test trên fixture consumer |
| `IMP-19-3` | TL | ADOPT | Thêm gate `skills:check` theo Agent Skills Spec kiểm frontmatter, link, command | Phase 3 / REQ-19-P3 | Unit test + CI gate |
| `IMP-19-4` | BA | ADAPT | Capability mới (visual, perf, CDC, AI visual) chỉ mở rộng dạng opt-in theo nhu cầu consumer | Phase 4 / REQ-19-P4 | Bảng nhu cầu & pilot criteria |

## 4. Điều Kiện Mang Theo
| Mục | Loại | Xử lý trong plan |
|---|---|---|
| `CON-19-1` | Scope | Không mở rộng `REQ-001` sign-in như yêu cầu sản phẩm; không ép thêm dependency nặng mặc định. |
| `CON-19-2` | Consumer Access | Không sửa repo consumer/satellite khi chưa có yêu cầu & quyền truy cập; smoke test dùng fixture consumer độc lập trước. |

## 5. Danh Mục Điểm Chưa Rõ Từ Plan Gốc (GAPs)
| ID | Điểm chưa rõ | Vị trí trong plan gốc | Người xác nhận | Trạng thái |
|---|---|---|---|---|
| `GAP-19-1` | Chọn kênh phát hành chính: sync nội bộ, `npx skills` tùy chọn hay cả hai | Phase 1 item 3 | CEO (Owner-delegated) | `CLOSED` (sync nội bộ chính; `npx skills` opt-in, không thêm build nặng) |
| `GAP-19-2` | Hướng xử lý `seed` tại Hub điều phối (`_Automation-Project`): copy-if-missing hay đổi tên/docs | Phase 2 item 1–2 (liên quan `D-10`) | CEO (Owner-delegated) | `CLOSED` (đồng bộ ngữ nghĩa `seed` tại Hub + `TC-19-P2-01`; handoff `_Automation-Project` tại `docs/external-handoffs.md`) |
| `GAP-19-3` | Chọn validator `skills:check`: zero-dep nội bộ hay pin `skills-ref validate` | Phase 3 item 3 | TL | `RESOLVED` (`TECH-19-P3-01`: zero-dep Node core trong `tools/skills/`) |
| `GAP-19-4` | Nhu cầu thực tế và SLO/topology từ các repo consumer cho visual/perf/CDC | Phase 4 items 1–4 | CEO (Owner-delegated) | `CLOSED` (chốt governance opt-in/zero-bloat tại `docs/testing-capability-inventory.md`) |

## 6. Checklist Tổng Thể
- [x] Chuẩn hoá roadmap gốc thành 4 phase chuẩn Master Process (2026-11-29; giữ đủ 19/19 items)
- [x] Phase 3 (`skills:check` zero-dep, CI gate, unit tests) hoàn tất toàn bộ phần tự chủ tại Hub
- [x] Phase 1 (onboarding docs, kênh phát hành chính + `npx skills` opt-in, consumer smoke test) & Phase 4 (opt-in/zero-bloat governance) hoàn tất
- [x] Giải quyết `GAP-19-1`, `GAP-19-2` (`D-10`), `GAP-19-4` & chuyển mục ngoài repo sang `docs/external-handoffs.md`
- [x] Archive vào `_Plan_implement/archive/2026-11/plan-19-qa-hub-research-roadmap/`
