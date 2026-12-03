// Dama Ysolt: movimento, golpes, esquiva, defesa, cura e morte.
import { MAT, V, lerp } from '../motor/util.js';
import { groundY } from '../motor/mundo.js';
import { G, TAU, angDiff, dist, easeIO, enemiesAlive, facing, locoFor, turnTo } from './estado.js';
import { IN, press, take } from './entrada.js';
import { SFX } from './audio.js';
import { hitstop, shake, showBanner, sparks } from './efeitos.js';
import { inArc, makeEnt, moveEnt } from './fisica.js';
import { POSE, applyPose, buildRig, mixPose } from './rig.js';
import { hitEnemy, resetAll } from './inimigos.js';
import { clearHazards } from './perigos.js';

export const ATK = {
  s1: { dur: .62, a: POSE.slash1a, b: POSE.slash1b, t1: .17, t2: .31, hit: [.19, .3], dmg: 22, cost: 14, lunge: [.12, .3, 3.0], range: 2.35, arc: 2.4 },
  s2: { dur: .7, a: POSE.slash2a, b: POSE.slash2b, t1: .22, t2: .35, hit: [.24, .34], dmg: 26, cost: 16, lunge: [.18, .34, 2.8], range: 2.45, arc: 1.5 },
  hv: { dur: 1.05, a: POSE.heavyA, b: POSE.heavyB, t1: .5, t2: .63, hit: [.52, .62], dmg: 48, cost: 30, lunge: [.45, .62, 4.0], range: 2.7, arc: 1.6, heavy: true },
};

export function criarJogadora(x, z, yaw) {
  const pl = makeEnt(buildRig({ armor: MAT.steel, armorDS: MAT.steelDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloak, tabard: true, helm: 'knight', weapon: 'greatsword', detail: 1, eye: 0xff5a2a, eyeK: 4, spikes: true }),
    { x, z, yaw, hp: 100, r: .38, kind: 'player', extra: { state: 'move', stam: 100, stamDelay: 0, flasks: 3, maxFlasks: 3, combo: 0, queued: false, inv: false, blocking: false, atk: null, deaths: 0, kills: 0, check: V(x, 0, z), checkYaw: yaw, rollDir: V(), lastStep: 0 } });
  pl.J.tell.visible = false;
  pl.maxFlasks = pl.flasks = G.assist ? 5 : 3;
  G.pl = pl; G.cam.yaw = yaw;
  return pl;
}

const setP = (s, extra) => { const p = G.pl; p.state = s; p.st = 0; Object.assign(p, extra || {}); };
export function softTarget(range = 4.4) {
  const pl = G.pl; let best = null, bd = 1e9;
  for (const e of enemiesAlive()) { if (e.hidden) continue; const d = dist(pl, e); if (d > range) continue; const score = d + Math.abs(angDiff(pl.yaw, facing(pl, e))) * 1.5; if (score < bd) { bd = score; best = e; } }
  return best;
}
function moveDir() { const fx = Math.sin(G.cam.yaw), fz = Math.cos(G.cam.yaw); return V(fx * IN.mz - fz * IN.mx, 0, fz * IN.mz + fx * IN.mx); }
function startAttack(kind) {
  const p = G.pl, A = ATK[kind]; if (p.stam <= 0) return false;
  p.stam -= A.cost; p.stamDelay = .7; setP('attack', { atk: A, queued: false }); p.hitSet.clear();
  const tg = (G.lockT && !G.lockT.hidden) ? G.lockT : softTarget();
  if (tg) p.yaw = facing(p, tg); else { const d = moveDir(); if (d.length() > .2) p.yaw = Math.atan2(d.x, d.z); }
  setTimeout(() => SFX.swing(A.heavy), A.t1 * 1000 * .9); return true;
}
export function nearUse() {
  const p = G.pl; let best = null, bd = 1e9;
  for (const u of (G.fase.usaveis || [])) { if (u.ok && !u.ok()) continue; const d = Math.hypot(u.x - p.pos.x, u.z - p.pos.z); if (d < (u.r || 2.1) && d < bd) { bd = d; best = u; } }
  return best;
}
// golpe leve ricocheteou no escudo
export function recoil(from) {
  const p = G.pl; p.stam = Math.max(0, p.stam - 12); p.stamDelay = .8;
  setP('hurt', { hurtT: .5, kb: V(p.pos.x - from.pos.x, 0, p.pos.z - from.pos.z).normalize().multiplyScalar(2.4) });
}

