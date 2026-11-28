'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { loadTestCases, findMissingAwaits } = require('./sources');

function makeRepo(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-sources-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  }
  return root;
}

const withRepo = (files, fn) => {
  const root = makeRepo(files);
  try { return fn(root); } finally { fs.rmSync(root, { recursive: true, force: true }); }
};

function lineOf(text, needle) {
  const i = text.split('\n').findIndex((l) => l.includes(needle));
  if (i === -1) throw new Error(`Fixture không còn dòng nào chứa: ${needle}`);
  return i + 1;
}

const asWindowsFile = (text) => `\uFEFF${text.replace(/\n/g, '\r\n')}`;

// ===========================================================================
// loadTestCases
// ===========================================================================

const TC_FULL = `# Test cases: REQ-001

## Traceability

| Requirement | Acceptance criterion | Test case | Automation | Spec | Priority |
|---|---|---|---|---|---|
| REQ-001 | AC-001 | TC-001 | Yes | \`tests/auth/login.spec.ts\` | P0 |
| REQ-001 | AC-002 | TC-002 | No | - | P1 |
| REQ-001 | AC-002 | TC-003 | Candidate | - |  P2  |

## Test cases

### TC-001: Đăng nhập thành công

### TC-002 - Sai mật khẩu

#### TC-003 Khoá tài khoản

## Case không automation

| Test case | Lý do | Bù đắp bằng gì |
|---|---|---|
| TC-002 | Cần tua thời gian server, staging chưa hỗ trợ | Test ở tầng API |
| TC-003 |  | Chưa có |
`;

/** Một file test case tối thiểu, chỉ để thử đúng một ô Automation. */
function traceabilityFile(automation) {
  return `# TC

## Traceability

| Requirement | Acceptance criterion | Test case | Automation | Spec | Priority |
|---|---|---|---|---|---|
| REQ-001 | AC-001 | TC-001 | ${automation} | - | P0 |
`;
}

test('loadTestCases: bảng Traceability rút đúng reqId/acId/tcId/automation/spec/priority', () => {
  withRepo({ 'test-cases/REQ-001.md': TC_FULL }, (root) => {
    const { links } = loadTestCases(root);
    assert.equal(links.length, 3, 'header và dòng phân cách không được thành link');
    const first = links[0];
    assert.equal(first.reqId, 'REQ-001');
    assert.equal(first.acId, 'AC-001');
    assert.equal(first.tcId, 'TC-001');
    assert.equal(first.automation, 'Yes');
    // Backtick phải bị bóc: drift so cột này với đường dẫn spec thật, mà chuỗi còn
    // backtick thì không bao giờ khớp nên mọi TC sẽ bị báo lệch.
    assert.equal(first.spec, 'tests/auth/login.spec.ts');
    assert.equal(first.priority, 'P0');
    assert.equal(first.file, 'test-cases/REQ-001.md', 'link phải nhớ file nguồn để finding chỉ được chỗ sửa');
  });
});

test('loadTestCases: priority có khoảng trắng thừa vẫn được cắt sạch', () => {
  withRepo({ 'test-cases/REQ-001.md': TC_FULL }, (root) => {
    const { links } = loadTestCases(root);
    // `p0-p1-con-dang-candidate` khớp bằng /^P[01]$/, khoảng trắng thừa làm rule đó câm.
    assert.equal(links[2].priority, 'P2');
  });
});

// Đây là lỗ fail-open nghiêm trọng nhất: so `=== 'Yes'` với ô lấy nguyên văn từ
// markdown làm rule quan trọng nhất (khai automation nhưng không có script) im lặng.
test('loadTestCases: mọi cách viết "có automation" đều chuẩn hoá về "Yes"', () => {
  for (const raw of ['Yes', 'yes', 'YES', '**Yes**', '`Yes`', 'Yes ✅', 'Có', 'có', 'CÓ', 'Co', 'Done']) {
    withRepo({ 'test-cases/a.md': traceabilityFile(raw) }, (root) => {
      const { links } = loadTestCases(root);
      assert.equal(links[0].automation, 'Yes', `"${raw}" phải được hiểu là Yes`);
      assert.equal(links[0].automationRaw, raw, 'bản gốc phải giữ nguyên để in lại cho người sửa');
    });
  }
});

