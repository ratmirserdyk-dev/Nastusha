---
name: lenis-smooth-scroll
description: Rules for integrating Lenis smooth scrolling with the GSAP ticker and ScrollTrigger, keeping native touch momentum, and pausing scroll while story modals are open.
---

# Lenis smooth scroll rules

## Single instance
- Exactly one Lenis instance, created in `src/core/scroll.js` and exported as `lenis` (or `null` when reduced motion is requested — then native scrolling is used and every caller must null-check).
- Options: `{ lerp: 0.1, smoothWheel: true, syncTouch: false, wheelMultiplier: 1, autoRaf: false }`.
  - `syncTouch: false` is mandatory: phones keep crisp native iOS/Android momentum and Lenis never hijacks touch.

## Ticker sync
```js
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
```
- No second `requestAnimationFrame` loop drives Lenis. GSAP's ticker is the only clock for scroll.
- Import `lenis/dist/lenis.css` so `html.lenis-stopped` gets `overflow: hidden`.

## Modals
- Opening any modal/sheet/lightbox calls `scrollLock()` which runs `lenis.stop()` (or toggles `html.is-locked` when Lenis is off).
- Closing calls `scrollUnlock()` → `lenis.start()`. Lock calls are reference-counted so nested overlays (lightbox over story modal) unlock only when the last one closes.
- Every scrollable element inside an overlay has `data-lenis-prevent` and `overscroll-behavior: contain`.

## Velocity consumers
- Read `lenis.velocity` and `lenis.direction` from inside a `gsap.ticker` callback (lookbook marquee skew). Clamp skew to ±8deg and smooth with `gsap.quickTo`.

## Anchors
- Internal navigation uses `lenis.scrollTo(target, { offset: 0, duration: 1.6 })`; fall back to `element.scrollIntoView({ behavior: 'smooth' })` without Lenis.
