// Mundo: céu, lua rachada, ruínas, fogo, névoa, partículas e colisores
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT, R, V, WIND, addWeight, canvasTex, clamp01, cloakGeo, deform, fbm, glow, isMobile, lathe, lerp, mk, nz, rnd, sstep, taperTube, v2 } from './util.js';
import { scene } from './cena.js';

// ============================================================
//  MUNDO — céu, lua rachada, ruínas, fogo, névoa, partículas
// ============================================================
export const MOON_DIR = V(.05, .28, -1).normalize();
export const NOISE_GLSL = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p*=2.02;a*=.5;}return s;}`;

export const SKY_U = { uTime: { value: 0 }, uFlash: { value: 0 }, uEclipse: { value: 0 }, uMoon: { value: MOON_DIR.clone() },
  // cores do céu (cada fase pode trocar; os valores padrão são os do Campo e da abertura)
  uSkyLo: { value: new THREE.Color(.045, .05, .064) }, uSkyHi: { value: new THREE.Color(.004, .005, .008) }, uGlow: { value: new THREE.Color(.28, .05, .035) },
  uCloudD: { value: new THREE.Color(.018, .02, .026) }, uCloudL: { value: new THREE.Color(.2, .17, .17) }, uMoonCol: { value: new THREE.Color(1, .94, .86) }, uMoonR: { value: .05 } };
// aplica uma paleta { lo, hi, glow, cloudD, cloudL, moon } (arrays rgb)
export function skyPalette(p) { for (const [k, u] of [['lo', 'uSkyLo'], ['hi', 'uSkyHi'], ['glow', 'uGlow'], ['cloudD', 'uCloudD'], ['cloudL', 'uCloudL'], ['moon', 'uMoonCol']]) if (p[k]) SKY_U[u].value.setRGB(...p[k]); if (p.moonR) SKY_U.uMoonR.value = p.moonR; }
export function skyMaterial(simple = false) {
  return new THREE.ShaderMaterial({
    uniforms: SKY_U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: NOISE_GLSL + `
    varying vec3 vDir; uniform float uTime, uFlash, uEclipse, uMoonR; uniform vec3 uMoon, uSkyLo, uSkyHi, uGlow, uCloudD, uCloudL, uMoonCol;
    void main(){
      vec3 d = normalize(vDir); float h = d.y; float md = max(dot(d, uMoon), 0.);
      vec3 col = mix(uSkyLo, uSkyHi, smoothstep(-.05,.6,h));
      col += mix(uGlow, vec3(.28,.05,.035), uEclipse) * pow(md, 10.) * (.7 + uEclipse*1.6) * smoothstep(.45,-.05,h);
      col = mix(col, col*vec3(1.5,.55,.5) + vec3(.03,.0,.0)*smoothstep(.5,-.1,h), uEclipse);
      col += vec3(.6,.55,.52) * pow(md, 400.) * .7 + vec3(.3,.09,.06) * pow(md, 60.) * .3;
      ${simple ? '' : `
      vec2 cp = d.xz / (max(h,0.)+.22);
      float c = fbm3(vec3(cp*1.25 + vec2(uTime*.012, uTime*.005), uTime*.015));
      float cl = smoothstep(.42,.78,c) * smoothstep(-.02,.22,h);
      vec3 ccol = mix(uCloudD, uCloudL, pow(md,5.)) + uFlash*vec3(.55,.6,.75)*c*1.4;
      col = mix(col, ccol, cl*.9);
      float R = uMoonR; vec3 rt = normalize(cross(uMoon, vec3(0,1,0))); vec3 up = cross(rt, uMoon);
      vec2 q = vec2(dot(d,rt), dot(d,up)) / R; float r = length(q);
      if (md > .75 && r < 1.05){
        float disc = smoothstep(1., .975, r);
        float surf = .72 + .3*fbm3(vec3(q*2.6,1.)) - .22*smoothstep(.55,.35,fbm3(vec3(q*5.,4.)));
        float k = abs(fbm3(vec3(q*1.7,9.)) - .5); float crack = smoothstep(.022,.0,k) * smoothstep(1.,.6,r);
        vec3 moon = mix(uMoonCol, vec3(1.,.22,.12), uEclipse) * surf * (1.5 + uEclipse*.8) * (.55 + .45*sqrt(max(0.,1.-r*r)));
        moon = mix(moon, vec3(7.,1.1,.45), crack);
        col = mix(col, moon, disc * (1.-cl*.55));
      }
      col += uFlash * vec3(.12,.14,.2) * smoothstep(-.1,.5,h);`}
      gl_FragColor = vec4(col, 1.);
    }`
  });
}

// ---------- fogo (billboard procedural) ----------
export const FIRE_U = { uTime: WIND.uTime };
export function fireMat(seed) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: WIND.uTime, uSeed: { value: seed }, uSize: { value: new THREE.Vector2(1.0, 1.35) } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `uniform vec2 uSize; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.,0.,0.,1.); mv.xy += position.xy * uSize; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: NOISE_GLSL + `
    uniform float uTime, uSeed; varying vec2 vUv;
    void main(){
      vec2 uv = vUv; float t = uTime + uSeed*10.;
      float n = fbm3(vec3(uv.x*3.0, uv.y*2.2 - t*2.4, t*.35 + uSeed));
      float n2 = fbm3(vec3(uv.x*6.5, uv.y*4. - t*3.6, t*.5 + uSeed*3.));
      float x = abs(uv.x - .5 + (n-.5)*.35*uv.y) * 2.;
      float wd = mix(.78, .1, pow(uv.y, .8));
      float body = 1. - smoothstep(wd*.3, wd, x);
      float hgt = smoothstep(0.,.08,uv.y) * (1. - smoothstep(.2, .9, uv.y + (n-.5)*.5));
      float tongues = smoothstep(.25, .65, n2 + (1.-uv.y)*.35);
      float f = clamp(body*hgt*tongues*1.5, 0., 1.) * smoothstep(1., .75, x) * smoothstep(1., .85, uv.y);
      vec3 c = mix(vec3(.75,.1,.02), vec3(1.,.42,.08), smoothstep(.1,.55,f));
      c = mix(c, vec3(1.,.72,.38), smoothstep(.85,1.,f));
      gl_FragColor = vec4(c * f * 2.6, 1.);
    }`
  });
}

