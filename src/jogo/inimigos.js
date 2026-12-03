// Inimigos: tipos, ataques e uma única máquina de estados para todos (chefes incluídos).
import * as THREE from 'three';
import { MAT, R, V, lerp, rimify } from '../motor/util.js';
import { groundY } from '../motor/mundo.js';
import { rimCharacters } from '../motor/personagens.js';
import { G, $, angDiff, dist, easeIO, facing, locoFor, turnTo } from './estado.js';
import { SFX } from './audio.js';
import { feathers, groundMark, hitstop, shake, shockRing, showBanner, sparks } from './efeitos.js';
import { inArc, makeEnt, moveEnt, surfY } from './fisica.js';
import { hurtPlayer } from './jogadora.js';
import { ashRain, fireRing, fireball } from './perigos.js';
import { M, P, POSE, applyPose, buildRig, mixPose } from './rig.js';
import { modeloArauto, modeloBispo } from './modelos.js';

// ---------- materiais extras (depois de buildMaterials) ----------
export const mats = {};
export function prepMats() {
  const ds = m => { const c = m.clone(); c.side = THREE.DoubleSide; return c; };
  mats.rustDS = ds(MAT.rust); mats.darkDS = ds(MAT.steelDark); mats.leatherDS = ds(MAT.leatherDark); mats.boneDS = ds(MAT.bone);
  rimCharacters();
  [[MAT.rust, .22], [mats.rustDS, .22], [MAT.cloakDark, .2], [MAT.mail, .25], [mats.darkDS, .4], [MAT.blade, .3], [mats.leatherDS, .22]].forEach(([m, k]) => { if (!m.userData.rim) rimify(m, 0x9fb4e0, k); });
}

// ---------- ataques ----------
export const A = o => Object.assign({ wind: .6, strike: .2, act: [.03, .15], rec: .8, dmg: 18, range: 2, arc: 1.6, lunge: 2, min: 0, w: 1, cool: 0 }, o);
const SQ = { // escudeiro
  bashA: P({ grip: V(M * .32, -.1, .0), blade: V(M * .2, -.4, .9), off: V(-M * .24, .28, .08), ty: -M * .45, tx: -.1 }),
  bashB: P({ grip: V(M * .3, -.12, .15), blade: V(M * .2, -.4, .9), off: V(-M * .02, .32, .64), ty: M * .25, tx: .25, crouch: .05 }),
  thrA: P({ grip: V(M * .34, .15, -.18), blade: V(M * .05, .1, 1), off: V(-M * .12, .3, .36), ty: M * .35, tx: -.05, crouch: .06 }),
  thrB: P({ grip: V(M * .12, .18, .62), blade: V(0, .02, 1), off: V(-M * .2, .28, .3), ty: -M * .15, tx: .28, crouch: .1 }),
};
const SEAT = P({ grip: V(M * .04, -.02, .42), blade: V(0, -.96, .28), tx: .08, crouch: .46 });

const OCO = A({ wind: .62, strike: .18, act: [.03, .14], rec: .8, dmg: 18, range: 1.95, arc: 1.7, lunge: 2.4, a: POSE.eWind, b: POSE.eStrike });
const S_BASH = A({ wind: .5, strike: .16, act: [.03, .13], rec: .75, dmg: 12, range: 1.6, arc: 1.5, lunge: 3, a: SQ.bashA, b: SQ.bashB, heavy: true, w: 1.2 });
const S_THRUST = A({ wind: .75, strike: .2, act: [.04, .16], rec: .9, dmg: 22, range: 2.2, arc: 1.0, lunge: 3.2, a: SQ.thrA, b: SQ.thrB });
const F_THROW = A({ wind: .95, strike: .3, act: [.08, .1], rec: .8, dmg: 16, range: 11, min: 3.4, max: 11, proj: true, lunge: 0, cool: 1.4, a: POSE.fWind, b: POSE.fThrow, track: 6, noHit: true });
const F_STAB = A({ wind: .55, strike: .18, act: [.03, .14], rec: .7, dmg: 12, range: 1.8, arc: 1.4, lunge: 1.8, a: POSE.eWind, b: POSE.eStrike, max: 2.1 });
const E2 = A({ wind: .32, strike: .2, act: [.04, .17], rec: .95, dmg: 24, range: 2.6, arc: 1.5, lunge: 2.8, a: POSE.slash2a, b: POSE.slash2b });
const E1 = A({ wind: .58, strike: .2, act: [.04, .17], rec: .5, dmg: 22, range: 2.6, arc: 2.2, lunge: 2.6, a: POSE.slash1a, b: POSE.slash1b, next: E2 });
const EH = A({ wind: 1.0, strike: .18, act: [.06, .16], rec: 1.1, dmg: 38, range: 2.9, arc: 1.3, lunge: 3.2, a: POSE.heavyA, b: POSE.heavyB, heavy: true, shock: true, ipd: 2.2, cool: 2.5 });
const B_SLAM = A({ wind: 1.1, strike: .16, act: [.08, .15], rec: 1.15, dmg: 42, range: 3.6, arc: 1.2, lunge: 2.2, a: POSE.bSlamA, b: POSE.bSlamB, shock: true, heavy: true });
const B_SWEEP = A({ wind: .9, strike: .22, act: [.04, .18], rec: .85, dmg: 28, range: 3.4, arc: 2.8, lunge: 1.6, a: POSE.bSweepA, b: POSE.bSweepB, nextEnr: B_SLAM, nextAt: .3 });
// a Corva
const C2 = A({ wind: .3, strike: .16, act: [.03, .14], rec: .85, dmg: 16, range: 2.3, arc: 2.3, lunge: 3.4, a: POSE.cBa, b: POSE.cBb });
const C3 = A({ wind: .34, strike: .16, act: [.03, .14], rec: .95, dmg: 16, range: 2.3, arc: 2.3, lunge: 3.6, a: POSE.cAa, b: POSE.cAb });
C2.nextEnr = C3;
const C1 = A({ wind: .52, strike: .16, act: [.03, .14], rec: .35, dmg: 16, range: 2.3, arc: 2.3, lunge: 3.4, a: POSE.cAa, b: POSE.cAb, next: C2, nextAt: .18 });
const CD = A({ wind: .72, strike: .5, act: [.04, .42], rec: .95, dmg: 24, range: 1.7, arc: 1.5, dash: 13, a: POSE.cDashA, b: POSE.cDashB, blend: .18, min: 3.6, max: 10, cool: 3, w: 1.5, trail: 'feathers' });
const CV = { special: 'vanish', min: 0, max: 99, cool: 7.5, w: .9, when: e => e.hp < e.maxHp * .75 };
const C_AMB = A({ wind: .42, strike: .18, act: [.03, .16], rec: 1.0, dmg: 24, range: 2.6, arc: 2.6, lunge: 3.6, a: POSE.cAa, b: POSE.cAb });
// Valdrek
const VS2 = A({ wind: .45, strike: .24, act: [.05, .2], rec: 1.0, dmg: 28, range: 3.8, arc: 2.8, lunge: 1.8, a: POSE.bSweepB, b: POSE.bSweepA });
const VS = A({ wind: .95, strike: .24, act: [.05, .2], rec: .9, dmg: 30, range: 3.8, arc: 2.8, lunge: 1.8, a: POSE.bSweepA, b: POSE.bSweepB, nextEnr: VS2, nextAt: .3 });
const VT = A({ wind: .85, strike: .5, act: [.05, .42], rec: 1.05, dmg: 30, range: 2.3, arc: 1.1, dash: 11, a: POSE.kThrustA, b: POSE.kThrustB, blend: .2, min: 3.4, max: 10, cool: 4 });
const VR = A({ wind: 1.15, strike: .18, act: [.08, .16], rec: 1.3, dmg: 40, range: 3.8, arc: 1.2, lunge: 2.2, a: POSE.bSlamA, b: POSE.bSlamB, shock: true, ring: true, heavy: true, ipd: 2.6, cool: 5, max: 6.5, w: 1.1 });
const VA = { special: 'ashrain', min: 0, max: 99, cool: 9, w: 1.3, when: e => e.phase2 };

