# Plan 17 — Tracking & Analytics Review (Mixpanel) — Plan Overview (Standardized Index)

> **Plan ID:** `PLAN-QA-17-tracking-analytics-2026-11-05` · **Trạng thái:** `PARTIAL / BLOCKED` (Phases 1–3 tại Hub `DONE`; Phases 4–5 hoàn tất phần QC/rollout, còn 3 việc chờ Owner/môi trường ngoài)  
> **Baseline:** `bc64c08` (chuẩn hoá 2026-11-29 @ `b763275`) · **Cấp độ:** L2  
> **Research:** Không áp dụng (L2 — quy tắc chọn nguồn đã chốt với Owner 2026-11-05)  
> **Nguồn gốc:** [../17_TRACKING_ANALYTICS_SKILL_PLAN.md](../17_TRACKING_ANALYTICS_SKILL_PLAN.md) — giữ nguyên, không xoá.

---

## 1. Phân Tách Rõ Trạng Thái (Hub Đã Xong vs Tự Chủ Còn Lại vs Bị Chặn Ngoài Repo)

| Phase | File chi tiết | Trạng thái | Đã xong tại Hub | Tự chủ còn lại tại Hub (Stage 2) | Bị chặn bởi Owner / Môi trường ngoài (Nhóm C) |
|---|---|---|---|---|---|
| 1 | [phase-1-skill.md](phase-1-skill.md) | `DONE` | Skill `qa-tracking-analytics`, checklist `TR-01..TR-72`, `report-catalog`, `flow-capture-guide`, template báo cáo, README + copilot-instructions | Không còn | Không có |
| 2 | [phase-2-playwright-capture-helper.md](phase-2-playwright-capture-helper.md) | `DONE` (Chromium) | `playwright/tests/support/mixpanel-capture.ts` + `playwright/deep-engine-tests/mixpanel-capture.spec.ts` (HM-16, 6/6 pass, 18/18 ×3) | Không còn ở cục bộ (cache máy 2026-11-29 chỉ có `chromium-1255` khớp Playwright 1.65.1; `firefox-1572`/`webkit-2388` chưa cài nên hoãn `sendBeacon` cross-browser sang CI/máy có đủ trình duyệt) | Event server-side cần `Get-Live-Events` qua Mixpanel MCP |
| 3 | [phase-3-templates-and-traceability.md](phase-3-templates-and-traceability.md) | `DONE` | `templates/tracking-plan-template.md`, mục Tracking trong REQ/TC template, capability `tracking` trong `tools/qa` + unit tests | Không còn | Không có |
| 4 | [phase-4-pilot-js-8939.md](phase-4-pilot-js-8939.md) | `PARTIAL / BLOCKED` | Pilot thực tế trên Desktop guest QC (`evidence/pilot-JS-8939.md`); cập nhật `TR-24/25/36/37` | Không còn | Nối Mixpanel MCP vùng EU (`mcp-eu.mixpanel.com`) để kiểm `Get-Live-Events`/Lexicon |
| 5 | [phase-5-satellite-rollout.md](phase-5-satellite-rollout.md) | `PARTIAL / BLOCKED` | Rollout sang `_Automation-Project` & `_SV_Automation`, thêm `GEMINI.md` + Live Skill Discovery (`AGENTS.md`), spec JS-8939 pass trên QC | Không còn tại `Principle_QA` | (1) Nối Mixpanel MCP vùng EU; (2) Owner duyệt comment Jira `JS-8939`; (3) Commit 2 repo satellite ngoài `Principle_QA` |

## 2. Dependency Graph
```text
Phase 1 (DONE) ──► Phase 2 (DONE) ──► Phase 3 (DONE) ──► Phase 4 (chờ MCP EU) ──► Phase 5 (chờ MCP EU + Jira + satellite commits)
```

## 3. Liên Kết Bằng Chứng & Quy Tắc
- Báo cáo pilot thực tế: [evidence/pilot-JS-8939.md](evidence/pilot-JS-8939.md)
- Phạm vi Hub (`Principle_QA`) của Plan 17 (Phases 1–3 + `GEMINI.md` + SKILL Step 6) đã hoàn tất 100%; chỉ còn các mục phụ thuộc môi trường ngoài/Owner ở Phases 4–5 nên giữ ở khu vực **Bị chặn một phần** trên `_Plan_implement/README.md` cho tới khi Owner chốt đóng hoặc hoàn tất MCP EU & Jira.

## 4. Checklist Tổng Thể
- [x] Phases 1–3 tại Hub (`Principle_QA`) hoàn tất & pass gates
- [x] Phase 4 Desktop guest pilot & Phase 5 rollout đã thực thi cục bộ
- [x] Chuẩn hoá phân tách Hub vs Nhóm C (2026-11-29)
- [ ] Nối Mixpanel MCP vùng EU (`mcp-eu.mixpanel.com`) và đối chiếu `Get-Live-Events` (Nhóm C)
- [ ] Owner duyệt nội dung comment lên Jira `JS-8939` và commit các repo satellite (Nhóm C)
