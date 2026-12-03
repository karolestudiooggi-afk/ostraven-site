// Fase 2 — A Ponte dos Enforcados
import { world } from '../../motor/mundo.js';
import { AREA, GALLOWS_Z, PERCH_Y, buildPonte } from '../../motor/cenarios/ponte.js';
import { G } from '../estado.js';
import { SFX } from '../audio.js';
import { shake, showBanner } from '../efeitos.js';
import { clampShapes } from '../fisica.js';
import { ativarChefe, spawnEnemy } from '../inimigos.js';
import { vitoria } from '../fluxo.js';
import { chefeEspera, criarNPCs, fala, updateNPCs, usavelBraseiro } from './comum.js';

let lit = 0, npcs = [], gateK = 0, gateOpening = false, gateOpen = false, fight = false;
const PRE = [AREA.start, AREA.deckA, AREA.bastA, AREA.bastB, AREA.passA, AREA.passB];
const POST = [...PRE, AREA.deckB, AREA.arena];

function openGate() {
  gateOpening = true; SFX.gate(); shake(.25);
  showBanner('A grade se ergue', 'O caminho até o patíbulo está aberto', false, 3);
}

export default {
  id: 2, titulo: 'Fase 2', nome: 'A Ponte dos Enforcados',
  desc: 'Além do Arco, a única estrada para a Cidadela atravessa o abismo por uma ponte de forcas. A grade do portão só se ergue com os braseiros dos dois bastiões acesos — e, no fim da ponte, a Corva da Forca espera empoleirada.',
  dica: 'Escudeiros aparam golpes leves de frente: use o golpe forte para quebrar o escudo, ou ataque pelos lados.',
  fim: ['A ponte está livre', 'Fase 2 concluída'], vitoria: ['A forca está vazia', 'A Corva caiu'],
  fogColor: 0x1d0f0b, exposure: 1.36, hemi: 1.05, fill: 1.1, moon: 2.9, lightDir: [-.35, .85, -.6],
  // crepúsculo de brasa: céu avermelhado, luz âmbar, névoa de fumaça
  paleta: { lo: [.13, .05, .03], hi: [.014, .006, .009], glow: [.45, .14, .05], cloudD: [.035, .018, .014], cloudL: [.36, .17, .09], moon: [1, .76, .52] },
  luzes: { moon: 0xffb27a, hemi: [0x6a4234, 0x1c1008], fill: 0xa06a56 }, spawn: [0, 11.5, Math.PI], introFrom: [0, 5, 21],
  build() {
    buildPonte();
    npcs = criarNPCs([
      { id: 'maeve', x: 3.4, z: 9.2, ry: -2.3, lines: ['Os Escudeiros aparam o golpe leve. Golpe forte (F) quebra o escudo — ou dê a volta e ataque pelo lado.', 'Os Incendiários atiram brasas de longe. Corra até eles, ou se esconda atrás da pedra.'] },
      { id: 'oderic', x: -6.6, z: -7.4, ry: 2.2, lines: ['Cada bastião guarda um braseiro. Com os dois acesos, a grade do portão sobe.', 'Quando a Corva sumir em penas, escute o grito: ela volta pelas suas costas. Role assim que ouvir.'] },
    ]);
    spawnEnemy('oco', 1.4, -1.5, .2);
    spawnEnemy('escudeiro', -.3, -6.4, 0);
    spawnEnemy('incendiario', 4.3, -18.7, -.5, { aggro: 14 });
    spawnEnemy('oco', -1.6, -13.5, .3);
    spawnEnemy('escudeiro', 1.2, -20.2, 0);
    spawnEnemy('incendiario', -1.8, -21.4, .3, { aggro: 11 });
    spawnEnemy('elite', 0, -33, 0, { aggro: 9 });
    spawnEnemy('corva', 0, GALLOWS_Z + .1, 0, { arena: [0, -47.5], perch: PERCH_Y, visible: true });
    this.usaveis = world.braziers.filter(b => b.tag === 'obj').map(b => usavelBraseiro(b, () => {
      lit++;
      showBanner('Braseiro aceso', lit < 2 ? `A corrente da grade estremece · ${lit} de 2` : 'As correntes rangem', false, 2.8);
      if (lit === 2) setTimeout(openGate, 2600);
    }));
  },
  bounds(p, r, e) {
    if (fight && e === G.pl) return clampShapes(p, r, [AREA.arena]);
    clampShapes(p, r, gateOpen ? POST : PRE);
  },
  objective() {
    const b = G.boss;
    if (b.dead) return 'A ponte está livre';
    if (fight) return 'Derrote a Corva da Forca';
    if (gateOpen) return 'Atravesse a ponte até o patíbulo';
    return `Acenda os braseiros dos bastiões · ${lit}/2`;
  },
  fog() { return Math.min(.055, Math.max(.02, .036 - lit * .005 + G.pl.deaths * .002 - (G.boss.dead ? .008 : 0))); },
  intro() { fala('maeve', 'A ponte guarda os que tentaram fugir da Cidadela, {voc}. Olhe para eles e siga em frente.'); },
  update(dt, t) {
    updateNPCs(npcs, t);
    if (gateOpening && gateK < 1) { gateK = Math.min(1, gateK + dt / 3.6); world.portcullis.position.y = 5.4 * (1 - (1 - gateK) ** 2); if (gateK > .45) gateOpen = true; }
    const pl = G.pl, b = G.boss; if (!pl || G.game !== 'play') return;
    if (gateOpen && !b.active && pl.pos.z < -40.6) { fight = true; ativarChefe(b); }
    else if (b.active && !b.dead && !fight && b.state !== 'idle' && pl.pos.z < -40.2) fight = true;
    if (b.dead) fight = false;
  },
  menuCam(t, cam) { const a = Math.sin(t * .05) * .5; cam.position.set(Math.sin(a) * 10, 4.2 + Math.sin(t * .2) * .3, 12 + Math.cos(a) * 4); cam.lookAt(0, 1.4, -16); },
  onRespawn() { fight = false; chefeEspera(8.5); },
  onBossDead() { fight = false; vitoria(); },
  get bossFight() { return fight; },
};
