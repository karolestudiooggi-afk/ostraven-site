// Cenário da Fase 4 — O Cemitério dos Reis: necrópole murada, lápides, mausoléus, chamas espectrais
// e o pátio do ossário, onde o Bispo reza diante do altar.
import * as THREE from 'three';
import { MAT, R, V, canvasTex, glow, isMobile, mk } from '../util.js';
import { scene } from '../cena.js';
import { GROUND, addCol, brazier, castle, deadTree, fireMat, fogCards, mountains, particles, world } from '../mundo.js';
import { archGeo, boxGeo, crows, groundMat, merged, place, skyDome } from './pecas.js';

export const AREA = {
  campo: { t: 'rect', x0: -11, x1: 11, z0: -30.4, z1: 20.6 },
  portao: { t: 'rect', x0: -2.1, x1: 2.1, z0: -35.5, z1: -29 },
  patio: { t: 'circ', x: 0, z: -45.5, r: 10.8 },
};
export const GATE_Z = -31.2, ALTAR = [0, -54.2];
export const MAUSOLEUS = [[-8.2, 8.6, Math.PI / 2], [8.2, -3.4, -Math.PI / 2], [-8.2, -15.4, Math.PI / 2], [8.2, 10.4, -Math.PI / 2], [8.2, -21.6, -Math.PI / 2]];
export const BRASEIROS = [[-5.2, 10.4], [5.2, -1.6], [-5.2, -13.6]];
export const COVAS = [[-3.6, 2.4], [3.4, -9.8], [-3.2, -22.4]];   // onde os desenterrados esperam

function mausoleu(x, z, ry, geos) {
  // corpo, frontão, colunas, porta escura e uma urna no alto (tudo em coordenadas locais girado por ry)
  const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const P = (g, lx, y, lz, r = [0, 0, 0]) => geos.push(place(g, [...(([a, b]) => [a, y, b])(at(lx, lz))].map((v, i) => v), [r[0], ry + r[1], r[2]]));
  P(boxGeo(3.4, 3.2, 3.6), 0, 1.6, 0);
  const tri = new THREE.Shape(); tri.moveTo(-2, 0); tri.lineTo(2, 0); tri.lineTo(0, 1.3); tri.closePath();
  const tg = new THREE.ExtrudeGeometry(tri, { depth: 4, bevelEnabled: false }); tg.translate(0, 0, -2); tg.rotateY(Math.PI / 2);
  { const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .3, uv.getY(i) * .3); }
  P(tg, 0, 3.2, 0);
  for (const sd of [-1, 1]) { P(new THREE.CylinderGeometry(.18, .22, 3.0, 12), 1.95, 1.5, sd * 1.15); }
  P(boxGeo(.4, .6, 3.0), 1.9, 3.35, 0);
  P(new THREE.CylinderGeometry(.22, .3, .5, 12), 0, 4.75, 0);
  P(new THREE.SphereGeometry(.26, 12, 8), 0, 5.1, 0);
  const [dx, dz] = at(1.72, 0); const door = mk(new THREE.PlaneGeometry(1.3, 2.2), MAT.void, [dx, 1.1, dz], [0, ry + Math.PI / 2, 0], 1, false); scene.add(door);
  for (const lz of [-1.2, 0, 1.2]) for (const lx of [-1.2, 1.2]) { const [cx, cz] = at(lx, lz); addCol(cx, cz, .75); }
}

