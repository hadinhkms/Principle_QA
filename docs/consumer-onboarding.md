# Hướng Dẫn Onboarding Consumer & Provenance QA Skills

> **Phạm vi:** Tài liệu `ship` dành cho các repository sản phẩm (consumer / satellite) nhận bộ QA skills, chuẩn QA và tooling từ `Principle_QA` (QA Hub).  
> **Liên quan:** [docs/hub-and-project-boundary.md](hub-and-project-boundary.md) · [sync-manifest.json](../sync-manifest.json)

---

## 1. Nguyên Tắc Ranh Giới Khi Onboard

| Nhóm trong `sync-manifest.json` | Nội dung điển hình | Cách consumer nhận | Có được sửa tại chỗ? |
|---|---|---|---|
| **`ship`** | `.agents/skills/`, `docs/`, `templates/`, `tools/qa/`, `tools/boundary/`, `tools/decisions/`, `tools/scaffold/`, `tools/skills/`, `.github/copilot-instructions.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` | Đồng bộ từ bản đã commit/push trên Hub | **Không** — mọi lần sync mới sẽ ghi đè |
| **`seed`** | `qa.config.json`, `playwright/package.json`, `playwright/playwright.config.ts`, `playwright/tests/support/`, `.github/workflows/playwright.yml`, `.githooks/` | Khởi tạo một lần nếu consumer chưa có | **Có** — tùy biến theo sản phẩm |
| **`own`** | `requirements/`, `test-cases/`, `playwright/tests/pages/`, `playwright/tests/data/`, `playwright/tests/<domain>/`, `decisions.json` | Consumer tự sở hữu | **Có** — Hub **không bao giờ** copy fixture `REQ-001` của Hub vào đây |

> **Lưu ý quan trọng:** `requirements/REQ-001-sign-in.md`, `test-cases/REQ-001-sign-in.md`, `playwright/tests/auth/login.spec.ts` trong `Principle_QA` chỉ là **fixture minh họa và tự kiểm chứng framework**. Consumer không được copy các file `own` này làm coverage sản phẩm.

---

## 2. Quy Trình Onboarding Từng Bước (Pin Commit / Tag)

1. **Chốt phiên bản nguồn từ Hub (pin commit SHA hoặc release tag):**
   - Không trỏ floating branch cho repo sản phẩm quan trọng; ghi rõ commit SHA (ví dụ `6fa7934`) hoặc release tag (ví dụ `v1.x.y`) của `hadinhkms/Principle_QA`.
   - Kênh phát hành chính là đồng bộ nội bộ từ bản đã commit/push của Hub (`sync-manifest.json` + `_Automation-Project`); `npx skills` được hỗ trợ dưới dạng kênh **opt-in** cho người dùng/consumer muốn kéo trực tiếp mà không thêm bước build/publish nặng vào Hub.
