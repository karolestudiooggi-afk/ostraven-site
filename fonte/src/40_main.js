// ============================================================
//  MOTOR — renderização, câmera cinematográfica, rolagem, UI, som
// ============================================================
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const step = (i, txt) => { const el = $('#ld-step'); if (el) el.textContent = txt; const b = $('#ld-bar'); if (b) b.style.width = (i / 5 * 100) + '%'; };

const canvas = $('#scene');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { window.__ostFail && window.__ostFail(); throw e; }
let PR = Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 1.6);
renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030405);
scene.fog = new THREE.FogExp2(0x0b0d12, .03);
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .05, 1500);
camera.position.set(0, 1.5, 7);

step(1, 'Forjando o aço e a pedra…'); await tick();
buildMaterials();
step(2, 'Erguendo as ruínas de Ostraven…'); await tick();
buildWorld();
step(3, 'Modelando os portadores…'); await tick();
buildCharacters();

// ---------- ambiente (reflexos do PBR) ----------
{
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial(true)));
  const warm = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a2a).multiplyScalar(1.2), side: THREE.DoubleSide }));
  warm.position.set(0, 2, 22); envScene.add(warm);
  const cool = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8aa0d0).multiplyScalar(.6), side: THREE.DoubleSide }));
  cool.position.set(0, 30, -10); cool.rotation.x = Math.PI / 2; envScene.add(cool);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(envScene, .04).texture; scene.environmentIntensity = .7; pm.dispose();
}

// ---------- luzes ----------
const hemi = new THREE.HemisphereLight(0x3a4458, 0x140f0c, .5); scene.add(hemi);
const moonL = new THREE.DirectionalLight(0xa9bce6, 3.2);
moonL.position.copy(MOON_DIR).multiplyScalar(40); moonL.target.position.set(0, 0, -1);
moonL.castShadow = true; moonL.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
Object.assign(moonL.shadow.camera, { left: -15, right: 15, top: 12, bottom: -12, near: 5, far: 90 });
moonL.shadow.bias = -.0008; moonL.shadow.normalBias = .05;
scene.add(moonL, moonL.target);
const fill = new THREE.DirectionalLight(0x6a7a9c, .55); fill.position.set(-4, 3, 10); scene.add(fill);

// ---------- pós-processamento ----------
const composer = new EffectComposer(renderer);
composer.setPixelRatio(PR); composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.,0.,0.,1.); gl_FragColor = vec4(min(c.rgb, vec3(40.)), c.a); }` }));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .45, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const FINAL = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uFade, uFlash; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c = vUv-.5; float d = dot(c,c); float ca = .006*d;
      vec3 col = vec3(texture2D(tDiffuse, vUv + c*ca*2.).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - c*ca*2.).b);
      float l = dot(col, vec3(.299,.587,.114));
      col = mix(col*vec3(.9,1.,1.1), col*vec3(1.08,1.,.9), smoothstep(.15,.75,l));
      col = (col-.5)*1.06+.5; col = max(col, 0.);
      col *= 1. - d*1.25;
      col += (hash(vUv*uRes + fract(uTime*7.)*91.) - .5) * .05;
      col += uFlash*vec3(.5,.58,.75)*.12;
      gl_FragColor = vec4(col*uFade, 1.);
    }`
});
composer.addPass(FINAL);