export const world = { lights: [], fires: [], fogCards: [], update: [], braziers: [] };
export const COLLIDERS = [];
export let CLEAR = [];
export const inClear = (x, z, pad = 0) => CLEAR.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + pad);
export const addCol = (x, z, r) => COLLIDERS.push({ x, z, r });
export const setClear = c => { CLEAR = c; };

export function brazier(x, y, z, withLight = true, lit = true, tag = '') {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const stand = lathe([[.22, 0], [.2, .05], [.07, .12], [.05, .7], [.08, .78], [.06, .82]], 24, 0);
  g.add(mk(stand, MAT.steelDark));
  const bowl = lathe([[.06, .8], [.22, .86], [.36, .98], [.4, 1.06], [.37, 1.07], [.33, 1.0], [.2, .92], [.0, .9]], 28, 0);
  g.add(mk(bowl, MAT.steelDark));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(mk(new THREE.ConeGeometry(.025, .14, 6), MAT.steelDark, [Math.sin(a) * .39, 1.12, Math.cos(a) * .39])); }
  const coalMat = glow(0xff4a12, 2.2), coal = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 1), coalMat); coal.scale.set(1, .25, 1); coal.position.y = 1.0; g.add(coal);
  const ash = mk(new THREE.IcosahedronGeometry(.3, 1), MAT.steelDark, [0, 1.0, 0], [0, 0, 0], [1, .25, 1]); g.add(ash);
  const flames = [];
  for (let i = 0; i < 2; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fireMat(x + i * 3.1)); f.position.y = 1.55 + i * .05; f.renderOrder = 5; g.add(f); flames.push(f); }
  const b = { group: g, x, z, tag, lit, L: null, k: lit ? 1 : 0 };
  if (withLight) { const L = new THREE.PointLight(0xff8a4a, 7, 0, 2); L.position.set(0, 1.6, 0); g.add(L); b.L = L; world.fires.push({ L, base: 7, seed: R(0, 100), b }); }
  b.set = on => { b.lit = on; };
  b.apply = () => { flames.forEach(f => { f.visible = b.k > .02; f.scale.setScalar(.3 + .7 * b.k); }); coal.visible = b.k > .02; ash.visible = !coal.visible; coalMat.color.setHex(0xff4a12).multiplyScalar(2.2 * b.k); };
  b.apply(); world.braziers.push(b);
  addCol(x, z, .48);
  scene.add(g); return b;
}

