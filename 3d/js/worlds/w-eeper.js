// eeper (OBJECTS 3.14): night to dawn. The island is a crescent moon on its back, a cradle; a soft moon orb glows
// behind a small cabin that sleeps in the curve, and a camera on a post watches the lit window. p: three small sleep lights rise, fewer as
// dawn comes; the rim turns from night cyan to dawn amber, the stars and the moonlight fade; at p 1 the sleeper wakes:
// the door lights and the camera signals. Clock: a sleep light every 3 s while asleep; at the key the camera's signal breathes.
export const ID = 'eeper', CARD = 'D7a';
export const PLACE = { at: { du: 3.5, dz: -13, h: 0.52 }, scale: 1.66, tilt: 0.1, bob: 0.05, sway: 0.06, win: { D6: [0.98, { du: -0.3, dz: 8.5, h: 0.1 }] } };
export const BBOX = [[-2.15, 0.9, -0.75, 2.15, 1.7, 0.75], [-1.75, 0.4, -0.75, 1.75, 0.9, 0.75], [-1.2, 0, -0.75, 1.2, 0.4, 0.75], [-2.15, 1.7, -0.75, -0.9, 3.25, 0.75], [0.9, 1.7, -0.75, 2.15, 3.25, 0.75], [-0.9, 1.7, -0.6, 0.9, 3.25, 0.6]];
export function make({ THREE, Builder, M, BOX, extrude, rodM, lin, sm, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), V = (x, y, z) => new T.Vector3(x, y, z), A = PAL.amber, C = PAL.cyan;
  const R = 2.05, r = 1.8, cy = 0.9, Y0 = 2.15, pts = [], n = 40;
  const hy = (R * R - r * r + cy * cy) / (2 * cy), hx = Math.sqrt(R * R - hy * hy);
  const a0 = Math.atan2(hy, hx), a1 = Math.PI - a0, b0 = Math.atan2(hy - cy, hx), b1 = Math.PI - b0;
  for (let k = 0; k <= n; k++) { const a = a1 + (2 * Math.PI - (a1 - a0)) * k / n; pts.push([Math.cos(a) * R, Math.sin(a) * R + Y0]); }
  for (let k = n; k >= 0; k--) { const a = b1 + (2 * Math.PI - (b1 - b0)) * k / n; pts.push([Math.cos(a) * r, Math.sin(a) * r + cy + Y0]); }
  const deep = lin('#231a66'), hi = lin('#a595ff').multiplyScalar(1.5);
  b.add(extrude(pts.reverse(), 1.3, 0.1), null, (x, y, z, c) => c.copy(deep).lerp(hi, sm((y - 0.3) / 2.9)), { line: 1 });
  const F = cy + Y0 - r, wall = lin('#2a2160'), roof = lin('#1c1648'), w = 0.78, h = 0.5;
  b.add(BOX, M(0.05, F + 0.03, 0, 1.25, 0.1, 0.85), lin('#2c2468'));
  b.add(BOX, M(0.05, F + h / 2, 0, w, h, 0.6), wall);
  b.add(extrude([[-w / 2 - 0.02, 0], [w / 2 + 0.02, 0], [0, w * 0.45]], 0.64), M(0.05, F + h, 0), roof);
  b.add(BOX, M(-0.18, F + 0.72, -0.1, 0.08, 0.26, 0.08), roof);
  const pane = new T.PlaneGeometry(1, 1), WX = -0.1, WY = F + 0.27;
  e.add(pane, M(WX, WY, 0.305, 0.2, 0.18, 1), A.clone().multiplyScalar(0.9));
  e.add(pane, M(0.2, F + 0.17, 0.305, 0.14, 0.3, 1), A.clone().multiplyScalar(0.8), { on: 0.93 });
  const post = new T.CylinderGeometry(1, 1, 1, 6), cam = V(0.98, F + 0.66, 0.35);
  b.add(post, rodM(V(0.98, F, 0.3), cam, 0.025), roof);
  b.add(BOX, M(cam.x, cam.y, cam.z, 0.3, 0.17, 0.18, 0, 0, 0.25), roof);
  const LX = cam.x - 0.17, LY = cam.y - 0.04, LZ = cam.z + 0.1;
  const stars = [[-2.5, 2.7], [-2.35, 3.6], [2.5, 3.2], [2.65, 2.3], [-1.2, 3.9], [1.3, 3.85]].map(([x, y], i) => [x, y, -0.2 - 0.06 * i]);
  const night = C.clone(), dawn = A.clone(), lt = new T.Color(), sc = new T.Color(), red = lin('#ff7a5c'), zc = PAL.text.clone().lerp(C, 0.4), rim = [], rimN = 24;
  for (let k = 0; k <= rimN; k++) { const a = a1 + (2 * Math.PI - (a1 - a0)) * k / rimN; rim.push([Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1) + Y0, 0.8]); }
  return { b, e, light: lt, lightK: (p) => 0.55 + 0.45 * sm(p), poolR: 1.9, gap: 0.3, rimK: 0.8, emisK: lite ? 0.95 : 1.9,
    rim: lin('#3fb0ff'), rimDusk: lin('#ffae5c'), lineC: lin('#9a8cf0').multiplyScalar(0.7), warm: A.clone().multiplyScalar(0.09), warmF: 0.7,
    aura: [lin('#96a8ff'), lite ? 0.1 : 0.25, [1.3, 1.3, 0.22], 1.93], auraK: (p) => 1 - 0.5 * sm((p - 0.3) / 0.6),
    frame(t, p, still, o) {
      const d = sm((p - 0.3) / 0.65), wake = sm((p - 0.88) / 0.1);
      lt.copy(night).lerp(dawn, d);
      for (let k = 0; k < rimN; k++) { const f = Math.abs(k / rimN - 0.5) * 2, a = rim[k], c = rim[k + 1], col = sc.copy(night).lerp(dawn, sm((d * 1.4 - (1 - f) * 0.4))); o.line(a[0], a[1], a[2], c[0], c[1], c[2], col, 0.35 + 0.4 * d); if (d > 0.02) o.wide(a[0], a[1], a[2], c[0], c[1], c[2], dawn, 0.2 * d * f); }
      for (const s of [-1, 1]) o.glow(s * (hx + 0.04), hy + Y0 + 0.1, 0.8, 0.2, A, (lite ? 0.45 : 1.1) * d, 1.0);
      stars.forEach(([x, y, z], i) => { const k = 1 - sm((p - 0.35 - 0.08 * i) / 0.25); if (k > 0.01) o.glow(x, y, z, 0.07, PAL.text, (still ? 0.8 : 0.65 + 0.25 * Math.sin(t * 0.9 + i * 2.1)) * k, 1.0); });
      o.glow(WX, WY, 0.36, 0.35, A, (lite ? 0.6 : 1) * (0.6 + 0.5 * wake), 1.0);
      for (const s of [-0.09, 0.09]) o.line(LX, LY, LZ, WX + 0.1, WY + s, 0.32, C, 0.3 * (1 - wake));   // the camera's view of the window
      o.glow(LX, LY, LZ, 0.09, wake > 0.5 ? red : C, still ? 1.1 : 0.8 + 0.4 * Math.max(0, Math.sin(t * 2.1)), 1.0);
      for (let k = 0; k < 2 && wake > 0.02; k++) {                                // the wake signal: two arcs over the camera
        const rr = 0.2 + 0.16 * k + (still ? 0 : 0.04 * Math.sin(t * 2.1 - k)), q = (j) => [cam.x + 0.05 + Math.cos(0.5 + j * 0.37) * rr, cam.y + 0.08 + Math.sin(0.5 + j * 0.37) * rr];
        for (let j = 0; j < 5; j++) { const u = q(j), v = q(j + 1); o.line(u[0], u[1], LZ, v[0], v[1], LZ, red, 0.85 * wake); }
      }
      const nz = 3 - Math.round(2.4 * sm((p - 0.2) / 0.65));
      for (let k = 0; k < 3; k++) {
        const f = still ? (k + 0.5) / 3 : ((t / 3 + k / 3) % 1 + 1) % 1, on = k < nz ? 1 - wake : 0;
        if (on < 0.02) continue;
        o.glow(-0.1 + 0.35 * f + 0.1 * Math.sin(f * 6), F + 0.55 + 1.35 * f, 0.4, 0.1 + 0.12 * f, zc, on * Math.sin(Math.PI * Math.min(1, f * 1.15)) * (lite ? 0.6 : 1), 1.0);
      }
    } };
}
