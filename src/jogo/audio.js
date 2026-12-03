// Som procedural (Web Audio): ambiente, efeitos de combate e tambores do chefe.
import { R } from '../motor/util.js';
import { G } from './estado.js';

let AC = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null, drumT = 0;
export let soundOn = true;

export function initAudio() {
  if (AC) { AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination);
    sfxBus = AC.createGain(); sfxBus.connect(master);
    musicBus = AC.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // vento (ruído marrom filtrado) + drone grave
    const bb = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate), b = bb.getChannelData(0); let last = 0;
    for (let i = 0; i < b.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    const src = AC.createBufferSource(); src.buffer = bb; src.loop = true;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480;
    const lfo = AC.createOscillator(); lfo.frequency.value = .06; const lg = AC.createGain(); lg.gain.value = 300; lfo.connect(lg).connect(lp.frequency);
    const wg = AC.createGain(); wg.gain.value = .35; src.connect(lp).connect(wg).connect(master); src.start(); lfo.start();
    [55, 55.35, 82.4].forEach((f, i) => {
      const o = AC.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 150 + i * 40;
      const gg = AC.createGain(); gg.gain.value = .03; o.connect(fl).connect(gg).connect(master); o.start();
    });
  } catch (e) { AC = null; }
}
export const suspendAudio = () => { if (AC) AC.suspend(); };
export const resumeAudio = () => { if (AC && soundOn) AC.resume(); };
export function setSound(on) { soundOn = on; if (master) master.gain.value = on ? .8 : 0; }
export function music(on) { if (AC) musicBus.gain.setTargetAtTime(on ? .9 : 0, AC.currentTime, on ? 1.5 : 1); }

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

