// Ponto de entrada do jogo: carrega a fase pedida na URL (#fase-1, #fase-2, #fase-3) e roda o laço principal.
import * as THREE from 'three';
import { R, V, WIND, buildMaterials, isMobile, lerp, sanitizeNormals, tick } from '../motor/util.js';
import { scene } from '../motor/cena.js';
import { MOON_DIR, SKY_U, groundY, skyPalette, world } from '../motor/mundo.js';
import { criarAmbiente, criarPos, criarRenderer } from '../motor/render.js';
import { G, $, dist, easeIO, enemiesAlive, turnTo, facing, pref } from './estado.js';
import { drum, music } from './audio.js';
import { IN, gatherInput, initInput, press, readPad, take } from './entrada.js';
import { initFx, updateFx } from './efeitos.js';
import { criarJogadora, respawn, softTarget, updatePlayer } from './jogadora.js';
import { HEROIS } from './herois.js';
import { refazerNPCs } from './fases/comum.js';
import { prepMats, updateEnemy } from './inimigos.js';
import { updateHazards } from './perigos.js';
import { setupScreens, startGame } from './fluxo.js';
import { initHUD, updateHUD } from './hud.js';
import { faseDaURL } from './fases/lista.js';

const step = (i, txt) => { const el = $('#ld-step'); if (el) el.textContent = txt; const b = $('#ld-bar'); if (b) b.style.width = (i / 5 * 100) + '%'; };
addEventListener('hashchange', () => location.reload());

// ---------- fase ----------
const info = faseDaURL();
step(1, `Abrindo ${info.titulo}: ${info.nome}…`);
const F = (await info.carregar()).default;
G.fase = F;

// ---------- renderização ----------
const canvas = $('#scene');
let PR = Math.min(devicePixelRatio || 1, isMobile ? 1.15 : 1.5);
let renderer;
// mais claro que antes: base de exposição maior, e o Brilho escolhido pela jogadora por cima
const EXP0 = (F.exposure || 1.28) * 1.38;
try { renderer = criarRenderer(canvas, { exposure: EXP0 * pref.get('brilho', 1), maxPR: PR }); }
catch (e) { window.__ostFail(); throw e; }
scene.background = new THREE.Color(0x030405);
const fogBase = new THREE.Color(F.fogColor), fogRed = new THREE.Color(0x1c0607);
scene.fog = new THREE.FogExp2(F.fogColor, .04);
const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, .05, 1500);
G.camera = camera;
G.setBrilho = v => { renderer.toneMappingExposure = EXP0 * v; };

step(2, 'Forjando o aço e a pedra…'); await tick();
buildMaterials(); prepMats();
step(3, `Erguendo ${info.nome}…`); await tick();
if (F.paleta) skyPalette(F.paleta);
F.build();
criarJogadora(HEROIS[pref.get('heroi', 'ysolt')] ? pref.get('heroi', 'ysolt') : 'ysolt', ...F.spawn);
refazerNPCs(); // quem você escolheu não aparece também como NPC
sanitizeNormals(scene);

// ---------- luzes e pós ----------
criarAmbiente(renderer, scene);
const LZ = F.luzes || {}, hemiBase = new THREE.Color((LZ.hemi || [0x3d4860])[0]), hemiRed = new THREE.Color(0x5a2420);
const hemi = new THREE.HemisphereLight(hemiBase, (LZ.hemi || [0, 0x1a1410])[1], (F.hemi || .85) * 2.0); scene.add(hemi);
const plLight = new THREE.PointLight(0xffb070, 2.2, 9, 1.6); scene.add(plLight);
const moonBase = new THREE.Color(LZ.moon || 0xa9bce6), moonRed = new THREE.Color(0xff5a3a), moonI = F.moon || 3.0;
const moonL = new THREE.DirectionalLight(moonBase, moonI);
moonL.castShadow = true; moonL.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
Object.assign(moonL.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 5, far: 90 });
moonL.shadow.bias = -.0008; moonL.shadow.normalBias = .05; scene.add(moonL, moonL.target);
const fill = new THREE.DirectionalLight(LZ.fill || 0x6a7a9c, (F.fill || .6) * 1.5); fill.position.set(-4, 3, 10); scene.add(fill);
const LDIR = F.lightDir ? V(...F.lightDir).normalize() : MOON_DIR;
const { composer, final: FINAL, resize: posResize } = criarPos(renderer, scene, camera);
FINAL.uniforms.uVig.value = .72; FINAL.uniforms.uLift.value = 1; // bordas menos escuras e sombras um pouco erguidas
initFx(); initInput(canvas); initHUD(); setupScreens(info);

