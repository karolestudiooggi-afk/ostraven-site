// Entrada: teclado + mouse (com pointer lock), toque e controle.
import { G, $ } from './estado.js';

export const IN = { mx: 0, mz: 0, run: false, blk: false, block: false, tx: 0, tz: 0, tblock: false, pmx: 0, pmz: 0, pblock: false };
const buf = { atk: -9, hvy: -9, dge: -9, heal: -9, use: -9, lock: -9 };
export const press = k => { buf[k] = G.now; };
export const take = k => { if (G.now - buf[k] < .3) { buf[k] = -9; return true; } return false; };
export const hooks = { pause: () => { }, resume: () => { }, help: () => { }, menu: () => { } };

const keys = new Set();
const KEYMAP = { Space: 'dge', KeyF: 'hvy', KeyK: 'hvy', KeyJ: 'atk', KeyR: 'heal', KeyE: 'use', KeyQ: 'lock', Tab: 'lock' };
const pitch = v => Math.min(.95, Math.max(-.15, v));
let locked = false, noLock = false, wasLocked = false, canvas = null;

export function lockPointer() {
  if (G.isTouch || noLock || !canvas) return;
  try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { noLock = true; }); } catch (e) { noLock = true; }
}

export function initInput(cv) {
  canvas = cv;
  G.isTouch = document.documentElement.classList.contains('touch');
  addEventListener('keydown', e => {
    if (e.code === 'KeyH' && !e.repeat && (G.game === 'play' || G.game === 'pause')) hooks.help();
    if (G.game !== 'play') { if (e.code === 'Escape' && G.game === 'pause') hooks.resume(); return; }
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    keys.add(e.code); if (!e.repeat && KEYMAP[e.code]) press(KEYMAP[e.code]);
    if (e.code === 'Escape' || e.code === 'KeyP') hooks.pause();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  document.addEventListener('pointerlockerror', () => { noLock = true; });
  canvas.addEventListener('mousedown', e => {
    if (G.game !== 'play' || G.isTouch) return;
    if (!locked && !noLock) { lockPointer(); return; }
    if (e.button === 0) press('atk'); if (e.button === 2) IN.block = true; if (e.button === 1) { press('lock'); e.preventDefault(); }
  });
  addEventListener('mouseup', e => { if (e.button === 2) IN.block = false; });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => {
    if ((locked || noLock) && G.game === 'play' && e.pointerType !== 'touch' && !G.isTouch) { G.cam.yaw -= e.movementX * .0024; G.cam.pitch = pitch(G.cam.pitch + e.movementY * .002); }
  });
  addEventListener('wheel', e => { if (G.game === 'play') G.cam.dist = Math.min(6.5, Math.max(3, G.cam.dist + Math.sign(e.deltaY) * .3)); }, { passive: true });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    if (locked) wasLocked = true; else if (wasLocked && G.game === 'play' && !G.isTouch) hooks.pause();
  });
  // toque: metade esquerda move, metade direita gira a câmera
  const TS = { stick: null, sx: 0, sy: 0, cam: null, lx: 0, ly: 0 }, knob = $('#knob');
  const moveStick = e => { let dx = e.clientX - TS.sx, dy = e.clientY - TS.sy; const L = Math.hypot(dx, dy), m = 55; if (L > m) { dx *= m / L; dy *= m / L; } knob.style.transform = `translate(${dx}px,${dy}px)`; IN.tx = dx / m; IN.tz = -dy / m; };
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || G.game !== 'play') return;
    if (e.clientX < innerWidth * .45 && TS.stick === null) { TS.stick = e.pointerId; const r = $('#stick').getBoundingClientRect(); TS.sx = r.left + r.width / 2; TS.sy = r.top + r.height / 2; moveStick(e); }
    else if (TS.cam === null) { TS.cam = e.pointerId; TS.lx = e.clientX; TS.ly = e.clientY; }
  });
  addEventListener('pointermove', e => {
    if (e.pointerId === TS.stick) moveStick(e);
    else if (e.pointerId === TS.cam) { G.cam.yaw -= (e.clientX - TS.lx) * .006; G.cam.pitch = pitch(G.cam.pitch + (e.clientY - TS.ly) * .004); TS.lx = e.clientX; TS.ly = e.clientY; }
  });
  const endTouch = e => { if (e.pointerId === TS.stick) { TS.stick = null; IN.tx = IN.tz = 0; knob.style.transform = ''; } if (e.pointerId === TS.cam) TS.cam = null; };
  addEventListener('pointerup', endTouch); addEventListener('pointercancel', endTouch);
  [['#t-atk', 'atk'], ['#t-hvy', 'hvy'], ['#t-dge', 'dge'], ['#t-heal', 'heal'], ['#t-use', 'use'], ['#t-lock', 'lock']].forEach(([id, k]) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); press(k); }));
  const tb = $('#t-blk');
  tb.addEventListener('pointerdown', e => { e.preventDefault(); IN.tblock = true; tb.classList.add('down'); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => tb.addEventListener(ev, () => { IN.tblock = false; tb.classList.remove('down'); }));
}

