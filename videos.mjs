// Chỉ mục video đã làm / đang làm của các kênh, để đối chiếu một ý tưởng hay một tin với video cũ.
// Khai trong mục "done" của config.local.json. Mỗi kênh có thể dùng:
//   "git": repo có mỗi video một nhánh video/<mã> (đọc từ worktree nếu nhánh đang mở, không thì đọc trong git);
//   "dir": thư mục chứa các thư mục <mã>, ví dụ 001-ten-video.
// Có youtube.txt = đã làm xong; chưa có = đang làm.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { config, tagText } from './radar.mjs';

const FILES = ['brief.md', 'youtube.txt', 'head_vi.md'];
const STOPW = new Set(('video kenh ngay nguoi ukraina nhat youtube trong nhung ngoai khong phong cach dang chua tieng ban doi thu link '
  + 'phan noi dung goc nguon tham theo phia nhan cach cung dung tinh moi tuan thang tieu muon them chuyen chinh truoc nhung that ngam nhau '
  + 'with from that this what will have about their there after russia russian ukraine ukrainian kyiv moscow putin zelensky trump update news war '
  + 'stand nach durch gegen warum russland ukraine ukrainische deutschland ' + (config.stopWords || []).join(' ')).split(/\s+/));

const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const stripUrls = (s) => s.replace(/https?:\/\/\S+/g, ' ').replace(/`[^`]*`/g, ' ');

// từ đặc trưng: tên riêng viết hoa (Latin) và từ Kirin, cắt gốc 6 ký tự
function names(text) {
  const out = new Set();
  for (const m of stripUrls(text).matchAll(/(?<![\p{L}\p{N}])(\p{Lu}[\p{L}'’-]{3,})/gu)) {
    // chỉ lấy từ Latin không dấu hoặc Kirin: bỏ chữ Việt viết hoa đầu câu ("Tổng", "Quốc"…)
    const w = m[1].toLowerCase().replace(/['’-]/g, '');
    if (w.length < 4 || STOPW.has(w) || /[^a-zа-яіїєґё]/.test(w)) continue;
    out.add(/[а-яіїєґё]/.test(w) ? w.slice(0, 5) : w.slice(0, 6));
  }
  return out;
}
// chủ đề quá rộng: không đủ để nói "đã làm tin này"
const BROAD = new Set(['crimea', 'kyiv', 'energy', 'casualties', 'china', 'nato', 'refinery', 'peace_talks', 'zelensky', 'putin', 'trump', 'dnipro_city', 'drone', 'fpv', 'missile', 'usa', 'europe', 'germany']);
function profile(head, body) {
  const f = new Map();
  const add = (k, w) => f.set(k, Math.max(f.get(k) || 0, w));
  const keys = [...new Set([...tagText(head), ...tagText(body)])];
  // tên riêng trùng với một chủ đề đã bắt (patriot / patrio) thì không tính hai lần
  const dup = (w) => keys.some((k) => k.startsWith(w) || w.startsWith(k.slice(0, 6)));
  for (const k of tagText(body)) add('k:' + k, 1);
  for (const w of names(body)) if (!dup(w)) add('n:' + w, 1);
  for (const k of tagText(head)) add('k:' + k, 2);
  for (const w of names(head)) if (!dup(w)) add('n:' + w, 2);
  return f;
}
function titleOf(files, slug) {
  const yt = files['youtube.txt'];
  if (yt) {
    const m = yt.match(/【(?:タイトル|Titel|Title)】\s*\n([^\n]+)/);
    if (m) return m[1].trim();
  }
  const h = (files['brief.md'] || '').match(/^#\s+(.+)/m);
  return h ? h[1].replace(/^Video\s+\d+\s*[:：]\s*/i, '').trim() : slug;
}

function readGit(repo) {
  const wts = new Map();
  try {
    let cur = null;
    for (const l of execFileSync('git', ['-C', repo, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' }).split('\n')) {
      if (l.startsWith('worktree ')) cur = l.slice(9).trim();
      else if (l.startsWith('branch ')) wts.set(l.slice(7).trim().replace('refs/heads/', ''), cur);
    }
  } catch {}
  const refs = execFileSync('git', ['-C', repo, 'for-each-ref', '--format=%(refname:short)|%(committerdate:short)', 'refs/heads', 'refs/remotes'], { encoding: 'utf8' })
    .split('\n').filter((l) => /(^|\/)video\//.test(l)).map((l) => { const [r, date] = l.split('|'); return { ref: r, slug: r.replace(/.*\//, ''), date }; });
  const seen = new Map();
  for (const r of refs) if (!seen.has(r.slug) || !r.ref.startsWith('origin/')) seen.set(r.slug, r);
  const rows = [...seen.values()];
  // đọc nhánh không mở bằng một lệnh git cat-file --batch
  const want = [];
  for (const r of rows) {
    const wt = wts.get('video/' + r.slug);
    r.files = {};
    if (wt) for (const f of FILES) { const p = path.join(wt, 'videos', r.slug, f); if (fs.existsSync(p)) r.files[f] = fs.readFileSync(p, 'utf8'); }
    else for (const f of FILES) want.push([r, f]);
    r.wip = !!wt;
  }
  if (want.length) {
    const res = spawnSync('git', ['-C', repo, 'cat-file', '--batch'], { input: want.map(([r, f]) => `${r.ref}:videos/${r.slug}/${f}`).join('\n') + '\n', maxBuffer: 256e6 });
    const buf = res.stdout; let pos = 0;
    for (const [r, f] of want) {
      const nl = buf.indexOf(10, pos); if (nl < 0) break;
      const head = buf.toString('utf8', pos, nl).split(' ');
      pos = nl + 1;
      if (head[1] === 'missing' || head.length < 3) continue;
      const size = Number(head[2]);
      r.files[f] = buf.toString('utf8', pos, pos + size);
      pos += size + 1;
    }
  }
  return rows;
}
function readDir(dir) {
  return fs.readdirSync(dir).filter((n) => /^\d{3}-/.test(n) && fs.statSync(path.join(dir, n)).isDirectory()).map((n) => {
    const files = {};
    for (const f of FILES) { const p = path.join(dir, n, f); if (fs.existsSync(p)) files[f] = fs.readFileSync(p, 'utf8'); }
    return { slug: n, date: fs.statSync(path.join(dir, n)).mtime.toISOString().slice(0, 10), files };
  });
}

let cache = null;
export function videoIndex() {
  if (cache && Date.now() - cache.t < 5 * 60e3) return cache.list;
  const list = [];
  for (const d of config.done || []) {
    let rows = [];
    try { rows = d.git ? readGit(d.git) : readDir(d.dir); } catch { continue; }
    for (const r of rows) {
      const f = r.files;
      const done = !!f['youtube.txt'];
      const title = titleOf(f, r.slug);
      const briefHead = ((f['brief.md'] || '').match(/^#\s+(.+)/m) || [])[1] || '';
      const head = `${r.slug.replace(/^\d{3}-/, '').replace(/-/g, ' ')} ${briefHead} ${done ? title : ''}`;
      const body = `${head}\n${(f['brief.md'] || '').slice(0, 6000)}\n${(f['head_vi.md'] || '').slice(0, 3000)}`;
      list.push({ channel: d.channel, label: d.label, slug: r.slug, num: r.slug.slice(0, 3), date: r.date, status: done ? 'done' : 'wip', title, feats: profile(head, body) });
    }
  }
  // độ hiếm của từng đặc trưng (đặc trưng có ở nhiều video thì ít giá trị)
  const df = new Map();
  for (const v of list) for (const k of v.feats.keys()) df.set(k, (df.get(k) || 0) + 1);
  cache = { t: Date.now(), list, df, n: list.length };
  return list;
}

// đối chiếu một đoạn chữ (tiêu đề + nội dung) với các video; trả về video giống nhất của mỗi kênh
export function matchVideos(head, body, { min = 4 } = {}) {
  const list = videoIndex();
  const { df, n } = cache;
  const q = profile(head, stripUrls(body));
  const out = [];
  for (const v of list) {
    let s = 0; const hits = [], core = [];
    for (const [k, w] of q) {
      const vw = v.feats.get(k); if (!vw) continue;
      const idf = Math.log((n + 1) / (df.get(k) || 1));
      s += idf * w * vw; hits.push(k.slice(2));
      // cùng nằm ở tiêu đề ý tưởng và ở tên/tiêu đề video, lại không phải chủ đề rộng
      if (w === 2 && vw === 2 && !BROAD.has(k.slice(2))) core.push(k.slice(2));
    }
    const level = core.length && s >= min ? 'same' : s >= min * 3 && hits.some((h) => v.feats.get('k:' + h) === 2 || v.feats.get('n:' + h) === 2) ? 'near' : null;
    if (level) out.push({ channel: v.channel, label: v.label, slug: v.slug, num: v.num, status: v.status, title: v.title, date: v.date, score: +s.toFixed(1), level, core, hits });
  }
  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'same' ? -1 : 1) || b.score - a.score);
}

// tách file ý tưởng thành từng mục "## N. …"
export function ideaSections(md) {
  const secs = [];
  for (const part of md.replace(/<!--[\s\S]*?-->/g, '').split(/^(?=##\s+\d+\.)/m)) {
    const m = part.match(/^##\s+(\d+)\.\s*(.+)/);
    if (m) secs.push({ n: Number(m[1]), title: m[2].trim(), body: part });
  }
  return secs;
}
