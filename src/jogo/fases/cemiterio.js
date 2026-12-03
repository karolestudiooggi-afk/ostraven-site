// Fase 4 — O Cemitério dos Reis
import { isMobile } from '../../motor/util.js';
import { world } from '../../motor/mundo.js';
import { ALTAR, AREA, COVAS, buildCemiterio } from '../../motor/cenarios/cemiterio.js';
import { G } from '../estado.js';
import { SFX } from '../audio.js';
import { shake, showBanner } from '../efeitos.js';
import { clampShapes } from '../fisica.js';
import { ativarChefe, spawnEnemy } from '../inimigos.js';
import { vitoria } from '../fluxo.js';
import { chefeEspera, criarNPCs, fala, updateNPCs, usavelBraseiro } from './comum.js';

let lit = 0, npcs = [], gateK = 0, opening = false, open = false, fight = false;
const PRE = [AREA.campo], POST = [AREA.campo, AREA.portao, AREA.patio];

function abrirPortao() {
  opening = true; SFX.gate(); shake(.3);
  showBanner('O portão do ossário range', 'O Bispo termina a última prece', true, 3.2); G.flashKick = .5;
}

export default {
  id: 4, titulo: 'Fase 4', nome: 'O Cemitério dos Reis',
  desc: 'Além da Cidadela fica a necrópole onde enterraram os reis que juraram antes de você. As chamas dos mausoléus apagaram, e os mortos não ficam mais quietos. No pátio do ossário, um bispo de osso reza para que ninguém acorde — ou para que todos acordem.',
  dica: 'Os orbes do Bispo perseguem você: corra de lado e role quando estiverem perto. Onde o chão tremer, um desenterrado vai subir.',
  fim: ['O ossário se calou', 'Fase 4 concluída'], vitoria: ['O Bispo caiu', 'Os sinos de osso param'],
  fogColor: 0x170e1e, exposure: 1.4, hemi: 1.15, fill: 1.0, moon: 2.8, lightDir: [.25, .9, -.6], spawn: [0, 15.2, Math.PI], introFrom: [0, 4.6, 19.6],
  // necrópole violeta, chamas espectrais verdes
  paleta: { lo: [.09, .04, .11], hi: [.007, .004, .012], glow: [.32, .1, .38], cloudD: [.03, .016, .04], cloudL: [.26, .13, .32], moon: [.92, .84, 1] },
  luzes: { moon: 0xc9a8ff, hemi: [0x5c3e7c, 0x150c19], fill: 0x8c6aaa },
  build() {
    buildCemiterio();
    npcs = criarNPCs([
      { id: 'maeve', x: 2.8, z: 13.5, ry: -2.4, lines: ['Os mortos daqui não descansam. Quando a terra tremer perto de você, recue: algo vai subir.', 'Os Lanceiros alcançam longe, mas a lança demora a voltar. Entre logo depois da estocada.'] },
      { id: 'hrolf', x: -3.0, z: -21, ry: 2.3, lines: ['Três braseiros nos mausoléus. Com os três acesos, o portão do ossário se abre.', 'O Bispo não gosta de briga de perto. Quando ele sumir, procure a marca roxa no chão: é ali que ele volta.'] },
    ]);
    spawnEnemy('oco', 1.4, 7.6, 0);
    spawnEnemy('lanceiro', -1.2, 1.2, 0);
    spawnEnemy('oco', ...COVAS[0], 0, { ambush: true, aggro: 4.4 });
    spawnEnemy('lanceiro', 1.6, -6.4, 0);
    spawnEnemy('incendiario', 6.4, -9.5, -.6, { aggro: 12 });
    spawnEnemy('oco', ...COVAS[1], 0, { ambush: true, aggro: 4.4 });
    if (!isMobile) spawnEnemy('escudeiro', -.4, -17.5, 0);
    spawnEnemy('oco', ...COVAS[2], 0, { ambush: true, aggro: 4.4 });
    spawnEnemy('lanceiro', -1.4, -26.4, 0, { aggro: 8 });
    if (!isMobile) spawnEnemy('lanceiro', 1.6, -27.2, 0, { aggro: 8 });
    spawnEnemy('bispo', ALTAR[0], ALTAR[1] + .6, 0, { arena: [0, -45], visible: true });
    this.usaveis = world.braziers.filter(b => b.tag === 'obj').map(b => usavelBraseiro(b, () => {
      lit++;
      showBanner('Braseiro aceso', lit < 3 ? `Um sino de osso toca ao longe · ${lit} de 3` : 'O último braseiro arde', false, 2.8);
      if (lit === 3) setTimeout(abrirPortao, 2600);
    }));
  },
  bounds(p, r, e) {
    if (fight && e === G.pl) return clampShapes(p, r, [AREA.patio]);
    clampShapes(p, r, open ? POST : PRE);
  },
  objective() {
    const b = G.boss;
    if (b.dead) return 'O ossário está em silêncio';
    if (fight) return 'Derrote o Bispo Ossário';
    if (open) return 'Entre no pátio do ossário';
    return `Acenda os braseiros dos mausoléus · ${lit}/3`;
  },
  fog() { return Math.min(.05, Math.max(.018, .032 - lit * .004 + G.pl.deaths * .002 - (G.boss.dead ? .008 : 0))); },
  intro() { fala('maeve', 'Aqui enterraram os reis que juraram antes de você, {voc}. Nem todos aceitaram o túmulo.'); },
  update(dt, t) {
    updateNPCs(npcs, t);
    if (opening && gateK < 1) {
      gateK = Math.min(1, gateK + dt / 3.2); const a = 1.6 * (1 - (1 - gateK) ** 3);
      for (const l of world.gateLeaves) l.pivot.rotation.y = -l.sx * a;
      if (gateK > .45) open = true;
    }
    world.rune.color.setRGB(.55, .2, .9).multiplyScalar(.5 + .2 * Math.sin(t * 1.4) + (fight ? .5 : 0));
    const pl = G.pl, b = G.boss; if (!pl || G.game !== 'play') return;
    if (open && !b.active && pl.pos.z < -36.2) { fight = true; ativarChefe(b); }
    else if (b.active && !b.dead && !fight && b.state !== 'idle' && pl.pos.z < -35.8) fight = true;
  },
  onBossPhase2(b) {
    for (const [x, z] of [[-5.5, -42], [5.5, -42], [0, -51]]) spawnEnemy('oco', x, z, 0, { ambush: true, summoned: true, aggro: 99, leash: 99 });
  },
  onRespawn() { fight = false; G.eclipseGoal = 0; chefeEspera(9); },
  onBossDead() { fight = false; G.eclipseGoal = 0; vitoria(); },
};
