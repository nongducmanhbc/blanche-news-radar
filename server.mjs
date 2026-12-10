// Blanche Radar (News Radar): server trang web. Chạy: node server.mjs  rồi mở http://127.0.0.1:4710
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DIR, DATA, config, sources, refresh, stories, digest, status, doneVideos, SIDE_VI, SIDE_SHORT, BRANCHES, ALL_TOPICS, branchCats, branchOf } from './radar.mjs';
import { matchVideos, ideaSections, videoIndex } from './videos.mjs';
import { openUri, openBrowser, revealFile } from './platform.mjs';

const PORT = Number(process.env.NEWS_RADAR_PORT || config.port || 4710);
const HOST = '127.0.0.1';
const OWN_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const IDEAS = path.join(DATA, 'ideas');
const HANDOFF = path.join(DATA, 'handoff');
fs.mkdirSync(IDEAS, { recursive: true });
fs.mkdirSync(HANDOFF, { recursive: true });
const localStamp = () => { const d = new Date(), pad = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}-${pad(d.getMinutes())}`; };
// --open: mở trang trong trình duyệt khi server sẵn sàng; --log: ghi nhật ký ra data/server.log (dùng khi chạy ẩn)
const OPEN = process.argv.includes('--open');
const LOG_FILE = process.argv.includes('--log') ? path.join(DATA, 'server.log') : null;
const writeLog = (line) => { if (LOG_FILE) try { fs.appendFileSync(LOG_FILE, line + '\n'); } catch {} };
const log = (...a) => { const line = [new Date().toLocaleTimeString('vi-VN'), ...a].join(' '); console.log(line); writeLog(line); };
process.on('uncaughtExceptionMonitor', (e) => writeLog(e.stack || String(e)));

// ---------- dịch tiêu đề (Google Translate công khai, chỉ gửi tiêu đề tin), có bộ nhớ đệm
const TR_FILE = path.join(DATA, `tr-${config.translateTo || 'vi'}.json`);
let trCache = {};
try { trCache = JSON.parse(fs.readFileSync(TR_FILE, 'utf8')); } catch {}
let trDirty = false;
setInterval(() => { if (trDirty) { fs.writeFileSync(TR_FILE, JSON.stringify(trCache)); trDirty = false; } }, 5000).unref();

async function gtx(text) {
  const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${config.translateTo || 'vi'}&dt=t&q=${encodeURIComponent(text)}`;
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  return j[0].map((seg) => seg[0]).join('');
}
async function translate(texts) {
  const todo = [...new Set(texts.filter((t) => t && !(t in trCache)))];
  // gom thành từng lô ~3500 ký tự, mỗi dòng một tiêu đề
  for (let i = 0; i < todo.length;) {
    const batch = [];
    let len = 0;
    while (i < todo.length && len + todo[i].length < 3500 && batch.length < 40) { batch.push(todo[i]); len += todo[i].length + 1; i++; }
    try {
      const out = (await gtx(batch.map((t) => t.replace(/\n/g, ' ')).join('\n'))).split('\n');
      if (out.length === batch.length) batch.forEach((t, k) => { trCache[t] = out[k].trim(); });
      else for (const t of batch) trCache[t] = (await gtx(t)).trim();
      trDirty = true;
    } catch (e) { log('Dịch lỗi:', e.message); break; }
  }
  const map = {};
  for (const t of texts) if (t in trCache) map[t] = trCache[t];
  return map;
}

// ---------- ý tưởng video qua ChatGPT (codex CLI, dùng gói ChatGPT của bạn, không tốn token Claude)
const jobs = new Map();

const doneList = (channel) => doneVideos().filter((d) => d.channel === channel).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 25)
  .map((d) => `${d.slug} (${d.date})`).join(', ');
const webLine = (web) => web ? 'Bạn được phép tìm web để kiểm và bổ sung, ghi link cho mọi dữ kiện mới.' : 'Chỉ dùng thông tin trong danh sách này; điều gì chưa có thì ghi vào mục "cần kiểm".';
// quy tắc và mục thêm cho từng nhánh, khai trong config.local.json (ideaRules, ideaFields)
const extra = (kind, branch) => (config[kind]?.[branch] || []).map((l) => `- ${l}\n`).join('');
const TAIL = 'Cuối cùng một dòng: nên làm ý tưởng nào trước và vì sao. Trả lời bằng tiếng Việt, định dạng markdown, không lời mở đầu.';