// Lanceiro Ossudo
const L_THR2 = A({ wind: .28, strike: .18, act: [.03, .15], rec: .85, dmg: 13, range: 2.9, arc: .9, lunge: 3.2, a: POSE.lWind, b: POSE.lThr });
const L_THR = A({ wind: .5, strike: .18, act: [.03, .15], rec: .75, dmg: 16, range: 2.9, arc: .9, lunge: 3.4, a: POSE.lWind, b: POSE.lThr });
const L_DOUBLE = A({ wind: .55, strike: .16, act: [.03, .14], rec: .3, dmg: 13, range: 2.9, arc: .9, lunge: 3, a: POSE.lWind, b: POSE.lThr, next: L_THR2, nextAt: .15, cool: 2 });
// O Bispo Ossário
const BP_SWEEP = A({ wind: .8, strike: .24, act: [.05, .2], rec: .9, dmg: 26, range: 3.3, arc: 2.6, lunge: 1.4, a: POSE.bSweepA, b: POSE.bSweepB });
const BP_ORBS = { special: 'orbes', min: 2.8, max: 99, cool: 4.2, w: 1.7 };
const BP_SPIKES = { special: 'ashrain', min: 0, max: 99, cool: 7.5, w: 1.1 };
const BP_BLINK = { special: 'vanish', min: 0, max: 3.4, cool: 6, w: 1.3, when: e => e.hp < e.maxHp * .85 };

// O Arauto da Lua
const AH_THR = A({ wind: .62, strike: .2, act: [.04, .17], rec: .8, dmg: 26, range: 3.7, arc: 1.0, lunge: 3.6, a: POSE.lWind, b: POSE.lThr });
const AH_DASH = A({ wind: .78, strike: .5, act: [.05, .42], rec: 1.0, dmg: 28, range: 2.4, arc: 1.2, dash: 13, a: POSE.kThrustA, b: POSE.kThrustB, blend: .2, min: 3.8, max: 11, cool: 3.6, trail: 'luz' });
const AH_LEAP = { special: 'salto', min: 4.2, max: 15, cool: 6, w: 1.3 };
const AH_BEAMS = { special: 'ashrain', min: 0, max: 99, cool: 8.5, w: 1.0 };

