// Utilidades: ruído, texturas procedurais, geometria e materiais
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

// ============================================================
//  UTILIDADES — ruído, texturas procedurais, materiais, helpers
// ============================================================
export const isMobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const perlin = new ImprovedNoise();
export const nz = (x, y, z = 0) => perlin.noise(x, y, z);
export function fbm(x, y, z = 0, o = 4) { let a = .5, f = 1, s = 0; for (let i = 0; i < o; i++) { s += a * nz(x * f, y * f, z * f); f *= 2.07; a *= .5; } return s; }
export let _seed = 20251202;
export function rnd() { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; }
export const R = (a = 0, b = 1) => a + (b - a) * rnd();
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
export const clamp01 = x => Math.min(1, Math.max(0, x));
export const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const tick = () => new Promise(r => setTimeout(r, 0));

// ---------- texturas ----------
export function canvasTex(w, h, draw, { srgb = false, rep = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4; return t;
}
// campo de altura "costurável" (repete sem emenda)
export function heightField(w, h, fn) {
  const a = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h;
    a[y * w + x] = fn(x, y) * (1 - u) * (1 - v) + fn(x - w, y) * u * (1 - v) + fn(x, y - h) * (1 - u) * v + fn(x - w, y - h) * u * v;
  }
  return a;
}
export function normalTex(hf, w, h, str = 2, rep = [1, 1]) {
  return canvasTex(w, h, g => {
    const img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = hf[y * w + (x - 1 + w) % w], r = hf[y * w + (x + 1) % w];
      const u = hf[((y - 1 + h) % h) * w + x], dn = hf[((y + 1) % h) * w + x];
      const nx = (l - r) * str, ny = (dn - u) * str, L = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
      d[i] = (nx / L * .5 + .5) * 255; d[i + 1] = (ny / L * .5 + .5) * 255; d[i + 2] = (1 / L * .5 + .5) * 255; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { rep });
}
export function pixTex(w, h, fn, opt) {
  return canvasTex(w, h, g => {
    const img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = fn(x, y, y * w + x), i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] ?? 255;
    }
    g.putImageData(img, 0, 0);
  }, opt);
}

