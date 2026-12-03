// Esqueleto articulado: juntas, IK de braços e poses
import * as THREE from 'three';
import { MAT, UP, V, addWeight, cloakGeo, crv, deform, glow, lathe, lerp, mk, sanitizeNormals, sstep, taperTube, v2 } from '../motor/util.js';

// ============================================================
//  RIG ARTICULADO — corpo com juntas, braços por IK, poses
// ============================================================
export const M = -1; // lado da mão principal (x negativo = mão direita do personagem)
export function segGeo(len, prof, seg = 18) {
  const pts = prof.slice().reverse().map(([r, t]) => new THREE.Vector2(r, (1 - t) * len));
  const g = new THREE.LatheGeometry(pts, seg); g.translate(0, -len, 0); return g;
}
export const Y0 = .98; // altura do quadril no modelo
export const PIV = .55; // pivô do corpo (rolamento e queda giram em torno da cintura)
export const down = (m, dy = Y0) => { m.position.y -= dy; return m; };

export function weaponGeo(kind) {
  const g = new THREE.Group();
  if (kind === 'greatsword') {
    const bl = new THREE.LatheGeometry(v2([[0, .1], [.03, .14], [.034, 1.0], [.02, 1.17], [0, 1.24]]), 4); bl.scale(1.3, 1, .32);
    g.add(mk(bl, MAT.blade));
    g.add(mk(taperTube(new THREE.QuadraticBezierCurve3(V(-.2, .05, 0), V(0, .12, 0), V(.2, .05, 0)), 14, 7, t => .011 + .01 * Math.sin(t * Math.PI)), MAT.steelDark));
    g.add(mk(new THREE.CylinderGeometry(.019, .021, .26, 8), MAT.leather, [0, -.04, 0]));
    g.add(mk(new THREE.CylinderGeometry(.036, .036, .025, 18), MAT.brass, [0, -.19, 0], [Math.PI / 2, 0, 0]));
    g.userData.reach = 1.24;
  } else if (kind === 'sword') {
    const bl = new THREE.LatheGeometry(v2([[0, .08], [.025, .11], [.026, .7], [0, .82]]), 4); bl.scale(1.25, 1, .3);
    g.add(mk(bl, MAT.rust));
    g.add(mk(new THREE.BoxGeometry(.2, .025, .035), MAT.rust, [0, .07, 0]));
    g.add(mk(new THREE.CylinderGeometry(.017, .017, .16, 6), MAT.leatherDark, [0, -.02, 0]));
    g.userData.reach = .82;
  } else {
    g.add(mk(taperTube(new THREE.LineCurve3(V(0, -.35, 0), V(0, 1.35, 0)), 4, 7, () => .026), MAT.wood));
    const bs = new THREE.Shape(); bs.moveTo(0, -.12); bs.bezierCurveTo(.1, -.14, .24, -.26, .33, -.42); bs.quadraticCurveTo(.52, -.02, .36, .34); bs.bezierCurveTo(.24, .22, .1, .14, 0, .13); bs.closePath();
    const bg = new THREE.ExtrudeGeometry(bs, { depth: .024, bevelEnabled: true, bevelThickness: .008, bevelSize: .012, bevelSegments: 2, curveSegments: 18 }); bg.translate(0, 0, -.012);
    const head = new THREE.Group(); head.position.y = 1.15; g.add(head);
    head.add(mk(bg, MAT.steel)); const b2 = mk(bg, MAT.steel); b2.rotation.y = Math.PI; head.add(b2);
    head.add(mk(new THREE.BoxGeometry(.07, .24, .06), MAT.steelDark));
    head.add(mk(new THREE.ConeGeometry(.025, .16, 6), MAT.steelDark, [0, .2, 0]));
    g.userData.reach = 1.6;
  }
  return g;
}

