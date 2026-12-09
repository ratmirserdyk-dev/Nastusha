/** Единая точка регистрации GSAP и плагинов (см. .agent/skills/gsap-choreography). */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { Observer } from 'gsap/Observer';
import { CustomEase } from 'gsap/CustomEase';
import { TextPlugin } from 'gsap/TextPlugin';

gsap.registerPlugin(ScrollTrigger, Flip, Observer, CustomEase, TextPlugin);

CustomEase.create('silk', '0.16, 1, 0.3, 1');
CustomEase.create('velvet', '0.65, 0, 0.35, 1');
CustomEase.create('spring', '0.34, 1.56, 0.64, 1');

gsap.defaults({ ease: 'silk', duration: 1 });
ScrollTrigger.config({ ignoreMobileResize: true });

export const media = {
  desktop: '(min-width: 768px)',
  mobile: '(max-width: 767px)',
  fine: '(hover: hover) and (pointer: fine)',
  reduce: '(prefers-reduced-motion: reduce)',
};

export const mq = (query) => window.matchMedia(query).matches;

/** Элемент хотя бы частично в видимой области экрана. */
export function inView(el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
}

export { gsap, ScrollTrigger, Flip, Observer, CustomEase };
