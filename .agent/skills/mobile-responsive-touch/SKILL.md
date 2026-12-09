---
name: mobile-responsive-touch
description: MANDATORY mobile architecture rules — dynamic viewport units, safe areas, matchMedia-separated choreography, touch vs hover affordances, bottom-sheet modals with swipe gestures, and overflow guards.
---

# Mobile architecture rules (mandatory)

## Viewport & safe areas
- Meta: `width=device-width, initial-scale=1, viewport-fit=cover`.
- Never use raw `100vh`. Use `100svh` for section minimums and `100dvh` for overlays (with `100vh` only as the first, overridden fallback line).
- Fixed UI (audio toggle, modal headers, close buttons, sticky nav bars) pads with `env(safe-area-inset-top|bottom|left|right)`.

## Responsive choreography
- Desktop (`min-width: 768px`) and mobile (`max-width: 767px`) choreography are separate `gsap.matchMedia()` branches.
- Desktop pinned horizontal tracks become vertical editorial stacks on mobile. Vertical scrolling is never trapped on a phone: no pins on mobile.
- Horizontal content on mobile = native `overflow-x: auto` + `scroll-snap` strips or Swiper decks.

## Touch vs hover
- Hover effects, custom cursor, magnetic pull and 3D tilt live only in `@media (hover: hover) and (pointer: fine)`.
- Touch devices get: visible `«Читать ↗»` pill on every interactive card, `:active { transform: scale(0.98) }` press feedback, scroll-linked parallax instead of hover.
- Minimum touch target `44×44px`. `-webkit-tap-highlight-color: transparent` with our own feedback.
- Draggable stickers use Pointer Events on desktop; on touch they are tap-to-flip so page scroll is never blocked.

## Story modals on mobile
- Full-height bottom sheet (`height: calc(100dvh - env(safe-area-inset-top) - 12px)`), top drag handle, slide-up spring.
- Swipe down (GSAP Observer) closes when the sheet's scroller is at the top; release below 110px or with downward velocity snaps back.
- Photos: Swiper with touch swipe (EffectCards), pagination dots.
- Sticky bottom bar with `← Пред.` / `След. →` inside thumb reach, padded by `env(safe-area-inset-bottom)`.

## Overflow guard
- `html, body { overflow-x: clip }` and `main { overflow-x: clip }` — `clip` (not `hidden`) so `position: sticky` and ScrollTrigger pins keep working.
- Test widths: 375, 390, 768, 1440. No horizontal scrollbar at any of them.
