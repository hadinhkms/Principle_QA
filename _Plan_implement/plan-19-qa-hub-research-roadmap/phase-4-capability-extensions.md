# Phase 4 — Mở rộng coverage capability theo nhu cầu consumer

> **Parent Plan:** [plan-overview.md](plan-overview.md) · **Status:** `IN_PROGRESS` (Items 5–6 autonomous DONE; items 1–4 `GAP-19-4` await Consumer Owners)  
> **Tác giả Nghiệp vụ:** @qa-ba · **Tác giả Kỹ thuật:** @qa-tl · **Research:** R1 inline (2026-11-06)  
> **Cấp độ:** L3 · **Phụ thuộc:** Phases 1–3 + bằng chứng nhu cầu từ consumer repos

---

## A. Nghiệp Vụ (BA — A/R; Tech Lead — C)

### A0. System Baseline
- **File bị ảnh hưởng:** `docs/testing-capability-inventory.md`, `.agents/skills/qa-system-testing/SKILL.md` (và các file đề xuất từ Plan 16 `phase-3..5-hub-proposals.md`).
- **Behavior hiện tại:** `docs/testing-capability-inventory.md` đánh dấu Visual Regression (`Proposed`), Performance/Workload (`Proposed`) và CDC (`Partial`); Test Pyramid 70/20/10 trong skill đang được nêu cố định thay vì heuristic khởi đầu.
- **Data flow hiện tại:** `Consumer demand → Capability inventory → Opt-in skill/adapter rollout`.

### A1. Mục Tiêu & Phạm Vi Phase
- **In-Scope:** Thu thập & ưu tiên nhu cầu từ consumer; đánh giá visual regression (opt-in), performance/workload adapter (ví dụ k6 với SLO từ service owner), CDC/Pact (chỉ khi có topology rõ); giữ browser AI/visual agent ở chế độ exploratory/opt-in; rà lại tỷ lệ Test Pyramid 70/20/10 thành heuristic khởi đầu.
- **Out-of-Scope:** Không thêm dependency mặc định vào mọi repo khi chưa có consumer pilot xác nhận; không đặt SLO thay service owner.
- **UI:** no

### A2. Yêu Cầu & Quy Tắc Nghiệp Vụ Áp Dụng
- `REQ-19-P4` (dẫn `IMP-19-4`): Mỗi capability mở rộng chỉ rollout khi có owner, consumer pilot, đánh giá cost/risk, validation strategy và cơ chế bật/tắt (opt-in).
- `BR-19-P4-01`: Test regression cốt lõi tiếp tục ưu tiên assertion xác định, độc lập; tỷ lệ Test Pyramid 70/20/10 không áp thành quota cứng.

### A3. User Flow & Nhánh Lỗi/Hủy
- Happy Path: `Phỏng vấn consumer → xếp hạng ưu tiên → lập proposal opt-in cho capability được chọn → cập nhật capability inventory & skill heuristic`.
- Error Path: Không có consumer yêu cầu hoặc thiếu SLO/topology → giữ trạng thái `Proposed / Opt-in` trong inventory, không cài tool vào Hub mặc định.

### A4. Trạng Thái Biên (EDGE-xx)
- `EDGE-19-P4-01`: Repo consumer không có producer-consumer async topology → CDC/Pact ghi rõ `N/A`, không tạo boilerplate rỗng.

### A5. Tiêu Chí Nghiệm Thu (AC-xx)
- `AC-19-P4-01` (dẫn `BR-19-P4-01`): Given bảng khảo sát consumer và cập nhật tài liệu capability When kiểm tra `docs/testing-capability-inventory.md` và skill liên quan Then mỗi capability mở rộng có đủ owner/pilot/cost-risk/opt-in toggle và Test Pyramid 70/20/10 được trình bày là heuristic khởi đầu.

### A6. Kịch Bản Nghiệm Thu Nghiệp Vụ (UAT-xx)
- `UAT-19-P4-01`:
  - **Mục tiêu nghiệp vụ:** Tránh phình to dependency Hub bằng những capability không ai dùng, đồng thời vẫn có đường mở rõ cho consumer có nhu cầu thật.
  - **Vai trò / Persona:** QA Lead & Product Repo Owners.
  - **Dữ liệu tiền đề:** `docs/testing-capability-inventory.md` và phản hồi consumer repos.
  - **Các bước thao tác:** Rà bảng ưu tiên capability, tiêu chí opt-in và cập nhật heuristic Test Pyramid trong skill.
  - **Kết quả mong đợi:** Quyết định rollout có căn cứ rõ ràng, không ép chi phí lên repo không cần.
  - **Truy vết:** `REQ-19-P4`, `BR-19-P4-01`, phủ `AC-19-P4-01`.

---

## B. Kỹ Thuật (Tech Lead — A/R; BA — C)

### B1. Quyết Định Kỹ Thuật (TECH-xx)
- `TECH-19-P4-01` (dẫn `REQ-19-P4`, `IMP-19-4`): Dùng mô hình adapter opt-in (tham chiếu kết quả Plan 16 Phases 3–5 trong `archive/2026-11/plan-16-testing-professionalization/phase-*-hub-proposals.md`) nhằm tránh khóa chặt Hub vào một công cụ đơn lẻ.

### B2. Bản Đồ File & Ngân Sách Dòng
| Path | Loại File | Thao Tác | Trần Số Dòng | Dự Kiến |
|---|---|:---:|:---:|:---:|
| `docs/testing-capability-inventory.md` | Module | Sửa | 250 | 200 |
| `.agents/skills/qa-system-testing/SKILL.md` | Module | Sửa (rà heuristic 70/20/10) | 250 | 220 |
| `tools/skills/index.test.js` | Test | Kiểm chứng (từ Phase 3) | 800 | 260 |

