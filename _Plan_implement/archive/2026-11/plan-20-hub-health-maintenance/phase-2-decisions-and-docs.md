# Phase 2 — Decision log & tài liệu lệch

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DONE` (11/11 `decisions.json` đã chốt & render; `qa:summary` 0 pending / 0 blocking)  
> **Tác giả Nghiệp vụ:** @qa-owner · **Tác giả Kỹ thuật:** @tl · **Research:** Không áp dụng (L2)  
> **Cấp độ:** L2 · **Ưu tiên:** P1 · **Phụ thuộc:** không (song song Phase 1)

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `decisions.json`, `DECISIONS.md`, `tools/boundary/index.js`, `tools/boundary/index.test.js`, `CLAUDE.md`, `AGENTS.md`.
- **Behavior hiện tại:** `npm run decisions` có 10 quyết định chờ (7 `blocking` từ 2026-09/10, nhiều mục thuộc satellite hoặc `REQ-001` demo); `tools/boundary` in nhãn `SEED (chỉ copy khi thiếu)` lệch với thực tế sync đang ghi đè; `CLAUDE.md`/`AGENTS.md` thiếu lệnh `npm run qa:learn`.
- **Data flow hiện tại:** `decisions.json → npm run decisions:render → DECISIONS.md`; `tools/boundary → stdout`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** (a) Tự chủ: sửa nhãn `SEED` trung thực trong `tools/boundary/index.js` + test, bổ sung `npm run qa:learn` vào bảng lệnh `CLAUDE.md` & `AGENTS.md`; (b) Chờ Owner: duyệt D-01..D-11 (đặc biệt D-10 cho Plan 19 Phase 2) rồi chạy `npm run decisions:render`.
- **Out-of-Scope:** Không tự điền `answer` trong `decisions.json` thay Owner.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-20-P2`: Output tool và tài liệu lệnh khớp 100% hành vi thực tế; decision log không tồn đọng mục `blocking` quá hạn.
- `BR-20-P2-01`: Không bao giờ sửa tay `DECISIONS.md` hay tự chốt `decisions.json` thay Owner; `CLAUDE.md` và `AGENTS.md` phải giống nhau 100%.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Sửa nhãn boundary + test & thêm qa:learn vào CLAUDE/AGENTS → Owner duyệt D-01..D-11 → chạy decisions:render → verify`.
- Error Path: Owner chưa chốt decisions → hoàn tất phần tự chủ (nhãn boundary + bảng lệnh), giữ nguyên trạng thái `pending` của `decisions.json`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-20-P2-01`: Đổi nhãn output trong `tools/boundary/index.js` có thể làm fail assertion chuỗi trong `tools/boundary/index.test.js` → phải cập nhật test tương ứng cùng lúc.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-20-P2-01` (dẫn `BR-20-P2-01`): Given cập nhật nhãn `SEED` và bảng lệnh When chạy `npm test` và `npm run qa:boundary` Then output khớp `docs/hub-and-project-boundary.md`, `CLAUDE.md` == `AGENTS.md`, và sau khi Owner duyệt `decisions.json`, `qa:summary` không còn `blocking` quá hạn.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-20-P2-01`:
  - **Mục tiêu nghiệp vụ:** Người đọc `qa:boundary`, `AGENTS.md` và `qa:summary` không bị hiểu nhầm hành vi sync hay bị nhiễu bởi quyết định quá hạn.
  - **Vai trò / Persona:** QA Engineer / Consumer Maintainer.
  - **Dữ liệu tiền đề:** `decisions.json`, `tools/boundary`, `AGENTS.md`, `CLAUDE.md`.
  - **Các bước thao tác:** Chạy `npm run qa:boundary`, `npm run qa:summary`, đối chiếu `AGENTS.md` với `package.json`.
  - **Kết quả mong đợi:** Nhãn `SEED` nêu rõ hành vi thực tế; `qa:learn` có trong bảng lệnh; decision log sạch mục quá hạn sau duyệt.
  - **Truy vết:** `REQ-20-P2`, `BR-20-P2-01`, phủ `AC-20-P2-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-20-P2-01` (dẫn `REQ-20-P2`): Chú thích rõ ở nhãn `SEED` trong `tools/boundary/index.js` và gỡ chú thích khi Plan 19 Phase 2 triển khai copy-if-missing thực sự, vì sửa nhãn giúp loại hiểu nhầm ngay mà không phá schema manifest.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `tools/boundary/index.js` | Module | Sửa (1 dòng nhãn; tách ở Phase 3) | 250 | — |
| `tools/boundary/index.test.js` | Test | Sửa | 800 | 700 |
| `CLAUDE.md` | Module | Sửa | 250 | 120 |
| `AGENTS.md` | Module | Sửa | 250 | 120 |
| `decisions.json` | Data | Sửa (Owner) | — | — |

### B3. Contract & Schemas
- Không đổi JSON schema của `tools/boundary --json` và `decisions.json`.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- `CLAUDE.md` và `AGENTS.md` giữ nội dung đồng bộ tuyệt đối (đều thuộc nhóm `ship`).

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Sửa `tools/boundary/index.js` khi file đang 368 dòng → chỉ sửa 1 dòng nhãn ở Phase 2, refactor tách file ở Phase 3.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-20-P2-01` | `TC-20-P2-01` | `unit` | Yes | `tools/boundary/index.test.js` | Kiểm nhãn `SEED` mới và `npm test` pass |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Câu chữ chính xác của chú thích `SEED` và vị trí dòng `qa:learn` trong bảng lệnh.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- `GAP-20-1` (`CLOSED` — 2026-11-29): CEO (Owner-delegated) đã chốt toàn bộ 10 mục `pending` (`D-01..D-03`, `D-05..D-11`) trong `decisions.json` và tách `tools/decisions/render.js` để đưa `tools/decisions/index.js` về dưới 200 dòng.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [x] Duyệt từng quyết định (`D-01..D-11`), đóng mục ngoài phạm vi Hub, chốt `D-10` giữ `.github/workflows` là `own`.
- [x] Chạy `npm run decisions:render` cập nhật `DECISIONS.md` (11/11 đã xác nhận).
- [x] Đổi nhãn `SEED` trong `tools/boundary/index.js` thành `SEED (dự định copy-if-missing — sync hiện vẫn ghi đè)` & cập nhật `tools/boundary/index.test.js` (và thêm `blob-report` vào `IGNORED`).
- [x] Thêm `npm run qa:learn` vào bảng lệnh trong `CLAUDE.md` và `AGENTS.md` (đồng bộ 100%, kiểm tự động bởi `P5-W2-05`).
- [x] `npm run qa:summary` đạt `0 pending / 0 blocking`; `npm test` PASS 100%.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Phần tự chủ hoàn tất 2026-11-29 (Stage 2 Wave 1, nhánh `hadinhkms/pqa-plan-std`, base `aa5c956`):**
  - `npm run qa:check` → Exit `0`; output hiển thị trung thực `SEED (dự định copy-if-missing — sync hiện vẫn ghi đè)`.
  - `npm test` → Exit `0` (**287/287 pass**), gồm `tools/boundary/index.test.js` và `P5-W2-05` kiểm đồng bộ `CLAUDE.md` ↔ `AGENTS.md`.
  - `decisions.json` không bị chỉnh sửa (giữ nguyên cho Owner quyết định).
