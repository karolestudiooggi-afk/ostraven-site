// Perigos que não são golpes de arma: orbes de brasa, anel de fogo e chuva de cinzas.
import * as THREE from 'three';
import { R, V, glow } from '../motor/util.js';
import { scene } from '../motor/cena.js';
import { COLLIDERS, groundY } from '../motor/mundo.js';
import { G, enemiesAlive } from './estado.js';
import { SFX } from './audio.js';
import { fireBandMat, firePillar, groundMark, hitstop, shake, shockRing, sparks } from './efeitos.js';
import { hitEnemy } from './inimigos.js';
import { hurtPlayer } from './jogadora.js';
import { surfY } from './fisica.js';

const orbGeo = new THREE.SphereGeometry(.16, 14, 10);
let orbMat = null;
const PROJ = [], RINGS = [], RAIN = [], BOLTS = [], BURSTS = [];
let boltMat = null;

// ---------- golpes da jogadora que não são de arma ----------
// fragmento de chama fria (Maeve): persegue o alvo devagar
export function playerBolt(src, target, o) {
  if (!boltMat) boltMat = glow(0x9fe8ff, 6);
  const pl = G.pl, dir = target ? V(target.pos.x - src.x, target.pos.y + 1.1 * target.J.scale - src.y, target.pos.z - src.z) : V(Math.sin(pl.yaw), 0, Math.cos(pl.yaw));
  const m = new THREE.Mesh(orbGeo, boltMat); m.scale.setScalar(.7); m.position.copy(src); scene.add(m);
  BOLTS.push({ m, vel: dir.normalize().multiplyScalar(o.speed), target, life: 1.7, dmg: o.dmg, homing: o.homing, speed: o.speed });
  SFX.bolt();
}
// dano em área (o fx diz como aparece)
export function areaHit(x, z, r, dmg, fx) {
  const y = surfY(x, z);
  if (fx === 'slam') { shockRing(V(x, y, z), { k: 3, grow: 8, life: .5 }); sparks(V(x, y + .1, z), 34, 4.5, 0, .9); SFX.slam(); shake(.5); }
  else if (fx === 'fire') { shockRing(V(x, y, z), { k: 3.4, grow: 9, life: .5 }); firePillar(x, y, z, r * .55, 2.4); sparks(V(x, y + .6, z), 46, 4.2, 0, 1.4); SFX.lantern(); shake(.35); }
  else if (fx === 'frost') { shockRing(V(x, y, z), { color: [.45, .8, 1], k: 3, grow: 8, life: .5 }); firePillar(x, y, z, r * .55, 4.5, 'frio'); sparks(V(x, y + .4, z), 40, 4, 1, 1.6); SFX.frost(); shake(.4); }
  let n = 0;
  for (const e of enemiesAlive()) { if (e.hidden) continue; if (Math.hypot(e.pos.x - x, e.pos.z - z) < r + e.r) { hitEnemy(e, { dmg, heavy: true, breaker: true }); n++; } }
  if (n) hitstop(.07);
}
// presságio: marca agora, explode depois
export function playerBurst(x, z, r, dmg, delay) {
  groundMark(x, surfY(x, z), z, r, delay, [.35, .75, 1]);
  BURSTS.push({ x, z, r, dmg, t: -delay });
}

// orbe de brasa: sai da mão do incendiário e mira um pouco à frente da jogadora
const orbMats = {};
export function fireball(from, src, o = {}) {
  const cor = o.color || 0xff7a2a; if (!orbMats[cor]) orbMats[cor] = glow(cor, 6); orbMat = orbMats[cor];
  const pl = G.pl, spd = (o.speed || 11) * (G.assist ? .8 : 1);
  const tgt = V(pl.pos.x, pl.pos.y + 1.1, pl.pos.z);
  const lead = Math.min(.5, src.distanceTo(tgt) / spd) * .6;
  if (pl.spd > .5) tgt.add(V(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)).multiplyScalar(pl.spd * lead));
  const vel = tgt.sub(src).normalize().multiplyScalar(spd);
  const m = new THREE.Mesh(orbGeo, orbMat); m.position.copy(src); scene.add(m);
  PROJ.push({ m, vel, life: o.life || 2.8, dmg: o.dmg || 16, from, homing: o.homing || 0, speed: spd, cool: !!o.color });
  SFX.fireball();
}
function explode(p, i) { sparks(p.m.position, 22, 3.2, 0, 1.2); shockRing(p.m.position, { k: 2, grow: 5, life: .35 }); SFX.boom(); scene.remove(p.m); PROJ.splice(i, 1); }

// anel de fogo que se expande a partir do golpe: role através dele
export function fireRing(x, z, o = {}) {
  const y = surfY(x, z) - .05;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.5, 96, 1, true), fireBandMat(o.pal));
  m.geometry.translate(0, .75, 0); m.position.set(x, y, z); m.renderOrder = 6; scene.add(m);
  RINGS.push({ m, x, z, r: .6, spd: (o.speed || 6.5) * (G.assist ? .8 : 1), max: o.max || 13, dmg: o.dmg || 22, hit: false, t: 0 });
  SFX.ring();
}

