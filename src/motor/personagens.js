// Personagens modelados proceduralmente
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT, R, UP, V, addWeight, cloakGeo, crv, deform, glow, hoodRim, lathe, lerp, limb, mk, nz, rimify, sanitizeNormals, sstep, taperTube, v2 } from './util.js';
import { scene } from './cena.js';
import { world } from './mundo.js';

// ============================================================
//  PERSONAGENS — modelados proceduralmente, peça por peça
// ============================================================
export const CH = {};
export function fist(p, mat, s = [1, .95, 1.2], r = .048) { return mk(new THREE.SphereGeometry(r, 16, 12), mat, p, [0, 0, 0], s); }
export function chainLinks(curve, mat, size = .025) {
  const L = curve.getLength(), n = Math.max(4, Math.floor(L / (size * 1.55))), im = new THREE.InstancedMesh(new THREE.TorusGeometry(size, size * .28, 6, 12), mat, n);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), p = curve.getPointAt(t), tg = curve.getTangentAt(t);
    q.setFromUnitVectors(UP, tg); q2.setFromAxisAngle(UP, i % 2 ? Math.PI / 2 : 0); q.multiply(q2);
    mt.compose(p, q, V(1, 1.55, 1)); im.setMatrixAt(i, mt);
  }
  im.castShadow = true; return im;
}

