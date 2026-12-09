/** Модалка истории: полароиды на Swiper (EffectCards), редакционный текст, навигация по моментам. */
import Swiper from 'swiper';
import { EffectCards, Pagination, Navigation, Keyboard } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/effect-cards';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import { gsap } from '../core/gsap.js';
import { splitLines } from '../core/split.js';
import { createOverlay } from './overlay.js';
import { foundPhotos } from '../data/photos.js';
import { moments } from '../data/memories.js';

const pad = (n) => String(n).padStart(2, '0');

export function createStoryModal({ lightbox, getCard }) {
  const root = document.querySelector('.story');
  const panel = root.querySelector('.story__panel');
  const media = root.querySelector('.story__media');
  const swiperEl = root.querySelector('.story__swiper');
  const wrapper = swiperEl.querySelector('.swiper-wrapper');
  const paginationEl = root.querySelector('.story__pagination');
  const body = root.querySelector('.story__body');
  const pill = root.querySelector('.story__pill');
  const indexEl = root.querySelector('.story__index');
  const title = root.querySelector('.story__title');
  const teaser = root.querySelector('.story__teaser');
  const text = root.querySelector('.story__text');
  const quote = root.querySelector('.story__quote p');
  const counter = root.querySelector('.story__count');
  const prevBtn = root.querySelector('.story__prev');
  const nextBtn = root.querySelector('.story__next');
  const scrollers = root.querySelectorAll('.story__scroll, .story__body');

  // стрелки для десктопа
  const arrows = ['prev', 'next'].map((dir) => {
    const b = document.createElement('button');
    b.className = `story__arrow story__arrow--${dir}`;
    b.setAttribute('aria-label', dir === 'prev' ? 'Предыдущее фото' : 'Следующее фото');
    b.textContent = dir === 'prev' ? '‹' : '›';
    media.appendChild(b);
    return b;
  });

  let current = 0;
  let swiper = null;
  let split = null;
  let photos = [];

  const overlay = createOverlay(root, {
    onOpen(tl, { mobile }) {
      if (!mobile) {
        tl.fromTo(panel.children, { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.05 }, 0.45);
      }
      revealText(tl, mobile ? 0.35 : 0.55);
    },
    onClosed() {
      split?.revert();
      split = null;
    },
    onKey(e) {
      if (e.key === 'ArrowRight') swiper?.slideNext();
      if (e.key === 'ArrowLeft') swiper?.slidePrev();
    },
  });

  function revealText(tl, at) {
    split?.revert();
    split = splitLines(title);
    tl.fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.08, ease: 'silk' }, at);
    tl.fromTo(
      [pill, indexEl, teaser, ...text.children, quote.parentElement],
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'silk' },
      at + 0.1,
    );
  }

  function buildSwiper(m) {
    swiper?.destroy(true, true);
    photos = foundPhotos(m.photos, m.title);
    wrapper.innerHTML = photos
      .map(
        (p, i) => `
      <div class="swiper-slide">
        <figure class="polaroid">
          <div class="polaroid__img"><img src="${p.src}" alt="${m.title} — фото ${i + 1}" ${i > 1 ? 'loading="lazy"' : ''} decoding="async" draggable="false" /></div>
        </figure>
      </div>`,
      )
      .join('');
    const single = photos.length < 2;
    arrows.forEach((a) => (a.hidden = single));
    swiper = new Swiper(swiperEl, {
      modules: [EffectCards, Pagination, Navigation, Keyboard],
      effect: 'cards',
      grabCursor: true,
      cardsEffect: { perSlideOffset: 9, perSlideRotate: 3, rotate: true, slideShadows: false },
      pagination: { el: paginationEl, clickable: true },
      navigation: { prevEl: arrows[0], nextEl: arrows[1] },
      keyboard: { enabled: false },
      allowTouchMove: !single,
    });
    swiper.on('click', (s) => {
      if (s.clickedIndex === s.activeIndex) {
        lightbox.open(photos.map((p) => ({ src: p.src })), s.activeIndex);
      }
    });
  }

  function render(i) {
    current = (i + moments.length) % moments.length;
    const m = moments[current];
    pill.textContent = `${m.date} · ${m.location}`;
    indexEl.textContent = `Момент ${pad(current + 1)} / ${pad(moments.length)}`;
    split?.revert();
    split = null;
    title.textContent = m.title;
    teaser.textContent = m.teaser;
    text.innerHTML = m.story.map((p) => `<p>${p}</p>`).join('');
    quote.textContent = `«${m.quote}»`;
    counter.textContent = `${current + 1} / ${moments.length}`;
    prevBtn.querySelector('span').textContent = moments[(current - 1 + moments.length) % moments.length].title;
    nextBtn.querySelector('span').textContent = moments[(current + 1) % moments.length].title;
    prevBtn.setAttribute('aria-label', 'Предыдущий момент');
    nextBtn.setAttribute('aria-label', 'Следующий момент');
    buildSwiper(m);
  }

  function navigate(dir) {
    const targets = [body, media];
    gsap.to(targets, {
      opacity: 0,
      y: 14,
      duration: 0.28,
      ease: 'power2.in',
      onComplete() {
        render(current + dir);
        overlay.setOrigin(getCard(current));
        scrollers.forEach((s) => (s.scrollTop = 0));
        gsap.set(targets, { opacity: 1, y: 0 });
        const tl = gsap.timeline();
        tl.from(media, { opacity: 0, x: 30 * dir, duration: 0.7, ease: 'silk' }, 0);
        revealText(tl, 0.05);
      },
    });
  }

  prevBtn.addEventListener('click', () => navigate(-1));
  nextBtn.addEventListener('click', () => navigate(1));

  return {
    open(i, card) {
      render(i);
      overlay.open(card);
      // Swiper создан, пока модалка была скрыта, — пересчитываем размеры
      swiper?.update();
    },
  };
}
