// City of Orem (OBJECTS 3.1): dusk on the city hall. p lights the lamps from the edge of town, the streets, the town's
export const ID = 'orem', CARD = 'D1b';
export const PLACE = { at: { du: -0.5, dz: 0, h: 6.8 }, scale: 1.15, tilt: 0.24, bob: 0.06, sway: 0.1, win: { D1: [0, { du: -3.4, dz: 2, h: -0.8 }] } };
export const BBOX = [[-2.35, -2.0, -2.35, 2.35, 0.41, 2.35], [-2.06, 0, -2.04, 2.06, 2.19, 1.0]];
export function make({ THREE, Builder, M, BOX, island, extrude, lin, sm, fract, alongPoly, PAL }) {
  const b = new Builder(), e = new Builder(false), Z = -0.35, Y = 0.3, A = PAL.amber, H = Math.PI / 2, T = THREE;
  const X = (x, y, z, w, h, d, c) => b.add(BOX, M(x, y, z, w, h, d), c);
  island(b, { R: 2.35, depth: 1.9, seed: 2, topCol: lin('#2c2060') });
  const st = lin('#433683'), st2 = lin('#352a70'), roof = lin('#2a1f5e');
  [[2.5, 1.6], [2.3, 1.45], [2.1, 1.3]].forEach(([w, d], k) => X(0, 0.05 + k * 0.1, Z + 0.1 - k * 0.03, w, 0.1, d, st2));
  X(0, Y + 0.42, Z - 0.1, 1.9, 0.84, 0.95, st); X(0, Y + 0.88, Z - 0.1, 2.0, 0.08, 1.05, roof);
  for (const s of [-1, 1]) { X(s * 1.38, Y + 0.3, Z - 0.05, 0.8, 0.6, 0.9, st2); X(s * 1.38, Y + 0.63, Z - 0.05, 0.86, 0.06, 0.96, roof); }
  const col = new T.CylinderGeometry(0.055, 0.065, 1, 10);
  for (let k = 0; k < 6; k++) b.add(col, M(-0.75 + 0.3 * k, Y + 0.33, Z + 0.52, 1, 0.66, 1), lin('#5e4fa4'));
  X(0, Y + 0.72, Z + 0.5, 1.85, 0.12, 0.32, st);
  b.add(extrude([[-0.95, 0], [0.95, 0], [0, 0.34]], 0.34), M(0, Y + 0.78, Z + 0.51), st);
  b.add(new T.CylinderGeometry(0.42, 0.44, 0.34, 24), M(0, Y + 1.08, Z - 0.15), st);
  b.add(new T.SphereGeometry(0.44, 24, 12, 0, 2 * Math.PI, 0, H), M(0, Y + 1.25, Z - 0.15), lin('#2a2060'));
  b.add(new T.CylinderGeometry(0.07, 0.08, 0.2, 10), M(0, Y + 1.78, Z - 0.15), st);
  const blocks = [[-1.55, -1.25, 0.5, 0.7, 0.5], [-0.85, -1.55, 0.45, 0.95, 0.45], [0.95, -1.5, 0.5, 0.8, 0.5], [1.6, -1.05, 0.45, 0.6, 0.5],
    [-1.85, 0.25, 0.4, 0.45, 0.5], [1.85, 0.3, 0.4, 0.5, 0.45], [0.2, -1.85, 0.5, 0.55, 0.35], [-1.45, 1.1, 0.4, 0.35, 0.4], [1.5, 1.15, 0.45, 0.4, 0.4]];
  blocks.forEach(([x, z, w, h, d]) => X(x, h / 2, z, w, h, d, roof));
  const cone = new T.ConeGeometry(0.1, 0.32, 8);
  [[-1.1, 0.95], [-0.7, 1.25], [1.1, 0.95], [0.7, 1.25], [-1.3, 0.45], [1.3, 0.45]].forEach(([x, z]) => b.add(cone, M(x, 0.16, z), lin('#1a4a5a'), { gen: -20 }));
  const lamps = [], post = new T.CylinderGeometry(0.012, 0.014, 1, 5), sL = [[-2.2, 1.0], [-1.6, 0.85], [-1.0, 0.72], [-0.45, 0.62]], sR = sL.map(([x, z]) => [-x, z]);
  [sL, sR].forEach((s) => s.forEach(([x, z], k) => { b.add(post, M(x, 0.14, z + 0.12, 1, 0.28, 1), lin('#5a4a9a')); lamps.push([x, 0.3, z + 0.12, 0.08 + 0.09 * (3 - k)]); }));
  const pane = new T.PlaneGeometry(1, 1), warm = lin('#FFC35C'), warmW = lin('#FFE2A0'), cool = lin('#9ad8ff'), W = (x, y, z, w, h, ry, c, o) => e.add(pane, M(x, y, z, w, h, 1, 0, ry), c, o);
  let sd = 0; const rnd = () => fract(Math.sin(++sd * 91.7) * 4375.5);
  blocks.forEach(([x, z, w, h, d]) => {
    for (const [fx, fz, ry, fw] of [[0, d / 2, 0, w], [w / 2, 0, H, d], [-w / 2, 0, -H, d]]) {
      const nc = Math.max(1, Math.round(fw / 0.16)), nr = Math.max(1, Math.floor((h - 0.06) / 0.17));
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
        const s = rnd(), u = ((c + 0.5) / nc - 0.5) * fw; if (s < 0.25) continue;
        W(x + fx + Math.cos(ry) * u + Math.sign(fx) * 0.003, 0.1 + r * 0.17, z + fz - Math.sin(ry) * u + (fz ? 0.003 : 0), 0.07, 0.09, ry, s > 0.85 ? cool : warm, { on: 0.12 + 0.3 * (1 - Math.hypot(x, z) / 2.4) + 0.25 * s, seed: s });
      }
    }
  });
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) W(-0.75 + 0.3 * c, Y + 0.2 + 0.3 * r, Z + 0.376, 0.12, 0.18, 0, warm, { on: 0.62 + 0.04 * c + 0.12 * (1 - r), seed: rnd() * 0.85 });
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) W(s * 1.38 + (c - 0.5) * 0.36, Y + 0.16 + 0.24 * r, Z + 0.403, 0.13, 0.15, 0, warm, { on: 0.55 + 0.05 * c + 0.05 * r, seed: rnd() });
  W(0, Y + 0.2, Z + 0.38, 0.22, 0.34, 0, warmW, { on: 0.86 });
  for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; W(Math.sin(a) * 0.435, Y + 1.09, Z - 0.15 + Math.cos(a) * 0.435, 0.07, 0.16, a, warmW, { on: 0.9 }); }
  const lines = [], L = (ax, ay, az, bx, by, bz, c, a, on = 0) => lines.push([ax, ay, az, bx, by, bz, c, a, on]), zp = Z + 0.69, g = 0.012;
  L(-0.95, Y + 0.78, zp, 0, Y + 1.12, zp, A, 0.75); L(0, Y + 1.12, zp, 0.95, Y + 0.78, zp, A, 0.75); L(-0.95, Y + 0.78, zp, 0.95, Y + 0.78, zp, A, 0.55);
  L(-1.25, 0.301, Z + 0.905, 1.25, 0.301, Z + 0.905, A, 0.4);
  [sL, sR].forEach((s) => { for (let k = 0; k < 3; k++) L(s[k][0], g, s[k][1], s[k + 1][0], g, s[k + 1][1], PAL.muted, 0.35); });
  L(-0.45, g, 0.62, 0.45, g, 0.62, PAL.muted, 0.35);
  [[-2.1, -0.5, -0.9, -0.5], [0.9, -0.5, 2.1, -0.5], [-1.15, -2.0, -1.15, -0.6], [1.2, -2.0, 1.2, -0.6], [-0.4, -2.2, -0.4, -1.1], [0.55, -2.2, 0.55, -1.1],
    [-2.0, 0.55, -1.0, 0.55], [1.0, 0.55, 2.0, 0.55], [-1.15, -0.6, -1.15, 0.55], [1.2, -0.6, 1.2, 0.55]]
    .forEach(([ax, az, bx, bz]) => L(ax, 0.014, az, bx, 0.014, bz, A, 0.7, 0.15 + 0.25 * (1 - Math.min(1, Math.hypot(ax + bx, az + bz) / 4.4))));
  const street = [[-2.25, 1.0], ...sL, [0, 0.6], ...sR.slice().reverse(), [2.25, 1.0]].map(([x, z]) => [x, g, z]), P = [0, 0, 0];
  return { b, e, lines, light: A, lightK: (p) => 0.25 + 0.75 * sm((p - 0.2) / 0.6), gap: 0.2, poolR: 1.7,
    warm: A.clone().multiplyScalar(0.32), warmF: 5, aura: [A, 0.09, [2.9, 1.7, 2.9], 0.5], auraK: (p) => sm((p - 0.3) / 0.6),
    rim: PAL.rimRose, rimDusk: PAL.rimBlue, lineC: PAL.strata.clone().multiplyScalar(0.5),
    frame(t, p, still, o) {
      for (const l of lamps) { const k = sm((p - l[3]) / 0.06); if (k > 0.01) o.glow(l[0], l[1], l[2], 0.12, A, 1.2 * k); }
      o.glow(0, Y + 1.93, Z - 0.15, 0.1, A, 1.6 * sm((p - 0.9) / 0.08), 1.0);
      for (let k = 0; k < 3; k++) {
        const f = still ? 0.2 + 0.3 * k : fract(t / 9 + k / 3), dir = k % 2 ? 1 : -1;
        alongPoly(street, dir > 0 ? f : 1 - f, P);
        o.glow(P[0], 0.05, P[2] + 0.04 * dir, 0.035, k % 2 ? PAL.text : PAL.pink, 1.1 * sm((p - 0.3) / 0.2), 0.6);
      }
    } };
}
