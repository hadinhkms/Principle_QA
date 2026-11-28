# Phase 1 — Chuẩn hóa onboarding và nguồn phát hành

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DRAFT`  
> **Tác giả Nghiệp vụ:** @qa-ba · **Tác giả Kỹ thuật:** @qa-tl · **Research:** R1 inline (2026-11-06)  
> **Cấp độ:** L3 · **Phụ thuộc:** Plan 20

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `docs/consumer-onboarding.md` (tạo mới), `README.md`, `AGENTS.md`, `tools/qa/` (smoke fixture test).
- **Behavior hiện tại:** `AGENTS.md` chỉ nêu skills lấy từ bản đã commit/push trên `origin/main`; chưa có hướng dẫn bước-theo-bước cho repo nhận (pin commit/tag, cập nhật, provenance, local overrides) và chưa có ma trận tương thích đa agent.
- **Data flow hiện tại:** `Principle_QA (origin/main) → consumer copy / Hub sync → consumer .agents/skills/`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Hướng dẫn onboarding consumer; ma trận tương thích agent (format chung vs wrapper riêng vs chưa xác minh); chốt kênh phân phối (sync nội bộ vs `npx skills` vs cả hai); thêm smoke test cài/đồng bộ skill trên fixture consumer sạch.
- **Out-of-Scope:** Không sửa repo consumer thật khi chưa có yêu cầu; không đóng gói fixture `REQ-001` của Hub làm coverage sản phẩm.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-19-P1` (dẫn `IMP-19-1`): Một người mới làm theo 1 hướng dẫn duy nhất để lấy đúng phiên bản skill, kiểm tra provenance và không lấy nhầm fixture nghiệp vụ Hub.
- `BR-19-P1-01`: Không tuyên bố tương thích đa agent chỉ dựa vào YAML frontmatter hợp lệ; phải phân tách rõ phần đã kiểm và phần chưa xác minh.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Consumer đọc docs/consumer-onboarding.md → chọn commit/tag → cài/sync skill → chạy smoke check links & provenance`.
- Error Path: Repo nhận có local override trùng tên file `ship` → hướng dẫn chỉ rõ nơi đặt override ngoài vùng `ship` để không mất khi cập nhật.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-19-P1-01`: Repo nhận có layout Playwright khác gốc (`qa.config.json`) hoặc không có mạng khi chạy CI (offline fallback sang bản copy cục bộ).

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-19-P1-01` (dẫn `BR-19-P1-01`): Given hướng dẫn onboarding & ma trận agent đã ban hành When chạy smoke test trên fixture consumer sạch Then cài/sync đúng skill, 0 link hỏng, hiển thị đúng source/version và không copy fixture nghiệp vụ `own` của Hub.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-19-P1-01`:
  - **Mục tiêu nghiệp vụ:** Consumer repo onboard bộ QA skills tự phục vụ không cần hỏi tay.
  - **Vai trò / Persona:** QA Engineer ở repo sản phẩm mới.
  - **Dữ liệu tiền đề:** Thư mục fixture repo consumer sạch (không có sẵn skills).
  - **Các bước thao tác:** Làm đúng theo `docs/consumer-onboarding.md` để kéo 1 skill và chạy kiểm tra provenance/links.
  - **Kết quả mong đợi:** Cài thành công, link tài nguyên nguyên vẹn, không dính `REQ-001` mẫu của Hub.
  - **Truy vết:** `REQ-19-P1`, `BR-19-P1-01`, phủ `AC-19-P1-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-19-P1-01` (dẫn `REQ-19-P1`, `IMP-19-1`): Dùng temp fixture repo trong unit test Node core để kiểm chứng smoke onboarding mà không phụ thuộc mạng hay sửa repo satellite thật.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `docs/consumer-onboarding.md` | Module | Tạo | 250 | 160 |
| `README.md` | Module | Sửa | 250 | 240 |
| `tools/qa/consumer-onboarding.test.js` | Test | Tạo | 800 | 180 |

### B3. Contract & Schemas
- Định nghĩa trường provenance tối thiểu (repo URL, commit SHA/tag, skill list).

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có (hoặc đánh giá `npx skills` như tùy chọn bên ngoài — xem `GAP-19-1`, dẫn `IMP-19-1`).

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Smoke test chạy offline trong `npm test` (< 2s).

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Tài liệu onboarding lệch lệnh thực tế → nối với smoke test tự động và Phase 3 `skills:check`.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-19-P1-01` | `TC-19-P1-01` | `integration` | Yes | `tools/qa/consumer-onboarding.test.js` | Fixture consumer sạch, xác minh links, provenance và không lẫn `own` |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cấu trúc mục lục `docs/consumer-onboarding.md` và cách tạo fixture temp dir trong test.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- `GAP-19-1` (blocking — chờ Owner): Chốt kênh phát hành chính (giữ sync nội bộ, thêm `npx skills` tùy chọn, hay cả hai) trước khi đóng quyết định phân phối. Lưu ý: phần soạn docs hướng dẫn & ma trận agent hiện trạng làm được ngay trong Stage 2.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [ ] Viết hướng dẫn cho repo nhận: lấy skills đã phát hành, chọn commit/tag, cập nhật, kiểm tra version/provenance, xử lý local overrides.
- [ ] Công bố ma trận agent được hỗ trợ (format cơ bản dùng chung / wrapper riêng / phần chưa xác minh).
- [ ] Chốt quyết định kênh phát hành (sync nội bộ vs `npx skills` tùy chọn vs cả hai) kèm đánh giá đại diện.
- [ ] Thêm smoke test ở fixture consumer sạch xác minh cài/đồng bộ skill, link tài nguyên và source/version.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
_(Chưa thực thi — Backlog Stage 2)_
