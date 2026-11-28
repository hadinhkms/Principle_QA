# Implementation Plans Dashboard — Principle QA

> **Cập nhật gần nhất:** 2026-11-29 (Hoàn tất Stage 1 + Stage 2 Waves 1–3 — 100% hạng mục tự chủ tại Hub `Principle_QA` đã triển khai & qua gate)  
> **Chuẩn áp dụng:** Master Process (`.master_process/plan/README.md`, Prompt 19, `plan-check`, `plan-archive`).

---

## 1. 🚀 Đang triển khai (Active — 100% phần tự chủ tại Hub đã xong; chờ Nhóm C để đóng/archive)

| Plan ID | Kế hoạch | Trạng thái sau Stage 2 (Waves 1–3) | Nguồn gốc |
|---|---|---|---|
| `PLAN-QA-20-hub-health-2026-11-07` | [plan-20-hub-health-maintenance/plan-overview.md](plan-20-hub-health-maintenance/plan-overview.md) | `IN_PROGRESS` — **Phase 4 `DONE`** (`npm test` nhanh < 15s, HM-04/05 ổn định); **Phases 0, 1, 2, 3, 5** đã xong 100% phần tự chủ (deps/Node 24 CI, docs/nhãn, tách 11 file `tools/` đạt `audit 0 violations`, `--include=tools`, Đợt 1–3 rule consistency & XSS gate). Chỉ còn Nhóm C (`GAP-20-1..4`). | [20_HUB_HEALTH_MAINTENANCE_PLAN.md](20_HUB_HEALTH_MAINTENANCE_PLAN.md) |
| `PLAN-QA-19-hub-research-roadmap-2026-11-06` | [plan-19-qa-hub-research-roadmap/plan-overview.md](plan-19-qa-hub-research-roadmap/plan-overview.md) | `IN_PROGRESS` — **Phase 3** (`tools/skills/` + `npm run skills:check` zero-dep + CI gate + 5/5 tests) xong 100% phần Hub (`GAP-19-3 RESOLVED`); **Phase 1** (`docs/consumer-onboarding.md`, ma trận agent trung thực, offline smoke test) xong 3/4; **Phase 4** items 5–6 (AI/visual exploratory/opt-in & Test Pyramid 70/20/10 heuristic) xong. Chỉ còn Nhóm C (`GAP-19-1/2/4` & live multi-agent runtime smoke). | [19_QA_HUB_RESEARCH_IMPROVEMENT_ROADMAP.md](19_QA_HUB_RESEARCH_IMPROVEMENT_ROADMAP.md) |

## 2. ⏸️ Đang mở nhưng bị chặn một phần bởi Môi trường ngoài / Quyết định Owner

| Plan ID | Kế hoạch | Phần đã xong tại Hub | Phần bị chặn (Nhóm C) |
|---|---|---|---|
| `PLAN-QA-bug-hunting-gap-closure-2026-11-04` | [bug-hunting-gap-closure/plan-overview.md](bug-hunting-gap-closure/plan-overview.md) | Phases 0–4 static/local fixtures, `tools/ci/pr-impact.js`, `testing-health.js`, HM-14 & HM-04/05 ổn định; Phase 5 N/A product code (0 việc tự chủ còn lại tại Hub) | Owner decisions (`Q-003/Q-005/Q-009`), live app target 3× runs, hosted GitHub Actions PR run, owned product source (hoặc chốt đóng theo scope Hub) |
| `PLAN-QA-17-tracking-analytics-2026-11-05` | [plan-17-tracking-analytics/plan-overview.md](plan-17-tracking-analytics/plan-overview.md) | Phases 1–3 (`qa-tracking-analytics` skill, `mixpanel-capture.ts`, HM-16 Chromium, templates/tools); Phase 4 Desktop guest QC; Phase 5 SV rollout (0 việc tự chủ còn lại tại Hub; cache máy 2026-11-29 chỉ có `chromium-1255`, chưa có `firefox-1572`/`webkit-2388`) | Mixpanel MCP vùng EU (`mcp-eu.mixpanel.com`), duyệt comment Jira `JS-8939`, commit 2 repo satellite (`_Automation-Project`, `_SV_Automation`), `sendBeacon` Firefox/WebKit trên máy/CI có đủ trình duyệt |

## 3. 📌 Danh Mục Nhóm C (Chờ Owner / Consumer / Môi trường ngoài)

1. **Plan 20 (`GAP-20-1..4`):**
   - `GAP-20-1`: Chốt 10 quyết định đang mở trong `decisions.json` (7 `blocking`, đặc biệt `D-10` semantics `seed`).
   - `GAP-20-2`: Chốt việc áp dụng Rule 15 mặc định (`--strict`) cho `tools/` (hiện đã có opt-in `--include=tools` và 100% file `tools/` đạt `audit 0 violations`).
   - `GAP-20-3`: Chốt 7 xung đột chính sách Phase 5 Đợt 4 (quarantine, `test.skip`, selector priority, repro 2 vs 3, XSS `N/A`, `qa-ui-review`, `Q-01` vs `Q-001`).
   - `GAP-20-4`: Push nhánh lên remote, chạy CI GitHub Actions (Node 22/24, Actions Node 24) và merge/đóng PR `chore/gate-fix-node22` & `feat/bug-hunting-phase5-mutation-pilot`.
2. **Plan 19 (`GAP-19-1`, `GAP-19-2`, `GAP-19-4` + runtime ngoài):**
   - `GAP-19-1`: Chọn kênh phân phối chính thức cho consumer (sync nội bộ vs `npx skills` tùy chọn vs cả hai).
   - `GAP-19-2`: Đồng bộ semantics `seed` tại Hub điều phối (`_Automation-Project`, gắn `D-10`).
   - `GAP-19-4`: Khảo sát Consumer Owners về nhu cầu, SLO (perf/k6), topology (CDC/Pact) và pilot visual regression.
   - Live multi-agent runtime discovery smoke test trên Copilot, Claude Code, Codex, Gemini CLI thật.
3. **Plan 17 & Bug-Hunting Gap Closure:**
   - Plan 17: Nối Mixpanel MCP vùng EU (`mcp-eu.mixpanel.com`), duyệt comment Jira `JS-8939`, commit 2 repo satellite (`_Automation-Project`, `_SV_Automation`), xác minh `sendBeacon` Firefox/WebKit khi có đủ binary trình duyệt.
   - Bug-Hunting: Owner quyết định đóng dạng `SUPERSEDED / SCOPE_MOVED_TO_SATELLITE` (vì `REQ-001` là fixture demo Hub) hoặc cung cấp live app target + `Q-003/Q-005/Q-009` + hosted GitHub Actions PR run.

## 4. 📋 Quy ước & Công cụ kiểm tra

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
