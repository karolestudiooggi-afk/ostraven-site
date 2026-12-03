// ============================================================
//  OSTRAVEN — FASE 1: O CAMPO DOS JURAMENTOS
// ============================================================
const $ = s => document.querySelector(s);
const step = (i, txt) => { const el = $('#ld-step'); if (el) el.textContent = txt; const b = $('#ld-bar'); if (b) b.style.width = (i / 5 * 100) + '%'; };
const TAU = Math.PI * 2;
const angDiff = (a, b) => ((b - a + Math.PI * 3) % TAU) - Math.PI;
const turnTo = (a, b, k) => a + angDiff(a, b) * Math.min(1, k);
const easeIO = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;

// ---------- renderização ----------
const canvas = $('#scene');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { window.__ostFail(); throw e; }
let PR = Math.min(devicePixelRatio || 1, isMobile ? 1.15 : 1.5);
renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.28;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030405);
scene.fog = new THREE.FogExp2(0x0b0d12, .042);
const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, .05, 1500);
camera.position.set(0, 6, 24);

step(1, 'Forjando o aço e a pedra…'); await tick();
buildMaterials();
step(2, 'Erguendo o Campo dos Juramentos…'); await tick();
const OBJ = [[-6.4, 7.2], [10.6, -1.6], [-9.3, -4.6]];
buildWorld({
  braziers: [[-2.35, .4, 1.25, false, false, 'altar'], [2.35, .4, 1.25, true, false, 'altar'], ...OBJ.map(([x, z]) => [x, groundY(x, z), z, true, false, 'obj'])],
  clear: [[0, 14, 3.5], [0, 9, 2.5], [-6.4, 7.2, 1.8], [10.6, -1.6, 1.8], [-9.3, -4.6, 1.8], [-6.9, 5.6, 1.5], [9.2, -.2, 1.5], [12, -3.2, 1.5], [-11.2, -3.4, 1.5], [-8, -2.8, 1.5], [6.8, 5.2, 1.5]]
});
step(3, 'Despertando os portadores…'); await tick();
const NPC = [];
{
  const add = (ch, x, z, ry, name, lines) => { ch.group.position.set(x, groundY(x, z), z); ch.group.rotation.y = ry; scene.add(ch.group); addCol(x, z, .55); NPC.push({ ch, x, z, name, lines, i: 0, shown: false }); };
  add(buildMonk(), -7.6, 2.6, .75, 'Irmão Oderic', ['Os braseiros afastam a cinza. Acenda os três e o Arco vai se abrir.', 'Chegue perto de um braseiro e aperte E. Sua lâmina ainda guarda uma brasa.']);
  add(buildSeer(), 7.8, 2.2, -.8, 'Maeve', ['Os Ocos erguem a lâmina antes de golpear. Quando os olhos acenderem, esquive.', 'O que espera no Arco não cai com pressa. Espere o golpe dele passar.']);
  add(buildExecutioner(), -8.5, -6, .55, 'Hrolf', ['Golpe forte quebra a guarda. Mas deixa você aberta — escolha a hora.', 'Se o fôlego acabar, você não defende nada.']);
}
const rustDS = MAT.rust.clone(); rustDS.side = THREE.DoubleSide;
const darkDS = MAT.steelDark.clone(); darkDS.side = THREE.DoubleSide;
rimCharacters();
[[MAT.rust, .22], [rustDS, .22], [MAT.cloakDark, .2], [MAT.mail, .25], [darkDS, .4], [MAT.blade, .3]].forEach(([m, k]) => { if (!m.userData.rim) rimify(m, 0x9fb4e0, k); });

// ---------- entidades ----------
function makeEnt(J, o) {
  scene.add(J.root);
  const e = Object.assign({ J, pos: V(o.x, groundY(o.x, o.z), o.z), yaw: o.yaw || 0, r: o.r || .42, hp: o.hp, maxHp: o.hp, state: 'idle', st: 0, phase: R(0, 6), spd: 0,
    dead: false, gone: false, home: V(o.x, 0, o.z), homeYaw: o.yaw || 0, kind: o.kind, pose: P({}), flash: 0, hitSet: new Set(), cd: 0, deadT: 0, kb: V() }, o.extra || {});
  return e;
}
const pl = makeEnt(buildRig({ armor: MAT.steel, armorDS: MAT.steelDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloak, tabard: true, helm: 'knight', weapon: 'greatsword', detail: 1, eye: 0xff5a2a, eyeK: 4, spikes: true }),
  { x: 0, z: 14, yaw: Math.PI, hp: 100, r: .38, kind: 'player', extra: { state: 'move', stam: 100, stamDelay: 0, flasks: 3, combo: 0, queued: false, inv: false, blocking: false, atk: null, deaths: 0, kills: 0, check: V(0, 0, 14), checkYaw: Math.PI, rollDir: V() } });
const OCO = { wind: .62, strike: .18, act: [.03, .14], rec: .8, dmg: 18, range: 1.95, arc: 1.7, lunge: 2.4, a: POSE.eWind, b: POSE.eStrike };
function makeOco(x, z, yaw) {
  return makeEnt(buildRig({ armor: MAT.rust, armorDS: rustDS, dark: MAT.steelDark, trim: null, cloak: MAT.cloakDark, cloakLen: 1.05, cloakW: .45, helm: 'hollow', weapon: 'sword', detail: 0, eye: 0xff6a1a, eyeK: 3.2 }),
    { x, z, yaw, hp: 60, r: .4, kind: 'oco', extra: { aggro: 8.5, leash: 15, walk: 1.5, run: 2.7, atks: [OCO] } });
}
const enemies = [makeOco(-6.9, 5.6, 2.2), makeOco(9.2, -.2, -1.2), makeOco(12, -3.2, -.4), makeOco(-8, -2.8, 2.4), makeOco(-11.2, -3.4, 1.4), makeOco(6.8, 5.2, 3.6)];
const B_SWEEP = { wind: .9, strike: .22, act: [.04, .18], rec: .85, dmg: 28, range: 3.4, arc: 2.8, lunge: 1.6, a: POSE.bSweepA, b: POSE.bSweepB };
const B_SLAM = { wind: 1.1, strike: .16, act: [.08, .15], rec: 1.15, dmg: 42, range: 3.6, arc: 1.2, lunge: 2.2, a: POSE.bSlamA, b: POSE.bSlamB, shock: true };
const boss = makeEnt(buildRig({ armor: MAT.steelDark, armorDS: darkDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloakDark, cloakLen: 1.25, helm: 'hollow', horns: true, crown: true, weapon: 'axe', scale: 1.55, detail: 1, eye: 0xff2a10, eyeK: 5, spikes: true, pauldron: 1.25 }),
  { x: 0, z: -10.5, yaw: 0, hp: 480, r: .75, kind: 'boss', extra: { aggro: 40, leash: 99, walk: 1.6, run: 2.15, atks: [B_SWEEP, B_SLAM], poise: 100, poiseMax: 100, active: false } });
boss.J.root.visible = false;
const all = () => [pl, ...enemies, ...(boss.active ? [boss] : [])];
sanitizeNormals(scene);