export function deadTree(x, z, s = 1) {
  const geos = [];
  const branch = (o, dir, len, r, depth) => {
    const p1 = o.clone().addScaledVector(dir, len * .5).add(V(R(-.3, .3), 0, R(-.3, .3)).multiplyScalar(len * .2));
    const p2 = o.clone().addScaledVector(dir, len);
    geos.push(taperTube(new THREE.CatmullRomCurve3([o, p1, p2]), 8, 7, t => lerp(r, r * .45, t)));
    if (depth <= 0) return;
    const n = depth > 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const nd = dir.clone().add(V(R(-.9, .9), R(-.1, .5), R(-.9, .9))).normalize();
      branch(p2.clone().addScaledVector(dir, -len * R(0, .25)), nd, len * R(.55, .75), r * .5, depth - 1);
    }
  };
  branch(V(0, -.3, 0), V(R(-.1, .1), 1, R(-.1, .1)).normalize(), 3.2 * s, .28 * s, 4);
  const m = mk(mergeGeometries(geos), MAT.bark, [x, 0, z], [0, R(0, 6), 0]); scene.add(m); addCol(x, z, .38 * s); return m;
}

export function pillar(x, z, h, broken = true) {
  const seg = 28, prof = [[.78, 0], [.78, .28], [.62, .38], [.56, .5]];
  for (let y = .7; y < h - .4; y += .6) prof.push([.52, y]);
  prof.push([.55, h - .3], [.66, h - .15], [.7, h], [0, h]);
  const geo = lathe(prof, seg, 0);
  deform(geo, (v) => {
    const a = Math.atan2(v.x, v.z), r = Math.hypot(v.x, v.z);
    if (v.y > .45 && v.y < h - .35) { const f = 1 - .05 * Math.max(0, Math.cos(a * 14)); v.x *= f; v.z *= f; }
    if (broken && v.y > h - .6) { v.y -= Math.abs(nz(a * 2.2 + x, z)) * 1.4 + .1; }
  });
  const m = mk(geo, MAT.stone, [x, 0, z], [R(-.04, .04), R(0, 6), R(-.04, .04)]); scene.add(m); addCol(x, z, .82); return m;
}

export function gothicArch(o = {}) {
  const AX = o.x ?? 0, AZ = o.z ?? -7, AS = o.s ?? 1, ARY = o.ry ?? 0, extras = o.extras ?? (o.x === undefined && o.z === undefined);
  const s = new THREE.Shape(); const W = 3.3, H0 = 6.2, AP = 10.2;
  s.moveTo(-W, 0); s.lineTo(-W, H0); s.quadraticCurveTo(-W, AP - 1.2, 0, AP); s.quadraticCurveTo(W, AP - 1.2, W, H0); s.lineTo(W, 0); s.lineTo(-W, 0);
  const hole = new THREE.Path(); const w = 2.15, h0 = 5.5, ap = 8.4;
  hole.moveTo(-w, 0); hole.lineTo(w, 0); hole.lineTo(w, h0); hole.quadraticCurveTo(w, ap - 1, 0, ap); hole.quadraticCurveTo(-w, ap - 1, -w, h0); hole.lineTo(-w, 0);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 2, curveSegments: 24 });
  geo.translate(0, 0, -.65);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .22, uv.getY(i) * .22);
  const m = mk(geo, MAT.stone, [AX, 0, AZ], [0, ARY, 0], AS); scene.add(m);
  const cr = Math.cos(ARY), sr = Math.sin(ARY);
  for (const sx of [-1, 1]) for (const dz of [-.45, .45]) { const lx = sx * 2.72 * AS, lz = dz * AS; addCol(AX + lx * cr + lz * sr, AZ - lx * sr + lz * cr, .62 * AS); }
  for (let i = 0; i < 7; i++) { const lx = R(-3, 3) * AS; scene.add(mk(new THREE.BoxGeometry(R(.4, .9) * AS, R(.3, .6) * AS, 1.4 * AS), MAT.stone, [AX + lx * cr, (R(9.4, 10.1) - Math.abs(i - 3) * .35) * AS, AZ - lx * sr], [0, ARY, R(-.3, .3)])); }
  if (!extras) return m;
  // corrente pendurada
  const chain = []; for (let i = 0; i < 26; i++) chain.push(V(1.2 + Math.sin(i * .2) * .05, 8.0 - i * .16, -6.9));
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(.06, .016, 6, 12), MAT.steelDark, chain.length);
  const q = new THREE.Quaternion(), mt = new THREE.Matrix4();
  chain.forEach((p, i) => { q.setFromEuler(new THREE.Euler(0, i % 2 ? Math.PI / 2 : 0, 0)); mt.compose(p, q, V(1, 1.5, 1)); links.setMatrixAt(i, mt); });
  links.castShadow = true; scene.add(links);
  // gaiola pendurada
  const cage = new THREE.Group(); cage.position.set(1.2, 3.4, -6.9);
  cage.add(mk(lathe([[.0, .9], [.3, .85], [.36, .7]], 16, 0), MAT.steelDark));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cage.add(mk(new THREE.CylinderGeometry(.012, .012, .75, 4), MAT.steelDark, [Math.sin(a) * .34, .33, Math.cos(a) * .34])); }
  cage.add(mk(new THREE.CylinderGeometry(.36, .36, .04, 16), MAT.steelDark, [0, -.04, 0]));
  scene.add(cage); world.update.push(t => { cage.rotation.y = Math.sin(t * .4) * .25; cage.rotation.z = Math.sin(t * .7) * .03; });
}

