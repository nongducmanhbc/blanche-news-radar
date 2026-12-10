import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-test-'));
process.env.NEWS_RADAR_DATA = tmp;
const { mergeConfig, parseRss, sources, stories, SIDE_VI, BRANCHES } = await import('../radar.mjs');
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('config.local.json ghi đè từng kênh mà không mất trường mặc định', () => {
  const c = mergeConfig({ port: 1, channels: { jp: { label: 'A', lang: 'x' }, de: { label: 'B' } } }, { port: 2, channels: { jp: { label: 'C' } } });
  assert.equal(c.port, 2);
  assert.deepEqual(c.channels, { jp: { label: 'C', lang: 'x' }, de: { label: 'B' } });
});

test('parseRss đọc tin và bỏ link không phải http', () => {
  const xml = '<rss><item><title>Tin A &amp; B</title><link>https://example.com/a</link></item><item><title>Xấu</title><link>javascript:alert(1)</link></item></rss>';
  const got = parseRss(xml, { name: 'Thử' });
  assert.equal(got.length, 1);
  assert.equal(got[0].title, 'Tin A & B');
});

test('sources.json: mã không trùng, phía và nhánh hợp lệ', () => {
  assert.equal(new Set(sources.map((s) => s.id)).size, sources.length);
  for (const s of sources) {
    assert.ok(SIDE_VI[s.side], s.id);
    assert.ok(BRANCHES[s.branch || 'war'], s.id);
    assert.ok(s.url || s.channel, s.id);
  }
});

test('kho tin trống thì không có sự kiện', () => assert.deepEqual(stories(), []));

test('server trả trang, chặn yêu cầu từ trang khác', async () => {
  const port = 40000 + Math.floor(Math.random() * 20000);
  const dir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const p = spawn(process.execPath, ['server.mjs'], { cwd: dir, env: { ...process.env, NEWS_RADAR_PORT: String(port), NEWS_RADAR_NO_SCAN: '1' } });
  const call = (pathname, { method = 'GET', headers = {} } = {}) => new Promise((ok, no) => {
    const r = http.request({ host: '127.0.0.1', port, path: pathname, method, headers }, (res) => { res.resume(); res.on('end', () => ok(res.statusCode)); });
    r.on('error', no); r.end();
  });
  try {
    for (let i = 0; i < 50; i++) { if (await call('/health').then(() => true, () => false)) break; await new Promise((r) => setTimeout(r, 100)); }
    for (const u of ['/', '/api/stories', '/api/stories?branch=asia', '/api/stories?branch=world', '/api/ideas', '/api/videos', '/api/digest']) assert.equal(await call(u), 200, u);
    assert.equal(await call('/', { headers: { Host: 'evil.example' } }), 403);
    assert.equal(await call('/api/refresh', { method: 'POST', headers: { 'Content-Type': 'text/plain; x=application/json' } }), 415);
    assert.equal(await call('/api/claude', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' } }), 403);
    assert.equal(await call('/api/ideas/..%2F..%2Fconfig.json'), 404);
  } finally {
    const gone = new Promise((r) => p.on('close', r));
    p.kill(); await gone;
  }
});
