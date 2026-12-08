// BYU research assistant (OBJECTS 3.11): the boundary swings into place. Two clouds of points over a terrace; a lit wall splits them.
export const ID = 'byura', CARD = 'D4d';
export const PLACE = { at: { du: 4.6, dz: -0.5, h: 2.2 }, scale: 1.1, tilt: 0.16, bob: 0.05, sway: 0.06, win: { D4c: [1.38, { du: -9, dz: 6.9, h: -0.65 }] } };
export const BBOX = [[-1.7, -0.55, -1.7, 1.7, 0.6, 1.7], [-1.35, 0.6, -1.0, 1.35, 1.95, 1.0]];
export function make({ THREE, Builder, M, island, lin, sm, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), { cyan, pink, amber, violet } = PAL, R = 1.7;
  const top = island(b, { shape: 'terrace', R, depth: 0.45, H: 0.26, seed: 11, topCol: lin('#30287a'), topLine: 0.5 });
  // two classes: cyan front-left, pink back-right; the final wall's normal NF splits them with a margin
  const NF = [0.75, -0.66], A0 = Math.atan2(NF[1], NF[0]), pts = [];
  let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  while (pts.length < 40) {
    const c = pts.length % 2, x = (c ? 0.72 : -0.72) + (rnd() - 0.5) * 0.75, z = (c ? -0.4 : 0.35) + (rnd() - 0.5) * 0.85, y = 0.75 + rnd() * 0.85;
    const d = x * NF[0] + z * NF[1];
    if ((c ? d : -d) < 0.38 || Math.hypot(x, z) > 1.35) continue;
    pts.push([x, y, z, c, 1 + 2.5 * pts.length / 39]);
  }
  const ball = new T.IcosahedronGeometry(0.075, 1);
  for (const [x, y, z, c, g] of pts) e.add(ball, M(x, y, z), c ? pink : cyan, { on: (g + 0.9) / 10, gen: g });
  // the plot's axes behind the cloud (violet), with ticks
  const AX = lin('#b98aff'), lines = [], L = (a, b2, c = AX, al = 0.75) => lines.push([...a, ...b2, c, al, 0]), O = [-1.2, top(1.3), -0.85];
  L(O, [1.25, O[1], -0.85]); L(O, [-1.2, 1.9, -0.85]); L(O, [-1.2, O[1], 0.95]);
  for (let k = 1; k < 5; k++) { const y = O[1] + k * 0.38, x = -1.2 + k * 0.49, z = -0.85 + k * 0.36; L([-1.2, y, -0.85], [1.25, y, -0.85], violet, 0.16); L([x, O[1], -0.85], [x, 1.9, -0.85], violet, 0.16); L([-1.2, y, -0.85], [-1.2, y, 0.95], violet, 0.12); L([-1.2, O[1], z], [-1.2, 1.9, z], violet, 0.12); }
  const RINGS = [[0.42 * R - 0.02, 0.53], [0.72 * R - 0.02, 0.27], [R - 0.03, 0.01]];
  const ang = (t, p, still) => A0 - 1.35 * (1 - sm((p - 0.4) / 0.45)) + (still ? 0 : 0.05 * Math.sin(t * 0.7) * sm((p - 0.9) / 0.1));
  return { b, e, lines, light: amber, lightK: (p) => 0.45 + 0.55 * sm((p - 0.3) / 0.7), gap: 0.09, genK: 10, poolR: 2.1, emisK: lite ? 0.5 : 1.3, selfK: 1.4,
    rim: PAL.rimViolet, rimDusk: lin('#b98aff'), lineC: PAL.strata.clone().multiplyScalar(0.5), rimK: 0.8,
    aura: [lin('#b98aff'), lite ? 0.05 : 0.08, [2.0, 1.1, 1.6], 1.45], auraK: (p) => 0.3 + 0.7 * sm((p - 0.5) / 0.5),
    frame(t, p, still, o) {
      const a = ang(t, p, still), nx = Math.cos(a), nz = Math.sin(a), wk = sm((p - 0.36) / 0.08);
      for (const [x, y, z, c, g] of pts) {
        const up = sm((p * 10 - g - 0.9) / 0.3); if (up < 0.01) continue;
        const ok = wk < 0.01 ? 0.6 : (x * nx + z * nz > 0) === !!c ? 1 : 0.06;
        o.glow(x, y, z, 0.2, c ? pink : cyan, (lite ? 0.3 : 0.9) * up * ok, 0.85);
      }
      if (wk < 0.01) return;
      for (const [r, y] of RINGS) for (let k = 0; k < 36; k++) {
        const a = k * 0.1745, b2 = a + 0.1745, cx = Math.cos(a + 0.087), cz = -Math.sin(a + 0.087);
        o.line(Math.cos(a) * r, y, -Math.sin(a) * r, Math.cos(b2) * r, y, -Math.sin(b2) * r, cx * nx + cz * nz > 0 ? pink : cyan, 0.75 * wk);
      }
      const dx = -nz, dz = nx, W = 1.25, y0 = 0.3, y1 = 1.92, N = 22;
      for (let k = 0; k <= N; k++) {
        const f = (k / N) * 2 - 1, e2 = k === 0 || k === N;
        if (e2) o.wide(dx * W * f, y0, dz * W * f, dx * W * f, y1, dz * W * f, amber, (lite ? 0.15 : 0.4) * wk);
        (e2 ? o.line : o.wide)(dx * W * f, y0, dz * W * f, dx * W * f, y1, dz * W * f, amber, (e2 ? 1 : 0.14) * wk * (lite ? 0.7 : 1));
      }
      o.line(-dx * W, y0, -dz * W, dx * W, y0, dz * W, amber, 0.9 * wk); o.wide(-dx * W, y0, -dz * W, dx * W, y0, dz * W, amber, (lite ? 0.12 : 0.3) * wk); o.line(-dx * W, y1, -dz * W, dx * W, y1, dz * W, amber, 0.85 * wk);
      o.wide(-dx * W, y1, -dz * W, dx * W, y1, dz * W, amber, (lite ? 0.15 : 0.4) * wk);
      o.glow(0, y1, 0, 0.18, amber, (lite ? 0.25 : 0.7) * wk * sm((p - 0.9) / 0.1), 0.9);
    } };
}
