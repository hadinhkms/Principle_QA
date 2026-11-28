# Phase 3 — Thêm QA gate cho skill catalog (`skills:check`)

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `IN_PROGRESS` (Hub autonomous 100% DONE; external live multi-agent discovery smoke deferred to respective runtimes)  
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
| Path | Loại File | Thao Tác | Trần Số Dòng | Thực Tế |
|---|---|:---:|:---:|:---:|
| `tools/skills/index.js` | Module | Tạo | 250 | 112 |
| `tools/skills/frontmatter.js` | Module | Tạo | 250 | 142 |
| `tools/skills/links.js` | Module | Tạo | 250 | 95 |
| `tools/skills/checks.js` | Module | Tạo | 250 | 171 |
| `tools/skills/index.test.js` | Test | Tạo | 800 | 156 |
| `package.json` | Module | Sửa (thêm `skills:check`) | 250 | 32 |
| `sync-manifest.json` | Module | Sửa (khai `tools/skills` nhóm `ship`) | 250 | 210 |
| `.github/workflows/playwright.yml` | Module | Sửa (thêm step `skills:check`) | 250 | 235 |
| `AGENTS.md` / `CLAUDE.md` | Module | Sửa (đồng bộ bảng lệnh `skills:check`) | 250 | 78 |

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
- [x] Tạo `skills:check` kiểm tên thư mục/frontmatter, giới hạn Agent Skills Spec, đường dẫn tương đối và file tham chiếu tồn tại (`tools/skills/{index,frontmatter,links,checks}.js`).
- [x] Phát hiện lệnh shell/npm và helper API nêu trong skill nhưng không có ở repo sở hữu; phân biệt prerequisite ngoài (`checkCommandsAndHelpers`).
- [x] Chốt & triển khai validator zero-dependency tương thích `skills-ref validate` (`TECH-19-P3-01`; không thêm dependency ngoài vào root `package.json`).
- [ ] Thực hiện smoke test chọn lọc discovery trực tiếp trên runtime các agent mục tiêu (Copilot, Claude Code, Codex, Gemini CLI) khi có môi trường từng agent (không giả mạo kết quả khi chưa chạy thật — xem `docs/consumer-onboarding.md`).
- [x] Tích hợp `skills:check` vào CI workflow (`.github/workflows/playwright.yml`, job `traceability`), khai `tools/skills` trong `sync-manifest.json` (`ship`), đồng bộ `AGENTS.md`/`CLAUDE.md` và `npm test` + `qa:check` PASS.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|
| `PDR-19-P3-01` | Local | B2 dự kiến 2 module `index.js` + `checks.js` | Tách thành 4 module đơn trách nhiệm (`index.js` 112L, `frontmatter.js` 142L, `links.js` 95L, `checks.js` 171L) để giữ mọi file dưới vùng vàng 200 dòng (Rule 15) và hỗ trợ tham chiếu `templates/` gốc | Không đổi CLI/contract; tăng độ rõ & đạt `audit 0 violations` | `APPROVED` |

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Ngày thực thi:** 2026-11-29 (Stage 2 Wave 3)
- **Thành phần triển khai:**
  - `tools/skills/frontmatter.js` (142 dòng): parser YAML frontmatter (hỗ trợ `>-`/`|` multiline, BOM/CRLF) + kiểm Agent Skills Spec (`name == folder`, kebab-case ≤ 64, `description` non-empty ≤ 1024).
  - `tools/skills/links.js` (95 dòng): kiểm relative links (chặn path thoát repo & link hỏng) và file tham chiếu `` `references|workflows|templates|scripts/...` `` (chấp nhận `templates/` cấp repo root và cấp skill).
  - `tools/skills/checks.js` (171 dòng): thu thập scripts từ `package.json` + `playwright/package.json` và helper `expectXxx(...)` từ `playwright/tests/{support,fixtures}/`, kiểm lệnh & helper API trong toàn bộ 9 skills (bỏ qua prerequisite ngoài).
  - `tools/skills/index.js` (112 dòng): CLI fail-closed (`--json`, `--strict`, `--skills-dir`; cờ lạ trả exit 2).
  - `tools/skills/index.test.js` (156 dòng): 5 test (positive trên `.agents/skills/` thật + negative frontmatter, links, commands/helpers, CLI flags).
  - Đăng ký `"skills:check": "node tools/skills/index.js"` trong `package.json`, thêm `tools/skills` nhóm `ship` trong `sync-manifest.json`, nối bước `npm run skills:check` vào job `traceability` của `.github/workflows/playwright.yml`, đồng bộ `AGENTS.md` + `CLAUDE.md`.
- **Kết quả kiểm chứng:**
  - `npm run skills:check`: Exit 0 — `quét 9 skills (36 file .md) trong ".agents/skills"` → `✓ Tất cả skills hợp lệ`.
  - `node --test tools/skills/index.test.js`: 5/5 PASS.
  - `node tools/qa/limits.js --include=tools --strict`: Exit 0 (0 cảnh báo mới trên `tools/skills/`).
  - `python .master_process/master.py audit .`: `violations=0`.
- **Phần còn lại (Ngoài repo / Runtime ngoài):** Smoke test discovery trực tiếp trên runtime Copilot, Claude Code, Codex, Gemini CLI được ghi rõ trạng thái "Chưa xác minh độc lập" trong `docs/consumer-onboarding.md`.
