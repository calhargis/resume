// The small worlds over the path (OBJECTS 4): their places from the cards' pins, the pace, the phone windows and the placement check.
// Each world is drawn by worlds/index.js (its own body, emissive and optional third mesh, plus the shared Lines and Glows).
// Publish B: the 13 old emblem definitions and their instanced box, ball and rod draw code left this file (OBJECTS 4b).
import * as THREE from 'three';
import { cx, EMITTERS, PAPERS_EM } from './surface.mjs';
import { createSim } from './sim.mjs';
import { buildWorlds, WORLD_BBOX, withWorlds, withWindows, progress, winProgress, pace } from './worlds/index.js';   // the small worlds (OBJECTS 4)

const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Phone and tablet windows (data-win) and the worlds each one draws. An entry is [id, scale, { du, dz, h }]: scale is that
// window's scale (0 = the automatic one, winScale) and the offset moves the world from its desktop place in that window only.
// Every entry comes from a world's own file (worlds/w-*.js PLACE.win); at most two worlds per window (FIXES-W5 ruling 1).
export const WINDOWS = {};
withWindows(WINDOWS);                                   // a world's phone window comes from its own file (worlds/w-*.js PLACE.win)
export const SHORT_WIN = 200;                           // a window under this CSS height (a phone on its side) is short (FIXES D3)
// Values main.js uses for the phone windows and the camera; winScale() must use the same (one place, both import them).
export const WIN_OVERSCAN = 40;                         // CSS px drawn above and below each window (hides compositor lag)
export const NARROW_ASPECT = 0.8;                       // a box narrower than this keeps the horizontal field of this aspect

// The order of the worlds as the old emblem table had them (k2, k3, k4 after): each world's index sets its bob and sway
// phase (poseMatrix), so the places tuned in the lab keep their exact poses.
const ORDER = ['orem', 'front', 'back', 'data', 'kingsley', 'jobnimbus', 'familysearch', 'byura', 'cap', 'screen', 'eeper', 'car', 'github', 'k2', 'k3', 'k4'];

// ---------- the system ----------
const BOX_CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5));

// A world's local box (BBOX: one box, or a list of part boxes whose union is box3), once at build.
function expand(d) {
  const L = Array.isArray(WORLD_BBOX[d.id][0]) ? WORLD_BBOX[d.id] : [WORLD_BBOX[d.id]];
  let boxes = L.map((b) => new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])));
  const box3 = new THREE.Box3(); for (const b of boxes) box3.union(b);
  if (boxes.length < 2) boxes = null;
  return { box3, boxes };
}

