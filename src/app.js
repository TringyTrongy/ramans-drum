import { Drum, NR, NT, KEEP, layers, families } from './drum.js';
import { strike, render, SA } from './sound.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const drum = new Drum(), plain = { omega: drum.omega.slice(), X: drum.X.slice() };
const LAYERS = layers(8);
let kind = 'bare', job = 0, fam = families(drum), alone = null;

// ---- sound ---------------------------------------------------------------

let ac = null, bus = null;
function wake() {
  if (!ac) { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ac = new AudioContext(); bus = ac.createDynamicsCompressor(); bus.connect(ac.destination); }
  if (ac.state !== 'running') ac.resume();
}
function sound(parts, click = true, seconds) {
  if (!ac) return;
  const data = render(parts, ac.sampleRate, seconds, click), b = ac.createBuffer(1, data.length, ac.sampleRate);
  b.copyToChannel(data, 0); const s = ac.createBufferSource(); s.buffer = b; s.connect(bus); s.start();
}

// ---- the drum, seen from above -------------------------------------------

const pad = $('skin'), cv = $('drum'), cx = cv.getContext('2d');
let W = 0, H = 0, R = 100, ox = 0, oy = 0, dpr = 1, base = null, dabs = null;
const sheet = (n, h = n) => { const c = document.createElement('canvas'); c.width = n; c.height = h; return c; };