export function hangingCage(x, y, z, k = 1) {
  const cage = new THREE.Group(); cage.position.set(x, y, z); cage.scale.setScalar(k);
  cage.add(mk(lathe([[.0, .9], [.3, .85], [.36, .7]], 16, 0), MAT.steelDark));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cage.add(mk(new THREE.CylinderGeometry(.012, .012, .75, 4), MAT.steelDark, [Math.sin(a) * .34, .33, Math.cos(a) * .34])); }
  cage.add(mk(new THREE.CylinderGeometry(.36, .36, .04, 16), MAT.steelDark, [0, -.04, 0]));
  const links = []; for (let i = 0; i < 10; i++) links.push(mk(new THREE.TorusGeometry(.05, .014, 6, 10), MAT.steelDark, [0, .95 + i * .13, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], [1, 1.5, 1]));
  links.forEach(l => cage.add(l));
  const ph = R(0, 6); scene.add(cage); world.update.push(t => { cage.rotation.z = Math.sin(t * .9 + ph) * .06; cage.rotation.y = Math.sin(t * .4 + ph) * .3; });
  return cage;
}

export function dais() {
  const top = .4;
  scene.add(mk(new THREE.CylinderGeometry(4.3, 4.45, .2, 64), MAT.stone, [0, .1, 0]));
  scene.add(mk(new THREE.CylinderGeometry(3.7, 3.8, .2, 64), MAT.stone, [0, .3, 0]));
  // lajes rachadas
  const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .06, 1), MAT.stone, 40); let k = 0; const mt = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 60 && k < 40; i++) {
    const a = R(0, Math.PI * 2), r = R(0, 3.4); const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (Math.hypot(x, z - .3) < .9) continue;
    q.setFromEuler(new THREE.Euler(R(-.03, .03), R(0, 3), R(-.03, .03))); mt.compose(V(x, top + .01, z), q, V(R(.6, 1.1), 1, R(.6, 1.1))); slabs.setMatrixAt(k++, mt);
  }
  slabs.count = k; slabs.receiveShadow = true; scene.add(slabs);
  // círculo rúnico
  const rune = canvasTex(512, 512, (g, w) => {
    const c = w / 2; g.strokeStyle = '#fff'; g.lineWidth = 3;
    [235, 222, 160].forEach(r => { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); });
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 2; g.save(); g.translate(c + Math.cos(a) * 192, c + Math.sin(a) * 192); g.rotate(a + Math.PI / 2);
      g.lineWidth = 2.5; g.beginPath(); const t = i % 5;
      g.moveTo(-8, -14); g.lineTo(0, 14); if (t > 0) { g.moveTo(0, -14); g.lineTo(8, 4); } if (t > 2) { g.moveTo(-8, 0); g.lineTo(8, 0); } if (t === 4) { g.arc(0, -4, 5, 0, 7); }
      g.stroke(); g.restore();
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 160, c + Math.sin(a) * 160); g.lineTo(c + Math.cos(a + 2.094) * 160, c + Math.sin(a + 2.094) * 160); g.stroke(); }
  });
  const rm = new THREE.MeshBasicMaterial({ map: rune, color: new THREE.Color(0xb3121c).multiplyScalar(.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), rm); ring.rotation.x = -Math.PI / 2; ring.position.y = top + .045; scene.add(ring);
  world.rune = rm;
}

