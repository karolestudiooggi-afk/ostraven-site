// Os quatro portadores jogáveis: modelo (o esqueleto articulado vestido com os detalhes da abertura),
// ficha mostrada na tela de escolha e o jeito de lutar de cada um.
import * as THREE from 'three';
import { MAT, R, UP, V, addWeight, crv, deform, glow, hoodRim, lathe, lerp, mk, nz, sstep, taperTube } from '../motor/util.js';
import { chainLinks } from '../motor/personagens.js';
import { M, POSE, Y0, buildRig, down, segGeo } from './rig.js';

const absG = (m) => { const g = new THREE.Group(); g.position.y = -Y0; g.add(m); return g; }; // peças em coordenadas da abertura

// ---------------- modelos ----------------
function modeloYsolt() {
  return buildRig({ armor: MAT.steel, armorDS: MAT.steelDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloak, tabard: true, helm: 'knight', weapon: 'greatsword', detail: 2, eye: 0xff5a2a, eyeK: 4, spikes: true });
}

function modeloHrolf() {
  const J = buildRig({ bare: true, weapon: 'execaxe', detail: 2, scale: 1.1, eye: 0xff4a1a, eyeK: 3.2 });
  const { hips, torso, head } = J;
  for (const s of [-1, 1]) {
    const th = J[s < 0 ? 'thR' : 'thL'], kn = J[s < 0 ? 'knR' : 'knL'];
    th.add(mk(segGeo(.44, [[.1, 0], [.108, .3], [.092, .8], [.085, 1]]), MAT.leatherDark));
    kn.add(mk(new THREE.SphereGeometry(.078, 18, 10, 0, Math.PI * 2, 0, Math.PI * .55), MAT.steelDark, [0, 0, .03], [Math.PI / 2 - .2, 0, 0], [1, .8, 1]));
    kn.add(mk(segGeo(.42, [[.085, 0], [.08, .5], [.07, 1]]), MAT.leatherDark));
    kn.add(mk(lathe([[.085, 0], [.09, .05], [.082, .24], [.098, .3], [.104, .34]], 20, 0), MAT.leather, [0, -.525, 0]));
    kn.add(mk(new THREE.SphereGeometry(.09, 16, 10), MAT.leather, [0, -.48, .075], [0, 0, 0], [.95, .6, 1.75]));
    kn.add(mk(new THREE.TorusGeometry(.1, .012, 6, 20), MAT.leatherDark, [0, -.26, 0], [Math.PI / 2, 0, 0]));
  }
  // avental de couro, cinto e fivela
  hips.add(down(mk(deform(lathe([[.29, .5], [.27, .7], [.235, .9], [.228, 1.0]], 36, -1.4, 2.8), v => { v.z *= .84; if (v.y < .53) v.y += .05 * Math.max(0, nz(Math.atan2(v.x, v.z) * 6, 2)); }), MAT.leatherDark)));
  hips.add(mk(new THREE.TorusGeometry(.228, .026, 8, 40), MAT.leatherDark, [0, .02, 0], [Math.PI / 2, 0, 0], [1, .8, 1]));
  hips.add(mk(new THREE.BoxGeometry(.07, .06, .025), MAT.brass, [0, .02, .19]));
  for (const s of [-1, 1]) hips.add(mk(new THREE.BoxGeometry(.05, .14, .03), MAT.leather, [s * .17, -.06, .12], [0, s * .5, 0])); // bolsas
  // tronco de couro com cintos cruzados e gola de pele
  torso.add(down(mk(deform(lathe([[.21, .95], [.222, 1.05], [.262, 1.2], [.292, 1.32], [.272, 1.43], [.19, 1.51], [.1, 1.55], [0, 1.56]], 44), v => { v.z *= .78; }), MAT.leather)));
  for (const s of [-1, 1]) torso.add(mk(new THREE.TorusGeometry(.285, .016, 6, 40), MAT.leatherDark, [0, .27, 0], [Math.PI / 2, s * .55, 0], [1, .8, 1]));
  for (let i = 0; i < 4; i++) torso.add(mk(new THREE.SphereGeometry(.011, 6, 5), MAT.brass, [-.12 + i * .08, .27 + (i - 1.5) * .06 * -1, .225]));
  const fur = deform(lathe([[.15, 1.5], [.25, 1.44], [.35, 1.37], [.41, 1.43], [.35, 1.53], [.22, 1.59], [.14, 1.57]], 56), v => { const a = Math.atan2(v.x, v.z), r = 1 + .14 * Math.abs(nz(a * 7, v.y * 16)); v.x *= r; v.z *= r * .84; });
  torso.add(down(mk(fur, MAT.fur)));
  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(.035, .16, 5), MAT.fur, 110), mt = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 110; i++) {
    const a = R(-Math.PI, Math.PI), y = R(1.38, 1.5), r = .36 + (1.5 - y) * .4;
    const p = V(Math.sin(a) * r, y - Y0, Math.cos(a) * r * .84), d = V(Math.sin(a), -R(.8, 1.6), Math.cos(a) * .84).normalize();
    q.setFromUnitVectors(UP, d); mt.compose(p, q, V(1, R(.7, 1.3), 1)); tuft.setMatrixAt(i, mt);
  }
  torso.add(tuft);
  // ombreira de ferro só do lado da arma
  const pg = new THREE.Group(); pg.position.set(.25 * M, .45, 0); pg.rotation.z = -.42 * M; torso.add(pg);
  for (let k = 0; k < 2; k++) pg.add(mk(new THREE.SphereGeometry(.165 - k * .02, 24, 10, 0, Math.PI * 2, 0, Math.PI * .55), MAT.steelDark, [M * .045 * k, -.06 * k, 0], [0, 0, 0], [1, .75, .95]));
  pg.add(mk(new THREE.TorusGeometry(.16, .007, 6, 36), MAT.brass, [0, -.023, 0], [Math.PI / 2, 0, 0], [1, .95, 1]));
  // braços: couro em cima, ataduras no antebraço, manoplas com cravos
  for (const s of [-1, 1]) {
    const sh = J[s === M ? 'shM' : 'shO'], el = J[s === M ? 'elM' : 'elO'];
    sh.add(mk(segGeo(.27, [[.096, 0], [.09, .6], [.084, 1]]), MAT.leather));
    el.add(mk(new THREE.SphereGeometry(.08, 12, 10), MAT.leather));
    el.add(mk(segGeo(.25, [[.08, 0], [.075, .5], [.064, 1]]), MAT.bandage));
    el.add(mk(new THREE.SphereGeometry(.058, 14, 10), MAT.steelDark, [0, -.29, 0], [0, 0, 0], [1.1, 1.2, 1.1]));
    for (let i = 0; i < 3; i++) el.add(mk(new THREE.ConeGeometry(.01, .03, 5), MAT.steelDark, [-.02 + i * .02, -.3, .05], [Math.PI / 2, 0, 0]));
  }
  // elmo-balde com grade e chifres
  const hg = new THREE.Group(); hg.position.set(0, .05, .02); head.add(hg);
  hg.add(mk(lathe([[.107, -.13], [.12, -.06], [.126, .04], [.118, .1], [.075, .155], [.0, .166]], 40, .42, Math.PI * 2 - .84), MAT.steelDS));
  hg.add(mk(new THREE.SphereGeometry(.11, 14, 10), MAT.void, [0, -.01, 0], [0, 0, 0], 1, false));
  for (let i = 0; i < 5; i++) { const x = -.04 + i * .02; hg.add(mk(new THREE.CylinderGeometry(.005, .005, .21, 6), MAT.steelDark, [x, -.02, Math.sqrt(.126 ** 2 - x * x) + .002])); }
  hg.add(mk(new THREE.BoxGeometry(.11, .012, .01), MAT.steelDark, [0, .04, .123]));
  for (const s of [-1, 1]) hg.add(mk(new THREE.SphereGeometry(.008, 8, 6), J.eyeMat, [s * .028, .015, .1], [0, 0, 0], [1.3, .7, 1], false));
  for (const s of [-1, 1]) hg.add(mk(taperTube(crv([[s * .1, .06, 0], [s * .22, .1, -.02], [s * .3, .24, -.07], [s * .27, .38, -.02], [s * .2, .44, .05]]), 30, 9, t => lerp(.045, .004, t)), MAT.horn));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; hg.add(mk(new THREE.SphereGeometry(.009, 6, 5), MAT.brass, [Math.sin(a) * .124, .085, Math.cos(a) * .124])); }
  J.finish(); return J;
}

