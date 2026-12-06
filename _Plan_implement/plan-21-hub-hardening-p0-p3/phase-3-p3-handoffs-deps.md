# Phase 3 — P3 External Handoffs, Dependencies & Final Regression

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE`  
> **Tác giả Nghiệp vụ:** `@principal-ba` · **Tác giả Kỹ thuật:** `@tl` · Research Gate: R0 Không áp dụng (L2)  
> **Cấp độ:** `L2` · **Ưu tiên:** `P3` · **Phụ thuộc:** Phase 2

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `_Plan_implement/EXTERNAL_HANDOFFS.md`, `playwright/package.json`, `playwright/package-lock.json`, `README.md`, `_Plan_implement/README.md`.
- **Behavior hiện tại:** Một số mục tồn đọng ngoài Hub trong `EXTERNAL_HANDOFFS.md` cần rà lại trạng thái/owner; cần xác minh tính đồng bộ cài đặt sạch `npm ci` của `playwright/package.json` vs `playwright/package-lock.json` (giữ `typescript` `5.9.x` tương thích `typescript-eslint <6.1.0`); `README.md` chưa phản ánh script mới `test:visual` và `qa:ci`.
- **Data flow hiện tại:** `playwright/package.json + package-lock.json → npm ci → verify & test:deep-engine`; `README.md + _Plan_implement/README.md → tài liệu vận hành Hub`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:**
  - `P3.1` Rà soát từng mục tồn đọng trong `_Plan_implement/EXTERNAL_HANDOFFS.md`, phân tách rõ mục ngoài Hub (chỉ cập nhật trạng thái/owner) với mục dọn nhánh local (chỉ thực hiện nếu Owner đồng ý).
  - `P3.2` Xác minh & đồng bộ `npm ci` trong `playwright/` (giữ ràng buộc `typescript` `5.9.x` tương thích `typescript-eslint <6.1.0`), chạy `npm ci && npm run verify && npm run test:deep-engine`.
  - `P3.3` Cập nhật `README.md` (bổ sung `test:visual`, `qa:ci` nếu thay đổi ở Phase 1) và `_Plan_implement/README.md`, chạy full final regression gate (`npm run qa:ci`, `playwright` `npm run verify`, `git status` sạch).
- **Out-of-Scope:** Không `git push` / xóa nhánh remote khi chưa có xác nhận Owner; không nâng `typescript` lên `7.x` hoặc nâng major gây vỡ `typescript-eslint`.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-21-P3-01` (P3.1): Phân loại minh bạch toàn bộ mục trong `_Plan_implement/EXTERNAL_HANDOFFS.md` thành (a) Ngoài phạm vi Hub — chỉ cập nhật trạng thái/owner, và (b) Dọn nhánh local — chỉ chạy khi có xác nhận Owner.
- `REQ-21-P3-02` (P3.2): `playwright/package.json` và `playwright/package-lock.json` đồng bộ 100%, cài sạch qua `npm ci` không lỗi, giữ `typescript` `5.9.x` (< `6.1.0`).
- `REQ-21-P3-03` (P3.3): `README.md` và `_Plan_implement/README.md` phản ánh đúng danh sách script (`test:visual`, `qa:ci`, `qa:matrix:check`) và trạng thái Plan 21; final regression gate pass 100%.
- `BR-21-P3-01`: Tuyệt đối không push remote, không tự ý xóa nhánh local/remote ngoài phê duyệt của Owner.

