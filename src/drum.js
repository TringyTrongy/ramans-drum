// A stretched circular skin whose weight can differ from place to place.
// Solves  -∇²u = ω² ρ(x) u,  u = 0 on the rim, with the plain drum's own
// modes (Bessel functions) as building blocks. Radius 1, tension 1, bare skin ρ = 1.

/** J_0 … J_M at x, by downward recurrence. */
export function besselAll(M, x) {
  const out = new Float64Array(M + 1);
  if (x === 0) { out[0] = 1; return out; }
  const top = 2 * Math.ceil((Math.max(M, x) + 18) / 2);
  let hi = 0, now = 1e-30, sum = 0;
  for (let k = top; k > 0; k--) {
    const lo = (2 * k / x) * now - hi; hi = now; now = lo;
    if (Math.abs(now) > 1e200) { now *= 1e-200; hi *= 1e-200; sum *= 1e-200; for (let i = 0; i <= M; i++) out[i] *= 1e-200; }
    if (k - 1 <= M) out[k - 1] = now;
    if ((k - 1) % 2 === 0) sum += (k - 1 === 0 ? 1 : 2) * now;
  }
  for (let i = 0; i <= M; i++) out[i] /= sum;
  return out;
}
const J = (m, x) => besselAll(m, x)[m];
/** Zeros of J_m below `limit`. */
export function zeros(m, limit) {
  const z = []; let a = m + 0.5, fa = J(m, a);
  for (let b = a + 0.2; b < limit + 0.2; b += 0.2) {
    const fb = J(m, b);
    if (fa * fb < 0) { let l = a, h = b, fl = fa; for (let i = 0; i < 60; i++) { const c = (l + h) / 2, f = J(m, c); if (fl * f <= 0) h = c; else { l = c; fl = f; } } if (l < limit) z.push((l + h) / 2); }
    a = b; fa = fb;
  }
  return z;
}

export const NR = 60, NT = 96; // the paste is kept on a round grid
const LIMIT = 27;              // building blocks up to this wavenumber
export const KEEP = 34;        // modes solved for

/** Eigenvectors of a small symmetric matrix (Jacobi). Returns values high to low. */
function jacobi(A, n) {
  const V = new Float64Array(n * n); for (let i = 0; i < n; i++) V[i * n + i] = 1;
  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0, dia = 0;
    for (let i = 0; i < n; i++) { dia += A[i * n + i] ** 2; for (let j = i + 1; j < n; j++) off += A[i * n + j] ** 2; }
    if (off < 1e-24 * dia) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const a = A[p * n + q]; if (Math.abs(a) < 1e-300) continue;
      const th = (A[q * n + q] - A[p * n + p]) / (2 * a), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = A[k * n + p], y = A[k * n + q]; A[k * n + p] = c * x - s * y; A[k * n + q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = A[p * n + k], y = A[q * n + k]; A[p * n + k] = c * x - s * y; A[q * n + k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k * n + p], y = V[k * n + q]; V[k * n + p] = c * x - s * y; V[k * n + q] = s * x + c * y; }
    }
  }
  const order = [...Array(n).keys()].sort((a, b) => A[b * n + b] - A[a * n + a]);
  return { values: order.map((i) => A[i * n + i]), order, V };
}

