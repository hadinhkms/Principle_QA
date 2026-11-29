import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';
import { STORAGE_STATE } from './tests/support/paths';
import { initEvidenceRun } from './tests/support/evidence-run';

// Nạp .env (nếu có). Giá trị đã set sẵn ở shell/CI luôn thắng file .env.
dotenv.config({ path: path.resolve(__dirname, '.env'), override: false, quiet: true });
// Run context cho fixture `evidence` (runId, command, QA revision + dirty identity).
initEvidenceRun(__dirname);

const isCI = !!process.env.CI;
const BASE_TEST_IGNORE = [
  '**/ai/**',
  '**/*.ai.spec.ts',
  '**/*.ai.test.ts',
  '**/scratch/**',
  '**/temp/**',
  '**/draft/**',
];
// HTTP-level security probe (TC-021): chỉ chạy trên chromium để không vượt ngưỡng khoá 6 lần sai (AC-007).
const NON_CHROMIUM_IGNORE = [...BASE_TEST_IGNORE, '**/auth/login.security.spec.ts'];

export default defineConfig({
  testDir: './tests',
  testIgnore: BASE_TEST_IGNORE,
  outputDir: './test-results',

  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,

  timeout: 30_000,
  expect: { timeout: 5_000 },

  reporter: isCI
    ? [
        ['github'],
        ['html', { open: 'never' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
        ['list'],
      ]
    : [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    testIdAttribute: 'data-testid',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    // Đăng nhập một lần, tái sử dụng session cho mọi test -> không login qua UI lặp lại.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },

    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      testIgnore: NON_CHROMIUM_IGNORE,
      use: { ...devices['Desktop Firefox'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
    },
    {
      name: 'webkit',
      testIgnore: NON_CHROMIUM_IGNORE,
      use: { ...devices['Desktop Safari'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
    },
    {
      name: 'mobile-chrome',
      testIgnore: NON_CHROMIUM_IGNORE,
      use: { ...devices['Pixel 7'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
    },
  ],
});
