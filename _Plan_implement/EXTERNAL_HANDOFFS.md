# External Handoffs — Hạng Mục Ngoài Phạm Vi Hub `Principle_QA`

> Tài liệu này ghi nhận các hạng mục cần thực hiện bên ngoài phạm vi repository `Principle_QA` (GitHub remote, repo satellite, dịch vụ ngoài hoặc app đích). Các plan tương ứng tại Hub đã hoàn tất 100% phạm vi tự chủ và được archive sạch, không để treo `OPEN` trên Hub.

## 1. Git Hygiene & Remote Branches (Plan 20 — Phase 0 / `GAP-20-4` · Rà soát Plan 21 P3.1)
- **Nhánh local (chờ Owner xác nhận trước khi xoá — không tự ý xoá):**
  - `feat/craft-anything-patterns` — đã tích hợp vào `main @ 88eaf60` (`Owner: @qa-owner`, `Status: Awaiting Owner Confirmation`).
  - `hadinhkms/mizuchi` / `hadinhkms/proteus` — nhánh triển khai worktree Plan 21 (`Owner: @qa-owner`, `Status: Active / Merge local sau nghiệm thu`).
- **Nhánh remote cũ (ngoài phạm vi Hub — chỉ xử lý khi Owner push/dọn trên GitHub):**
  - `origin/chore/gate-fix-node22` (`Owner: @qa-owner`, `Status: Pending Remote Cleanup`) — kiểm tra nếu đã merge vào `main` thì xoá nhánh remote.
  - `origin/docs/qa-exploratory-skill` (`Owner: @qa-owner`, `Status: Pending Remote Cleanup`) — kiểm tra nếu đã merge vào `main` thì xoá nhánh remote.

## 2. Sync & Satellite Repos (Plan 19 — `GAP-19-1`, `GAP-19-2`; `decisions.json` D-01..D-03, D-05..D-09, D-11)
- **`D:\_Automation-Project` (Hub sync orchestrator):**
  - Loại `qa-trace` khỏi kênh sync xuống satellite (giữ `tools/qa` của `Principle_QA` làm analyzer chuẩn theo `D-01`).
  - Hỗ trợ chế độ `seed` (**copy-if-missing**, không ghi đè khi file đã tồn tại tại consumer) khớp `sync-manifest.json` (`D-03`).
  - Giữ guard chặn sync `.github/workflows` xuống satellite (`D-10`).
  - Ghi rõ kênh phát hành chính là sync nội bộ (`sync-manifest.json` + `_Automation-Project`), `npx skills` là kênh opt-in (`docs/consumer-onboarding.md`).
- **Satellite `CarThings` (`D:\_CarThings\Automation_Carthings`) & `Vieclam24h` (`D:\_SieuVietGroup`):**
  - Các quyết định nghiệp vụ/hạ tầng riêng (`D-05` URL môi trường test, `D-06` owner/status `REQ-001`, `D-07` UI label assertion, `D-08` scope 10 spec company/admin, `D-09` git identity, `D-11` lịch triển khai Vieclam24h) xử lý tại repo satellite tương ứng.
  - Commit thay đổi sau sync tại `_Automation-Project` và `_SV_Automation` khi chạy đợt sync tiếp theo.

## 3. Mixpanel EU MCP & Jira `JS-8939` (Plan 17 — `qa-tracking-analytics`)
- Cấu hình Mixpanel EU MCP token/endpoint thực tế tại môi trường runtime có quyền truy cập dự án.
- Cập nhật comment kết quả review/truy vết lên Jira `JS-8939` khi có phiên làm việc kết nối Jira.

## 4. App Đích Thật & Live Multi-Agent Discovery (Plan 19 Phase 3 & `bug-hunting-gap-closure`)
- **Live discovery smoke test (`Plan 19 Phase 3`):** Chạy kiểm chứng discovery trực tiếp trên runtime Copilot, Claude Code, Codex, Gemini CLI khi triển khai ở môi trường từng agent (xem `docs/consumer-onboarding.md`).
- **App đích thật (`bug-hunting-gap-closure`):** Áp dụng bộ `deep-engine` và `mutation-pilot` lên repository sản phẩm thật có source code ứng dụng (tại Hub `Principle_QA` chỉ có fixture tự kiểm chứng `HM-00..HM-17`).