export function buildRig(o) {
  const A = o.armor, AD = o.armorDS || o.armor, D = o.dark, T = o.trim;
  const root = new THREE.Group(), body = new THREE.Group(), hips = new THREE.Group(), torso = new THREE.Group();
  root.add(body); body.add(hips); hips.add(torso); hips.position.y = Y0 - PIV; body.position.y = PIV * (o.scale || 1); body.scale.setScalar(o.scale || 1);
  const J = { root, body, hips, torso };
  // ---- quadril: cota de malha, escarcelas, tabardo ----
  hips.add(down(mk(deform(lathe([[.24, .66], [.215, .74], [.195, .86], [.178, 1.0]], 30), v => { v.z *= .8; }), o.mail || MAT.mail)));
  for (let i = 0; i < (o.detail ? 3 : 2); i++) {
    const y0 = .99 - i * .07, r = .19 + i * .016;
    hips.add(down(mk(deform(lathe([[r + .018, y0 - .085], [r + .008, y0 - .04], [r, y0]], 26, -1.95, 3.9), v => { v.z *= .82; }), AD)));
  }
  if (o.tabard) { const tab = new THREE.PlaneGeometry(.25, .72, 4, 20); tab.translate(0, -.36, 0); addWeight(tab, (i, p) => -p.getY(i) / .72); hips.add(mk(tab, MAT.tabard, [0, .02, .205], [.06, 0, 0])); }
  // ---- pernas ----
  for (const s of [-1, 1]) {
    const th = new THREE.Group(); th.position.set(.1 * s, 0, 0); hips.add(th);
    th.add(mk(segGeo(.44, [[.086, 0], [.095, .12], [.092, .5], [.08, .85], [.07, 1]]), A));
    const kn = new THREE.Group(); kn.position.set(.01 * s, -.44, .02); th.add(kn);
    kn.add(mk(new THREE.SphereGeometry(.066, 16, 12), A, [0, 0, .012], [0, 0, 0], [1.05, .95, 1.1]));
    if (o.detail) kn.add(mk(new THREE.ConeGeometry(.026, .065, 10), D, [0, 0, .085], [Math.PI / 2, 0, 0]));
    kn.add(mk(segGeo(.42, [[.062, 0], [.07, .1], [.068, .45], [.056, .84], [.061, .94], [.066, 1]]), A));
    kn.add(mk(new THREE.SphereGeometry(.07, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), A, [0, -.525, .06], [0, 0, 0], [.95, .95, 2.1]));
    J[s < 0 ? 'thR' : 'thL'] = th; J[s < 0 ? 'knR' : 'knL'] = kn;
  }
  // ---- tronco ----
  torso.add(down(mk(deform(lathe([[0, .96], [.165, .965], [.16, 1.02], [.168, 1.1], [.2, 1.22], [.213, 1.3], [.2, 1.38], [.15, 1.45], [.08, 1.48], [0, 1.485]], 36), v => {
    v.z *= .74; if (v.z > 0) v.z += .03 * Math.exp(-((v.x / .045) ** 2)) * sstep(1.0, 1.24, v.y) * (1 - sstep(1.4, 1.47, v.y));
  }), A)));
  torso.add(mk(new THREE.TorusGeometry(.173, .016, 8, 32), MAT.leather, [0, .02, 0], [Math.PI / 2, 0, 0], [1, .77, 1]));
  torso.add(down(mk(deform(lathe([[.135, 1.43], [.125, 1.48], [.112, 1.52], [.098, 1.565]], 26), v => { v.z *= .92; }), A)));
  if (T) torso.add(down(mk(deform(lathe([[.172, 1.11], [.176, 1.125]], 32), v => { v.z *= .76; }), T)));
  // ombreiras
  for (const s of [-1, 1]) {
    const big = (s === -M ? 1.14 : 1) * (o.pauldron || 1), pg = new THREE.Group(); pg.position.set(.235 * s, .45, 0); pg.rotation.z = -.42 * s; torso.add(pg);
    for (let k = 0; k < (o.detail ? 3 : 2); k++) {
      const r = (.152 - k * .016) * big, off = [.045 * k * s, -.06 * k, 0];
      pg.add(mk(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI * .56), AD, off, [0, 0, 0], [1, .78, .95]));
      if (k === 0 && T) pg.add(mk(new THREE.TorusGeometry(r * .982, .006, 6, 40), T, [off[0], off[1] - r * .78 * .187, 0], [Math.PI / 2, 0, 0], [1, .95, 1]));
    }
    if (o.spikes && s === -M) for (let k = 0; k < 3; k++) { const c = mk(new THREE.ConeGeometry(.02, .12, 8), D, [-.04 + k * .04, .13, 0]); c.rotation.z = .3 * s; pg.add(c); }
  }
  // braços (o IK define a orientação; aqui só a geometria)
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(.25 * s, .39, 0); torso.add(sh);
    sh.add(mk(segGeo(.27, [[.068, 0], [.066, .3], [.06, .8], [.056, 1]]), A));
    const el = new THREE.Group(); el.position.y = -.27; sh.add(el);
    el.add(mk(new THREE.SphereGeometry(.057, 14, 10), A));
    el.add(mk(segGeo(.25, [[.054, 0], [.058, .2], [.052, .7], [.046, 1]]), A));
    el.add(mk(segGeo(.075, [[.048, 0], [.066, 1]]), AD, [0, -.2, 0]));
    el.add(mk(new THREE.SphereGeometry(.048, 14, 10), D, [0, -.29, 0], [0, 0, 0], [1.05, 1.25, .95]));
    J[s === M ? 'shM' : 'shO'] = sh; J[s === M ? 'elM' : 'elO'] = el;
  }
  // ---- cabeça ----
  const head = new THREE.Group(); head.position.set(0, .685, .01); torso.add(head); J.head = head;
  const eyeMat = glow(o.eye || 0xff5a2a, o.eyeK || 4); J.eyeMat = eyeMat; J.eyeBase = new THREE.Color(o.eye || 0xff5a2a);
  if (o.helm === 'knight') {
    head.add(mk(deform(lathe([[.095, -.12], [.106, -.1], [.118, -.05], [.124, .02], [.12, .08], [.105, .125], [.07, .16], [.03, .175], [0, .18]], 40), v => {
      v.z *= 1.1; if (v.z > 0) { const k = Math.exp(-((v.x / .05) ** 2)); v.z += .018 * Math.exp(-((v.x / .03) ** 2)) * sstep(-.1, .0, v.y) * (1 - sstep(.12, .17, v.y)) + .05 * k * Math.exp(-(((v.y + .035) / .045) ** 2)); }
    }), A));
    for (const s of [-1, 1]) { head.add(mk(new THREE.BoxGeometry(.05, .013, .012), MAT.void, [s * .036, .018, .134], [0, s * .34, 0], 1, false)); head.add(mk(new THREE.BoxGeometry(.044, .007, .01), eyeMat, [s * .036, .018, .137], [0, s * .34, 0], 1, false)); }
    head.add(mk(new THREE.TorusGeometry(.127, .008, 6, 36), T || D, [0, .04, 0], [Math.PI / 2, 0, 0], [1, 1.1, 1]));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, c = mk(new THREE.ConeGeometry(.011, .07 + (i % 2) * .03, 6), T || D, [Math.sin(a) * .127, .07, Math.cos(a) * .14]); c.quaternion.setFromUnitVectors(UP, V(Math.sin(a) * .45, 1, Math.cos(a) * .45).normalize()); head.add(c); }
  } else {
    // elmo de Oco: bacinete aberto, rosto de caveira escura e olhos em brasa
    head.add(mk(lathe([[.105, -.12], [.118, -.05], [.124, .03], [.112, .1], [.07, .155], [0, .17]], 32, .55, Math.PI * 2 - 1.1), AD));
    head.add(mk(new THREE.SphereGeometry(.095, 16, 12), MAT.void, [0, -.01, .015], [0, 0, 0], [1, 1.1, 1], false));
    for (const s of [-1, 1]) head.add(mk(new THREE.SphereGeometry(.011, 8, 6), eyeMat, [s * .032, .012, .105], [0, 0, 0], [1.3, .75, 1], false));
    if (o.horns) for (const s of [-1, 1]) head.add(mk(taperTube(crv([[s * .1, .06, 0], [s * .22, .1, -.02], [s * .3, .24, -.07], [s * .27, .38, -.02], [s * .2, .44, .05]]), 24, 8, t => lerp(.045, .004, t)), MAT.horn));
    if (o.crown) for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, c = mk(new THREE.ConeGeometry(.012, .09 + (i % 2) * .05, 5), D, [Math.sin(a) * .11, .13, Math.cos(a) * .11]); c.quaternion.setFromUnitVectors(UP, V(Math.sin(a) * .3, 1, Math.cos(a) * .3).normalize()); head.add(c); }
  }
  // capa
  if (o.cloak) torso.add(down(mk(cloakGeo({ w0: .25, w1: o.cloakW || .58, top: 1.47, len: o.cloakLen || 1.43, arc: 1.82, trail: .26 }), o.cloak, [0, 0, -.02])));
  // arma
  const wpn = weaponGeo(o.weapon); torso.add(wpn); J.wpn = wpn;
  root.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
  sanitizeNormals(root);
  J.reach = wpn.userData.reach * (o.scale || 1); J.scale = o.scale || 1;
  return J;
}