// ---------- luzes e pós ----------
{
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial(true)));
  const warm = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a2a).multiplyScalar(1.2), side: THREE.DoubleSide })); warm.position.set(0, 2, 22); envScene.add(warm);
  const cool = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8aa0d0).multiplyScalar(.6), side: THREE.DoubleSide })); cool.position.set(0, 30, -10); cool.rotation.x = Math.PI / 2; envScene.add(cool);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene, .04).texture; scene.environmentIntensity = .7; pm.dispose();
}
const hemi = new THREE.HemisphereLight(0x3d4860, 0x1a1410, .85); scene.add(hemi);
// a luz do cristal da vidente sai (limite de luzes); entra uma brasa suave que acompanha a jogadora
{ const rm = []; NPC.forEach(n => n.ch.group.traverse(o => { if (o.isPointLight && o.color.b > o.color.r) rm.push(o); })); rm.forEach(o => o.parent.remove(o)); }
const plLight = new THREE.PointLight(0xffb070, 2.2, 9, 1.6); scene.add(plLight);
const moonL = new THREE.DirectionalLight(0xa9bce6, 3.0);
moonL.castShadow = true; moonL.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
Object.assign(moonL.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 5, far: 90 });
moonL.shadow.bias = -.0008; moonL.shadow.normalBias = .05; scene.add(moonL, moonL.target);
const fill = new THREE.DirectionalLight(0x6a7a9c, .6); fill.position.set(-4, 3, 10); scene.add(fill);
const composer = new EffectComposer(renderer); composer.setPixelRatio(PR); composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.,0.,0.,1.); gl_FragColor = vec4(min(c.rgb, vec3(40.)), c.a); }` }));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .45, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const FINAL = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 }, uHurt: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uFade, uFlash, uHurt; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c = vUv-.5; float d = dot(c,c); float ca = .006*d;
      vec3 col = vec3(texture2D(tDiffuse, vUv + c*ca*2.).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - c*ca*2.).b);
      float l = dot(col, vec3(.299,.587,.114));
      col = mix(col*vec3(.9,1.,1.1), col*vec3(1.08,1.,.9), smoothstep(.15,.75,l));
      col = (col-.5)*1.06+.5; col = max(col, 0.);
      col *= 1. - d*1.2;
      col = mix(col, vec3(l*.9,l*.15,l*.12) + vec3(.25,0.,0.)*d*2., uHurt*smoothstep(.05,.5,d)*.85);
      col += (hash(vUv*uRes + fract(uTime*7.)*91.) - .5) * .045;
      col += uFlash*vec3(.5,.58,.75)*.12;
      gl_FragColor = vec4(col*uFade, 1.);
    }`
});
composer.addPass(FINAL);

// ---------- faíscas e onda de choque ----------
const SP = { n: 220, i: 0 };
SP.pos = new Float32Array(SP.n * 3); SP.vel = new Float32Array(SP.n * 3); SP.life = new Float32Array(SP.n); SP.col = new Float32Array(SP.n);
const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(SP.pos, 3)); spG.setAttribute('aLife', new THREE.BufferAttribute(SP.life, 1)); spG.setAttribute('aCol', new THREE.BufferAttribute(SP.col, 1));
const spM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSize: { value: 55 } },
  vertexShader: `attribute float aLife; attribute float aCol; uniform float uSize; varying float vL; varying float vC; void main(){ vL = aLife; vC = aCol; vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = aLife > 0. ? uSize*(.3+aLife)/-mv.z : 0.; }`,
  fragmentShader: `varying float vL; varying float vC; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); vec3 c = mix(vec3(1.,.55,.15), vec3(.75,.85,1.), vC); gl_FragColor = vec4(c*a*vL*4., 1.); }` });
const spP = new THREE.Points(spG, spM); spP.frustumCulled = false; scene.add(spP);
function sparks(p, n = 14, sp = 4, cool = 0, up = 1.5) {
  for (let k = 0; k < n; k++) {
    const i = SP.i = (SP.i + 1) % SP.n;
    SP.pos[i * 3] = p.x; SP.pos[i * 3 + 1] = p.y; SP.pos[i * 3 + 2] = p.z;
    SP.vel[i * 3] = R(-1, 1) * sp; SP.vel[i * 3 + 1] = R(0, 1) * sp * up; SP.vel[i * 3 + 2] = R(-1, 1) * sp; SP.life[i] = R(.5, 1); SP.col[i] = cool;
  }
}
function updSparks(dt) {
  for (let i = 0; i < SP.n; i++) {
    if (SP.life[i] <= 0) continue;
    SP.life[i] -= dt * 1.6; SP.vel[i * 3 + 1] -= 9 * dt * (SP.col[i] > .5 ? .2 : 1);
    SP.pos[i * 3] += SP.vel[i * 3] * dt; SP.pos[i * 3 + 1] += SP.vel[i * 3 + 1] * dt; SP.pos[i * 3 + 2] += SP.vel[i * 3 + 2] * dt;
  }
  spG.attributes.position.needsUpdate = true; spG.attributes.aLife.needsUpdate = true; spG.attributes.aCol.needsUpdate = true;
}
const shockM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .45, .15).multiplyScalar(3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const shock = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 48), shockM); shock.rotation.x = -Math.PI / 2; shock.visible = false; scene.add(shock); let shockT = 9;