function ideaPrompt(list, channel, web, branch = 'war') {
  const ch = config.channels[channel] || config.channels.jp;
  if (branch === 'asia') return `Bạn là biên tập viên của ${ch.label}: kênh YouTube ${ch.lang}, khán giả là người Nhật. Nhánh tin này là Đông Á: Nhật Bản, Trung Quốc, Đài Loan, Hàn Quốc, Triều Tiên.
Góc kể (bắt buộc):
- Nhật Bản là trung tâm. Mỗi ý tưởng phải trả lời được: việc này liên quan, ảnh hưởng thế nào tới Nhật, và Nhật đang làm gì.
${extra('ideaRules', 'asia')}- Chỉ dùng dữ kiện có nguồn. Không bịa, không phóng đại, không hạ thấp hay miệt thị người dân nước khác; phê phán chính sách của chính phủ nước khác thì được nếu dựa trên dữ kiện.
- Khi các bên đưa số hoặc lập trường khác nhau, ghi rõ của ai (theo Bộ Quốc phòng Nhật, theo Bộ Ngoại giao Trung Quốc…).
- Ưu tiên chuyện có hình và có số: tàu, máy bay, tên lửa, bản đồ đảo, số lần, số ngày.

Dưới đây là các sự kiện vừa gom từ báo Nhật, Đài Loan, Hàn Quốc, quốc tế và báo chính thức của Trung Quốc (đã chấm điểm sơ bộ; "liên quan Nhật" là mức tin nhắc tới Nhật).
${webLine(web)}

Video kênh đã làm (tránh trùng, trừ khi có diễn biến mới đủ lớn, khi đó nói rõ điểm mới): ${doneList(channel) || 'chưa rõ'}.

Hãy đề xuất 5 ý tưởng video 12–20 phút có khả năng lên view nhất với khán giả Nhật, xếp từ mạnh nhất. Với mỗi ý tưởng, viết:
## <số>. <tên ngắn tiếng Việt>
- **Tiêu đề ${ch.lang}:** 2 phương án, kèm nghĩa tiếng Việt
- **Móc 15 giây đầu:** một câu
- **Liên quan tới Nhật thế nào:** 1–2 câu
${extra('ideaFields', 'asia')}- **Mạch chính:** 4–6 ý
- **Dữ kiện đã có:** mỗi dòng một dữ kiện + nguồn + link
- **Phía bên kia nói gì:** (Trung Quốc, Triều Tiên… nếu có)
- **Cần kiểm thêm:**
- **Hình dùng được:** ảnh/bản đồ/thẻ dẫn chứng nào
- **Vì sao hợp kênh / rủi ro:** (trùng video cũ, tin chưa xác nhận…)

${TAIL}

=== SỰ KIỆN ===
${digest(list, list.length)}
`;
  if (branch === 'world') {
    const jp = config.channels.jp, de = config.channels.de;
    return `Bạn là biên tập viên chung của hai kênh YouTube:
- ${jp.label}: ${jp.lang}, khán giả ${jp.audience || 'người Nhật'}. Hợp với tin ảnh hưởng tới Nhật và châu Á, an ninh, công nghệ, kinh tế Nhật.
- ${de.label}: ${de.lang}, khán giả ${de.audience || 'người Đức'}. Hợp với tin về Đức, châu Âu, NATO, Nga, quan hệ Mỹ – châu Âu.
Nhánh tin này là tin thế giới. Mỗi sự kiện có điểm "hợp kênh Nhật / Đức" do Radar chấm sơ bộ, chỉ để tham khảo.
Không bịa dữ kiện. Khi các bên đưa số khác nhau, ghi rõ số của ai.

${webLine(web)}

Video đã làm, tránh trùng (trừ khi có diễn biến mới đủ lớn):
- ${jp.label}: ${doneList('jp') || 'chưa rõ'}
- ${de.label}: ${doneList('de') || 'chưa rõ'}

Hãy đề xuất 5 ý tưởng video 12–20 phút có khả năng lên view nhất, ưu tiên cho ${ch.label} (kênh đang chọn); ý tưởng nào hợp kênh kia hơn thì vẫn được, nhưng ghi rõ. Xếp từ mạnh nhất. Với mỗi ý tưởng, viết:
## <số>. <tên ngắn tiếng Việt>
- **Kênh:** Nhật hoặc Đức, kèm lý do một câu
- **Tiêu đề (ngôn ngữ của kênh đó):** 2 phương án, kèm nghĩa tiếng Việt
- **Móc 15 giây đầu:** một câu
- **Vì sao khán giả kênh đó quan tâm:** 1–2 câu
- **Mạch chính:** 4–6 ý
- **Dữ kiện đã có:** mỗi dòng một dữ kiện + nguồn + link
- **Các bên nói gì:**
- **Cần kiểm thêm:**
- **Hình dùng được:**
- **Vì sao hợp kênh / rủi ro:**

${TAIL}

=== SỰ KIỆN ===
${digest(list, list.length)}
`;
  }
  const done = doneList(channel);
  return `Bạn là biên tập viên của ${ch.label}: kênh YouTube ${ch.lang} về chiến tranh Nga–Ukraina, phong cách bản tin dẫn chứng (ảnh thật, chụp bài báo/Telegram gốc, bản đồ phẳng, số liệu).
Góc nhìn: ${config.angles.war || 'nêu đủ lập trường các phía'}; khi các bên đưa số khác nhau phải ghi rõ số của ai. Không bịa dữ kiện.

Dưới đây là các sự kiện vừa gom từ báo Ukraina, châu Âu, quốc tế và Nga (đã chấm điểm sơ bộ theo số nguồn, độ mới, chủ đề).
${webLine(web)}

Video kênh đã làm (tránh trùng, trừ khi có diễn biến mới đủ lớn, khi đó nói rõ điểm mới): ${done || 'chưa rõ'}.

Hãy đề xuất 5 ý tưởng video 12–20 phút có khả năng lên view nhất, xếp từ mạnh nhất. Với mỗi ý tưởng, viết:
## <số>. <tên ngắn tiếng Việt>
- **Tiêu đề ${ch.lang}:** 2 phương án, kèm nghĩa tiếng Việt
- **Móc 15 giây đầu:** một câu
- **Mạch chính:** 4–6 ý
- **Dữ kiện đã có:** mỗi dòng một dữ kiện + nguồn + link
- **Phía Nga nói gì:** (nếu có)
- **Cần kiểm thêm:**
- **Hình dùng được:** ảnh/bản đồ/thẻ dẫn chứng nào
- **Vì sao hợp kênh / rủi ro:** (trùng video cũ, tin chưa xác nhận…)

${TAIL}

=== SỰ KIỆN ===
${digest(list, list.length)}
`;
}