export function swordField(n) {
  const parts = [];
  const bl = new THREE.LatheGeometry(v2([[0, -.4], [.028, -.3], [.032, .6], [0, .64]]), 4); bl.scale(1.3, 1, .3); parts.push(bl);
  const gd = new THREE.BoxGeometry(.3, .03, .04); gd.translate(0, .65, 0); parts.push(gd);
  const gp = new THREE.CylinderGeometry(.018, .018, .2, 6); gp.translate(0, .76, 0); parts.push(gp);
  const pm = new THREE.SphereGeometry(.03, 8, 6); pm.translate(0, .88, 0); parts.push(pm);
  const geo = mergeGeometries(parts.map(p => p.toNonIndexed ? (p.index ? p.toNonIndexed() : p) : p).map(p => { p.deleteAttribute('uv'); return p; }));
  geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, MAT.rust, n); const mt = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
  while (k < n) {
    const x = R(-16, 18), z = R(-9, 4.6);
    if (inClear(x, z) || Math.hypot(x, z) < 5 || Math.hypot(x - 7.8, z - 2.2) < 1.8 || Math.hypot(x + 7.6, z - 2.6) < 1.8 || Math.hypot(x + 8.5, z + 6) < 2 || (x < 2 && rnd() < .65)) continue;
    q.setFromEuler(new THREE.Euler(R(-.35, .35), R(0, 6), R(-.35, .35)));
    mt.compose(V(x, R(-.25, .05), z), q, V(1, R(1.1, 1.5), 1).multiplyScalar(R(.9, 1.15))); im.setMatrixAt(k++, mt);
  }
  im.castShadow = true; im.receiveShadow = true; scene.add(im);
}

export function rocks(n) {
  const geo = new THREE.IcosahedronGeometry(1, 3); deform(geo, v => { const s = 1 + fbm(v.x * 1.3, v.y * 1.3, v.z * 1.3, 3) * .55; v.multiplyScalar(s); v.y *= .6; });
  const im = new THREE.InstancedMesh(geo, MAT.stone, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    let x, z; do { x = R(-30, 30); z = R(-30, 14); } while (inClear(x, z, 1) || (z > 3 && Math.abs(x) < 22) || Math.hypot(x, z) < 5.5 || Math.hypot(x - 7.8, z - 2.2) < 2 || Math.hypot(x + 7.6, z - 2.6) < 2 || Math.hypot(x + 8.5, z + 6) < 2.4);
    q.setFromEuler(new THREE.Euler(R(0, 3), R(0, 3), R(0, 3))); const s = R(.2, 1) * (Math.hypot(x, z) > 15 ? 1.8 : 1);
    mt.compose(V(x, -.05, z), q, V(s, s, s)); im.setMatrixAt(i, mt); addCol(x, z, s * .95);
  }
  im.castShadow = im.receiveShadow = true; scene.add(im);
}

export function banner(x, z, flip) {
  const pole = mk(new THREE.CylinderGeometry(.06, .08, 6.4, 8), MAT.wood, [x, 3.2, z]); scene.add(pole); addCol(x, z, .2);
  scene.add(mk(new THREE.CylinderGeometry(.04, .04, 1.5, 6), MAT.wood, [x, 6.1, z + .02], [0, 0, Math.PI / 2]));
  scene.add(mk(new THREE.ConeGeometry(.09, .3, 6), MAT.brass, [x, 6.55, z]));
  const geo = new THREE.PlaneGeometry(1.25, 3.4, 8, 30); geo.translate(0, -1.7, 0);
  addWeight(geo, (i, p) => -p.getY(i) / 3.4);
  const b = mk(geo, MAT.banner, [x, 6.05, z + .06], [0, flip ? Math.PI : 0, 0]); scene.add(b);
}

export function mountains(o = {}) {
  const ring = (rad, base, amp, c0, c1, seed) => {
    const geo = new THREE.CylinderGeometry(rad, rad, 1, 320, 1, true), p = geo.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), top = p.getY(i) > 0;
      let h = base + amp * Math.pow(1 - Math.abs(nz(a * 2.3, seed)), 2.2) + amp * .35 * nz(a * 9, seed + 3) + amp * .12 * nz(a * 30, seed);
      const toMoon = Math.abs(((a - Math.atan2(MOON_DIR.x, MOON_DIR.z) + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (toMoon < .3) h *= .55 + toMoon * 1.5;
      p.setY(i, top ? h : -6);
      const c = top ? c1 : c0; col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.BackSide })));
  };
  const c = o.cores || [0x0b0d12, 0x1a1e27, 0x10131a];
  ring(175, 10, 34, new THREE.Color(c[0]), new THREE.Color(c[1]), 11);
  ring(115, 3, 20, new THREE.Color(c[0]), new THREE.Color(c[2]), 4);
}