test('loadTestCases: mọi cách viết "không automation" đều chuẩn hoá về "No"', () => {
  for (const raw of ['No', 'no', 'NO', '**No**', 'Không', 'khong', 'Manual', 'thủ công', 'N/A']) {
    withRepo({ 'test-cases/a.md': traceabilityFile(raw) }, (root) => {
      const { links } = loadTestCases(root);
      assert.equal(links[0].automation, 'No', `"${raw}" phải được hiểu là No`);
      assert.equal(links[0].automationRaw, raw);
    });
  }
});

test('loadTestCases: mọi cách viết "ứng viên" đều chuẩn hoá về "Candidate"', () => {
  for (const raw of ['Candidate', 'candidate', '**Candidate**', 'Ứng viên', 'ung vien', 'Planned', 'TODO']) {
    withRepo({ 'test-cases/a.md': traceabilityFile(raw) }, (root) => {
      const { links } = loadTestCases(root);
      assert.equal(links[0].automation, 'Candidate', `"${raw}" phải được hiểu là Candidate`);
      assert.equal(links[0].automationRaw, raw);
    });
  }
});

// null = "đọc được ô này nhưng không hiểu". Phải khác hẳn chuỗi rỗng, vì commands.js
// bắn `gia-tri-automation-khong-hop-le` cho null và in lại automationRaw cho người
// sửa. Đoán bừa thành 'No' ở đây là cách êm ái nhất để giấu một TC chưa có script.
test('loadTestCases: giá trị lạ -> automation null nhưng giữ nguyên bản gốc trong automationRaw', () => {
  // Chỉ liệt kê giá trị CÓ CHỮ. Ô chỉ gồm dấu câu/emoji (`-`, `✅`, `???`) hiện ra
  // chuỗi rỗng chứ không ra null — xem ghi chú bug ở cuối file.
  for (const raw of ['maybe', 'Có thể', 'WIP', 'partial', 'chưa rõ']) {
    withRepo({ 'test-cases/a.md': traceabilityFile(raw) }, (root) => {
      const { links } = loadTestCases(root);
      assert.equal(links[0].automation, null, `"${raw}" không nằm trong từ điển nên phải là null`);
      assert.equal(links[0].automationRaw, raw, 'thông báo lỗi cần in đúng thứ người dùng đã gõ');
    });
  }
});

test('loadTestCases: ô Automation trống -> chuỗi rỗng, phân biệt với "không hiểu được"', () => {
  for (const raw of ['', '  ', '**  **']) {
    withRepo({ 'test-cases/a.md': traceabilityFile(raw) }, (root) => {
      const { links } = loadTestCases(root);
      assert.equal(links[0].automation, '', `ô "${raw}" là bỏ trống, không phải giá trị sai`);
      assert.notEqual(links[0].automation, null, 'bỏ trống và sai chính tả là hai finding khác nhau');
    });
  }
});

// traceability.md do `node tools/qa` sinh ra từ chính các file này. Đọc lại nó là
// tự nhân đôi mọi link: coverage đếm gấp đôi số test case và drift so dữ liệu với
// chính nó, nên mọi con số đều sai mà vẫn trông hợp lý.
test('loadTestCases: traceability.md bị bỏ qua vì là file sinh ra, không phải nguồn', () => {
  withRepo({
    'test-cases/REQ-001.md': TC_FULL,
    'test-cases/traceability.md': traceabilityFile('Yes').replace('TC-001', 'TC-900'),
  }, (root) => {
    const { links } = loadTestCases(root);
    assert.equal(links.length, 3);
    assert.ok(!links.some((l) => l.tcId === 'TC-900'), 'không được nạp lại file tổng hợp');
  });
});

test('loadTestCases: README.md trong test-cases cũng bị bỏ qua', () => {
  withRepo({
    'test-cases/README.md': traceabilityFile('Yes').replace('TC-001', 'TC-901'),
    'test-cases/REQ-001.md': TC_FULL,
  }, (root) => {
    const { links } = loadTestCases(root);
    assert.ok(!links.some((l) => l.tcId === 'TC-901'));
  });
});

// `khong-automation-nhung-khong-co-ly-do` đứng hay ngã hoàn toàn theo tập này.
// Nhận nhầm một dòng thiếu lý do = cho phép "Automation: No" mà không giải trình.
test('loadTestCases: mục "Case không automation" chỉ nhận dòng có lý do', () => {
  withRepo({ 'test-cases/REQ-001.md': TC_FULL }, (root) => {
    const { noAutomationReasons } = loadTestCases(root);
    assert.ok(noAutomationReasons instanceof Set, 'commands.js gọi .has() nên phải là Set');
    assert.equal(noAutomationReasons.has('TC-002'), true);
    assert.equal(noAutomationReasons.has('TC-003'), false, 'cột Lý do bỏ trống thì không tính là đã giải trình');
    assert.equal(noAutomationReasons.size, 1, 'hàng header "Test case | Lý do" không được lọt vào');
  });
});