// sự kiện dùng khi không tự chọn: nhánh thế giới chỉ lấy tin hợp kênh đang chọn (hoặc tin chung)
function pick(all, { ids, branch, channel, top = 12 }) {
  if (ids?.length) return all.filter((s) => ids.includes(s.id));
  return all.filter((s) => !s.offtopic && !s.routine && (branch !== 'world' || !s.suggest || s.suggest === channel)).slice(0, top);
}
const brOf = (b) => (BRANCHES[b] ? b : 'war');
const chOf = (branch, c) => (BRANCHES[branch].channels.includes(c) ? c : BRANCHES[branch].channels[0]);

function startIdeas({ ids, channel = 'jp', hours = 48, web = false, branch = 'war' }) {
  branch = brOf(branch); channel = chOf(branch, channel);
  const all = stories({ hours, channel, branch });
  const list = pick(all, { ids, branch, channel });
  if (!list.length) throw new Error('Không có sự kiện nào được chọn.');
  const stamp = localStamp(); // giờ máy (Việt Nam)
  const name = `${stamp}-${branch === 'war' ? '' : branch + '-'}${channel}.md`;
  const job = { id: name, name, state: 'running', started: Date.now(), count: list.length, channel, branch, web, out: '' };
  jobs.set(name, job);
  const prompt = ideaPrompt(list, channel, web, branch);
  fs.writeFileSync(path.join(IDEAS, name.replace(/\.md$/, '.prompt.txt')), prompt);
  const cmd = `codex exec --skip-git-repo-check -s read-only ${web ? '-c web_search=live ' : ''}-o ideas/${name} -`;
  const p = spawn(cmd, { shell: true, cwd: DATA, windowsHide: true });
  p.stdin.end(prompt);
  p.stdout.on('data', (d) => { job.out = (job.out + d).slice(-4000); });
  p.stderr.on('data', (d) => { job.out = (job.out + d).slice(-4000); });
  p.on('close', (code) => {
    const file = path.join(IDEAS, name);
    const ok = fs.existsSync(file) && fs.statSync(file).size > 50;
    job.state = ok ? 'done' : 'error';
    job.ended = Date.now();
    if (ok) {
      const head = `<!-- ${list.length} sự kiện · nhánh ${BRANCHES[branch].label} · kênh ${channel} · ${web ? 'có tìm web' : 'không tìm web'} · ${new Date().toLocaleString('vi-VN')} -->\n`;
      fs.writeFileSync(file, head + fs.readFileSync(file, 'utf8'));
    } else job.error = `codex thoát mã ${code}. ${job.out.slice(-600)}`;
    log(`Ý tưởng ${name}: ${job.state}`);
  });
  p.on('error', (e) => { job.state = 'error'; job.error = e.message; });
  return job;
}

