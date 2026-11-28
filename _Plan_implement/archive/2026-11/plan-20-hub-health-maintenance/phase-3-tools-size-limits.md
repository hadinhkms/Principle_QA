# Phase 3 — Tooling của Hub tuân thủ Rule 15

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE` (tách 11 file + bật mặc định `tools/` cho `qa:limits`/`qa:check`/CI, `audit 0 violations`)  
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
- `GAP-20-2` (`CLOSED` — 2026-11-29): CEO (Owner-delegated) đã chốt áp dụng Rule 15 mặc định cho `tools/` với trần chuẩn Master Process **250/800** (chạy `< 1s`, zero-dep) trong `qa:limits`, `qa:check` và CI `traceability`.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] Chốt quyết định Rule 15 cho `tools/` (bật mặc định quét `playwright/` + `tools/` với trần 250/800) — `GAP-20-2` đã đóng.
- [x] Mở rộng `qa:limits` quét mặc định cả `playwright/` và `tools/` (hỗ trợ `--no-tools` khi cần bỏ qua `tools/`).
- [x] Hoàn tất tách trực tiếp không cần `.size-exemptions.json` tồn đọng (`exempted=0`).
- [x] Tách xong toàn bộ 11 file vượt trần (`learner.js`, `sources.js`, `commands.js`, `qa/index.js`, `scaffold/*`, `boundary/index.js` và 4 file `*.test.js` > 800 dòng) + tách `tools/decisions/render.js` để `tools/decisions/index.js` dưới 200 dòng.
- [x] Bật `--strict` mặc định cho `tools/` trong `qa:limits`, `qa:check` & CI `traceability` (`npm run qa:limits -- --strict` 199/199 file PASS 0 warnings).

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|
| `PDR-20-P3-01` | Minor | Dùng `.size-exemptions.json` tạm rồi tách dần | Tách sạch toàn bộ 11 file (+ `tools/boundary/index.test.js` vùng vàng) trong một đợt Wave 2 -> `exempted=0`, `violations=0` ngay lập tức | Giảm nợ kỹ thuật, không phải quản lý exemption hết hạn | `APPLIED` |

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Ngày thực thi:** 2026-11-29 (Stage 2, Wave 2 — branch `hadinhkms/pqa-plan-std`).
- **Bảng trước / sau 11 file vượt trần (+ `tools/boundary/index.test.js` vùng vàng):**
  | File | Trước (dòng) | Sau (dòng) | Giới hạn |
  |---|---:|---:|---:|
  | `tools/boundary/index.js` | 372 | 171 | 250 |
  | `tools/scaffold/template.js` | 340 | 16 | 250 |
  | `tools/scaffold/index.js` | 683 | 128 | 250 |
  | `tools/qa/index.js` | 609 | 146 | 250 |
  | `tools/qa/index.test.js` | 895 | 242 | 800 |
  | `tools/qa/lib/commands.js` | 1093 | 22 | 250 |
  | `tools/qa/lib/commands.test.js` | 1422 | 477 | 800 |
  | `tools/qa/lib/sources.js` | 1678 | 34 | 250 |
  | `tools/qa/lib/sources.test.js` | 1324 | 460 | 800 |
  | `tools/qa/lib/learner.js` | 2744 | 62 | 250 |
  | `tools/qa/lib/learner.test.js` | 1256 | 492 | 800 |
  | `tools/boundary/index.test.js` _(vùng vàng)_ | 759 | 403 | 800 |
- **Số module/test/fixture mới sinh ra:** 67 file mới trong `tools/boundary/`, `tools/scaffold/`, `tools/qa/`, `tools/qa/lib/` (100% dưới vùng vàng 80%: mọi module ≤ 198 dòng, mọi test ≤ 579 dòng).
- **Cờ opt-in `--include=tools`:** Đã bổ sung vào `tools/qa/limits.js`, `tools/qa/lib/code-limits.js`, `tools/qa/lib/code-limits-scan.js` kèm unit test trong `tools/qa/limits.test.js`; mặc định `qa:limits` / `qa:check` vẫn chỉ quét `playwright/` (94 file) chờ Owner chốt `GAP-20-2`.
- **Kiểm chứng thực thi:**
  - `python .master_process/master.py audit .` → `MODULARITY: scanned=192 violations=0 exempted=0` (Exit 0)
  - `python .master_process/master.py doctor --project-path . --ci` → `DOCTOR: PASS` (Exit 0)
  - `node tools/qa/limits.js --include=tools --strict` → `quét 192 file trong "playwright, tools"` (Exit 0, 0 blocker/major)
  - `npm run qa:check` → Exit 0 (`boundary + drift + gaps + limits`)
  - `npm test` → `288/288 PASS` (0 fail)
  - So sánh `--json` trước/sau (`coverage`, `gaps`, `drift`, `summary`, `boundary`) → **5/5 IDENTICAL**
- **Cập nhật 2026-11-29 (Đóng GAP-20-2):** Bật mặc định quét `tools/` trong `tools/qa/limits.js` & `tools/qa/lib/code-limits.js` (hỗ trợ `--no-tools`), tách `tools/decisions/render.js`, cập nhật `tools/qa/limits.test.js` + `.github/copilot-instructions.md` + `AGENTS.md`/`CLAUDE.md`. `npm run qa:limits -- --strict` → `quét 199 file trong "playwright, tools"` PASS 0 cảnh báo.
