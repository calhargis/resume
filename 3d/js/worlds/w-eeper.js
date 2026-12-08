// eeper (OBJECTS 3.14): night to dawn. The island is a crescent moon on its back, a cradle; a small cabin with one lit
// window sleeps in its curve and a camera on a post watches it. p: Z marks rise, fewer as dawn comes; the rim turns from
// night cyan to dawn amber, dawn light climbs the moon, the stars fade, at p 1 the window goes dark (the sleeper woke).
// Clock: a Z every 3 s while asleep; at the key the camera's light blinks.
export const ID = 'eeper', CARD = 'D7a';
export const PLACE = { at: { du: 1.2, dz: -10, h: 1.1 }, scale: 1.15, tilt: 0.1, bob: 0.05, sway: 0.06, win: { D6: [1.5, { du: -3.0, dz: 5, h: 0.34 }] } };
export const BBOX = [[-2.15, 0.9, -0.75, 2.15, 1.7, 0.75], [-1.75, 0.4, -0.75, 1.75, 0.9, 0.75], [-1.2, 0, -0.75, 1.2, 0.4, 0.75], [-2.15, 1.7, -0.75, -0.9, 3.25, 0.75], [0.9, 1.7, -0.75, 2.15, 3.25, 0.75], [-0.9, 1.7, -0.6, 0.9, 3.25, 0.6]];
export function make({ THREE, Builder, M, BOX, extrude, rodM, lin, sm, PAL }, { lite }) {
  const T = THREE, b = new Builder(), e = new Builder(false), V = (x, y, z) => new T.Vector3(x, y, z), A = PAL.amber, C = PAL.cyan;
  const R = 2.05, r = 1.8, cy = 0.9, Y0 = 2.15, pts = [], n = 40;
  const hy = (R * R - r * r + cy * cy) / (2 * cy), hx = Math.sqrt(R * R - hy * hy);
  const a0 = Math.atan2(hy, hx), a1 = Math.PI - a0, b0 = Math.atan2(hy - cy, hx), b1 = Math.PI - b0;
  for (let k = 0; k <= n; k++) { const a = a1 + (2 * Math.PI - (a1 - a0)) * k / n; pts.push([Math.cos(a) * R, Math.sin(a) * R + Y0]); }
  for (let k = n; k >= 0; k--) { const a = b1 + (2 * Math.PI - (b1 - b0)) * k / n; pts.push([Math.cos(a) * r, Math.sin(a) * r + cy + Y0]); }
  const deep = lin('#1a1248'), hi = lin('#6450b8');
  b.add(extrude(pts.reverse(), 1.3, 0.1), null, (x, y, z, c) => c.copy(deep).lerp(hi, sm((y - 0.05) / 2.4)), { line: 1 });
  const F = cy + Y0 - r, wall = lin('#2a2160'), roof = lin('#1c1648'), w = 0.78, h = 0.5;
  b.add(BOX, M(0.05, F + 0.03, 0, 1.25, 0.1, 0.85), lin('#2c2468'));
  b.add(BOX, M(0.05, F + h / 2, 0, w, h, 0.6), wall);
  b.add(extrude([[-w / 2 - 0.02, 0], [w / 2 + 0.02, 0], [0, w * 0.45]], 0.64), M(0.05, F + h, 0), roof);
  b.add(BOX, M(-0.18, F + 0.72, -0.1, 0.08, 0.26, 0.08), roof);
  const pane = new T.PlaneGeometry(1, 1);
  e.add(pane, M(-0.1, F + 0.27, 0.305, 0.2, 0.18, 1), A.clone().multiplyScalar(0.9));
  e.add(pane, M(0.2, F + 0.17, 0.305, 0.14, 0.3, 1), A.clone().multiplyScalar(0.35));
  const post = new T.CylinderGeometry(1, 1, 1, 6), cam = V(0.95, F + 0.62, 0.35);
  b.add(post, rodM(V(0.95, F, 0.3), cam, 0.02), roof);
  b.add(BOX, M(cam.x, cam.y, cam.z, 0.22, 0.14, 0.16, 0, -0.5), roof);
  const stars = [[-1.05, 1.55], [-0.6, 1.95], [0.55, 1.8], [1.0, 1.98], [1.3, 1.45], [-1.4, 1.95]].map(([x, y], i) => [x, y + F, -0.2 - 0.06 * i]);
  const zs = (x, y, z, s, c, a, o) => { o.line(x - s, y + s, z, x + s, y + s, z, c, a); o.line(x + s, y + s, z, x - s, y - s, z, c, a); o.line(x - s, y - s, z, x + s, y - s, z, c, a); };
  const night = C.clone(), dawn = A.clone(), lt = new T.Color(), red = lin('#ff5a6e'), rim = [], rimN = 24;
  for (let k = 0; k <= rimN; k++) { const a = a1 + (2 * Math.PI - (a1 - a0)) * k / rimN; rim.push([Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1) + Y0, 0.8]); }
  return { b, e, light: lt, lightK: (p) => 0.55 + 0.45 * sm(p), poolR: 1.9, gap: 0.3, rimK: 0.8, emisK: lite ? 1.2 : 1.9,
    rim: lin('#3fb0ff'), rimDusk: lin('#ffae5c'), lineC: lin('#7a6ad0').multiplyScalar(0.4), warm: A.clone().multiplyScalar(0.09), warmF: 0.7,
    frame(t, p, still, o) {
      const d = sm((p - 0.3) / 0.65), wake = sm((p - 0.88) / 0.1);
      lt.copy(night).lerp(dawn, d);
      if (!this.k0) this.k0 = this.EU.uK.value;
      this.EU.uK.value = this.k0 * (1 - 0.93 * wake);
      for (let k = 0; k < rimN; k++) { const f = Math.abs(k / rimN - 0.5) * 2, a = rim[k], c = rim[k + 1], col = night.clone().lerp(dawn, sm((d * 1.4 - (1 - f) * 0.4))); o.line(a[0], a[1], a[2], c[0], c[1], c[2], col, 0.35 + 0.4 * d); if (d > 0.02) o.wide(a[0], a[1], a[2], c[0], c[1], c[2], dawn, 0.2 * d * f); }
      for (const s of [-1, 1]) o.glow(s * (hx + 0.04), hy + Y0 + 0.1, 0.8, 0.2, A, (lite ? 0.6 : 1.1) * d, 1.0);
      stars.forEach(([x, y, z], i) => { const k = 1 - sm((p - 0.35 - 0.08 * i) / 0.25); if (k > 0.01) o.glow(x, y, z, 0.07, PAL.text, (still ? 0.8 : 0.65 + 0.25 * Math.sin(t * 0.9 + i * 2.1)) * k, 1.0); });
      o.glow(-0.1, F + 0.27, 0.36, 0.35, A, 0.9 * (1 - wake), 1.0);
      o.glow(cam.x - 0.09, cam.y, cam.z + 0.09, 0.08, p > 0.9 ? red : C, still ? 1.1 : 0.7 + 0.5 * Math.max(0, Math.sin(t * 2.1)), 1.0);
      const nz = 3 - Math.round(2.4 * sm((p - 0.2) / 0.65));
      for (let k = 0; k < 3; k++) {
        const f = still ? (k + 0.5) / 3 : ((t / 3 + k / 3) % 1 + 1) % 1, on = k < nz ? 1 - wake : 0;
        if (on < 0.02) continue;
        const s = 0.07 + 0.09 * f, al = on * Math.sin(Math.PI * Math.min(1, f * 1.15)) * 0.95;
        zs(-0.1 + 0.35 * f + 0.1 * Math.sin(f * 6), F + 0.55 + 1.35 * f, 0.4, s, PAL.text.clone().lerp(C, 0.4), al, o);
      }
    } };
}
