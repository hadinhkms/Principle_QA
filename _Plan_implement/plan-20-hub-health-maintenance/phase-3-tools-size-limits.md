# Phase 3 — Tooling của Hub tuân thủ Rule 15

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `PENDING` (chờ chốt Rule 15 cho `tools/` trước khi bật `--strict`)  
> **Tác giả Nghiệp vụ:** @qa-owner · **Tác giả Kỹ thuật:** @tl · **Research:** Không áp dụng (L2)  
> **Cấp độ:** L2 · **Ưu tiên:** P2 · **Phụ thuộc:** Phase 0 · **Đụng file chung với:** Phase 4

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `tools/qa/lib/learner.js` (2744), `sources.js` (1678), `commands.js` (1074), `tools/scaffold/index.js` (683), `tools/qa/index.js` (609), `tools/boundary/index.js` (368), `tools/scaffold/template.js` (340), `tools/decisions/index.js` (229), cùng 4 file test > 800 dòng (`commands.test.js` 1422, `sources.test.js` 1324, `learner.test.js` 1256, `index.test.js` 895), và `tools/qa/limits.js`.
- **Behavior hiện tại:** `qa:limits` chỉ quét `playwright/`, nên 11 file trong `tools/` vượt trần Rule 15 / `master.py doctor` (`MODULARITY: violations=11` sau khi xử lý config/allowlist).
- **Data flow hiện tại:** `tools/qa/limits.js → scan playwright/ only`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** (1) Chốt quyết định phạm vi Rule 15 cho `tools/`; (2) Mở rộng `qa:limits` hỗ trợ `--include=tools`; (3) Dùng `.size-exemptions.json` tạm có hạn để tách dần từng module/test theo PR riêng (`learner`, `sources`, `commands`, `scaffold`, `boundary`, tests) giữ nguyên public API; (4) Gỡ exemption & bật `--strict` cho `tools/` trong `qa:check` & CI.
- **Out-of-Scope:** Không đổi hành vi CLI hay format `--json` của các lệnh `qa:*`.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-20-P3`: Xoá bỏ "chuẩn kép" — toàn bộ code và test trong `tools/` của Hub tuân thủ cùng kỷ luật giới hạn dòng như `playwright/`.
- `BR-20-P3-01`: Tách module phải giữ 100% tương thích ngược `require()` và output `--json` giống hệt trước khi tách.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Chốt trần cho tools/ → thêm --include=tools → tách learner → sources → commands → scaffold/boundary → tách test files → gỡ exemptions → bật --strict`.
- Error Path: Output `--json` thay đổi hoặc unit test fail → rollback bước tách và sửa trước khi gỡ exemption.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-20-P3-01`: File re-export giữ tương thích đường dẫn `require('./lib/learner')` phải tránh circular dependency giữa các submodule mới.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-20-P3-01` (dẫn `BR-20-P3-01`): Given toàn bộ 11 file vượt trần trong `tools/` đã tách xong When chạy `npm run qa:limits -- --strict` (bao gồm `tools/`), `master.py audit` và `npm test` Then 0 violation modularity, 0 exemption còn lại và 100% unit tests PASS.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-20-P3-01`:
  - **Mục tiêu nghiệp vụ:** Hub làm gương chuẩn mực về modularity và `master.py doctor` xanh phần code size.
  - **Vai trò / Persona:** Tech Lead / QA Hub Maintainer.
  - **Dữ liệu tiền đề:** Snapshot output `--json` của `qa:coverage`, `qa:gaps`, `qa:drift`, `qa:summary`, `qa:boundary` trước khi refactor.
  - **Các bước thao tác:** Chạy `npm test`, `npm run qa:check`, `master.py audit .` và so diff output `--json`.
  - **Kết quả mong đợi:** 0 khác biệt hành vi CLI; 0 violation modularity ở `tools/`.
  - **Truy vết:** `REQ-20-P3`, `BR-20-P3-01`, phủ `AC-20-P3-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-20-P3-01` (dẫn `REQ-20-P3`): Tách theo giai đoạn chức năng (`learner` → collect/analyze/persist/cli; `sources` → req/tc/spec/git; `commands` → mỗi lệnh 1 file) và giữ entry file làm barrel re-export nhằm không làm gãy consumer nội bộ.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `tools/qa/limits.js` | Module | Sửa | 250 | 180 |
| `tools/qa/lib/learner.js` | Module | Tách thành submodule | 250 | 120 |
| `tools/qa/lib/sources.js` | Module | Tách thành submodule | 250 | 120 |
| `tools/qa/lib/commands.js` | Module | Tách thành submodule | 250 | 120 |
| `tools/qa/index.js` | Module | Tách thành submodule | 250 | 180 |
| `tools/scaffold/index.js` | Module | Tách thành submodule | 250 | 180 |
| `tools/scaffold/template.js` | Module | Tách thành submodule | 250 | 180 |
| `tools/boundary/index.js` | Module | Tách thành submodule | 250 | 180 |
| `tools/qa/limits.test.js` | Test | Sửa | 800 | 300 |

### B3. Contract & Schemas
- Giữ nguyên toàn bộ public exports và JSON schema CLI.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Mọi module mới giữ dưới vùng vàng 80% (< 200 dòng cho module 250; < 640 dòng cho test 800).

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Đụng chung `learner*` với Phase 4 → thực hiện Phase 3 tách `learner.js` trước Phase 4.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-20-P3-01` | `TC-20-P3-01` | `unit` | Yes | `tools/qa/limits.test.js` | Kiểm `--include=tools`, exemption expiry và regression toàn bộ `npm test` |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Tên file submodule nội bộ trong `tools/qa/lib/`, `tools/scaffold/`, `tools/boundary/`.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- `GAP-20-2` (blocking — chờ Owner): Chốt trong `decisions.json` xem Rule 15 có áp dụng cho `tools/` của Hub không và mức trần (250 theo Master Process vs 300 đề xuất, test 800). Lưu ý: việc tách module `tools/` vẫn khớp trực tiếp với cảnh báo `master.py doctor` hiện có.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [ ] Chốt quyết định Rule 15 cho `tools/` vào `decisions.json` (hoặc ghi ngoại lệ trong `copilot-instructions.md`).
- [ ] Mở rộng `qa:limits` hỗ trợ `--include=tools` (báo cáo trước, `--strict` sau).
- [ ] Đăng ký `.size-exemptions.json` tạm có `reason` và ngày hết hạn trong lúc tách.
- [ ] Tách xong `learner.js`, `sources.js`, `commands.js`, `qa/index.js`, `scaffold/*`, `boundary/index.js` và 4 file `*.test.js` > 800 dòng.
- [ ] Gỡ toàn bộ exemption, bật `--strict` cho `tools/` trong `qa:check` & CI; `npm test` 100% pass, không đổi output `--json`.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
_(Chưa thực thi — Backlog Stage 2; baseline 2026-11-29 xác nhận 11 file `tools/` vi phạm modularity trên `master.py doctor`)_