// controle (layout padrão do navegador; nomes do Xbox): 0 A · 1 B · 2 X · 3 Y · 4 LB · 5 RB · 6 LT · 7 RT
// 8 View · 9 Menu · 10 L3 · 11 R3 · 12-15 direcional (cima, baixo, esquerda, direita)
const padPrev = [];
let gpNow = null, stickNav = 0, padSprint = false;
// usar o controle troca as dicas da tela para os botões do Xbox; mexer no teclado/mouse troca de volta
function setPad(on) { if (G.pad === on) return; G.pad = on; document.documentElement.classList.toggle('pad', on); }
addEventListener('keydown', () => setPad(false), true);
addEventListener('mousedown', () => setPad(false), true);
// vibração (só nos controles que aceitam)
export function rumble(strong, weak = strong, ms = 120) {
  const gp = gpNow; if (!gp || !G.pad) return;
  try { const a = gp.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }); } catch (e) { }
}
// lido em todo quadro, inclusive fora do jogo (telas de escolha, pausa e fim)
export function readPad(dt = .016) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null;
  for (const p of pads) if (p && p.connected) { gp = p; break; }
  gpNow = gp; IN.pmx = IN.pmz = 0; IN.pblock = false; if (!gp) return;
  const dz = v => Math.abs(v) < .18 ? 0 : v;
  const bt = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > .5);
  const down = i => { const b = bt(i), e = b && !padPrev[i]; padPrev[i] = b; return e; };
  const ax = gp.axes.map(dz);
  if (ax.some(v => v) || gp.buttons.some(b => b && b.pressed)) setPad(true);
  if (G.game === 'play') {
    IN.pmx = ax[0] || 0; IN.pmz = -(ax[1] || 0);
    const k = dt * 60; G.cam.yaw -= (ax[2] || 0) * .045 * k; G.cam.pitch = Math.min(.95, Math.max(-.15, G.cam.pitch + (ax[3] || 0) * .03 * k));
    if (down(5)) press('atk'); if (down(7)) press('hvy'); if (down(1)) press('dge'); if (down(2)) press('heal');
    if (down(0)) press('use'); if (down(3)) press('use'); if (down(11)) press('lock');
    if (down(10)) padSprint = !padSprint;                // L3 liga/desliga a corrida
    if (Math.hypot(IN.pmx, IN.pmz) < .2) padSprint = false;
    IN.padRun = padSprint;
    if (down(9)) hooks.pause(); if (down(8)) hooks.help();
    IN.pblock = bt(4) || bt(6);                          // LB (ou LT) defende
    return;
  }
  // fora do jogo: navegação das telas
  stickNav -= dt; const sx = ax[0] || 0, sy = ax[1] || 0;
  const nav = a => hooks.menu(a);
  if (down(0)) nav('ok'); if (down(9)) nav('start'); if (down(1)) nav('back'); if (down(3)) nav('assist'); if (down(8)) nav('help');
  if (down(4) || down(14)) nav('left'); if (down(5) || down(15)) nav('right');
  if (down(12)) nav('up'); if (down(13)) nav('down');
  if (Math.abs(sx) > .6 && stickNav <= 0) { nav(sx > 0 ? 'right' : 'left'); stickNav = .32; }
  else if (Math.abs(sy) > .6 && stickNav <= 0) { nav(sy > 0 ? 'down' : 'up'); stickNav = .28; }
  else if (Math.abs(sx) < .3 && Math.abs(sy) < .3) stickNav = 0;
  if (down(6)) nav('lt'); if (down(7)) nav('rt');
  for (const i of [2, 10, 11]) down(i);
}

export function gatherInput() {
  let mx = 0, mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
  if (keys.has('KeyD')) mx += 1; if (keys.has('KeyA')) mx -= 1;
  if (keys.has('ArrowLeft')) G.cam.yaw += .035; if (keys.has('ArrowRight')) G.cam.yaw -= .035;
  mx += IN.tx + IN.pmx; mz += IN.tz + IN.pmz;
  const L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; }
  IN.mx = mx; IN.mz = mz;
  IN.run = keys.has('ShiftLeft') || keys.has('ShiftRight') || IN.padRun || Math.hypot(IN.pmx, IN.pmz) > .93 || Math.hypot(IN.tx, IN.tz) > .97;
  IN.blk = IN.block || keys.has('KeyL') || IN.tblock || IN.pblock;
}