// ---------------- 1. DAMA YSOLT KARROW — A JURAMENTADA ----------------
export function buildKnight() {
  const g = new THREE.Group(), S = MAT.steel, D = MAT.steelDark, B = MAT.brass;
  // pernas
  for (const s of [-1, 1]) {
    const hip = V(.1 * s, .98, 0), knee = V(.13 * s, .54, .04), ank = V(.14 * s, .1, 0);
    g.add(limb(hip, knee, [[.086, 0], [.096, .12], [.093, .5], [.081, .85], [.07, 1]], S));
    g.add(limb(knee, ank, [[.062, 0], [.07, .1], [.069, .45], [.056, .84], [.061, .94], [.066, 1]], S));
    g.add(mk(new THREE.SphereGeometry(.068, 20, 14), S, [knee.x, knee.y, knee.z + .012], [0, 0, 0], [1.05, .95, 1.1]));
    g.add(mk(new THREE.ConeGeometry(.028, .07, 12), D, [knee.x, knee.y, knee.z + .085], [Math.PI / 2, 0, 0]));
    g.add(mk(new THREE.CylinderGeometry(.078, .078, .1, 16, 1, true, s > 0 ? Math.PI * .2 : Math.PI * 1.3, Math.PI * .5), MAT.steelDS, knee));
    g.add(mk(new THREE.SphereGeometry(.07, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), S, [ank.x, .015, .06], [0, 0, 0], [.95, .95, 2.1]));
    for (let k = 0; k < 3; k++) g.add(mk(new THREE.SphereGeometry(.072 - k * .002, 20, 6, 0, Math.PI * 2, 0, Math.PI * .22), D, [ank.x, .015 + .02, .02 + k * .05], [-.5, 0, 0], [.95, .9, 1.25]));
  }
  // saia de cota e escarcelas
  g.add(mk(deform(lathe([[.24, .66], [.215, .74], [.195, .86], [.178, 1.0]], 36), v => { v.z *= .8; }), MAT.mail));
  for (let i = 0; i < 3; i++) {
    const y0 = .99 - i * .07, r = .19 + i * .016;
    g.add(mk(deform(lathe([[r + .018, y0 - .085], [r + .008, y0 - .04], [r, y0]], 32, -1.95, 3.9), v => { v.z *= .82; }), MAT.steelDS));
    if (i === 2) g.add(mk(deform(lathe([[r + .024, y0 - .09], [r + .02, y0 - .078]], 32, -1.95, 3.9), v => { v.z *= .82; }), MAT.brass));
  }
  // tabardo com brasão
  const tab = new THREE.PlaneGeometry(.25, .78, 4, 24); tab.translate(0, -.39, 0);
  addWeight(tab, (i, p) => -p.getY(i) / .78);
  g.add(mk(tab, MAT.tabard, [0, 1.0, .205], [.06, 0, 0]));
  // peitoral com quilha
  const torso = deform(lathe([[0, .96], [.165, .965], [.16, 1.02], [.168, 1.1], [.2, 1.22], [.213, 1.3], [.2, 1.38], [.15, 1.45], [.08, 1.48], [0, 1.485]], 44), v => {
    v.z *= .74; if (v.z > 0) v.z += .03 * Math.exp(-((v.x / .045) ** 2)) * sstep(1.0, 1.24, v.y) * (1 - sstep(1.4, 1.47, v.y));
  });
  g.add(mk(torso, S));
  g.add(mk(deform(lathe([[.172, 1.11], [.176, 1.125]], 40), v => { v.z *= .76; }), B));
  g.add(mk(new THREE.TorusGeometry(.173, .016, 8, 40), MAT.leather, [0, 1.0, 0], [Math.PI / 2, 0, 0], [1, .77, 1]));
  g.add(mk(new THREE.BoxGeometry(.05, .045, .02), B, [0, 1.0, .14]));
  g.add(mk(deform(lathe([[.135, 1.43], [.125, 1.48], [.112, 1.52], [.098, 1.565]], 32), v => { v.z *= .92; }), S));
  g.add(mk(deform(lathe([[.13, 1.49], [.128, 1.5]], 32), v => { v.z *= .92; }), B));
  // ombreiras (esquerda maior, com espigão)
  for (const s of [-1, 1]) {
    const big = s < 0 ? 1.16 : 1, pg = new THREE.Group(); pg.position.set(.235 * s, 1.43, 0); pg.rotation.z = -.42 * s; g.add(pg);
    for (let k = 0; k < 3; k++) {
      const r = (.152 - k * .016) * big, o = [.045 * k * s, -.06 * k, 0];
      pg.add(mk(new THREE.SphereGeometry(r, 36, 16, 0, Math.PI * 2, 0, Math.PI * .56), MAT.steelDS, o, [0, 0, 0], [1, .78, .95]));
      if (k === 0) pg.add(mk(new THREE.TorusGeometry(r * .982, .006, 6, 48), B, [o[0], o[1] - r * .78 * .187, 0], [Math.PI / 2, 0, 0], [1, .95, 1]));
    }
    if (s < 0) pg.add(mk(new THREE.ConeGeometry(.022, .13, 10), D, [0, .16, 0], [0, 0, .25]));
  }
  // braços apoiados no pomo da espada
  const arms = [{ s: -1, sh: V(-.25, 1.37, 0), el: V(-.31, 1.13, .12), wr: V(-.07, 1.085, .36), hd: V(-.006, 1.085, .42) },
                { s: 1, sh: V(.25, 1.37, 0), el: V(.31, 1.17, .1), wr: V(.07, 1.18, .37), hd: V(.006, 1.18, .42) }];
  for (const a of arms) {
    g.add(limb(a.sh, a.el, [[.068, 0], [.066, .3], [.06, .8], [.056, 1]], S));
    g.add(mk(new THREE.SphereGeometry(.058, 16, 12), S, a.el));
    const cp = mk(new THREE.ConeGeometry(.032, .09, 10), D, [a.el.x + .045 * a.s, a.el.y, a.el.z - .03]); cp.quaternion.setFromUnitVectors(UP, V(a.s, 0, -.6).normalize()); g.add(cp);
    g.add(limb(a.el, a.wr, [[.054, 0], [.058, .2], [.052, .7], [.046, 1]], S));
    const d = V().subVectors(a.wr, a.el).normalize();
    g.add(limb(a.wr.clone().addScaledVector(d, -.035), a.wr.clone().addScaledVector(d, .035), [[.048, 0], [.066, 1]], MAT.steelDS));
    g.add(fist(a.hd, S, [1.05, .95, 1.25]));
    for (let k = 0; k < 3; k++) g.add(mk(new THREE.TorusGeometry(.04, .007, 6, 16, Math.PI), S, [a.hd.x, a.hd.y + .03 - k * .025, a.hd.z + .01], [0, 0, 0], [1.1, 1, 1.3]));
  }
  // montante fincado
  const sw = new THREE.Group(); sw.position.set(0, 0, .42); g.add(sw);
  const bl = new THREE.LatheGeometry(v2([[0, -.12], [.02, -.06], [.03, .05], [.034, .86], [.04, .97], [0, .975]]), 4); bl.scale(1.3, 1, .32);
  sw.add(mk(bl, MAT.blade));
  sw.add(mk(taperTube(new THREE.QuadraticBezierCurve3(V(-.21, .93, 0), V(0, 1.02, 0), V(.21, .93, 0)), 16, 8, t => .011 + .011 * Math.sin(t * Math.PI)), D));
  sw.add(mk(new THREE.BoxGeometry(.06, .05, .045), D, [0, .985, 0]));
  sw.add(mk(new THREE.CylinderGeometry(.019, .021, .26, 10), MAT.leather, [0, 1.12, 0]));
  sw.add(mk(new THREE.CylinderGeometry(.04, .04, .028, 24), B, [0, 1.29, 0], [Math.PI / 2, 0, 0]));
  sw.add(mk(new THREE.TorusGeometry(.04, .007, 8, 24), B, [0, 1.29, 0]));
  const gem = glow(0xff2030, 3); sw.add(mk(new THREE.SphereGeometry(.015, 12, 8), gem, [0, 1.29, .018]));
  // elmo com quilha, fenda e coroa de espinhos
  const hg = deform(lathe([[.095, -.12], [.106, -.1], [.118, -.05], [.124, .02], [.12, .08], [.105, .125], [.07, .16], [.03, .175], [0, .18]], 48), v => {
    v.z *= 1.1;
    if (v.z > 0) {
      const k = Math.exp(-((v.x / .05) ** 2));
      v.z += .018 * Math.exp(-((v.x / .03) ** 2)) * sstep(-.1, .0, v.y) * (1 - sstep(.12, .17, v.y));
      v.z += .05 * k * Math.exp(-(((v.y + .035) / .045) ** 2));
    }
  });
  const head = new THREE.Group(); head.position.set(0, 1.665, .01); g.add(head);
  head.add(mk(hg, S));
  head.add(mk(deform(lathe([[.128, .028], [.131, .036], [.128, .044]], 40, -1.25, 2.5), v => { v.z *= 1.1; }), D));
  const eyeMat = glow(0xff5a2a, .2);
  for (const s of [-1, 1]) {
    head.add(mk(new THREE.BoxGeometry(.05, .013, .012), MAT.void, [s * .036, .018, .134], [0, s * .34, 0], 1, false));
    head.add(mk(new THREE.BoxGeometry(.044, .007, .01), eyeMat, [s * .036, .018, .137], [0, s * .34, 0], 1, false));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) head.add(mk(new THREE.BoxGeometry(.004, .018, .012), MAT.void, [s * (.045 + c * .011), -.045 - r * .026, .118 - c * .008], [0, s * (.45 + c * .12), 0], 1, false));
  }
  const fin = new THREE.Shape(); fin.moveTo(.1, .09); fin.quadraticCurveTo(.07, .2, -.04, .235); fin.quadraticCurveTo(-.12, .22, -.14, .1); fin.lineTo(-.1, .1); fin.quadraticCurveTo(-.05, .17, .06, .1); fin.closePath();
  const fg = new THREE.ExtrudeGeometry(fin, { depth: .012, bevelEnabled: false, curveSegments: 12 }); fg.translate(0, 0, -.006); fg.rotateY(-Math.PI / 2);
  head.add(mk(fg, S));
  head.add(mk(new THREE.TorusGeometry(.127, .008, 6, 40), B, [0, .04, 0], [Math.PI / 2, 0, 0], [1, 1.1, 1]));
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2, c = mk(new THREE.ConeGeometry(.011, .065 + (i % 2) * .03, 6), B, [Math.sin(a) * .127, .07, Math.cos(a) * .14]);
    c.quaternion.setFromUnitVectors(UP, V(Math.sin(a) * .45, 1, Math.cos(a) * .45).normalize()); head.add(c);
  }
  // capa carmesim + fita do elmo
  g.add(mk(cloakGeo({ w0: .25, w1: .58, top: 1.47, len: 1.43, arc: 1.82, trail: .26 }), MAT.cloak, [0, 0, -.02]));
  const rib = new THREE.PlaneGeometry(.07, .7, 2, 16); rib.translate(0, -.35, 0); addWeight(rib, (i, p) => -p.getY(i) / .7 + .2);
  g.add(mk(rib, MAT.cloak, [0, 1.8, -.12], [.35, 0, 0]));
  return { group: g, eyes: eyeMat, gem, update() { } };
}