function modeloOderic() {
  const J = buildRig({ bare: true, weapon: 'staff', detail: 2, eye: 0xff8a2a, eyeK: 0, headZ: .13 });
  const { hips, torso, head } = J;
  const hunch = v => { if (v.y > .85) { const k = v.y - .85; v.z += k * k * .55; v.y -= k * k * .1; } };
  for (const s of [-1, 1]) {
    const th = J[s < 0 ? 'thR' : 'thL'], kn = J[s < 0 ? 'knR' : 'knL'];
    th.add(mk(segGeo(.44, [[.07, 0], [.075, .5], [.065, 1]]), MAT.robeDark));
    kn.add(mk(segGeo(.42, [[.06, 0], [.055, 1]]), MAT.robeDark));
    kn.add(mk(new THREE.SphereGeometry(.07, 14, 10), MAT.bandage, [0, -.5, .05], [0, 0, 0], [.85, .55, 1.6]));
  }
  // hábito com dobras e barra rasgada, corda e contas
  hips.add(down(mk(deform(lathe([[.42, 0], [.37, .25], [.3, .55], [.24, .82], [.21, 1.0], [.215, 1.06]], 64), v => {
    const a = Math.atan2(v.x, v.z), f = 1 + .075 * Math.sin(a * 9 + v.y * 1.3) * sstep(1.15, .15, v.y) + .03 * nz(a * 2, v.y * 3);
    v.x *= f; v.z *= f * .82; if (v.y < .03) v.y += .09 * Math.max(0, nz(a * 5, 1.7)) + .01;
  }), MAT.robe)));
  hips.add(mk(new THREE.TorusGeometry(.215, .017, 8, 40), MAT.rope, [0, .02, .02], [Math.PI / 2, 0, 0], [1, .84, 1]));
  for (const s of [-1, 1]) hips.add(absG(mk(taperTube(crv([[.07 * s, .99, .19], [.09 * s, .8, .23], [.08 * s, .58, .22]]), 10, 6, () => .013), MAT.rope)));
  const bc = crv([[.19, .98, .1], [.23, .84, .14], [.21, .74, .12], [.19, .82, .08], [.2, .96, .06]]);
  for (let i = 0; i < 14; i++) hips.add(absG(mk(new THREE.SphereGeometry(.013, 8, 6), MAT.wood, bc.getPointAt(i / 13))));
  // tronco curvado, capa curta e corrente no peito
  torso.add(down(mk(deform(lathe([[.21, .97], [.23, 1.2], [.25, 1.34], [.2, 1.44], [.1, 1.5], [0, 1.52]], 56), v => { const a = Math.atan2(v.x, v.z), f = 1 + .05 * Math.sin(a * 9 + v.y * 1.3); v.x *= f; v.z *= f * .82; hunch(v); }), MAT.robe)));
  torso.add(down(mk(deform(lathe([[.33, 1.12], [.31, 1.2], [.27, 1.32], [.21, 1.42], [.13, 1.5], [.115, 1.535]], 56), v => {
    const a = Math.atan2(v.x, v.z), f = 1 + .1 * Math.sin(a * 7 + 1) * sstep(1.35, 1.0, v.y); v.x *= f; v.z *= f * .82; if (v.y < 1.14) v.y += .07 * Math.max(0, nz(a * 4, 3.3)); hunch(v);
  }), MAT.robeDark)));
  torso.add(down(chainLinks(crv([[-.22, 1.4, .28], [-.05, 1.26, .34], [.15, 1.08, .29], [.25, .98, .08], [.2, .94, -.15]]), MAT.steelDark, .022)));
  // mangas largas e mãos enfaixadas
  for (const s of [-1, 1]) {
    const sh = J[s === M ? 'shM' : 'shO'], el = J[s === M ? 'elM' : 'elO'];
    sh.add(mk(segGeo(.27, [[.075, 0], [.088, 1]]), MAT.robe));
    el.add(mk(new THREE.SphereGeometry(.085, 12, 10), MAT.robe));
    el.add(mk(segGeo(.25, [[.085, 0], [.12, .85], [.13, 1]]), MAT.robe));
    el.add(mk(new THREE.SphereGeometry(.044, 14, 10), MAT.bandage, [0, -.29, 0], [0, 0, 0], [1, 1.15, 1]));
  }
  // capuz fundo, rosto vendado e barba
  const hp = [0, -.065, .07], hr = [.38, 0, 0], hs = [1.05, 1.12, 1.25], ps = Math.PI / 2 + .95, pl = Math.PI * 2 - 1.9, tl = Math.PI * .8;
  head.add(mk(new THREE.SphereGeometry(.17, 40, 26, ps, pl, 0, tl), MAT.robeDark, hp, hr, hs));
  head.add(hoodRim(.17, ps, pl, tl, hp, hr, hs, MAT.robeDark, .016));
  head.add(mk(new THREE.ConeGeometry(.09, .22, 16), MAT.robeDark, [0, .015, -.11], [-1.1, 0, 0]));
  head.add(mk(new THREE.SphereGeometry(.13, 16, 12), MAT.void, [0, -.065, .03], [0, 0, 0], 1, false));
  const face = new THREE.Group(); face.position.set(0, -.105, .095); face.rotation.x = .38; head.add(face);
  face.add(mk(new THREE.SphereGeometry(.072, 28, 20), MAT.skin, [0, 0, 0], [0, 0, 0], [.92, 1.18, 1]));
  face.add(mk(new THREE.ConeGeometry(.014, .045, 10), MAT.skin, [0, -.012, .072], [1.2, 0, 0]));
  face.add(mk(new THREE.TorusGeometry(.073, .013, 8, 30, Math.PI * 1.15), MAT.bandage, [0, .026, 0], [Math.PI / 2, 0, -Math.PI * .075 + Math.PI], [1, .95, 1.5]));
  face.add(mk(lathe([[.0, -.21], [.035, -.18], [.06, -.11], [.068, -.05], [.06, -.02]], 20, -1.7, 3.4), MAT.beard, [0, -.02, .022], [-.15, 0, 0], [1, 1, .7]));
  J.finish(); return J;
}