/** Cracks and grain of dried paste, made once. */
const PN = 460, crack = (() => {
  const cell = 9, g = Math.ceil(PN / cell) + 2, px = new Float32Array(g * g), py = new Float32Array(g * g), out = new Float32Array(PN * PN);
  let s = 19; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < g * g; i++) { px[i] = rnd(); py[i] = rnd(); }
  for (let y = 0; y < PN; y++) for (let x = 0; x < PN; x++) {
    const cxi = Math.floor(x / cell), cyi = Math.floor(y / cell); let a = 1e9, b = 1e9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = cxi + i, v = cyi + j; if (u < 0 || v < 0) continue; const k = v * g + u, d = Math.hypot((u + px[k]) * cell - x, (v + py[k]) * cell - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    out[y * PN + x] = Math.min(1, (b - a) / 1.7) + (rnd() - 0.5) * 0.35;
  }
  return out;
})();
const pasteArt = sheet(PN), pctx = pasteArt.getContext('2d');
/** Value of a polar grid at a point of the unit disc. */
function polar(grid, x, y) {
  const r = Math.hypot(x, y) * NR - 0.5, t = ((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * NT - 0.5;
  const i = Math.max(0, Math.min(NR - 2, Math.floor(r))), u = Math.max(0, Math.min(1, r - i)), j = Math.floor(t), v = t - j, a = (j + NT) % NT, b = (j + 1) % NT;
  return (grid[i * NT + a] * (1 - v) + grid[i * NT + b] * v) * (1 - u) + (grid[(i + 1) * NT + a] * (1 - v) + grid[(i + 1) * NT + b] * v) * u;
}
/** Where every pixel of the paste picture falls on the polar grid, worked out once. */
const spots = (() => {
  const px = [], ix = [], wt = [];
  for (let y = 0; y < PN; y++) for (let x = 0; x < PN; x++) {
    const a = (x + 0.5) / PN * 2 - 1, b = (y + 0.5) / PN * 2 - 1; if (a * a + b * b >= 1) continue;
    const r = Math.hypot(a, b) * NR - 0.5, t = ((Math.atan2(b, a) / (2 * Math.PI) + 1) % 1) * NT - 0.5;
    const i = Math.max(0, Math.min(NR - 2, Math.floor(r))), u = Math.max(0, Math.min(1, r - i)), j = Math.floor(t), v = t - j, p = (j + NT) % NT, q = (j + 1) % NT;
    px.push(y * PN + x); ix.push(i * NT + p, i * NT + q, (i + 1) * NT + p, (i + 1) * NT + q); wt.push((1 - u) * (1 - v), (1 - u) * v, u * (1 - v), u * v);
  }
  return { px: Int32Array.from(px), ix: Int32Array.from(ix), wt: Float32Array.from(wt) };
})();
const pim = pctx.createImageData(PN, PN);
function paintPaste() {
  const d = pim.data, g = drum.paste, { px, ix, wt } = spots;
  for (let n = 0, q = 0; n < px.length; n++, q += 4) {
    const k = px[n], w = g[ix[q]] * wt[q] + g[ix[q + 1]] * wt[q + 1] + g[ix[q + 2]] * wt[q + 2] + g[ix[q + 3]] * wt[q + 3];
    if (w < 0.01) { d[k * 4 + 3] = 0; continue; }
    const t = 14 + 26 * crack[k] - w * 0.6; d[k * 4] = t + 5; d[k * 4 + 1] = t + 1; d[k * 4 + 2] = t; d[k * 4 + 3] = 255 * (1 - Math.exp(-w * 1.15));
  }
  pctx.putImageData(pim, 0, 0);
}
function size() {
  const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
  W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
  R = Math.min(W * 0.96, H * 0.95) / 2 / 1.36; ox = W / 2; oy = H / 2;
  pad.style.cssText = `width:${2 * R}px;height:${2 * R}px;left:${ox - R}px;top:${oy - R}px`;
  base = sheet(cv.width, cv.height); const c = base.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.translate(ox, oy);
  const ring = (rad, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(0, 0, rad * R, 0, 7); c.fill(); };
  c.save(); c.shadowColor = '#02102e99'; c.shadowBlur = R * 0.1; c.shadowOffsetY = R * 0.035; ring(1.27, '#4a1d10'); c.restore();
  const wood = c.createRadialGradient(-R * 0.06, -R * 0.1, R * 1.02, 0, 0, R * 1.3); wood.addColorStop(0, '#a3502b'); wood.addColorStop(0.55, '#8a3d20'); wood.addColorStop(1, '#4a1d10'); ring(1.27, wood);
  // straps, looped through sixteen holes
  c.lineCap = 'round';
  for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * Math.PI, b = a + (i % 2 ? -1 : 1) * 0.075, p = (q, s) => [Math.cos(q) * s * R, Math.sin(q) * s * R]; for (const [w, col] of [[0.05, '#00000055'], [0.036, '#d9bd8c']]) { c.strokeStyle = col; c.lineWidth = w * R; c.beginPath(); c.moveTo(...p(a, 1.05)); c.lineTo(...p(b, 1.262)); c.stroke(); } }
  // plaited rim
  ring(1.105, '#5d4326');
  for (let i = 0; i < 64; i++) { c.save(); c.rotate(i / 64 * 2 * Math.PI); c.translate(1.05 * R, 0); c.rotate(i % 2 ? 0.55 : -0.55); c.fillStyle = i % 2 ? '#e3c795' : '#caa870'; c.strokeStyle = '#4c3519'; c.lineWidth = Math.max(0.7, R * 0.006); c.beginPath(); c.ellipse(0, 0, R * 0.058, R * 0.03, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
  const skin = c.createRadialGradient(-R * 0.25, -R * 0.3, R * 0.1, 0, 0, R); skin.addColorStop(0, '#f3dfb6'); skin.addColorStop(0.75, '#e6cb98'); skin.addColorStop(1, '#cda869'); ring(1, skin);
  // the second skin lies over the edge of the first
  c.fillStyle = '#d8b57b66'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.arc(0, 0, R * 0.8, 0, 7, true); c.fill();
  c.strokeStyle = '#8a673655'; c.lineWidth = Math.max(1, R * 0.008); c.beginPath(); c.arc(0, 0, R * 0.8, 0, 7); c.stroke();
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * R * 0.99; c.fillStyle = i % 3 ? '#a07a4022' : '#fff6de33'; c.fillRect(Math.cos(a) * q, Math.sin(a) * q, 1 + rnd() * R * 0.012, 1); }
  ask();
}

// ---- movement, slowed down until it can be seen --------------------------

const GN = 112, SHOWN = 15, map = []; // where each picture cell sits on the round grid
let shapes = null, ringing = null, sand = null;
for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) { const u = (x + 0.5) / GN * 2 - 1, v = (y + 0.5) / GN * 2 - 1; map.push(u * u + v * v < 0.995 ? [u, v] : null); }
function field(r) { // one mode's height on the round grid
  const { N, B, X } = drum, out = new Float64Array(NR * NT);
  for (let c = 0; c < out.length; c++) { let s = 0; const o = c * N, q = r * N; for (let i = 0; i < N; i++) s += X[q + i] * B[o + i]; out[c] = s * drum.omega[r]; }
  return out;
}
function seeShapes(which) { return which.map((r) => { const f = field(r), g = new Float32Array(GN * GN); map.forEach((p, i) => { if (p) g[i] = polar(f, p[0], p[1]); }); return { r, f, g }; }); }
const light = sheet(GN), lx = light.getContext('2d'), lim = lx.createImageData(GN, GN);
function shade(now) {
  const t = Math.max(0, now - ringing.t0) / 1000, h = new Float32Array(GN * GN); let live = 0;
  ringing.modes.forEach(({ g, a, w, d }) => { const q = a * Math.exp(-d * t) * Math.sin(w * t); live = Math.max(live, Math.abs(a) * Math.exp(-d * t)); for (let i = 0; i < h.length; i++) h[i] += q * g[i]; });
  for (let y = 1; y < GN - 1; y++) for (let x = 1; x < GN - 1; x++) {
    const i = y * GN + x, k = i * 4; if (!map[i]) { lim.data[k + 3] = 0; continue; }
    const s = ((h[i + 1] - h[i - 1]) + (h[i + GN] - h[i - GN])) * ringing.gain, v = s > 0 ? 255 : 0;
    lim.data[k] = v; lim.data[k + 1] = v ? 246 : 8; lim.data[k + 2] = v ? 220 : 0; lim.data[k + 3] = Math.min(150, Math.abs(s));
  }
  lx.putImageData(lim, 0, 0);
  return live > ringing.top * 0.02;
}
let queued = false, wet = false, due = 0, comparing = '';
function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
function draw(now) {
  queued = false; let more = false;
  if (wet) { wet = false; paintPaste(); if (now > due) { solved(2); tell(); due = performance.now() + 90; } }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(base, 0, 0);
  cx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr); cx.imageSmoothingQuality = 'high';
  if (comparing === 'bare') dabs = null; else if (dabs) { const t = Math.max(0, Math.min(1, (now - dabs.t0) / 420)), e = 1 - (1 - t) ** 4; cx.drawImage(dabs.old, -R, -R, 2 * R, 2 * R); cx.save(); cx.beginPath(); cx.arc(dabs.x * R, dabs.y * R, Math.max(0.01, dabs.R * e * 1.06) * R, 0, 7); cx.clip(); cx.drawImage(pasteArt, -R, -R, 2 * R, 2 * R); cx.restore(); if (t < 1) more = true; else dabs = null; } else cx.drawImage(pasteArt, -R, -R, 2 * R, 2 * R);
  if (ringing) { if (shade(now)) { cx.save(); cx.beginPath(); cx.arc(0, 0, R, 0, 7); cx.clip(); cx.drawImage(light, -R, -R, 2 * R, 2 * R); cx.restore(); more = true; } else ringing = null; }
  if (sand) { if (sand.moves-- > 0) { for (let k = 0; k < (calm.matches ? 160 : 1); k++) shake(); more = !calm.matches; } const z = Math.max(1.8, R * 0.011); for (const [o, col] of [[z * 0.45, '#2a160a'], [0, '#fffdf4']]) { cx.fillStyle = col; for (const p of sand.grains) cx.fillRect(p[0] * R - z / 2 + o, p[1] * R - z / 2 + o, z, z); } }
  if (spot) { const a = spot.fixed ? 1 : Math.min(1, 1 - (now - spot.t0) / 500); if (a > 0) { cx.globalAlpha = a; cx.strokeStyle = '#0b3a8f'; cx.lineWidth = 3; cx.beginPath(); cx.arc(spot.x * R, spot.y * R, R * (spot.fixed ? 0.06 : 0.05 + 0.12 * (1 - a)), 0, 7); cx.stroke(); cx.globalAlpha = 1; if (!spot.fixed) more = true; } else spot = null; }
  if (more) ask();
}
let spot = null;
function hit(x, y, { quiet = false, show = true } = {}) {
  alone = null; sand = null; press();
  if (!quiet) sound(strike(drum, x, y));
  if (show && !calm.matches) {
    shapes ||= seeShapes([...Array(SHOWN).keys()]);
    const modes = shapes.map(({ r, f, g }) => ({ g, a: polar(f, x, y), w: drum.omega[r] / drum.omega[1] * 2 * Math.PI * 2.4, d: 1.1 + 0.35 * drum.omega[r] / drum.omega[1] }));
    const top = Math.max(...modes.map((m) => Math.abs(m.a)));
    ringing = { t0: performance.now(), modes, top, gain: 620 / Math.max(1e-6, Math.sqrt(modes.reduce((s, m) => s + m.a * m.a, 0))) / 2.2 };
  }
  if (!spot?.fixed) spot = { x, y, t0: performance.now() };
  ask();
}

