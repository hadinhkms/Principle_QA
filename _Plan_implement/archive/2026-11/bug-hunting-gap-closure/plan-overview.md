# Bug-Hunting Gap Closure — Plan Overview (Standardized Index)

> **Plan ID:** `PLAN-QA-bug-hunting-gap-closure-2026-11-04` · **Trạng thái:** `DONE (Hub Scope) — External items moved to docs/external-handoffs.md`  
> **Baseline:** `main` (2026-11-04; refreshed 2026-11-29 @ `b763275`) · **Cấp độ:** L3  
> **Research:** Không áp dụng bổ sung (kế thừa `RES-16` & Plan 16 đã lưu trữ)  
> **Nguồn gốc:** [../BUG_HUNTING_GAP_CLOSURE_ROADMAP.md](../BUG_HUNTING_GAP_CLOSURE_ROADMAP.md) — giữ nguyên, không xoá.

---

## 1. Phân Tách Rõ Trạng Thái (Hub Tự Chủ vs Bị Chặn Ngoài Repo)

Repo `Principle_QA` chỉ chứa QA framework và mẫu `REQ-001`, **không chứa ứng dụng sản phẩm đích**. Do đó plan này được phân tách rõ 3 phần để tránh nhầm lẫn:

| Phase | File chi tiết | Đã xong tại Hub | Còn tự chủ tại Hub (Stage 2) | Bị chặn bởi Owner / Môi trường ngoài (Nhóm C) |
|---|---|---|---|---|
| 0 | [phase-0-baseline-and-decisions.md](phase-0-baseline-and-decisions.md) | Baseline refreshed; `qa:gaps`/`qa:drift` sạch | Không còn | Owner chốt `Q-003` (lockout), `Q-005` (session expiry), `Q-009` (AC-010 XSS sink) và cung cấp môi trường app đích |
| 1 | [phase-1-repair-login-test-design.md](phase-1-repair-login-test-design.md) | Đồng bộ REQ/TC/spec, static gates pass | Không còn | Chốt `Q-009` (AC-010 XSS reachability & locator `email-error`) + chạy trên app đích 3 lượt |
| 2 | [phase-2-expand-login-coverage.md](phase-2-expand-login-coverage.md) | `TC-014` (email 254/255) đã automation | Không còn | Dedicated negative test identity/reset, chốt lockout/password boundaries, chạy trên app đích |
| 3 | [phase-3-api-security-coverage.md](phase-3-api-security-coverage.md) | `TC-021` (AC-002 response indistinguishability) đã có | Không còn | API contract + target app environment; các API check khác `DEFERRED` |
| 4 | [phase-4-ci-and-flaky-visibility.md](phase-4-ci-and-flaky-visibility.md) | `tools/ci/pr-impact.js`, `tools/qa/lib/testing-health.js`, workflow wiring & controlled fixtures; HM-14 timeout đã sửa ở `16ad952`; HM-04 flake đã chốt ổn định ở Plan 20 Phase 4 (`15/15` PASS `--repeat-each=3`) | Không còn | Chạy thực tế trên PR & hosted GitHub Actions (`report` job + real PR diff) |
| 5 | [phase-5-mutation-pilot.md](phase-5-mutation-pilot.md) | Xác nhận `N/A` cho product code; framework pilot có trên nhánh riêng (`feat/bug-hunting-phase5-mutation-pilot` ở Plan 20 Phase 0) | Không làm thêm ở Hub (tránh trùng Plan 16) | Mở lại chỉ khi Owner cung cấp owned product source + invariants + approval |

## 2. Dependency Graph
```text
Phase 0 (Owner decisions + target env) ──► Phase 1 ──► Phase 2
                                       └──► Phase 3 (when API contract + env exist)
Plan 16 Phase 8 (archived) ──► Phase 4 (chờ hosted PR/Actions run)
Owned product source ──► Phase 5 (hiện N/A)
```

## 3. Liên Kết & Ghi Chú Chuẩn Hoá
- 6 file `phase-0..5` giữ nguyên nội dung kiểm chứng chi tiết gốc bằng tiếng Anh (không viết lại hay làm mất bằng chứng kiểm tra ngày 2026-11-04).
- Không đóng/archive plan này cho tới khi Owner quyết định: (a) giữ chờ môi trường đích, hoặc (b) đóng dạng `SUPERSEDED / SCOPE_MOVED_TO_SATELLITE` theo định hướng Plan 19 (`REQ-001` là fixture demo của Hub, không phải backlog sản phẩm).

## 4. Checklist Tổng Thể
- [x] Toàn bộ phần tự chủ tại Hub ở Phases 0–4 đã có mã nguồn & kiểm chứng cục bộ
- [x] Chuẩn hoá phân tách Hub vs Nhóm C (2026-11-29)
- [x] Đóng theo phạm vi Hub (`REQ-001` là fixture demo của Hub; toàn bộ mục phụ thuộc app đích thật & hosted PR run chuyển sang [../../docs/external-handoffs.md](../../docs/external-handoffs.md) §4)

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Ngày đóng phạm vi Hub:** 2026-11-29 (`main @ 88eaf60` + Plan completion).
- **Phạm vi Hub đã hoàn tất 100%:** `tools/ci/pr-impact.js`, `tools/qa/lib/testing-health.js`, `TC-014` & `TC-021`, sửa HM-14 timeout (`16ad952`) & ổn định HM-04/05 (`15/15` PASS `--repeat-each=3`), xác nhận Phase 5 `N/A` cho product code tại Hub.
- **Hạng mục ngoài phạm vi Hub:** Đã ghi nhận đầy đủ tại `docs/external-handoffs.md` §4 (áp dụng lên app đích thật khi có repo sản phẩm mục tiêu).
