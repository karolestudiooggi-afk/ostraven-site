// Efeitos visuais do combate: faíscas, penas/cinza, anéis de choque, marcas no chão e fogo.
import * as THREE from 'three';
import { R, V, canvasTex, reduceMotion } from '../motor/util.js';
import { scene } from '../motor/cena.js';
import { NOISE_GLSL } from '../motor/mundo.js';
import { WIND } from '../motor/util.js';
import { G, $ } from './estado.js';
import { rumble } from './entrada.js';

// ---------- faíscas (aditivas) ----------
const SP = { n: 260, i: 0 };
SP.pos = new Float32Array(SP.n * 3); SP.vel = new Float32Array(SP.n * 3); SP.life = new Float32Array(SP.n); SP.col = new Float32Array(SP.n);
const spG = new THREE.BufferGeometry();
spG.setAttribute('position', new THREE.BufferAttribute(SP.pos, 3)); spG.setAttribute('aLife', new THREE.BufferAttribute(SP.life, 1)); spG.setAttribute('aCol', new THREE.BufferAttribute(SP.col, 1));
const spM = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSize: { value: 55 } },
  vertexShader: `attribute float aLife; attribute float aCol; uniform float uSize; varying float vL; varying float vC; void main(){ vL = aLife; vC = aCol; vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = aLife > 0. ? uSize*(.3+aLife)/-mv.z : 0.; }`,
  fragmentShader: `varying float vL; varying float vC; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); vec3 c = mix(vec3(1.,.55,.15), vec3(.75,.85,1.), vC); gl_FragColor = vec4(c*a*vL*4., 1.); }`,
});
const spP = new THREE.Points(spG, spM); spP.frustumCulled = false;

export function sparks(p, n = 14, sp = 4, cool = 0, up = 1.5) {
  for (let k = 0; k < n; k++) {
    const i = SP.i = (SP.i + 1) % SP.n;
    SP.pos[i * 3] = p.x; SP.pos[i * 3 + 1] = p.y; SP.pos[i * 3 + 2] = p.z;
    SP.vel[i * 3] = R(-1, 1) * sp; SP.vel[i * 3 + 1] = R(0, 1) * sp * up; SP.vel[i * 3 + 2] = R(-1, 1) * sp; SP.life[i] = R(.5, 1); SP.col[i] = cool;
  }
}

// ---------- penas / cinza escura (mistura normal) ----------
const DK = { n: 220, i: 0 };
DK.pos = new Float32Array(DK.n * 3); DK.vel = new Float32Array(DK.n * 3); DK.life = new Float32Array(DK.n); DK.sz = new Float32Array(DK.n);
const dkG = new THREE.BufferGeometry();
dkG.setAttribute('position', new THREE.BufferAttribute(DK.pos, 3)); dkG.setAttribute('aLife', new THREE.BufferAttribute(DK.life, 1)); dkG.setAttribute('aSz', new THREE.BufferAttribute(DK.sz, 1));
const dkM = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uSize: { value: 70 } },
  vertexShader: `attribute float aLife; attribute float aSz; uniform float uSize; varying float vL; void main(){ vL = aLife; vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = aLife > 0. ? uSize*aSz/-mv.z : 0.; }`,
  fragmentShader: `varying float vL; void main(){ vec2 q = gl_PointCoord-.5; q.x *= 2.2; float d = length(q); float a = smoothstep(.5,.2,d)*min(1., vL*2.); gl_FragColor = vec4(vec3(.02,.02,.025), a*.92); }`,
});
const dkP = new THREE.Points(dkG, dkM); dkP.frustumCulled = false;

export function feathers(p, n = 20, sp = 3, up = .8) {
  for (let k = 0; k < n; k++) {
    const i = DK.i = (DK.i + 1) % DK.n;
    DK.pos[i * 3] = p.x + R(-.3, .3); DK.pos[i * 3 + 1] = p.y + R(-.4, .4); DK.pos[i * 3 + 2] = p.z + R(-.3, .3);
    DK.vel[i * 3] = R(-1, 1) * sp; DK.vel[i * 3 + 1] = R(.2, 1) * sp * up; DK.vel[i * 3 + 2] = R(-1, 1) * sp; DK.life[i] = R(.9, 1.6); DK.sz[i] = R(.6, 1.3);
  }
}

