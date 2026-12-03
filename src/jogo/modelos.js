// Modelos de inimigos que não usam armadura: o esqueleto articulado vestido peça por peça.
import * as THREE from 'three';
import { MAT, R, V, crv, deform, glow, lathe, lerp, mk, nz, sstep, taperTube } from '../motor/util.js';
import { M, Y0, buildRig, down, segGeo } from './rig.js';

const absG = (m) => { const g = new THREE.Group(); g.position.y = -Y0; g.add(m); return g; };

// O Bispo Ossário: batina longa, casula roxa, costelas à mostra, máscara de osso e mitra alta
export function modeloBispo(o = {}) {
  const J = buildRig({ bare: true, weapon: o.arma || 'bonestaff', detail: 1, scale: o.escala || 1.5, eye: o.olho || 0xb06aff, eyeK: 5 });
  const { hips, torso, head } = J, purple = o.casula || MAT.cloakDark;
  for (const s of [-1, 1]) {
    const th = J[s < 0 ? 'thR' : 'thL'], kn = J[s < 0 ? 'knR' : 'knL'];
    th.add(mk(segGeo(.44, [[.07, 0], [.072, 1]]), MAT.robeDark)); kn.add(mk(segGeo(.42, [[.06, 0], [.055, 1]]), MAT.robeDark));
    kn.add(mk(new THREE.SphereGeometry(.065, 12, 8), MAT.bone, [0, -.5, .05], [0, 0, 0], [.8, .5, 1.6]));
  }
  hips.add(down(mk(deform(lathe([[.46, 0], [.4, .3], [.32, .6], [.25, .85], [.22, 1.0], [.22, 1.06]], 64), v => {
    const a = Math.atan2(v.x, v.z), f = 1 + .07 * Math.sin(a * 10 + v.y) * sstep(1.0, .1, v.y); v.x *= f; v.z *= f * .85;
    if (v.y < .03) v.y += .1 * Math.max(0, nz(a * 6, 4.4)) + .01;
  }), MAT.robeDark)));
  // estola dourada caindo na frente
  for (const s of [-1, 1]) hips.add(absG(mk(taperTube(crv([[.07 * s, 1.02, .21], [.09 * s, .6, .3], [.1 * s, .12, .38]]), 12, 4, () => .028), MAT.brass)));
  torso.add(down(mk(deform(lathe([[.22, .96], [.25, 1.2], [.27, 1.34], [.21, 1.44], [.1, 1.5], [0, 1.52]], 48), v => { v.z *= .82; }), MAT.robeDark)));
  // casula: capa curta e larga sobre os ombros
  torso.add(down(mk(deform(lathe([[.44, 1.06], [.4, 1.18], [.32, 1.32], [.22, 1.44], [.13, 1.5], [.11, 1.53]], 56), v => {
    const a = Math.atan2(v.x, v.z), f = 1 + .08 * Math.sin(a * 6) * sstep(1.3, 1.06, v.y); v.x *= f; v.z *= f * .85; if (v.y < 1.08) v.y += .06 * Math.max(0, nz(a * 3, 2.2));
  }), purple)));
  // costelas expostas no peito
  for (let i = 0; i < 4; i++) {
    const y = 1.12 + i * .06, r = .2 + i * .01, pts = [];
    for (let k = 0; k <= 8; k++) { const a = -1.05 + k / 8 * 2.1; pts.push([Math.sin(a) * (r + .03), y - Math.cos(a * .9) * .02 * (1 - Math.abs(a)), Math.cos(a) * (r + .03) * .84]); }
    torso.add(absG(mk(taperTube(crv(pts), 22, 6, t => .006 + .004 * Math.sin(t * Math.PI)), MAT.bone)));
  }
  torso.add(mk(new THREE.BoxGeometry(.03, .28, .02), MAT.bone, [0, 1.22 - Y0, .22]));
  for (const s of [-1, 1]) {
    const sh = J[s === M ? 'shM' : 'shO'], el = J[s === M ? 'elM' : 'elO'];
    sh.add(mk(segGeo(.27, [[.075, 0], [.085, 1]]), purple));
    el.add(mk(new THREE.SphereGeometry(.08, 12, 10), purple));
    el.add(mk(segGeo(.25, [[.08, 0], [.13, .85], [.14, 1]]), MAT.robeDark));
    el.add(mk(new THREE.SphereGeometry(.036, 12, 8), MAT.bone, [0, -.29, 0], [0, 0, 0], [1, 1.3, 1]));
    for (let i = 0; i < 4; i++) el.add(mk(new THREE.CylinderGeometry(.006, .004, .08, 5), MAT.bone, [-.02 + i * .013, -.34, .01]));
  }
  // cabeça: máscara de osso, olhos roxos, mitra alta com cruz dourada
  head.add(mk(new THREE.SphereGeometry(.1, 20, 16), MAT.void, [0, 0, 0], [0, 0, 0], [1, 1.1, 1], false));
  head.add(mk(new THREE.SphereGeometry(.085, 28, 20, Math.PI / 2 - 1.25, 2.5, .08 * Math.PI, .82 * Math.PI), MAT.bone, [0, -.01, .03], [0, 0, 0], [1, 1.25, .8]));
  for (const s of [-1, 1]) { head.add(mk(new THREE.SphereGeometry(.018, 10, 8), MAT.void, [s * .03, .01, .095], [0, 0, 0], [1.3, 1, .5], false)); head.add(mk(new THREE.SphereGeometry(.009, 8, 6), J.eyeMat, [s * .03, .01, .1], [0, 0, 0], 1, false)); }
  const mitre = deform(lathe([[.1, 0], [.11, .08], [.1, .2], [.07, .34], [.02, .42], [0, .44]], 24), v => { v.z *= .6; });
  head.add(mk(mitre, purple, [0, .08, -.01]));
  head.add(mk(new THREE.TorusGeometry(.104, .01, 6, 30), MAT.brass, [0, .09, -.01], [Math.PI / 2, 0, 0], [1, .62, 1]));
  head.add(mk(new THREE.BoxGeometry(.018, .2, .012), MAT.brass, [0, .24, .052], [-.12, 0, 0])); head.add(mk(new THREE.BoxGeometry(.1, .018, .012), MAT.brass, [0, .28, .046], [-.12, 0, 0]));
  J.finish(); return J;
}

