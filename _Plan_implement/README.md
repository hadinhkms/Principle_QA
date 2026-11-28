# Implementation Plans Dashboard — Principle QA

> **Cập nhật gần nhất:** 2026-11-29 (Stage 1 Plan Standardization & Audit)  
> **Chuẩn áp dụng:** Master Process (`.master_process/plan/README.md`, Prompt 19, `plan-check`, `plan-archive`).

---

## 1. 🚀 Đang triển khai (Active — Tự chủ trong `Principle_QA`)

| Plan ID | Kế hoạch | Trạng thái | Nguồn gốc |
|---|---|---|---|
| `PLAN-QA-20-hub-health-2026-11-07` | [plan-20-hub-health-maintenance/plan-overview.md](plan-20-hub-health-maintenance/plan-overview.md) | `IN_PROGRESS` (Phase 0 cục bộ & Phase 5 Đợt 1 xong; Phases 1–4 & Phase 5 Đợt 2–3 mở; Đợt 4 & Phase 2 decisions chờ Owner) | [20_HUB_HEALTH_MAINTENANCE_PLAN.md](20_HUB_HEALTH_MAINTENANCE_PLAN.md) |
| `PLAN-QA-19-hub-research-roadmap-2026-11-06` | [plan-19-qa-hub-research-roadmap/plan-overview.md](plan-19-qa-hub-research-roadmap/plan-overview.md) | `DRAFT` (chuẩn hoá từ roadmap gốc; 4 phases / 19 items — ưu tiên chạy sau Plan 20) | [19_QA_HUB_RESEARCH_IMPROVEMENT_ROADMAP.md](19_QA_HUB_RESEARCH_IMPROVEMENT_ROADMAP.md) |

## 2. ⏸️ Đang mở nhưng bị chặn một phần bởi Môi trường ngoài / Quyết định Owner

| Plan ID | Kế hoạch | Phần đã xong tại Hub | Phần bị chặn (Nhóm C) |
|---|---|---|---|
| `PLAN-QA-bug-hunting-gap-closure-2026-11-04` | [bug-hunting-gap-closure/plan-overview.md](bug-hunting-gap-closure/plan-overview.md) | Phases 0–4 static/local fixtures & `tools/ci/pr-impact.js`, `testing-health.js`; Phase 5 N/A product code | Owner decisions (`Q-003/Q-005/Q-009`), live app target 3× runs, hosted GitHub Actions PR run, owned product source |
| `PLAN-QA-17-tracking-analytics-2026-11-05` | [plan-17-tracking-analytics/plan-overview.md](plan-17-tracking-analytics/plan-overview.md) | Phases 1–3 (`qa-tracking-analytics` skill, `mixpanel-capture.ts`, HM-16, templates/tools); Phase 4 Desktop guest QC; Phase 5 SV rollout | Mixpanel MCP vùng EU (`mcp-eu.mixpanel.com`), duyệt comment Jira `JS-8939`, commit 2 repo satellite (`_Automation-Project`, `_SV_Automation`) |

## 3. 📋 Quy ước & Công cụ kiểm tra

- Kiểm tra cấu trúc plan trước khi thực thi: `python .master_process/master.py plan-check _Plan_implement/<slug>/plan-overview.md`
- Lưu trữ plan sau khi `DONE`: `python .master_process/master.py plan-archive _Plan_implement/<slug>/plan-overview.md`
- Các file roadmap gốc (`17_...`, `19_...`, `20_...`, `BUG_HUNTING_GAP_CLOSURE_ROADMAP.md`) được giữ nguyên theo Prompt 19 §5 và tham chiếu qua dòng `Nguồn gốc` trong từng `plan-overview.md`.

---

## 6. Lịch Sử Plan Đã Lưu Trữ (Archived Plans)

| Mã Plan | Tên Kế Hoạch | Thư Mục Lưu Trữ | Ngày Lưu Trữ |
|---|---|---|---|
| `10_QA_TRACEABILITY_AND_FRAMEWORK_ENHANCEMENT_PLAN` | [10_QA_TRACEABILITY_AND_FRAMEWORK_ENHANCEMENT_PLAN.md](archive/2026-09/plan-10-qa-traceability/10_QA_TRACEABILITY_AND_FRAMEWORK_ENHANCEMENT_PLAN.md) | `archive/2026-09/plan-10-qa-traceability` | 2026-11-29 |
| `11_FIX_SCAFFOLD_AND_CLOSE_FAIL_OPEN_GATES_PLAN` | [11_FIX_SCAFFOLD_AND_CLOSE_FAIL_OPEN_GATES_PLAN.md](archive/2026-09/plan-11-fix-scaffold-gates/11_FIX_SCAFFOLD_AND_CLOSE_FAIL_OPEN_GATES_PLAN.md) | `archive/2026-09/plan-11-fix-scaffold-gates` | 2026-11-29 |
| `12_INTERACTIVE_DX_DASHBOARD_AND_AUTOMATION_RECONCILER_PLAN` | [12_INTERACTIVE_DX_DASHBOARD_AND_AUTOMATION_RECONCILER_PLAN.md](archive/2026-09/plan-12-dx-dashboard-reconciler/12_INTERACTIVE_DX_DASHBOARD_AND_AUTOMATION_RECONCILER_PLAN.md) | `archive/2026-09/plan-12-dx-dashboard-reconciler` | 2026-11-29 |
| `13_SELF_EVOLVING_QA_SKILL_AND_SELECTIVE_LEARNING_PLAN` | [13_SELF_EVOLVING_QA_SKILL_AND_SELECTIVE_LEARNING_PLAN.md](archive/2026-10/plan-13-selective-learning/13_SELF_EVOLVING_QA_SKILL_AND_SELECTIVE_LEARNING_PLAN.md) | `archive/2026-10/plan-13-selective-learning` | 2026-11-29 |
| `plan-overview` | [plan-overview.md](archive/2026-10/plan-14-deep-test-engine/plan-overview.md) | `archive/2026-10/plan-14-deep-test-engine` | 2026-11-29 |
| `15_AUTOMATION_AND_DEEP_TESTING_SYNERGY_PLAN` | [15_AUTOMATION_AND_DEEP_TESTING_SYNERGY_PLAN.md](archive/2026-10/plan-15-deep-automation-synergy/15_AUTOMATION_AND_DEEP_TESTING_SYNERGY_PLAN.md) | `archive/2026-10/plan-15-deep-automation-synergy` | 2026-11-29 |
| `2026-10-29-ui-review-integration-audit` | [2026-10-29-ui-review-integration-audit.md](archive/2026-10/ui-reviews/2026-10-29-ui-review-integration-audit.md) | `archive/2026-10/ui-reviews` | 2026-11-29 |
| `PLAN-QA-16-2026-11-02` | [plan-overview.md](archive/2026-11/plan-16-testing-professionalization/plan-overview.md) | `archive/2026-11/plan-16-testing-professionalization` | 2026-11-29 |
| `PLAN-QA-18-skills-agents-alignment` | [18_SKILLS_AND_AGENTS_ALIGNMENT_PLAN.md](archive/2026-11/plan-18-skills-agents-alignment/18_SKILLS_AND_AGENTS_ALIGNMENT_PLAN.md) | `archive/2026-11/plan-18-skills-agents-alignment` | 2026-11-29 |
| `PLAN-QA-craft-anything-patterns-2026-11-28` | [plan-overview.md](archive/2026-11/craft-anything-patterns/plan-overview.md) | `archive/2026-11/craft-anything-patterns` | 2026-11-29 |
