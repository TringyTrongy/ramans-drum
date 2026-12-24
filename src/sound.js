// Turns solved modes into a struck sound. Nothing here is a recording.

export const SA = 293.66; // the second partial is held here, as if the skin were retuned after each change

/** How fast a partial dies, per second. A guess, the same for every skin. */
export const decay = (hz) => 2.6 + hz * 0.0085;

/** What a tap at (x, y) sets going: frequency, strength and decay of every mode. */
export function strike(drum, x, y, only = null) {
  const parts = [], hz = SA / drum.omega[1];
  const pad = 0.045; // a fingertip, not a point
  for (let r = 0; r < drum.omega.length; r++) {
    if (only && !only.includes(r)) continue;
    const f = drum.omega[r] * hz;
    let a = 0; for (const [dx, dy] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) a += drum.at(r, x + dx, y + dy) / 5;
    // heard at the spot that was struck, so strength is height there twice over and twins never cancel
    parts.push({ f, a: a * a * Math.exp(-((f / 1700) ** 2)), d: decay(f) });
  }
  return parts;
}

/** Samples of the sound, peaking at 0.9. */
export function render(parts, rate, seconds = 2.2, click = true) {
  const n = Math.round(rate * seconds), out = new Float32Array(n);
  for (const { f, a, d } of parts) { // each partial is one turning, shrinking arrow
    const w = 2 * Math.PI * f / rate, k = Math.exp(-d / rate), c = k * Math.cos(w), s = k * Math.sin(w);
    let re = a, im = 0;
    for (let i = 0; i < n; i++) { out[i] += im; const t = re * c - im * s; im = re * s + im * c; re = t; }
  }
  let peak = 1e-9; for (const v of out) peak = Math.max(peak, Math.abs(v));
  let seed = 7;
  for (let i = 0; i < n; i++) {
    out[i] *= 0.82 / peak;
    if (click && i < rate * 0.012) { seed = (seed * 16807) % 2147483647; out[i] += (seed / 1073741823.5 - 1) * 0.08 * Math.exp(-i / (rate * 0.0025)); }
    if (i > n - rate * 0.05) out[i] *= (n - i) / (rate * 0.05);
  }
  return out;
}
