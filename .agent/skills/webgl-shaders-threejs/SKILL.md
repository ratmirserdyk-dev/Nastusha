---
name: webgl-shaders-threejs
description: Rules for the lightweight Three.js / GLSL layers — pastel pink/lilac hero with a pulsing SDF heart and floating heart particles, heart-shaped bokeh in the finale, hover displacement on photo cards — and their mobile performance scaling.
---

# WebGL & shader rules

## Scenes
- Two independent canvases: `src/webgl/heroScene.js` (pastel gradient blobs + pulsing SDF heart + rising heart particles) and `src/webgl/finaleScene.js` (rising heart/round bokeh on plum dusk + bloom uniform). No other WebGL contexts.
- The heart uses the shared `HEART_SDF` (Inigo Quilez) from `src/webgl/shared.js`.

## Palette in GLSL
Colors come from `PALETTE` in `shared.js` as uniforms: blush, rose, rose-soft, orchid, lilac, peach, white. No reds, no neon.

## Heart behaviour
- Heartbeat (“lub-dub”) is computed in JS each frame and passed as `uScale` (two gaussian bumps per 1.15 s period).
- The heart follows the cursor slightly on desktop and floats on a slow sine on touch devices.
- `kick()` on tap/click: elastic scale impulse, brighter glow, and an expanding heart-shaped outline (`uWave`), paired with a canvas-confetti heart burst from the tap point.

## Performance
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))` everywhere; `antialias: false` (shaders anti-alias themselves); `powerPreference: 'high-performance'`.
- Particle counts halve when `innerWidth < 768`.
- The rAF loop stops when `document.hidden` is true and when the canvas is out of the viewport (IntersectionObserver). Resume resets the clock delta so motion doesn't jump.
- `prefers-reduced-motion`: render a single still frame, no loop.
- Resize with a debounced `ResizeObserver` on the canvas parent.

## Photo-card hover displacement
- Per-card WebGL contexts are forbidden (context limits on iOS). Hover UV-displacement on desktop photo cards is done with one shared SVG `feTurbulence + feDisplacementMap` filter (`#hover-ripple`), its `scale` tweened 0 → 14 → 0 by GSAP on `pointerenter`. Only active under `(hover: hover) and (pointer: fine)`.