// ---- one overtone alone, in sand -----------------------------------------

function shake() {
  const { f, top } = sand;
  for (const p of sand.grains) {
    const h = Math.abs(polar(f, p[0], p[1])) / top, s = 0.09 * h ** 0.6 + 0.0005;
    const x = p[0] + (Math.random() - 0.5) * s, y = p[1] + (Math.random() - 0.5) * s;
    if (x * x + y * y < 0.985) { p[0] = x; p[1] = y; }
  }
}
function single(b) {
  wake(); stop(); tell(); ringing = null; alone = b.i; press();
  const f = field(b.i), top = Math.max(...f.map(Math.abs));
  sand = { f, top, moves: calm.matches ? 1 : 260, grains: sand?.grains || Array.from({ length: 2600 }, () => { const a = Math.random() * 2 * Math.PI, r = Math.sqrt(Math.random()) * 0.98; return [Math.cos(a) * r, Math.sin(a) * r]; }) };
  const hz = drum.omega[b.i] * SA / drum.omega[1];
  sound([{ f: hz, a: 1, d: 2.2 }], false, 2);
  $('heard').textContent = `${name(b)}, ${b.ratio.toFixed(2)} times the note, ${Math.round(hz)} hertz.`; ask();
}
function press() { for (const e of $('beads').children) e.setAttribute('aria-pressed', alone !== null && +e.dataset.i === alone); }

