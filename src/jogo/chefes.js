// Chefes por receita: um modelo (armadura, cores, elmo, arma, asas, auréola) + uma lista de golpes.
// registrarChefe(id, receita) cria o tipo em KINDS; a máquina de estados dos inimigos faz o resto.
import * as THREE from 'three';
import { MAT } from '../motor/util.js';
import { G } from './estado.js';
import { A, KINDS } from './inimigos.js';
import { POSE, buildRig } from './rig.js';
import { asas, aureola, modeloBispo } from './modelos.js';
import { HEROIS } from './herois.js';

const tinta = (base, hex) => { const m = base.clone(); m.color = new THREE.Color(hex); return m; };
const ds = m => { const c = m.clone(); c.side = THREE.DoubleSide; return c; };
const CLASSE = { greatsword: 'pesada', axe: 'pesada', execaxe: 'pesada', spear: 'lanca', twin: 'dupla', sword: 'leve', bonestaff: 'cajado', staff: 'cajado', seerstaff: 'cajado' };
const IDLE = { pesada: POSE.kIdle, lanca: POSE.lIdle, dupla: POSE.cIdle, leve: POSE.sGuard, cajado: POSE.bpIdle };

export function modelo(m) {
  if (m.tipo === 'heroi') {
    // o Reflexo: uma cópia do portador que você escolheu, de olhos vermelhos
    const J = (HEROIS[G.heroi && G.heroi.id] || HEROIS.ysolt).build();
    // o reflexo é escuro, de um violeta frio, como vidro visto de lado
    const troca = new Map();
    J.root.traverse(o => {
      if (!o.isMesh || !o.material || o.material === J.eyeMat || !o.material.color) return;
      let m = troca.get(o.material);
      if (!m) { m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.color.multiplyScalar(.42).lerp(new THREE.Color(0x3a2a5a), .25); if (m.emissive) m.emissive.lerp(new THREE.Color(0x1a0e2a), .6); troca.set(o.material, m); }
      o.material = m;
    });
    J.eyeMat.color.setHex(0xff1a10).multiplyScalar(6); J.eyeBase = new THREE.Color(0xff1a10);
    return J;
  }
  if (m.tipo === 'bispo') return modeloBispo({ olho: m.olho, escala: m.escala, arma: m.arma, casula: m.casula ? tinta(MAT.cloakDark, m.casula) : null });
  const base = MAT[m.armadura || 'steelDark'], arm = m.cor ? tinta(base, m.cor) : base;
  const capa = m.capa ? (m.corCapa ? tinta(MAT[m.capa], m.corCapa) : MAT[m.capa]) : null;
  const J = buildRig({
    armor: arm, armorDS: ds(arm), dark: MAT.steelDark, trim: m.trim === null ? null : MAT[m.trim || 'brass'], cloak: capa, cloakLen: m.capaLen || 1.25, cloakW: m.capaW,
    tabard: m.tabardo, helm: m.elmo || 'hollow', horns: m.chifres, crown: m.coroa, weapon: m.arma || 'greatsword', shield: m.escudo,
    scale: m.escala || 1.5, detail: 1, eye: m.olho || 0xff3a10, eyeK: 5.5, spikes: m.espinhos, pauldron: m.ombreira || 1.15,
    hood: m.capuz ? MAT[m.capuz] : null, veil: m.veu ? MAT[m.veu] : null,
  });
  if (m.asas) asas(J, m.asas, m.asasMat ? MAT[m.asasMat] : MAT.brass);
  if (m.aureola) aureola(J, m.aureola);
  return J;
}

