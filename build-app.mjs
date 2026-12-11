// Dựng bản điện thoại vào thư mục dist/: giao diện trong app/ và dữ liệu đã quét.
// GitHub Actions chạy file này theo lịch (.github/workflows/app.yml) rồi đưa dist/ lên GitHub Pages.
//   node build-app.mjs              quét, dịch, dựng
//   node build-app.mjs --no-scan    dùng tin đã quét sẵn
import fs from 'node:fs';
import path from 'node:path';
// trang này công khai: không đọc thiết lập riêng của máy
process.env.NEWS_RADAR_NO_LOCAL = '1';
const { DIR, DATA, config, sources, refresh, stories, status, loadItems, BRANCHES, branchOf, branchCats, SIDE_SHORT, BROAD } = await import('./radar.mjs');
const { makeTranslator } = await import('./translate.mjs');
const { slimStory } = await import('./phone.mjs');

const HOURS = [12, 24, 48, 72, 168], MAX = 120;
const DIST = path.join(DIR, 'dist');
const lang = config.translateTo || 'vi';
const scan = !process.argv.includes('--no-scan');

if (scan) {
  await refresh(console.log);
  if (Object.keys(status.errors).length > sources.length / 2) throw new Error('Hơn nửa số nguồn bị lỗi, giữ bản cũ.');
}
const sets = [];
for (const branch of Object.keys(BRANCHES)) for (const hours of HOURS) {
  // bỏ tin ngoài lề, chỉ lấy các sự kiện điểm cao nhất để file nhẹ
  const list = stories({ hours, branch }).filter((s) => !s.offtopic).slice(0, MAX);
  sets.push({ branch, hours, list: list.map((s) => ({ ...s, items: s.items.slice(0, 10) })) });
}
for (const branch of Object.keys(BRANCHES)) if (!sets.some((s) => s.branch === branch && s.list.length)) throw new Error(`Nhánh ${branch} không có sự kiện nào, giữ bản cũ.`);

const tr = makeTranslator({ file: path.join(DATA, `tr-${lang}.json`), lang, log: console.log });
const titles = [...new Set(sets.flatMap((s) => s.list.flatMap((x) => [x.title, ...x.items.map((i) => i.title)])))];
const map = await tr.translate(titles);
if (process.env.CI) tr.prune(new Set(loadItems().map((i) => i.title)));
tr.save();
console.log(`Đã dịch ${Object.keys(map).length}/${titles.length} tiêu đề.`);

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(DIR, 'app'), DIST, { recursive: true });
fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });
const write = (name, obj) => fs.writeFileSync(path.join(DIST, 'data', name), JSON.stringify(obj));
const updated = Date.now();
for (const { branch, hours, list } of sets) write(`${branch}-${hours}.json`, { updated, stories: list.map((s) => slimStory(s, map)) });
write('meta.json', {
  updated, hours: HOURS, sideShort: SIDE_SHORT, broad: [...BROAD],
  branches: Object.fromEntries(Object.entries(BRANCHES).map(([k, b]) => {
    const own = sources.filter((s) => branchOf(s) === k);
    return [k, { label: b.label, tag: b.tag, sides: b.sides, total: own.length, failed: own.filter((s) => status.errors[s.id]).map((s) => s.name),
      cats: Object.fromEntries(Object.entries(branchCats(k)).map(([c, v]) => [c, v.vi])) }];
  })),
});
const size = fs.readdirSync(path.join(DIST, 'data')).reduce((a, n) => a + fs.statSync(path.join(DIST, 'data', n)).size, 0);
console.log(`Xong dist/: ${sets.length} bảng tin, ${(size / 1024).toFixed(0)} KB.`);
process.exit(0);