export const SFX = {
  swing: h => noise(h ? .32 : .2, { f: 500, f2: 2600, q: 1.2, g: h ? .45 : .32, at: .04 }),
  hit: () => { tone(95, .18, { f2: 45, g: .7 }); noise(.1, { f: 900, type: 'lowpass', g: .5 }); [1250, 1870, 2630].forEach((f, i) => tone(f * R(.97, 1.03), .28, { g: .06 / (i + 1) })); },
  block: () => { [1650, 2420, 3100].forEach((f, i) => tone(f * R(.98, 1.02), .35, { g: .09 / (i + 1) })); noise(.08, { f: 3000, type: 'highpass', g: .3 }); },
  shield: () => { [980, 1470, 2210].forEach((f, i) => tone(f * R(.98, 1.02), .3, { g: .1 / (i + 1) })); tone(140, .15, { f2: 90, g: .3 }); },
  hurt: () => { tone(120, .25, { f2: 60, g: .5 }); noise(.15, { f: 600, type: 'lowpass', g: .4 }); },
  step: () => noise(.07, { f: 260, type: 'lowpass', g: .12 }),
  splash: () => { noise(.22, { f: 1800, f2: 600, q: .8, g: .14 }); noise(.12, { f: 3800, type: 'highpass', g: .05, delay: .05 }); },
  roll: () => { noise(.35, { f: 420, q: .7, g: .22 }); noise(.1, { f: 200, type: 'lowpass', g: .18, delay: .3 }); },
  ignite: () => { noise(1.1, { f: 180, f2: 3200, type: 'lowpass', g: .5, at: .3 }); for (let i = 0; i < 7; i++) noise(.04, { f: 2500, type: 'highpass', g: .12, delay: .3 + i * .11 }); tone(220, 1.6, { g: .08, at: .4 }); tone(330, 1.6, { g: .05, at: .5 }); },
  heal: () => { tone(523, .9, { g: .1, at: .2 }); tone(784, 1.1, { g: .07, at: .3 }); noise(.6, { f: 4000, type: 'highpass', g: .05, at: .2 }); },
  death: () => { tone(110, 2.2, { f2: 38, g: .4, at: .05 }); noise(1.5, { f: 300, f2: 80, type: 'lowpass', g: .3 }); },
  oDie: () => { noise(.9, { f: 1200, f2: 150, type: 'lowpass', g: .35 }); tone(70, .5, { f2: 40, g: .35 }); },
  roar: () => { tone(68, 1.6, { type: 'sawtooth', f2: 52, g: .22, at: .2 }); tone(71, 1.6, { type: 'sawtooth', f2: 50, g: .2, at: .25 }); noise(1.4, { f: 400, f2: 900, q: .8, g: .25, at: .3 }); },
  shriek: () => { tone(900, .9, { type: 'sawtooth', f2: 420, g: .07, at: .05 }); tone(1340, .8, { type: 'triangle', f2: 610, g: .05, at: .08 }); noise(.7, { f: 2600, f2: 900, q: 2, g: .2 }); },
  slam: () => { tone(58, 1.8, { f2: 30, g: .9, at: .01 }); noise(1.2, { f: 240, type: 'lowpass', g: .7 }); },
  cast: () => { noise(.5, { f: 300, f2: 1400, q: 1.5, g: .25, at: .2 }); tone(180, .5, { f2: 360, g: .08, at: .2 }); },
  fireball: () => { noise(.35, { f: 900, f2: 250, type: 'lowpass', g: .4 }); },
  boom: () => { tone(70, .6, { f2: 40, g: .5 }); noise(.5, { f: 700, f2: 120, type: 'lowpass', g: .45 }); },
  ring: () => { noise(1.3, { f: 300, f2: 2400, q: .9, g: .35, at: .05 }); tone(80, 1.2, { f2: 50, g: .4 }); },
  warn: () => { tone(330, .9, { f2: 660, g: .06, at: .4 }); noise(.9, { f: 600, f2: 2000, q: 3, g: .08, at: .5 }); },
  erupt: () => { noise(.8, { f: 160, f2: 1800, type: 'lowpass', g: .45 }); tone(55, .7, { f2: 35, g: .45 }); },
  vanish: () => { noise(.6, { f: 3000, f2: 400, q: 1.5, g: .22 }); tone(600, .5, { f2: 150, g: .06 }); },
  appear: () => { noise(.35, { f: 400, f2: 3000, q: 1.5, g: .22 }); },
  gate: () => { tone(45, 3, { f2: 40, g: .4, at: .3 }); noise(3, { f: 180, type: 'lowpass', g: .25, at: .4 }); for (let i = 0; i < 10; i++) noise(.05, { f: 2200, type: 'highpass', g: .08, delay: .3 + i * .25 }); },
  eclipse: () => { tone(41, 4, { type: 'sawtooth', f2: 36, g: .25, at: 1.2, bus: master }); tone(61.7, 4, { type: 'triangle', g: .12, at: 1.4, bus: master }); },
  win: () => { [220, 277.2, 329.6, 440].forEach((f, i) => tone(f, 4, { g: .07, at: 1.2, delay: i * .15, bus: master })); },
  tick: () => tone(880, .08, { g: .05 }),
  bolt: () => { noise(.28, { f: 2400, f2: 5200, q: 2.5, g: .16, at: .02 }); tone(1180, .25, { type: 'triangle', f2: 620, g: .05 }); },
  bolthit: () => { noise(.2, { f: 4200, f2: 1500, q: 1.4, g: .2 }); tone(920, .3, { f2: 460, g: .06 }); },
  blink: () => { noise(.35, { f: 5200, f2: 900, q: 2, g: .14 }); tone(1500, .3, { type: 'triangle', f2: 500, g: .04 }); },
  frost: () => { noise(.9, { f: 6000, f2: 700, q: .8, g: .35 }); tone(130, .7, { f2: 60, g: .35 }); [1600, 2400, 3300].forEach((f, i) => tone(f, .8, { g: .04 / (i + 1), delay: .02 })); },
  lantern: () => { noise(.8, { f: 200, f2: 2600, type: 'lowpass', g: .5, at: .05 }); tone(90, .6, { f2: 45, g: .4 }); },
};

export function drum(dt) {
  const b = G.boss; if (!AC || !soundOn || !b || !b.active || b.dead) return;
  drumT -= dt;
  if (drumT <= 0) { drumT = b.hp < b.maxHp / 2 ? .62 : .85; tone(52, .5, { f2: 38, g: .5, bus: musicBus }); noise(.15, { f: 180, type: 'lowpass', g: .25, bus: musicBus }); }
}
