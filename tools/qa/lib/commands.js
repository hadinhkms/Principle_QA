'use strict';
/**
 * Barrel module cho các phép join trên dữ liệu đã chuẩn hoá:
 *   coverage, gaps, impact, drift, matrix, summary.
 */

const { SEVERITY_RANK } = require('./commands-rules');
const { collect, coverage, impact } = require('./commands-collect');
const { gaps } = require('./commands-gaps-specs');
const { drift } = require('./commands-drift');
const { matrix, summary } = require('./commands-matrix');

module.exports = {
  collect,
  coverage,
  gaps,
  impact,
  drift,
  matrix,
  summary,
  SEVERITY_RANK,
};
