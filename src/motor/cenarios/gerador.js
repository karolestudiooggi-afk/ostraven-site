// Gerador de cenários: monta uma fase a partir de uma receita (tipo de mapa + bioma + adereços).
// Tipos de mapa: 'campo' (área murada + portão + arena redonda), 'trilha' (caminho sinuoso que pode subir,
// com penhasco, água ou paredes dos lados, e arena no fim) e 'salao' (nave fechada + portas + abside).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT, R, V, WIND, canvasTex, deform, fbm, glow, heightField, isMobile, lathe, mk, normalTex, sstep } from '../util.js';
import { scene } from '../cena.js';
import { COLLIDERS, GROUND, addCol, brazier, castle, deadTree, fireMat, fogCards, giant, mountains, particles, pillar, world } from '../mundo.js';
import { abyssGlow, archGeo, boxGeo, crows, groundMat, merged, place, skyDome } from './pecas.js';

const geoOf = gs => mergeGeometries(gs.map(g => g.index ? g.toNonIndexed() : g));
const tinted = (base, hex, extra = {}) => { const m = base.clone(); m.color = new THREE.Color(hex); Object.assign(m, extra); return m; };

// ---------- chão por bioma ----------
function chaoMat(tipo, rep) {
  if (tipo === 'pedra') { const m = MAT.stone.clone(); m.map = MAT.stone.map.clone(); m.map.repeat.set(rep, rep); m.map.needsUpdate = true; m.normalMap = MAT.stone.normalMap.clone(); m.normalMap.repeat.set(rep, rep); m.normalMap.needsUpdate = true; return m; }
  const g = groundMat(rep);
  const cores = { cinza: 0xb2aca4, neve: 0xe2e6ee, lodo: 0x5a6448, areia: 0xc9a97a, terra: 0x8a6a52, carvao: 0x5a4a44, vidro: 0x6a7a8a, estrela: 0x4a5070, sangue: 0x8a4a46 };
  g.color.set(cores[tipo] || cores.cinza);
  if (tipo === 'neve') { g.roughness = .9; } if (tipo === 'lodo' || tipo === 'vidro') { g.roughness = .5; g.roughnessMap = null; }
  return g;
}