// chuva de cinzas: marcas no chão que viram colunas de fogo
export function ashRain(cx, cz, n = 6, delay = 1.3, spread = 5, from = null, o = {}) {
  const pal = o.pal || 'fogo', mc = { fogo: [1, .2, .06], violeta: [.7, .25, 1], luz: [1, .85, .4], frio: [.35, .75, 1] }[pal];
  const pts = [[cx, cz]];
  // nenhuma coluna nasce em cima da câmera (ela lavaria a tela de luz)
  const cam = G.camera ? G.camera.position : null, longeCam = (x, z) => !cam || Math.hypot(x - cam.x, z - cam.z) > 3.2;
  for (let i = 1; i < n; i++) { let x, z, ok, tries = 0; do { const a = R(0, 6.28), r = R(1.8, spread); x = cx + Math.sin(a) * r; z = cz + Math.cos(a) * r; ok = longeCam(x, z) && pts.every(([px, pz]) => Math.hypot(px - x, pz - z) > 2.1); } while (!ok && ++tries < 16); if (ok) pts.push([x, z]); }
  pts.forEach(([x, z], i) => {
    const d = delay + i * .12, y = surfY(x, z);
    groundMark(x, y, z, 1.35, d, mc);
    RAIN.push({ x, z, y, t: -d, done: false, from, pal, dmg: o.dmg || 26 });
  });
  SFX.warn();
}

export function clearHazards() {
  for (const b of BOLTS) scene.remove(b.m); BOLTS.length = 0; BURSTS.length = 0;
  for (const p of PROJ) scene.remove(p.m); PROJ.length = 0;
  for (const r of RINGS) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); } RINGS.length = 0;
  RAIN.length = 0;
}

export function updateHazards(dt) {
  const pl = G.pl;
  for (let i = BOLTS.length - 1; i >= 0; i--) {
    const b = BOLTS[i], q = b.m.position; b.life -= dt;
    const t = b.target && !b.target.dead && !b.target.hidden ? b.target : null;
    if (t && b.homing) { const want = V(t.pos.x - q.x, t.pos.y + 1.1 * t.J.scale - q.y, t.pos.z - q.z).normalize().multiplyScalar(b.speed); b.vel.lerp(want, Math.min(1, dt * b.homing)).setLength(b.speed); }
    q.addScaledVector(b.vel, dt);
    if (Math.random() < dt * 50) sparks(q, 1, .4, 1, .3);
    let done = b.life <= 0 || q.y < surfY(q.x, q.z) + .05;
    if (!done) for (const c of COLLIDERS) if (Math.hypot(q.x - c.x, q.z - c.z) < c.r && q.y < 4) { done = true; break; }
    if (!done) for (const e of enemiesAlive()) {
      if (e.hidden) continue;
      if (Math.hypot(e.pos.x - q.x, e.pos.z - q.z) < e.r + .2 && q.y > e.pos.y && q.y < e.pos.y + 2 * e.J.scale) { hitEnemy(e, { dmg: b.dmg }); SFX.bolthit(); done = true; break; }
    }
    if (done) { sparks(q, 12, 2.2, 1, 1); scene.remove(b.m); BOLTS.splice(i, 1); }
  }
  for (let i = BURSTS.length - 1; i >= 0; i--) { const b = BURSTS[i]; b.t += dt; if (b.t >= 0) { areaHit(b.x, b.z, b.r, b.dmg, 'frost'); BURSTS.splice(i, 1); } }
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const p = PROJ[i], m = p.m; p.life -= dt;
    if (p.homing && !pl.dead) { const want = V(pl.pos.x - m.position.x, pl.pos.y + 1.1 - m.position.y, pl.pos.z - m.position.z).normalize().multiplyScalar(p.speed); p.vel.lerp(want, Math.min(1, dt * p.homing)).setLength(p.speed); }
    else p.vel.y -= dt * 1.2;
    m.position.addScaledVector(p.vel, dt);
    if (Math.random() < dt * 40) sparks(m.position, 1, .5, p.cool ? 1 : 0, .4);
    const q = m.position;
    if (!pl.dead && Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z) < pl.r + .25 && q.y > pl.pos.y && q.y < pl.pos.y + 2) {
      if (!pl.inv) { hurtPlayer(p.dmg, { pos: q.clone().sub(p.vel) }, { fire: true }); explode(p, i); }
      continue;
    }
    let hit = p.life <= 0 || q.y < groundY(q.x, q.z) + .1;
    if (!hit) for (const c of COLLIDERS) if (Math.hypot(q.x - c.x, q.z - c.z) < c.r && q.y < 4) { hit = true; break; }
    if (hit) explode(p, i);
  }
  for (let i = RINGS.length - 1; i >= 0; i--) {
    const r = RINGS[i]; r.t += dt; r.r += r.spd * dt;
    r.m.scale.set(r.r, 1 + Math.sin(r.t * 7) * .08, r.r);
    r.m.material.uniforms.uA.value = Math.min(1, r.t * 4) * Math.max(0, 1 - Math.max(0, r.r - r.max + 2.5) / 2.5);
    if (Math.random() < dt * 60) { const a = R(0, 6.28); sparks(V(r.x + Math.sin(a) * r.r, surfY(r.x, r.z) + .2, r.z + Math.cos(a) * r.r), 1, 1.2, 0, 1.5); }
    if (!r.hit && !pl.dead) { const d = Math.hypot(pl.pos.x - r.x, pl.pos.z - r.z); if (Math.abs(d - r.r) < .4 && !pl.inv) { r.hit = true; hurtPlayer(r.dmg, { pos: V(r.x, 0, r.z) }, { fire: true, unblockable: true }); } }
    if (r.r > r.max) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); RINGS.splice(i, 1); }
  }
  for (let i = RAIN.length - 1; i >= 0; i--) {
    const c = RAIN[i]; c.t += dt;
    if (c.t >= 0 && !c.done) {
      c.done = true; firePillar(c.x, c.y, c.z, 1.25, 6.5, c.pal); SFX.erupt();
      if (!pl.dead && !pl.inv && Math.hypot(pl.pos.x - c.x, pl.pos.z - c.z) < 1.4) hurtPlayer(c.dmg, { pos: V(c.x, 0, c.z) }, { fire: true, unblockable: true, heavy: true });
    }
    if (c.t > .3) RAIN.splice(i, 1);
  }
}
