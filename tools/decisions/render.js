'use strict';

const SEVERITY_LABEL = { blocking: 'Chặn', urgent: 'Gấp', soon: 'Nên sớm' };
const SEVERITY_RANK = { blocking: 3, urgent: 2, soon: 1 };

/** Một quyết định coi là đã xác nhận khi có optionId VÀ có người ký tên. */
function isAnswered(d) {
  const a = d.answer || {};
  if (!a.optionId || !String(a.confirmedBy || '').trim()) return false;
  // Dashboard ghi ngược vào file này, nên một optionId cũ hoặc gõ sai sẽ đóng dấu
  // "đã quyết" cho một lựa chọn không ai chọn được. Phải khớp với options thật.
  const options = Array.isArray(d.options) ? d.options : [];
  return options.some((o) => o && o.id === a.optionId);
}

function optionLabel(d, id) {
  const opt = (d.options || []).find((o) => o.id === id);
  return opt ? opt.label : id;
}

function renderMarkdown(data) {
  const L = [];
  const decisions = [...data.decisions].sort(
    (a, b) => (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0),
  );

  L.push('# Quyết định đang chờ xác nhận');
  L.push('');
  L.push('> File này được SINH RA từ `decisions.json` bằng `npm run decisions:render`.');
  L.push('> Đừng sửa tay — sửa `decisions.json`, hoặc xác nhận qua dashboard.');
  L.push('');
  L.push(`Lập ngày ${data.createdAt}. Nguồn: ${data.source}`);
  L.push('');
  L.push('| # | Quyết định | Đang chặn | Mức | Trạng thái |');
  L.push('|---|---|---|---|---|');
  for (const d of decisions) {
    const st = isAnswered(d)
      ? `✅ ${optionLabel(d, d.answer.optionId)}`
      : '⬜ chờ xác nhận';
    L.push(`| ${d.id} | ${d.title} | ${d.blocks} | ${SEVERITY_LABEL[d.severity] || d.severity} | ${st} |`);
  }
  L.push('');
  L.push('---');
  L.push('');

  for (const d of decisions) {
    L.push(`## ${d.id}. ${d.title}`);
    L.push('');
    L.push(`- Mức: **${SEVERITY_LABEL[d.severity] || d.severity}** · Đang chặn: ${d.blocks}`);
    L.push(`- Repo liên quan: ${(d.repos || []).map((r) => `\`${r}\``).join(' · ')}`);
    L.push('');
    L.push('**Bối cảnh.** ' + d.context);
    L.push('');

    if (d.table) {
      L.push('| ' + d.table.columns.join(' | ') + ' |');
      L.push('|' + d.table.columns.map(() => '---').join('|') + '|');
      for (const row of d.table.rows) L.push('| ' + row.join(' | ') + ' |');
      L.push('');
    }

    if ((d.evidence || []).length) {
      L.push('**Bằng chứng.**');
      L.push('');
      for (const e of d.evidence) L.push(`- ${e.claim} — \`${e.source}\``);
      L.push('');
    }

    L.push('**Lựa chọn.**');
    L.push('');
    for (const o of d.options || []) {
      const mark = d.recommended === o.id ? ' _(đề xuất)_' : '';
      L.push(`- **${o.label}**${mark} — ${o.consequence}`);
    }
    L.push('');

    if (d.recommended) {
      L.push(`**Đề xuất:** ${optionLabel(d, d.recommended)}. ${d.recommendationReason || ''}`.trim());
    } else {
      L.push(`**Không đề xuất.** ${d.recommendationReason || 'Cần người quyết.'}`);
    }
    L.push('');

    if (isAnswered(d)) {
      L.push('```');
      L.push(`ĐÃ XÁC NHẬN: ${optionLabel(d, d.answer.optionId)}`);
      L.push(`Người xác nhận: ${d.answer.confirmedBy}    Ngày: ${d.answer.confirmedAt || '-'}`);
      if (d.answer.note) L.push(`Ghi chú: ${d.answer.note}`);
      L.push('```');
    } else {
      L.push('```');
      L.push('Chờ xác nhận. Chọn một:');
      for (const o of d.options || []) L.push(`  [ ] ${o.id} — ${o.label}`);
      if (d.answer && d.answer.note) L.push(`Cần điền thêm: ${d.answer.note}`);
      L.push('Người xác nhận:            Ngày:');
      L.push('```');
    }
    L.push('');
    L.push('---');
    L.push('');
  }

  if ((data.orderingNotes || []).length) {
    L.push('## Thứ tự bắt buộc');
    L.push('');
    for (const n of data.orderingNotes) L.push(`- ${n}`);
    L.push('');
  }

  return L.join('\n');
}

module.exports = {
  SEVERITY_RANK,
  isAnswered,
  optionLabel,
  renderMarkdown,
};