function modeloMaeve() {
  const J = buildRig({ bare: true, weapon: 'seerstaff', detail: 2, scale: .98, eye: 0x7fe6ff, eyeK: 4.5, orb: true, orbColor: 0x9ff0ff, orbR: .03 });
  const { hips, torso, head } = J;
  for (const s of [-1, 1]) {
    const th = J[s < 0 ? 'thR' : 'thL'], kn = J[s < 0 ? 'knR' : 'knL'];
    th.add(mk(segGeo(.44, [[.07, 0], [.072, .5], [.06, 1]]), MAT.leatherDark));
    kn.add(mk(segGeo(.42, [[.055, 0], [.058, .6], [.05, 1]]), MAT.leatherDark));
    kn.add(mk(new THREE.SphereGeometry(.065, 14, 10), MAT.leatherDark, [0, -.5, .06], [0, 0, 0], [.8, .55, 1.7]));
  }
  // vestido longo com cauda
  hips.add(down(mk(deform(lathe([[.38, 0], [.3, .35], [.22, .7], [.16, .95], [.155, 1.06]], 64), v => {
    const a = Math.atan2(v.x, v.z), f = 1 + .06 * Math.sin(a * 12 + v.y * .8) * sstep(1.0, .1, v.y);
    v.x *= f; v.z *= f * .85; if (v.z < 0) v.z -= (Math.max(0, .55 - v.y) ** 2) * 1.5 * Math.min(1, -v.z * 4);
    if (v.y < .03) v.y += .06 * Math.max(0, nz(a * 5, 8.8));
  }), MAT.seer)));
  // corpete, costelas de osso e manto de penas
  torso.add(down(mk(deform(lathe([[.15, 1.0], [.17, 1.12], [.18, 1.22], [.2, 1.34], [.17, 1.43], [.08, 1.5], [0, 1.52]], 48), v => { v.z *= .85; }), MAT.seer)));
  torso.add(down(mk(deform(lathe([[.158, 1.0], [.163, 1.1], [.188, 1.22], [.203, 1.32], [.192, 1.38]], 40, -1.55, 3.1), v => { v.z *= .87; }), MAT.leatherDark)));
  for (let i = 0; i < 4; i++) {
    const y = 1.13 + i * .055, r = .175 + i * .012, pts = [];
    for (let k = 0; k <= 8; k++) { const a = -1.15 + k / 8 * 2.3; pts.push([Math.sin(a) * (r + .012), y - Math.cos(a * .9) * .015 * (1 - Math.abs(a)), Math.cos(a) * (r + .012) * .87]); }
    torso.add(absG(mk(taperTube(crv(pts), 24, 6, t => .004 + .003 * Math.sin(t * Math.PI)), MAT.bone)));
  }
  torso.add(mk(new THREE.BoxGeometry(.018, .22, .012), MAT.bone, [0, 1.22 - Y0, .2]));
  const feather = new THREE.SphereGeometry(1, 8, 6); feather.translate(0, -1, 0); feather.scale(.022, .13, .006);
  const rows = [[1.48, .15, 26], [1.43, .18, 30], [1.37, .215, 34], [1.31, .245, 36]], tot = rows.reduce((s, r) => s + r[2], 0);
  const fm = new THREE.InstancedMesh(feather, MAT.feather, tot), mt = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
  rows.forEach(([y, r, n], ri) => { for (let i = 0; i < n; i++) { const a = -2.75 + i / (n - 1) * 5.5; if (Math.abs(a) < .5) continue; q.setFromEuler(new THREE.Euler(-(.35 + ri * .12 + R(-.08, .08)), a, R(-.15, .15), 'YXZ')); mt.compose(V(Math.sin(a) * r, y - Y0, Math.cos(a) * r * .87), q, V(1, R(.85, 1.25), 1)); fm.setMatrixAt(k++, mt); } });
  fm.count = k; torso.add(fm);
  // mangas que se abrem e luvas de couro
  for (const s of [-1, 1]) {
    const sh = J[s === M ? 'shM' : 'shO'], el = J[s === M ? 'elM' : 'elO'];
    sh.add(mk(segGeo(.27, [[.068, 0], [.074, 1]]), MAT.seer));
    el.add(mk(new THREE.SphereGeometry(.072, 12, 10), MAT.seer));
    el.add(mk(segGeo(.25, [[.074, 0], [.14, .85], [.155, 1]]), MAT.seer));
    el.add(mk(new THREE.SphereGeometry(.038, 14, 10), MAT.leatherDark, [0, -.29, 0], [0, 0, 0], [1, 1.1, 1.1]));
  }
  // capuz, máscara de porcelana e galhada de osso
  const hp = [0, -.03, -.015], hr = [.15, 0, 0], hs = [1, 1.15, 1.2], ps = Math.PI / 2 + .8, pl = Math.PI * 2 - 1.6, tl = Math.PI * .8;
  head.add(mk(new THREE.SphereGeometry(.15, 40, 26, ps, pl, 0, tl), MAT.seer, hp, hr, hs)); head.add(hoodRim(.15, ps, pl, tl, hp, hr, hs, MAT.seer, .014));
  head.add(mk(new THREE.SphereGeometry(.12, 16, 12), MAT.void, [0, -.035, -.02], [0, 0, 0], 1, false));
  head.add(mk(new THREE.SphereGeometry(.088, 36, 28, Math.PI / 2 - 1.3, 2.6, .1 * Math.PI, .8 * Math.PI), MAT.porcelain, [0, -.04, .055], [0, 0, 0], [1, 1.28, .62]));
  for (const s of [-1, 1]) {
    head.add(mk(new THREE.SphereGeometry(.017, 12, 8), MAT.void, [s * .031, -.017, .103], [0, 0, s * .25], [1.5, .6, .4], false));
    head.add(mk(new THREE.SphereGeometry(.0055, 8, 6), J.eyeMat, [s * .031, -.017, .11], [0, 0, 0], 1, false));
  }
  const ant = [];
  for (const s of [-1, 1]) {
    const main = crv([[s * .055, .065, -.03], [s * .11, .195, -.05], [s * .2, .335, -.03], [s * .24, .485, .02], [s * .21, .615, .01]]);
    ant.push(taperTube(main, 24, 7, t => lerp(.017, .004, t)));
    [[.35, [s * .04, .12, .07]], [.58, [s * .1, .1, .06]], [.8, [-s * .03, .12, .05]], [.5, [s * .02, .05, -.1]]].forEach(([t, d]) => {
      const p0 = main.getPointAt(t), p1 = p0.clone().add(V(d[0] * .5, d[1] * .6, d[2] * .5)), p2 = p0.clone().add(V(...d));
      ant.push(taperTube(new THREE.CatmullRomCurve3([p0, p1, p2]), 10, 6, u => lerp(.009, .003, u)));
    });
  }
  ant.forEach(g => head.add(mk(g, MAT.bone)));
  // lascas de osso girando em volta do orbe da mão livre
  const shards = [];
  for (let i = 0; i < 4; i++) { const s = mk(new THREE.TetrahedronGeometry(.017, 0), MAT.bone, [0, 0, 0], [0, 0, 0], [1, 2, 1]); J.orb.add(s); shards.push(s); }
  J.ticks.push(t => shards.forEach((s, i) => { const a = t * 1.6 + i * Math.PI / 2; s.position.set(Math.cos(a) * .075, Math.sin(a * 1.3 + i) * .025, Math.sin(a) * .075); s.rotation.set(t + i, t * .7, 0); }));
  J.finish(); return J;
}

