// Fase 5 — O Pico da Lua Rachada (a última da demonstração)
import { isMobile } from '../../motor/util.js';
import { world } from '../../motor/mundo.js';
import { BARREIRA_Z, CAMINHO, PLATO, altura, buildPico } from '../../motor/cenarios/pico.js';
import { G } from '../estado.js';
import { SFX } from '../audio.js';
import { shake, showBanner } from '../efeitos.js';
import { clampShapes } from '../fisica.js';
import { ativarChefe, spawnEnemy } from '../inimigos.js';
import { vitoria } from '../fluxo.js';
import { chefeEspera, criarNPCs, fala, updateNPCs, usavelBraseiro } from './comum.js';

let lit = 0, npcs = [], barK = 1, sumindo = false, aberto = false, fight = false;
const ANTES = CAMINHO.filter(c => c.z > BARREIRA_Z + 1.6), TUDO = [...CAMINHO, PLATO];

function abrir() {
  sumindo = true; SFX.eclipse(); shake(.3); G.flashKick = .8;
  showBanner('A lua responde aos faróis', 'A barreira de luar se desfaz', false, 3.2);
}

export default {
  id: 5, titulo: 'Fase 5', nome: 'O Pico da Lua Rachada',
  desc: 'No topo do mundo, a lua rachada quase encosta na montanha. Acenda os três faróis da trilha para desfazer a barreira de luar e subir ao observatório — onde o Arauto da Lua guarda a rachadura de onde caiu a cinza.',
  dica: 'Quando o Arauto saltar, um círculo dourado marca onde ele vai cair: saia de dentro. Os feixes de luar sobem dos círculos no chão.',
  fim: ['A lua está em silêncio', 'Fase 5 concluída'], vitoria: ['O Arauto caiu', 'A rachadura da lua se fecha'],
  fogColor: 0x29231f, exposure: 1.32, hemi: 1.1, fill: 1.0, moon: 3.4, lightDir: [.25, .85, .5], spawn: [0, 15.6, Math.PI], introFrom: [0, 5.5, 21],
  // cume dourado: céu índigo no alto, horizonte quente e uma lua enorme
  paleta: { lo: [.17, .12, .07], hi: [.01, .012, .03], glow: [.6, .42, .18], cloudD: [.05, .045, .05], cloudL: [.5, .4, .26], moon: [1, .93, .72], moonR: .13 },
  luzes: { moon: 0xffe2b8, hemi: [0x8a7c6c, 0x1c1814], fill: 0xb89a7a },
  build() {
    buildPico();
    npcs = criarNPCs([
      { id: 'oderic', x: 3.4, z: 13.2, ry: -2.3, lines: ['Três faróis na trilha. Acesos, eles abrem a passagem para o observatório.', 'O caminho é estreito e a queda é longa. Lute no meio da trilha.'] },
      { id: 'maeve', x: -3.6, z: -21.4, ry: 2.4, lines: ['O Arauto salta e cai como uma estrela. Quando o círculo dourado aparecer, saia de dentro.', 'Esta é a última vigília da demonstração. Vá, {voc}.'] },
    ]);
    const E = (k, x, z, y = 0, o) => spawnEnemy(k, x, z, y, o);
    E('lanceiro', 2.4, 8.2); E('oco', -1.4, 4.4); E('escudeiro', 1.6, -1.2);
    E('incendiario', -3.2, -6.6, .5, { aggro: 12 }); E('lanceiro', 2.2, -9.8);
    if (!isMobile) E('oco', -1.2, -13.4);
    E('incendiario', 3.4, -18.2, -.5, { aggro: 12 }); E('elite', 0, -23.6, 0, { aggro: 8.5 });
    spawnEnemy('arauto', 0, PLATO.z - 4, 0, { arena: [PLATO.x, PLATO.z], perch: 11, visible: true });
    this.usaveis = world.braziers.filter(b => b.tag === 'obj').map(b => usavelBraseiro(b, () => {
      lit++;
      showBanner('Farol aceso', lit < 3 ? `A lua brilha mais forte · ${lit} de 3` : 'O último farol arde', false, 2.8);
      if (lit === 3) setTimeout(abrir, 2600);
    }));
  },
  bounds(p, r, e) {
    if (fight && e === G.pl) return clampShapes(p, r, [PLATO]);
    clampShapes(p, r, aberto ? TUDO : ANTES);
  },
  objective() {
    const b = G.boss;
    if (b.dead) return 'A lua está em silêncio';
    if (fight) return 'Derrote o Arauto da Lua';
    if (aberto) return 'Suba até o observatório';
    return `Acenda os faróis da trilha · ${lit}/3`;
  },
  fog() { return Math.min(.045, Math.max(.014, .026 - lit * .003 + G.pl.deaths * .002 - (G.boss.dead ? .006 : 0))); },
  intro() { fala('oderic', 'Chegamos ao topo do mundo, {voc}. Daqui dá para ouvir a lua rachando.'); },
  update(dt, t) {
    updateNPCs(npcs, t);
    if (sumindo && barK > 0) { barK = Math.max(0, barK - dt / 2.5); world.barreira.mat.uniforms.uA.value = barK; if (barK < .5) aberto = true; if (barK <= 0) world.barreira.mesh.visible = false; }
    const pl = G.pl, b = G.boss; if (!pl || G.game !== 'play') return;
    const dentro = Math.hypot(pl.pos.x - PLATO.x, pl.pos.z - PLATO.z) < PLATO.r - 1.5;
    if (aberto && !b.active && dentro) { fight = true; ativarChefe(b); }
    else if (b.active && !b.dead && !fight && b.state !== 'idle' && dentro) fight = true;
  },
  onRespawn() { fight = false; G.eclipseGoal = 0; chefeEspera(10); },
  onBossDead() { fight = false; G.eclipseGoal = 0; vitoria(); },
};