// golpes disponíveis (c = classe da arma, k = ritmo/dano/alcance da receita)
const GOLPES = {
  varrida: (c, k) => A({ wind: .9 * k.r, strike: .24, act: [.05, .2], rec: .9, dmg: 28 * k.d, range: 3.3 * k.a, arc: 2.7, lunge: 1.6, a: c === 'dupla' ? POSE.cAa : POSE.bSweepA, b: c === 'dupla' ? POSE.cAb : POSE.bSweepB }),
  combo: (c, k) => { const b2 = A({ wind: .34 * k.r, strike: .2, act: [.04, .17], rec: .95, dmg: 22 * k.d, range: 2.8 * k.a, arc: 1.6, lunge: 2.8, a: c === 'dupla' ? POSE.cBa : POSE.slash2a, b: c === 'dupla' ? POSE.cBb : POSE.slash2b }); return A({ wind: .6 * k.r, strike: .2, act: [.04, .17], rec: .45, dmg: 20 * k.d, range: 2.8 * k.a, arc: 2.3, lunge: 2.6, a: c === 'dupla' ? POSE.cAa : POSE.slash1a, b: c === 'dupla' ? POSE.cAb : POSE.slash1b, next: b2, nextAt: .2 }); },
  golpe: (c, k) => A({ wind: 1.1 * k.r, strike: .16, act: [.08, .15], rec: 1.15, dmg: 40 * k.d, range: 3.4 * k.a, arc: 1.2, lunge: 2.2, a: POSE.bSlamA, b: POSE.bSlamB, shock: true, heavy: true, ipd: 2.4 * k.a, cool: 2.5 }),
  anel: (c, k) => A({ wind: 1.15 * k.r, strike: .18, act: [.08, .16], rec: 1.3, dmg: 38 * k.d, range: 3.6 * k.a, arc: 1.2, lunge: 2.2, a: POSE.bSlamA, b: POSE.bSlamB, shock: true, ring: true, heavy: true, ipd: 2.5 * k.a, cool: 5.5, max: 6.5, w: 1.1 }),
  estocada: (c, k) => A({ wind: .65 * k.r, strike: .2, act: [.04, .17], rec: .85, dmg: 26 * k.d, range: 3.4 * k.a, arc: 1.0, lunge: 3.6, a: c === 'lanca' ? POSE.lWind : POSE.kThrustA, b: c === 'lanca' ? POSE.lThr : POSE.kThrustB }),
  investida: (c, k) => A({ wind: .8 * k.r, strike: .5, act: [.05, .42], rec: 1.0, dmg: 27 * k.d, range: 2.3, arc: 1.3, dash: 12.5, a: c === 'dupla' ? POSE.cDashA : POSE.kThrustA, b: c === 'dupla' ? POSE.cDashB : POSE.kThrustB, blend: .2, min: 3.6, max: 10.5, cool: 3.8, trail: k.rastro }),
  salto: () => ({ special: 'salto', min: 4.2, max: 15, cool: 6.5, w: 1.2 }),
  orbes: (c, k) => ({ special: 'orbes', min: 2.8, max: 99, cool: 3.8 + (k.nOrbes || 3) * .5, w: 1.4 }),
  chuva: () => ({ special: 'ashrain', min: 0, max: 99, cool: 8.5, w: 1.0 }),
  sumico: () => ({ special: 'vanish', min: 0, max: 99, cool: 7.5, w: .9, when: e => e.hp < e.maxHp * .8 }),
  teleporte: () => ({ special: 'vanish', min: 0, max: 3.4, cool: 6, w: 1.3, when: e => e.hp < e.maxHp * .85 }),
};

export function registrarChefe(id, r) {
  if (KINDS[id]) return id;
  const c = CLASSE[(r.modelo && r.modelo.arma) || (r.modelo && r.modelo.tipo === 'bispo' ? 'bonestaff' : 'greatsword')] || 'pesada';
  const k = { r: r.ritmo || 1, d: r.dano || 1, a: r.alcance || ((r.modelo && r.modelo.escala) || 1.5) / 1.5, rastro: r.rastro, nOrbes: r.nOrbes };
  const atks = r.golpes.map(g => GOLPES[g](c, k));
  const sumico = r.golpes.includes('sumico'), tele = r.golpes.includes('teleporte');
  KINDS[id] = {
    boss: true, name: r.nome, hp: r.vida || 600, r: .45 + .2 * ((r.modelo && r.modelo.escala) || 1.5), idle: r.modelo && r.modelo.tipo === 'heroi' ? null : IDLE[c],
    poiseMax: r.postura || 110, aggro: 40, leash: 99, walk: r.passo || 1.6, run: r.corrida || 2.6, engage: 2.4 * k.a + .5, eyeK: 6, turn: r.giro || 4.5,
    atks, enter: r.entrada || 'walk', phase2At: r.fase2 === false ? 0 : .5, castPose: c === 'cajado' ? POSE.bpRaise : POSE.mHvA,
    ash: { pal: r.paleta || 'fogo', dmg: 24 * k.d }, ringPal: r.paleta || 'fogo', orbes: { n: r.nOrbes || 3, color: r.corOrbe || 0xff7a2a, dmg: 14 * k.d, speed: 8.5, homing: 2.3 },
    blink: tele ? 'away' : (sumico ? 'behind' : null), afterBlink: tele ? 'orbes' : null, ambush: sumico ? GOLPES.combo(c, k) : null,
    blinkSfx: tele ? 'cast' : 'shriek', fase2Txt: r.fase2Txt, roar: c === 'dupla' ? 'shriek' : null, feathers: r.penas,
    model: () => modelo(r.modelo || {}),
  };
  if (r.modelo && r.modelo.tipo === 'heroi') {
    // o Reflexo copia a guarda e o nome de quem você escolheu
    Object.defineProperty(KINDS[id], 'idle', { get: () => (G.heroi || HEROIS.ysolt).poses.guard });
    Object.defineProperty(KINDS[id], 'name', { get: () => `${r.nome} de ${(G.heroi || HEROIS.ysolt).curto}` });
  }
  return id;
}