// ---------- tecido com vento (shader injetado) ----------
export const WIND = { uTime: { value: 0 } };
export function clothify(m, amp = 1) {
  m.userData.amp = { value: amp };
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = WIND.uTime; sh.uniforms.uAmp = m.userData.amp;
    sh.vertexShader = 'attribute float aW;\nuniform float uTime;\nuniform float uAmp;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = vec3(position);
      float w = aW * aW * uAmp;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      float ph = uTime * 1.6 + wp.x * 1.1 + wp.y * 2.3 + wp.z * 0.8;
      transformed += normal * (sin(ph) * 0.045 + sin(ph * 2.37 + 1.7) * 0.022) * w;
      transformed.z -= (0.07 + 0.05 * sin(uTime * 0.7 + wp.x)) * w;
      transformed.x += sin(ph * 0.63 + wp.y * 3.0) * 0.03 * w;`);
  };
  return m;
}
export function addWeight(geo, fn) {
  const p = geo.attributes.position, W = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) W[i] = fn(i, p);
  geo.setAttribute('aW', new THREE.BufferAttribute(W, 1));
  return geo;
}

// ---------- geometria ----------
export function mk(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  if (p.isVector3) m.position.copy(p); else m.position.set(p[0], p[1], p[2]);
  m.rotation.set(r[0], r[1], r[2]);
  if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
  m.castShadow = shadow; m.receiveShadow = true; return m;
}
export const v2 = a => a.map(p => new THREE.Vector2(p[0], p[1]));
export function lathe(pts, seg = 32, ps = Math.PI, pl = Math.PI * 2) { return new THREE.LatheGeometry(v2(pts), seg, ps, pl); }
export function deform(geo, fn) {
  const p = geo.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return geo;
}
// membro: perfil de torno entre dois pontos
export function limb(a, b, prof, mat, seg = 20) {
  const d = V().subVectors(b, a), L = d.length();
  const g = new THREE.LatheGeometry(prof.map(([r, t]) => new THREE.Vector2(r, t * L)), seg);
  const m = new THREE.Mesh(g, mat); m.position.copy(a);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); m.castShadow = m.receiveShadow = true; return m;
}
// tubo afunilado ao longo de uma curva
export function taperTube(curve, seg, rad, rFn) {
  const fr = curve.computeFrenetFrames(seg, false), pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, P = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], r = rFn(t);
    for (let j = 0; j <= rad; j++) {
      const a = j / rad * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const nx = c * N.x + s * B.x, ny = c * N.y + s * B.y, nzz = c * N.z + s * B.z;
      pos.push(P.x + r * nx, P.y + r * ny, P.z + r * nzz); nor.push(nx, ny, nzz); uv.push(j / rad, t);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
    const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
export const crv = pts => new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2])));
export function glow(hex, k) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) }); }

// ---------- capa / manto ----------
export function cloakGeo({ w0 = .26, w1 = .58, top = 1.46, len = 1.4, arc = 1.78, trail = .22, folds = 7, su = 30, sv = 40 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1, su, sv), p = g.attributes.position, uvA = g.attributes.uv;
  const W = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const u = uvA.getX(i), v = 1 - uvA.getY(i), ang = (u - .5) * 2 * arc;
    const r = w0 + (w1 - w0) * Math.pow(v, .8) + Math.sin(ang * folds) * .028 * v;
    p.setXYZ(i, Math.sin(ang) * r, top - len * v, -Math.cos(ang) * r * .85 - trail * v * v);
    W[i] = v;
  }
  g.setAttribute('aW', new THREE.BufferAttribute(W, 1)); g.computeVertexNormals(); return g;
}

// ---------- materiais ----------
export const MAT = {};
export function buildMaterials() {
  const S = isMobile ? 128 : 256, S2 = isMobile ? 256 : 512;
  // metal martelado + arranhões
  const mh = heightField(S, S, (x, y) => fbm(x / 26, y / 26, 1.3, 4) * .9 + fbm(x / 6, y / 6, 7.1, 2) * .12);
  const metalN = normalTex(mh, S, S, 7);
  const metalR = canvasTex(S, S, (g, w, h) => {
    const img = g.createImageData(w, h), d = img.data;
    for (let i = 0; i < w * h; i++) { const v = 118 + mh[i] * 38; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    for (let k = 0; k < 340; k++) {
      const x = R(0, w), y = R(0, h), a = R(0, Math.PI), l = R(4, 40), c = rnd() < .55 ? 60 : 190;
      g.strokeStyle = `rgba(${c},${c},${c},${R(.15, .45)})`; g.lineWidth = R(.4, 1.2);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });
  const n2 = (s) => { const t = metalN.clone(); t.repeat.set(s, s); t.needsUpdate = true; return t; };
  MAT.steel = new THREE.MeshStandardMaterial({ color: 0x6a6e75, metalness: 1, roughness: 1, roughnessMap: metalR, normalMap: metalN, normalScale: new THREE.Vector2(.1, .1) });
  MAT.steelDS = MAT.steel.clone(); MAT.steelDS.side = THREE.DoubleSide;
  MAT.steelDark = new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 1, roughness: 1.2, roughnessMap: metalR, normalMap: metalN, normalScale: new THREE.Vector2(.2, .2) });
  MAT.blade = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: .28, flatShading: true, normalMap: n2(2), normalScale: new THREE.Vector2(.25, .25) });
  MAT.brass = new THREE.MeshStandardMaterial({ color: 0x6e5532, metalness: 1, roughness: 1.1, roughnessMap: metalR, normalMap: metalN, normalScale: new THREE.Vector2(.15, .15) });
  MAT.rust = new THREE.MeshStandardMaterial({ color: 0x4a362a, metalness: .55, roughness: .95, roughnessMap: metalR, normalMap: metalN });

  // malha de cota (anéis)
  const cm = 64, chH = heightField(cm, cm, () => 0);
  for (let y = 0; y < cm; y++) for (let x = 0; x < cm; x++) {
    let best = 9;
    for (let j = -1; j <= 4; j++) for (let i = -1; i <= 4; i++) {
      const cx = i * 16 + (j % 2 ? 8 : 0), cy = j * 16; best = Math.min(best, Math.abs(Math.hypot(x - cx, y - cy) - 7) / 3);
    }
    chH[y * cm + x] = Math.max(0, 1 - best);
  }
  const chainN = normalTex(chH, cm, cm, 2.5, [14, 14]);
  MAT.mail = new THREE.MeshStandardMaterial({ color: 0x3b3e44, metalness: 1, roughness: .55, normalMap: chainN, normalScale: new THREE.Vector2(1.2, 1.2), side: THREE.DoubleSide });

  // pedra
  const sh = heightField(S2, S2, (x, y) => {
    const n = fbm(x / 70, y / 70, 3.3, 5), c = Math.abs(fbm(x / 90, y / 90, 9.1, 3));
    return n * .9 - sstep(.05, 0, c) * .9 + fbm(x / 8, y / 8, 2, 2) * .15;
  });
  const stoneN = normalTex(sh, S2, S2, 5);
  const stoneC = pixTex(S2, S2, (x, y, i) => {
    const h = sh[i], k = 58 + h * 40 + fbm(x / 30, y / 30, 5.5, 3) * 18;
    return [k * 1.02, k * .99, k * .95];
  }, { srgb: true });
  MAT.stone = new THREE.MeshStandardMaterial({ map: stoneC, normalMap: stoneN, normalScale: new THREE.Vector2(1.2, 1.2), roughness: .95, color: 0xb9b4ad });
  MAT.bark = new THREE.MeshStandardMaterial({ color: 0x1b1612, roughness: 1, normalMap: stoneN, normalScale: new THREE.Vector2(2, 2) });

  // chão de cinza com poças
  const gh = heightField(S2, S2, (x, y) => fbm(x / 50, y / 50, 1.7, 5) + fbm(x / 6, y / 6, 4.4, 2) * .25);
  const pud = (i) => sstep(-.08, -.22, gh[i]);
  MAT.groundN = normalTex(gh, S2, S2, 4, [40, 40]);
  MAT.groundC = pixTex(S2, S2, (x, y, i) => {
    const k = 36 + gh[i] * 26 + fbm(x / 12, y / 12, 8, 2) * 10 - pud(i) * 14; return [k * 1.0, k * .96, k * .92];
  }, { srgb: true, rep: [40, 40] });
  MAT.groundR = pixTex(S2, S2, (x, y, i) => { const v = 240 - pud(i) * 215; return [v, v, v]; }, { rep: [40, 40] });

  // couro
  const lh = heightField(S, S, (x, y) => fbm(x / 9, y / 9, 6, 3) + fbm(x / 40, y / 40, 1, 2) * .5);
  const leatherN = normalTex(lh, S, S, 2.4, [3, 3]);
  MAT.leather = new THREE.MeshStandardMaterial({ color: 0x3d2a1c, roughness: .62, normalMap: leatherN });
  MAT.leatherDark = new THREE.MeshStandardMaterial({ color: 0x1d1510, roughness: .7, normalMap: leatherN, side: THREE.DoubleSide });
  MAT.fur = new THREE.MeshStandardMaterial({ color: 0x2b231b, roughness: 1, normalMap: stoneN, normalScale: new THREE.Vector2(3, 3), side: THREE.DoubleSide });

  // faixas / bandagens (listras)
  const strip = pixTex(64, 128, (x, y) => { const b = 150 + Math.sin(y * .45 + x * .05 + fbm(x / 9, y / 9, 2, 2) * 3) * 14 + fbm(x / 5, y / 5, 9, 2) * 40; return [b, b * .93, b * .82]; }, { srgb: true, rep: [2, 1] });
  MAT.bandage = new THREE.MeshStandardMaterial({ map: strip, roughness: 1, color: 0x5d564b, normalMap: leatherN });
  const ridgeH = heightField(64, 64, (x, y) => Math.sin(y * .6) * .5 + fbm(x / 6, y / 6, 3, 2) * .3);
  MAT.horn = new THREE.MeshStandardMaterial({ color: 0x2f2620, roughness: .45, normalMap: normalTex(ridgeH, 64, 64, 2, [1, 8]) });
  MAT.wood = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: .8, normalMap: normalTex(ridgeH, 64, 64, 1.5, [1, 10]) });
  MAT.rope = new THREE.MeshStandardMaterial({ color: 0x5c4d36, roughness: 1, normalMap: normalTex(ridgeH, 64, 64, 3, [8, 2]) });

  // osso e porcelana com kintsugi
  MAT.bone = new THREE.MeshPhysicalMaterial({ color: 0xa89e8a, roughness: .55, clearcoat: .2, clearcoatRoughness: .5, normalMap: leatherN, normalScale: new THREE.Vector2(.5, .5) });
  const cracks = (g, w, h, col, base) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.strokeStyle = col; g.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      let x = R(0, w), y = R(0, h); g.lineWidth = R(1.2, 2.6); g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 14; s++) { x += R(-18, 18); y += R(4, 16) * (k % 2 ? 1 : -1); g.lineTo(x, y); }
      g.stroke();
    }
  };
  _seed = 777; const kMap = canvasTex(256, 256, (g, w, h) => {
    cracks(g, w, h, '#b48a3c', '#e3dccb');
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < w * h; i++) { const n = R(-6, 6); d[i * 4] += n; d[i * 4 + 1] += n; d[i * 4 + 2] += n; }
    g.putImageData(img, 0, 0);
  }, { srgb: true });
  _seed = 777; const kMet = canvasTex(256, 256, (g, w, h) => cracks(g, w, h, '#ffffff', '#000000'));
  MAT.porcelain = new THREE.MeshPhysicalMaterial({ map: kMap, metalnessMap: kMet, metalness: 1, roughness: .28, clearcoat: .9, clearcoatRoughness: .15 });

  // tecido rasgado (alpha)
  const torn = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000';
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 3) {
      const deep = rnd() < .08 ? R(30, 70) : 0;
      g.lineTo(x, h - 6 - Math.abs(nz(x * .09, 3.3)) * 34 - deep - R(0, 6));
    }
    g.lineTo(w, h); g.closePath(); g.fill();
    for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(R(8, w - 8), R(h * .45, h * .85), R(2, 6), R(4, 12), R(0, 3), 0, 7); g.fill(); }
  });
  const sheenCrimson = { color: 0x4f0c13, roughness: .82, sheen: 1, sheenColor: new THREE.Color(0x9a2b33), sheenRoughness: .45, side: THREE.DoubleSide };
  MAT.cloak = clothify(new THREE.MeshPhysicalMaterial({ ...sheenCrimson, alphaMap: torn, alphaTest: .5 }));
  MAT.cloakFolds = true;
  MAT.cloakDark = clothify(new THREE.MeshPhysicalMaterial({ color: 0x15161a, roughness: .9, sheen: .8, sheenColor: new THREE.Color(0x3a4150), side: THREE.DoubleSide, alphaMap: torn, alphaTest: .5 }));

  // brasão (lua rachada sobre espada) para tabardo e estandartes
  const sigil = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#4a0c12'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${R(0, .12)})`; g.fillRect(R(0, w), R(0, h), R(1, 3), R(1, 8)); }
    g.strokeStyle = '#c49a4e'; g.fillStyle = '#c49a4e'; g.lineWidth = 7;
    g.strokeRect(14, 14, w - 28, h - 28);
    const cx = w / 2, cy = h * .33;
    g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(cx - 8, cy - 64); g.lineTo(cx + 12, cy - 22); g.lineTo(cx - 10, cy + 6); g.lineTo(cx + 9, cy + 30); g.lineTo(cx - 4, cy + 64); g.lineWidth = 6; g.stroke();
    g.beginPath(); g.moveTo(cx, cy + 92); g.lineTo(cx - 9, cy + 112); g.lineTo(cx - 9, cy + 270); g.lineTo(cx, cy + 300); g.lineTo(cx + 9, cy + 270); g.lineTo(cx + 9, cy + 112); g.closePath(); g.fill();
    g.fillRect(cx - 44, cy + 104, 88, 10); g.beginPath(); g.arc(cx, cy + 82, 10, 0, 7); g.fill();
  }, { srgb: true });
  MAT.tabard = clothify(new THREE.MeshPhysicalMaterial({ map: sigil, roughness: .8, sheen: .8, sheenColor: new THREE.Color(0x9a2b33), side: THREE.DoubleSide }), .5);
  MAT.banner = clothify(new THREE.MeshPhysicalMaterial({ map: sigil, roughness: .85, sheen: .7, sheenColor: new THREE.Color(0x8a2a30), side: THREE.DoubleSide, alphaMap: torn, alphaTest: .5 }), 1.6);

  // mantos dos personagens — pregas verticais + trama fina
  const foldH = heightField(S, S, (x, y) => Math.sin(x / S * Math.PI * 2 * 3 + fbm(x / 45, y / 70, 3.7, 3) * 4.5) * .5 + fbm(x / 22, y / 90, 6.1, 3) * .45 + fbm(x / 6, y / 6, 1.1, 2) * .08 + (Math.sin(x * 1.9) * Math.sin(y * 1.9)) * .025);
  MAT.foldN = normalTex(foldH, S, S, 2.2, [2, 1]);
  const robe = (c, sc) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .95, sheen: .55, sheenColor: new THREE.Color(sc), sheenRoughness: .7, side: THREE.DoubleSide, normalMap: MAT.foldN, normalScale: new THREE.Vector2(.8, .8) });
  MAT.robe = robe(0x2e2a24, 0x5a5044);
  MAT.robeDark = robe(0x151412, 0x34302a);
  MAT.seer = robe(0x0c1113, 0x284448);
  MAT.skin = new THREE.MeshPhysicalMaterial({ color: 0x5c4232, roughness: .58, sheen: .35, sheenColor: new THREE.Color(0xc07a60), normalMap: leatherN, normalScale: new THREE.Vector2(.25, .25) });
  MAT.beard = new THREE.MeshStandardMaterial({ color: 0x6d6862, roughness: 1, normalMap: MAT.foldN, normalScale: new THREE.Vector2(2, 2) });
  MAT.feather = new THREE.MeshStandardMaterial({ color: 0x0c0d11, roughness: .42, metalness: .15, side: THREE.DoubleSide });
  MAT.void = new THREE.MeshBasicMaterial({ color: 0x000000 });
  MAT.glass = new THREE.MeshStandardMaterial({ color: 0xffb36b, emissive: 0xff8a3a, emissiveIntensity: 1.2, transparent: true, opacity: .35, roughness: .1, depthWrite: false });
}

