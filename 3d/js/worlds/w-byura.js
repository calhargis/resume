// BYU research assistant (round C): a machine-learning model at work. Data (pale) enters four inputs, runs through two hidden
// layers and lands in one of two classes (cyan or pink: the two sides of the papers fork). p lights it layer by layer.
// Each layer is a standing stone of the land's rock with its nodes as lit beads on the face.
export const ID = 'byura', CARD = 'D4d';
export const PLACE = { at: { du: 4.6, dz: -0.5, h: 1.88 }, scale: 1.2, tilt: 0.16, bob: 0.05, sway: 0.06, win: { D4c: [1.3, { du: -9, dz: 7.8, h: -0.5 }] } };
export const BBOX = [[-1.62, -0.2, -1.62, 1.7, 0.16, 1.62], [-1.4, -0.42, -1.4, 1.4, -0.2, 1.4], [-1.65, 0.14, -0.75, 1.69, 2.1, 0.72]];
export function make({ THREE: T, Builder, M, slab, island, lin, sm, fract, alongPoly, PAL }, { lite }) {
  const b = new Builder(), { cyan, pink, text } = PAL, R = 1.6, pale = lin('#b9c0ff'), lav = lin('#b98aff'), vio = lin('#9a55ff'), bark = lin('#4a3c94');
  const top = island(b, { shape: 'terrace', R, depth: 0.3, H: 0.07, seed: 11, topCol: lin('#3a3a9c'), topLine: 1 });
  // layers: [x, nodes, colour, the p where the layer lights]
  const ball = new T.SphereGeometry(1, 14, 9), LY = [[-1.35, 4, pale, 0.14], [-0.45, 5, vio, 0.36], [0.45, 5, vio, 0.58], [1.35, 2, 0, 0.8]], lines = [], nodes = [];
  const N = LY.map(([x, n, col, on], l) => {
    const z = 0.1 - 0.32 * x, y0 = top(Math.hypot(x, z)), row = [], r = l === 3 ? 0.22 : 0.16;
    for (let k = 0; k < n; k++) {
      const y = 1.14 + (k - (n - 1) / 2) * (l === 3 ? 0.66 : 0.36), c = col || (k ? cyan : pink);
      b.add(ball, M(x, y, z, r, r, r), c, { on: on + 0.02 * k, gen: -30 });
      row.push([x, y, z]); nodes.push([x, y, z, r, c, on + 0.02 * k, l === 3 && k]);
    }
    const yt = row[n - 1][1] + r + 0.08;   // the layer's stone: a slab of rock with strata, behind its nodes
    b.add(slab(2 * r + 0.24, yt - y0 + 0.2, 0.16, 0.14), M(x, (yt + y0 - 0.2) / 2, z - r - 0.06), bark, { line: 0.22 });
    return row;
  });
  // every node feeds every node of the next layer; the weights differ
  for (let l = 0; l < 3; l++) N[l].forEach((a, i) => N[l + 1].forEach((c, j) => { const w = fract(Math.sin(l * 7.1 + i * 3.3 + j * 5.7) * 43.7); lines.push([...a, ...c, lav, 0.14 + 0.5 * w * w, LY[l + 1][3] - 0.1]); }));
  for (const [x, y, z] of N[0]) lines.push([x - 0.28, y, z, x, y, z, pale, 0.6, 0.05]);
  N[3].forEach(([x, y, z], k) => lines.push([x, y, z, x + 0.28, y, z, k ? cyan : pink, 0.6, 0.88]));
  // the path of one sample to its class (the upper output, cyan)
  const PATH = [[-1.63, N[0][2][1], N[0][2][2]], N[0][2], N[1][3], N[2][1], N[3][1]], q = [0, 0, 0], q2 = [0, 0, 0];
  return { b, lines, light: PAL.amber, lightK: (p) => 0.45 + 0.55 * sm((p - 0.3) / 0.7), gap: 0.09, poolR: 2.1, selfK: lite ? 0.4 : 0.7,
    rim: PAL.rimViolet, rimDusk: lav, lineC: PAL.strata.clone().multiplyScalar(0.5), rimK: 0.8,
    aura: [lav, lite ? 0.05 : 0.08, [2.0, 1.2, 0.9], 1.14], auraK: (p) => 0.2 + 0.8 * sm((p - 0.3) / 0.6),
    frame(t, p, still, o) {
      const L = lite ? 0.22 : 1, hit = sm((p - 0.9) / 0.1);
      for (const [x, y, z, r, c, on, out] of nodes) { const k = sm((p - on) / 0.06); if (k > 0.01) o.glow(x, y, z + 0.05, r * (out ? 2.6 + 3.4 * hit : 2.6), c, L * k * (out ? 0.45 + 0.7 * hit : 0.45)); }
      const f = sm((p - 0.1) / 0.8);
      if (f > 0.01) {
        for (let i = 0; i < 16; i++) {
          const a = alongPoly(PATH, f * i / 16, q), c = alongPoly(PATH, f * (i + 1) / 16, q2), col = i < 10 ? pale : cyan;
          o.line(a[0], a[1], a[2] + 0.03, c[0], c[1], c[2] + 0.03, col, 0.95); o.wide(a[0], a[1], a[2] + 0.03, c[0], c[1], c[2] + 0.03, col, lite ? 0.08 : 0.3);
        }
        if (!still || f < 1) for (let i = 0; i < 3; i++) { const h = alongPoly(PATH, f < 1 ? f : fract(t / 6 + i / 3), q); o.glow(h[0], h[1], h[2] + 0.06, 0.11, text, L * 1.3); if (f < 1) break; }
      }
    } };
}
