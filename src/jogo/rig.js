// Esqueleto articulado: juntas, IK de braços e poses
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT, R, hoodRim, UP, V, addWeight, cloakGeo, crv, deform, glow, lathe, lerp, mk, sanitizeNormals, sstep, taperTube, v2 } from '../motor/util.js';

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

export function weaponGeo(kind, fine = false) {
  const g = new THREE.Group();
  if (kind === 'greatsword') {
    const bl = new THREE.LatheGeometry(v2([[0, .1], [.03, .14], [.034, 1.0], [.02, 1.17], [0, 1.24]]), 4); bl.scale(1.3, 1, .32);
    g.add(mk(bl, MAT.blade));
    g.add(mk(taperTube(new THREE.QuadraticBezierCurve3(V(-.2, .05, 0), V(0, .12, 0), V(.2, .05, 0)), 14, 7, t => .011 + .01 * Math.sin(t * Math.PI)), MAT.steelDark));
    g.add(mk(new THREE.CylinderGeometry(.019, .021, .26, 8), MAT.leather, [0, -.04, 0]));
    g.add(mk(new THREE.CylinderGeometry(.036, .036, .025, 18), MAT.brass, [0, -.19, 0], [Math.PI / 2, 0, 0]));
    if (fine) {
      // canal da lâmina, ricasso em couro, anel do pomo e a gema vermelha
      for (const z of [-1, 1]) g.add(mk(new THREE.BoxGeometry(.012, .78, .004), MAT.steelDark, [0, .56, z * .0105], [0, 0, 0], 1, false));
      g.add(mk(new THREE.CylinderGeometry(.03, .03, .08, 8), MAT.leatherDark, [0, .17, 0], [0, 0, 0], [1.1, 1, .5]));
      g.add(mk(new THREE.BoxGeometry(.06, .05, .045), MAT.steelDark, [0, .08, 0]));
      g.add(mk(new THREE.TorusGeometry(.036, .007, 8, 20), MAT.brass, [0, -.19, 0]));
      g.add(mk(new THREE.SphereGeometry(.014, 10, 8), glow(0xff2030, 3), [0, -.19, .016], [0, 0, 0], 1, false));
    }
    g.userData.reach = 1.24;
  } else if (kind === 'execaxe') {
    // machado de carrasco: cabo longo, lâmina em meia-lua com barba, contrapeso de ferro
    g.add(mk(taperTube(new THREE.LineCurve3(V(0, -.5, 0), V(0, 1.42, 0)), 4, 8, t => lerp(.03, .025, t)), MAT.wood));
    for (let i = 0; i < 5; i++) g.add(mk(new THREE.CylinderGeometry(.034, .034, .03, 10), MAT.leatherDark, [0, -.18 + i * .045, 0]));
    g.add(mk(new THREE.SphereGeometry(.04, 12, 8), MAT.steelDark, [0, -.52, 0], [0, 0, 0], [1, 1.3, 1]));
    const bs = new THREE.Shape(); bs.moveTo(0, -.16); bs.bezierCurveTo(.12, -.18, .26, -.3, .34, -.46); bs.quadraticCurveTo(.56, -.04, .38, .36); bs.bezierCurveTo(.25, .24, .12, .16, 0, .15); bs.closePath();
    const bg = new THREE.ExtrudeGeometry(bs, { depth: .024, bevelEnabled: true, bevelThickness: .009, bevelSize: .014, bevelSegments: 2, curveSegments: 22 }); bg.translate(0, 0, -.012);
    const head = new THREE.Group(); head.position.y = 1.17; g.add(head);
    head.add(mk(bg, MAT.steel));
    head.add(mk(new THREE.BoxGeometry(.075, .3, .065), MAT.steelDark));
    head.add(mk(new THREE.ConeGeometry(.032, .18, 6), MAT.steelDark, [-.1, 0, 0], [0, 0, Math.PI / 2]));
    head.add(mk(new THREE.ConeGeometry(.024, .14, 6), MAT.steelDark, [0, .2, 0]));
    for (let i = 0; i < 3; i++) head.add(mk(new THREE.SphereGeometry(.012, 6, 5), MAT.brass, [.04, -.08 + i * .08, .036]));
    g.userData.reach = 1.7;
  } else if (kind === 'spear') {
    // lança dos Lanceiros Ossudos: haste longa, ponta em folha e farrapos
    g.add(mk(taperTube(new THREE.LineCurve3(V(0, -.7, 0), V(0, 1.55, 0)), 4, 6, () => .02), MAT.wood));
    const bl = new THREE.LatheGeometry(v2([[0, 1.5], [.035, 1.6], [.03, 1.78], [0, 1.92]]), 4); bl.scale(1.2, 1, .3); g.add(mk(bl, MAT.rust));
    g.add(mk(new THREE.CylinderGeometry(.03, .025, .08, 6), MAT.steelDark, [0, 1.49, 0]));
    const rag = new THREE.PlaneGeometry(.08, .32, 1, 6); rag.translate(0, -.16, 0); addWeight(rag, (i, p) => -p.getY(i) / .32);
    g.add(mk(rag, MAT.robeDark, [.03, 1.46, 0]));
    g.userData.reach = 1.92;
  } else if (kind === 'bonestaff') {
    // cajado do Bispo: osso longo, gaiola de costelas e um crânio no alto
    g.add(mk(taperTube(crv([[0, -1.0, 0], [.01, .2, 0], [0, 1.25, 0]]), 20, 7, t => lerp(.028, .02, t)), MAT.bone));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(mk(taperTube(crv([[0, 1.18, 0], [Math.sin(a) * .1, 1.28, Math.cos(a) * .1], [Math.sin(a) * .06, 1.42, Math.cos(a) * .06]]), 10, 5, t => lerp(.01, .004, t)), MAT.bone)); }
    g.add(mk(new THREE.SphereGeometry(.075, 16, 12), MAT.bone, [0, 1.5, 0], [0, 0, 0], [.9, 1, 1.05]));
    g.add(mk(new THREE.BoxGeometry(.07, .04, .07), MAT.bone, [0, 1.43, .02]));
    const sm = glow(0xb06aff, 5); for (const s2 of [-1, 1]) g.add(mk(new THREE.SphereGeometry(.014, 8, 6), sm, [s2 * .026, 1.51, .066], [0, 0, 0], 1, false));
    g.add(mk(new THREE.SphereGeometry(.05, 12, 8), glow(0xb06aff, 3), [0, 1.3, 0], [0, 0, 0], 1, false));
    g.userData.reach = 1.55;
  } else if (kind === 'staff') {
    // cajado do Irmão Oderic: gancho no alto e a lanterna pendurada
    g.add(mk(taperTube(crv([[0, -.95, 0], [.004, .1, 0], [0, 1.05, 0], [0, 1.2, .04], [0, 1.22, .17], [0, 1.12, .27]]), 40, 8, t => lerp(.024, .014, t)), MAT.wood));
    for (let i = 0; i < 3; i++) g.add(mk(new THREE.CylinderGeometry(.028, .028, .025, 8), MAT.rope, [0, -.05 + i * .035, 0]));
    const lp = new THREE.Group(); lp.position.set(0, 1.12, .27); g.add(lp);
    for (let i = 0; i < 4; i++) lp.add(mk(new THREE.TorusGeometry(.016, .005, 6, 10), MAT.steelDark, [0, -.03 - i * .045, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], [1, 1.5, 1]));
    const lb = new THREE.Group(); lb.position.y = -.33; lp.add(lb);
    lb.add(mk(lathe([[.075, .1], [.06, .13], [.02, .17], [.0, .18]], 6, 0), MAT.steelDark));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .52; lb.add(mk(new THREE.BoxGeometry(.008, .2, .008), MAT.steelDark, [Math.sin(a) * .066, 0, Math.cos(a) * .066])); }
    lb.add(mk(new THREE.CylinderGeometry(.075, .06, .025, 6), MAT.steelDark, [0, -.1, 0]));
    const glass = mk(new THREE.CylinderGeometry(.06, .06, .18, 6, 1, true), MAT.glass, [0, 0, 0], [0, 0, 0], 1, false); glass.userData.noShadow = true; lb.add(glass);
    const fl = glow(0xffa04a, 6); lb.add(mk(new THREE.SphereGeometry(.024, 10, 8), fl, [0, -.01, 0], [0, 0, 0], [1, 1.7, 1], false));
    g.userData.flame = fl;
    g.userData.tick = t => { lp.rotation.x = Math.sin(t * 2.1) * .18; lp.rotation.z = Math.sin(t * 1.4 + 1) * .12; fl.color.setRGB(1, .63, .29).multiplyScalar(5.4 + Math.sin(t * 13) * .5 + Math.sin(t * 29) * .3); };
    g.userData.reach = 1.25;
  } else if (kind === 'seerstaff') {
    // cajado trançado de Maeve: duas varas em hélice, gaiola de osso e o cristal de chama fria
    class Helix extends THREE.Curve { constructor(ph) { super(); this.ph = ph; } getPoint(t, o = V()) { return o.set(Math.cos(t * 34 + this.ph) * .014, -1.0 + t * 2.05, Math.sin(t * 34 + this.ph) * .014); } }
    g.add(mk(mergeGeometries([taperTube(new Helix(0), 110, 6, () => .013), taperTube(new Helix(Math.PI), 110, 6, () => .013)]), MAT.wood));
    const cage = [];
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4; cage.push(taperTube(crv([[0, 1.02, 0], [Math.sin(a) * .08, 1.14, Math.cos(a) * .08], [Math.sin(a) * .06, 1.27, Math.cos(a) * .06], [Math.sin(a + .6) * .015, 1.35, Math.cos(a + .6) * .015]]), 16, 5, t => lerp(.011, .003, t))); }
    g.add(mk(mergeGeometries(cage), MAT.bone));
    const cm = glow(0x7fd8ff, 5), crystal = mk(new THREE.OctahedronGeometry(.045, 0), cm, [0, 1.16, 0], [0, 0, 0], [1, 1.7, 1], false); g.add(crystal);
    for (let i = 0; i < 3; i++) { const a = i * 2.1; g.add(mk(new THREE.CylinderGeometry(.008, .006, .05, 6), MAT.bone, [Math.sin(a) * .07, .88, Math.cos(a) * .07])); }
    g.userData.crystal = cm;
    g.userData.tick = t => { crystal.rotation.y = t * .8; crystal.position.y = 1.16 + Math.sin(t * 1.6) * .012; };
    g.userData.reach = 1.25;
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
  const A = o.armor, AD = o.armorDS || o.armor, D = o.dark, T = o.trim, hi = (o.detail || 0) >= 1, hi2 = (o.detail || 0) >= 2;
  const root = new THREE.Group(), body = new THREE.Group(), hips = new THREE.Group(), torso = new THREE.Group();
  root.add(body); body.add(hips); hips.add(torso); hips.position.y = Y0 - PIV; body.position.y = PIV * (o.scale || 1); body.scale.setScalar(o.scale || 1);
  const J = { root, body, hips, torso };
  const bare = !!o.bare; // corpo sem armadura: quem chama veste (portadores com couro, manto ou vestido)
  // ---- quadril: cota de malha, escarcelas, tabardo ----
  if (!bare) {
    hips.add(down(mk(deform(lathe([[.24, .66], [.215, .74], [.195, .86], [.178, 1.0]], 30), v => { v.z *= .8; }), o.mail || MAT.mail)));
    for (let i = 0; i < (hi ? 3 : 2); i++) {
      const y0 = .99 - i * .07, r = .19 + i * .016;
      hips.add(down(mk(deform(lathe([[r + .018, y0 - .085], [r + .008, y0 - .04], [r, y0]], 26, -1.95, 3.9), v => { v.z *= .82; }), AD)));
      if (hi && i === 2 && T) hips.add(down(mk(deform(lathe([[r + .024, y0 - .09], [r + .02, y0 - .078]], 26, -1.95, 3.9), v => { v.z *= .82; }), T)));
    }
    if (o.tabard) { const tab = new THREE.PlaneGeometry(.25, .72, 4, 20); tab.translate(0, -.36, 0); addWeight(tab, (i, p) => -p.getY(i) / .72); const tm = mk(tab, MAT.tabard, [0, .02, .205], [.06, 0, 0]); tm.receiveShadow = false; hips.add(tm); }
  }
  // ---- pernas ----
  for (const s of [-1, 1]) {
    const th = new THREE.Group(); th.position.set(.1 * s, 0, 0); hips.add(th);
    const kn = new THREE.Group(); kn.position.set(.01 * s, -.44, .02); th.add(kn);
    if (!bare) {
      th.add(mk(segGeo(.44, [[.086, 0], [.095, .12], [.092, .5], [.08, .85], [.07, 1]]), A));
      kn.add(mk(new THREE.SphereGeometry(.066, 16, 12), A, [0, 0, .012], [0, 0, 0], [1.05, .95, 1.1]));
      if (hi) {
        kn.add(mk(new THREE.ConeGeometry(.026, .065, 10), D, [0, 0, .085], [Math.PI / 2, 0, 0]));
        kn.add(mk(new THREE.CylinderGeometry(.076, .076, .1, 14, 1, true, s > 0 ? Math.PI * .2 : Math.PI * 1.3, Math.PI * .5), AD, [0, 0, 0]));
      }
      kn.add(mk(segGeo(.42, [[.062, 0], [.07, .1], [.068, .45], [.056, .84], [.061, .94], [.066, 1]]), A));
      kn.add(mk(new THREE.SphereGeometry(.07, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), A, [0, -.525, .06], [0, 0, 0], [.95, .95, 2.1]));
      if (hi) for (let k = 0; k < 3; k++) kn.add(mk(new THREE.SphereGeometry(.072 - k * .002, 18, 6, 0, Math.PI * 2, 0, Math.PI * .22), D, [0, -.505, .02 + k * .05], [-.5, 0, 0], [.95, .9, 1.25]));
    }
    J[s < 0 ? 'thR' : 'thL'] = th; J[s < 0 ? 'knR' : 'knL'] = kn;
  }
  // ---- tronco ----
  if (!bare) {
    torso.add(down(mk(deform(lathe([[0, .96], [.165, .965], [.16, 1.02], [.168, 1.1], [.2, 1.22], [.213, 1.3], [.2, 1.38], [.15, 1.45], [.08, 1.48], [0, 1.485]], hi2 ? 44 : 36), v => {
      v.z *= .74; if (v.z > 0) v.z += .03 * Math.exp(-((v.x / .045) ** 2)) * sstep(1.0, 1.24, v.y) * (1 - sstep(1.4, 1.47, v.y));
    }), A)));
    torso.add(mk(new THREE.TorusGeometry(.173, .016, 8, 32), MAT.leather, [0, .02, 0], [Math.PI / 2, 0, 0], [1, .77, 1]));
    torso.add(down(mk(deform(lathe([[.135, 1.43], [.125, 1.48], [.112, 1.52], [.098, 1.565]], 26), v => { v.z *= .92; }), A)));
    if (T) torso.add(down(mk(deform(lathe([[.172, 1.11], [.176, 1.125]], 32), v => { v.z *= .76; }), T)));
    if (hi) {
      torso.add(mk(new THREE.BoxGeometry(.05, .045, .02), T || D, [0, .02, .14]));                                   // fivela
      torso.add(down(mk(deform(lathe([[.13, 1.49], [.128, 1.5]], 32), v => { v.z *= .92; }), T || D)));           // gola
      for (let i = 0; i < 6; i++) { const a = -1 + i * .4; torso.add(mk(new THREE.SphereGeometry(.008, 6, 5), T || D, [Math.sin(a) * .2, .25, Math.cos(a) * .2 * .74 + .004])); } // rebites
    }
    // ombreiras
    for (const s of [-1, 1]) {
      const big = (s === -M ? 1.14 : 1) * (o.pauldron || 1), pg = new THREE.Group(); pg.position.set(.235 * s, .45, 0); pg.rotation.z = -.42 * s; torso.add(pg);
      for (let k = 0; k < (hi ? 3 : 2); k++) {
        const r = (.152 - k * .016) * big, off = [.045 * k * s, -.06 * k, 0];
        pg.add(mk(new THREE.SphereGeometry(r, hi2 ? 32 : 28, 12, 0, Math.PI * 2, 0, Math.PI * .56), AD, off, [0, 0, 0], [1, .78, .95]));
        if (k === 0 && T) pg.add(mk(new THREE.TorusGeometry(r * .982, .006, 6, 40), T, [off[0], off[1] - r * .78 * .187, 0], [Math.PI / 2, 0, 0], [1, .95, 1]));
        if (k === 0 && hi2) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pg.add(mk(new THREE.SphereGeometry(.007, 6, 5), T || D, [off[0] + Math.sin(a) * r * .9, off[1] - r * .78 * .16, Math.cos(a) * r * .86])); }
      }
      if (o.spikes && s === -M) for (let k = 0; k < 3; k++) { const c = mk(new THREE.ConeGeometry(.02, .12, 8), D, [-.04 + k * .04, .13, 0]); c.rotation.z = .3 * s; pg.add(c); }
    }
  }
  // braços (o IK define a orientação; aqui só a geometria)
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(.25 * s, .39, 0); torso.add(sh);
    const el = new THREE.Group(); el.position.y = -.27; sh.add(el);
    if (!bare) {
      sh.add(mk(segGeo(.27, [[.068, 0], [.066, .3], [.06, .8], [.056, 1]]), A));
      el.add(mk(new THREE.SphereGeometry(.057, 14, 10), A));
      if (hi) { const cp = mk(new THREE.ConeGeometry(.03, .085, 10), D, [0, 0, -.07], [-Math.PI / 2, 0, 0]); el.add(cp); }
      el.add(mk(segGeo(.25, [[.054, 0], [.058, .2], [.052, .7], [.046, 1]]), A));
      el.add(mk(segGeo(.075, [[.048, 0], [.066, 1]]), AD, [0, -.2, 0]));
      el.add(mk(new THREE.SphereGeometry(.048, 14, 10), D, [0, -.29, 0], [0, 0, 0], [1.05, 1.25, .95]));
      if (hi) for (let k = 0; k < 3; k++) el.add(mk(new THREE.TorusGeometry(.04, .007, 6, 14, Math.PI), A, [0, -.27 - k * .025, .012], [0, Math.PI / 2, 0], [1.1, 1, 1.25]));
    }
    J[s === M ? 'shM' : 'shO'] = sh; J[s === M ? 'elM' : 'elO'] = el;
  }
  // ---- cabeça ----
  const head = new THREE.Group(); head.position.set(0, .685, o.headZ || .01); torso.add(head); J.head = head;
  const eyeMat = glow(o.eye || 0xff5a2a, o.eyeK ?? 4); J.eyeMat = eyeMat; J.eyeBase = new THREE.Color(o.eye || 0xff5a2a);
  if (bare || o.helm === 'none') { /* o portador veste a cabeça */ }
  else if (o.helm === 'knight') {
    head.add(mk(deform(lathe([[.095, -.12], [.106, -.1], [.118, -.05], [.124, .02], [.12, .08], [.105, .125], [.07, .16], [.03, .175], [0, .18]], hi2 ? 48 : 40), v => {
      v.z *= 1.1; if (v.z > 0) { const k = Math.exp(-((v.x / .05) ** 2)); v.z += .018 * Math.exp(-((v.x / .03) ** 2)) * sstep(-.1, .0, v.y) * (1 - sstep(.12, .17, v.y)) + .05 * k * Math.exp(-(((v.y + .035) / .045) ** 2)); }
    }), A));
    for (const s of [-1, 1]) { head.add(mk(new THREE.BoxGeometry(.05, .013, .012), MAT.void, [s * .036, .018, .134], [0, s * .34, 0], 1, false)); head.add(mk(new THREE.BoxGeometry(.044, .007, .01), eyeMat, [s * .036, .018, .137], [0, s * .34, 0], 1, false)); }
    head.add(mk(new THREE.TorusGeometry(.127, .008, 6, 36), T || D, [0, .04, 0], [Math.PI / 2, 0, 0], [1, 1.1, 1]));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, c = mk(new THREE.ConeGeometry(.011, .07 + (i % 2) * .03, 6), T || D, [Math.sin(a) * .127, .07, Math.cos(a) * .14]); c.quaternion.setFromUnitVectors(UP, V(Math.sin(a) * .45, 1, Math.cos(a) * .45).normalize()); head.add(c); }
    if (hi2) {
      // respiros, faixa da testa, crista e fita
      for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) head.add(mk(new THREE.BoxGeometry(.004, .018, .012), MAT.void, [s * (.045 + c * .011), -.045 - r * .026, .118 - c * .008], [0, s * (.45 + c * .12), 0], 1, false));
      head.add(mk(deform(lathe([[.128, .028], [.131, .036], [.128, .044]], 40, -1.25, 2.5), v => { v.z *= 1.1; }), D));
      const fin = new THREE.Shape(); fin.moveTo(.1, .09); fin.quadraticCurveTo(.07, .2, -.04, .235); fin.quadraticCurveTo(-.12, .22, -.14, .1); fin.lineTo(-.1, .1); fin.quadraticCurveTo(-.05, .17, .06, .1); fin.closePath();
      const fg = new THREE.ExtrudeGeometry(fin, { depth: .012, bevelEnabled: false, curveSegments: 12 }); fg.translate(0, 0, -.006); fg.rotateY(-Math.PI / 2); head.add(mk(fg, A));

    }
  } else if (o.helm === 'crow') {
    // capuz fundo e máscara de crânio de corvo com bico longo
    const ps = Math.PI / 2 + .9, pl = Math.PI * 2 - 1.8, tl = Math.PI * .8;
    head.add(mk(new THREE.SphereGeometry(.15, 32, 20, ps, pl, 0, tl), o.hood || MAT.robeDark, [0, .0, -.01], [.25, 0, 0], [1.05, 1.15, 1.25]));
    head.add(hoodRim(.15, ps, pl, tl, [0, 0, -.01], [.25, 0, 0], [1.05, 1.15, 1.25], o.hood || MAT.robeDark, .013));
    head.add(mk(new THREE.SphereGeometry(.11, 14, 10), MAT.void, [0, -.02, .0], [0, 0, 0], 1, false));
    head.add(mk(new THREE.SphereGeometry(.075, 24, 16), MAT.bone, [0, -.01, .07], [0, 0, 0], [.9, 1, .8]));
    const beak = new THREE.ConeGeometry(.045, .26, 14); beak.rotateX(Math.PI / 2); beak.translate(0, 0, .13);
    head.add(mk(beak, MAT.bone, [0, -.035, .1], [.28, 0, 0], [1, .7, 1]));
    for (const s2 of [-1, 1]) { head.add(mk(new THREE.SphereGeometry(.02, 10, 8), MAT.void, [s2 * .033, .012, .12], [0, 0, 0], [1.2, 1, .6], false)); head.add(mk(new THREE.SphereGeometry(.009, 8, 6), eyeMat, [s2 * .033, .012, .132], [0, 0, 0], 1, false)); }
    // manto de penas nos ombros
    const fg = new THREE.SphereGeometry(1, 8, 6); fg.translate(0, -1, 0); fg.scale(.026, .15, .007);
    const fm = new THREE.InstancedMesh(fg, MAT.feather, 64), mt = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
    [[.47, .17, 20], [.42, .21, 22], [.36, .25, 22]].forEach(([y, r, n], ri) => { for (let i = 0; i < n; i++) { const a = -2.9 + i / (n - 1) * 5.8; if (Math.abs(a) < .45) continue; q.setFromEuler(new THREE.Euler(-(.35 + ri * .14), a, R(-.15, .15), 'YXZ')); mt.compose(V(Math.sin(a) * r, y, Math.cos(a) * r * .85), q, V(1, R(.85, 1.3), 1)); fm.setMatrixAt(k++, mt); } });
    fm.count = k; torso.add(fm);
  } else if (o.helm === 'hood') {
    // capuz fundo sem rosto: só o escuro e dois pontos de brasa
    const ps = Math.PI / 2 + .9, pl = Math.PI * 2 - 1.8, tl = Math.PI * .8;
    head.add(mk(new THREE.SphereGeometry(.15, 32, 20, ps, pl, 0, tl), o.hood || MAT.robeDark, [0, .0, -.01], [.25, 0, 0], [1.05, 1.15, 1.25]));
    head.add(hoodRim(.15, ps, pl, tl, [0, 0, -.01], [.25, 0, 0], [1.05, 1.15, 1.25], o.hood || MAT.robeDark, .013));
    head.add(mk(new THREE.SphereGeometry(.11, 14, 10), MAT.void, [0, -.02, .0], [0, 0, 0], 1, false));
    for (const s2 of [-1, 1]) head.add(mk(new THREE.SphereGeometry(.011, 8, 6), eyeMat, [s2 * .034, 0, .104], [0, 0, 0], [1.3, .75, 1], false));
  } else if (o.helm === 'veiled') {
    // rei velado: coroa de espinhos dourada, véu negro sobre o rosto, olhos em brasa atrás do véu
    head.add(mk(new THREE.SphereGeometry(.105, 24, 18), MAT.void, [0, .0, .0], [0, 0, 0], [1, 1.15, 1.05], false));
    head.add(mk(new THREE.TorusGeometry(.115, .014, 8, 36), MAT.brass, [0, .1, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]));
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, h = .1 + (i % 2) * .08 + (i === 0 ? .06 : 0), c = mk(new THREE.ConeGeometry(.013, h, 6), MAT.brass, [Math.sin(a) * .115, .1 + h / 2, Math.cos(a) * .12]); c.quaternion.setFromUnitVectors(UP, V(Math.sin(a) * .22, 1, Math.cos(a) * .22).normalize()); head.add(c); }
    const vg = cloakGeo({ w0: .118, w1: .2, top: .1, len: .5, arc: 3.0, trail: .02, folds: 9, su: 24, sv: 20 }); vg.rotateY(Math.PI);
    head.add(mk(vg, o.veil || MAT.cloakDark, [0, 0, .005]));
    for (const s2 of [-1, 1]) head.add(mk(new THREE.SphereGeometry(.012, 8, 6), eyeMat, [s2 * .034, .01, .138], [0, 0, 0], [1.4, .7, 1], false));
    head.add(mk(new THREE.SphereGeometry(.03, 10, 8), glow(0xff2a10, 3), [0, .2, .11], [0, 0, 0], [1, 1.3, .6], false)); // gema da coroa
  } else {
    // elmo de Oco: bacinete aberto, rosto de caveira escura e olhos em brasa
    head.add(mk(lathe([[.105, -.12], [.118, -.05], [.124, .03], [.112, .1], [.07, .155], [0, .17]], 32, .55, Math.PI * 2 - 1.1), AD));
    head.add(mk(new THREE.SphereGeometry(.095, 16, 12), MAT.void, [0, -.01, .015], [0, 0, 0], [1, 1.1, 1], false));
    for (const s of [-1, 1]) head.add(mk(new THREE.SphereGeometry(.011, 8, 6), eyeMat, [s * .032, .012, .105], [0, 0, 0], [1.3, .75, 1], false));
    if (hi) { head.add(mk(new THREE.TorusGeometry(.12, .008, 6, 30, Math.PI * 1.4), D, [0, .03, 0], [Math.PI / 2, 0, Math.PI * .8])); }
    if (o.horns) for (const s of [-1, 1]) head.add(mk(taperTube(crv([[s * .1, .06, 0], [s * .22, .1, -.02], [s * .3, .24, -.07], [s * .27, .38, -.02], [s * .2, .44, .05]]), 24, 8, t => lerp(.045, .004, t)), MAT.horn));
    if (o.crown) for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, c = mk(new THREE.ConeGeometry(.012, .09 + (i % 2) * .05, 5), D, [Math.sin(a) * .11, .13, Math.cos(a) * .11]); c.quaternion.setFromUnitVectors(UP, V(Math.sin(a) * .3, 1, Math.cos(a) * .3).normalize()); head.add(c); }
  }
  // capa
  // (pano que balança ao vento não recebe sombra: a sombra é calculada sem o vento e mancharia a capa)
  if (o.cloak && !bare) { const cm = mk(cloakGeo({ w0: .25, w1: o.cloakW || .58, top: 1.47, len: o.cloakLen || 1.43, arc: 1.82, trail: .26 }), o.cloak, [0, 0, -.02]); cm.receiveShadow = false; torso.add(down(cm)); }
  // arma (e, se houver, segunda lâmina, escudo ou orbe na mão livre)
  const wpn = weaponGeo(o.weapon === 'twin' ? 'sword' : o.weapon, hi2); torso.add(wpn); J.wpn = wpn;
  if (o.weapon === 'twin') { J.wpn2 = weaponGeo('sword'); torso.add(J.wpn2); }
  if (o.shield) {
    const sh = new THREE.Shape(); sh.moveTo(0, .34); sh.quadraticCurveTo(.25, .32, .26, .1); sh.quadraticCurveTo(.24, -.22, 0, -.42); sh.quadraticCurveTo(-.24, -.22, -.26, .1); sh.quadraticCurveTo(-.25, .32, 0, .34);
    const sg = new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: true, bevelThickness: .012, bevelSize: .015, bevelSegments: 2, curveSegments: 14 }); sg.translate(0, 0, -.02);
    const shield = new THREE.Group(); shield.add(mk(sg, o.armor)); shield.add(mk(new THREE.SphereGeometry(.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.steelDark, [0, .02, .03], [Math.PI / 2, 0, 0]));
    // bordas de ferro e uma cruz gasta
    shield.add(mk(new THREE.BoxGeometry(.035, .6, .012), MAT.steelDark, [0, -.03, .045])); shield.add(mk(new THREE.BoxGeometry(.4, .035, .012), MAT.steelDark, [0, .12, .045]));
    torso.add(shield); J.shield = shield;
  }
  if (o.orb) { const om = glow(o.orbColor || 0xff7a2a, 4); J.orbMat = om; J.orbBase = new THREE.Color(o.orbColor || 0xff7a2a); J.orb = mk(new THREE.SphereGeometry(o.orbR || .07, 14, 10), om, [0, 0, 0], [0, 0, 0], 1, false); torso.add(J.orb); }
  // aviso de golpe (losango vermelho acima da cabeça, visível na preparação do ataque)
  const tellM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .18, .08).multiplyScalar(5), transparent: true, opacity: 0, depthWrite: false, fog: false });
  J.tell = new THREE.Mesh(new THREE.OctahedronGeometry(.09, 0), tellM); J.tell.scale.set(1, 1.6, 1); J.tell.position.y = 2.25 * (o.scale || 1); J.tell.visible = false; root.add(J.tell);
  J.ticks = [];
  if (wpn.userData.tick) J.ticks.push(wpn.userData.tick);
  J.finish = () => { sanitizeNormals(root); root.traverse(m => { if (m.isMesh) m.castShadow = m !== J.tell && !m.userData.noShadow; }); };
  J.reach = wpn.userData.reach * (o.scale || 1); J.scale = o.scale || 1;
  if (!bare) J.finish();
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
  // escudeiro
  sGuard: P({ grip: V(M * .3, -.12, .15), blade: V(M * .2, -.4, .9), off: V(-M * .1, .3, .38) }),
  // incendiário (orbe na mão livre)
  fIdle: P({ grip: V(M * .3, -.18, .12), blade: V(M * .25, -.5, .82), off: V(-M * .28, .0, .25) }),
  fWind: P({ grip: V(M * .3, -.1, .1), blade: V(M * .25, -.5, .82), off: V(-M * .3, .72, -.22), ty: -M * .35, tx: -.12 }),
  fThrow: P({ grip: V(M * .3, -.12, .14), blade: V(M * .25, -.5, .82), off: V(-M * .08, .42, .62), ty: M * .3, tx: .2 }),
  // corva da forca (duas lâminas)
  cIdle: P({ grip: V(M * .3, .05, .3), blade: V(M * .2, .2, .95), off: V(-M * .3, .05, .3), offBlade: V(-M * .2, .2, .95), crouch: .06 }),
  cAa: P({ grip: V(M * .45, .4, .0), blade: V(M * .8, .35, -.45), off: V(-M * .2, .35, .25), offBlade: V(M * .7, .3, -.4), ty: M * .55, crouch: .08 }),
  cAb: P({ grip: V(-M * .35, .2, .38), blade: V(-M * .85, .0, .5), off: V(-M * .45, .25, .15), offBlade: V(-M * .9, .1, .3), ty: -M * .6, crouch: .1 }),
  cBa: P({ grip: V(-M * .3, .45, .1), blade: V(-M * .7, .45, -.3), off: V(-M * .45, .3, .0), offBlade: V(-M * .8, .3, -.3), ty: -M * .5 }),
  cBb: P({ grip: V(M * .35, .1, .4), blade: V(M * .8, -.1, .55), off: V(M * .1, .15, .45), offBlade: V(M * .7, -.1, .6), ty: M * .55, crouch: .1 }),
  cDashA: P({ grip: V(M * .3, .2, -.2), blade: V(M * .1, .1, .99), off: V(-M * .3, .2, -.2), offBlade: V(-M * .1, .1, .99), tx: .35, crouch: .25 }),
  cDashB: P({ grip: V(M * .14, .25, .62), blade: V(0, .05, 1), off: V(-M * .14, .25, .62), offBlade: V(0, .05, 1), tx: .3, crouch: .12 }),
  // rei velado (montante enorme)
  kIdle: P({ grip: V(M * .06, .02, .38), blade: V(M * .1, .3, .95) }),
  kThrustA: P({ grip: V(M * .2, .18, -.1), blade: V(0, .05, 1), ty: M * .3, tx: .1, crouch: .14 }),
  kThrustB: P({ grip: V(0, .2, .62), blade: V(0, 0, 1), ty: -M * .1, tx: .25, crouch: .08 }),
  // vitrine e guarda do Hrolf (machado no ombro) e da Ysolt (mãos no pomo, lâmina fincada)
  ysShow: P({ grip: V(0, .03, .32), blade: V(0, -1, .08), off: V(0, .08, .29), tx: .04 }),
  hGuard: P({ grip: V(M * .2, .08, .3), blade: V(M * .3, .78, -.55) }),
  hRun: P({ grip: V(M * .22, .06, .24), blade: V(M * .32, .74, -.6), tx: .18 }),
  // Irmão Oderic (cajado)
  oGuard: P({ grip: V(M * .2, .05, .26), blade: V(M * .08, 1, .22) }),
  oRun: P({ grip: V(M * .25, -.02, .2), blade: V(M * .2, .5, .85), tx: .2 }),
  oThrA: P({ grip: V(M * .28, .12, -.08), blade: V(0, .12, 1), ty: M * .35, tx: -.08, crouch: .05 }),
  oThrB: P({ grip: V(M * .06, .14, .58), blade: V(0, .05, 1), ty: -M * .12, tx: .32, crouch: .1 }),
  // Maeve (cajado numa mão, a outra lança o feitiço)
  mGuard: P({ grip: V(M * .24, -.02, .18), blade: V(M * .06, 1, .14), off: V(-M * .22, .02, .28) }),
  mRun: P({ grip: V(M * .26, -.06, .16), blade: V(M * .14, .9, .4), off: V(-M * .24, -.08, .22), tx: .2 }),
  mCastA: P({ grip: V(M * .24, .0, .16), blade: V(M * .06, 1, .14), off: V(-M * .26, .3, -.08), ty: -M * .35 }),
  mCastB: P({ grip: V(M * .24, .0, .18), blade: V(M * .06, 1, .14), off: V(-M * .1, .32, .64), ty: M * .3, tx: .14 }),
  mCast2A: P({ grip: V(M * .3, .1, .05), blade: V(M * .1, 1, .05), off: V(-M * .2, .26, .2), ty: M * .4 }),
  mCast2B: P({ grip: V(M * .18, .02, .3), blade: V(M * .06, 1, .2), off: V(M * .05, .3, .66), ty: -M * .35, tx: .14 }),
  mHvA: P({ grip: V(M * .18, .6, .12), blade: V(0, 1, .18), off: V(-M * .2, .62, .14), tx: -.18 }),
  mHvB: P({ grip: V(M * .08, .16, .48), blade: V(0, .35, 1), off: V(-M * .12, .14, .5), tx: .28, crouch: .08 }),
  mBlock: P({ grip: V(M * .1, .35, .36), blade: V(-M * .96, .14, .22), off: V(-M * .15, .3, .4) }),
  // Lanceiro (lança a duas mãos, estocadas)
  lIdle: P({ grip: V(M * .2, -.05, .2), blade: V(M * .1, .25, .96), off: V(-M * .05, .02, .42) }),
  lWind: P({ grip: V(M * .3, .08, -.22), blade: V(0, .12, 1), off: V(M * .05, .1, .12), ty: M * .4, tx: -.1 }),
  lThr: P({ grip: V(M * .1, .12, .62), blade: V(0, .04, 1), off: V(-M * .04, .12, .82), ty: -M * .2, tx: .3, crouch: .08 }),
  // Bispo (cajado numa mão, a outra conjura)
  bpIdle: P({ grip: V(M * .26, .0, .18), blade: V(M * .06, 1, .12), off: V(-M * .2, -.02, .3) }),
  bpCast: P({ grip: V(M * .26, .06, .16), blade: V(M * .06, 1, .12), off: V(-M * .12, .62, .5), ty: M * .25, tx: -.1 }),
  bpRaise: P({ grip: V(M * .2, .72, .1), blade: V(0, 1, .05), off: V(-M * .2, .7, .15), tx: -.22 }),
};
export function mixPose(a, b, k, out = P({})) {
  out.grip.lerpVectors(a.grip, b.grip, k); out.blade.lerpVectors(a.blade, b.blade, k).normalize();
  out.offBlade = (a.offBlade || b.offBlade) ? V().lerpVectors(a.offBlade || a.blade, b.offBlade || b.blade, k).normalize() : null;
  out.off = (a.off || b.off) ? V().lerpVectors(a.off || a.grip.clone().addScaledVector(a.blade, -.12), b.off || b.grip.clone().addScaledVector(b.blade, -.12), k) : null;
  for (const key of ['tx', 'ty', 'tz', 'hip', 'crouch']) out[key] = lerp(a[key], b[key], k);
  return out;
}
export const _shOff = V(0, .02, .07), _orbOff = V(0, .07, .04), _q = new THREE.Quaternion(), _poleM = V(M * .9, -.6, -.5).normalize(), _poleO = V(-M * .9, -.6, -.5).normalize();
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
  if (J.wpn2) { J.wpn2.position.copy(offT); J.wpn2.quaternion.setFromUnitVectors(UP, pose.offBlade || pose.blade); }
  if (J.shield) { J.shield.position.copy(offT).add(_shOff); J.shield.rotation.set(-.1, -M * .25, 0); }
  if (J.orb) J.orb.position.copy(offT).add(_orbOff);
  // pernas
  J.thL.rotation.x = loco.thL - pose.crouch * 1.4; J.thR.rotation.x = loco.thR - pose.crouch * 1.4;
  J.knL.rotation.x = loco.knL + pose.crouch * 2.6; J.knR.rotation.x = loco.knR + pose.crouch * 2.6;
  if (J.ticks) for (const f of J.ticks) f(t);
}
