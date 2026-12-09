/** Сцена 4: «Наши счастливые моменты» — закреплённый горизонтальный трек (десктоп) / вертикальная лента (телефон). */
import { gsap, ScrollTrigger, media, mq } from '../core/gsap.js';
import { photo } from '../data/photos.js';
import { moments } from '../data/memories.js';
import { rippleOnHover, tiltOnHover } from './portrait.js';

export function initMoments({ openStory }) {
  const section = document.querySelector('.moments');
  const pin = section.querySelector('.moments__pin');
  const track = section.querySelector('.moments__track');
  const bar = section.querySelector('.moments__progress span');

  track.innerHTML = moments
    .map((m, i) => {
      const cover = photo(m.photos[0], m.title);
      return `
      <article class="m-card">
        <span class="m-card__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <button class="m-card__btn" data-index="${i}" data-cursor="Открыть историю ♡" aria-label="Открыть историю «${m.title}»">
          <span class="m-card__inner">
            <span class="m-card__media"><img src="${cover.thumb}" alt="" loading="lazy" decoding="async" draggable="false" /></span>
            <span class="m-card__meta">
              <span class="m-card__pill">${m.date}</span>
              <span class="m-card__count">${m.photos.length} фото</span>
            </span>
            <span class="m-card__title">${m.title}</span>
            <span class="m-card__teaser">${m.teaser}</span>
            <span class="pill-read">Читать ↗</span>
          </span>
        </button>
      </article>`;
    })
    .join('');

  const buttons = [...track.querySelectorAll('.m-card__btn')];
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => openStory(Number(btn.dataset.index), btn));
    if (mq(media.fine) && !mq(media.reduce)) {
      tiltOnHover(btn, btn.querySelector('.m-card__inner'));
      rippleOnHover(btn, btn.querySelector('.m-card__media img'));
    }
  });

  const mm = gsap.matchMedia();
  mm.add({ desktop: media.desktop, mobile: media.mobile, reduce: media.reduce }, ({ conditions }) => {
    const cards = gsap.utils.toArray('.m-card', track);
    if (conditions.reduce) return;

    if (conditions.desktop) {
      const distance = () => Math.max(0, track.scrollWidth - innerWidth);
      const scroll = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          pin,
          start: 'top top',
          end: () => `+=${distance()}`,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 1,
          onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
        },
      });
      // параллакс внутри карточек, привязанный к горизонтальному движению
      cards.forEach((card) => {
        gsap.fromTo(
          card.querySelector('.m-card__media img'),
          { xPercent: -8 },
          {
            xPercent: 8,
            ease: 'none',
            scrollTrigger: { trigger: card, containerAnimation: scroll, start: 'left right', end: 'right left', scrub: true },
          },
        );
        gsap.from(card, {
          rotate: 4,
          y: 60,
          opacity: 0.2,
          ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: scroll, start: 'left 100%', end: 'left 60%', scrub: true },
        });
      });
    } else {
      cards.forEach((card) => {
        gsap.from(card, {
          opacity: 0,
          y: 70,
          duration: 1.1,
          scrollTrigger: { trigger: card, start: 'top 90%', once: true },
        });
        gsap.fromTo(
          card.querySelector('.m-card__media img'),
          { yPercent: -7 },
          { yPercent: 7, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } },
        );
      });
    }
  });

  return { getCard: (i) => buttons[i] };
}
