/** Lenis, синхронизированный с тикером GSAP (см. .agent/skills/lenis-smooth-scroll). */
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger, media, mq } from './gsap.js';

export let lenis = null;
let locks = 0;

export function initScroll() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  if (mq(media.reduce)) return null;

  lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    syncTouch: false,
    wheelMultiplier: 1,
    autoRaf: false,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

/** Блокировка скролла со счётчиком: вложенные оверлеи разблокируют только последним закрытием. */
export function scrollLock() {
  locks += 1;
  if (locks === 1) {
    lenis?.stop();
    document.documentElement.classList.add('is-locked');
  }
}

export function scrollUnlock() {
  locks = Math.max(0, locks - 1);
  if (locks === 0) {
    document.documentElement.classList.remove('is-locked');
    lenis?.start();
  }
}

export function scrollToTarget(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.6 });
  else el.scrollIntoView({ behavior: mq(media.reduce) ? 'auto' : 'smooth' });
}

export function scrollVelocity() {
  return lenis ? lenis.velocity : 0;
}

export function scrollDirection() {
  return lenis ? lenis.direction : 0;
}