// ---------- tipos ----------
export const KINDS = {
  oco: { hp: 60, r: .4, idle: POSE.eIdle, aggro: 8.5, leash: 15, walk: 1.5, run: 2.7, engage: 1.65, eyeK: 3.2, atks: [OCO],
    rig: () => ({ armor: MAT.rust, armorDS: mats.rustDS, dark: MAT.steelDark, trim: null, cloak: MAT.cloakDark, cloakLen: 1.05, cloakW: .45, helm: 'hollow', weapon: 'sword', detail: 0, eye: 0xff6a1a, eyeK: 3.2 }) },
  escudeiro: { nome: 'Escudeiro', hp: 95, r: .46, idle: POSE.sGuard, shield: true, aggro: 9, leash: 16, walk: 1.25, run: 2.2, engage: 1.6, eyeK: 3.2, turn: 3.6, atks: [S_BASH, S_THRUST],
    rig: () => ({ armor: MAT.steelDark, armorDS: mats.darkDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloakDark, cloakLen: .9, cloakW: .5, helm: 'hollow', weapon: 'sword', shield: true, detail: 0, eye: 0xff7a2a, eyeK: 3.2 }) },
  incendiario: { nome: 'Incendiário', hp: 45, r: .4, idle: POSE.fIdle, ranged: { min: 4.2, max: 9.5 }, aggro: 12, leash: 18, walk: 1.7, run: 2.4, engage: 1.6, eyeK: 3.8, atks: [F_THROW, F_STAB],
    rig: () => ({ armor: MAT.leatherDark, armorDS: mats.leatherDS, dark: MAT.steelDark, trim: null, cloak: MAT.robeDark, cloakLen: 1.2, cloakW: .5, helm: 'hollow', weapon: 'sword', orb: true, detail: 0, eye: 0xffa040, eyeK: 3.8 }) },
  elite: { nome: 'Cavaleiro Oco', hp: 230, r: .5, scale: 1.2, idle: POSE.guard, poiseMax: 70, aggro: 10, leash: 22, walk: 1.45, run: 2.6, engage: 2.2, eyeK: 4.2, atks: [E1, EH],
    rig: () => ({ armor: MAT.steelDark, armorDS: mats.darkDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloakDark, cloakLen: 1.15, helm: 'hollow', horns: true, weapon: 'greatsword', scale: 1.2, detail: 1, eye: 0xff3a10, eyeK: 4.2, spikes: true, pauldron: 1.1 }) },
  lanceiro: { nome: 'Lanceiro Ossudo', hp: 55, r: .38, idle: POSE.lIdle, aggro: 9.5, leash: 16, walk: 1.7, run: 3.1, engage: 2.35, eyeK: 3.6, atks: [L_THR, L_DOUBLE],
    rig: () => ({ armor: MAT.bone, armorDS: mats.boneDS, dark: MAT.steelDark, trim: null, cloak: MAT.robeDark, cloakLen: 1.0, cloakW: .42, helm: 'hollow', weapon: 'spear', detail: 0, eye: 0x9affc0, eyeK: 3.6 }) },
  afogado: { nome: 'Afogado', hp: 70, r: .4, idle: POSE.eIdle, aggro: 8, leash: 15, walk: 1.3, run: 2.4, engage: 1.65, eyeK: 3.4, atks: [OCO],
    rig: () => ({ armor: MAT.leatherDark, armorDS: mats.leatherDS, dark: MAT.steelDark, trim: null, cloak: MAT.robeDark, cloakLen: 1.1, cloakW: .45, helm: 'hollow', weapon: 'sword', detail: 0, eye: 0x7affc0, eyeK: 3.4 }) },
  minerador: { nome: 'Minerador', hp: 85, r: .45, idle: POSE.bIdle, aggro: 9, leash: 16, walk: 1.35, run: 2.4, engage: 2.2, eyeK: 3.6, atks: [EH, A({ wind: .7, strike: .22, act: [.04, .18], rec: .9, dmg: 20, range: 2.5, arc: 2.4, lunge: 1.6, a: POSE.bSweepA, b: POSE.bSweepB })],
    rig: () => ({ armor: MAT.rust, armorDS: mats.rustDS, dark: MAT.steelDark, trim: null, cloak: null, helm: 'hollow', weapon: 'axe', scale: 1.06, detail: 0, eye: 0xffa040, eyeK: 3.6 }) },
  gelido: { nome: 'Monge Gélido', hp: 50, r: .4, idle: POSE.fIdle, ranged: { min: 4.2, max: 9.5 }, aggro: 12, leash: 18, walk: 1.6, run: 2.3, engage: 1.6, eyeK: 3.8, atks: [F_THROW, F_STAB], projCor: 0x8fdcff,
    rig: () => ({ armor: MAT.robe, armorDS: MAT.robe, dark: MAT.steelDark, trim: null, cloak: MAT.robeDark, cloakLen: 1.25, cloakW: .5, helm: 'hollow', weapon: 'sword', orb: true, orbColor: 0x8fdcff, detail: 0, eye: 0x8fdcff, eyeK: 3.8 }) },
  sombra: { nome: 'Sombra', hp: 60, r: .4, idle: POSE.eIdle, aggro: 9.5, leash: 16, walk: 1.8, run: 3.4, engage: 1.65, eyeK: 4, atks: [A({ ...OCO, wind: .5, dmg: 20 })],
    rig: () => ({ armor: MAT.steelDark, armorDS: mats.darkDS, dark: MAT.void, trim: null, cloak: MAT.cloakDark, cloakLen: 1.2, cloakW: .5, helm: 'hollow', weapon: 'sword', detail: 0, eye: 0xb06aff, eyeK: 4 }) },
  cavaleiro: { nome: 'Cavaleiro da Muralha', hp: 170, r: .5, scale: 1.12, idle: POSE.sGuard, shield: true, poiseMax: 60, aggro: 9, leash: 18, walk: 1.3, run: 2.4, engage: 1.8, eyeK: 4, turn: 3.6, atks: [S_BASH, S_THRUST, E1],
    rig: () => ({ armor: MAT.steel, armorDS: MAT.steelDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloak, cloakLen: 1.1, helm: 'hollow', crown: true, weapon: 'sword', shield: true, scale: 1.12, detail: 1, eye: 0xff5a2a, eyeK: 4 }) },
  arpoador: { nome: 'Arpoador Afogado', hp: 60, r: .38, idle: POSE.lIdle, aggro: 9.5, leash: 16, walk: 1.6, run: 2.9, engage: 2.35, eyeK: 3.6, atks: [L_THR, L_DOUBLE],
    rig: () => ({ armor: MAT.leatherDark, armorDS: mats.leatherDS, dark: MAT.steelDark, trim: null, cloak: MAT.robeDark, cloakLen: 1.05, cloakW: .42, helm: 'hollow', weapon: 'spear', detail: 0, eye: 0x7affd8, eyeK: 3.6 }) },
  estilhaco: { nome: 'Estilhaço', hp: 75, r: .4, idle: POSE.eIdle, aggro: 9.5, leash: 16, walk: 1.7, run: 3.2, engage: 1.65, eyeK: 4.2, atks: [A({ ...OCO, wind: .48, dmg: 20 }), A({ ...OCO, wind: .7, dmg: 26, arc: 2.4, a: POSE.slash1a, b: POSE.slash1b })],
    rig: () => ({ armor: MAT.porcelain, armorDS: MAT.porcelain, dark: MAT.steelDark, trim: null, cloak: null, helm: 'hollow', weapon: 'sword', detail: 0, eye: 0x8ae8ff, eyeK: 4.2 }) },
  copista: { nome: 'Copista Queimado', hp: 48, r: .4, idle: POSE.fIdle, ranged: { min: 4.2, max: 9.5 }, aggro: 12, leash: 18, walk: 1.6, run: 2.3, engage: 1.6, eyeK: 3.8, atks: [F_THROW, F_STAB], projCor: 0xffb040,
    rig: () => ({ armor: MAT.robeDark, armorDS: MAT.robeDark, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.robeDark, cloakLen: 1.3, cloakW: .5, helm: 'hollow', weapon: 'sword', orb: true, orbColor: 0xffb040, detail: 0, eye: 0xffc060, eyeK: 3.8 }) },
  automato: { nome: 'Autômato de Latão', hp: 150, r: .5, scale: 1.15, idle: POSE.bIdle, poiseMax: 80, aggro: 8.5, leash: 18, walk: 1.15, run: 2.0, engage: 2.2, eyeK: 4.4, turn: 3, atks: [EH, A({ wind: .8, strike: .22, act: [.04, .18], rec: .9, dmg: 24, range: 2.6, arc: 2.4, lunge: 1.4, a: POSE.bSweepA, b: POSE.bSweepB })],
    rig: () => ({ armor: MAT.brass, armorDS: MAT.brass, dark: MAT.steelDark, trim: MAT.steelDark, cloak: null, helm: 'hollow', weapon: 'axe', scale: 1.15, detail: 1, eye: 0xffd070, eyeK: 4.4, pauldron: 1.1 }) },
  juramentado: { nome: 'Juramentado Caído', hp: 210, r: .5, scale: 1.18, idle: POSE.guard, poiseMax: 70, aggro: 10, leash: 22, walk: 1.5, run: 2.7, engage: 2.2, eyeK: 4.4, atks: [E1, EH],
    rig: () => ({ armor: MAT.steel, armorDS: MAT.steelDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloak, cloakLen: 1.2, tabard: true, helm: 'knight', weapon: 'greatsword', scale: 1.18, detail: 1, eye: 0xb06aff, eyeK: 4.4 }) },
  carcereiro: { boss: true, name: 'O Carcereiro do Arco', hp: 480, r: .75, idle: POSE.bIdle, poiseMax: 100, aggro: 40, leash: 99, walk: 1.6, run: 2.15, engage: 2.9, eyeK: 5, atks: [B_SWEEP, B_SLAM], enter: 'walk',
    rig: () => ({ armor: MAT.steelDark, armorDS: mats.darkDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloakDark, cloakLen: 1.25, helm: 'hollow', horns: true, crown: true, weapon: 'axe', scale: 1.55, detail: 1, eye: 0xff2a10, eyeK: 5, spikes: true, pauldron: 1.25 }) },
  corva: { boss: true, name: 'A Corva da Forca', hp: 420, r: .5, idle: POSE.cIdle, poiseMax: 80, aggro: 40, leash: 99, walk: 2.1, run: 4.3, engage: 2.0, eyeK: 6, turn: 7, atks: [C1, CD, CV], enter: 'drop', feathers: true, ambush: C_AMB, roar: 'shriek',
    rig: () => ({ armor: MAT.leatherDark, armorDS: mats.leatherDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloakDark, cloakLen: 1.3, cloakW: .62, helm: 'crow', hood: MAT.robeDark, weapon: 'twin', scale: 1.12, detail: 1, eye: 0xff3a1a, eyeK: 6, pauldron: .72 }) },
  bispo: { boss: true, name: 'O Bispo Ossário', hp: 560, r: .7, idle: POSE.bpIdle, poiseMax: 110, aggro: 40, leash: 99, walk: 1.5, run: 2.4, engage: 2.8, eyeK: 5, turn: 4, atks: [BP_SWEEP, BP_ORBS, BP_SPIKES, BP_BLINK], enter: 'walk', phase2At: .5,
    blink: 'away', afterBlink: 'orbes', blinkSfx: 'cast', castPose: POSE.bpRaise, ash: { pal: 'violeta', dmg: 22 },
    orbes: { n: 3, color: 0xb06aff, dmg: 14, speed: 8.5, homing: 2.3 }, fase2Txt: ['Os sinos de osso tocam', 'O Bispo chama os desenterrados'],
    model: modeloBispo },
  arauto: { boss: true, name: 'O Arauto da Lua', hp: 700, r: .75, idle: POSE.lIdle, poiseMax: 130, aggro: 40, leash: 99, walk: 1.8, run: 3.4, engage: 3.2, eyeK: 6, turn: 5, atks: [AH_THR, AH_DASH, AH_LEAP, AH_BEAMS], enter: 'drop', phase2At: .5,
    castPose: POSE.mHvA, ash: { pal: 'luz', dmg: 24 }, fase2Txt: ['A lua se parte', 'O Arauto abre as asas'], model: modeloArauto },
  valdrek: { boss: true, name: 'Valdrek, o Rei Velado', hp: 650, r: .8, idle: POSE.kIdle, poiseMax: 130, aggro: 40, leash: 99, walk: 1.5, run: 2.3, engage: 3.1, eyeK: 6, turn: 4, atks: [VS, VT, VR, VA], enter: 'rise', phase2At: .5,
    rig: () => ({ armor: MAT.steelDark, armorDS: mats.darkDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloakDark, cloakLen: 1.35, cloakW: .7, helm: 'veiled', veil: MAT.cloakDark, weapon: 'greatsword', scale: 1.7, detail: 1, eye: 0xff2010, eyeK: 6, spikes: true, pauldron: 1.3 }) },
};