test('loadTestCases: details rút được cả ba biến thể heading TC kèm số dòng thật', () => {
  withRepo({ 'test-cases/REQ-001.md': TC_FULL }, (root) => {
    const { details } = loadTestCases(root);
    assert.deepEqual(details.map((d) => d.tcId), ['TC-001', 'TC-002', 'TC-003']);
    assert.equal(details[0].title, 'Đăng nhập thành công');
    assert.equal(details[1].title, 'Sai mật khẩu', 'dấu ngăn "-" không được dính vào tiêu đề');
    assert.equal(details[2].title, 'Khoá tài khoản');
    assert.equal(details[0].line, lineOf(TC_FULL, '### TC-001:'));
    assert.equal(details[0].file, 'test-cases/REQ-001.md');
  });
});

test('loadTestCases: testCasesDir khai trong options được tôn trọng', () => {
  withRepo({ 'docs/test-cases/REQ-001.md': TC_FULL }, (root) => {
    assert.equal(loadTestCases(root).links.length, 0, 'không khai thì vẫn chỉ nhìn test-cases/');
    const r = loadTestCases(root, { testCasesDir: 'docs/test-cases' });
    assert.equal(r.links.length, 3);
    assert.equal(r.links[0].file, 'docs/test-cases/REQ-001.md');
  });
});

test('loadTestCases: thư mục không tồn tại -> links/details rỗng và Set rỗng, không ném', () => {
  withRepo({ 'README.md': '# repo trống' }, (root) => {
    const r = loadTestCases(root);
    assert.deepEqual(r.links, []);
    assert.deepEqual(r.details, []);
    assert.equal(r.noAutomationReasons.size, 0);
  });
});

test('loadTestCases: nhiều file test case gộp chung links, mỗi link nhớ đúng file nguồn', () => {
  withRepo({
    'test-cases/REQ-001.md': TC_FULL,
    'test-cases/REQ-002.md': traceabilityFile('Yes')
      .replace('REQ-001', 'REQ-002')
      .replace('TC-001', 'TC-050'),
  }, (root) => {
    const { links } = loadTestCases(root);
    assert.equal(links.length, 4);
    const tc50 = links.find((l) => l.tcId === 'TC-050');
    assert.equal(tc50.reqId, 'REQ-002');
    assert.equal(tc50.file, 'test-cases/REQ-002.md');
  });
});

// Bảng thiếu cột là chuyện thường khi người ta copy bảng cũ. Không được ném, và
// các trường thiếu phải là chuỗi rỗng để mọi phép join phía sau vẫn chạy được.
test('loadTestCases: hàng traceability thiếu cột -> spec/priority rỗng, không ném', () => {
  withRepo({
    'test-cases/a.md': `## Traceability

| Requirement | Acceptance criterion | Test case | Automation |
|---|---|---|---|
| REQ-001 | AC-001 | TC-001 | Yes |
`,
  }, (root) => {
    const { links } = loadTestCases(root);
    assert.equal(links.length, 1);
    assert.equal(links[0].spec, '');
    assert.equal(links[0].priority, '');
    assert.equal(links[0].automation, 'Yes');
  });
});

test('loadTestCases: bảng ngoài mục Traceability không bị hút vào links', () => {
  withRepo({
    'test-cases/a.md': `## Test data

| Requirement | Acceptance criterion | Test case | Automation | Spec | Priority |
|---|---|---|---|---|---|
| REQ-001 | AC-001 | TC-099 | Yes | - | P0 |

## Traceability

| Requirement | Acceptance criterion | Test case | Automation | Spec | Priority |
|---|---|---|---|---|---|
| REQ-001 | AC-001 | TC-001 | Yes | - | P0 |
`,
  }, (root) => {
    const { links } = loadTestCases(root);
    assert.deepEqual(links.map((l) => l.tcId), ['TC-001'], 'chỉ bảng dưới ## Traceability mới là nguồn link');
  });
});

