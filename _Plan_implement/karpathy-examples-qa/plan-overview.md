# QA Anti-Overengineering Examples (`Principle_QA`) — Plan Overview

> **Plan ID:** `PLAN-QA-karpathy-examples-2026-12-06` · **Baseline:** `b75b96b` · **Cấp độ:** L1 · **Trạng thái:** `DONE` (Merged `7bb7331` · Gate 3/4 `PASS 309/309` · `0` push)  
> **Research:** R0 (đối chiếu `EXAMPLES.md` của `multica-ai/andrej-karpathy-skills` với `.github/copilot-instructions.md` và `.agents/skills/` của `Principle_QA`)

---

## 1. Bối Cảnh & Mục Tiêu Kinh Doanh
- `Principle_QA` đã có quy chuẩn cực kỳ chặt trong `.github/copilot-instructions.md` (mục 2 chống bịa expected result, mục 14 Zero False-Positive Gate, mục 15 Code Size Budget).
- Tuy nhiên, khi AI tạo mới Page Object, helper hoặc test fixture Playwright, AI vẫn có xu hướng tạo abstraction dư thừa (wrapper nhiều tầng cho 1 locator dùng 1 lần, helper generic sớm).
- **Mục tiêu:** Bổ sung tài liệu ví dụ đối chiếu **❌ / ✅ ngắn gọn** (học phong cách `EXAMPLES.md` của `andrej-karpathy-skills`) vào `.agents/skills/qa-test-execution/` hoặc `docs/` để AI tránh over-engineer Playwright code mà vẫn giữ đủ deep guards.

## 2. WBS & Dependency Graph
| Phase | Tên | Phụ thuộc | Chủ (BA / TL) | Trạng thái |
|---|---|---|---|---|
| 1 | [phase-1-qa-anti-overengineering-examples.md](phase-1-qa-anti-overengineering-examples.md) | — | `@ba-agent` / `@tl-agent` | `DONE` |

```text
Phase 1 (Bổ sung ví dụ Before/After chống over-engineering Playwright vào docs/ hoặc skill)
```

## 3. Research Impact
> Research: R0 (đối chiếu trực tiếp `EXAMPLES.md` của `multica-ai/andrej-karpathy-skills`).

| IMP | Chủ | Xử lý | Lý do | Áp dụng ở | Kiểm chứng |
|---|---|---|---|---|---|
| IMP-1 | TL | ADOPT | Dùng định dạng ví dụ ❌ / ✅ ngắn gọn minh hoạ tránh tạo Page Object / helper thừa | Phase 1 / B2 | `npm run skills:check` + `npm run qa:check` |

## 4. Checklist Tổng Thể
- [x] Gate 1 — Đạt `python .master_process/master.py plan-check _Plan_implement/karpathy-examples-qa/plan-overview.md`
- [x] Chạy `npm run skills:check` và `npm run qa:check` PASS (Post-merge `7bb7331`, Gate 3/4 `PASS 309/309`, `0` push)
- [ ] Archive sau khi hoàn tất
