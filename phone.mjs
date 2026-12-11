// Phần dùng chung cho bản điện thoại: rút gọn sự kiện để đưa lên web, và đóng gói danh sách video đã làm.
import zlib from 'node:zlib';

// Chỉ đưa lên web: tiêu đề, link, tên báo, giờ, điểm. Không đưa đoạn tóm tắt (bản quyền của báo) và không đưa "giống video đã làm" (riêng tư).
export function slimStory(s, tr = {}, maxItems = 10) {
  const vi = (t) => (tr[t] && tr[t] !== t ? { vi: tr[t] } : {});
  return {
    branch: s.branch, title: s.title, ...vi(s.title), url: s.url, score: s.score, count: s.count, sources: s.sources.slice(0, 8), nsrc: s.sources.length,
    sides: s.sides, keys: s.keys, cats: s.cats, first: s.first, latest: s.latest,
    ...(s.fitCh ? { fit: s.fitCh, suggest: s.suggest } : {}),
    ...(s.routine ? { routine: 1 } : {}), ...(s.offtopic ? { off: 1 } : {}),
    items: s.items.slice(0, maxItems).map((i) => ({ name: i.name, side: i.side, title: i.title, ...vi(i.title), url: i.url, t: i.t })),
  };
}

// Mã chép sang điện thoại: danh sách video đã làm, nén rồi đổi sang base64url. Mã chỉ nằm trên máy và điện thoại của người dùng.
export function packDone(list) {
  const rows = list.map((d) => [d.slug, d.date || '', d.label || '', d.channel || '', d.keys]);
  return 'BR1.' + zlib.deflateRawSync(Buffer.from(JSON.stringify(rows)), { level: 9 }).toString('base64url');
}
export function unpackDone(code) {
  return JSON.parse(zlib.inflateRawSync(Buffer.from(code.replace(/^BR1\./, ''), 'base64url')).toString('utf8'));
}