export function castle(o = {}) {
  const g = new THREE.Group(); g.position.set(o.x ?? -44, o.y ?? 0, o.z ?? -98); g.scale.setScalar(o.s ?? 1);
  const dark = new THREE.MeshBasicMaterial({ color: 0x07080b, fog: false });
  const cliff = new THREE.Mesh(new THREE.ConeGeometry(16, 24, 7), dark); cliff.position.y = 4; g.add(cliff);
  const spire = (x, z, h, w) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), dark); b.position.set(x, 14 + h / 2, z); g.add(b);
    const c = new THREE.Mesh(new THREE.ConeGeometry(w * .8, h * .5, 4), dark); c.position.set(x, 14 + h + h * .25, z); c.rotation.y = .78; g.add(c);
    for (let i = 0; i < 3; i++) if (rnd() < .7) { const wdw = new THREE.Mesh(new THREE.PlaneGeometry(.35, .7), glow(0xff8a3a, 3)); wdw.position.set(x + R(-w * .3, w * .3), 14 + R(h * .3, h * .9), z + w / 2 + .05); g.add(wdw); }
  };
  spire(0, 0, 14, 3.2); spire(-4, 2, 9, 2.4); spire(4.5, 1, 11, 2.2); spire(-7, -1, 6, 2); spire(8, -2, 7, 1.8); spire(2, -3, 18, 1.6);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(20, 5, 2), dark); wall.position.set(0, 15.5, 2); g.add(wall);
  scene.add(g);
}

export function giant(o = {}) {
  const g = new THREE.Group();
  const dark = new THREE.ShaderMaterial({
    uniforms: { uFlash: SKY_U.uFlash, uTime: WIND.uTime, uRim: { value: new THREE.Color(0x46506a) } }, fog: false, side: THREE.DoubleSide,
    vertexShader: `attribute float aW; uniform float uTime; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 p = position; float w = aW*aW; p.x += sin(uTime*.7 + position.y*9.)*.008*w; p.z += (-.012 + sin(uTime*.5 + position.x*12.)*.006)*w;
        vec4 mv = modelViewMatrix*vec4(p,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uFlash; uniform vec3 uRim; varying vec3 vN; varying vec3 vV;
      void main(){ float fr = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.6); vec3 c = vec3(.004,.005,.007) + uRim*fr*(.55 + uFlash*5.); gl_FragColor = vec4(c, 1.); }`
  });
  // aura avermelhada atrás do colosso
  const aura = canvasTex(256, 256, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
  world.auraMat = new THREE.MeshBasicMaterial({ map: aura, color: new THREE.Color(.34, .07, .05).multiplyScalar(.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const am = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), world.auraMat); am.position.set(48, 30, -160); am.scale.set(150, 120, 1); am.lookAt(0, 10, 0); scene.add(am);
  g.add(new THREE.Mesh(deform(lathe([[.42, 0], [.33, .3], [.22, .55], [.19, .68], [.25, .78], [.28, .84], [.2, .9], [.08, .93], [0, .935]], 48, 0), v => {
    const a = Math.atan2(v.x, v.z); const f = 1 + .06 * Math.sin(a * 11 + v.y * 4) * sstep(.7, .1, v.y); v.x *= f; v.z *= f * .8; if (v.y > .6) v.z += (v.y - .6) * (v.y - .6) * .8;
  }), dark));
  const head = new THREE.Mesh(new THREE.SphereGeometry(.085, 24, 16), dark); head.position.set(0, .985, .07); head.scale.set(1, 1.2, 1); g.add(head);
  const veil = new THREE.Mesh(cloakGeo({ w0: .098, w1: .21, top: 1.07, len: .24, arc: 2.6, trail: .05, folds: 9 }), dark); veil.position.z = .07; g.add(veil);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2, h = .07 + (i % 3) * .05 + R(0, .04);
    const c = new THREE.Mesh(new THREE.ConeGeometry(.012, h, 4), dark); c.position.set(Math.sin(a) * .075, 1.06 + h / 2, .07 + Math.cos(a) * .07);
    c.rotation.set(Math.cos(a) * .25, 0, -Math.sin(a) * .25); g.add(c);
  }
  world.kingEyes = glow(0xff1a10, 3.5);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.009, 8, 6), world.kingEyes); e.position.set(s * .028, .99, .165); e.scale.set(1.6, .6, 1); g.add(e); }
  // espada gigante fincada — espelho da Juramentada
  const sw = new THREE.Mesh(new THREE.BoxGeometry(.045, .62, .012), dark); sw.position.set(0, .31, .36); g.add(sw);
  const gd = new THREE.Mesh(new THREE.BoxGeometry(.2, .02, .02), dark); gd.position.set(0, .62, .36); g.add(gd);
  for (const s of [-1, 1]) { const hnd = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 8), dark); hnd.position.set(s * .03, .68, .36); g.add(hnd); const arm = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .32, 8), dark); arm.position.set(s * .14, .78, .22); arm.rotation.set(.9, 0, s * .5); g.add(arm); }
  g.position.set(o.x ?? 42, o.y ?? -18, o.z ?? -135); g.rotation.y = o.ry ?? -.32; g.scale.setScalar(o.s ?? 64); scene.add(g); world.giant = g;
}

