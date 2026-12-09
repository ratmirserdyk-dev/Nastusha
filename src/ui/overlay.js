/**
 * Базовый оверлей: Flip-раскрытие из карточки (десктоп), bottom-sheet со свайпом вниз (мобильный),
 * fade-режим (лайтбокс), стек для Esc, ловушка фокуса, блокировка Lenis.
 */
import { gsap, Flip, Observer, media, mq, inView } from '../core/gsap.js';
import { scrollLock, scrollUnlock } from '../core/scroll.js';

const stack = [];
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

document.addEventListener('keydown', (e) => {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    top.close();
  } else if (e.key === 'Tab') {
    const items = [...top.root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  } else {
    top.onKey?.(e);
  }
});

/**
 * @param {HTMLElement} root
 * @param {{
 *   mode?: 'flip' | 'fade',
 *   onOpen?: (tl: gsap.core.Timeline, info: {mobile: boolean}) => void,
 *   onClosed?: () => void,
 *   onKey?: (e: KeyboardEvent) => void,
 * }} opts
 */
export function createOverlay(root, opts = {}) {
  const mode = opts.mode || 'flip';
  const panel = root.querySelector('[class$="__panel"], .lightbox__stage');
  const backdrop = root.querySelector('[class$="__backdrop"]') || root;
  const scrollers = [...root.querySelectorAll('[data-lenis-prevent]')];
  const handle = root.querySelector('.story__handle');

  let open = false;
  let closing = false;
  let origin = null;
  let opener = null;
  let observer = null;
  let tl = null;

  const api = {
    root,
    panel,
    onKey: opts.onKey,
    get isOpen() {
      return open;
    },
    open: show,
    close: hide,
    /** Сменить карточку-источник (навигация внутри модалки). */
    setOrigin(el) {
      if (origin && origin !== el) gsap.set(origin, { autoAlpha: 1 });
      origin = el;
    },
  };

  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) hide();
  });

  function show(originEl) {
    if (open) return;
    if (closing) {
      // повторное открытие во время закрытия — сначала завершаем закрытие
      tl?.kill();
      finish();
    }
    open = true;
    opener = document.activeElement;
    origin = originEl || null;
    root.hidden = false;
    root.dataset.state = 'open';
    stack.push(api);
    scrollLock();
    scrollers.forEach((s) => (s.scrollTop = 0));

    const mobile = mq(media.mobile);
    const reduce = mq(media.reduce);
    tl?.kill();
    gsap.set(panel, { clearProps: 'transform,opacity' });
    panel.classList.add('is-animating');
    tl = gsap.timeline({ onComplete: () => panel.classList.remove('is-animating') });
    tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0);

    if (reduce) {
      tl.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0);
    } else if (mode === 'fade') {
      tl.fromTo(panel, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.6 }, 0.05);
    } else if (mobile) {
      tl.fromTo(panel, { yPercent: 100 }, { yPercent: 0, duration: 0.8, ease: 'silk' }, 0);
    } else if (origin && inView(origin)) {
      const from = Flip.fit(panel, origin, { scale: true, getVars: true });
      gsap.set(origin, { autoAlpha: 0 });
      tl.from(panel, { ...from, duration: 0.95, ease: 'silk' }, 0);
    } else {
      tl.fromTo(panel, { opacity: 0, y: 40, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.7 }, 0);
    }
    opts.onOpen?.(tl, { mobile });

    requestAnimationFrame(() => {
      const focusTarget = root.querySelector('[data-autofocus]') || root.querySelector('[data-close]');
      focusTarget?.focus({ preventScroll: true });
    });

    if (mode === 'flip' && mobile && !reduce) observer = swipeToClose(mobile);
  }

  function hide() {
    if (!open) return;
    open = false;
    closing = true;
    observer?.kill();
    observer = null;
    const i = stack.indexOf(api);
    if (i > -1) stack.splice(i, 1);

    const mobile = mq(media.mobile);
    const reduce = mq(media.reduce);
    tl?.kill();
    panel.classList.add('is-animating');
    tl = gsap.timeline({ onComplete: finish });
    tl.to(backdrop, { opacity: 0, duration: 0.55, ease: 'power2.inOut' }, 0);

    if (reduce) {
      tl.to(panel, { opacity: 0, duration: 0.2 }, 0);
    } else if (mode === 'fade') {
      tl.to(panel, { opacity: 0, scale: 0.97, duration: 0.4, ease: 'power2.in' }, 0);
    } else if (mobile) {
      tl.to(panel, { yPercent: 100, duration: 0.55, ease: 'velvet' }, 0);
    } else if (origin && inView(origin)) {
      gsap.set(origin, { autoAlpha: 0 });
      tl.to(panel, { ...Flip.fit(panel, origin, { scale: true, getVars: true }), duration: 0.75, ease: 'velvet' }, 0);
      tl.to(panel.children, { opacity: 0, duration: 0.25 }, 0);
    } else {
      tl.to(panel, { opacity: 0, y: 30, scale: 0.97, duration: 0.45, ease: 'power2.in' }, 0);
    }
  }

  function finish() {
    closing = false;
    root.hidden = true;
    root.dataset.state = 'closed';
    panel.classList.remove('is-animating');
    gsap.set(panel, { clearProps: 'all' });
    gsap.set(panel.children, { clearProps: 'opacity' });
    if (origin) gsap.set(origin, { autoAlpha: 1 });
    scrollUnlock();
    opener?.focus?.({ preventScroll: true });
    opts.onClosed?.();
  }

  /** Свайп вниз для закрытия шторки (только телефон). */
  function swipeToClose() {
    let dragging = false;
    let allowed = false;
    const scroller = scrollers[0];
    return Observer.create({
      target: panel,
      type: 'touch,pointer',
      dragMinimum: 6,
      ignore: '.swiper, .story__nav',
      onPress(self) {
        const onHandle = handle && self.event.target.closest?.('.story__handle');
        allowed = onHandle || !scroller || scroller.scrollTop <= 0;
        dragging = false;
      },
      onDrag(self) {
        if (!allowed) return;
        const dy = self.y - self.startY;
        const dx = Math.abs(self.x - self.startX);
        if (!dragging) {
          if (dy > 8 && dy > dx) {
            dragging = true;
            if (scroller) scroller.style.overflow = 'hidden';
          } else return;
        }
        gsap.set(panel, { y: Math.max(0, dy) });
        gsap.set(backdrop, { opacity: 1 - Math.min(dy / 700, 0.6) });
      },
      onRelease(self) {
        if (scroller) scroller.style.overflow = '';
        if (!dragging) return;
        dragging = false;
        const dy = self.y - self.startY;
        if (dy > 110 || self.velocityY > 900) hide();
        else {
          gsap.to(panel, { y: 0, duration: 0.6, ease: 'spring' });
          gsap.to(backdrop, { opacity: 1, duration: 0.4 });
        }
      },
    });
  }

  return api;
}