const setE = (e, s, extra) => { e.state = s; e.st = 0; Object.assign(e, extra || {}); };
export { setE };

export function spawnEnemy(kind, x, z, yaw = 0, o = {}) {
  const D = KINDS[kind];
  const e = makeEnt(D.model ? D.model() : buildRig(D.rig()), { x, z, yaw, hp: D.hp, r: D.r, kind, extra: {
    def: D, aggro: o.aggro ?? D.aggro, leash: o.leash ?? D.leash, walk: D.walk, run: D.run, atks: D.atks, boss: !!D.boss,
    poise: D.poiseMax || 0, poiseMax: D.poiseMax || 0, acd: new Map(), active: !D.boss, ambush: !!o.ambush, summoned: !!o.summoned } });
  if (o.ambush) { e.state = 'submerged'; e.J.root.visible = false; e.hidden = true; e.ghost = true; }
  if (D.boss) {
    G.boss = e; e.arena = V(o.arena ? o.arena[0] : x, 0, o.arena ? o.arena[1] : z); e.perch = o.perch || 0; e.airY = e.perch;
    e.J.root.visible = !!o.visible; e.startPose = o.seated ? SEAT : (o.perch ? POSE.cDashA : D.idle);
  } else G.enemies.push(e);
  applyPose(e.J, e.startPose || D.idle, locoFor(e, 0, 0), 0);
  e.J.root.position.copy(e.pos); e.J.root.position.y += e.airY; e.J.root.rotation.y = yaw;
  return e;
}

export function ativarChefe(e) {
  e.active = true; e.J.root.visible = true; e.shownAt = G.now; setE(e, 'enter');
  $('#boss').querySelector('.name').textContent = e.def.name;
}