// ---------- câmera: tomadas ----------
const portrait = () => innerWidth / innerHeight < .8;
const SH = {};
function focusShot(c, { dist = 3.4, h = -.12, ang = .38, look = 1.25, shift = -.24, fov = 30 } = {}) {
  const G = c.group, a = G.rotation.y + ang, P = G.position, pt = portrait(), d = pt ? dist * 1.6 : dist;
  const p = V(P.x + Math.sin(a) * d, P.y + look + h, P.z + Math.cos(a) * d), t = V(P.x, P.y + look - (pt ? .9 : 0), P.z);
  if (!pt) { const f = V().subVectors(t, p).normalize(), r = V().crossVectors(f, UP).normalize(); t.addScaledVector(r, shift * d); }
  return { p, t, fov: pt ? fov + 10 : fov };
}
function buildShots() {
  const pt = portrait(), s = (p, t, fov) => ({ p: V(...p), t: V(...t), fov });
  SH.hero = pt ? s([0, 1.0, 7.5], [0, .13, 0], 52) : s([.25, 1.25, 5.9], [-.95, 1.8, 0], 30);
  SH.world = pt ? s([-4, 11, 16], [4, 13, -60], 54) : s([-4, 11, 16], [-6.6, 11, -60], 40);
  SH.chars = pt ? s([0, 3.4, 19], [0, 1.4, 0], 56) : s([0, 3, 15.5], [0, 1.4, 0], 40);
  SH.knight = focusShot(CH.knight, { look: 1.3 });
  SH.monk = focusShot(CH.monk, { look: 1.3, ang: .2 });
  SH.seer = focusShot(CH.seer, { look: 1.4, ang: .45, dist: 3.5 });
  SH.exec = focusShot(CH.exec, { look: 1.45, dist: 4.1, ang: .3 });
  SH.king = pt ? s([-3, 2, 5.5], [42, 40, -135], 40) : s([-3, 2, 5.5], [20, 42, -135], 26);
  SH.swords = pt ? s([13.5, 1, 8], [9, 1.2, -3], 44) : s([13.5, .85, 7.5], [9, 1.1, -3], 32);
  SH.wish = pt ? s([0, 1.9, 12], [0, 3.6, -7], 48) : s([0, 1.9, 10.5], [-1.5, 3.4, -7], 34);
  SH.sky = pt ? s([0, 2.5, 9], [0, 22, -60], 52) : s([0, 2.5, 9], [-4, 21, -60], 40);
}
buildShots();

// ---------- abertura cinematográfica ----------
const INTRO = [
  { d: 5.4, vo: 0, p0: [12.8, .5, 9.6], p1: [8.4, .95, 6.9], t0: [2.2, 1.0, -1], t1: [1.0, 1.35, -1.6], fov: 34, cap: 'Quando a lua rachou, os reis caíram de joelhos.' },
  { d: 5.2, vo: 1, p0: [0, .6, 14.5], p1: [0, 1.05, 10.2], t0: [0, 2.7, -4], t1: [0, 2.4, -4], fov: 30, cap: 'Por mil noites, Ostraven queimou em silêncio.' },
  { d: 4.8, vo: 2, p0: [-3.4, 2.0, 6.2], p1: [-2.9, 2.3, 5.2], t0: [40, 34, -135], t1: [42, 40, -135], fov: 22, cap: 'E algo antigo despertou sob o véu.', flash: .7 },
  { d: 4.8, vo: 3, p0: [.56, 2.16, 1.6], p1: [.33, 2.1, 1.2], t0: [0, 2.08, 0], t1: [0, 2.07, 0], fov: 28, cap: 'Mas alguém ainda mantém a vigília.', ignite: .8 },
  { d: 3.4, p0: [0, 1.8, 3.6], hero: true, fov: 30, cap: '' }
];
const INTRO_LEN = INTRO.reduce((s, x) => s + x.d, 0);
let introT = -1, introDone = false, titleShown = false;
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const capEl = $('#caption');
function setCaption(txt) {
  if (capEl.dataset.txt === txt) return; capEl.dataset.txt = txt;
  capEl.classList.remove('on'); clearTimeout(capEl._t);
  if (txt) capEl._t = setTimeout(() => { capEl.textContent = txt; capEl.classList.add('on'); }, 250);
}
function introCam(t) {
  let acc = 0;
  for (let i = 0; i < INTRO.length; i++) {
    const s = INTRO[i];
    if (t < acc + s.d || i === INTRO.length - 1) {
      const lt = Math.min(1, (t - acc) / s.d), e = ease(lt);
      if (s.hero) {
        camera.position.lerpVectors(V(...s.p0), SH.hero.p, e); look.lerpVectors(V(0, 2.0, 0), SH.hero.t, e);
        camera.fov = lerp(s.fov, SH.hero.fov, e);
        if (lt > .18 && !titleShown) showTitle();
      } else {
        camera.position.lerpVectors(V(...s.p0), V(...s.p1), e); look.lerpVectors(V(...s.t0), V(...s.t1), e); camera.fov = s.fov;
      }
      const inT = t - acc, outT = acc + s.d - t;
      fade = i === 0 ? Math.min(1, inT / 1.8) : Math.min(1, inT / .35);
      if (!s.hero) fade = Math.min(fade, outT / .3);
      setCaption(s.cap && lt > .1 && lt < .9 ? s.cap : '');
      if (s.flash && !s._fired && lt > .2) { s._fired = true; strike(1); }
      if (s.vo !== undefined && !s._vo && t - acc > .45) { s._vo = true; playVO(s.vo); }
      if (s.ignite) knightEyes = lerp(.15, 1, sstep(.2, .55, lt));
      return;
    }
    acc += s.d;
  }
}
function showTitle() {
  if (!titleShown && introT >= 0) boom();
  titleShown = true; document.body.classList.add('titled'); runePulse = 1;
}
function endIntro() {
  if (introDone) return; introDone = true; introT = -1; fade = 1; knightEyes = 1; setCaption('');
  document.body.classList.remove('intro'); showTitle();
  INTRO.forEach(s => { s._fired = false; s._vo = false; });
}
function startIntro() {
  INTRO.forEach(s => { s._fired = false; s._vo = false; });
  introDone = false; introT = 0; titleShown = false; knightEyes = .15; fade = 0;
  document.body.classList.add('intro'); document.body.classList.remove('titled');
}