// ---------- adereços ----------
const PROPS = {
  arvore(x, z, k) { const m = deadTree(x, z, R(.9, 1.4) * (k.esc || 1)); m.position.y = k.yt(x, z) - .1; return 0; },
  coluna(x, z, k) { const c = pillar(x, z, R(3, 7), true); c.position.y = k.yt(x, z); return 0; },
  pedra(x, z, k, acc) { const s = R(.4, 1.3); acc.push(['pedra', x, z, s]); addCol(x, z, s * .9); return 0; },
  lapide(x, z, k, acc) { acc.push(['lapide', x, z]); addCol(x, z, .3); return 0; },
  lanca(x, z, k, acc) { acc.push(['lanca', x, z]); addCol(x, z, .14); return 0; },
  cristal(x, z, k) {
    const g = new THREE.Group(), y = k.yt(x, z), cor = k.cor || 0x8ad8ff;
    const mat = new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: .9, roughness: .15, metalness: .2, transparent: true, opacity: .88 });
    for (let i = 0; i < 5; i++) { const h = R(.6, 2.2), c = mk(new THREE.OctahedronGeometry(.3, 0), mat, [R(-.3, .3), h * .5, R(-.3, .3)], [R(-.3, .3), R(0, 3), R(-.3, .3)], [R(.5, .9), h, R(.5, .9)]); g.add(c); }
    g.position.set(x, y, z); scene.add(g); addCol(x, z, .6); return 0;
  },
  estante(x, z, k) {
    const ry = Math.round(R(0, 3)) * Math.PI / 2, y = k.yt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    g.add(mk(boxGeo(2.2, 3.2, .5), MAT.wood, [0, 1.6, 0]));
    const cores = [0x6a2a22, 0x2a3a5a, 0x4a5a2a, 0x5a4a2a, 0x3a2a4a], bk = [];
    for (let s = 0; s < 4; s++) for (let i = 0; i < 11; i++) if (R(0, 1) < .8) bk.push(place(new THREE.BoxGeometry(.13, R(.32, .5), .3), [-.95 + i * .18, .45 + s * .75, .2], [0, 0, R(-.15, .15)]));
    const bm = new THREE.Mesh(geoOf(bk), new THREE.MeshStandardMaterial({ color: cores[Math.floor(R(0, 5))], roughness: .85 })); bm.castShadow = true; g.add(bm);
    const c = Math.cos(ry), sn = Math.sin(ry); addCol(x + .6 * c, z - .6 * sn, .7); addCol(x - .6 * c, z + .6 * sn, .7); return 0;
  },
  engrenagem(x, z, k) {
    const g = new THREE.Group(), y = k.yt(x, z), r = R(1, 1.8); g.position.set(x, y + r + .2, z); g.rotation.y = R(0, 3); scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    inner.add(mk(new THREE.TorusGeometry(r, .14, 8, 32), MAT.brass)); inner.add(mk(new THREE.CylinderGeometry(.2, .2, .3, 12), MAT.steelDark, [0, 0, 0], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; inner.add(mk(new THREE.BoxGeometry(.22, .28, .2), MAT.brass, [Math.cos(a) * (r + .18), Math.sin(a) * (r + .18), 0], [0, 0, a])); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; inner.add(mk(new THREE.BoxGeometry(r * 2, .1, .08), MAT.brass, [0, 0, 0], [0, 0, a])); }
    const sp = R(.15, .4) * (R(0, 1) < .5 ? 1 : -1); world.update.push(t => { inner.rotation.z = t * sp; });
    addCol(x, z, .9); return 0;
  },
  espelho(x, z, k) {
    const y = k.yt(x, z), ry = R(-.5, .5) + (x > 0 ? -Math.PI / 2 : Math.PI / 2), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    const espelho = new THREE.MeshStandardMaterial({ color: 0xc8d2e0, metalness: 1, roughness: .04, envMapIntensity: 2.2 });
    g.add(mk(new THREE.PlaneGeometry(1.4, 2.8), espelho, [0, 1.6, .03])); g.add(mk(boxGeo(1.6, 3.1, .1), MAT.brass, [0, 1.6, -.03]));
    addCol(x, z, .55); return 0;
  },
  barco(x, z, k) {
    const y = k.yt(x, z), g = new THREE.Group(); g.position.set(x, y - .6, z); g.rotation.set(R(-.2, .2), R(0, 3), R(-.35, .35)); scene.add(g);
    const casco = deform(new THREE.CylinderGeometry(1.4, 1.4, 6, 18, 6, true, Math.PI * .5, Math.PI), v => { v.x *= 1 - Math.abs(v.y) / 6 * .6; });
    casco.rotateZ(Math.PI / 2); const cm = MAT.wood.clone(); cm.side = THREE.DoubleSide; g.add(mk(casco, cm)); g.add(mk(new THREE.CylinderGeometry(.08, .1, 5, 8), MAT.wood, [0, 2, 0], [R(-.4, .4), 0, R(-.4, .4)]));
    addCol(x + 1.4, z, 1.2); addCol(x - 1.4, z, 1.2); addCol(x, z, 1.3); return 0;
  },
  vela(x, z, k, acc) { acc.push(['vela', x, z]); return 0; },
  fogueira(x, z, k) {
    const y = k.yt(x, z); for (let i = 0; i < 4; i++) scene.add(mk(new THREE.CylinderGeometry(.06, .07, .9, 6), MAT.wood, [x, y + .08, z], [Math.PI / 2, i * .8, 0]));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fireMat(x + z)); f.position.set(x, y + .45, z); f.scale.setScalar(.6); f.renderOrder = 5; scene.add(f); addCol(x, z, .45); return 0;
  },
  sino(x, z, k) {
    const y = k.yt(x, z); scene.add(mk(boxGeo(.25, 3.2, .25), MAT.wood, [x - .9, y + 1.6, z])); scene.add(mk(boxGeo(.25, 3.2, .25), MAT.wood, [x + .9, y + 1.6, z])); scene.add(mk(boxGeo(2.2, .25, .3), MAT.wood, [x, y + 3.2, z]));
    const b = mk(lathe([[.0, .0], [.35, .05], [.45, .6], [.25, 1.0], [0, 1.05]], 20, 0), MAT.brass, [x, y + 1.95, z]); scene.add(b);
    const ph = R(0, 6); world.update.push(t => { b.rotation.z = Math.sin(t * 1.2 + ph) * .12; });
    addCol(x - .9, z, .3); addCol(x + .9, z, .3); return 0;
  },
  tenda(x, z, k) { const y = k.yt(x, z); const c = mk(new THREE.ConeGeometry(1.4, 2.2, 7, 1, true), tinted(MAT.robe, 0x6a5a48, { side: THREE.DoubleSide }), [x, y + 1.0, z], [R(-.15, .15), R(0, 3), R(-.15, .15)]); scene.add(c); addCol(x, z, 1.2); return 0; },
  estatua(x, z, k) {
    const y = k.yt(x, z), s = R(1.2, 1.6), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = R(0, 6); scene.add(g);
    g.add(mk(boxGeo(1.2, .5, 1.2), MAT.stone, [0, .25, 0]));
    g.add(mk(lathe([[.3, 0], [.25, .5], [.22, 1.0], [.28, 1.3], [.12, 1.55], [.1, 1.75], [0, 1.85]], 12), MAT.stone, [0, .5, 0], [0, 0, 0], s));
    g.add(mk(new THREE.BoxGeometry(.08, 1.6 * s, .03), MAT.stone, [.25 * s, .5 + .9 * s, .25], [0, 0, .1]));
    addCol(x, z, .75); return 0;
  },
  osso(x, z, k, acc) { acc.push(['osso', x, z]); return 0; },
  lava(x, z, k) {
    const y = k.yt(x, z), r = R(.9, 1.8), m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), lavaMat()); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .03, z); scene.add(m);
    addCol(x, z, r * .9); return 0;
  },
};
let _lava = null;
function lavaMat() {
  if (_lava) return _lava;
  _lava = new THREE.ShaderMaterial({ uniforms: { uTime: WIND.uTime }, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9,78.2)))*43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 p = vUv*6.; float v = n(p + uTime*.3) * .6 + n(p*2.3 - uTime*.5) * .4; float d = length(vUv - .5)*2.;
        vec3 c = mix(vec3(.6,.06,.0), vec3(1.,.55,.1), smoothstep(.35,.8,v)); c = mix(c, vec3(.05,.02,.02), smoothstep(.85,1.,d)); gl_FragColor = vec4(c*2.2, 1.); }` });
  return _lava;
}
// adereços em lote (uma chamada de desenho para muitos)
function lotes(acc, k) {
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion();
  const grupo = (tipo, geo, mat, fn) => {
    const it = acc.filter(a => a[0] === tipo); if (!it.length) return;
    const im = new THREE.InstancedMesh(geo, mat, it.length); it.forEach((a, i) => { fn(a, mt, q); im.setMatrixAt(i, mt); }); im.castShadow = im.receiveShadow = true; scene.add(im);
  };
  const rock = new THREE.IcosahedronGeometry(1, 2); deform(rock, v => v.multiplyScalar(1 + fbm(v.x * 1.3, v.y * 1.3, v.z * 1.3, 3) * .5));
  grupo('pedra', rock, k.pedraMat || MAT.stone, ([, x, z, s], m) => m.compose(V(x, k.yt(x, z) - .1, z), q.setFromEuler(new THREE.Euler(R(0, 3), R(0, 3), R(0, 3))), V(s, s * .75, s)));
  const st = new THREE.Shape(); st.moveTo(-.32, 0); st.lineTo(-.32, .7); st.quadraticCurveTo(-.32, 1.02, 0, 1.05); st.quadraticCurveTo(.32, 1.02, .32, .7); st.lineTo(.32, 0); st.closePath();
  const stG = new THREE.ExtrudeGeometry(st, { depth: .14, bevelEnabled: false, curveSegments: 8 }); stG.translate(0, 0, -.07);
  grupo('lapide', stG, MAT.stone, ([, x, z], m) => m.compose(V(x, k.yt(x, z) - .05, z), q.setFromEuler(new THREE.Euler(R(-.15, .15), R(-.4, .4), R(-.15, .15))), V(1, R(.8, 1.2), 1)));
  const lc = geoOf([place(new THREE.CylinderGeometry(.025, .025, 2.4, 5), [0, 1.0, 0]), place(new THREE.ConeGeometry(.06, .3, 4), [0, 2.35, 0])]);
  grupo('lanca', lc, MAT.wood, ([, x, z], m) => m.compose(V(x, k.yt(x, z) - .2, z), q.setFromEuler(new THREE.Euler(R(-.35, .35), R(0, 3), R(-.35, .35))), V(1, R(.8, 1.2), 1)));
  const os = geoOf([place(new THREE.CylinderGeometry(.04, .04, .7, 5), [0, 0, 0], [0, 0, Math.PI / 2]), place(new THREE.SphereGeometry(.07, 6, 4), [.35, 0, 0]), place(new THREE.SphereGeometry(.07, 6, 4), [-.35, 0, 0])]);
  grupo('osso', os, MAT.bone, ([, x, z], m) => m.compose(V(x, k.yt(x, z) + .05, z), q.setFromEuler(new THREE.Euler(0, R(0, 6), 0)), V(1, 1, 1)));
  // velas flutuando (pântano): corpo de cera + chama
  const velas = acc.filter(a => a[0] === 'vela');
  if (velas.length) {
    const vm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .06, .3, 8), MAT.bone, velas.length);
    velas.forEach(([, x, z], i) => {
      const y = k.yt(x, z) + (k.agua != null ? Math.max(0, k.agua - k.yt(x, z)) : 0) + .15; mt.compose(V(x, y, z), q.identity(), V(1, R(.7, 1.4), 1)); vm.setMatrixAt(i, mt);
      if (i % 2 === 0) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fireMat(x * 3 + z)); f.position.set(x, y + .25, z); f.scale.setScalar(.12); f.renderOrder = 5; scene.add(f); }
    });
    scene.add(vm);
  }
}

// ---------- bordas ----------
function borda(tipo, pts, k) {
  // pts: lista de segmentos [x0,z0,x1,z1]
  const gs = [];
  for (const [x0, z0, x1, z1] of pts) {
    const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, y = k.y(mx, mz);
    if (tipo === 'paliçada') { for (let s = .2; s < L; s += .34) { const t = s / L; gs.push(place(new THREE.CylinderGeometry(.13, .15, R(2.2, 3.0), 6), [x0 + (x1 - x0) * t, y + 1.2, z0 + (z1 - z0) * t])); gs.push(place(new THREE.ConeGeometry(.14, .4, 6), [x0 + (x1 - x0) * t, y + 2.7, z0 + (z1 - z0) * t])); } }
    else if (tipo === 'rocha') { for (let s = 0; s < L; s += 2.2) { const t = s / L, r = R(1.2, 2.2); const g = new THREE.IcosahedronGeometry(r, 1); deform(g, v => v.multiplyScalar(1 + fbm(v.x, v.y, v.z, 2) * .4)); gs.push(place(g, [x0 + (x1 - x0) * t, y + r * .5, z0 + (z1 - z0) * t], [R(0, 3), R(0, 3), 0])); } }
    else if (tipo === 'estantes') { for (let s = 1.1; s < L; s += 2.3) { const t = s / L; gs.push(place(boxGeo(2.2, 4.2, .6), [x0 + (x1 - x0) * t, y + 2.1, z0 + (z1 - z0) * t], [0, ry + Math.PI / 2, 0])); } }
    else { gs.push(place(boxGeo(.8, tipo === 'muralha' ? 4.5 : 1.6, L), [mx, y + (tipo === 'muralha' ? 2.25 : .8), mz], [0, ry, 0])); if (tipo === 'muralha') for (let s = .5; s < L; s += 1.1) { const t = s / L; gs.push(place(boxGeo(.9, .6, .5), [x0 + (x1 - x0) * t, y + 4.8, z0 + (z1 - z0) * t], [0, ry, 0])); } }
  }
  if (gs.length) merged(gs, tipo === 'paliçada' || tipo === 'estantes' ? MAT.wood : MAT.stone, tipo !== 'rocha');
}

// ---------- barreira entre a área e a arena ----------
function barreira(tipo, x, z, ry, larg, k, cor) {
  const y = k.y(x, z), b = { tipo, x, z, k: 0, aberta: false, partes: [] };
  if (tipo === 'luz') {
    const m = new THREE.ShaderMaterial({ uniforms: { uTime: WIND.uTime, uA: { value: 1 }, uC: { value: new THREE.Color(cor || 0xffdc80) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime, uA; uniform vec3 uC; varying vec2 vUv; void main(){ float s = .55 + .45*sin(vUv.x*40. + uTime*1.5)*sin(vUv.x*13. - uTime*.7);
        float a = smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x)*smoothstep(1.,.2,vUv.y)*(.35+.65*s); gl_FragColor = vec4(uC*a*.9*uA, 1.); }` });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(larg + 2, 7), m); p.position.set(x, y + 3.5, z); p.rotation.y = ry; p.renderOrder = 4; scene.add(p); b.partes.push(p);
    b.anima = k2 => { m.uniforms.uA.value = 1 - k2; p.visible = k2 < 1; };
  } else {
    // duas folhas que giram para dentro da arena (ferro ou madeira)
    const mat = tipo === 'madeira' ? MAT.wood : MAT.steelDark, c = Math.cos(ry), s = Math.sin(ry), w = larg / 2;
    for (const sx of [-1, 1]) {
      const pv = new THREE.Group(); pv.position.set(x + sx * w * c, y, z - sx * w * s); pv.rotation.y = ry; scene.add(pv);
      const gs = [];
      if (tipo === 'madeira') { gs.push(place(boxGeo(w, 5, .22), [-sx * w / 2, 2.5, 0])); for (const yy of [.8, 2.5, 4.2]) gs.push(place(new THREE.BoxGeometry(w * .95, .14, .06), [-sx * w / 2, yy, .14])); }
      else { for (let i = 0; i < 6; i++) gs.push(place(new THREE.CylinderGeometry(.035, .035, 4.2, 5), [-sx * (.18 + i * (w - .2) / 6), 2.1, 0])); for (const yy of [.5, 2, 3.7]) gs.push(place(new THREE.BoxGeometry(w, .07, .07), [-sx * w / 2, yy, 0])); }
      const lm = new THREE.Mesh(geoOf(gs), mat); lm.castShadow = true; pv.add(lm); b.partes.push({ pv, sx, ry });
    }
    b.anima = k2 => { const a = 1.7 * (1 - (1 - k2) ** 3); for (const { pv, sx, ry: r0 } of b.partes) pv.rotation.y = r0 - sx * a; };
    // pilares do portão
    for (const sx of [-1, 1]) { const px = x + sx * (w + .55) * c, pz = z - sx * (w + .55) * s; scene.add(mk(boxGeo(1.0, 5.6, 1.0), MAT.stone, [px, y + 2.8, pz])); addCol(px, pz, .75); }
  }
  return b;
}

