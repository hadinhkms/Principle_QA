# Phase 4 — Tăng tốc unit test của `tools/`

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE`  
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
- [x] Đo baseline: Wave 1 baseline `28.4s` cho 287 tests (audit gốc `~204s` cho 281 tests trên Windows).
- [x] Gọi `main({ root, argv })` in-process cho các case parse cờ / exit code / JSON trong `tools/qa/index*.test.js` và `tools/boundary/*.test.js`, vẫn giữ real subprocess spawn smoke tests (`C02`, `C03`, `C04`, `C05`, `C08` và `boundary` CLI contract tests).
- [x] Tạo fixture repo git template 1 lần mỗi worker (`getDefaultTemplateRepo` + `fs.cpSync`) thay vì `git init` + 2 commits lặp lại mỗi case.
- [x] Tách test Git thật (`L13`, `L14`) sang file riêng `tools/qa/lib/learner-git.test.js` để chạy song song hoàn toàn mà vẫn giữ trong `npm test` (tổng thời gian đã chỉ còn `12.53s` nên không cần tách khỏi gate mặc định).
- [x] Đạt ngân sách `npm test` < 60s (thực tế `12.53s` trên Windows — nhanh hơn 56% so với baseline 28.4s; 288/288 PASS, tăng +1 test mới; ổn định HM-04/HM-05 trong `ui-checks.spec.ts` với `--repeat-each=3` đạt 15/15 PASS).

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|
| `PDR-20-P4-01` | Minor | Tách `L13`/`L14` sang script `npm run test:slow` riêng nếu còn chậm | Tách `L13`/`L14` thành `tools/qa/lib/learner-git.test.js` chạy song song trực tiếp trong `npm test`; tổng wall time chỉ còn `12.53s` (< 60s) nên giữ 100% test trong `npm test` mặc định | Không bỏ sót Git integration tests ở `npm test` mà vẫn đạt tốc độ vượt xa mục tiêu | `APPLIED` |

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Ngày thực thi:** 2026-11-29 (Stage 2, Wave 2 — branch `hadinhkms/pqa-plan-std`).
- **Tối ưu đã triển khai:**
  1. `tools/qa/index.fixture.js`: cache 1 template git repo (2 commits) mỗi tiến trình rồi clone bằng `fs.cpSync`, và bổ sung `runCliInProcess(root, args)` gọi thẳng `main({ root, argv })` cho ma trận 24 invalid flag cases (`C02`) và luồng JSON/apply/replay (`C03`–`C08`) trong khi vẫn giữ real subprocess `spawnSync` smoke tests.
  2. `tools/boundary/index.js` + `tools/boundary/index.fixture.js`: thêm `main({ root, argv })` để chạy 36/41 case in-process và giữ real subprocess `runSpawn` cho các CLI contract tests (`--strict`, `missing manifest`, `cwd`).
  3. Tách `tools/qa/lib/learner-git.test.js` (`L13`, `L14`) để chạy song song với `learner.test.js` và `learner-apply.test.js`.
  4. Ổn định `HM-04` / `HM-05` trong `playwright/deep-engine-tests/ui-checks.spec.ts`: nâng timeout negative probe từ `350ms` lên `1_200ms` (giữ nguyên 100% regex assertion, tránh flake CDP round-trip khi chạy song song nhiều worker).
- **Benchmark & Kiểm chứng thực thi:**
  - `npm test` trước Wave 2 (Wave 1 baseline): `287/287 PASS` trong **`28.4s`** (audit gốc: `~204s`).
  - `npm test` sau Wave 2: **`288/288 PASS`** (0 fail) trong **`12.53s`** wall time (`duration_ms 11739ms`) — giảm **55.9%** so với Wave 1 và dưới xa trần `< 60s`.
  - `cd playwright && npx playwright test -c deep-engine.config.ts ui-checks.spec.ts --repeat-each=3` → **`15/15 PASS (5.8s)`** với 15 workers song song.
  - `cd playwright && npm run verify` → **Exit 0** (61 tests in 5 files).
