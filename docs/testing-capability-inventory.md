# Testing Capability Inventory — Baseline Plan 16

> **Trạng thái:** BASELINE LOCKED · **Ngày:** 2026-11-02  
> **Baseline SHA:** `5f3124ef6e60e5f6a8e5670b5d2cdb5ee28a6f02` · **Phạm vi:** Phase 0 (Task T0.1 & AC-16-P0-1)  
> **Nguyên tắc:** Chỉ ghi `Existing` khi có code + test kiểm chứng thực tế tại `file:line@revision`. Không kế thừa nhãn PASS cũ.

---

## 1. Đối Chiếu Di Sản: Plan 13, 14, 15

| Kế hoạch | Năng lực trọng tâm | Hiện trạng thực tế tại baseline `5f3124e` | Bằng chứng kiểm chứng |
|---|---|---|---|
| **Plan 13** | Selective Learning & Tri thức lỗi | `Existing` — CLI `qa:learn`, parser overlay `test-cases/_learning/knowledge.json` | `tools/qa/lib/learner.js:1` · 41/41 unit tests pass |
| **Plan 14** | Deep Test Engine & UI Guards | `Existing` — Bộ 5 guards UI, persistence, runtime trap tự động | `playwright/tests/support/ui-checks.ts:1` · 8 HM probes pass |
| **Plan 15** | Deep Automation Synergy | `Existing` — Đồng bộ `Page exposure`, `checkDeepCoverage`, API guards | `tools/qa/lib/sources.js:1`, `api-guards.ts:1` · Gate `qa:check` exit 0 |

---

## 2. Ma Trận Kiểm Kê Toàn Bộ Năng Lực (Capability Matrix)

| ID | Nhóm Năng Lực | Trạng Thái | Điểm Neo Code (`file:line@5f3124e`) | Phạm Vi Ranh Giới | Ghi Chú Đánh Giá |
|---|---|---|---|---|---|
| **CAP-01** | Traceability & Drift | `Existing` | `tools/qa/lib/commands.js:45` | `ship` (Hub) | Phát hiện gap REQ $\to$ AC $\to$ TC $\to$ Spec |
| **CAP-02** | UI Geometry & Overflow | `Existing` | `playwright/tests/support/ui-checks.ts:25` | `seed` / `support` | Bắt lỗi tràn ngang, vỡ chữ, occluded, responsive |
| **CAP-03** | State Persistence & Idempotency | `Existing` | `playwright/tests/support/deep-guards.ts:18` | `seed` / `support` | Bắt mất form sau reload, duplicate submit |
| **CAP-04** | Resilience & Fault Recovery | `Existing` | `playwright/tests/support/resilience-guards.ts:22` | `seed` / `support` | Bắt treo nút khi mạng lỗi 5xx/disconnect |
| **CAP-05** | API Guards & Security | `Existing` | `playwright/tests/support/api-guards.ts:15` | `seed` / `support` | BOLA/IDOR, Mass Assignment, JSON Schema cơ bản |
| **CAP-06** | Runtime Trap & Redaction | `Existing` | `playwright/tests/fixtures/runtime-trap.ts:1` | `seed` / `fixtures` | Bắt rò rỉ console/pageerror, che giấu Bearer/Cookie |
| **CAP-07** | Journey & Bug Annotation | `Existing` | `playwright/tests/support/evidence.ts:62` | `seed` / `support` | Milestone capture và khoanh khung đỏ vị trí lỗi |
| **CAP-08** | Automated Accessibility | `Existing` | `playwright/tests/a11y/login.a11y.spec.ts:1` | `own` / `tests` | Quét Axe-core DOM và bàn phím Tab/Enter |
| **CAP-09** | Mutation & Controlled Probes | `Existing` | `playwright/deep-engine-tests/hm-contracts.spec.ts:1` | `seed` / harness | 8 mutant probes tự kiểm chứng độ nhạy guards |
| **CAP-10** | Visual Regression Testing | `Partial (Opt-in Harness)` | `playwright/visual.config.ts:1`, `playwright/tests/support/visual-assert.ts:1` | `seed` / `support` | Có harness opt-in `visual-{assert,baseline,env}.ts`; baseline từng sản phẩm tự chốt |
| **CAP-11** | Performance & Workload | `Partial (Opt-in Local Harness)` | `playwright/tests/support/perf-{profile,metrics,loadgen,compare}.ts:1`, `playwright/deep-engine-tests/performance-adapter.spec.ts:1` | `seed` / `support` | Có local harness opt-in; chưa gắn SLO/k6 của từng sản phẩm |
| **CAP-12** | Consumer-Driven Contract | `Partial` | `playwright/tests/support/contract-async-guards.ts:1`, `playwright/deep-engine-tests/api-contract-async.spec.ts:1` | `seed` / `support` | Đã có schema/async contract guards; chưa có CDC broker/Pact |
| **CAP-13** | Evidence Manifest & Receipt | `Existing` | `playwright/tests/support/evidence-collector.ts:1`, `playwright/tests/support/evidence-reporter.ts:1`, `playwright/tests/fixtures/evidence.fixture.ts:1` | `seed` / `support` | Đủ manifest schema 5 chiều, redaction, SHA-256 và multi-runner receipt |
| **CAP-14** | Independent Bug Reproduce | `Existing` | `playwright/tests/support/evidence-reporter.ts:1`, `.github/copilot-instructions.md:29` (Rule 14) | `ship` / `seed` | Quy tắc tái hiện 2/3 lần, đối chiếu before/after và dual-proof đã kiểm chứng |
| **CAP-15** | Skills Catalog Gate | `Existing` | `tools/skills/index.js:1` (Plan 19 P3) | `ship` (Hub) | `npm run skills:check` kiểm frontmatter, links, scripts, helper APIs |
| **CAP-16** | AI / Visual Browser Agent | `Opt-in` | `.agents/skills/qa-exploratory/SKILL.md:1` | `ship` (Policy) | Chỉ chạy ở chế độ exploratory/opt-in; không bắt buộc trên CI mặc định |

