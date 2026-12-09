/** Сцена 2: Бенто «Портрет Любимой» — 3D-наклон и волна на десктопе, тап-пилюли на телефоне. */
import { gsap, ScrollTrigger, media, mq } from '../core/gsap.js';
import { photo } from '../data/photos.js';
import { traits } from '../data/memories.js';

const ripple = document.querySelector('#hover-ripple feDisplacementMap');

/** Мягкое UV-искажение фото через общий SVG-фильтр (см. webgl-shaders-threejs/SKILL.md). */
export function rippleOnHover(card, img) {
  card.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || !ripple) return;
    img.style.filter = 'url(#hover-ripple)';
    gsap.fromTo(
      ripple,
      { attr: { scale: 0 } },
      {
        attr: { scale: 14 },
        duration: 0.45,
        ease: 'power2.out',
        yoyo: true,
        repeat: 1,
        overwrite: true,
        onComplete: () => (img.style.filter = ''),
      },
    );
  });
}

/** 3D-наклон карточки за курсором. */
export function tiltOnHover(card, inner) {
  const rx = gsap.quickTo(inner, 'rotationX', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(inner, 'rotationY', { duration: 0.6, ease: 'power3' });
  card.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = card.getBoundingClientRect();
    ry(((e.clientX - r.left) / r.width - 0.5) * 9);
    rx(-((e.clientY - r.top) / r.height - 0.5) * 9);
  });
  card.addEventListener('pointerleave', () => {
    rx(0);
    ry(0);
  });
}

export function initPortrait({ lightbox }) {
  const grid = document.querySelector('.bento');
  grid.innerHTML = traits
    .map((t, i) => {
      const p = photo(t.photo, t.title);
      return `
      <button class="bento__card bento__card--${i + 1}" data-index="${i}" data-cursor="Смотреть ♡" aria-label="${t.title} — открыть фото">
        <span class="bento__inner">
          <span class="bento__media"><img src="${p.thumb}" alt="" loading="lazy" decoding="async" draggable="false" style="object-position:${t.focus || '50% 35%'}" /></span>
          <span class="bento__shade"></span>
          <span class="bento__num">${String(i + 1).padStart(2, '0')}</span>
          <span class="bento__title">${t.title}</span>
          <span class="pill-read">Смотреть ↗</span>
        </span>
      </button>`;
    })
    .join('');

  const cards = [...grid.querySelectorAll('.bento__card')];
  const items = traits.map((t) => ({ src: photo(t.photo, t.title).src, caption: t.title }));
  cards.forEach((card) => {
    card.addEventListener('click', () => lightbox.open(items, Number(card.dataset.index), card));
    if (mq(media.fine) && !mq(media.reduce)) {
      tiltOnHover(card, card.querySelector('.bento__inner'));
      rippleOnHover(card, card.querySelector('.bento__media img'));
    }
  });

  if (!mq(media.reduce)) {
    gsap.set(cards, { opacity: 0, y: 60, scale: 0.96 });
    ScrollTrigger.batch(cards, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: 1.1, stagger: 0.1 }),
    });
    const mm = gsap.matchMedia();
    mm.add(media.mobile, () => {
      // на телефоне — лёгкий параллакс фото вместо наведения
      cards.forEach((card) => {
        gsap.fromTo(
          card.querySelector('.bento__media img'),
          { yPercent: -6 },
          { yPercent: 6, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } },
        );
      });
    });
  }
}
