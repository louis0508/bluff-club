/* 手感：彈簧動畫、換位滑動、拖曳、按壓回饋。
 * 原則：狀態先換、動畫後補，任何時候都能按下一步；只動 transform 和 opacity，手機才不會掉格。 */
(function (root) {
  'use strict';
  // 真的彈簧解出來的曲線。POP 會過頭一點再回來，GLIDE 滑到定位。
  const canLinear = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)');
  const POP = canLinear ? 'linear(0,0.061,0.206,0.39,0.578,0.748,0.886,0.988,1.055,1.093,1.106,1.103,1.089,1.07,1.05,1.031,1.016,1.004,0.996,0.991,0.989,0.989,0.99,0.992,0.994,0.996,1)' : 'cubic-bezier(.3,1.5,.5,1)';
  const GLIDE = canLinear ? 'linear(0,0.065,0.207,0.372,0.529,0.663,0.771,0.852,0.911,0.951,0.977,0.993,1.002,1.006,1.008,1.007,1.007,1.005,1.004,1.003,1)' : 'cubic-bezier(.2,.9,.3,1)';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function play(el, frames, opts = {}) {
    if (!el || reduced() || !el.animate) return null;
    return el.animate(frames, { duration: 514, easing: GLIDE, fill: 'backwards', ...opts });
  }
  const pop = (el, delay = 0) => play(el, [{ transform: 'scale(.4)', opacity: 0 }, { opacity: 1, offset: .25 }, { transform: 'none', opacity: 1 }], { duration: 529, easing: POP, delay });

  // 換畫面前後都在的東西（data-flip 相同）從舊位置滑到新位置。動到一半再換也會從當下的位置接著走。
  function morph(update) {
    if (reduced()) return update();
    const before = new Map();
    for (const el of document.querySelectorAll('[data-flip]')) before.set(el.dataset.flip, el.getBoundingClientRect());
    update();
    const jobs = [];
    for (const el of document.querySelectorAll('[data-flip]')) {
      const a = before.get(el.dataset.flip), b = el.getBoundingClientRect();
      if (!b.width) continue;
      if (!a || !a.width) { jobs.push([el, null]); continue; }
      const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2, s = a.width / b.width;
      if (Math.abs(dx) + Math.abs(dy) > 2 || Math.abs(s - 1) > .02) jobs.push([el, `translate(${dx}px,${dy}px) scale(${s})`]);
    }
    let fresh = 0;
    for (const [el, from] of jobs) from ? play(el, [{ transform: from }, { transform: 'none' }]) : pop(el, Math.min(fresh++, 9) * 28);
  }

  // 放手後接著手指的速度走
  function springTo(x, v, to, onUpdate, onDone, k = 380, c = 30) {
    let last = performance.now(), id = 0;
    const step = now => {
      let dt = Math.min(.034, (now - last) / 1000);
      last = now;
      for (; dt > 0; dt -= .004) { const h = Math.min(.004, dt); v += (-k * (x - to) - c * v) * h; x += v * h; }
      if (Math.abs(x - to) < .4 && Math.abs(v) < 12) { onUpdate(to); onDone?.(); return; }
      onUpdate(x);
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }

  // 拖曳：axis 是 'x' 或 'y'。onEnd(位移, 速度 px/s) 回傳 true 表示自己處理後續，否則彈回原位。
  function drag(el, { axis = 'x', enabled = () => true, min = -Infinity, paint, onEnd }) {
    let start = null, pos = 0, stop = null, trail = [];
    const at = e => axis === 'x' ? e.clientX : e.clientY;
    el.addEventListener('pointerdown', e => {
      if (e.button > 0 || !enabled(e)) return;
      stop?.(); stop = null;
      start = at(e) - pos; trail = [[e.timeStamp, at(e)]];
    });
    el.addEventListener('pointermove', e => {
      if (start === null) return;
      const next = at(e) - start;
      if (Math.abs(next) < 6 && !el._dragging) return;
      if (!el._dragging) { el._dragging = true; el.getAnimations?.().forEach(a => a.cancel()); try { el.setPointerCapture(e.pointerId); } catch { /* 已放開 */ } }
      pos = next < min ? min + (next - min) * .2 : next;
      trail.push([e.timeStamp, at(e)]);
      if (trail.length > 6) trail.shift();
      paint(pos);
    });
    const end = e => {
      if (start === null) return;
      start = null;
      if (!el._dragging) return;
      setTimeout(() => { el._dragging = false; }, 0);
      const [t0, p0] = trail[0], v = e.type === 'pointercancel' ? 0 : (at(e) - p0) / Math.max(8, e.timeStamp - t0) * 1000;
      if (e.type !== 'pointercancel' && onEnd(pos, v)) { pos = 0; return; }
      stop = springTo(pos, v, 0, x => { pos = x; paint(x); });
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  root.BluffMotion = { POP, GLIDE, reduced, play, pop, morph, springTo, drag };
})(globalThis);