test('loadTestCases: file lưu kèm BOM + CRLF vẫn rút đủ links, details và lý do', () => {
  withRepo({ 'test-cases/REQ-001.md': asWindowsFile(TC_FULL) }, (root) => {
    const r = loadTestCases(root);
    assert.equal(r.links.length, 3);
    assert.equal(r.links[0].automation, 'Yes', 'ký tự \\r sót lại sẽ làm ô Automation không khớp từ điển');
    assert.equal(r.links[0].spec, 'tests/auth/login.spec.ts');
    assert.equal(r.details.length, 3);
    assert.equal(r.noAutomationReasons.has('TC-002'), true);
  });
});

// ===========================================================================
// CỐ Ý CHƯA PHỦ — hành vi hiện tại đáng ngờ, đã báo thành bug thay vì khoá lại
// bằng test. Viết test cho những chỗ này nghĩa là đóng băng một chế độ fail-open.
// ===========================================================================
//
// 1. Ô Automation chỉ gồm dấu câu/emoji (`-`, `✅`, `???`) bị chuẩn hoá thành ''
//    chứ không phải null, nên lọt qua CẢ BỐN rule automation của commands.js mà
//    không sinh finding nào. `-` là cách viết "không có gì" phổ biến nhất trong
//    chính các bảng của repo này.
// 2. Cột Requirement gõ sai (`REQ-1`, `REQ-0001`) làm cả dòng traceability biến
//    mất im lặng — loadTestCases không có cơ chế nearMisses như loadRequirements.
// 3. Heading AC thụt lề 1-3 dấu cách, hoặc dùng `######` (H6), không thành AC và
//    cũng không vào nearMisses.
// 4. listMarkdown không đệ quy: requirements/<thư mục con>/REQ-xxx.md bị bỏ qua.
// 5. parseFrontMatter gọi trực tiếp trên text CRLF chưa chuẩn hoá trả data rỗng
//    (readText mới là chỗ chuẩn hoá, nhưng hàm này được export ra ngoài).

// --- Plan 13 / fix 2: bộ bắt thiếu await phải thấy cả locator viết inline ---------
// Bản cũ dùng regex `expect\([^)]*\)` nên dừng ở `)` ĐẦU TIÊN, khiến
// `expect(page.getByRole('button'))` không bao giờ khớp — đúng dạng phổ biến nhất.

test('findMissingAwaits: bắt được expect có locator viết inline (ca từng bị bỏ sót)', () => {
  const hits = findMissingAwaits(["expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();"], 1);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].matcher, 'toBeVisible');
  assert.equal(hits[0].line, 1);
});

test('findMissingAwaits: không báo khi đã có await hoặc return', () => {
  assert.equal(findMissingAwaits(["await expect(page.getByRole('x')).toBeVisible();"], 1).length, 0);
  assert.equal(findMissingAwaits(['return expect(page.locator("#a")).toHaveText("x");'], 1).length, 0);
});

test('findMissingAwaits: bỏ qua matcher đồng bộ, bắt matcher có .not', () => {
  assert.equal(findMissingAwaits(['expect(cookies.length).toBeGreaterThan(0);'], 1).length, 0);
  assert.equal(findMissingAwaits(['await expect.soft(s?.secure).toBe(true);'], 1).length, 0);
  assert.equal(findMissingAwaits(['expect(page.getByTestId("x")).not.toBeVisible();'], 1).length, 1);
});

test('findMissingAwaits: dấu ngoặc nằm trong chuỗi không làm lệch bộ đếm', () => {
  const hits = findMissingAwaits(['expect(page.getByRole("link", { name: "a(b)" })).toBeVisible();'], 1);
  assert.equal(hits.length, 1);
});

test('findMissingAwaits: expect trải nhiều dòng — báo đúng dòng, không báo cái có await', () => {
  const body = [
    'await expect(page.getByRole("heading", {',
    '  name: "Dashboard",',
    '})).toBeVisible();',
    'expect(page.getByRole("alert", {',
    '  name: "Error",',
    '})).toBeVisible();',
  ];
  const hits = findMissingAwaits(body, 10);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].line, 13);
});

test('findMissingAwaits: danh sách matcher ghi đè được qua tham số', () => {
  const custom = new Set(['toBeSomethingNew']);
  assert.equal(findMissingAwaits(['expect(x).toBeSomethingNew();'], 1, custom).length, 1);
  assert.equal(findMissingAwaits(['expect(x).toBeVisible();'], 1, custom).length, 0);
});

