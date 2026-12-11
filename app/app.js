'use strict';
// Bản điện thoại của Blanche Radar. Dữ liệu do build-app.mjs dựng sẵn trong data/; tin đã lưu và cài đặt chỉ nằm trên điện thoại.
const REPO = 'https://github.com/nongducmanhbc/blanche-news-radar';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('bnr-' + k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem('bnr-' + k, JSON.stringify(v)); } catch { toast('Không lưu được trên điện thoại này.'); } };

const S = Object.assign({ branch: 'war', hours: 48, vi: true, hideRoutine: true, multi: false, cats: [], sides: [], channel: 'all' }, read('set', {}));
let saved = read('saved', []);   // các sự kiện đã lưu, giữ nguyên nội dung lúc lưu
let done = read('done', []);     // video đã làm, dán từ bản máy tính: [tên, ngày, nhãn kênh, mã kênh, [chủ đề]]
let META = null, LIST = [], UPDATED = 0, tab = 'news', q = '', failed = '';
const open = new Set();
const NAMES = { war: 'Chiến sự', asia: 'Đông Á', world: 'Thế giới', saved: 'Đã lưu' };
const ICON = {
  war: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  asia: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.5"/>',
  world: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>',
  saved: '<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1L6.4 20l1.2-6.2L3 9.5l6.3-.8z"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>',
};
const svg = (k, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

function toast(m) {
  const t = $('#toast');
  t.textContent = m; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2800);
}
function ago(t) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 60) return m + ' phút trước';
  const h = Math.round(m / 60);
  return h < 48 ? h + ' giờ trước' : Math.round(h / 24) + ' ngày trước';
}
const hhmm = (t) => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
// bỏ dấu để gõ "nha may" cũng tìm ra "nhà máy"
const flat = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const T = (x) => (S.vi && x.vi) || x.title;
const web = (u) => (/^https?:\/\//i.test(u) ? u : '#');
const hourTxt = (h) => (h < 72 ? h + ' giờ' : h / 24 + ' ngày');

// ---------- tải dữ liệu
let loading = 0;
async function load() {
  const my = ++loading;
  $('#reload').classList.add('busy');
  try {
    const get = async (n) => { const r = await fetch('data/' + n); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
    const [meta, d] = await Promise.all([get('meta.json'), get(`${S.branch}-${S.hours}.json`)]);
    if (my !== loading) return;
    META = meta; UPDATED = d.updated; failed = '';
    LIST = d.stories.map(withDone).sort((a, b) => b.score - a.score);
  } catch {
    if (my !== loading) return;
    failed = navigator.onLine === false ? 'Điện thoại đang mất mạng.' : 'Chưa tải được tin. Hãy thử lại sau ít phút.';
    if (LIST.length) toast(failed);
  }
  $('#reload').classList.remove('busy');
  render();
}

// cùng cách báo "giống video đã làm" như hàm stories trong radar.mjs
function withDone(s) {
  if (!done.length) return s;
  const broad = new Set(META.broad), specific = s.keys.filter((k) => !broad.has(k));
  const same = done.filter(([, , , ch, keys]) => (!s.suggest || ch === s.suggest)
    && (keys.some((k) => specific.includes(k)) || (keys.length === 1 && s.keys[0] === keys[0])));
  const recent = same.some(([, date]) => date && Date.now() - Date.parse(date) < 30 * 864e5);
  return { ...s, dupes: same.map(([slug, date, label]) => `${slug} (${label}, ${date})`), score: recent ? Math.round(s.score * 0.7) : s.score };
}

// ---------- lọc
function match(s, skipCat) {
  if (S.hideRoutine && s.routine) return false;
  if (S.multi && s.nsrc < 2) return false;
  if (S.branch === 'world' && S.channel !== 'all' && !(s.suggest === S.channel || s.fit?.[S.channel] >= 50)) return false;
  if (S.sides.length && !S.sides.some((x) => s.sides.includes(x))) return false;
  if (!skipCat && S.cats.length && !S.cats.some((x) => s.cats.includes(x))) return false;
  return true;
}
const hit = (s) => !q || flat([s.title, s.vi || '', ...s.items.flatMap((i) => [i.title, i.vi || '', i.name]), ...s.keys].join(' ')).includes(flat(q));
const savedAt = (s) => saved.findIndex((x) => x.url === s.url);

// ---------- vẽ
function fitBadge(s) {
  if (!s.fit) return '';
  if (s.branch === 'asia') return s.fit.jp >= 60 ? `<span class="b fjp">Liên quan Nhật ${s.fit.jp}%</span>` : '';
  return s.suggest ? `<span class="b f${s.suggest === 'jp' ? 'jp' : 'de'}">→ ${s.suggest === 'jp' ? 'Kênh Nhật' : 'Kênh Đức'} ${s.fit[s.suggest]}%</span>` : '';
}
function card(s) {
  const level = s.score >= 55 ? 'hot' : s.score >= 40 ? 'warm' : '';
  const on = savedAt(s) >= 0, op = open.has(s.url), sh = META?.sideShort || {}, cats = META?.branches?.[s.branch]?.cats || {};
  const items = !op ? '' : `<div class="items">${s.items.map((i) => `<a class="it" href="${esc(web(i.url))}" target="_blank" rel="noopener noreferrer">
      <div class="src ${esc(i.side)}"><span>${esc(i.name)} · ${hhmm(i.t)}</span></div><div class="t">${esc(T(i))}</div>
      ${S.vi && i.vi ? `<span class="orig">${esc(i.title)}</span>` : ''}</a>`).join('')}
      ${s.count > s.items.length ? `<div class="rest">và ${s.count - s.items.length} tin nữa</div>` : ''}</div>`;
  return `<article class="card ${on ? 'saved' : ''}" data-u="${esc(s.url)}">
    <button class="head" data-act="open" aria-expanded="${op}"><span class="score ${level}">${s.score}</span><span class="body">
      <span class="title">${esc(T(s))}</span>
      ${S.vi && s.vi ? `<span class="orig">${esc(s.title)}</span>` : ''}
      <span class="meta">${Date.now() - s.first < 90 * 6e4 ? '<span class="b new">MỚI</span>' : ''}<span class="when">${s.nsrc} nguồn · ${ago(s.latest)}</span>
        ${s.sides.map((x) => `<span class="b side ${esc(x)}">${esc(sh[x] || x)}</span>`).join('')}${fitBadge(s)}${s.cats.slice(0, 3).map((c) => `<span class="b">${esc(cats[c] || c)}</span>`).join('')}</span>
      ${s.dupes?.length ? `<span class="warn">⚠ Giống video đã làm: ${esc(s.dupes.slice(0, 3).join(', '))}</span>` : ''}
    </span></button>${items}
    <div class="acts"><button data-act="open">${op ? 'Thu gọn' : `Xem ${s.count} tin`}</button>
      <button data-act="save" class="${on ? 'on' : ''}" aria-pressed="${on}">${svg('saved', 'star')}${on ? 'Đã lưu' : 'Lưu'}</button>
      <button data-act="share">${svg('share')}Gửi cho AI</button></div>
  </article>`;
}

function render() {
  const B = META?.branches?.[S.branch], news = tab === 'news';
  $('#nav').innerHTML = '<div>' + Object.entries(NAMES).map(([k, l]) =>
    `<button data-nav="${k}" class="${(news ? S.branch : tab) === k ? 'on' : ''}">${svg(k)}${l}${k === 'saved' && saved.length ? `<em>${saved.length}</em>` : ''}</button>`).join('') + '</div>';
  $('#name').textContent = NAMES[news ? S.branch : 'saved'];
  $('#sub').textContent = !news ? `${saved.length} sự kiện, lưu trên điện thoại này`
    : UPDATED ? `Quét ${ago(UPDATED)}${B ? ` · ${B.total - B.failed.length}/${B.total} nguồn` : ''}` : failed || 'đang tải…';
  $('#sub').classList.toggle('old', news && UPDATED > 0 && Date.now() - UPDATED > 3 * 36e5);
  for (const id of ['hours', 'cats', 'reload', 'filter']) $('#' + id).hidden = !news;
  $('#fdot').hidden = !(S.sides.length || S.multi || !S.hideRoutine || (S.branch === 'world' && S.channel !== 'all'));
  $('#find').classList.toggle('on', !!q);

  if (!news) {
    const list = saved.filter(hit);
    $('#list').innerHTML = (saved.length ? `<div class="row"><button class="btn pri" data-act="shareAll">Gửi ${saved.length} tin cho AI</button><button class="btn" data-act="clear">Bỏ hết</button></div>` : '')
      + (list.map(card).join('') || `<div class="empty">${saved.length ? 'Không có tin nào khớp.' : 'Chưa lưu tin nào. Bấm ☆ Lưu ở vài tin hay, rồi vào đây gửi cả nhóm cho Claude hoặc ChatGPT.'}</div>`);
    return;
  }
  $('#hours').innerHTML = (META?.hours || [12, 24, 48, 72, 168]).map((h) => `<button class="chip ${S.hours === h ? 'on' : ''}" data-h="${h}">${hourTxt(h)}</button>`).join('');
  const n = {};
  for (const s of LIST) if (match(s, true) && hit(s)) for (const c of s.cats) n[c] = (n[c] || 0) + 1;
  $('#cats').innerHTML = !B ? '' : Object.entries(B.cats).filter(([c]) => n[c] || S.cats.includes(c)).sort((a, b) => (n[b[0]] || 0) - (n[a[0]] || 0))
    .map(([c, v]) => `<button class="chip ${S.cats.includes(c) ? 'on' : ''}" data-c="${esc(c)}">${esc(v)}<span>${n[c] || 0}</span></button>`).join('');
  const list = LIST.filter((s) => match(s) && hit(s));
  $('#list').innerHTML = list.map(card).join('') || (LIST.length
    ? '<div class="empty">Không có tin nào khớp bộ lọc.<br><button class="btn" data-act="reset">Bỏ bộ lọc</button></div>'
    : `<div class="empty">${failed ? `${esc(failed)}<br><button class="btn" data-act="retry">Thử lại</button>` : 'Đang tải tin…'}</div>`);
}

function sheet() {
  const B = META?.branches?.[S.branch], sh = META?.sideShort || {};
  const tog = (k, l) => `<label class="tog"><span>${l}</span><input type="checkbox" data-t="${k}" ${S[k] ? 'checked' : ''}></label>`;
  const pick = (attr, list, on) => `<div class="wrap">${list.map(([k, l]) => `<button class="chip ${on(k) ? 'on' : ''}" data-${attr}="${esc(k)}">${esc(l)}</button>`).join('')}</div>`;
  $('#sheet').innerHTML = `
    ${S.branch === 'world' ? '<h2>Hợp kênh</h2>' + pick('ch', [['all', 'Tất cả'], ['jp', 'Kênh Nhật'], ['de', 'Kênh Đức']], (k) => S.channel === k) : ''}
    ${B ? '<h2>Có nguồn từ phía</h2>' + pick('s', B.sides.map((k) => [k, sh[k] || k]), (k) => S.sides.includes(k)) : ''}
    <h2>Hiển thị</h2>${tog('vi', 'Dịch tiêu đề sang tiếng Việt')}${tog('hideRoutine', 'Ẩn tin thường nhật')}${tog('multi', 'Chỉ sự kiện từ 2 nguồn trở lên')}
    <h2>Báo "giống video đã làm"</h2>
    <p>${done.length ? `Đang có ${done.length} video.` : 'Trên bản máy tính, bấm "Điện thoại" → "Chép mã", gửi mã sang điện thoại rồi dán vào đây.'} Danh sách chỉ nằm trên điện thoại này.</p>
    <textarea id="code" placeholder="Dán mã bắt đầu bằng BR1." autocapitalize="off" spellcheck="false" aria-label="Mã video đã làm"></textarea>
    <div class="row"><button class="btn" data-act="import">Nhập mã</button>${done.length ? '<button class="btn" data-act="forget">Xóa danh sách</button>' : ''}</div>
    ${B?.failed.length ? `<h2>Nguồn đang lỗi</h2><p>${esc(B.failed.join(', '))}</p>` : ''}
    <h2>Giới thiệu</h2><p>Điểm do máy chấm để lọc nhanh, không phải xác nhận tin đúng. Tin thuộc về các báo, bấm vào tin để đọc bài gốc. <a href="${REPO}" target="_blank" rel="noopener">Mã nguồn mở trên GitHub</a></p>
    <button class="btn pri" data-act="close">Xong</button>`;
}
function showSheet(on) {
  if (on) sheet();
  $('#sheet').hidden = $('#shade').hidden = !on;
  document.body.classList.toggle('lock', on);
}

// ---------- việc làm
const keep = () => write('set', S);
const flip = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function shareText(list) {
  const body = list.map((s, i) => [`${i + 1}. ${s.vi ? `${s.vi} (${s.title})` : s.title}`,
    ...s.items.slice(0, list.length > 3 ? 3 : 6).map((x) => `- ${x.name}, ${hhmm(x.t)}: ${x.title}\n  ${x.url}`)].join('\n')).join('\n\n');
  return `Lên ý tưởng video YouTube từ ${list.length > 1 ? 'các sự kiện' : 'sự kiện'} sau. Tin do Blanche Radar gom, chưa kiểm chứng: hãy đọc bài gốc, kiểm lại dữ kiện và ghi rõ số liệu của ai.\n\n${body}`;
}
async function share(list) {
  const text = shareText(list);
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Đã chép, dán vào Claude hoặc ChatGPT.'); } catch { toast('Không chép được.'); }
}
// mã "BR1." từ bản máy tính (hàm packDone trong phone.mjs)
async function importCode(code) {
  try {
    const raw = atob(code.replace(/\s+/g, '').replace(/^BR1\./, '').replace(/-/g, '+').replace(/_/g, '/'));
    const stream = new Blob([Uint8Array.from(raw, (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const rows = JSON.parse(await new Response(stream).text());
    if (!Array.isArray(rows) || !rows.length || !rows.every((r) => Array.isArray(r) && typeof r[0] === 'string' && Array.isArray(r[4]))) throw new Error();
    done = rows; write('done', done);
    await load();
    toast(`Đã nhập ${done.length} video.`);
    return true;
  } catch { toast('Mã không đúng, hãy chép lại từ bản máy tính.'); return false; }
}
function go(nav) {
  if (nav === 'saved') tab = 'saved';
  else {
    tab = 'news';
    if (nav !== S.branch) { Object.assign(S, { branch: nav, cats: [], sides: [] }); keep(); LIST = []; UPDATED = 0; load(); }
  }
  render();
  scrollTo(0, 0);
}

document.addEventListener('click', async (e) => {
  if (e.target.id === 'shade') return showSheet(false);
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset, u = b.closest('.card')?.dataset.u;
  const s = u && (tab === 'saved' ? saved : LIST).find((x) => x.url === u);
  if (d.nav) return go(d.nav);
  if (d.h) { S.hours = Number(d.h); keep(); render(); scrollTo(0, 0); return load(); }
  if (d.c) { S.cats = flip(S.cats, d.c); keep(); return render(); }
  if (d.s) { S.sides = flip(S.sides, d.s); keep(); sheet(); return render(); }
  if (d.ch) { S.channel = d.ch; keep(); sheet(); return render(); }
  if (b.id === 'reload') return load();
  if (b.id === 'filter') return showSheet(true);
  if (b.id === 'find') {
    const f = $('#findBox');
    f.hidden = !f.hidden;
    if (f.hidden) { q = $('#q').value = ''; render(); } else $('#q').focus();
    return;
  }
  switch (d.act) {
    case 'open': open.has(u) ? open.delete(u) : open.add(u); return render();
    case 'save': { const i = savedAt(s); if (i >= 0) saved.splice(i, 1); else saved.unshift({ ...s, branch: S.branch }); write('saved', saved); return render(); }
    case 'share': return share([s]);
    case 'shareAll': return share(saved);
    case 'clear': if (confirm(`Bỏ ${saved.length} tin đã lưu?`)) { saved = []; write('saved', saved); render(); } return;
    case 'reset': Object.assign(S, { cats: [], sides: [], multi: false, hideRoutine: true, channel: 'all' }); q = $('#q').value = ''; keep(); return render();
    case 'retry': return load();
    case 'import': if (await importCode($('#code').value)) sheet(); return;
    case 'forget': done = []; write('done', done); await load(); return sheet();
    case 'close': return showSheet(false);
  }
});
document.addEventListener('change', (e) => { const k = e.target.dataset.t; if (k) { S[k] = e.target.checked; keep(); render(); } });
$('#q').addEventListener('input', (e) => { q = e.target.value.trim(); render(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') showSheet(false); });
// quay lại app sau hơn 10 phút thì tự lấy tin mới
let left = Date.now();
document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (Date.now() - left > 10 * 6e4) load(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
load();
