// Dịch tiêu đề qua Google Translate công khai (chỉ gửi tiêu đề tin), có bộ nhớ đệm trên đĩa.
import fs from 'node:fs';

export function makeTranslator({ file, lang = 'vi', log = () => {} }) {
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  let dirty = false;

  async function gtx(text) {
    const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${lang}&dt=t&q=${encodeURIComponent(text)}`;
    const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    return j[0].map((seg) => seg[0]).join('');
  }
  async function translate(texts) {
    const has = (t) => Object.hasOwn(cache, t);
    const todo = [...new Set(texts.filter((t) => t && !has(t)))];
    // gom thành từng lô ~3500 ký tự, mỗi dòng một tiêu đề
    for (let i = 0; i < todo.length;) {
      const batch = [todo[i]];
      let len = todo[i++].length + 1;
      while (i < todo.length && len + todo[i].length < 3500 && batch.length < 40) { batch.push(todo[i]); len += todo[i].length + 1; i++; }
      try {
        const out = (await gtx(batch.map((t) => t.replace(/\n/g, ' ')).join('\n'))).split('\n');
        if (out.length === batch.length) batch.forEach((t, k) => { cache[t] = out[k].trim(); });
        else for (const t of batch) cache[t] = (await gtx(t)).trim();
        dirty = true;
      } catch (e) { log('Dịch lỗi:', e.message); break; }
    }
    const map = {};
    for (const t of texts) if (t && has(t)) map[t] = cache[t];
    return map;
  }
  function save() { if (dirty) { fs.writeFileSync(file, JSON.stringify(cache)); dirty = false; } }
  // bỏ các câu không còn dùng, để bộ nhớ đệm không phình mãi
  function prune(keep) { cache = Object.fromEntries(Object.entries(cache).filter(([k]) => keep.has(k))); dirty = true; }
  return { translate, save, prune };
}
