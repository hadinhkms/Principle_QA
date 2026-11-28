# Phase 1 — Dependency & CI runtime

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `PENDING`  
> **Tác giả Nghiệp vụ:** @qa-owner · **Tác giả Kỹ thuật:** @tl · **Research:** Không áp dụng (L2)  
> **Cấp độ:** L2 · **Ưu tiên:** P1 · **Phụ thuộc:** Phase 0

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `playwright/package.json`, `playwright/package-lock.json`, `.github/workflows/playwright.yml`, `README.md`.
- **Behavior hiện tại:** `@playwright/test` `1.64.1` (có `1.65.0`), `@types/node` `^20.19.43` lệch với `engines: >=22` & CI Node 22, `typescript` `^5.0.0` (lockfile 5.9.3), Actions dùng `@v4`, ESLint 10 & TS 7 là major chưa đánh giá.
- **Data flow hiện tại:** `playwright/package.json + .github/workflows/playwright.yml → GitHub Actions (quality, traceability, evidence-drill)`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Đợt 1a nâng an toàn (`@playwright/test` 1.65.x, `@types/node` `^22`, `typescript` `^5.9.3`, nâng GitHub Actions / cân nhắc pin SHA, matrix Node 24 LTS); Đợt 1b spike major ESLint 10 & TypeScript 7 (PR riêng, có thể bỏ).
- **Out-of-Scope:** Không sửa repo satellite (`playwright/package.json` và workflow là `seed`, chỉ ghi chú nâng cấp cho consumer).
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-20-P1`: Đồng bộ phiên bản dependency và runtime CI với Node `>=22`, loại cảnh báo deprecation runtime Actions.
- `BR-20-P1-01`: Mọi nâng cấp minor/major không được làm gãy `npm test`, `npm run qa:check`, `playwright verify` hoặc thay đổi rule lint ngoài ý muốn.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Kiểm tra npm outdated → nâng Đợt 1a → chạy verify + deep-engine + qa:check → spike Đợt 1b (PR riêng)`.
- Error Path: ESLint 10 / TypeScript 7 chưa tương thích plugin Playwright → giữ 9.x / 5.x và ghi quyết định kèm ngày rà lại vào `decisions.json`.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-20-P1-01`: Đổi version `@playwright/test` nhưng cache browser key cũ vẫn hit → phải kiểm tra và cập nhật browser cache key trong workflow.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-20-P1-01` (dẫn `BR-20-P1-01`): Given các nâng cấp Đợt 1a được áp dụng When chạy `npm test`, `qa:check` và `playwright verify` Then toàn bộ pass và `npm outdated` chỉ còn major đã có quyết định rõ.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-20-P1-01`:
  - **Mục tiêu nghiệp vụ:** CI và môi trường dev chạy đồng nhất Node 22+, không còn deprecation warning.
  - **Vai trò / Persona:** QA Automation Maintainer.
  - **Dữ liệu tiền đề:** `playwright/package.json`, `.github/workflows/playwright.yml`.
  - **Các bước thao tác:** Chạy `npm outdated`, `npm run verify`, `npm run qa:check` và kiểm tra log CI workflow.
  - **Kết quả mong đợi:** 0 lỗi typecheck/lint/traceability; 0 cảnh báo deprecation Actions.
  - **Truy vết:** `REQ-20-P1`, `BR-20-P1-01`, phủ `AC-20-P1-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-20-P1-01` (dẫn `REQ-20-P1`): Tách nâng an toàn (1a) khỏi spike major ESLint 10/TS 7 (1b) nhằm giữ PR nâng minor luôn merge được nhanh và an toàn.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `playwright/package.json` | Module | Sửa | 250 | 35 |
| `.github/workflows/playwright.yml` | Module | Sửa | 250 | 220 |
| `playwright/deep-engine-tests/hm-contracts.spec.ts` | Test | Kiểm chứng | 800 | 180 |

### B3. Contract & Schemas
- Không đổi.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có.

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Ghi chú nâng cấp cho consumer ở `README.md` / CHANGELOG vì `playwright/package.json` và workflow thuộc nhóm `seed`.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Breaking change từ ESLint 10 / TypeScript 7 → cô lập ở PR spike 1b, dễ bỏ nếu plugin chưa tương thích.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-20-P1-01` | `TC-20-P1-01` | `integration` | Yes | `playwright/deep-engine-tests/hm-contracts.spec.ts` | Verify + deep-engine + `qa:check` sau nâng cấp |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Cách pin SHA cho từng GitHub Action và cách cấu hình matrix Node 24 LTS.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- 0 câu hỏi chặn (zero blocking) cho Đợt 1a; Đợt 1b là spike tùy chọn.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [ ] **1a:** `@playwright/test` → 1.65.x; cập nhật browser cache key nếu có pin version.
- [ ] **1a:** `@types/node` → `^22` (khớp Node runtime thấp nhất được hỗ trợ).
- [ ] **1a:** Đổi `"typescript": "^5.0.0"` thành range sát bản đang dùng (`^5.9.3`).
- [ ] **1a:** Kiểm tra bản major hiện hành của từng GitHub Action và nâng (cân nhắc pin SHA).
- [ ] **1a:** Cân nhắc thêm Node 24 (LTS) vào job `traceability` dạng matrix.
- [ ] **1b (spike):** Đánh giá ESLint 10 (`eslint-plugin-playwright` + `typescript-eslint`).
- [ ] **1b (spike):** Đánh giá TypeScript 7; nếu chưa tương thích ghi quyết định giữ 5.x vào `decisions.json`.
- [ ] `npm outdated` chỉ còn major đã có quyết định rõ; CI xanh `quality`, `evidence-drill`, `traceability`; 0 deprecation warning.

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
_(Chưa thực thi — nằm trong Backlog Stage 2)_
