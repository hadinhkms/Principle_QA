# Phase 3 — Thêm QA gate cho skill catalog (`skills:check`)

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DRAFT`  
> **Tác giả Nghiệp vụ:** @qa-ba · **Tác giả Kỹ thuật:** @qa-tl · **Research:** R1 inline (2026-11-06)  
> **Cấp độ:** L3 · **Phụ thuộc:** Plan 20 (khả thi tự chủ 100% trong `Principle_QA`)

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `tools/skills/` (tạo mới, khai `ship` trong `sync-manifest.json`), `package.json`, `.github/workflows/playwright.yml`, `.agents/skills/*`.
- **Behavior hiện tại:** `npm run qa:check` mới kiểm boundary, traceability và limits của `playwright/`; chưa có gate tự động kiểm tra toàn bộ 9 skill trong `.agents/skills/` (frontmatter chuẩn Agent Skills Spec, đường dẫn tương đối hỏng, lệnh `npm run`/helper không tồn tại).
- **Data flow hiện tại:** `.agents/skills/*/SKILL.md → (chỉ kiểm thủ công)`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Tạo `npm run skills:check` (zero-dependency Node core tương thích Agent Skills Spec, giữ kiến trúc zero-dep của `tools/`); kiểm frontmatter (`name` == folder, `description` length/format), kiểm mọi link tương đối/file tham chiếu tồn tại, phát hiện lệnh `npm run` và helper API không tồn tại trong repo sở hữu (hoặc đánh dấu rõ prerequisite ngoài); tích hợp vào CI workflow; ghi nhận quy trình smoke test discovery đa agent (Copilot, Claude Code, Codex, Gemini CLI).
- **Out-of-Scope:** Không thêm dependency nặng không cần thiết vào root `package.json`; không giả mạo kết quả chạy trên agent bên ngoài khi chưa chạy thật.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-19-P3` (dẫn `IMP-19-3`): Mọi thay đổi skill có frontmatter sai, link hỏng, lệnh không hợp lệ hoặc helper không tồn tại bị chặn ngay trước khi phát hành.
- `BR-19-P3-01`: Validator hoạt động fail-closed (exit 1 khi có lỗi), giữ nguyên quy ước zero-dependency của `tools/` và tuân thủ trần dòng Rule 15 (< 200 dòng/module).

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Chạy npm run skills:check → quét tất cả .agents/skills/*/SKILL.md & references/ → exit 0 nếu sạch`.
- Error Path: Thiếu frontmatter `name`/`description`, `name` lệch tên thư mục, link tương đối gãy, `npm run <unknown>` không có trong `package.json` → báo file:line + nguyên nhân và exit 1.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-19-P3-01`: Lệnh ví dụ của repo consumer hoặc prerequisite ngoài (ví dụ `npm run check:framework`, `npx playwright ...`) được khai rõ trong phần prerequisite hoặc block minh hoạ → phân biệt với lệnh nội bộ Hub, tránh false positive nhưng không nuốt lỗi thật.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-19-P3-01` (dẫn `BR-19-P3-01`): Given toàn bộ skill hiện tại trong `.agents/skills/` When chạy `npm run skills:check` Then exit 0; và khi tạo fixture skill hỏng frontmatter/link/command trong unit test Then validator fail với mã lỗi tường minh.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-19-P3-01`:
  - **Mục tiêu nghiệp vụ:** Ngăn regression trong bộ 9+ QA skills khi Hub phát triển nhanh.
  - **Vai trò / Persona:** QA Hub Maintainer.
  - **Dữ liệu tiền đề:** `.agents/skills/` hiện hữu và 1 thay đổi mẫu cố tình làm hỏng link/frontmatter.
  - **Các bước thao tác:** Chạy `npm run skills:check` trên repo sạch rồi trên fixture lỗi.
  - **Kết quả mong đợi:** Repo sạch exit 0; fixture lỗi bị chặn với đường dẫn file:line chính xác.
  - **Truy vết:** `REQ-19-P3`, `BR-19-P3-01`, phủ `AC-19-P3-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-19-P3-01` (dẫn `REQ-19-P3`, `IMP-19-3`): Chọn validator nội bộ bằng Node.js core zero-dependency trong `tools/skills/` (tương thích tiêu chí `skills-ref validate`) vì root `package.json` có nguyên tắc zero external dependency và dễ tái sử dụng ở mọi satellite.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `tools/skills/index.js` | Module | Tạo | 250 | 140 |
| `tools/skills/checks.js` | Module | Tạo | 250 | 170 |
| `tools/skills/index.test.js` | Test | Tạo | 800 | 260 |
| `package.json` | Module | Sửa (thêm `skills:check`) | 250 | 32 |
| `sync-manifest.json` | Module | Sửa (khai `tools/skills` nhóm `ship`) | 250 | 210 |
| `.github/workflows/playwright.yml` | Module | Sửa (thêm step `skills:check`) | 250 | 230 |

### B3. Contract & Schemas
- CLI hỗ trợ `node tools/skills` và `node tools/skills --json --strict`.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có (zero-dependency Node core; tương thích spec `IMP-19-3`).

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Thời gian chạy `npm run skills:check` < 1s; mọi module < 200 dòng (dưới vùng vàng Rule 15).

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Thêm thư mục `tools/skills` mà quên khai `sync-manifest.json` → cập nhật `sync-manifest.json` cùng PR và chạy `npm run qa:check`.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-19-P3-01` | `TC-19-P3-01` | `unit` | Yes | `tools/skills/index.test.js` | Healthy repo + negative fixtures (bad frontmatter, broken link, unknown npm script, missing helper export) |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cấu trúc JSON finding report của `tools/skills` và regex phân tích Markdown link/command.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn (zero blocking) cho validator zero-dependency tại Hub. Smoke test discovery trực tiếp trên từng agent bên ngoài (Copilot, Claude Code, Codex, Gemini CLI) phụ thuộc môi trường runtime của từng agent.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [ ] Tạo `skills:check` kiểm tên thư mục/frontmatter, giới hạn Agent Skills Spec, đường dẫn tương đối và file tham chiếu tồn tại.
- [ ] Phát hiện lệnh shell/npm và helper API nêu trong skill nhưng không có ở repo sở hữu; phân biệt prerequisite ngoài.
- [ ] Chốt & triển khai validator zero-dependency tương thích `skills-ref validate` (không thêm dependency ngoài khi chưa cần).
- [ ] Thực hiện smoke test chọn lọc discovery trên các agent mục tiêu (Copilot, Claude Code, Codex, Gemini CLI) khi có môi trường.
- [ ] Tích hợp `skills:check` vào CI workflow và `npm test` + `qa:check` PASS.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
_(Chưa thực thi — Backlog Stage 2 Wave 3)_