export function particles(o = {}) {
  const n = isMobile ? 650 : 1500, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (o.box) { const [x0, x1, z0, z1] = o.box; pos[i * 3] = R(x0, x1); pos[i * 3 + 1] = R(0, 1.5); pos[i * 3 + 2] = R(z0, z1); }
    else { const near = rnd() < .5; const a = R(0, 6.28), r = near ? R(0, 4.5) : R(3, 16); pos[i * 3] = Math.sin(a) * r; pos[i * 3 + 1] = R(0, 1.5); pos[i * 3 + 2] = Math.cos(a) * r - 1; }
    seed[i] = rnd();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  world.emberMat = new THREE.ShaderMaterial({
    uniforms: { uTime: WIND.uTime, uSize: { value: 48 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime, uSize; attribute float aSeed; varying float vA, vH;
    void main(){ vec3 p = position; float life = fract(uTime*.05*(.5+aSeed) + aSeed*7.13);
      p.y += life*13.; p.x += sin(uTime*.6 + aSeed*40. + life*5.)*1.3*life + life*2.5; p.z += cos(uTime*.45 + aSeed*30.)*1.1*life;
      vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv;
      gl_PointSize = uSize * (.35 + aSeed*.8) * (1. - life*.6) / -mv.z;
      vA = smoothstep(0.,.06,life) * (1.-smoothstep(.55,1.,life)) * (.55 + .45*sin(uTime*9. + aSeed*90.)); vH = 1.-life; }`,
    fragmentShader: `varying float vA, vH; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.0,d); a*=a;
      vec3 c = mix(vec3(1.,.22,.04), vec3(1.,.7,.3), vH) * 3.2; gl_FragColor = vec4(c*a*vA, 1.); }`
  });
  scene.add(new THREE.Points(g, world.emberMat));

  const m = isMobile ? 900 : 2200, ap = new Float32Array(m * 3), as = new Float32Array(m);
  const ab = o.box ? [o.box[0] - 6, o.box[1] + 6, o.box[2] - 6, o.box[3] + 6] : [-25, 25, -25, 20];
  for (let i = 0; i < m; i++) { ap[i * 3] = R(ab[0], ab[1]); ap[i * 3 + 1] = R(0, 18); ap[i * 3 + 2] = R(ab[2], ab[3]); as[i] = rnd(); }
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3)); ag.setAttribute('aSeed', new THREE.BufferAttribute(as, 1));
  world.ashMat = new THREE.ShaderMaterial({
    uniforms: { uTime: WIND.uTime, uSize: { value: 40 } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uSize; attribute float aSeed; varying float vA;
    void main(){ vec3 p = position; p.y = mod(p.y - uTime*(.35+aSeed*.4), 18.); p.x += sin(uTime*.4+aSeed*20.+p.y*.3)*.8 + uTime*.25; p.x = mod(p.x+25.,50.)-25.;
      vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv; gl_PointSize = uSize*(.4+aSeed)/ -mv.z; vA = smoothstep(18.,14.,p.y)*smoothstep(0.,1.,p.y)*.55; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(.5,.5,.52), smoothstep(.5,.15,d)*vA); }`
  });
  scene.add(new THREE.Points(ag, world.ashMat));
}

export function fogCards(o = {}) {
  const tex = canvasTex(256, 128, (g, w, h) => {
    const img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm(x / 40, y / 30, 2.2, 4) * .5 + .5, ex = Math.sin(Math.PI * x / w), ey = Math.pow(Math.sin(Math.PI * y / h), 1.5);
      const a = clamp01((n - .25) * 1.6) * ex * ey; const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a * 255;
    }
    g.putImageData(img, 0, 0);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: o.color ?? 0x3a4253, transparent: true, opacity: .1, depthWrite: false, fog: false });
  for (let i = 0; i < (o.n ?? (isMobile ? 12 : 20)); i++) {
    const a = R(0, 6.28), r = R(4, 26); const m = new THREE.Mesh(new THREE.PlaneGeometry(R(9, 15) * (o.k ?? 1), R(2.5, 4) * (o.k ?? 1)), mat.clone());
    if (o.box) m.position.set(R(o.box[0], o.box[1]), R(o.y0 ?? .6, o.y1 ?? 1.6), R(o.box[2], o.box[3]));
    else m.position.set(Math.sin(a) * r, R(.6, 1.6), Math.cos(a) * r - 2); m.userData = { sp: R(.1, .3), base: m.position.clone(), o: R(.05, .11) }; m.material.opacity = m.userData.o;
    m.renderOrder = 2; scene.add(m); world.fogCards.push(m);
  }
}

