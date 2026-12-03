// Cenário da Fase 5 — O Pico da Lua Rachada: trilha nevada subindo a crista da montanha, três faróis,
// a barreira de luar e o observatório em ruínas no cume, de frente para a lua.
import * as THREE from 'three';
import { MAT, R, V, WIND, fbm, isMobile, mk, sstep } from '../util.js';
import { scene } from '../cena.js';
import { GROUND, addCol, brazier, fogCards, mountains, particles, pillar, world } from '../mundo.js';
import { archGeo, boxGeo, merged, place, skyDome } from './pecas.js';

const TRILHA = new THREE.CatmullRomCurve3([[0, 17], [2.6, 10], [-1.8, 3], [2.2, -4], [-1.8, -11], [1.6, -18], [0, -25]].map(([x, z]) => V(x, 0, z)));
export const PLATO = { t: 'circ', x: 0, z: -40, r: 12.2 };
export const BARREIRA_Z = -27.2;
const AMOSTRAS = TRILHA.getSpacedPoints(60);
// a trilha é uma corrente de círculos (o jogo prende você dentro da união deles)
export const CAMINHO = AMOSTRAS.filter((_, i) => i % 2 === 0).map(p => ({ t: 'circ', x: p.x, z: p.z, r: 4.2 }));
// faróis sempre dentro da trilha: 2,3 m do centro, alternando os lados
export const FAROIS = [[.2, 1], [.5, -1], [.8, 1]].map(([t, lado]) => { const p = TRILHA.getPointAt(t), tg = TRILHA.getTangentAt(t); return [p.x - tg.z * lado * 2.3, p.z + tg.x * lado * 2.3, lado]; });
export const altura = z => 8 * sstep(17, -27, z);
const distTrilha = (x, z) => { let d = 1e9; for (const p of AMOSTRAS) d = Math.min(d, Math.hypot(x - p.x, z - p.z)); return Math.min(d, Math.max(0, Math.hypot(x, z - PLATO.z) - PLATO.r + 4.2)); };