// ---------- mira ----------
function toggleLock() {
  const pl = G.pl;
  if (G.lockT) { G.lockT = null; return; }
  const c = softTarget(14) || enemiesAlive().filter(e => !e.hidden).sort((a, b) => dist(pl, a) - dist(pl, b))[0];
  if (c && dist(pl, c) < 16) G.lockT = c;
}

// ---------- câmera ----------
const camGoal = V(), camLookV = V(0, 1.5, 10), _tgt = V(), _intro = V(...F.introFrom);
G.onStart = () => { _intro.copy(camera.position); G.pl.yaw = SY; G.cam.yaw = SY; };
function updateCamera(dt) {
  const pl = G.pl, C = G.cam, lt = G.lockT && !G.lockT.hidden ? G.lockT : null;
  const tgt = _tgt.set(pl.pos.x, pl.pos.y + 1.55, pl.pos.z);
  if (lt) {
    C.yaw = turnTo(C.yaw, facing(pl, lt), dt * 5); C.pitch = lerp(C.pitch, .26, dt * 3);
    tgt.lerp(V(lt.pos.x, lt.pos.y + 1.2 * lt.J.scale + (lt.airY || 0), lt.pos.z), .18);
  }
  const cp = Math.cos(C.pitch), fx = Math.sin(C.yaw), fz = Math.cos(C.yaw);
  camGoal.set(tgt.x - fx * cp * C.dist - fz * .45, tgt.y + Math.sin(C.pitch) * C.dist, tgt.z - fz * cp * C.dist + fx * .45);
  camGoal.y = Math.max(camGoal.y, groundY(camGoal.x, camGoal.z) + .35, (F.water || -99) + .3);
  if (F.camClamp) F.camClamp(camGoal);
  if (G.introCam > 0) { const k = 1 - G.introCam / 2.6; camGoal.lerp(_intro, 1 - easeIO(k)); G.introCam -= dt; }
  camera.position.lerp(camGoal, 1 - Math.exp(-dt * 14));
  camLookV.lerp(V(tgt.x + fx * 2, tgt.y - .1, tgt.z + fz * 2), 1 - Math.exp(-dt * 14));
  if (G.shakeK > 0) { camera.position.x += R(-1, 1) * G.shakeK * .12; camera.position.y += R(-1, 1) * G.shakeK * .1; G.shakeK = Math.max(0, G.shakeK - dt * 2.5); }
  camera.lookAt(camLookV);
}

// ---------- vitrine do portador (tela de escolha) ----------
const SY = F.spawn[2], SF = V(Math.sin(SY), 0, Math.cos(SY)), SR = V(-Math.cos(SY), 0, Math.sin(SY)), UPV = V(0, 1, 0);
function vitrineAlvo(out, look) {
  const P = G.pl.pos, narrow = innerWidth < 760 || innerHeight > innerWidth;
  if (narrow) { out.copy(P).addScaledVector(SF, -4.8).addScaledVector(UPV, 1.8); look.copy(P).addScaledVector(UPV, .5); }
  else { out.copy(P).addScaledVector(SF, -3.7).addScaledVector(SR, -.6).addScaledVector(UPV, 1.38); look.copy(P).addScaledVector(UPV, 1.06).addScaledVector(SR, -1.02); }
}
const _vp = V(), _vl = V();
vitrineAlvo(_vp, _vl); camera.position.copy(_vp);
function vitrine(t, dt) {
  const p = G.pl; p.yaw = SY + Math.PI + Math.sin(t * .35) * .22;
  vitrineAlvo(_vp, _vl); const k = 1 - Math.exp(-dt * 5);
  camera.position.lerp(_vp, k); camLookV.lerp(_vl, k); camera.lookAt(camLookV);
}

