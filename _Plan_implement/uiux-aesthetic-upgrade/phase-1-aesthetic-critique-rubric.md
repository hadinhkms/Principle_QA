# Phase 1 — Aesthetic Craft & Cognitive Load Critique Layer (`qa-ui-review` & `qa-user-perspective`)

> **Tác giả Nghiệp vụ:** @ba · **Tác giả Kỹ thuật:** @tl · **Research:** `RES-50` · **Revision:** `R2` (`DEC-WAVE2-03`)  
> **Cấp độ:** L3 · **Trạng thái:** `IMPLEMENTED — READY FOR GATE 3/4`

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:**
  - `.agents/skills/qa-ui-review/SKILL.md` (189L; đang dẫn `the 19-point rubric`, Quick workflow bước 3 liệt kê nhóm A–E)
  - `.agents/skills/qa-ui-review/references/ui-review-rubric.md` (116L; **5 nhóm A–E, 19 mục**, trong đó mục 16–19 là Dashboard/Data Grid/Workflows)
  - `.agents/skills/qa-ui-review/references/aesthetic-craft-rubric.md` (tùy chọn tách, dẫn từ Section F nếu vượt vùng vàng)
  - `.agents/skills/qa-user-perspective/SKILL.md` (143L) & `.agents/skills/qa-user-perspective/references/personas-and-heuristics.md` (136L)
  - `tools/skills/aesthetic-rubric.test.js` (tạo mới, chạy qua `npm test` / `npm run qa:ci`)
- **Behavior hiện tại:** `qa-ui-review` dùng rubric 5 nhóm A–E (19 mục: A layout/content 1–3, B mobile/input 4–8, C state/interaction/async 9–11, D overlays/stability/motion/themes 12–15, E dashboard/data grid/workflows 16–19); `qa-user-perspective` đánh giá theo persona, 4 câu cognitive walkthrough, 10 heuristic Nielsen, checklist design & Dashboard/Admin (`UXF-xx`/`EXP-xx`/`SPEC-xx`/`Q-xxx`, thang mức độ `0–4`). Chưa có tiêu chí định lượng cho tải nhận thức (Cognitive Load), phân cấp thị giác trắng đen, và phát hiện AI-slop.
- **Data flow hiện tại:** `App URL / Source → qa-ui-review / qa-user-perspective → Report (BUG-xx / UI-RISK-xx / UI-REC-xx / Q-001 hoặc UXF-xx / EXP-xx / SPEC-xx / Q-xxx)`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:**
  1. Mở rộng `.agents/skills/qa-ui-review/references/ui-review-rubric.md` thêm **Section F — Aesthetic Craft & Anti-AI-Slop (mục 20, hoặc tách `references/aesthetic-craft-rubric.md` dẫn từ Section F)**, giữ nguyên 100% Mục 1–19 (Nhóm A–E):
     - Phép thử phân cấp thị giác Grayscale-First (cấu trúc có rõ khi bỏ màu không).
     - Danh mục AI-slop phổ biến (nested cards, identical icon+heading+text card grids, eyebrows/kickers trên mọi mục, gradient text, decorative glassmorphism, side-stripe border, chữ xám trên nền màu, emoji thay icon, unstyled browser surfaces).
     - **Ngoại lệ Glassmorphism hợp lệ (CAD/NLE):** KHÔNG gắn `UI-SLOP-xx` cho floating HUD/overlay glassmorphism có chủ đích khi đạt tương phản chữ WCAG AA và có fallback `prefers-reduced-transparency`.
     - Kỷ luật báo cáo: **Nêu rõ cần gỡ bỏ gì, không chỉ thêm gì** (visible problem → impact lên cảm nhận/usability → fix direction gắn Steering Verb).
  2. Cập nhật `.agents/skills/qa-ui-review/SKILL.md`:
     - Đổi liên kết `the 19-point rubric` → **`the 20-point rubric`** và bổ sung **`F aesthetic craft`** vào Quick workflow bước 3.
     - Bổ sung phân loại `UI-SLOP-xx` (`P0–P3`) và nêu rõ **quan hệ với Rule 14**: `UI-SLOP-xx` chỉ nâng thành `BUG-xx` (blocking release) khi thỏa đủ cổng tái hiện & dual-proof tại Rule 14 (ví dụ lỗi a11y/contrast làm hỏng luồng); phát hiện tĩnh (source-only) luôn giữ `UI-RISK-xx` / `UI-SLOP-xx (Static)`.
     - Bảo toàn nguyên vẹn mẫu `Q-001` và bộ trạng thái `Pass / Risk / Fail / Not verified / N/A` (`docs-consistency.test.js` `P5-W4-01`).
  3. Bổ sung **Cognitive Load 8-Item Assessment** vào `qa-user-perspective`:
     - Đặt chi tiết 8 mục (single focus, chunking ≤ 4, grouping, visual hierarchy, one decision at a time, ≤ 4 choices, working memory, progressive disclosure) kèm thang điểm chung `0–1` (tốt) / `2–3` (trung bình) / `4+` (nặng, đồng bộ `Design_Lab`) và bảng **ánh xạ sang mã `UXF-xx` (thang mức độ `0–4`)** tại `.agents/skills/qa-user-perspective/references/personas-and-heuristics.md` (không nhồi chi tiết vào `SKILL.md`).
     - Cập nhật gọn `.agents/skills/qa-user-perspective/SKILL.md` (Bước 3–4) dẫn chiếu mục Cognitive Load mới trong reference.
  4. Tạo unit test kiểm chứng Markdown rubric & skill tại **`tools/skills/aesthetic-rubric.test.js`** (chạy trong `npm test` & `npm run qa:ci`).
