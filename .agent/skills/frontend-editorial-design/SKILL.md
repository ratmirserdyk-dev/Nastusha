---
name: frontend-editorial-design
description: Rules for the soft pink & lilac editorial look — tokens, fluid clamp() type, glass surfaces, asymmetric magazine layouts, hearts as the main motif without kitsch.
---

# Editorial design rules — «Pink & Lilac»

## Tokens (src/styles/tokens.css is the only place colors are defined)
| token | value | use |
|---|---|---|
| `--bg` | `#FFF4F8` | page canvas (blush white) |
| `--bg-blush` | `#FDE7F0` | alternate section wash |
| `--bg-lilac` | `#F3EAFD` | alternate section wash |
| `--bg-dusk` → `--grad-dusk` | `#2A0E2C` / plum radial | finale only (letter + bokeh) |
| `--ink` | `#3A1036` | text (deep plum) |
| `--ink-soft` | `#7B4D74` | secondary text |
| `--rose` | `#EF5FA7` | accents, active states, cursor |
| `--rose-soft` / `--pink-mist` | `#F7A8CB` / `#FCD3E5` | soft fills |
| `--orchid` | `#9D5CE6` | kickers, secondary accent |
| `--lilac` | `#C9B0F4` | soft fills |
| `--berry` | `#B3307A` | italic accents on light |
| `--grad-love-deep` | rose → orchid | primary buttons, pills, numbers |
| `--glass` | `rgba(255,255,255,.58)` + white border + blur | cards, timer, player |

## Type
- Display serif: Cormorant Garamond (300/400/500 + italics). Text sans: Manrope. Handwriting: Caveat — only for short UI hints.
- All sizes fluid via `clamp()`.

## Motif
- Hearts are the motif: the pulsing WebGL heart in the hero, small heart particles, heart confetti, the heart constellation in the finale, heart icons in buttons.
- Keep it tasteful: pastel gradients, soft shadows tinted plum (`rgba(122,40,100,.2)`), white space, editorial serif. No glitter, no clipart, no neon, no red.

## Content
- Only the author's own texts from `src/data/memories.js`. Do not add invented captions, notes or compliments to photos or stickers.

## Layout
- Asymmetric magazine grids, rounded cards (14–28px radius), white polaroid frames.
- `overflow-x: clip` on `main` and every full-bleed section.
