# Phase 2 — Làm cho ranh giới `ship` / `seed` / `own` đúng với runtime

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `DRAFT`  
> **Tác giả Nghiệp vụ:** @qa-ba · **Tác giả Kỹ thuật:** @qa-tl · **Research:** R1 inline (2026-11-06)  
> **Cấp độ:** L3 · **Phụ thuộc:** Plan 20 (`Phase 2`), `decisions.json` (`D-01`, `D-02`, `D-03`, `D-10`)

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `sync-manifest.json`, `docs/hub-and-project-boundary.md`, `tools/boundary/index.js`, `tools/boundary/index.test.js` (và cơ chế sync ở Hub điều phối `_Automation-Project` — ngoài repo này).
- **Behavior hiện tại:** `sync-manifest.json` khai 17 mục `seed` ("Chỉ copy khi project chưa có"), nhưng `docs/hub-and-project-boundary.md` ghi rõ cơ chế sync thực tế chưa thi hành copy-if-missing nên có rủi ro ghi đè customization của consumer.
- **Data flow hiện tại:** `sync-manifest.json + Hub sync script → consumer repo`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Kiểm tra cơ chế sync thực tế tại Hub điều phối; chọn một trong hai hướng cho `seed` (triển khai copy-if-missing có test HOẶC đổi semantics/tên & docs theo overwrite thực tế); thêm test sync cho 3 nhóm `ship`/`seed`/`own` trên fixture consumer; xác nhận `npm run qa:boundary -- --strict` đạt sau sync.
- **Out-of-Scope:** Không sửa repo satellite thật khi chưa chốt `D-01..D-03`, `D-10` và chưa có quyền tác động Hub ngoài `Principle_QA`.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-19-P2` (dẫn `IMP-19-2`): Semantics `ship` / `seed` / `own` trong manifest và docs khớp 100% hành vi runtime khi sync lặp lại.
- `BR-19-P2-01`: Sync lặp lại không bao giờ làm mất bản project đã tuỳ chỉnh ở `seed` (nếu chọn copy-if-missing) và tuyệt đối không đụng vào `own`.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Kiểm chứng script sync Hub → chốt hướng seed → triển khai & viết test 3 điều kiện ship/seed/own trên fixture consumer → chạy qa:boundary --strict`.
- Error Path: `seed` bị ghi đè khi sync lần 2 hoặc `own` bị đụng → test sync fail ngay trước khi phát hành.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-19-P2-01`: Lần sync đầu tiên (file `seed` chưa tồn tại ở consumer) phải copy đủ; lần sync thứ hai (file `seed` đã được consumer sửa) phải giữ nguyên bản consumer.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-19-P2-01` (dẫn `BR-19-P2-01`): Given fixture consumer đã sync lần 1 và chỉnh sửa file `seed` + thêm file `own` When chạy sync lần 2 và `npm run qa:boundary -- --strict` Then `ship` cập nhật, `seed` giữ tùy chỉnh, `own` nguyên vẹn và boundary exit 0.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-19-P2-01`:
  - **Mục tiêu nghiệp vụ:** Các repo sản phẩm yên tâm chạy đồng bộ từ Hub mà không lo mất cấu hình riêng.
  - **Vai trò / Persona:** Maintainer repo sản phẩm.
  - **Dữ liệu tiền đề:** Fixture consumer có tùy chỉnh trong `playwright.config.ts` (`seed`) và `requirements/` (`own`).
  - **Các bước thao tác:** Chạy sync 2 lần liên tiếp và chạy `npm run qa:boundary -- --strict`.
  - **Kết quả mong đợi:** File `ship` nhận bản mới; `seed` & `own` không bị mất dữ liệu; boundary xanh.
  - **Truy vết:** `REQ-19-P2`, `BR-19-P2-01`, phủ `AC-19-P2-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-19-P2-01` (dẫn `REQ-19-P2`, `IMP-19-2`): Tách rõ phần kiểm chứng trong `Principle_QA` (fixture test + boundary tool) khỏi phần sửa script sync nằm ngoài repo (`_Automation-Project`), nhằm tránh vi phạm ranh giới repo.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `docs/hub-and-project-boundary.md` | Module | Sửa | 250 | 180 |
| `sync-manifest.json` | Module | Sửa (nếu đổi semantics) | 250 | 210 |
| `tools/boundary/index.test.js` | Test | Sửa | 800 | 720 |

### B3. Contract & Schemas
- `sync-manifest.json` giữ 3 nhóm `ship` / `seed` / `own` (hoặc cập nhật schema nếu chọn phương án đổi tên).

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Test sync chạy xác định trên thư mục tạm, không ghi vào repo thật.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Rủi ro ghi đè 45 dòng riêng của satellite nếu đồng bộ khi chưa chốt `D-02` → chặn triển khai ngoài Hub cho tới khi Owner chốt `D-01`, `D-02`, `D-03`, `D-10`.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-19-P2-01` | `TC-19-P2-01` | `integration` | Yes | `tools/boundary/index.test.js` | Sync lặp 2 lần (`ship` cập nhật, `seed` giữ bản sửa, `own` nguyên) + `qa:boundary --strict` |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cấu trúc fixture consumer tạm trong test boundary/sync.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- `GAP-19-2` (blocking — chờ Owner & quyền truy cập `_Automation-Project`): Chốt hướng cho `seed` (triển khai copy-if-missing tại Hub điều phối hay đổi semantics/docs) cùng các quyết định nền `D-01`, `D-02`, `D-03`, `D-10` trong `decisions.json`.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [ ] Kiểm tra cơ chế sync thực tế tại Hub điều phối (`_Automation-Project`), không chỉ đọc manifest.
- [ ] Chốt hướng xử lý `seed` (copy-if-missing có test hoặc đổi tên/docs theo hành vi overwrite thực tế).
- [ ] Thêm test sync cho 3 điều kiện: `ship` cập nhật, `seed` giữ customization sau lần đầu, `own` không bị ghi đè.
- [ ] Chạy thử sync trên fixture consumer và xác nhận `npm run qa:boundary -- --strict` đạt sau sync.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
_(Chưa thực thi — phụ thuộc Owner decisions `D-01..D-03`, `D-10` và Hub sync ngoài repo)_
