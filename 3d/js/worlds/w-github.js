// More on GitHub (OBJECTS 3.16): branch and merge. A low ridge with main as a straight raised path of commit stones along
// its top; a branch leaves main, runs beside it in the same plane and merges back. p .3-.6 grows the branch; the merge flashes at .9.
export const ID = 'github', CARD = 'D7c';
export const PLACE = { at: { du: 2.8, dz: -3, h: 1.2 }, scale: 0.74, tilt: 0.5, bob: 0.05, sway: 0.05, win: { D7c: [1.5, { du: -0.3, dz: 2.0, h: 0.8 }] } };
export const BBOX = [-2.2, -0.62, -0.95, 2.2, 0.42, 0.95];
export function make({ THREE: T, Builder, M, BOX, island, tube, lin, sm, fract, clamp, PAL }, { lite }) {
  const b = new Builder(), e = new Builder(false), { cyan, pink, amber } = PAL, R = 2.2, GK = 10, ZM = -0.3, ZB = 0.5, Y = 0.2;
  const top = (x, z) => 0.1 * Math.max(0, 1 - x * x / 5 - z * z / 0.8), V = (x, z) => new T.Vector3(x, Y, z);
  island(b, { shape: 'ridge', R, depth: 0.55, seed: 15, top: (r, a) => top(r * Math.cos(a), -r * Math.sin(a)), topCol: lin('#33287a'), topLine: 0.5 });
  // main: a straight raised path along the top
  b.add(BOX, M(0, 0.1, ZM, 3.6, 0.16, 0.3), lin('#3e3290'));
  const C = [-1.6, -0.96, -0.32, 0.32, 0.96, 1.6].map((x) => V(x, ZM)), B = [-0.42, 0, 0.42].map((x) => V(x, ZB));
  b.add(BOX, M(0, 0.1, ZB, 1.2, 0.16, 0.22), lin('#3e3290'));
  // stages: [points, generation (grows while p * GK runs gen .. gen + 1), colour]; main .03-.35 then .6-.9, the branch .3-.6
  const ST = [[[C[0], C[1]], 0.3, cyan], [[C[1], C[2]], 1.4, cyan], [[C[2], C[3]], 2.5, cyan], [[C[3], C[4]], 6, cyan], [[C[4], C[5]], 8, cyan],
    [[C[1], V(-0.74, 0.08), V(-0.6, 0.42), B[0]], 3, pink], [B, 4, pink], [[B[2], V(0.6, 0.42), V(0.74, 0.08), C[4]], 5, pink]]
    .map(([pts, gen, col]) => { b.add(tube(pts, 0.07, 0.07, 12, 6), null, lin('#4a3c94'), { gen }); return { pts: new T.CatmullRomCurve3(pts).getSpacedPoints(10), gen, col }; });
  const ball = new T.SphereGeometry(1, 14, 10), dots = [], stone = new T.IcosahedronGeometry(1, 0);
  for (let k = 0; k < 5; k++) { const x = -1.7 + 0.85 * k, z = k % 2 ? 0.75 : -0.62; b.add(stone, M(x, top(x, z) + 0.02, z, 0.1, 0.06, 0.08, 0, k), lin('#2a2466')); }
  const dot = (v, r, col, on, gen) => { e.add(ball, M(v.x, v.y + 0.02, v.z, r, r * 0.7, r), (x, y, z, c) => c.copy(col).lerp(PAL.text, 0.25 * Math.max(0, y)).multiplyScalar(0.7 + 0.2 * y), gen == null ? { on } : { on, gen }); dots.push([v, r, col, gen == null ? on : (gen + 0.97) / GK]); };
  C.forEach((v, i) => dot(v, i === 4 ? 0.2 : 0.13, i === 4 ? amber : cyan, [0.03, 0.14, 0.25, 0.35, 0.7, 0.95][i]));
  B.forEach((v, i) => dot(v, 0.13, pink, 0, [3.5, 4, 4.5][i]));
  e.add(new T.TorusGeometry(0.3, 0.025, 6, 28), M(C[5].x, Y - 0.04, ZM, 1, 1, 1, Math.PI / 2), cyan, { on: 0.95 });
  const lines = [[-2.15, 0.02, ZM, -1.6, Y, ZM, cyan, 0.35, 0.03], [1.6, Y, ZM, 2.15, 0.02, ZM, cyan, 0.35, 0.95]];
  return { b, e, lines, light: amber, lightK: (p) => 0.35 + 0.65 * sm(p), gap: 0.1, genK: GK, off: 0.14, emisK: lite ? 0.6 : 2.0, rimK: 0.8, poolR: 1.9,
    aura: [lin('#7a8bff'), lite ? 0.04 : 0.06, [2.2, 0.35, 0.9], 0.25], auraK: (p) => sm((p - 0.3) / 0.6),
    rim: PAL.rimViolet, rimDusk: lin('#6ad0ff'), lineC: PAL.strata.clone().multiplyScalar(0.5),
    frame(t, p, still, o) {
      let main = 0;
      ST.forEach((s, n) => {
        const g = clamp(p * GK - s.gen, 0, 1), k = g * 10; if (n < 5) main += g;
        for (let i = 0; i < k; i++) {
          const a = s.pts[i], c = s.pts[i + 1], f = Math.min(1, k - i), x = a.x + (c.x - a.x) * f, z = a.z + (c.z - a.z) * f, y = Y + 0.08;
          o.line(a.x, y, a.z, x, y, z, s.col, 0.9); o.wide(a.x, y, a.z, x, y, z, s.col, 0.3);
          if (g < 1 && f < 1) o.glow(x, y, z, 0.16, s.col, 1.3);
        }
      });
      for (const [v, r, col, on] of dots) { const k = sm((p - on) / 0.05); if (k > 0.01) o.glow(v.x, v.y + 0.1, v.z, r * 4.5, col, (lite ? 0.3 : 1.05) * k); }
      o.glow(C[4].x, Y + 0.15, ZM, 1.1, amber, 1.5 * sm((p - 0.88) / 0.03) * (1 - 0.7 * sm((p - 0.93) / 0.07)));
      const bu = (p - 0.88) / 0.12;
      if (bu > 0 && bu < 1) for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 0.25 + bu * (0.5 + 0.4 * Math.sin(i * 1.7)); o.glow(C[4].x + Math.cos(a) * r, Y + 0.15 + 0.9 * bu - 1.4 * bu * bu, ZM + Math.sin(a) * r * 0.6, 0.06, i % 2 ? amber : pink, 1.3 * (1 - bu)); }
      const f = (still ? 0.3 : fract(t / 4)) * main, i = Math.min(4, Math.floor(f)), a = C[i], c = C[i + 1], u = f - i;
      if (main > 0.2) o.glow(a.x + (c.x - a.x) * u, Y + 0.12, ZM, 0.09, PAL.text, 1.2 * Math.sin(Math.PI * f / main), 0.8);
    } };
}
