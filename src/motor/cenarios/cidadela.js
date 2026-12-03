// Cenário da Fase 3 — A Cidadela Afogada: nave alagada, colunas, janelas ogivais, portas do trono e a abside.
import * as THREE from 'three';
import { MAT, R, V, WIND, fbm, heightField, isMobile, mk, normalTex } from '../util.js';
import { scene } from '../cena.js';
import { GROUND, MOON_DIR, addCol, brazier, fireMat, fogCards, mountains, particles, pillar, world } from '../mundo.js';
import { archGeo, boxGeo, merged, place, skyDome } from './pecas.js';

export const WATER_Y = .28;
export const AREA = {
  nave: { t: 'rect', x0: -8.2, x1: 8.2, z0: -33.7, z1: 15.6 },
  door: { t: 'rect', x0: -2.25, x1: 2.25, z0: -37.5, z1: -33 },
  apse: { t: 'circ', x: 0, z: -46.5, r: 10.4 },
};
export const ISLANDS = [[-6.9, 6], [6.9, -12], [-6.9, -24]];
export const STATUES = [[-8, 0], [8, 6], [-8, -12], [8, -18], [8, -30], [-8, -30]];
export const THRONE = [0, -54.6];
const COLS_Z = [9, 3, -3, -9, -15, -21, -27], BAYS = [12, 6, 0, -6, -12, -18, -24, -30];

function beamMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: WIND.uTime, uK: { value: 1 }, uCol: { value: new THREE.Color(.45, .8, .75) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime, uK; uniform vec3 uCol; varying vec2 vUv; varying float vF;
      void main(){ float a = pow(vF,2.5) * pow(vUv.y,1.3) * smoothstep(0.,.35,vUv.y) * (.8+.2*sin(uTime*.6+vUv.x*24.)); gl_FragColor = vec4(uCol*a*.06*uK, 1.); }`,
  });
}

export function buildCidadela() {
  GROUND.fn = (x, z) => {
    for (const [ix, iz] of ISLANDS) if (Math.hypot(x - ix, z - iz) < 1.5) return .42;
    const d = Math.hypot(x - THRONE[0], z - THRONE[1] - 1.6); if (d < 3.4) return .66; if (d < 4.5) return .34;
    return 0;
  };
  skyDome(); mountains({ cores: [0x060d0d, 0x10201f, 0x0b1615] });

  // piso de lajes (sob a água) e paredes
  const floorG = new THREE.PlaneGeometry(26, 80, 1, 1); floorG.rotateX(-Math.PI / 2);
  { const uv = floorG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 26 * .3, uv.getY(i) * 80 * .3); }
  const floor = mk(floorG, MAT.stone, [0, 0, -22]); floor.castShadow = false; scene.add(floor);

  const walls = [];
  // paredes laterais: um vão por baia, com janela ogival
  for (const sx of [-1, 1]) for (const bz of BAYS) {
    const s = new THREE.Shape(); s.moveTo(-3, 0); s.lineTo(-3, 16); s.lineTo(3, 16); s.lineTo(3, 0); s.lineTo(-3, 0);
    const h = new THREE.Path(); h.moveTo(-1.15, 3.6); h.lineTo(1.15, 3.6); h.lineTo(1.15, 8.2); h.quadraticCurveTo(1.15, 9.7, 0, 10.4); h.quadraticCurveTo(-1.15, 9.7, -1.15, 8.2); h.lineTo(-1.15, 3.6); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -.5);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .3, uv.getY(i) * .3);
    g.rotateY(Math.PI / 2); walls.push(place(g, [sx * 9.4, 0, bz]));
    if (rndBroken(bz, sx)) walls.push(place(boxGeo(1, R(1, 3), 6.02), [sx * 9.4, 16 + R(.2, 1), bz]));
  }
  // parede da entrada (com o portal arrombado) e parede do fundo (portas do trono + rosácea)
  const endWall = (z, door, rose) => {
    const s = new THREE.Shape(); s.moveTo(-9.9, 0); s.lineTo(-9.9, 17); s.lineTo(9.9, 17); s.lineTo(9.9, 0); s.lineTo(door, 0); s.lineTo(door, 6); s.quadraticCurveTo(door, 7.6, 0, 8.2); s.quadraticCurveTo(-door, 7.6, -door, 6); s.lineTo(-door, 0); s.lineTo(-9.9, 0);
    if (rose) { const c = new THREE.Path(); c.absarc(0, 12, 2.3, 0, Math.PI * 2, true); s.holes.push(c); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -.6);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .3, uv.getY(i) * .3);
    walls.push(place(g, [0, 0, z]));
  };
  endWall(16.4, 3, false); endWall(-34.6, 2.4, true);
  // abside: parede em anel, contrafortes e frestas de luz
  const AR = 11.4, slits = [];
  for (let i = 0; i < 22; i++) {
    const a0 = .5 + (2 * Math.PI - 1) * i / 22, a1 = .5 + (2 * Math.PI - 1) * (i + 1) / 22, am = (a0 + a1) / 2, w = 2 * AR * Math.sin((a1 - a0) / 2) + .08;
    walls.push(place(boxGeo(w, 18, 1.1), [Math.sin(am) * (AR + .5), 9, AREA.apse.z + Math.cos(am) * (AR + .5)], [0, am, 0]));
    if (i % 2 === 0) walls.push(place(boxGeo(.9, 16, 1.6), [Math.sin(a1) * (AR + 1.2), 8, AREA.apse.z + Math.cos(a1) * (AR + 1.2)], [0, a1, 0]));
    else slits.push([Math.sin(am) * (AR - .06), AREA.apse.z + Math.cos(am) * (AR - .06), am]);
  }
  // ligação da abside com a nave
  for (const sx of [-1, 1]) walls.push(place(boxGeo(1.2, 17, 4.6), [sx * 3.4, 8.5, -36.2]), place(boxGeo(4, 17, 1.2), [sx * 6.6, 8.5, -37.6]));
  merged(walls, MAT.stone, false);
  const slitMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, .75, .7), fog: false });
  for (const [x, z, a] of slits) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.36, 6.4), slitMat); m.position.set(x, 8.5, z); m.rotation.y = a + Math.PI; scene.add(m); }
  world.slitMat = slitMat;

  // colunas e arcadas
  const arcs = [];
  for (const sx of [-5, 5]) {
    for (const z of COLS_Z) { const p = pillar(sx, z, 8.6, false); p.rotation.set(0, R(0, 6), 0); }
    for (let i = 0; i < COLS_Z.length - 1; i++) { const g = archGeo(4.9, 2.6, .55, 1.1); g.rotateY(Math.PI / 2); arcs.push(place(g, [sx, 8.6, (COLS_Z[i] + COLS_Z[i + 1]) / 2])); }
    arcs.push(place(boxGeo(1.1, 2.6, 37), [sx, 13.95, -9]));
  }
  // nervuras do teto que restaram
  for (const z of [6, -6, -18, -30]) { const g = archGeo(9.0, 4.6, .45, .7); arcs.push(place(g, [0, 12.6, z])); }
  merged(arcs, MAT.stone, true);
  // destroços: coluna caída e blocos dentro d'água
  const deb = [];
  const fallen = (x, z, ry, l) => { const g = new THREE.CylinderGeometry(.5, .5, l, 18); g.rotateZ(Math.PI / 2); deb.push(place(g, [x, .38, z], [0, ry, 0])); for (let k = -l / 2 + .4; k < l / 2; k += .8) addCol(x + Math.cos(ry) * k, z - Math.sin(ry) * k, .55); };
  fallen(6.9, 1.6, 1.25, 3.2); fallen(-6.8, -17.6, -1.4, 3.0); fallen(7.2, -28, 1.5, 2.6);
  for (let i = 0; i < 16; i++) { const x = (R(0, 1) < .5 ? -1 : 1) * R(6.2, 8.3), z = R(-32, 14); if (ISLANDS.some(([a, b]) => Math.hypot(a - x, b - z) < 2.4)) continue; deb.push(place(boxGeo(R(.4, 1), R(.3, .7), R(.4, 1)), [x, R(.05, .25), z], [R(-.4, .4), R(0, 3), R(-.4, .4)])); }
  merged(deb, MAT.stone, true);

  // ilhas dos braseiros
  for (const [x, z] of ISLANDS) {
    scene.add(mk(new THREE.CylinderGeometry(1.5, 1.65, .42, 28), MAT.stone, [x, .21, z]));
    brazier(x, .42, z, true, false, 'obj');
  }
  // trono
  const th = [];
  th.push(place(new THREE.CylinderGeometry(4.5, 4.6, .34, 40), [THRONE[0], .17, THRONE[1] + 1.6]), place(new THREE.CylinderGeometry(3.4, 3.5, .32, 40), [THRONE[0], .5, THRONE[1] + 1.6]));
  th.push(place(boxGeo(3, 5.6, .7), [THRONE[0], 3.4, THRONE[1] - .9]), place(boxGeo(2.8, .7, 1.9), [THRONE[0], 1.0, THRONE[1]]));
  for (const sx of [-1, 1]) th.push(place(boxGeo(.45, 1.4, 1.9), [sx * 1.35, 1.35, THRONE[1]]));
  for (let i = 0; i < 7; i++) { const h = 1 + (3 - Math.abs(i - 3)) * .45; const g = new THREE.ConeGeometry(.16, h, 6); th.push(place(g, [(i - 3) * .42, 6.2 + h / 2, THRONE[1] - .9])); }
  merged(th, MAT.stone, true);
  addCol(THRONE[0], THRONE[1] - .9, 1.1);
  brazier(-4.8, 0, -50, true, true, 'trono'); brazier(4.8, 0, -50, true, true, 'trono');

  // portas do trono (duas folhas que giram)
  world.doors = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * 2.4, 0, -34.0); scene.add(pivot);
    const leaf = mk(boxGeo(2.4, 7.3, .22), MAT.wood, [-sx * 1.2, 3.65, 0]); pivot.add(leaf);
    for (const y of [1.2, 3.6, 6]) pivot.add(mk(new THREE.BoxGeometry(2.3, .14, .05), MAT.steelDark, [-sx * 1.2, y, .14]));
    pivot.add(mk(new THREE.TorusGeometry(.16, .03, 6, 14), MAT.steelDark, [-sx * .35, 3.3, .2]));
    world.doors.push({ pivot, sx });
  }

  // água: normal animada, reflexo do céu
  const S = isMobile ? 128 : 256, hf = heightField(S, S, (x, y) => fbm(x / 14, y / 14, 3.3, 4) + fbm(x / 4, y / 4, 9.1, 2) * .25);
  const wn = normalTex(hf, S, S, 2.2, [7, 22]);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(26, 80), new THREE.MeshStandardMaterial({ color: 0x12302d, roughness: .12, metalness: .05, transparent: true, opacity: .72, normalMap: wn, normalScale: new THREE.Vector2(.3, .3), envMapIntensity: 1.8 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, WATER_Y, -22); water.receiveShadow = true; water.renderOrder = 1; scene.add(water);
  world.water = water;
  world.update.push(t => { wn.offset.set(t * .006, t * .011); });

  // feixes de luar pelas janelas da esquerda
  world.beamMat = beamMat();
  const dir = V(1, -.75, -.2).normalize();
  for (const bz of [6, -6, -18, -30]) {
    const geo = new THREE.CylinderGeometry(.9, 1.8, 13, 24, 1, true); geo.translate(0, -6.5, 0);
    const m = new THREE.Mesh(geo, world.beamMat); m.position.set(-9.2, 8, bz); m.quaternion.setFromUnitVectors(V(0, -1, 0), dir); m.renderOrder = 3; scene.add(m);
  }
  // velas sobre as bases das estátuas
  const candles = [];
  for (const [x, z, y0] of [...STATUES.map(([x, z]) => [x - Math.sign(x) * .45, z + .5, .6]), [-1.7, -51.4, .66], [1.7, -51.4, .66]]) for (let i = 0; i < 3; i++) {
    const cx = x + R(-.22, .22), cz = z + R(-.25, .25), h = R(.12, .3);
    candles.push([cx, y0 + h, cz]); scene.add(mk(new THREE.CylinderGeometry(.035, .04, h, 8), MAT.bone, [cx, y0 + h / 2, cz]));
  }
  for (const [x, y, z] of candles) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fireMat(x * 3 + z)); f.position.set(x, y + .07, z); f.scale.setScalar(.14); f.renderOrder = 5; scene.add(f); }

  fogCards({ box: [-8, 8, -56, 15], y0: .35, y1: 1.0, n: isMobile ? 8 : 14, k: .9, color: 0x24403c });
  particles({ box: [-8, 8, -55, 15] });
}
function rndBroken(z, sx) { return ((z * 7 + sx * 3) & 3) === 1; }
