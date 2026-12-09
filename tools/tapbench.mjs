// 톡톡 시험: 같은 가게 상태에서 "30초 그냥 두기"와 "30초 누르며 놀기"가 얼마나 다른지 재요
// 실행: node tools/tapbench.mjs [초] (기본 30)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www', 'js');
let clock = Date.UTC(2026, 11, 7, 3, 0, 0);
const ctx = { Math, Date: class extends Date { constructor(...a) { super(...(a.length ? a : [clock])); } static now() { return clock; } }, console };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['util.js', 'data.js', 'core.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
const { G, DATA: D } = ctx.NG;
ctx.NG.now = () => clock;
const fmt = (n) => ctx.NG.fmt(Math.round(n));
const SEC = Number(process.argv[2] || 30);

// 지금 sim 흐름(처음 1·4·10·30분, 3·10시간, 하루)에서 뽑은 가게 상태
const P = {
  '1분': { lv: { mold: 1, heat: 5, paw: 4, tray: 3, sign: 4, dough: 3 }, hired: ['kongi'], pos: { left: null, counter: 'kongi', right: null }, shop: 0, stage: 0 },
  '4분': { lv: { mold: 3, heat: 10, paw: 8, tray: 6, sign: 8, dough: 7 }, hired: ['kongi', 'cheese'], pos: { left: 'kongi', counter: 'cheese', right: null }, shop: 0, stage: 0 },
  '10분': { lv: { mold: 3, heat: 11, paw: 9, tray: 7, sign: 10, dough: 9 }, hired: ['kongi', 'cheese', 'mochi'], pos: { left: 'cheese', counter: 'kongi', right: 'mochi' }, shop: 0, stage: 1 },
  '30분': { lv: { mold: 5, heat: 14, paw: 12, tray: 9, sign: 13, dough: 12 }, hired: ['kongi', 'cheese', 'mochi'], pos: { left: 'cheese', counter: 'kongi', right: 'mochi' }, shop: 1, stage: 2 },
  '3시간': { lv: { mold: 7, heat: 19, paw: 16, tray: 10, sign: 18, dough: 17 }, hired: ['kongi', 'cheese', 'mochi', 'nabi'], pos: { left: 'cheese', counter: 'kongi', right: 'mochi' }, shop: 2, stage: 2 },
  '하루': { lv: { mold: 7, heat: 25, paw: 21, tray: 10, sign: 23, dough: 23 }, hired: ['kongi', 'cheese', 'mochi', 'nabi', 'danchu', 'latte'], pos: { left: 'cheese', counter: 'kongi', right: 'mochi' }, shop: 4, stage: 3 },
};
function make(p) {
  const s = G.newState();
  s.story.prologue = true; s.story.visit = 99; // 하루는 안 와요
  Object.assign(s.lv, p.lv); s.hired = p.hired.slice(); s.pos = Object.assign({}, p.pos); s.shop = p.shop;
  s.courage.stage = p.stage; s.courage.lv = [0, 2, 6, 9][p.stage]; s.courage.meets = 999; s.courage.ready = false;
  s.menus = D.MENUS.slice(0, Math.min(D.MENUS.length, 1 + p.shop)).map((m) => m.id);
  return s;
}
const clone = (x) => JSON.parse(JSON.stringify(x));

// 사람 흉내: 1초에 rate번 누르고, 얼어붙은 콩이는 바로 응원해요
function run(s, rt, sec, mode, rate) {
  const m0 = s.money, sold0 = s.stats.sold, served0 = s.stats.served;
  let tapT = 0, taps = 0, spec = 0;
  const dt = 0.05;
  for (let t = 0; t < sec; t += dt) {
    clock += dt * 1000;
    G.step(s, rt, dt);
    if (mode !== 'idle') {
      tapT += dt;
      while (tapT >= 1 / rate) {
        tapT -= 1 / rate; taps++;
        if (G.canCheer(s, rt)) { G.cheer(s, rt); continue; }
        if (G.tapServe) {
          // 손님이 기다리고 붕어빵이 넉넉한 창구가 있으면 건네기
          const c = (G.counters ? G.counters(rt).slice(0, G.lanes(s)) : [rt.counter]).map((k) => k.cust).find((q) => q && !q.haru && s.tray >= q.want - q.got);
          const need = c ? c.want - c.got : 0;
          // 똑똑하게: 손님이 기다리고 붕어빵이 있으면 건네고, 모자라면 굽기
          if (mode === 'smart') { if (c && s.tray >= need && G.tapServe(s, rt)) continue; G.tapBake(s, rt, taps % Math.max(1, rt.molds.length)); }
          else if (mode === 'bake') G.tapBake(s, rt, taps % Math.max(1, rt.molds.length));
          else if (mode === 'serve') G.tapServe(s, rt);
        } else if (rt.molds.length) G.tapMold(s, rt, taps % rt.molds.length);
      }
    }
    rt.events.length = 0;
  }
  if (s.stats.special) spec = s.stats.special;
  return { money: s.money - m0, sold: s.stats.sold - sold0, served: s.stats.served - served0, taps, spec, queue: rt.customers.filter((c) => c.state !== 'leave' && c.state !== 'sad').length };
}

const modes = G.tapServe ? [['idle', 0], ['smart', 2], ['smart', 4], ['smart', 6], ['bake', 4], ['serve', 4]] : [['idle', 0], ['old', 4], ['old', 6]];
const name = { idle: '그냥 두기', smart: '번갈아 누르기', bake: '굽기만', serve: '건네기만', old: '틀 누르기' };
console.log(`== ${SEC}초 동안 번 돈 (같은 상태, 5번 평균) ==`);
for (const [k, p] of Object.entries(P)) {
  const base = make(p);
  const rt0 = G.newRuntime(base);
  clock = Date.UTC(2026, 11, 7, 3, 0, 0);
  run(base, rt0, 20, 'idle', 0); // 손님이 줄 서고 진열장이 찰 때까지 먼저 돌려요
  const row = [];
  let idle = 0;
  for (const [mode, rate] of modes) {
    let acc = { money: 0, sold: 0, served: 0, spec: 0, queue: 0 };
    for (let r = 0; r < 5; r++) {
      const s = clone(base), rt = clone(rt0);
      const x = run(s, rt, SEC, mode, rate);
      for (const q in acc) acc[q] += x[q] / 5;
    }
    if (mode === 'idle') idle = acc.money;
    row.push(`${name[mode]}${rate ? ' ' + rate + '/초' : ''}: ${fmt(acc.money)}${mode === 'idle' ? '' : ` (×${(acc.money / Math.max(1, idle)).toFixed(1)})`} · 손님 ${acc.served.toFixed(0)} · 빵 ${acc.sold.toFixed(0)}${acc.spec ? ' · 특제 ' + acc.spec.toFixed(0) : ''}`);
  }
  console.log(`[${k}] 분당 ${fmt(G.incomePerMin(base))}\n  ` + row.join('\n  '));
}