// ---------- som (Web Audio, procedural) ----------
let AC = null, master = null, sfxBus = null, musicBus = null, soundOn = true, noiseBuf = null, drumT = 0;
function initAudio() {
  if (AC) return; try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination);
    sfxBus = AC.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master); musicBus = AC.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bb = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate), b = bb.getChannelData(0); let last = 0; for (let i = 0; i < b.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    const src = AC.createBufferSource(); src.buffer = bb; src.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480;
    const lfo = AC.createOscillator(); lfo.frequency.value = .06; const lg = AC.createGain(); lg.gain.value = 300; lfo.connect(lg).connect(lp.frequency);
    const wg = AC.createGain(); wg.gain.value = .35; src.connect(lp).connect(wg).connect(master); src.start(); lfo.start();
    [55, 55.35, 82.4].forEach((f, i) => { const o = AC.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 150 + i * 40; const gg = AC.createGain(); gg.gain.value = .03; o.connect(fl).connect(gg).connect(master); o.start(); });
  } catch (e) { AC = null; }
}
function tone(f, dur, { type = 'sine', g = .3, f2 = 0, at = .005, bus = sfxBus, delay = 0 } = {}) {
  if (!AC || !soundOn) return; const t = AC.currentTime + delay, o = AC.createOscillator(), gn = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + at); gn.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(gn).connect(bus); o.start(t); o.stop(t + dur + .05);
}
function noise(dur, { f = 1000, f2 = 0, q = 1, type = 'bandpass', g = .3, at = .004, delay = 0, bus = sfxBus } = {}) {
  if (!AC || !soundOn) return; const t = AC.currentTime + delay, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), gn = AC.createGain();
  s.buffer = noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
  gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + at); gn.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(fl).connect(gn).connect(bus); s.start(t, Math.random()); s.stop(t + dur + .05);
}
const SFX = {
  swing: (h) => noise(h ? .32 : .2, { f: 500, f2: 2600, q: 1.2, g: h ? .45 : .32, at: .04 }),
  hit: () => { tone(95, .18, { f2: 45, g: .7 }); noise(.1, { f: 900, type: 'lowpass', g: .5 }); [1250, 1870, 2630].forEach((f, i) => tone(f * R(.97, 1.03), .28, { g: .06 / (i + 1) })); },
  block: () => { [1650, 2420, 3100].forEach((f, i) => tone(f * R(.98, 1.02), .35, { g: .09 / (i + 1) })); noise(.08, { f: 3000, type: 'highpass', g: .3 }); },
  hurt: () => { tone(120, .25, { f2: 60, g: .5 }); noise(.15, { f: 600, type: 'lowpass', g: .4 }); },
  step: () => noise(.07, { f: 260, type: 'lowpass', g: .12 }),
  roll: () => { noise(.35, { f: 420, q: .7, g: .22 }); noise(.1, { f: 200, type: 'lowpass', g: .18, delay: .3 }); },
  ignite: () => { noise(1.1, { f: 180, f2: 3200, type: 'lowpass', g: .5, at: .3 }); for (let i = 0; i < 7; i++) noise(.04, { f: 2500, type: 'highpass', g: .12, delay: .3 + i * .11 }); tone(220, 1.6, { g: .08, at: .4 }); tone(330, 1.6, { g: .05, at: .5 }); },
  heal: () => { tone(523, .9, { g: .1, at: .2 }); tone(784, 1.1, { g: .07, at: .3 }); noise(.6, { f: 4000, type: 'highpass', g: .05, at: .2 }); },
  death: () => { tone(110, 2.2, { f2: 38, g: .4, at: .05 }); noise(1.5, { f: 300, f2: 80, type: 'lowpass', g: .3 }); },
  oDie: () => { noise(.9, { f: 1200, f2: 150, type: 'lowpass', g: .35 }); tone(70, .5, { f2: 40, g: .35 }); },
  roar: () => { tone(68, 1.6, { type: 'sawtooth', f2: 52, g: .22, at: .2 }); tone(71, 1.6, { type: 'sawtooth', f2: 50, g: .2, at: .25 }); noise(1.4, { f: 400, f2: 900, q: .8, g: .25, at: .3 }); },
  slam: () => { tone(58, 1.8, { f2: 30, g: .9, at: .01 }); noise(1.2, { f: 240, type: 'lowpass', g: .7 }); },
  win: () => { [220, 277.2, 329.6, 440].forEach((f, i) => tone(f, 4, { g: .07, at: 1.2, delay: i * .15, bus: master })); },
  tick: () => tone(880, .08, { g: .05 }),
};
function drum(dt) {
  if (!AC || !soundOn || !boss.active || boss.dead) return;
  drumT -= dt; if (drumT <= 0) { drumT = boss.hp < boss.maxHp / 2 ? .62 : .85; tone(52, .5, { f2: 38, g: .5, bus: musicBus }); noise(.15, { f: 180, type: 'lowpass', g: .25, bus: musicBus }); }
}

// ---------- entrada ----------
const IN = { mx: 0, mz: 0, run: false, block: false, camX: 0, camY: 0, padRun: false };
const buf = { atk: -9, hvy: -9, dge: -9, heal: -9, use: -9, lock: -9 };
let now = 0;
const press = k => { buf[k] = now; };
const take = k => { if (now - buf[k] < .3) { buf[k] = -9; return true; } return false; };
const keys = new Set();
let camYaw = Math.PI, camPitch = .3, camDist = 4.6, locked = false;
const KEYMAP = { Space: 'dge', KeyF: 'hvy', KeyK: 'hvy', KeyJ: 'atk', KeyR: 'heal', KeyE: 'use', KeyQ: 'lock', Tab: 'lock' };
addEventListener('keydown', e => {
  if (game !== 'play') { if (e.code === 'Escape' && game === 'pause') resume(); return; }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code); if (!e.repeat && KEYMAP[e.code]) press(KEYMAP[e.code]);
  if (e.code === 'Escape' || e.code === 'KeyP') pause();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const isTouch = document.documentElement.classList.contains('touch');
let noLock = false, wasLocked = false;
document.addEventListener('pointerlockerror', () => { noLock = true; });
canvas.addEventListener('mousedown', e => {
  if (game !== 'play' || isTouch) return;
  if (!locked && !noLock) { lockPointer(); return; }
  if (e.button === 0) press('atk'); if (e.button === 2) IN.block = true; if (e.button === 1) { press('lock'); e.preventDefault(); }
});
addEventListener('mouseup', e => { if (e.button === 2) IN.block = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if ((locked || noLock) && game === 'play' && e.pointerType !== 'touch') { camYaw -= e.movementX * .0024; camPitch = Math.min(.95, Math.max(-.15, camPitch + e.movementY * .002)); } });
addEventListener('wheel', e => { if (game === 'play') camDist = Math.min(6.5, Math.max(3, camDist + Math.sign(e.deltaY) * .3)); }, { passive: true });
function lockPointer() { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (locked) wasLocked = true; else if (wasLocked && game === 'play' && !isTouch) pause(); });
// toque
const TS = { stick: null, sx: 0, sy: 0, cam: null, lx: 0, ly: 0 };
const knob = $('#knob');
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' || game !== 'play') return;
  if (e.clientX < innerWidth * .45 && TS.stick === null) { TS.stick = e.pointerId; const r = $('#stick').getBoundingClientRect(); TS.sx = r.left + r.width / 2; TS.sy = r.top + r.height / 2; moveStick(e); }
  else if (TS.cam === null) { TS.cam = e.pointerId; TS.lx = e.clientX; TS.ly = e.clientY; }
});
function moveStick(e) { let dx = e.clientX - TS.sx, dy = e.clientY - TS.sy; const L = Math.hypot(dx, dy), m = 55; if (L > m) { dx *= m / L; dy *= m / L; } knob.style.transform = `translate(${dx}px,${dy}px)`; IN.tx = dx / m; IN.tz = -dy / m; }
addEventListener('pointermove', e => {
  if (e.pointerId === TS.stick) moveStick(e);
  else if (e.pointerId === TS.cam) { camYaw -= (e.clientX - TS.lx) * .006; camPitch = Math.min(.95, Math.max(-.15, camPitch + (e.clientY - TS.ly) * .004)); TS.lx = e.clientX; TS.ly = e.clientY; }
});
const endTouch = e => { if (e.pointerId === TS.stick) { TS.stick = null; IN.tx = IN.tz = 0; knob.style.transform = ''; } if (e.pointerId === TS.cam) TS.cam = null; };
addEventListener('pointerup', endTouch); addEventListener('pointercancel', endTouch);
[['#t-atk', 'atk'], ['#t-hvy', 'hvy'], ['#t-dge', 'dge'], ['#t-heal', 'heal'], ['#t-use', 'use'], ['#t-lock', 'lock']].forEach(([id, k]) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); press(k); }));
$('#t-blk').addEventListener('pointerdown', e => { e.preventDefault(); IN.tblock = true; $('#t-blk').classList.add('down'); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => $('#t-blk').addEventListener(ev, () => { IN.tblock = false; $('#t-blk').classList.remove('down'); }));
// controle
const padPrev = [];
function readPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
  IN.pmx = IN.pmz = 0; IN.pblock = false; if (!gp) return;
  const dz = v => Math.abs(v) < .18 ? 0 : v;
  IN.pmx = dz(gp.axes[0]); IN.pmz = -dz(gp.axes[1]);
  camYaw -= dz(gp.axes[2] || 0) * .045; camPitch = Math.min(.95, Math.max(-.15, camPitch + dz(gp.axes[3] || 0) * .03));
  const bt = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > .5);
  const edge = (i, k) => { const b = bt(i); if (b && !padPrev[i]) press(k); padPrev[i] = b; };
  edge(5, 'atk'); edge(7, 'hvy'); edge(1, 'dge'); edge(2, 'heal'); edge(0, 'use'); edge(11, 'lock'); edge(3, 'use');
  const st = bt(9); if (st && !padPrev[9]) pause(); padPrev[9] = st;
  IN.pblock = bt(4);
}
function gatherInput() {
  readPad();
  let mx = 0, mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
  if (keys.has('KeyD')) mx += 1; if (keys.has('KeyA')) mx -= 1;
  if (keys.has('ArrowLeft')) camYaw += .035; if (keys.has('ArrowRight')) camYaw -= .035;
  mx += (IN.tx || 0) + (IN.pmx || 0); mz += (IN.tz || 0) + (IN.pmz || 0);
  const L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; }
  IN.mx = mx; IN.mz = mz;
  IN.run = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(IN.pmx || 0, IN.pmz || 0) > .93 || Math.hypot(IN.tx || 0, IN.tz || 0) > .97;
  IN.blk = IN.block || keys.has('KeyL') || IN.tblock || IN.pblock;
}

