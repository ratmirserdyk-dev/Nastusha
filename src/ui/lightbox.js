/** Полноэкранный лайтбокс: кроссфейд, свайп, стрелки, тап-зум, рукописная подпись. */
import { gsap, Observer } from '../core/gsap.js';
import { createOverlay } from './overlay.js';

export function createLightbox() {
  const root = document.querySelector('.lightbox');
  const stage = root.querySelector('.lightbox__stage');
  const frame = root.querySelector('.lightbox__frame');
  const img = root.querySelector('.lightbox__img');
  const caption = root.querySelector('.lightbox__caption');
  const count = root.querySelector('.lightbox__count');
  const prevBtn = root.querySelector('.lightbox__arrow--prev');
  const nextBtn = root.querySelector('.lightbox__arrow--next');

  let items = [];
  let index = 0;
  let zoomed = false;
  let token = 0;

  const overlay = createOverlay(root, {
    mode: 'fade',
    onKey(e) {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    },
  });

  function setZoom(on) {
    zoomed = on;
    gsap.to(img, { scale: on ? 1.7 : 1, x: 0, y: 0, duration: 0.6, ease: 'silk' });
    frame.classList.toggle('is-zoomed', on);
  }

  async function show(i, dir = 0) {
    index = (i + items.length) % items.length;
    const item = items[index];
    const my = ++token;
    if (zoomed) setZoom(false);
    if (dir) await gsap.to(img, { opacity: 0, x: -40 * dir, duration: 0.22, ease: 'power2.in' });
    if (my !== token) return;
    img.src = item.src;
    img.alt = item.caption || 'Фото';
    try {
      await img.decode();
    } catch {
      /* картинка-заглушка или уже декодирована */
    }
    if (my !== token) return;
    caption.textContent = item.caption || '';
    count.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
    gsap.fromTo(img, { opacity: 0, x: 40 * dir }, { opacity: 1, x: 0, duration: 0.55, ease: 'silk' });
    gsap.fromTo(caption, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.1 });
    const single = items.length < 2;
    prevBtn.hidden = single;
    nextBtn.hidden = single;
  }

  function go(dir) {
    if (items.length < 2) return;
    show(index + dir, dir);
  }

  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));

  Observer.create({
    target: stage,
    type: 'touch,pointer',
    dragMinimum: 4,
    onRelease(self) {
      const dx = self.x - self.startX;
      const dy = self.y - self.startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      else if (dy > 90 && !zoomed) overlay.close();
    },
  });
  img.addEventListener('click', () => setZoom(!zoomed));

  return {
    /** @param {{src: string, caption?: string}[]} list */
    open(list, i = 0, originEl) {
      items = list;
      gsap.set(img, { opacity: 0, scale: 1, x: 0 });
      overlay.open(originEl);
      show(i, 0);
    },
    get isOpen() {
      return overlay.isOpen;
    },
  };
}
