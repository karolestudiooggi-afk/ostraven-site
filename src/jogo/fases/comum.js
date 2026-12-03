// Peças comuns às fases: braseiros que se acendem, NPCs que falam e o chefe que espera.
import { V } from '../../motor/util.js';
import { scene } from '../../motor/cena.js';
import { addCol, groundY, world } from '../../motor/mundo.js';
import { buildExecutioner, buildKnight, buildMonk, buildSeer } from '../../motor/personagens.js';
import { G } from '../estado.js';
import { SFX } from '../audio.js';
import { showBanner, sparks, talk } from '../efeitos.js';
import { HEROIS } from '../herois.js';

// braseiro que a jogadora pode acender (ou usar para descansar)
export function usavelBraseiro(b, onLight, nome = ['o braseiro', 'no braseiro']) {
  return {
    x: b.x, z: b.z, r: 2.1, b,
    label: () => b.lit ? `Descansar ${nome[1]}` : `Acender ${nome[0]}`,
    short: () => b.lit ? 'Descansar' : 'Acender',
    act() {
      const pl = G.pl;
      if (!b.lit) { b.set(true); SFX.ignite(); sparks(V(b.x, groundY(b.x, b.z) + 1.3, b.z), 40, 2.5, 0, 1.6); onLight(b); }
      else { showBanner('Você descansa', 'Vida e brasas restauradas', false, 2); SFX.heal(); }
      pl.hp = pl.maxHp; pl.flasks = pl.maxFlasks; pl.check.copy(pl.pos); pl.checkYaw = pl.yaw;
    },
  };
}

// ---------- NPCs ----------
// Os outros portadores esperam pelo caminho. Quem você escolheu para jogar não aparece
// como NPC: no lugar dele fica a Dama Ysolt, com as mesmas dicas.
const MODELOS = { ysolt: buildKnight, oderic: buildMonk, maeve: buildSeer, hrolf: buildExecutioner };
let NPCS = [];
const quem = id => (G.heroi && G.heroi.id === id) ? 'ysolt' : id;

function vestir(n) {
  const id = quem(n.id);
  if (n.shownId === id) return;
  if (n.ch) {
    // as luzes do modelo antigo ficam na cena apagadas (trocar a quantidade de luzes recompila tudo)
    n.ch.group.traverse(o => { if (o.isPointLight) { const i = world.fires.findIndex(f => f.L === o); if (i >= 0) world.fires.splice(i, 1); o.intensity = 0; } });
    const lights = []; n.ch.group.traverse(o => { if (o.isPointLight) lights.push(o); }); lights.forEach(l => scene.attach(l));
    scene.remove(n.ch.group);
  }
  n.ch = MODELOS[id](); n.shownId = id; n.name = HEROIS[id].npc;
  n.ch.group.position.set(n.x, groundY(n.x, n.z), n.z); n.ch.group.rotation.y = n.ry; scene.add(n.ch.group);
  // limite de luzes: a luz fria do cristal da vidente sai
  const rm = []; n.ch.group.traverse(o => { if (o.isPointLight && o.color.b > o.color.r) rm.push(o); }); rm.forEach(o => o.parent.remove(o));
}
// [{ id, x, z, ry, lines }]
export function criarNPCs(list) {
  NPCS = list.map(n => Object.assign(n, { i: 0, shown: false, ch: null, shownId: null }));
  for (const n of NPCS) { addCol(n.x, n.z, .55); vestir(n); }
  return NPCS;
}
export function refazerNPCs() { for (const n of NPCS) vestir(n); }
export function updateNPCs(npcs, t) {
  const pl = G.pl;
  for (const n of npcs) {
    n.ch.update(t);
    if (G.game !== 'play' || !pl) continue;
    const d = Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z);
    if (d < 3.4 && !n.shown) { n.shown = true; talk(n.name, n.lines[n.i % n.lines.length].replace('{voc}', G.heroi.vocativo)); n.i++; }
    if (d > 5) n.shown = false;
  }
}
// fala de abertura: se quem fala é o próprio portador escolhido, quem fala é a Ysolt
export function fala(id, texto, atraso = 2200) { setTimeout(() => talk(HEROIS[quem(id)].npc, texto.replace('{voc}', G.heroi.vocativo)), atraso); }

// depois de uma queda o chefe volta ao centro e espera você se aproximar
export function chefeEspera(aggro = 11) {
  const b = G.boss; if (!b || !b.active || b.dead) return;
  b.state = 'idle'; b.aggro = aggro; b.st = 0;
}