// ---------- física simples ----------
function collide(e) {
  const p = e.pos;
  for (const c of COLLIDERS) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = e.r + c.r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
  for (const o of all()) { if (o === e || o.dead || o.gone) continue; const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = Math.hypot(dx, dz), m = e.r + o.r; if (d < m && d > 1e-4) { const k = (m - d) * (e.kind === 'boss' ? .1 : .5); p.x += dx / d * k; p.z += dz / d * k; } }
  const cz = p.z + 1, d = Math.hypot(p.x, cz), R0 = 22.5; if (d > R0) { p.x *= R0 / d; p.z = cz * R0 / d - 1; }
  if (p.z < -12.5) p.z = -12.5;
}
function moveEnt(e, dx, dz) { e.pos.x += dx; e.pos.z += dz; collide(e); }
const facing = (a, b) => Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
const dist = (a, b) => Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
function inArc(att, tgt, range, arc) { const d = dist(att, tgt); if (d > range + tgt.r) return false; return Math.abs(angDiff(att.yaw, facing(att, tgt))) < arc / 2 || d < tgt.r + .35; }

// ---------- feedback ----------
let timeScale = 1, hitStop = 0, shakeK = 0, hurtK = 0, flashK = 0, slowT = 0;
const hitstop = s => { hitStop = Math.max(hitStop, s); };
const shake = k => { shakeK = Math.max(shakeK, reduceMotion ? k * .3 : k); };
function showBanner(t, s, red = false, dur = 2.6) { const b = $('#banner'); b.querySelector('.t').textContent = t; b.querySelector('.t').classList.toggle('red', red); b.querySelector('.s').textContent = s || ''; b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), dur * 1000); }
function talk(name, line) { const el = $('#talk'); el.replaceChildren(); const b = document.createElement('b'); b.textContent = name + ': '; el.append(b, document.createTextNode(line)); el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 5200); }

