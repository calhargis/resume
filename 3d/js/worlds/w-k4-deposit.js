// Kingsley deposit (OBJECTS 3.8): check, coin, vault opens, locks (.4), opens (.6), coin home, porch cyan.
export const ID = 'k4', CARD = 'K4';
export const PLACE = { at: { du: -3, dz: -1.8, h: 3.6 }, scale: .92, tilt: .14, bob: .05, sway: .05, win: { K4: [1.05, { du: -.5, dz: .8, h: .3 }] } };
export const BBOX = [[-2.4, -1, -1, 2.4, .3, 1], [-2.3, 0, -.55, -1.2, .95, .5], [1.15, 0, -.65, 2.3, 1.35, .6]];
export function make({ THREE, Builder, M, BOX, island, extrude, lathe, house, lin, sm, fract, PAL }, { lite }) {
  const b = new Builder(), e = new Builder(false), mb = new Builder(), T = THREE, PI = Math.PI, C = Math.cos, S = Math.sin, { amber, cyan, violet, muted } = PAL;
  const A = (k) => amber.clone().multiplyScalar(k), MM = (a, c) => new T.Matrix4().multiplyMatrices(a, c), V = (x, y, z, m) => new T.Vector3(x, y, z).applyMatrix4(m);
  island(b, { shape: 'ridge', R: 2.35, depth: .85, seed: 6, top: (r) => .05 * (1 - (r / 2.35) ** 2), topCol: lin('#463a96'), topLine: .4 });
  const roof = lin('#2e2470'), rock = lin('#3a2b7a'), pane = new T.PlaneGeometry(1, 1), Mh = M(-1.72, 0, -.08, 1, 1, 1, 0, .3), H = (x, y, z, sx, sy, sz = 1) => MM(Mh, M(x, y, z, sx, sy, sz));
  house(b, -1.72, -.08, .86, .6, .6, .3, lin('#4a3d90'), roof);
  b.add(BOX, H(.12, .03, .37, .34, .05, .18), roof);
  e.add(pane, H(.12, .2, .302, .15, .28), A(.75), { on: .08 });
  for (const x of [-.22, .34]) e.add(pane, H(x, .36, .302, .12, .11), A(.8), { on: .1 });
  const porch = V(.12, .44, .36, Mh), step = V(.12, .07, .38, Mh);
  const Mf = M(1.72, .02, -.12, 1, 1, 1, 0, -.62), F = (x, y, z) => V(x, y, z, Mf);
  const RK = extrude([[-.75, 0], [.8, 0], [.76, .5], [.55, .92], [.22, 1.24], [-.25, 1.17], [-.6, .86], [-.78, .4]], .6);
  b.add(RK, MM(Mf, M(0, 0, .03)), rock, { line: 1 }); b.add(RK, MM(Mf, M(.25, 0, -.35, .85, .8, 1)), rock, { line: 1 });
  b.add(new T.TorusGeometry(.47, .05, 8, 40), MM(Mf, M(0, .56, .34)), lin('#2a2068'));
  const SL = { gen: -30, on: .1 }, O2 = { on: .2 }, Au = (k) => lin('#ffb02e').multiplyScalar(k), D = MM(Mf, M(0, .56, .36)), DM = (x, y, z, sx, sy, sz, rz = 0) => MM(D, M(x, y, z, sx, sy, sz, 0, 0, rz));
  b.add(lathe([[0, 0], [.42, 0], [.42, .1], [0, .12]], 32), MM(D, M(0, 0, 0, 1, 1, 1, PI / 2)), lin('#5a4caa'));
  e.add(new T.TorusGeometry(.4, .018, 6, 40), DM(0, 0, .1, 1, 1, 1), A(.7), O2);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + .3, c = C(a), d = S(a); b.add(BOX, DM(.13 * c, .13 * d, .15, .2, .035, .035, a), lin('#9a8ae0')); e.add(BOX, DM(.24 * c, .24 * d, .15, .05, .05, .05), A(.6), O2); }
  e.add(BOX, DM(0, 0, .15, .08, .08, .06), cyan, O2);
  const bolts = []; for (let i = 0; i < 12; i++) { const c = .31 * C(i * PI / 6), d = .31 * S(i * PI / 6); b.add(BOX, DM(c, d, .125, .035, .035, .03), lin('#8a7ad8')); bolts.push(V(c, d, .15, D)); }
  const G = new T.CylinderGeometry(1, 1, .18, 32), tor = (r, w) => new T.TorusGeometry(r, w, 6, 36);
  mb.add(G, M(0, 0, 0, 1, 1, 1, PI / 2), Au(.32), SL); mb.add(tor(.94, .07), null, A(.85), SL); mb.add(tor(.62, .035), M(0, 0, .1), Au(.7), SL);
  for (let a = 0; a < 6; a += PI / 4) mb.add(BOX, M(.78 * C(a), .78 * S(a), .1, .16, .05, .03, 0, 0, a), A(.8), SL);
  const la = lite ? .55 : 1, lines = [], LZ = .36, X0 = -.78, X1 = 1.22, RC = .55;
  for (const z of [LZ - .13, LZ + .13]) lines.push([-1.25, .06, z, X1, .06, z, violet, .5, .12]);
  e.add(pane, M(0, .052, LZ, 2.45, .2, 1, -PI / 2), lin('#4d3898'), { on: .14 });
  for (let i = 0; i < 7; i++) e.add(pane, M(-1 + .33 * i, .055, LZ, .12, .025, 1, -PI / 2), A(.4), { on: .14 + .02 * i });
  const ring = []; for (let i = 0; i <= 40; i++) { const a = i / 20 * PI; ring.push(F(-.56 * S(a), .56 + .56 * C(a), .37)); }
  const door = F(0, .56, .5), mv = new T.Matrix4();
  const at = (p) => {
    const back = p > .5, x = back ? X1 - (X1 - X0) * sm((p - .62) / .24) : X0 + (X1 - X0) * sm((p - .19) / .19);
    const g = back ? sm((p - .56) / .05) : sm((p - .12) / .07) * (1 - sm((p - .4) / .05)), m = back ? 1 - sm((p - .56) / .07) : sm((p - .36) / .06);
    return [x + (door.x - x) * m, .07 + RC * g + (door.y - .07 - RC) * m, LZ + .05 + (door.z - LZ - .05) * m, g || .001, -x / RC];
  };
  return { b, e, mb, lines, light: amber, lightK: (p) => .4 + .6 * sm((p - .15) / .7), poolR: 2.4, gap: .24, emisK: lite ? .9 : 2.8, selfK: lite ? 2 : 3,
    warm: A(.2), warmF: 3, rim: PAL.rimViolet, rimDusk: PAL.rimBlue, lineC: PAL.strata.clone().multiplyScalar(.5),
    moverAt(t, p) { const [x, y, z, g, r] = at(p); return mv.copy(M(x, y, z, RC * g, RC * g, RC * g, 0, 0, r)); },
    frame(t, p, still, o) {
      const s = 1 - sm((p - .13) / .08), w = .16, h = .1 * s;
      if (s > .01) for (const d of [-h, h, 0]) o.line(step.x - w, step.y, step.z + d, step.x + w, step.y, step.z + d, muted, d ? .8 : .5 * s);
      const [x, y, z, g] = at(p), pc = amber.clone().lerp(cyan, sm((p - .9) / .08)), q = p > .5;
      if (g > .01) o.glow(x, y, z + .1, RC * g * 1.3, q ? cyan : amber, (lite ? .2 : .45) * g, 1);
      for (const d of [-.04, .04]) o[q ? 'wide' : 'line'](q ? x : X0, .07, LZ + d, q ? X1 : x, .07, LZ + d, q ? cyan : amber, la * (q ? sm((p - .58) / .05) : 1 - sm((p - .4) / .06)) * sm((p - .18) / .04));
      o.glow(porch.x, porch.y, porch.z, .4, pc, (lite ? .8 : 1.8) * sm((p - .06) / .06), 1);
      const lk = sm((p - .43) / .04) - sm((p - .5) / .03) + sm((p - .88) / .05);
      if (lk > .01) for (const v of bolts) o.glow(v.x, v.y, v.z, .05, cyan, 1.1 * lk, .8);
      const f = sm((p - .45) / .1);
      o.glow(door.x, door.y, door.z - .3, .9, amber, (lite ? .12 : .22) * f, 1);
      for (let i = 0; i < 40 * f; i++) { const a = ring[i], c = ring[i + 1]; o.line(a.x, a.y, a.z, c.x, c.y, c.z, amber, .95 * la); o.line(a.x, a.y + .04, a.z, c.x, c.y + .04, c.z, amber, .5 * la); }
      if (f > .01 && f < 1) { const r = ring[Math.floor(40 * f)]; o.glow(r.x, r.y, r.z, .08, amber, 1.2); }
      const od = sm((p - .33) / .05) - sm((p - .43) / .05) + sm((p - .52) / .05) - sm((p - .63) / .05); let Q;
      if (od > 0) for (let i = 0; i < 25; i++) { const a = i * PI / 12, d = .42 + .42 * C(a), P = V(d * C(.8 * od) - .42, .42 * S(a), .14 + d * S(.8 * od), D); if (Q) o.wide(Q.x, Q.y, Q.z, P.x, P.y, P.z, q ? cyan : amber, od); Q = P; }
      if (still || p < .92) return;
      for (let i = 0; i < 4; i++) { const u = fract(t / 7 + i / 4), d = i % 2 ? u : 1 - u;
        o.glow(X0 + .15 + (X1 - X0 - .3) * d, .12, LZ + (i % 2 ? .07 : -.07), .05, i % 2 ? cyan : amber, sm((p - .92) / .06) * S(PI * u), .8); }
    } };
}
