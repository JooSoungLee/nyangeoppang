// 이야기 보여 주기: 장면(또는 이야기 그림) 아래에 대사 상자, 누르면 다음 줄
(function () {
  const D = NG.DATA, S = NG.SCENE, AU = NG.AUDIO;
  const ST = (NG.STORY = { playing: false });
  let el, nameEl, textEl, nextEl, stageEl, titleEl, homeHost, cvEl;
  let lines = [], idx = 0, typing = false, shown = 0, full = '', done = null, lastMusic = null;
  let typeT = 0;

  ST.init = function () {
    el = document.getElementById('story');
    nameEl = el.querySelector('.st-name'); textEl = el.querySelector('.st-text'); nextEl = el.querySelector('.st-next');
    stageEl = el.querySelector('.st-stage'); titleEl = el.querySelector('.st-title');
    cvEl = document.getElementById('cv'); homeHost = cvEl.parentElement;
    el.addEventListener('click', (e) => { if (e.target.closest('.st-skip')) { finish(); return; } advance(); });
    el.querySelector('.st-skip').addEventListener('click', (e) => { e.stopPropagation(); finish(); });
  };

  // 이야기 틀기. 끝나면 Promise가 풀려요
  ST.play = function (list, opts) {
    opts = opts || {};
    return new Promise((res) => {
      lines = list; idx = 0; done = res; ST.playing = true; S.stage = null;
      titleEl.textContent = opts.title || '';
      el.querySelector('.st-skip').hidden = opts.noSkip === true;
      el.hidden = false; el.classList.add('show');
      stageEl.appendChild(cvEl); S.resize();
      lastMusic = AU.track;
      AU.play(opts.music || 'story');
      ST.onAct = opts.onAct || null;
      show();
    });
  };
  function show() {
    const ln = lines[idx];
    // 같은 그림이 이어지면 몇 번째 줄인지 세서 그림이 조금씩 바뀌게
    if (ln.panel) {
      let k = 0; for (let i = idx - 1; i >= 0 && lines[i].panel === ln.panel; i--) k++;
      S.panel = ln.panel; S.panelK = k;
    } else S.panel = null;
    if (ln.act !== undefined) S.act = ln.act;
    // 이 장면에서만 쓰는 무대 (고양이 자리·이야기 속 손님). 손님은 걷던 자리를 이어 가요
    if (ln.stage !== undefined) {
      if (!ln.stage) S.stage = null;
      else {
        const prev = S.stage || {};
        const nx = Object.assign({}, prev, ln.stage);
        if (ln.stage.cust) nx.cust = prev.cust && prev.cust.type === ln.stage.cust.type ? Object.assign(prev.cust, ln.stage.cust) : Object.assign({}, ln.stage.cust);
        S.stage = nx;
      }
    }
    const sp = D.SPEAKERS[ln.who] || D.SPEAKERS.narr;
    nameEl.textContent = sp.name; nameEl.hidden = !sp.name; nameEl.style.color = sp.color || '';
    textEl.classList.toggle('narr', ln.who === 'narr');
    full = ln.text; shown = 0; typing = true; typeT = 0;
    textEl.textContent = ''; nextEl.hidden = true;
    AU.fx('page');
  }
  ST.tick = function (dt) {
    if (!ST.playing || !typing) return;
    typeT += dt;
    const want = Math.floor(typeT / 0.035);
    if (want > shown) {
      shown = Math.min(full.length, want);
      textEl.textContent = full.slice(0, shown);
      if (full[shown - 1] && full[shown - 1] !== ' ') AU.talk(lines[idx].who);
      if (shown >= full.length) { typing = false; nextEl.hidden = false; }
    }
  };
  function advance() {
    if (!ST.playing) return;
    if (typing) { shown = full.length; textEl.textContent = full; typing = false; nextEl.hidden = false; return; }
    idx++;
    if (idx >= lines.length) finish(); else show();
  }
  function finish() {
    if (!ST.playing) return;
    ST.playing = false;
    S.panel = null; S.act = null; S.stage = null;
    el.classList.remove('show'); el.hidden = true;
    homeHost.insertBefore(cvEl, homeHost.firstChild); S.resize();
    AU.play(lastMusic && lastMusic !== 'story' && lastMusic !== 'finale' ? lastMusic : 'shop');
    const d = done; done = null; if (d) d();
  }
  ST.skip = finish;
  ST.state = () => ({ idx, n: lines.length, panel: S.panel, typing });
})();