export function buildPico() {
  GROUND.fn = (x, z) => altura(z);
  skyDome(); mountains({ cores: [0x0d0c12, 0x2a2633, 0x1a1822] });

  // a montanha: crista com penhascos caindo dos dois lados da trilha
  const W = 110, D = 140, g = new THREE.PlaneGeometry(W, D, isMobile ? 110 : 180, isMobile ? 140 : 230); g.rotateX(-Math.PI / 2); g.translate(0, 0, -20);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = distTrilha(x, z), base = altura(Math.max(-40, z));
    const fora = Math.max(0, d - 4.6);
    p.setY(i, base - fora * 1.7 - fora * fora * .05 + fbm(x * .15, z * .15, 2.2, 3) * Math.min(1, fora * .5) * 1.6);
  }
  g.computeVertexNormals();
  const snowN = MAT.groundN.clone(); snowN.repeat.set(16, 20); snowN.needsUpdate = true;
  const snow = new THREE.MeshStandardMaterial({ color: 0xd9dde6, roughness: .88, normalMap: snowN, normalScale: new THREE.Vector2(.8, .8) });
  const terra = new THREE.Mesh(g, snow); terra.receiveShadow = true; scene.add(terra);
  // trilha de pedra
  const tr = [];
  AMOSTRAS.forEach((a, i) => { if (i % 3) return; tr.push(place(boxGeo(R(.9, 1.6), .12, R(.9, 1.6)), [a.x + R(-1, 1), altura(a.z) + .02, a.z + R(-.6, .6)], [0, R(0, 3), 0])); });
  merged(tr, MAT.stone, false);
  // pedras e marcos nas bordas
  const rk = new THREE.IcosahedronGeometry(1, 2), rm = new THREE.InstancedMesh(rk, MAT.stone, 70), mt = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
  AMOSTRAS.forEach((a, i) => {
    if (i % 2) return;
    for (const s of [-1, 1]) {
      const t = TRILHA.getTangentAt(i / (AMOSTRAS.length - 1)), nx = -t.z * s, nz = t.x * s, r = R(.5, 1.4), x = a.x + nx * (4.6 + r * .6), z = a.z + nz * (4.6 + r * .6);
      if (FAROIS.some(([fx, fz]) => Math.hypot(fx - x, fz - z) < 3.4)) continue;
      if (n < 70) { mt.compose(V(x, altura(z) - .2, z), q.setFromEuler(new THREE.Euler(R(0, 3), R(0, 3), R(0, 3))), V(r, r * .8, r)); rm.setMatrixAt(n++, mt); }
    }
  });
  rm.count = n; rm.castShadow = rm.receiveShadow = true; scene.add(rm);

  // faróis da trilha (apagados) com marcos de pedra
  FAROIS.forEach(([x, z]) => { const y = altura(z); brazier(x, y, z, true, false, 'obj'); });

  // barreira de luar na entrada do observatório
  const bm = new THREE.ShaderMaterial({
    uniforms: { uTime: WIND.uTime, uA: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime, uA; varying vec2 vUv;
      void main(){ float s = .55 + .45*sin(vUv.x*40. + uTime*1.5) * sin(vUv.x*13. - uTime*.7);
        float a = smoothstep(0., .08, vUv.x) * smoothstep(1., .92, vUv.x) * smoothstep(1., .2, vUv.y) * (.35 + .65*s);
        gl_FragColor = vec4(vec3(1., .86, .5) * a * .9 * uA, 1.); }`,
  });
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 7), bm); bar.position.set(0, altura(BARREIRA_Z) + 3.5, BARREIRA_Z); bar.renderOrder = 4; scene.add(bar);
  world.barreira = { mesh: bar, mat: bm };

  // observatório em ruínas: anel de colunas, arcos quebrados, o astrolábio e a luneta apontada para a lua
  const Y = altura(-40);
  const plat = new THREE.CylinderGeometry(PLATO.r + .6, PLATO.r + 1.6, 1.4, 64); const pm = mk(plat, MAT.stone, [0, Y - .7, PLATO.z]); pm.castShadow = false; scene.add(pm);
  const piso = new THREE.CircleGeometry(PLATO.r + .4, 64); piso.rotateX(-Math.PI / 2);
  { const uv = piso.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8); }
  scene.add(mk(piso, MAT.stone, [0, Y + .01, PLATO.z]));
  const arcos = [];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + .26; if (Math.abs(Math.sin(a / 2)) < .2) continue; // vão de entrada voltado para a trilha
    const x = Math.sin(a) * (PLATO.r + .6), z = PLATO.z + Math.cos(a) * (PLATO.r + .6);
    const c = pillar(x, z, i % 3 === 0 ? 5 : 8.6, i % 3 === 0); c.position.y = Y;
    if (i % 2 === 0) { const a2 = a + Math.PI / 12; const g2 = archGeo(4.6, 2.2, .5, .9); g2.rotateY(a2 + Math.PI / 2); arcos.push(place(g2, [Math.sin(a2) * (PLATO.r + .6), Y + 8.6, PLATO.z + Math.cos(a2) * (PLATO.r + .6)])); }
  }
  if (arcos.length) merged(arcos, MAT.stone, true);
  // astrolábio de latão girando no fundo
  const ast = new THREE.Group(); ast.position.set(0, Y + 3.2, PLATO.z - 13.6); scene.add(ast);
  scene.add(mk(new THREE.CylinderGeometry(.7, 1.1, 1.6, 16), MAT.stone, [0, Y + .8, PLATO.z - 13.6]));
  const aneis = [];
  for (let i = 0; i < 3; i++) { const r = mk(new THREE.TorusGeometry(1.6 - i * .35, .05, 8, 60), MAT.brass); ast.add(r); aneis.push(r); }
  ast.add(mk(new THREE.SphereGeometry(.28, 20, 14), glowGold(), [0, 0, 0], [0, 0, 0], 1, false));
  world.update.push(t => { aneis[0].rotation.set(t * .2, t * .3, 0); aneis[1].rotation.set(t * .35, 0, t * .25); aneis[2].rotation.set(0, t * .5, t * .4); });
  const lun = mk(new THREE.CylinderGeometry(.35, .55, 5, 16), MAT.brass, [7.4, Y + 2.8, PLATO.z - 7], [-.9, .5, 0]); scene.add(lun);
  addCol(0, PLATO.z - 13.6, 1.2); addCol(7.4, PLATO.z - 7, 1.0);
  // braseiros acesos no cume e uma luz dourada
  brazier(-6.5, Y, PLATO.z + 6.5, true, true, 'cume'); brazier(6.5, Y, PLATO.z + 6.5, true, true, 'cume');
  const gl = new THREE.PointLight(0xffe0a8, 9, 24, 1.5); gl.position.set(0, Y + 9, PLATO.z); scene.add(gl);

  fogCards({ box: [-40, 40, -70, 25], y0: -8, y1: -2, n: isMobile ? 12 : 22, k: 2.2, color: 0x4a4640 });
  particles({ box: [-12, 12, -55, 20] });
}
function glowGold() { return new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .85, .5).multiplyScalar(4) }); }
