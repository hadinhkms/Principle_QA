'use strict';
/**
 * Barrel module đọc 3 nguồn dữ liệu chuẩn hoá cho tools/qa:
 *   1. requirements/*.md   -> REQ + AC + bảng rules
 *   2. test-cases/*.md     -> TC, ánh xạ TC->AC, trạng thái automation
 *   3. playwright --list   -> test thật sự tồn tại trong code
 */

const {
  ASYNC_MATCHERS,
  PLAYWRIGHT_SAFE_CALL_WHITELIST,
  VERIFIED_DEEP_HELPERS,
} = require('./sources-constants');
const { parseFrontMatter } = require('./sources-markdown');
const { loadRequirements, loadTestCases } = require('./sources-req-tc');
const { extractTestCallbackBody } = require('./sources-callback');
const { extractVerifiedHelperImports } = require('./sources-imports');
const { analyzeTestAssertions } = require('./sources-assertions');
const { findMissingAwaits } = require('./sources-awaits');
const { loadAutomatedTests } = require('./sources-playwright');

module.exports = {
  loadRequirements,
  loadTestCases,
  loadAutomatedTests,
  parseFrontMatter,
  findMissingAwaits,
  extractTestCallbackBody,
  extractVerifiedHelperImports,
  analyzeTestAssertions,
  ASYNC_MATCHERS,
  PLAYWRIGHT_SAFE_CALL_WHITELIST,
  VERIFIED_DEEP_HELPERS,
};
