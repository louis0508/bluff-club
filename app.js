/* 瞎掰俱樂部前端。線上房間（每人一支手機）與同桌模式（一支手機傳著玩）共用同一套畫面。 */
(function () {
  'use strict';
  const BANK = globalThis.BLUFFOLOGY_BANK;
  const E = globalThis.BluffEngine;
  const OFFLINE = !!globalThis.BLUFFOLOGY_OFFLINE || location.protocol === 'file:';
  // GitHub Pages 這類純靜態網站：沒有伺服器，只開同桌模式。
  const STATIC = !!globalThis.BLUFFOLOGY_STATIC;
  const NO_SERVER = OFFLINE || STATIC;
  const $app = document.getElementById('app');
  const $fx = document.getElementById('fx');
  const dialog = document.getElementById('dialog');
  const $dialog = document.getElementById('dialog-content');

  const COLORS = ['#ffcc3d', '#ff8a73', '#8fd3ff', '#b5ec9a', '#cdb4ff', '#ffb0d5', '#73dcc3', '#ffcf9e', '#f4f17a', '#a9b6ff'];
  const KEYS = { prefs: 'bluffology.prefs', local: 'bluffology.local', seen: 'bluffology.seen', ratings: 'bluffology.ratings', room: 'bluffology.room' };
  const area = name => { try { const a = window[name]; a.getItem('x'); return a; } catch { return null; } };
  const box = a => ({
    get(k, f) { try { const v = a && JSON.parse(a.getItem(k)); return v ?? f; } catch { return f; } },
    set(k, v) { try { a && a.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } },
    del(k) { try { a && a.removeItem(k); } catch { /* blocked */ } }
  });
  const ls = box(area('localStorage')), ss = box(area('sessionStorage'));
  const prefs = Object.assign({ name: '', sound: true, cycles: 1, talkSeconds: 0, decks: null, names: ['', '', '', ''] }, ls.get(KEYS.prefs, {}));
  const savePrefs = () => ls.set(KEYS.prefs, prefs);
  const allDecks = () => BANK.decks.map(d => d.name);
  if (!Array.isArray(prefs.decks) || !prefs.decks.some(d => allDecks().includes(d))) prefs.decks = allDecks();

  // ---------- helpers ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P = {
    play: '<path d="m7 4 13 8-13 8z" fill="currentColor" stroke-width="1"/>',
    users: '<circle cx="9" cy="7" r="3"/><path d="M3 19v-2a6 6 0 0 1 12 0v2zm12-15a3 3 0 0 1 0 6m2 2c3 1 4 3 4 7"/>',
    cards: '<rect x="8" y="6" width="12" height="15" rx="2"/><path d="m6 17-2-13 11-1"/><path d="m14 11 2 2-2 2-2-2z"/>',
    shuffle: '<path d="M3 6h2c6 0 6 12 12 12h4m-4-4 4 4-4 4M3 18h2c2 0 4-2 5-4m3-5c2-3 3-3 8-3m-4-4 4 4-4 4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    cup: '<path d="M7 3h10v6c0 4-2 6-5 6S7 13 7 9zM7 5H3v2c0 3 2 4 5 4m9-6h4v2c0 3-2 4-5 4m-4 4v4m-4 2h8"/>',
    book: '<path d="M12 6C8 4 5 4 2 5v14c4-1 7 0 10 2 3-2 6-3 10-2V5c-4-1-7 0-10 1zm0 0v15"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    crown: '<path d="m3 8 4 4 5-7 5 7 4-4-2 11H5z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1m2 5a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4m0-11-6.8 4"/>',
    door: '<path d="M14 3H6v18h8M10 12h11m-3-3 3 3-3 3"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zm12-1a5 5 0 0 1 0 8m2-11a9 9 0 0 1 0 14"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9zm12 0 5 6m0-6-5 6"/>',
    menu: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
    ear: '<path d="M7 9a5 5 0 0 1 10 0c0 4-4 5-4 8a3 3 0 0 1-6 0M10 9a2 2 0 0 1 4 0"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    next: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    bulb: '<path d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.5 10.9c.9.7 1.5 1.7 1.5 2.6V17h4v-.5c0-.9.6-1.9 1.5-2.6A6 6 0 0 0 12 3z"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-5L4 8m0-5v5h5M4 13a8 8 0 0 0 14 5l2-2m0 5v-5h-5"/>'
  };
  const icon = k => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ''}</svg>`;
  const btn = (act, label, cls = 'btn', attrs = '') => `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${label}</button>`;
  const initial = name => { const m = /^玩家\s*(\d+)$/.exec(name || ''); return m ? m[1] : [...(name || '?')][0]; };
  const avatar = (p, size = '') => `<span class="ava ${size}" style="--c:${COLORS[(p?.color | 0) % COLORS.length]}" aria-hidden="true">${esc(initial(p?.name))}</span>`;
  const hashOf = s => [...String(s)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
  // The true domain plus two decoys, in a fixed per-card order so re-renders don't reshuffle.
  const domainsOf = c => c?.decoys?.length ? [c.category, ...c.decoys].sort((a, b) => hashOf(c.term + a) - hashOf(c.term + b)) : [];
  const VIBE = { 笑: { label: '笑', title: '爆笑題', cls: 'v-lol' }, 悟: { label: '悟', title: '啟發題', cls: 'v-aha' }, 怪: { label: '怪', title: '獵奇題', cls: 'v-odd' } };
  const deckColor = name => BANK.decks.find(d => d.name === name)?.color || '#e8e3d3';
  // Width in CJK-character units: Latin letters and spaces are about half as wide.
  const termLen = t => {
    const n = [...t].reduce((w, ch) => w + (/[\x20-\x7e\u00c0-\u024f’]/.test(ch) ? 0.55 : 1), 0);
    return n <= 3 ? 'xl' : n <= 5 ? 'l' : n <= 8 ? 'm' : n <= 12 ? 's' : 'xs';
  };
  const sourceLink = c => c?.url ? `<a class="src" target="_blank" rel="noopener noreferrer" href="${esc(c.url)}">${icon('link')}查出處 · ${esc(c.source)}</a>` : '';

  const BLUFF_PROMPTS = [
    '給它一個發明人：說出全名，再補一個他的怪習慣。',
    '講一個你「親眼看過」的場景，越日常越好。',
    '丟一個精確的數字。37% 比「很多」可信一百倍。',
    '說這是哪個國家的說法，再補一個當地細節。',
    '先講它拿來幹嘛，再講一個用錯的糗事。',
    '假裝你是看紀錄片學到的，順便講片名。',
    '用「其實它跟……有關」開頭，然後轉個彎。',
    '說它的由來是一個誤會，誤會越蠢越好。'
  ];
  const HONEST_TIPS = '用自己的話講，別照念。';
  // Text around a face-down card must not depend on the role, or a glance gives it away.
  const SAME_FOR_ALL = '翻牌前先確認沒人在看你的螢幕。';

  // ---------- sound & haptics ----------
  const Sound = (() => {
    let ctx = null;
    const ac = () => {
      if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    };
    function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
      const a = ac(); if (!a) return;
      const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    function swish(dur = 0.09, vol = 0.18, when = 0, freq = 2400) {
      const a = ac(); if (!a) return;
      const t = a.currentTime + when, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
      src.connect(f).connect(g).connect(a.destination); src.start(t);
    }
    const lib = {
      flip: () => swish(0.08, 0.22),
      deal: () => [0, 0.1, 0.2, 0.3].forEach(t => swish(0.07, 0.16, t, 2000 + t * 900)),
      tick: () => tone(1046, 0.05, 'square', 0.04),
      turn: () => { tone(660, 0.12, 'triangle', 0.12); tone(990, 0.18, 'triangle', 0.1, 0.1); },
      ding: () => { tone(784, 0.3, 'triangle', 0.16); tone(1175, 0.5, 'triangle', 0.12, 0.12); },
      fooled: () => { tone(392, 0.2, 'sawtooth', 0.05); tone(370, 0.2, 'sawtooth', 0.05, 0.2); tone(349, 0.45, 'sawtooth', 0.05, 0.4); },
      fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, i * 0.13)),
      pop: () => tone(880, 0.06, 'sine', 0.08)
    };
    return {
      play(name) { if (!prefs.sound) return; try { lib[name]?.(); } catch { /* audio blocked */ } },
      unlock() { if (prefs.sound) try { ac(); } catch { /* ignore */ } }
    };
  })();
  const buzz = ms => { try { navigator.vibrate?.(ms); } catch { /* unsupported */ } };

  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch { wakeLock = null; }
  }

  // ---------- toasts & reactions ----------
  function toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = text;
    $fx.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3100);
  }
  function floatReaction(fromId, value) {
    const seatEl = document.querySelector(`[data-seat="${CSS.escape(fromId)}"]`);
    const el = document.createElement('div');
    el.className = 'react-bubble';
    el.textContent = value;
    const r = seatEl?.getBoundingClientRect();
    el.style.left = (r ? r.left + r.width / 2 : innerWidth / 2) + 'px';
    el.style.top = (r ? r.bottom : 120) + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1800);
    Sound.play('pop');
  }

  // ---------- app state ----------
  const ui = {
    page: 'home',           // home | entry | room | local-setup | local
    entry: 'create',        // create | join
    server: NO_SERVER ? false : null,
    code: new URLSearchParams(location.search).get('room')?.toUpperCase().slice(0, 4) || '',
    error: '',
    busy: false,
    practice: Math.floor(Math.random() * BANK.practice.length),
    practiceFlip: false,
    practiceBluff: false,
    pick: null,
    lastKey: '',
    peekOpen: false
  };
  const net = { code: '', token: '', view: null, es: null, failures: 0, skew: 0 };
  let local = ls.get(KEYS.local, null);
  if (local && (!local.state || !local.state.players)) local = null;

  // ---------- rendering primitives ----------
  function mount(kind, html) {
    if ($app.dataset.kind !== kind) {
      $app.dataset.kind = kind;
      $app.innerHTML = html;
      window.scrollTo(0, 0);
      return true;
    }
    return false;
  }
  function patch(id, html) {
    const el = document.getElementById(id);
    if (el && el._h !== html) { el._h = html; el.innerHTML = html; return true; }
    return false;
  }
  function page(html) {
    $app.dataset.kind = 'page:' + ui.page;
    $app.innerHTML = html;
  }

  function topbar() {
    return `<header class="top"><div class="wrap nav">
      <button type="button" class="brand" data-act="home" aria-label="回首頁"><span class="brandmark" aria-hidden="true">?</span><span>瞎掰俱樂部<small>BLUFFOLOGY</small></span></button>
      <nav aria-label="遊戲資訊">${btn('rules', icon('book') + '<span>規則</span>', 'navbtn')}${btn('decks', icon('cards') + '<span>題庫</span>', 'navbtn')}${btn('sound', icon(prefs.sound ? 'sound' : 'mute'), 'navbtn icon-only', `aria-label="${prefs.sound ? '關閉音效' : '開啟音效'}"`)}</nav>
    </div></header>`;
  }

  // ---------- home ----------
  function homePage() {
    const c = BANK.practice[ui.practice];
    const saved = net.code && net.token;
    const onlineReady = ui.server === true;
    const onlineNote = ui.server === false
      ? `<p class="note">${NO_SERVER ? '圍成一圈，一支手機照座位傳著看。不用下載、不用註冊。' : '目前連不上線上房間，先用一支手機同桌玩吧。'}</p>` : '';
    const continueLocal = local && local.state.phase !== 'final';
    return `${topbar()}<main class="wrap home">
      <section class="hero">
        <div class="hero-text">
          <p class="eyebrow">${icon('users')} 3–10 人・${NO_SERVER ? '一支手機就能玩' : '線上或同桌'}・派對推理</p>
          <h1>誰是<br><span>瞎掰王？</span></h1>
          <p class="hero-copy"><span>一個名字很三小的怪詞，</span><span>一桌人各說各話。</span><br><span>只有一個人，</span><span>真的知道答案。</span></p>
          ${ui.server === false ? `<div class="hero-cta">
            ${continueLocal ? btn('local-resume', icon('play') + '繼續上一局', 'btn big') : ''}
            ${btn('local-setup', icon('phone') + (continueLocal ? '開新的一局' : '開始玩'), continueLocal ? 'btn ghost big' : 'btn big')}
          </div>` : `<div class="hero-cta">
            ${saved ? btn('rejoin', icon('play') + `回到房間 ${esc(net.code)}`, 'btn big') : ''}
            ${btn('create', icon('globe') + '開一間線上房', saved ? 'btn ghost big' : 'btn big', onlineReady ? '' : 'disabled')}
            ${btn('join', icon('link') + '輸入代碼加入', 'btn ghost big', onlineReady ? '' : 'disabled')}
          </div>
          <div class="hero-sub">
            ${continueLocal ? btn('local-resume', icon('phone') + '繼續同桌局', 'link') : ''}
            ${btn('local-setup', icon('phone') + '只有一支手機？同桌傳著玩', 'link')}
          </div>`}
          ${onlineNote}
        </div>
        <div class="hero-art"><img src="./hero.webp" alt="長鼻子的說書人和拿放大鏡的偵探，各執一張牌。"></div>
      </section>

      <div class="home-grid">
        <section class="panel warm">
          <div class="panel-head"><span class="tile">${icon('cards')}</span><h2>先抽一張暖身</h2></div>
          <div class="flipcard ${ui.practiceFlip ? 'flipped' : ''}">
            <button type="button" class="flip-inner" data-act="practice-flip" aria-label="${ui.practiceFlip ? '蓋回題目' : '翻牌看真相'}">
              <span class="face front"><span class="tc-top"><span>暖身卡</span><span>瞎掰俱樂部</span></span><span class="tc-term" data-len="${termLen(c.term)}">${esc(c.term)}</span>${domainsOf(c).length ? `<span class="tc-dirs">${domainsOf(c).map(d => `<span>${esc(d)}</span>`).join('')}</span>` : ''}<span class="tc-foot">點一下翻牌看真相</span></span>
              <span class="face back"><span class="tc-top"><span>${esc(c.category)}</span><span>真相</span></span><span class="back-term">${esc(c.term)}</span><span class="back-answer">${esc(c.answer)}</span>${c.insight ? `<span class="back-insight">${icon('bulb')}${esc(c.insight)}</span>` : ''}</span>
            </button>
          </div>
          ${ui.practiceBluff ? `<div class="bubble"><b>瞎掰示範（虛構）</b>${esc(c.bluff)}</div>` : ''}
          <div class="row gap">${btn('practice-bluff', ui.practiceBluff ? '收起掰法' : '看個掰法', 'chip')}${btn('practice-next', icon('shuffle') + '換一張', 'chip')}${ui.practiceFlip ? sourceLink(c) : ''}</div>
        </section>

        <section class="panel">
          <div class="panel-head"><span class="tile coral">${icon('play')}</span><h2>一回合怎麼玩</h2></div>
          ${stepsHtml()}
        </section>
      </div>

      <section class="shelf">
        <div class="shelf-head"><h2>${BANK.cards.length} 張題卡・${BANK.decks.length} 個牌組</h2><p>名字三小，背後都是真的。揭曉時講給你聽，還附上可以查證的出處。</p></div>
        <div class="decks">${BANK.decks.map(d => `<article class="deckbox" style="--deck:${d.color}">
          <div class="deckbox-top"><b>${esc(d.name)}</b><span>${d.count} 張</span></div>
          <p>${esc(d.blurb)}</p>
          <ul>${d.sample.slice(0, 4).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        </article>`).join('')}</div>
      </section>
      <footer class="foot">瞎掰俱樂部 · 每張題卡揭曉後都能查出處</footer>
    </main>`;
  }

  function stepsHtml() {
    return `<ol class="steps">
      <li><span class="n">1</span><div><b>想想抽一張怪詞</b><span>每回合輪一個人當「想想」，負責猜。怪詞旁有三個領域，真相就在其中一個。</span></div></li>
      <li><span class="n">2</span><div><b>其他人偷看身分牌</b><span>只有一位是<em class="t-honest">老實人</em>，拿到真正意思；其他人都是<em class="t-bluff">瞎掰人</em>。</span></div></li>
      <li><span class="n">3</span><div><b>輪流一本正經地解釋</b><span>想想可以追問：「什麼時候會用到？」</span></div></li>
      <li><span class="n">4</span><div><b>想想指認老實人</b><span>猜對：想想和老實人各 +1。猜錯：被選中的瞎掰人 +2。</span></div></li>
    </ol>`;
  }

  // ---------- entry (create / join) ----------
  function entryPage() {
    const join = ui.entry === 'join';
    return `${topbar()}<main class="wrap narrow">
      <section class="sheet">
        <div class="sheet-head"><span class="tag">${icon(join ? 'link' : 'globe')} ${join ? '加入房間' : '開新房間'}</span>${btn('home', '回首頁', 'link')}</div>
        <h1>${join ? '輸入房間代碼' : '你要怎麼稱呼？'}</h1>
        <p class="quiet">${join ? '代碼是四個英文字母，問開房的朋友。' : '開好房間後，把代碼或連結丟給朋友，大家用自己的手機加入。'}</p>
        <form class="form" data-form="${join ? 'join' : 'create'}" autocomplete="off">
          ${join ? `<label class="field"><span>房間代碼</span><input class="code-input" name="code" inputmode="latin" autocapitalize="characters" maxlength="4" placeholder="ABCD" value="${esc(ui.code)}" required></label>` : ''}
          <label class="field"><span>你的暱稱</span><input name="name" maxlength="10" placeholder="例如：阿瞎" value="${esc(prefs.name)}" required></label>
          <p class="error" role="alert">${esc(ui.error)}</p>
          <button class="btn big" type="submit" ${ui.busy ? 'disabled' : ''}>${icon(join ? 'play' : 'globe')}${ui.busy ? '連線中…' : join ? '入座' : '開房間'}</button>
        </form>
      </section>
    </main>`;
  }

  // ---------- settings (shared by online lobby & local setup) ----------
  function settingsHtml(st, editable, players) {
    const seg = (key, options) => `<div class="seg" role="group">${options.map(([val, label]) =>
      `<button type="button" class="seg-btn ${st[key] === val ? 'on' : ''}" data-act="set" data-key="${key}" data-val="${val}" aria-pressed="${st[key] === val}" ${editable ? '' : 'disabled'}>${label}</button>`).join('')}</div>`;
    const decksOn = st.decks || allDecks();
    const total = BANK.cards.filter(c => decksOn.includes(c.deck)).length;
    return `<div class="settings">
      <div class="set-row"><div><b>玩幾圈</b><span>每一圈，每個人都當一次想想${players ? `（共 ${players * st.cycles} 回合）` : ''}</span></div>${seg('cycles', [[1, '1 圈'], [2, '2 圈'], [3, '3 圈']])}</div>
      <div class="set-row"><div><b>發言沙漏</b><span>每人發言的倒數秒數，時間到只會提醒，不會強制。</span></div>${seg('talkSeconds', [[0, '不計時'], [30, '30 秒'], [45, '45 秒'], [60, '60 秒']])}</div>
      <div class="set-deck"><div class="set-deck-head"><b>牌組</b><span>已選 ${decksOn.length} 組・${total} 張</span></div>
        <div class="deck-chips">${BANK.decks.map(d => {
          const on = decksOn.includes(d.name);
          return `<button type="button" class="deck-chip ${on ? 'on' : ''}" style="--deck:${d.color}" data-act="deck" data-name="${esc(d.name)}" aria-pressed="${on}" ${editable ? '' : 'disabled'}><i>${on ? icon('check') : ''}</i><b>${esc(d.name)}</b><small>${d.count}</small></button>`;
        }).join('')}</div>
      </div>
    </div>`;
  }

  // ---------- online lobby ----------
  const LOBBY = `<div id="l-top"></div><main class="wrap lobby">
    <section class="sheet roomcard" id="l-invite"></section>
    <section class="sheet" id="l-members"></section>
    <section class="sheet" id="l-settings"></section>
  </main>`;
  function renderLobby(v) {
    mount('lobby', LOBBY);
    const meHost = v.host === v.you;
    const online = v.members.filter(m => m.online);
    patch('l-top', topbar());
    patch('l-invite', `<div class="sheet-head"><span class="tag">${icon('globe')} 線上房間</span>${btn('leave', icon('door') + '離開', 'link')}</div>
      <div class="invite">
        <div class="code-block"><span>房間代碼</span><strong aria-label="房間代碼 ${[...v.code].join(' ')}">${esc(v.code)}</strong>
          <div class="row gap">${btn('copy-link', icon('link') + '複製邀請連結', 'chip')}${navigator.share ? btn('share', icon('share') + '分享', 'chip') : ''}</div>
          <p class="tiny">${esc(shareLink(v.code))}</p>
        </div>
        <div class="qr" id="qr" aria-label="加入房間的 QR code"></div>
      </div>`);
    drawQr(v.code);
    patch('l-members', `<div class="section-row"><h2>入座的人 <small>${online.length}/10</small></h2>${online.length < 3 ? '<span class="pill warn">還差 ' + (3 - online.length) + ' 人</span>' : '<span class="pill ok">人數夠了</span>'}</div>
      <ul class="members">${v.members.map(m => `<li class="${m.online ? '' : 'off'}">
        ${avatar(m)}<span class="m-name">${esc(m.name)}${m.id === v.you ? ' <em>你</em>' : ''}</span>
        ${m.id === v.host ? `<span class="pill host">${icon('crown')}房主</span>` : ''}
        ${m.online ? '' : '<span class="pill">離線</span>'}
        ${m.id === v.you ? btn('me-edit', '改名／換色', 'chip') : ''}
        ${meHost && m.id !== v.you ? btn('kick', icon('close'), 'iconbtn small', `data-id="${esc(m.id)}" aria-label="請 ${esc(m.name)} 離開"`) : ''}
      </li>`).join('')}</ul>`);
    patch('l-settings', `<div class="section-row"><h2>遊戲設定</h2>${meHost ? '' : '<span class="pill">只有房主能改</span>'}</div>
      ${settingsHtml(v.settings, meHost, online.length)}
      <p class="error" role="alert">${esc(ui.error)}</p>
      <div class="actions">${meHost
        ? btn('start', icon('cards') + `發牌開局（${online.length} 人）`, 'btn big', online.length < 3 ? 'disabled' : '')
        : `<p class="waiting"><span class="dots"><i></i><i></i><i></i></span>等房主開局…</p>`}</div>`);
  }

  function meModal() {
    const v = net.view, me = v.members.find(m => m.id === v.you);
    modal('改名／換色', `<form class="form" data-form="rename"><label class="field"><span>暱稱</span><input name="name" maxlength="10" value="${esc(me?.name || '')}"></label><button class="btn" type="submit">改名</button></form>
      <h3>代表色</h3><div class="swatches">${COLORS.map((c, i) => {
        const taken = v.members.some(m => m.color === i && m.id !== v.you);
        return `<button type="button" class="swatch ${me?.color === i ? 'on' : ''}" style="--c:${c}" data-act="color" data-val="${i}" ${taken ? 'disabled' : ''} aria-label="顏色 ${i + 1}${taken ? '（有人選了）' : ''}"></button>`;
      }).join('')}</div>`);
  }

  function shareLink(code) {
    const u = new URL(location.href);
    u.search = '?room=' + code;
    u.hash = '';
    return u.toString();
  }

  let qrLoading = null;
  function drawQr(code) {
    const el = document.getElementById('qr');
    if (!el || el.dataset.code === code) return;
    const paint = () => {
      try {
        const qr = window.qrcode(0, 'M');
        qr.addData(shareLink(code));
        qr.make();
        el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
        el.dataset.code = code;
      } catch { el.remove(); }
    };
    if (window.qrcode) return paint();
    if (!qrLoading) {
      qrLoading = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
        s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
      });
    }
    qrLoading.then(paint, () => el.remove());
  }

  // ---------- the table ----------
  // ctx: { mode, me, host, canRun, v, local }
  const TABLE = `<div class="table">
    <header class="tbar" id="r-bar"></header>
    <div class="seats" id="r-seats"></div>
    <section class="stage" id="r-stage" aria-live="polite"></section>
    <div class="actbar" id="r-actions"></div>
    <div class="dock" id="r-dock"></div>
  </div>
  <div class="peek-layer" id="peek-layer" aria-hidden="true"></div>`;

  const nameOf = (v, id) => esc(v.players.find(p => p.id === id)?.name || '某人');
  const playerOf = (v, id) => v.players.find(p => p.id === id);

  function tableBar(ctx) {
    const v = ctx.v;
    const where = ctx.mode === 'online' ? `<span class="tb-room">${icon('globe')}${esc(net.code)}</span>` : `<span class="tb-room">${icon('phone')}同桌</span>`;
    const turn = v.phase === 'final' ? '最終結算' : `第 ${v.turn}<small>／${v.rounds}</small> 回合`;
    return `<div class="tb-left">${where}<span class="tb-turn">${turn}</span></div>
      <div class="tb-right">${btn('sound', icon(prefs.sound ? 'sound' : 'mute'), 'tbtn', `aria-label="${prefs.sound ? '關閉音效' : '開啟音效'}"`)}${btn('menu', icon('menu'), 'tbtn', 'aria-label="選單"')}</div>`;
  }

  function seatsHtml(ctx) {
    const v = ctx.v, r = v.round;
    const list = v.phase === 'final' ? v.players : v.players.filter(p => !p.gone);
    return list.map(p => {
      const tags = [];
      let cls = 'seat';
      if (r && r.judge === p.id) { tags.push(`<span class="st judge">${icon('search')}想想</span>`); cls += ' is-judge'; }
      if (r && v.phase === 'talk' && r.speakers[r.speaker] === p.id) { tags.push(`<span class="st talk">${icon('mic')}發言</span>`); cls += ' is-talking'; }
      if (r && v.phase === 'deal' && r.speakers.includes(p.id)) tags.push(r.peeked.includes(p.id) ? `<span class="st ok">${icon('check')}看好了</span>` : '<span class="st wait">看牌中</span>');
      if (r && v.phase === 'reveal' && r.truth === p.id) { tags.push('<span class="st honest">老實人</span>'); cls += ' is-truth'; }
      if (r && v.phase === 'reveal' && r.choice === p.id && r.choice !== r.truth) { tags.push('<span class="st bluff">瞎掰成功</span>'); cls += ' is-fooler'; }
      if (r && !r.speakers.includes(p.id) && r.judge !== p.id && v.phase !== 'final') tags.push('<span class="st">下回合加入</span>');
      if (ctx.mode === 'online' && p.id === ctx.me) cls += ' is-me';
      const offline = ctx.mode === 'online' && !ctx.members?.find(m => m.id === p.id)?.online;
      if (offline) cls += ' is-off';
      const gain = v.phase === 'reveal' ? r?.delta?.[p.id] || 0 : 0;
      const delta = gain ? `<span class="delta">+${gain}</span>` : '';
      // During the reveal the old score stays up until the stamp lands, so the seats don't spoil it.
      const chip = gain ? `<span class="chips bump" aria-label="${p.score} 分"><b class="o">${p.score - gain}</b><b class="n">${p.score}</b></span>` : `<span class="chips" aria-label="${p.score} 分"><b>${p.score}</b></span>`;
      return `<div class="${cls}" data-seat="${esc(p.id)}">${avatar(p)}<span class="seat-name">${esc(p.name)}${ctx.mode === 'online' && p.id === ctx.me ? '<em>你</em>' : ''}</span>${chip}${delta}<span class="seat-tags">${tags.join('')}</span></div>`;
    }).join('');
  }

  function termCard(v, extra = '') {
    const r = v.round;
    const dirs = r.directions?.length
      ? `<div class="tc-dirs">${r.directions.map(d => `<span>${esc(d)}</span>`).join('')}</div><p class="tc-hint">三個領域，只有一個是真的</p>` : '';
    return `<div class="term-card ${extra}" data-key="${esc(r.term)}">
      <div class="tc-top"><span>No.${String(r.no || 0).padStart(3, '0')}</span><span>瞎掰俱樂部</span></div>
      <h2 class="tc-term" data-len="${termLen(r.term)}">${esc(r.term)}</h2>
      ${dirs}
      <div class="tc-foot">${icon('search')}想想：${nameOf(v, r.judge)}</div>
    </div>`;
  }

  function idCard(v, role, secret, who, opts = {}) {
    const honest = role === 'honest';
    const prompt = BLUFF_PROMPTS[hashOf((v.round?.term || '') + who) % BLUFF_PROMPTS.length];
    const front = honest
      ? `<span class="face front honest"><span class="role">老實人</span><span class="role-sub">只有你知道真相</span>
          <span class="role-answer">${esc(secret?.answer)}</span>
          ${secret?.detail ? `<span class="role-detail"><b>被追問時可以說：</b>${esc(secret.detail)}</span>` : ''}
          <span class="role-foot">${opts.once ? '記住重點，等一下看不到了' : HONEST_TIPS}${secret?.category ? '・領域：' + esc(secret.category) : ''}</span></span>`
      : `<span class="face front bluffer"><span class="role">瞎掰人</span><span class="role-sub">沒人知道你不知道</span>
          <span class="role-answer">把「${esc(v.round?.term)}」掰得像真的，騙想想選你。</span>
          <span class="role-detail"><b>掰法靈感：</b>${esc(prompt)}</span>
          <span class="role-foot">被選中＝你 +2 分</span></span>`;
    return `<button type="button" class="idcard ${opts.mini ? 'mini' : ''}" data-peek="${opts.mini ? 'layer' : 'self'}" aria-label="按住或點一下翻開你的身分牌">
      <span class="idcard-inner">
        <span class="face back"><span class="back-mark">?</span><span class="back-label">${opts.mini ? '我的身分牌' : '你的身分牌'}</span><span class="back-hint">${opts.mini ? '按住偷看' : '按住偷看・點一下翻開'}</span></span>
        ${front}
      </span>
    </button>`;
  }

  function stageHtml(ctx) {
    const v = ctx.v, r = v.round;
    const note = v.note ? `<p class="table-note">${esc(v.note)}</p>` : '';
    if (v.phase === 'final') return finalHtml(ctx);
    if (v.phase === 'topic') {
      const lead = ctx.mode === 'local'
        ? `<p class="stage-lead">全桌一起看題目。<b>${nameOf(v, r.judge)}</b> 當想想。<br>有人聽過這個詞？換一張。</p>`
        : ctx.role === 'judge' ? '<p class="stage-lead">你是這回合的<b>想想</b>。把題目念出來，確認沒人聽過，再發身分牌。</p>'
          : ctx.role === 'watch' ? '<p class="stage-lead">你這回合在旁觀，下一回合會加入。</p>'
            : `<p class="stage-lead">聽過這個詞嗎？聽過就按「我聽過」，會偷偷換一張，不會說是誰。</p>`;
      return `${note}${termCard(v, 'deal-in')}${lead}`;
    }
    if (v.phase === 'deal') {
      if (ctx.mode === 'local') return localHandoff(ctx);
      if (ctx.role === 'judge') {
        const done = r.peeked.length, total = r.speakers.length;
        return `${termCard(v, 'small')}<div class="wait-card"><div class="mini-deck">${r.speakers.map(id => `<span class="${r.peeked.includes(id) ? 'seen' : ''}"></span>`).join('')}</div>
          <p>大家正在偷看身分牌…<b>${done}／${total}</b></p><p class="quiet">想一下等等要怎麼追問。</p></div>`;
      }
      if (ctx.role === 'watch') return `${termCard(v, 'small')}<p class="stage-lead">大家正在看身分牌。</p>`;
      return `${termCard(v, 'small strip')}<div class="deal-zone">${idCard(v, ctx.role, ctx.secret, ctx.me)}</div><p class="stage-lead small">${SAME_FOR_ALL}</p>`;
    }
    if (v.phase === 'talk') {
      const cur = r.speakers[r.speaker];
      const allDone = r.speaker >= r.speakers.length;
      const deadline = v.talkSeconds && !allDone ? r.speakerAt + v.talkSeconds * 1000 : 0;
      const order = `<ol class="order">${r.speakers.map((id, i) => `<li class="${i < r.speaker ? 'done' : i === r.speaker ? 'now' : ''}">${avatar(playerOf(v, id), 'sm')}<span>${nameOf(v, id)}</span>${i < r.speaker ? icon('check') : i === r.speaker ? icon('mic') : ''}</li>`).join('')}</ol>`;
      const spotlight = allDone
        ? `<div class="spot done"><b>大家都講完了</b><span>${ctx.role === 'judge' || ctx.mode === 'local' ? '還有疑問就追問，準備好就指認。' : '想想正在考慮要不要再追問…'}</span></div>`
        : `<div class="spot ${cur === ctx.me ? 'mine' : ''}">${avatar(playerOf(v, cur), 'lg')}<div><b>${cur === ctx.me ? '輪到你了！' : nameOf(v, cur) + ' 發言中'}</b><span>${cur === ctx.me ? '一本正經地講。' : '想想可以隨時追問。'}</span></div>${deadline ? `<span class="hourglass" data-deadline="${deadline}" data-total="${v.talkSeconds}"><svg viewBox="0 0 36 36"><circle class="hg-bg" cx="18" cy="18" r="15.9"/><circle class="hg-fg" cx="18" cy="18" r="15.9"/></svg><b>${v.talkSeconds}</b></span>` : ''}</div>`;
      return `${termCard(v, 'small')}${spotlight}${order}`;
    }
    if (v.phase === 'vote') {
      if (ctx.role === 'judge' || ctx.mode === 'local') {
        return `${termCard(v, 'small')}<h3 class="stage-title">${ctx.mode === 'local' ? nameOf(v, r.judge) + '，' : ''}誰是老實人？</h3>
          <div class="suspects">${r.speakers.map(id => {
            const p = playerOf(v, id);
            return `<button type="button" class="suspect ${ui.pick === id ? 'on' : ''}" data-act="pick" data-id="${esc(id)}" aria-pressed="${ui.pick === id}">${avatar(p, 'lg')}<b>${esc(p?.name)}</b><span>${ui.pick === id ? '就是你？' : '點選'}</span></button>`;
          }).join('')}</div>`;
      }
      return `${termCard(v, 'small')}<div class="suspense"><div class="spotlight-beam"></div><p><b>${nameOf(v, r.judge)}</b> 正在指認老實人…</p><p class="quiet">${ctx.role === 'honest' ? '你是老實人，祈禱吧。' : ctx.role === 'bluffer' ? '保持表情。' : ''}</p></div>`;
    }
    if (v.phase === 'reveal') return revealHtml(ctx);
    return '';
  }

  function revealHtml(ctx) {
    const v = ctx.v, r = v.round, c = r.card || {};
    const correct = r.choice === r.truth;
    const vibe = VIBE[c.vibe];
    const deltas = Object.entries(r.delta || {}).map(([id, n]) => `<span class="dchip">${avatar(playerOf(v, id), 'sm')}${nameOf(v, id)} <b>+${n}</b></span>`).join('');
    return `<div class="reveal">
      <p class="rv-line a1">${icon('search')} ${nameOf(v, r.judge)} 指認了</p>
      <div class="rv-pick a2">${avatar(playerOf(v, r.choice), 'xl')}<b>${nameOf(v, r.choice)}</b></div>
      <div class="rv-stamp a3 ${correct ? 'good' : 'bad'}">${correct ? '老實人！' : '瞎掰人！'}</div>
      <p class="rv-sub a3b">${correct ? `想想識破了！${nameOf(v, r.judge)} 和 ${nameOf(v, r.truth)} 各 +1` : `被騙了！真正的老實人是 <b>${nameOf(v, r.truth)}</b>`}</p>
      <article class="truth a4" style="--deck:${deckColor(c.deck)}">
        <div class="truth-top"><span>No.${String(c.no || 0).padStart(3, '0')} · ${esc(c.deck || '')}</span>${vibe ? `<span class="vibe ${vibe.cls}" title="${vibe.title}">${vibe.label}</span>` : ''}</div>
        <h2>${esc(c.term)}</h2>
        ${c.original ? `<p class="orig">${esc(c.original)}</p>` : ''}
        <p class="cat"><span>${esc(c.category)}</span>${(c.decoys || []).map(d => `<s>${esc(d)}</s>`).join('')}</p>
        <p class="ans">${esc(c.answer)}</p>
        ${c.detail ? `<p class="det">${esc(c.detail)}</p>` : ''}
        ${c.insight ? `<p class="ins">${icon('bulb')}<span>${esc(c.insight)}</span></p>` : ''}
        ${sourceLink(c)}
      </article>
      <div class="rv-deltas a5">${deltas}</div>
    </div>`;
  }

  function finalHtml(ctx) {
    const v = ctx.v;
    const st = v.standings || [];
    const top = st[0]?.score ?? 0;
    const champs = st.filter(p => p.score === top);
    const podium = st.slice(0, 3);
    const order = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium;
    return `<div class="final">
      ${v.note ? `<p class="table-note">${esc(v.note)}</p>` : ''}
      <p class="final-kicker">${icon('cup')} 本桌${champs.length > 1 ? '並列' : ''}瞎掰王</p>
      <h2 class="final-name">${champs.map(p => esc(p.name)).join('、')}</h2>
      <div class="podium">${order.map(p => {
        const place = st.indexOf(p) + 1;
        const rank = st.filter(x => x.score > p.score).length + 1; // 同分同名次
        return `<div class="pod p${place}">${avatar(p, 'lg')}<b>${esc(p.name)}</b><div class="pod-block"><span>${rank}</span><em>${p.score} 分</em></div></div>`;
      }).join('')}</div>
      ${v.awards?.length ? `<div class="awards">${v.awards.map(a => `<div class="award"><span class="award-title">${icon('star')}${esc(a.title)}</span><b>${a.ids.map(id => nameOf(v, id)).join('、')}</b><small>${a.count} ${esc(a.unit)}</small></div>`).join('')}</div>` : ''}
      ${st.length > 3 ? `<ol class="rest" start="4">${st.slice(3).map(p => `<li>${avatar(p, 'sm')}${esc(p.name)}<b>${p.score} 分</b></li>`).join('')}</ol>` : ''}
      ${v.recap?.length ? `<details class="recap"><summary>這局出現過的題目（${v.recap.length}）</summary><ul>${v.recap.map(h => `<li><details><summary><b>${esc(h.term)}</b><span class="${h.choice === h.truth ? 'ok' : 'no'}">${h.choice === h.truth ? '被識破' : '騙成功'}</span></summary><p>${esc(h.card?.answer)}</p>${h.card?.insight ? `<p class="quiet">${esc(h.card.insight)}</p>` : ''}${sourceLink(h.card)}</details></li>`).join('')}</ul></details>` : ''}
    </div>`;
  }

  // Bottom action bar: only the buttons this seat may press.
  function actionsHtml(ctx) {
    const v = ctx.v, r = v.round, run = ctx.canRun, online = ctx.mode === 'online';
    const reactions = online && ['talk', 'vote', 'reveal'].includes(v.phase)
      ? `<div class="reacts">${['笑死', '好扯', '懷疑', '有料', '拍手', '冷'].map(x => btn('react', x, 'react', `data-val="${x}"`)).join('')}</div>` : '';
    let main = '';
    switch (v.phase) {
      case 'topic':
        if (run) main = btn('deal', icon('cards') + '發身分牌', 'btn gold big') + btn(online ? 'swap' : 'know', icon('shuffle') + (online ? '換一張' : '有人聽過，換一張'), 'btn ghost-dark', v.canSwap ? '' : 'disabled');
        else if (ctx.role !== 'watch') main = btn('know', icon('ear') + '我聽過這個詞', 'btn ghost-dark', v.canSwap ? '' : 'disabled');
        break;
      case 'deal':
        if (online && run) {
          const left = r.speakers.length - r.peeked.length;
          main = btn('talk', icon('mic') + (left ? `開始發言（${left} 人還沒看）` : '大家看好了，開始發言'), left ? 'btn ghost-dark big' : 'btn gold big');
        }
        break;
      case 'talk': {
        const allDone = r.speaker >= r.speakers.length;
        const cur = r.speakers[r.speaker];
        if (run) main = allDone ? btn('vote', icon('search') + '我要指認了', 'btn gold big') : btn('next', icon('next') + (cur === ctx.me ? '我講完了' : '下一位'), 'btn gold big') + btn('vote', '直接指認', 'btn ghost-dark');
        else if (cur === ctx.me) main = btn('next', icon('check') + '我講完了', 'btn gold big');
        break;
      }
      case 'vote':
        if (ctx.role === 'judge' || (!online && run)) main = btn('confirm-pick', icon('search') + (ui.pick ? `就是你了，${nameOf(v, ui.pick)}！` : '先選一個人'), 'btn gold big', ui.pick ? '' : 'disabled') + (online ? '' : btn('talk-more', '再追問一下', 'btn ghost-dark'));
        break;
      case 'reveal': {
        const mine = online ? net.view?.myRating : ls.get(KEYS.ratings, {})[r.term];
        const rate = `<div class="rate"><span>這題好掰嗎？</span>${[['fun', '好掰'], ['obvious', '太好猜'], ['stuck', '掰不出來']].map(([k, label]) => btn('rate', label, 'rate-btn' + (mine === k ? ' on' : ''), `data-val="${k}" aria-pressed="${mine === k}"`)).join('')}</div>`;
        main = rate + (run ? btn('advance', v.turn >= v.rounds ? icon('cup') + '看最終排名' : icon('next') + '下一回合', 'btn gold big') : `<p class="waiting light"><span class="dots"><i></i><i></i><i></i></span>等想想按下一回合</p>`);
        break;
      }
      case 'final':
        main = online
          ? (ctx.isHost ? btn('lobby', icon('refresh') + '回房間，再來一局', 'btn gold big') : '<p class="waiting light">等房主決定要不要再來一局</p>') + btn('leave', icon('door') + '離開房間', 'btn ghost-dark')
          : btn('local-again', icon('refresh') + '原班人馬再一局', 'btn gold big') + btn('home', '回首頁', 'btn ghost-dark');
        break;
    }
    return `<div class="act-main">${main}</div>${reactions}`;
  }

  function dockHtml(ctx) {
    const v = ctx.v;
    if (ctx.mode !== 'online' || !['talk', 'vote'].includes(v.phase)) return '';
    if (ctx.role !== 'honest' && ctx.role !== 'bluffer') return '';
    return idCard(v, ctx.role, ctx.secret, ctx.me, { mini: true });
  }

  function peekLayerHtml(ctx) {
    if (ctx.mode !== 'online' || !['talk', 'vote'].includes(ctx.v.phase) || !['honest', 'bluffer'].includes(ctx.role)) return '';
    return idCard(ctx.v, ctx.role, ctx.secret, ctx.me).replace('class="idcard ', 'class="idcard flipped static ');
  }

  // ---------- pass-and-play handoff ----------
  function localHandoff(ctx) {
    const v = ctx.v, r = v.round, h = local.handoff;
    const id = r.speakers[h.i];
    const p = playerOf(v, id);
    if (!h.ready) {
      return `${termCard(v, 'small')}<div class="handoff">
        <p class="ho-step">身分牌 ${h.i + 1}／${r.speakers.length}</p>
        <div class="ho-who">${avatar(p, 'xl')}<h3>把手機交給 <b>${esc(p.name)}</b></h3></div>
        <p class="quiet light">其他人先別看螢幕。</p>
      </div>`;
    }
    // v 是公開視角，揭曉前沒有 truth；身分要從這支手機上的完整狀態拿。
    const role = E.roleOf(local.state, id);
    const c = local.state.cards[r.term];
    const secret = role === 'honest' ? { category: c.category, answer: c.answer, detail: c.detail, original: c.original } : null;
    return `${termCard(v, 'small strip')}<div class="deal-zone">${idCard(v, role, secret, id, { once: true })}</div>`;
  }

  function localActions(ctx) {
    const v = ctx.v, r = v.round, h = local.handoff;
    if (v.phase !== 'deal') return actionsHtml(ctx);
    const id = r.speakers[h.i];
    const last = h.i + 1 >= r.speakers.length;
    return `<div class="act-main">${!h.ready
      ? btn('ho-ready', icon('eye') + `我是 ${nameOf(v, id)}，看身分`, 'btn gold big')
      : btn('ho-next', icon('lock') + (last ? '蓋牌，開始發言' : '看好了，蓋牌傳下去'), 'btn gold big', h.opened ? '' : 'disabled')}</div>`;
  }

  // ---------- table render ----------
  function tableCtx() {
    if (ui.page === 'room') {
      const rv = net.view, v = rv.match;
      return { mode: 'online', v, me: rv.you, isHost: rv.host === rv.you, role: v.role, secret: v.secret, members: rv.members,
        canRun: v.role === 'judge' || rv.host === rv.you };
    }
    const v = E.view(local.state, '__table__');
    return { mode: 'local', v, me: null, isHost: true, role: 'watch', canRun: true };
  }

  // 每張身分牌一樣大（大小不同會洩漏誰是老實人），所以是字去配合牌：從大字開始縮，縮到放得下。
  function fitCards() {
    document.querySelectorAll('.idcard:not(.mini) .front').forEach(face => {
      const text = face.querySelector('.role-answer'), foot = face.querySelector('.role-foot');
      for (let px = 18; px >= 11; px -= 0.5) {
        text.style.fontSize = px + 'px';
        if (foot.offsetTop + foot.offsetHeight <= face.clientHeight - 12) break;
      }
    });
  }
  window.addEventListener('resize', () => { if ($app.dataset.kind === 'table') fitCards(); });
  document.fonts?.ready.then(() => { if ($app.dataset.kind === 'table') fitCards(); });

  function renderTable() {
    const ctx = tableCtx();
    const fresh = mount('table', TABLE);
    const v = ctx.v;
    const key = v.phase + ':' + v.turn + ':' + (v.round?.term || '');
    if (key !== ui.lastKey) { onPhaseChange(ctx, ui.lastKey); ui.lastKey = key; }
    $app.querySelector('.table').dataset.phase = v.phase;
    patch('r-bar', tableBar(ctx));
    patch('r-seats', seatsHtml(ctx));
    patch('r-stage', stageHtml(ctx));
    patch('r-actions', ctx.mode === 'local' ? localActions(ctx) : actionsHtml(ctx));
    patch('r-dock', dockHtml(ctx));
    patch('peek-layer', peekLayerHtml(ctx));
    // 同桌模式輪到某人看牌時，收起座位列，把空間留給身分牌。
    $app.querySelector('.table').classList.toggle('is-peeking', ctx.mode === 'local' && v.phase === 'deal' && local.handoff.ready);
    fitCards();
    document.body.classList.toggle('on-table', true);
    if (fresh) keepAwake(true);
    tick();
  }

  function onPhaseChange(ctx, prevKey) {
    const v = ctx.v, r = v.round;
    ui.pick = null;
    closePeek();
    if (!prevKey) return;
    window.scrollTo(0, 0); // 上一個階段可能捲到下面
    if (v.phase === 'topic') Sound.play('flip');
    if (v.phase === 'deal') { Sound.play('deal'); if (ctx.mode === 'online' && ['honest', 'bluffer'].includes(ctx.role)) buzz(40); }
    if (v.phase === 'vote' && ctx.role === 'judge') buzz(30);
    if (v.phase === 'reveal') {
      setTimeout(() => { Sound.play(r.choice === r.truth ? 'ding' : 'fooled'); buzz(r.choice === r.truth ? 60 : [40, 60, 40]); }, prefersReduced() ? 0 : 1300);
      // On a phone the truth card lands below the fold; bring it up once the stamp has had its moment.
      setTimeout(() => {
        const card = document.querySelector('.truth');
        if (!card) return;
        const box = card.getBoundingClientRect();
        if (box.bottom > innerHeight) window.scrollTo({ top: scrollY + box.top - 70, behavior: prefersReduced() ? 'auto' : 'smooth' });
      }, prefersReduced() ? 50 : 2300);
    }
    if (v.phase === 'final') Sound.play('fanfare');
  }
  const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lastSpeakerKey = '';
  function watchSpeaker(ctx) {
    const r = ctx.v.round;
    if (ctx.mode !== 'online' || ctx.v.phase !== 'talk' || !r) return;
    const k = ctx.v.turn + ':' + r.speaker;
    if (k === lastSpeakerKey) return;
    lastSpeakerKey = k;
    if (r.speakers[r.speaker] === ctx.me) { Sound.play('turn'); buzz([60, 40, 60]); toast('輪到你發言了！', 'me'); }
  }

  // Hourglass countdown updates without re-rendering the stage.
  let lastTickSec = -1;
  function tick() {
    const el = document.querySelector('[data-deadline]');
    if (!el) return;
    const deadline = Number(el.dataset.deadline), total = Number(el.dataset.total);
    const now = Date.now() + (ui.page === 'room' ? net.skew : 0);
    const left = Math.max(0, Math.ceil((deadline - now) / 1000));
    el.querySelector('b').textContent = left || '時間到';
    el.classList.toggle('urgent', left <= 5);
    el.classList.toggle('over', left === 0);
    el.style.setProperty('--p', Math.max(0, Math.min(1, (deadline - now) / (total * 1000))));
    if (left !== lastTickSec) { if (left > 0 && left <= 5) Sound.play('tick'); lastTickSec = left; }
  }
  setInterval(tick, 250);

  // ---------- peeking ----------
  let peekTimer = null, peekStart = 0, peekEl = null;
  function openPeek(el) {
    peekEl = el;
    if (el.dataset.peek === 'layer') document.body.classList.add('peeking');
    else el.classList.add('flipped');
    Sound.play('flip');
    clearTimeout(peekTimer);
    // 忘了蓋牌的保險。答案最長 200 字，要留夠時間讀完。
    peekTimer = setTimeout(closePeek, 60000);
    markPeeked();
  }
  function closePeek() {
    clearTimeout(peekTimer);
    document.body.classList.remove('peeking');
    document.querySelectorAll('.idcard.flipped:not(.static)').forEach(x => x.classList.remove('flipped'));
    peekEl = null;
  }
  function isOpen(el) { return el.dataset.peek === 'layer' ? document.body.classList.contains('peeking') : el.classList.contains('flipped'); }
  function markPeeked() {
    if (ui.page === 'room') {
      const v = net.view?.match;
      if (v?.phase === 'deal' && !v.round.peeked.includes(net.view.you)) send('peek');
    } else if (ui.page === 'local' && local?.state.phase === 'deal' && local.handoff.ready && !local.handoff.opened) {
      local.handoff.opened = true;
      saveLocal();
      patch('r-actions', localActions(tableCtx()));
    }
  }
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-peek]');
    if (!el || e.button > 0) return;
    e.preventDefault();
    Sound.unlock();
    try { el.setPointerCapture(e.pointerId); } catch { /* not supported */ }
    if (isOpen(el)) { closePeek(); el._toggledClosed = true; return; }
    el._toggledClosed = false;
    peekStart = Date.now();
    openPeek(el);
  });
  const peekUp = e => {
    const el = e.target.closest('[data-peek]') || peekEl;
    if (!el || el._toggledClosed) return;
    if (Date.now() - peekStart > 380) closePeek(); // a hold: cover again on release
  };
  document.addEventListener('pointerup', peekUp);
  document.addEventListener('pointercancel', peekUp);
  document.addEventListener('keydown', e => {
    const el = e.target.closest?.('[data-peek]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); isOpen(el) ? closePeek() : openPeek(el); }
    if (e.key === 'Escape') closePeek();
  });
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-peek]')) e.preventDefault(); });

  // ---------- local (pass-and-play) ----------
  function saveLocal() { ls.set(KEYS.local, local); }
  function localSetupPage() {
    const names = prefs.names;
    const st = { cycles: prefs.cycles, talkSeconds: prefs.talkSeconds, decks: prefs.decks };
    return `${topbar()}<main class="wrap narrow">
      <section class="sheet">
        <div class="sheet-head"><span class="tag">${icon('phone')} 同桌模式</span>${btn('home', '回首頁', 'link')}</div>
        <h1>這桌有誰？</h1>
        <p class="quiet">照座位順序填，等一下手機就照這個順序傳。</p>
        <div class="section-row"><h2>玩家 <small>${names.length} 人</small></h2><div class="counter">${btn('local-minus', '−', 'iconbtn', `aria-label="減少玩家" ${names.length <= 3 ? 'disabled' : ''}`)}${btn('local-plus', '+', 'iconbtn', `aria-label="增加玩家" ${names.length >= 10 ? 'disabled' : ''}`)}</div></div>
        <div class="name-grid">${names.map((n, i) => `<label>${avatar({ name: n || String(i + 1), color: i })}<input data-name="${i}" maxlength="10" placeholder="玩家 ${i + 1}" value="${esc(n)}" aria-label="玩家 ${i + 1} 暱稱"></label>`).join('')}</div>
        <h2>遊戲設定</h2>
        ${settingsHtml(st, true, names.length)}
        <p class="error" role="alert">${esc(ui.error)}</p>
        <div class="actions start">${btn('local-start', icon('cards') + '抽第一題', 'btn big')}</div>
      </section>
    </main>`;
  }

  function localStart() {
    const players = prefs.names.map((n, i) => ({ id: 'p' + i, name: n.trim() || `玩家 ${i + 1}`, color: i }));
    if (new Set(players.map(p => p.name)).size !== players.length) { ui.error = '有暱稱重複了，換個名字吧。'; return render(); }
    const ratings = ls.get(KEYS.ratings, {});
    const avoid = Object.keys(ratings).filter(t => ratings[t] !== 'fun');
    try {
      const state = E.newMatch({ players, cards: BANK.cards, decks: prefs.decks, cycles: prefs.cycles, talkSeconds: prefs.talkSeconds, seen: ls.get(KEYS.seen, []), avoid });
      local = { state, handoff: { i: 0, ready: false, opened: false } };
    } catch (e) { ui.error = e.message; return render(); }
    ui.error = '';
    savePrefs();
    markSeen(local.state.round.term);
    saveLocal();
    go('local');
  }
  function markSeen(term) {
    const seen = ls.get(KEYS.seen, []);
    if (!seen.includes(term)) { seen.push(term); ls.set(KEYS.seen, seen.slice(-600)); }
  }
  function localDo(type, data = {}) {
    const s = local.state;
    const ok = (() => {
      switch (type) {
        case 'know': case 'swap': { const r = E.swap(s); if (r) { markSeen(s.round.term); toast('換了一張新題目'); } return r; }
        case 'deal': local.handoff = { i: 0, ready: false, opened: false }; return E.deal(s);
        case 'ho-ready': local.handoff.ready = true; local.handoff.opened = false; return true;
        case 'ho-next': {
          closePeek();
          local.handoff.i++;
          local.handoff.ready = false;
          local.handoff.opened = false;
          if (local.handoff.i >= s.round.speakers.length) { s.round.speakers.forEach(id => E.peek(s, id)); return E.talk(s); }
          return true;
        }
        case 'next': return E.nextSpeaker(s);
        case 'vote': return E.openVote(s);
        case 'talk-more': s.phase = 'talk'; return true;
        case 'pick': return E.pick(s, data.id);
        case 'advance': { const r = E.advance(s); if (s.phase === 'topic') markSeen(s.round.term); return r; }
        case 'skip': return E.skip(s);
        case 'end': return E.finish(s, '提前結算。');
        case 'rate': {
          const all = ls.get(KEYS.ratings, {});
          if (all[s.round.term] === data.val) delete all[s.round.term]; else all[s.round.term] = data.val;
          ls.set(KEYS.ratings, all);
          return true;
        }
      }
      return false;
    })();
    if (ok) { saveLocal(); render(); }
  }

  // ---------- online ----------
  async function apiCall(path, body) {
    const res = await fetch('./api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', ...(net.token ? { 'x-room-token': net.token } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) { const e = new Error(data.error || '連線失敗，再試一次。'); e.status = res.status; throw e; }
    return data;
  }

  async function probeServer() {
    if (NO_SERVER) return;
    try {
      const res = await fetch('./api/health', { cache: 'no-store' });
      ui.server = res.ok && (await res.json()).ok === true;
    } catch { ui.server = false; }
    if (ui.page === 'home') render();
  }

  function applyView(view) {
    if (!view || (net.view && view.rev < net.view.rev && view.code === net.view.code)) return;
    if (typeof view.now === 'number') net.skew = view.now - Date.now();
    net.view = view;
    if (ui.page === 'room') render();
  }

  function enterRoom(code, token, view) {
    net.code = code; net.token = token; net.view = null;
    ss.set(KEYS.room, { code, token });
    history.replaceState(null, '', '?room=' + code);
    applyView(view);
    ui.page = 'room';
    ui.error = '';
    connect();
    render();
  }

  function connect() {
    disconnect();
    if (!net.token) return;
    const es = new EventSource(`./api/rooms/${net.code}/stream?token=${encodeURIComponent(net.token)}`);
    net.es = es;
    es.addEventListener('state', e => { net.failures = 0; applyView(JSON.parse(e.data)); });
    es.addEventListener('fx', e => handleFx(JSON.parse(e.data)));
    es.addEventListener('kicked', () => { leaveLocally('房主請你離開了房間。'); });
    es.onerror = async () => {
      net.failures++;
      if (net.failures === 3) {
        try { applyView(await apiCall(`rooms/${net.code}/state`)); }
        catch (err) { if (err.status === 401 || err.status === 404) leaveLocally(err.message); }
      }
    };
  }
  function disconnect() { if (net.es) { net.es.close(); net.es = null; } }
  function leaveLocally(message) {
    disconnect();
    ss.del(KEYS.room);
    net.code = ''; net.token = ''; net.view = null;
    history.replaceState(null, '', location.pathname);
    document.body.classList.remove('on-table');
    keepAwake(false);
    ui.page = 'home';
    render();
    if (message) toast(message);
  }

  function handleFx(f) {
    if (f.kind === 'toast') toast(f.text);
    else if (f.kind === 'react') floatReaction(f.from, f.value);
    else if (f.kind === 'sound' && f.name === 'deal') { /* handled on phase change */ }
  }

  let sending = false;
  async function send(type, data = {}) {
    if (sending && type !== 'peek' && type !== 'react') return;
    sending = type !== 'peek' && type !== 'react';
    try {
      const res = await apiCall(`rooms/${net.code}/act`, { type, ...data });
      if (res.left) return leaveLocally('你離開了房間。');
      if (res.view) applyView(res.view);
      ui.error = '';
    } catch (e) {
      if (e.status === 401 || e.status === 404) leaveLocally(e.message);
      else { toast(e.message, 'bad'); ui.error = e.message; if (ui.page === 'room' && !net.view?.match) render(); }
    } finally { if (type !== 'peek' && type !== 'react') sending = false; }
  }

  async function tryRestore() {
    const saved = ss.get(KEYS.room, null);
    if (!saved?.code || !saved?.token) return false;
    if (ui.code && ui.code !== saved.code) return false;
    net.code = saved.code; net.token = saved.token;
    try {
      const view = await apiCall(`rooms/${saved.code}/state`);
      enterRoom(saved.code, saved.token, view);
      return true;
    } catch {
      ss.del(KEYS.room);
      net.code = ''; net.token = '';
      return false;
    }
  }

  // ---------- dialogs ----------
  function modal(title, body) {
    $dialog.innerHTML = `<div class="dlg-head"><h2 id="dialog-title">${title}</h2>${btn('close', icon('close'), 'iconbtn', 'aria-label="關閉"')}</div>${body}`;
    if (!dialog.open) dialog.showModal();
  }
  const closeModal = () => { if (dialog.open) dialog.close(); };

  function rulesModal() {
    modal('遊戲規則', `${stepsHtml()}
      <h3>身分</h3><p><b class="t-honest">老實人</b>：拿到真正意思，用自己的話講出來，讓想想相信你。<br><b class="t-bluff">瞎掰人</b>：沒有答案，要一本正經編一個，騙想想選你。</p>
      <h3>計分</h3><ul class="plain"><li>想想選中老實人：想想 +1、老實人 +1</li><li>想想選到瞎掰人：那位瞎掰人 +2</li></ul>
      <h3>小撇步</h3><ul class="plain"><li>有人聽過這個詞就換一張，不然就不好玩了。</li><li>老實人別照念答案，講得太像課本反而被懷疑。</li><li>瞎掰人先挑一個領域往下掰；挑到真領域不一定比較好騙。</li><li>瞎掰時丟一個精確的人名、年份或數字，可信度大增。</li><li>想想可以追問：「什麼時候會用到？」「舉個例子？」</li></ul>
      <div class="actions">${btn('close', '知道了')}</div>`);
  }
  function decksModal() {
    modal('題庫', `<p>${BANK.cards.length} 張正式題卡、${BANK.decks.length} 個牌組。每張都是「名字三小、背後是真的」，揭曉時附上來龍去脈和出處。</p>
      <div class="deck-list">${BANK.decks.map(d => `<div class="deck-line" style="--deck:${d.color}"><b>${esc(d.name)}</b><span>${esc(d.blurb)}</span><small>${d.count} 張・笑 ${d.vibes.笑}・悟 ${d.vibes.悟}・怪 ${d.vibes.怪}</small></div>`).join('')}</div>
      <p class="quiet">題卡味道：<span class="vibe v-lol">笑</span> 爆笑　<span class="vibe v-aha">悟</span> 有啟發　<span class="vibe v-odd">怪</span> 獵奇生澀</p>
      <div class="actions">${btn('close', '知道了')}</div>`);
  }
  function menuModal() {
    const online = ui.page === 'room';
    const v = online ? net.view?.match : local?.state;
    const isHost = online ? net.view?.host === net.view?.you : true;
    const live = v && !['reveal', 'final'].includes(v.phase);
    modal('選單', `<div class="menu-list">
      ${btn('rules', icon('book') + '遊戲規則', 'menu-item')}
      ${online ? btn('invite', icon('link') + '邀請朋友加入', 'menu-item') : ''}
      ${btn('sound', icon(prefs.sound ? 'mute' : 'sound') + (prefs.sound ? '關閉音效' : '開啟音效'), 'menu-item')}
      ${isHost && live ? btn('skip', icon('shuffle') + '跳過這一題（不計分）', 'menu-item') : ''}
      ${isHost && v && v.phase !== 'final' ? btn('end', icon('cup') + '提前結算', 'menu-item') : ''}
      ${online ? btn('leave', icon('door') + '離開房間', 'menu-item danger') : btn('home', icon('door') + '回首頁（這局會保留）', 'menu-item')}
    </div>`);
  }
  function inviteModal() {
    const code = net.code;
    modal('邀請朋友', `<p>房間代碼 <b class="big-code">${esc(code)}</b></p><div class="qr" id="qr"></div><p class="tiny">${esc(shareLink(code))}</p>
      <div class="actions">${btn('copy-link', icon('link') + '複製連結', 'btn')}${btn('close', '關閉', 'btn ghost')}</div><p class="quiet">遊戲進行中加入的人，會從下一回合開始參加。</p>`);
    drawQr(code);
  }

  // ---------- navigation ----------
  function go(pageName) { ui.page = pageName; ui.error = ''; render(); }

  function render() {
    if (ui.page === 'room' && net.view?.match) { renderTable(); watchSpeaker(tableCtx()); return; }
    if (ui.page === 'local' && local) { renderTable(); return; }
    document.body.classList.remove('on-table', 'peeking');
    if (ui.page === 'room' && net.view) { renderLobby(net.view); keepAwake(true); return; }
    if (ui.page === 'room') { page(`${topbar()}<main class="wrap narrow"><p class="waiting"><span class="dots"><i></i><i></i><i></i></span>連線中…</p></main>`); return; }
    keepAwake(false);
    if (ui.page === 'entry') { page(entryPage()); setTimeout(() => document.querySelector('.form input:not([value]), .form input[value=""]')?.focus(), 30); return; }
    if (ui.page === 'local-setup') { page(localSetupPage()); return; }
    ui.page = 'home';
    page(homePage());
  }

  // ---------- events ----------
  const actions = {
    home() { closeModal(); if (ui.page === 'room') { go('home'); return; } go('home'); },
    rules() { rulesModal(); },
    decks() { decksModal(); },
    menu() { menuModal(); },
    invite() { inviteModal(); },
    close: closeModal,
    sound() {
      prefs.sound = !prefs.sound; savePrefs(); Sound.unlock(); Sound.play('pop');
      closeModal();
      if ($app.dataset.kind === 'table') patch('r-bar', tableBar(tableCtx())); else render();
    },
    'practice-flip'() { ui.practiceFlip = !ui.practiceFlip; Sound.play('flip'); render(); },
    'practice-bluff'() { ui.practiceBluff = !ui.practiceBluff; render(); },
    'practice-next'() { ui.practice = (ui.practice + 1) % BANK.practice.length; ui.practiceFlip = false; ui.practiceBluff = false; render(); },
    create() { ui.entry = 'create'; go('entry'); },
    join() { ui.entry = 'join'; go('entry'); },
    rejoin() { if (net.code && net.token) { ui.page = 'room'; connect(); render(); } },
    'local-setup'() { go('local-setup'); },
    'local-resume'() { if (local) { ui.lastKey = ''; go('local'); } },
    'local-plus'() { if (prefs.names.length < 10) { prefs.names.push(''); savePrefs(); render(); } },
    'local-minus'() { if (prefs.names.length > 3) { prefs.names.pop(); savePrefs(); render(); } },
    'local-start': localStart,
    'local-again'() { localStart(); },
    set(el) {
      const key = el.dataset.key;
      const val = Number(el.dataset.val);
      if (ui.page === 'room') send('settings', { settings: { [key]: val } });
      else { prefs[key] = val; savePrefs(); render(); }
    },
    deck(el) {
      const name = el.dataset.name;
      const cur = ui.page === 'room' ? [...net.view.settings.decks] : [...prefs.decks];
      const next = cur.includes(name) ? cur.filter(d => d !== name) : [...cur, name];
      if (!next.length) { toast('至少要留一個牌組'); return; }
      if (ui.page === 'room') send('settings', { settings: { decks: next } });
      else { prefs.decks = next; savePrefs(); render(); }
    },
    'copy-link'() {
      const link = shareLink(net.code);
      (navigator.clipboard?.writeText(link) || Promise.reject()).then(() => toast('邀請連結複製好了'), () => toast(link));
    },
    share() { navigator.share?.({ title: '瞎掰俱樂部', text: `來房間 ${net.code} 一起瞎掰！`, url: shareLink(net.code) }).catch(() => {}); },
    leave() {
      closeModal();
      if (!confirm('確定離開房間？遊戲中離開，分數就不見了。')) return;
      send('leave');
    },
    kick(el) { const m = net.view.members.find(x => x.id === el.dataset.id); if (m && confirm(`請 ${m.name} 離開房間？`)) send('kick', { id: m.id }); },
    color(el) {
      send('color', { color: Number(el.dataset.val) });
      document.querySelectorAll('.swatch').forEach(x => x.classList.toggle('on', x === el));
    },
    'me-edit'() { meModal(); },
    start() { send('start'); },
    pick(el) { ui.pick = el.dataset.id; Sound.play('pop'); renderTable(); },
    'confirm-pick'() {
      if (!ui.pick) return;
      if (ui.page === 'room') send('pick', { target: ui.pick }); else localDo('pick', { id: ui.pick });
    },
    rate(el) { if (ui.page === 'room') send('rate', { value: el.dataset.val }); else localDo('rate', { val: el.dataset.val }); },
    react(el) { Sound.unlock(); send('react', { value: el.dataset.val }); },
    skip() { closeModal(); if (confirm('跳過這一題？這回合不計分，換下一位當想想。')) tableDo('skip'); },
    end() { closeModal(); if (confirm('現在就結算分數？')) tableDo('end'); },
    lobby() { send('lobby'); }
  };
  for (const t of ['deal', 'swap', 'know', 'talk', 'next', 'vote', 'advance', 'talk-more', 'ho-ready', 'ho-next']) actions[t] = () => tableDo(t);
  function tableDo(type) {
    if (ui.page === 'room') {
      if (type === 'talk-more') return;
      send(type);
    } else if (local) localDo(type);
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) {
      Sound.unlock();
      actions[el.dataset.act]?.(el);
    }
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeModal();
    }
  });
  document.addEventListener('input', e => {
    if (e.target.matches('[data-name]')) { prefs.names[Number(e.target.dataset.name)] = e.target.value; savePrefs(); }
    if (e.target.matches('.code-input')) e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
  });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const kind = form.dataset.form;
    if (kind === 'rename') { send('rename', { name: data.name }); closeModal(); return; }
    const name = String(data.name || '').trim();
    if (!name) { ui.error = '請輸入暱稱。'; return render(); }
    prefs.name = name; savePrefs();
    ui.busy = true; ui.error = ''; render();
    try {
      if (kind === 'create') {
        const res = await apiCall('rooms', { name });
        enterRoom(res.code, res.token, res.view);
      } else {
        const code = String(data.code || '').toUpperCase();
        ui.code = code;
        if (!/^[A-Z]{4}$/.test(code)) throw new Error('房間代碼是四個英文字母。');
        const res = await apiCall(`rooms/${code}/join`, { name });
        enterRoom(res.code, res.token, res.view);
      }
    } catch (err) { ui.error = err.message; render(); }
    finally { ui.busy = false; if (ui.page === 'entry') render(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) closePeek();
    else if (ui.page === 'room' || ui.page === 'local') keepAwake(true);
    if (!document.hidden && ui.page === 'room' && net.token && (!net.es || net.es.readyState === 2)) connect();
  });

  // ---------- boot ----------
  if (!OFFLINE && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  (async () => {
    render();
    if (NO_SERVER) return;
    await probeServer();
    if (ui.server && !(await tryRestore()) && ui.code) { ui.entry = 'join'; go('entry'); }
  })();
})();