// ---------------- 2. IRMÃO ODERIC — O PORTADOR DA LANTERNA ----------------
export function buildMonk() {
  const g = new THREE.Group();
  const hunch = v => { if (v.y > .85) { const k = v.y - .85; v.z += k * k * .55; v.y -= k * k * .1; } };
  const jag = (v, s, d) => { if (v.y < .03) v.y += d * Math.max(0, nz(Math.atan2(v.x, v.z) * 5, s)) + .01; };
  g.add(mk(deform(lathe([[.42, 0], [.37, .25], [.3, .55], [.24, .82], [.21, 1.0], [.23, 1.2], [.25, 1.34], [.2, 1.44], [.1, 1.5], [0, 1.52]], 72), v => {
    const a = Math.atan2(v.x, v.z), f = 1 + .075 * Math.sin(a * 9 + v.y * 1.3) * sstep(1.15, .15, v.y) + .03 * nz(a * 2, v.y * 3);
    v.x *= f; v.z *= f * .82; jag(v, 1.7, .09); hunch(v);
  }), MAT.robe));
  g.add(mk(deform(lathe([[.37, 1.0], [.34, 1.12], [.28, 1.3], [.21, 1.42], [.13, 1.5], [.115, 1.535]], 60), v => {
    const a = Math.atan2(v.x, v.z), f = 1 + .1 * Math.sin(a * 7 + 1) * sstep(1.35, 1.0, v.y);
    v.x *= f; v.z *= f * .82; if (v.y < 1.02) v.y += .08 * Math.max(0, nz(a * 4, 3.3)); hunch(v);
  }), MAT.robeDark));
  // capuz profundo com rosto cego (venda), barba e borda enrolada
  const hp = [0, 1.6, .2], hr = [.38, 0, 0], hs = [1.05, 1.12, 1.25], ps = Math.PI / 2 + .95, pl = Math.PI * 2 - 1.9, tl = Math.PI * .8;
  g.add(mk(new THREE.SphereGeometry(.17, 40, 26, ps, pl, 0, tl), MAT.robeDark, hp, hr, hs));
  g.add(hoodRim(.17, ps, pl, tl, hp, hr, hs, MAT.robeDark, .016));
  g.add(mk(new THREE.ConeGeometry(.09, .22, 16), MAT.robeDark, [0, 1.68, .02], [-1.1, 0, 0]));
  g.add(mk(new THREE.SphereGeometry(.13, 16, 12), MAT.void, [0, 1.6, .16], [0, 0, 0], 1, false));
  const face = new THREE.Group(); face.position.set(0, 1.56, .225); face.rotation.x = .38; g.add(face);
  face.add(mk(new THREE.SphereGeometry(.072, 28, 20), MAT.skin, [0, 0, 0], [0, 0, 0], [.92, 1.18, 1]));
  face.add(mk(new THREE.ConeGeometry(.014, .045, 10), MAT.skin, [0, -.012, .072], [1.2, 0, 0]));
  face.add(mk(new THREE.TorusGeometry(.073, .013, 8, 30, Math.PI * 1.15), MAT.bandage, [0, .026, 0], [Math.PI / 2, 0, -Math.PI * .075 + Math.PI], [1, .95, 1.5]));
  face.add(mk(lathe([[.0, -.21], [.035, -.18], [.06, -.11], [.068, -.05], [.06, -.02]], 20, -1.7, 3.4), MAT.beard, [0, -.02, .022], [-.15, 0, 0], [1, 1, .7]));
  const eyeMat = glow(0xff8a2a, 0);
  // corda e contas
  g.add(mk(new THREE.TorusGeometry(.215, .017, 8, 40), MAT.rope, [0, 1.0, .02], [Math.PI / 2, 0, 0], [1, .84, 1]));
  for (const s of [-1, 1]) g.add(mk(taperTube(crv([[.07 * s, .99, .19], [.09 * s, .8, .23], [.08 * s, .58, .22]]), 10, 6, () => .013), MAT.rope));
  // corrente atravessada no peito
  g.add(chainLinks(crv([[-.22, 1.4, .26], [-.05, 1.24, .34], [.15, 1.06, .3], [.25, .96, .08], [.2, .92, -.15]]), MAT.steelDark, .024));
  // braços (mangas largas)
  const arms = [{ sh: V(.21, 1.37, .14), el: V(.33, 1.08, .12), wr: V(.35, 1.2, .25), hd: V(.36, 1.22, .28) },
                { sh: V(-.21, 1.37, .14), el: V(-.3, 1.05, .14), wr: V(-.22, .9, .28), hd: V(-.2, .87, .31) }];
  for (const a of arms) {
    g.add(limb(a.sh, a.el, [[.075, 0], [.088, 1]], MAT.robe));
    g.add(mk(new THREE.SphereGeometry(.085, 12, 10), MAT.robe, a.el));
    g.add(limb(a.el, a.wr, [[.085, 0], [.12, .85], [.13, 1]], MAT.robe));
    g.add(fist(a.hd, MAT.bandage, [1, 1, 1.15], .042));
  }
  // contas na mão esquerda
  const bc = crv([[-.2, .87, .31], [-.22, .72, .34], [-.18, .62, .33], [-.14, .7, .31], [-.17, .86, .3]]);
  for (let i = 0; i < 16; i++) g.add(mk(new THREE.SphereGeometry(.013, 8, 6), MAT.wood, bc.getPointAt(i / 15)));
  g.add(mk(new THREE.BoxGeometry(.018, .05, .008), MAT.bone, [-.18, .58, .33]));
  // cajado com gancho
  g.add(mk(taperTube(crv([[.36, -.02, .28], [.362, 1.0, .28], [.358, 2.02, .28], [.36, 2.19, .31], [.36, 2.22, .45], [.36, 2.12, .56]]), 40, 8, t => lerp(.022, .014, t)), MAT.wood));
  // lanterna pendurada
  const lp = new THREE.Group(); lp.position.set(.36, 2.11, .56); g.add(lp);
  lp.add(chainLinks(crv([[0, 0, 0], [0, -.09, 0], [0, -.17, 0]]), MAT.steelDark, .016));
  const lb = new THREE.Group(); lb.position.y = -.33; lp.add(lb);
  lb.add(mk(lathe([[.075, .1], [.06, .13], [.02, .17], [.0, .18]], 6, 0), MAT.steelDark));
  lb.add(mk(new THREE.TorusGeometry(.02, .005, 6, 12), MAT.steelDark, [0, .19, 0]));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .52; lb.add(mk(new THREE.BoxGeometry(.008, .2, .008), MAT.steelDark, [Math.sin(a) * .066, 0, Math.cos(a) * .066])); }
  lb.add(mk(new THREE.CylinderGeometry(.075, .06, .025, 6), MAT.steelDark, [0, -.1, 0]));
  lb.add(mk(new THREE.CylinderGeometry(.06, .06, .18, 6, 1, true), MAT.glass, [0, 0, 0], [0, 0, 0], 1, false));
  const flame = glow(0xffa04a, 5); lb.add(mk(new THREE.SphereGeometry(.022, 10, 8), flame, [0, -.01, 0], [0, 0, 0], [1, 1.7, 1], false));
  const L = new THREE.PointLight(0xff9a4a, 1.3, 0, 2); L.position.set(0, -.01, 0); lb.add(L);
  world.fires.push({ L, base: 1.3, seed: 3.3 });
  return { group: g, eyes: eyeMat, update(t) { lp.rotation.z = Math.sin(t * 1.1) * .07; lp.rotation.x = Math.sin(t * .8 + 1) * .05; } };
}

