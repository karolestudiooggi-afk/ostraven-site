// O portador que você controla: movimento, golpes, esquiva, defesa, cura e morte.
// Cada portador (herois.js) traz seus números, poses e golpes; aqui fica o que é comum a todos.
import { V, lerp } from '../motor/util.js';
import { scene } from '../motor/cena.js';
import { groundY } from '../motor/mundo.js';
import { G, TAU, angDiff, dist, easeIO, enemiesAlive, facing, locoFor, turnTo } from './estado.js';
import { IN, press, take } from './entrada.js';
import { SFX } from './audio.js';
import { feathers, hitstop, shake, showBanner, sparks } from './efeitos.js';
import { inArc, makeEnt, moveEnt } from './fisica.js';
import { POSE, applyPose, mixPose } from './rig.js';
import { hitEnemy, resetAll } from './inimigos.js';
import { areaHit, clearHazards, playerBolt, playerBurst } from './perigos.js';
import { HEROIS } from './herois.js';

const H = () => G.heroi;
function aplicarFicha(p, h) {
  p.maxHp = h.hp; p.hp = h.hp; p.maxStam = h.stam; p.stam = h.stam;
  p.maxFlasks = h.flasks + (G.assist ? 2 : 0); p.flasks = p.maxFlasks;
}
export function criarJogadora(id, x, z, yaw) {
  const h = HEROIS[id] || HEROIS.ysolt; G.heroi = h;
  const pl = makeEnt(h.build(), { x, z, yaw, hp: h.hp, r: .38, kind: 'player', extra: { state: 'move', stam: h.stam, stamDelay: 0, flasks: 3, maxFlasks: 3, combo: 0, queued: false, inv: false, blocking: false, atk: null, deaths: 0, kills: 0, check: V(x, 0, z), checkYaw: yaw, rollDir: V(), lastStep: 0 } });
  pl.J.tell.visible = false; aplicarFicha(pl, h);
  G.pl = pl; G.cam.yaw = yaw;
  return pl;
}
// trocar de portador na tela de escolha (o boneco é refeito no mesmo lugar)
export function trocarHeroi(id) {
  const p = G.pl, h = HEROIS[id]; if (!h || h === G.heroi) return;
  scene.remove(p.J.root); p.J.root.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
  G.heroi = h; p.J = h.build(); p.J.tell.visible = false; scene.add(p.J.root);
  aplicarFicha(p, h); p.state = 'move'; p.st = 0;
}

