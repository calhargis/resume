// Kingsley backend (OBJECTS 3.7, FIXES-W5 3): an API gateway over three relational tables. Requests reach the gateway
// (p 0.25), are routed down and light the row each lands on (p 0.55), then the key columns join the tables (p 1).
export const ID = 'k3', CARD = 'K3';
export const PLACE = { at: { du: 3.3, dz: -4.4, h: 1.8 }, scale: 1.15, tilt: -0.1, bob: 0.05, sway: 0.05, win: { K3: [1.1, { du: 1.2, dz: 3.05, h: 0.4 }] } };
export const BBOX = [[-1.85, -0.3, -1.85, 1.85, 0.25, 1.85], [-1.55, -0.8, -1.55, 1.55, -0.3, 1.55], [-1.72, 0, -1.0, 1.72, 1.65, 0.95], [-1.25, 1.55, -1.05, 1.25, 2.48, 0.6]];
export function make({ THREE, Builder, M, BOX, island, lin, sm, fract, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), pane = new T.PlaneGeometry(1, 1), { cyan, amber } = PAL, VIO = lin('#b77bff');
  const lines = [], L = (a, c, col, al, on) => lines.push([...a, ...c, col, al, on]), C = (c, k) => c.clone().multiplyScalar(k);
  const tp = island(b, { shape: 'mound', H: 0.22, R: 1.75, depth: 0.7, seed: 6, topCol: lin('#1a1440'), topLine: 1 });
  const mix = (a, c, f) => a.map((x, i) => x + (c[i] - x) * f), go = (t, r, f) => (f < 0.5 ? mix(HUB, t.top, 2 * f) : mix(t.top, t.K[r], 2 * f - 1)), G = (o, q, s, c, k) => o.glow(q[0], q[1], q[2], s, c, k * (lite ? 0.6 : 1));
  const HUB = [0, 1.88, 0.1], FR = [0.16, 0.34, 0.26, 0.24], v = new T.Vector3();
  const ORD = [2, 4, 1, 3], SR = [], tabs = [[-1.1, 0.45, 0.4, 1.0, 1.0], [0, -0.55, 0, 1.3, 1.4], [1.1, 0.45, -0.4, 1.0, 1.0]].map(([x, z, ry, w, h], k) => {
    const m = M(x, tp(Math.hypot(x, z)) - 0.03 + h / 2, z, 1, 1, 1, -0.12, ry), A = (mm) => m.clone().multiply(mm), rh = h / 5.4, row = (r) => h / 2 - rh * (r + 0.6);
    const P = (px, r) => v.set(px, row(r), 0.03).applyMatrix4(m).toArray(), kx = -w / 2 + 0.03 + FR[0] * (w - 0.06) / 2;
    b.add(BOX, A(M(0, 0, -0.16, w + 0.12, h + 0.1, 0.32)), lin('#3a2f86'));
    e.add(pane, A(M(0, row(0), 0.005, w - 0.06, rh * 0.8, 1)), C(VIO, lite ? 0.85 : 0.75), { on: 0.15 });
    for (let r = 1; r < 5; r++) {
      let cx = -w / 2 + 0.03; const s = 0.3 + 0.045 * (3 * ORD.indexOf(r) + k);
      SR.push([s, k, r]);
      FR.forEach((f, c) => { const cw = f * (w - 0.06); e.add(pane, A(M(cx + cw / 2, row(r), 0.005, cw - 0.03, rh * 0.72, 1)), c ? C(cyan, 0.6) : C(amber, lite ? 0.8 : 0.7), { on: s }); cx += cw; });
    }
    const N = [0, 1, 2, 3, 4];
    return { top: P(0, -0.4), L1: P(-w / 2, 1), R1: P(w / 2, 1), K: N.map((r) => P(kx, r)), Mid: N.map((r) => P(0, r)) };
  });
  b.add(new T.CylinderGeometry(0.3, 0.24, 0.16, 6), M(...HUB), lin('#2c236e'));
  e.add(new T.TorusGeometry(0.5, 0.04, 6, 36), M(...HUB, 1, 1, 1, -1.15), cyan, { on: 0.14 });
  const IN = [[-1.7, 2.42, 0.45], [-1.35, 2.45, -0.15], [-1.6, 2.3, -0.7], [-1.8, 2.15, 0.1]], RIM = [[-0.48, 1.96, 0.27], [-0.3, 1.9, -0.25], [0, 1.8, -0.28], [-0.5, 1.88, 0]];
  const la = lite ? 0.45 : 1;
  IN.forEach((a, i) => L(a, RIM[i], cyan, 0.85 * la, 0.12 + 0.03 * i));
  tabs.forEach((t) => L(HUB, t.top, cyan, 0.8 * la, 0.26));
  SR.forEach(([s, k, r]) => L(tabs[k].top, tabs[k].K[r], cyan, 0.7 * la, s));
  const REL = [[tabs[0].top, tabs[1].L1], [tabs[1].R1, tabs[2].top]], ARC = REL.map(([a, c]) => [0, 1, 2, 3, 4, 5, 6].map((i) => { const q = mix(a, c, i / 6); q[1] += 0.22 * Math.sin(Math.PI * i / 6); return q; }));
  ARC.forEach((q, j) => q.slice(1).forEach((c, i) => L(q[i], c, amber, 0.9, 0.86 + 0.02 * j)));
  return { b, e, lines, light: cyan, lightK: (p) => 0.25 + 0.75 * sm((p - 0.2) / 0.6), poolR: 1.8, emisK: lite ? 0.85 : 1.8, gap: 0.055,
    warm: C(cyan, 0.12), warmF: 3, rim: PAL.rimViolet, rimDusk: lin('#5aa8ff'), lineC: C(PAL.strata, 0.5),
    frame(t, p, still, o) {
      G(o, HUB, 0.4, cyan, (lite ? 0.6 : 1.1) * sm((p - 0.14) / 0.1));
      tabs.forEach((t) => { const k = sm((p - 0.26) / 0.1); if (k > 0.01) o.wide(...HUB, ...t.top, cyan, 0.4 * k * la); });
      IN.forEach((a, i) => { const f = (p - 0.12 - 0.04 * i) / 0.12; if (f > 0 && f < 1) G(o, mix(a, RIM[i], f), 0.2, cyan, 1.3); });
      SR.forEach(([s, k, r]) => {
        const f = (p - s + 0.06) / 0.06;
        if (f > 0 && f < 1) G(o, go(tabs[k], r, f), 0.2, cyan, 1.4);
        else if (f >= 1 && f < 2.2) G(o, tabs[k].Mid[r], 0.3, cyan, 0.9 * (2.2 - f) / 1.2);
      });
      const kk = sm((p - 0.86) / 0.1);
      if (kk > 0.01) ARC.forEach((q) => { G(o, q[0], 0.12, amber, kk); G(o, q[6], 0.12, amber, kk); q.slice(1).forEach((c, i) => o.wide(...q[i], ...c, amber, 0.6 * kk)); });
      if (still || p < 0.92) return;
      const u = fract(t / 3), n = Math.floor(t / 3) % 3, k = sm((p - 0.92) / 0.06), tn = tabs[n], r = ORD[n];
      if (u < 0.25) G(o, mix(IN[n], RIM[n], u / 0.25), 0.15, cyan, k);
      else if (u < 0.55) G(o, go(tn, r, (u - 0.25) / 0.3), 0.15, cyan, k);
      else if (u < 0.85) G(o, go(tn, r, (0.85 - u) / 0.3), 0.15, amber, k);
    } };
}