// ---------- jogadora ----------
const ATK = {
  s1: { dur: .62, a: POSE.slash1a, b: POSE.slash1b, t1: .17, t2: .31, hit: [.19, .3], dmg: 22, cost: 14, lunge: [.12, .3, 3.0], range: 2.35, arc: 2.4 },
  s2: { dur: .7, a: POSE.slash2a, b: POSE.slash2b, t1: .22, t2: .35, hit: [.24, .34], dmg: 26, cost: 16, lunge: [.18, .34, 2.8], range: 2.45, arc: 1.5 },
  hv: { dur: 1.05, a: POSE.heavyA, b: POSE.heavyB, t1: .5, t2: .63, hit: [.52, .62], dmg: 48, cost: 30, lunge: [.45, .62, 4.0], range: 2.7, arc: 1.6, heavy: true },
};
const setP = (s, extra) => { pl.state = s; pl.st = 0; Object.assign(pl, extra || {}); };
let lockT = null;
function softTarget(range = 4.4) {
  let best = null, bd = 1e9;
  for (const e of enemiesAlive()) { const d = dist(pl, e); if (d > range) continue; const a = Math.abs(angDiff(pl.yaw, facing(pl, e))); const score = d + a * 1.5; if (score < bd) { bd = score; best = e; } }
  return best;
}
const enemiesAlive = () => [...enemies, ...(boss.active ? [boss] : [])].filter(e => !e.dead && !e.gone);
function moveDir() {
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
  return V(fx * IN.mz - fz * IN.mx, 0, fz * IN.mz + fx * IN.mx);
}
function startAttack(kind) {
  const A = ATK[kind]; if (pl.stam <= 0) return false;
  pl.stam -= A.cost; pl.stamDelay = .7; setP('attack', { atk: A, queued: false }); pl.hitSet.clear();
  const tg = lockT || softTarget(); if (tg) pl.yaw = facing(pl, tg);
  else { const d = moveDir(); if (d.length() > .2) pl.yaw = Math.atan2(d.x, d.z); }
  setTimeout(() => SFX.swing(A.heavy), A.t1 * 1000 * .9); return true;
}
let lastStepPhase = 0;
function updatePlayer(dt) {
  const p = pl; p.st += dt;
  if (p.stamDelay > 0) p.stamDelay -= dt; else p.stam = Math.min(100, p.stam + dt * (p.blocking ? 14 : 36));
  const dir = moveDir(), mag = Math.min(1, dir.length()); if (mag > .01) dir.divideScalar(Math.max(mag, 1e-3));
  let pose = POSE.guard, speed = 0, lean = 0;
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
      if (take('heal')) { if (p.flasks > 0 && p.hp < p.maxHp) { setP('heal'); } else SFX.tick(); break; }
      if (take('use')) { const b = nearBrazier(); if (b) { setP('kindle', { kb: b }); p.yaw = Math.atan2(b.x - p.pos.x, b.z - p.pos.z); break; } }
      if (p.st > .5) p.combo = 0;
      p.blocking = IN.blk && p.stam > 0;
      const running = IN.run && mag > .5 && p.stam > 1 && !p.blocking;
      speed = mag * (p.blocking ? 1.25 : running ? 5.4 : 2.7);
      if (running) { p.stam -= dt * 9; p.stamDelay = .25; }
      if (lockT && !running) p.yaw = turnTo(p.yaw, facing(p, lockT), dt * 10);
      else if (mag > .1) p.yaw = turnTo(p.yaw, Math.atan2(dir.x, dir.z), dt * 11);
      moveEnt(p, dir.x * speed * dt, dir.z * speed * dt);
      pose = p.blocking ? POSE.block : (running ? POSE.run : POSE.guard);
      p.spd = speed;
      break;
    }
    case 'roll': {
      const T = .62, k = p.st / T, v = (p.backstep ? 5 : 7.2) * Math.pow(Math.max(0, 1 - k), .6);
      p.inv = p.st > .04 && p.st < .42;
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
      if (t >= A.hit[0] && t <= A.hit[1]) for (const e of enemiesAlive()) if (!p.hitSet.has(e) && inArc(p, e, A.range, A.arc)) { p.hitSet.add(e); hurtEnemy(e, A.dmg, !!A.heavy); }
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
      const b = p.kb; pose = mixPose(POSE.guard, POSE.kindle, Math.min(1, p.st / .5), p.pose);
      if (!p.kindled && p.st > .9) { p.kindled = true; kindle(b); }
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
  // locomoção
  const sn = p.state === 'move' ? p.spd / 2.7 : 0, L = locoFor(p, dt, sn);
  if (p.state === 'move' && sn > .1) { const ph = Math.floor(p.phase / Math.PI); if (ph !== lastStepPhase) { lastStepPhase = ph; SFX.step(); } }
  p.pos.y = lerp(p.pos.y, groundY(p.pos.x, p.pos.z), Math.min(1, dt * 14));
  applyPose(p.J, pose, L, now);
  p.J.root.position.copy(p.pos); p.J.root.rotation.y = p.yaw;
}
function locoFor(e, dt, sn) {
  if (sn > .02) e.phase += dt * (3.2 + sn * 3.6);
  const a = Math.min(1, sn), s = Math.sin(e.phase), idle = (1 - a) * Math.sin(now * 1.6 + e.home.x) * .008;
  return { thL: -s * .62 * a, thR: s * .62 * a, knL: .08 + Math.max(0, Math.sin(e.phase + 1.7)) * 1.0 * a, knR: .08 + Math.max(0, Math.sin(e.phase + 1.7 + Math.PI)) * 1.0 * a, bob: Math.abs(Math.cos(e.phase)) * .04 * a + idle, lean: .05 * a + (sn > 1.3 ? .1 : 0), sway: s * .03 * a };
}
function hurtPlayer(dmg, from, heavy) {
  const p = pl; if (p.dead || p.inv || game !== 'play') return;
  const blocked = p.state === 'move' && p.blocking && Math.abs(angDiff(p.yaw, facing(p, from))) < 1.4;
  const kb = V(p.pos.x - from.pos.x, 0, p.pos.z - from.pos.z).normalize();
  if (blocked) {
    p.stam -= dmg * 1.35; p.stamDelay = .9; SFX.block(); sparks(V(p.pos.x + kb.x * -.4, p.pos.y + 1.25, p.pos.z + kb.z * -.4), 16, 3.5, .8); hitstop(.05); shake(.15);
    if (p.stam < 0) { p.stam = 0; p.hp -= dmg * .45; setP('hurt', { hurtT: .75, kb: kb.multiplyScalar(3) }); showBanner('Guarda quebrada', '', true, 1.2); }
    else { p.hp -= dmg * .1; moveEnt(p, kb.x * .25, kb.z * .25); }
  } else {
    p.hp -= dmg; setP('hurt', { hurtT: heavy ? .6 : .4, kb: kb.multiplyScalar(heavy ? 5 : 3) }); hurtK = 1; shake(heavy ? .45 : .28); hitstop(.06); SFX.hurt();
    sparks(V(p.pos.x, p.pos.y + 1.2, p.pos.z), 10, 2.5);
  }
  if (p.hp <= 0) killPlayer();
}
let deadT = 0;
function killPlayer() {
  pl.dead = true; pl.hp = 0; pl.state = 'dead'; pl.deaths++; deadT = 0; lockT = null; SFX.death();
  showBanner('Você caiu', 'A névoa avança', true, 3);
}
function respawn() {
  const p = pl; p.dead = false; p.hp = p.maxHp; p.stam = 100; p.flasks = 3; p.pos.copy(p.check); p.pos.y = groundY(p.pos.x, p.pos.z); p.yaw = p.checkYaw; camYaw = p.checkYaw;
  p.J.body.rotation.x = 0; setP('move');
  for (const e of enemies) if (!e.dead) resetEnemy(e);
  if (boss.active && !boss.dead) { resetEnemy(boss); boss.pos.set(0, .4, -2.5); boss.state = 'chase'; }
  fadeT = 0;
}
function resetEnemy(e) { e.pos.copy(e.home); e.pos.y = groundY(e.pos.x, e.pos.z); e.yaw = e.homeYaw; e.hp = e.maxHp; e.state = 'idle'; e.st = 0; e.J.body.rotation.x = 0; e.poise = e.poiseMax; }

