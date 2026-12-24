import test from 'node:test';
import assert from 'node:assert/strict';
import { Drum, NR, NT, layers, smoothPatch, harmony, families, besselAll, zeros, cents } from '../src/drum.js';
import { strike, render, SA } from '../src/sound.js';

const radial = (d, f) => { for (let i = 0; i < NR; i++) for (let t = 0; t < NT; t++) d.paste[i * NT + t] = f((i + 0.5) / NR); };
const ratios = (d) => d.omega.map((w) => w / d.omega[1] * 2);
const close = (a, b, tol, note) => assert.ok(Math.abs(a - b) < tol, `${note}: ${a} vs ${b}`);

test('Bessel functions and their zeros match the tables', () => {
  close(besselAll(3, 5)[0], -0.177596771, 1e-8, 'J0(5)'); close(besselAll(3, 5)[3], 0.364831231, 1e-8, 'J3(5)');
  [[0, [2.404826, 5.520078, 8.653728]], [1, [3.831706, 7.015587]], [2, [5.135622, 8.417244]], [4, [7.588342]]].forEach(([m, z]) => zeros(m, 10).slice(0, z.length).forEach((v, i) => close(v, z[i], 1e-5, `zero ${m},${i}`)));
});
test('bare skin gives the plain drum', () => {
  const d = new Drum(), r = d.omega.map((w) => w / d.omega[0]);
  [1, 1.593, 1.593, 2.136, 2.136, 2.295, 2.653, 2.653, 2.917].forEach((v, i) => close(r[i], v, 0.001, `mode ${i}`));
});
test("a hard-edged patch matches the composite membrane in Sathej and Adhikari's Table I", () => {
  const d = new Drum(); radial(d, (r) => (r < 0.4 ? 3.125 ** 2 - 1 : 0)); d.solve(60); const r = ratios(d);
  [[0, 1.0309], [3, 3.0412], [5, 3.1546], [6, 4.0928], [8, 4.2268], [10, 4.9794], [11, 5.1134], [13, 5.3093]].forEach(([i, v]) => close(r[i] / v, 1, 0.01, `mode ${i}`));
});
test('a smooth patch matches their Table I within a tenth of a percent', () => {
  const d = new Drum(); radial(d, (r) => smoothPatch(r, { sigma: 3.125, k: 0.4, xi: 0.091 })); d.solve(60); const r = ratios(d);
  [[0, 1.0345], [3, 3.0393], [4, 3.0534], [6, 4.0086], [8, 4.1463], [10, 4.7784], [11, 5.0023], [13, 5.2491]].forEach(([i, v]) => close(r[i] / v, 1, 0.001, `mode ${i}`));
});
test('paste laid evenly all over only lowers the pitch', () => {
  const d = new Drum(), w = d.omega.slice(); d.paste.fill(3); d.solve(40);
  for (let i = 0; i < 12; i++) close(d.omega[i] / w[i], 0.5, 0.002, `mode ${i}`);
});
test('turning a patch does not change what it sounds like', () => {
  const a = new Drum(), b = new Drum(); a.disc(0.3, 0, 0.35, 5); const t = 2 * Math.PI * 24 / NT; b.disc(0.3 * Math.cos(t), 0.3 * Math.sin(t), 0.35, 5); a.solve(40); b.solve(40);
  for (let i = 0; i < 12; i++) close(a.omega[i], b.omega[i], 1e-6, `mode ${i}`);
});
test('numbers on the page: nine overtones, five notes, 136 cents before and 16 after', () => {
  const d = new Drum(); let f = families(d);
  assert.equal(f.list.length, 9); assert.equal(Math.round(f.miss), 136); assert.equal(f.list.filter((b) => Math.abs(b.off) < 50).length, 2);
  for (const l of layers(8)) d.disc(0, 0, l.R, l.w); d.solve(40); f = families(d);
  assert.equal(f.list.length, 9); assert.equal(Math.round(f.miss), 16); assert.ok(f.list.every((b) => Math.abs(b.off) <= 41));
  assert.deepEqual(f.list.map((b) => b.near).sort(), [1, 2, 3, 3, 4, 4, 5, 5, 5]);
});
test('a quick solve after each layer agrees with a long one', () => {
  const d = new Drum(), e = new Drum(); for (const l of layers(8)) { d.disc(0, 0, l.R, l.w); d.solve(6); e.disc(0, 0, l.R, l.w); } e.solve(80);
  for (let i = 0; i < 15; i++) assert.ok(Math.abs(cents(d.omega[i], e.omega[i])) < 1, `mode ${i}`);
});
test('a tap in the middle leaves out every shape with a line through it', () => {
  const d = new Drum(), p = strike(d, 0, 0), top = Math.max(...p.map((q) => Math.abs(q.a)));
  p.forEach((q, r) => { if (d.shape(r).m && d.shape(r).m < 4) assert.ok(Math.abs(q.a) < top * 1e-3); });
});
test('the sound has its peaks where the solver says', () => {
  const d = new Drum(); for (const l of layers(8)) d.disc(0, 0, l.R, l.w); d.solve(40);
  const parts = strike(d, 0.42, -0.36), rate = 22050, s = render(parts, rate, 1.5, false);
  const power = (f) => { let a = 0, b = 0; for (let i = 0; i < s.length; i++) { const w = 2 * Math.PI * f * i / rate; a += s[i] * Math.cos(w); b += s[i] * Math.sin(w); } return Math.hypot(a, b); };
  for (const k of [2, 3, 4]) { const near = Math.max(...[-8, -4, 0, 4, 8].map((h) => power(SA / 2 * k + h))); assert.ok(near > 4 * power(SA / 2 * (k + 0.5)), `partial ${k}`); } assert.ok(s.every((v) => Math.abs(v) <= 1));
});
