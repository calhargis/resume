// The cyclopropyl radical ring opening, twice: disrotatory (cyan, over the cyan well) and conrotatory (pink, over the pink well).
// The pose is a pure function of q (0 closed ring .. 1 open); time only adds a slow sway.
import * as THREE from 'three';
import { COL, Lines } from './scene.js';
import { cx } from './surface.mjs';

const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const SIDE = 2.4, CH = 1.73;
const V = () => new THREE.Vector3();
// World placement: one copy above each well of the papers fork (the wells lie at u = -7 and u = +7, z = -170).
const WELL_Z = -169, WELL_U = 5.3, HOVER_Y = 9.2, SCALE = 0.9;

// Atom positions for one copy at progress q. out: [C1, C2, C3, H1, H2a, H2b, H3a, H3b] (Vector3).
function poseAtoms(q, con, out) {
  const s = sm(q), half = (60 + 64 * s) * Math.PI / 360, phi = (Math.PI / 2) * s;
  const c1 = out[0].set(0, 0.9, 0);
  const c2 = out[1].set(-Math.sin(half) * SIDE, 0.9 - Math.cos(half) * SIDE, 0);
  out[2].set(-c2.x, c2.y, 0);
  out[3].set(0, 0.9 + CH * 0.62, 0);                    // the lone hydrogen on C1 (shortened: it points at the viewer's up)
  // CH2 on C2: one hydrogen above and one below the ring plane, leaning outward; turned by phi about the C1-C2 bond
  const axis = V().subVectors(c2, c1).normalize();
  const outward = V().set(c2.x, c2.y - 0.1, 0).normalize();
  for (let k = 0; k < 2; k++) {
    const d = V().copy(outward).multiplyScalar(0.5).add(V().set(0, 0, k ? -0.87 : 0.87)).normalize().applyAxisAngle(axis, phi);
    out[4 + k].copy(c2).addScaledVector(d, CH);
    // disrotatory: mirror image in the plane x = 0. conrotatory: a half turn about the axis through C1 (x and z flip).
    if (con) out[6 + k].set(-out[4 + k].x, out[4 + k].y, -out[4 + k].z);
    else out[6 + k].set(-out[4 + k].x, out[4 + k].y, out[4 + k].z);
  }
  return out;
}