// ---- the gold border -----------------------------------------------------

const LO = 0.72, HI = 5.55;
const name = (b) => (!clean(b) ? 'A lopsided shape' : b.m || b.n > 1 ? [b.m && `${b.m} line${b.m > 1 ? 's' : ''} across`, b.n > 1 && `${b.n - 1} circle${b.n > 2 ? 's' : ''}`].filter(Boolean).join(' and ') : 'The whole skin together');
const place = (ratio) => { const w = $('beads').clientWidth, pad = w > 860 ? w * 0.04 : 6; return pad + (Math.min(HI + 0.1, ratio) - LO) / (HI - LO) * (w - 2 * pad); };
function border() {
  const w = $('beads').clientWidth, s = $('border'), h = s.clientHeight, base = h * 0.5; s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const tooth = w > 860 ? 26 : 13, step = (place(2) - place(1)), n = Math.max(3, Math.round(step / tooth)), t = step / n; let d = '', big = '', txt = '';
  for (let x = place(1) - t * Math.ceil(place(1) / t + 1); x < w + t; x += t) d += `M${x - t / 2} ${base}L${x} ${base - h * 0.1}L${x + t / 2} ${base}Z`;
  for (let k = 1; k <= 5; k++) { const x = place(k); big += `M${x - t * 0.8} ${base}L${x} ${base - h * 0.44}L${x + t * 0.8} ${base}Z`; txt += `<text x="${x}" y="${h * 0.86}" style="fill:#061a42">${k}</text>`; }
  s.innerHTML = `<path d="${d}${big}" fill="#e2b04a"/><rect y="${base}" width="${w}" height="${h}" fill="#e2b04a"/><rect y="${base + h * 0.05}" width="${w}" height="${h * 0.025}" fill="#0b3a8f"/>${txt}`;
}
/** Lopsided paste mixes the plain shapes, so their names stop fitting. Then the lines are traced. */
const clean = (b) => b.purity > 0.9;
function stillLines(r, d) {
  const RS = 3, TS = 2, nr = Math.floor(NR / RS), nt = NT / TS, h = new Float64Array(nr * nt), { N, B } = drum;
  for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) { let s = 0; const o = ((i * RS + 1) * NT + j * TS) * N, q = r * N; for (let k = 0; k < N; k++) s += d.X[q + k] * B[o + k]; h[i * nt + j] = s; }
  const pt = (i, j) => { const q = (i * RS + 1.5) / NR * 19, a = (j * TS + 0.5) / NT * 2 * Math.PI; return `${(22 + q * Math.cos(a)).toFixed(1)} ${(22 + q * Math.sin(a)).toFixed(1)}`; };
  let path = '';
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nt; j++) {
    const a = h[i * nt + j], b = h[i * nt + (j + 1) % nt], c = h[(i + 1) * nt + (j + 1) % nt], e = h[(i + 1) * nt + j], x = [];
    if (a * b < 0) x.push(pt(i, j + a / (a - b))); if (b * c < 0) x.push(pt(i + b / (b - c), j + 1)); if (c * e < 0) x.push(pt(i + 1, j + e / (e - c))); if (e * a < 0) x.push(pt(i + a / (a - e), j));
    for (let k = 0; k + 1 < x.length; k += 2) path += `M${x[k]}L${x[k + 1]}`;
  }
  return `<path class="node" d="${path}"/>`;
}
function icon(b, d) {
  let s = '<circle class="disc" cx="22" cy="22" r="19"/>';
  for (let i = 0; i < b.m; i++) { const a = Math.PI * (i + 0.5) / b.m, x = 19 * Math.cos(a), y = 19 * Math.sin(a); s += `<path class="node" d="M${22 - x} ${22 - y}L${22 + x} ${22 + y}"/>`; }
  for (let i = 1; i < b.n; i++) s += `<circle class="node" cx="22" cy="22" r="${19 * i / b.n * 0.92}"/>`;
  if (!clean(b)) s = '<circle class="disc" cx="22" cy="22" r="19"/>' + stillLines(b.i, d);
  return `<svg viewBox="0 0 44 44" aria-hidden="true">${s}</svg>`;
}
const TUNED = 50; // cents: half a semitone
function beads(d = drum) {
  fam = families(d);
  const box = $('beads'), bw = box.clientWidth > 860 ? 44 : 34, floor = box.clientHeight - $('border').clientHeight * 0.96 - bw - 2;
  const keep = new Map([...box.children].map((e) => [e.dataset.key, e])), set = [], used = {};
  for (const b of fam.list) {
    const id = `${b.m}-${b.n}`; used[id] = (used[id] || 0) + 1; const key = `${id}-${used[id]}`;
    let e = keep.get(key); keep.delete(key);
    if (!e) { e = document.createElement('button'); e.type = 'button'; e.className = 'bead'; e.dataset.key = key; e.innerHTML = icon(b, d); e.onclick = () => single(e.b); box.append(e); }
    if (!clean(b) || e.odd) e.innerHTML = icon(b, d); e.odd = !clean(b);
    e.b = b; e.dataset.i = b.i;
    const x = place(b.ratio); let up = 0; while (set.some((p) => p.up === up && Math.abs(p.x - x) < bw * 0.98)) up++;
    set.push({ x, up });
    e.style.transform = `translate(${x - bw / 2}px, ${floor - up * (bw + 1)}px)`; e.style.visibility = b.ratio > HI + 0.05 ? 'hidden' : '';
    const ok = Math.abs(b.off) < TUNED; e.classList.toggle('in', ok);
    e.setAttribute('aria-label', `${name(b)}: ${b.ratio.toFixed(2)}, ${Math.round(Math.abs(b.off))} cents ${b.off > 0 ? 'above' : 'below'} ${b.near}`);
  }
  keep.forEach((e) => e.remove()); press();
}
function tell(say) {
  const inTune = fam.list.filter((b) => Math.abs(b.off) < TUNED).length, all = fam.list.length;
  const miss = Math.round(fam.miss), n = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][inTune] || inTune;
  const lead = { bare: 'Bare skin.', part: 'Half-finished paste.', laid: 'Now it has a note.', off: 'Off-centre, like the tabla’s left drum. Paired overtones split.', own: 'Your own patch.' }[kind];
  const s = say || `${lead} ${inTune === all && all === 9 ? 'All nine' : n + (all === 9 ? ' of nine' : ` of ${all}`)} overtones ${inTune === 1 ? 'lands' : 'land'} within half a semitone of a point. They miss by ${miss} cents on average.`;
  $('state').textContent = s; if (!say) $('heard').textContent = s;
  $('lay').textContent = kind === 'laid' ? 'Lay it again' : 'Lay the paste'; for (const id of ['wipe', 'both']) $(id).setAttribute('aria-disabled', kind === 'bare');
  cv.setAttribute('aria-label', `Drum head, ${kind === 'bare' ? 'bare' : 'with paste'}. Strike it.`);
}
function solved(rounds) { drum.solve(rounds); shapes = null; beads(); }

