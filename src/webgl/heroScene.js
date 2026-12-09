/**
 * Hero: мягкий розово-сиреневый градиент, в центре — объёмное сердце,
 * которое бьётся (тук-тук), плавает и тянется за курсором; вокруг поднимаются маленькие сердечки.
 * kick() — сильный удар сердца с расходящейся волной (по тапу/клику).
 */
import * as THREE from 'three';
import { gsap, media, mq } from '../core/gsap.js';
import { PALETTE, HEART_SDF, createLoop, isSmall } from './shared.js';

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uIntro;
  uniform float uScale;
  uniform float uKick;
  uniform float uWave;
  uniform vec2 uRes;
  uniform vec2 uOffset;
  uniform vec3 uBlush;
  uniform vec3 uRoseSoft;
  uniform vec3 uRose;
  uniform vec3 uOrchid;
  uniform vec3 uLilac;
  uniform vec3 uPeach;
  varying vec2 vUv;
  ${HEART_SDF}

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float blob(vec2 p, vec2 c, float r) {
    return smoothstep(r, 0.0, length(p - c));
  }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    float t = uTime;
    float px = 1.0 / uRes.y;

    // ── фон: плавающие пастельные пятна
    vec3 col = uBlush;
    col = mix(col, uRoseSoft, 0.55 * blob(p, vec2(-0.45 * aspect + 0.12 * sin(t * 0.13), 0.28 + 0.08 * cos(t * 0.11)), 0.75));
    col = mix(col, uLilac, 0.55 * blob(p, vec2(0.42 * aspect + 0.1 * cos(t * 0.12), -0.22 + 0.1 * sin(t * 0.09)), 0.8));
    col = mix(col, uPeach, 0.6 * blob(p, vec2(0.18 * sin(t * 0.07), -0.5), 0.6));
    col = mix(col, uRoseSoft, 0.25 * blob(p, vec2(0.35 * aspect, 0.45), 0.5));

    // ── сердце
    float fit = min(1.0, aspect * 1.25);
    float land = smoothstep(0.9, 1.4, aspect);              // широкий экран: сердце выше и чуть меньше
    float S = mix(0.27, 0.2, land) * fit * uScale;
    vec2 c = uOffset + vec2(0.0, mix(0.11, 0.2, land));
    vec2 q = (p - c) / S;
    float sway = sin(t * 0.7) * 0.05 + uOffset.x * 0.6;
    q = mat2(cos(sway), -sin(sway), sin(sway), cos(sway)) * q;
    q.y += 0.55;
    float d = sdHeart(q) * S;

    float mask = 1.0 - smoothstep(-px, px, d);
    float g = clamp(q.y * 0.55 + q.x * 0.35 + 0.15, 0.0, 1.0);
    vec3 fill = mix(uRose, uOrchid, g);
    float inner = clamp(-d / (S * 0.4), 0.0, 1.0);
    fill *= 0.86 + 0.14 * sqrt(inner);
    vec2 h1 = q - vec2(-0.32, 0.8);
    vec2 h2 = q - vec2(0.36, 0.62);
    fill += vec3(1.0) * exp(-dot(h1, h1) * 16.0) * 0.55;
    fill += vec3(1.0) * exp(-dot(h2, h2) * 40.0) * 0.18;
    fill = mix(fill, vec3(1.0), (1.0 - smoothstep(0.0, 0.08, -d / S)) * 0.18); // мягкий светлый кант

    // свечение вокруг
    float glow = exp(-max(d, 0.0) / (0.05 + 0.08 * uKick)) * (0.35 + 0.45 * uKick);
    col = mix(col, mix(uRoseSoft, vec3(1.0), 0.2), clamp(glow, 0.0, 1.0) * uIntro);

    // расходящаяся волна-сердце при «тук»
    float waveR = uWave * 0.45;
    float ring = (1.0 - smoothstep(0.0, px * 2.5, abs(d - waveR))) * (1.0 - uWave) * step(0.001, uWave);
    col = mix(col, vec3(1.0), ring * 0.8);

    col = mix(col, fill, mask * uIntro);

    col += (hash(vUv * uRes + fract(t)) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const heartsVertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPR;
  uniform float uIntro;
  uniform vec2 uOffset;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vRot;
  void main() {
    vec3 pos = position;
    float speed = 0.02 + aSeed * 0.035;
    pos.y = mod(pos.y + 1.15 + uTime * speed, 2.3) - 1.15;
    pos.x += sin(uTime * (0.3 + aSeed * 0.4) + aSeed * 20.0) * 0.04 + uOffset.x * 0.3 * aSeed;
    vColor = aColor;
    vRot = sin(uTime * 0.8 + aSeed * 10.0) * 0.35;
    vAlpha = smoothstep(1.15, 0.6, abs(pos.y)) * (0.45 + 0.45 * aSeed) * uIntro;
    gl_PointSize = aSize * uPR;
    gl_Position = vec4(pos.xy, 0.0, 1.0);
  }
`;

const heartsFragment = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vRot;
  ${HEART_SDF}
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    q.y = -q.y;
    q = mat2(cos(vRot), -sin(vRot), sin(vRot), cos(vRot)) * q;
    q = q * 2.3 + vec2(0.0, 0.5);
    float d = sdHeart(q);
    float a = (1.0 - smoothstep(-0.04, 0.04, d)) * vAlpha;
    if (a < 0.01) discard;
    vec3 c = vColor + vec3(1.0) * exp(-dot(q - vec2(-0.3, 0.8), q - vec2(-0.3, 0.8)) * 14.0) * 0.4;
    gl_FragColor = vec4(c, a);
  }
`;

export function createHeroScene(canvas) {
  const small = isSmall();
  const fine = mq(media.fine);
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();

  const uniforms = {
    uTime: { value: 0 },
    uIntro: { value: 0 },
    uScale: { value: 0.6 },
    uKick: { value: 0 },
    uWave: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uOffset: { value: new THREE.Vector2(0, 0) },
    uBlush: { value: PALETTE.blush },
    uRoseSoft: { value: PALETTE.roseSoft },
    uRose: { value: PALETTE.rose },
    uOrchid: { value: PALETTE.orchid },
    uLilac: { value: PALETTE.lilac },
    uPeach: { value: PALETTE.peach },
  };
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, depthTest: false, depthWrite: false }),
  );
  bg.frustumCulled = false;
  scene.add(bg);

  // маленькие сердечки
  const count = small ? 34 : 70;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const tones = [PALETTE.rose, PALETTE.orchid, PALETTE.roseSoft, PALETTE.lilac, PALETTE.white];
  for (let i = 0; i < count; i++) {
    positions[i * 3] = Math.random() * 2 - 1;
    positions[i * 3 + 1] = Math.random() * 2.3 - 1.15;
    sizes[i] = (small ? 9 : 10) + Math.random() * (small ? 14 : 20);
    seeds[i] = Math.random();
    const c = tones[i % tones.length];
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  const heartUniforms = { uTime: uniforms.uTime, uIntro: uniforms.uIntro, uOffset: uniforms.uOffset, uPR: { value: 1 } };
  const hearts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: heartsVertex,
      fragmentShader: heartsFragment,
      uniforms: heartUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  hearts.frustumCulled = false;
  scene.add(hearts);

  const target = new THREE.Vector2();
  const onPointer = (e) => {
    if (e.pointerType !== 'mouse') return;
    target.set(((e.clientX / innerWidth) * 2 - 1) * 0.06, -((e.clientY / innerHeight) * 2 - 1) * 0.04);
  };
  if (fine) window.addEventListener('pointermove', onPointer, { passive: true });

  const beat = { intro: 0.6, extra: 0 };
  const loop = createLoop(canvas, ({ renderer, time, dt }) => {
    uniforms.uTime.value = time + 5;
    // «тук-тук»: два удара за период
    const ph = (time % 1.15) / 1.15;
    const b = Math.exp(-((ph * 13) ** 2)) + 0.6 * Math.exp(-(((ph - 0.2) * 13) ** 2));
    uniforms.uScale.value = beat.intro * (1 + 0.055 * b + beat.extra);
    if (!fine) target.set(Math.sin(time * 0.5) * 0.02, Math.sin(time * 0.8) * 0.015);
    else target.y += Math.sin(time * 0.8) * 0.0004;
    uniforms.uOffset.value.lerp(target, 1 - Math.pow(0.05, dt || 0.016));
    renderer.render(scene, camera);
  });
  loop.onResize((w, h) => {
    const pr = loop.renderer.getPixelRatio();
    uniforms.uRes.value.set(w * pr, h * pr);
    heartUniforms.uPR.value = pr;
  });
  loop.init();

  return {
    uniforms,
    beat,
    /** Сильный удар сердца + волна. */
    kick() {
      gsap.killTweensOf([beat, uniforms.uKick, uniforms.uWave]);
      gsap.fromTo(beat, { extra: 0.16 }, { extra: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)' });
      gsap.fromTo(uniforms.uKick, { value: 1 }, { value: 0, duration: 1.4, ease: 'power2.out' });
      gsap.fromTo(uniforms.uWave, { value: 0.001 }, { value: 1, duration: 1.2, ease: 'power2.out' });
    },
    renderOnce: () => loop.renderOnce(),
    destroy() {
      window.removeEventListener('pointermove', onPointer);
      loop.destroy();
      bg.geometry.dispose();
      bg.material.dispose();
      geo.dispose();
      hearts.material.dispose();
    },
  };
}