// ---------------- 3. MAEVE CINZARRA — A VIDENTE DE OSSO ----------------
export function buildSeer() {
  const g = new THREE.Group();
  g.add(mk(deform(lathe([[.38, 0], [.3, .35], [.22, .7], [.16, .95], [.15, 1.05], [.18, 1.22], [.2, 1.34], [.17, 1.43], [.08, 1.5], [0, 1.52]], 72), v => {
    const a = Math.atan2(v.x, v.z), f = 1 + .06 * Math.sin(a * 12 + v.y * .8) * sstep(1.0, .1, v.y);
    v.x *= f; v.z *= f * .85; if (v.z < 0) v.z -= (Math.max(0, .55 - v.y) ** 2) * 1.5 * Math.min(1, -v.z * 4);
    if (v.y < .03) v.y += .06 * Math.max(0, nz(a * 5, 8.8));
  }), MAT.seer));
  // corpete de couro + costelas de osso
  g.add(mk(deform(lathe([[.158, 1.0], [.163, 1.1], [.188, 1.22], [.203, 1.32], [.192, 1.38]], 40, -1.55, 3.1), v => { v.z *= .87; }), MAT.leatherDark));
  for (let i = 0; i < 4; i++) {
    const y = 1.13 + i * .055, r = .175 + i * .012, pts = [];
    for (let k = 0; k <= 8; k++) { const a = -1.15 + k / 8 * 2.3; pts.push([Math.sin(a) * (r + .012), y - Math.cos(a * .9) * .015 * (1 - Math.abs(a)), Math.cos(a) * (r + .012) * .87]); }
    g.add(mk(taperTube(crv(pts), 24, 6, t => .004 + .003 * Math.sin(t * Math.PI)), MAT.bone));
  }
  g.add(mk(new THREE.BoxGeometry(.018, .22, .012), MAT.bone, [0, 1.22, .2]));
  // manto de penas
  const feather = new THREE.SphereGeometry(1, 8, 6); feather.translate(0, -1, 0); feather.scale(.022, .13, .006);
  const rows = [[1.48, .15, 26], [1.43, .18, 30], [1.37, .215, 34], [1.31, .245, 36]], tot = rows.reduce((s, r) => s + r[2], 0);
  const fm = new THREE.InstancedMesh(feather, MAT.feather, tot), mt = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
  rows.forEach(([y, r, n], ri) => {
    for (let i = 0; i < n; i++) {
      const a = -2.75 + i / (n - 1) * 5.5; if (Math.abs(a) < .5) { fm.count--; continue; }
      q.setFromEuler(new THREE.Euler(-(.35 + ri * .12 + R(-.08, .08)), a, R(-.15, .15), 'YXZ'));
      mt.compose(V(Math.sin(a) * r, y, Math.cos(a) * r * .87), q, V(1, R(.85, 1.25), 1)); fm.setMatrixAt(k++, mt);
    }
  });
  fm.count = k; fm.castShadow = true; g.add(fm);
  // capuz, máscara de porcelana e galhada
  { const hp = [0, 1.635, -.005], hr = [.15, 0, 0], hs = [1, 1.15, 1.2], ps = Math.PI / 2 + .8, pl = Math.PI * 2 - 1.6, tl = Math.PI * .8;
    g.add(mk(new THREE.SphereGeometry(.15, 40, 26, ps, pl, 0, tl), MAT.seer, hp, hr, hs)); g.add(hoodRim(.15, ps, pl, tl, hp, hr, hs, MAT.seer, .014)); }
  g.add(mk(new THREE.SphereGeometry(.12, 16, 12), MAT.void, [0, 1.63, -.01], [0, 0, 0], 1, false));
  g.add(mk(new THREE.SphereGeometry(.088, 36, 28, Math.PI / 2 - 1.3, 2.6, .1 * Math.PI, .8 * Math.PI), MAT.porcelain, [0, 1.625, .065], [0, 0, 0], [1, 1.28, .62]));
  const eyeMat = glow(0x7fe6ff, 4.5);
  for (const s of [-1, 1]) {
    g.add(mk(new THREE.SphereGeometry(.017, 12, 8), MAT.void, [s * .031, 1.648, .113], [0, 0, s * .25], [1.5, .6, .4], false));
    g.add(mk(new THREE.SphereGeometry(.0055, 8, 6), eyeMat, [s * .031, 1.648, .12], [0, 0, 0], 1, false));
  }
  const ant = [];
  for (const s of [-1, 1]) {
    const main = crv([[s * .055, 1.73, -.02], [s * .11, 1.86, -.04], [s * .2, 2.0, -.02], [s * .24, 2.15, .03], [s * .21, 2.28, .02]]);
    ant.push(taperTube(main, 24, 7, t => lerp(.017, .004, t)));
    [[.35, [s * .04, .12, .07]], [.58, [s * .1, .1, .06]], [.8, [-s * .03, .12, .05]], [.5, [s * .02, .05, -.1]]].forEach(([t, d]) => {
      const p0 = main.getPointAt(t), p1 = p0.clone().add(V(d[0] * .5, d[1] * .6, d[2] * .5)), p2 = p0.clone().add(V(...d));
      ant.push(taperTube(new THREE.CatmullRomCurve3([p0, p1, p2]), 10, 6, u => lerp(.009, .003, u)));
    });
  }
  g.add(mk(mergeGeometries(ant), MAT.bone));
  // braços: esquerdo no cajado, direito oferecendo o presságio
  const arms = [{ sh: V(-.19, 1.4, 0), el: V(-.3, 1.24, .14), wr: V(-.31, 1.43, .3), hd: V(-.325, 1.455, .335) },
                { sh: V(.19, 1.4, 0), el: V(.27, 1.17, .16), wr: V(.25, 1.17, .4), hd: V(.25, 1.165, .45) }];
  arms.forEach((a, i) => {
    g.add(limb(a.sh, a.el, [[.068, 0], [.074, 1]], MAT.seer));
    g.add(mk(new THREE.SphereGeometry(.072, 12, 10), MAT.seer, a.el));
    g.add(limb(a.el, a.wr, [[.074, 0], [.14, .85], [.155, 1]], MAT.seer));
    if (i === 0) g.add(fist(a.hd, MAT.leatherDark, [1, 1, 1.1], .038));
    else g.add(mk(new THREE.BoxGeometry(.075, .02, .1), MAT.leatherDark, a.hd, [-.15, 0, 0]));
  });
  // cajado trançado com cristal
  const x0 = -.33, z0 = .35;
  class Helix extends THREE.Curve { constructor(ph) { super(); this.ph = ph; } getPoint(t, o = V()) { return o.set(x0 + Math.cos(t * 38 + this.ph) * .014, -.02 + t * 2.08, z0 + Math.sin(t * 38 + this.ph) * .014); } }
  g.add(mk(mergeGeometries([taperTube(new Helix(0), 120, 6, () => .013), taperTube(new Helix(Math.PI), 120, 6, () => .013)]), MAT.wood));
  const cage = [];
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4; cage.push(taperTube(crv([[x0, 2.05, z0], [x0 + Math.sin(a) * .08, 2.17, z0 + Math.cos(a) * .08], [x0 + Math.sin(a) * .06, 2.3, z0 + Math.cos(a) * .06], [x0 + Math.sin(a + .6) * .015, 2.38, z0 + Math.cos(a + .6) * .015]]), 16, 5, t => lerp(.011, .003, t))); }
  g.add(mk(mergeGeometries(cage), MAT.bone));
  const crystalMat = glow(0x7fd8ff, 4);
  const crystal = mk(new THREE.OctahedronGeometry(.045, 0), crystalMat, [x0, 2.19, z0], [0, 0, 0], [1, 1.7, 1], false); g.add(crystal);
  const L = new THREE.PointLight(0x76d0ff, 1.4, 0, 2); L.position.set(x0, 2.19, z0); g.add(L);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; g.add(mk(new THREE.CylinderGeometry(.0015, .0015, .12, 3), MAT.void, [x0 + Math.sin(a) * .07, 1.99, z0 + Math.cos(a) * .07], [0, 0, 0], 1, false)); g.add(mk(new THREE.CylinderGeometry(.008, .006, .05, 6), MAT.bone, [x0 + Math.sin(a) * .07, 1.91, z0 + Math.cos(a) * .07])); }
  // orbe e lascas de osso sobre a palma
  const orbG = new THREE.Group(); orbG.position.set(.25, 1.29, .45); g.add(orbG);
  orbG.add(mk(new THREE.SphereGeometry(.028, 16, 12), glow(0x9ff0ff, 5), [0, 0, 0], [0, 0, 0], 1, false));
  const shards = [];
  for (let i = 0; i < 4; i++) { const s = mk(new THREE.TetrahedronGeometry(.017, 0), MAT.bone, [0, 0, 0], [0, 0, 0], [1, 2, 1]); orbG.add(s); shards.push(s); }
  return {
    group: g, eyes: eyeMat, update(t) {
      crystal.rotation.y = t * .6; crystal.position.y = 2.19 + Math.sin(t * 1.4) * .012; L.intensity = 1.4 + Math.sin(t * 3.1) * .25;
      orbG.position.y = 1.29 + Math.sin(t * 1.7) * .015;
      shards.forEach((s, i) => { const a = t * 1.2 + i * Math.PI / 2; s.position.set(Math.cos(a) * .075, Math.sin(a * 1.3 + i) * .025, Math.sin(a) * .075); s.rotation.set(t + i, t * .7, 0); });
    }
  };
}