### A3. User Flow & Nhánh Lỗi/Hủy
- **Happy Path:** `Rà EXTERNAL_HANDOFFS.md → kiểm tra npm ci + verify + test:deep-engine trong playwright/ → cập nhật README.md & _Plan_implement/README.md → chạy full final regression gate`.
- **Error Path:** `npm ci` báo lockfile lệch `package.json` → đồng bộ lockfile bằng `npm install --package-lock-only` trong range hiện tại (giữ `typescript` `5.9.x`) rồi chạy lại `npm ci`; nếu lỗi môi trường > 3 lần → dừng `BLOCKED`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-21-P3-01`: `npm ci` trên Windows có thể bị khóa file nếu tiến trình node/playwright cũ chưa đóng → đảm bảo không có tiến trình giữ `playwright/node_modules` trước khi chạy.
- `EDGE-21-P3-02`: Cập nhật `README.md` không được làm lệch danh sách npm script mà `skills:check` hoặc `docs-consistency.test.js` đối chiếu.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-P3-01` (dẫn `REQ-21-P3-01`, `BR-21-P3-01`): Given `_Plan_implement/EXTERNAL_HANDOFFS.md` đã rà soát When đối chiếu từng mục Then phân tách rõ mục ngoài Hub (trạng thái/owner cập nhật) và mục dọn nhánh local (đánh dấu chờ Owner nếu chưa duyệt), không thực hiện push/xóa trái phép.
- `AC-P3-02` (dẫn `REQ-21-P3-02`, `REQ-21-P3-03`): Given `playwright/` cài sạch bằng `npm ci` và tài liệu `README.md`/`_Plan_implement/README.md` đã cập nhật When chạy full final regression gate (`npm run qa:ci`, `npm test`, `cd playwright && npm run verify && npm run test:deep-engine`) Then 100% pass, `typescript` giữ `5.9.x` và `git status` sạch file rác.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-21-P3-01`:
  - **Mục tiêu nghiệp vụ:** Xác nhận toàn bộ Hub sẵn sàng bàn giao/nghiệm thu trên môi trường cài sạch (`npm ci`), tài liệu khớp lệnh thực tế và handoff ngoài Hub minh bạch.
  - **Vai trò / Persona:** QA Hub Owner / Release Reviewer.
  - **Dữ liệu tiền đề:** Repo `D:\Principle_QA` sau khi hoàn tất Phase 0–2.
  - **Các bước thao tác:** Kiểm tra `_Plan_implement/EXTERNAL_HANDOFFS.md`; chạy `cd playwright && npm ci && npm run verify && npm run test:deep-engine`; chạy `npm run qa:ci` và `npm test` tại root; kiểm tra `git status`.
  - **Kết quả mong đợi:** Cài sạch `npm ci` thành công, mọi gate exit `0`, `README.md` có đủ script mới, không còn file tạm/nháp.
  - **Truy vết:** `REQ-21-P3-01..03`, `BR-21-P3-01`, phủ `AC-P3-01`, `AC-P3-02`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx) & Danh Sách Task
- `TECH-21-P3-01` (dẫn `REQ-21-P3-02`, `BR-21-P3-01`): Giữ khóa `typescript` ở nhánh `5.9.x`, lý do tương thích peerDependency `typescript-eslint <6.1.0`, chỉ đồng bộ lockfile khi `npm ci` phát hiện lệch.
- **Tasks:**
  - `T3.1`: Rà từng mục trong `_Plan_implement/EXTERNAL_HANDOFFS.md`, cập nhật trạng thái/owner; tách riêng mục dọn nhánh local chờ Owner đồng ý.
  - `T3.2`: Chạy `cd playwright && npm ci && npm run verify && npm run test:deep-engine`, xác minh phiên bản `typescript` `5.9.x`.
  - `T3.3`: Cập nhật `README.md` (thêm `test:visual`, `qa:ci`, `qa:matrix:check`) và `_Plan_implement/README.md`, chạy full final regression gate (`npm run qa:ci`, `npm test`, `cd playwright && npm run verify`, kiểm tra `git status`).

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `_Plan_implement/EXTERNAL_HANDOFFS.md` | Docs | Sửa | N/A | Gọn |
| `playwright/package.json` | Config | Kiểm chứng | 250 | ~45 |
| `playwright/package-lock.json` | Lockfile | Kiểm chứng / Đồng bộ | N/A | Đồng bộ |
| `README.md` | Docs | Sửa | N/A | Gọn |
| `_Plan_implement/README.md` | Docs | Sửa | N/A | Gọn |
| `package.json` | Config | Kiểm chứng | 250 | ~65 |

### B3. Contract & Schemas
- Không đổi.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- `npm ci` tái lập môi trường deterministic 100% giữa máy dev và CI.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rủi ro `npm ci` lỗi mạng hoặc file lock trên Windows → áp dụng trần thử lại tối đa 3 lần; nếu vẫn fail chuyển `BLOCKED` kèm log ≤ 20 dòng, không nuốt lỗi.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)

| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-P3-01` | `TC-P3-01` | `integration` | Yes | `_Plan_implement/EXTERNAL_HANDOFFS.md` | Soát đủ từng mục ngoài Hub vs nhánh local, không push trái phép |
| `AC-P3-02` | `TC-P3-02` | `integration` | Yes | `playwright/package.json` | `cd playwright && npm ci && npm run verify && npm run test:deep-engine` |
| `AC-P3-02` | `TC-P3-03` | `integration` | Yes | `package.json` | Final gate: `npm run qa:ci`, `npm test`, `git status` sạch |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cách trình bày bảng trạng thái trong `_Plan_implement/EXTERNAL_HANDOFFS.md` và vị trí dòng mô tả `test:visual`/`qa:ci` trong `README.md`.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn (zero blocking). Ghi chú: việc dọn nhánh local (nếu còn) là tùy chọn chỉ thực hiện khi Owner xác nhận.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] `T3.1`..`T3.3` hoàn tất; `_Plan_implement/EXTERNAL_HANDOFFS.md` đã phân tách & cập nhật trạng thái/owner.
- [x] `cd playwright && npm ci && npm run verify && npm run test:deep-engine` exit `0`, giữ `typescript` `5.9.x`.
- [x] `npm run qa:ci` và `npm test` tại `D:\Principle_QA` (worktree `mizuchi`) exit `0`.
- [x] `README.md` và `_Plan_implement/README.md` cập nhật khớp lệnh thực tế; `git status` không còn file rác/nháp.
- [x] Đính kèm Evidence Block 5 yếu tố tại mục `§I` và chuyển sang Gate 3 / Gate 4 / Gate 4.5 để đóng Plan 21.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
1. **Exact Commands:** `cd playwright && npm ci && npm run verify && npm run test:deep-engine` · `npm run qa:ci`
2. **Exit Codes:** `0` · `0`
3. **Quantitative Metrics:** `typescript@5.9.3` (`npm ci` `118` packages in `5s`); `verify`: `202` files limits pass, `58` tests listed; `test:deep-engine`: `66/66` pass (`2.0m`)
4. **Terminal Output Snippet:**
   - `typescript: 5.9.3 | added 118 packages, and audited 119 packages in 5s`
   - `66 passed (2.0m) | run-receipt.json verdict=COMPLETE`
5. **Git Revision & Working Tree:** `efab103dd916418cf7a6e85841631e7541167b3e` (`hadinhkms/mizuchi`, Phase 3 changes ready to commit)
