// 시험용 브라우저 조종 도우미 (Edge를 화면 없이 켜서 직접 조종해요)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const OUT = process.env.OUT || os.tmpdir();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ port = 9334, width = 420, height = 900, mobile = true } = {}) {
  const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const profile = fs.mkdtempSync(path.join(OUT, 'cdp-prof-'));
  const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  const t0 = Date.now();
  let target;
  while (!target) {
    if (Date.now() - t0 > 240000) throw new Error('브라우저가 켜지지 않아요');
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
    if (!target) await sleep(300);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let seq = 0;
  const pending = new Map();
  const errors = [];
  const send = (method, params = {}) => {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((r) => pending.set(id, r)).then((m) => { if (m.error) throw new Error(method + ': ' + m.error.message); return m.result; });
  };
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  // 바깥 글꼴·외부 스크립트는 막아요 (이 컴퓨터에서 오래 걸려요). 동작 시험에는 필요 없어요.
  await send('Network.setBlockedURLs', { urls: ['*fonts.googleapis.com*', '*fonts.gstatic.com*', '*cdn.jsdelivr.net/gh/*', '*kakaocdn.net/mapjsapi*', '*youtube*'] });
  if (mobile) await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  const js = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('페이지 오류: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const until = async (expr, ms = 15000) => {
    const t = Date.now();
    while (Date.now() - t < ms) { try { if (await js(expr)) return true; } catch {} await sleep(200); }
    return false;
  };
  const shot = async (name, full = false) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
    const p = path.join(OUT, name);
    fs.writeFileSync(p, Buffer.from(data, 'base64'));
    return p;
  };
  const go = async (url) => { await send('Page.navigate', { url }); };
  const close = () => { try { ws.close(); } catch {} edge.kill(); };
  return { send, js, until, shot, go, close, errors, startedIn: Date.now() - t0 };
}