---

## 3. Ranh Giới Hub vs Project (Boundary Governance)

1. **Vùng Hub (`ship`)**:
   - `docs/testing-capability-inventory.md` và `docs/adr/`: Chuẩn quy định chung cho mọi dự án vệ tinh.
   - `tools/qa`, `tools/boundary`, `tools/skills`: Động cơ kiểm tra zero-dependency.
2. **Vùng Dự Án (`seed` / `own`)**:
   - `playwright/tests/support/`: Dự án kế thừa bản khởi tạo (`seed`), được phép mở rộng helper riêng.
   - `playwright/tests/{pages, data, auth, a11y}`: Nghiệp vụ riêng của từng sản phẩm (`own`), Hub không ghi đè.
3. **Quy tắc không phình mã (Rule 15)**:
   - Mọi file module hạ tầng trong `playwright/tests/support` (bao gồm `evidence-contract` và các adapter mở rộng) tuân thủ trần dòng & vùng vàng 80% định nghĩa tại [.github/copilot-instructions.md](../.github/copilot-instructions.md) (mục 15), kiểm chứng qua `npm run qa:limits -- --strict`.

---

## 4. Chính Sách Mở Rộng Capability & Heuristics (Plan 19 Phase 4)

1. **AI / Visual Browser Agent — Chế độ Exploratory / Opt-in (`BR-19-P4-01`):**
   - Browser AI agent và đánh giá visual bằng LLM **chỉ vận hành ở chế độ exploratory / opt-in** (tìm lỗi ẩn, UX review, gợi ý charter).
   - **Không bật bắt buộc trên CI gate mặc định.** Bộ regression cốt lõi tiếp tục ưu tiên assertion xác định (deterministic DOM/API/Contract assertions và `ui-checks` / `deep-guards`) để đảm bảo độ ổn định, chi phí thấp và khả năng tái lập.
2. **Test Pyramid (70 / 20 / 10) — Heuristic Khởi Đầu (Không Áp Thành Quota Cứng):**
   - Tỷ lệ `~70% Unit/Component · ~20% API/Integration · ~10% UI/E2E` trong [qa-system-testing](../.agents/skills/qa-system-testing/SKILL.md) là **mốc heuristic khởi đầu** để ưu tiên shift-left, **không phải quota cứng** cho mọi sản phẩm.
   - Tỷ trọng thực tế được điều chỉnh theo kiến trúc và rủi ro của từng consumer (ví dụ: microservice thuần API tăng tỷ trọng API/Contract; sản phẩm nặng tương tác giao diện/multi-portal cần tỷ trọng UI geometry & cross-portal cao hơn ở Critical User Journeys).
3. **5 Điều Kiện Bắt Buộc Trước Khi Rollout Capability Mở Rộng (`CAP-10` Visual, `CAP-11` Performance/k6, `CAP-12` CDC/Pact):**
   - Chỉ chuyển từ `Proposed` / `Partial` sang triển khai mặc định hoặc adapter chính thức khi đủ 5 thông tin từ Consumer Owners (`GAP-19-4`): **(1) Owner**, **(2) Consumer pilot repo**, **(3) Đánh giá chi phí & rủi ro**, **(4) Chiến lược kiểm chứng (SLO / topology / baseline governance)**, và **(5) Cơ chế bật/tắt `opt-in`** (không tăng thời gian cài đặt hay CI cho repo không bật).
   - **Quyết định Zero-Bloat tại Hub (2026-11-29):** Không cài thêm dependency nặng cho visual/perf/CDC vào Hub `Principle_QA` khi chưa có consumer pilot + SLO thực tế; mọi mở rộng tương lai bắt buộc theo mô hình opt-in adapter.


