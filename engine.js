/* 瞎掰俱樂部遊戲規則引擎。瀏覽器（同桌模式）與伺服器（線上房間）共用。
 * 狀態是純 JSON，可以直接存進 localStorage 或傳給伺服器。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BluffEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PHASES = ['topic', 'deal', 'talk', 'vote', 'reveal', 'final'];
  const LIVE = new Set(['topic', 'deal', 'talk', 'vote']);

  function shuffle(values, rand = Math.random) {
    const out = [...values];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // Interleave decks so consecutive cards come from different decks, unseen cards first.
  function buildPile(cards, { seen = [], avoid = [], rand = Math.random } = {}) {
    const seenSet = new Set(seen), avoidSet = new Set(avoid);
    const tiers = [[], [], []];
    for (const c of cards) tiers[avoidSet.has(c.term) ? 2 : seenSet.has(c.term) ? 1 : 0].push(c);
    const pile = [];
    for (const tier of tiers) {
      const stacks = new Map();
      for (const c of shuffle(tier, rand)) {
        const k = c.deck || c.category;
        if (!stacks.has(k)) stacks.set(k, []);
        stacks.get(k).push(c.term);
      }
      let last = null;
      while (stacks.size) {
        let keys = shuffle([...stacks.keys()], rand);
        if (keys.length > 1 && keys[0] === last) keys.push(keys.shift());
        for (const k of keys) {
          const stack = stacks.get(k);
          pile.push(stack.pop());
          last = k;
          if (!stack.length) stacks.delete(k);
        }
      }
    }
    return pile;
  }

  const active = s => s.players.filter(p => !p.gone);
  const idx = (s, id) => s.players.findIndex(p => p.id === id);
  const cardOf = (s, term) => s.cards[term];

  function newMatch(opts) {
    const rand = opts.rand || Math.random;
    const players = opts.players.map(p => ({ id: String(p.id), name: String(p.name), color: p.color | 0 }));
    if (players.length < 3) throw new Error('至少需要 3 位玩家');
    const cycles = Math.max(1, Math.min(3, opts.cycles | 0 || 1));
    const pool = opts.cards.filter(c => !opts.decks || opts.decks.includes(c.deck));
    const pile = buildPile(pool, { seen: opts.seen, avoid: opts.avoid, rand });
    const rounds = players.length * cycles;
    if (pile.length < rounds) throw new Error('選的牌組題數不夠，請多勾幾個牌組');
    const s = {
      v: 2,
      phase: 'topic',
      turn: 0,
      rounds,
      cycles,
      talkSeconds: Math.max(0, Math.min(120, opts.talkSeconds | 0)),
      players,
      scores: Object.fromEntries(players.map(p => [p.id, 0])),
      lastJudge: Math.floor(rand() * players.length) - 1,
      pile,
      cards: Object.fromEntries(pool.map(c => [c.term, c])),
      drawn: [],
      history: [],
      round: null,
      note: ''
    };
    startRound(s, rand, opts.now);
    return s;
  }

  function nextJudgeIndex(s) {
    const n = s.players.length;
    for (let step = 1; step <= n; step++) {
      const i = (((s.lastJudge + step) % n) + n) % n;
      if (!s.players[i].gone) return i;
    }
    return -1;
  }

  function drawTerm(s) {
    const term = s.pile.shift();
    if (term) s.drawn.push(term);
    return term;
  }

  function directionsFor(s, term, rand) {
    const c = cardOf(s, term);
    return c ? shuffle([c.category, ...(c.decoys || [])], rand) : [];
  }

  function startRound(s, rand = Math.random, now = Date.now()) {
    if (active(s).length < 3) return finish(s, '人數不足三人，提前結算。');
    const term = drawTerm(s);
    if (!term) return finish(s, '牌堆抽完了，提前結算。');
    s.turn++;
    const j = nextJudgeIndex(s);
    s.lastJudge = j;
    const judge = s.players[j].id;
    // Clockwise from the judge's left, like passing around a real table.
    const order = [];
    for (let step = 1; step < s.players.length; step++) {
      const p = s.players[(j + step) % s.players.length];
      if (!p.gone) order.push(p.id);
    }
    s.round = {
      term,
      judge,
      speakers: order,
      truth: order[Math.floor(rand() * order.length)],
      directions: directionsFor(s, term, rand),
      peeked: [],
      speaker: 0,
      speakerAt: 0,
      choice: null,
      delta: null,
      swaps: 0,
      startedAt: now
    };
    s.phase = 'topic';
    s.note = '';
    return true;
  }

  function finish(s, note = '') {
    s.phase = 'final';
    s.note = note;
    return true;
  }

  // ----- actions -----
  function swap(s, rand = Math.random) {
    if (s.phase !== 'topic' && s.phase !== 'deal') return false;
    if (s.pile.length <= Math.max(0, s.rounds - s.turn)) return false;
    const term = drawTerm(s);
    if (!term) return false;
    s.round.term = term;
    s.round.directions = directionsFor(s, term, rand);
    s.round.swaps++;
    s.round.peeked = [];
    s.phase = 'topic';
    return true;
  }
  const canSwap = s => (s.phase === 'topic' || s.phase === 'deal') && s.pile.length > Math.max(0, s.rounds - s.turn);

  function deal(s) {
    if (s.phase !== 'topic') return false;
    s.phase = 'deal';
    return true;
  }

  function peek(s, id) {
    if (!s.round || !['deal', 'talk', 'vote'].includes(s.phase)) return false;
    if (!s.round.speakers.includes(id) || s.round.peeked.includes(id)) return false;
    s.round.peeked.push(id);
    return true;
  }

  function talk(s, now = Date.now()) {
    if (s.phase !== 'deal') return false;
    s.phase = 'talk';
    s.round.speaker = 0;
    s.round.speakerAt = now;
    return true;
  }

  function nextSpeaker(s, now = Date.now()) {
    if (s.phase !== 'talk') return false;
    if (s.round.speaker >= s.round.speakers.length) return false;
    s.round.speaker++;
    s.round.speakerAt = now;
    return true;
  }

  function openVote(s) {
    if (s.phase !== 'talk') return false;
    s.phase = 'vote';
    return true;
  }

  function pick(s, target) {
    if (s.phase !== 'vote' || !s.round.speakers.includes(target)) return false;
    const r = s.round;
    r.choice = target;
    const delta = {};
    if (target === r.truth) {
      delta[r.truth] = 1;
      delta[r.judge] = 1;
    } else {
      delta[target] = 2;
    }
    for (const [id, n] of Object.entries(delta)) s.scores[id] = (s.scores[id] || 0) + n;
    r.delta = delta;
    s.history.push({ turn: s.turn, term: r.term, judge: r.judge, truth: r.truth, choice: target });
    s.phase = 'reveal';
    return true;
  }

  function advance(s, rand = Math.random, now = Date.now()) {
    if (s.phase !== 'reveal') return false;
    if (s.turn >= s.rounds) return finish(s);
    return startRound(s, rand, now);
  }

  // Abandon the current round without scoring; the next judge takes over.
  function skip(s, rand = Math.random, now = Date.now()) {
    if (!LIVE.has(s.phase)) return false;
    s.turn--;
    return startRound(s, rand, now);
  }

  function addPlayer(s, p) {
    const id = String(p.id);
    const existing = s.players.find(x => x.id === id);
    if (existing) { existing.gone = false; existing.name = p.name; return true; }
    s.players.push({ id, name: String(p.name), color: p.color | 0 });
    s.scores[id] = 0;
    return true;
  }

  function removePlayer(s, id, rand = Math.random, now = Date.now()) {
    const p = s.players.find(x => x.id === id);
    if (!p || p.gone) return false;
    p.gone = true;
    if (s.phase === 'final') return true;
    if (active(s).length < 3) return finish(s, '人數不足三人，提前結算。');
    const r = s.round;
    if (!r || !LIVE.has(s.phase)) return true;
    if (id === r.judge || id === r.truth) {
      s.note = id === r.judge ? '想想離開了，換下一位想想。' : '老實人離開了，這題作廢重抽。';
      const note = s.note;
      if (id !== r.judge) s.lastJudge = idx(s, r.judge) - 1;
      s.turn--;
      startRound(s, rand, now);
      s.note = note;
      return true;
    }
    const at = r.speakers.indexOf(id);
    if (at >= 0) {
      r.speakers.splice(at, 1);
      r.peeked = r.peeked.filter(x => x !== id);
      if (at < r.speaker) r.speaker--;
    }
    return true;
  }

  function roleOf(s, id) {
    const r = s.round;
    if (!r) return 'watch';
    if (id === r.judge) return 'judge';
    if (r.speakers.includes(id)) return id === r.truth ? 'honest' : 'bluffer';
    return 'watch';
  }

  function awards(s) {
    const tally = key => {
      const m = {};
      for (const h of s.history) {
        const id = key(h);
        if (id) m[id] = (m[id] || 0) + 1;
      }
      const top = Math.max(0, ...Object.values(m));
      return top ? { ids: Object.keys(m).filter(id => m[id] === top), count: top } : null;
    };
    return [
      { key: 'actor', title: '影帝影后', blurb: '最常把想想騙走的瞎掰人', unit: '次騙倒想想', ...tally(h => h.choice !== h.truth ? h.choice : null) },
      { key: 'detective', title: '神探', blurb: '當想想時最常抓到老實人', unit: '次抓到老實人', ...tally(h => h.choice === h.truth ? h.judge : null) },
      { key: 'honest', title: '誠實沒人信', blurb: '明明講真話卻沒被選', unit: '次講真話沒人信', ...tally(h => h.choice !== h.truth ? h.truth : null) }
    ].filter(a => a.ids && a.ids.length && a.ids.length <= 2);
  }

  function standings(s) {
    return [...s.players].sort((a, b) => (s.scores[b.id] || 0) - (s.scores[a.id] || 0))
      .map(p => ({ id: p.id, name: p.name, color: p.color, score: s.scores[p.id] || 0, gone: !!p.gone }));
  }

  // What one seat at the table is allowed to see.
  function view(s, viewer) {
    const r = s.round;
    const out = {
      phase: s.phase,
      turn: s.turn,
      rounds: s.rounds,
      talkSeconds: s.talkSeconds,
      note: s.note,
      canSwap: canSwap(s),
      players: s.players.map(p => ({ id: p.id, name: p.name, color: p.color, gone: !!p.gone, score: s.scores[p.id] || 0 })),
      role: roleOf(s, viewer),
      round: null
    };
    if (r && s.phase !== 'final') {
      const c = cardOf(s, r.term) || {};
      out.round = {
        term: r.term,
        no: c.no || 0,
        judge: r.judge,
        speakers: r.speakers,
        directions: r.directions,
        peeked: r.peeked,
        speaker: r.speaker,
        speakerAt: r.speakerAt,
        swaps: r.swaps
      };
      if (out.role === 'honest') out.secret = { category: c.category, answer: c.answer, detail: c.detail, original: c.original || '' };
      if (s.phase === 'reveal') {
        out.round.truth = r.truth;
        out.round.choice = r.choice;
        out.round.delta = r.delta;
        out.round.card = c;
      }
    }
    if (s.phase === 'final') {
      out.standings = standings(s);
      out.awards = awards(s);
      out.recap = s.history.map(h => ({ ...h, card: cardOf(s, h.term) }));
    }
    return out;
  }

  return {
    PHASES, shuffle, buildPile, newMatch, startRound, swap, canSwap, deal, peek, talk, nextSpeaker,
    openVote, pick, advance, skip, addPlayer, removePlayer, roleOf, view, standings, awards, finish
  };
});
