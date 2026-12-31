/* 音效與震動。全部即時合成，不用下載音檔。iPhone 的瀏覽器沒有開放震動，靠聲音和按壓動畫。 */
(function (root) {
  'use strict';
  let ctx = null, enabled = () => true;
  const ac = () => {
    if (!ctx) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return null; ctx = new C({ latencyHint: 'interactive' }); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  function tone(freq, dur, type = 'sine', vol = .12, when = 0, to = 0) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  let noise = null;
  function swish(dur = .09, vol = .18, when = 0, freq = 2400) {
    const a = ac(); if (!a) return;
    if (!noise) { noise = a.createBuffer(1, a.sampleRate * .4, a.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = a.currentTime + when, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f).connect(g).connect(a.destination); src.start(t, 0, dur);
  }
  const lib = {
    press: () => { tone(210, .05, 'sine', .16, 0, 90); swish(.012, .1, 0, 3200); },
    flip: () => { swish(.09, .24); swish(.05, .12, .07, 3600); },
    deal: () => [0, .07, .14].forEach(t => swish(.06, .18, t, 2000 + t * 6000)),
    slide: () => swish(.16, .13, 0, 1300),
    tick: () => tone(1046, .05, 'square', .04),
    drum: () => [0, .11, .22, .32, .41, .49, .56, .62, .68, .73, .78].forEach((t, i) => tone(120, .06, 'triangle', .06 + i * .012, t, 70)),
    turn: () => { tone(660, .12, 'triangle', .12); tone(990, .18, 'triangle', .1, .1); },
    // 鼻子變長：滑音往上
    lie: () => { tone(260, .5, 'sawtooth', .05, 0, 1050); tone(262, .5, 'triangle', .1, 0, 1060); tone(1400, .12, 'sine', .07, .5); },
    // 光環冒出來：鐘聲
    halo: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, .7, 'sine', .1, i * .07)),
    fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .28, 'triangle', .13, i * .13)),
    pop: () => tone(520, .09, 'sine', .12, 0, 980)
  };
  root.BluffSound = {
    init(fn) { enabled = fn; },
    play(name) { if (!enabled()) return; try { lib[name]?.(); } catch { /* 被瀏覽器擋下 */ } },
    unlock() { if (enabled()) try { ac(); } catch { /* ignore */ } },
    buzz(ms) { try { navigator.vibrate?.(ms); } catch { /* 不支援 */ } }
  };
})(globalThis);