// ---------- dano ----------
export function hitEnemy(e, A) {
  const pl = G.pl;
  if (e.hidden || e.airY > 1.2) return 'miss';
  if (e.invuln) { SFX.block(); sparks(V(e.pos.x, e.pos.y + 1.3 * e.J.scale, e.pos.z), 10, 2.5, .8); return 'immune'; }
  const front = Math.abs(angDiff(e.yaw, facing(e, pl))) < 1.25;
  if (e.def.shield && front && (e.state === 'idle' || e.state === 'chase' || e.state === 'return')) {
    const sp = V(e.pos.x + Math.sin(e.yaw) * .5, e.pos.y + 1.15, e.pos.z + Math.cos(e.yaw) * .5);
    if (!A.heavy && !A.breaker) { SFX.shield(); sparks(sp, 16, 3.2, .8); hitstop(.05); shake(.12); e.flash = .05; e.cd = Math.min(e.cd, .15); return 'bounce'; }
    SFX.shield(); sparks(sp, 26, 4.5, .8); showBanner('Escudo quebrado', '', false, 1);
    e.hp -= A.dmg * .6; e.flash = .18; hitstop(.1); shake(.3);
    if (e.hp <= 0) { killEnemy(e); return 'kill'; }
    setE(e, 'stagger', { stagT: 1.35, kb: V(e.pos.x - pl.pos.x, 0, e.pos.z - pl.pos.z).normalize().multiplyScalar(3) });
    return 'hit';
  }
  return hurtEnemy(e, A.dmg, !!A.heavy);
}
function hurtEnemy(e, dmg, heavy) {
  const pl = G.pl;
  e.hp -= dmg; e.flash = .18; SFX.hit(); hitstop(heavy ? .1 : .06); shake(heavy ? .32 : .16);
  sparks(V(e.pos.x, e.pos.y + 1.1 * e.J.scale, e.pos.z), heavy ? 26 : 16, heavy ? 5 : 3.6);
  if (e.def.feathers) feathers(V(e.pos.x, e.pos.y + 1.2 * e.J.scale, e.pos.z), heavy ? 10 : 5, 2);
  if (e.hp <= 0) { killEnemy(e); return 'kill'; }
  if (e.poiseMax) {
    e.poise -= heavy ? 55 : 20;
    if (e.poise <= 0 && e.state !== 'eclipse' && e.state !== 'vanish') { e.poise = e.poiseMax; setE(e, 'stagger', { stagT: e.boss ? 1.4 : 1.0, kb: null }); showBanner('Postura quebrada', '', false, 1.1); }
  } else if (e.state !== 'strike' || heavy) setE(e, 'stagger', { stagT: heavy ? .85 : .45, kb: V(e.pos.x - pl.pos.x, 0, e.pos.z - pl.pos.z).normalize().multiplyScalar(heavy ? 4 : 2.2) });
  if (e.state === 'idle' || e.state === 'return') setE(e, 'chase');
  return 'hit';
}
function killEnemy(e) {
  e.dead = true; e.hp = 0; e.deadT = 0; e.state = 'dead'; e.J.tell.visible = false; e.invuln = false;
  if (G.lockT === e) G.lockT = null; SFX.oDie();
  if (e.def.feathers) feathers(V(e.pos.x, e.pos.y + 1.2, e.pos.z), 60, 4);
  if (e.boss) { G.enemies.filter(x => x.summoned && !x.dead && !x.gone).forEach(killEnemy); G.fase.onBossDead(e); } else G.pl.kills++;
  if (G.fase.onKill) G.fase.onKill(e);
}

function resetEnemy(e) {
  e.pos.copy(e.home); e.pos.y = groundY(e.pos.x, e.pos.z); e.yaw = e.homeYaw; e.hp = e.maxHp; e.st = 0; e.J.body.rotation.x = 0; e.poise = e.poiseMax;
  e.hidden = !!e.ambush; e.ghost = !!e.ambush; e.invuln = false; e.airY = 0; e.acd.clear(); e.J.tell.visible = false;
  e.dest = null; e.vfx = false; e.shrieked = false; e.cast = false; e.ecl = false; e.vy = 0; e.glow = 0; e.fired = 0; e.lp = null;
  e.state = e.ambush ? 'submerged' : 'idle'; e.J.root.visible = !e.ambush;
}
export function resetAll() {
  for (const e of G.enemies) {
    if (e.summoned) { if (!e.gone) { e.gone = true; e.dead = true; e.J.root.visible = false; } continue; }
    if (!e.dead) resetEnemy(e);
  }
  const b = G.boss;
  if (b && b.active && !b.dead) {
    resetEnemy(b); b.phase2 = false; b.pos.set(b.arena.x, groundY(b.arena.x, b.arena.z), b.arena.z);
    b.yaw = facing(b, G.pl); b.state = 'chase'; b.J.root.visible = true; b.cd = 1.2;
  }
}

// ---------- escolha de ataque ----------
function pick(e, d) {
  let tot = 0; const c = [];
  for (const a of e.atks) {
    if ((e.acd.get(a) || 0) > G.now) continue;
    if (a.when && !a.when(e, d)) continue;
    const max = a.max ?? a.range * .95; if (d < (a.min || 0) || d > max) continue;
    c.push(a); tot += a.w ?? 1;
  }
  if (!c.length) return null;
  let r = Math.random() * tot; for (const a of c) { r -= a.w ?? 1; if (r <= 0) return a; }
  return c[c.length - 1];
}
function startAtk(e, a) {
  e.acd.set(a, G.now + (a.cool || 0));
  if (a.special) setE(e, a.special); else setE(e, 'windup', { atk: a, hitDone: false });
}

