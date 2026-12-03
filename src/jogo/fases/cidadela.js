// Fase 3 — A Cidadela Afogada
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT, V, isMobile, mk } from '../../motor/util.js';
import { scene } from '../../motor/cena.js';
import { addCol, world } from '../../motor/mundo.js';
import { AREA, STATUES, THRONE, WATER_Y, buildCidadela } from '../../motor/cenarios/cidadela.js';
import { boxGeo } from '../../motor/cenarios/pecas.js';
import { G } from '../estado.js';
import { SFX } from '../audio.js';
import { shake, showBanner } from '../efeitos.js';
import { clampShapes } from '../fisica.js';
import { ativarChefe, spawnEnemy } from '../inimigos.js';
import { P, applyPose, buildRig } from '../rig.js';
import { vitoria } from '../fluxo.js';
import { chefeEspera, criarNPCs, fala, updateNPCs, usavelBraseiro } from './comum.js';

let lit = 0, npcs = [], doorK = 0, doorsOpening = false, doorsOpen = false, fight = false;
const PRE = [AREA.nave], POST = [AREA.nave, AREA.door, AREA.apse];

// cavaleiros de pedra: o rig da Juramentada, posado e fundido numa peça só
const GUARD = P({ grip: V(0, .02, .3), blade: V(0, -1, .06), off: V(0, .07, .27), tx: .04 });
const LOCO0 = { thL: 0, thR: 0, knL: .05, knR: .05, bob: 0, lean: 0, sway: 0 };
function estatua(x, z, ry, s, mat) {
  const J = buildRig({ armor: MAT.steel, armorDS: MAT.steelDS, dark: MAT.steelDark, trim: MAT.brass, cloak: MAT.cloak, cloakLen: 1.2, tabard: true, helm: 'knight', weapon: 'greatsword', detail: 0, eye: 0x000000, eyeK: 0 });
  applyPose(J, GUARD, LOCO0, 0);
  J.root.scale.setScalar(s); J.root.position.set(x, .6, z); J.root.rotation.y = ry; J.root.updateMatrixWorld(true);
  const geos = [];
  J.root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o === J.tell) return;
    let g = o.geometry.clone(); if (!g.attributes.normal) g.computeVertexNormals();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.morphAttributes = {}; g.applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed(); geos.push(g);
  });
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  scene.add(mk(boxGeo(1.7, .6, 1.7), MAT.stone, [x, .3, z])); addCol(x, z, .95);
}

function openDoors() {
  doorsOpening = true; SFX.gate(); shake(.3);
  showBanner('As portas do trono se abrem', 'Valdrek aguarda', true, 3.2); G.flashKick = .6;
}