// ---------- rolagem → câmera ----------
let anchors = [];
function measure() {
  anchors = $$('[data-shot]').map(el => {
    const r = el.getBoundingClientRect(), top = r.top + scrollY;
    return { y: Math.max(0, top + r.height / 2 - innerHeight / 2), shot: el.dataset.shot };
  }).sort((a, b) => a.y - b.y);
  if (anchors.length) anchors[0].y = 0;
}
const goal = { p: V(), t: V(), fov: 30 };
function scrollShot() {
  const y = scrollY;
  if (!anchors.length) return SH.hero;
  let i = 0; while (i < anchors.length - 1 && y >= anchors[i + 1].y) i++;
  const A = SH[anchors[i].shot], Bn = anchors[i + 1];
  if (!Bn) { goal.p.copy(A.p); goal.t.copy(A.t); goal.fov = A.fov; return goal; }
  const B = SH[Bn.shot], k = sstep(.12, .88, (y - anchors[i].y) / (Bn.y - anchors[i].y));
  goal.p.lerpVectors(A.p, B.p, k); goal.t.lerpVectors(A.t, B.t, k); goal.fov = lerp(A.fov, B.fov, k); return goal;
}

// ---------- relâmpago ----------
let flashT = -99, flashK = 0, nextStrike = 14;
function strike(k = 1) { if (reduceMotion) k *= .25; flashT = clock.elapsedTime; flashK = k; thunder(); }
function flashAt(t) { const d = t - flashT; if (d < 0 || d > 3) return 0; return flashK * (Math.exp(-d * 10) + (d > .16 ? .7 * Math.exp(-(d - .16) * 6) : 0) + (d > .5 ? .35 * Math.exp(-(d - .5) * 5) : 0)); }