export function hoodRim(r, ps, pl, tl, pos, rot, scl, mat, rad = .013) {
  const pts = [], m = new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...scl));
  const P = (ph, th) => V(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th)).applyMatrix4(m);
  for (let i = 12; i >= 1; i--) pts.push(P(ps, tl * i / 12));
  for (let i = 1; i <= 12; i++) pts.push(P(ps + pl, tl * i / 12));
  return mk(taperTube(new THREE.CatmullRomCurve3(pts), 48, 8, t => rad * (.7 + .3 * Math.sin(t * Math.PI))), mat);
}
export function sanitizeNormals(root) {
  root.traverse(o => {
    const n = o.geometry && o.geometry.attributes.normal; if (!n) return;
    for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); if (!(l > 1e-4)) n.setXYZ(i, 0, 1, 0); }
  });
}

export function rimify(m, hex, k) {
  const prev = m.onBeforeCompile; m.userData.rim = { value: new THREE.Color(hex).multiplyScalar(k) };
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r); sh.uniforms.uRim = m.userData.rim;
    sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fr = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        totalEmissiveRadiance += uRim * pow(fr, 3.5) * (0.55 + 0.45 * clamp(normal.y + 0.4, 0.0, 1.0)); }`);
  };
  m.customProgramCacheKey = () => (m.userData.amp ? 'cloth' : '') + 'rim';
  m.needsUpdate = true; return m;
}
