# Implementation Plans Dashboard — Principle QA

> **Cập nhật gần nhất:** 2026-12-06 (**1 plan active**, 14/14 plan trước đã hoàn tất & archive)  
> **Chuẩn áp dụng:** Master Process (`.master_process/plan/README.md`, `plan-check`, `plan-archive`).  
> **Hạng mục ngoài phạm vi Hub:** [EXTERNAL_HANDOFFS.md](EXTERNAL_HANDOFFS.md) (remote GitHub, satellite repos `_Automation-Project` / `CarThings` / `Vieclam24h`, Mixpanel EU MCP, Jira `JS-8939`, app đích thật).

---

## 1. 🚀 Đang triển khai (Active)

| Mã Plan | Tên Kế Hoạch | Cấp Độ | Trạng Thái | File Overview |
|---|---|:---:|:---:|---|
| `PLAN-21-HUB-HARDENING-P0-P3` | Hub Hardening (P0 → P3) | `L2` | `PHASE0_3_DONE / READY_FOR_GATE4` | [plan-overview.md](plan-21-hub-hardening-p0-p3/plan-overview.md) |
| `PLAN-QA-karpathy-examples-2026-12-06` | QA Anti-Overengineering Examples | `L1` | `DRAFT` | [plan-overview.md](karpathy-examples-qa/plan-overview.md) |
| `PLAN-QA-uiux-aesthetic-upgrade-2026-12-19` | QA Aesthetic Critique & Browser Visual Craft Gate (`RES-52`) | `L3` | `DRAFT` | [plan-overview.md](uiux-aesthetic-upgrade/plan-overview.md) |

## 2. 📋 Quy ước & Công cụ kiểm tra

- Kiểm tra cấu trúc plan: `python .master_process/master.py plan-check _Plan_implement/archive/.../plan-overview.md`
- Toàn bộ file trong `_Plan_implement/archive/` được index SHA-256 trong [archive/index.json](archive/index.json).
- Hạng mục ngoài phạm vi repo `Principle_QA` được theo dõi tập trung tại [EXTERNAL_HANDOFFS.md](EXTERNAL_HANDOFFS.md).

---

## 3. Lịch Sử Plan Đã Lưu Trữ (Archived Plans — 14/14)

| # | Mã Plan | Tên Kế Hoạch | Thư Mục Lưu Trữ | Ngày Lưu Trữ |
|---|---|---|---|---|
| 1 | `10_QA_TRACEABILITY_AND_FRAMEWORK_ENHANCEMENT_PLAN` | [10_QA_TRACEABILITY_AND_FRAMEWORK_ENHANCEMENT_PLAN.md](archive/2026-09/plan-10-qa-traceability/10_QA_TRACEABILITY_AND_FRAMEWORK_ENHANCEMENT_PLAN.md) | `archive/2026-09/plan-10-qa-traceability` | 2026-11-29 |
| 2 | `11_FIX_SCAFFOLD_AND_CLOSE_FAIL_OPEN_GATES_PLAN` | [11_FIX_SCAFFOLD_AND_CLOSE_FAIL_OPEN_GATES_PLAN.md](archive/2026-09/plan-11-fix-scaffold-gates/11_FIX_SCAFFOLD_AND_CLOSE_FAIL_OPEN_GATES_PLAN.md) | `archive/2026-09/plan-11-fix-scaffold-gates` | 2026-11-29 |
| 3 | `12_INTERACTIVE_DX_DASHBOARD_AND_AUTOMATION_RECONCILER_PLAN` | [12_INTERACTIVE_DX_DASHBOARD_AND_AUTOMATION_RECONCILER_PLAN.md](archive/2026-09/plan-12-dx-dashboard-reconciler/12_INTERACTIVE_DX_DASHBOARD_AND_AUTOMATION_RECONCILER_PLAN.md) | `archive/2026-09/plan-12-dx-dashboard-reconciler` | 2026-11-29 |
| 4 | `13_SELF_EVOLVING_QA_SKILL_AND_SELECTIVE_LEARNING_PLAN` | [13_SELF_EVOLVING_QA_SKILL_AND_SELECTIVE_LEARNING_PLAN.md](archive/2026-10/plan-13-selective-learning/13_SELF_EVOLVING_QA_SKILL_AND_SELECTIVE_LEARNING_PLAN.md) | `archive/2026-10/plan-13-selective-learning` | 2026-11-29 |
| 5 | `PLAN-QA-14` | [plan-overview.md](archive/2026-10/plan-14-deep-test-engine/plan-overview.md) | `archive/2026-10/plan-14-deep-test-engine` | 2026-11-29 |
| 6 | `15_AUTOMATION_AND_DEEP_TESTING_SYNERGY_PLAN` | [15_AUTOMATION_AND_DEEP_TESTING_SYNERGY_PLAN.md](archive/2026-10/plan-15-deep-automation-synergy/15_AUTOMATION_AND_DEEP_TESTING_SYNERGY_PLAN.md) | `archive/2026-10/plan-15-deep-automation-synergy` | 2026-11-29 |
| 7 | `2026-10-29-ui-review-integration-audit` | [2026-10-29-ui-review-integration-audit.md](archive/2026-10/ui-reviews/2026-10-29-ui-review-integration-audit.md) | `archive/2026-10/ui-reviews` | 2026-11-29 |
| 8 | `PLAN-QA-16-2026-11-02` | [plan-overview.md](archive/2026-11/plan-16-testing-professionalization/plan-overview.md) | `archive/2026-11/plan-16-testing-professionalization` | 2026-11-29 |
| 9 | `PLAN-QA-17-tracking-analytics-2026-11-05` | [plan-overview.md](archive/2026-11/plan-17-tracking-analytics/plan-overview.md) | `archive/2026-11/plan-17-tracking-analytics` | 2026-11-29 |
| 10 | `PLAN-QA-18-skills-agents-alignment` | [18_SKILLS_AND_AGENTS_ALIGNMENT_PLAN.md](archive/2026-11/plan-18-skills-agents-alignment/18_SKILLS_AND_AGENTS_ALIGNMENT_PLAN.md) | `archive/2026-11/plan-18-skills-agents-alignment` | 2026-11-29 |
| 11 | `PLAN-QA-19-hub-research-roadmap-2026-11-06` | [plan-overview.md](archive/2026-11/plan-19-qa-hub-research-roadmap/plan-overview.md) | `archive/2026-11/plan-19-qa-hub-research-roadmap` | 2026-11-29 |
| 12 | `PLAN-QA-20-hub-health-2026-11-07` | [plan-overview.md](archive/2026-11/plan-20-hub-health-maintenance/plan-overview.md) | `archive/2026-11/plan-20-hub-health-maintenance` | 2026-11-29 |
| 13 | `PLAN-QA-bug-hunting-gap-closure-2026-11-04` | [plan-overview.md](archive/2026-11/bug-hunting-gap-closure/plan-overview.md) | `archive/2026-11/bug-hunting-gap-closure` | 2026-11-29 |
| 14 | `PLAN-QA-craft-anything-patterns-2026-11-28` | [plan-overview.md](archive/2026-11/craft-anything-patterns/plan-overview.md) | `archive/2026-11/craft-anything-patterns` | 2026-11-29 |
