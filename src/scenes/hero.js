/** Сцена 1: Hero — бьющееся сердце + побуквенное появление имени; тап по экрану = «тук» и взрыв сердечек. */
import { gsap, media, mq } from '../core/gsap.js';
import { splitWords } from '../core/split.js';
import { heartBurst } from '../core/hearts.js';
import { createHeroScene } from '../webgl/heroScene.js';

export function initHero() {
  const section = document.querySelector('.hero');
  const canvas = section.querySelector('.hero__canvas');
  const name = section.querySelector('[data-hero-name]');
  const tagline = section.querySelector('[data-hero-tagline]');
  const meta = section.querySelector('[data-hero-meta]');
  const kicker = section.querySelector('.hero__kicker');
  const tap = section.querySelector('.hero__tap');
  const cue = section.querySelector('.hero__cue');
  const content = section.querySelector('.hero__content');
  const reduce = mq(media.reduce);

  let webgl = null;
  try {
    webgl = createHeroScene(canvas);
  } catch (err) {
    console.warn('WebGL недоступен, используется CSS-фон', err);
    section.classList.add('no-webgl');
  }

  const nameSplit = splitWords(name);
  const tagSplit = splitWords(tagline);

  const intro = gsap.timeline({ paused: true });
  if (webgl) {
    intro.to(webgl.uniforms.uIntro, { value: 1, duration: reduce ? 0.01 : 1.6, ease: 'power2.out', onUpdate: () => reduce && webgl.renderOnce() }, 0);
    intro.fromTo(webgl.beat, { intro: 0.4 }, { intro: 1, duration: reduce ? 0.01 : 1.8, ease: 'elastic.out(1, 0.5)' }, 0.1);
  }
  if (reduce) {
    intro.set([kicker, cue, meta, tap], { opacity: 1 }, 0);
  } else {
    intro
      .fromTo(kicker, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.2 }, 0.3)
      .fromTo(nameSplit.chars, { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.5, stagger: 0.06 }, 0.4)
      .fromTo(tagSplit.chars, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.018 }, 1)
      .fromTo(meta.children, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, 1.4)
      .fromTo([tap, cue], { opacity: 0 }, { opacity: 1, duration: 1, stagger: 0.2 }, 1.8);

    gsap.to(content, {
      yPercent: -18,
      opacity: 0.15,
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
    });
  }

  // тап / клик по сердцу: сильный удар, волна и сердечки из точки касания
  let last = 0;
  section.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    const now = performance.now();
    if (now - last < 180) return;
    last = now;
    webgl?.kick();
    heartBurst(e.clientX / innerWidth, e.clientY / innerHeight, { count: 28, velocity: 16 });
    if (tap) gsap.to(tap, { opacity: 0, duration: 0.6 });
  });

  return { intro };
}