// ---------- som ambiente (Web Audio, procedural) ----------
let AC = null, master = null, soundOn = false;
function initAudio() {
  AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination);
  const buf = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate), d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  const lfo = AC.createOscillator(); lfo.frequency.value = .06; const lg = AC.createGain(); lg.gain.value = 320; lfo.connect(lg).connect(lp.frequency);
  const wg = AC.createGain(); wg.gain.value = .55; src.connect(lp).connect(wg).connect(master); src.start(); lfo.start();
  [55, 55.35, 82.4, 110.2].forEach((f, i) => {
    const o = AC.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f;
    const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 160 + i * 40;
    const gg = AC.createGain(); gg.gain.value = i < 2 ? .05 : .025; o.connect(fl).connect(gg).connect(master); o.start();
  });
  AC._noise = buf;
  voGain = AC.createGain(); voGain.gain.value = 1.0; voGain.connect(AC.destination);
  if (voRaw) voRaw.then(list => Promise.all(list.map(b => b ? AC.decodeAudioData(b.slice(0)).catch(() => null) : null))).then(d => VO = d).catch(() => { });
}
let VO = [], voGain = null;
const voRaw = Promise.all([1, 2, 3, 4].map(i => fetch(`audio/narracao-${i}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)));
function playVO(i) {
  if (!AC || !soundOn || !VO[i]) return;
  const src = AC.createBufferSource(); src.buffer = VO[i]; src.connect(voGain); src.start();
  master.gain.cancelScheduledValues(AC.currentTime); master.gain.setTargetAtTime(.28, AC.currentTime, .2); master.gain.setTargetAtTime(.45, AC.currentTime + VO[i].duration, .6);
}
function boom() {
  if (!AC || !soundOn) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(34, t + 2.5);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + 3.2);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 3.3);
  const n = AC.createBufferSource(); n.buffer = AC._noise; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
  const ng = AC.createGain(); ng.gain.setValueAtTime(.8, t); ng.gain.exponentialRampToValueAtTime(.001, t + 1.8);
  n.connect(f).connect(ng).connect(AC.destination); n.start(t); n.stop(t + 2);
}
function setSound(on) {
  try {
    if (!AC) initAudio(); soundOn = on; AC.resume();
    master.gain.cancelScheduledValues(AC.currentTime); master.gain.linearRampToValueAtTime(soundOn ? .45 : 0, AC.currentTime + 1.2);
  } catch (err) { soundOn = false; }
  const b = $('#sound'); b.setAttribute('aria-pressed', soundOn); b.querySelector('span').textContent = soundOn ? 'Som ligado' : 'Som desligado';
}
function thunder() {
  if (!AC || !soundOn) return;
  const s = AC.createBufferSource(); s.buffer = AC._noise; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 140;
  const g = AC.createGain(), t = AC.currentTime + .55; g.gain.setValueAtTime(0, AC.currentTime); g.gain.linearRampToValueAtTime(1.6, t + .08); g.gain.exponentialRampToValueAtTime(.001, t + 3.2);
  s.connect(f).connect(g).connect(master); s.start(); s.stop(t + 3.5);
}
$('#sound').addEventListener('click', () => setSound(!soundOn));

// ---------- UI ----------
$('#skip').addEventListener('click', endIntro);
$$('[data-trailer]').forEach(b => b.addEventListener('click', () => { scrollTo({ top: 0, behavior: 'instant' }); startIntro(); }));
['wheel', 'touchmove'].forEach(ev => addEventListener(ev, () => { if (introT >= 0 && introT > 1.2) endIntro(); }, { passive: true }));
addEventListener('keydown', e => { if (introT >= 0 && ['Escape', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) endIntro(); });
let mx = 0, my = 0; addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

// ---------- tela de entrada ----------
let gate = false;
function enter(withSound) {
  if (!gate) return; gate = false;
  const g = $('#gate'); g.classList.remove('on'); setTimeout(() => g.hidden = true, 1200);
  if (withSound) setSound(true);
  startIntro();
}
$('#enter-sound').addEventListener('click', () => enter(true));
$('#enter-mute').addEventListener('click', () => enter(false));

// ---------- loop ----------
const clock = new THREE.Clock(), look = V(0, 1.8, 0), camLook = V(0, 1.8, 0);
let fade = 0, knightEyes = .15, runePulse = 0, frames = 0, acc = 0;
const kEyeBase = new THREE.Color(0xff5a2a), runeBase = new THREE.Color(0xb3121c), kingBase = new THREE.Color(0xff1a10);
function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setPixelRatio(PR); renderer.setSize(w, h, false); composer.setPixelRatio(PR); composer.setSize(w, h);
  bloom.resolution.set(w, h); FINAL.uniforms.uRes.value.set(w * PR, h * PR);
  buildShots(); measure();
}
addEventListener('resize', resize);
new ResizeObserver(() => measure()).observe(document.body);

function frame() {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  WIND.uTime.value = t; SKY_U.uTime.value = t;
  // câmera
  if (window.__dbg && __dbg.cam) { camera.position.copy(__dbg.cam.p); camLook.copy(__dbg.cam.t); camera.fov = __dbg.cam.fov; }
  else if (gate) {
    const a = t * .045; camera.position.set(Math.sin(a) * 2.2, 1.7 + Math.sin(t * .2) * .1, 10.5 + Math.cos(a) * .6); camLook.set(0, 3.2, -7); camera.fov = 34;
    fade = Math.min(.55, fade + dt * .4);
  }
  else if (introT >= 0 && !introDone) {
    introT += dt; introCam(introT); camLook.copy(look);
    if (introT >= INTRO_LEN) endIntro();
  } else {
    const g = scrollShot(), k = 1 - Math.exp(-dt * 2.6);
    camera.position.lerp(g.p, k); camLook.lerp(g.t, k); camera.fov = lerp(camera.fov, g.fov, k);
    if (fade < 1) fade = Math.min(1, fade + dt * 1.5);
    if (!reduceMotion) {
      const f = V().subVectors(camLook, camera.position).normalize(), r = V().crossVectors(f, UP).normalize();
      camera.position.addScaledVector(r, mx * .006).addScaledVector(UP, -my * .004);
    }
    if (!reduceMotion && t > nextStrike) { strike(.8 + Math.random() * .4); nextStrike = t + 11 + Math.random() * 9; }
  }
  const hand = reduceMotion ? 0 : 1;
  camera.position.x += Math.sin(t * .7) * .0025 * hand; camera.position.y += Math.sin(t * .9 + 1) * .002 * hand;
  camera.lookAt(camLook); camera.updateProjectionMatrix();
  // luzes vivas
  const fl = flashAt(t); SKY_U.uFlash.value = fl; FINAL.uniforms.uFlash.value = fl;
  moonL.intensity = 3.2 + fl * 9; hemi.intensity = .5 + fl * 1.2;
  for (const f of world.fires) f.L.intensity = f.base * (f.b ? f.b.k : 1) * (.82 + .12 * Math.sin(t * 11 + f.seed) + .08 * Math.sin(t * 23.7 + f.seed * 2) + .06 * Math.sin(t * 5.3 + f.seed));
  world.kingEyes.color.copy(kingBase).multiplyScalar(3.5 + fl * 10 + Math.sin(t * .8) * .8);
  CH.knight.eyes.color.copy(kEyeBase).multiplyScalar(knightEyes * 5 * (1 + .08 * Math.sin(t * 2.3)));
  runePulse *= Math.exp(-dt * .7);
  world.rune.color.copy(runeBase).multiplyScalar(.2 + .07 * Math.sin(t * 1.3) + runePulse * 1.5);
  world.beamMat.uniforms.uK.value = 1 + fl * 4; world.auraMat.opacity = .8 + fl * 1.5;
  for (const c of world.fogCards) {
    const u = c.userData; c.position.x = u.base.x + Math.sin(t * u.sp + u.base.z) * 1.6;
    c.rotation.y = Math.atan2(camera.position.x - c.position.x, camera.position.z - c.position.z);
    c.material.opacity = u.o * sstep(2.5, 7, c.position.distanceTo(camera.position));
  }
  for (const k in CH) CH[k].update(t);
  for (const u of world.update) u(t);
  FINAL.uniforms.uTime.value = t; FINAL.uniforms.uFade.value = fade;
  composer.render(dt);
  // qualidade adaptativa
  frames++; acc += dt;
  if (acc > 2.5) { const fps = frames / acc; frames = 0; acc = 0; if (fps < 38 && PR > .75) { PR = Math.max(.75, PR - .2); resize(); } }
  requestAnimationFrame(frame);
}

step(4, 'Acendendo os braseiros…'); await tick();
renderer.compile(scene, camera);
measure();
if (location.search.includes('dbg')) window.__dbg = { THREE, scene, camera, SH, CH, MAT, world, cam: null, V, bloom, composer };
step(5, 'Pronto.'); window.__ostOK = true;
const ld = $('#loader'); ld.classList.add('done'); setTimeout(() => ld.remove(), 1200);
if (reduceMotion || scrollY > innerHeight * .4 || location.hash) { endIntro(); camera.position.copy(scrollShot().p); camLook.copy(goal.t); }
else {
  const qt = +new URLSearchParams(location.search).get('t');
  if (qt) { startIntro(); introT = qt; }
  else { gate = true; fade = 0; const g = $('#gate'); g.hidden = false; requestAnimationFrame(() => g.classList.add('on')); $('#enter-sound').focus({ preventScroll: true }); }
}
requestAnimationFrame(frame);
