# Phase 4 — Tăng tốc unit test của `tools/`

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `PENDING`  
> **Tác giả Nghiệp vụ:** @qa-owner · **Tác giả Kỹ thuật:** @tl · **Research:** Không áp dụng (L2)  
> **Cấp độ:** L2 · **Ưu tiên:** P2 · **Phụ thuộc:** Phase 3 (sau bước tách `learner.js`)

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `tools/qa/lib/learner.test.js` (và các file tách từ Phase 3), `package.json`.
- **Behavior hiện tại:** `npm test` chạy ~281 tests mất ~204s trên Windows (các test CLI `qa:learn` như C02 28.7s, C04 23.3s, L13 20.1s, C07 18.7s, C05 17.4s, C06 16.6s, C03 14.4s do spawn tiến trình Node + `git init` lặp lại mỗi case).
- **Data flow hiện tại:** `node --test "tools/**/*.test.js" → spawnSync(node) + git init per test case`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Đo baseline thời gian từng test; chuyển các case chỉ test parse cờ / exit code / JSON sang gọi `runCli()` in-process (giữ vài smoke spawn thật); tái sử dụng fixture git repo tạo 1 lần trong `before` + copy thư mục; tách test Git thật (L13, L14) sang file riêng (`npm run test:slow` nếu cần); đặt ngân sách `< 60s` trên CI & cảnh báo test `> 5s`. Kèm theo dõi flake HM-04 (`expectPairwiseNoOverlap` timeout 350ms) chuyển từ Phase 0.
- **Out-of-Scope:** Không xoá bớt test hoặc giảm độ phủ hành vi.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-20-P4`: Giảm tổng thời gian `npm test` xuống `< 60s` trên runner `ubuntu-latest` mà không mất bất kỳ kịch bản kiểm thử nào.
- `BR-20-P4-01`: Số lượng test và độ phủ hành vi trước/sau tối ưu phải bằng hoặc tăng, không được giảm.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Đo baseline → refactor in-process runCli + shared git fixture → so sánh danh sách test trước/sau → xác nhận < 60s`.
- Error Path: Test in-process chia sẻ state gây nhiễu giữa các case → cô lập `cwd`/stream buffer và reset state trong `beforeEach`/`afterEach`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-20-P4-01`: Test lock contention (C07) và Git unborn HEAD/staged (L13, L14) vẫn cần hành vi hệ thống thật → giữ nguyên ở nhóm smoke/git thật, không mock quá đà.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-20-P4-01` (dẫn `BR-20-P4-01`): Given bộ test sau tối ưu When chạy `npm test` Then số test và độ phủ hành vi không giảm và thời gian chạy `< 60s` trên `ubuntu-latest`.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-20-P4-01`:
  - **Mục tiêu nghiệp vụ:** Dev và CI nhận phản hồi unit test nhanh (< 1 phút), khuyến khích chạy test thường xuyên.
  - **Vai trò / Persona:** QA Hub Developer.
  - **Dữ liệu tiền đề:** Danh sách tên test và thời gian baseline trước tối ưu.
  - **Các bước thao tác:** Chạy `node --test --test-reporter=spec "tools/**/*.test.js"` và đối chiếu danh sách test + tổng thời gian.
  - **Kết quả mong đợi:** 100% pass, danh sách kịch bản được giữ đủ, tổng thời gian < 60s.
  - **Truy vết:** `REQ-20-P4`, `BR-20-P4-01`, phủ `AC-20-P4-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-20-P4-01` (dẫn `REQ-20-P4`): Gọi `runCli()` in-process cho các case parse/flag/JSON và copy từ 1 template git repo thay vì `git init` mỗi case, nhằm cắt overhead khởi tạo tiến trình mà vẫn giữ nguyên độ tin cậy assertion.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `tools/qa/lib/learner.test.js` | Test | Sửa / tách (sau Phase 3) | 800 | 500 |
| `package.json` | Module | Sửa (thêm `test:slow` nếu cần) | 250 | 35 |

### B3. Contract & Schemas
- Không đổi.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Ngân sách runtime `npm test` < 60s trên `ubuntu-latest`; cảnh báo test > 5s.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rò rỉ biến môi trường / `process.exitCode` khi gọi `runCli()` in-process → truyền stream/env inject qua dependency injection, không mutate global.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-20-P4-01` | `TC-20-P4-01` | `unit` | Yes | `tools/qa/lib/learner.test.js` | Đối chiếu tổng số test, độ phủ và thời gian < 60s |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cách đóng gói helper tạo và clone fixture git tạm trong `before`/`after`.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn (zero blocking).

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [ ] Đo baseline: `node --test --test-reporter=spec "tools/**/*.test.js"` lưu thời gian từng test.
- [ ] Gọi `runCli()` in-process cho các case parse cờ / exit code / JSON; giữ smoke spawn tiến trình thật.
- [ ] Tạo fixture repo git 1 lần mỗi file (`before`) và copy thư mục thay vì `git init` mỗi case.
- [ ] Tách test Git thật (L13, L14) vào file riêng (`npm run test:slow` nếu cần).
- [ ] Đạt ngân sách `npm test` < 60s trên `ubuntu-latest`; thêm cảnh báo test > 5s; số test & độ phủ không giảm.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
_(Chưa thực thi — Backlog Stage 2)_
