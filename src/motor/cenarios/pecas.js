// Peças de cenário reaproveitáveis pelas fases 2 e 3.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT, R, V, canvasTex, deform, fbm, lathe, mk } from '../util.js';
import { scene } from '../cena.js';
import { skyMaterial, world } from '../mundo.js';

// escala as UVs de uma BoxGeometry pelo tamanho de cada face (textura não estica)
export function boxGeo(w, h, d, k = .3) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] * k, uv.getY(j) * dims[f][1] * k); }
  return g;
}
export function place(g, p = [0, 0, 0], r = [0, 0, 0]) {
  const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(1, 1, 1));
  return g.applyMatrix4(m);
}
// junta várias geometrias no mesmo material (menos chamadas de desenho)
export function merged(geos, mat = MAT.stone, shadow = true) {
  const g = mergeGeometries(geos.map(x => x.index ? x.toNonIndexed() : x));
  const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
}

export function skyDome() { const s = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMaterial()); s.renderOrder = -1; scene.add(s); return s; }

// chão de cinza com as mesmas texturas do Campo, em outra escala
export function groundMat(rep = 6) {
  const t = k => { const x = MAT[k].clone(); x.repeat.set(rep, rep); x.needsUpdate = true; return x; };
  return new THREE.MeshStandardMaterial({ map: t('groundC'), normalMap: t('groundN'), roughnessMap: t('groundR'), roughness: 1, color: 0xb2aca4 });
}

// penhasco: bloco com laterais irregulares e topo plano em y = 0
export function cliff(cx, cz, w, d, depth = 60, top = true, rough = 0, y0 = 0) {
  const g = new THREE.BoxGeometry(w, depth, d, 24, 30, 24); g.translate(0, -depth / 2, 0);
  deform(g, v => { if (rough && v.y > -.4) v.y += (fbm(v.x * .06 + cx, v.z * .06 + cz, 3.1, 4) * .5 + .5) * rough * 1.6; if (v.y < -.4) { const n = fbm(v.x * .12 + cx, v.y * .12, v.z * .12 + cz, 4); v.x += n * 3.2; v.z += fbm(v.z * .1, v.y * .14, v.x * .1 + 7, 3) * 3.2; } });
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) * .12, p.getY(i) * .12);
  g.computeVertexNormals();
  const m = mk(g, MAT.stone, [cx, y0, cz]); m.receiveShadow = true; m.castShadow = false; scene.add(m);
  if (top) { const t = new THREE.Mesh(new THREE.PlaneGeometry(w - .2, d - .2), groundMat(Math.max(w, d) / 6)); t.rotation.x = -Math.PI / 2; t.position.set(cx, .02, cz); t.receiveShadow = true; scene.add(t); }
  return m;
}

// arco ogival (pedra) no plano local x-y; extrusão em z
export function archGeo(span, h, thick, depth, k = .25) {
  const W = span / 2 + thick, s = new THREE.Shape();
  s.moveTo(-W, 0); s.lineTo(-W, h + thick * 1.2); s.lineTo(W, h + thick * 1.2); s.lineTo(W, 0);
  s.lineTo(span / 2, 0); s.lineTo(span / 2, h * .55); s.quadraticCurveTo(span / 2, h * .95, 0, h); s.quadraticCurveTo(-span / 2, h * .95, -span / 2, h * .55); s.lineTo(-span / 2, 0); s.lineTo(-W, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 18 }); g.translate(0, 0, -depth / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k);
  return g;
}

// ameias: blocos ao longo de um segmento
export function crenels(x0, z0, x1, z1, y = 0, h = .9, w = .38, geos = []) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
  geos.push(place(boxGeo(w, h, L), [(x0 + x1) / 2, y + h / 2, (z0 + z1) / 2], [0, ry, 0]));
  for (let s = .5; s < L - .3; s += 1.1) { const k = s / L; geos.push(place(boxGeo(w * 1.1, .42, .55), [x0 + (x1 - x0) * k, y + h + .21, z0 + (z1 - z0) * k], [0, ry, 0])); }
  return geos;
}

// corvos girando no alto
export function crows(cx, cz, n = 9, y = 11) {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .15, -.55, .08, -.05, 0, 0, -.12, 0, 0, .15, .55, .08, -.05, 0, 0, -.12], 3)); wing.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(wing, mat), r = R(4, 12), sp = R(.25, .5) * (i % 2 ? 1 : -1), ph = R(0, 6), h = y + R(-2, 4); scene.add(b);
    world.update.push(t => { const a = t * sp + ph; b.position.set(cx + Math.sin(a) * r, h + Math.sin(t * .7 + ph) * .8, cz + Math.cos(a) * r); b.rotation.set(0, a + (sp > 0 ? Math.PI / 2 : -Math.PI / 2), Math.sin(t * 9 + ph) * .5); b.scale.set(1, 1 + Math.sin(t * 9 + ph) * .6, 1); });
  }
}

// brilho vermelho lá no fundo do abismo
export function abyssGlow(x, y, z, s = 260, k = .5) {
  const tex = canvasTex(256, 256, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(.5, .08, .03).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m;
}

// forca simples: poste, braço e corda com laço (ou gaiola)
export function noose(x, y0, z, len = 1.8) {
  scene.add(mk(new THREE.CylinderGeometry(.018, .018, len, 5), MAT.rope, [x, y0 - len / 2, z]));
  scene.add(mk(new THREE.TorusGeometry(.13, .02, 6, 14), MAT.rope, [x, y0 - len - .12, z], [0, R(0, 3), 0]));
}

export function stoneStatueMats(root) { root.traverse(o => { if (o.isMesh && o.material !== MAT.void) o.material = MAT.stone; }); }
export { lathe };