2. **Cài / đồng bộ đúng tập `ship` (và `seed` còn thiếu):**
   - Copy `.agents/skills/`, `docs/`, `templates/`, `tools/{qa,boundary,decisions,scaffold,skills}/`, và bộ entry point (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`).
   - Nếu consumer là repo mới, khởi tạo thêm `qa.config.json` (khai đúng `projectDir`, `project`, `requirementsDir`, `testCasesDir`) và `sync-manifest.json`.
   - Tuyệt đối không copy thư mục `own` của Hub (`requirements/`, `test-cases/`, `decisions.json`, `_Plan_implement/`, `playwright/tests/{auth,a11y,pages,data}/`).
3. **Ghi nhận Provenance (nguồn gốc & phiên bản):**
   - Lưu file metadata nhỏ ở consumer (ví dụ `.agents/skills-provenance.json` hoặc mục tương ứng trong manifest sync của consumer) với tối thiểu 4 trường:
     ```json
     {
       "sourceRepo": "https://github.com/hadinhkms/Principle_QA",
       "ref": "v1.0.0",
       "commitSha": "<40-char-or-short-sha>",
       "installedAt": "2026-11-29",
       "skills": ["qa-api-testing", "qa-contract-testing", "qa-exploratory", "qa-logic-gaps", "qa-system-testing", "qa-test-execution", "qa-tracking-analytics", "qa-ui-review", "qa-user-perspective"]
     }
     ```
4. **Kiểm chứng ngay sau khi nhận (offline, không cần app thật):**
   ```powershell
   npm run skills:check   # kiểm frontmatter, link tương đối, npm scripts & helper APIs
   npm run qa:boundary    # xác nhận không có thư mục business nằm trong vùng sync
   ```
   Nếu consumer có bố cục Playwright khác chuẩn mặc định, cập nhật `qa.config.json` thay vì sửa `tools/qa/`.
5. **Cập nhật định kỳ từ Hub:**
   - So sánh `git diff` giữa commit SHA cũ và mới của Hub trước khi nâng phiên bản.
   - Chạy lại `npm run skills:check`, `npm run qa:check`, và `cd playwright && npm run verify`.
   - Với các file nhóm `seed` (như `playwright/package.json` hoặc `.github/workflows/playwright.yml`), đối chiếu mục *Ghi chú nâng cấp `seed`* trong `README.md` của Hub và tự hợp nhất có kiểm soát.

---

## 3. Quy Tắc Local Overrides

- **Không sửa trực tiếp file trong vùng `ship`** (`.agents/skills/*`, `tools/qa/*`, `docs/*`, `.github/copilot-instructions.md`): thay đổi cục bộ sẽ bị mất ở lần sync kế tiếp.
- **Đặt tuỳ biến sản phẩm ở đúng vùng sở hữu:**
  - Layout thư mục & cấu hình gate: `qa.config.json` (`seed`).
  - Tri thức lỗi đặc thù sản phẩm (Selective Learning overlay): `<testCasesDir>/_learning/knowledge.json` (`own`), vận hành qua `npm run qa:learn`.
  - Helper/fixture bổ sung riêng: `playwright/tests/support/` & `playwright/tests/fixtures/` (`seed`).
  - Rule nghiệp vụ đặc thù sản phẩm: tài liệu trong `requirements/` và `test-cases/` (`own`), hoặc file quy tắc riêng của consumer ngoài danh sách `ship`.
- Nếu phát hiện lỗi hoặc nhu cầu cải tiến chung cho mọi repo, đóng góp ngược PR về Hub `Principle_QA` rồi đồng bộ lại.

---

## 4. Ma Trận Tương Thích AI Agent (Trung Thực 100%)

> **Nguyên tắc (`BR-19-P1-01`):** Không tuyên bố "tương thích đầy đủ" chỉ vì YAML frontmatter hợp lệ. Bảng dưới phân tách rõ phần **đã kiểm chứng thực tế tại Hub** và phần **chưa xác minh độc lập trên runtime bên ngoài**.

| AI Agent / Runtime | Entry point & định dạng dùng chung | Đã kiểm chứng thực tế tại Hub | Chưa xác minh độc lập trên runtime ngoài |
|---|---|---|---|
| **GitHub Copilot** | `.github/copilot-instructions.md` + `.agents/skills/*/SKILL.md` | Có file chuẩn & kiểm tra nhất quán qua `tools/qa/docs-consistency.test.js` và `npm run skills:check` | Discovery/auto-invoke thực tế trên GitHub Copilot IDE phiên bản cụ thể ở consumer |
| **Claude Code** | `CLAUDE.md` + `.agents/skills/*/SKILL.md` | `CLAUDE.md` đồng bộ 1-1 với `AGENTS.md` (kiểm tự động `P5-W2-05`); tất cả 9 `SKILL.md` qua `skills:check` | Hành vi skill routing trên bản Claude Code CLI/IDE tại repo consumer thật |
| **OpenAI Codex** | `AGENTS.md` + `.agents/skills/*/SKILL.md` | `AGENTS.md` & `.agents/skills/*` qua `skills:check` và `docs-consistency.test.js` | Discovery/trigger rate thực tế trên Codex ở consumer độc lập |
| **Gemini CLI / Antigravity** | `GEMINI.md` (`@AGENTS.md`) + `.agents/skills/*/SKILL.md` | `GEMINI.md` import `AGENTS.md`; toàn bộ 9 skills được nạp metadata `name`/`description` và qua `skills:check` | Hành vi trên consumer không có cấu trúc `.agents/skills` ở gốc |
| **Agent khác theo Agent Skills Spec** | `.agents/skills/<name>/SKILL.md` (`name`, `description`) | Frontmatter tuân thủ kebab-case `name == folder`, `description <= 1024` ký tự qua `tools/skills/` | Cơ chế discovery / wrapper đặc thù từng vendor chưa chạy thử thực tế |

---

## 5. Xử Lý Sự Cố Thường Gặp

- **Offline / CI không có mạng:** Luôn commit bản `ship` đã pin vào repo consumer (hoặc mirror nội bộ); `tools/skills/` và `tools/qa/` là zero-dependency nên chạy 100% offline.
- **`npm run qa:boundary` báo `business-nam-trong-vung-sync`:** Thư mục nghiệp vụ (`requirements`, `test-cases`, `pages`, `data`, `tests`) đang nằm lọt bên trong vùng `ship`/`seed` mà chưa khai `own` trong `sync-manifest.json`.
- **Consumer chưa cài `playwright/tests/support/`:** Nếu consumer chỉ dùng bộ skills markdown (chưa kéo bộ Playwright deep-guards), ghi nhận rõ khi chạy `skills:check` và đối chiếu phần prerequisite trong từng skill.
