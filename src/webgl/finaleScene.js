/** Финал: мягкие боке-огоньки в форме сердец, поднимающиеся в сумеречном сливовом воздухе. */
import * as THREE from 'three';
import { PALETTE, HEART_SDF, createLoop, isSmall } from './shared.js';

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPR;
  uniform float uBloom;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;
  void main() {
    vec3 pos = position;
    float speed = 0.012 + aSeed * 0.03;
    pos.y = mod(pos.y + 1.3 + uTime * speed * (1.0 + uBloom * 1.5), 2.6) - 1.3;
    pos.x += sin(uTime * (0.15 + aSeed * 0.2) + aSeed * 12.0) * 0.06;
    vColor = mix(aColor, vec3(1.0, 0.82, 0.92), uBloom * 0.3);
    vShape = step(0.45, aSeed);
    float edge = smoothstep(1.3, 0.7, abs(pos.y));
    vAlpha = edge * (0.16 + 0.3 * aSeed) * (1.0 + uBloom * 1.4) * (0.75 + 0.25 * sin(uTime * 0.8 + aSeed * 30.0));
    gl_PointSize = aSize * uPR * (1.0 + uBloom * 0.25);
    gl_Position = vec4(pos.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;
  ${HEART_SDF}
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a;
    if (vShape > 0.5) {
      vec2 q = vec2(c.x, -c.y) * 2.4 + vec2(0.0, 0.55);
      float d = sdHeart(q);
      a = (1.0 - smoothstep(-0.12, 0.05, d)) * 0.55 + (1.0 - smoothstep(0.0, 0.06, abs(d + 0.03))) * 0.4;
    } else {
      float d = length(c);
      a = smoothstep(0.5, 0.0, d) * 0.5 + smoothstep(0.5, 0.44, d) * smoothstep(0.36, 0.46, d) * 0.4;
    }
    a *= vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vColor, a);
  }
`;

export function createFinaleScene(canvas) {
  const small = isSmall();
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const count = small ? 34 : 66;

  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const tones = [PALETTE.rose, PALETTE.lilac, PALETTE.roseSoft, PALETTE.orchid, PALETTE.white];
  for (let i = 0; i < count; i++) {
    positions[i * 3] = Math.random() * 2.2 - 1.1;
    positions[i * 3 + 1] = Math.random() * 2.6 - 1.3;
    sizes[i] = (small ? 14 : 20) + Math.random() * (small ? 56 : 100);
    seeds[i] = Math.random();
    const c = tones[i % tones.length];
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const uniforms = { uTime: { value: 0 }, uPR: { value: 1 }, uBloom: { value: 0 } };
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;
  scene.add(points);

  const loop = createLoop(
    canvas,
    ({ renderer, time }) => {
      uniforms.uTime.value = time + 20;
      renderer.render(scene, camera);
    },
    { alpha: true },
  );
  loop.onResize(() => (uniforms.uPR.value = loop.renderer.getPixelRatio()));
  loop.init();

  return {
    uniforms,
    destroy() {
      loop.destroy();
      geo.dispose();
      points.material.dispose();
    },
  };
}