// ---------- estados especiais ----------
const SPECIAL = {
  // a Corva some numa revoada e reaparece atrás de você (grito + marca no chão avisam)
  vanish(e, dt) {
    const pl = G.pl, T1 = .45, T2 = T1 + (G.assist ? 1.3 : .9);
    let pose = mixPose(e.def.idle, e.def.blink === 'away' ? POSE.bpRaise : POSE.cDashA, Math.min(1, e.st / .3), e.pose);
    if (e.st > .3 && !e.vfx) { e.vfx = true; feathers(V(e.pos.x, e.pos.y + 1.2, e.pos.z), 45, 3.6); SFX.vanish(); }
    if (e.st > T1 && !e.hidden && !e.dest) {
      e.hidden = true; e.ghost = true; e.J.root.visible = false;
      let back = null;
      if (e.def.blink === 'away') {
        // o Bispo reaparece longe de você, na borda do pátio
        const a0 = R(0, 6.28);
        for (let k = 0; k < 10 && !back; k++) { const a = a0 + k * .7, r = R(5, 7.5), c = V(e.arena.x + Math.sin(a) * r, 0, e.arena.z + Math.cos(a) * r); if (Math.hypot(c.x - pl.pos.x, c.z - pl.pos.z) > 5) back = c; }
        back = back || V(e.arena.x, 0, e.arena.z);
      } else back = V(pl.pos.x - Math.sin(pl.yaw) * 2.3, 0, pl.pos.z - Math.cos(pl.yaw) * 2.3);
      if (G.fase.bounds) G.fase.bounds(back, e.r, e);
      e.dest = back; groundMark(back.x, surfY(back.x, back.z), back.z, 1.1, T2 - T1, e.def.blink === 'away' ? [.7, .3, 1] : [.55, .6, .9]);
    }
    if (e.hidden) {
      if (Math.random() < dt * 30) feathers(V(e.dest.x + R(-.5, .5), groundY(e.dest.x, e.dest.z) + R(.3, 2.2), e.dest.z + R(-.5, .5)), 2, 1, .2);
      if (e.st > T1 + .3 && !e.shrieked) { e.shrieked = true; SFX[e.def.blinkSfx || 'shriek'](); }
      if (e.st > T2) {
        e.hidden = false; e.ghost = false; e.J.root.visible = true;
        e.pos.set(e.dest.x, groundY(e.dest.x, e.dest.z), e.dest.z); e.yaw = facing(e, pl);
        feathers(V(e.pos.x, e.pos.y + 1.2, e.pos.z), 36, 3); SFX.appear();
        e.vfx = false; e.shrieked = false; e.dest = null;
        if (e.def.afterBlink) setE(e, e.def.afterBlink); else setE(e, 'windup', { atk: e.def.ambush, hitDone: false });
      }
    }
    return pose;
  },
  // o Bispo ergue a mão e solta orbes fantasmas, um de cada vez; eles perseguem você
  orbes(e, dt) {
    const pl = G.pl, O = e.def.orbes, pose = mixPose(e.def.idle, POSE.bpCast, easeIO(Math.min(1, e.st / .35)), e.pose);
    e.yaw = turnTo(e.yaw, facing(e, pl), dt * 3); e.glow = 1;
    const n = G.assist ? O.n - 1 : O.n;
    e.fired = e.fired || 0;
    if (e.fired < n && e.st > .5 + e.fired * .38) {
      e.fired++; const src = e.J.wpn.localToWorld(V(0, 1.5, 0));
      fireball(e, src, { color: O.color, dmg: O.dmg, speed: O.speed, homing: O.homing, life: 3.6 }); SFX.cast(); sparks(src, 8, 1.4, 1, 1);
    }
    if (e.st > .9 + n * .38) { e.fired = 0; setE(e, 'chase'); e.cd = R(.4, .9); }
    return pose;
  },
  // o Arauto salta alto e cai como uma estrela onde você estava (o círculo dourado avisa)
  salto(e, dt) {
    const pl = G.pl, k0 = G.assist ? 1.3 : 1, T0 = .55 * k0, T1 = T0 + .55, T2 = T1 + .4 * k0, T3 = T2 + .16, H = 7;
    let pose = e.def.idle;
    if (e.st < T0) { pose = mixPose(e.def.idle, POSE.cDashA, easeIO(Math.min(1, e.st / T0)), e.pose); e.yaw = turnTo(e.yaw, facing(e, pl), dt * 5); e.glow = e.st / T0; }
    else if (e.st < T2) {
      if (!e.lp) {
        const to = V(pl.pos.x, 0, pl.pos.z); if (G.fase.bounds) G.fase.bounds(to, e.r, e);
        e.lp = { from: e.pos.clone(), to }; groundMark(to.x, surfY(to.x, to.z), to.z, 3.0, T3 - e.st, [1, .85, .4]);
        SFX.vanish(); sparks(V(e.pos.x, e.pos.y + .3, e.pos.z), 30, 3, 1, .6); shockRing(V(e.pos.x, surfY(e.pos.x, e.pos.z), e.pos.z), { color: [1, .85, .5], k: 1.4, grow: 5, life: .35 });
      }
      const k = Math.min(1, (e.st - T0) / (T1 - T0)); e.airY = Math.sin(k * Math.PI / 2) * H;
      e.pos.x = lerp(e.lp.from.x, e.lp.to.x, k); e.pos.z = lerp(e.lp.from.z, e.lp.to.z, k); e.yaw = turnTo(e.yaw, facing(e, pl), dt * 4);
      pose = mixPose(POSE.cDashA, POSE.heavyA, Math.min(1, k * 1.5), e.pose); e.glow = 1;
      if (Math.random() < dt * 30) sparks(V(e.pos.x, e.pos.y + e.airY + 1, e.pos.z), 2, 1, 1, .2);
    } else if (e.st < T3) { const k = (e.st - T2) / (T3 - T2); e.airY = H * (1 - k * k); e.pos.x = e.lp.to.x; e.pos.z = e.lp.to.z; pose = mixPose(POSE.heavyA, POSE.heavyB, k, e.pose); }
    else {
      if (!e.lp.landed) {
        e.lp.landed = true; e.airY = 0; const to = e.lp.to, y = surfY(to.x, to.z);
        shockRing(V(to.x, y, to.z), { color: [1, .85, .45], k: 3.4, grow: 11, life: .6 }); sparks(V(to.x, y + .2, to.z), 46, 5, 1, .9); SFX.slam(); shake(.75);
        if (!pl.inv && Math.hypot(pl.pos.x - to.x, pl.pos.z - to.z) < 3.0) hurtPlayer(34, { pos: to }, { heavy: true });
      }
      pose = mixPose(POSE.heavyB, e.def.idle, easeIO(Math.min(1, (e.st - T3) / 1.0)), e.pose); e.glow = 0;
      if (e.st > T3 + 1.0) { e.lp = null; setE(e, 'chase'); e.cd = R(.5, 1); }
    }
    return pose;
  },
  // Valdrek ergue a lâmina e marca o chão: colunas de fogo sobem logo depois
  ashrain(e, dt) {
    const pl = G.pl, pose = mixPose(e.def.idle, e.def.castPose || POSE.bSlamA, easeIO(Math.min(1, e.st / .55)), e.pose);
    e.yaw = turnTo(e.yaw, facing(e, pl), dt * 2); e.glow = Math.min(1, e.st / .6);
    if (e.st > .6 && !e.cast) {
      e.cast = true; SFX.cast(); const ash = e.def.ash || {};
      sparks(V(e.pos.x, e.pos.y + 3.4, e.pos.z), 30, 2.5, ash.pal && ash.pal !== 'fogo' ? 1 : 0, 2);
      ashRain(pl.pos.x, pl.pos.z, (G.assist ? 4 : 6) - (e.phase2 ? 0 : (ash.pal ? 1 : 0)), G.assist ? 1.9 : 1.35, 5.5, null, ash);
    }
    if (e.st > 1.7) { e.cast = false; setE(e, 'chase'); e.cd = R(.5, 1.1); }
    return pose;
  },
  // metade da vida: a lua sangra, ele chama os afogados
  eclipse(e, dt) {
    e.invuln = true; e.glow = 1;
    const pose = mixPose(e.def.idle, e.def.castPose || POSE.bSlamA, Math.sin(Math.min(1, e.st / 3) * Math.PI) * .8, e.pose);
    if (!e.ecl) { e.ecl = true; SFX.eclipse(); SFX.roar(); shake(.5); G.eclipseGoal = 1; const tx = e.def.fase2Txt || ['A lua sangra', `${e.def.name.split(',')[0]} chama os afogados`]; showBanner(tx[0], tx[1], true, 3.2); if (G.fase.onBossPhase2) G.fase.onBossPhase2(e); }
    if (e.st > 3.2) { e.invuln = false; e.ecl = false; setE(e, 'chase'); e.cd = .6; }
    return pose;
  },
};

