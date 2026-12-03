// Fábrica de fases: transforma uma receita (mapa, bioma, cores, inimigos, chefe, falas) numa fase jogável.
// Todas seguem o mesmo ritmo das primeiras: acender os braseiros, abrir a passagem e enfrentar o chefe.
import { R as rnd, V, isMobile } from '../../motor/util.js';
import { groundY, world } from '../../motor/mundo.js';
import { gerarCenario, poca } from '../../motor/cenarios/gerador.js';
import { G } from '../estado.js';
import { SFX } from '../audio.js';
import { shake, showBanner, sparks } from '../efeitos.js';
import { clampShapes, insideShapes } from '../fisica.js';
import { ativarChefe, spawnEnemy } from '../inimigos.js';
import { registrarChefe } from '../chefes.js';
import { hurtPlayer } from '../jogadora.js';
import { vitoria } from '../fluxo.js';
import { chefeEspera, criarNPCs, fala, updateNPCs, usavelBraseiro } from './comum.js';

export function criarFase(R) {
  let C = null, lit = 0, npcs = [], k = 0, abrindo = false, aberto = false, fight = false, pocas = [], dotT = 0, guardas = false;
  const T = R.textos, N = R.cenario.braseiros || 3, NV = R.nevoa || [.03, .014, .05];
  const chefe = registrarChefe(R.chefe.id, R.chefe);

  function abrir() {
    abrindo = true; shake(.3); G.flashKick = .6;
    (C.barreira.tipo === 'luz' ? SFX.eclipse : SFX.gate)();
    showBanner(T.abre[0], T.abre[1], true, 3.2);
  }

  const F = {
    id: R.id, titulo: `Fase ${R.id}`, nome: R.nome, desc: R.desc, dica: R.dica, fim: R.fim, vitoria: R.vitoria,
    ...R.visual, spawn: [0, 0, 0], introFrom: [0, 5, 0],
    build() {
      C = gerarCenario(R.cenario);
      F.spawn = C.spawn; F.introFrom = C.intro; if (C.agua != null) F.water = C.agua;
      // NPCs: um logo no começo, outro perto da passagem
      npcs = criarNPCs(R.npcs.map((n, i) => ({ ...n, x: C.npcs[i][0], z: C.npcs[i][1], ry: C.npcs[i][2] })));
      // inimigos pelo caminho ('!' = sai da terra quando você chega perto)
      const L = R.inimigos;
      C.inimigos.forEach(([x, z], i) => {
        if (isMobile && i % 4 === 3) return;
        let kind = L[i % L.length], amb = kind[0] === '!'; if (amb) kind = kind.slice(1);
        spawnEnemy(kind, x, z, rnd(-.4, .4) + C.spawn[2] + Math.PI, amb ? { ambush: true, aggro: 4.4 } : { aggro: kind === 'incendiario' || kind === 'gelido' ? 12 : undefined });
      });
      // o chefe espera no centro da arena, de frente para a entrada
      const A = C.arena, ent = C.barreira, ry = Math.atan2(ent.x - A.x, ent.z - A.z);
      spawnEnemy(chefe, A.x - Math.sin(ry) * 3, A.z - Math.cos(ry) * 3, ry, { arena: [A.x, A.z], visible: true });
      // poças que ferem (pântano, minas…)
      if (R.pocas) {
        const P = R.pocas; let n = 0, t = 0;
        while (n < P.n && t++ < 400) {
          const [x, z] = C.inimigos.length ? [rnd(-14, 14) + (C.spawn[0] + A.x) / 2, rnd(A.z + A.r + 3, C.spawn[1] - 4)] : [0, 0];
          if (!C.antes.some(s => s.t === 'rect' ? x > s.x0 + 1 && x < s.x1 - 1 && z > s.z0 + 2 && z < s.z1 - 2 : Math.hypot(x - s.x, z - s.z) < s.r - 1.2)) continue;
          if (C.braseiros.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 3.2) || C.npcs.some(([nx, nz]) => Math.hypot(x - nx, z - nz) < 3) || Math.hypot(x - C.spawn[0], z - C.spawn[1]) < 5) continue;
          if (pocas.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 3)) continue;
          const r = rnd(1.1, 1.8); pocas.push({ x, z, r, m: poca(x, groundY(x, z), z, r, P.cor) }); n++;
        }
      }
      F.usaveis = world.braziers.filter(b => b.tag === 'obj').map(b => usavelBraseiro(b, () => {
        lit++;
        showBanner(T.aceso, lit < N ? `${T.eco} · ${lit} de ${N}` : T.ultimo, false, 2.8);
        if (lit === N) setTimeout(abrir, 2600);
      }, T.item));
      if (R.build) R.build(C);
    },
    bounds(p, r, e) {
      if ((fight && e === G.pl) || (e && e === G.boss)) return clampShapes(p, r, [C.arena]);
      clampShapes(p, r, aberto ? C.tudo : C.antes);
    },
    // a câmera não atravessa muros nem paliçadas: fica dentro da área andável
    // se o ponto ideal cair fora, ela chega mais perto pela mesma linha de visão (e sobe um pouco)
    camClamp(p) {
      const S = fight ? [C.arena] : (aberto ? C.tudo : C.antes), o = G.pl.pos;
      if (insideShapes(p.x, p.z, S, .15)) return;
      const dx = p.x - o.x, dz = p.z - o.z, L = Math.hypot(dx, dz) || 1; let lo = 0, hi = 1;
      for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (insideShapes(o.x + dx * m, o.z + dz * m, S, .15)) lo = m; else hi = m; }
      lo = Math.max(lo, Math.min(1, 1.7 / L)); // nunca cola na nuca: no mínimo 1,7 m atrás
      p.x = o.x + dx * lo; p.z = o.z + dz * lo; p.y += (1 - lo) * .8;
    },
    objective() {
      const b = G.boss;
      if (b.dead) return T.paz;
      if (fight) return `Derrote ${R.chefe.curto}`;
      if (aberto) return T.entrar;
      return `${T.objetivo} · ${lit}/${N}`;
    },
    fog() { return Math.min(NV[2], Math.max(NV[1], NV[0] - lit * .003 + G.pl.deaths * .002 - (G.boss.dead ? .007 : 0))); },
    intro() { fala(R.npcs[0].id, R.abertura); },
    update(dt, t) {
      updateNPCs(npcs, t);
      if (abrindo && k < 1) { k = Math.min(1, k + dt / 3); C.barreira.anima(k); if (k > .45) aberto = true; }
      const pl = G.pl, b = G.boss; if (!pl || G.game !== 'play') return;
      const A = C.arena, dentro = Math.hypot(pl.pos.x - A.x, pl.pos.z - A.z) < A.r - 1.5;
      if (aberto && !b.active && dentro) { fight = true; ativarChefe(b); }
      else if (b.active && !b.dead && !fight && b.state !== 'idle' && dentro) fight = true;
      // guarda do chefe: entram na arena junto com ele
      if (fight && !guardas && R.chefe.guardas && !b.dead) {
        guardas = true;
        R.chefe.guardas.forEach((kind, i) => { const s = i % 2 ? 1 : -1, a = Math.atan2(pl.pos.x - A.x, pl.pos.z - A.z) + Math.PI + s * .9; const x = A.x + Math.sin(a) * 4.5, z = A.z + Math.cos(a) * 4.5; spawnEnemy(kind, x, z, a + Math.PI, { summoned: true, aggro: 99, leash: 99, visible: true }); sparks(V(x, groundY(x, z) + 1, z), 30, 2.5, 1, 1); });
        SFX.appear(); showBanner(R.chefe.guardasTxt || 'A guarda entra na arena', '', false, 2);
      }
      // dano das poças: um pouco a cada meio segundo, sem bloqueio
      dotT -= dt;
      if (pocas.length && dotT <= 0 && !pl.dead && !pl.inv) {
        const p = pocas.find(q => Math.hypot(pl.pos.x - q.x, pl.pos.z - q.z) < q.r * .85);
        if (p) { dotT = .5; hurtPlayer(R.pocas.dano || 5, { pos: V(pl.pos.x, 0, pl.pos.z + .01) }, { unblockable: true, leve: true }); sparks(V(pl.pos.x, pl.pos.y + .3, pl.pos.z), 6, 1.2, 1, .4); }
      }
      if (R.update) R.update(dt, t, C);
    },
    onBossPhase2(b) {
      const A = C.arena, inv = R.chefe.invoca || [];
      inv.forEach((kind, i) => { const a = i / inv.length * Math.PI * 2 + .6, r = A.r * .55; spawnEnemy(kind, A.x + Math.sin(a) * r, A.z + Math.cos(a) * r, 0, { ambush: true, summoned: true, aggro: 99, leash: 99 }); });
    },
    onRespawn() { fight = false; guardas = false; G.eclipseGoal = 0; chefeEspera(10); },
    onBossDead() { fight = false; G.eclipseGoal = 0; vitoria(); },
  };
  return F;
}