export function updatePlayer(dt) {
  const p = G.pl; p.st += dt;
  const regen = (p.blocking ? 14 : 36) * (G.assist ? 1.5 : 1);
  if (p.stamDelay > 0) p.stamDelay -= dt; else p.stam = Math.min(100, p.stam + dt * regen);
  const dir = moveDir(), mag = Math.min(1, dir.length()); if (mag > .01) dir.divideScalar(Math.max(mag, 1e-3));
  let pose = POSE.guard, speed = 0;
  p.inv = false; p.blocking = false;
  if (p.dead) { pose = POSE.dead; p.J.body.rotation.x = Math.min(1.35, p.J.body.rotation.x + dt * 1.4); }
  else switch (p.state) {
    case 'move': {
      if (take('dge') && p.stam > 0) {
        p.stam -= 20; p.stamDelay = .6; const d = mag > .2 ? dir.clone() : V(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
        setP('roll', { rollDir: d, backstep: mag <= .2 }); if (mag > .2) p.yaw = Math.atan2(d.x, d.z); SFX.roll(); break;
      }
      if (take('atk')) { startAttack(p.combo === 0 ? 's1' : 's2'); p.combo = 1 - p.combo; break; }
      if (take('hvy')) { startAttack('hv'); break; }
      if (take('heal')) { if (p.flasks > 0 && p.hp < p.maxHp) setP('heal'); else SFX.tick(); break; }
      if (take('use')) { const u = nearUse(); if (u) { setP('kindle', { use: u }); p.yaw = Math.atan2(u.x - p.pos.x, u.z - p.pos.z); break; } }
      if (p.st > .5) p.combo = 0;
      p.blocking = IN.blk && p.stam > 0;
      const running = IN.run && mag > .5 && p.stam > 1 && !p.blocking;
      speed = mag * (p.blocking ? 1.25 : running ? 5.4 : 2.7) * (G.fase.slow || 1);
      if (running) { p.stam -= dt * 9; p.stamDelay = .25; }
      const lt = G.lockT && !G.lockT.hidden ? G.lockT : null;
      if (lt && !running) p.yaw = turnTo(p.yaw, facing(p, lt), dt * 10);
      else if (mag > .1) p.yaw = turnTo(p.yaw, Math.atan2(dir.x, dir.z), dt * 11);
      moveEnt(p, dir.x * speed * dt, dir.z * speed * dt);
      pose = p.blocking ? POSE.block : (running ? POSE.run : POSE.guard);
      p.spd = speed;
      break;
    }
    case 'roll': {
      const T = .62, k = p.st / T, v = (p.backstep ? 5 : 7.2) * Math.pow(Math.max(0, 1 - k), .6);
      p.inv = G.assist ? (p.st > .02 && p.st < .5) : (p.st > .04 && p.st < .42);
      moveEnt(p, p.rollDir.x * v * dt, p.rollDir.z * v * dt);
      if (!p.backstep) p.J.body.rotation.x = TAU * easeIO(Math.min(1, p.st / .5));
      pose = POSE.roll; p.spd = 0;
      if (p.st > T) { p.J.body.rotation.x = 0; setP('move'); }
      break;
    }
    case 'attack': {
      const A = p.atk, t = p.st;
      if (t < A.t1) pose = mixPose(POSE.guard, A.a, easeIO(t / A.t1), p.pose);
      else if (t < A.t2) pose = mixPose(A.a, A.b, Math.min(1, (t - A.t1) / (A.t2 - A.t1)) ** .7, p.pose);
      else pose = mixPose(A.b, POSE.guard, easeIO(Math.min(1, (t - A.t2) / (A.dur - A.t2))), p.pose);
      if (t > A.lunge[0] && t < A.lunge[1]) moveEnt(p, Math.sin(p.yaw) * A.lunge[2] * dt, Math.cos(p.yaw) * A.lunge[2] * dt);
      if (t >= A.hit[0] && t <= A.hit[1]) for (const e of enemiesAlive()) if (!e.hidden && !p.hitSet.has(e) && inArc(p, e, A.range, A.arc)) { p.hitSet.add(e); if (hitEnemy(e, A) === 'bounce') { recoil(e); return finish(p, POSE.hurt, dt); } }
      if (t > A.t2 && take('atk')) p.queued = 'atk';
      if (t > A.t2 && take('dge')) p.queued = 'dge';
      if (t >= A.dur || (p.queued && t > A.t2 + .12)) {
        const q = p.queued; setP('move');
        if (q === 'atk') { startAttack(p.combo === 0 ? 's1' : 's2'); p.combo = 1 - p.combo; } else if (q === 'dge') press('dge');
      }
      break;
    }
    case 'heal': {
      pose = mixPose(POSE.guard, POSE.heal, Math.min(1, p.st / .3), p.pose);
      if (!p.healed && p.st > .55) { p.healed = true; p.flasks--; p.hp = Math.min(p.maxHp, p.hp + 45); SFX.heal(); sparks(V(p.pos.x, p.pos.y + 1.2, p.pos.z), 18, 1.2, 0, 1.2); }
      moveEnt(p, dir.x * mag * .8 * dt, dir.z * mag * .8 * dt);
      if (p.st > 1.0) setP('move', { healed: false });
      break;
    }
    case 'kindle': {
      pose = mixPose(POSE.guard, POSE.kindle, Math.min(1, p.st / .5), p.pose);
      if (!p.kindled && p.st > .9) { p.kindled = true; p.use.act(); }
      if (p.st > 1.6) setP('move', { kindled: false });
      break;
    }
    case 'hurt': {
      pose = mixPose(POSE.hurt, POSE.guard, Math.min(1, p.st / p.hurtT), p.pose);
      moveEnt(p, p.kb.x * dt, p.kb.z * dt); p.kb.multiplyScalar(Math.exp(-dt * 6));
      if (p.st > p.hurtT) setP('move');
      break;
    }
  }
  finish(p, pose, dt);
}
function finish(p, pose, dt) {
  const sn = p.state === 'move' ? p.spd / 2.7 : 0, L = locoFor(p, dt, sn);
  if (p.state === 'move' && sn > .1) {
    const ph = Math.floor(p.phase / Math.PI);
    if (ph !== p.lastStep) { p.lastStep = ph; if (G.fase.water) { SFX.splash(); sparks(V(p.pos.x, G.fase.water + .02, p.pos.z), 5, 1.2, 1, .9); } else SFX.step(); }
  }
  p.pos.y = lerp(p.pos.y, groundY(p.pos.x, p.pos.z), Math.min(1, dt * 14));
  applyPose(p.J, pose, L, G.now);
  p.J.root.position.copy(p.pos); p.J.root.rotation.y = p.yaw;
}

// o: { heavy, unblockable, fire }
export function hurtPlayer(dmg, from, o = {}) {
  const p = G.pl; if (p.dead || p.inv || G.game !== 'play') return false;
  if (G.assist) dmg *= .5;
  const blocked = !o.unblockable && p.state === 'move' && p.blocking && Math.abs(angDiff(p.yaw, facing(p, from))) < 1.4;
  const kb = V(p.pos.x - from.pos.x, 0, p.pos.z - from.pos.z); if (kb.lengthSq() < 1e-6) kb.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)); kb.normalize();
  if (blocked) {
    p.stam -= dmg * 1.35; p.stamDelay = .9; SFX.block(); sparks(V(p.pos.x - kb.x * .4, p.pos.y + 1.25, p.pos.z - kb.z * .4), 16, 3.5, .8); hitstop(.05); shake(.15);
    if (p.stam < 0) { p.stam = 0; p.hp -= dmg * .45; setP('hurt', { hurtT: .75, kb: kb.multiplyScalar(3) }); showBanner('Guarda quebrada', '', true, 1.2); }
    else { p.hp -= dmg * .1; moveEnt(p, kb.x * .25, kb.z * .25); }
  } else {
    p.hp -= dmg; setP('hurt', { hurtT: o.heavy ? .6 : .4, kb: kb.multiplyScalar(o.heavy ? 5 : 3) }); G.hurtK = 1; shake(o.heavy ? .45 : .28); hitstop(.06); SFX.hurt();
    sparks(V(p.pos.x, p.pos.y + 1.2, p.pos.z), 10, 2.5);
  }
  if (p.hp <= 0) killPlayer();
  return true;
}
export function killPlayer() {
  const p = G.pl; p.dead = true; p.hp = 0; p.state = 'dead'; p.deaths++; G.deadT = 0; G.lockT = null; SFX.death();
  showBanner('Você caiu', G.assist ? 'Levante-se. Você volta no último braseiro.' : 'A névoa avança', true, 3);
}
export function respawn() {
  const p = G.pl; p.dead = false; p.hp = p.maxHp; p.stam = 100; p.flasks = p.maxFlasks;
  p.pos.copy(p.check); p.pos.y = groundY(p.pos.x, p.pos.z); p.yaw = p.checkYaw; G.cam.yaw = p.checkYaw;
  p.J.body.rotation.x = 0; setP('move');
  clearHazards(); resetAll();
  if (G.fase.onRespawn) G.fase.onRespawn();
  G.fadeT = 0;
}