// ---------------- golpes ----------------
const YS = {
  s1: { dur: .62, a: POSE.slash1a, b: POSE.slash1b, t1: .17, t2: .31, hit: [.19, .3], dmg: 22, cost: 14, lunge: [.12, .3, 3.0], range: 2.35, arc: 2.4 },
  s2: { dur: .7, a: POSE.slash2a, b: POSE.slash2b, t1: .22, t2: .35, hit: [.24, .34], dmg: 26, cost: 16, lunge: [.18, .34, 2.8], range: 2.45, arc: 1.5 },
  hv: { dur: 1.05, a: POSE.heavyA, b: POSE.heavyB, t1: .5, t2: .63, hit: [.52, .62], dmg: 48, cost: 30, lunge: [.45, .62, 4.0], range: 2.7, arc: 1.6, heavy: true },
};
const HR = {
  s1: { dur: .86, a: POSE.slash1a, b: POSE.slash1b, t1: .3, t2: .45, hit: [.32, .44], dmg: 30, cost: 19, lunge: [.24, .42, 2.6], range: 2.65, arc: 2.3, breaker: true },
  s2: { dur: .9, a: POSE.slash2a, b: POSE.slash2b, t1: .32, t2: .47, hit: [.34, .46], dmg: 34, cost: 21, lunge: [.28, .45, 2.6], range: 2.75, arc: 1.6, breaker: true },
  hv: { dur: 1.36, a: POSE.heavyA, b: POSE.heavyB, t1: .72, t2: .86, hit: [.74, .85], dmg: 68, cost: 36, lunge: [.66, .84, 3.4], range: 2.9, arc: 1.6, heavy: true, armor: [0, .86], aoe: { t: .78, fwd: 2.0, r: 2.2, dmg: 26, fx: 'slam' } },
};
const OD = {
  s1: { dur: .5, a: POSE.slash1a, b: POSE.slash1b, t1: .13, t2: .25, hit: [.15, .24], dmg: 14, cost: 9, lunge: [.1, .24, 2.6], range: 2.35, arc: 2.3 },
  s2: { dur: .52, a: POSE.slash1b, b: POSE.slash1a, t1: .14, t2: .26, hit: [.16, .25], dmg: 15, cost: 10, lunge: [.1, .25, 2.6], range: 2.35, arc: 2.3 },
  s3: { dur: .66, a: POSE.oThrA, b: POSE.oThrB, t1: .2, t2: .32, hit: [.22, .32], dmg: 22, cost: 12, lunge: [.18, .32, 4.2], range: 2.6, arc: 1.1 },
  hv: { dur: 1.1, a: POSE.heavyA, b: POSE.heavyB, t1: .5, t2: .63, hit: [.52, .62], dmg: 24, cost: 28, lunge: [.45, .6, 2.0], range: 2.4, arc: 1.6, heavy: true, aoe: { t: .56, fwd: .4, r: 2.9, dmg: 30, fx: 'fire' } },
};
const MV = {
  s1: { dur: .56, a: POSE.mCastA, b: POSE.mCastB, t1: .18, t2: .28, cost: 10, lunge: [0, 0, 0], proj: { t: .22, dmg: 14, speed: 17, homing: 3.4 } },
  s2: { dur: .58, a: POSE.mCast2A, b: POSE.mCast2B, t1: .18, t2: .28, cost: 10, lunge: [0, 0, 0], proj: { t: .22, dmg: 15, speed: 17, homing: 3.4 } },
  hv: { dur: 1.0, a: POSE.mHvA, b: POSE.mHvB, t1: .45, t2: .58, cost: 30, lunge: [0, 0, 0], mark: { t: .5, r: 2.4, dmg: 44, delay: .6, range: 10 } },
};