export function buildEmblems({ grid, keys, keyIndex, lite = false, reduced = false, list = withWorlds(ORDER.map((id) => ({ id }))), terrain = null, scroll = null }) {
  const group = new THREE.Group();
  group.visible = false;
  const worlds = buildWorlds({ terrain, lite, reduced });
  group.add(worlds.group);

  // ---- expand every emblem once; place it from its card's pin (read from the page, so the emblems follow the land) ----
  const E = [], byId = {};
  // Anchor from the pin: x = pin.u + du + cx(z), z = pin.z + dz, y = the highest of 5 ground samples + h; then the facing yaw.
  function anchorOf(e, at, scale, o, eye = e.eye) {     // writes o.anchor, o.ground, o.yaw (o = the emblem, or a window place)
    const ax = e.pu + at.du + cx(e.pz + at.dz), az = e.pz + at.dz, half = (e.W * scale) / 2;
    o.ground = [[0, 0], [half, 0], [-half, 0], [0, half], [0, -half]].map(([dx, dz]) => grid.look(ax + dx, az + dz));
    o.anchor.set(ax, Math.max(...o.ground) + at.h, az);
    o.yaw = Math.atan2(eye[0] - o.anchor.x, eye[2] - o.anchor.z);
    return o;
  }
  function place(e, at, scale) { e.at = at; e.scale = scale; anchorOf(e, at, scale, e); }
  const v = new THREE.Vector3();
  list.forEach((d, i) => {
    const pinEl = document.querySelector(`[data-key="${d.card}"][data-pin]`), ki = keyIndex[d.card], fi = keyIndex[d.face || d.card];
    if (!pinEl || ki == null || fi == null) return;
    const [pu, pz] = pinEl.dataset.pin.split(',').map(Number);
    const x = expand(d);
    const e = {
      d, id: d.id, i, card: d.card, kz: keys[ki].z, show: d.show, anchor: new THREE.Vector3(), ground: null, W: x.box3.max.x - x.box3.min.x,
      pu, pz, eye: keys[fi].E, pin: { x: pu + cx(pz), z: pz, y: grid.height(pu + cx(pz), pz) },
      tilt: d.tilt ?? -0.25, bob: d.bob ?? 0.08, sway: d.sway ?? 0.12, ...x, ka: 0, kaT: 0,
    };
    place(e, d.at, d.scale ?? 1);
    E.push(e); byId[d.id] = e;
  });
  // A wrong table entry warns once at build (a typo would silently drop an emblem from a phone window or break a frame).
  for (const wk in WINDOWS) for (const it of WINDOWS[wk]) {
    const id = Array.isArray(it) ? it[0] : it;
    if (!list.some((d) => d.id === id)) console.warn(`emblems: window ${wk} lists an unknown emblem id ${id}`);
  }
  for (const wk in WINDOWS) if (keyIndex[wk] == null) console.warn(`emblems: window ${wk} is not a key`);
  // The window lists, read from WINDOWS once (and again after a dev replace): { e, k, pl } per entry, where pl is the
  // window's own place (anchor, ground, yaw) when the entry has an offset; that place faces the window's own eye (an
  // emblem shown beside another card's key, as github in D7b, would otherwise be seen at a slant). sw / swH / swW cache
  // its window scale.
  const WL = {};
  function buildWinLists() {
    for (const wk in WL) delete WL[wk];
    for (const wk in WINDOWS) {
      WL[wk] = [];
      for (const it of WINDOWS[wk]) {
        const [id, k = 0, off = null] = Array.isArray(it) ? it : [it], e = byId[id];
        if (!e) continue;
        const pl = off ? anchorOf(e, { du: e.at.du + (off.du || 0), dz: e.at.dz + (off.dz || 0), h: e.at.h + (off.h || 0) }, e.scale, { anchor: new THREE.Vector3() }, keys[keyIndex[wk]]?.E) : null;
        WL[wk].push({ e, k, pl, sw: 1, lift: 0, swH: NaN, swW: NaN });
      }
    }
  }
  buildWinLists();

  // The worlds' pace (worlds/index.js pace): every card of a world (built or stub) takes its show row from the scroll map,
  // again after each measure (scroll.ys() is a new array then).
  let paced = null;
  function repace() {
    const ys = scroll && scroll.ys(); if (!ys || ys === paced) return;
    paced = ys; const P = pace(ys, keys, innerHeight, (y) => scroll.headZAt(scroll.sAt(y)));
    for (const e of E) if (P[e.card]) { e.show = P[e.card]; e.paced = true; }
  }
  repace();
  for (const e of E) if (!e.show) console.warn(`emblems: ${e.id} has no show row (SHOW or its own show)`);
  const visAt = (e, headZ) => {
    const [a, fin, b, fout] = e.show, zOn = e.kz + a, zOff = e.kz + b;
    return sm((zOn - headZ) / fin) * (1 - sm((zOff - headZ) / fout));
  };

  // ---- per frame ----
  const M = new THREE.Matrix4(), MG = [0, 1, 2].map(() => new THREE.Matrix4()), T = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(), va = new THREE.Vector3(), vb = new THREE.Vector3(), tc = new THREE.Color();
  function poseMatrix(e, vis, sw, t, out, pl = e, lift = 0) {   // pl: the place (the emblem's own, or a window's); lift: units up
    const still = reduced, bob = still ? 0 : e.bob * Math.sin(0.5 * t + 1.3 * e.i), sway = still ? 0 : e.sway * Math.sin(0.35 * t + 1.3 * e.i);
    const s = e.scale * (0.35 + 0.65 * vis) * (1 + 0.08 * e.ka) * sw;
    pos.set(pl.anchor.x, pl.anchor.y + lift + bob - 0.5 * (1 - vis), pl.anchor.z);
    q.setFromEuler(eul.set(e.tilt, pl.yaw + sway, 0, 'YXZ'));
    return out.compose(pos, q, scl.set(s, s, s));
  }
  function begin() { worlds.begin(); }
  function write(e, vis, sw, t, pl = e, lift = 0) {
    poseMatrix(e, vis, sw, t, M, pl, lift); worlds.draw(e.id, M, vis, e.p ?? 1, t, e.ka);
  }
  function end() { group.visible = worlds.end(); }
  // ka eases toward the active state at dt * 6 (instant under reduced motion and with the clock held, dt = 0).
  // dirty: a ka moved, the active set or a placement changed; the skip rule then draws again. No strings per frame.
  let easedAt = NaN, dirty = true;
  function ease(t, dt) {
    if (t === easedAt && dt > 0) return;
    easedAt = t;
    for (const e of E) {
      const ka = (reduced || !(dt > 0)) ? e.kaT : e.ka + (e.kaT - e.ka) * Math.min(1, dt * 6);
      if (Math.abs(ka - e.ka) > 1e-5) dirty = true;
      e.ka = ka;
    }
  }
  const last = { mode: '', z: NaN, t: NaN, warm: false, key: '', h: NaN, w: NaN };
  const same = (mode, z, t, warm, key, h, w) => {
    if (!dirty && last.mode === mode && last.z === z && last.t === t && last.warm === warm && last.key === key && last.h === h && last.w === w) return true;
    last.mode = mode; last.z = z; last.t = t; last.warm = warm; last.key = key; last.h = h; last.w = w; dirty = false;
    return false;
  };

  // Desktop: the emblems of the head's stretch (at most 2), by head z. warm: all of them at vis 1 (shader warm-up).
  function update(headZ, t, dt, warm) {
    ease(t, dt);
    repace();
    if (same('u', headZ, t, !!warm, '', 0, 0)) return;
    begin();
    for (const e of E) {
      const vis = warm ? 1 : visAt(e, headZ);
      e.vis = vis; e.t = t; e.z = headZ;
      e.p = progress(e.kz, e.show, headZ);              // a world's story progress, 1 at the card's key (worlds/index.js)
      if (vis >= 0.01) write(e, vis, 1, t);
    }
    end();
  }
  // Phone and tablet windows: only that window's list, at vis 1 (the window's own gradients fade it), window-scaled.
  // The window scale: the entry's own, or the automatic one (about 72 CSS px wide, clamped to 1.25..2.4; FIXES-2 S14). A short
  // window: the entry's own or the old automatic one (60 px, 1.25..2.0), with the clamp raised to 3.0 so each object is about
  // 46 px wide (FIXES D3), and the emblem rises by what it grew under its anchor (its lowest point keeps its height). Cached (sw, lift).
  function winScale(key, ent, hCss, wCss) {
    if (ent.swH === hCss && ent.swW === wCss) return ent.sw;
    const e = ent.e, A = (ent.pl || e).anchor, k = keys[keyIndex[key]], dir = va.set(k.T[0] - k.E[0], k.T[1] - k.E[1], k.T[2] - k.E[2]).normalize();
    const dep = vb.set(A.x - k.E[0], A.y - k.E[1], A.z - k.E[2]).dot(dir);
    const full = hCss + 2 * WIN_OVERSCAN, tanO = Math.tan(k.fov * Math.PI / 360) * full / hCss, asp = wCss / full;
    const tanC = asp < NARROW_ASPECT ? tanO * NARROW_ASPECT / asp : tanO;
    const px1 = e.W * e.scale * (full / 2) / (Math.max(0.1, dep) * tanC);
    const short = hCss < SHORT_WIN, sw0 = ent.k || (short ? clamp(60 / px1, 1.25, 2.0) : clamp(72 / px1, 1.25, 2.4)), sw = short ? Math.max(sw0, Math.min(3.0, 46 / px1)) : sw0;
    ent.lift = (sw - sw0) * e.scale * Math.max(0, -e.box3.min.y);
    ent.sw = sw; ent.swH = hCss; ent.swW = wCss;
    return sw;
  }
  // Every window shows its whole list, a short one too (round D; no list holds more than two worlds). SHORT_WIN sets only the short scale and margins.
  const winCount = (L, hCss) => L.length;
  function updateWin(key, t, dt, hCss, wCss = innerWidth, travel = 0.5) {
    ease(t, dt);
    hCss = Math.round(hCss); wCss = Math.round(wCss);
    if (same('w', 0, t, false, key, hCss, wCss)) return;
    begin();
    const L = WL[key] || [];
    for (let i = 0, n = winCount(L, hCss); i < n; i++) L[i].e.p = winProgress(travel, reduced);
    for (let i = 0, n = winCount(L, hCss); i < n; i++) write(L[i].e, 1, winScale(key, L[i], hCss, wCss), t, L[i].pl || L[i].e, L[i].lift);
    end();
  }
  function setActive(keySet) { for (const e of E) e.kaT = keySet.has(e.card) ? 1 : 0; }
  function setRes(wPx, hPx, px) { worlds.setRes(wPx, hPx, px); }

  // ---- the placement check (?check=emblems, dev only; EMBLEMS 3.10). One line per failure. ----
  // ctx: { mode 'desktop' | 'phone', camera, setCamera(pose, aspect), poseAt(s, out), newPose(), trajAt(z, out),
  //        view { w, h } (desktop stage, CSS px), wins [{ key, w, h }] (phone windows, CSS px), label }
  const clusters = {};
  function check(ctx) {
    repace();
    const lines = [], { camera } = ctx, tag = ctx.label ? ` (${ctx.label})` : '';
    const nd = new THREE.Vector3(), h3 = [0, 0, 0], hd = [0, 0, 0];
    const fail = (s) => lines.push(s + tag);
    const proj = (x, y, z, w, h, yOff = 0) => {
      nd.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const behind = nd.z > -0.05, depth = -nd.z;
      nd.set(x, y, z).project(camera);
      return { x: (nd.x + 1) / 2 * w, y: (1 - nd.y) / 2 * (h + 2 * yOff) - yOff, behind, depth };
    };
    const rectOf = (e, vis, sw, w, h, yOff, pl = e, lift = 0) => {
      const Mx = poseMatrix(e, vis, sw, 0, new THREE.Matrix4(), pl, lift);
      const one = (B) => {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, lowY = 1e9, behind = false, near = 1e9;
        for (const c of BOX_CORNERS) {
          const wp = new THREE.Vector3(c.x + 0.5, c.y + 0.5, c.z + 0.5);
          wp.set(B.min.x + (B.max.x - B.min.x) * wp.x, B.min.y + (B.max.y - B.min.y) * wp.y, B.min.z + (B.max.z - B.min.z) * wp.z).applyMatrix4(Mx);
          lowY = Math.min(lowY, wp.y);
          const p = proj(wp.x, wp.y, wp.z, w, h, yOff);
          behind = behind || p.behind; near = Math.min(near, p.depth);
          x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
        }
        return { x0, y0, x1, y1, lowY, behind, near };
      };
      const r = one(e.box3);
      if (e.boxes) r.parts = e.boxes.map(one);           // a world's parts (its BBOX list): the hiding tests use these
      return r;
    };
    const segHits = (r, g, ax, ay, bx, by) => {          // segment against the rect grown by g (Liang-Barsky)
      const X0 = r.x0 - g, Y0 = r.y0 - g, X1 = r.x1 + g, Y1 = r.y1 + g, dx = bx - ax, dy = by - ay;
      let t0 = 0, t1 = 1;
      for (const [p, qq] of [[-dx, ax - X0], [dx, X1 - ax], [-dy, ay - Y0], [dy, Y1 - ay]]) {
        if (p === 0) { if (qq < 0) return false; continue; }
        const r_ = qq / p;
        if (p < 0) { if (r_ > t1) return false; if (r_ > t0) t0 = r_; } else { if (r_ < t0) return false; if (r_ < t1) t1 = r_; }
      }
      return true;
    };
    // nearOnly (phone windows, FIXES E): only the stretch of line nearer to the eye than the object counts; the far line
    // that passes behind an object is no fault. The pin post counts there only where the rect covers it (R21: hides it).
    const clearOf = (e, r0, w, h, yOff, headZ, at, nearOnly = false, pl = e) => { for (const r of r0.parts || [r0]) clearOne(e, r, w, h, yOff, headZ, at, nearOnly, pl); };
    const clearOne = (e, r, w, h, yOff, headZ, at, nearOnly = false, pl = e) => {
      // A world (OBJECTS 4e) hides a thing only where the thing lies behind it: its pin post, the head and the line count
      // there only when they are farther from the eye than the world's anchor (its rock may pass behind another pin).
      const wd = e.d.world ? proj(pl.anchor.x, pl.anchor.y, pl.anchor.z, w, h, yOff).depth : 1e9;
      nearOnly = nearOnly || !!e.d.world;
      const g = nearOnly && h < SHORT_WIN ? 6 : 12;       // a short window is about half the size: half the margin
      const pb = proj(e.pin.x, e.pin.y, e.pin.z, w, h, yOff), pt = proj(e.pin.x, e.pin.y + 2.2, e.pin.z, w, h, yOff);
      if (!pb.behind && !pt.behind && pb.depth < wd + 1e8 && (!e.d.world || pb.depth > wd) && segHits(r, nearOnly ? 0 : g, pb.x, pb.y, pt.x, pt.y)) fail(`emblem ${e.id} at ${at}: rect meets its pin post`);
      ctx.trajAt(headZ, h3);
      const hp = proj(h3[0], h3[1] + 0.06, h3[2], w, h, yOff);
      if (!hp.behind && (!e.d.world || hp.depth > wd)) {
        const nx = clamp(hp.x, r.x0 - g, r.x1 + g), ny = clamp(hp.y, r.y0 - g, r.y1 + g);
        if (Math.hypot(hp.x - nx, hp.y - ny) < 13) fail(`emblem ${e.id} at ${at}: rect meets the head glow`);
      }
      let prev = null;
      const z0 = nearOnly ? headZ + 2 : e.kz + 2, z1 = e.d.world ? headZ - 12 : nearOnly ? headZ - 60 : e.kz - 30;   // a world: the line within 12 units ahead of the head (farther it is a hairline in the haze)
      for (let z = z0; z >= z1; z -= 0.25) {
        ctx.trajAt(z, h3);
        const p = proj(h3[0], h3[1], h3[2], w, h, yOff);
        const far = e.d.world ? prev && p.depth < wd && prev.depth < wd : nearOnly && prev && p.depth > r.near && prev.depth > r.near;   // a world hides only the line behind it
        if (prev && !far && !p.behind && !prev.behind && segHits(r, e.d.world ? 0 : g, prev.x, prev.y, p.x, p.y)) { fail(`emblem ${e.id} at ${at}: rect meets the ${nearOnly ? 'near ' : ''}trajectory at z ${z.toFixed(2)}`); break; }
        prev = p;
      }
    };
    const groundCheck = (e, r, at, ground = e.ground) => {
      const min = e.d.world ? 0.3 : 0.9;                 // a world's rock tapers to a point: 0.3 over the land is enough
      for (const gy of ground) if (r.lowY - gy < min) { fail(`emblem ${e.id} at ${at}: body ${(r.lowY - gy).toFixed(2)} over the ground (min ${min})`); break; }
    };
    // The resting sparks of a window: a seeded run of the live sim for the emitter the page uses at that head z (6 s after
    // its pre-roll, sampled every 0.25 s), every slow spark head (speed under 0.36, fade over 0.2). Cached per emitter.
    // The window test takes only those within 3 units of the trajectory head (the bright cluster; FIXES-3 A2).
    const sparksAt = (headZ) => {
      let ei = 0;
      for (let i = 0; i < EMITTERS.length; i++) if (EMITTERS[i][1] >= headZ - 0.01) ei = i;
      if (clusters[ei]) return clusters[ei];
      const sim = createSim(grid, { max: lite ? 60 : 140, trail: 2 }), S = sim.S, em = EMITTERS[ei], n = lite ? 5 : 7, tint = ei !== 0 && ei !== PAPERS_EM, P = [];
      sim.preroll(17, em, n, 4.2, tint);
      for (let k = 0; k < 24; k++) {
        if (k % 10 === 0) sim.launch(em[0], em[1], em[2], n, tint);
        sim.advance(0.25);
        for (let i = 0; i < S.max; i++) if (S.alive[i] && S.fade[i] > 0.2 && Math.hypot(S.vx[i], S.vz[i]) < 0.36) P.push(S.x[i], S.y[i] + 0.07, S.z[i]);
      }
      return (clusters[ei] = P);
    };
    const pose = ctx.newPose();
    if (ctx.mode === 'desktop') {
      const { w, h } = ctx.view;
      for (const e of E) {
        const ki = keyIndex[e.card];
        for (const k of [ki - 1, ki, ki + 1]) {
          if (k < 0 || k >= keys.length) continue;
          ctx.poseAt(k, pose);
          const vis = visAt(e, pose.headZ);
          if (vis <= 0.01) continue;
          const at = keys[k].id;
          ctx.setCamera(pose, w / h);
          const saveKa = e.ka; e.ka = k === ki ? 1 : 0;
          const r = rectOf(e, vis, 1, w, h, 0);
          e.ka = saveKa;
          if (r.behind) { fail(`emblem ${e.id} at ${at}: behind the eye`); continue; }
          clearOf(e, r, w, h, 0, pose.headZ, at);
          const m = Math.min(r.x0, r.y0, w - r.x1, h - r.y1);
          if (m < 8) fail(`emblem ${e.id} at ${at}: rect ${m.toFixed(0)} px from the stage edge (min 8)`);
          if (k === ki) {
            const wd = r.x1 - r.x0;
            // FIXES C2: 150..240 px on a 1440x900 page (stage 836 px tall); a screen width scales with the stage height
            // a world (OBJECTS 4e): 280..420 px, 28 px from the stage sides and bottom, 40 px under the top bar
            const k836 = h / 836, lo = (e.d.world ? 280 : 150) * k836, hi = (e.d.world ? 420 : 240) * k836;
            if (wd < lo || wd > hi) fail(`emblem ${e.id} at ${at}: width ${wd.toFixed(0)} px (${lo.toFixed(0)}..${hi.toFixed(0)})`);
            if (e.d.world && (Math.min(r.x0, w - r.x1, h - r.y1) < 28 || r.y0 < 40)) fail(`world ${e.id} at ${at}: rect ${r.x0.toFixed(0)},${r.y0.toFixed(0)} .. ${r.x1.toFixed(0)},${r.y1.toFixed(0)} in ${w}x${h} (28 px from the sides and bottom, 40 under the bar)`);
            if (e.d.world && ctx.verbose) fail(`info world ${e.id} at ${at}: width ${wd.toFixed(0)} px, rect ${r.x0.toFixed(0)},${r.y0.toFixed(0)} .. ${r.x1.toFixed(0)},${r.y1.toFixed(0)}, eye ${r.near.toFixed(1)} units`);
            groundCheck(e, rectOf(e, 1, 1, w, h, 0), at);
          }
        }
        for (let s = 0; s <= keys.length - 1; s += 0.02) {
          ctx.poseAt(s, pose);
          const de = Math.hypot(pose.eye[0] - e.anchor.x, pose.eye[1] - e.anchor.y, pose.eye[2] - e.anchor.z);
          if (visAt(e, pose.headZ) >= 0.01 && de < 6) {
            fail(`emblem ${e.id}: anchor under 6 units from the eye at key position ${s.toFixed(2)} (${de.toFixed(2)} units, vis ${visAt(e, pose.headZ).toFixed(2)})`); break;
          }
        }
      }
      // FIXES C3, the transit: on the whole camera path (key steps of 0.01), every drawn emblem (vis >= 0.01) stays at least
      // 4 px inside the stage (the rail and the top bar are outside it; 4 px covers the bob and sway this rect leaves out),
      // no two drawn emblems overlap, and the eye stays 6 units or more from each anchor.
      const edgeHit = {}, pairHit = {};
      for (let s = 0; s <= keys.length - 1; s += 0.01) {
        ctx.poseAt(s, pose);
        const on = E.filter((e) => visAt(e, pose.headZ) >= 0.01);
        if (!on.length) continue;
        ctx.setCamera(pose, w / h);
        const rs = on.map((e) => ({ e, vis: visAt(e, pose.headZ), r: rectOf(e, visAt(e, pose.headZ), 1, w, h, 0) }));
        for (const { e, vis, r } of rs) {
          const m = Math.min(r.x0, r.y0, w - r.x1, h - r.y1);
          if (!edgeHit[e.id] && (r.behind || m < 4)) { edgeHit[e.id] = 1; fail(`emblem ${e.id}: ${r.behind ? 'behind the eye' : `rect ${m.toFixed(0)} px from the stage edge`} in transit at key position ${s.toFixed(2)} (vis ${vis.toFixed(2)}, min 4)`); }
        }
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
          const A = rs[i].r, B = rs[j].r, k = rs[i].e.id + '|' + rs[j].e.id;
          // two cards in the worlds' pace cross-fade (worlds/index.js pace): they may overlap, but never both over half shown
          const pc = rs[i].e.paced && rs[j].e.paced, bad = pc ? rs[i].vis > 0.5 && rs[j].vis > 0.5 : A.x0 < B.x1 && B.x0 < A.x1 && A.y0 < B.y1 && B.y0 < A.y1;
          if (!pairHit[k] && bad) { pairHit[k] = 1; fail(`emblems ${rs[i].e.id} and ${rs[j].e.id} ${pc ? 'both over half shown' : 'overlap'} at key position ${s.toFixed(2)} (vis ${rs[i].vis.toFixed(2)}, ${rs[j].vis.toFixed(2)})`); }
        }
      }
      for (const e of E) if (visAt(e, 56) > 0) fail(`emblem ${e.id}: shows at the hero (head z 56)`);
      if (ctx.molVisible) for (let z = -96; z >= -216; z -= 0.05) {   // no emblem while the molecules show
        const on = E.filter((e) => visAt(e, z) > 0.01);
        if (on.length && ctx.molVisible(z)) { fail(`head z ${z.toFixed(2)}: ${on.map((e) => e.id).join(', ')} shown with the molecules`); break; }
      }
      for (let z = 60; z >= -216; z -= 0.25) {
        const on = E.filter((e) => visAt(e, z) > 0.01);
        if (on.length > 2) { fail(`head z ${z}: ${on.length} emblems shown (${on.map((e) => e.id).join(', ')})`); break; }
      }
    } else {
      // Phone and tablet windows (FIXES D2 to D4, E). Each window is checked with its camera at the centre of its pass and
      // at the two ends where the window is still whole on the screen (the dolly moves the eye as a window crosses).
      //   width: at least 60 px (54 under 380 px wide, 44 in a short window); edges: 12 px from the sides and out of the
      //   28 px fades at the top and bottom (a short window: 4 px inside it, nothing cut); no overlap in a window;
      //   clear of the head glow, the own pin post and the near line; the body 0.9 over the ground.
      const H = ctx.view.h;
      for (const win of ctx.wins) {
        const L = WL[win.key] || [], n = winCount(L, win.h);
        if (!n) continue;
        const short = win.h < SHORT_WIN, at = `window ${win.key}`, full = win.h + 2 * WIN_OVERSCAN;
        const floor = short ? 44 : win.w < 380 ? 54 : 60, mx = short ? 4 : 12, my = short ? 4 : 28;
        const trs = reduced || win.h >= H ? [0.5] : [0.5, win.h / (H + win.h), H / (H + win.h)];
        const seen = new Set(), once = (s) => { const k = s.replace(/ \(pass [\d.]+\)/, '').replace(/ at z .*| -?\d+ px.*| [-\d.]+ over.*/, ''); if (!seen.has(k)) { seen.add(k); fail(s); } };
        for (const tr of trs) {
          ctx.winPose(win.key, tr, pose);
          pose.fov = 2 * Math.atan(Math.tan(pose.fov * Math.PI / 360) * full / win.h) * 180 / Math.PI;
          ctx.setCamera(pose, win.w / full);
          const rects = [], tag2 = tr === 0.5 ? '' : ` (pass ${tr.toFixed(2)})`;
          for (let i = 0; i < n; i++) {
            const ent = L[i], e = ent.e, pl = ent.pl || e, sw = winScale(win.key, ent, win.h, win.w);
            const r = rectOf(e, 1, sw, win.w, win.h, WIN_OVERSCAN, pl, ent.lift);
            if (r.behind) { once(`emblem ${e.id} in ${at}: behind the eye${tag2}`); continue; }
            const n0 = lines.length;
            clearOf(e, r, win.w, win.h, WIN_OVERSCAN, pose.headZ, at, true);
            let dc = 1e9, cb = [1e9, 1e9, -1e9, -1e9], P = sparksAt(pose.headZ), nP = 0;   // FIXES-3 A2: the head cluster, 12 px clear
            ctx.trajAt(pose.headZ, hd);
            for (let j = 0; j < P.length; j += 3) {
              if (Math.hypot(P[j] - hd[0], P[j + 1] - hd[1], P[j + 2] - hd[2]) > 3) continue;   // only the sparks within 3 units of the head
              nP++;
              const p = proj(P[j], P[j + 1], P[j + 2], win.w, win.h, WIN_OVERSCAN);
              if (!p.behind) { dc = Math.min(dc, Math.hypot(p.x - clamp(p.x, r.x0, r.x1), p.y - clamp(p.y, r.y0, r.y1))); cb = [Math.min(cb[0], p.x), Math.min(cb[1], p.y), Math.max(cb[2], p.x), Math.max(cb[3], p.y)]; }
            }
            if (dc < 12) fail(`emblem ${e.id} in ${at}: rect ${dc.toFixed(0)} px from a spark of the head cluster (min 12)`);
            for (const s of lines.splice(n0)) once(s.slice(0, s.length - tag.length) + tag2);
            const mX = Math.min(r.x0, win.w - r.x1), mY = Math.min(r.y0, win.h - r.y1);
            if (mX < mx || mY < my) once(`emblem ${e.id} in ${at}: rect ${Math.round(mX < mx ? mX : mY)} px from the window ${mX < mx ? 'side' : 'top or bottom'} (min ${mX < mx ? mx : my})${tag2}`);
            const wd = r.x1 - r.x0;
            if (tr === 0.5 && wd < floor) once(`emblem ${e.id} in ${at}: width ${wd.toFixed(0)} px (min ${floor})`);
            if (tr === 0.5 && ctx.verbose) fail(`info ${e.id} in ${at}: window scale ${sw.toFixed(2)}, width ${wd.toFixed(0)} px, sparks ${dc.toFixed(0)} px (${nP} in ${cb.map(Math.round)}), rect ${r.x0.toFixed(0)},${r.y0.toFixed(0)} .. ${r.x1.toFixed(0)},${r.y1.toFixed(0)} in ${win.w}x${win.h}`);
            if (tr === 0.5) groundCheck(e, r, at, pl.ground);
            for (const o of rects) if (r.x0 < o.r.x1 && o.r.x0 < r.x1 && r.y0 < o.r.y1 && o.r.y0 < r.y1) once(`emblem ${e.id} in ${at}: rect overlaps ${o.id}${tag2}`);
            rects.push({ id: e.id, r });
          }
        }
      }
    }
    return lines;
  }
  // Dev (?check=emblems): try other placements without a reload. over = { id: { du, dz, h, scale, show } };
  // win = { key: [entries] } replaces those window lists.
  function replace(over, win) { if (win) Object.assign(WINDOWS, win); for (const id in over) { const e = byId[id], o = over[id]; if (e) place(e, { du: o.du ?? e.at.du, dz: o.dz ?? e.at.dz, h: o.h ?? e.at.h }, o.scale ?? e.scale); if (e && o.show) e.show = o.show; } buildWinLists(); dirty = true; }
  // Dev (?check=emblems, the scroll sweep): the screen rect (CSS px) of every world the last desktop update drew, from its
  // BBOX through its pose, and the eye distance to its anchor, with the given camera.
  function rects(camera, w, h) {
    const out = [], M1 = new THREE.Matrix4(), p = new THREE.Vector3();
    for (const e of E) {
      if (!(e.vis >= 0.01)) continue;
      poseMatrix(e, e.vis, 1, e.t, M1); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const b = e.box3;
      for (const c of BOX_CORNERS) { p.set(c.x < 0 ? b.min.x : b.max.x, c.y < 0 ? b.min.y : b.max.y, c.z < 0 ? b.min.z : b.max.z).applyMatrix4(M1).project(camera); const x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      out.push({ id: e.id, world: true, p: e.p, vis: e.vis, x0, y0, x1, y1, eye: camera.position.distanceTo(e.anchor), z: e.z, kz: e.kz, show: e.show });
    }
    dirty = true;
    return out;
  }
  return { group, update, updateWin, setActive, setRes, check, replace, rects, emblems: E, visAt, worlds };
}
