// Renderização compartilhada pelo site e pelo jogo:
// renderizador, mapa de ambiente (reflexos do PBR) e pós-processamento cinematográfico.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { skyMaterial } from './mundo.js';

export function criarRenderer(canvas, { exposure = 1.1, maxPR = 1.6 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxPR));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

// Céu simplificado + painéis de luz quente e fria, filtrados em PMREM para reflexos.
export function criarAmbiente(renderer, scene, intensidade = .7) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial(true)));
  const warm = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a2a).multiplyScalar(1.2), side: THREE.DoubleSide }));
  warm.position.set(0, 2, 22); env.add(warm);
  const cool = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8aa0d0).multiplyScalar(.6), side: THREE.DoubleSide }));
  cool.position.set(0, 30, -10); cool.rotation.x = Math.PI / 2; env.add(cool);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, .04).texture;
  scene.environmentIntensity = intensidade;
  pm.dispose();
}

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

// Guarda contra NaN/Inf (evita blocos pretos espalhados pelo bloom).
const SANITIZE = {
  uniforms: { tDiffuse: { value: null } }, vertexShader: VERT,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.,0.,0.,1.); gl_FragColor = vec4(min(c.rgb, vec3(40.)), c.a); }`,
};

// Acabamento: aberração cromática, gradação de cor, vinheta, grão, clarão de relâmpago,
// tom vermelho de ferimento (só no jogo) e fade para preto.
const FINAL_SHADER = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 }, uHurt: { value: 0 }, uVig: { value: 1.22 }, uLift: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: VERT,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uFade, uFlash, uHurt, uVig, uLift; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c = vUv-.5; float d = dot(c,c); float ca = .006*d;
      vec3 col = vec3(texture2D(tDiffuse, vUv + c*ca*2.).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - c*ca*2.).b);
      float l = dot(col, vec3(.299,.587,.114));
      col = mix(col*vec3(.9,1.,1.1), col*vec3(1.08,1.,.9), smoothstep(.15,.75,l));
      col = (col-.5)*1.06+.5; col = max(col, 0.);
      col *= 1. - d*uVig;
      col += uLift * (1. - col) * .06;
      col = mix(col, vec3(l*.9,l*.15,l*.12) + vec3(.25,0.,0.)*d*2., uHurt*smoothstep(.05,.5,d)*.85);
      col += (hash(vUv*uRes + fract(uTime*7.)*91.) - .5) * .048;
      col += uFlash*vec3(.5,.58,.75)*.12;
      gl_FragColor = vec4(col*uFade, 1.);
    }`,
};

export function criarPos(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new ShaderPass(SANITIZE));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .45, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const final = new ShaderPass(FINAL_SHADER);
  final.uniforms.uRes.value.set(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
  composer.addPass(final);
  const resize = (pr) => {
    const w = innerWidth, h = innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    bloom.resolution.set(w, h); final.uniforms.uRes.value.set(w * pr, h * pr);
  };
  return { composer, bloom, final, resize };
}
