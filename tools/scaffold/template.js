'use strict';

/**
 * Deep Bug Hunting Template Engine (Plan 14 - Phase 4).
 * Barrel re-export cho bộ sinh tài liệu Requirement, Test Cases và Playwright Spec.
 */

const { renderRequirementTemplate } = require('./template-req');
const { renderTestCaseTemplate } = require('./template-tc');
const { renderSpecTemplate } = require('./template-spec');

module.exports = {
  renderRequirementTemplate,
  renderTestCaseTemplate,
  renderSpecTemplate,
};
