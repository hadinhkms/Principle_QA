# QA Simplicity Examples (Playwright)

Tài liệu minh họa 3 cặp ví dụ `❌ / ✅` giúp giữ Page Object, helper và spec Playwright tối giản, đúng phạm vi và tuân thủ [selector-convention.md](selector-convention.md) cùng [automation-strategy.md](automation-strategy.md). Các ví dụ dưới đây không nới lỏng deep guards (`deep-guards.ts`, `ui-checks.ts`) hay kỷ luật Rule 15 trong [copilot-instructions.md](../.github/copilot-instructions.md).

---

## 1. Không bọc Page Object / helper cho thao tác dùng một lần

- **❌ Over-engineered:** Tạo helper generic hoặc thêm method vào `BasePage` chỉ cho một nút dùng ở đúng 1 spec, lại dùng CSS selector mong manh.

```ts
// playwright/tests/support/ui-action-helper.ts (không cần thiết)
export async function clickActionInRow(page: Page, rowCss: string, btnText: string) {
  await page.locator(rowCss).locator('button').filter({ hasText: btnText }).click();
}
```

- **✅ Simple & Convention-compliant:** Dùng thẳng locator chuẩn theo thứ tự ưu tiên `getByRole` -> `getByLabel` -> `getByTestId` ngay trong spec; chỉ đưa vào Page Object khi nhiều test dùng lại.

```ts
const orderRow = page.getByRole('row', { name: 'ORD-1042' });
await orderRow.getByRole('button', { name: 'Cancel' }).click();
await expect(orderRow).toContainText('Cancelled');
```

---

## 2. Không sửa lan spec cũ khi chỉ thêm 1 test case

- **❌ Over-engineered:** Khi task chỉ yêu cầu thêm `TC-020 - AC-011`, lại tiện tay đổi tên biến, sắp xếp lại `test.step` và refactor toàn bộ `TC-001..TC-019` đang chạy ổn định.

```diff
-  test('TC-001 - AC-001 valid user can sign in', async ({ loginPage, page }) => {
-    await loginPage.goto();
+  test('TC-001 - AC-001 valid user signs in', async ({ app, page }) => {
+    await app.login.open(); // sửa lan sang code cũ không liên quan
```

- **✅ Simple & Surgical:** Giữ nguyên các test đang pass; chỉ thêm đúng `TC-020 - AC-011` mới dùng `test`/`expect` từ `../fixtures/test-fixtures` và locator chuẩn. Nếu file spec chạm mốc vàng $\ge 640$ dòng (Rule 15), tách file mới theo chiều kiểm thử (`<feature>.validation.spec.ts`) thay vì nhồi thêm.

```ts
test('TC-020 - AC-011 empty email keeps submit disabled', { tag: ['@p2'] }, async ({ loginPage }) => {
  await loginPage.goto();
  await loginPage.emailInput.fill('');
  await expect(loginPage.submitButton).toBeDisabled();
});
```

---

## 3. Tái hiện bằng `--repeat-each` thay vì đoán lỗi hay bọc retry mù

- **❌ Over-engineered:** Thấy fail 1 lần liền báo Bug hoặc chèn `waitForTimeout(1000)` / viết wrapper `retryClick()` che giấu lỗi timing.

```ts
await page.waitForTimeout(1000); // bị ESLint chặn, che lỗi hydration/timing
await page.locator('.toast-success').waitFor({ state: 'visible' });
```

- **✅ Simple & Evidence-first:** Kiểm tra lại locator theo [selector-convention.md](selector-convention.md) và web-first assertion trước, rồi tái hiện trên trạng thái sạch bằng `--repeat-each=2` (deterministic) hoặc `--repeat-each=3` (intermittent) theo cổng Rule 14 trước khi kết luận `BUG-xx`.

```powershell
# Chạy trong playwright/ để xác minh tái hiện liên tiếp trước khi báo Bug
npx playwright test tests/auth/login.spec.ts -g "TC-002" --repeat-each=2
```