// ---------- entrada do chefe ----------
function enterState(e, dt) {
  const D = e.def;
  if (D.enter === 'drop') {
    let pose = POSE.cDashA;
    if (e.st > .6) { e.vy = (e.vy || 0) - 24 * dt; e.airY = Math.max(0, e.airY + e.vy * dt); pose = mixPose(POSE.cDashA, D.idle, .4, e.pose); }
    if (e.st > .6 && e.airY <= 0) { e.vy = 0; shockRing(V(e.pos.x, surfY(e.pos.x, e.pos.z), e.pos.z), { k: 1.4, grow: 6, life: .45 }); feathers(V(e.pos.x, e.pos.y + .6, e.pos.z), 50, 3.4, .5); SFX.slam(); shake(.45); setE(e, 'roar'); SFX.shriek(); }
    return [pose, 0];
  }
  if (D.enter === 'rise') {
    const k = Math.min(1, e.st / 2.4);
    if (k >= 1) { setE(e, 'roar'); SFX.roar(); shake(.45); }
    return [mixPose(SEAT, D.idle, easeIO(k), e.pose), 0];
  }
  const tgt = e.arena, dx = tgt.x - e.pos.x, dz = tgt.z - e.pos.z, dd = Math.hypot(dx, dz);
  e.yaw = turnTo(e.yaw, Math.atan2(dx, dz), dt * 4);
  if (dd > .3) { moveEnt(e, dx / dd * e.walk * dt, dz / dd * e.walk * dt); return [D.idle, .7]; }
  setE(e, 'roar'); SFX.roar(); shake(.4); return [D.idle, 0];
}

