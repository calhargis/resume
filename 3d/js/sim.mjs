// Spark physics on the energy grid. No three.js import (Node runs it in tools/check-sim.mjs).
// acceleration = -G x gradient - FRICTION x velocity, fixed step 1/120 s, time scale 1.75.
import { cx, mulberry32, gauss } from './surface.mjs';

export const G = 9, FRICTION = 0.28, STEP = 1 / 120, TIME_SCALE = 1.75;
export const WHITE = 0, CYAN = 1, PINK = 2;

// Outcome class from a position: 0 while undecided. Hero fork and papers fork only.
export function commitClass(x, z) {
  const u = x - cx(z);
  if (z < 40 && z > 20 && Math.abs(u) > 1.5) return u < 0 ? CYAN : PINK;
  if (z < -160 && z > -182 && Math.abs(u) > 2.5) return u < 0 ? CYAN : PINK;
  return 0;
}

// One spark advanced by one fixed step. s = { x, z, vx, vz }.
export function stepOne(grid, s) {
  const ax = -G * grid.gradX(s.x, s.z) - FRICTION * s.vx;
  const az = -G * grid.gradZ(s.x, s.z) - FRICTION * s.vz;
  s.vx += ax * STEP; s.vz += az * STEP;
  s.x += s.vx * STEP; s.z += s.vz * STEP;
}

// A whole seeded path as a polyline of `segs` segments (x, y, z triples) and its outcome class.
// Used for the papers bundle, the hero ghost paths and the predicted fling path.
export function tracePath(grid, x, z, vx, vz, seconds, segs, out, lift = 0.07) {
  const s = { x, z, vx, vz };
  const steps = Math.round(seconds / STEP), every = steps / segs;
  let cls = 0, k = 0;
  out[0] = x; out[1] = grid.height(x, z) + lift; out[2] = z;
  for (let i = 1; i <= steps; i++) {
    stepOne(grid, s);
    if (!cls) cls = commitClass(s.x, s.z);
    if (i >= (k + 1) * every - 1e-6 && k < segs) {
      k++;
      out[k * 3] = s.x; out[k * 3 + 1] = grid.height(s.x, s.z) + lift; out[k * 3 + 2] = s.z;
    }
  }
  return cls;
}

// Seeded launch jitter: position sigma 0.5, side speed sigma 0.35, forward speed +-10%.
export function jitter(rnd, u, z, speed, out) {
  out.x = u + cx(z) + gauss(rnd) * 0.5;
  out.z = z + gauss(rnd) * 0.5;
  out.vx = gauss(rnd) * 0.35;
  out.vz = -speed * (0.9 + rnd() * 0.2);
  return out;
}