// poça que fere quem pisa (veneno, piche, lava rasa): só o desenho; o dano fica com a fase
export function poca(x, y, z, r, cor = [.35, .9, .15]) {
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: WIND.uTime, uC: { value: new THREE.Color(...cor) } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uC; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9,78.2)))*43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 p = vUv*5.; float v = n(p + uTime*.25)*.6 + n(p*2.1 - uTime*.4)*.4; float d = length(vUv - .5)*2.;
        float bolha = smoothstep(.82, .9, n(vUv*14. + vec2(0., uTime*.6)));
        vec3 c = uC*(.35 + .9*smoothstep(.3,.85,v)) + uC*bolha*1.5; float a = smoothstep(1., .75, d)*.9; gl_FragColor = vec4(c*1.6, a); }` });
  const p = new THREE.Mesh(new THREE.CircleGeometry(r, 28), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y + .04, z); p.renderOrder = 2; scene.add(p);
  return p;
}

const inside = (x, z, s, pad = 0) => s.t === 'rect' ? x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad : Math.hypot(x - s.x, z - s.z) < s.r + pad;

// ============================================================
export function gerarCenario(R0) {
  const M = R0.mapa, B = R0.bioma || {};
  const out = { antes: [], tudo: [], arena: null, braseiros: [], inimigos: [], npcs: [], spawn: null, intro: null, barreira: null, y: () => 0, agua: B.agua ?? null };
  skyDome(); mountains({ cores: B.montanhas || [0x0b0d12, 0x1a1e27, 0x10131a] });
  if (B.castelo) castle(B.castelo); if (B.gigante) giant(B.gigante);

  if (M.tipo === 'campo' || M.tipo === 'salao') {
    const W = M.larg || 11, L = M.comp || 46, z1 = L / 2, z0 = -L / 2, AR = M.arena || 11, ac = V(0, 0, z0 - 1.2 - AR);
    const area = { t: 'rect', x0: -W, x1: W, z0, z1 }, porta = { t: 'rect', x0: -2.2, x1: 2.2, z0: z0 - 3.4, z1: z0 + 1.2 }, arena = { t: 'circ', x: ac.x, z: ac.z, r: AR };
    out.antes = [area]; out.tudo = [area, porta, arena]; out.arena = arena; out.spawn = [0, z1 - 6, Math.PI]; out.intro = [0, 5, z1 - 1];
    const relevo = B.relevo || 0; out.y = relevo ? (x, z) => (inside(x, z, arena, 1) || Math.abs(x) < 3 ? 0 : fbm(x * .08, z * .08, 4, 3) * relevo * sstep(2.5, 6, Math.abs(x))) : () => 0;
    GROUND.fn = out.y; out.yt = out.y;
    // chão
    const g = new THREE.PlaneGeometry(W * 2 + 30, L + AR * 2 + 40, isMobile ? 60 : 110, isMobile ? 80 : 150); g.rotateX(-Math.PI / 2); g.translate(0, 0, (z1 + ac.z - AR) / 2);
    if (relevo) deform(g, v => { v.y = out.y(v.x, v.z); }); g.computeVertexNormals();
    const chao = new THREE.Mesh(g, chaoMat(B.chao || 'cinza', (W * 2 + 30) / 5)); chao.receiveShadow = true; scene.add(chao);
    if (M.caminho !== false) { const pg = new THREE.PlaneGeometry(3.2, L); pg.rotateX(-Math.PI / 2); { const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.1, uv.getY(i) * L / 3); } const pm = mk(pg, MAT.stone, [0, .015, 0]); pm.castShadow = false; scene.add(pm); }
    const pa = new THREE.CircleGeometry(AR + .6, 56); pa.rotateX(-Math.PI / 2); { const uv = pa.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * AR * .6, uv.getY(i) * AR * .6); }
    const pam = mk(pa, MAT.stone, [ac.x, .02, ac.z]); pam.castShadow = false; scene.add(pam);
    // bordas da área e da arena
    const tb = B.borda || 'muro';
    if (M.tipo === 'campo') borda(tb, [[-W - .6, z1 + .6, W + .6, z1 + .6], [-W - .6, z1 + .6, -W - .6, z0], [W + .6, z1 + .6, W + .6, z0], [-W - .6, z0, -2.9, z0], [2.9, z0, W + .6, z0]], out);
    else {
      // salão: paredes altas, colunas e arcadas
      const ws = [];
      for (const sx of [-1, 1]) ws.push(place(boxGeo(1, 12, L + 1), [sx * (W + 1.2), 6, 0]));
      ws.push(place(boxGeo(W * 2 + 3, 12, 1), [0, 6, z1 + 1]));
      for (const sx of [-1, 1]) ws.push(place(boxGeo(W - 2.2, 12, 1.2), [sx * (W / 2 + 1.6), 6, z0 - .6]));
      ws.push(place(boxGeo(5, 5, 1.2), [0, 9.5, z0 - .6]));
      merged(ws, B.paredeMat === 'madeira' ? MAT.wood : MAT.stone, false);
      if (B.teto) {
        // teto escuro com vigas (não faz sombra: a luz da lua continua entrando pelas frestas)
        const tg = [place(boxGeo(W * 2 + 3.4, .5, L + 2.6), [0, 12.2, 0])];
        const vg = []; for (let z = z1 - 2; z > z0; z -= 4) vg.push(place(boxGeo(W * 2 + 2.4, .6, .5), [0, 11.6, z]));
        merged(tg, tinted(MAT.stone, 0x3a3030), false); merged(vg, MAT.wood, false);
      }
      for (let z = z1 - 5; z > z0 + 3; z -= 6) for (const sx of [-1, 1]) { const c = pillar(sx * (W - 2.6), z, 7.5, false); c.rotation.y = R(0, 6); }
    }
    const ring = [], n = 24;
    for (let i = 0; i < n; i++) {
      const a0 = .32 + (2 * Math.PI - .64) * i / n, a1 = .32 + (2 * Math.PI - .64) * (i + 1) / n, am = (a0 + a1) / 2;
      ring.push([ac.x + Math.sin(a0) * (AR + .8), ac.z + Math.cos(a0) * (AR + .8), ac.x + Math.sin(a1) * (AR + .8), ac.z + Math.cos(a1) * (AR + .8)]);
      void am;
    }
    borda(M.tipo === 'salao' ? 'muralha' : (B.bordaArena || tb), ring, out);
    out.barreira = barreira(B.barreira || 'ferro', 0, z0, 0, 4.4, out, B.corBarreira);
    // braseiros, inimigos e NPCs ao longo da área
    const nb = R0.braseiros || 3;
    for (let i = 0; i < nb; i++) { const t = (i + .5) / nb, side = i % 2 ? 1 : -1; out.braseiros.push([side * (W - 2.4), z1 - 6 - t * (L - 12)]); }
    out.npcs = [[3.2, z1 - 5.4, -2.4], [-3.2, z0 + 7, 2.3]];
    const zs = [], nI = R0.nInimigos || 9;
    for (let i = 0; i < nI; i++) zs.push([R(-W + 2.5, W - 2.5) * (i % 3 === 0 ? .35 : 1), z1 - 13 - (i + R(0, .6)) * (L - 16) / nI]);
    out.inimigos = zs;
  } else {
    // trilha: corrente de círculos ao longo de uma curva; pode subir; arena no fim
    const pts = (M.pontos || [[0, 17], [2.6, 10], [-1.8, 3], [2.2, -4], [-1.8, -11], [1.6, -18], [0, -25]]).map(([x, z]) => V(x, 0, z));
    const curva = new THREE.CatmullRomCurve3(pts), A = curva.getSpacedPoints(60), larg = M.largura || 4.2, AR = M.arena || 12, sub = M.subida || 0;
    const tEnd = curva.getTangentAt(1), pEnd = curva.getPointAt(1), ac = pEnd.clone().addScaledVector(tEnd, AR + 2.6);
    const arena = { t: 'circ', x: ac.x, z: ac.z, r: AR }, circ = A.filter((_, i) => i % 2 === 0).map(p => ({ t: 'circ', x: p.x, z: p.z, r: larg }));
    const bz = pEnd.clone().addScaledVector(tEnd, 1.6);
    out.antes = circ.filter(c => (c.x - bz.x) * tEnd.x + (c.z - bz.z) * tEnd.z < -1.8); out.tudo = [...circ, arena]; out.arena = arena;
    const p0 = curva.getPointAt(0), t0 = curva.getTangentAt(0); out.spawn = [p0.x + t0.x * 1.5, p0.z + t0.z * 1.5, Math.atan2(t0.x, t0.z)]; out.intro = [p0.x - t0.x * 5, 5, p0.z - t0.z * 5];
    const idx = (x, z) => { let d = 1e9, k = 0; for (let i = 0; i < A.length; i++) { const dd = (x - A[i].x) ** 2 + (z - A[i].z) ** 2; if (dd < d) { d = dd; k = i; } } return [k, Math.sqrt(d)]; };
    const alt = s => sub * sstep(0, 1, s);
    out.y = (x, z) => { if (Math.hypot(x - ac.x, z - ac.z) < AR + 1.5) return sub; const [k] = idx(x, z); return alt(k / (A.length - 1)); };
    GROUND.fn = out.y;
    const lado = B.lado || 'penhasco';
    const W = 120, D = 150, g = new THREE.PlaneGeometry(W, D, isMobile ? 100 : 170, isMobile ? 120 : 210); g.rotateX(-Math.PI / 2);
    const cx = (p0.x + ac.x) / 2, cz = (p0.z + ac.z) / 2; g.translate(cx, 0, cz);
    const hT = (x, z) => {
      const [k, d0] = idx(x, z), da = Math.hypot(x - ac.x, z - ac.z) - AR, d = Math.min(d0 - larg, da), base = da < 0 ? sub : alt(k / (A.length - 1)), fora = Math.max(0, d + .3);
      if (lado === 'penhasco') return base - fora * 1.7 - fora * fora * .05 + fbm(x * .15, z * .15, 2.2, 3) * Math.min(1, fora * .5) * 1.6;
      if (lado === 'parede') return base + Math.min(9, fora * 1.6 + fora * fora * .04) + fbm(x * .2, z * .2, 3, 3) * Math.min(1, fora) * 2;
      return base - Math.min(1.4, fora * .6) + fbm(x * .2, z * .2, 1, 2) * .2 * Math.min(1, fora);
    };
    out.yt = hT;
    deform(g, v => { v.y = hT(v.x, v.z); });
    g.computeVertexNormals();
    const terra = new THREE.Mesh(g, chaoMat(B.chao || 'cinza', 22)); terra.receiveShadow = true; scene.add(terra);
    const pv = []; A.forEach((a, i) => { if (i % 3) return; pv.push(place(boxGeo(R(.9, 1.5), .12, R(.9, 1.5)), [a.x + R(-1, 1), out.y(a.x, a.z) + .02, a.z + R(-.6, .6)], [0, R(0, 3), 0])); });
    merged(pv, MAT.stone, false);
    const pa = new THREE.CircleGeometry(AR + .5, 56); pa.rotateX(-Math.PI / 2); { const uv = pa.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * AR * .6, uv.getY(i) * AR * .6); }
    const pam = mk(pa, MAT.stone, [ac.x, sub + .02, ac.z]); pam.castShadow = false; scene.add(pam);
    if (lado === 'penhasco') { const c = mk(new THREE.CylinderGeometry(AR + .6, AR + 2, 3, 48), MAT.stone, [ac.x, sub - 1.5, ac.z]); c.castShadow = false; scene.add(c); }
    // colunas quebradas em volta da arena
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const dx = Math.sin(a), dz = Math.cos(a); if (dx * -tEnd.x + dz * -tEnd.z > .8) continue; const c = pillar(ac.x + dx * (AR + .7), ac.z + dz * (AR + .7), i % 3 ? 6 : 3.5, true); c.position.y = sub; }
    out.barreira = barreira(B.barreira || 'luz', bz.x, bz.z, Math.atan2(tEnd.x, tEnd.z), larg * 2, out, B.corBarreira);
    const nb = R0.braseiros || 3;
    for (let i = 0; i < nb; i++) { const t = .15 + .7 * i / Math.max(1, nb - 1), p = curva.getPointAt(t), tg = curva.getTangentAt(t), sd = i % 2 ? -1 : 1; out.braseiros.push([p.x - tg.z * sd * 2.3, p.z + tg.x * sd * 2.3]); }
    const nI = R0.nInimigos || 8;
    for (let i = 0; i < nI; i++) { const t = .18 + .78 * (i + R(0, .5)) / nI, p = curva.getPointAt(Math.min(.97, t)), tg = curva.getTangentAt(Math.min(.97, t)), off = R(-1.6, 1.6); out.inimigos.push([p.x - tg.z * off, p.z + tg.x * off]); }
    { const p = curva.getPointAt(.06), tg = curva.getTangentAt(.06); out.npcs.push([p.x + tg.z * 2.4, p.z - tg.x * 2.4, Math.atan2(-tg.x, -tg.z)]); }
    { const p = curva.getPointAt(.9), tg = curva.getTangentAt(.9); out.npcs.push([p.x - tg.z * 2.4, p.z + tg.x * 2.4, Math.atan2(-tg.x, -tg.z)]); }
    out.dist = (x, z) => idx(x, z)[1];
    if (lado === 'agua' || B.agua != null) out.agua = B.agua ?? -.25;
    if (lado === 'penhasco') {
      // mar de névoa lá embaixo: esconde o fundo do céu e some na neblina
      const mar = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ color: B.abismo || 0x0c0b10 }));
      mar.rotation.x = -Math.PI / 2; mar.position.set(cx, Math.min(0, sub) - 16, cz); scene.add(mar);
      const gl = abyssGlow(cx, Math.min(0, sub) - 15.5, cz, 260, .25); if (B.brilhoAbismo) gl.material.color.set(B.brilhoAbismo).multiplyScalar(.3);
    }
  }

  // água (pântano, porto)
  if (out.agua != null) {
    const S = isMobile ? 128 : 256, hf = heightField(S, S, (x, y) => fbm(x / 14, y / 14, 3.3, 4) + fbm(x / 4, y / 4, 9.1, 2) * .25);
    const wn = normalTex(hf, S, S, 2.2, [18, 18]);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(160, 180), new THREE.MeshStandardMaterial({ color: B.corAgua || 0x1a2420, roughness: .12, metalness: .05, transparent: true, opacity: .8, normalMap: wn, normalScale: new THREE.Vector2(.3, .3), envMapIntensity: 1.6 }));
    w.rotation.x = -Math.PI / 2; w.position.set(0, out.agua, -20); w.receiveShadow = true; w.renderOrder = 1; scene.add(w);
    world.update.push(t => wn.offset.set(t * .006, t * .011));
  }

  // braseiros
  out.braseiros.forEach(([x, z]) => brazier(x, out.y(x, z), z, true, false, 'obj'));
  const a = out.arena; for (const sx of [-1, 1]) brazier(a.x + sx * (a.r * .62), out.y(a.x, a.z), a.z + a.r * .55, true, true, 'arena');
  const luz = new THREE.PointLight(B.luzArena || 0xffd0a0, 9, a.r * 2, 1.5); luz.position.set(a.x, out.y(a.x, a.z) + 8.5, a.z); scene.add(luz);

  // adereços: espalhados longe do caminho, dos braseiros, dos inimigos e da arena
  const GRANDES = new Set(['sino', 'tenda', 'estante', 'barco', 'espelho', 'engrenagem', 'estatua', 'coluna', 'arvore', 'cristal']);
  const livre = (x, z, tipo) => {
    const big = GRANDES.has(tipo);
    if (inside(x, z, a, 2)) return false;
    if (out.dist ? out.dist(x, z) < (M.largura || 4.2) + .2 || out.dist(x, z) > (M.largura || 4.2) + 9 : (Math.abs(x) < 3 || !out.tudo.some(s => inside(x, z, s, -1)))) return false;
    // no campo e no salão, as peças grandes ficam junto das paredes, longe do meio por onde se anda
    if (!out.dist && big && Math.abs(x) < (M.larg || 11) - 4) return false;
    if (out.braseiros.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < (big ? 4.5 : 3.4))) return false;
    if (out.npcs.some(([nx, nz]) => Math.hypot(x - nx, z - nz) < 2.2)) return false;
    if (out.inimigos.some(([ex, ez]) => Math.hypot(x - ex, z - ez) < 1.8)) return false;
    if (Math.hypot(x - out.spawn[0], z - out.spawn[1]) < 4) return false;
    if (COLLIDERS.some(c => Math.hypot(x - c.x, z - c.z) < c.r + .9)) return false;
    return true;
  };
  const caixa = out.dist ? [-40, 40, -90, 30] : [-(M.larg || 11), M.larg || 11, -(M.comp || 46) / 2, (M.comp || 46) / 2];
  const acc = [];
  for (const [tipo, n] of (B.props || [])) {
    let feitos = 0, tent = 0;
    while (feitos < n && tent++ < n * 40) {
      const x = R(caixa[0], caixa[1]), z = R(caixa[2], caixa[3]);
      if (!livre(x, z, tipo)) continue;
      PROPS[tipo](x, z, Object.assign(out, { cor: B.corCristal }), acc); feitos++;
    }
  }
  lotes(acc, Object.assign(out, { pedraMat: B.pedraMat === 'escura' ? tinted(MAT.stone, 0x5a5050) : null }));

  // atmosfera
  const box = out.dist ? [Math.min(out.spawn[0], a.x) - 14, Math.max(out.spawn[0], a.x) + 14, a.z - a.r - 4, out.spawn[1] + 6] : [-(M.larg || 11), M.larg || 11, a.z - a.r, (M.comp || 46) / 2];
  fogCards({ box, y0: .3, y1: 1.2, n: isMobile ? 9 : 16, k: 1.0, color: B.nevoaCards || 0x3a3a44 });
  particles({ box });
  if (B.corvos) crows(a.x, a.z + 8, 7, 13);
  return out;
}