export class Drum {
  constructor() {
    this.blocks = [];
    for (let m = 0; m < LIMIT; m++) for (const [n, k] of zeros(m, LIMIT).entries()) {
      const norm = Math.sqrt((m ? 2 : 1) / Math.PI) / Math.abs(J(m + 1, k));
      this.blocks.push({ m, n: n + 1, k, sin: false, norm }); if (m) this.blocks.push({ m, n: n + 1, k, sin: true, norm });
    }
    this.blocks.sort((a, b) => a.k - b.k || a.m - b.m || a.sin - b.sin);
    const N = this.N = this.blocks.length;
    // each block, divided by its wavenumber, at each grid cell
    this.B = new Float64Array(N * NR * NT); this.area = new Float64Array(NR);
    for (let i = 0; i < NR; i++) this.area[i] = ((i + 0.5) / NR) * (1 / NR) * (2 * Math.PI / NT);
    this.blocks.forEach((b, a) => { for (let i = 0; i < NR; i++) { const f = b.norm * J(b.m, b.k * (i + 0.5) / NR) / b.k; for (let t = 0; t < NT; t++) { const th = (t + 0.5) * 2 * Math.PI / NT; this.B[(i * NT + t) * N + a] = f * (b.sin ? Math.sin(b.m * th) : Math.cos(b.m * th)); } } });
    this.paste = new Float64Array(NR * NT); // extra weight, in skins
    this.done = new Float64Array(NR * NT);  // what A already includes
    this.A = new Float64Array(N * N); this.blocks.forEach((b, i) => { this.A[i * N + i] = 1 / (b.k * b.k); });
    this.X = new Float64Array(KEEP * N); for (let i = 0; i < KEEP; i++) this.X[i * N + i] = 1;
    this.solve(1);
  }
  /** Fold changed cells into the matrix. */
  gather() {
    const { N, A, B } = this;
    for (let c = 0; c < NR * NT; c++) {
      const d = this.paste[c] - this.done[c]; if (!d) continue;
      const w = d * this.area[(c / NT) | 0], o = c * N;
      for (let i = 0; i < N; i++) { const v = w * B[o + i]; if (v === 0) continue; const r = i * N; for (let j = i; j < N; j++) A[r + j] += v * B[o + j]; }
      this.done[c] = this.paste[c];
    }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) A[j * N + i] = A[i * N + j];
  }
  /** Lowest modes, starting from the last answer, so small changes are cheap. */
  solve(rounds = 5) {
    this.gather();
    const { N, A } = this; let X = this.X;
    for (let round = 0; round < rounds; round++) {
      const Y = new Float64Array(KEEP * N);
      for (let r = 0; r < KEEP; r++) for (let i = 0; i < N; i++) { const x = X[r * N + i]; if (x === 0) continue; const o = i * N; for (let j = 0; j < N; j++) Y[r * N + j] += x * A[o + j]; }
      for (let pass = 0; pass < 2; pass++) for (let r = 0; r < KEEP; r++) { // Gram–Schmidt
        for (let q = 0; q < r; q++) { let d = 0; for (let i = 0; i < N; i++) d += Y[r * N + i] * Y[q * N + i]; for (let i = 0; i < N; i++) Y[r * N + i] -= d * Y[q * N + i]; }
        let s = 0; for (let i = 0; i < N; i++) s += Y[r * N + i] ** 2; s = 1 / Math.sqrt(s); for (let i = 0; i < N; i++) Y[r * N + i] *= s;
      }
      X = Y;
    }
    // Rayleigh–Ritz
    const AX = new Float64Array(KEEP * N), S = new Float64Array(KEEP * KEEP);
    for (let r = 0; r < KEEP; r++) for (let i = 0; i < N; i++) { const x = X[r * N + i], o = i * N; if (x) for (let j = 0; j < N; j++) AX[r * N + j] += x * A[o + j]; }
    for (let r = 0; r < KEEP; r++) for (let q = r; q < KEEP; q++) { let d = 0; for (let i = 0; i < N; i++) d += AX[r * N + i] * X[q * N + i]; S[r * KEEP + q] = S[q * KEEP + r] = d; }
    const e = jacobi(S, KEEP), Z = new Float64Array(KEEP * N);
    e.order.forEach((c, r) => { for (let q = 0; q < KEEP; q++) { const v = e.V[q * KEEP + c]; for (let i = 0; i < N; i++) Z[r * N + i] += v * X[q * N + i]; } });
    this.X = Z; this.omega = e.values.map((v) => 1 / Math.sqrt(v));
    return this.omega;
  }
  /** Height of mode r at (x, y), scaled to unit moving mass. */
  at(r, x, y) {
    const rad = Math.hypot(x, y); if (rad >= 1) return 0;
    const th = Math.atan2(y, x), J_ = {}; let s = 0;
    for (let i = 0; i < this.N; i++) { const b = this.blocks[i], c = this.X[r * this.N + i]; if (Math.abs(c) < 1e-7) continue; const key = `${b.m},${b.k}`; J_[key] ??= J(b.m, b.k * rad); s += c * b.norm / b.k * J_[key] * (b.sin ? Math.sin(b.m * th) : Math.cos(b.m * th)); }
    return s * this.omega[r];
  }
  /** Which plain-drum shape mode r mostly is: m lines across, n circles counting the rim. */
  shape(r) {
    const tally = {}, rings = {}; let best = null, n = 1;
    for (let i = 0; i < this.N; i++) { const b = this.blocks[i], e = this.X[r * this.N + i] ** 2; tally[b.m] = (tally[b.m] || 0) + e; (rings[b.m] ??= {})[b.n] = (rings[b.m][b.n] || 0) + e; }
    for (const m in tally) if (best === null || tally[m] > tally[best]) best = m;
    for (const q in rings[best]) if (rings[best][q] > (rings[best][n] || 0)) n = +q;
    return { m: +best, n, purity: tally[best] };
  }
  clear() { this.paste.fill(0); }
  /** Spread `w` skins' worth of paste in a disc. Cells on its edge get their share. */
  disc(cx, cy, R, w) {
    for (let i = 0; i < NR; i++) for (let t = 0; t < NT; t++) {
      const r = (i + 0.5) / NR, th = (t + 0.5) * 2 * Math.PI / NT, d = Math.hypot(r * Math.cos(th) - cx, r * Math.sin(th) - cy);
      this.paste[i * NT + t] += w * Math.min(1, Math.max(0, (R - d) * NR + 0.5));
    }
  }
}

