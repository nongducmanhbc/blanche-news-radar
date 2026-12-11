// Blanche Radar (News Radar): quét RSS và Telegram công khai, gắn chủ đề, gom tin cùng sự kiện, chấm điểm làm video.
// Ba nhánh: war = chiến sự Nga–Ukraina–châu Âu, asia = Đông Á cho kênh Nhật, world = tin thế giới cho kênh Nhật hoặc Đức.
// Dùng như thư viện (server.mjs) hoặc dòng lệnh:
//   node radar.mjs refresh                 quét một lượt (cả ba nhánh)
//   node radar.mjs digest [--branch war|asia|world] [--hours 24] [--top 15] [--channel jp|de]   in bản tóm gọn cho Claude
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TOPICS, ASIA_TOPICS, WORLD_TOPICS, CATS, IMPACT, WAR_TERMS, ASIA_TERMS, WORLD_NOISE, STOP } from './topics.mjs';

export const DIR = path.dirname(fileURLToPath(import.meta.url));
export const DATA = process.env.NEWS_RADAR_DATA || path.join(DIR, 'data');
fs.mkdirSync(DATA, { recursive: true });
const ITEMS_FILE = path.join(DATA, 'items.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

// config.json là bản mặc định dùng chung; config.local.json (không đưa lên git) ghi đè bằng thiết lập riêng của từng máy
export function mergeConfig(base, local = {}) {
  const channels = { ...base.channels };
  for (const [k, v] of Object.entries(local.channels || {})) channels[k] = { ...channels[k], ...v };
  return { ...base, ...local, channels, angles: { ...base.angles, ...local.angles } };
}
function readJson(name) {
  try { return JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8').replace(/^\uFEFF/, '')); }
  catch (e) { throw new Error(`Không đọc được ${name}: ${e.message}`); }
}
// NEWS_RADAR_NO_LOCAL: bỏ qua thiết lập riêng (dùng khi dựng trang công khai)
export const config = mergeConfig(readJson('config.json'), !process.env.NEWS_RADAR_NO_LOCAL && fs.existsSync(path.join(DIR, 'config.local.json')) ? readJson('config.local.json') : {});
export const sources = readJson('sources.json').sources;

// ---------- tiện ích chữ
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
export function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}
const strip = (s) => decode(decode(s)).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/[ \t\r\f\v]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s);
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
const tagVal = (block, names) => {
  for (const n of names) {
    const m = block.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i'));
    if (m) return m[1];
  }
  return '';
};

// ---------- đọc nguồn
async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: '*/*' }, signal: AbortSignal.timeout(20000), redirect: 'follow' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}

export function parseRss(xml, src) {
  const out = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const b of blocks) {
    let title = strip(tagVal(b, ['title']));
    let link = decode(tagVal(b, ['link'])).trim();
    if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/i); if (m) link = decode(m[1]); }
    if (!link) link = decode(tagVal(b, ['guid'])).trim();
    const when = Date.parse(decode(tagVal(b, ['pubDate', 'published', 'updated', 'dc:date'])).trim()) || Date.now();
    let summary = src.gnews ? '' : strip(tagVal(b, ['description', 'summary', 'content:encoded', 'content']));
    let name = src.name;
    if (src.gnews) {
      const pub = strip(tagVal(b, ['source']));
      if (pub) { name = pub; title = title.replace(new RegExp('\\s+-\\s+' + pub.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), ''); }
      title = title.replace(/\s+\|\s+NHKニュース(?:\s+\|.*)?$/, ''); // NHK: 「… | NHKニュース | 分類」
    }
    if (!title || !/^https?:\/\//i.test(link)) continue; // chỉ nhận link web, bỏ javascript: và tương tự
    out.push({ title, url: link, t: when, summary: cut(summary, 600), name });
  }
  return out;
}