// ---- what you can do -----------------------------------------------------

function reset() { drum.clear(); drum.solve(1); drum.X.set(plain.X); drum.solve(2); shapes = null; paintPaste(); ringing = null; sand = null; dabs = null; alone = null; }
const TAP = [0.42, -0.36];
/** End whatever is playing out, and put the picture back if it was showing the bare skin. */
function stop() { const me = ++job; if (comparing) { comparing = ''; beads(); ask(); } return me; }
async function lay(cxp, rest) {
  wake(); const me = stop(); reset(); kind = 'bare'; beads(); ask();
  tell('Bare skin.'); hit(...TAP); await wait(calm.matches ? 500 : 900);
  for (const [i, l] of LAYERS.entries()) {
    if (me !== job) return;
    const old = sheet(PN); old.getContext('2d').drawImage(pasteArt, 0, 0);
    const shrink = cxp ? 0.8 : 1; drum.disc(cxp, 0, l.R * shrink, l.w); paintPaste();
    kind = i === 7 ? rest : 'part'; solved(6); tell(`Layer ${i + 1} of 8.`); hit(...TAP); if (!calm.matches) dabs = { t0: performance.now(), old, x: cxp, y: 0, R: l.R * shrink };
    await wait(calm.matches ? 420 : 640);
  }
  if (me !== job) return;
  solved(12); tell(); await wait(500); if (me === job) hit(...TAP);
}
$('lay').onclick = () => lay(0, 'laid');
$('off').onclick = () => lay(0.24, 'off');
$('wipe').onclick = () => { if (kind === 'bare') return; stop(); reset(); kind = 'bare'; beads(); tell(); wake(); hit(...TAP); };
$('both').onclick = async () => {
  if (kind === 'bare') return;
  wake(); const me = stop(); alone = null; sand = null; ringing = null;
  const skin = Object.assign(Object.create(Drum.prototype), { N: drum.N, blocks: drum.blocks, omega: plain.omega, X: plain.X }), bare = strike(skin, ...TAP), mine = strike(drum, ...TAP);
  for (const [d, p, s] of [[skin, bare, 'Bare skin, tuned to the same pitch.'], [drum, mine, 'With the paste.'], [skin, bare, 'Bare.'], [drum, mine, 'Pasted.']]) {
    if (me !== job) return;
    comparing = d === skin ? 'bare' : 'pasted'; beads(d); $('state').textContent = $('heard').textContent = s; sound(p); spot = { x: TAP[0], y: TAP[1], t0: performance.now() }; ask(); await wait(1200);
  }
  if (me === job) { stop(); tell(); }
};

