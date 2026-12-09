/** Сцена 6: письмо построчно + созвездие-сердце + «Загадать желание ✨» с конфетти. */
import confetti from 'canvas-confetti';
import { LOVE_COLORS, heartShapes } from '../core/hearts.js';
import { gsap, ScrollTrigger, media, mq } from '../core/gsap.js';
import { scrollLock, scrollUnlock } from '../core/scroll.js';
import { letter } from '../data/memories.js';
import { createFinaleScene } from '../webgl/finaleScene.js';


/** Звёзды на контуре сердца (параметрическая кривая) — тонкое созвездие. */
function buildConstellation(svg) {
  const pts = [];
  const N = 16;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    // лёгкая «рукотворная» неровность, как у настоящих созвездий
    pts.push([x + Math.sin(i * 7.3) * 0.5, y + Math.cos(i * 3.1) * 0.5]);
  }
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ') + ' Z';
  const strays = [
    [-18, -14],
    [17, -12],
    [-15, 15],
    [18, 12],
    [0, -16],
  ];
  svg.innerHTML = `
    <path class="constellation__line" d="${d}" vector-effect="non-scaling-stroke" />
    ${pts.map(([x, y]) => `<circle class="constellation__star" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="0.32" />`).join('')}
    ${strays.map(([x, y]) => `<circle class="constellation__star constellation__star--far" cx="${x}" cy="${y}" r="0.2" />`).join('')}`;
  return {
    line: svg.querySelector('.constellation__line'),
    stars: [...svg.querySelectorAll('.constellation__star')],
  };
}

export function initFinale() {
  const section = document.querySelector('.finale');
  const article = section.querySelector('.letter');
  const button = section.querySelector('.btn--wish');
  const celebrate = section.querySelector('.celebrate');
  const again = section.querySelector('.celebrate__again');
  const reduce = mq(media.reduce);

  article.innerHTML = `
    <p class="letter__greeting letter__line">${letter.greeting}</p>
    ${letter.lines.map((l) => `<p class="letter__line">${l}</p>`).join('')}
    <p class="letter__closing letter__line">${letter.closing}</p>
    <p class="letter__sign letter__line">${letter.signature}<span>${letter.stamp}</span></p>`;

  let scene = null;
  try {
    scene = createFinaleScene(section.querySelector('.finale__canvas'));
  } catch (err) {
    console.warn('WebGL недоступен в финале', err);
  }
  const { line, stars } = buildConstellation(section.querySelector('.constellation'));
  const length = line.getTotalLength();
  gsap.set(line, { strokeDasharray: length, strokeDashoffset: reduce ? 0 : length });

  if (!reduce) {
    const lines = [...article.querySelectorAll('.letter__line')];
    const blur = mq(media.desktop);
    lines.forEach((l) => {
      gsap.fromTo(
        l,
        { opacity: 0, y: 26, filter: blur ? 'blur(8px)' : 'none' },
        {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 1.2,
          scrollTrigger: { trigger: l, start: 'top 88%', toggleActions: 'play none none reverse' },
        },
      );
    });
    // созвездие прорисовывается по мере чтения письма
    gsap.to(line, {
      strokeDashoffset: 0,
      ease: 'none',
      scrollTrigger: { trigger: article, start: 'top 70%', end: 'bottom 60%', scrub: 1 },
    });
    gsap.from(stars, {
      opacity: 0,
      scale: 0,
      transformOrigin: 'center',
      stagger: 0.05,
      duration: 0.8,
      scrollTrigger: { trigger: section, start: 'top 60%', once: true },
    });
  }

  function burst() {
    const shapes = heartShapes();
    const base = { colors: LOVE_COLORS, shapes, disableForReducedMotion: true, zIndex: 400, ticks: 260, scalar: 1.05 };
    confetti({ ...base, particleCount: 120, spread: 80, startVelocity: 48, origin: { y: 0.72 } });
    setTimeout(() => confetti({ ...base, particleCount: 70, angle: 60, spread: 60, origin: { x: 0, y: 0.8 } }), 250);
    setTimeout(() => confetti({ ...base, particleCount: 70, angle: 120, spread: 60, origin: { x: 1, y: 0.8 } }), 400);
    setTimeout(() => confetti({ ...base, particleCount: 90, spread: 160, startVelocity: 30, gravity: 0.6, origin: { y: 0.3 } }), 900);
  }

  let open = false;
  function wish() {
    if (open) return;
    open = true;
    section.classList.add('is-wished');
    scrollLock();
    const tl = gsap.timeline();
    tl.to(line, { strokeDashoffset: 0, duration: 1, ease: 'power2.out' }, 0);
    tl.to(stars, { scale: 1.8, transformOrigin: 'center', duration: 0.5, stagger: 0.03, yoyo: true, repeat: 1, ease: 'power2.inOut' }, 0);
    if (scene) tl.to(scene.uniforms.uBloom, { value: 1, duration: 2.4, ease: 'power2.out' }, 0);
    tl.call(burst, [], 0.3);
    celebrate.hidden = false;
    celebrate.dataset.state = 'open';
    celebrate.setAttribute('aria-hidden', 'false');
    tl.fromTo(celebrate, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9 }, 0.6);
    tl.fromTo(celebrate.querySelector('.celebrate__num'), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.6, ease: 'spring' }, 0.8);
    tl.fromTo(celebrate.querySelector('.celebrate__title'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2 }, 1.1);
    const sub = celebrate.querySelector('.celebrate__sub');
    tl.fromTo(sub, { text: '' }, { text: 'Желание загадано ♡', duration: 1, ease: 'none' }, 1.5);
    tl.fromTo(again, { opacity: 0 }, { opacity: 1, duration: 0.8 }, 2.6);
    tl.call(() => again.focus({ preventScroll: true }), [], 2.7);
  }

  function close() {
    if (!open) return;
    open = false;
    gsap.to(celebrate, {
      autoAlpha: 0,
      duration: 0.6,
      onComplete: () => {
        celebrate.dataset.state = 'closed';
        celebrate.setAttribute('aria-hidden', 'true');
        scrollUnlock();
        button.focus({ preventScroll: true });
      },
    });
    if (scene) gsap.to(scene.uniforms.uBloom, { value: 0.35, duration: 2 });
  }

  button.addEventListener('click', wish);
  again.addEventListener('click', () => {
    burst();
    close();
  });
  celebrate.addEventListener('click', (e) => e.target === celebrate && close());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && open && close());

  ScrollTrigger.create({
    trigger: section,
    start: 'top 60%',
    onEnter: () => section.classList.add('is-near'),
  });
}
