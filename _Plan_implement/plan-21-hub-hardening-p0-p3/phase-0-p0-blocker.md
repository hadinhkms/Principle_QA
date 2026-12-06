# Phase 0 — P0 Blocker: Gỡ Thư Mục Skill Rỗng

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE`  
> **Tác giả Nghiệp vụ:** `@principal-ba` · **Tác giả Kỹ thuật:** `@tl` · Research Gate: R0 Không áp dụng (L2)  
> **Cấp độ:** `L2` · **Ưu tiên:** `P0` · **Phụ thuộc:** Không

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File/Thư mục bị ảnh hưởng:** `.agents/skills/qa-security-testing/` (thư mục rỗng), kiểm chứng qua `tools/skills/index.test.js:43` và `tools/qa/consumer-onboarding.test.js:45`.
- **Behavior hiện tại:** Thư mục rỗng `.agents/skills/qa-security-testing/` tồn tại nhưng không có `SKILL.md`, khiến `npm run skills:check` báo lỗi `missing-skill-md` và làm fail 2 unit test (`tools/skills/index.test.js:43`, `tools/qa/consumer-onboarding.test.js:45`).
- **Data flow hiện tại:** `.agents/skills/*` → `tools/skills/index.js` (`skills:check`) → kiểm tra mỗi thư mục con phải có `SKILL.md` hợp lệ → Exit code `0` hoặc `1`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Xóa sạch thư mục rỗng `.agents/skills/qa-security-testing/` theo `ADR-01` (Phương án B); xác minh catalog 9 skills sạch và bộ test xanh trở lại.
- **Out-of-Scope:** Không tạo mới `qa-security-testing/SKILL.md`; không nới lỏng rule `missing-skill-md` trong `tools/skills/index.js`; không sửa các skill khác (thuộc Phase 2).
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-21-P0-01`: Loại bỏ blocker làm đỏ `skills:check` và `npm test` trên baseline `d139c27` bằng cách xóa thư mục rỗng `.agents/skills/qa-security-testing/`.
- `BR-21-P0-01`: Catalog skill của Hub giữ đúng 9 skill chính thức có `SKILL.md` đầy đủ; phạm vi security API/matrix tiếp tục do `qa-api-testing` và `docs/security-test-matrix.md` đảm nhiệm.
- `BR-21-P0-02`: Guardrail `missing-skill-md` trong `tools/skills/index.js` phải giữ nguyên độ nghiêm ngặt (không bỏ qua thư mục rỗng).

### A3. User Flow & Nhánh Lỗi/Hủy
- **Happy Path:** `Xóa thư mục .agents/skills/qa-security-testing/ → chạy npm run skills:check -- --json → chạy npm test → toàn bộ pass`.
- **Error Path:** Nếu vẫn còn file ẩn hoặc thư mục chưa xóa sạch trên Windows → dừng và báo lỗi filesystem, không bỏ qua bằng `.gitignore` hay sửa checker.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-21-P0-01`: Thư mục rỗng không được Git track (`git status` có thể không hiện nếu không kiểm tra untracked directories) → cần xác minh trực tiếp bằng filesystem check và `skills:check -- --json`.
- `EDGE-21-P0-02`: Nếu tạo tạm một thư mục rỗng trong unit test của `tools/skills/index.test.js`, checker vẫn phải bắt lỗi `missing-skill-md` (chứng minh không nới lỏng guard).

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-P0-01` (dẫn `REQ-21-P0-01`, `BR-21-P0-01`): Given thư mục rỗng `.agents/skills/qa-security-testing/` đã bị xóa When chạy `npm run skills:check -- --json` Then lệnh thoát `0`, báo đúng 9 skills hợp lệ và `0` findings `missing-skill-md`.
- `AC-P0-02` (dẫn `REQ-21-P0-01`, `BR-21-P0-02`): Given trạng thái repo sau khi xóa thư mục rỗng When chạy `npm test` Then `tools/skills/index.test.js:43` và `tools/qa/consumer-onboarding.test.js:45` đều PASS, đồng thời negative guard `missing-skill-md` vẫn hoạt động.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-21-P0-01`:
  - **Mục tiêu nghiệp vụ:** Đảm bảo QA Hub khởi đầu sạch trước khi thực thi các hạng mục P1–P3, không bị chặn bởi thư mục skill rỗng.
  - **Vai trò / Persona:** QA Hub Maintainer.
  - **Dữ liệu tiền đề:** Repo `D:\Principle_QA` tại commit `d139c27` đang tồn tại `.agents/skills/qa-security-testing/`.
  - **Các bước thao tác:** Xóa thư mục rỗng `.agents/skills/qa-security-testing/`; chạy `npm run skills:check -- --json` và `npm test`.
  - **Kết quả mong đợi:** `skills:check` exit `0` với 9 skills sạch; `npm test` xanh toàn bộ bao gồm `tools/skills/index.test.js` và `tools/qa/consumer-onboarding.test.js`.
  - **Truy vết:** `REQ-21-P0-01`, `BR-21-P0-01`, `BR-21-P0-02`, phủ `AC-P0-01`, `AC-P0-02`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx) & Danh Sách Task
- `TECH-21-P0-01` (dẫn `REQ-21-P0-01`, `BR-21-P0-01`, `ADR-01`): Chọn Phương án B — xóa thư mục rỗng `.agents/skills/qa-security-testing/`, lý do tránh trùng lặp phạm vi với `qa-api-testing` và `docs/security-test-matrix.md` thay vì viết vội `SKILL.md`.
- **Task `T0.1`:** Xác nhận `.agents/skills/qa-security-testing/` hoàn toàn rỗng (0 file) rồi xóa thư mục.
- **Task `T0.2`:** Chạy `npm run skills:check -- --json` và `npm test`, xác minh 2 test fail trước đó xanh trở lại và negative test `missing-skill-md` không bị suy giảm.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `.agents/skills/qa-security-testing/` | Directory | Xóa | N/A | 0 |
| `tools/skills/index.test.js` | Test | Kiểm chứng | 800 | Không đổi |
| `tools/qa/consumer-onboarding.test.js` | Test | Kiểm chứng | 800 | Không đổi |

### B3. Contract & Schemas
- Không đổi (`skills:check` JSON schema và quy tắc `missing-skill-md` giữ nguyên).

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Thời gian thực thi `skills:check` < 2 giây; không để lại file rác hoặc chỉnh sửa ngoài phạm vi thư mục rỗng.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rủi ro xóa nhầm nội dung nếu thư mục có file ẩn → kiểm tra `Get-ChildItem -Force` trước khi xóa; chỉ xóa khi rỗng 100%.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)

| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-P0-01` | `TC-P0-01` | `integration` | Yes | `tools/skills/index.test.js` | Positive: `npm run skills:check -- --json` exit `0`, đúng 9 skills, 0 findings |
| `AC-P0-02` | `TC-P0-02` | `integration` | Yes | `tools/qa/consumer-onboarding.test.js` | Regression: `npm test` xanh tại `index.test.js:43` và `consumer-onboarding.test.js:45` |
| `AC-P0-02` | `TC-P0-03` | `unit` | Yes | `tools/skills/index.test.js` | Negative guard: thư mục skill thiếu `SKILL.md` vẫn bị `missing-skill-md` bắt lỗi |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cách dùng lệnh hệ điều hành (`Remove-Item` / `rmdir`) để xóa thư mục rỗng an toàn trên Windows PowerShell.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn (zero blocking).

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] Thư mục `.agents/skills/qa-security-testing/` đã được xóa sạch (không còn trên đĩa).
- [x] Chạy `npm run skills:check -- --json` đạt Exit `0` với 9 skills hợp lệ, 0 findings.
- [x] Chạy `npm test` đạt Exit `0`; xác nhận `tools/skills/index.test.js:43` và `tools/qa/consumer-onboarding.test.js:45` PASS, negative guard `missing-skill-md` giữ nguyên.
- [x] Đính kèm Evidence Block 5 yếu tố tại mục `§I`.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
1. **Exact Commands:** `npm run skills:check -- --json` · `npm test` · `npm run qa:boundary`
2. **Exit Codes:** `0` · `0` · `0`
3. **Quantitative Metrics:** `skills:check`: `9` skills, `36` files, `0` findings; `npm test`: `298` pass, `0` fail, `0` skipped (`12.43s`); `qa:boundary`: `OK Manifest khớp với thực tế repo.`
4. **Terminal Output Snippet:**
   - `"ok": true, "scannedSkills": 9, "scannedFiles": 36, "findings": [], "blockingCount": 0`
   - `ℹ tests 298 | ℹ pass 298 | ℹ fail 0 | ℹ skipped 0 | ℹ duration_ms 12427.3766`
5. **Git Revision & Working Tree:** `64221f6a653e13961a4f3ac4560dde4f65656f5a` (`hadinhkms/mizuchi`, synced `_Plan_implement/plan-21-hub-hardening-p0-p3/` & `_Plan_implement/README.md`, `.agents/skills/qa-security-testing/` absent in worktree)
