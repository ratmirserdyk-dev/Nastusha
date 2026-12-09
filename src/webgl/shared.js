/** Общая обвязка WebGL-сцен: рендерер, ресайз, пауза при скрытой вкладке/вне экрана. */
import * as THREE from 'three';
import { media, mq } from '../core/gsap.js';

export const PALETTE = {
  blush: new THREE.Color('#FFF4F8'),
  pinkMist: new THREE.Color('#FCD3E5'),
  roseSoft: new THREE.Color('#F7A8CB'),
  rose: new THREE.Color('#F68DBF'),
  orchid: new THREE.Color('#B48AF0'),
  lilac: new THREE.Color('#C9B0F4'),
  peach: new THREE.Color('#FFD9E6'),
  white: new THREE.Color('#FFFFFF'),
};

/** SDF сердца (Inigo Quilez): кончик в (0,0), «лопасти» около y = 1. */
export const HEART_SDF = /* glsl */ `
  float dot2(vec2 v) { return dot(v, v); }
  float sdHeart(vec2 p) {
    p.x = abs(p.x);
    if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
    return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
  }
`;

export const isSmall = () => window.innerWidth < 768;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {(ctx: {renderer, time, dt, width, height}) => void} frame
 * @param {{ alpha?: boolean }} [opts]
 */
export function createLoop(canvas, frame, opts = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: Boolean(opts.alpha),
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);

  const reduce = mq(media.reduce);
  const state = { renderer, time: 0, dt: 0, width: 1, height: 1 };
  let raf = 0;
  let last = 0;
  let visible = true;
  let destroyed = false;
  const resizeHandlers = new Set();

  function resize() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    if (!w || !h) return;
    state.width = w;
    state.height = h;
    renderer.setSize(w, h, false);
    resizeHandlers.forEach((fn) => fn(w, h));
    if (reduce || !raf) render(0);
  }

  function render(dt) {
    state.dt = dt;
    state.time += dt;
    frame(state);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    render(dt);
  }

  function start() {
    if (raf || reduce || destroyed || document.hidden || !visible) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  let resizeTimer = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });
  ro.observe(canvas.parentElement);

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      visible ? start() : stop();
    },
    { rootMargin: '120px' },
  );
  io.observe(canvas);

  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);

  return {
    state,
    renderer,
    onResize(fn) {
      resizeHandlers.add(fn);
    },
    init() {
      resize();
      if (reduce) render(1.5);
      else start();
    },
    renderOnce() {
      render(0);
    },
    destroy() {
      destroyed = true;
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.dispose();
    },
  };
}