// ---------- laço ----------
const clock = new THREE.Clock(); let frames = 0, acc = 0, musicOn = false;
const resize = () => posResize(PR);
addEventListener('resize', resize);
G.eclipseK = 0; G.eclipseGoal = 0;
function frame() {
  const rdt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, pl = G.pl, boss = G.boss;
  let dt = rdt;
  if (G.hitStop > 0) { G.hitStop -= rdt; dt = rdt * .05; }
  if (G.slowT > 0) { G.slowT -= rdt; dt *= .3; }
  if (G.game === 'pause') dt = 0;
  G.now += dt;
  WIND.uTime.value = t; SKY_U.uTime.value = t;
  readPad(rdt);
  if (G.game === 'play' || G.game === 'end') {
    if (G.game === 'play') {
      gatherInput();
      if (take('lock')) toggleLock();
      if (G.lockT && (G.lockT.dead || G.lockT.gone || dist(pl, G.lockT) > 18)) G.lockT = null;
      // modo assistido: a mira trava sozinha no chefe
      if (G.assist && boss && boss.active && !boss.dead && boss.state !== 'idle' && !G.lockT && !boss.hidden && dist(pl, boss) < 20) G.lockT = boss;
    }
    updatePlayer(dt);
    for (const e of G.enemies) updateEnemy(e, dt);
    if (boss && boss.active) updateEnemy(boss, dt);
    updateHazards(dt);
    if (pl.dead) { G.deadT += rdt; if (G.deadT > 3.6) respawn(); }
    if (window.__dbg && window.__dbg.cam) { camera.position.copy(window.__dbg.cam.p); camera.lookAt(window.__dbg.cam.t); } else updateCamera(rdt);
  } else { updatePlayer(dt); vitrine(t, rdt); }
  F.update(rdt, t);
  // braseiros e fogo
  for (const b of world.braziers) { const tk = b.lit ? 1 : 0; if (Math.abs(b.k - tk) > .001) { b.k = lerp(b.k, tk, Math.min(1, rdt * 1.6)); b.apply(); } }
  for (const f of world.fires) f.L.intensity = f.base * (f.b ? f.b.k : 1) * (.82 + .12 * Math.sin(t * 11 + f.seed) + .08 * Math.sin(t * 23.7 + f.seed * 2));
  // névoa e eclipse
  scene.fog.density = lerp(scene.fog.density, F.fog() * .8, Math.min(1, rdt * .8));
  G.eclipseK = lerp(G.eclipseK, G.eclipseGoal, Math.min(1, rdt * .45)); const ek = G.eclipseK;
  SKY_U.uEclipse.value = ek; scene.fog.color.lerpColors(fogBase, fogRed, ek); moonL.color.lerpColors(moonBase, moonRed, ek * .85);
  hemi.color.lerpColors(hemiBase, hemiRed, ek);
  // efeitos e som
  updateFx(dt); drum(rdt);
  const want = !!(boss && boss.active && !boss.dead && boss.state !== 'idle' && G.game === 'play');
  if (want !== musicOn) { musicOn = want; music(want); }
  for (const u of world.update) u(t);
  G.flashKick = Math.max(0, G.flashKick - rdt * 1.5); SKY_U.uFlash.value = G.flashKick; FINAL.uniforms.uFlash.value = G.flashKick * .6; moonL.intensity = moonI + G.flashKick * 8;
  G.hurtK = Math.max(pl.dead ? .9 : 0, G.hurtK - rdt * 1.4, pl.hp < 30 && !pl.dead ? .25 + .1 * Math.sin(t * 4) : 0); FINAL.uniforms.uHurt.value = G.hurtK;
  const hl = G.heroi.luz; if (plLight.userData.h !== G.heroi) { plLight.userData.h = G.heroi; plLight.color.setHex(hl[0]); plLight.intensity = hl[1]; }
  if (G.game === 'menu') plLight.position.copy(camera.position).sub(pl.pos).setY(0).normalize().multiplyScalar(1.4).add(pl.pos).setY(pl.pos.y + 2.2);
  else plLight.position.set(pl.pos.x - Math.sin(pl.yaw) * .6, pl.pos.y + 2.1, pl.pos.z - Math.cos(pl.yaw) * .6);
  // a sombra da lua acompanha a jogadora (no menu, a câmera)
  const fo = pl.pos;
  moonL.target.position.set(fo.x, 0, fo.z); moonL.position.copy(LDIR).multiplyScalar(40).add(moonL.target.position);
  const fadeGoal = pl.dead && G.deadT > 2.6 ? 0 : (G.game === 'menu' ? .92 : 1);
  G.fadeT = lerp(G.fadeT, fadeGoal, Math.min(1, rdt * (fadeGoal < G.fadeT ? 2.5 : 1.2))); FINAL.uniforms.uFade.value = G.fadeT;
  FINAL.uniforms.uTime.value = t;
  if (G.game === 'play') updateHUD(rdt, camera);
  composer.render(rdt);
  frames++; acc += rdt; if (acc > 2.5) { const fps = frames / acc; frames = 0; acc = 0; if (fps < 38 && PR > .7) { PR = Math.max(.7, PR - .2); resize(); } }
  requestAnimationFrame(frame);
}
step(4, 'Acendendo a última brasa…'); await tick();
renderer.compile(scene, camera);
if (location.search.includes('dbg')) window.__dbg = { THREE, scene, camera, G, IN, press, world, F, startGame, galeria: () => Promise.all([import('./chefes.js'), import('./fases/ato2.js'), import('./fases/ato3.js'), import('./fases/ato4.js'), import('./rig.js'), import('./estado.js')]), get game() { return G.game; }, set camYaw(v) { G.cam.yaw = v; } };
step(5, 'Pronto.'); window.__ostOK = true;
const ld = $('#loader'); ld.classList.add('done'); setTimeout(() => ld.remove(), 1100);
$('#start').hidden = false; $('#go').focus();
requestAnimationFrame(frame);