// ---- IK de dois ossos no espaço do tronco ----
export const _ik = { d: V(), p: V(), e: V(), q: new THREE.Quaternion(), qi: new THREE.Quaternion(), DOWN: V(0, -1, 0) };
export function solveArm(sh, el, target, pole, a = .27, b = .29) {
  const S = sh.position, d = _ik.d.subVectors(target, S); let L = d.length();
  L = Math.min(Math.max(L, Math.abs(a - b) + .01), a + b - .005); d.normalize();
  const ca = (a * a + L * L - b * b) / (2 * a * L), al = Math.acos(Math.min(1, Math.max(-1, ca)));
  const p = _ik.p.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  const E = _ik.e.copy(S).addScaledVector(d, a * Math.cos(al)).addScaledVector(p, a * Math.sin(al));
  const ud = V().subVectors(E, S).normalize();
  sh.quaternion.setFromUnitVectors(_ik.DOWN, ud);
  const T = V().copy(S).addScaledVector(d, L), fd = V().subVectors(T, E).normalize();
  _ik.q.setFromUnitVectors(_ik.DOWN, fd); _ik.qi.copy(sh.quaternion).invert(); el.quaternion.copy(_ik.qi.multiply(_ik.q));
}

// ---- poses (coordenadas no espaço do tronco; M = lado da mão principal) ----
export const P = (o) => Object.assign({ grip: V(M * .06, .1, .4), blade: V(0, .55, .85), off: null, tx: 0, ty: 0, tz: 0, hip: 0, crouch: 0 }, o);
export const POSE = {
  guard: P({}),
  run: P({ grip: V(M * .26, .0, .2), blade: V(M * .25, -.35, .9), tx: .18 }),
  slash1a: P({ grip: V(M * .4, .34, .08), blade: V(M * .9, .35, -.35), ty: M * .6 }),
  slash1b: P({ grip: V(-M * .3, .22, .34), blade: V(-M * .85, .08, .5), ty: -M * .65 }),
  slash2a: P({ grip: V(M * .08, .78, -.02), blade: V(M * .15, .55, -.82), tx: -.2 }),
  slash2b: P({ grip: V(0, .05, .5), blade: V(0, -.6, .8), tx: .35, crouch: .06 }),
  heavyA: P({ grip: V(M * .05, .86, -.12), blade: V(M * .1, .35, -.93), tx: -.32, crouch: .02 }),
  heavyB: P({ grip: V(0, -.04, .55), blade: V(0, -.78, .62), tx: .52, crouch: .16 }),
  block: P({ grip: V(M * .08, .45, .34), blade: V(-M * .96, .14, .22) }),
  roll: P({ grip: V(M * .2, .1, .3), blade: V(M * .3, -.2, .9), tx: .5 }),
  hurt: P({ grip: V(M * .15, .2, .3), blade: V(M * .2, .6, .7), tx: -.3 }),
  heal: P({ grip: V(M * .28, -.08, .22), blade: V(M * .25, -.75, .6), off: V(-M * .02, .62, .2) }),
  kindle: P({ grip: V(0, .08, .55), blade: V(0, -.3, .95), tx: .35, crouch: .1 }),
  dead: P({ grip: V(M * .3, -.2, .2), blade: V(M * .5, -.6, .6), tx: .9, crouch: .45 }),
  // inimigos (uma mão; a outra solta)
  eIdle: P({ grip: V(M * .3, -.18, .12), blade: V(M * .25, -.5, .82), off: V(-M * .3, -.22, .05) }),
  eWind: P({ grip: V(M * .32, .62, -.1), blade: V(M * .3, .7, -.65), off: V(-M * .3, .05, .2), ty: M * .3, tx: -.15 }),
  eStrike: P({ grip: V(-M * .15, .1, .5), blade: V(-M * .3, -.45, .85), off: V(-M * .3, -.2, .05), ty: -M * .35, tx: .3 }),
  // chefe (machado a duas mãos)
  bIdle: P({ grip: V(M * .1, .02, .4), blade: V(M * .25, .7, .65) }),
  bSweepA: P({ grip: V(M * .45, .38, -.05), blade: V(M * .9, .25, -.4), ty: M * .75, tx: -.05 }),
  bSweepB: P({ grip: V(-M * .4, .22, .3), blade: V(-M * .9, .05, .45), ty: -M * .8, tx: .1 }),
  bSlamA: P({ grip: V(0, .95, -.08), blade: V(0, .3, -.95), tx: -.35 }),
  bSlamB: P({ grip: V(0, -.1, .6), blade: V(0, -.85, .5), tx: .6, crouch: .2 }),
};
export function mixPose(a, b, k, out = P({})) {
  out.grip.lerpVectors(a.grip, b.grip, k); out.blade.lerpVectors(a.blade, b.blade, k).normalize();
  out.off = (a.off || b.off) ? V().lerpVectors(a.off || a.grip.clone().addScaledVector(a.blade, -.12), b.off || b.grip.clone().addScaledVector(b.blade, -.12), k) : null;
  for (const key of ['tx', 'ty', 'tz', 'hip', 'crouch']) out[key] = lerp(a[key], b[key], k);
  return out;
}
export const _q = new THREE.Quaternion(), _poleM = V(M * .9, -.6, -.5).normalize(), _poleO = V(-M * .9, -.6, -.5).normalize();
export function applyPose(J, pose, loco, t) {
  // tronco
  J.torso.rotation.set(pose.tx + loco.lean, pose.ty, pose.tz + loco.sway);
  J.head.rotation.set(-pose.tx * .4, -pose.ty * .35, 0);
  J.hips.position.y = Y0 - PIV - pose.crouch - loco.bob;
  // arma: mão principal no cabo, lâmina na direção da pose
  solveArm(J.shM, J.elM, pose.grip, _poleM);
  J.wpn.position.copy(pose.grip); J.wpn.quaternion.setFromUnitVectors(UP, pose.blade);
  const offT = pose.off || V().copy(pose.grip).addScaledVector(pose.blade, -.12);
  solveArm(J.shO, J.elO, offT, _poleO);
  // pernas
  J.thL.rotation.x = loco.thL - pose.crouch * 1.4; J.thR.rotation.x = loco.thR - pose.crouch * 1.4;
  J.knL.rotation.x = loco.knL + pose.crouch * 2.6; J.knR.rotation.x = loco.knR + pose.crouch * 2.6;
}
