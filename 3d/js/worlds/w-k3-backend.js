// Kingsley backend (FIXES-W7 CB): three server racks on a raised floor. Each rack holds a table: a header, then thin unit
// plates, each a row with an amber key, one cyan strip and a status light. Requests come down to the ports of the middle rack (p 0.2), rows are written (p 0.3 to 0.8), then
// amber traces on the floor join the racks by their keys (p 0.9).
export const ID = 'k3', CARD = 'K3';
export const PLACE = { at: { du: 4.5, dz: 0, h: 2.1 }, scale: 1.18, tilt: -0.1, bob: 0.05, sway: 0.05, win: { K3: [1.2, { du: 0.6, dz: -1.1, h: -0.15 }] } };
export const BBOX = [[-1.72, -0.27, -1.72, 1.72, 0.06, 1.72], [-1.75, -0.9, -1.75, 1.75, -0.12, 1.75], [-1.75, 0, -0.72, 1.75, 1.64, 0.8], [-1.2, 1.4, -0.72, 1.2, 2.2, 0.38]];
export function make({ THREE, Builder, M, BOX, island, tube, lin, sm, fract, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), pane = new T.PlaneGeometry(1, 1), { cyan, amber } = PAL, VIO = lin('#b77bff'), v = new T.Vector3();
  const lines = [], L = (a, c, col, al, on) => lines.push([...a, ...c, col, al, on]), C = (c, k) => c.clone().multiplyScalar(k), la = lite ? 0.45 : 1, lb = 1, KS = lite ? 0.11 : 0.085;
  const mix = (a, c, f) => a.map((x, i) => x + (c[i] - x) * f), G = (o, q, s, c, k) => o.glow(q[0], q[1], q[2], s, c, k * (lite ? 0.6 : 1)), H = (n) => fract(Math.sin(n * 12.9898) * 43758.5);
  island(b, { shape: 'square', R: 1.8, depth: 0.8, seed: 6, topCol: lin('#0e0a30'), topLine: 1, top: (r, a) => 0.027 - 0.2 * sm(((Math.cos(a) ** 4 + Math.sin(a) ** 4) ** 0.25 * r / 1.66 - 0.7) / 0.3) });
  const W = 0.92, D = 0.8, ZF = D / 2 + 0.03, SR = [], PORT = [], fade = new T.PlaneGeometry(1, 1, 1, 3);
  for (let i = -2; i <= 2; i++) { L([i * 0.55, 0.04, -1.1], [i * 0.55, 0.04, 1.1], VIO, 0.22, 0); L([-1.1, 0.04, i * 0.55], [1.1, 0.04, i * 0.55], VIO, 0.22, 0); }
  const racks = [[-1.14, 0.2, 0.42, 1.4], [0, -0.3, 0, 1.62], [1.14, 0.2, -0.42, 1.4]].map(([x, z, ry, h], k) => {
    const m = M(x, h / 2, z, 1, 1, 1, 0, ry), A = (px, py, pz, sx, sy, sz = 1, rx = 0) => m.clone().multiply(M(px, py, pz, sx, sy, sz, rx)), P = (px, py, pz = ZF) => v.set(px, py, pz).applyMatrix4(m).toArray();
    b.add(BOX, A(0, -0.1, 0, W, h + 0.2, D), lin('#221a62'), { line: 0.6 });
    [-1, 1].forEach((i) => b.add(BOX, A(i * (W / 2 - 0.025), 0, D / 2 + 0.02, 0.05, h, 0.05), lin('#5a4cc0')));
    e.add(fade, A(0, -h / 2 + 0.03, D / 2 + 0.22, W, 0.44, 1, -Math.PI / 2), (px, py, pz, c) => c.copy(cyan).multiplyScalar(0.03 + 0.2 * (py + 0.5) ** 2), { on: 0.3 + 0.2 * k });
    const n = Math.floor((h - 0.2) / 0.17), y0 = h / 2 - 0.13, xk = -W / 2 + 0.13, LL = W - 0.44;
    for (let r = 0; r <= n; r++) {
      const y = y0 - 0.17 * r, s = 0.3 + 0.5 * (r - 1 + ((k * 2) % 3) / 3) / n;
      b.add(BOX, A(0, y, D / 2 + 0.005, W - 0.1, 0.13, 0.03), lin('#120d38'));
      if (!r && k === 1) for (let i = 0; i < 5; i++) { e.add(pane, A(-0.24 + 0.12 * i, y, ZF, 0.07, 0.07), cyan, { on: 0.14 + 0.03 * i }); PORT.push(P(-0.24 + 0.12 * i, y)); }
      else if (!r) e.add(pane, A(0, y, ZF, W - 0.2, 0.07), C(VIO, 0.8), { on: 0.15 });
      else {
        e.add(pane, A(xk, y, ZF, KS, KS), amber, { on: s });
        e.add(pane, A(xk + 0.1 + LL / 2, y, ZF, LL, 0.05), C(cyan, 0.62), { on: s });
        e.add(pane, A(W / 2 - 0.13, y, ZF, 0.05, 0.05), cyan, { on: s, seed: 0.88 + 0.01 * ((r * 5 + k * 3) % 12) });
        SR.push([s, P(0, y)]);
      }
    }
    e.add(pane, A(xk, y0 - 0.085 * (n + 1), ZF - 0.002, 0.03, 0.17 * (n - 1)), C(amber, 0.3), { on: 0.86 });   // the key column
    return { top: (dz) => P(0, h / 2 + 0.02, dz), key: P(xk, -h / 2 + 0.05, ZF + 0.02) };
  });
  const CB = [0, 2].map((k) => [-0.2, 0.2].map((dz, j) => {
    const a = racks[1].top(dz), c = racks[k].top(dz), q = mix(a, c, 0.5); q[1] += 0.4 + 0.1 * j;
    const cv = new T.CatmullRomCurve3([a, q, c].map((x) => new T.Vector3(...x))).getPoints(8);
    b.add(tube(cv, 0.045, 0.045, 12, 5), null, lin('#5a4cc0'));
    return cv.map((x) => [x.x, x.y + 0.07, x.z]);
  })[1]);
  CB.forEach((q) => q.slice(1).forEach((c, i) => L(q[i], c, cyan, 0.6 * la, 0.26)));
  const at = (q, f) => { const x = f * (q.length - 1), i = Math.min(q.length - 2, Math.floor(x)); return mix(q[i], q[i + 1], x - i); };
  const IN = [[-1.9, 2.4, 0.2], [-1.6, 2.55, -0.4], [-2.1, 2.2, -0.3], [-1.3, 2.6, 0.1]];
  IN.forEach((a, i) => L(a, PORT[i], cyan, 0.85 * la, 0.12 + 0.03 * i));
  const REL = [[0, 1, 1.15], [1, 2, 1.4]].map(([i, j, z]) => { const a = racks[i].key, c = racks[j].key; return [a, [a[0], 0.05, z], [c[0], 0.05, z], c]; });
  REL.forEach((q, j) => { q.slice(1).forEach((c, i) => L(q[i], c, amber, 0.9 * lb, 0.86 + 0.02 * j)); [-0.13, 0.13].forEach((d) => L(q[2], [q[3][0] + d, 0.05, q[3][2]], amber, 0.9 * lb, 0.9)); });
  return { b, e, lines, light: cyan, lightK: (p) => 0.25 + 0.75 * sm((p - 0.2) / 0.6), poolR: 1.8, emisK: lite ? 0.9 : 1.9, gap: 0.055,
    warm: C(amber, 0.1), warmF: 2.5, rimK: 0.4, rim: PAL.rimViolet, rimDusk: lin('#5aa8ff'), lineC: C(PAL.strata, 0.5),
    frame(t, p, still, o) {
      G(o, PORT[2], 0.35, cyan, (lite ? 0.5 : 0.9) * sm((p - 0.14) / 0.1));
      IN.forEach((a, i) => { const f = (p - 0.12 - 0.03 * i) / 0.12; if (f > 0 && f < 1) G(o, mix(a, PORT[i], f), 0.2, cyan, 1.3); if (f >= 1) o.wide(...a, ...PORT[i], cyan, 0.22 * la); });
      SR.forEach(([s, q]) => { const f = (p - s) / 0.07; if (f > 0 && f < 1) G(o, q, 0.3, cyan, 0.9 * (1 - f)); });
      const kk = sm((p - 0.86) / 0.1);
      if (kk > 0.01) REL.forEach((q) => { G(o, q[0], KS * 1.8, amber, kk); G(o, q[3], KS * 1.8, amber, kk); q.slice(1).forEach((c, i) => o.wide(...q[i], ...c, amber, (lite ? 0.3 : 0.6) * kk)); });
      if (still || p < 0.92) return;
      const u = fract(t / 3.6), n = Math.floor(t / 3.6) % 4, k = sm((p - 0.92) / 0.06), j = n % 2;
      if (u < 0.25) G(o, mix(IN[n], PORT[n], u / 0.25), 0.15, cyan, k);
      else if (u < 0.5) G(o, at(CB[j], u * 4 - 1), 0.15, cyan, k);
      else if (u < 0.65) G(o, SR[j ? 11 + n : n + 1][1], 0.25, cyan, 0.7 * k);
      else if (u < 0.95) G(o, at(REL[j], Math.abs(j - (u - 0.65) / 0.3)), 0.15, amber, k);
    } };
}