// ---------- inimigos ----------
const setE = (e, s, extra) => { e.state = s; e.st = 0; Object.assign(e, extra || {}); };
function hurtEnemy(e, dmg, heavy) {
  e.hp -= dmg; e.flash = .18; SFX.hit(); hitstop(heavy ? .1 : .06); shake(heavy ? .32 : .16);
  const hp = V(e.pos.x, e.pos.y + 1.1 * e.J.scale, e.pos.z); sparks(hp, heavy ? 26 : 16, heavy ? 5 : 3.6);
  if (e.hp <= 0) { killEnemy(e); return; }
  if (e.kind === 'boss') { e.poise -= heavy ? 55 : 20; if (e.poise <= 0) { e.poise = e.poiseMax; setE(e, 'stagger', { stagT: 1.4 }); showBanner('Postura quebrada', '', false, 1.1); } }
  else if (e.state !== 'strike' || heavy) setE(e, 'stagger', { stagT: heavy ? .85 : .45, kb: V(e.pos.x - pl.pos.x, 0, e.pos.z - pl.pos.z).normalize().multiplyScalar(heavy ? 4 : 2.2) });
  if (e.state === 'idle' || e.state === 'return') setE(e, 'chase');
}
function killEnemy(e) {
  e.dead = true; e.hp = 0; e.deadT = 0; e.state = 'dead'; if (lockT === e) lockT = null; SFX.oDie();
  if (e.kind === 'boss') victory(); else { pl.kills++; }
}
function updateEnemy(e, dt) {
  if (e.gone) return; e.st += dt; e.cd -= dt;
  const scale = e.J.scale, enr = e.kind === 'boss' && e.hp < e.maxHp / 2 ? 1.25 : 1;
  let pose = e.kind === 'boss' ? POSE.bIdle : POSE.eIdle, sn = 0;
  if (e.dead) {
    e.deadT += dt; pose = POSE.dead; e.J.body.rotation.x = Math.min(1.4, e.J.body.rotation.x + dt * 1.5);
    if (e.deadT > 1.4) { e.J.root.position.y -= dt * .4; if (Math.random() < dt * 30) sparks(V(e.pos.x + R(-.4, .4), e.J.root.position.y + .5, e.pos.z + R(-.4, .4)), 2, .6, 0, 2); }
    if (e.deadT > (e.kind === 'boss' ? 6 : 3.6)) { e.gone = true; e.J.root.visible = false; }
    applyPose(e.J, pose, locoFor(e, dt, 0), now); return;
  }
  const d = dist(e, pl), toP = facing(e, pl), alive = !pl.dead && game === 'play';
  switch (e.state) {
    case 'idle': if (alive && d < e.aggro) { setE(e, 'chase'); if (e.kind === 'oco') sparks(V(e.pos.x, e.pos.y + 1.7, e.pos.z), 4, .6, 0, .5); } break;
    case 'enter': {
      const tgt = V(0, 0, -2.5), dx = tgt.x - e.pos.x, dz = tgt.z - e.pos.z, dd = Math.hypot(dx, dz);
      e.yaw = turnTo(e.yaw, Math.atan2(dx, dz), dt * 4);
      if (dd > .3) { moveEnt(e, dx / dd * e.walk * dt, dz / dd * e.walk * dt); sn = .7; } else { setE(e, 'roar'); SFX.roar(); shake(.4); }
      break;
    }
    case 'roar': e.yaw = turnTo(e.yaw, toP, dt * 3); pose = mixPose(POSE.bIdle, POSE.bSlamA, Math.sin(Math.min(1, e.st / 1.6) * Math.PI) * .6, e.pose); if (e.st > 1.8) setE(e, 'chase'); break;
    case 'chase': {
      if (!alive || dist({ pos: e.home }, e) > e.leash) { setE(e, 'return'); break; }
      e.yaw = turnTo(e.yaw, toP, dt * 5 * enr);
      const A = e.atks[e.kind === 'boss' ? (d > 3 || Math.random() < .5 ? 1 : 0) : 0];
      if (d > A.range * .85) { const v = (d > 5 ? e.run : e.walk) * enr; moveEnt(e, Math.sin(e.yaw) * v * dt, Math.cos(e.yaw) * v * dt); sn = v / 2.7; }
      else if (e.cd <= 0 && Math.abs(angDiff(e.yaw, toP)) < .5) { setE(e, 'windup', { atk: A, hitDone: false, combo: e.kind === 'boss' && enr > 1 && A === B_SWEEP }); }
      else { const side = Math.sin(now * .7 + e.home.x) > 0 ? 1 : -1; moveEnt(e, Math.cos(e.yaw) * side * .9 * dt, -Math.sin(e.yaw) * side * .9 * dt); sn = .35; }
      break;
    }
    case 'windup': {
      const A = e.atk; e.yaw = turnTo(e.yaw, toP, dt * (e.kind === 'boss' ? 2.2 : 3.5));
      pose = mixPose(e.kind === 'boss' ? POSE.bIdle : POSE.eIdle, A.a, easeIO(Math.min(1, e.st / (A.wind / enr))), e.pose);
      e.glow = Math.min(1, e.st / (A.wind / enr));
      if (e.st > A.wind / enr) { setE(e, 'strike'); SFX.swing(e.kind === 'boss'); }
      break;
    }
    case 'strike': {
      const A = e.atk; pose = mixPose(A.a, A.b, Math.min(1, e.st / A.strike) ** .7, e.pose);
      moveEnt(e, Math.sin(e.yaw) * A.lunge * dt, Math.cos(e.yaw) * A.lunge * dt);
      if (!e.hitDone && e.st > A.act[0] && e.st < A.act[1] && inArc(e, pl, A.range * (e.kind === 'boss' ? 1 : 1), A.arc)) { e.hitDone = true; hurtPlayer(A.dmg, e, e.kind === 'boss'); }
      if (A.shock && e.st > A.act[0] && !e.shocked) {
        e.shocked = true; const ip = V(e.pos.x + Math.sin(e.yaw) * 2.4, groundY(e.pos.x, e.pos.z) + .05, e.pos.z + Math.cos(e.yaw) * 2.4);
        shock.position.copy(ip); shock.visible = true; shockT = 0; SFX.slam(); shake(.6); sparks(V(ip.x, ip.y + .1, ip.z), 30, 4.5, 0, .8);
        if (!pl.inv && Math.hypot(pl.pos.x - ip.x, pl.pos.z - ip.z) < 2.6 && !e.hitDone) { e.hitDone = true; hurtPlayer(16, { pos: ip }, true); }
      }
      if (e.st > A.strike) setE(e, 'recover', { shocked: false });
      break;
    }
    case 'recover': {
      const A = e.atk; pose = mixPose(A.b, e.kind === 'boss' ? POSE.bIdle : POSE.eIdle, easeIO(Math.min(1, e.st / A.rec)), e.pose); e.glow = 0;
      if (e.combo && e.st > .3) { setE(e, 'windup', { atk: B_SLAM, hitDone: false, combo: false }); break; }
      if (e.st > A.rec / enr) { setE(e, 'chase'); e.cd = R(.3, 1.1) / enr; }
      break;
    }
    case 'stagger': {
      pose = mixPose(POSE.hurt, e.kind === 'boss' ? POSE.bIdle : POSE.eIdle, Math.min(1, e.st / e.stagT), e.pose); e.glow = 0;
      if (e.kb) { moveEnt(e, e.kb.x * dt, e.kb.z * dt); e.kb.multiplyScalar(Math.exp(-dt * 6)); }
      if (e.st > e.stagT) { setE(e, 'chase'); e.cd = R(0, .5); }
      break;
    }
    case 'return': {
      const dx = e.home.x - e.pos.x, dz = e.home.z - e.pos.z, dd = Math.hypot(dx, dz);
      if (alive && d < e.aggro * .7) { setE(e, 'chase'); break; }
      if (dd > .4) { e.yaw = turnTo(e.yaw, Math.atan2(dx, dz), dt * 5); moveEnt(e, dx / dd * e.walk * dt, dz / dd * e.walk * dt); sn = .55; }
      else { e.yaw = turnTo(e.yaw, e.homeYaw, dt * 3); e.hp = Math.min(e.maxHp, e.hp + dt * 30); if (e.hp >= e.maxHp) setE(e, 'idle'); }
      break;
    }
  }
  e.pos.y = lerp(e.pos.y, groundY(e.pos.x, e.pos.z), Math.min(1, dt * 12));
  const L = locoFor(e, dt, sn);
  applyPose(e.J, pose, L, now);
  e.J.root.position.copy(e.pos); e.J.root.rotation.y = e.yaw;
  e.flash = Math.max(0, e.flash - dt);
  const g = (e.glow || 0) * (e.state === 'windup' ? 1 : 0);
  e.J.eyeMat.color.copy(e.J.eyeBase).multiplyScalar((e.kind === 'boss' ? 5 : 3.2) * (1 + g * 2.5 + e.flash * 6) * enr);
}