// ---------- anéis de choque ----------
const ringPool = [];
for (let i = 0; i < 5; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.rotation.x = -Math.PI / 2; m.visible = false; m.userData = { t: 9, grow: 9, life: .5 }; ringPool.push(m);
}
export function shockRing(p, { color = [1, .45, .15], k = 3, grow = 9, life = .5 } = {}) {
  const m = ringPool.find(r => !r.visible) || ringPool[0];
  m.position.set(p.x, p.y + .06, p.z); m.material.color.setRGB(color[0] * k, color[1] * k, color[2] * k);
  Object.assign(m.userData, { t: 0, grow, life }); m.scale.setScalar(.5); m.visible = true;
}

// ---------- marcas de aviso no chão ----------
const markTex = canvasTex(256, 256, (g, w) => {
  const c = w / 2; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(c, c, c - 8, 0, 7); g.stroke();
  g.lineWidth = 2.5; g.beginPath(); g.arc(c, c, c - 26, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * (c - 26), c + Math.sin(a) * (c - 26)); g.lineTo(c + Math.cos(a) * (c - 44), c + Math.sin(a) * (c - 44)); g.stroke(); }
});
const discTex = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(.8, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const marks = [];
export function groundMark(x, y, z, r, dur, color = [1, .2, .06]) {
  const c = new THREE.Color(color[0], color[1], color[2]).multiplyScalar(2.2);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: markTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: discTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  for (const m of [ring, disc]) { m.rotation.x = -Math.PI / 2; m.position.set(x, y + .07, z); m.renderOrder = 4; scene.add(m); }
  ring.scale.setScalar(r); disc.scale.setScalar(.01);
  const mk = { ring, disc, r, t: 0, dur }; marks.push(mk); return mk;
}

// ---------- fogo (paredes e colunas) ----------
// paletas do fogo: comum, frio (Maeve), violeta (Bispo) e luz (luar)
export const PALETAS = { fogo: [[.85, .14, .02], [1, .62, .22]], frio: [[.1, .35, .9], [.65, .95, 1]], violeta: [[.45, .1, .85], [.85, .6, 1]], luz: [[.85, .55, .18], [1, .88, .55]], veneno: [[.18, .55, .04], [.7, 1, .3]], sangue: [[.6, .02, .05], [1, .32, .22]], areia: [[.6, .36, .1], [.9, .72, .4]], vidro: [[.06, .4, .55], [.45, .8, .9]], estrela: [[.12, .18, .7], [.5, .56, .95]] };
const pal = p => PALETAS[p === true ? 'frio' : (p || 'fogo')] || PALETAS.fogo;
export function fireBandMat(p = 'fogo') {
  const [c1, c2] = pal(p);
  return new THREE.ShaderMaterial({
    uniforms: { uTime: WIND.uTime, uA: { value: 1 }, uC1: { value: new THREE.Color(...c1) }, uC2: { value: new THREE.Color(...c2) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: NOISE_GLSL + `uniform float uTime, uA; uniform vec3 uC1, uC2; varying vec2 vUv;
      void main(){ float n = fbm3(vec3(vUv.x*18., vUv.y*2.6 - uTime*3.2, uTime*.5));
        float f = smoothstep(1., 0., vUv.y + (n - .5)*.9) * smoothstep(0., .1, vUv.y);
        vec3 c = mix(uC1, uC2, smoothstep(.3,.9,f));
        gl_FragColor = vec4(c * f * 2.6 * uA, 1.); }`,
  });
}
const pillars = [];
export function firePillar(x, y, z, r = 1.2, h = 6, p = 'fogo') {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .7, r, h, 28, 1, true), fireBandMat(p));
  m.geometry.translate(0, h / 2, 0); m.position.set(x, y, z); m.renderOrder = 6; scene.add(m);
  pillars.push({ m, t: 0, r }); sparks(V(x, y + .3, z), 26, 3.5, p && p !== 'fogo' ? 1 : 0, 2.2);
  return m;
}

export function initFx() { scene.add(spP, dkP); ringPool.forEach(m => scene.add(m)); }

export function updateFx(dt) {
  for (let i = 0; i < SP.n; i++) {
    if (SP.life[i] <= 0) continue;
    SP.life[i] -= dt * 1.6; SP.vel[i * 3 + 1] -= 9 * dt * (SP.col[i] > .5 ? .2 : 1);
    SP.pos[i * 3] += SP.vel[i * 3] * dt; SP.pos[i * 3 + 1] += SP.vel[i * 3 + 1] * dt; SP.pos[i * 3 + 2] += SP.vel[i * 3 + 2] * dt;
  }
  spG.attributes.position.needsUpdate = true; spG.attributes.aLife.needsUpdate = true; spG.attributes.aCol.needsUpdate = true;
  for (let i = 0; i < DK.n; i++) {
    if (DK.life[i] <= 0) continue;
    DK.life[i] -= dt * .8; const k = Math.exp(-dt * 2.4);
    DK.vel[i * 3] *= k; DK.vel[i * 3 + 2] *= k; DK.vel[i * 3 + 1] = DK.vel[i * 3 + 1] * k - dt * 1.4;
    DK.pos[i * 3] += (DK.vel[i * 3] + Math.sin(G.now * 3 + i) * .4) * dt; DK.pos[i * 3 + 1] += DK.vel[i * 3 + 1] * dt; DK.pos[i * 3 + 2] += DK.vel[i * 3 + 2] * dt;
  }
  dkG.attributes.position.needsUpdate = true; dkG.attributes.aLife.needsUpdate = true; dkG.attributes.aSz.needsUpdate = true;
  for (const m of ringPool) {
    if (!m.visible) continue; const u = m.userData; u.t += dt;
    const s = .5 + u.t * u.grow; m.scale.set(s, s, 1); m.material.opacity = Math.max(0, 1 - u.t / u.life); if (u.t > u.life) m.visible = false;
  }
  for (let i = marks.length - 1; i >= 0; i--) {
    const k = marks[i]; k.t += dt; const f = Math.min(1, k.t / k.dur);
    k.disc.scale.setScalar(Math.max(.01, k.r * f)); k.ring.material.opacity = .55 + .45 * Math.sin(k.t * 18) * (f > .7 ? 1 : .3);
    if (k.t > k.dur + .12) { for (const m of [k.ring, k.disc]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } marks.splice(i, 1); }
  }
  for (let i = pillars.length - 1; i >= 0; i--) {
    const p = pillars[i]; p.t += dt; const a = p.t < .1 ? p.t / .1 : Math.max(0, 1 - (p.t - .1) / .55);
    const cam = G.camera, dc = cam ? Math.hypot(cam.position.x - p.m.position.x, cam.position.z - p.m.position.z) - (p.r || 1.2) : 9;
    p.m.material.uniforms.uA.value = a * Math.min(1, Math.max(.08, (dc - .4) / 2.2)); p.m.scale.set(1, .4 + Math.min(1, p.t * 6) * .6, 1);
    if (p.t > .7) { scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); pillars.splice(i, 1); }
  }
}

export function clearFx() {
  for (const k of marks) for (const m of [k.ring, k.disc]) scene.remove(m);
  marks.length = 0;
}

// ---------- retorno ----------
export const hitstop = s => { G.hitStop = Math.max(G.hitStop, s); };
export const shake = k => { G.shakeK = Math.max(G.shakeK, reduceMotion ? k * .3 : k); rumble(k * 1.4, k * .9, 90 + k * 260); };
export function showBanner(t, s, red = false, dur = 2.6) {
  const b = $('#banner'); b.querySelector('.t').textContent = t; b.querySelector('.t').classList.toggle('red', red); b.querySelector('.s').textContent = s || '';
  b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), dur * 1000);
}
export function talk(name, line, dur = 5.2) {
  const el = $('#talk'); el.replaceChildren(); const b = document.createElement('b'); b.textContent = name + ': ';
  el.append(b, document.createTextNode(line)); el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), dur * 1000);
}
