'use strict';

const fs = require('node:fs');
const path = require('node:path');

function checkIdAndLinkGaps({ root, requirements, testCases, automated, automatedTcIds, options, findings }) {
  if (requirements.length === 0) {
    findings.push({
      severity: 'blocker',
      kind: 'khong-doc-duoc-requirement',
      where: `${(options && options.requirementsDir) || 'requirements'}/`,
      message:
        'Không đọc được requirement nào. Thư mục requirements/ không tồn tại, rỗng, hoặc ' +
        'tài liệu để ở chỗ khác. Mọi kiểm tra bên dưới sẽ xanh giả vì không có gì để đối chiếu.',
      action: 'Tạo requirements/REQ-xxx-<slug>.md theo templates/requirement-template.md.',
    });
  }

  const reqsById = new Map();
  for (const r of requirements) {
    if (!r.id) continue;
    if (!reqsById.has(r.id)) reqsById.set(r.id, []);
    reqsById.get(r.id).push(r);
  }
  for (const [id, reqList] of reqsById.entries()) {
    if (reqList.length > 1) {
      findings.push({
        severity: 'blocker',
        kind: 'ma-req-trung',
        where: reqList.map((r) => r.file).join(', '),
        message: `Mã requirement "${id}" bị trùng lặp ở ${reqList.length} file: ${reqList.map((r) => r.file).join(', ')}.`,
        action: 'Đổi mã REQ để mỗi requirement có định danh duy nhất, tránh thổi phồng độ phủ.',
      });
    }
  }

  const linksByTcId = new Map();
  for (const link of testCases.links) {
    if (!link.tcId) continue;
    if (!linksByTcId.has(link.tcId)) linksByTcId.set(link.tcId, []);
    linksByTcId.get(link.tcId).push(link);
  }
  for (const [tcId, occList] of linksByTcId.entries()) {
    if (occList.length > 1) {
      findings.push({
        severity: 'major',
        kind: 'ma-tc-trung',
        where: occList.map((l) => `${l.file} (${l.reqId}/${l.acId})`).join(', '),
        message: `Mã test case "${tcId}" xuất hiện ${occList.length} lần trong bảng traceability.`,
        action: 'Đổi mã TC để mỗi test case có định danh duy nhất (không được tái sử dụng mã TC).',
      });
    }
  }

  for (const nm of testCases.nearMisses || []) {
    findings.push({
      severity: 'major',
      kind: 'dong-traceability-bi-bo-qua',
      where: nm.file,
      message: `Dòng "${nm.raw}" có mã REQ sai quy ước nên bị bỏ qua hoàn toàn.`,
      action: 'Sửa về dạng REQ-001, nếu không TC ở dòng đó vô hình với mọi rule.',
    });
  }

  for (const link of testCases.links) {
    if (link.automation === null) {
      findings.push({
        severity: 'major',
        kind: 'gia-tri-automation-khong-hop-le',
        where: link.file,
        message: `${link.tcId} có cột Automation = "${link.automationRaw}", không hiểu được.`,
        action: 'Dùng Yes / No / Candidate. Giá trị lạ làm mọi rule về automation im lặng.',
      });
    }
  }
}

function checkTestCaseLinksGaps({ root, testCases, automated, automatedTcIds, options, findings }) {
  for (const link of testCases.links) {
    if (link.automation === 'Yes' && !automatedTcIds.has(link.tcId)) {
      findings.push({
        severity: 'blocker',
        kind: 'khai-automation-nhung-khong-co-script',
        where: link.file,
        message: `${link.tcId} khai Automation=Yes nhưng không có test nào mang mã đó.`,
        action: 'Viết script, hoặc sửa cột Automation về Candidate/No kèm lý do.',
      });
    }
    if (link.automation === 'No' && !testCases.noAutomationReasons.has(link.tcId)) {
      findings.push({
        severity: 'major',
        kind: 'khong-automation-nhung-khong-co-ly-do',
        where: link.file,
        message: `${link.tcId} là Automation=No nhưng không có dòng lý do ở mục "Case không automation".`,
        action: 'Ghi lý do và cách bù đắp, nếu không sẽ thành nợ ẩn.',
      });
    }
    if (link.automation === 'Candidate' && /^P[01]$/.test(link.priority)) {
      findings.push({
        severity: 'major',
        kind: 'p0-p1-con-dang-candidate',
        where: link.file,
        message: `${link.tcId} là ${link.priority} nhưng vẫn ở trạng thái Candidate.`,
        action: 'P0/P1 nên được automation, hoặc hạ priority kèm giải thích.',
      });
    }

    if (link.spec && link.spec !== '-') {
      const cand1 = path.resolve(root, link.spec);
      const cand2 = path.resolve(root, (options && options.projectDir) || 'playwright', link.spec);
      const existsOnDisk = fs.existsSync(cand1) || fs.existsSync(cand2);
      const existsInAutomated = Boolean(
        automated.tests &&
        automated.tests.some((t) => {
          const f = (t.path || t.file || '').replace(/\\/g, '/');
          const s = link.spec.replace(/\\/g, '/');
          return f === s || f.endsWith('/' + s) || s.endsWith('/' + f);
        }),
      );
      if (!existsOnDisk && !existsInAutomated) {
        findings.push({
          severity: 'major',
          kind: 'spec-khong-ton-tai',
          where: link.file,
          message: `${link.tcId} khai spec "${link.spec}" nhưng file không tồn tại trên filesystem.`,
          action: 'Kiểm tra lại đường dẫn spec trong bảng Traceability.',
        });
      }
    }
  }
}

module.exports = {
  checkIdAndLinkGaps,
  checkTestCaseLinksGaps,
};