// ---------- braseiros, névoa e diálogos ----------
const objBraziers = world.braziers.filter(b => b.tag === 'obj'), altar = world.braziers.filter(b => b.tag === 'altar');
let litCount = 0, fogTarget = .042;
function nearBrazier() { let best = null, bd = 2.1; for (const b of objBraziers) { const d = Math.hypot(b.x - pl.pos.x, b.z - pl.pos.z); if (d < bd) { bd = d; best = b; } } return best; }
function kindle(b) {
  if (!b.lit) {
    b.set(true); litCount++; SFX.ignite(); sparks(V(b.x, groundY(b.x, b.z) + 1.3, b.z), 40, 2.5, 0, 1.6);
    showBanner('Braseiro aceso', litCount < 3 ? `A névoa recua · ${litCount} de 3` : 'O último braseiro arde', false, 2.8);
    if (litCount === 3) setTimeout(awakenArch, 3200);
  } else { showBanner('Você descansa', 'Vida e brasas restauradas', false, 2); SFX.heal(); }
  pl.hp = pl.maxHp; pl.flasks = 3; pl.check.set(b.x + (0 - b.x) * .12, 0, b.z + (2 - b.z) * .12 + .9); pl.checkYaw = pl.yaw;
  updateObjective();
}
function awakenArch() {
  altar.forEach(b => b.set(true)); runePulse = 1.6; SFX.ignite(); shake(.3);
  showBanner('O Arco desperta', 'O Carcereiro vem', true, 3.2); flashKick = 1;
  boss.active = true; boss.J.root.visible = true; boss.pos.set(0, groundY(0, -10.5), -10.5); boss.yaw = 0; setE(boss, 'enter');
  setTimeout(() => $('#boss').classList.add('on'), 1500);
  if (AC) musicBus.gain.setTargetAtTime(.9, AC.currentTime, 1.5);
  updateObjective();
}
function updateObjective() {
  $('#obj').textContent = boss.dead ? 'O Arco está livre' : boss.active ? 'Derrote o Carcereiro do Arco' : `Acenda os braseiros · ${litCount}/3`;
}
let runePulse = 0, flashKick = 0;

// ---------- vitória ----------
let tStart = 0, tEnd = 0;
function victory() {
  tEnd = now; slowT = 2.6; SFX.win(); showBanner('Vigília cumprida', 'O Carcereiro caiu', false, 4);
  $('#boss').classList.remove('on'); if (AC) musicBus.gain.setTargetAtTime(0, AC.currentTime, 1);
  updateObjective();
  setTimeout(showEnd, 5200);
}
function fmt(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
async function showEnd() {
  game = 'end'; if (document.pointerLockElement) document.exitPointerLock();
  const secs = tEnd - tStart; $('#e-time').textContent = fmt(secs); $('#e-deaths').textContent = pl.deaths; $('#e-kills').textContent = pl.kills;
  let best = null; try { best = +localStorage.getItem('ostraven-f1-best') || null; if (!best || secs < best) localStorage.setItem('ostraven-f1-best', String(Math.round(secs))); } catch (e) { }
  const rk = $('#e-rank'); rk.textContent = best && best < secs ? `Seu melhor tempo neste navegador: ${fmt(best)}.` : 'Seu melhor tempo neste navegador.';
  $('#end').hidden = false; $('#hud').classList.remove('on'); document.documentElement.classList.remove('playing');
  try {
    const r = await fetch('../api/fase1', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tempo_seg: Math.round(secs), mortes: pl.deaths }) });
    const j = await r.json(); if (r.ok && j.ok) rk.textContent += ` Entre ${j.total} vigílias concluídas, a sua foi a ${j.posicao}ª mais rápida.`;
  } catch (e) { }
}

// ---------- estado do jogo / telas ----------
let game = 'menu', fadeT = 0, introCam = 0;
function startGame() {
  initAudio(); if (AC) AC.resume();
  $('#start').hidden = true; $('#hud').classList.add('on'); document.documentElement.classList.add('playing'); game = 'play'; tStart = now; introCam = 2.6;
  updateObjective(); if (!isTouch) lockPointer();
  setTimeout(() => talk('Irmão Oderic', 'Dama Ysolt… os braseiros apagaram. Sem eles, a cinza engole o campo.'), 2200);
}
function pause() { if (game !== 'play') return; game = 'pause'; $('#pause').hidden = false; if (AC) AC.suspend(); if (document.pointerLockElement) document.exitPointerLock(); $('#resume').focus(); }
function resume() { if (game !== 'pause') return; $('#pause').hidden = true; game = 'play'; if (AC && soundOn) AC.resume(); if (!isTouch) lockPointer(); }
$('#go').addEventListener('click', startGame);
$('#resume').addEventListener('click', resume);
$('#pause-btn').addEventListener('click', pause);
$('#snd').addEventListener('click', () => { soundOn = !soundOn; $('#snd').textContent = 'Som: ' + (soundOn ? 'ligado' : 'desligado'); if (master) master.gain.value = soundOn ? .8 : 0; });
const restart = () => location.reload();
$('#restart').addEventListener('click', restart); $('#again').addEventListener('click', restart);

// ---------- câmera ----------
const camGoal = V(), camLookV = V(0, 1.5, 10);
function updateCamera(dt, t) {
  const tgt = V(pl.pos.x, pl.pos.y + 1.55, pl.pos.z);
  if (lockT) {
    const want = facing(pl, lockT); camYaw = turnTo(camYaw, want, dt * 5); camPitch = lerp(camPitch, .26, dt * 3);
    tgt.lerp(V(lockT.pos.x, lockT.pos.y + 1.2 * lockT.J.scale, lockT.pos.z), .18);
  }
  const cp = Math.cos(camPitch), fx = Math.sin(camYaw), fz = Math.cos(camYaw);
  camGoal.set(tgt.x - fx * cp * camDist - fz * .45, tgt.y + Math.sin(camPitch) * camDist, tgt.z - fz * cp * camDist + fx * .45);
  camGoal.y = Math.max(camGoal.y, groundY(camGoal.x, camGoal.z) + .35);
  if (introCam > 0) { const k = 1 - introCam / 2.6; camGoal.lerp(V(0, 7, 25), (1 - easeIO(k))); introCam -= dt; }
  camera.position.lerp(camGoal, 1 - Math.exp(-dt * 14));
  camLookV.lerp(V(tgt.x + fx * 2, tgt.y - .1, tgt.z + fz * 2), 1 - Math.exp(-dt * 14));
  if (shakeK > 0) { camera.position.x += R(-1, 1) * shakeK * .12; camera.position.y += R(-1, 1) * shakeK * .1; shakeK = Math.max(0, shakeK - dt * 2.5); }
  camera.lookAt(camLookV);
}
function menuCam(t) {
  const a = t * .05; camera.position.set(Math.sin(a) * 9, 3.2 + Math.sin(t * .2) * .3, 9 + Math.cos(a) * 6); camera.lookAt(0, 1.6, -2);
}

