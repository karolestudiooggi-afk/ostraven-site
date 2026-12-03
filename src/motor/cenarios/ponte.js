// Cenário da Fase 2 — A Ponte dos Enforcados: estrada de pedra sobre o abismo, forcas, um portão com grade
// e, no fim, o patíbulo onde a Corva espera.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT, R, V, isMobile, lathe, mk } from '../util.js';
import { scene } from '../cena.js';
import { GROUND, addCol, banner, brazier, castle, fireMat, fogCards, giant, hangingCage, mountains, particles, world } from '../mundo.js';
import { abyssGlow, archGeo, boxGeo, cliff, crenels, crows, merged, noose, place, skyDome } from './pecas.js';

export const AREA = {
  start: { t: 'rect', x0: -6.5, x1: 6.5, z0: 3, z1: 15.5 },
  deckA: { t: 'rect', x0: -3.1, x1: 3.1, z0: -23.1, z1: 5 },
  deckB: { t: 'rect', x0: -3.1, x1: 3.1, z0: -41, z1: -19 },   // sobrepõe o trecho de antes da grade: sem vão no portão
  bastA: { t: 'circ', x: -5.2, z: -9, r: 2.9 },
  bastB: { t: 'circ', x: 5.2, z: -17, r: 2.9 },
  // passagens largas entre o tabuleiro e os bastiões
  passA: { t: 'rect', x0: -4.6, x1: -2.4, z0: -10.8, z1: -7.2 },
  passB: { t: 'rect', x0: 2.4, x1: 4.6, z0: -18.8, z1: -15.2 },
  arena: { t: 'circ', x: 0, z: -49, r: 9.6 },
};
export const GATE_Z = -24, GALLOWS_Z = -52.6, PERCH_Y = 5.62;
const inside = (x, z, s, pad) => s.t === 'rect' ? x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad : Math.hypot(x - s.x, z - s.z) < s.r + pad;

