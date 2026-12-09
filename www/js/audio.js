// 소리: 8비트 배경음악과 효과음을 WebAudio로 바로 만들어요 (소리 파일 없음)
(function () {
  const AU = (NG.AUDIO = { music: true, sfx: true, track: null });
  let AC = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  let timer = null, nextAt = 0, step = 0, cur = null;

  function init() {
    if (AC) return true;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    AC = new C();
    master = AC.createGain(); master.gain.value = 0.6;
    const comp = AC.createDynamicsCompressor(); master.connect(comp); comp.connect(AC.destination);
    musicBus = AC.createGain(); musicBus.gain.value = AU.music ? 0.55 : 0; musicBus.connect(master);
    sfxBus = AC.createGain(); sfxBus.gain.value = AU.sfx ? 0.9 : 0; sfxBus.connect(master);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  // 처음 누를 때 소리를 깨워요 (브라우저 규칙)
  AU.unlock = function () { if (!init()) return; if (AC.state === 'suspended') AC.resume(); if (AU.track && !timer) AU.play(AU.track); };
  AU.suspend = function () { if (AC && AC.state === 'running') AC.suspend(); };
  AU.resume = function () { if (AC && AC.state === 'suspended') AC.resume(); };
  AU.setMusic = function (on) { AU.music = on; if (musicBus) musicBus.gain.setTargetAtTime(on ? 0.55 : 0, AC.currentTime, 0.1); };
  AU.setSfx = function (on) { AU.sfx = on; if (sfxBus) sfxBus.gain.setTargetAtTime(on ? 0.9 : 0, AC.currentTime, 0.05); };

  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const N = (s) => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return 12 * (Number(m[3]) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  function tone(bus, at, dur, freq, o) {
    o = o || {};
    const osc = AC.createOscillator(), g = AC.createGain();
    osc.type = o.type || 'square'; osc.frequency.setValueAtTime(freq, at);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + (o.slide || dur));
    if (o.vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = o.vib; lg.gain.value = freq * 0.02; l.connect(lg); lg.connect(osc.frequency); l.start(at); l.stop(at + dur + 0.05); }
    const v = o.vol || 0.05;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.008);
    g.gain.setValueAtTime(v, at + Math.max(0.01, dur - 0.05)); g.gain.linearRampToValueAtTime(0, at + dur);
    let node = osc;
    if (o.lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(g); g.connect(bus); osc.start(at); osc.stop(at + dur + 0.03);
  }
  function noise(bus, at, dur, o) {
    o = o || {};
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = o.type || 'lowpass'; f.frequency.value = o.band || 1500; f.Q.value = o.q || 0.8;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(o.vol || 0.05, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(at, Math.random() * 0.5); s.stop(at + dur + 0.02);
  }

  // ── 배경음악 ─────────────────────────────
  // 8분음표 단위. 가락: 음 이름, '-'는 앞 음 이어 가기, '.'은 쉼
  const TRACKS = {
    shop: {
      bpm: 84, chords: [['C3', 'E4', 'G4', 'C5'], ['A2', 'C4', 'E4', 'A4'], ['F2', 'A3', 'C4', 'F4'], ['G2', 'B3', 'D4', 'G4']],
      lead: [
        'E5 . G5 . A5 G5 E5 .', 'C5 . E5 . D5 C5 A4 .', 'F5 . A5 . G5 F5 E5 -', 'D5 . E5 F5 G5 - - .',
        'E5 . G5 . C6 . B5 A5', 'G5 . E5 . D5 E5 C5 .', 'A4 . C5 . F5 E5 D5 C5', 'D5 - - . G4 . . .',
        '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .',
      ],
      lp: 2600, shaker: true,
    },
    story: {
      bpm: 68, chords: [['A2', 'C4', 'E4', 'A4'], ['F2', 'A3', 'C4', 'F4'], ['C3', 'E4', 'G4', 'C5'], ['G2', 'B3', 'D4', 'G4']],
      lead: ['E5 - - - C5 - D5 -', 'C5 - - - A4 - - -', 'G4 - C5 - E5 - D5 -', 'D5 - - - . . . .', 'E5 - - - G5 - E5 -', 'F5 - E5 - C5 - A4 -', 'G4 - - - C5 - E5 -', 'D5 - - - - - . .'],
      lp: 1800, soft: true,
    },
    finale: {
      bpm: 76, chords: [['F2', 'A3', 'C4', 'F4'], ['G2', 'B3', 'D4', 'G4'], ['E2', 'G#3', 'B3', 'E4'], ['A2', 'C4', 'E4', 'A4'], ['F2', 'A3', 'C4', 'F4'], ['G2', 'B3', 'D4', 'G4'], ['C3', 'E4', 'G4', 'C5'], ['C3', 'E4', 'G4', 'C5']],
      lead: ['A5 - G5 - F5 - E5 -', 'D5 - E5 - F5 - G5 -', 'G#5 - - - B5 - - -', 'A5 - - - C6 - - -', 'A5 - G5 - F5 - A5 -', 'B5 - - - D6 - - -', 'C6 - - - - - - -', '. . . . . . . .'],
      lp: 3000,
    },
  };
  for (const k in TRACKS) TRACKS[k].leadArr = TRACKS[k].lead.join(' ').split(' ');

  AU.play = function (name) {
    AU.track = name;
    if (!AC) return;
    if (cur === name && timer) return;
    stopMusic();
    cur = name; step = 0; nextAt = AC.currentTime + 0.15;
    timer = setInterval(schedule, 60);
  };
  function stopMusic() { if (timer) clearInterval(timer); timer = null; cur = null; }
  AU.stop = function () { AU.track = null; stopMusic(); };
  function schedule() {
    if (!AC || AC.state !== 'running') return;
    const T = TRACKS[cur]; if (!T) return;
    const e8 = 60 / T.bpm / 2;
    while (nextAt < AC.currentTime + 0.25) {
      const len = T.leadArr.length;
      const i = step % len;
      const bar = Math.floor(i / 8) % T.chords.length;
      const beat = i % 8;
      const ch = T.chords[bar];
      // 베이스
      if (beat === 0 || beat === 4) tone(musicBus, nextAt, e8 * 3.6, hz(N(beat === 0 ? ch[0] : ch[0])) * (beat === 4 ? 1.5 : 1), { type: 'triangle', vol: T.soft ? 0.12 : 0.15 });
      // 펼침화음
      if (!T.soft || beat % 2 === 0) tone(musicBus, nextAt, e8 * 0.8, hz(N(ch[1 + (beat % 3)])), { vol: T.soft ? 0.02 : 0.018, lp: T.lp });
      // 가락
      const n = T.leadArr[i];
      if (n !== '.' && n !== '-') {
        let d = 1; while (T.leadArr[(i + d) % len] === '-' && d < 8) d++;
        tone(musicBus, nextAt, e8 * d * 0.92, hz(N(n)), { type: T.soft ? 'triangle' : 'square', vol: T.soft ? 0.06 : 0.03, lp: T.lp, vib: d > 2 ? 5 : 0 });
      }
      if (T.shaker && beat % 2 === 1) noise(musicBus, nextAt, 0.04, { vol: 0.008, band: 6000, type: 'highpass' });
      nextAt += e8; step++;
    }
  }

  // ── 효과음 ─────────────────────────────
  let lastCoin = 0, lastTalk = 0, lastSizzle = 0, lastTapCoin = 0, lastCoinIn = 0;
  const now = () => AC.currentTime + 0.01;
  AU.sfx = AU.sfx;
  const FX = {
    coin() { const t = performance.now(); if (t - lastCoin < 140) return; lastCoin = t; tone(sfxBus, now(), 0.06, hz(N('B5')), { vol: 0.03 }); tone(sfxBus, now() + 0.06, 0.1, hz(N('E6')), { vol: 0.03 }); },
    // 동전이 위 돈 칸에 닿을 때 "틱" (여러 개면 조금씩 높아져요)
    coinIn(i) { const t = performance.now(); if (t - lastCoinIn < 40) return; lastCoinIn = t; tone(sfxBus, now(), 0.04, hz(N('A6')) * (1 + Math.min(10, i || 0) * 0.035), { vol: 0.016 }); },
    // 큰돈: 촤르륵 (숫자가 올라가는 소리) + 마지막 띵
    chaching() { for (let i = 0; i < 7; i++) tone(sfxBus, now() + i * 0.032, 0.035, hz(N('E7')) * (1 + (i % 2) * 0.12), { vol: 0.012 }); tone(sfxBus, now() + 0.26, 0.2, hz(N('B6')), { vol: 0.03, type: 'triangle' }); },
    bake() { tone(sfxBus, now(), 0.06, 620, { to: 1250, vol: 0.025 }); },
    tap() { noise(sfxBus, now(), 0.05, { vol: 0.05, band: 2500 }); tone(sfxBus, now(), 0.04, 880, { to: 1400, vol: 0.02 }); },
    // 틀을 누를 때: 반죽이 철판에 닿는 "치익" + 기름 튀는 소리 몇 번
    sizzle() {
      const p = performance.now(); if (p - lastSizzle < 80) return; lastSizzle = p;
      const t0 = now();
      noise(sfxBus, t0, 0.04, { vol: 0.045, band: 2200 });
      noise(sfxBus, t0, 0.32, { vol: 0.03, band: 4800, type: 'highpass' });
      for (let i = 0; i < 6; i++) noise(sfxBus, t0 + 0.02 + Math.random() * 0.28, 0.012, { vol: 0.05, band: 3000 + Math.random() * 4000, type: 'bandpass', q: 2 });
    },
    // 누를 때 튀어나오는 동전 (짤랑, 살짝 높이가 달라요)
    tapCoin(combo) {
      const p = performance.now(); if (p - lastTapCoin < 70) return; lastTapCoin = p;
      // 콤보가 오를수록 짤랑 소리가 조금씩 높아져요 (24콤보까지)
      const f = hz(N('E6')) * (1 + Math.min(24, (combo || 1) - 1) * 0.03 + Math.random() * 0.03);
      tone(sfxBus, now() + 0.03, 0.05, f, { vol: 0.02 }); tone(sfxBus, now() + 0.08, 0.07, f * 1.33, { vol: 0.016 });
    },
    buy() { ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => tone(sfxBus, now() + i * 0.05, 0.09, hz(N(n)), { vol: 0.045 })); },
    unlock() { ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => tone(sfxBus, now() + i * 0.07, 0.14, hz(N(n)), { vol: 0.045, type: i % 2 ? 'square' : 'triangle' })); },
    dex() { ['G5', 'C6', 'E6'].forEach((n, i) => tone(sfxBus, now() + i * 0.09, 0.16, hz(N(n)), { vol: 0.05, type: 'triangle' })); },
    letter() { tone(sfxBus, now(), 0.35, hz(N('E6')), { vol: 0.05, type: 'triangle' }); tone(sfxBus, now() + 0.12, 0.5, hz(N('B6')), { vol: 0.04, type: 'triangle' }); },
    haru() { tone(sfxBus, now(), 0.08, hz(N('A5')), { vol: 0.06 }); tone(sfxBus, now() + 0.08, 0.3, hz(N('E6')), { vol: 0.06 }); },
    sad() { tone(sfxBus, now(), 0.25, hz(N('E4')), { to: hz(N('B3')), vol: 0.03, type: 'triangle' }); },
    secret() { ['B4', 'D5', 'F5', 'Ab5', 'B5'].forEach((n, i) => tone(sfxBus, now() + i * 0.11, 0.4, hz(N(n)), { vol: 0.035, type: 'triangle', vib: 6 })); },
    ui() { tone(sfxBus, now(), 0.04, 1200, { vol: 0.02 }); },
    meow() { tone(sfxBus, now(), 0.28, 820, { to: 560, slide: 0.28, vol: 0.05, type: 'triangle', vib: 9 }); },
    rush() { tone(sfxBus, now(), 0.4, 300, { to: 1200, vol: 0.04 }); noise(sfxBus, now(), 0.4, { vol: 0.03, band: 3000, type: 'bandpass' }); },
    gift() { ['E6', 'G6', 'B6', 'E7'].forEach((n, i) => tone(sfxBus, now() + i * 0.06, 0.12, hz(N(n)), { vol: 0.03, type: 'triangle' })); },
    stage() { ['C5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => tone(sfxBus, now() + i * 0.08, 0.2, hz(N(n)), { vol: 0.05, type: 'triangle' })); },
    page() { noise(sfxBus, now(), 0.12, { vol: 0.03, band: 1800, type: 'bandpass' }); },
    // 요구 말풍선을 눌렀을 때 "뽁"
    pop() { tone(sfxBus, now(), 0.07, 520, { to: 1500, vol: 0.05, type: 'triangle' }); noise(sfxBus, now(), 0.03, { vol: 0.03, band: 3500, type: 'bandpass' }); },
    // 특제 붕어빵이 팔렸을 때: 반짝이는 하프 + 짤랑 (너무 자주면 시끄러워서 0.25초에 한 번)
    special() {
      const p = performance.now(); if (p - lastSpecial < 250) return; lastSpecial = p;
      ['E6', 'Ab6', 'B6', 'E7'].forEach((n, i) => tone(sfxBus, now() + i * 0.045, 0.22, hz(N(n)), { vol: 0.03, type: 'triangle', vib: 4 }));
      tone(sfxBus, now() + 0.2, 0.08, hz(N('B6')), { vol: 0.02 }); tone(sfxBus, now() + 0.26, 0.12, hz(N('E7')), { vol: 0.02 });
    },
  };
  let lastSpecial = 0;
  AU.fx = function (name, a) { if (!AC || AC.state !== 'running' || !AU.sfx) return; const f = FX[name]; if (f) f(a); };
  // 이야기 글자 소리 (말하는 사람마다 높이가 달라요)
  const VOICE = { haru: 'E6', kongi: 'A5', mochi: 'D5', cheese: 'G5', mom: 'C5', narr: null };
  AU.talk = function (who) {
    if (!AC || AC.state !== 'running' || !AU.sfx) return;
    const v = VOICE[who]; if (!v) return;
    const t = performance.now(); if (t - lastTalk < 55) return; lastTalk = t;
    tone(sfxBus, now(), 0.035, hz(N(v)) * (0.96 + Math.random() * 0.08), { vol: 0.018 });
  };
})();