### B3. Contract & Schemas
- Không đổi contract cốt lõi; các adapter opt-in định nghĩa schema riêng khi được duyệt pilot.

### B4. Quản Lý Phụ Thuộc (Dependencies)
- Không có ở bước đánh giá; mọi tool mới (k6, Pact, visual diff) yêu cầu ADR + pilot duyệt trước (dẫn `IMP-19-4`).

### B5. Yêu Cầu Phi Chức Năng (NFR)
- Không tăng thời gian cài đặt hoặc chạy CI mặc định cho repo không bật capability opt-in.

### B6. Rủi Ro Kỹ Thuật & Cách Chặn
- Thêm công cụ nặng khi chưa có pilot → yêu cầu đủ 5 trường (owner, pilot, cost/risk, validation, opt-in toggle) mới được triển khai.

---

## C. Ma Trận Kiểm Thử (BA + Tech Lead; QA — C)
| AC ID | TC ID | Mức | Critical? | File Test Dự Kiến | Ca Biên / Ghi Chú |
|---|---|:---:|:---:|---|---|
| `AC-19-P4-01` | `TC-19-P4-01` | `unit` | Yes | `tools/skills/index.test.js` | Kiểm toàn vẹn link, frontmatter và inventory sau cập nhật docs/skill |

---

## D. Phạm Vi Dev Được Tự Quyết (Local Decisions)
- Mẫu bảng ghi nhận phản hồi consumer và cấu trúc mục heuristic 70/20/10 trong skill.

---

## E. Câu Hỏi Mở & Giả Định (Open Questions)
- `GAP-19-4` (blocking cho 4 item đánh giá capability — chờ Consumer Owners): Cần phỏng vấn nhu cầu, SLO (perf), topology (CDC) và pilot repo cho visual/perf/CDC. Riêng item 5 (giữ AI visual ở opt-in) và item 6 (rà heuristic 70/20/10 trong skill) có thể thực hiện tự chủ ở Hub.

---

## F. Tiêu Chí Ra Phase (Exit Criteria)
- [ ] Phỏng vấn/thu thập nhu cầu từ consumer repos, xếp ưu tiên theo tần suất/rủi ro/chi phí (`GAP-19-4` — chờ Consumer Owners).
- [ ] Đánh giá visual regression dạng opt-in (baseline governance, OS/font, pixel diff, CI) (`GAP-19-4` — chờ Consumer Owners).
- [ ] Đánh giá performance/workload dạng adapter (ví dụ k6) với SLO do service owner cung cấp (`GAP-19-4` — chờ Consumer Owners).
- [ ] Đánh giá CDC/Pact chỉ khi consumer có producer-consumer thực tế và topology rõ (`GAP-19-4` — chờ Consumer Owners).
- [x] Ghi rõ giữ browser AI/visual agent ở chế độ exploratory/opt-in; regression cốt lõi ưu tiên assertion xác định (`docs/testing-capability-inventory.md` `CAP-16` & mục 4, `.agents/skills/qa-system-testing/SKILL.md`).
- [x] Rà lại tỷ lệ Test Pyramid 70/20/10 trong skill thành heuristic khởi đầu, không áp thành quota cứng (`docs/testing-capability-inventory.md` mục 4, `.agents/skills/qa-system-testing/SKILL.md`, `.agents/skills/qa-system-testing/workflows/02-testcase-generation.md`, `README.md`).

---

## H. Nhật Ký Thay Đổi Kế Hoạch (PDR)
| PDR ID | Loại | Nội Dung Plan Gốc | Đề Xuất Thực Tế | Ảnh Hưởng | Trạng Thái |
|---|:---:|---|---|---|:---:|

---

## I. Bằng Chứng Thực Nghiệm (Evidence Block)
- **Ngày thực thi:** 2026-11-29 (Stage 2 Wave 3 — items 5 & 6 tự chủ tại Hub)
- **Thành phần cập nhật:**
  - [docs/testing-capability-inventory.md](../../docs/testing-capability-inventory.md): thêm `CAP-15` (Skills Catalog Gate), `CAP-16` (AI / Visual Browser Agent — `Opt-in / Exploratory`), và Mục 4 chuẩn hoá chính sách: (a) AI/visual browser agent chỉ dùng cho thăm dò/opt-in, không bật mặc định trong CI regression; (b) Test Pyramid 70/20/10 là heuristic khởi đầu, không áp thành quota cứng; (c) nhắc đủ 5 điều kiện rollout cho `CAP-10/11/12` (owner, pilot, cost/risk, validation, opt-in toggle).
  - [.agents/skills/qa-system-testing/SKILL.md](../../.agents/skills/qa-system-testing/SKILL.md) và [.agents/skills/qa-system-testing/workflows/02-testcase-generation.md](../../.agents/skills/qa-system-testing/workflows/02-testcase-generation.md): cập nhật định hướng Test Pyramid 70/20/10 thành heuristic khởi đầu (điều chỉnh theo rủi ro/kiến trúc) và tách rõ AI/visual agent sang exploratory/opt-in.
  - [README.md](../../README.md): đồng bộ mô tả `qa-system-testing` sang heuristic khởi đầu.
- **Kết quả kiểm chứng:**
  - `npm run skills:check`: Exit 0 (0 lỗi frontmatter/link/command/helper trên 9 skills).
  - `node --test tools/qa/docs-consistency.test.js`: 6/6 PASS.
- **Phần còn lại (Nhóm C — Consumer Owners):** Items 1–4 (`GAP-19-4`: phỏng vấn consumer, đánh giá visual/perf/CDC kèm SLO & topology).
