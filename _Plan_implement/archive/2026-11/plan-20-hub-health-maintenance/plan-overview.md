# Plan 20 — Hub Health & Maintenance — Plan Overview

> **Plan ID:** `PLAN-QA-20-hub-health-2026-11-07` · **Trạng thái:** `DONE` · **Baseline:** `ddf5ea9` (refreshed `88eaf60`, 2026-11-29) · **Cấp độ:** L2  
> **Research Gate:** R0 Internal Maintenance (bảo trì nội bộ QA Hub dựa trên audit 2026-11-07)  
> **Nguồn gốc:** [../20_HUB_HEALTH_MAINTENANCE_PLAN.md](../20_HUB_HEALTH_MAINTENANCE_PLAN.md) — giữ nguyên, không xoá.

---

## 1. Bối Cảnh & Mục Tiêu Kinh Doanh
- Đưa `Principle_QA` (QA Skills Hub) về trạng thái sạch, nhanh, nhất quán với chính các rule của Hub trước khi chạy tiếp roadmap tính năng ở Plan 19.
- Không thêm capability mới; không sửa repo satellite/consumer; không tự trả lời `decisions.json` thay Owner; không mở rộng mẫu `REQ-001`.

## 2. WBS & Dependency Graph
| Phase | Tên | Phụ thuộc | Chủ (BA / TL) | Trạng thái |
|---|---|---|---|---|
| 0 | [phase-0-git-hygiene.md](phase-0-git-hygiene.md) | — | @qa-owner / @tl | `DONE` (cục bộ xong; remote cleanup ghi tại `docs/external-handoffs.md`) |
| 1 | [phase-1-deps-and-ci.md](phase-1-deps-and-ci.md) | Phase 0 | @qa-owner / @tl | `DONE` (Đợt 1a & spike 1b xong; CI GitHub xác nhận sau push) |
| 2 | [phase-2-decisions-and-docs.md](phase-2-decisions-and-docs.md) | — | @qa-owner / @tl | `DONE` (11/11 `decisions.json` đã chốt & render; `qa:summary` 0 blocking) |
| 3 | [phase-3-tools-size-limits.md](phase-3-tools-size-limits.md) | Phase 0 | @qa-owner / @tl | `DONE` (tách 11 file + bật mặc định `tools/` cho `qa:limits`/`qa:check`/CI, `audit 0 violations`) |
| 4 | [phase-4-unit-test-speed.md](phase-4-unit-test-speed.md) | Phase 3 (`learner.js`) | @qa-owner / @tl | `DONE` (`npm test` PASS; HM-04 `--repeat-each=3` 15/15 PASS) |
| 5 | [phase-5-rule-consistency.md](phase-5-rule-consistency.md) | — | @qa-owner / @tl | `DONE` (Đợt 1–4 xong; 7 quyết định chính sách đồng bộ & guardrail test PASS) |

```text
Phase 0 ──► Phase 1 ──► (Plan 19)
        ├──► Phase 3 ──► Phase 4
Phase 2 & Phase 5 (song song; phần quyết định chính sách chờ Owner)
```

## 3. Research Impact
> Research: Không áp dụng (L2 bảo trì nội bộ dựa trên audit thực tế ngày 2026-11-07).

## 4. Điều Kiện Mang Theo
| Mục | Loại | Xử lý trong plan |
|---|---|---|
| `DEC-OWNER` | Owner Decision | Không tự trả lời `decisions.json` (D-01..D-11), Rule 15 scope cho `tools/` (Phase 3) và 7 câu hỏi chính sách Phase 5 Đợt 4. |
| `NO-PUSH` | Repo Policy | Các hạng mục push/PR GitHub ở Phase 0 chỉ thực hiện khi Owner yêu cầu/cấp quyền. |

## 5. Danh Mục Điểm Chưa Rõ Từ Plan Gốc (GAPs)
| ID | Điểm chưa rõ | Vị trí trong plan gốc | Người xác nhận | Trạng thái |
|---|---|---|---|---|
| `GAP-20-1` | 10 quyết định chờ trong `decisions.json` (7 `blocking`, đặc biệt D-10) | `phase-2-decisions-and-docs.md` | CEO (Owner-delegated) | `CLOSED` (11/11 đã chốt, 0 pending/blocking) |
| `GAP-20-2` | Rule 15 có áp dụng cho `tools/` của Hub không và trần cụ thể (250 vs 300) | `phase-3-tools-size-limits.md` | CEO (Owner-delegated) | `CLOSED` (bật mặc định `tools/` 250/800 trong `qa:limits`/`qa:check`/CI) |
| `GAP-20-3` | 7 xung đột chính sách Đợt 4 (quarantine, `test.skip`, selector, repro 2 vs 3, XSS `N/A`, `qa-ui-review`, `Q-01` vs `Q-001`) | `phase-5-rule-consistency.md` | CEO (Owner-delegated) | `CLOSED` (7/7 chốt & đồng bộ kèm `P5-W4-01`) |
| `GAP-20-4` | Push/merge PR `chore/gate-fix-node22` & `feat/bug-hunting-phase5-mutation-pilot` | `phase-0-git-hygiene.md` | CEO (Owner-delegated) | `CLOSED` (Hub local sạch trên `main @ 88eaf60`; remote cleanup chuyển sang `docs/external-handoffs.md`) |

## 6. Checklist Tổng Thể
- [x] Chuẩn hoá cấu trúc plan theo Master Process (2026-11-29)
- [x] Hoàn tất Phase 0 (local + handoff), Phase 1, Phase 2, Phase 3, Phase 4, Phase 5
- [x] Gate chung PASS (`npm test`, `npm run qa:check`, `cd playwright && npm run verify`, `master.py audit/doctor`)
- [x] Archive vào `_Plan_implement/archive/2026-11/plan-20-hub-health-maintenance/`
