/* 十張臉。身分只用臉來說：長鼻子＝瞎掰人、光環＝老實人、放大鏡＝想想。
 * 遊戲畫面、說明大圖、圖示都用這一份，改這裡就會一起變。 */
(function (root) {
  'use strict';
  const INK = '#16120f', PAPER = '#fbeed3', RED = '#f0482d', BLUE = '#2b46c8', YELLOW = '#ffc61a';
  const COLORS = ['#ffd23f', '#ff9478', '#86cdf7', '#a3dd80', '#c9adf8', '#ffa3cd', '#66d3ba', '#f4b880', '#e9e36a', '#9aabff'];
  // 沒填名字時就用長相當名字，不打字也能開局。
  const NICK = ['油頭', '貝雷', '眼鏡', '翹鬍', '丸子', '瀏海', '爆炸頭', '帽帽', '刺蝟', '大鬍子'];

  const st = (w, c = INK) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  const HEAD = 'M22 62C22 34 40 22 60 22S98 34 98 62C98 90 82 109 60 109S22 90 22 62Z';
  const SHADE = 'M98 62C98 90 82 109 60 109C49 109 40 104 34 96C62 100 86 84 88 38C94 45 98 53 98 62Z';
  const CROP = 'M23 56C18 30 38 15 60 15S103 30 97 56C93 45 87 39 79 36L70 41L61 35L51 41L43 35C33 39 27 46 23 56Z';

  // back：頭的後面；front：蓋在頭上；over：蓋在五官上
  const LOOKS = [
    { front: `<path d="M20 58C10 30 30 2 64 5C94 1 112 22 100 54C98 45 92 39 84 38C68 42 46 42 35 33C31 42 27 48 25 60Z" fill="${INK}"/><path d="M38 21C50 11 70 11 82 18M44 30C56 24 72 25 84 30" ${st(3, PAPER)}/>` },
    { back: `<path d="M16 88C5 62 12 24 60 22S115 62 104 88C98 96 84 94 84 84H36C36 94 22 96 16 88Z" fill="${INK}"/>`,
      front: `<path d="M22 60C22 40 34 30 46 28L84 30C94 38 98 48 98 60C92 46 82 40 72 40C58 50 36 48 22 60Z" fill="${INK}"/><path d="M15 34C10 12 46-1 74 4C102 8 115 24 106 37C84 27 42 24 15 34Z" fill="${BLUE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M66 3C66-3 70-6 76-6" ${st(6)}/>` },
    { front: `<path d="${CROP}" fill="${INK}"/><path d="M42 24C52 18 68 18 78 24" ${st(3, PAPER)}/>`,
      over: `<g ${st(4.5)}><circle cx="45" cy="62" r="15"/><circle cx="75" cy="62" r="15"/><path d="M30 60L20 57M90 60L100 57"/></g>` },
    { front: `<path d="M20 64C16 52 20 44 27 42L25 64ZM100 64C104 52 100 44 93 42L95 64Z" fill="${INK}"/><path d="M42 33C49 28 57 27 64 28" ${st(5, '#fff')}/>`,
      over: `<path class="tache" d="M60 82C52 76 38 77 29 90C27 84 23 82 19 84C24 98 48 98 60 88C72 98 96 98 101 84C97 82 93 84 91 90C82 77 68 76 60 82Z" fill="${INK}"/>`, mouthY: 6 },
    { back: `<circle cx="26" cy="20" r="16" fill="${INK}"/><circle cx="94" cy="20" r="16" fill="${INK}"/><path d="M19 15C21 11 25 9 29 10M87 15C89 11 93 9 97 10" ${st(3, PAPER)}/>`,
      front: `<path d="M21 60C19 32 40 17 60 17S101 32 99 60C92 52 85 44 78 34C66 46 48 46 42 34C35 44 28 52 21 60Z" fill="${INK}"/><path d="M60 17V36" ${st(2.5, PAPER)}/>` },
    { back: `<path d="M13 106C4 60 10 10 60 10S116 60 107 106C101 115 84 113 83 102H37C36 113 19 115 13 106Z" fill="${INK}"/>`,
      front: `<path d="M22 57C22 32 40 19 60 19S98 32 98 57C86 50 34 50 22 57Z" fill="${INK}"/><path d="M44 27C54 23 68 23 78 28" ${st(3, PAPER)}/>` },
    { back: `<path d="M14 66C2 58 4 42 14 38C10 24 22 12 34 14C40 0 62-4 72 6C86 0 104 10 102 26C116 32 118 52 106 60C108 66 104 72 98 70L22 72Z" fill="${INK}"/>`,
      front: `<path d="M23 54C27 34 44 26 60 26S93 34 97 54C84 41 36 41 23 54Z" fill="${INK}"/><g ${st(3, PAPER)}><path d="M28 26C31 22 36 21 40 23M56 12C61 9 67 10 70 14M88 26C92 26 95 29 95 33"/></g>` },
    { front: `<path d="M22 50C20 20 42 9 60 9S100 20 98 50Z" fill="${RED}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M20 50C42 38 92 37 120 52C118 61 102 57 88 54C62 49 40 51 22 57C17 57 16 52 20 50Z" fill="${INK}"/><circle cx="60" cy="9" r="4.5" fill="${INK}"/><path d="M36 25C40 20 46 18 51 17" ${st(3, PAPER)}/>` },
    { front: `<path d="M26 50L16 30L31 33L28 11L45 23L52 1L63 19L78 2L80 23L98 13L92 34L106 32L95 51C80 34 42 34 26 50Z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M50 24L54 14M70 25L74 15" ${st(3, PAPER)}/>` },
    { front: `<path d="${CROP}" fill="${INK}"/><path d="M22 47C40 38 80 38 98 47L98 37C80 28 40 28 22 37Z" fill="${RED}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M21 64C20 98 40 115 60 115S100 98 99 64C94 74 87 78 80 78C70 74 50 74 40 78C33 78 26 74 21 64Z" fill="${INK}"/>`, beard: true }
  ];

  const eye = (x, y, px = 0, py = 0) => `<ellipse cx="${x}" cy="${y}" rx="8.5" ry="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${x + px}" cy="${y + py}" r="4.8" fill="${INK}"/><circle cx="${x + px + 1.6}" cy="${y + py - 1.8}" r="1.5" fill="#fff"/>`;
  const lidEye = (x, y, c, tilt) => `${eye(x, y, 2.5, 2)}<path d="M${x - 11} ${y - 13}H${x + 11}V${y - 1 + tilt}L${x - 11} ${y - 1 - tilt}Z" fill="${c}"/><path d="M${x - 10} ${y - 1 - tilt}L${x + 10} ${y - 1 + tilt}" ${st(4)}/>`;

  const EYES = {
    idle: () => `<g class="f-eyes">${eye(45, 62)}${eye(75, 62)}</g><path d="M37 47C41 44 48 44 52 46M68 46C72 44 79 44 83 47" ${st(4)}/>`,
    lie: c => `${lidEye(45, 58, c, 2)}${lidEye(75, 58, c, -2)}<path d="M35 43C40 37 48 38 53 43M67 43C72 36 81 36 86 41" ${st(4.5)}/>`,
    honest: () => `<path d="M36 64C39 55 50 55 53 64M67 64C70 55 81 55 84 64" ${st(5)}/>`,
    judge: c => lidEye(45, 60, c, 1) + `<path d="M35 45L53 49" ${st(5)}/>`,
    away: () => `<path d="M36 62H53M67 62H84" ${st(4.5)}/>`
  };
  const mouth = (mood, look) => {
    const y = look.mouthY || 0, line = look.beard ? PAPER : INK;
    if (mood === 'talk') return `<g class="f-talk"><path d="M45 ${87 + y}C45 ${81 + y} 75 ${81 + y} 75 ${87 + y}C75 ${106 + y} 45 ${106 + y} 45 ${87 + y}Z" fill="${INK}" stroke="${look.beard ? PAPER : INK}" stroke-width="3"/><path d="M51 ${97 + y}C54 ${92 + y} 66 ${92 + y} 69 ${97 + y}C66 ${102 + y} 54 ${102 + y} 51 ${97 + y}Z" fill="${RED}"/></g>`;
    if (mood === 'lie') return `<path d="M46 ${93 + y}C56 ${100 + y} 72 ${99 + y} 80 ${88 + y}C72 ${91 + y} 56 ${93 + y} 46 ${93 + y}Z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M57 ${94 + y}V${97 + y}M66 ${92 + y}V${97 + y}" ${st(2.2)}/>`;
    if (mood === 'honest') return `<path d="M44 ${84 + y}C48 ${101 + y} 72 ${101 + y} 76 ${84 + y}Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    if (mood === 'judge') return `<path d="M48 ${95 + y}C54 ${89 + y} 64 ${89 + y} 70 ${94 + y}" ${st(4.5, line)}/>`;
    return `<path d="M47 ${90 + y}C53 ${97 + y} 67 ${97 + y} 73 ${90 + y}" ${st(4.5, line)}/>`;
  };
  const longNose = c => `<g class="f-nose"><path d="M54 69C74 66 118 60 146 59C156 60 156 73 147 75C120 79 78 86 57 84C47 82 46 71 54 69Z" fill="${c}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M124 62C134 60 143 59 146 60C154 61 154 72 146 74C138 75 130 76 124 77C128 72 128 67 124 62Z" fill="${RED}"/><path d="M72 71C88 69 104 67 114 66" ${st(3, '#ffffffb0')}/></g>`;
  const HALO = `<g class="f-halo"><ellipse cx="60" cy="-9" rx="33" ry="9" ${st(13)}/><ellipse cx="60" cy="-9" rx="33" ry="9" ${st(6.5, YELLOW)}/></g>`;
  const GLASS = `<g class="f-glass"><path d="M90 82L108 106" ${st(15)}/><path d="M91 83L108 106" ${st(7, BLUE)}/><circle cx="76" cy="62" r="23" fill="#fff" stroke="${INK}" stroke-width="12"/><circle cx="76" cy="62" r="23" fill="${PAPER}" stroke="${BLUE}" stroke-width="5"/><ellipse cx="76" cy="62" rx="15" ry="16" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="77" cy="63" r="9" fill="${INK}"/><circle cx="80.500" cy="59" r="3" fill="#fff"/></g>`;
  const CROWN = `<g class="f-crown"><path d="M26 16L20-20L42-4L60-28L78-4L100-20L94 16C74 9 46 9 26 16Z" fill="${YELLOW}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="-1" r="4.500" fill="${RED}"/></g>`;

  // mood：idle | talk | lie | honest | judge | away
  function inner(i, { mood = 'idle', crown = false, detail = true } = {}) {
    const n = ((i | 0) % 10 + 10) % 10, c = COLORS[n], look = LOOKS[n];
    return (look.back || '') +
      `<g fill="${c}" stroke="${INK}" stroke-width="5"><circle cx="21" cy="68" r="8"/><circle cx="99" cy="68" r="8"/><path d="${HEAD}"/></g>` +
      (detail ? `<path d="${SHADE}" fill="url(#ht)" opacity=".34"/>` : '') +
      `<g fill="${RED}" opacity=".5"><circle cx="33" cy="79" r="6"/><circle cx="87" cy="79" r="6"/></g>` +
      (look.front || '') + (EYES[mood] || EYES.idle)(c) + (mood === 'judge' || mood === 'lie' ? '' : look.over && n === 2 ? look.over : '') +
      (mood === 'lie' ? '' : `<path d="M59 67C53 76 55 80 63 79" ${st(4)}/>`) +
      mouth(mood, look) + (n === 3 ? look.over : '') +
      (mood === 'lie' ? longNose(c) : '') + (mood === 'honest' ? HALO : '') + (mood === 'judge' ? GLASS : '') + (crown ? CROWN : '');
  }
  const face = (i, opts = {}) => `<svg class="face-svg" viewBox="0 0 120 120" aria-hidden="true">${inner(i, opts)}</svg>`;
  const DEFS = `<pattern id="ht" width="5.200" height="5.200" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="2.600" cy="2.600" r="1.500" fill="${INK}"/></pattern>`;

  root.BluffFaces = { face, inner, DEFS, COLORS, NICK, INK, PAPER, RED, BLUE, YELLOW };
})(globalThis);
