'use strict';

const { slugify } = require('./args');

function generateSpecContent({ reqId, title, slug, acCount }) {
  const tests = [];
  const fixtureImport = '../fixtures/test-fixtures';
  const cleanSlug = slug || slugify(title);

  for (let i = 1; i <= acCount; i++) {
    const acNum = String(i).padStart(3, '0');
    const tcNum = String(i).padStart(3, '0');
    tests.push(
      `  test.fixme(\n` +
      `    'TC-${tcNum} - AC-${acNum} verify ${slugify(title)} scenario ${i}',\n` +
      `    { tag: ['@wip', '@p2'] },\n` +
      `    async ({ page }) => {\n` +
      `      await test.step('Bước 1: Điều hướng tới trang', async () => {\n` +
      `        // await page.goto('/...');\n` +
      `        expect(page).toBeDefined();\n` +
      `      });\n\n` +
      `      await test.step('Bước 2: Kiểm tra kết quả mong đợi', async () => {\n` +
      `        expect(false, 'TODO: viết assertion cho AC-${acNum}').toBe(true);\n` +
      `      });\n` +
      `    },\n` +
      `  );`,
    );
  }

  return `import { test, expect } from '${fixtureImport}';

/**
 * ${reqId} - ${title}
 * Requirement : requirements/${reqId}-${cleanSlug}.md
 */
test.describe('${reqId} - ${title}', { tag: '@${reqId}' }, () => {
${tests.join('\n\n')}
});
`;
}

module.exports = { generateSpecContent };
