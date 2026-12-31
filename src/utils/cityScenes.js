// Original city drawings for the finds pages, made only of shapes in the brand colours. No photos, nothing to download.
// Every scene is 400 wide and 500 high. The sky (top 230) stays calm so words can sit on it; the city is between 230 and 450.

const INK = '#14213D', TEAL = '#0F4C5C', DEEP = '#0A3844', GOLD = '#D9B25F', LIGHT = '#F2D08A', CREAM = '#F7F1E6';
// The same "random" every time, so a drawing never changes between visits
const dice = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const n = v => Math.round(v * 10) / 10;
const P = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, stroke, w = 1.5, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const box = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;

/* ── Pieces ── */
const SKIES = {
  dusk:   [['0', '#0A3440'], ['.42', '#0F4C5C'], ['.68', '#4F8580'], ['.82', '#D9B25F'], ['.9', '#F8DDA0']],
  night:  [['0', '#0E1830'], ['.4', '#14213D'], ['.66', '#2C4B66'], ['.82', '#C99F55'], ['.9', '#F2D08A']],
  day:    [['0', '#FBF6EC'], ['.4', '#F7E9C9'], ['.7', '#F2D08A'], ['.9', '#F9E7BC']],
};
let wear = '';   // one sky for every city, where the page around it is teal
const sky = (id, kind) => `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">${(SKIES[wear] || SKIES[kind]).map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="#FFF3D2" stop-opacity=".95"/><stop offset=".35" stop-color="#FBE2A6" stop-opacity=".5"/><stop offset="1" stop-color="#F2D08A" stop-opacity="0"/></radialGradient></defs>${wear === 'none' ? '' : `<rect width="400" height="500" fill="url(#${id}s)"/>`}`;
const sun = (id, x, y, r = 26, c = '#FFF6DE') => `<circle class="sc-glow" cx="${x}" cy="${y}" r="${r * 5.5}" fill="url(#${id}g)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
function stars(seed, many = 26, low = 190) { const r = dice(seed); let d = ''; for (let i = 0; i < many; i++) d += `<circle cx="${n(r() * 400)}" cy="${n(r() * low)}" r="${n(.5 + r() * .9)}" opacity="${n(.35 + r() * .6)}"/>`; return `<g fill="${CREAM}">${d}</g>`; }
const cloud = (x, y, w, c, o = .5) => `<g fill="${c}" opacity="${o}"><rect x="${x}" y="${y}" width="${w}" height="5" rx="2.5"/><rect x="${x + w * .18}" y="${y - 6}" width="${w * .5}" height="5" rx="2.5"/><rect x="${x + w * .3}" y="${y + 6}" width="${w * .6}" height="4" rx="2"/></g>`;
const birds = (x, y, c) => line(`M${x} ${y}q4 -5 8 0q4 -5 8 0M${x + 24} ${y - 9}q3 -4 6 0q3 -4 6 0M${x + 34} ${y + 5}q3 -4 6 0q3 -4 6 0`, c, 1.3);

/** A tower with a bright side, a dark side and lit windows */
function tower(x, top, w, base, face, side, r, { lit = .55, win = LIGHT, cap = '' } = {}) {
  let on = '', off = '';
  const step = 7, cols = Math.max(2, Math.floor((w - 5) / 6)), gap = (w - 5) / cols;
  for (let y = top + 7; y < base - 8; y += step) for (let i = 0; i < cols; i++) { const b = box(x + 3.4 + i * gap, y, gap - 2.2, 3.8); if (r() < lit) on += b; else off += b; }
  return P(box(x, top, w, base - top), face) + P(box(x + w * .72, top, w * .28, base - top), side, 'opacity=".55"') + P(off, side, 'opacity=".6"') + P(on, win) + line(`M${x} ${top}h${w}`, win, 1.4, 'opacity=".9"')
    + (cap === 'mast' ? line(`M${x + w / 2} ${top}v-16`, win, 1.6) : cap === 'box' ? P(box(x + w * .25, top - 7, w * .5, 7), face) : cap === 'slope' ? P(`M${x} ${top}L${x + w} ${top - 14}V${top}z`, face) + line(`M${x} ${top}L${x + w} ${top - 14}`, win, 1.4) : '');
}
/** A detached house: front, gable roof, door, warm windows, garage */
function house(x, base, s, wall, roof, { win = LIGHT, garage = true, chimney = true } = {}) {
  const w = 62 * s, h = 30 * s, t = base - h, rh = 24 * s;
  return (chimney ? P(box(x + w * .6, t - rh * 1.25, 6 * s, rh * .8), '#6D4334') : '')
    + P(box(x, t, w, h), wall) + P(`M${n(x - 4 * s)} ${n(t)}L${n(x + w * .3)} ${n(t - rh)}H${n(x + w * .7)}L${n(x + w + 4 * s)} ${n(t)}z`, roof)
    + P(`M${n(x + 2 * s)} ${n(t + 1)}L${n(x + w * .27)} ${n(t - rh * 1.02)}L${n(x + w * .52)} ${n(t + 1)}z`, wall) + line(`M${n(x - 1 * s)} ${n(t + 2 * s)}L${n(x + w * .27)} ${n(t - rh * 1.08)}L${n(x + w * .55)} ${n(t + 2 * s)}`, roof, 3 * s)
    + P(box(x + w * .2, t - rh * .5, 8.5 * s, 9 * s) + box(x + 6 * s, t + 8 * s, 10 * s, 11 * s), win)
    + P(box(x + 21 * s, t + 9 * s, 8 * s, 21 * s), GOLD) + (garage ? P(box(x + 36 * s, t + 10 * s, 21 * s, 20 * s), CREAM, 'opacity=".92"') + line(`M${n(x + 36 * s)} ${n(t + 16.5 * s)}h${21 * s}M${n(x + 36 * s)} ${n(t + 23 * s)}h${21 * s}`, wall, .9 * s, 'opacity=".5"') : P(box(x + 37 * s, t + 8 * s, 9 * s, 11 * s) + box(x + 49 * s, t + 8 * s, 9 * s, 11 * s), win));
}
const tree = (x, base, s, c, trunk = INK) => line(`M${x} ${base}v${-16 * s}`, trunk, 2.4 * s) + `<ellipse cx="${x}" cy="${n(base - 24 * s)}" rx="${n(11 * s)}" ry="${n(14 * s)}" fill="${c}"/><ellipse cx="${n(x + 6 * s)}" cy="${n(base - 19 * s)}" rx="${n(8 * s)}" ry="${n(9 * s)}" fill="${c}"/><ellipse cx="${n(x - 4 * s)}" cy="${n(base - 28 * s)}" rx="${n(4 * s)}" ry="${n(6 * s)}" fill="#fff" opacity=".12"/>`;
const pine = (x, base, s, c) => P(`M${x} ${n(base - 40 * s)}l${7 * s} ${13 * s}h${-3 * s}l${7 * s} ${12 * s}h${-3 * s}l${7 * s} ${13 * s}h${-30 * s}l${7 * s} ${-13 * s}h${-3 * s}l${7 * s} ${-12 * s}h${-3 * s}z`, c);
/** Water with a path of light under the sun */
function water(top, bottom, x, seed, deep = TEAL, glow = LIGHT) {
  const r = dice(seed); let far = '', near = '';
  for (let y = top + 4; y < bottom; y += 5.5) { const k = (y - top) / (bottom - top), w = 9 + k * 34; for (let i = 0; i < 2; i++) near += `M${n(x - w / 2 + (r() - .5) * w * 1.2)} ${n(y + i * 2)}h${n(w * (.35 + r() * .5))}`; for (let i = 0; i < 3; i++) far += `M${n(r() * 390)} ${n(y + r() * 4)}h${n(6 + r() * 20)}`; }
  return P(box(0, top, 400, 500 - top), deep) + line(far, '#fff', 1, 'opacity=".2"') + line(near, glow, 2, 'opacity=".95" class="sc-shine"');
}
const boat = (x, y, s, sail = CREAM, hull = INK) => P(`M${x} ${y - 4 * s}V${y - 40 * s}q${18 * s} ${14 * s} ${20 * s} ${36 * s}z`, sail) + P(`M${x - 2 * s} ${y - 4 * s}V${y - 33 * s}q${-9 * s} ${14 * s} ${-13 * s} ${29 * s}z`, LIGHT) + P(`M${x - 17 * s} ${y - 2 * s}h${40 * s}l${-6 * s} ${8 * s}h${-27 * s}z`, hull);
const hills = (y, amp, c, seed, more) => { const r = dice(seed); let d = `M-10 500V${y}`; for (let x = -10; x < 410; x += 70) d += `q35 ${n(-amp * (.5 + r()))} 70 ${n((r() - .5) * amp * .4)}`; return P(`${d}V500z`, c, more); };

/* ── The cities ── */
const SCENES = {
  // The two curved Absolute World towers, the clock tower and family streets in front
  mississauga(id) {
    const r = dice(41);
    const curvy = (cx, top, base, lean, phase) => { let slabs = '', glass = '', lit = ''; const floors = Math.round((base - top) / 4.1);
      for (let i = 0; i <= floors; i++) { const t = i / floors, y = base - i * 4.1, w = 33 + 9 * Math.sin(t * 5.2 + phase), x = cx + lean * Math.sin(t * 4.1 + phase) - w / 2; glass += box(x + 2, y - 3, w - 4, 3); slabs += `M${n(x)} ${n(y)}h${n(w)}`; for (let k = 0; k < 4; k++) if (r() < .5) lit += box(x + 4 + k * (w - 8) / 4, y - 2.8, (w - 8) / 4 - 1.6, 2.4); }
      return P(glass, '#1C6473') + P(lit, LIGHT) + line(slabs, CREAM, 1.5); };
    return sky(id, 'dusk') + stars(7) + sun(id, 306, 372, 30) + cloud(20, 262, 90, LIGHT, .35) + cloud(268, 236, 100, LIGHT, .28)
      + [[0, 330, 26], [22, 306, 22], [48, 340, 24], [318, 322, 26], [348, 296, 24], [374, 330, 30]].map(([x, y, w]) => tower(x, y, w, 430, '#3F7F85', '#2C6A74', r, { lit: .3, win: '#F9E2B0' })).join('')
      + tower(66, 286, 28, 430, '#17596A', DEEP, r, { cap: 'box' }) + tower(100, 316, 30, 430, TEAL, DEEP, r, { cap: 'slope' }) + tower(262, 300, 27, 430, '#17596A', DEEP, r, { cap: 'mast' }) + tower(294, 338, 34, 430, TEAL, DEEP, r)
      + curvy(166, 236, 430, 7, .3) + curvy(222, 252, 430, -7, 1.5)
      + P('M-10 500V418q60 -16 120 -6t130 -2t170 -4V500z', '#0C4250') + [18, 60, 128, 196, 250, 322, 378].map((x, i) => tree(x, 428, .72 + (i % 3) * .12, i % 2 ? '#1B6A66' : '#14585C')).join('')
      + house(14, 458, .98, '#8E5A45', INK) + house(98, 460, 1.02, '#C98F62', DEEP) + house(186, 460, 1, '#7A4C3E', INK) + house(272, 459, 1.03, '#C08457', DEEP) + house(358, 460, .98, '#8E5A45', INK)
      + P(box(0, 457, 400, 43), DEEP) + line('M0 478h400', LIGHT, 1.6, 'stroke-dasharray="14 12" opacity=".7"');
  },
  // The old courthouse tower, a main street and flower beds: Brampton calls itself the Flower City
  brampton(id) {
    const r = dice(97); let fl = ''; for (let i = 0; i < 120; i++) { const y = 452 + r() * 46; fl += `<circle cx="${n(r() * 400)}" cy="${n(y)}" r="${n(1.6 + (y - 450) / 22)}" fill="${[LIGHT, '#fff', GOLD, '#E58F6B', '#F3B79B'][Math.floor(r() * 5)]}"/>`; }
    const shop = (x, w, top, c, i) => P(box(x, top, w, 442 - top), c) + P(box(x - 1.5, top - 5, w + 3, 5), CREAM) + [0, 1, 2].map(k => P(`M${x + 6 + k * (w - 12) / 3} ${top + 28}v-12a4.5 4.5 0 0 1 9 0v12z`, LIGHT)).join('') + P(box(x + 4, 418, w - 8, 24), INK) + P(box(x + 7, 421, w - 14, 17), LIGHT, 'opacity=".9"') + P(`M${x + 2} 408h${w - 4}l3 10h${-(w + 2)}z`, i % 2 ? GOLD : '#2A7480');
    return sky(id, 'night') + stars(23, 34) + sun(id, 98, 380, 28) + cloud(236, 250, 110, LIGHT, .3) + cloud(26, 282, 80, LIGHT, .3)
      + [[6, 338, 26], [36, 352, 24], [322, 330, 24], [350, 312, 24], [378, 344, 26]].map(([x, y, w]) => tower(x, y, w, 440, '#46627C', '#334D68', r, { lit: .35, win: '#F9E2B0' })).join('')
      + [70, 112, 300, 262].map((x, i) => tree(x, 440, 1.2 - i * .08, '#1F5E63')).join('')
      + P(box(140, 356, 120, 86), '#D7A878') + P('M134 356L200 326L266 356z', '#B98256') + line('M134 356h132', CREAM, 3) + P(box(176, 292, 48, 150), '#E2B788') + line('M172 330h56M172 292h56', CREAM, 3)
      + P(box(182, 262, 36, 30), CREAM) + P('M180 262q2 -24 20 -32q18 8 20 32z', '#2A7480') + line('M200 230v-18', LIGHT, 2.4) + `<circle cx="200" cy="277" r="10" fill="${LIGHT}" stroke="${INK}" stroke-width="2"/>` + line('M200 271v6l4 3', INK, 1.8)
      + P([148, 162, 226, 240].map(x => `M${x} 392v-18a5 5 0 0 1 10 0v18z`).join(''), LIGHT) + P('M186 324v-14a5 5 0 0 1 10 0v14zM204 324v-14a5 5 0 0 1 10 0v14z', LIGHT) + P('M190 442v-30a10 10 0 0 1 20 0v30z', INK) + [150, 168, 232, 250].map(x => P(box(x - 2, 398, 4, 44), CREAM)).join('')
      + shop(-6, 46, 372, '#9A5D47', 0) + shop(42, 44, 384, '#C98F62', 1) + shop(88, 44, 378, '#7A4C3E', 2) + shop(268, 44, 380, '#C08457', 1) + shop(314, 44, 372, '#8E5A45', 0) + shop(360, 46, 384, '#C98F62', 1)
      + P(box(0, 441, 400, 60), '#16505A') + fl;
  },
  // Escarpment, lake, city and a street of homes: the whole region in one picture
  'peel-halton'(id) {
    const r = dice(311);
    return sky(id, 'day') + sun(id, 212, 340, 34, '#FFFDF4') + cloud(30, 226, 96, '#fff', .9) + cloud(276, 252, 92, '#fff', .8) + birds(120, 262, TEAL)
      + P('M-10 380L20 352L58 346L70 330L112 326L122 338L150 342L176 372L210 384V500H-10z', '#9DB9B0') + P('M58 346l12 -16l42 -4l10 12v26l-64 6z', '#E9D3A2') + line('M62 352h56M60 360h60', '#C9A867', 1.4)
      + [[262, 322, 20], [284, 300, 18], [304, 330, 22], [330, 290, 20], [352, 316, 20], [374, 336, 26]].map(([x, y, w], i) => tower(x, y, w, 400, i % 2 ? '#2A7480' : TEAL, DEEP, r, { lit: .5, cap: i === 3 ? 'mast' : '' })).join('')
      + water(388, 436, 212, 12, '#2E7F8A', '#FFF3D2') + boat(110, 410, .62, '#fff', INK) + boat(168, 402, .42, '#fff', INK) + boat(268, 414, .5, '#fff', INK)
      + P('M-10 500V436q90 -20 200 -10t220 -8V500z', '#1F6A60') + [10, 86, 172, 262, 338, 392].map((x, i) => tree(x, 440, .95 - (i % 2) * .15, i % 2 ? '#2F8570' : '#17594F')).join('')
      + house(18, 466, 1.04, '#B8704F', INK) + house(104, 468, 1.06, '#fff', TEAL) + house(192, 468, 1.04, '#C98F62', DEEP) + house(280, 467, 1.06, '#8E5A45', INK) + house(368, 468, 1, '#fff', TEAL)
      + P(box(0, 465, 400, 35), '#174F4A') + line('M0 484h400', LIGHT, 1.6, 'stroke-dasharray="14 12" opacity=".8"');
  },
  // The harbour and its lighthouse
  oakville(id) {
    return sky(id, 'dusk') + stars(59, 20) + sun(id, 268, 366, 32) + cloud(30, 258, 100, LIGHT, .4) + cloud(290, 280, 80, LIGHT, .35) + birds(196, 270, CREAM)
      + hills(376, 14, '#4C8583', 8) + water(380, 500, 268, 77)
      + P('M-10 384q60 -14 116 -4l24 12H-10z', DEEP) + house(4, 384, .6, CREAM, TEAL) + house(48, 385, .58, '#C98F62', INK) + [44, 92, 104].map(x => tree(x, 386, .62, '#1B6A66')).join('')
      + boat(330, 412, .8) + boat(226, 398, .5) + boat(372, 392, .4)
      + P('M92 500L128 436H236L256 500z', '#B9A783') + P('M128 436H236l3 9H123z', CREAM) + line('M118 454h124M112 468h134M106 484h146', '#8D7C5C', 1.4)
      + P('M160 436L167 306H197L204 436z', '#fff') + P('M165.300 337h33.400l1.700 32h-36.800zM161.900 400h40.200l1.900 36h-44z', '#C4573E') + P('M188 306h9l7 130h-11z', INK, 'opacity=".14"')
      + P(box(162, 300, 40, 7), INK) + P(box(170, 280, 24, 20), LIGHT) + line('M170 280v20M178 280v20M186 280v20M194 280v20', INK, 1.6) + P('M166 280q16 -22 32 0z', '#C4573E') + line('M182 268v-10', INK, 2)
      + `<defs><linearGradient id="${id}b"><stop offset="0" stop-color="#FFF3D2" stop-opacity=".55"/><stop offset="1" stop-color="#FFF3D2" stop-opacity="0"/></linearGradient></defs>` + P('M194 284L400 246V318L194 296z', `url(#${id}b)`, 'class="sc-shine"') + P(box(177, 408, 10, 28), INK) + `<circle cx="182" cy="350" r="4" fill="${INK}"/>`;
  },
  // The skyway over the bay and the lake at sunrise
  burlington(id) {
    let hang = ''; for (let x = 116; x <= 284; x += 14) { const y = 318 + Math.pow((x - 200) / 90, 2) * 62; hang += `M${x} ${n(y)}V384`; }
    return sky(id, 'day') + sun(id, 200, 368, 40, '#FFFDF4') + cloud(28, 240, 90, '#fff', .9) + cloud(270, 220, 104, '#fff', .85) + birds(70, 288, TEAL)
      + hills(382, 26, '#A9C2B6', 15) + hills(392, 16, '#6FA09A', 4)
      + water(400, 500, 200, 33, '#1F6F7C', '#FFF3D2')
      + line('M110 384C130 296 270 296 290 384', TEAL, 6) + line(hang, TEAL, 1.6) + P('M-10 392L110 384H290L410 392V400L290 391H110L-10 400z', INK) + line('M-10 390L110 382H290L410 390', GOLD, 1.6)
      + P([18, 62, 106, 288, 332, 376].map(x => `M${x} ${x > 100 && x < 300 ? 390 : 393}h7v${x > 100 && x < 300 ? 36 : 30}h-7z`).join(''), INK)
      + boat(78, 446, .95, '#fff') + boat(318, 438, .72, '#fff') + boat(240, 424, .4, '#fff')
      + P('M-10 500V474q70 -14 150 -2t150 0t120 -6V500z', '#174F4A') + [16, 54, 356, 388].map((x, i) => tree(x, 480, 1.15 - (i % 2) * .2, i % 2 ? '#2F8570' : '#1F6A60')).join('') + line('M96 486h214', CREAM, 2.4) + line('M110 486v-12M150 486v-12M190 486v-12M230 486v-12M270 486v-12M300 486v-12M100 475h208', CREAM, 1.8);
  },
  // Rattlesnake Point's cliffs over the lake at Kelso
  milton(id) {
    return sky(id, 'dusk') + stars(83, 22) + sun(id, 116, 366, 30) + cloud(210, 246, 100, LIGHT, .35) + birds(92, 280, CREAM)
      + hills(372, 22, '#5B8F8A', 21) + hills(388, 16, '#2F7378', 9)
      + P('M410 500V290L372 284L352 292L330 288L312 302L288 300L276 318L250 322L240 350L214 360L196 392L150 404V500z', '#1A5A5E')
      + P('M352 292L330 288L312 302L288 300L276 318L250 322L240 350L246 398L300 404L410 408V290L372 284z', '#D8B987') + P('M330 288L312 302V400L300 404L330 405zM276 318L250 322L240 350L246 398L276 400zM372 284L410 290V408H372z', '#A98554')
      + line('M250 336h160M244 354h166M242 372h168M246 390h164M288 312h122', '#8A6A40', 1.6, 'opacity=".6"') + [262, 284, 304, 322, 344, 364, 386].map((x, i) => pine(x, [324, 304, 304, 292, 294, 288, 292][i], .62 + (i % 3) * .1, i % 2 ? '#1B6A66' : DEEP)).join('')
      + water(404, 456, 116, 91) + boat(196, 424, .5)
      + P('M-10 500V446q100 -16 210 -4t210 -8V500z', DEEP) + [10, 98, 184, 268, 352].map((x, i) => pine(x, 456, 1 - (i % 2) * .22, i % 2 ? '#1F6A60' : '#14585C')).join('') + house(22, 474, .96, '#C98F62', INK) + house(112, 476, 1, CREAM, TEAL) + house(202, 476, .98, '#8E5A45', INK) + house(290, 474, 1, '#C08457', DEEP) + house(374, 476, .96, CREAM, TEAL) + P(box(0, 472, 400, 28), '#07303A');
  },
  // The Cheltenham Badlands
  caledon(id) {
    let r1 = '';
    const wave = (y, a, s) => { let d = `M-10 ${n(y)}`; for (let x = -10; x < 410; x += 6) d += `L${x + 6} ${n(y + a * Math.sin((x + s) / 31) * (.7 + .3 * Math.sin((x + s) / 90)))}`; return d; };
    const fold = (y, c, a, k) => P(`${wave(y, a / 2.4, k * 9)}V500H-10z`, c);
    for (let i = 0; i < 7; i++) r1 += wave(410 + i * 13, 10 - i * .5, 30 + i * 5);
    return sky(id, 'day') + sun(id, 286, 342, 36, '#FFFDF4') + cloud(34, 236, 104, '#fff', .9) + cloud(250, 262, 96, '#fff', .7) + birds(150, 268, TEAL)
      + hills(366, 26, '#A9C2B6', 44) + hills(384, 22, '#5F9690', 13) + [20, 44, 70, 96, 330, 352, 376].map((x, i) => pine(x, 388 + (i % 2) * 4, .8 + (i % 3) * .14, i % 2 ? '#1F6A60' : TEAL)).join('') + house(150, 390, .72, CREAM, TEAL, { garage: false }) + tree(214, 392, .9, '#D9A24B')  + tree(238, 392, .7, '#C4573E') + tree(136, 392, .76, '#D9A24B')
      + fold(398, '#C4714B', 26, 4) + fold(420, '#D98B5C', 24, 3) + fold(442, '#B75F3E', 22, 4) + fold(464, '#CE7C50', 20, 3) + fold(484, '#A4512F', 16, 3) + line(r1, '#F6D3A6', 1.7, 'opacity=".55"');
  },
  // A village by the Credit River: church spire, bridge, autumn trees
  'halton-hills'(id) {
    return sky(id, 'night') + stars(131, 30) + sun(id, 300, 372, 28) + cloud(40, 256, 96, LIGHT, .3) + cloud(262, 232, 90, LIGHT, .25)
      + hills(378, 30, '#4B7480', 31) + hills(396, 22, '#27596A', 6)
      + [14, 50, 128, 232, 270, 334, 384].map((x, i) => tree(x, 424, 1.15 - (i % 3) * .14, ['#D9A24B', '#1F6A60', '#C4714B', '#2F7F78', '#D9A24B', '#C4573E', '#1F6A60'][i])).join('')
      + P(box(152, 370, 74, 58), '#E2C79C') + P('M146 370L189 340L232 370z', '#6D4334') + P(box(160, 318, 28, 110), CREAM) + P('M156 318L174 240L192 318z', TEAL) + line('M174 240v-14', LIGHT, 2.4) + `<circle cx="174" cy="226" r="3" fill="${LIGHT}"/>` + P('M168 350v-12a6 6 0 0 1 12 0v12zM200 408v-18a5 5 0 0 1 10 0v18zM214 408v-18a5 5 0 0 1 10 0v18z', LIGHT) + P('M166 428v-22a8 8 0 0 1 16 0v22z', INK)
      + house(48, 430, 1, '#8E5A45', INK, { garage: false }) + house(252, 430, 1.04, '#C98F62', DEEP, { garage: false }) + house(340, 432, 1, CREAM, TEAL, { garage: false })
      + P('M-10 500V426q100 -8 200 0t220 -2V500z', '#1B5A56') + P('M150 500C140 470 196 458 178 436C172 428 216 426 222 434C240 456 208 470 262 500z', '#2E7F8A') + line('M168 488h44M186 470h26M184 452h22M196 494h36', LIGHT, 2, 'class="sc-shine"')
      + line('M120 452q82 -30 164 0', CREAM, 5) + line('M120 442q82 -30 164 0M136 448v-10M160 441v-11M184 438v-11M208 438v-11M232 441v-11M260 447v-10', CREAM, 2);
  },
};
export const CITY_SCENE = { 'Peel and Halton': 'peel-halton', 'Halton Hills': 'halton-hills' };
export const sceneFor = city => CITY_SCENE[city] || city.toLowerCase();
/** The drawing as SVG text. id keeps its colours apart when the same city is on a page twice. */
export const drawScene = (scene, id, light = '') => { wear = light; const s = SCENES[scene](id); wear = ''; return s; };
/** Three places side by side under one evening sky */
export function drawPanorama(id) {
  const part = (s, i) => `<g transform="translate(${i * 400})">${drawScene(s, id + i, 'none')}</g>`;
  return sky(`${id}p`, 'dusk').replace('width="400"', 'width="1200"') + part('oakville', 1) + part('mississauga', 0) + part('milton', 2) + [[392, 470, 1.5, '#14585C'], [412, 478, 1.2, '#1B6A66'], [376, 480, 1, DEEP], [792, 474, 1.5, DEEP], [812, 480, 1.1, '#14585C'], [776, 482, .9, '#1B6A66']].map(([x, y, s, c]) => pine(x, y + 12, s, c)).join('') + P('M330 500q34 -26 70 -22t76 22zM726 500q40 -24 74 -20t70 20z', DEEP);
}
export const isDaylight = scene => ['peel-halton', 'burlington', 'caledon'].includes(scene);
export const SCENE_NAMES = Object.keys(SCENES);
