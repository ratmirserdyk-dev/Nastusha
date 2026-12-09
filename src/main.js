/**
 * Любимость — точка входа.
 * Порядок: шрифты/стили → Lenis → сцены (в порядке документа, чтобы пины считались верно) → прелоадер → интро.
 */
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/manrope/300.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/800.css';
import '@fontsource/caveat/500.css';

import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/scenes.css';
import './styles/overlays.css';

import { gsap, ScrollTrigger, media, mq } from './core/gsap.js';
import { initScroll, scrollLock, scrollUnlock, scrollToTarget } from './core/scroll.js';
import { initCursor } from './core/cursor.js';
import { splitWords } from './core/split.js';

import { createLightbox } from './ui/lightbox.js';
import { createStoryModal } from './ui/storyModal.js';
import { initPlayer } from './ui/player.js';

import { runPreloader } from './scenes/preloader.js';
import { initHero } from './scenes/hero.js';
import { initChildhood } from './scenes/childhood.js';
import { initPortrait } from './scenes/portrait.js';
import { initTogether } from './scenes/together.js';
import { initMoments } from './scenes/moments.js';
import { initMemes } from './scenes/memes.js';
import { initFinale } from './scenes/finale.js';

import { photo } from './data/photos.js';
import { growingUp, traits, moments } from './data/memories.js';

const reduce = mq(media.reduce);

/** Заголовки секций и подписи: появление по словам/буквам и мягкий fade-up. */
function initReveals() {
  document.querySelectorAll('[data-split]').forEach((el) => {
    if (el.closest('.hero')) return;
    const split = splitWords(el);
    if (reduce) return;
    gsap.fromTo(
      split.chars,
      { yPercent: 115 },
      {
        yPercent: 0,
        duration: 1.2,
        stagger: 0.022,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      },
    );
  });
  if (reduce) return;
  document.querySelectorAll('[data-reveal], .section__head .kicker').forEach((el) => {
    gsap.fromTo(
      el,
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 1.2, scrollTrigger: { trigger: el, start: 'top 90%', once: true } },
    );
  });
}

function initChrome() {
  const bar = document.querySelector('.topbar__progress span');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-scroll-to]');
    if (!a) return;
    e.preventDefault();
    scrollToTarget(a.getAttribute('href'));
  });
}

async function boot() {
  initScroll();
  scrollLock();
  initCursor();

  const lightbox = createLightbox();
  let story = null;

  const hero = initHero();
  initChildhood({ lightbox });
  initPortrait({ lightbox });
  initTogether();
  const gallery = initMoments({ openStory: (i, card) => story.open(i, card) });
  story = createStoryModal({ lightbox, getCard: gallery.getCard });
  initMemes();
  initFinale();
  initReveals();
  initChrome();
  const player = initPlayer();

  ScrollTrigger.addEventListener('refreshInit', () => ScrollTrigger.sort());

  const critical = [
    photo(growingUp.frames[0]).src,
    photo(growingUp.now).src,
    ...traits.slice(0, 3).map((t) => photo(t.photo).thumb),
    ...moments.slice(0, 3).map((m) => photo(m.photos[0]).thumb),
  ].filter((src) => !src.startsWith('data:'));

  // в режиме разработки ?skip пропускает кнопку входа (удобно при правках)
  const skip = import.meta.env.DEV && new URLSearchParams(location.search).has('skip');
  const { sound, exit } = await runPreloader(critical, { auto: skip });
  if (sound) player.start();

  const tl = exit();
  tl.add(() => {
    document.body.dataset.state = 'ready';
    scrollUnlock();
    ScrollTrigger.refresh();
  }, '-=0.6');
  tl.add(() => hero.intro.play(), '-=0.9');

  // после догрузки ленивых картинок/шрифтов пересчитываем триггеры (один раз, с задержкой)
  let t = 0;
  const refresh = () => {
    clearTimeout(t);
    t = setTimeout(() => ScrollTrigger.refresh(), 250);
  };
  window.addEventListener('load', refresh);
  document.fonts?.ready.then(refresh);
}

boot();
