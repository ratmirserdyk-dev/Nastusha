---
name: vanilla-perf-a11y
description: Rules for modular vanilla ES modules architecture, data-state attributes, GPU-friendly animation, keyboard access, lazy image loading and reduced-motion support.
---

# Vanilla architecture, performance & accessibility

## Architecture
- `src/main.js` only orchestrates: preloader → scroll → scenes. Each scene lives in `src/scenes/<name>.js` and exports `init(ctx)`; reusable overlays live in `src/ui/`.
- All content comes from `src/data/memories.js`; photo URLs are resolved only through `src/data/photos.js` (manifest + placeholder fallback). No hard-coded photo paths in scene files.
- UI state is expressed with `data-state` attributes (`loading|ready`, `open|closed`, `playing|paused`) and styled in CSS via attribute selectors. JS never writes inline colors.

## Performance
- `will-change: transform, opacity` only on elements that are actively animating (set by CSS on `[data-state="open"]` or the class `.is-animating`), not globally.
- Images: `loading="lazy" decoding="async"` everywhere except the preloader's critical set; explicit `width/height` from the manifest to avoid layout shift. Thumbnails (≤ 800px) in grids/marquees, full images (≤ 2000px) in modals and lightbox.
- Event listeners on scroll/pointer are `{ passive: true }` unless they must `preventDefault`.

## Accessibility
- Overlays are `role="dialog" aria-modal="true"` with a labelled heading, focus moves into the dialog on open, focus is trapped with Tab/Shift+Tab, and focus returns to the opener on close.
- `Escape` closes the top-most overlay. `ArrowLeft/ArrowRight` move through photos in galleries and the lightbox.
- Every clickable card is a real `<button>` or has `role="button" tabindex="0"` with Enter/Space handlers.
- Decorative canvases/grain are `aria-hidden="true"`.
- `prefers-reduced-motion: reduce` → no Lenis, no WebGL loop (single frame), no pins/scrub/marquee motion; reveals become instant.
- Text contrast: champagne on espresso and espresso ink on latte paper both exceed WCAG AA.