function listIdeas() {
  return fs.readdirSync(IDEAS).filter((n) => n.endsWith('.md')).sort().reverse().slice(0, 50).map((n) => {
    const txt = fs.readFileSync(path.join(IDEAS, n), 'utf8');
    const first = (txt.match(/^##\s+(.+)$/m) || [])[1] || '';
    const branch = (n.match(/^\d{4}(?:-\d\d){4}-(asia|world)-/) || [])[1] || 'war';
    return { name: n, size: txt.length, first, branch, path: path.join(IDEAS, n) };
  });
}

// ---------- HTTP
const json = (res, obj, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const body = (req) => new Promise((ok) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > 2e6) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch { ok({}); } }); });

const server = http.createServer(async (req, res) => {
  let url = null;
  try {
    url = new URL(req.url, `http://${HOST}`);
    const q = (n, d) => url.searchParams.get(n) ?? d;
    // chỉ nhận yêu cầu gửi đúng tới máy này (chặn DNS rebinding) và từ chính trang này
    const host = String(req.headers.host || ''), origin = req.headers.origin;
    if (!OWN_HOSTS.has(host) || (origin && !OWN_HOSTS.has(origin.replace(/^http:\/\//, '')))) return json(res, { error: 'không được phép' }, 403);
    // chặn trang web lạ gửi lệnh vào server (POST phải là JSON, trình duyệt không cho trang khác tự gửi kiểu này)
    if (req.method === 'POST' && !/^application\/json\b/i.test(String(req.headers['content-type'] || ''))) return json(res, { error: 'cần JSON' }, 415);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(path.join(DIR, 'index.html')));
    }
    if (url.pathname === '/api/stories') {
      const branch = brOf(q('branch', 'war'));
      const list = stories({ hours: Number(q('hours', 48)), channel: chOf(branch, q('channel', 'jp')), branch });
      return json(res, {
        status: { ...status, now: Date.now(), every: config.refreshMinutes },
        branch, branches: BRANCHES,
        sources: sources.filter((s) => branchOf(s) === branch).map((s) => ({ id: s.id, name: s.name, side: s.side, type: s.type, count: status.counts[s.id] ?? null, error: status.errors[s.id] || null })),
        cats: branchCats(branch), topicCat: Object.fromEntries(Object.entries(ALL_TOPICS).map(([k, v]) => [k, v[0]])), sideVi: SIDE_VI, sideShort: SIDE_SHORT,
        channels: config.channels, hasDone: (config.done || []).length > 0, editor: { name: config.editor?.name, protocol: config.editor?.protocol || 'vscode' },
        stories: list.slice(0, Number(q('limit', 200))),
      });
    }
    if (url.pathname === '/api/refresh' && req.method === 'POST') { refresh(log); return json(res, { started: true }); }
    if (url.pathname === '/api/translate' && req.method === 'POST') { const b = await body(req); return json(res, await translate((b.texts || []).slice(0, 400))); }
    if (url.pathname === '/api/digest') {
      const branch = brOf(q('branch', 'war')), channel = chOf(branch, q('channel', 'jp'));
      const all = stories({ hours: Number(q('hours', 48)), channel, branch });
      const ids = (q('ids', '') || '').split(',').filter(Boolean);
      const list = pick(all, { ids, branch, channel, top: Number(q('top', 12)) });
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(digest(list, list.length));
    }
    if (url.pathname === '/api/ideas' && req.method === 'POST') return json(res, startIdeas(await body(req)));
    if (url.pathname === '/api/ideas') return json(res, { jobs: [...jobs.values()].filter((j) => Date.now() - j.started < 3 * 36e5), files: listIdeas() });
    // từng ý tưởng trong file đã làm / đang làm ở video nào của hai kênh
    if (url.pathname.startsWith('/api/ideas-done/')) {
      const n = path.basename(decodeURIComponent(url.pathname.slice(16)));
      const f = path.join(IDEAS, n);
      if (!n.endsWith('.md') || !fs.existsSync(f)) return json(res, { error: 'không có' }, 404);
      const out = {};
      for (const sec of ideaSections(fs.readFileSync(f, 'utf8'))) out[sec.n] = matchVideos(sec.title, sec.body).slice(0, 4);
      return json(res, out);
    }
    if (url.pathname === '/api/videos') return json(res, videoIndex().map(({ feats, ...v }) => v));
    if (url.pathname.startsWith('/api/ideas/')) {
      const n = path.basename(decodeURIComponent(url.pathname.slice(11)));
      const f = path.join(IDEAS, n);
      if (!n.endsWith('.md') || !fs.existsSync(f)) return json(res, { error: 'không có' }, 404);
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(fs.readFileSync(f));
    }
    // ghi các sự kiện đã chọn ra file .md để giao cho Claude (kéo vào chat hoặc mở tab mới)
    if (url.pathname === '/api/handoff' && req.method === 'POST') {
      const b = await body(req);
      const branch = brOf(b.branch), channel = chOf(branch, b.channel || 'jp');
      const all = stories({ hours: Number(b.hours || 48), channel, branch });
      const list = pick(all, { ids: b.ids, branch, channel });
      const ch = config.channels[channel] || config.channels.jp;
      const B = BRANCHES[branch];
      const name = `${localStamp()}-${branch === 'war' ? '' : branch + '-'}${channel}-tin.md`;
      const file = path.join(HANDOFF, name);
      fs.writeFileSync(file, `# Sự kiện tin tức từ Blanche Radar · ${B.label} · ${ch.label}

${new Date().toLocaleString('vi-VN')} · ${list.length} sự kiện · điểm trong ngoặc vuông là điểm sơ bộ của Radar, không phải dữ kiện đã kiểm.
${B.angle ? '\n' + B.angle + '\n' : ''}
${digest(list, list.length)}
`);
      return json(res, { name, path: file, count: list.length });
    }
    // mở tab Claude mới: gửi link <giao thức>://anthropic.claude-code/open?prompt=…
    if (url.pathname === '/api/claude' && req.method === 'POST') {
      const b = await body(req);
      const ed = config.editor || {};
      const ch = config.channels[b.channel] || config.channels.jp;
      if (!b.prompt) return json(res, { error: 'thiếu lời nhắc' }, 400);
      const uri = `${ed.protocol || 'vscode'}://anthropic.claude-code/open?prompt=${encodeURIComponent(String(b.prompt).slice(0, 6000))}`;
      // chỉ gửi link, không gọi thẳng exe của trình soạn thảo (trình soạn thảo chạy quyền Administrator sẽ báo lỗi); lời nhắc đã ghi thư mục của kênh
      openUri(uri);
      log(`Gửi sang Claude (${b.channel}): ${String(b.prompt).slice(0, 80)}…`);
      return json(res, { ok: true, folder: ch.folder, editor: ed.name });
    }
    // mở Explorer, chọn sẵn file để kéo vào chat Claude
    if (url.pathname === '/api/reveal' && req.method === 'POST') {
      const b = await body(req);
      const n = path.basename(String(b.name || ''));
      const f = [path.join(IDEAS, n), path.join(HANDOFF, n)].find((x) => n.endsWith('.md') && fs.existsSync(x));
      if (!f) return json(res, { error: 'không có file' }, 404);
      revealFile(f);
      return json(res, { ok: true });
    }
    if (url.pathname === '/health') { res.writeHead(200); return res.end('ok'); }
    res.writeHead(404); res.end('not found');
  } catch (e) {
    log('Lỗi', url?.pathname || req.url, e.message);
    json(res, { error: e.message }, 500);
  }
});

const PAGE = `http://${HOST}:${PORT}`;
server.on('error', async (err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  const ours = await fetch(PAGE + '/health', { signal: AbortSignal.timeout(3000) }).then((r) => r.text()).then((t) => t === 'ok').catch(() => false);
  if (!ours) { console.error(`Cổng ${PORT} đang bị chương trình khác dùng. Đổi "port" trong config.local.json rồi mở lại.`); process.exitCode = 1; return; }
  console.log('Blanche Radar đang chạy sẵn.');
  if (OPEN) openBrowser(PAGE, config.browser);
});
server.listen(PORT, HOST, () => {
  if (LOG_FILE) try { fs.writeFileSync(LOG_FILE, ''); } catch {}
  log(`Blanche Radar: ${PAGE}`);
  if (OPEN) openBrowser(PAGE, config.browser);
  if (process.env.NEWS_RADAR_NO_SCAN) return; // dùng khi chạy thử
  // lúc vừa bật máy có thể chưa có mạng: lượt đầu lỗi quá nửa nguồn thì thử lại sau 1 phút (tối đa 5 lần)
  const first = async (n = 0) => {
    await refresh(log);
    if (Object.keys(status.errors).length > sources.length / 2 && n < 5) setTimeout(() => first(n + 1), 60e3);
  };
  first();
  setInterval(() => refresh(log), (config.refreshMinutes || 20) * 60e3);
});
