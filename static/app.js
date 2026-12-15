{
const $ = id => document.getElementById(id), TAU = Math.PI * 2;
const sm = x => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
const lerp = (a, b, e) => a + (b - a) * e;

// ---- language: English unless the visitor chose, or came with ?lang=de ----
// Same key as the academy story's i18n.js, which runs the button on its own page.
const KEY = 'see-lang', ok = l => l === 'de' || l === 'en';
const setLang = l => { document.documentElement.lang = l; try { localStorage.setItem(KEY, l); } catch {} };
let saved = null; try { saved = localStorage.getItem(KEY); } catch {}
const asked = new URLSearchParams(location.search).get('lang');
setLang(ok(asked) ? asked : ok(saved) ? saved : 'en');
if (!$('story')) $('lang').onclick = () => setLang(document.documentElement.lang === 'en' ? 'de' : 'en');

// ---- the logo: motion ported from brand/render.py in social-energy-education; change both ----
const ring = (cx, cy, R, tf, n = 200) => {
  const o = [], i = [];
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU, t = Math.max(1.4, tf(a)), c = Math.cos(a), s = Math.sin(a);
    o.push([cx + (R + t / 2) * c, cy + (R + t / 2) * s]); i.push([cx + Math.max(.5, R - t / 2) * c, cy + Math.max(.5, R - t / 2) * s]);
  }
  return [o, i.reverse()];
};
const still = a => 14 + 12 * Math.cos(a + 2.36);
$('mark').setAttribute('d', ring(0, 0, 110, still, 120).map(l => 'M' + l.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z').join(''));

const DUR = 17.5, CIRCLES = [[110, 0], [100, 1.7], [104, 3.1], [96, 4.6]], EVENTS = [[9.5, 10.9, 0, 1], [11.3, 12.7, 0, 2]];
function scene(T) {
  const bOn = 1 - sm((T - 4) / 1.2), br = .5 - .5 * Math.cos(TAU * T / 2.2), wave = sm((T - 4) / 1.2) * (1 - sm((T - 13) / 2));
  const meet = sm((T - 8) / 1.6), settle = sm((T - 13) / 2.4), hold = Math.max(settle, 1 - sm(T / .9));
  const z = lerp(1, .7, sm((T - 7.6) / 1.6) * (1 - settle)), tt = Math.max(0, T - 8), rot = -Math.PI / 2 + .16 * tt, room = {};
  for (const [t0, t1, a, b] of EVENTS) if (t0 <= T && T < t1) for (const s of [1, 2, 3]) if (s !== a && s !== b) room[s] = 75 * Math.sin(Math.PI * sm((T - t0) / (t1 - t0)));
  const slot = s => {
    if (!s) return [0, 0];
    const k = s - 1, d = 226 + 14 * Math.sin(1.3 * tt + k * 2.1) + (1 - meet) * 380 + settle * 360 + (room[s] || 0), a = rot + k * TAU / 3;
    return [d * Math.cos(a), d * Math.sin(a)];
  };
  const of = [0, 1, 2, 3], mv = {};
  for (const [t0, t1, a, b] of EVENTS) {
    const ca = of.indexOf(a), cb = of.indexOf(b);
    if (t1 <= T) { of[ca] = b; of[cb] = a; } else if (t0 <= T) { const e = sm((T - t0) / (t1 - t0)); mv[ca] = [a, b, e]; mv[cb] = [b, a, e]; }
  }
  const mid = of.indexOf(0);
  const pos = CIRCLES.map((_, i) => {
    if (!mv[i]) return slot(of[i]);
    const [f, t, e] = mv[i], A = slot(f), B = slot(t), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, vx = A[0] - mx, vy = A[1] - my, c = Math.cos(Math.PI * e), s = Math.sin(Math.PI * e);
    return [mx + vx * c - vy * s, my + vx * s + vy * c];
  });
  const ops = CIRCLES.map((_, i) => i === mid ? 1 : meet * (1 - settle));
  const rad = CIRCLES.map(([R, ph], i) => { const live = R * (1 + .035 * Math.sin(2.1 * T + ph) * wave); return i === mid ? lerp(i ? live : 110 + 6 * br * bOn, 110, hold) : live; });
  const rings = [];
  CIRCLES.forEach(([, ph], i) => {
    if (ops[i] < .002) return;
    const [cx, cy] = pos[i], near = [];
    pos.forEach((q, j) => {
      if (j === i || ops[j] < .002) return;
      const dx = q[0] - cx, dy = q[1] - cy, p = Math.min(1, Math.max(0, 1 - (Math.hypot(dx, dy) - rad[i] - rad[j]) / 60)) * ops[j];
      if (p > 0) near.push([Math.atan2(dy, dx), p]);
    });
    const base = i ? 12 : lerp(9 + 11 * br, 12, 1 - bOn);
    const dyn = a => {
      const w = base + wave * (7 * Math.cos(a - 1.6 * T + ph) + 4 * Math.cos(2 * a + 2.3 * T + 1.3 * ph) + 2.5 * Math.cos(3 * a - 1.1 * T + ph));
      let op = 0; for (const [d0, p] of near) { const d = Math.atan2(Math.sin(a - d0), Math.cos(a - d0)); op += p * Math.exp(-(d * d) / .4); }
      return w * (1 - .9 * Math.min(1, op));
    };
    rings.push([ring(cx, cy, rad[i], i === mid ? a => lerp(dyn(a), still(a), hold) : dyn), ops[i]]);
  });
  const ga = Math.PI / 4 + (1 - hold) * (.9 * Math.sin(TAU * T / DUR) + .35 * Math.sin(.9 * T));
  return { rings, z, ga, L: lerp(175, 330, meet * (1 - settle)) };
}
if ($('rings')) {
const cv = $('rings'), ctx = cv.getContext('2d');
function draw(T) {
  const w = cv.clientWidth, dpr = Math.min(2, devicePixelRatio || 1), px = Math.round(w * dpr);
  if (cv.width !== px) cv.width = cv.height = px;
  const { rings, z, ga, L } = scene(T), settled = Math.max(sm((T - 13) / 2.4), 1 - sm((T - 7) / 2)), k = px / lerp(620, 330, settled) * z;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, px, px); ctx.setTransform(k, 0, 0, k, px / 2, px / 2);
  const g = ctx.createLinearGradient(-L * Math.cos(ga), -L * Math.sin(ga), L * Math.cos(ga), L * Math.sin(ga));
  g.addColorStop(0, '#2B4FF0'); g.addColorStop(.5, '#B5179E'); g.addColorStop(1, '#F4511E'); ctx.fillStyle = g;
  for (const [loops, op] of rings) {
    ctx.globalAlpha = op; ctx.beginPath();
    for (const l of loops) { l.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let on = true, clock = 0, last = 0;
const tick = t => { if (on && !calm.matches) { clock += Math.min(.1, (t - last) / 1000); draw(clock % DUR); } last = t; requestAnimationFrame(tick); };
const seen = new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; }); seen.observe(cv);
const sized = new ResizeObserver(() => draw(calm.matches ? 17.2 : clock % DUR)); sized.observe(cv);
draw(0); requestAnimationFrame(tick);
}

// ---- drawn skin-conductance example (invented shape, not data) ----
if ($('trace')) {
const peaks = [[130, 70], [290, 45], [345, 95], [520, 60], [700, 130], [760, 70], [905, 50], [1060, 100]];
const slow = x => 215 - 28 * Math.sin(x / 210) - x * .035;
const fast = x => peaks.reduce((s, [p, h]) => x < p ? s : s + h * 1.9 * (Math.exp(-(x - p) / 38) - Math.exp(-(x - p) / 9)), 0);
const line = f => { let d = ''; for (let x = 0; x <= 1200; x += 3) d += (x ? 'L' : 'M') + x + ' ' + f(x).toFixed(1); return d; };
$('trace').innerHTML = `<path d="${line(x => slow(x) - fast(x))}L1200 ${slow(1200)}${line(slow).split('L').reverse().join('L').replace('M', '').replace(/^/, 'L')}Z" fill="#f4511e"/><path d="${line(x => slow(x) - fast(x))}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${line(slow)}" fill="none" stroke="#9fb0ff" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
}

// ---- the block world (illustration) ----
if ($('world')) {
const U = 23, X = (x, z) => 372 + (x - z) * U * .87, Y = (x, y, z) => 232 + (x + z) * U * .5 - y * U, out = [];
const shade = (c, f) => '#' + [1, 3, 5].map(i => Math.round(Math.min(255, parseInt(c.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
const poly = (p, c) => `<path d="M${p.map(q => X(q[0], q[2]).toFixed(1) + ' ' + Y(...q).toFixed(1)).join('L')}Z" fill="${c}" stroke="${c}" stroke-width=".6"/>`;
const box = (x, y, z, w, h, d, c) => out.push([x + z + (w + d) / 2 + y * .01, poly([[x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], shade(c, 1.06)) + poly([[x, y, z + d], [x + w, y, z + d], [x + w, y + h, z + d], [x, y + h, z + d]], shade(c, .86)) + poly([[x + w, y, z], [x + w, y, z + d], [x + w, y + h, z + d], [x + w, y + h, z]], shade(c, .7))]);
const N = 14, hash = (a, b) => ((a * 73 + b * 151) % 17) / 17;
let ground = '';
for (let x = -1; x < N + 1; x++) for (let z = -1; z < N + 1; z++) {
  const g = x < 0 || z < 0 || x >= N || z >= N, c = shade(g ? '#6fae4a' : '#b9b4ae', .94 + .1 * hash(x + 2, z + 2));
  ground += poly([[x, 0, z], [x + 1, 0, z], [x + 1, 0, z + 1], [x, 0, z + 1]], c);
}
for (const s of [0, 1]) { const q = s ? [[-1, 0, N + 1], [N + 1, 0, N + 1], [N + 1, -1.2, N + 1], [-1, -1.2, N + 1]] : [[N + 1, 0, -1], [N + 1, 0, N + 1], [N + 1, -1.2, N + 1], [N + 1, -1.2, -1]]; ground += poly(q, s ? '#8a6242' : '#6f4d33'); }
let walls = '';
for (let i = 0; i < N; i++) for (let y = 0; y < 8; y++) {
  const win = y > 1 && y < 6 && i % 4 > 1, l = win ? '#8fc7ea' : shade('#efeae2', .95 + .06 * hash(i, y)), r = win ? '#a9d6f2' : shade('#fbf7f0', .96 + .05 * hash(y, i));
  walls += poly([[0, y, i], [0, y, i + 1], [0, y + 1, i + 1], [0, y + 1, i]], l) + poly([[i, y, 0], [i + 1, y, 0], [i + 1, y + 1, 0], [i, y + 1, 0]], r);
}
const person = (x, z, shirt, skin, hair) => {
  ground += poly([[x - .2, 0, z - .1], [x + 1.1, 0, z - .1], [x + 1.1, 0, z + .9], [x - .2, 0, z + .9]], '#938d87');
  box(x + .1, 0, z + .1, .7, .7, .45, '#2d3a66'); box(x, .7, z + .05, .9, .85, .55, shirt); box(x + .12, 1.55, z, .66, .5, .66, skin); box(x + .1, 2.05, z - .02, .7, .22, .7, hair);
};
for (const [x, z] of [[1, 1], [1, 7], [7, 1], [1, 12], [12, 1]]) box(x, 0, z, 1, 8, 1, '#cfc6ba');
box(3, 0, 2.2, 2.2, 1, .8, '#a8743f');
person(5.8, 2.6, '#f4511e', '#c98d63', '#3a241a');
[[3, 6, '#2b4ff0', '#e8b990', '#6b3d1e'], [5, 6, '#b5179e', '#8d5a3b', '#1d1512'], [7, 6, '#2b4ff0', '#d9a577', '#c98f3c'], [4, 8, '#b5179e', '#e8b990', '#2a1c16'], [6, 8, '#2b4ff0', '#a56c46', '#1d1512']].forEach(a => person(...a));
const pat = ['#2b4ff0', '#f4511e', '#f4511e', '#2b4ff0', '#f4511e', '#f4511e'];
[[10, 6], [12, 4]].forEach(([x, n], k) => { for (let i = 0; i < 6; i++) i < n ? box(x, 0, 5 + i, .9, .55, .9, pat[i]) : ground += poly([[x, 0, 5 + i], [x + .9, 0, 5 + i], [x + .9, 0, 5.9 + i], [x, 0, 5.9 + i]], '#ddd8d2'); });
person(10, 11.8, '#b5179e', '#d9a577', '#6b3d1e'); person(12, 9.8, '#2b4ff0', '#8d5a3b', '#1d1512');
$('world').innerHTML = walls + ground + out.sort((a, b) => a[0] - b[0]).map(o => o[1]).join('');
}

// ---- two rooms at one scale: shed 7 wide, 3 high; hall 40 wide, 24 high ----
if ($('rooms')) {
  const u = 15.5, y0 = 400, r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const man = (x, c) => r(x, y0 - 1.8 * u, .6 * u, .5 * u, '#c98d63') + r(x - .08 * u, y0 - 1.3 * u, .76 * u, .7 * u, c) + r(x, y0 - .6 * u, .6 * u, .6 * u, '#2d3a66');
  const room = (x, w, h, wall, inside) => r(x, y0 - (h + 1) * u, w * u, (h + 1) * u, wall) + r(x + u, y0 - h * u, (w - 2) * u, h * u, inside);
  const group = (x, g) => ['#f4511e', '#2b4ff0', '#b5179e', '#2b4ff0'].map((c, i) => man(x + i * g * u, c)).join('');
  let hall = room(340, 40, 24, '#cfc6ba', '#e9eefc');
  for (let i = 8; i < 40; i += 8) hall += r(340 + i * u, y0 - 24 * u, u, 24 * u, '#b9b0a4');
  $('rooms').innerHTML = r(0, y0, 1000, 20, '#6fae4a') + room(90, 7, 3, '#a8743f', '#f6e6d2') + group(90 + 1.4 * u, 1.15) + hall + group(340 + 17.6 * u, 1.5);
}
}
