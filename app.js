/* 瞎掰俱樂部前端。線上房間（每人一支手機）與同桌模式（一支手機傳著玩）共用同一套畫面。
 * 畫面原則：上面想想、中間大字卡、下面一排人，跟首頁那張說明圖一模一樣。能用臉和動作說的就不寫字。 */
(function () {
  'use strict';
  const BANK = globalThis.BLUFFOLOGY_BANK;
  const E = globalThis.BluffEngine;
  const F = globalThis.BluffFaces;
  const M = globalThis.BluffMotion;
  const Sound = globalThis.BluffSound;
  const { layoutTerm } = globalThis.BluffFit;
  const OFFLINE = !!globalThis.BLUFFOLOGY_OFFLINE || location.protocol === 'file:';
  // GitHub Pages 這類純靜態網站：沒有伺服器，只開同桌模式。
  const STATIC = !!globalThis.BLUFFOLOGY_STATIC;
  const NO_SERVER = OFFLINE || STATIC;
  const POSTER = './poster.webp';
  const $app = document.getElementById('app');
  const $fx = document.getElementById('fx');
  const dialog = document.getElementById('dialog');
  const $dialog = document.getElementById('dialog-content');
  document.getElementById('defs').innerHTML = F.DEFS;

  const KEYS = { prefs: 'bluffology.prefs', local: 'bluffology.local', seen: 'bluffology.seen', ratings: 'bluffology.ratings', room: 'bluffology.room' };
  const area = name => { try { const a = window[name]; a.getItem('x'); return a; } catch { return null; } };
  const box = a => ({
    get(k, f) { try { const v = a && JSON.parse(a.getItem(k)); return v ?? f; } catch { return f; } },
    set(k, v) { try { a && a.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } },
    del(k) { try { a && a.removeItem(k); } catch { /* blocked */ } }
  });
  const ls = box(area('localStorage')), ss = box(area('sessionStorage'));
  const prefs = Object.assign({ name: '', sound: true, cycles: 1, talkSeconds: 0, decks: null, names: ['', '', '', ''] }, ls.get(KEYS.prefs, {}));
  // 保留未入座的頭像，交換造型、增減人數都不會重複。
  if (!Array.isArray(prefs.colors) || prefs.colors.length !== F.COLORS.length ||
      !F.COLORS.every((_, i) => prefs.colors.includes(i))) prefs.colors = F.COLORS.map((_, i) => i);
  const savePrefs = () => ls.set(KEYS.prefs, prefs);
  const allDecks = () => BANK.decks.map(d => d.name);
  if (!Array.isArray(prefs.decks) || !prefs.decks.some(d => allDecks().includes(d))) prefs.decks = allDecks();
  Sound.init(() => prefs.sound);

  // ---------- helpers ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P = {
    edit: '<path d="m4 15 12-12 5 5-12 12-6 1zM14 5l5 5"/>',
    play: '<path d="m7 4 13 8-13 8z" fill="currentColor"/>',
    users: '<circle cx="9" cy="7" r="3"/><path d="M3 19v-2a6 6 0 0 1 12 0v2zm12-15a3 3 0 0 1 0 6m2 2c3 1 4 3 4 7"/>',
    cards: '<rect x="8" y="6" width="12" height="15" rx="2.500"/><path d="m6 17-2-13 11-1"/>',
    shuffle: '<path d="M3 6h2c6 0 6 12 12 12h4m-4-4 4 4-4 4M3 18h2c2 0 4-2 5-4m3-5c2-3 3-3 8-3m-4-4 4 4-4 4"/>',
    cup: '<path d="M7 3h10v6c0 4-2 6-5 6S7 13 7 9zM7 5H3v2c0 3 2 4 5 4m9-6h4v2c0 3-2 4-5 4m-4 4v4m-4 2h8"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    help: '<path d="M8 9a4 4 0 1 1 6 3.500c-1.500.900-2 1.600-2 3M12 20v.100"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1m2 5a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    share: '<path d="M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8"/>',
    door: '<path d="M14 3H6v18h8M10 12h11m-3-3 3 3-3 3"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zm12-1a5 5 0 0 1 0 8m2-11a9 9 0 0 1 0 14"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9zm12 0 5 6m0-6-5 6"/>',
    menu: '<g fill="currentColor"><circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/></g>',
    ear: '<path d="M7 9a5 5 0 0 1 10 0c0 4-4 5-4 8a3 3 0 0 1-6 0M10 9a2 2 0 0 1 4 0"/>',
    timer: '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>',
    next: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    gear: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2.500"/><circle cx="9" cy="17" r="2.500"/>',
    loop: '<path d="M20 11a8 8 0 0 0-14-5L4 8m0-5v5h5M4 13a8 8 0 0 0 14 5l2-2m0 5v-5h-5"/>',
    finger: '<path d="M9 12V5.500a2 2 0 0 1 4 0V11l5 1.200c1.500.400 2.300 1.600 2.100 3.100l-.700 4.200c-.200 1-1 1.500-2 1.500h-5.600c-.800 0-1.500-.400-2-1L5 14.500c-.800-1.400 1-2.800 2.200-1.700L9 14.500"/>'
  };
  const icon = k => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ''}</svg>`;
  // btn：有厚度、按得下去的鍵。round：圓形小鍵。flat：平的。內層 .cap 才會動，外框不動，手指不會點偏。
  const btn = (act, label, cls = '', attrs = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${attrs}><span class="cap">${label}</span></button>`;
  const round = (act, ic, label, cls = '', attrs = '') => `<button type="button" class="round ${cls}" data-act="${act}" aria-label="${label}" ${attrs}><span class="cap">${icon(ic)}</span></button>`;
  const flat = (act, label, cls = 'chip', attrs = '') => `<button type="button" class="flat ${cls}" data-act="${act}" ${attrs}><span class="cap">${label}</span></button>`;

  const ava = (p, opts = {}, cls = '', flip = '') => `<span class="ava ${cls}" ${flip ? `data-flip="${esc(flip)}"` : ''}>${F.face(p?.color, opts)}</span>`;
  const hashOf = s => [...String(s)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
  // The true domain plus two decoys, in a fixed per-card order so re-renders don't reshuffle.
  const domainsOf = c => c?.decoys?.length ? [c.category, ...c.decoys].sort((a, b) => hashOf(c.term + a) - hashOf(c.term + b)) : [];
  const dirsHtml = list => list?.length ? `<div class="q-dirs">${list.map(d => `<span>${esc(d)}<i>？</i></span>`).join('')}</div>` : '';
  const VIBE = { 笑: 'v-lol', 悟: 'v-aha', 怪: 'v-odd' };
  const deckColor = name => BANK.decks.find(d => d.name === name)?.color || '#e8e3d3';
  const sourceLink = c => c?.url ? `<a class="src" target="_blank" rel="noopener noreferrer" href="${esc(c.url)}">${icon('link')}${esc(c.source)}</a>` : '';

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

  // ---------- 題名撐滿 ----------
  // 字永遠排成 100px，再用 transform 縮放到剛好。改 font-size 會讓手機重備整套中文字型，換一次卡卡一下。
  const cuts = new Map([...BANK.cards, ...BANK.practice].map(c => [c.term, c.cut ? c.cut.split('|') : [c.term]]));
  const pen = document.createElement('canvas').getContext('2d');
  const FONT_CARD = '"Chiron GoRound TC", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  const widthOf = s => { pen.font = '900 100px ' + FONT_CARD; return pen.measureText(s.trim()).width / 100; };
  const fitCache = new Map();
  function fitWords(scope = document) {
    for (const el of scope.querySelectorAll('.q-word')) {
      const term = el.dataset.word, w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) continue;
      const key = term + '|' + w + '|' + h;
      if (el._fit === key) continue;
      let r = fitCache.get(key);
      if (!r) { r = layoutTerm(cuts.get(term) || [term], widthOf, w * .965, h * .92); fitCache.set(key, r); }
      el._fit = key;
      el.innerHTML = `<span class="tall" style="transform:translate(-50%,-50%) scale(${(r.size / 100).toFixed(4)},${(r.size * r.stretch / 100).toFixed(4)})">${r.lines.map(l => `<span>${esc(l.trim())}</span>`).join('')}</span>`;
    }
  }
  const word = (term, tag = 'h2') => `<${tag} class="q-word" data-word="${esc(term)}" aria-label="${esc(term)}"><span class="tall">${esc(term)}</span></${tag}>`;
  // 下一題的字型先抓好，翻出來就是對的字，不會閃一下。
  const preloadFont = text => { try { document.fonts?.load('900 40px "Chiron GoRound TC"', text); } catch { /* 不支援 */ } };

  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch { wakeLock = null; }
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let floodNow = '';
  function flood(color) {
    if (floodNow === color) return;
    floodNow = color;
    document.body.style.backgroundColor = color;
    document.body.style.setProperty('--flood', color);
    if (themeMeta) themeMeta.content = color;
  }

  // ---------- toasts & reactions ----------
  function toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = text;
    $fx.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2200);
    setTimeout(() => el.remove(), 2500);
  }
  function floatReaction(fromId, value) {
    const r = document.querySelector(`[data-flip="${CSS.escape(fromId)}"]`)?.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'react-bubble';
    el.textContent = value;
    el.style.left = (r ? r.left + r.width / 2 : innerWidth / 2) + 'px';
    el.style.top = (r ? r.top : innerHeight * .7) + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1500);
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
    practice: Math.max(0, BANK.practice.findIndex(c => c.term !== '早安雞')),
    practiceFlip: false,
    pick: null,
    lastKey: '',
    lastSpeaker: -1
  };
  const net = { code: '', token: '', view: null, es: null, failures: 0, skew: 0 };
  let local = ls.get(KEYS.local, null);
  if (local && (!local.state || !local.state.players)) local = null;
  if (local?.handoff) { local.handoff.opened = false; }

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
    const moved = $app.dataset.kind !== 'page:' + ui.page;
    $app.dataset.kind = 'page:' + ui.page;
    $app.innerHTML = html;
    if (moved) { window.scrollTo(0, 0); $app.querySelectorAll('main > :not(.playbar)').forEach((el, i) => M.play(el, [{ transform: 'translateY(26px)', opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: Math.min(i, 3) * 40 })); }
    fitWords();
  }

  // ---------- home ----------
  function homePage() {
    flood(F.BLUE);
    const c = BANK.practice[ui.practice];
    const saved = net.code && net.token;
    const resume = local && local.state.phase !== 'final';
    const main = ui.server
      ? (saved ? btn('rejoin', icon('play') + esc(net.code), 'main') : '') + btn(resume ? 'local-resume' : 'local-setup', icon('phone') + (resume ? '繼續' : '一支手機'), saved ? 'paper' : 'main') + btn('online', icon('globe') + '各用手機', 'paper')
      : (resume ? btn('local-setup', '新的一局', 'paper') + btn('local-resume', icon('play') + '繼續', 'main') : btn('local-setup', icon('play') + '開始玩', 'main'));
    return `<main class="home">
        <button type="button" class="poster" data-act="rules" aria-label="玩法說明圖，點一下放大"><img src="${POSTER}" width="1200" height="1600" alt="玩法：一個人當想想，舉著怪詞卡「早安雞」問誰說真的。三個人各說各話，兩個是長鼻子的瞎掰人，一個是有光環的老實人。抓對老實人，想想和老實人各得 1 分；抓錯，瞎掰人得 2 分。"></button>
        <div class="playbar">${main}</div>
      <section class="try">
        <button type="button" class="flipcard ${ui.practiceFlip ? 'flipped' : ''}" data-act="practice-flip" aria-label="${ui.practiceFlip ? '蓋回題目' : '翻牌看真相'}">
          <span class="flip-inner">
            <span class="face front qcard">${word(c.term, 'span')}${dirsHtml(domainsOf(c))}</span>
            <span class="face rear"><b>${esc(c.term)}</b><i class="cat">${icon('check')}${esc(c.category)}</i><span>${esc(c.answer)}</span></span>
          </span>
        </button>
        <div class="row" id="try-row">${tryRow()}</div>
      </section>
      <section class="shelf" aria-label="題庫">
        <h2>${BANK.cards.length} 張怪詞，全是真的</h2>
        <div class="decks">${BANK.decks.map(d => `<article class="deckbox" style="--deck:${d.color}"><b>${esc(d.name)}</b><p>${esc(d.blurb)}</p><ul>${d.sample.slice(0, 3).map(t => `<li>${esc(t)}</li>`).join('')}</ul><i>${d.count}</i></article>`).join('')}</div>
      </section>
    </main>`;
  }

  const tryRow = () => round('practice-next', 'shuffle', '換一張') + (ui.practiceFlip ? sourceLink(BANK.practice[ui.practice]) : `<span class="tapme">${icon('finger')}</span>`);

  function facesHtml(selected, { seat, members = [] } = {}) {
    const faces = F.NICK.map((nick, color) => {
      const other = prefs.colors.indexOf(color);
      const swap = seat !== undefined && other < prefs.names.length && other !== seat;
      const taken = members.some(m => m.color === color && m.id !== net.view?.you);
      const label = nick + (swap ? `，與第 ${other + 1} 位交換` : taken ? '，已選用' : '');
      return flat('choose-face', F.face(color, { detail: false }) + `<small>${swap ? '換 ' + (other + 1) + ' 號' : nick}</small>`,
        'swatch', `data-val="${color}" aria-label="${label}" aria-pressed="${selected === color}" ${taken ? 'disabled' : ''}`);
    });
    return `<div class="swatches" role="group" aria-label="選頭像" ${seat === undefined ? '' : `data-seat="${seat}"`}>${faces.join('')}</div>`;
  }

  // ---------- entry (create / join) ----------
  function entryPage() {
    flood(F.BLUE);
    const join = ui.entry === 'join';
    return `<main class="narrow entry">
      <div class="pagebar">${round('home', 'back', '回首頁')}</div>
      <section class="sheet">
        <div class="seg wide" role="group">${flat('entry', '開房間', 'seg-btn' + (join ? '' : ' on'), 'data-val="create"')}${flat('entry', '加入', 'seg-btn' + (join ? ' on' : ''), 'data-val="join"')}</div>
        <form class="form" data-form="${join ? 'join' : 'create'}" autocomplete="off">
          ${join ? `<label class="field"><span>房間代碼</span><input class="code-input" name="code" inputmode="latin" autocapitalize="characters" maxlength="4" placeholder="ABCD" value="${esc(ui.code)}" required></label>` : ''}
          <label class="field"><span>你的名字</span><input name="name" maxlength="10" placeholder="阿瞎" value="${esc(prefs.name)}" required></label>
          <div class="field"><b>選頭像</b>${facesHtml(prefs.color)}</div>
          <p class="error" role="alert">${esc(ui.error)}</p>
          <button class="btn main" type="submit" ${ui.busy ? 'disabled' : ''}><span class="cap">${ui.busy ? '<span class="dots"><i></i><i></i><i></i></span>' : icon('play') + (join ? '入座' : '開房間')}</span></button>
        </form>
      </section>
    </main>`;
  }

  // ---------- settings (shared by online lobby & local setup) ----------
  function settingsHtml(st, editable, players) {
    const seg = (key, options) => `<div class="seg" role="group">${options.map(([val, label]) =>
      flat('set', label, 'seg-btn' + (st[key] === val ? ' on' : ''), `data-key="${key}" data-val="${val}" aria-pressed="${st[key] === val}" ${editable ? '' : 'disabled'}`)).join('')}</div>`;
    const decksOn = st.decks || allDecks();
    return `<div class="settings">
      <div class="set-row"><b>${icon('loop')}每人當幾次想想</b>${seg('cycles', [[1, '1'], [2, '2'], [3, '3']])}</div>
      <div class="set-row"><b>${icon('timer')}發言秒數</b>${seg('talkSeconds', [[0, '不限'], [30, '30'], [45, '45'], [60, '60']])}</div>
      <div class="deck-chips">${BANK.decks.map(d => {
        const on = decksOn.includes(d.name);
        return `<button type="button" class="flat deck-chip ${on ? 'on' : ''}" style="--deck:${d.color}" data-act="deck" data-name="${esc(d.name)}" aria-pressed="${on}" ${editable ? '' : 'disabled'}><span class="cap">${esc(d.name)}</span></button>`;
      }).join('')}</div>
    </div>`;
  }
  const settingsState = () => ui.page === 'room' ? net.view.settings : { cycles: prefs.cycles, talkSeconds: prefs.talkSeconds, decks: prefs.decks };
  function refreshSettings() {
    const el = document.getElementById('set-body');
    if (el) el.innerHTML = settingsHtml(settingsState(), true, prefs.names.length);
  }

  // ---------- online lobby ----------
  const LOBBY = `<main class="narrow lobby"><div class="pagebar" id="l-bar"></div>
    <section class="sheet" id="l-invite"></section>
    <section class="crew lobby-crew" id="l-members"></section>
    <section class="sheet" id="l-settings"></section>
  </main><div class="playbar" id="l-actions"></div>`;
  function renderLobby(v) {
    flood(F.BLUE);
    mount('lobby', LOBBY);
    const meHost = v.host === v.you;
    const online = v.members.filter(m => m.online);
    const editing = dialog.open && $dialog.querySelector('[data-form="rename"]');
    if (editing) {
      // 房友可能同時換頭像。保留已輸入的名字與目前選擇，衝突時提示換一個。
      editing.querySelectorAll('.swatch').forEach(button => {
        button.disabled = v.members.some(m => m.id !== v.you && m.color === Number(button.dataset.val));
      });
    }
    patch('l-bar', round('leave', 'door', '離開房間') + round('rules', 'help', '玩法'));
    patch('l-invite', `<div class="invite">
        <div class="code-block"><strong aria-label="房間代碼 ${[...v.code].join(' ')}">${esc(v.code)}</strong>
          <div class="row">${flat('copy-link', icon('link') + '複製連結')}${navigator.share ? flat('share', icon('share') + '分享') : ''}</div></div>
        <div class="qr" id="qr" aria-label="加入房間的 QR code"></div>
      </div>`);
    drawQr(v.code);
    const empty = Math.max(0, 3 - online.length);
    M.morph(() => patch('l-members', v.members.map(m => {
      const mine = m.id === v.you;
      return `<${mine ? 'button type="button" data-act="me-edit"' : 'div'} class="who ${m.online ? '' : 'off'}">${ava(m, { crown: m.id === v.host, detail: false }, '', m.id)}<b>${esc(m.name)}</b>${mine ? '<i class="tag">編輯我</i>' : meHost ? `<span class="kick">${round('kick', 'close', '請 ' + esc(m.name) + ' 離開', 'mini', `data-id="${esc(m.id)}"`)}</span>` : ''}</${mine ? 'button' : 'div'}>`;
    }).join('') + '<div class="who ghost"><span class="ava">？</span><b>&nbsp;</b></div>'.repeat(empty)));
    patch('l-settings', settingsHtml(v.settings, meHost, online.length) + `<p class="error" role="alert">${esc(ui.error)}</p>`);
    patch('l-actions', meHost ? btn('start', icon('cards') + '發牌', 'main', online.length < 3 ? 'disabled' : '') : '<p class="waiting"><span class="dots"><i></i><i></i><i></i></span></p>');
  }

  function meModal() {
    const v = net.view, me = v.members.find(m => m.id === v.you);
    modal('編輯玩家', `<form class="form" data-form="rename">
      <label class="field"><span>名字</span><input name="name" maxlength="10" required value="${esc(me.name)}"></label>
      ${facesHtml(me.color, { members: v.members })}
      <p class="error" role="alert"></p>
      <div class="acts">${btn('close', '取消', 'paper')}<button class="btn main" type="submit"><span class="cap">${icon('check')}儲存</span></button></div></form>`);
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
  // 題目卡 #r-card 整局是同一個元素，換階段時它不動，動的是下面的人。
  const TABLE = `<div class="table">
    <header class="tbar" id="r-bar"></header>
    <div class="deckzone">
      <div class="qcard under" aria-hidden="true"></div>
      <article class="qcard" id="r-card"></article>
    </div>
    <section class="stage" id="r-stage" aria-live="polite"></section>
    <div class="foot"><div class="dock" id="r-dock"></div><div class="acts" id="r-actions"></div></div>
  </div>
  <div class="hand" id="r-hand"><div class="hand-card" id="o-card"></div><div class="hand-foot" id="o-foot"></div></div>
  <div class="peek-layer" id="peek-layer" aria-hidden="true"></div>
  <div class="drama" id="r-drama" data-act="drama-skip"></div>`;

  const playerOf = (v, id) => v.players.find(p => p.id === id);
  // 各用手機時，自己那格寫「你」
  const nameOf = (v, id) => ui.page === 'room' && id === net.view?.you ? '你' : esc(playerOf(v, id)?.name || '某人');

  function tableBar(ctx) {
    const v = ctx.v;
    const pips = v.phase === 'final' ? '' : v.rounds <= 10
      ? `<span class="pips" role="img" aria-label="第 ${v.turn} 回合，共 ${v.rounds} 回合">${Array.from({ length: v.rounds }, (_, i) => `<i class="${i + 1 < v.turn ? 'done' : i + 1 === v.turn ? 'now' : ''}"></i>`).join('')}</span>`
      : `<span class="count">${v.turn}/${v.rounds}</span>`;
    const judge = v.round && v.phase !== 'reveal' ? v.round.judge : null;
    const badge = judge ? `<div class="judge">${ava(playerOf(v, judge), { mood: 'judge' })}<div><small>想想</small><b>${nameOf(v, judge)}</b></div></div>` : '';
    return `<div>${pips}${ctx.mode === 'online' ? `<span class="count">${esc(net.code)}</span>` : ''}</div>${badge}<div>${round('rules', 'help', '玩法', 'ghost')}${round('menu', 'menu', '選單', 'ghost')}</div>`;
  }

  // 一格人。整桌共用，所以同一張臉換階段時會自己滑到新位置。
  function who(v, id, { mood = 'idle', tag = 'div', attrs = '', cls = '', badge = '', score = false } = {}) {
    const p = playerOf(v, id);
    return `<${tag} class="who ${cls}" ${attrs}>${ava(p, { mood, detail: false }, '', id)}<b>${nameOf(v, id)}</b>${score ? `<i class="pts" aria-label="${p?.score} 分">${p?.score}</i>` : ''}${badge}</${tag.split(' ')[0]}>`;
  }
  const crewCols = n => n <= 5 ? n : Math.ceil(n / 2);
  const crew = (n, html, cls = '') => `<div class="crew ${n > 5 ? 'two' : ''} ${cls}" style="--cols:${crewCols(n)}">${html}</div>`;
  const LENS = '<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M66 74L86 108" stroke="#16120f" stroke-width="20" stroke-linecap="round"/><path d="M67 76L86 108" stroke="#2b46c8" stroke-width="10" stroke-linecap="round"/><circle cx="44" cy="44" r="36" fill="#ffffff2e" stroke="#16120f" stroke-width="15"/><circle cx="44" cy="44" r="36" fill="none" stroke="#2b46c8" stroke-width="7"/></svg>';

  function stageHtml(ctx) {
    const v = ctx.v, r = v.round;
    if (v.phase === 'final') return finalHtml(ctx);
    if (v.phase === 'reveal') return revealHtml(ctx);
    const n = r.speakers.length;
    if (v.phase === 'topic') return crew(n, r.speakers.map(id => who(v, id, { score: v.turn > 1 })).join(''));
    if (v.phase === 'deal') return crew(n, r.speakers.map(id => who(v, id, { mood: r.peeked.includes(id) ? 'idle' : 'away', cls: r.peeked.includes(id) ? 'ok' : 'wait', badge: r.peeked.includes(id) ? `<i class="mark">${icon('check')}</i>` : '' })).join(''));
    if (v.phase === 'talk') {
      const cur = r.speakers[r.speaker];
      if (cur === undefined) return crew(n, r.speakers.map(id => who(v, id)).join(''));
      const deadline = v.talkSeconds ? r.speakerAt + v.talkSeconds * 1000 : 0;
      const mine = cur === ctx.me;
      return `<div class="speak ${mine ? 'mine' : ''}">${ava(playerOf(v, cur), { mood: 'talk' }, 'big', cur)}
          <div class="say">${mine ? '' : `<b>${nameOf(v, cur)}</b>`}<span>${mine ? '換你說！' : '它就是…'}</span>${deadline ? `<span class="sand" data-deadline="${deadline}" data-total="${v.talkSeconds}"><i></i><em></em></span>` : ''}</div></div>
        <div class="queue" style="--n:${n}">${r.speakers.map((id, i) => i === r.speaker ? '<span class="gap"></span>' : `<span class="${i < r.speaker ? 'done' : ''}" title="${nameOf(v, id)}">${ava(playerOf(v, id), { detail: false }, 'sm', id)}</span>`).join('')}</div>`;
    }
    // vote
    const mayPick = ctx.role === 'judge' || ctx.mode === 'local';
    return crew(n, r.speakers.map(id => mayPick
      ? who(v, id, { tag: 'button type="button"', attrs: `data-act="pick" data-id="${esc(id)}" aria-pressed="${ui.pick === id}"`, cls: 'suspect ' + (ui.pick === id ? 'on' : ''), badge: ui.pick === id ? `<span class="lens" data-flip="lens">${LENS}</span>` : '' })
      : who(v, id)).join('') + (mayPick ? '' : `<span class="lens roam">${LENS}</span>`), 'voting');
  }

  function scoresHtml(v) {
    const d = v.round?.delta || {};
    return `<div class="scores">${v.players.filter(p => !p.gone).map(p => `<span class="${d[p.id] ? 'up' : ''}">${ava(p, { detail: false }, 'sm')}<b>${p.score}</b>${d[p.id] ? `<em>+${d[p.id]}</em>` : ''}</span>`).join('')}</div>`;
  }

  function revealHtml(ctx) {
    const v = ctx.v, r = v.round, c = r.card || {};
    const correct = r.choice === r.truth;
    return `<div class="verdict ${correct ? 'good' : 'bad'}">
        <div class="vd-main">${ava(playerOf(v, r.choice), { mood: correct ? 'honest' : 'lie' }, 'big', r.choice)}<div><strong>${correct ? '老實人！' : '瞎掰！'}</strong><b>${nameOf(v, r.choice)} <em>+${correct ? 1 : 2}</em></b></div></div>
        ${correct ? `<div class="vd-side">${ava(playerOf(v, r.judge), { mood: 'judge', detail: false })}<b>${nameOf(v, r.judge)} <em>+1</em></b></div>`
          : `<div class="vd-side">${ava(playerOf(v, r.truth), { mood: 'honest', detail: false })}<b>${nameOf(v, r.truth)}</b></div>`}
      </div>
      <article class="truth">
        ${c.vibe ? `<span class="vibe ${VIBE[c.vibe] || ''}" aria-hidden="true">${esc(c.vibe)}</span>` : ''}
        <h2>${esc(c.term)}</h2>${c.original ? `<p class="orig">${esc(c.original)}</p>` : ''}
        <p class="cats">${domainsOf(c).map(d => d === c.category ? `<b>${icon('check')}${esc(d)}</b>` : `<s>${esc(d)}</s>`).join('')}</p>
        <p class="ans">${esc(c.answer)}</p>
        ${c.detail ? `<p class="ans">${esc(c.detail)}</p>` : ''}${c.insight ? `<p class="ans">${esc(c.insight)}</p>` : ''}
        ${sourceLink(c)}
      </article>
      ${scoresHtml(v)}${rateHtml(ctx)}`;
  }

  function rateHtml(ctx) {
    const mine = ctx.mode === 'online' ? net.view?.myRating : ls.get(KEYS.ratings, {})[ctx.v.round.term];
    return `<div class="rate" role="group" aria-label="這題好掰嗎">${[['fun', '好掰'], ['obvious', '太好猜'], ['stuck', '掰不出來']].map(([k, label]) => flat('rate', label, 'chip' + (mine === k ? ' on' : ''), `data-val="${k}" aria-pressed="${mine === k}"`)).join('')}</div>`;
  }

  function finalHtml(ctx) {
    const v = ctx.v, st = v.standings || [], top = st[0]?.score ?? 0;
    const champs = st.filter(p => p.score === top);
    const rank = p => st.filter(x => x.score > p.score).length + 1; // 同分同名次
    return `<div class="final">
      <div class="champs n${Math.min(champs.length, 3)}">${champs.slice(0, 3).map(p => ava(p, { crown: true }, 'huge', p.id)).join('')}</div>
      <h2><small>瞎掰王</small>${champs.map(p => esc(p.name)).join('、')}</h2>
      <ol class="ranks">${st.map((p, i) => `<li style="--i:${i};--w:${top ? Math.max(0, p.score) / top : 0}"><i>${rank(p)}</i>${ava(p, { detail: false }, 'sm')}<b>${esc(p.name)}</b><span class="bar"><u></u></span><em>${p.score}</em></li>`).join('')}</ol>
      ${v.awards?.length ? `<div class="awards">${v.awards.map(a => `<div class="award"><span>${a.ids.map(id => ava(playerOf(v, id), { detail: false, mood: a.key === 'actor' ? 'lie' : a.key === 'detective' ? 'judge' : 'honest' })).join('')}</span><b>${esc(a.title)}</b><small>${a.ids.map(id => nameOf(v, id)).join('、')} ×${a.count}</small></div>`).join('')}</div>` : ''}
      ${v.recap?.length ? `<ul class="recap">${v.recap.map(h => `<li><details><summary><b>${esc(h.term)}</b>${ava(playerOf(v, h.choice), { detail: false, mood: h.choice === h.truth ? 'honest' : 'lie' }, 'sm')}</summary><p>${esc(h.card?.answer)}</p>${sourceLink(h.card)}</details></li>`).join('')}</ul>` : ''}
    </div>`;
  }

  // Bottom action bar: only the buttons this seat may press.
  const WAIT = '<p class="waiting"><span class="dots"><i></i><i></i><i></i></span></p>';
  const nextName = (v, id) => `<span class="next-name">${nameOf(v, id)}</span>`;
  function actionsHtml(ctx) {
    const v = ctx.v, r = v.round, run = ctx.canRun, online = ctx.mode === 'online';
    const small = (id, opts) => ava(playerOf(v, id), { detail: false, ...opts }, 'in');
    switch (v.phase) {
      case 'topic':
        if (run) return btn(online ? 'swap' : 'know', icon('shuffle') + '換題', 'paper side', v.canSwap ? '' : 'disabled') + btn('deal', icon('cards') + '發牌', 'main');
        return ctx.role === 'watch' ? WAIT : btn('know', icon('ear') + '我聽過', 'paper', v.canSwap ? '' : 'disabled');
      case 'deal':
        return online && run ? btn('talk', icon('mic') + '開始講', r.peeked.length < r.speakers.length ? 'paper' : 'main') : WAIT;
      case 'talk': {
        const cur = r.speakers[r.speaker], after = r.speakers[r.speaker + 1];
        const accuse = !online || ctx.role === 'judge' ? round('vote', 'search', '現在就抓人', 'blue') : '';
        if (cur && cur === ctx.me) return btn('next', icon('check') + '講完了', 'main');
        if (cur === undefined) return run ? btn('vote', icon('search') + '抓人！', 'main') : WAIT;
        if (run) return accuse + btn('next', after ? '換' + small(after) + nextName(v, after) : icon('search') + '抓人！', 'main');
        return WAIT;
      }
      case 'vote':
        if (ctx.role !== 'judge' && (online || !run)) return WAIT;
        return (!online && r.speaker < r.speakers.length ? round('talk-more', 'back', '回去繼續聽') : '') +
          (ui.pick ? btn('confirm-pick', small(ui.pick) + '就選' + nextName(v, ui.pick), 'main') : '<p class="ask">點出老實人！</p>');
      case 'reveal':
        return run ? btn('advance', v.turn >= v.rounds ? icon('cup') + '誰是瞎掰王？' : '下一題' + icon('next'), 'main') : WAIT;
      case 'final':
        return online
          ? round('leave', 'door', '離開房間') + (ctx.isHost ? btn('lobby', icon('loop') + '再一局', 'main') : WAIT)
          : round('home', 'back', '回首頁') + btn('local-again', icon('loop') + '再一局', 'main');
    }
    return '';
  }
  const reactsHtml = ctx => ctx.mode === 'online' && ['talk', 'vote', 'reveal'].includes(ctx.v.phase)
    ? `<div class="reacts">${['笑死', '好扯', '懷疑', '有料', '拍手', '冷'].map(x => flat('react', x, 'chip', `data-val="${x}"`)).join('')}</div>` : '';

  // ---------- 身分牌 ----------
  // 兩種身分的牌底色、大小、版面都一樣，旁邊的人瞄到顏色也猜不出來；差別只在那張臉和字。
  function idCard(v, role, secret, p, { local: isLocal = false } = {}) {
    const honest = role === 'honest', term = v.round?.term;
    const prompt = BLUFF_PROMPTS[hashOf((term || '') + p.id) % BLUFF_PROMPTS.length];
    const dirs = v.round?.directions || [];
    return `<button type="button" class="idcard" data-peek="self" aria-label="${esc(p.name)} 的身分牌，按住偷看，或點一下翻開">
      <span class="idcard-inner">
        <span class="face rear" style="--c:${F.COLORS[p.color % 10]}">${ava(p, {}, 'giant')}<b>${esc(p.name)}</b><span class="hold"><i></i>${icon('finger')}</span></span>
        <span class="face front">
          <span class="id-top">${ava(p, { mood: honest ? 'honest' : 'lie' }, 'big')}<strong>${honest ? '老實人' : '瞎掰人'}</strong></span>
          <span class="id-term">${esc(term)}</span>
          <span class="cats">${dirs.map(d => honest ? (d === secret?.category ? `<b>${icon('check')}${esc(d)}</b>` : `<s>${esc(d)}</s>`) : `<b class="q">${esc(d)}？</b>`).join('')}</span>
          <span class="id-text"><span>${honest ? esc(secret?.answer) + (secret?.detail ? '<br>' + esc(secret.detail) : '') : '你不知道答案。<br>挑個領域自己掰！<br><br>' + esc(prompt)}</span></span>
          <span class="id-foot">${honest ? '用自己的話講' : '騙到想想 +2'}</span>
        </span>
      </span>
    </button>`;
  }
  // 字配合牌：先用字數算出放得下的最大字級，再量一次確認；多半一次就中。
  const cells = s => [...s].reduce((n, c) => n + (/[\x20-\x7e]/.test(c) ? .56 : 1), 0);
  function fitCards() {
    document.querySelectorAll('.idcard .id-text').forEach(holder => {
      const text = holder.firstElementChild;
      const dimensions = holder.clientWidth + ':' + holder.clientHeight;
      if (!holder.clientHeight || holder._for === dimensions) return;
      const pad = getComputedStyle(holder), room = holder.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
      const wide = holder.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
      const lines = text.innerHTML.split('<br>').map(l => cells(l.replace(/&[a-z#0-9]+;/g, '字')));
      let size = 31;
      while (size > 13 && lines.reduce((n, l) => n + Math.max(1, Math.ceil(l * size / (wide - size * .4))), 0) * size * 1.5 > room) size--;
      text.style.fontSize = size + 'px';
      while (size > 13 && text.offsetHeight > room) text.style.fontSize = --size + 'px';
      holder._for = dimensions;
    });
  }

  let handShown = '', handClear = 0;
  function renderHand(ctx) {
    const v = ctx.v, r = v.round, wrap = document.getElementById('r-hand');
    const isLocal = ctx.mode === 'local';
    const on = v.phase === 'deal' && (isLocal || ['honest', 'bluffer'].includes(ctx.role));
    wrap.classList.toggle('on', on);
    wrap.inert = !on;
    $app.querySelector('.table').inert = on;
    clearTimeout(handClear);
    if (!on) {
      if (handShown) handClear = setTimeout(() => { patch('o-card', ''); patch('o-foot', ''); }, 450);
      handShown = '';
      return;
    }
    const id = isLocal ? r.speakers[local.handoff.i] : ctx.me, p = playerOf(v, id);
    wrap.style.backgroundColor = F.COLORS[p.color % 10];
    if (themeMeta) themeMeta.content = F.COLORS[p.color % 10];
    let role = ctx.role, secret = ctx.secret;
    if (isLocal) {
      // v 是公開視角，揭曉前沒有 truth；身分要從這支手機上的完整狀態拿。
      role = E.roleOf(local.state, id);
      const c = local.state.cards[r.term];
      secret = role === 'honest' ? { category: c.category, answer: c.answer, detail: c.detail } : null;
    }
    const key = v.turn + r.term + id, holder = document.getElementById('o-card');
    if (handShown !== key) {
      const old = handShown && isLocal ? holder.firstElementChild : null;
      if (old) {
        // 上一張先蓋好再滑走，不會被下一個人看到
        const ghost = old.cloneNode(true);
        ghost.classList.remove('flipped');
        ghost.classList.add('leaving');
        ghost.removeAttribute('data-peek');
        ghost.querySelector('.front')?.remove();
        patch('o-card', idCard(v, role, secret, p, { local: isLocal }));
        holder.appendChild(ghost);
        const gone = M.play(ghost, [{ transform: 'none' }, { transform: 'translateX(-115%) rotate(-9deg)' }], { duration: 420, fill: 'both' });
        gone ? gone.finished.then(() => ghost.remove(), () => ghost.remove()) : ghost.remove();
        M.play(holder.firstElementChild, [{ transform: 'translateX(110%) rotate(9deg)' }, { transform: 'none' }], { duration: 560 });
      } else patch('o-card', idCard(v, role, secret, p, { local: isLocal }));
      handShown = key;
      fitCards();
    }
    if (isLocal) {
      const after = r.speakers[local.handoff.i + 1];
      patch('o-foot', local.handoff.opened ? btn('ho-next', after ? icon('phone') + '傳給' + ava(playerOf(v, after), { detail: false }, 'in') + nextName(v, after) : icon('mic') + '開始講', 'main') : '<p class="peek-tip">輪到你了嗎？點牌看身分</p>');
    } else {
      patch('o-foot', `<div class="queue" style="--n:${r.speakers.length}">${r.speakers.map(x => `<span class="${r.peeked.includes(x) ? 'ok' : 'wait'}">${ava(playerOf(v, x), { detail: false }, 'sm')}${r.peeked.includes(x) ? `<i class="mark">${icon('check')}</i>` : ''}</span>`).join('')}</div>${ctx.canRun ? btn('talk', icon('mic') + '開始講', r.peeked.length < r.speakers.length ? 'paper' : 'main') : ''}`);
    }
  }

  // ---------- 揭曉那一刻 ----------
  let dramaTimers = [];
  function dramaEnd() {
    const el = document.getElementById('r-drama');
    dramaTimers.forEach(clearTimeout); dramaTimers = [];
    if (!el?.classList.contains('on')) return;
    M.morph(() => { el.classList.remove('on', 'hit'); el.innerHTML = ''; });
    M.play(document.querySelector('.truth'), [{ transform: 'translateY(70vh)' }, { transform: 'none' }], { duration: 560 });
  }
  function dramaStart(ctx) {
    const v = ctx.v, r = v.round, good = r.choice === r.truth, p = playerOf(v, r.choice), el = document.getElementById('r-drama');
    if (M.reduced()) { Sound.play(good ? 'halo' : 'lie'); return; }
    el.className = 'drama on ' + (good ? 'good' : 'bad');
    el.innerHTML = `<i class="dr-flood"></i><div class="dr-face">${ava(p, { mood: 'away' }, 'giant', r.choice)}</div><strong>${good ? '老實人！' : '瞎掰！'}</strong>`;
    Sound.play('drum');
    dramaTimers = [setTimeout(() => {
      el.querySelector('.ava').innerHTML = F.face(p.color, { mood: good ? 'honest' : 'lie' });
      el.classList.add('hit');
      Sound.play(good ? 'halo' : 'lie');
      Sound.buzz(good ? 60 : [40, 60, 40]);
    }, 850), setTimeout(dramaEnd, 2350)];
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
  const FLOODS = { topic: F.RED, deal: F.RED, talk: F.RED, vote: F.BLUE, final: F.YELLOW };

  function renderTable() {
    const ctx = tableCtx(), v = ctx.v, r = v.round;
    const key = v.phase + ':' + v.turn + ':' + (r?.term || '');
    const prevKey = ui.lastKey, changed = key !== prevKey;
    const isNew = $app.dataset.kind !== 'table';
    ui.lastKey = key;
    document.body.classList.add('on-table');
    if (changed) { ui.pick = null; closePeek(); if (!isNew) dramaEnd(); }
    M.morph(() => {
      if (mount('table', TABLE)) {
        resizeCards.disconnect();
        for (const id of ['r-card', 'o-card', 'peek-layer']) resizeCards.observe(document.getElementById(id));
        handShown = ''; wireCard(); keepAwake(true);
      }
      const root = $app.querySelector('.table');
      root.dataset.mode = ctx.mode;
      if (root.dataset.phase !== v.phase) { root.dataset.phase = v.phase; document.body.dataset.phase = v.phase; }
      flood(v.phase === 'reveal' ? (r.choice === r.truth ? F.YELLOW : F.RED) : FLOODS[v.phase]);
      patch('r-bar', tableBar(ctx));
      if (r && v.phase !== 'final') {
        if (patch('r-card', word(r.term) + dirsHtml(r.directions)) && !isNew) dealIn();
      }
      patch('r-stage', stageHtml(ctx) + reactsHtml(ctx));
      patch('r-actions', actionsHtml(ctx));
      patch('r-dock', ctx.mode === 'online' && ['talk', 'vote'].includes(v.phase) && ['honest', 'bluffer'].includes(ctx.role)
        ? `<button type="button" class="round" data-peek="layer" aria-label="按住偷看我的身分牌"><span class="cap">${icon('cards')}</span></button>` : '');
      patch('peek-layer', ctx.mode === 'online' && ['talk', 'vote'].includes(v.phase) && ['honest', 'bluffer'].includes(ctx.role)
        ? idCard(v, ctx.role, ctx.secret, playerOf(v, ctx.me)).replace('class="idcard"', 'class="idcard flipped static"').replace('data-peek="self"', 'tabindex="-1"') : '');
      renderHand(ctx);
      fitWords($app);
      fitCards();
    });
    if (changed) onPhaseChange(ctx, prevKey);
    else if (v.phase === 'talk' && r.speaker !== ui.lastSpeaker) Sound.play('slide');
    ui.lastSpeaker = r?.speaker ?? -1;
    tick();
  }
  const dealIn = () => M.play(document.getElementById('r-card'), [{ transform: 'translateY(-70vh) rotate(-16deg)' }, { transform: 'rotate(var(--tilt))' }], { duration: 560 });

  function onPhaseChange(ctx, prevKey) {
    const v = ctx.v;
    window.scrollTo(0, 0);
    document.getElementById('r-stage').scrollTop = 0;
    if (!prevKey) return;
    if (v.note) toast(v.note);
    if (v.phase === 'topic') Sound.play('flip');
    if (v.phase === 'deal') { Sound.play('deal'); if (ctx.mode === 'online' && ['honest', 'bluffer'].includes(ctx.role)) Sound.buzz(40); }
    if (v.phase === 'talk') Sound.play('slide');
    if (v.phase === 'vote') { Sound.play('slide'); if (ctx.role === 'judge') Sound.buzz(30); }
    if (v.phase === 'reveal') dramaStart(ctx);
    if (v.phase === 'final') Sound.play('fanfare');
  }

  // 題目卡可以抓起來甩掉：聽過就換一張。
  function tossCard(v = -900) {
    const el = document.getElementById('r-card');
    if (!el || M.reduced()) return;
    const ghost = el.cloneNode(true), rect = el.getBoundingClientRect(), from = el.style.transform || 'rotate(var(--tilt))', dir = v < 0 ? -1 : 1;
    ghost.removeAttribute('id');
    ghost.classList.add('tossed');
    Object.assign(ghost.style, { left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: el.offsetWidth + 'px', height: el.offsetHeight + 'px' });
    el.parentElement.appendChild(ghost);
    el.style.transform = '';
    const a = M.play(ghost, [{ transform: from }, { transform: `translate(${dir * (innerWidth + 80)}px, ${rect.height * .1}px) rotate(${dir * 24}deg)` }], { duration: Math.max(200, Math.min(420, 420000 / Math.max(900, Math.abs(v)))), easing: 'cubic-bezier(.3,.3,.7,1)', fill: 'both' });
    a ? a.finished.then(() => ghost.remove(), () => ghost.remove()) : ghost.remove();
  }
  function wireCard() {
    const el = document.getElementById('r-card');
    M.drag(el, {
      enabled: () => { const c = tableCtx(); return c.v.phase === 'topic' && c.v.canSwap && c.role !== 'watch' || c.mode === 'local' && c.v.phase === 'topic' && c.v.canSwap; },
      paint: x => { el.style.transform = x ? `translateX(${x}px) rotate(calc(var(--tilt) + ${x * .05}deg))` : ''; },
      onEnd: (x, v) => {
        if (Math.abs(x) < 110 && Math.abs(v) < 650) return false;
        if (Math.sign(x) !== Math.sign(v) && Math.abs(v) > 300) return false;
        tossCard(Math.abs(v) > 300 ? v : Math.sign(x) * 900);
        tableDo(ui.page === 'room' && tableCtx().canRun ? 'swap' : 'know', true);
        return true;
      }
    });
  }

  let lastSpeakerKey = '';
  function watchSpeaker(ctx) {
    const r = ctx.v.round;
    if (ctx.mode !== 'online' || ctx.v.phase !== 'talk' || !r) return;
    const k = ctx.v.turn + ':' + r.speaker;
    if (k === lastSpeakerKey) return;
    lastSpeakerKey = k;
    if (r.speakers[r.speaker] === ctx.me) { Sound.play('turn'); Sound.buzz([60, 40, 60]); }
  }

  // The sand bar updates without re-rendering the stage.
  let lastTickSec = -1;
  function tick() {
    const el = document.querySelector('[data-deadline]');
    if (!el) return;
    const deadline = Number(el.dataset.deadline), total = Number(el.dataset.total);
    const now = Date.now() + (ui.page === 'room' ? net.skew : 0);
    const left = Math.max(0, Math.ceil((deadline - now) / 1000));
    el.lastElementChild.textContent = left;
    el.classList.toggle('urgent', left <= 5);
    el.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, (deadline - now) / (total * 1000)))})`;
    if (left !== lastTickSec) { if (left > 0 && left <= 5) Sound.play('tick'); lastTickSec = left; }
  }
  setInterval(tick, 250);

  // 尺寸也會因下一位的名字、瀏覽器工具列或字型載入而變動。
  const resizeCards = new ResizeObserver(() => { fitWords(); fitCards(); });
  let sizeTimer = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(sizeTimer);
    sizeTimer = requestAnimationFrame(() => { fitWords(); fitCards(); });
  });
  document.fonts?.addEventListener?.('loadingdone', () => {
    fitCache.clear();
    document.querySelectorAll('.q-word').forEach(el => { el._fit = ''; });
    document.querySelectorAll('.id-text').forEach(el => { el._for = ''; });
    fitWords(); fitCards();
  });

  // ---------- peeking ----------
  let peekTimer = null, peekStart = 0, peekEl = null;
  function openPeek(el) {
    peekEl = el;
    if (el.dataset.peek === 'layer') { document.body.classList.add('peeking'); fitCards(); }
    else el.classList.add('flipped');
    Sound.play('flip'); Sound.buzz(12);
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
    } else if (ui.page === 'local' && local?.state.phase === 'deal' && !local.handoff.opened) {
      local.handoff.opened = true;
      saveLocal();
      renderHand(tableCtx());
      M.pop(document.querySelector('#o-foot .btn'), 160);
    }
  }
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-peek]');
    if (!el || e.button > 0) return;
    e.preventDefault();
    Sound.unlock();
    try { el.setPointerCapture(e.pointerId); } catch { /* not supported */ }
    if (isOpen(el)) { closePeek(); Sound.play('flip'); el._toggledClosed = true; return; }
    el._toggledClosed = false;
    peekStart = Date.now();
    openPeek(el);
  });
  const peekUp = e => {
    const el = e.target.closest?.('[data-peek]') || peekEl;
    if (!el || el._toggledClosed) return;
    if (Date.now() - peekStart > 380) { closePeek(); Sound.play('flip'); } // a hold: cover again on release
  };
  document.addEventListener('pointerup', peekUp);
  document.addEventListener('pointercancel', peekUp);
  document.addEventListener('keydown', e => {
    const el = e.target.closest?.('[data-peek]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); isOpen(el) ? closePeek() : openPeek(el); }
    if (e.key === 'Escape') closePeek();
  });
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-peek], .qcard')) e.preventDefault(); });

  // ---------- 按壓回饋：手指碰到的瞬間就下去，不等放開 ----------
  let pressed = null, pressedAt = 0;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.btn, .round, .flat, .poster, .flipcard, button.who, summary');
    if (!el || el.disabled || e.button > 0) return;
    pressed = el; pressedAt = performance.now();
    el.classList.add('down');
    if (!el.dataset.peek) { Sound.play('press'); Sound.buzz(8); }
  }, { passive: true });
  const release = () => {
    if (!pressed) return;
    const el = pressed; pressed = null;
    // 點得再快也看得到按下去
    setTimeout(() => el.classList.remove('down'), Math.max(0, 70 - (performance.now() - pressedAt)));
  };
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', release, { passive: true });

  // ---------- local (pass-and-play) ----------
  function saveLocal() { ls.set(KEYS.local, local); }
  const SETUP = `<main class="setup narrow">
    <header class="pagebar">${round('home', 'back', '回首頁')}<h1>誰來瞎掰？</h1>${round('settings', 'gear', '遊戲設定')}</header>
    <section class="sheet roster">
      <div class="stepper"><b>玩家人數</b>${round('local-minus', 'minus', '減少一人')}<strong id="count" aria-live="polite"></strong>${round('local-plus', 'plus', '增加一人')}</div>
      <p>照座位順序填名字，點頭像換造型</p>
      <ol id="seats"></ol>
    </section>
    <div class="playbar"><p class="error" id="s-error" role="alert"></p>${btn('local-start', icon('play') + '開始遊戲', 'main')}</div>
  </main>`;

  function renderSetup() {
    flood(F.BLUE);
    const fresh = mount('setup', SETUP);
    const list = document.getElementById('seats'), n = prefs.names.length;
    while (list.children.length > n) list.lastElementChild.remove();
    for (let i = 0; i < n; i++) {
      let row = list.children[i];
      if (!row) {
        row = document.createElement('li');
        row.className = 'seat';
        row.innerHTML = `<b>${i + 1}</b><button type="button" data-act="local-face" data-seat="${i}"></button>
          <label><input data-name="${i}" maxlength="10" autocomplete="off" value="${esc(prefs.names[i])}" aria-label="第 ${i + 1} 位的名字">${icon('edit')}</label>`;
        list.appendChild(row);
        M.pop(row, fresh ? i * 45 : 0);
      }
      const color = prefs.colors[i], button = row.querySelector('button'), input = row.querySelector('input');
      if (button.dataset.color !== String(color)) {
        button.dataset.color = color;
        button.innerHTML = ava({ color }) + `<i>${icon('loop')}</i>`;
        button.setAttribute('aria-label', `第 ${i + 1} 位換頭像，目前是${F.NICK[color]}`);
        input.placeholder = F.NICK[color];
      }
      input.enterKeyHint = i === n - 1 ? 'done' : 'next';
    }
    document.getElementById('count').textContent = n;
    $app.querySelector('[data-act="local-minus"]').disabled = n <= 3;
    $app.querySelector('[data-act="local-plus"]').disabled = n >= F.COLORS.length;
    document.getElementById('s-error').textContent = ui.error;
  }

  function localStart() {
    const players = prefs.names.map((n, i) => ({ id: 'p' + i, name: n.trim() || F.NICK[prefs.colors[i]], color: prefs.colors[i] }));
    const fail = msg => { ui.error = msg; ui.page === 'local-setup' ? render() : toast(msg, 'bad'); };
    const duplicate = players.findIndex((p, i) => players.slice(0, i).some(other => p.name === other.name));
    if (duplicate >= 0) {
      const first = players.findIndex(p => p.name === players[duplicate].name);
      fail(`第 ${first + 1}、${duplicate + 1} 位同名，換個名字吧`);
      document.querySelector(`input[data-name="${duplicate}"]`)?.focus();
      return;
    }
    const ratings = ls.get(KEYS.ratings, {});
    const avoid = Object.keys(ratings).filter(t => ratings[t] !== 'fun');
    try {
      const state = E.newMatch({ players, cards: BANK.cards, decks: prefs.decks, cycles: prefs.cycles, talkSeconds: prefs.talkSeconds, seen: ls.get(KEYS.seen, []), avoid });
      local = { state, handoff: { i: 0, opened: false } };
    } catch (e) { return fail(e.message); }
    ui.error = '';
    savePrefs();
    markSeen(local.state.round.term);
    saveLocal();
    Sound.play('deal');
    ui.lastKey = '';
    go('local');
    dealIn();
  }
  function markSeen(term) {
    const seen = ls.get(KEYS.seen, []);
    if (!seen.includes(term)) { seen.push(term); ls.set(KEYS.seen, seen.slice(-600)); }
    preloadFont((local?.state.pile || []).slice(0, 3).join('') + (local?.state.players || []).map(p => p.name).join(''));
  }
  function localDo(type, data = {}) {
    const s = local.state;
    const ok = (() => {
      switch (type) {
        case 'know': case 'swap': { const r = E.swap(s); if (r) markSeen(s.round.term); return r; }
        case 'deal': local.handoff = { i: 0, opened: false }; return E.deal(s);
        case 'ho-next': {
          if (!local.handoff.opened) return false;
          closePeek();
          local.handoff.i++;
          local.handoff.opened = false;
          if (local.handoff.i >= s.round.speakers.length) { s.round.speakers.forEach(id => E.peek(s, id)); return E.talk(s); }
          Sound.play('slide');
          return true;
        }
        // 最後一個人講完就直接進入抓人，少按一下
        case 'next': { const r = E.nextSpeaker(s); if (r && s.round.speaker >= s.round.speakers.length) E.openVote(s); return r; }
        case 'vote': return E.openVote(s);
        case 'talk-more': if (s.phase !== 'vote') return false; s.phase = 'talk'; return true;
        case 'pick': return E.pick(s, data.id);
        case 'advance': { const r = E.advance(s); if (s.phase === 'topic') markSeen(s.round.term); return r; }
        case 'skip': return E.skip(s);
        case 'end': return E.finish(s);
        case 'rate': {
          const all = ls.get(KEYS.ratings, {});
          if (all[s.round.term] === data.val) delete all[s.round.term]; else all[s.round.term] = data.val;
          ls.set(KEYS.ratings, all);
          return true;
        }
      }
      return false;
    })();
    if (ok) { render(); saveLocal(); }
    return ok;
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
    const me = view.members.find(m => m.id === view.you);
    if (me) {
      if (ui.page === 'entry' && prefs.color != null && me.color !== prefs.color) toast(`已入座，頭像是${F.NICK[me.color]}，可在大廳更換`);
      prefs.color = me.color; prefs.name = me.name; savePrefs();
    }
    net.code = code; net.token = token; net.view = null;
    ss.set(KEYS.room, { code, token });
    history.replaceState(null, '', '?room=' + code);
    applyView(view);
    ui.page = 'room';
    ui.error = '';
    ui.lastKey = '';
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
    if (dialog.open) closeModal();
    ss.del(KEYS.room);
    net.code = ''; net.token = ''; net.view = null;
    history.replaceState(null, '', location.pathname);
    keepAwake(false);
    ui.page = 'home';
    render();
    if (message) toast(message);
  }

  function handleFx(f) {
    if (f.kind === 'toast') toast(f.text);
    else if (f.kind === 'react') floatReaction(f.from, f.value);
  }

  let sending = false;
  async function send(type, data = {}) {
    const free = type === 'peek' || type === 'react';
    if (sending && !free) return;
    if (!free) sending = true;
    try {
      const res = await apiCall(`rooms/${net.code}/act`, { type, ...data });
      if (res.left) return leaveLocally();
      if (res.view) applyView(res.view);
      ui.error = '';
    } catch (e) {
      if (e.status === 401 || e.status === 404) leaveLocally(e.message);
      else { toast(e.message, 'bad'); ui.error = e.message; if (ui.page === 'room' && !net.view?.match) render(); }
    } finally { if (!free) sending = false; }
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

  // ---------- dialogs：從底下彈上來的面板，往下拉就關 ----------
  let onAnswer = null, closing = null;
  function modal(title, body, cls = '') {
    closing?.cancel(); closing = null;
    dialog.className = cls;
    dialog.style.transform = '';
    $dialog.innerHTML = `<div class="grab" id="grab"><i></i></div>${title ? `<h2 id="dialog-title">${title}</h2>` : '<span id="dialog-title" hidden>說明</span>'}${body}`;
    if (!dialog.open) {
      dialog.showModal();
      M.play(dialog, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 480 });
    }
    const y = v => { dialog.style.transform = v ? `translateY(${v}px)` : ''; };
    M.drag(document.getElementById('grab'), { axis: 'y', min: 0, paint: y, onEnd: (d, v) => { if (d < 110 && v < 500) return false; closeModal(); return true; } });
  }
  function closeModal(answer = false) {
    const done = onAnswer; onAnswer = null; done?.(answer);
    if (!dialog.open) return;
    const a = M.play(dialog, [{ transform: dialog.style.transform || 'none' }, { transform: 'translateY(105%)' }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    closing = a;
    const shut = () => { closing = null; dialog.style.transform = ''; dialog.close(); a?.cancel(); };
    a ? a.finished.then(shut, () => {}) : shut();
  }
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeModal(); });
  const ask = (title, yes) => new Promise(res => {
    onAnswer = null;
    modal(title, `<div class="acts">${btn('no', '不要', 'paper')}${btn('yes', yes, 'main red')}</div>`);
    onAnswer = res;
  });

  const rulesModal = () => modal('', `<button type="button" class="poster" data-act="close" aria-label="關閉"><img src="${POSTER}" width="1200" height="1600" alt="玩法說明圖"></button>`, 'full');
  const settingsModal = () => modal('設定', `<div id="set-body">${settingsHtml(settingsState(), true, prefs.names.length)}</div>`);
  function menuModal() {
    const online = ui.page === 'room';
    const v = online ? net.view?.match : local?.state;
    const isHost = online ? net.view?.host === net.view?.you : true;
    const live = v && !['reveal', 'final'].includes(v.phase);
    const item = (act, ic, label, cls = '') => flat(act, icon(ic) + label, 'menu-item ' + cls);
    modal('', `${v ? `<div class="scores">${(online ? v.players : E.view(local.state, '').players).filter(p => !p.gone).map(p => `<span>${ava(p, { detail: false }, 'sm')}<b>${p.score}</b></span>`).join('')}</div>` : ''}<div class="menu-list">
      ${online ? item('invite', 'link', '邀朋友') : ''}
      ${item('sound', prefs.sound ? 'sound' : 'mute', prefs.sound ? '聲音：開' : '聲音：關')}
      ${isHost && live ? item('skip', 'shuffle', '跳過這題') : ''}
      ${isHost && v && v.phase !== 'final' ? item('end', 'cup', '直接結算') : ''}
      ${online ? item('leave', 'door', '離開房間', 'danger') : item('home', 'door', '回首頁')}
    </div>`);
  }
  function inviteModal() {
    modal('', `<b class="big-code">${esc(net.code)}</b><div class="qr" id="qr"></div><div class="acts">${btn('copy-link', icon('link') + '複製連結', 'main')}</div>`);
    drawQr(net.code);
  }

  // ---------- navigation ----------
  function go(pageName) { ui.page = pageName; ui.error = ''; render(); }

  function render() {
    if (ui.page === 'room' && net.view?.match) {
      if (dialog.open && $dialog.querySelector('[data-form="rename"]')) closeModal();
      renderTable(); watchSpeaker(tableCtx()); return;
    }
    if (ui.page === 'local' && local) { renderTable(); return; }
    resizeCards.disconnect();
    document.body.classList.remove('on-table', 'peeking');
    delete document.body.dataset.phase;
    ui.lastKey = '';
    dramaTimers.forEach(clearTimeout); dramaTimers = [];
    if (ui.page === 'room' && net.view) { renderLobby(net.view); keepAwake(true); return; }
    if (ui.page === 'room') { page(`<main class="narrow">${WAIT}</main>`); return; }
    keepAwake(false);
    if (ui.page === 'entry') { page(entryPage()); return; }
    if (ui.page === 'local-setup') { renderSetup(); return; }
    ui.page = 'home';
    page(homePage());
  }

  // ---------- events ----------
  const actions = {
    home() { closeModal(); go('home'); },
    rules() { rulesModal(); },
    menu() { menuModal(); },
    invite() { inviteModal(); },
    settings() { settingsModal(); },
    close() { closeModal(); },
    yes() { closeModal(true); },
    no() { closeModal(false); },
    sound(el) {
      prefs.sound = !prefs.sound; savePrefs(); Sound.unlock(); Sound.play('pop');
      el.firstElementChild.innerHTML = icon(prefs.sound ? 'sound' : 'mute') + (prefs.sound ? '聲音：開' : '聲音：關');
    },
    'practice-flip'(el) {
      ui.practiceFlip = !ui.practiceFlip; Sound.play('flip');
      el.classList.toggle('flipped', ui.practiceFlip);
      document.getElementById('try-row').innerHTML = tryRow();
      el.setAttribute('aria-label', ui.practiceFlip ? '蓋回題目' : '翻牌看真相');
    },
    'practice-next'() { ui.practice = (ui.practice + 1) % BANK.practice.length; ui.practiceFlip = false; render(); M.play(document.querySelector('.flipcard'), [{ transform: 'translateX(110%) rotate(10deg)' }, { transform: 'none' }], { duration: 520 }); Sound.play('slide'); },
    online() { ui.entry = ui.code ? 'join' : 'create'; go('entry'); },
    entry(el) { ui.entry = el.dataset.val; ui.error = ''; render(); },
    rejoin() { if (net.code && net.token) { ui.page = 'room'; ui.lastKey = ''; connect(); render(); } },
    'local-setup'() { go('local-setup'); },
    'local-resume'() { if (local) { ui.lastKey = ''; go('local'); } },
    'local-plus'() { if (prefs.names.length < 10) { prefs.names.push(''); savePrefs(); ui.error = ''; render(); Sound.play('pop'); } },
    'local-minus'() { if (prefs.names.length > 3) { prefs.names.pop(); savePrefs(); ui.error = ''; render(); } },
    'local-start': localStart,
    'local-again': localStart,
    set(el) {
      const key = el.dataset.key, val = Number(el.dataset.val);
      if (ui.page === 'room') send('settings', { settings: { [key]: val } });
      else { prefs[key] = val; savePrefs(); refreshSettings(); }
    },
    deck(el) {
      const name = el.dataset.name;
      const cur = [...settingsState().decks];
      const next = cur.includes(name) ? cur.filter(d => d !== name) : [...cur, name];
      if (!next.length) { toast('至少留一組'); return; }
      if (ui.page === 'room') send('settings', { settings: { decks: next } });
      else { prefs.decks = next; savePrefs(); el.classList.toggle('on', next.includes(name)); el.setAttribute('aria-pressed', next.includes(name)); }
    },
    'copy-link'() {
      const link = shareLink(net.code);
      (navigator.clipboard?.writeText(link) || Promise.reject()).then(() => toast('複製好了'), () => toast(link));
    },
    share() { navigator.share?.({ title: '瞎掰俱樂部', text: `來房間 ${net.code} 一起瞎掰！`, url: shareLink(net.code) }).catch(() => {}); },
    async leave() { if (await ask('離開房間？', '離開')) send('leave'); },
    async kick(el) { const m = net.view.members.find(x => x.id === el.dataset.id); if (m && await ask(`請 ${esc(m.name)} 離開？`, '請他離開')) send('kick', { id: m.id }); },
    'local-face'(el) {
      const seat = Number(el.dataset.seat);
      modal(`第 ${seat + 1} 位換頭像`, `<p>點已入座的頭像，兩人就會交換造型。</p>
        ${facesHtml(prefs.colors[seat], { seat })}<div class="acts">${btn('close', '取消', 'main paper')}</div>`);
    },
    'choose-face'(el) {
      const group = el.closest('.swatches'), color = Number(el.dataset.val);
      if (group.hasAttribute('data-seat')) {
        const seat = Number(group.dataset.seat), other = prefs.colors.indexOf(color);
        [prefs.colors[seat], prefs.colors[other]] = [color, prefs.colors[seat]];
        savePrefs(); closeModal(); ui.error = ''; renderSetup();
        Sound.play('pop');
        return;
      }
      group.querySelectorAll('.swatch').forEach(x => x.setAttribute('aria-pressed', x === el));
      if (ui.page === 'entry') prefs.color = color;
      else group.closest('form').querySelector('.error').textContent = '';
    },
    'me-edit'() { meModal(); },
    start() { send('start'); },
    pick(el) { if (ui.pick === el.dataset.id) return; ui.pick = el.dataset.id; Sound.play('pop'); renderTable(); },
    'confirm-pick'() {
      if (!ui.pick) return;
      if (ui.page === 'room') send('pick', { target: ui.pick }); else localDo('pick', { id: ui.pick });
    },
    'drama-skip'() { dramaEnd(); },
    rate(el) { if (ui.page === 'room') send('rate', { value: el.dataset.val }); else localDo('rate', { val: el.dataset.val }); },
    react(el) { send('react', { value: el.dataset.val }); },
    async skip() { if (await ask('跳過這題？', '跳過')) tableDo('skip'); },
    async end() { if (await ask('現在結算？', '結算')) tableDo('end'); },
    lobby() { send('lobby'); }
  };
  for (const t of ['deal', 'swap', 'know', 'talk', 'next', 'vote', 'advance', 'talk-more', 'ho-next']) actions[t] = () => tableDo(t);
  function tableDo(type, tossed = false) {
    // 換題：舊的那張先飛出去，新的一張落下來
    if ((type === 'know' || type === 'swap') && !tossed && ui.page === 'local') tossCard();
    if (ui.page === 'room') { if (type !== 'talk-more') send(type); }
    else if (local) localDo(type);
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
    if (e.target.matches('.seat input')) {
      prefs.names[Number(e.target.dataset.name)] = e.target.value;
      document.getElementById('s-error').textContent = ui.error = '';
      savePrefs();
    }
    if (ui.page === 'entry' && e.target.name === 'name') prefs.name = e.target.value;
    if (e.target.matches('.code-input')) ui.code = e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || !e.target.matches?.('.seat input')) return;
    e.preventDefault();
    const next = e.target.closest('.seat').nextElementSibling;
    if (next) next.querySelector('input').focus(); else e.target.blur();
  });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const kind = form.dataset.form;
    const selected = form.querySelector('.swatch[aria-pressed="true"]');
    if (selected?.disabled) {
      form.querySelector('.error').textContent = '這個頭像有人選了，換一個吧。';
      return;
    }
    const color = selected ? Number(selected.dataset.val) : undefined;
    if (kind === 'rename') {
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      try {
        const res = await apiCall(`rooms/${net.code}/act`, { type: 'rename', name: data.name, color });
        ui.error = '';
        applyView(res.view);
        prefs.name = res.view.members.find(m => m.id === res.view.you).name;
        prefs.color = color;
        savePrefs();
        if (form.isConnected) closeModal();
      } catch (err) {
        form.querySelector('.error').textContent = err.message;
        submit.disabled = false;
      }
      return;
    }
    const name = String(data.name || '').trim();
    if (!name) { ui.error = '填個名字'; return render(); }
    prefs.name = name; savePrefs();
    ui.busy = true; ui.error = ''; render();
    try {
      if (kind === 'create') {
        const res = await apiCall('rooms', { name, color });
        enterRoom(res.code, res.token, res.view);
      } else {
        const code = String(data.code || '').toUpperCase();
        ui.code = code;
        if (!/^[A-Z]{4}$/.test(code)) throw new Error('代碼是四個英文字母');
        const res = await apiCall(`rooms/${code}/join`, { name, color });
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