// ---------- atualização ----------
export function updateEnemy(e, dt) {
  if (e.gone) return;
  e.st += dt; e.cd -= dt;
  // quem sumiu numa revoada sempre volta, mesmo se algo interromper o sumiço
  if (e.hidden && !e.dead && e.state !== 'vanish' && e.state !== 'submerged') { e.hidden = false; e.ghost = false; e.J.root.visible = true; e.dest = null; e.vfx = false; e.shrieked = false; }
  if (e.invuln && e.state !== 'eclipse') { e.invuln = false; e.ecl = false; }
  const pl = G.pl, D = e.def, enr = e.boss && e.hp < e.maxHp / 2 ? 1.25 : 1, slowW = G.assist ? 1.35 : 1;
  let pose = D.idle, sn = 0;
  if (e.poiseMax) e.poise = Math.min(e.poiseMax, e.poise + dt * 3);
  if (e.dead) {
    e.deadT += dt; e.J.body.rotation.x = Math.min(1.4, e.J.body.rotation.x + dt * 1.5); e.airY = 0;
    if (e.deadT > 1.4) { e.J.root.position.y -= dt * .4; if (Math.random() < dt * 30) sparks(V(e.pos.x + R(-.4, .4), e.J.root.position.y + .5, e.pos.z + R(-.4, .4)), 2, .6, 0, 2); }
    else e.J.root.position.y = e.pos.y;
    if (e.deadT > (e.boss ? 6 : 3.6)) { e.gone = true; e.J.root.visible = false; }
    applyPose(e.J, POSE.dead, locoFor(e, dt, 0), G.now); e.J.tell.visible = false; return;
  }
  const d = dist(e, pl), toP = facing(e, pl), alive = !pl.dead && G.game === 'play';
  switch (e.state) {
    case 'idle': if (alive && d < e.aggro) { setE(e, 'chase'); if (e.boss) e.shownAt = G.now - 1.5; sparks(V(e.pos.x, e.pos.y + 1.7 * e.J.scale, e.pos.z), 4, .6, 0, .5); } break;
    case 'submerged':
      e.J.root.visible = false; e.airY = -2;
      if (alive && d < e.aggro + 3.5 && Math.random() < dt * 9) { const q = V(e.pos.x + R(-.5, .5), (G.fase.water || 0) + .02, e.pos.z + R(-.5, .5)); if (G.fase.water) sparks(q, 1, .5, 1, 1.2); else feathers(q, 1, .6, .6); }
      if (alive && d < e.aggro) { setE(e, 'emerge'); e.J.root.visible = true; e.hidden = false; e.ghost = false; if (G.fase.water) SFX.splash(); else SFX.slam(); SFX.roar(); sparks(V(e.pos.x, (G.fase.water || 0) + .05, e.pos.z), 30, 2.4, G.fase.water ? 1 : 0, 1.2); if (!G.fase.water) feathers(V(e.pos.x, .3, e.pos.z), 30, 2.4, .7); shockRing(V(e.pos.x, G.fase.water || 0, e.pos.z), { color: G.fase.water ? [.5, .6, .8] : [.5, .35, .2], k: 1.2, grow: 4, life: .6 }); }
      break;
    case 'emerge': {
      const k = Math.min(1, e.st / 1.1); e.airY = -2 * (1 - easeIO(k)); e.yaw = turnTo(e.yaw, toP, dt * 3);
      pose = mixPose(POSE.dead, D.idle, easeIO(k), e.pose);
      if (Math.random() < dt * 25) { const q = V(e.pos.x + R(-.4, .4), (G.fase.water || 0) + .05, e.pos.z + R(-.4, .4)); if (G.fase.water) sparks(q, 2, 1.4, 1, 1); else feathers(q, 2, 1.2, .8); }
      if (k >= 1) { e.airY = 0; setE(e, 'chase'); e.cd = .4; }
      break;
    }
    case 'enter': [pose, sn] = enterState(e, dt); break;
    case 'roar':
      e.yaw = turnTo(e.yaw, toP, dt * 3);
      pose = mixPose(D.idle, D.roar === 'shriek' ? POSE.cBa : POSE.bSlamA, Math.sin(Math.min(1, e.st / 1.6) * Math.PI) * .6, e.pose);
      if (e.st > 1.8) setE(e, 'chase');
      break;
    case 'chase': {
      if (!alive || (!e.boss && Math.hypot(e.home.x - e.pos.x, e.home.z - e.pos.z) > e.leash)) { setE(e, 'return'); break; }
      if (D.phase2At && !e.phase2 && e.hp < e.maxHp * D.phase2At) { e.phase2 = true; setE(e, 'eclipse'); break; }
      e.yaw = turnTo(e.yaw, toP, dt * (D.turn || 5) * enr);
      const a = e.cd <= 0 && Math.abs(angDiff(e.yaw, toP)) < .5 ? pick(e, d) : null;
      if (a) { startAtk(e, a); break; }
      const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), side = Math.sin(G.now * .7 + e.home.x) > 0 ? 1 : -1;
      if (D.ranged && d < D.ranged.min && d > 2.2) { moveEnt(e, -fx * e.walk * .9 * dt, -fz * e.walk * .9 * dt); sn = .45; }
      else if (D.ranged && d < D.ranged.max && d >= D.ranged.min) { moveEnt(e, fz * side * .8 * dt, -fx * side * .8 * dt); sn = .3; }
      else if (d > D.engage) { const v = (d > 5 ? e.run : e.walk) * enr; moveEnt(e, fx * v * dt, fz * v * dt); sn = v / 2.7; }
      else { moveEnt(e, fz * side * .9 * dt, -fx * side * .9 * dt); sn = .35; }
      break;
    }
    case 'windup': {
      const a = e.atk, W = a.wind * slowW / enr;
      e.yaw = turnTo(e.yaw, toP, dt * (a.track ?? (e.boss ? 2.2 : 3.5)));
      pose = mixPose(D.idle, a.a, easeIO(Math.min(1, e.st / W)), e.pose);
      e.glow = Math.min(1, e.st / W);
      if (e.st > W) { setE(e, 'strike', { shocked: false, fired: false }); if (!a.proj) SFX.swing(e.boss); else SFX.cast(); }
      break;
    }
    case 'strike': {
      const a = e.atk; pose = mixPose(a.a, a.b, Math.min(1, e.st / (a.blend || a.strike)) ** .7, e.pose);
      const v = a.dash ? a.dash * (1 - Math.min(1, e.st / a.strike) * .6) : a.lunge;
      moveEnt(e, Math.sin(e.yaw) * v * dt, Math.cos(e.yaw) * v * dt);
      if (a.dash && Math.random() < dt * 40) { if (a.trail === 'luz') sparks(V(e.pos.x, e.pos.y + 1, e.pos.z), 2, 1.2, 1, .6); else if (a.trail === 'feathers') feathers(V(e.pos.x, e.pos.y + 1, e.pos.z), 2, 1, .3); else sparks(V(e.pos.x, e.pos.y + .3, e.pos.z), 2, 1.5); }
      if (!a.noHit && !e.hitDone && e.st > a.act[0] && e.st < a.act[1] && inArc(e, pl, a.range, a.arc)) { e.hitDone = true; hurtPlayer(a.dmg, e, { heavy: e.boss || a.heavy }); }
      if (a.proj && !e.fired && e.st >= a.act[0]) { e.fired = true; fireball(e, e.J.orb.getWorldPosition(V()), { dmg: a.dmg, color: D.projCor }); }
      if (a.shock && !e.shocked && e.st > a.act[0]) {
        e.shocked = true; const r = a.ipd || 2.4;
        const ip = V(e.pos.x + Math.sin(e.yaw) * r, 0, e.pos.z + Math.cos(e.yaw) * r); ip.y = surfY(ip.x, ip.z) + .05;
        shockRing(ip); SFX.slam(); shake(.6); sparks(V(ip.x, ip.y + .1, ip.z), 30, 4.5, 0, .8);
        if (!pl.inv && Math.hypot(pl.pos.x - ip.x, pl.pos.z - ip.z) < 2.6 && !e.hitDone) { e.hitDone = true; hurtPlayer(16, { pos: ip }, { heavy: true }); }
        if (a.ring) fireRing(ip.x, ip.z, { speed: 6.5, max: 13, dmg: 22, pal: D.ringPal });
      }
      if (e.st > a.strike) setE(e, 'recover');
      break;
    }
    case 'recover': {
      const a = e.atk; pose = mixPose(a.b, D.idle, easeIO(Math.min(1, e.st / a.rec)), e.pose); e.glow = 0;
      const nx = (enr > 1 && a.nextEnr) || a.next;
      if (nx && e.st > (a.nextAt ?? .25)) { setE(e, 'windup', { atk: nx, hitDone: false }); break; }
      if (e.st > a.rec / enr) { setE(e, 'chase'); e.cd = (R(.3, 1.1) + (G.assist ? .5 : 0)) / enr; }
      break;
    }
    case 'stagger': {
      pose = mixPose(POSE.hurt, D.idle, Math.min(1, e.st / e.stagT), e.pose); e.glow = 0;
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
    default: if (SPECIAL[e.state]) pose = SPECIAL[e.state](e, dt);
  }
  e.pos.y = lerp(e.pos.y, groundY(e.pos.x, e.pos.z), Math.min(1, dt * 12));
  if (e.airY > 0 && e.state !== 'enter' && e.state !== 'salto') e.airY = Math.max(0, e.airY - dt * 9);
  applyPose(e.J, pose, locoFor(e, dt, sn), G.now);
  e.J.root.position.copy(e.pos); e.J.root.position.y += e.airY; e.J.root.rotation.y = e.yaw;
  e.flash = Math.max(0, e.flash - dt);
  const g = e.state === 'windup' || e.state === 'ashrain' ? (e.glow || 0) : 0;
  e.J.eyeMat.color.copy(e.J.eyeBase).multiplyScalar(D.eyeK * (1 + g * 2.5 + e.flash * 6) * enr);
  if (e.J.orbMat) e.J.orbMat.color.setHex(0xff7a2a).multiplyScalar(3 + (e.state === 'windup' && e.atk && e.atk.proj ? g * 10 : 0));
  // losango de aviso acima da cabeça
  const tell = e.J.tell, telling = (e.state === 'windup' || e.state === 'ashrain' || (e.state === 'salto' && e.st < .6)) && !e.hidden;
  tell.visible = telling;
  if (telling) { const s = (G.assist ? 1.8 : 1.15) * (1 + .22 * Math.sin(G.now * 24)) * (.6 + .4 * g); tell.scale.set(s, s * 1.6, s); tell.material.opacity = Math.min(1, .25 + g); tell.rotation.y += dt * 5; }
}
