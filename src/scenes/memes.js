/** Сцена 5: стикеры-мемы. На десктопе их можно двигать мышкой, на телефоне — просто лежат. */
import { gsap, media, mq } from '../core/gsap.js';
import { memes } from '../data/memories.js';

// позиции стикеров на «доске» десктопа: [left%, top%, rotate°]
const SPOTS = [
  [4, 6, -7],
  [52, 2, 5],
  [26, 30, 3],
  [2, 58, 4],
  [48, 50, -5],
  [66, 28, -3],
  [30, 78, 6],
];
const TONES = ['rose', 'lilac', 'blush', 'orchid', 'white', 'rose', 'lilac'];

export function initMemes() {
  const section = document.querySelector('.memes');
  const board = section.querySelector('.stickers');
  const draggable = mq(media.fine) && mq(media.desktop);

  board.innerHTML = memes
    .map((text, i) => {
      const [x, y, r] = SPOTS[i % SPOTS.length];
      const attrs = draggable ? ' data-cursor="Двигай ♡"' : '';
      return `<span class="sticker sticker--${TONES[i % TONES.length]}" style="--x:${x}%;--y:${y}%;--r:${r}deg"${attrs}>${text}</span>`;
    })
    .join('');
  section.querySelector('.memes__aside').textContent = draggable ? 'Их можно двигать ♡' : '';

  const stickers = [...board.querySelectorAll('.sticker')];
  if (draggable) {
    let z = 10;
    stickers.forEach((s) => {
      let drag = null;
      s.addEventListener('pointerdown', (e) => {
        s.setPointerCapture(e.pointerId);
        s.style.zIndex = ++z;
        const b = board.getBoundingClientRect();
        const r = s.getBoundingClientRect();
        drag = {
          sx: e.clientX,
          sy: e.clientY,
          x: gsap.getProperty(s, 'x'),
          y: gsap.getProperty(s, 'y'),
          minX: b.left - r.left,
          maxX: b.right - r.right,
          minY: b.top - r.top,
          maxY: b.bottom - r.bottom,
        };
        gsap.to(s, { scale: 1.06, duration: 0.3, ease: 'power3' });
      });
      s.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dx = gsap.utils.clamp(drag.minX, drag.maxX, e.clientX - drag.sx);
        const dy = gsap.utils.clamp(drag.minY, drag.maxY, e.clientY - drag.sy);
        gsap.to(s, { x: drag.x + dx, y: drag.y + dy, rotation: gsap.utils.clamp(-14, 14, (e.movementX || 0) * 1.2), duration: 0.35, ease: 'power3', overwrite: 'auto' });
      });
      const end = () => {
        if (!drag) return;
        drag = null;
        gsap.to(s, { scale: 1, rotation: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
      };
      s.addEventListener('pointerup', end);
      s.addEventListener('pointercancel', end);
    });
  }

  if (!mq(media.reduce)) {
    gsap.from(stickers, {
      opacity: 0,
      scale: 0.6,
      y: 40,
      rotation: () => gsap.utils.random(-25, 25),
      duration: 1,
      ease: 'spring',
      stagger: 0.08,
      scrollTrigger: { trigger: board, start: 'top 80%', once: true },
    });
  }
}