// ---------------- 4. HROLF TALHAFERRO — O CARRASCO ARREPENDIDO ----------------
export function buildExecutioner() {
  const g = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(1.1); g.add(body);
  const add = m => body.add(m);
  for (const s of [-1, 1]) {
    const hip = V(.12 * s, 1.0, 0), knee = V(.16 * s, .55, .05), ank = V(.18 * s, .14, 0);
    add(limb(hip, knee, [[.1, 0], [.108, .3], [.092, .8], [.085, 1]], MAT.leatherDark));
    add(limb(knee, ank, [[.085, 0], [.08, .5], [.07, 1]], MAT.leatherDark));
    add(mk(new THREE.SphereGeometry(.078, 18, 10, 0, Math.PI * 2, 0, Math.PI * .55), MAT.steelDark, [knee.x, knee.y, knee.z + .02], [Math.PI / 2 - .2, 0, 0], [1, .8, 1]));
    add(mk(lathe([[.085, 0], [.09, .05], [.082, .24], [.098, .3], [.104, .34]], 20, 0), MAT.leather, [ank.x, 0, 0]));
    add(mk(new THREE.SphereGeometry(.09, 16, 10), MAT.leather, [ank.x, .045, .075], [0, 0, 0], [.95, .6, 1.75]));
  }
  // tronco robusto, avental e cintos
  add(mk(deform(lathe([[.21, .95], [.222, 1.05], [.262, 1.2], [.292, 1.32], [.272, 1.43], [.19, 1.51], [.1, 1.55], [0, 1.56]], 44), v => { v.z *= .78; }), MAT.leather));
  add(mk(deform(lathe([[.31, .42], [.27, .7], [.235, .9], [.228, 1.0]], 36, -1.4, 2.8), v => { v.z *= .84; if (v.y < .45) v.y += .05 * Math.max(0, nz(Math.atan2(v.x, v.z) * 6, 2)); }), MAT.leatherDark));
  add(mk(new THREE.TorusGeometry(.228, .026, 8, 40), MAT.leatherDark, [0, 1.0, 0], [Math.PI / 2, 0, 0], [1, .8, 1]));
  add(mk(new THREE.BoxGeometry(.07, .06, .025), MAT.brass, [0, 1.0, .19]));
  for (const s of [-1, 1]) add(mk(new THREE.TorusGeometry(.285, .016, 6, 40), MAT.leatherDark, [0, 1.25, 0], [Math.PI / 2, s * .55, 0], [1, .8, 1]));
  // gola de pele
  const fur = deform(lathe([[.15, 1.5], [.25, 1.44], [.35, 1.37], [.41, 1.43], [.35, 1.53], [.22, 1.59], [.14, 1.57]], 56), v => {
    const a = Math.atan2(v.x, v.z), r = 1 + .14 * Math.abs(nz(a * 7, v.y * 16)); v.x *= r; v.z *= r * .84;
  });
  add(mk(fur, MAT.fur));
  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(.035, .16, 5), MAT.fur, 110), mt = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 110; i++) {
    const a = R(-Math.PI, Math.PI), y = R(1.38, 1.5), r = .36 + (1.5 - y) * .4;
    const p = V(Math.sin(a) * r, y, Math.cos(a) * r * .84), d = V(Math.sin(a), -R(.8, 1.6), Math.cos(a) * .84).normalize();
    q.setFromUnitVectors(UP, d); mt.compose(p, q, V(1, R(.7, 1.3), 1)); tuft.setMatrixAt(i, mt);
  }
  tuft.castShadow = true; add(tuft);
  // elmo-balde com chifres e grade
  const head = new THREE.Group(); head.position.set(0, 1.72, .03); add(head);
  head.add(mk(lathe([[.107, -.13], [.12, -.06], [.126, .04], [.118, .1], [.075, .155], [.0, .166]], 40, .42, Math.PI * 2 - .84), MAT.steelDS));
  head.add(mk(new THREE.SphereGeometry(.11, 14, 10), MAT.void, [0, -.01, 0], [0, 0, 0], 1, false));
  for (let i = 0; i < 5; i++) { const x = -.04 + i * .02; head.add(mk(new THREE.CylinderGeometry(.005, .005, .21, 6), MAT.steelDark, [x, -.02, Math.sqrt(.126 ** 2 - x * x) + .002])); }
  head.add(mk(new THREE.BoxGeometry(.11, .012, .01), MAT.steelDark, [0, .04, .123]));
  const eyeMat = glow(0xff4a1a, 3.2);
  for (const s of [-1, 1]) head.add(mk(new THREE.SphereGeometry(.008, 8, 6), eyeMat, [s * .028, .015, .1], [0, 0, 0], [1.3, .7, 1], false));
  for (const s of [-1, 1]) head.add(mk(taperTube(crv([[s * .1, .06, 0], [s * .22, .1, -.02], [s * .3, .24, -.07], [s * .27, .38, -.02], [s * .2, .44, .05]]), 30, 9, t => lerp(.045, .004, t)), MAT.horn));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; head.add(mk(new THREE.SphereGeometry(.009, 6, 5), MAT.brass, [Math.sin(a) * .124, .085, Math.cos(a) * .124])); }
  // braços e machado no ombro
  const P0 = V(-.08, .92, .45), P1 = V(.42, 1.98, -.35), hd = V().subVectors(P1, P0), at = t => P0.clone().addScaledVector(hd, t);
  const arms = [{ sh: V(.27, 1.44, 0), el: V(.37, 1.18, .12), wr: V(.15, 1.31, .15), hd: at(.39) }, { sh: V(-.27, 1.44, 0), el: V(-.31, 1.12, .15), wr: V(-.045, 1.06, .31), hd: at(.15) }];
  for (const a of arms) {
    add(limb(a.sh, a.el, [[.096, 0], [.09, .6], [.084, 1]], MAT.leather));
    add(mk(new THREE.SphereGeometry(.08, 12, 10), MAT.leather, a.el));
    add(limb(a.el, a.wr, [[.08, 0], [.075, .5], [.064, 1]], MAT.bandage));
    add(fist(a.hd, MAT.steelDark, [1.1, 1, 1.2], .058));
    for (let i = 0; i < 3; i++) add(mk(new THREE.ConeGeometry(.01, .03, 5), MAT.steelDark, [a.hd.x - .02 + i * .02, a.hd.y + .05, a.hd.z + .03]));
  }
  add(mk(taperTube(new THREE.LineCurve3(P0, P1), 4, 8, () => .025), MAT.wood));
  for (let i = 0; i < 4; i++) add(mk(taperTube(new THREE.LineCurve3(at(.55 + i * .03), at(.565 + i * .03)), 1, 8, () => .03), MAT.leatherDark));
  const ax = new THREE.Group(); ax.position.copy(at(.93)); add(ax);
  const Y = hd.clone().normalize(), want = V(.6, 0, -.8), X = want.sub(Y.clone().multiplyScalar(want.dot(Y))).normalize(), Z = V().crossVectors(X, Y);
  ax.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const bs = new THREE.Shape(); bs.moveTo(0, -.1); bs.bezierCurveTo(.1, -.12, .22, -.22, .3, -.36); bs.quadraticCurveTo(.47, -.02, .33, .3); bs.bezierCurveTo(.22, .2, .1, .12, 0, .11); bs.closePath();
  const bg = new THREE.ExtrudeGeometry(bs, { depth: .022, bevelEnabled: true, bevelThickness: .008, bevelSize: .012, bevelSegments: 2, curveSegments: 20 }); bg.translate(0, 0, -.011);
  ax.add(mk(bg, MAT.steel));
  ax.add(mk(new THREE.ConeGeometry(.03, .16, 6), MAT.steelDark, [-.08, 0, 0], [0, 0, Math.PI / 2]));
  ax.add(mk(new THREE.BoxGeometry(.06, .2, .05), MAT.steelDark));
  ax.add(mk(new THREE.ConeGeometry(.022, .12, 6), MAT.steelDark, [0, .15, 0]));
  return { group: g, eyes: eyeMat, update() { } };
}