export function createSim(grid, { max = 140, trail = 48, seed = 20211 } = {}) {
  const rnd = mulberry32(seed);
  const S = {
    max, trail, count: 0,
    x: new Float32Array(max), y: new Float32Array(max), z: new Float32Array(max),
    vx: new Float32Array(max), vz: new Float32Array(max),
    cls: new Uint8Array(max), alive: new Uint8Array(max),
    rest: new Float32Array(max), fade: new Float32Array(max),   // fade: 1 alive .. 0 gone
    tx: new Float32Array(max * trail * 3), tn: new Uint16Array(max), th: new Uint16Array(max),   // trail ring buffers
    tacc: new Float32Array(max),
    acc: 0, next: 0,
  };
  const tmp = { x: 0, z: 0, vx: 0, vz: 0 };

  function spawn(x, z, vx, vz) {
    let i = -1;
    for (let k = 0; k < max; k++) { const j = (S.next + k) % max; if (!S.alive[j]) { i = j; break; } }
    if (i < 0) { i = S.next; }                           // pool full: recycle the oldest slot
    S.next = (i + 1) % max;
    S.x[i] = x; S.z[i] = z; S.vx[i] = vx; S.vz[i] = vz; S.y[i] = grid.height(x, z);
    S.cls[i] = 0; S.alive[i] = 1; S.rest[i] = 0; S.fade[i] = 1; S.tn[i] = 0; S.th[i] = 0; S.tacc[i] = 0;
    return i;
  }
  // A bundle of n sparks from an emitter-like point with seeded jitter.
  // tint: the spark takes the colour of its launch side at once (emitters with no fork ahead).
  function launch(u, z, speed, n, tint = false) {
    for (let k = 0; k < n; k++) {
      jitter(rnd, u, z, speed, tmp);
      const i = spawn(tmp.x, tmp.z, tmp.vx, tmp.vz);
      if (tint) S.cls[i] = tmp.x - (u + cx(z)) < 0 ? CYAN : PINK;
    }
  }
  // A bundle thrown from a world point with a given velocity (the fling).
  function throwFrom(x, z, vx, vz, n) {
    for (let k = 0; k < n; k++) spawn(x + gauss(rnd) * 0.25, z + gauss(rnd) * 0.25, vx + gauss(rnd) * 0.25, vz + gauss(rnd) * 0.25);
  }
  function clear() { S.alive.fill(0); S.fade.fill(0); }

  const TRAIL_DT = 0.085;                                // sim seconds between trail points
  function substep() {
    for (let i = 0; i < max; i++) {
      if (!S.alive[i]) continue;
      if (S.fade[i] < 1) {                               // at rest and fading: 2 s
        S.fade[i] -= STEP / 2;
        if (S.fade[i] <= 0) { S.alive[i] = 0; S.fade[i] = 0; }
        continue;
      }
      tmp.x = S.x[i]; tmp.z = S.z[i]; tmp.vx = S.vx[i]; tmp.vz = S.vz[i];
      stepOne(grid, tmp);
      S.x[i] = tmp.x; S.z[i] = tmp.z; S.vx[i] = tmp.vx; S.vz[i] = tmp.vz;
      if (!S.cls[i]) S.cls[i] = commitClass(tmp.x, tmp.z);
      const sp = Math.hypot(tmp.vx, tmp.vz);
      if (sp < 0.05) { S.rest[i] += STEP; if (S.rest[i] > 1) S.fade[i] = 0.999; } else S.rest[i] = 0;
      if (Math.abs(tmp.x - cx(tmp.z)) > 38 || tmp.z < -242 || tmp.z > 63) { S.alive[i] = 0; S.fade[i] = 0; continue; }
      S.tacc[i] += STEP;
      if (S.tacc[i] >= TRAIL_DT) {
        S.tacc[i] -= TRAIL_DT;
        const h = S.th[i], o = (i * trail + h) * 3;
        S.tx[o] = tmp.x; S.tx[o + 1] = grid.height(tmp.x, tmp.z) + 0.07; S.tx[o + 2] = tmp.z;
        S.th[i] = (h + 1) % trail;
        if (S.tn[i] < trail) S.tn[i]++;
      }
    }
  }
  // Advance by real seconds (scaled). Fixed steps only, so a given history always gives the same state.
  function advance(dtReal) {
    S.acc += dtReal * TIME_SCALE;
    let n = 0;
    while (S.acc >= STEP && n < 40) { substep(); S.acc -= STEP; n++; }
    if (n === 40) S.acc = 0;
    for (let i = 0; i < max; i++) if (S.alive[i]) S.y[i] = grid.height(S.x[i], S.z[i]);
  }
  // Run sim seconds at once (pre-roll), firing a bundle from the emitter every `every` sim seconds.
  function preroll(seconds, emitter, bundle, every, tint = false) {
    const steps = Math.round(seconds / STEP), ev = Math.round(every / STEP);
    for (let i = 0; i < steps; i++) {
      if (emitter && i % ev === 0) launch(emitter[0], emitter[1], emitter[2], bundle, tint);
      substep();
    }
    for (let i = 0; i < max; i++) if (S.alive[i]) S.y[i] = grid.height(S.x[i], S.z[i]);
  }
  return { S, launch, throwFrom, clear, advance, preroll, rnd };
}
