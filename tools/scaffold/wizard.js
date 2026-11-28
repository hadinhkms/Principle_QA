'use strict';

const path = require('node:path');
const readline = require('node:readline');
const { slugify, suggestNextReqId, listExistingDomains } = require('./args');
const { generateScaffold } = require('./actions');

async function runWizard({ root, config, input = process.stdin, output = process.stdout, promptFn = null }) {
  let rl = null;
  let ask = promptFn;
  if (!ask) {
    rl = readline.createInterface({ input, output });
    ask = (q) => new Promise((resolve) => rl.question(q, resolve));
  }

  try {
    const reqDir = path.resolve(root, config.requirementsDir || 'requirements');
    const projectDir = path.resolve(root, config.projectDir || 'playwright');
    const suggestedReq = suggestNextReqId(reqDir);
    const existingDomains = listExistingDomains(projectDir);

    output.write('\n🧙 === BỘ TỰ ĐỘNG KHỞI TẠO TRUY VẾT QA (SCAFFOLD WIZARD) ===\n\n');

    // 1. Mã Requirement
    const ansReq = (await ask(`1. Mã Requirement [Mặc định: ${suggestedReq}]: `)).trim();
    const reqId = ansReq || suggestedReq;

    // 2. Tiêu đề
    let title = '';
    while (!title) {
      title = (await ask('2. Tiêu đề tính năng (Ví dụ: "Quên mật khẩu"): ')).trim();
      if (!title) output.write('   ⚠️ Tiêu đề không được để trống!\n');
    }

    // 3. Slug
    const defaultSlug = slugify(title);
    const ansSlug = (await ask(`3. Slug định danh [Mặc định: ${defaultSlug}]: `)).trim();
    const slug = ansSlug || defaultSlug;

    // 4. Domain
    output.write('4. Chọn Domain kiểm thử:\n');
    existingDomains.forEach((dom, idx) => {
      output.write(`   [${idx + 1}] ${dom}\n`);
    });
    output.write(`   [${existingDomains.length + 1}] Nhập domain mới...\n`);
    const ansDomainChoice = (await ask(`   Chọn (1-${existingDomains.length + 1}) [Mặc định: 1]: `)).trim();
    let domain = existingDomains[0] || 'auth';
    const choiceNum = parseInt(ansDomainChoice, 10);
    if (!isNaN(choiceNum) && choiceNum >= 1 && choiceNum <= existingDomains.length) {
      domain = existingDomains[choiceNum - 1];
    } else if (choiceNum === existingDomains.length + 1) {
      const customDom = (await ask('   Nhập tên domain mới: ')).trim();
      if (customDom) domain = slugify(customDom);
    }

    // 5. Số AC
    const ansAcs = (await ask('5. Số lượng Acceptance Criteria (AC) [Mặc định: 2]: ')).trim();
    const acCount = parseInt(ansAcs, 10) || 2;

    // 6. Preview & Confirm
    output.write('\n📋 Xem trước các file sẽ được sinh:\n');
    output.write(`   + ${config.requirementsDir || 'requirements'}/${reqId}-${slug}.md\n`);
    output.write(`   + ${config.testCasesDir || 'test-cases'}/${reqId}-${slug}.md\n`);
    output.write(`   + ${config.projectDir || 'playwright'}/tests/${domain}/${slug}.spec.ts\n\n`);

    const confirm = (await ask('👉 Bạn có muốn tạo các file này? (Y/n): ')).trim().toLowerCase();
    if (confirm !== '' && confirm !== 'y' && confirm !== 'yes') {
      output.write('\n❌ Đã hủy thao tác scaffold.\n\n');
      if (rl) rl.close();
      return null;
    }

    if (rl) rl.close();

    const res = generateScaffold({
      root,
      reqId,
      slug,
      title,
      acCount,
      domain,
      force: false,
    });

    output.write(`\n✅ Đã khởi tạo thành công bộ truy vết cho ${reqId}:\n`);
    res.created.forEach((f) => output.write(`   + ${f}\n`));
    output.write('\n💡 Lưu ý: File spec được sinh với test.fixme và tag @wip, test case ở trạng thái Candidate (P2).\n');
    output.write('   qa:gaps/drift có thể báo "minor" (bình thường đối với file nháp vừa sinh).\n\n');

    return res;
  } catch (err) {
    if (rl) rl.close();
    throw err;
  }
}

module.exports = { runWizard };