export function rimCharacters() {
  [['steel', 0x9fb4e0, .55], ['steelDS', 0x9fb4e0, .55], ['steelDark', 0x9fb4e0, .35], ['brass', 0xc0a070, .25], ['leather', 0x8fa0c0, .22], ['leatherDark', 0x8fa0c0, .22], ['fur', 0x8fa0c0, .18],
   ['robe', 0x8fa0c0, .2], ['robeDark', 0x8fa0c0, .16], ['seer', 0x7fb8c8, .22], ['cloak', 0xb0505a, .22], ['feather', 0x8fa0c0, .3], ['horn', 0x8fa0c0, .25], ['bandage', 0x8fa0c0, .12], ['skin', 0x6070a0, .1], ['porcelain', 0x9fb4e0, .2], ['bone', 0x9fb4e0, .2], ['beard', 0x8fa0c0, .15]]
    .forEach(([k, c, v]) => { if (!MAT[k].userData.rim) rimify(MAT[k], c, v); });
}
export function buildCharacters() {
  sanitizeNormals(scene); rimCharacters();
  CH.knight = buildKnight(); CH.knight.group.position.set(0, .4, 0); scene.add(CH.knight.group);
  CH.monk = buildMonk(); CH.monk.group.position.set(-7.6, 0, 2.6); CH.monk.group.rotation.y = .75; scene.add(CH.monk.group);
  CH.seer = buildSeer(); CH.seer.group.position.set(7.8, 0, 2.2); CH.seer.group.rotation.y = -.8; scene.add(CH.seer.group);
  CH.exec = buildExecutioner(); CH.exec.group.position.set(-8.5, 0, -6); CH.exec.group.rotation.y = .55; scene.add(CH.exec.group);
}