let drag = null;
const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - ox) / R, (e.clientY - r.top - oy) / R]; };
function smear(x, y) {
  if (Math.hypot(x, y) > 0.97) return;
  drum.disc(x, y, 0.1, 0.7); for (let i = 0; i < drum.paste.length; i++) if (drum.paste[i] > 20) drum.paste[i] = 20;
  kind = 'own'; wet = true; ask(); // painted and solved at most once a frame
}
pad.addEventListener('pointerdown', (e) => { wake(); const p = at(e); if (Math.hypot(...p) > 1) return; drag = { p, last: p, moved: false }; pad.setPointerCapture(e.pointerId); });
pad.addEventListener('pointermove', (e) => {
  if (!drag) return; const p = at(e);
  if (!drag.moved && Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) * R < 8) return;
  if (!drag.moved) { drag.moved = true; stop(); sand = null; alone = null; ringing = null; smear(...drag.p); }
  const n = Math.ceil(Math.hypot(p[0] - drag.last[0], p[1] - drag.last[1]) / 0.06); if (!n) return;
  for (let i = 1; i <= n; i++) smear(drag.last[0] + (p[0] - drag.last[0]) * i / n, drag.last[1] + (p[1] - drag.last[1]) * i / n);
  drag.last = p;
});
pad.addEventListener('pointerup', () => { if (!drag) return; wake(); const d = drag; drag = null; if (d.moved) { wet = false; paintPaste(); solved(10); tell(); hit(...TAP); } else { if (comparing) { stop(); tell(); } spot = null; hit(...d.p); } });
pad.addEventListener('pointercancel', () => { if (drag?.moved) { solved(8); tell(); } drag = null; });
let cur = [...TAP];
cv.addEventListener('focus', () => { if (cv.matches(':focus-visible')) { spot = { x: cur[0], y: cur[1], fixed: true }; ask(); } });
cv.addEventListener('blur', () => { spot = null; ask(); });
cv.addEventListener('keydown', (e) => {
  const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (mv) { e.preventDefault(); const n = [cur[0] + mv[0] * 0.08, cur[1] + mv[1] * 0.08]; if (Math.hypot(...n) < 0.95) cur = n; spot = { x: cur[0], y: cur[1], fixed: true }; if (e.shiftKey) { stop(); sand = null; alone = null; press(); smear(...cur); } ask(); }
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wake(); if (comparing) { stop(); tell(); } spot = { x: cur[0], y: cur[1], fixed: true }; hit(...cur); }
});
const fitAll = () => { size(); border(); beads(); };
new ResizeObserver(fitAll).observe(cv);
fitAll(); tell(); document.fonts.ready.then(fitAll);
