// Fase 1 — O Campo dos Juramentos
import * as THREE from 'three';
import { buildWorld, groundY, world } from '../../motor/mundo.js';
import { buildExecutioner, buildMonk, buildSeer } from '../../motor/personagens.js';
import { G } from '../estado.js';
import { SFX } from '../audio.js';
import { shake, showBanner, talk } from '../efeitos.js';
import { ativarChefe, spawnEnemy } from '../inimigos.js';
import { vitoria } from '../fluxo.js';
import { chefeEspera, criarNPCs, updateNPCs, usavelBraseiro } from './comum.js';

const OBJ = [[-6.4, 7.2], [10.6, -1.6], [-9.3, -4.6]];
const kingBase = new THREE.Color(0xff1a10), runeBase = new THREE.Color(0xb3121c);
let lit = 0, runePulse = 0, npcs = [], altar = [];

function awaken() {
  altar.forEach(b => b.set(true)); runePulse = 1.6; SFX.ignite(); shake(.3);
  showBanner('O Arco desperta', 'O Carcereiro vem', true, 3.2); G.flashKick = 1;
  const b = G.boss; b.pos.set(0, groundY(0, -10.5), -10.5); b.yaw = 0; ativarChefe(b);
}

export default {
  id: 1, titulo: 'Fase 1', nome: 'O Campo dos Juramentos',
  desc: 'A névoa de cinza tomou o campo onde os cavaleiros fincaram suas espadas. Como Dama Ysolt, acenda os três braseiros para empurrar a névoa — e esteja pronta para o que guarda o Arco de Vésper.',
  dica: 'Os Ocos erguem a lâmina antes de golpear: quando o losango vermelho acender sobre a cabeça deles, esquive.',
  fim: ['O Arco está livre', 'Fase 1 concluída'], vitoria: ['Vigília cumprida', 'O Carcereiro caiu'],
  fogColor: 0x0b0d12, exposure: 1.28, spawn: [0, 14, Math.PI], introFrom: [0, 7, 25],
  build() {
    buildWorld({
      braziers: [[-2.35, .4, 1.25, false, false, 'altar'], [2.35, .4, 1.25, true, false, 'altar'], ...OBJ.map(([x, z]) => [x, groundY(x, z), z, true, false, 'obj'])],
      clear: [[0, 14, 3.5], [0, 9, 2.5], [-6.4, 7.2, 1.8], [10.6, -1.6, 1.8], [-9.3, -4.6, 1.8], [-6.9, 5.6, 1.5], [9.2, -.2, 1.5], [12, -3.2, 1.5], [-11.2, -3.4, 1.5], [-8, -2.8, 1.5], [6.8, 5.2, 1.5]],
    });
    npcs = criarNPCs([
      { ch: buildMonk(), x: -7.6, z: 2.6, ry: .75, name: 'Irmão Oderic', lines: ['Os braseiros afastam a cinza. Acenda os três e o Arco vai se abrir.', 'Chegue perto de um braseiro e aperte E. Sua lâmina ainda guarda uma brasa.'] },
      { ch: buildSeer(), x: 7.8, z: 2.2, ry: -.8, name: 'Maeve', lines: ['Os Ocos erguem a lâmina antes de golpear. Quando o sinal vermelho acender, esquive.', 'O que espera no Arco não cai com pressa. Espere o golpe dele passar.'] },
      { ch: buildExecutioner(), x: -8.5, z: -6, ry: .55, name: 'Hrolf', lines: ['Golpe forte quebra a guarda. Mas deixa você aberta — escolha a hora.', 'Se o fôlego acabar, você não defende nada.'] },
    ]);
    [[-6.9, 5.6, 2.2], [9.2, -.2, -1.2], [12, -3.2, -.4], [-8, -2.8, 2.4], [-11.2, -3.4, 1.4], [6.8, 5.2, 3.6]].forEach(([x, z, y]) => spawnEnemy('oco', x, z, y));
    spawnEnemy('carcereiro', 0, -10.5, 0, { arena: [0, -2.5] });
    altar = world.braziers.filter(b => b.tag === 'altar');
    this.usaveis = world.braziers.filter(b => b.tag === 'obj').map(b => usavelBraseiro(b, () => {
      lit++;
      showBanner('Braseiro aceso', lit < 3 ? `A névoa recua · ${lit} de 3` : 'O último braseiro arde', false, 2.8);
      if (lit === 3) setTimeout(awaken, 3200);
    }));
  },
  bounds(p) {
    const cz = p.z + 1, d = Math.hypot(p.x, cz), R0 = 22.5;
    if (d > R0) { p.x *= R0 / d; p.z = cz * R0 / d - 1; }
    if (p.z < -12.5) p.z = -12.5;
  },
  objective() { const b = G.boss; return b.dead ? 'O Arco está livre' : b.active ? 'Derrote o Carcereiro do Arco' : `Acenda os braseiros · ${lit}/3`; },
  fog() { return Math.min(.06, Math.max(.02, .042 - lit * .007 + G.pl.deaths * .003 - (G.boss.dead ? .01 : 0))); },
  intro() { setTimeout(() => talk('Irmão Oderic', 'Dama Ysolt… os braseiros apagaram. Sem eles, a cinza engole o campo.'), 2200); },
  update(dt, t) {
    updateNPCs(npcs, t);
    runePulse *= Math.exp(-dt * .5); world.rune.color.copy(runeBase).multiplyScalar(.2 + .07 * Math.sin(t * 1.3) + runePulse);
    world.kingEyes.color.copy(kingBase).multiplyScalar(3.5 + Math.sin(t * .8) * .8 + (G.boss.active && !G.boss.dead ? 2 : 0));
  },
  menuCam(t, cam) { const a = t * .05; cam.position.set(Math.sin(a) * 9, 3.2 + Math.sin(t * .2) * .3, 9 + Math.cos(a) * 6); cam.lookAt(0, 1.6, -2); },
  onRespawn() { chefeEspera(11); },
  onBossDead() { vitoria(); },
};
