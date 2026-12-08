// Conference (OBJECTS 3.13): the talk. Three curved steps cut into a disc face a screen on a tripod; the audience lights
// row by row (p 0.15..0.5), then the bars of the chart rise cell by cell (0.5..0.96). Clock: the bar tops breathe.
export const ID = 'screen', CARD = 'D5c';
export const PLACE = { at: { du: -5.3, dz: -1, h: 1.7 }, scale: 1.9, tilt: 0.04, bob: 0.04, sway: 0.06, win: { D5c: [1.1, { du: -6.2, dz: 1.8, h: 0.35 }] } };
export const BBOX = [[-1.85, -0.18, -1.85, 1.85, 0.4, 1.85], [-1.5, -0.6, -1.5, 1.5, -0.18, 1.5], [-1.4, 0.4, -1.2, 1.6, 1.79, -0.8]];
export function make({ THREE, Builder, M, BOX, island, extrude, slab, rodM, figure, lin, sm, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), V = (x, y, z) => new T.Vector3(x, y, z), A = PAL.amber, C = PAL.cyan, P = PAL.pink;
  island(b, { shape: 'disc', R: 1.85, depth: 0.5, seed: 13, topCol: lin('#2a2264') });
  const SZ = -0.75, A0 = -1.2, A1 = 1.2, stepC = lin('#221b58'), dark = lin('#1b1648');
  const sector = (r0, r1, n = 16) => { const p = []; for (let k = 0; k <= n; k++) { const a = A0 + (A1 - A0) * k / n; p.push([Math.sin(a) * r1, -Math.cos(a) * r1]); } for (let k = n; k >= 0; k--) { const a = A0 + (A1 - A0) * k / n; p.push([Math.sin(a) * r0, -Math.cos(a) * r0]); } return p; };
  const rows = [[0.72, 1.06, 0.1, 5], [1.06, 1.4, 0.2, 6], [1.4, 1.74, 0.3, 7]], seats = [];
  rows.forEach(([r0, r1, h, n], i) => {
    b.add(extrude(sector(r0, r1), h), M(0, h / 2, SZ, 1, 1, 1, -Math.PI / 2), stepC);
    for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * (1.75 / n), r = (r0 + r1) / 2; seats.push([Math.sin(a) * r, h, SZ + Math.cos(a) * r, 0.15 + 0.11 * i + 0.1 * k / n]); }
  });
  for (const [x, y, z, on] of seats) figure(e, x, y, z, 0.24, A.clone().multiplyScalar(0.22), { on }, A.clone().multiplyScalar(0.42));
  b.add(BOX, M(0, 0.04, SZ - 0.05, 1.5, 0.08, 0.55), stepC);
  b.add(BOX, M(-0.95, 0.3, SZ + 0.05, 0.16, 0.44, 0.12), dark);
  figure(e, -0.95, 0.08, SZ - 0.12, 0.34, A.clone().multiplyScalar(0.7), { on: 0.12 }, A);
  const sx = 0.1, sy = 1.1, sz = -1.0, W = 2.8, H = 1.25, rod = new T.CylinderGeometry(1, 1, 1, 6), hub = V(sx, 0.28, sz);
  b.add(slab(W + 0.16, H + 0.16, 0.08, 0.05), M(sx, sy, sz - 0.02), dark);
  b.add(rod, rodM(V(sx, sy - H / 2, sz - 0.04), hub, 0.035), dark);
  for (const [fx, fz] of [[-0.6, -0.7], [0.8, -0.7], [0.1, -1.45]]) b.add(rod, rodM(hub, V(fx, 0, fz), 0.025), dark);
  const pane = new T.PlaneGeometry(1, 1), Z = sz + 0.025;
  e.add(pane, M(sx, sy, Z, W, H, 1), lin('#121a52'), { on: 0.08 });
  const bars = [0.34, 0.52, 0.74, 0.98], BC = [C, lin('#4f9dff'), lin('#a07bff'), P], bw = 0.4, base = sy - H / 2 + 0.12, tops = [];
  bars.forEach((h, i) => {
    const n = Math.round(h / 0.115), x = sx - 0.84 + i * 0.56, c = BC[i].clone().multiplyScalar(0.85);
    for (let j = 0; j < n; j++) e.add(pane, M(x, base + 0.058 + j * 0.115, Z + 0.005, bw, 0.09, 1), c, { on: 0.5 + 0.115 * (i + (j + 1) / n) - 0.005 });
    tops.push([x, base + n * 0.115, 0.5 + 0.115 * (i + 1), c]);
  });
  const tr = tops.map(([x, y]) => [x, y + 0.09, Z + 0.012]);
  b.add(BOX, M(0, 0.38, 1.12, 0.22, 0.14, 0.22), dark);
  const L = [], ln = (a, c2, col, al, on) => L.push([...a, ...c2, col, al, on]), xl = sx - W / 2, xr = sx + W / 2, yb = sy - H / 2, yt = sy + H / 2;
  ln([xl, yb, Z], [xr, yb, Z], C, 0.45, 0.1); ln([xl, yt, Z], [xr, yt, Z], C, 0.45, 0.1); ln([xl, yb, Z], [xl, yt, Z], C, 0.45, 0.1); ln([xr, yb, Z], [xr, yt, Z], C, 0.45, 0.1);
  ln([sx - 1.2, base, Z + 0.01], [sx + 1.2, base, Z + 0.01], PAL.text, 0.4, 0.45); ln([sx - 1.2, base, Z + 0.01], [sx - 1.2, yt - 0.1, Z + 0.01], PAL.text, 0.3, 0.45);
  for (const [x, y] of [[xl, yb], [xr, yb], [xl, yt], [xr, yt]]) ln([0, 0.42, 1.02], [x, y, Z + 0.01], C, 0.2, 0.1);
  return { b, e, lines: L, light: A, lightK: (p) => 0.35 + 0.65 * sm(p / 0.7), poolR: 2.3, gap: 0.12, emisK: lite ? 1.1 : 1.9, rimK: 0.4,
    rim: PAL.rimViolet, rimDusk: lin('#5b7cff'), lineC: PAL.strata.clone().multiplyScalar(0.5), warm: A.clone().multiplyScalar(0.08), warmF: 3,
    frame(t, p, still, o) {
      o.glow(0, 0.42, 1.02, 0.1, C, 1.2 * sm((p - 0.06) / 0.08), 1.0);
      o.glow(-0.95, 0.42, SZ - 0.12, 0.18, A, 0.8 * sm((p - 0.1) / 0.1), 1.0);
      o.glow(sx, sy, sz - 0.12, 1.0, lin('#3d6bff'), 0.18 * sm((p - 0.05) / 0.3), 0.9);
      for (let k = 1; k < 4; k++) { const f = sm((p - 0.9 - 0.02 * k) / 0.03); if (f > 0.01) { const a = tr[k - 1], c = tr[k]; o.line(a[0], a[1], a[2], a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2], A, 0.9); } }
      for (const [x, y, z, on] of seats) { const k = sm((p - on) / 0.05); if (k > 0.01) o.glow(x, y + 0.17, z, 0.09, A, 0.35 * k, 1.0); }
      const bk = 0.07 * sm((p - 0.06) / 0.1);
      for (const [x, y] of [[sx - 1.0, sy - 0.3], [sx + 1.0, sy - 0.3]]) o.wide(0, 0.42, 1.02, x, y, Z + 0.02, C, bk);
      const f = sm((p - 0.96) / 0.04), q = tr[3]; if (f > 0.01) o.glow(q[0], q[1], q[2] + 0.02, 0.12, A, 1.2 * f, 1.0);
      tops.forEach(([x, y, on, c], i) => { const k = sm((p - on) / 0.06); if (k > 0.01) o.glow(x, y + 0.02, Z + 0.03, 0.16, c, k * (still ? 0.8 : 0.65 + 0.3 * Math.sin(t * 1.4 + i * 1.3)), 1.0); });
    } };
}