- **Out-of-Scope:** Code Playwright automation helper và harness Chromium (Phase 2).
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-01` (`IMP-4`): Rubric mới giữ nguyên Mục 1–19 (Nhóm A–E), chỉ mở rộng **Section F (Mục 20)** (hoặc tách `references/aesthetic-craft-rubric.md` dẫn từ Section F) và cập nhật `qa-ui-review/SKILL.md` sang `the 20-point rubric` + `F aesthetic craft` ở Quick workflow bước 3.
- `REQ-02` (`IMP-4`): Giữ nguyên cổng xác nhận bug (Rule 14) — `UI-SLOP-xx` chỉ nâng thành `BUG-xx` (blocking release) khi thỏa đủ Rule 14; phát hiện tĩnh giữ `UI-RISK-xx` / `UI-SLOP-xx (Static)`; giữ nguyên `Q-001` & `Pass / Risk / Fail / Not verified / N/A`.
- `REQ-05` (`IMP-4`): Ánh xạ Cognitive Load 8 mục (`0–1`→`UXF` mức `0–1`; `2–3`→`UXF` mức `2`; `4+`→`UXF` mức `3–4`, đồng bộ `Design_Lab`) vào `references/personas-and-heuristics.md`; miễn trừ `UI-SLOP-xx` cho floating HUD/overlay glassmorphism CAD/NLE đạt WCAG AA + fallback `prefers-reduced-transparency`.
- `BR-01` (Legal Firewall & Skill Link Hygiene): Nội dung viết mới clean-room (0 copy nguồn `RED`); trong `.agents/skills/*` cấm link tương đối thoát repo và cấm backtick `scripts/...` / `references/...` không tồn tại cục bộ (`tools/skills/links.js`).

### A3. User Flow & Nhánh Lỗi/Hủy
- `QA chạy $qa-ui-review hoặc $qa-user-perspective → chấm Nhóm A–E (Mục 1–19) + Section F (Mục 20) & Cognitive Load 8 mục → xuất báo cáo tách BUG-xx / UI-SLOP-xx / UI-RISK-xx / UI-REC-xx / Q-001 (hoặc UXF-xx thang 0–4)`.
- Nhánh lỗi: Chỉ có source code, không chạy được trình duyệt → ghi rõ `UI-RISK-xx` / `UI-SLOP-xx (Static)` và trạng thái `Not verified` cho phần visual rendering; không nâng thành `BUG-xx`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-01`: Review ở chế độ `Quick` chỉ chạm 1 component nhỏ → chỉ kích hoạt các mục áp dụng trong Section F (Mục 20), không đòi đánh giá toàn trang.
- `EDGE-04`: Workspace CAD/NLE dùng floating HUD/overlay glassmorphism đạt WCAG AA contrast và có fallback `prefers-reduced-transparency` → không gắn `UI-SLOP-xx`.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-01`: `ui-review-rubric.md` giữ nguyên Mục 1–19 (Nhóm A–E) và bổ sung **Section F — Aesthetic Craft & Anti-AI-Slop (Mục 20**, hoặc tách `references/aesthetic-craft-rubric.md` dẫn từ Section F) gồm Grayscale-First, AI-slop checklist, ngoại lệ glassmorphism CAD/NLE, và remove-before-add format; `qa-ui-review/SKILL.md` cập nhật `the 20-point rubric` + `F aesthetic craft` trong Quick workflow bước 3 (`REQ-01`, `BR-01`).
- `AC-02`: `qa-ui-review/SKILL.md` bổ sung bảng `UI-SLOP-xx` (`P0–P3`) nêu rõ quan hệ Rule 14 (`BUG-xx` chỉ khi thỏa Rule 14; phát hiện tĩnh giữ `UI-RISK-xx` / `UI-SLOP-xx (Static)`), bảo toàn `Q-001` & `Pass / Risk / Fail / Not verified / N/A`, 0 broken link/backtick thoát repo (`REQ-02`, `BR-01`).
- `AC-03`: `qa-user-perspective/references/personas-and-heuristics.md` tích hợp chi tiết Cognitive Load 8 mục (thang `0–1`/`2–3`/`4+` đồng bộ `Design_Lab`) ánh xạ sang `UXF-xx` (`0–4`) được dẫn chiếu gọn từ `qa-user-perspective/SKILL.md`; toàn bộ cổng gốc **`npm run qa:ci`** (gồm `npm test`, `qa:boundary --strict`, `skills:check`, `qa:drift --strict`, `qa:gaps --strict`, `qa:limits --strict`, `qa:matrix:check`) PASS 100% (`REQ-05`).

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-01`: **Mục tiêu:** QA Agent phát hiện lỗi thẩm mỹ & quá tải nhận thức chính xác, không đánh nhầm HUD hợp lệ. **Vai trò:** Senior QA. **Các bước:** Áp dụng `$qa-ui-review Full` + `$qa-user-perspective` lên fixture UI có nested card + 9 nút trên 1 vùng và 1 floating HUD CAD đạt WCAG AA + `prefers-reduced-transparency`. **Kết quả:** Xuất `UI-SLOP-xx` (tách `BUG-xx` theo Rule 14) + Cognitive Load ≥ 4 ánh xạ `UXF-xx` mức `3–4`, không gắn `UI-SLOP-xx` cho HUD hợp lệ. **Truy vết:** `REQ-01`, `REQ-02`, `REQ-05`, `AC-01`, `AC-03`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-01` (`IMP-4`): Áp dụng Progressive Disclosure — đặt chi tiết Section F trong `references/ui-review-rubric.md` (tách `references/aesthetic-craft-rubric.md` nếu chạm vùng vàng) và đặt chi tiết Cognitive Load 8 mục + ánh xạ `UXF-xx` trong `references/personas-and-heuristics.md` để giữ `SKILL.md` nhẹ.
- `TECH-03` (`IMP-4`, `BR-01`): Kiểm thử Markdown skill/rubric viết bằng `node:test` tại `tools/skills/aesthetic-rubric.test.js` (thuộc nhóm `ship` `tools/skills` trong `sync-manifest.json`, chạy trong `npm test` & `npm run qa:ci`) vì đặt trong `playwright/tests/` sẽ làm gãy `eslint` (`TC-xxx`), `qa:boundary` và `qa:gaps`/`qa:drift` (`P0-QA-2`).

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `.agents/skills/qa-ui-review/SKILL.md` | Skill | Sửa | ≤ 240 | ~220 |
| `.agents/skills/qa-ui-review/references/ui-review-rubric.md` | Reference | Sửa | ≤ 200 | ~175 |
| `.agents/skills/qa-ui-review/references/aesthetic-craft-rubric.md` | Reference (tùy chọn tách) | Tạo | ≤ 150 | ~90 |
| `.agents/skills/qa-user-perspective/SKILL.md` | Skill | Sửa | ≤ 200 | ~160 |
| `.agents/skills/qa-user-perspective/references/personas-and-heuristics.md` | Reference | Sửa | ≤ 220 | ~185 |
| `tools/skills/aesthetic-rubric.test.js` | Unit Test | Tạo | ≤ 150 | ~100 |

### B3. Contract & Schemas
- Không thay đổi schema traceability `REQ -> AC -> TC -> AUTO`; giữ nguyên hợp đồng kiểm tra của `tools/qa/docs-consistency.test.js` (`Q-001`, `Pass / Risk / Fail / Not verified / N/A`) và `tools/skills/checks.js`.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- `npm run qa:ci` (root: `npm test` + `qa:check` [`qa:boundary --strict`, `qa:drift --strict`, `qa:gaps --strict`, `qa:limits --strict`, `skills:check`] + `qa:matrix:check`) PASS 100%; `npm run verify` tại `playwright/` PASS 100%.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rủi ro `ui-review-rubric.md` dài quá vùng vàng → tách chi tiết Section F sang `references/aesthetic-craft-rubric.md` dẫn từ Section F (mục 20).
- Rủi ro `skills:check` fail vì link thoát repo hoặc backtick `scripts/...` → chỉ dùng đường dẫn nội bộ có thật trong skill và chạy `npm run qa:ci` xác minh.

---

## C. Ma Trận Kiểm Thử

| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-01` | `TC-1.1` | `unit` | Yes | `tools/skills/aesthetic-rubric.test.js` | Kiểm Section F (Mục 20), giữ Mục 1–19, `the 20-point rubric` + `F aesthetic craft` & ngoại lệ glassmorphism CAD/NLE (`npm test`) |
| `AC-02` | `TC-1.2` | `unit` | Yes | `tools/skills/aesthetic-rubric.test.js` | Kiểm `UI-SLOP-xx`, quan hệ Rule 14, bảo toàn `Q-001` & `Pass / Risk / Fail / Not verified / N/A`, clean links (`npm run qa:ci`) |
| `AC-03` | `TC-1.3` | `unit` | No | `tools/skills/aesthetic-rubric.test.js` | Kiểm 8 mục Cognitive Load (`0–1`/`2–3`/`4+`) & ánh xạ `UXF-xx` (`0–4`) tại `personas-and-heuristics.md` + `npm run qa:ci` |

---

## D. Phạm Vi Dev Được Tự Quyết
- Tách `references/aesthetic-craft-rubric.md` (dẫn từ Section F mục 20) nếu `ui-review-rubric.md` vượt ~180 dòng.

## E. Câu Hỏi Mở & Giả Định
- 0 câu hỏi chặn.

## F. Tiêu Chí Ra Phase
- [x] `TC-1.1` .. `TC-1.3`, `npm run qa:ci` (root) và `npm run verify` (`playwright/`) PASS 100% kèm Evidence Block 5 yếu tố.
- [ ] `UAT-01` đạt `UAT ACCEPTED` (chờ Gate 3/4).

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Lệnh & Exit:** `npm run qa:ci` (root) `EXIT 0`; `npm run verify` (`playwright/`) `EXIT 0`; `python D:\_Master_Process\master.py verify D:\Principle_QA` `EXIT 0`.
- **Phạm vi:** `ui-review-rubric.md` (144L, Section F mục 20), `qa-ui-review/SKILL.md` (195L), `personas-and-heuristics.md` (159L, mục 6.2), `qa-user-perspective/SKILL.md` (145L), `tools/skills/aesthetic-rubric.test.js` (95L, `TC-1.1..1.3`).
- **Kết quả:** `skills:check` 9 skills / 36 `.md` 0 lỗi; `qa:limits --strict` 208 files PASS; `qa:boundary`/`qa:drift`/`qa:gaps`/`qa:matrix:check` PASS.
- **Môi trường / Unverified Scope:** 2026-12-20, Windows PowerShell cục bộ (`D:\Principle_QA`). Gate 3/4 (`UAT-01` review/sign-off) chờ người duyệt độc lập; 0 commit/push.
