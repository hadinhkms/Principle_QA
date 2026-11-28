#!/usr/bin/env node
'use strict';

/**
 * tools/scaffold/index.js
 *
 * Tự động sinh đồng bộ chuỗi truy vết:
 *   Requirement -> Test Case -> Playwright Spec
 * Hoặc suy luận ngược (Reverse Scaffold) từ file spec có sẵn.
 *
 * Zero-dependency: chỉ dùng Node core fs, path.
 */

const path = require('node:path');
const {
  loadConfig,
  slugify,
  parseArgs,
  suggestNextReqId,
  listExistingDomains,
  findDuplicateReqId,
} = require('./args');
const {
  generateRequirementContent,
  generateTestCaseContent,
  generateSpecContent,
} = require('./generators');
const { generateScaffold, inferFromSpec } = require('./actions');
const { runWizard } = require('./wizard');

function printUsage() {
  console.log('Cách dùng:');
  console.log('  node tools/scaffold --wizard                                        (Giao diện hỏi đáp tương tác)');
  console.log('  node tools/scaffold --req REQ-002 --title "Đăng ký tài khoản" --acs 3');
  console.log('  node tools/scaffold --infer playwright/tests/auth/login.spec.ts');
  console.log('');
  console.log('Tùy chọn:');
  console.log('  --wizard, -w      Chạy chế độ Wizard hỏi đáp từng bước');
  console.log('  --req=REQ-xxx     Mã requirement (bắt buộc)');
  console.log('  --title="..."     Tên tính năng');
  console.log('  --slug=...        Slug đường dẫn (mặc định suy từ title)');
  console.log('  --acs=N           Số lượng Acceptance Criteria (mặc định: 2)');
  console.log('  --domain=...      Tên thư mục con trong playwright/tests/ (mặc định: theo slug)');
  console.log('  --infer=spec_path Bóc tách ngược từ test script có sẵn');
  console.log('  --force           Ghi đè nếu file đã tồn tại');
  console.log('  --json            In kết quả JSON');
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  const root = path.resolve(__dirname, '..', '..');
  const config = loadConfig(root);

  try {
    if (flags.wizard || (!flags.req && !flags.infer && process.stdin.isTTY)) {
      await runWizard({ root, config });
      return;
    }

    if (flags.infer) {
      const res = inferFromSpec({ root, specFile: flags.infer, force: flags.force });
      if (flags.json) console.log(JSON.stringify(res, null, 2));
      else {
        console.log(`\n✅ Đã bóc tách ngược từ spec "${flags.infer}":`);
        res.created.forEach((f) => console.log(`   + ${f}`));
        console.log('\n💡 Lưu ý: File sinh ra là nháp suy luận (Candidate, Low confidence).');
        console.log('   qa:gaps/drift có thể hiển thị các thông tin liên quan.');
        console.log('   Các bước tiếp theo:');
        console.log('   1. Rà soát lại Acceptance criteria và Evidence trong requirement.');
        console.log('   2. Kiểm tra lại độ ưu tiên Priority và chuyển Automation sang Yes trong test-cases.');
        console.log('   3. Chạy npm run qa:check để kiểm chứng.\n');
      }
      return;
    }

    if (!flags.req) {
      printUsage();
      process.exitCode = 1;
      return;
    }

    const res = generateScaffold({
      root,
      reqId: flags.req,
      slug: flags.slug,
      title: flags.title,
      acCount: flags.acs,
      domain: flags.domain,
      force: flags.force,
    });

    if (flags.json) console.log(JSON.stringify(res, null, 2));
    else {
      console.log(`\n✅ Đã khởi tạo thành công bộ truy vết cho ${flags.req}:`);
      res.created.forEach((f) => console.log(`   + ${f}`));
      console.log('\n💡 Lưu ý: File spec được sinh với test.fixme và tag @wip, test case ở trạng thái Candidate (P2).');
      console.log('   qa:gaps/drift có thể báo "minor" (bình thường đối với file nháp vừa sinh).');
      console.log('   Các bước tiếp theo:');
      console.log('   1. Hoàn thiện nội dung nghiệp vụ trong file requirement.');
      console.log('   2. Viết logic kiểm thử thật trong spec, bỏ test.fixme và tag @wip.');
      console.log('   3. Cập nhật Priority và chuyển Automation sang Yes trong test-cases, rồi chạy npm run qa:check.\n');
    }
  } catch (err) {
    console.error(`\n❌ Lỗi: ${err.message}\n`);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(`\n❌ Lỗi: ${err.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = {
  slugify,
  parseArgs,
  findDuplicateReqId,
  suggestNextReqId,
  listExistingDomains,
  runWizard,
  generateScaffold,
  inferFromSpec,
  generateRequirementContent,
  generateTestCaseContent,
  generateSpecContent,
};
