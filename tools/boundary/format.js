'use strict';

const { norm } = require('./scan');

const CATEGORIES = ['ship', 'seed', 'own'];

const COLOR = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (COLOR ? `\u001b[${code}m${s}\u001b[0m` : s);
const red = (s) => c('31', s);
const yellow = (s) => c('33', s);
const green = (s) => c('32', s);
const dim = (s) => c('2', s);
const bold = (s) => c('1', s);

function countByCategory(manifest) {
  return CATEGORIES.reduce((acc, cat) => ({ ...acc, [cat]: (manifest[cat] || []).length }), {});
}

function printHuman(manifest, problems, hub) {
  const counts = countByCategory(manifest);
  console.log(
    bold(`\nRanh giới Hub <-> Project  ·  ship ${counts.ship} · seed ${counts.seed} · own ${counts.own}\n`),
  );
  for (const cat of CATEGORIES) {
    const label = {
      ship: 'SHIP (Hub ghi đè)',
      seed: 'SEED (dự định copy-if-missing — sync hiện vẫn ghi đè)',
      own: 'OWN (business, Hub không đụng)',
    }[cat];
    console.log(bold(label));
    for (const item of manifest[cat] || []) {
      console.log(`  ${norm(item.path).padEnd(38)} ${dim(item.reason || '')}`);
    }
    console.log('');
  }

  if (hub) {
    if (hub.notCompared) {
      console.log(yellow('CẢNH BÁO') + ' Đối chiếu Hub: 0 mục có hubModule, không đối chiếu được gì.');
    } else {
      const ok = hub.missing.length === 0;
      console.log(
        `${ok ? green('OK') : red('LỆCH')} Đối chiếu Hub: FORBIDDEN_SYNC_MODULES = [${hub.forbidden.join(', ')}]`,
      );
    }
  } else {
    console.log(dim('(Không tìm thấy Hub để đối chiếu — đặt HUB_SYNC_SCRIPT nếu cần)'));
  }
  console.log('');

  if (problems.length === 0) {
    console.log(green('OK') + ' Manifest khớp với thực tế repo.\n');
    return;
  }
  console.log(bold(`${problems.length} vấn đề\n`));
  const rank = { blocker: 3, major: 2, minor: 1 };
  for (const p of [...problems].sort((a, b) => rank[b.severity] - rank[a.severity])) {
    const tag =
      p.severity === 'blocker' ? red('BLOCKER') :
      p.severity === 'major' ? yellow('MAJOR  ') :
      dim('MINOR  ');
    console.log(`${tag} ${bold(p.kind)}`);
    console.log(`        ${p.message}`);
    console.log(`        ${dim(p.where)}\n`);
  }
}

module.exports = {
  CATEGORIES,
  red,
  yellow,
  green,
  dim,
  bold,
  countByCategory,
  printHuman,
};