const setP = (s, extra) => { const p = G.pl; p.state = s; p.st = 0; Object.assign(p, extra || {}); };
export function softTarget(range = 4.4) {
  const pl = G.pl; let best = null, bd = 1e9;
  for (const e of enemiesAlive()) { if (e.hidden) continue; const d = dist(pl, e); if (d > range) continue; const score = d + Math.abs(angDiff(pl.yaw, facing(pl, e))) * 1.5; if (score < bd) { bd = score; best = e; } }
  return best;
}
const aimTarget = (range) => (G.lockT && !G.lockT.hidden && !G.lockT.dead) ? G.lockT : softTarget(range);
function moveDir() { const fx = Math.sin(G.cam.yaw), fz = Math.cos(G.cam.yaw); return V(fx * IN.mz - fz * IN.mx, 0, fz * IN.mz + fx * IN.mx); }
function startAttack(kind) {
  const p = G.pl, A = H().atk[kind]; if (p.stam <= 0) return false;
  p.stam -= A.cost; p.stamDelay = .7; setP('attack', { atk: A, queued: false, fired: false, aoeDone: false }); p.hitSet.clear();
  const ranged = A.proj || A.mark, tg = aimTarget(ranged ? 14 : 4.4);
  if (tg) p.yaw = facing(p, tg); else { const d = moveDir(); if (d.length() > .2) p.yaw = Math.atan2(d.x, d.z); }
  p.aim = tg;
  if (!ranged) setTimeout(() => SFX.swing(A.heavy), A.t1 * 1000 * .9);
  return true;
}
function nextCombo(p) { const seq = H().combo, k = seq[p.combo % seq.length]; if (startAttack(k)) p.combo = (p.combo + 1) % seq.length; }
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
  const p = G.pl, h = H(), PO = h.poses; p.st += dt;
  const regen = (p.blocking ? 14 : h.regen) * (G.assist ? 1.5 : 1);
  if (p.stamDelay > 0) p.stamDelay -= dt; else p.stam = Math.min(p.maxStam, p.stam + dt * regen);
  const dir = moveDir(), mag = Math.min(1, dir.length()); if (mag > .01) dir.divideScalar(Math.max(mag, 1e-3));
  let pose = PO.guard, speed = 0;
  p.inv = false; p.blocking = false; p.armorOn = false;
  if (p.dead) { pose = POSE.dead; p.J.body.rotation.x = Math.min(1.35, p.J.body.rotation.x + dt * 1.4); }
  else switch (p.state) {
    case 'move': {
      if (take('dge') && p.stam > 0) {
        p.stam -= h.roll.blink ? 22 : 20; p.stamDelay = .6; const d = mag > .2 ? dir.clone() : V(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
        setP('roll', { rollDir: d, backstep: mag <= .2, blinked: false, back: false }); if (mag > .2) p.yaw = Math.atan2(d.x, d.z);
        if (h.roll.blink) SFX.blink(); else SFX.roll(); break;
      }
      if (take('atk')) { nextCombo(p); break; }
      if (take('hvy')) { startAttack('hv'); break; }
      if (take('heal')) { if (p.flasks > 0 && p.hp < p.maxHp) setP('heal'); else SFX.tick(); break; }
      if (take('use')) { const u = nearUse(); if (u) { setP('kindle', { use: u }); p.yaw = Math.atan2(u.x - p.pos.x, u.z - p.pos.z); break; } }
      if (p.st > .5) p.combo = 0;
      p.blocking = IN.blk && p.stam > 0;
      const running = IN.run && mag > .5 && p.stam > 1 && !p.blocking;
      speed = mag * (p.blocking ? 1.25 : running ? h.run : h.walk) * (G.fase.slow || 1);
      if (running) { p.stam -= dt * 9; p.stamDelay = .25; }
      const lt = G.lockT && !G.lockT.hidden ? G.lockT : null;
      if (lt && !running) p.yaw = turnTo(p.yaw, facing(p, lt), dt * 10);
      else if (mag > .1) p.yaw = turnTo(p.yaw, Math.atan2(dir.x, dir.z), dt * 11);
      moveEnt(p, dir.x * speed * dt, dir.z * speed * dt);
      pose = p.blocking ? PO.block : (running ? PO.run : PO.guard);
      if (G.game === 'menu' && PO.show) pose = PO.show;
      p.spd = speed;
      break;
    }
    case 'roll': {
      const R0 = h.roll, T = R0.T, inv = R0.inv;
      p.inv = G.assist ? (p.st > inv[0] * .5 && p.st < inv[1] + .08) : (p.st > inv[0] && p.st < inv[1]);
      if (R0.blink) {
        // Passo de Névoa: some numa revoada e reaparece adiante
        const k0 = .05, k1 = .25, d = p.backstep ? -R0.blink * .7 : R0.blink, dirv = p.backstep ? V(Math.sin(p.yaw), 0, Math.cos(p.yaw)) : p.rollDir;
        if (p.st > k0 && !p.blinked) { p.blinked = true; feathers(V(p.pos.x, p.pos.y + 1.1, p.pos.z), 26, 2.6); sparks(V(p.pos.x, p.pos.y + 1, p.pos.z), 12, 2, 1, 1); p.J.root.visible = false; }
        if (p.st > k0 && p.st < k1) { const v = d / (k1 - k0); moveEnt(p, dirv.x * v * dt, dirv.z * v * dt); }
        if (p.st >= k1 && !p.back) { p.back = true; p.J.root.visible = true; feathers(V(p.pos.x, p.pos.y + 1.1, p.pos.z), 20, 2.2); sparks(V(p.pos.x, p.pos.y + 1, p.pos.z), 14, 2.2, 1, 1); }
        pose = mixPose(PO.guard, POSE.roll, Math.sin(Math.min(1, p.st / T) * Math.PI) * .6, p.pose); p.spd = 0;
        if (p.st > T) { p.J.root.visible = true; setP('move'); }
        break;
      }
      const k = p.st / T, v = (p.backstep ? R0.back : R0.v) * Math.pow(Math.max(0, 1 - k), .6);
      moveEnt(p, p.rollDir.x * v * dt, p.rollDir.z * v * dt);
      if (!p.backstep) p.J.body.rotation.x = TAU * easeIO(Math.min(1, p.st / (T * .8)));
      pose = POSE.roll; p.spd = 0;
      if (p.st > T) { p.J.body.rotation.x = 0; setP('move'); }
      break;
    }
    case 'attack': {
      const A = p.atk, t = p.st;
      if (t < A.t1) pose = mixPose(PO.guard, A.a, easeIO(t / A.t1), p.pose);
      else if (t < A.t2) pose = mixPose(A.a, A.b, Math.min(1, (t - A.t1) / (A.t2 - A.t1)) ** .7, p.pose);
      else pose = mixPose(A.b, PO.guard, easeIO(Math.min(1, (t - A.t2) / (A.dur - A.t2))), p.pose);
      if (A.armor && t >= A.armor[0] && t <= A.armor[1]) p.armorOn = true;
      if (t > A.lunge[0] && t < A.lunge[1]) moveEnt(p, Math.sin(p.yaw) * A.lunge[2] * dt, Math.cos(p.yaw) * A.lunge[2] * dt);
      if (p.aim && (A.proj || A.mark) && t < A.t1 && !p.aim.dead) p.yaw = turnTo(p.yaw, facing(p, p.aim), dt * 12);
      if (A.hit && t >= A.hit[0] && t <= A.hit[1]) for (const e of enemiesAlive()) if (!e.hidden && !p.hitSet.has(e) && inArc(p, e, A.range, A.arc)) { p.hitSet.add(e); if (hitEnemy(e, A) === 'bounce') { recoil(e); return finish(p, POSE.hurt, dt); } }
      if (A.proj && !p.fired && t >= A.proj.t) {
        p.fired = true; const src = p.J.orb ? p.J.orb.getWorldPosition(V()) : V(p.pos.x + Math.sin(p.yaw) * .5, p.pos.y + 1.3, p.pos.z + Math.cos(p.yaw) * .5);
        const tg = p.aim && !p.aim.dead && !p.aim.hidden ? p.aim : aimTarget(14); playerBolt(src, tg, A.proj);
      }
      if (A.mark && !p.fired && t >= A.mark.t) {
        p.fired = true; const tg = p.aim && !p.aim.dead && !p.aim.hidden && dist(p, p.aim) < A.mark.range ? p.aim : null;
        const x = tg ? tg.pos.x : p.pos.x + Math.sin(p.yaw) * 5, z = tg ? tg.pos.z : p.pos.z + Math.cos(p.yaw) * 5;
        playerBurst(x, z, A.mark.r, A.mark.dmg, A.mark.delay * (G.assist ? .8 : 1)); SFX.cast();
        sparks(V(p.pos.x, p.pos.y + 2.2, p.pos.z), 18, 1.6, 1, 1.2);
      }
      if (A.aoe && !p.aoeDone && t >= A.aoe.t) {
        p.aoeDone = true; const f = A.aoe.fwd;
        areaHit(p.pos.x + Math.sin(p.yaw) * f, p.pos.z + Math.cos(p.yaw) * f, A.aoe.r, A.aoe.dmg, A.aoe.fx);
      }
      if (t > A.t2 && take('atk')) p.queued = 'atk';
      if (t > A.t2 && take('dge')) p.queued = 'dge';
      if (t >= A.dur || (p.queued && t > A.t2 + .12)) {
        const q = p.queued; setP('move');
        if (q === 'atk') nextCombo(p); else if (q === 'dge') press('dge');
      }
      break;
    }
    case 'heal': {
      const T = h.healT;
      pose = mixPose(PO.guard, POSE.heal, Math.min(1, p.st / .3), p.pose);
      if (!p.healed && p.st > T) { p.healed = true; p.flasks--; p.hp = Math.min(p.maxHp, p.hp + h.heal); SFX.heal(); sparks(V(p.pos.x, p.pos.y + 1.2, p.pos.z), 18, 1.2, h.frio ? 1 : 0, 1.2); }
      moveEnt(p, dir.x * mag * .8 * dt, dir.z * mag * .8 * dt);
      if (p.st > T + .45) setP('move', { healed: false });
      break;
    }
    case 'kindle': {
      pose = mixPose(PO.guard, POSE.kindle, Math.min(1, p.st / .5), p.pose);
      if (!p.kindled && p.st > .9) { p.kindled = true; p.use.act(); }
      if (p.st > 1.6) setP('move', { kindled: false });
      break;
    }
    case 'hurt': {
      pose = mixPose(POSE.hurt, PO.guard, Math.min(1, p.st / p.hurtT), p.pose);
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
  if (o.leve) {
    // veneno, brasa no chão: dói sem derrubar
    p.hp -= dmg; G.hurtK = Math.max(G.hurtK, .45); SFX.step && SFX.step();
  } else if (blocked) {
    p.stam -= dmg * H().block; p.stamDelay = .9; SFX.block(); sparks(V(p.pos.x - kb.x * .4, p.pos.y + 1.25, p.pos.z - kb.z * .4), 16, 3.5, .8); hitstop(.05); shake(.15);
    if (p.stam < 0) { p.stam = 0; p.hp -= dmg * .45; setP('hurt', { hurtT: .75, kb: kb.multiplyScalar(3) }); showBanner('Guarda quebrada', '', true, 1.2); }
    else { p.hp -= dmg * .1; moveEnt(p, kb.x * .25, kb.z * .25); }
  } else if (p.armorOn) {
    // golpe que não se interrompe: a dor vem, mas o machado continua descendo
    p.hp -= dmg * .8; G.hurtK = .7; shake(.25); SFX.hurt(); sparks(V(p.pos.x, p.pos.y + 1.2, p.pos.z), 10, 2.5);
  } else {
    p.hp -= dmg; setP('hurt', { hurtT: o.heavy ? .6 : .4, kb: kb.multiplyScalar(o.heavy ? 5 : 3) }); G.hurtK = 1; shake(o.heavy ? .45 : .28); hitstop(.06); SFX.hurt();
    sparks(V(p.pos.x, p.pos.y + 1.2, p.pos.z), 10, 2.5); p.J.root.visible = true;
  }
  if (p.hp <= 0) killPlayer();
  return true;
}
export function killPlayer() {
  const p = G.pl; p.dead = true; p.hp = 0; p.state = 'dead'; p.deaths++; G.deadT = 0; G.lockT = null; SFX.death(); p.J.root.visible = true;
  showBanner('Você caiu', G.assist ? 'Levante-se. Você volta no último braseiro.' : 'A névoa avança', true, 3);
}
export function respawn() {
  const p = G.pl; p.dead = false; p.hp = p.maxHp; p.stam = p.maxStam; p.flasks = p.maxFlasks;
  p.pos.copy(p.check); p.pos.y = groundY(p.pos.x, p.pos.z); p.yaw = p.checkYaw; G.cam.yaw = p.checkYaw;
  p.J.body.rotation.x = 0; p.J.root.visible = true; setP('move');
  clearHazards(); resetAll();
  if (G.fase.onRespawn) G.fase.onRespawn();
  G.fadeT = 0;
}