// ---------- HUD ----------
const H = { hp: $('#hp'), hpl: $('#hp-lag'), st: $('#st'), fl: $('#fl'), bhp: $('#bhp'), bhpl: $('#bhp-lag'), prompt: $('#prompt'), lock: $('#lock'), use: $('#t-use') };
let hpLag = 1, bLag = 1;
function updateHUD(dt) {
  const hpk = Math.max(0, pl.hp / pl.maxHp); hpLag = Math.max(hpk, hpLag - dt * .35);
  H.hp.style.transform = `scaleX(${hpk})`; H.hpl.style.transform = `scaleX(${hpLag})`; H.st.style.transform = `scaleX(${Math.max(0, pl.stam / 100)})`; H.fl.textContent = pl.flasks;
  const bk = Math.max(0, boss.hp / boss.maxHp); bLag = Math.max(bk, bLag - dt * .25); H.bhp.style.transform = `scaleX(${bk})`; H.bhpl.style.transform = `scaleX(${bLag})`;
  const b = game === 'play' && !pl.dead && pl.state === 'move' ? nearBrazier() : null;
  const txt = b ? (b.lit ? 'Descansar no braseiro' : 'Acender o braseiro') : '';
  H.prompt.textContent = txt ? (isTouch ? txt : 'E · ' + txt) : ''; H.prompt.classList.toggle('on', !!txt);
  H.use.textContent = b && b.lit ? 'Descansar' : 'Acender'; H.use.classList.toggle('on', !!txt);
  if (lockT && !lockT.dead) {
    const v = V(lockT.pos.x, lockT.pos.y + 1.3 * lockT.J.scale, lockT.pos.z).project(camera);
    H.lock.style.left = ((v.x * .5 + .5) * innerWidth) + 'px'; H.lock.style.top = ((-v.y * .5 + .5) * innerHeight) + 'px'; H.lock.classList.toggle('on', v.z < 1);
  } else H.lock.classList.remove('on');
}

// ---------- loop ----------
const clock = new THREE.Clock(); let frames = 0, acc = 0;
function resize() {
  const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setPixelRatio(PR); renderer.setSize(w, h, false); composer.setPixelRatio(PR); composer.setSize(w, h); bloom.resolution.set(w, h); FINAL.uniforms.uRes.value.set(w * PR, h * PR);
}
addEventListener('resize', resize);
const kingBase = new THREE.Color(0xff1a10), runeBase = new THREE.Color(0xb3121c);
function frame() {
  const rdt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  let dt = rdt;
  if (hitStop > 0) { hitStop -= rdt; dt = rdt * .05; }
  if (slowT > 0) { slowT -= rdt; dt *= .3; }
  if (game === 'pause') dt = 0;
  now += dt;
  WIND.uTime.value = t; SKY_U.uTime.value = t;
  if (game === 'play' || game === 'end') {
    if (game === 'play') {
      gatherInput();
      if (take('lock')) { if (lockT) lockT = null; else { const c = softTarget(14) || enemiesAlive().sort((a, b) => dist(pl, a) - dist(pl, b))[0]; if (c && dist(pl, c) < 16) lockT = c; } }
      if (lockT && (lockT.dead || dist(pl, lockT) > 18)) lockT = null;
    }
    updatePlayer(dt);
    for (const e of enemies) updateEnemy(e, dt);
    if (boss.active) updateEnemy(boss, dt);
    if (pl.dead) { deadT += rdt; if (deadT > 3.6) respawn(); }
    if (window.__dbg && __dbg.cam) { camera.position.copy(__dbg.cam.p); camera.lookAt(__dbg.cam.t); } else updateCamera(rdt, t);
    // diálogos
    for (const n of NPC) { const d = Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z); if (d < 3.4 && !n.shown) { n.shown = true; talk(n.name, n.lines[n.i % n.lines.length]); n.i++; } if (d > 5) n.shown = false; }
  } else menuCam(t);
  // braseiros
  for (const b of world.braziers) { const tk = b.lit ? 1 : 0; if (Math.abs(b.k - tk) > .001) { b.k = lerp(b.k, tk, Math.min(1, rdt * 1.6)); b.apply(); } }
  for (const f of world.fires) f.L.intensity = f.base * (f.b ? f.b.k : 1) * (.82 + .12 * Math.sin(t * 11 + f.seed) + .08 * Math.sin(t * 23.7 + f.seed * 2));
  fogTarget = Math.min(.06, Math.max(.02, .042 - litCount * .007 + pl.deaths * .003 - (boss.dead ? .01 : 0)));
  scene.fog.density = lerp(scene.fog.density, fogTarget, Math.min(1, rdt * .8));
  // efeitos
  updSparks(dt); if (shock.visible) { shockT += dt; const s = .5 + shockT * 9; shock.scale.set(s, s, 1); shockM.opacity = Math.max(0, 1 - shockT * 2.2); if (shockT > .5) shock.visible = false; }
  drum(rdt);
  for (const n of NPC) n.ch.update(t); for (const u of world.update) u(t);
  runePulse *= Math.exp(-rdt * .5); world.rune.color.copy(runeBase).multiplyScalar(.2 + .07 * Math.sin(t * 1.3) + runePulse);
  world.kingEyes.color.copy(kingBase).multiplyScalar(3.5 + Math.sin(t * .8) * .8 + (boss.active && !boss.dead ? 2 : 0));
  flashKick = Math.max(0, flashKick - rdt * 1.5); SKY_U.uFlash.value = flashKick; FINAL.uniforms.uFlash.value = flashKick * .6; moonL.intensity = 3 + flashKick * 8;
  hurtK = Math.max(pl.dead ? .9 : 0, hurtK - rdt * 1.4, pl.hp < 30 && !pl.dead ? .25 + .1 * Math.sin(t * 4) : 0); FINAL.uniforms.uHurt.value = hurtK;
  plLight.position.set(pl.pos.x - Math.sin(pl.yaw) * .6, pl.pos.y + 2.1, pl.pos.z - Math.cos(pl.yaw) * .6 + .0);
  // sol/sombra acompanham a jogadora
  moonL.target.position.set(pl.pos.x, 0, pl.pos.z); moonL.position.copy(MOON_DIR).multiplyScalar(40).add(moonL.target.position);
  // fade
  const fadeGoal = pl.dead && deadT > 2.6 ? 0 : (game === 'menu' ? .55 : 1);
  fadeT = lerp(fadeT, fadeGoal, Math.min(1, rdt * (fadeGoal < fadeT ? 2.5 : 1.2))); FINAL.uniforms.uFade.value = fadeT;
  FINAL.uniforms.uTime.value = t;
  if (game === 'play') updateHUD(rdt);
  composer.render(rdt);
  frames++; acc += rdt; if (acc > 2.5) { const fps = frames / acc; frames = 0; acc = 0; if (fps < 38 && PR > .7) { PR = Math.max(.7, PR - .2); resize(); } }
  requestAnimationFrame(frame);
}
step(4, 'Acendendo a última brasa…'); await tick();
renderer.compile(scene, camera);
if (location.search.includes('dbg')) window.__dbg = { THREE, scene, camera, pl, enemies, boss, IN, press, world, kindle, awakenArch, startGame: () => startGame(), get game() { return game; }, set camYaw(v) { camYaw = v; } };
step(5, 'Pronto.'); window.__ostOK = true;
const ld = $('#loader'); ld.classList.add('done'); setTimeout(() => ld.remove(), 1100);
$('#start').hidden = false; $('#go').focus();
requestAnimationFrame(frame);