export function buildCemiterio() {
  GROUND.fn = () => 0;
  skyDome(); mountains({ cores: [0x0b0710, 0x1e1428, 0x140d1c] });
  castle({ x: -34, y: -12, z: -150, s: 1.5 });

  // chão de terra e cinza, caminho de lajes e o piso do pátio
  const g = new THREE.Mesh(new THREE.PlaneGeometry(60, 110), groundMat(14)); g.rotation.x = -Math.PI / 2; g.position.set(0, 0, -20); g.receiveShadow = true; scene.add(g);
  const pathG = new THREE.PlaneGeometry(3.4, 48); pathG.rotateX(-Math.PI / 2);
  { const uv = pathG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.2, uv.getY(i) * 16); }
  const path = mk(pathG, MAT.stone, [0, .015, -6.6]); path.castShadow = false; scene.add(path);
  const patG = new THREE.CircleGeometry(11.6, 64); patG.rotateX(-Math.PI / 2);
  { const uv = patG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 7); }
  const pat = mk(patG, MAT.stone, [0, .02, AREA.patio.z]); pat.castShadow = false; scene.add(pat);
  // círculo rúnico violeta no pátio
  const rune = canvasTex(512, 512, (c, w) => { const m = w / 2; c.strokeStyle = '#fff'; c.lineWidth = 4; [240, 200, 120].forEach(r => { c.beginPath(); c.arc(m, m, r, 0, 7); c.stroke(); }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.save(); c.translate(m + Math.cos(a) * 220, m + Math.sin(a) * 220); c.rotate(a); c.fillStyle = '#fff'; c.fillRect(-3, -16, 6, 32); c.fillRect(-11, -6, 22, 6); c.restore(); } c.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 * 2 - Math.PI / 2; const fn = i ? 'lineTo' : 'moveTo'; c[fn](m + Math.cos(a) * 120, m + Math.sin(a) * 120); } c.closePath(); c.stroke(); });
  const rm = new THREE.MeshBasicMaterial({ map: rune, color: new THREE.Color(.55, .2, .9).multiplyScalar(.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), rm); ring.rotation.x = -Math.PI / 2; ring.position.set(0, .04, AREA.patio.z); scene.add(ring); world.rune = rm;

  // muros com grade de ferro
  const wall = [], bars = [];
  const muro = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
    wall.push(place(boxGeo(.7, 1.3, L), [(x0 + x1) / 2, .65, (z0 + z1) / 2], [0, ry, 0]));
    for (let k = .3; k < L; k += .36) bars.push([x0 + (x1 - x0) * k / L, (z0 + z1) / 2 + (z1 - z0) * (k / L - .5), ry]);
  };
  muro(-11.8, 21.4, 11.8, 21.4); muro(-11.8, 21.4, -11.8, GATE_Z); muro(11.8, 21.4, 11.8, GATE_Z);
  muro(-11.8, GATE_Z, -2.7, GATE_Z); muro(2.7, GATE_Z, 11.8, GATE_Z);
  // ossário: muro em anel com nichos de crânios
  const PR = 11.8, n = 26;
  for (let i = 0; i < n; i++) {
    const a0 = .3 + (2 * Math.PI - .6) * i / n, a1 = .3 + (2 * Math.PI - .6) * (i + 1) / n, am = (a0 + a1) / 2, w = 2 * PR * Math.sin((a1 - a0) / 2) + .06;
    wall.push(place(boxGeo(w, 4.2, .9), [Math.sin(am) * (PR + .45), 2.1, AREA.patio.z + Math.cos(am) * (PR + .45)], [0, am, 0]));
    if (i % 3 === 0) wall.push(place(boxGeo(.8, 5.4, 1.4), [Math.sin(a1) * (PR + .6), 2.7, AREA.patio.z + Math.cos(a1) * (PR + .6)], [0, a1, 0]));
  }
  // portão: pilares com crânios e arco
  for (const sx of [-1, 1]) { wall.push(place(boxGeo(1.1, 4.6, 1.1), [sx * 2.75, 2.3, GATE_Z])); addCol(sx * 2.75, GATE_Z, .8); }
  { const ag = archGeo(4.4, 1.3, .5, 1.0); wall.push(place(ag, [0, 4.6, GATE_Z])); }
  merged(wall, MAT.stone, true);
  const barG = new THREE.CylinderGeometry(.025, .025, 1.3, 5), bm = new THREE.InstancedMesh(barG, MAT.steelDark, bars.length), mt = new THREE.Matrix4(), q = new THREE.Quaternion();
  bars.forEach(([x, z], i) => { mt.compose(V(x, 1.95, z), q.identity(), V(1, 1, 1)); bm.setMatrixAt(i, mt); }); bm.castShadow = true; scene.add(bm);
  const tips = new THREE.InstancedMesh(new THREE.ConeGeometry(.05, .16, 5), MAT.steelDark, bars.length);
  bars.forEach(([x, z], i) => { mt.compose(V(x, 2.68, z), q.identity(), V(1, 1, 1)); tips.setMatrixAt(i, mt); }); scene.add(tips);
  // crânios nos nichos do ossário
  const skG = new THREE.SphereGeometry(.13, 8, 6), sk = new THREE.InstancedMesh(skG, MAT.bone, isMobile ? 160 : 320); let k = 0;
  for (let i = 0; i < sk.count; i++) {
    const a = .45 + R(0, 2 * Math.PI - .9), y = .4 + Math.floor(R(0, 9)) * .38, r = PR - .05 + R(-.04, .04);
    mt.compose(V(Math.sin(a) * r, y, AREA.patio.z + Math.cos(a) * r), q.setFromEuler(new THREE.Euler(R(-.3, .3), a + Math.PI + R(-.4, .4), 0)), V(1, 1.05, 1.1)); sk.setMatrixAt(k++, mt);
  }
  sk.count = k; sk.castShadow = true; scene.add(sk);
  // pilares do portão: crânios no alto
  for (const sx of [-1, 1]) scene.add(mk(new THREE.SphereGeometry(.32, 16, 12), MAT.bone, [sx * 2.75, 4.95, GATE_Z]));
  // folhas do portão de ferro (abrem para dentro do pátio)
  world.gateLeaves = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * 2.2, 0, GATE_Z); scene.add(pivot);
    const leaf = [];
    for (let i = 0; i < 6; i++) leaf.push(place(new THREE.CylinderGeometry(.03, .03, 3.4, 5), [-sx * (.18 + i * .36), 1.75, 0]));
    for (const y of [.4, 1.7, 3.1]) leaf.push(place(new THREE.BoxGeometry(2.2, .06, .06), [-sx * 1.1, y, 0]));
    for (let i = 0; i < 6; i++) leaf.push(place(new THREE.ConeGeometry(.05, .2, 5), [-sx * (.18 + i * .36), 3.55, 0]));
    const lm = mk(merged0(leaf), MAT.steelDark); pivot.add(lm); world.gateLeaves.push({ pivot, sx });
  }

  // lápides e cruzes em fileiras dos dois lados do caminho
  const stone = new THREE.Shape(); stone.moveTo(-.32, 0); stone.lineTo(-.32, .7); stone.quadraticCurveTo(-.32, 1.02, 0, 1.05); stone.quadraticCurveTo(.32, 1.02, .32, .7); stone.lineTo(.32, 0); stone.closePath();
  const stG = new THREE.ExtrudeGeometry(stone, { depth: .14, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 1, curveSegments: 8 }); stG.translate(0, 0, -.07);
  { const uv = stG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .5, uv.getY(i) * .5); }
  const crossG = merged0([place(new THREE.BoxGeometry(.13, 1.2, .13), [0, .6, 0]), place(new THREE.BoxGeometry(.6, .13, .13), [0, .85, 0])]);
  const spots = [];
  for (let z = 15.5; z > -28.5; z -= 2.3) for (const side of [-1, 1]) for (let x = 3.2; x < 10.8; x += 1.9) {
    const px = side * (x + R(-.25, .25)), pz = z + R(-.3, .3);
    if (MAUSOLEUS.some(([mx, mz]) => Math.abs(px - mx) < 2.6 && Math.abs(pz - mz) < 2.7)) continue;
    if (BRASEIROS.some(([bx, bz]) => Math.hypot(px - bx, pz - bz) < 2.2)) continue;
    if (COVAS.some(([cx, cz]) => Math.hypot(px - cx, pz - cz) < 1.8)) continue;
    if (Math.hypot(px - 2.8, pz - 13.5) < 1.8 || Math.hypot(px + 3, pz + 21) < 1.8) continue;
    spots.push([px, pz]);
  }
  const nS = spots.length, tomb = new THREE.InstancedMesh(stG, MAT.stone, nS), cross = new THREE.InstancedMesh(crossG, MAT.stone, nS); let a = 0, b = 0;
  spots.forEach(([x, z], i) => {
    mt.compose(V(x, -.05, z), q.setFromEuler(new THREE.Euler(R(-.12, .12), R(-.25, .25), R(-.12, .12))), V(1, R(.8, 1.2), 1));
    if (i % 4 === 3) cross.setMatrixAt(b++, mt); else tomb.setMatrixAt(a++, mt);
    addCol(x, z, .3);
  });
  tomb.count = a; cross.count = b; for (const m of [tomb, cross]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  // covas abertas (terra escura) onde os desenterrados esperam
  for (const [x, z] of COVAS) { const c = mk(new THREE.CircleGeometry(.75, 16), MAT.void, [x, .025, z], [-Math.PI / 2, 0, 0], [1, 1.5, 1], false); c.material = new THREE.MeshStandardMaterial({ color: 0x0c0907, roughness: 1 }); scene.add(c); }

  // mausoléus e árvores mortas
  const mz = []; MAUSOLEUS.forEach(([x, z, ry]) => mausoleu(x, z, ry, mz)); merged(mz, MAT.stone, true);
  [[-10, 15, 1.1], [10.2, 4, 1.2], [-10.3, -8, 1.3], [10, -14, 1], [-9.8, -26, 1.2], [9.6, -27.5, 1.1]].forEach(([x, z, s]) => deadTree(x, z, s));

  // braseiros (os três dos mausoléus apagados; dois acesos no pátio) e o altar
  BRASEIROS.forEach(([x, z]) => brazier(x, 0, z, true, false, 'obj'));
  brazier(-7.2, 0, -40.5, true, true, 'patio'); brazier(7.2, 0, -40.5, true, true, 'patio');
  const alt = [place(boxGeo(3.2, 1.0, 1.4), [ALTAR[0], .5, ALTAR[1] - 1.2]), place(boxGeo(3.6, .2, 1.7), [ALTAR[0], 1.05, ALTAR[1] - 1.2])];
  for (const sx of [-1, 1]) alt.push(place(new THREE.CylinderGeometry(.08, .12, 1.6, 8), [sx * 2.2, .8, ALTAR[1] - 1.0]));
  merged(alt, MAT.stone, true); addCol(ALTAR[0], ALTAR[1] - 1.2, 1.5);
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fireMat(sx * 5)); f.position.set(sx * 2.2, 1.75, ALTAR[1] - 1.0); f.scale.setScalar(.35); f.renderOrder = 5; scene.add(f); }
  // luz fria violeta sobre o pátio
  const pl = new THREE.PointLight(0xc6a2ff, 9, 22, 1.5); pl.position.set(0, 8.5, AREA.patio.z); scene.add(pl);

  // fogos-fátuos verdes vagando sobre as covas
  const wm = glow(0x7dffb0, 4), halo = canvasTex(64, 64, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
  const hm = new THREE.SpriteMaterial({ map: halo, color: 0x5affa0, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < (isMobile ? 8 : 14); i++) {
    const w = new THREE.Group(), x0 = (i % 2 ? 1 : -1) * R(3.5, 10), z0 = R(-28, 15), ph = R(0, 6);
    w.add(new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), wm)); const sp = new THREE.Sprite(hm); sp.scale.setScalar(.7); w.add(sp); scene.add(w);
    world.update.push(t => w.position.set(x0 + Math.sin(t * .3 + ph) * 1.2, 1.1 + Math.sin(t * 1.1 + ph) * .35, z0 + Math.cos(t * .23 + ph) * 1.4));
  }
  fogCards({ box: [-11, 11, -55, 18], y0: .3, y1: 1.0, n: isMobile ? 10 : 18, k: 1.0, color: 0x3a2a4a });
  particles({ box: [-11, 11, -56, 18] });
  crows(0, -10, 7, 13);
}
// junta geometrias soltas numa só (sem material)
function merged0(geos) { const m = merged(geos, MAT.stone, true); scene.remove(m); return m.geometry; }