function parseTelegram(html, src) {
  const out = [];
  const parts = html.split('<div class="tgme_widget_message_wrap').slice(1);
  for (const p of parts) {
    const post = (p.match(/data-post="([^"]+)"/) || [])[1];
    const when = Date.parse((p.match(/<time datetime="([^"]+)"/) || [])[1] || '');
    const m = p.match(/<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>\s*(?:<div class="tgme_widget_message_(?:footer|reply_markup)|<\/div>)/);
    if (!post || !m) continue;
    const text = strip(m[1].replace(/<a[^>]*>(#[^<]*)<\/a>/g, ''));
    if (text.length < 25) continue;
    const first = text.split('\n').find((l) => l.replace(/[^\p{L}]/gu, '').length > 8) || text;
    out.push({ title: cut(first.replace(/^[^\p{L}\p{N}«"]+/u, ''), 160), url: 'https://t.me/' + post, t: when || Date.now(), summary: cut(text, 900), name: src.name });
  }
  return out;
}

async function fetchSource(src) {
  if (src.type === 'telegram') return parseTelegram(await get('https://t.me/s/' + src.channel), src);
  return parseRss(await get(src.url), src);
}

// ---------- gắn chủ đề
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Bí danh chữ Latinh/Kirin so theo đầu từ; chữ Hán/kana/Hangul so ở mọi vị trí (tiếng Nhật không cách từ).
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff10-\uff5a]/;
function wordRe(list, lb = '(?<![\\p{L}\\p{N}])') {
  const lat = list.filter((a) => !CJK.test(a)).map(esc), cjk = list.filter((a) => CJK.test(a)).map(esc);
  const parts = [];
  if (lat.length) parts.push(lb + '(?:' + lat.join('|') + ')');
  if (cjk.length) parts.push('(?:' + cjk.join('|') + ')');
  return new RegExp(parts.join('|') || '(?!)', 'iu');
}
export const ALL_TOPICS = { ...TOPICS, ...ASIA_TOPICS, ...WORLD_TOPICS };
const TOPIC_RE = Object.entries(ALL_TOPICS).map(([key, [cat, w, ...al]]) => ({ key, cat, w, re: wordRe(al) }));
const IMPACT_RE = wordRe(IMPACT, '(?<![\\p{L}])');
const RUUA_RE = /ukrain|russia|kremlin|moscow|kyiv|kiev|crimea|україн|росі|росси|(?<!\p{L})рф(?!\p{L})|зсу|всу|кремл|putin|zelensk|путін|путин|зеленськ/iu;
const ROUTINE_RE = /over (?:the )?(?:past|last) (?:day|24 hours|week)|overnight|in a day\b|за (?:минулу |минувшие |прошедшие )?(?:добу|сутки)|минулої доби|(?:прошедшей|минувшей) ночи|в течение (?:дня|прошедшей ночи)|загальні бойові втрати|losses of russian|daily losses|general staff (?:update|report)/i;
const PUB_SIDE = {
  'global times': 'cn_off', 'xinhua': 'cn_off', 'cgtn': 'cn_off', "people's daily": 'cn_off', 'china daily': 'cn_off',
  'taipei times': 'tw', 'focus taiwan': 'tw', 'focus taiwan - cna english news': 'tw', 'taiwan news': 'tw',
  'yonhap news agency': 'kr', 'the korea herald': 'kr', 'korea joongang daily': 'kr', 'the korea times': 'kr', 'chosun ilbo': 'kr',
  'nhk': 'jp', 'nhkニュース': 'jp', 'kyodo news': 'jp', 'kyodo news+': 'jp', 'the japan times': 'jp', 'nikkei asia': 'jp', 'the mainichi': 'jp', 'the asahi shimbun': 'jp',
  'tagesschau.de': 'de', 'tagesschau': 'de', 'der spiegel': 'de', 'zdfheute': 'de', 'faz': 'de', 'frankfurter allgemeine zeitung': 'de', 'süddeutsche zeitung': 'de', 'zeit online': 'de', 'welt': 'de', 'n-tv.de': 'de',
  'the new york times': 'us', 'the washington post': 'us', 'cnn': 'us', 'npr': 'us', 'abc news': 'us', 'cbs news': 'us', 'nbc news': 'us', 'fox news': 'us',
  'kyiv post': 'ua', 'the kyiv independent': 'ua', 'kyiv independent': 'ua', 'ukrainska pravda': 'ua', 'ukrinform': 'ua', 'unian': 'ua', 'suspilne': 'ua', 'rbc-ukraine': 'ua', 'militarnyi': 'ua', 'defense express': 'ua', 'tass': 'ru_off', 'ria novosti': 'ru_off', 'rt': 'ru_off', 'the moscow times': 'ru_indep', 'meduza': 'ru_indep', 'novaya gazeta europe': 'ru_indep' };
const MAJOR = new Set(['reuters', 'associated press', 'ap news', 'bbc', 'cnn', 'the guardian', 'the new york times', 'the washington post', 'financial times', 'politico', 'politico europe', 'bloomberg', 'bloomberg.com', 'the wall street journal', 'al jazeera', 'france 24', 'dw', 'euronews', 'the economist', 'the telegraph', 'sky news', 'nbc news', 'abc news', 'cbs news', 'the times', 'axios', 'the war zone', 'naval news', 'the defense post', 'defense news', 'breaking defense', 'business insider', 'newsweek', 'the independent', 'rfe/rl', 'radio free europe/radio liberty', 'le monde', 'der spiegel', 'yle', 'lrt', 'err news',
  'nhk', 'nhkニュース', 'kyodo news', 'kyodo news+', '共同通信', 'nikkei asia', '日本経済新聞', '読売新聞オンライン', 'yahoo!ニュース', 'tbs news dig', 'テレ朝news', 'fnnプライムオンライン',
  '産経ニュース', '朝日新聞', '毎日新聞', '時事ドットコム', '日テレnews nnn', 'the japan times', 'the diplomat', 'south china morning post', 'focus taiwan', 'taipei times',
  'yonhap news agency', 'the korea herald', 'global times', 'tagesschau.de', 'zdfheute', 'faz', 'süddeutsche zeitung', 'zeit online', 'welt', 'n-tv.de']);
const WAR_RE = wordRe(WAR_TERMS, '(?<![\\p{L}])');
const ASIA_RE = wordRe(ASIA_TERMS, '(?<![\\p{L}])');
const NOISE_RE = wordRe(WORLD_NOISE);
// mức liên quan tới từng kênh (nhánh asia, world)
const JP_RE = /japan|tokio|tokyo|takaichi|okinawa|senkaku|jsdf|日本|日米|日中|日韓|日露|自衛隊|防衛省|外務省|官房長官|邦人|在日|高市|茂木|小泉|沖縄|尖閣|円相場|円安|首相/i;
const EASTASIA_RE = /china|chinese|beijing|taiwan|korea|pyongyang|indo-pacific|asia|xi jinping|中国|台湾|韓国|北朝鮮|アジア|習近平|china|chines|südkorea|nordkorea/i;
const DE_RE = /german|germany|berlin|merz|bundeswehr|pistorius|wadephul|deutschland|deutsche|bundesregierung|bundestag|kanzler|ドイツ/i;
const EUROPE_RE = /europ|nato|brussels|brüssel|ukrain|russia|russland|kremlin|kreml|putin|baltic|poland|polen|france|frankreich|britain|london|paris|ロシア|ウクライナ|欧州|北大西洋/i;

// ---------- ba nhánh
const keySet = (...objs) => new Set(objs.flatMap((o) => Object.keys(o)));
export const BRANCHES = {
  war: {
    label: 'Chiến sự', tag: 'Ukraina · châu Âu · Nga', channels: ['jp', 'de'],
    sides: ['ua', 'intl', 'eu', 'ru_indep', 'ru_off'], off: 'Ẩn tin ngoài Nga–Ukraina', q: 'Tìm: Crimea, refinery, Novorossiysk…',
    about: 'gom tin cùng sự kiện, chấm điểm làm video, nhờ ChatGPT lên ý tưởng',
    angle: config.angles.war || '',
  },
  asia: {
    label: 'Đông Á', tag: 'Nhật · Trung · Đài · Hàn · Triều Tiên', channels: ['jp'],
    sides: ['jp', 'intl', 'tw', 'kr', 'cn_off'], off: 'Ẩn tin ngoài Đông Á', q: 'Tìm: 尖閣, Taiwan, 自衛隊, Mogami…',
    about: 'cho kênh Nhật: ưu tiên tin liên quan tới Nhật, lên ý tưởng lấy Nhật làm trung tâm',
    angle: config.angles.asia || 'Góc kể: lấy khán giả Nhật làm trung tâm (việc này ảnh hưởng gì tới Nhật, Nhật đang làm gì), chỉ dùng dữ kiện có nguồn; không bịa, không phóng đại, không miệt thị người dân nước khác.',
  },
  world: {
    label: 'Thế giới', tag: 'Tin thế giới → kênh Nhật / Đức', channels: ['jp', 'de'],
    sides: ['intl', 'eu', 'us', 'jp', 'de'], off: 'Ẩn tin vặt', q: 'Tìm: Gaza, tariff, Merz, 関税…',
    about: 'mỗi sự kiện được chấm hợp kênh Nhật hay kênh Đức; nút kênh ở trên dùng để lọc',
    angle: config.angles.world || 'Tin thế giới: mỗi sự kiện có điểm hợp kênh Nhật / Đức do Radar chấm sơ bộ. Kể theo góc của khán giả kênh đó (người Nhật quan tâm vì sao, người Đức quan tâm vì sao).',
  },
};
// phần nội bộ (không gửi ra trang web)
const BX = {
  war:   { keys: keySet(TOPICS), filter: WAR_RE, filterKeys: keySet(TOPICS), routine: null },
  asia:  { keys: keySet(TOPICS, ASIA_TOPICS), filter: ASIA_RE, filterKeys: new Set([...Object.keys(ASIA_TOPICS), 'china', 'taiwan', 'japan', 'north_korea']),
           routine: /接続水域|定例会見|記者会見の要旨|株価|為替|天気|daily briefing|regular press conference/i },
  world: { keys: keySet(TOPICS, ASIA_TOPICS, WORLD_TOPICS), filter: null, filterKeys: new Set(), noise: NOISE_RE,
           routine: /live updates|liveblog|live blog|liveticker|im liveblog|^live:|ライブ|what we know|morning briefing|newsletter|podcast|quiz|in pictures|photos of the/i },
};
export const branchOf = (x) => (x && x.branch) || 'war';
for (const b of Object.values(BRANCHES)) b.sources = sources.filter((s) => branchOf(s) === Object.keys(BRANCHES).find((k) => BRANCHES[k] === b)).length;

export function tagText(text, branch) {
  const allow = branch ? BX[branch].keys : null;
  const keys = [];
  for (const t of TOPIC_RE) if ((!allow || allow.has(t.key)) && t.re.test(text)) keys.push(t.key);
  return keys;
}

function words(title) {
  const ws = new Set();
  for (const raw of title.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (CJK.test(raw)) {
      // tiếng Nhật/Trung/Hàn: lấy các cụm chữ Hán / katakana / Hangul từ 2 chữ trở lên
      for (const m of raw.match(/[\p{sc=Han}\p{sc=Katakana}ー\p{sc=Hangul}]{2,}/gu) || []) if (!STOP.has(m)) ws.add(m.slice(0, 4));
      continue;
    }
    if (raw.length < 4 || STOP.has(raw) || /^\d+$/.test(raw)) continue;
    ws.add(/[а-яіїєґё]/.test(raw) ? raw.slice(0, 5) : raw.slice(0, 6));
  }
  return [...ws];
}

function enrich(raw, src) {
  const text = raw.title + '\n' + raw.summary;
  const branch = branchOf(src), B = BRANCHES[branch];
  const pub = (raw.name || '').toLowerCase();
  const side = (src.gnews && B.sides.includes(PUB_SIDE[pub]) && PUB_SIDE[pub]) || src.side;
  const it = {
    // nhánh chiến sự giữ mã cũ (theo link) để không mất dấu "đã thấy"; nhánh khác thêm tên nhánh vì cùng link có thể ở hai nhánh
    id: hash(branch === 'war' ? raw.url : branch + '|' + raw.url), branch,
    src: src.id, name: raw.name || src.name, side, type: src.type,
    title: raw.title, summary: raw.summary, url: raw.url, t: raw.t,
    cyr: /[а-яіїєґё]/i.test(raw.title),
    minor: !!src.gnews && !MAJOR.has((raw.name || '').toLowerCase()) && !PUB_SIDE[(raw.name || '').toLowerCase()],
    keys: tagText(text, branch),
    tkeys: tagText(raw.title, branch),
    rel: branch === 'asia' ? ASIA_RE.test(text) : branch === 'world' ? true : (src.side !== 'eu' && src.side !== 'intl' ? true : RUUA_RE.test(text)),
    routine: (BX[branch].routine || ROUTINE_RE).test(branch === 'war' ? text : raw.title),
    impact: IMPACT_RE.test(text),
    nums: /[\d０-９][\d,.\s０-９]*\s?(?:%|％|km|км|people|killed|wounded|tanks|drones|missiles|ships|billion|million|tonnes|тис|млн|млрд|дрон|ракет|осіб|людей|隻|機|発|人|億|兆|万|キロ|milliarden|millionen|tote)/i.test(text),
  };
  if (branch !== 'war') {
    // 1 = nói thẳng tới Nhật / Đức; thấp hơn = cùng khu vực, hoặc chỉ là báo của nước đó đưa tin
    it.jp = JP_RE.test(text) ? 1 : EASTASIA_RE.test(text) ? 0.6 : side === 'jp' ? 0.4 : 0;
    it.de = DE_RE.test(text) ? 1 : EUROPE_RE.test(text) ? 0.6 : side === 'de' ? 0.4 : 0;
  }
  return it;
}

// ---------- kho tin
export function loadItems() {
  try { return JSON.parse(fs.readFileSync(ITEMS_FILE, 'utf8')); } catch { return []; }
}
function saveItems(items) {
  const tmp = ITEMS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(items));
  fs.renameSync(tmp, ITEMS_FILE);
}

export const status = { running: false, last: 0, errors: {}, counts: {} };

export async function refresh(log = () => {}) {
  if (status.running) return { skipped: true };
  status.running = true;
  const t0 = Date.now();
  const byId = new Map(loadItems().map((i) => [i.id, i]));
  let added = 0;
  const queue = [...sources];
  const worker = async () => {
    while (queue.length) {
      const src = queue.shift();
      try {
        const got = await fetchSource(src);
        let n = 0;
        for (const raw of got) {
          const it = enrich(raw, src);
          const X = BX[it.branch];
          if (X.noise && X.noise.test(it.title)) continue;
          if (src.filter && !X.filter.test(it.title + ' ' + it.summary) && !it.keys.some((k) => X.filterKeys.has(k))) continue;
          const old = byId.get(it.id);
          if (old) { it.seen = old.seen; it.t = Math.min(old.t, it.t); } else { it.seen = Date.now(); added++; }
          byId.set(it.id, it); n++;
        }
        status.counts[src.id] = n; delete status.errors[src.id];
      } catch (e) {
        status.errors[src.id] = String(e.message || e).slice(0, 120);
        log(`! ${src.name}: ${status.errors[src.id]}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  const cutoff = Date.now() - config.keepDays * 864e5;
  const items = [...byId.values()].filter((i) => i.t >= cutoff).sort((a, b) => b.t - a.t);
  saveItems(items);
  added = items.filter((i) => i.seen >= t0).length;
  status.running = false;
  status.last = Date.now();
  log(`Quét xong ${sources.length} nguồn trong ${((Date.now() - t0) / 1000).toFixed(1)} giây: ${items.length} tin, ${added} tin mới.`);
  return { added, total: items.length };
}

// ---------- video đã làm (để báo trùng)
// tên thư mục video (bỏ số) → chủ đề, cho những tên mà bộ từ điển không tự nhận ra; khai trong config.local.json
const SLUG_HINTS = config.slugHints || {};
export const BROAD = new Set(['crimea', 'kyiv', 'energy', 'casualties', 'china', 'nato', 'refinery', 'peace_talks', 'zelensky', 'putin', 'trump',
  'japan', 'taiwan', 'north_korea', 'korea_south', 'jp_pm', 'jp_diet', 'us_jp', 'jp_partners', 'us_pol', 'summit', 'markets', 'de_gov', 'eu', 'germany']);
// khóa rộng: chỉ tính như một từ thường khi ghép tin (nếu không, mọi tin "Nhật + Trung" sẽ dồn thành một cụm)
const LIGHT = new Set(['japan', 'china', 'taiwan', 'korea_south', 'jp_pm', 'jp_diet', 'us_jp', 'jp_partners', 'us_pol', 'summit', 'markets', 'eu', 'germany', 'de_gov', 'nato', 'iran']);

let doneCache = null;
export function doneVideos() {
  if (doneCache && Date.now() - doneCache.t < 10 * 60e3) return doneCache.list;
  const list = [];
  for (const d of config.done || []) {
    try {
      let rows = [];
      if (d.git) {
        const out = execFileSync('git', ['-C', d.git, 'for-each-ref', '--format=%(refname:short)|%(committerdate:short)', 'refs/heads', 'refs/remotes'], { encoding: 'utf8' });
        rows = out.split('\n').filter((l) => /video\//.test(l)).map((l) => { const [r, date] = l.split('|'); return { slug: r.replace(/.*\//, ''), date }; });
      } else if (d.dir) {
        rows = fs.readdirSync(d.dir).filter((n) => /^\d{3}-/.test(n)).map((n) => ({ slug: n, date: fs.statSync(path.join(d.dir, n)).mtime.toISOString().slice(0, 10) }));
      }
      const seen = new Set();
      for (const r of rows) {
        if (seen.has(r.slug)) continue; seen.add(r.slug);
        const tail = r.slug.replace(/^\d{3}-/, '');
        const keys = new Set([...(SLUG_HINTS[tail] || []), ...tagText(tail.replace(/-/g, ' '))]); // nhánh nào lọc lại theo bộ chủ đề của nhánh đó
        if (keys.size) list.push({ channel: d.channel, label: d.label, slug: r.slug, date: r.date, keys: [...keys] });
      }
    } catch {}
  }
  doneCache = { t: Date.now(), list };
  return list;
}

// ---------- gom tin thành sự kiện và chấm điểm
export function stories({ hours = 48, channel = 'jp', branch = 'war' } = {}) {
  if (!BRANCHES[branch]) branch = 'war';
  const B = BRANCHES[branch], X = BX[branch];
  if (!B.channels.includes(channel)) channel = B.channels[0];
  const SIDE_ORDER = Object.fromEntries(B.sides.map((x, i) => [x, i]));
  const so = (x) => SIDE_ORDER[x] ?? 9;
  const now = Date.now();
  const items = loadItems().filter((i) => branchOf(i) === branch && now - i.t <= hours * 36e5).sort((a, b) => b.t - a.t);
  const clusters = [];
  for (const it of items) {
    const feats = new Map();
    for (const k of it.keys) if (ALL_TOPICS[k]) feats.set('k:' + k, ALL_TOPICS[k][0] === 'people' || LIGHT.has(k) ? 1 : 2);
    for (const w of words(it.title)) feats.set('w:' + w, 1);
    const total = [...feats.values()].reduce((a, b) => a + b, 0) || 1;
    let best = null, bestSim = 0;
    for (const c of clusters) {
      if (c.first - it.t > 36 * 36e5) continue;
      const min = c.items.length <= 3 ? 1 : 2;
      let shared = 0, sharedN = 0, sharedK = 0;
      for (const [f, w] of feats) if ((c.feats.get(f) || 0) >= min) { shared += w; sharedN++; if (f[0] === 'k' && w > 1) sharedK++; }
      const sim = shared / total;
      if (shared >= 4 && sharedN >= 2 && (sharedK >= 1 || sharedN >= 3) && sim > bestSim) { best = c; bestSim = sim; }
    }
    if (best && bestSim >= 0.42) {
      best.items.push(it); best.first = Math.min(best.first, it.t);
      for (const f of feats.keys()) best.feats.set(f, (best.feats.get(f) || 0) + 1);
    } else {
      clusters.push({ items: [it], first: it.t, latest: it.t, feats: new Map([...feats.keys()].map((f) => [f, 1])) });
    }
  }

  const done = doneVideos().map((d) => ({ ...d, keys: d.keys.filter((k) => X.keys.has(k)) })).filter((d) => d.keys.length);
  const out = clusters.map((c) => {
    const n = c.items.length;
    const keyCount = {};
    for (const it of c.items) for (const k of it.keys) if (ALL_TOPICS[k]) keyCount[k] = (keyCount[k] || 0) + 1;
    const keys = Object.entries(keyCount).filter(([, v]) => v >= Math.max(1, n * 0.3)).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const cats = [...new Set(keys.map((k) => ALL_TOPICS[k][0]))];
    const srcNames = [...new Set(c.items.map((i) => i.name))];
    const sides = [...new Set(c.items.map((i) => i.side))].sort((a, b) => so(a) - so(b));
    const inTitle = new Set(c.items.flatMap((i) => i.tkeys || []));
    const fit = keys.length ? Math.max(...keys.map((k) => CATS[ALL_TOPICS[k][0]].w * ALL_TOPICS[k][1] * (inTitle.has(k) ? 1 : 0.5))) : 0.1;
    const rel = c.items.filter((i) => i.rel !== false).length / n;
    const routine = c.items.filter((i) => i.routine).length / n;
    const impact = c.items.filter((i) => i.impact).length / n;
    const nums = c.items.some((i) => i.nums);
    const ageH = (now - c.latest) / 36e5;
    const recency = Math.exp(-ageH / 20);
    const specific = keys.filter((k) => !BROAD.has(k));
    const avg = (f) => c.items.reduce((a, i) => a + (i[f] || 0), 0) / n;
    const fitCh = branch === 'war' ? null : { jp: Math.round(avg('jp') * 100), de: Math.round(avg('de') * 100) };
    // kênh gợi ý: Đông Á luôn là kênh Nhật; thế giới thì kênh nào hợp hơn (cả hai thấp = tin chung)
    const suggest = branch === 'asia' ? 'jp' : branch === 'world' ? (Math.max(fitCh.jp, fitCh.de) < 25 ? null : fitCh.jp >= fitCh.de ? 'jp' : 'de') : null;
    const dupCh = branch === 'world' ? (suggest ? [suggest] : B.channels) : [channel];
    const dupes = done.filter((d) => dupCh.includes(d.channel) && (d.keys.some((k) => specific.includes(k)) || (d.keys.length === 1 && keys[0] === d.keys[0])))
      .map((d) => ({ slug: d.slug, date: d.date, label: d.label, channel: d.channel }));
    const recentDupe = dupes.some((d) => d.date && now - Date.parse(d.date) < 30 * 864e5);
    const srcW = srcNames.reduce((a, nm) => a + (c.items.find((i) => i.name === nm).minor ? 0.35 : 1), 0);
    const srcS = Math.min(1, Math.log2(Math.max(1, srcW)) / 2.6), fitS = Math.min(1, fit / 1.3), multi = sides.length >= 2 ? 1 : 0;
    let score;
    if (branch === 'asia') {
      // tin nói thẳng tới Nhật được cộng nhiều nhất; có cả báo Trung Quốc chính thức lẫn bên kia = có hai phía để đối chiếu
      const contrast = sides.includes('cn_off') && sides.some((x) => x !== 'cn_off' && x !== 'intl') ? 1 : 0;
      score = 0.34 * srcS + 0.22 * fitS + 0.10 * impact + 0.04 * (nums ? 1 : 0) + 0.07 * multi + 0.05 * contrast + 0.18 * (fitCh.jp / 100);
    } else if (branch === 'world') {
      score = 0.38 * srcS + 0.18 * fitS + 0.12 * impact + 0.04 * (nums ? 1 : 0) + 0.10 * multi + 0.18 * (Math.max(fitCh.jp, fitCh.de) / 100);
    } else {
      const both = sides.includes('ua') && (sides.includes('ru_off') || sides.includes('ru_indep'));
      score = 0.40 * srcS + 0.24 * fitS + 0.12 * impact + 0.05 * (nums ? 1 : 0) + 0.10 * multi + 0.09 * (both ? 1 : 0);
    }
    score *= (0.35 + 0.65 * recency) * (0.3 + 0.7 * rel) * (1 - 0.35 * routine) * (recentDupe ? 0.7 : 1);
    // tiêu đề đại diện: không phải chữ Kirin, ưu tiên theo thứ tự phía của nhánh, khớp nhiều chủ đề nhất
    const lead = [...c.items].sort((a, b) => (a.cyr - b.cyr) || (so(a.side) - so(b.side))
      || (b.keys.filter((k) => keys.includes(k)).length - a.keys.filter((k) => keys.includes(k)).length) || (a.t - b.t))[0];
    return {
      id: hash(c.items.map((i) => i.id).sort().join()), branch,
      title: lead.title, url: lead.url, leadSource: lead.name,
      score: Math.round(score * 100), count: n, sources: srcNames, sides, keys, cats, fitCh, suggest,
      impact: Math.round(impact * 100), nums, routine: routine >= 0.5, offtopic: rel < 0.5, first: c.first, latest: c.latest, dupes,
      items: c.items.sort((a, b) => (so(a.side) - so(b.side)) || (a.t - b.t))
        .map(({ id, name, side, title, url, t, summary, type }) => ({ id, name, side, title, url, t, type, summary: cut(summary || '', 400) })),
    };
  });
  return out.sort((a, b) => b.score - a.score);
}

export const SIDE_VI = { ua: 'Ukraina', eu: 'châu Âu', intl: 'quốc tế', ru_indep: 'Nga độc lập', ru_off: 'Nga chính thức',
  jp: 'Nhật', cn_off: 'Trung Quốc chính thức', tw: 'Đài Loan', kr: 'Hàn Quốc', us: 'Mỹ', de: 'Đức' };
export const SIDE_SHORT = { ua: 'UA', eu: 'EU', intl: 'QT', ru_indep: 'Nga độc lập', ru_off: 'Nga chính thức',
  jp: 'Nhật', cn_off: 'TQ chính thức', tw: 'Đài', kr: 'Hàn', us: 'Mỹ', de: 'Đức' };
// cat của từng nhánh (để trang web chỉ hiện chip chủ đề của nhánh đang xem)
export const branchCats = (branch) => {
  const ks = BX[branch]?.keys || BX.war.keys;
  return Object.fromEntries([...new Set([...ks].map((k) => ALL_TOPICS[k][0]))].map((c) => [c, CATS[c]]));
};
export const CH_VI = { jp: 'kênh Nhật', de: 'kênh Đức' };
export const keyLabel = (k) => k.replace(/_/g, ' ');

// Bản tóm gọn để đưa cho Claude hoặc ChatGPT: mỗi sự kiện vài dòng, có link.
export function digest(list, top = 15) {
  const fmt = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + 'Z';
  return list.slice(0, top).map((s, i) => {
    const head = `${i + 1}. [${s.score}] ${s.title}`;
    const fitTxt = !s.fitCh ? '' : s.branch === 'asia' ? ` · liên quan Nhật ${s.fitCh.jp}%`
      : ` · hợp kênh Nhật ${s.fitCh.jp}% / Đức ${s.fitCh.de}% → ${s.suggest ? CH_VI[s.suggest] : 'chung'}`;
    const meta = `   ${s.count} tin · ${s.sources.length} nguồn (${s.sides.map((x) => SIDE_VI[x] || x).join(', ')}) · chủ đề: ${s.keys.slice(0, 6).map(keyLabel).join(', ') || '—'}${fitTxt} · ${fmt(s.first)} → ${fmt(s.latest)}`
      + (s.dupes.length ? `\n   ⚠ giống video đã làm: ${s.dupes.map((d) => `${d.slug} (${d.date}${s.branch === 'world' ? ', ' + CH_VI[d.channel] : ''})`).join(', ')}` : '');
    const lines = s.items.slice(0, 6).map((it) => `   - ${it.name} [${SIDE_VI[it.side] || it.side}] ${fmt(it.t)}: ${it.title}\n     ${it.url}`);
    return [head, meta, ...lines].join('\n');
  }).join('\n\n');
}

// ---------- dòng lệnh
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const cmd = process.argv[2] || 'digest';
  if (cmd === 'refresh') await refresh(console.log);
  if (cmd === 'refresh' || cmd === 'digest') {
    const brs = cmd === 'refresh' && !process.argv.includes('--branch') ? Object.keys(BRANCHES) : [arg('--branch', 'war')];
    for (const branch of brs) {
      const list = stories({ hours: Number(arg('--hours', 24)), channel: arg('--channel', 'jp'), branch });
      if (cmd === 'digest') console.log(digest(list, Number(arg('--top', 15))));
      else console.log(`\n[${BRANCHES[branch].label}] ${list.length} sự kiện. Điểm cao nhất:\n` + list.slice(0, 8).map((s) => `  [${s.score}] ${s.title} (${s.sources.length} nguồn${s.suggest && branch === 'world' ? ' → ' + CH_VI[s.suggest] : ''})`).join('\n'));
    }
  }
}
