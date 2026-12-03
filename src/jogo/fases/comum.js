// Peças comuns às fases: braseiros que se acendem, NPCs que falam e o chefe que espera.
import { V } from '../../motor/util.js';
import { scene } from '../../motor/cena.js';
import { addCol, groundY } from '../../motor/mundo.js';
import { G } from '../estado.js';
import { SFX } from '../audio.js';
import { showBanner, sparks, talk } from '../efeitos.js';

// braseiro que a jogadora pode acender (ou usar para descansar)
export function usavelBraseiro(b, onLight) {
  return {
    x: b.x, z: b.z, r: 2.1, b,
    label: () => b.lit ? 'Descansar no braseiro' : 'Acender o braseiro',
    short: () => b.lit ? 'Descansar' : 'Acender',
    act() {
      const pl = G.pl;
      if (!b.lit) { b.set(true); SFX.ignite(); sparks(V(b.x, groundY(b.x, b.z) + 1.3, b.z), 40, 2.5, 0, 1.6); onLight(b); }
      else { showBanner('Você descansa', 'Vida e brasas restauradas', false, 2); SFX.heal(); }
      pl.hp = pl.maxHp; pl.flasks = pl.maxFlasks; pl.check.copy(pl.pos); pl.checkYaw = pl.yaw;
    },
  };
}

// NPCs: [{ ch, x, z, ry, name, lines }]
export function criarNPCs(list) {
  const out = [];
  for (const n of list) {
    n.ch.group.position.set(n.x, groundY(n.x, n.z), n.z); n.ch.group.rotation.y = n.ry; scene.add(n.ch.group); addCol(n.x, n.z, .55);
    out.push(Object.assign(n, { i: 0, shown: false }));
  }
  // limite de luzes: a luz fria do cristal da vidente sai
  const rm = []; out.forEach(n => n.ch.group.traverse(o => { if (o.isPointLight && o.color.b > o.color.r) rm.push(o); })); rm.forEach(o => o.parent.remove(o));
  return out;
}
export function updateNPCs(npcs, t) {
  const pl = G.pl;
  for (const n of npcs) {
    n.ch.update(t);
    if (G.game !== 'play' || !pl) continue;
    const d = Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z);
    if (d < 3.4 && !n.shown) { n.shown = true; talk(n.name, n.lines[n.i % n.lines.length]); n.i++; }
    if (d > 5) n.shown = false;
  }
}

// depois de uma queda o chefe volta ao centro e espera você se aproximar
export function chefeEspera(aggro = 11) {
  const b = G.boss; if (!b || !b.active || b.dead) return;
  b.state = 'idle'; b.aggro = aggro; b.st = 0;
}
