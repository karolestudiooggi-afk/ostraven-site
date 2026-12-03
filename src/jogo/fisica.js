// Física simples: entidades, colisão com círculos, limites da fase e acerto em arco.
import { R, V } from '../motor/util.js';
import { scene } from '../motor/cena.js';
import { COLLIDERS, groundY } from '../motor/mundo.js';
import { G, all, angDiff, dist, facing } from './estado.js';
import { P } from './rig.js';

export function makeEnt(J, o) {
  scene.add(J.root);
  return Object.assign({
    J, pos: V(o.x, groundY(o.x, o.z), o.z), yaw: o.yaw || 0, r: o.r || .42, hp: o.hp, maxHp: o.hp, state: 'idle', st: 0, phase: R(0, 6), spd: 0,
    dead: false, gone: false, home: V(o.x, 0, o.z), homeYaw: o.yaw || 0, kind: o.kind, pose: P({}), flash: 0, hitSet: new Set(), cd: 0, deadT: 0, kb: V(), airY: 0,
  }, o.extra || {});
}

// Mantém o ponto dentro da união de retângulos e círculos (com folga r).
export function clampShapes(p, r, shapes) {
  let best = null, bd = 1e9;
  for (const s of shapes) {
    let x, z;
    if (s.t === 'rect') { x = Math.min(s.x1 - r, Math.max(s.x0 + r, p.x)); z = Math.min(s.z1 - r, Math.max(s.z0 + r, p.z)); }
    else { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r - r; if (d <= m) return; x = s.x + dx / d * m; z = s.z + dz / d * m; }
    const d = Math.hypot(p.x - x, p.z - z); if (d < 1e-6) return;
    if (d < bd) { bd = d; best = [x, z]; }
  }
  if (best) { p.x = best[0]; p.z = best[1]; }
}
export const insideShapes = (x, z, shapes, pad = 0) => shapes.some(s => s.t === 'rect' ? x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad : Math.hypot(x - s.x, z - s.z) < s.r + pad);

export function collide(e) {
  const p = e.pos;
  if (!e.ghost) for (const c of COLLIDERS) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = e.r + c.r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
  for (const o of all()) {
    if (o === e || o.dead || o.gone || o.ghost) continue;
    const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = Math.hypot(dx, dz), m = e.r + o.r;
    if (d < m && d > 1e-4) { const k = (m - d) * (e.boss ? .1 : .5); p.x += dx / d * k; p.z += dz / d * k; }
  }
  if (G.fase && G.fase.bounds) G.fase.bounds(p, e.r, e);
}
// altura da superfície (chão ou lâmina d'água), para marcas e anéis ficarem visíveis
export const surfY = (x, z) => Math.max(groundY(x, z), (G.fase && G.fase.water) || -1e9);
export function moveEnt(e, dx, dz) { e.pos.x += dx; e.pos.z += dz; collide(e); }
export function inArc(att, tgt, range, arc) {
  const d = dist(att, tgt); if (d > range + tgt.r) return false;
  return Math.abs(angDiff(att.yaw, facing(att, tgt))) < arc / 2 || d < tgt.r + .35;
}