export function buildPonte() {
  const WALK = Object.values(AREA);
  GROUND.fn = (x, z) => WALK.some(s => inside(x, z, s, 1.3)) ? 0 : -40;
  skyDome(); mountains({ cores: [0x0d0807, 0x2a1511, 0x1a0e0b] });
  castle({ x: 24, y: -26, z: -178, s: 1.8 });
  giant({ x: -78, y: -62, z: -150, s: 86, ry: .5 });

  // penhascos: o início e o fundo, atrás do patíbulo
  cliff(0, 19, 34, 32);
  cliff(0, -86, 90, 44, 70, false, 12, 4);
  const spires = [];
  for (let i = 0; i < 14; i++) { const x = R(-34, 34), z = R(-100, -66), h = R(8, 26); const g = new THREE.ConeGeometry(R(2.5, 5), h, 7, 6); g.translate(0, h / 2, 0); spires.push(place(g, [x, -1, z], [R(-.08, .08), R(0, 3), R(-.08, .08)])); }
  merged(spires, MAT.stone, false);

  // tabuleiro, bastiões, plataforma do patíbulo
  const deck = [place(boxGeo(6.6, .9, 46.6), [0, -.45, -18])];
  for (const b of [AREA.bastA, AREA.bastB]) {
    deck.push(place(new THREE.CylinderGeometry(b.r + .2, b.r + .2, .9, 40), [b.x, -.45, b.z]));
    deck.push(place(new THREE.CylinderGeometry(b.r - .4, 1.6, 34, 20, 1, true), [b.x, -17.9, b.z]));
  }
  deck.push(place(new THREE.CylinderGeometry(10.2, 10.2, 1.2, 64), [0, -.6, AREA.arena.z]));
  deck.push(place(new THREE.CylinderGeometry(7.5, 4.5, 44, 32, 1, true), [0, -23.2, AREA.arena.z]));
  // pilares e arcos sob a ponte
  for (const z of [-7, -19, -31]) deck.push(place(boxGeo(5.8, 42, 2.2), [0, -21.9, z]));
  for (const [z0, z1] of [[5, -7], [-7, -19], [-19, -31], [-31, -41]]) {
    const span = Math.abs(z1 - z0) - 2.2, g = archGeo(span, 5.4, 1.1, 6.2); g.rotateY(Math.PI / 2);
    deck.push(place(g, [0, -8.3, (z0 + z1) / 2]));
  }
  merged(deck);

  // parapeitos com ameias (vãos nos bastiões, no portão e na entrada da arena)
  const par = [];
  const runs = { '-1': [[5, -6.1], [-11.9, -22.2], [-25.8, -40.3]], '1': [[5, -14.1], [-19.9, -22.2], [-25.8, -40.3]] };
  for (const [sx, segs] of Object.entries(runs)) for (const [z0, z1] of segs) crenels(+sx * 3.25, z0, +sx * 3.25, z1, 0, .85, .36, par);
  for (const b of [AREA.bastA, AREA.bastB]) {
    const side = Math.sign(b.x), a0 = side > 0 ? -.15 : Math.PI + .15, a1 = side > 0 ? Math.PI + .15 : 2 * Math.PI - .15, n = 9;
    for (let i = 0; i < n; i++) { const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n; crenels(b.x + Math.sin(t0) * (b.r + .05), b.z + Math.cos(t0) * (b.r + .05), b.x + Math.sin(t1) * (b.r + .05), b.z + Math.cos(t1) * (b.r + .05), 0, .85, .36, par); }
  }
  { const n = 26; for (let i = 0; i < n; i++) { const t0 = .42 + (2 * Math.PI - .84) * i / n, t1 = .42 + (2 * Math.PI - .84) * (i + 1) / n, r = 10; crenels(Math.sin(t0) * r, AREA.arena.z + Math.cos(t0) * r, Math.sin(t1) * r, AREA.arena.z + Math.cos(t1) * r, 0, .85, .36, par); } }
  merged(par);

  // portão: duas torres, muralha com arco e a grade de ferro
  const gate = [];
  for (const sx of [-5, 5]) {
    gate.push(place(new THREE.CylinderGeometry(1.85, 2.1, 42, 24), [sx, -9, GATE_Z]));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; gate.push(place(boxGeo(.6, .7, .45), [sx + Math.sin(a) * 1.85, 12.35, GATE_Z + Math.cos(a) * 1.85], [0, a, 0])); }
    addCol(sx, GATE_Z, 1.9);
  }
  const gw = new THREE.Shape(); gw.moveTo(-3.6, 0); gw.lineTo(-3.6, 9.6); gw.lineTo(3.6, 9.6); gw.lineTo(3.6, 0); gw.lineTo(3.1, 0); gw.lineTo(3.1, 4); gw.quadraticCurveTo(3.1, 5.6, 0, 6.2); gw.quadraticCurveTo(-3.1, 5.6, -3.1, 4); gw.lineTo(-3.1, 0); gw.lineTo(-3.6, 0);
  const gwg = new THREE.ExtrudeGeometry(gw, { depth: 2.4, bevelEnabled: false, curveSegments: 16 }); gwg.translate(0, 0, -1.2);
  { const uv = gwg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .28, uv.getY(i) * .28); }
  gate.push(place(gwg, [0, 0, GATE_Z]));
  crenels(-3.6, GATE_Z - 1.1, 3.6, GATE_Z - 1.1, 9.6, .5, .4, gate); crenels(-3.6, GATE_Z + 1.1, 3.6, GATE_Z + 1.1, 9.6, .5, .4, gate);
  merged(gate);
  for (const sx of [-1, 1]) { const g = new THREE.ConeGeometry(2.5, 5, 10); scene.add(mk(g, MAT.steelDark, [sx * 5, 15.2, GATE_Z])); }
  const bars = [];
  for (let x = -3.0; x <= 3.01; x += .375) { bars.push(place(new THREE.CylinderGeometry(.045, .045, 6.2, 6), [x, 3.1, 0])); bars.push(place(new THREE.ConeGeometry(.07, .22, 6), [x, -.1, 0], [Math.PI, 0, 0])); }
  for (let y = .6; y < 6.2; y += .75) bars.push(place(new THREE.BoxGeometry(6.2, .07, .07), [0, y, 0]));
  const port = new THREE.Mesh(mergeGeometries(bars.map(g => g.index ? g.toNonIndexed() : g).map(g => { g.deleteAttribute('uv'); return g; })), MAT.steelDark);
  port.castShadow = true; port.position.set(0, 0, GATE_Z + .2); scene.add(port); world.portcullis = port;
  // tochas do portão (só chama, sem luz)
  for (const sx of [-1, 1]) {
    scene.add(mk(new THREE.CylinderGeometry(.05, .03, .5, 6), MAT.steelDark, [sx * 3.3, 3.3, GATE_Z + 1.35], [.35, 0, 0]));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fireMat(sx * 7)); f.position.set(sx * 3.3, 3.85, GATE_Z + 1.5); f.scale.setScalar(.55); f.renderOrder = 5; scene.add(f);
  }

  // forcas ao longo da ponte: gaiolas e laços pendurados sobre o abismo
  const wood = [];
  [[1, 1], [-1, -3], [1, -6], [-1, -15], [1, -21], [-1, -29], [1, -35]].forEach(([sx, z], i) => {
    const x = sx * 3.3;
    wood.push(place(boxGeo(.22, 4.8, .22), [x, 2.4, z]), place(boxGeo(1.9, .2, .2), [x + sx * .85, 4.7, z]), place(boxGeo(.12, 1.2, .12), [x + sx * .42, 4.2, z], [0, 0, sx * .78]));
    addCol(x, z, .22);
    if (i % 2 === 0) hangingCage(x + sx * 1.55, 2.25, z, 1); else noose(x + sx * 1.55, 4.6, z, 1.6 + R(0, .5));
  });
  // o patíbulo
  for (const sx of [-1, 1]) { wood.push(place(boxGeo(.34, 5.8, .34), [sx * 3.2, 2.9, GALLOWS_Z]), place(boxGeo(.16, 1.7, .16), [sx * 2.65, 4.85, GALLOWS_Z], [0, 0, sx * .72])); addCol(sx * 3.2, GALLOWS_Z, .32); }
  wood.push(place(boxGeo(7.6, .36, .36), [0, PERCH_Y - .18, GALLOWS_Z]));
  merged(wood, MAT.wood);
  for (const x of [-1.9, 1.9]) noose(x, PERCH_Y - .36, GALLOWS_Z, 2.1);
  hangingCage(-2.6, 3.0, GALLOWS_Z, .9);

  // braseiros
  brazier(-6.3, 0, -9.7, true, false, 'obj');
  brazier(6.3, 0, -16.3, true, false, 'obj');
  brazier(-6.9, 0, -45.6, true, true, 'arena');
  brazier(6.9, 0, -45.6, true, true, 'arena');
  banner(-5.6, -57.2, false); banner(5.6, -57.2, true);
  // luz fria sobre o patíbulo: a Corva não some no escuro
  const cold = new THREE.PointLight(0xffc4a0, 9, 20, 1.5); cold.position.set(0, 8.5, -47.5); scene.add(cold);

  // atmosfera
  abyssGlow(0, -38, -20, 300, 1.1);
  fogCards({ box: [-34, 34, -72, 18], y0: -7, y1: -2, n: isMobile ? 14 : 24, k: 1.9, color: 0x4a2a22 });
  fogCards({ box: [-6, 6, -58, 12], y0: .3, y1: .9, n: isMobile ? 5 : 9, k: .8, color: 0x4a3028 });
  particles({ box: [-10, 10, -60, 14] });
  crows(0, AREA.arena.z, 9, 12);
}
