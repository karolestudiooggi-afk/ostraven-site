// HUD: barras, frascos, objetivo, aviso de interação, barra do chefe e marcador de mira.
import { V } from '../motor/util.js';
import { G, $ } from './estado.js';
import { nearUse } from './jogadora.js';

let H = null, hpLag = 1, bLag = 1, lastObj = '';
const EB = new Map();
export function initHUD() {
  H = { eb: $('#ebars'), hp: $('#hp'), hpl: $('#hp-lag'), st: $('#st'), fl: $('#fl'), boss: $('#boss'), bhp: $('#bhp'), bhpl: $('#bhp-lag'), prompt: $('#prompt'), lock: $('#lock'), use: $('#t-use'), obj: $('#obj') };
}
const _v = V();
// barra de vida sobre cada inimigo que está lutando (ou já levou dano)
function barra(e) {
  let b = EB.get(e);
  if (!b) {
    const el = document.createElement('div'); el.className = 'ebar';
    el.innerHTML = '<span class="nm"></span><div class="b"><i class="lag"></i><i class="f"></i></div>';
    el.querySelector('.nm').textContent = e.def.nome || ''; if (!e.def.nome) el.querySelector('.nm').remove();
    H.eb.append(el); b = { el, f: el.querySelector('.f'), lag: el.querySelector('.lag'), l: 1, on: false }; EB.set(e, b);
  }
  return b;
}
function updateBars(dt, camera) {
  const pl = G.pl, W = innerWidth, Hh = innerHeight;
  for (const e of G.enemies) {
    const show = !e.dead && !e.gone && !e.hidden && e.J.root.visible && Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) < 22 &&
      (G.lockT === e || e.hp < e.maxHp || !['idle', 'submerged', 'return'].includes(e.state));
    let b = EB.get(e);
    if (!show) { if (b && b.on) { b.on = false; b.el.style.opacity = '0'; } continue; }
    b = barra(e);
    const v = _v.set(e.pos.x, e.pos.y + 2.12 * e.J.scale + (e.airY || 0), e.pos.z).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { if (b.on) { b.on = false; b.el.style.opacity = '0'; } continue; }
    const k = Math.max(0, e.hp / e.maxHp); b.l = Math.max(k, b.l - dt * .5);
    b.f.style.transform = `scaleX(${k})`; b.lag.style.transform = `scaleX(${b.l})`;
    b.el.style.transform = `translate(${(v.x * .5 + .5) * W}px,${(-v.y * .5 + .5) * Hh}px)`;
    b.el.classList.toggle('lock', G.lockT === e);
    const nm = b.el.querySelector('.nm'); if (nm) nm.style.visibility = (G.lockT === e || Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) < 6) ? 'visible' : 'hidden';
    if (!b.on) { b.on = true; b.el.style.opacity = '1'; }
  }
}
export function updateHUD(dt, camera) {
  const pl = G.pl, b = G.boss;
  const hpk = Math.max(0, pl.hp / pl.maxHp); hpLag = Math.max(hpk, hpLag - dt * .35);
  H.hp.style.transform = `scaleX(${hpk})`; H.hpl.style.transform = `scaleX(${hpLag})`; H.st.style.transform = `scaleX(${Math.max(0, pl.stam / pl.maxStam)})`;
  H.fl.textContent = pl.flasks;
  if (b) {
    const bk = Math.max(0, b.hp / b.maxHp); bLag = Math.max(bk, bLag - dt * .25);
    H.bhp.style.transform = `scaleX(${bk})`; H.bhpl.style.transform = `scaleX(${bLag})`;
    H.boss.classList.toggle('on', b.active && !b.dead && b.state !== 'idle' && G.now - (b.shownAt || 0) > 1.5);
  }
  const obj = G.fase.objective(); if (obj !== lastObj) { lastObj = obj; H.obj.textContent = obj; }
  const u = G.game === 'play' && !pl.dead && pl.state === 'move' ? nearUse() : null;
  const txt = u ? u.label() : '';
  H.prompt.textContent = txt ? (G.isTouch ? txt : (G.pad ? 'A · ' : 'E · ') + txt) : ''; H.prompt.classList.toggle('on', !!txt);
  H.use.textContent = u ? u.short() : 'Acender'; H.use.classList.toggle('on', !!txt);
  updateBars(dt, camera);
  const t = G.lockT;
  if (t && !t.dead && !t.hidden) {
    const v = _v.set(t.pos.x, t.pos.y + 1.3 * t.J.scale + (t.airY || 0), t.pos.z).project(camera);
    H.lock.style.left = ((v.x * .5 + .5) * innerWidth) + 'px'; H.lock.style.top = ((-v.y * .5 + .5) * innerHeight) + 'px'; H.lock.classList.toggle('on', v.z < 1);
  } else H.lock.classList.remove('on');
}
