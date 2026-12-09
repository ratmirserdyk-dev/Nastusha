/** Магнитный курсор — только для мыши/трекпада (hover: hover and pointer: fine). */
import { gsap, media, mq } from './gsap.js';

export function initCursor() {
  if (!mq(media.fine) || mq(media.reduce)) return;
  const root = document.querySelector('.cursor');
  const ring = root.querySelector('.cursor__ring');
  const dot = root.querySelector('.cursor__dot');
  const label = root.querySelector('.cursor__label');
  document.documentElement.classList.add('has-cursor');

  gsap.set([ring, dot], { xPercent: -50, yPercent: -50 });
  const ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
  const ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
  const dotX = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
  const dotY = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });

  const magnets = new WeakMap();
  let magnet = null;
  let labelled = null;

  function magnetFor(el) {
    if (!magnets.has(el)) {
      magnets.set(el, {
        x: gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }),
        y: gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' }),
        rect: null,
      });
    }
    return magnets.get(el);
  }

  function release(el) {
    gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' });
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      root.dataset.visible = 'true';
      ringX(e.clientX);
      ringY(e.clientY);
      dotX(e.clientX);
      dotY(e.clientY);

      const m = e.target.closest?.('[data-magnetic]');
      if (m !== magnet) {
        if (magnet) release(magnet);
        magnet = m;
        if (m) magnetFor(m).rect = m.getBoundingClientRect();
      }
      if (magnet) {
        const s = magnetFor(magnet);
        const r = s.rect;
        s.x((e.clientX - (r.left + r.width / 2)) * 0.3);
        s.y((e.clientY - (r.top + r.height / 2)) * 0.3);
      }

      const l = e.target.closest?.('[data-cursor]');
      if (l !== labelled) {
        labelled = l;
        if (l) {
          label.textContent = l.dataset.cursor;
          root.dataset.mode = 'label';
        } else {
          root.dataset.mode = e.target.closest?.('a, button, [role="button"], [role="slider"]') ? 'hover' : '';
        }
      } else if (!l) {
        root.dataset.mode = e.target.closest?.('a, button, [role="button"], [role="slider"]') ? 'hover' : '';
      }
    },
    { passive: true },
  );

  document.addEventListener('pointerleave', () => (root.dataset.visible = 'false'));
  window.addEventListener('pointerdown', () => root.classList.add('is-down'), { passive: true });
  window.addEventListener('pointerup', () => root.classList.remove('is-down'), { passive: true });
  window.addEventListener('scroll', () => magnet && (magnetFor(magnet).rect = magnet.getBoundingClientRect()), { passive: true });
}