export function lightBeams() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: WIND.uTime, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime, uK; varying vec2 vUv; varying float vF;
      void main(){ float a = pow(vF,2.5) * pow(vUv.y,1.4) * smoothstep(0.,.5,1.-vUv.y+.15) * (.8+.2*sin(uTime*.7+vUv.x*20.)); gl_FragColor = vec4(vec3(.55,.62,.8)*a*.09*uK, 1.); }`
  });
  world.beamMat = mat;
  [[0, 7.2, -7, 1.1, 3.4], [-1.2, 6.4, -7, .5, 1.6], [1.3, 6.8, -7, .45, 1.4]].forEach(([x, y, z, r0, r1]) => {
    const geo = new THREE.CylinderGeometry(r0, r1, 13, 32, 1, true); geo.translate(0, -6.5, 0);
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.quaternion.setFromUnitVectors(V(0, -1, 0), MOON_DIR.clone().negate()); m.renderOrder = 3; scene.add(m);
  });
}

export function ground() {
  const geo = new THREE.PlaneGeometry(240, 240, isMobile ? 120 : 200, isMobile ? 120 : 200); geo.rotateX(-Math.PI / 2);
  deform(geo, v => { const d = Math.hypot(v.x, v.z + 4); v.y = fbm(v.x * .04, v.z * .04, 1, 4) * 7 * sstep(16, 55, d) + fbm(v.x * .3, v.z * .3, 5, 2) * .18 * sstep(4.6, 7, Math.hypot(v.x, v.z)) - sstep(30, 90, d) * 2; });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: MAT.groundC, normalMap: MAT.groundN, roughnessMap: MAT.groundR, roughness: 1, color: 0xb2aca4 }));
  m.receiveShadow = true; scene.add(m);
}

export function buildWorld(opt = {}) {
  CLEAR = opt.clear || [];
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMaterial()); sky.renderOrder = -1; scene.add(sky);
  ground(); dais(); gothicArch(); mountains(); castle(); giant();
  [[-14, -6.5, 6.2], [5.7, -4.3, 4.4], [-11, -1.5, 3.2], [10.8, -3.4, 7.5], [-12.5, -10, 5], [12.8, -10.5, 3.6], [-4.4, -12.5, 8.4], [5.4, -13.5, 2.6], [-16, 2, 4], [16.5, 1.5, 5.5]]
    .forEach(([x, z, h]) => pillar(x, z, h));
  // colunas caídas
  const fallen = (x, z, ry, l) => { const g = lathe([[.52, 0], [.52, l]], 24, 0); deform(g, (v) => { const a = Math.atan2(v.x, v.z); const f = 1 - .05 * Math.max(0, Math.cos(a * 14)); v.x *= f; v.z *= f; if (v.y > l - .5) v.y -= Math.abs(nz(a * 2, x)) * .8; }); scene.add(mk(g, MAT.stone, [x, .45, z], [0, ry, Math.PI / 2]));
    for (let k = .3; k < l; k += .7) addCol(x - Math.cos(ry) * k, z + Math.sin(ry) * k, .56); };
  fallen(3.6, -9.5, .4, 4.2); fallen(-12.5, 5.5, 1.9, 3.4); fallen(-6.8, -8.6, 2.6, 2.6);
  [[-15, -4, 1.1], [14, -14, 1.3], [-9, -18, 1.4], [18, 6, 1], [-18.5, 10, 1.2], [21, -4, 1.5], [-23, -12, 1.6]].forEach(([x, z, s]) => deadTree(x, z, s));
  swordField(isMobile ? 70 : 150); rocks(isMobile ? 30 : 60);
  banner(-4.5, -6.25, false); banner(4.5, -6.25, true);
  (opt.braziers || [[-2.35, .4, 1.25, true, true], [2.35, .4, 1.25, true, true], [-9.3, 0, -4.6, true, true]]).forEach(a => brazier(...a));
  particles(); fogCards(); lightBeams();
}

// cada fase pode trocar o relevo (GROUND.fn); sem troca vale o Campo dos Juramentos
export const GROUND = { fn: null };
export function groundY(x, z) {
  if (GROUND.fn) return GROUND.fn(x, z);
  const r = Math.hypot(x, z);
  if (r < 3.72) return .4;
  if (r < 4.38) return .2;
  const d = Math.hypot(x, z + 4);
  return fbm(x * .04, z * .04, 1, 4) * 7 * sstep(16, 55, d) + fbm(x * .3, z * .3, 5, 2) * .18 * sstep(4.6, 7, r) - sstep(30, 90, d) * 2;
}
