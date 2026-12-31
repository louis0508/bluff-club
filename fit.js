/* 題名排版：在詞與詞之間試每一種折法，選字最大的那一種。 */
(function (root) {
  'use strict';
  const LEAD = 1.04, TALL = 1.45; // TALL：上下還有空位時，字最多拉長幾倍
  // words：可以折行的最小單位；measure(字串)＝字級 1 時的寬度；回傳最好的折法、字級、拉長倍數
  function layoutTerm(words, measure, boxW, boxH, max = 260) {
    const n = words.length, total = words.join('');
    let best = null;
    for (let mask = 0; mask < 1 << Math.min(n - 1, 9); mask++) {
      const lines = [];
      let cur = words[0];
      for (let i = 1; i < n; i++) { if (mask >> (i - 1) & 1) { lines.push(cur); cur = words[i]; } else cur += words[i]; }
      lines.push(cur);
      const widths = lines.map(measure), wide = Math.max(...widths);
      const size = Math.min(max, boxW / wide, boxH / (lines.length * LEAD));
      let score = size * Math.pow(.97, lines.length - 1);
      // 一行只剩一個字很難念，除非整個詞本來就很短
      if (lines.length > 1 && widths.some(w => w < 1.3)) score *= [...total].length <= 3 ? .55 : .7;
      if (!best || score > best.score) best = { score, size, lines };
    }
    best.stretch = Math.max(1, Math.min(TALL, boxH / (best.lines.length * LEAD * best.size)));
    return best;
  }
  root.BluffFit = { layoutTerm, LEAD };
})(globalThis);
