// Estado compartilhado do jogo e utilidades de ângulo/distância.
export const G = {
  now: 0,              // relógio do jogo (para com a pausa e desacelera com hit-stop)
  game: 'menu',        // menu | play | pause | end
  assist: false,       // modo assistido
  fase: null,          // definição da fase carregada
  pl: null,            // jogadora
  enemies: [],         // inimigos comuns (inclui invocados)
  boss: null,          // chefe da fase
  lockT: null,         // alvo travado
  hitStop: 0, slowT: 0, shakeK: 0, hurtK: 0, flashKick: 0, runePulse: 0, fadeT: 0, deadT: 0,
  tStart: 0, tEnd: 0,
  cam: { yaw: Math.PI, pitch: .3, dist: 4.6 },
  camera: null,
  isTouch: false,
};

export const TAU = Math.PI * 2;
export const $ = s => document.querySelector(s);
export const angDiff = (a, b) => ((b - a + Math.PI * 3) % TAU) - Math.PI;
export const turnTo = (a, b, k) => a + angDiff(a, b) * Math.min(1, k);
export const easeIO = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
export const facing = (a, b) => Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
export const dist = (a, b) => Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
export const all = () => [G.pl, ...G.enemies, ...(G.boss && G.boss.active ? [G.boss] : [])];
export const enemiesAlive = () => [...G.enemies, ...(G.boss && G.boss.active ? [G.boss] : [])].filter(e => !e.dead && !e.gone);

// Ciclo de passos procedural (pernas, balanço do corpo, respiração).
export function locoFor(e, dt, sn) {
  if (sn > .02) e.phase += dt * (3.2 + sn * 3.6);
  const a = Math.min(1, sn), s = Math.sin(e.phase), idle = (1 - a) * Math.sin(G.now * 1.6 + e.home.x) * .008;
  return {
    thL: -s * .62 * a, thR: s * .62 * a,
    knL: .08 + Math.max(0, Math.sin(e.phase + 1.7)) * a, knR: .08 + Math.max(0, Math.sin(e.phase + 1.7 + Math.PI)) * a,
    bob: Math.abs(Math.cos(e.phase)) * .04 * a + idle, lean: .05 * a + (sn > 1.3 ? .1 : 0), sway: s * .03 * a,
  };
}

// Preferências guardadas no navegador.
export const pref = {
  get(k, d) { try { const v = localStorage.getItem('ostraven-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ostraven-' + k, JSON.stringify(v)); } catch (e) { } },
};
