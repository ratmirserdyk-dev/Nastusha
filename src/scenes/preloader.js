/** Сцена 0: счётчик 0→100 по реальной загрузке, кнопка входа (жест для звука), шёлковый занавес. */
import { gsap, media, mq } from '../core/gsap.js';

function preload(urls, onProgress) {
  let done = 0;
  const total = urls.length || 1;
  const tick = () => onProgress(++done / total);
  return Promise.all(
    urls.map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = img.onerror = () => {
            tick();
            resolve();
          };
          img.src = src;
        }),
    ),
  );
}

/**
 * @param {string[]} critical картинки, которые нужны сразу
 * @returns {Promise<{ sound: boolean, exit: () => gsap.core.Timeline }>}
 */
export function runPreloader(critical, { auto = false } = {}) {
  const root = document.querySelector('.preloader');
  const num = root.querySelector('.preloader__num');
  const line = root.querySelector('.preloader__line span');
  const count = root.querySelector('.preloader__count');
  const kicker = root.querySelector('.preloader__kicker');
  const enter = root.querySelector('.preloader__enter');
  const reduce = mq(media.reduce);
  const minTime = reduce ? 300 : 1900;

  let loaded = 0;
  const shown = { v: 0 };
  const start = performance.now();

  Promise.race([
    Promise.all([preload(critical, (p) => (loaded = p)), document.fonts?.ready]),
    new Promise((r) => setTimeout(r, 9000)),
  ]).then(() => (loaded = 1));

  gsap.fromTo(kicker, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.2, delay: 0.1 });

  return new Promise((resolve) => {
    const update = (_time, deltaMs) => {
      const timeFrac = Math.min((performance.now() - start) / minTime, 1);
      const target = Math.min(loaded, timeFrac) * 100;
      // сглаживание, не зависящее от частоты кадров (60/120 Гц и троттлинг дают одинаковую скорость)
      shown.v += (target - shown.v) * (1 - Math.pow(0.9, (deltaMs || 16.7) / 16.7));
      if (target === 100 && shown.v > 99.4) shown.v = 100;
      num.textContent = Math.round(shown.v);
      line.style.transform = `scaleX(${shown.v / 100})`;
      if (shown.v === 100) {
        gsap.ticker.remove(update);
        ready();
      }
    };
    gsap.ticker.add(update);

    function ready() {
      root.dataset.state = 'ready';
      if (auto) {
        resolve({ sound: false, exit });
        return;
      }
      const tl = gsap.timeline();
      tl.to(count, { yPercent: -30, opacity: 0, duration: 0.7, ease: 'power2.in' });
      tl.to(line.parentElement, { scaleX: 0, opacity: 0, duration: 0.6, ease: 'velvet' }, '<');
      tl.set(enter, { visibility: 'visible' });
      tl.fromTo(enter.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12 });
      root.querySelector('.preloader__btn').focus({ preventScroll: true });
      enter.addEventListener(
        'click',
        (e) => {
          const btn = e.target.closest('[data-sound]');
          if (!btn) return;
          resolve({ sound: btn.dataset.sound === 'on', exit });
        },
      );
    }

    function exit() {
      const tl = gsap.timeline({
        onComplete: () => {
          root.dataset.state = 'done';
          root.hidden = true;
        },
      });
      tl.to(root.querySelector('.preloader__inner'), { opacity: 0, y: -30, duration: 0.6, ease: 'power2.in' });
      tl.to(root.querySelector('.preloader__curtain--top'), { yPercent: -100, duration: reduce ? 0.3 : 1.25, ease: 'velvet' }, '-=0.1');
      tl.to(root.querySelector('.preloader__curtain--bottom'), { yPercent: 100, duration: reduce ? 0.3 : 1.25, ease: 'velvet' }, '<');
      return tl;
    }
  });
}
