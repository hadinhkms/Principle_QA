# Phase 0 — Git hygiene & merge công việc treo

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `IN_PROGRESS` (cục bộ xong 2026-11-07; chờ push/PR)  
> **Tác giả Nghiệp vụ:** @qa-owner · **Tác giả Kỹ thuật:** @tl · **Research:** Không áp dụng (L2)  
> **Cấp độ:** L2 · **Ưu tiên:** P0 · **Phụ thuộc:** không

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** Git branches (`chore/gate-fix-node22`, `feat/bug-hunting-phase5-mutation-pilot`), `bug-hunting-gap-closure/phase-5-mutation-pilot.md`, `playwright/deep-engine-tests/` (mutation lock/timeout fix `16ad952`).
- **Behavior hiện tại:** Các commit cục bộ và worktree `silly-knuth-1f43ce` đã được xử lý, `scratch/` đã dọn; còn phần push/PR và xoá nhánh sau merge chờ Owner.
- **Data flow hiện tại:** `Local branches → GitHub PR → CI gate → main`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Cherry-pick 2 commit từ worktree treo, sửa flake/timeout HM-14 (`16ad952`), gỡ worktree/nhánh cũ, dọn `scratch/`, và (chờ Owner) push + mở PR lên `main`.
- **Out-of-Scope:** Không sửa repo satellite; không tự push khi chưa có quyền/yêu cầu Owner.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-20-P0`: Không để commit mồ côi trên worktree/nhánh local không rõ trạng thái.
- `BR-20-P0-01`: Mọi nhánh local đi trước `origin/main` phải được merge qua PR xanh CI hoặc ghi rõ lý do tồn tại.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Cherry-pick commit worktree → verify deep-engine & qa:check → dọn worktree/scratch → Owner push & merge PR → xoá nhánh`.
- Error Path: Conflict ở `phase-5-mutation-pilot.md` → giữ trạng thái `N/A` cho product code và thêm mục `Framework-scope pilot`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-20-P0-01`: Chạy song song HM-14 và HM-16 gây quá tải worker (timeout 90s) → đã khoá liên tiến trình và tăng timeout ở `16ad952`.
- `EDGE-20-P0-02`: HM-04 `expectPairwiseNoOverlap` timeout 350ms flake khi máy tải cao → theo dõi sang Phase 4 / flaky log.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-20-P0-01` (dẫn `BR-20-P0-01`): Given toàn bộ công việc cục bộ đã cherry-pick When chạy `git worktree list` và gate verify Then không còn worktree mồ côi và `deep-engine` + `qa:check` PASS.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-20-P0-01`:
  - **Mục tiêu nghiệp vụ:** Đảm bảo không mất công việc giữa các nhánh/worktree trước khi bảo trì Hub.
  - **Vai trò / Persona:** Repo Owner / Maintainer.
  - **Dữ liệu tiền đề:** `git branch -a`, `git worktree list`, kết quả `deep-engine` (60/60).
  - **Các bước thao tác:** Kiểm tra danh sách worktree, nhánh local/remote và trạng thái PR trên GitHub.
  - **Kết quả mong đợi:** Chỉ còn worktree hợp lệ, mọi commit quan trọng đã nằm trên `main` hoặc PR đang mở.
  - **Truy vết:** `REQ-20-P0`, `BR-20-P0-01`, phủ `AC-20-P0-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-20-P0-01` (dẫn `REQ-20-P0`): Tách riêng PR cho `chore/gate-fix-node22` và `feat/bug-hunting-phase5-mutation-pilot` nhằm giảm phạm vi review và rủi ro xung đột.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `_Plan_implement/bug-hunting-gap-closure/phase-5-mutation-pilot.md` | Module | Sửa | 250 | 55 |
| `playwright/deep-engine-tests/test-quality.spec.ts` | Test | Sửa | 800 | 320 |

### B3. Contract & Schemas
- Không đổi.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Full `deep-engine --workers=2` PASS ổn định (60/60 sau `16ad952`).

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- HM-04 flake ở timeout 350ms khi tải cao → ghi nhận theo dõi ở Phase 4.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-20-P0-01` | `TC-20-P0-01` | `integration` | Yes | `playwright/deep-engine-tests/test-quality.spec.ts` | 60/60 `deep-engine`, `qa:check`, `verify`, `git worktree list` |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Chiến lược cherry-pick cục bộ và cấu trúc lock liên tiến trình trong test harness.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- `GAP-20-4` (chờ Owner): Push & mở/merge PR cho `chore/gate-fix-node22`, `feat/bug-hunting-phase5-mutation-pilot` và xác nhận đóng Phase 5 phạm vi framework (chặn đóng hoàn toàn Phase 0).

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] Cherry-pick 2 commit của worktree `silly-knuth-1f43ce` sang `feat/bug-hunting-phase5-mutation-pilot` (`f462be4`, `3de1567`).
- [x] Sửa HM-14 timeout ở commit `16ad952`; full `deep-engine --workers=2` 60/60 pass.
- [x] `npm run verify` và `npm run qa:check` pass.
- [x] Gỡ worktree `silly-knuth-1f43ce`, xoá nhánh `claude/silly-knuth-1f43ce` & `feat/plan-16-phase-1-evidence`.
- [x] Dọn `scratch/` ở gốc (owner duyệt xoá).
- [ ] Mở PR `chore/gate-fix-node22` → `main`; chờ CI xanh rồi merge.
- [ ] Push `feat/bug-hunting-phase5-mutation-pilot` và commit Plan 20 (cần credential GitHub của Owner).
- [ ] Mở PR riêng cho `feat/bug-hunting-phase5-mutation-pilot`; owner xác nhận đóng Phase 5 phạm vi framework.
- [ ] Sau khi merge: xoá nhánh `chore/gate-fix-node22` & `feat/bug-hunting-phase5-mutation-pilot` (local + remote).

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Cập nhật 2026-11-07 (cục bộ):** `16ad952` sửa HM-14 → full `deep-engine --workers=2` 60/60 pass (7.5 phút); `npm run verify` & `qa:check` pass; worktree `silly-knuth-1f43ce` & `scratch/` đã dọn.
- **Cập nhật 2026-11-29 (Stage 1 audit @ `b763275`):** `git worktree list` còn checkout chính `D:/Principle_QA` và worktree nhiệm vụ hiện tại; remote vẫn còn `origin/chore/gate-fix-node22` và `origin/docs/qa-exploratory-skill`.