export default {
  id: 3, titulo: 'Fase 3', nome: 'A Cidadela Afogada',
  desc: 'A Cidadela afundou com o rei dentro. Na nave alagada, entre cavaleiros de pedra, três braseiros guardam as portas do trono. Atrás delas, Valdrek, o Rei Velado, ainda está sentado — e a lua sobre ele começa a sangrar.',
  dica: 'Quando Valdrek bater a lâmina no chão, um anel de fogo se espalha: role através dele. Círculos vermelhos no chão viram colunas de fogo.',
  fim: ['O trono está vazio', 'Fase 3 concluída'], vitoria: ['O Rei Velado caiu', 'A lua volta a ser lua'],
  fogColor: 0x091715, exposure: 1.55, hemi: 1.4, fill: .8, moon: 3.4,
  // luar afogado: tudo puxa para o verde-azulado da água
  paleta: { lo: [.02, .07, .068], hi: [.002, .008, .01], glow: [.06, .24, .21], cloudD: [.012, .026, .026], cloudL: [.1, .24, .21], moon: [.78, 1, .95] },
  luzes: { moon: 0x9fe6d6, hemi: [0x2e5c58, 0x0b1514], fill: 0x5a9a90 }, lightDir: [.32, 1, -.55], spawn: [0, 10.6, Math.PI], introFrom: [0, 5.5, 15.4], water: WATER_Y,
  build() {
    buildCidadela();
    const sm = new THREE.MeshStandardMaterial({ color: 0x67625c, roughness: .93 });
    STATUES.forEach(([x, z]) => estatua(x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, 1.45, sm));
    npcs = criarNPCs([
      { id: 'hrolf', x: 3.1, z: 12.2, ry: -2.5, lines: ['Quando o Rei bater a lâmina no chão, o fogo corre em anel. Role através dele — não fuja dele.', 'A água esconde os afogados. Se ela borbulhar perto de você, recue e espere eles subirem.'] },
      { id: 'oderic', x: -7.3, z: -20.6, ry: 1.9, lines: ['Três braseiros na nave. Com os três acesos, as portas do trono se abrem.', 'Quando a lua sangrar, ele chama cinzas do céu. Onde o círculo arder no chão, não fique.'] },
    ]);
    spawnEnemy('oco', 1.6, 2.4, 0);
    spawnEnemy('escudeiro', 0, -4, 0);
    spawnEnemy('oco', -3.2, -.6, 0, { ambush: true, aggro: 4.6 });
    spawnEnemy('incendiario', 6.9, -5.4, -.5, { aggro: 12 });
    spawnEnemy('oco', 3, -13.4, 0, { ambush: true, aggro: 4.6 });
    if (!isMobile) spawnEnemy('oco', -2.2, -18, 0);
    spawnEnemy('incendiario', -6.9, -14.6, .5, { aggro: 12 });
    if (!isMobile) spawnEnemy('escudeiro', 1.6, -25, 0);
    spawnEnemy('elite', 0, -30.6, 0, { aggro: 8.5 });
    spawnEnemy('valdrek', THRONE[0], THRONE[1] + .5, 0, { arena: [0, -45.5], seated: true, visible: true });
    this.usaveis = world.braziers.filter(b => b.tag === 'obj').map(b => usavelBraseiro(b, () => {
      lit++;
      showBanner('Braseiro aceso', lit < 3 ? `A água recua dos degraus · ${lit} de 3` : 'O último braseiro arde', false, 2.8);
      if (lit === 3) setTimeout(openDoors, 2800);
    }));
  },
  bounds(p, r, e) {
    if (fight && e === G.pl) return clampShapes(p, r, [AREA.apse]);
    clampShapes(p, r, doorsOpen ? POST : PRE);
  },
  camClamp(v) { clampShapes(v, -.55, doorsOpen ? POST : PRE); v.y = Math.min(v.y, 12.5); },
  objective() {
    const b = G.boss;
    if (b.dead) return 'O trono está vazio';
    if (fight) return 'Derrote Valdrek, o Rei Velado';
    if (doorsOpen) return 'Entre na sala do trono';
    return `Acenda os braseiros da nave · ${lit}/3`;
  },
  fog() { return Math.min(.05, Math.max(.02, .034 - lit * .004 + G.pl.deaths * .002 - (G.boss.dead ? .008 : 0))); },
  intro() { fala('hrolf', 'A Cidadela afundou com o rei dentro, {voc}. Ainda ouço a coroa dele raspando o trono.'); },
  update(dt, t) {
    updateNPCs(npcs, t);
    if (doorsOpening && doorK < 1) {
      doorK = Math.min(1, doorK + dt / 4); const a = 1.75 * (1 - (1 - doorK) ** 3);
      for (const d of world.doors) d.pivot.rotation.y = -d.sx * a;
      if (doorK > .5) doorsOpen = true;
    }
    // luz fria das frestas vira brasa quando a lua sangra
    const ek = G.eclipseK || 0;
    world.slitMat.color.setRGB(.35 + ek * 1.0, .75 - ek * .6, .7 - ek * .55).multiplyScalar(.85);
    world.beamMat.uniforms.uCol.value.setRGB(.45 + ek * .5, .8 - ek * .62, .75 - ek * .6);
    const pl = G.pl, b = G.boss; if (!pl || G.game !== 'play') return;
    if (doorsOpen && !b.active && pl.pos.z < -38) { fight = true; ativarChefe(b); }
    else if (b.active && !b.dead && !fight && b.state !== 'idle' && pl.pos.z < -37.6) fight = true;
  },
  menuCam(t, cam) { const a = Math.sin(t * .06) * .6; cam.position.set(Math.sin(a) * 4.2, 3.4 + Math.sin(t * .2) * .2, 12.5); cam.lookAt(0, 3.2, -30); },
  onBossPhase2() {
    spawnEnemy('oco', -5.2, -43.5, .8, { ambush: true, summoned: true, aggro: 99, leash: 99 });
    spawnEnemy('oco', 5.2, -43.5, -.8, { ambush: true, summoned: true, aggro: 99, leash: 99 });
  },
  onRespawn() { fight = false; G.eclipseGoal = 0; chefeEspera(9); },
  onBossDead() { fight = false; G.eclipseGoal = 0; vitoria(); },
};