// ---------------- fichas ----------------
export const HEROIS = {
  ysolt: {
    id: 'ysolt', nome: 'Dama Ysolt Karrow', curto: 'Ysolt', titulo: 'A Juramentada', vocativo: 'Dama Ysolt', npc: 'Dama Ysolt',
    frase: 'Jurou guardar o Arco de Vésper até a última brasa. Ainda não quebrou o juramento.',
    arma: 'Montante de duas mãos', estilo: 'Equilibrada — boa para começar', dificuldade: 'Fácil',
    atributos: [['Vida', 3], ['Força', 3], ['Agilidade', 3], ['Defesa', 5], ['Alcance', 3]],
    golpes: [['Golpe leve', 'Dois cortes amplos em sequência.'], ['Golpe forte', 'Golpe de cima que quebra escudos.'], ['Esquiva', 'Rolamento.'], ['Guarda Juramentada', 'Defender gasta muito menos fôlego.']],
    build: modeloYsolt, hp: 100, stam: 100, regen: 36, walk: 2.7, run: 5.4, block: .85, heal: 45, healT: .55, flasks: 3,
    roll: { v: 7.2, back: 5, T: .62, inv: [.04, .42] }, poses: { guard: POSE.guard, run: POSE.run, block: POSE.block, show: POSE.ysShow },
    combo: ['s1', 's2'], atk: YS, luz: [0xffb070, 2.2],
  },
  hrolf: {
    id: 'hrolf', nome: 'Hrolf Talhaferro', curto: 'Hrolf', titulo: 'O Carrasco Arrependido', vocativo: 'Hrolf', npc: 'Hrolf',
    frase: 'Cortou cabeças em nome do rei. Agora corta as correntes de quem o rei prendeu.',
    arma: 'Machado de carrasco', estilo: 'Pesado — lento, mas cada golpe derruba', dificuldade: 'Média',
    atributos: [['Vida', 5], ['Força', 5], ['Agilidade', 1], ['Defesa', 3], ['Alcance', 4]],
    golpes: [['Golpe leve', 'Machadadas que já quebram escudos.'], ['Golpe do Cadafalso', 'O chão treme e derruba quem estiver perto. Ninguém interrompe esse golpe.'], ['Esquiva', 'Rolamento curto e pesado.'], ['Pele de Couro', 'Muito mais vida que os outros.']],
    build: modeloHrolf, hp: 140, stam: 92, regen: 31, walk: 2.45, run: 4.9, block: 1.1, heal: 50, healT: .6, flasks: 3,
    roll: { v: 6.1, back: 4.3, T: .7, inv: [.06, .42] }, poses: { guard: POSE.hGuard, run: POSE.hRun, block: POSE.block, show: POSE.hGuard },
    combo: ['s1', 's2'], atk: HR, luz: [0xffa060, 2.2],
  },
  oderic: {
    id: 'oderic', nome: 'Irmão Oderic', curto: 'Oderic', titulo: 'O Portador da Lanterna', vocativo: 'Irmão Oderic', npc: 'Irmão Oderic',
    frase: 'Cego desde a noite em que a lua rachou, enxerga pela chama da lanterna.',
    arma: 'Cajado com lanterna', estilo: 'Rápido — sequência de três golpes e cura forte', dificuldade: 'Média',
    atributos: [['Vida', 2], ['Força', 2], ['Agilidade', 4], ['Defesa', 2], ['Alcance', 3]],
    golpes: [['Golpe leve', 'Três golpes de cajado; o último é uma estocada.'], ['Lanterna Ardente', 'Explosão de fogo em volta dele.'], ['Esquiva', 'Rolamento ágil e longo.'], ['Óleo Bento', 'Cada frasco cura mais, e ele carrega um a mais.']],
    build: modeloOderic, hp: 90, stam: 110, regen: 42, walk: 2.85, run: 5.6, block: 1.35, heal: 62, healT: .4, flasks: 4,
    roll: { v: 7.6, back: 5.2, T: .6, inv: [.04, .44] }, poses: { guard: POSE.oGuard, run: POSE.oRun, block: POSE.block },
    combo: ['s1', 's2', 's3'], atk: OD, luz: [0xffa64a, 3.2],
  },
  maeve: {
    id: 'maeve', nome: 'Maeve Cinzarra', curto: 'Maeve', titulo: 'A Vidente de Osso', vocativo: 'Maeve', npc: 'Maeve',
    frase: 'Lê o futuro nos ossos dos corvos. Já viu como esta noite termina — e não conta.',
    arma: 'Cajado de cristal', estilo: 'À distância — frágil, ataca de longe', dificuldade: 'Média',
    atributos: [['Vida', 1], ['Força', 3], ['Agilidade', 5], ['Defesa', 1], ['Alcance', 5]],
    golpes: [['Golpe leve', 'Fragmentos de chama fria que perseguem o inimigo.'], ['Presságio', 'Marca o chão onde está o alvo; logo depois, explode.'], ['Passo de Névoa', 'Some e reaparece alguns metros à frente.'], ['Visão do Corvo', 'Ataca de longe sem precisar mirar.']],
    build: modeloMaeve, hp: 80, stam: 100, regen: 40, walk: 2.85, run: 5.6, block: 1.6, heal: 45, healT: .55, flasks: 3,
    roll: { v: 0, back: 0, T: .38, inv: [0, .34], blink: 4.4 }, poses: { guard: POSE.mGuard, run: POSE.mRun, block: POSE.mBlock },
    combo: ['s1', 's2'], atk: MV, luz: [0x9fd8ff, 2.4], frio: true,
  },
};
export const ORDEM = ['ysolt', 'hrolf', 'oderic', 'maeve'];
