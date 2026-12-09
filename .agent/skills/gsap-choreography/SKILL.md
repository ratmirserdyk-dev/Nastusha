---
name: gsap-choreography
description: Rules for GSAP 3 timelines, ScrollTrigger pinning and horizontal tracks, Flip card-to-modal expansion, Observer gestures, SplitType reveals, magnetic cursor physics and gsap.matchMedia responsive branching in the Любимость project.
---

# GSAP choreography rules

## Setup
- Register every plugin exactly once in `src/core/gsap.js`: `ScrollTrigger, Flip, Observer, CustomEase, TextPlugin`. Every other module imports `gsap` and plugins from that file — never from `gsap` directly — so registration is guaranteed.
- Shared eases live in the same file: `silk` (`CustomEase "0.16,1,0.3,1"`), `velvet` (`0.65,0,0.35,1`), `spring` (`0.34,1.56,0.64,1`). Use them by name; no ad-hoc cubic-beziers in scene files.
- Defaults: `gsap.defaults({ ease: 'silk', duration: 1 })`.

## Timelines
- One master intro timeline per scene, built in an `init()` function that returns a cleanup. Labels for every beat (`'title'`, `'meta'`), and overlap via position params (`'<0.15'`, `'-=0.4'`) instead of delays.
- Only animate `transform` (`x`, `y`, `xPercent`, `yPercent`, `scale`, `rotate`, `skewX`) and `opacity`; `clipPath` is allowed for curtains and masks. Never tween `top/left/width/height` in a scroll-linked tween.
- Use `gsap.quickTo` / `gsap.quickSetter` for anything updated per pointer move or per tick (cursor, tilt, marquee). Never create tweens inside `pointermove`.

## ScrollTrigger
- Scroll-linked tweens use `scrub: true` (or a number ≤ 1.2) and `ease: 'none'`.
- Horizontal track (desktop moments gallery): pin the section, tween the track `x` to `() => -(track.scrollWidth - innerWidth)`, `end: () => '+=' + distance`, `invalidateOnRefresh: true`, `anticipatePin: 1`. Inner parallax uses `containerAnimation`.
- After images load or fonts settle, call `ScrollTrigger.refresh()` once (debounced).
- `ScrollTrigger.config({ ignoreMobileResize: true })` so iOS address-bar jumps don't trigger refreshes.

## Flip (card → modal)
- Open: render the modal in its final layout, then `gsap.from(panel, Flip.fit(panel, card, { scale: true, getVars: true }))`. Hide the source card (`autoAlpha: 0`) while the panel flies; restore on close.
- Close: if the source card is still in the viewport, tween back with `Flip.fit(..., { getVars: true })`; otherwise fade/scale out. Never Flip to an off-screen element.
- Mobile (< 768px) never uses Flip — sheets slide up with `yPercent: 100 → 0`.

## Observer
- Swipe-down-to-close uses `Observer.create({ type: 'touch,pointer', dragMinimum: 6, ignore: '.swiper' })`. Only engage when the sheet's scroll container is at `scrollTop <= 0` and the gesture is vertical-dominant.
- Kill observers on close (`observer.kill()`).

## Text splitting
- Use `split-type`. Section titles: `types: 'words,chars'` and wrap each `.word` in an overflow mask (`.word-mask`). Words don't depend on layout, so no re-split on resize.
- Modal headlines: `types: 'lines'` split at open time, each line wrapped in `.line-mask`, revealed with `yPercent: 110 → 0`, stagger `0.08`. Revert on close.

## Magnetic cursor
- Only inside `@media (hover: hover) and (pointer: fine)`. Dot and ring move with `gsap.quickTo(el, 'x', { duration: 0.15 / 0.45, ease: 'power3' })`.
- `[data-magnetic]` elements pull toward the pointer by 30% of the offset and spring back with `elastic.out(1, 0.4)` on leave.
- `[data-cursor="label"]` expands the ring into a latte disc showing the label.

## matchMedia
- All scroll choreography is created inside `gsap.matchMedia()` with conditions `{ desktop: '(min-width: 768px)', mobile: '(max-width: 767px)', reduce: '(prefers-reduced-motion: reduce)' }`. Anything created inside is reverted automatically when the query flips; return a cleanup for non-GSAP listeners.
- With `reduce`, skip pins, scrub and parallax; show content in its final state.