export function buildMolecule() {
  const group = new THREE.Group();
  const sphere = new THREE.IcosahedronGeometry(1, 3), cyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  const copies = [];
  const atoms = Array.from({ length: 8 }, V), dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), d = V();
  const cCarbon = new THREE.Color('#3A2A6E'), cHyd = new THREE.Color('#F4EEFF'), cBondH = new THREE.Color('#9d92c6');
  const tmpC = new THREE.Color();

  const x0 = cx(WELL_Z);
  const place = [
    { con: false, pos: new THREE.Vector3(x0 - WELL_U - 0.3, HOVER_Y + 0.8, WELL_Z), col: COL.cyan, opacity: 1 },   // out and up: clear of the path that climbs out of the cyan well
    { con: true, pos: new THREE.Vector3(x0 + WELL_U, HOVER_Y, WELL_Z), col: COL.pink, opacity: 0.78 },
  ];
  for (const p of place) {
    const g = new THREE.Group();
    g.position.copy(p.pos);
    const mk = (geo, n, extra) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, transparent: p.opacity < 1, opacity: p.opacity, ...extra }), n);
      m.frustumCulled = false; g.add(m); return m;
    };
    const sph = mk(sphere, 8, { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
    const bonds = mk(cyl, 8, { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
    // atoms: a fresnel rim in the copy's colour (so the dark carbons read against the night); hydrogens glow a little
    const rim = { value: p.col };
    sph.material.onBeforeCompile = (sh) => {
      sh.uniforms.uRim = rim;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
        .replace('#include <emissivemap_fragment>', `float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2);
          totalEmissiveRadiance = uRim * rimF * 0.6 + vColor.rgb * 0.2 * step(0.5, vColor.g);`);
    };
    // bonds glow in their own colour: the emissive map is the instance colour
    bonds.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * 1.15;'); };
    const arcs = new Lines(4 * 48, { width: 3 });
    g.add(arcs.mesh);
    // arcs: the paths of the four end hydrogens over q
    const arcPts = [];
    for (let k = 0; k <= 48; k++) { poseAtoms(k / 48, p.con, atoms); arcPts.push([4, 5, 6, 7].map((i) => atoms[i].clone())); }
    group.add(g);
    copies.push({ ...p, g, sph, bonds, arcs, arcPts, baseY: g.position.y });
  }

  function setBond(m, i, a, b, r, col) {
    d.subVectors(b, a); const len = d.length();
    dummy.position.copy(a).addScaledVector(d, 0.5);
    dummy.quaternion.setFromUnitVectors(up, d.normalize());
    dummy.scale.set(r, len, r); dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col);
  }
  const amber = COL.amber;
  // Visible while the head is in the publications stretch (z -135 .. -177).
  function update(q, t, headZ) {
    const vis = sm((-135 - headZ) / 5) * (1 - sm((-171 - headZ) / 6));
    group.visible = vis > 0.01;
    if (!group.visible) return;
    for (const c of copies) {
      poseAtoms(q, c.con, atoms);
      // tilted back toward the D9 eye (it looks down about 26 degrees), with a slow sway
      c.g.rotation.set(-0.3, (c.con ? -0.16 : 0.16) + 0.22 * Math.sin(t * 0.35 + (c.con ? 1.3 : 0)), 0);
      c.g.position.y = c.baseY + 0.14 * Math.sin(t * 0.5 + (c.con ? 2 : 0));
      c.g.scale.setScalar(SCALE * vis);
      dummy.quaternion.identity();
      for (let i = 0; i < 8; i++) {
        dummy.position.copy(atoms[i]); dummy.scale.setScalar(i < 3 ? 0.38 : 0.22); dummy.updateMatrix();
        c.sph.setMatrixAt(i, dummy.matrix); c.sph.setColorAt(i, i < 3 ? cCarbon : cHyd);
      }
      const ring = tmpC.copy(c.col).multiplyScalar(0.8);
      setBond(c.bonds, 0, atoms[0], atoms[1], 0.075, ring);
      setBond(c.bonds, 1, atoms[0], atoms[2], 0.075, ring);
      // the breaking bond: cyan, amber, pink, gone by q = 0.46
      const k = Math.min(1, q / 0.46), bc = tmpC.clone();
      if (k < 0.5) bc.copy(COL.cyan).lerp(amber, k * 2); else bc.copy(amber).lerp(COL.pink, k * 2 - 1);
      setBond(c.bonds, 2, atoms[1], atoms[2], 0.075 * (1 - sm((k - 0.55) / 0.45)), bc.multiplyScalar(1.3));
      setBond(c.bonds, 3, atoms[0], atoms[3], 0.045, cBondH);
      setBond(c.bonds, 4, atoms[1], atoms[4], 0.045, cBondH); setBond(c.bonds, 5, atoms[1], atoms[5], 0.045, cBondH);
      setBond(c.bonds, 6, atoms[2], atoms[6], 0.045, cBondH); setBond(c.bonds, 7, atoms[2], atoms[7], 0.045, cBondH);
      c.sph.instanceMatrix.needsUpdate = true; c.bonds.instanceMatrix.needsUpdate = true;
      c.sph.instanceColor.needsUpdate = true; c.bonds.instanceColor.needsUpdate = true;
      c.arcs.reset();
      const n = Math.round(q * 48);
      for (let s = 0; s < n; s++) for (let h = 0; h < 4; h++) {
        const a = c.arcPts[s][h], b = c.arcPts[s + 1][h];
        c.arcs.seg(a.x, a.y, a.z, b.x, b.y, b.z, c.col, (c.con ? 0.7 : 0.9) * (0.3 + 0.7 * s / Math.max(1, n)));
      }
      c.arcs.commit();
    }
  }
  function setRes(w, h) { for (const c of copies) c.arcs.mat.uniforms.uRes.value.set(w, h); }
  // Phone window: a level close-up from the valley side, both copies side by side against the far wall and the sky.
  function closeUp(pose) {
    pose.eye[0] = x0; pose.eye[1] = HOVER_Y + 5.4; pose.eye[2] = WELL_Z + 22;      // looks down 14 degrees: the sun stays out of the frame
    pose.tgt[0] = x0; pose.tgt[1] = HOVER_Y; pose.tgt[2] = WELL_Z;
    pose.fov = 40; pose.headZ = -156;
  }
  update(0, 0, -156);
  return { group, update, setRes, closeUp };
}
