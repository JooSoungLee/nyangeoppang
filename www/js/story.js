// 이야기 보여 주기: 장면(또는 이야기 그림) 아래에 대사 상자, 누르면 다음 줄
(function () {
  const D = NG.DATA, S = NG.SCENE, AU = NG.AUDIO;
  const ST = (NG.STORY = { playing: false });
  let el, nameEl, textEl, nextEl, stageEl, titleEl, homeHost, cvEl;
  let lines = [], idx = 0, typing = false, shown = 0, full = '', done = null, lastMusic = null;
  let answers = {}, choiceEl = null; // 고르기 줄 (choices): 고른 것은 answers[key]에, opts.onChoice가 돌려준 줄은 바로 뒤에 끼워요
  let typeT = 0;
  // 대사를 넘기던 연타가 선택지를 잘못 누르지 않게: 글이 다 나오고 이만큼(ms) 지나야 고를 수 있어요
  const CHOICE_GUARD = 700;
  let choiceReadyAt = 0;

  ST.init = function () {
    el = document.getElementById('story');
    nameEl = el.querySelector('.st-name'); textEl = el.querySelector('.st-text'); nextEl = el.querySelector('.st-next');
    stageEl = el.querySelector('.st-stage'); titleEl = el.querySelector('.st-title');
    cvEl = document.getElementById('cv'); homeHost = cvEl.parentElement;
    el.addEventListener('click', (e) => {
      const ch = e.target.closest('[data-choice]'); if (ch) { choose(ch.dataset.choice); return; }
      if (e.target.closest('.st-skip')) { if (!choiceEl) finish(); return; }
      advance();
    });
    el.querySelector('.st-skip').addEventListener('click', (e) => { e.stopPropagation(); if (!choiceEl) finish(); });
  };

  // 이야기 틀기. 끝나면 Promise가 풀려요
  ST.play = function (list, opts) {
    opts = opts || {};
    return new Promise((res) => {
      lines = list.slice(); idx = 0; done = res; ST.playing = true; S.stage = null; answers = {};
      ST.onChoice = opts.onChoice || null;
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
        // 배우 고양이: 고양이마다 이어서 고쳐요 (서 있던 자리에서 다음 자리로 걸어가요). null이면 퇴장
        if (ln.stage.actors) {
          nx.actors = Object.assign({}, prev.actors);
          for (const id in ln.stage.actors) {
            const v = ln.stage.actors[id];
            if (!v) delete nx.actors[id];
            else nx.actors[id] = Object.assign(prev.actors && prev.actors[id] ? prev.actors[id] : {}, v);
          }
        }
        S.stage = nx;
      }
    }
    const sp = D.SPEAKERS[ln.who] || D.SPEAKERS.narr;
    nameEl.textContent = sp.name; nameEl.hidden = !sp.name; nameEl.style.color = sp.color || '';
    textEl.classList.toggle('narr', ln.who === 'narr');
    full = ln.text; shown = 0; typing = true; typeT = 0;
    textEl.textContent = ''; nextEl.hidden = true;
    if (choiceEl) { choiceEl.remove(); choiceEl = null; }
    if (ln.choices) {
      choiceEl = document.createElement('div'); choiceEl.className = 'st-choices wait';
      choiceReadyAt = Infinity;
      choiceEl.innerHTML = ln.choices.map((c) => `<button data-choice="${c.id}"><b>${NG.UI ? NG.UI.esc(c.text) : c.text}</b>${c.sub ? `<small>${NG.UI ? NG.UI.esc(c.sub) : c.sub}</small>` : ''}</button>`).join('');
      el.querySelector('.st-box').appendChild(choiceEl);
    }
    AU.fx('page');
  }
  // 글이 다 나오면 잠깐 뒤 선택지를 열어요
  function textDone() {
    typing = false; nextEl.hidden = !!choiceEl;
    if (choiceEl && choiceReadyAt === Infinity) {
      choiceReadyAt = performance.now() + CHOICE_GUARD;
      const c = choiceEl; setTimeout(() => c.classList.remove('wait'), CHOICE_GUARD);
    }
  }
  function choose(id) {
    if (!ST.playing || !choiceEl) return;
    if (typing) { advance(); return; }
    if (performance.now() < choiceReadyAt) return;
    const ln = lines[idx];
    answers[ln.key || 'choice'] = id;
    choiceEl.remove(); choiceEl = null;
    AU.fx('ui');
    const more = ST.onChoice ? ST.onChoice(ln.key || 'choice', id, answers) : null;
    if (Array.isArray(more) && more.length) lines.splice(idx + 1, 0, ...more);
    idx++;
    if (idx >= lines.length) finish(); else show();
  }
  ST.tick = function (dt) {
    if (!ST.playing || !typing) return;
    typeT += dt;
    const want = Math.floor(typeT / 0.035);
    if (want > shown) {
      shown = Math.min(full.length, want);
      textEl.textContent = full.slice(0, shown);
      if (full[shown - 1] && full[shown - 1] !== ' ') AU.talk(lines[idx].who);
      if (shown >= full.length) textDone();
    }
  };
  function advance() {
    if (!ST.playing) return;
    if (typing) { shown = full.length; textEl.textContent = full; textDone(); return; }
    if (choiceEl) return; // 고르기 줄은 단추를 눌러야 넘어가요
    idx++;
    if (idx >= lines.length) finish(); else show();
  }
  function finish() {
    if (!ST.playing) return;
    ST.playing = false;
    S.panel = null; S.act = null; S.stage = null;
    if (choiceEl) { choiceEl.remove(); choiceEl = null; }
    el.classList.remove('show'); el.hidden = true;
    homeHost.insertBefore(cvEl, homeHost.firstChild); S.resize();
    AU.play(lastMusic && lastMusic !== 'story' && lastMusic !== 'finale' ? lastMusic : 'shop');
    const d = done; done = null; if (d) d(answers);
  }
  ST.skip = finish;
  ST.state = () => ({ idx, n: lines.length, panel: S.panel, typing });
})();