// O Arauto da Lua: cavaleiro de armadura clara, asas de lâminas douradas e uma auréola acesa
export function asas(J, cor = 0xffd88a, mat = MAT.brass) {
  const { torso } = J, gold = glow(cor, 2.2);
  for (const s of [-1, 1]) {
    const wing = new THREE.Group(); wing.position.set(s * .1, .36, -.2); torso.add(wing);
    for (let i = 0; i < 7; i++) {
      const len = .55 + i * .11, a = -.2 + i * .2, blade = new THREE.Group(); blade.rotation.set(-.35 - i * .04, s * (.5 + i * .06), s * (-1.15 + a));
      const g = new THREE.BoxGeometry(.05, len, .012); g.translate(0, len / 2, 0); blade.add(mk(g, mat));
      const e2 = new THREE.BoxGeometry(.012, len * .9, .014); e2.translate(.03, len * .48, 0); blade.add(mk(e2, gold, [0, 0, 0], [0, 0, 0], 1, false));
      wing.add(blade);
    }
    J.ticks.push(t => { wing.rotation.y = s * (.08 + Math.sin(t * 1.3) * .06); wing.rotation.z = s * Math.sin(t * .9) * .04; });
  }
}
export function aureola(J, cor = 0xffe2a0) {
  const halo = mk(new THREE.TorusGeometry(.2, .012, 8, 40), glow(cor, 5), [0, .1, -.16], [0, 0, 0], 1, false); J.head.add(halo);
  J.ticks.push(t => { halo.rotation.z = t * .5; });
}
export function modeloArauto() {
  const J = buildRig({ armor: MAT.steel, armorDS: MAT.steelDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.seer, cloakLen: 1.3, tabard: true, helm: 'knight', weapon: 'spear', detail: 1, scale: 1.6, eye: 0xffe6a0, eyeK: 6, pauldron: 1.12 });
  asas(J); aureola(J); J.finish(); return J;
}
