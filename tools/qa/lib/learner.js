'use strict';
/**
 * Barrel module cho Engine Học Chọn Lọc Xuyên Trung Gian (Multi-Hop Selective Learning).
 */

const {
  SCHEMA_VERSION,
  POLICY_VERSION,
  STOPWORDS_VERSION,
  STATIC_MAPPING_VERSION,
  MAX_CATALOG_ENTRIES,
  JACCARD_THRESHOLD,
  VALID_CATEGORIES,
  STATIC_RULE_MAPPING,
  LearnerError,
} = require('./learner-constants');
const {
  redactSensitiveText,
  containsUnredactedSensitive,
  computeLexicalJaccard,
  computeScopeSourceHash,
} = require('./learner-text');
const { parseCatalogMarkdown } = require('./learner-catalog-parse');
const { loadCatalog } = require('./learner-catalog-load');
const { collectDiff } = require('./learner-git');
const { extractSignalsFromDiff } = require('./learner-signals-diff');
const { extractSignalsFromDecisions } = require('./learner-signals-decisions');
const { evaluateGatekeeper } = require('./learner-gatekeeper');
const { applyReviewedCandidates } = require('./learner-apply');
const {
  learn,
  buildReviewArtifact,
  resolveAndValidateReviewOutputPath,
  exportReviewArtifact,
} = require('./learner-review');

module.exports = {
  SCHEMA_VERSION,
  POLICY_VERSION,
  STOPWORDS_VERSION,
  STATIC_MAPPING_VERSION,
  MAX_CATALOG_ENTRIES,
  JACCARD_THRESHOLD,
  VALID_CATEGORIES,
  STATIC_RULE_MAPPING,
  LearnerError,
  redactSensitiveText,
  containsUnredactedSensitive,
  computeLexicalJaccard,
  parseCatalogMarkdown,
  loadCatalog,
  collectDiff,
  extractSignalsFromDiff,
  extractSignalsFromDecisions,
  evaluateGatekeeper,
  applyReviewedCandidates,
  learn,
  buildReviewArtifact,
  resolveAndValidateReviewOutputPath,
  exportReviewArtifact,
  computeScopeSourceHash,
};
