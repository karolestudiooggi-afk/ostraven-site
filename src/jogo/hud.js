// HUD: barras, frascos, objetivo, aviso de interação, barra do chefe e marcador de mira.
import { V } from '../motor/util.js';
import { G, $ } from './estado.js';
import { nearUse } from './jogadora.js';

let H = null, hpLag = 1, bLag = 1, lastObj = '';
export function initHUD() {
  H = { hp: $('#hp'), hpl: $('#hp-lag'), st: $('#st'), fl: $('#fl'), boss: $('#boss'), bhp: $('#bhp'), bhpl: $('#bhp-lag'), prompt: $('#prompt'), lock: $('#lock'), use: $('#t-use'), obj: $('#obj') };
}
const _v = V();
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
  const t = G.lockT;
  if (t && !t.dead && !t.hidden) {
    const v = _v.set(t.pos.x, t.pos.y + 1.3 * t.J.scale + (t.airY || 0), t.pos.z).project(camera);
    H.lock.style.left = ((v.x * .5 + .5) * innerWidth) + 'px'; H.lock.style.top = ((-v.y * .5 + .5) * innerHeight) + 'px'; H.lock.classList.toggle('on', v.z < 1);
  } else H.lock.classList.remove('on');
}