/** The smooth patch of Sathej and Adhikari: extra weight at distance r. */
export const PAPER = { sigma: 2.57, k: 0.492, xi: 0.091 };
/** The patch used here: best average tuning over a small search, in the range makers use. */
export const PATCH = { sigma: 3.7, k: 0.43, xi: 0.1 };
export const smoothPatch = (r, { sigma, k, xi } = PATCH) => (sigma ** 2 - 1) / 2 * (1 - Math.tanh((r - k) / xi));
/** The same patch cut into equal layers: every disc a little smaller than the one below. */
export function layers(count, p = PATCH) {
  return Array.from({ length: count }, (_, i) => ({ R: p.k + p.xi * Math.atanh(1 - 2 * (i + 0.5) / count), w: (p.sigma ** 2 - 1) / count }));
}

export const cents = (a, b) => 1200 * Math.log2(a / b);
export const HEARD = 15; // the nine overtones Raman mapped, counting twins
/**
 * The note under a set of overtones, and how far each one is from its nearest multiple.
 * As Raman did, the second partial (the first pair) counts as twice the note; it may
 * shift by up to 40 cents if that suits the rest better.
 */
export function harmony(omega, count = HEARD) {
  const f = omega.slice(0, count), mid = f[1] / 2; let best = null;
  for (let c = -40; c <= 40; c += 1) {
    const f0 = mid * 2 ** (c / 1200), off = f.map((x) => cents(x, Math.max(1, Math.round(x / f0)) * f0));
    const miss = off.reduce((a, b) => a + Math.abs(b), 0) / count;
    if (!best || miss < best.miss) best = { f0, off, miss };
  }
  return { ...best, ratios: f.map((x) => x / best.f0) };
}

/** One entry per shape: twins (same frequency, turned) are joined while they stay within 6 cents. */
export function families(drum, count = HEARD) {
  const h = harmony(drum.omega, count), out = [];
  for (let i = 0; i < count; i++) {
    const { m, n, purity } = drum.shape(i), last = out.at(-1);
    if (m && last && last.m === m && !last.twin && Math.abs(cents(drum.omega[i], drum.omega[last.i])) < 6) { last.twin = i; continue; }
    out.push({ i, m, n, purity, ratio: h.ratios[i], off: h.off[i], near: Math.max(1, Math.round(h.ratios[i])) });
  }
  if (out.some((f) => f.purity < 0.98)) return { list: out, miss: out.reduce((s, f) => s + Math.abs(f.off), 0) / out.length, f0: h.f0 }; // lopsided: name each by its largest part
  const miss = out.reduce((s, f) => s + Math.abs(f.off), 0) / out.length; // each shape once
  const seen = {}; // nth of its kind: circles, counting the rim; split twins share a number
  for (const f of out) { const s = (seen[f.m] ??= []); s.push(f); }
  for (const m in seen) { let n = 0, left = 0; for (const f of seen[m]) { if (left > 0) { f.n = n; left = 0; } else { f.n = ++n; left = +m && f.twin === undefined ? 1 : 0; } } }
  return { list: out, miss, f0: h.f0 };
}
