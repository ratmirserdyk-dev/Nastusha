/**
 * Глава I.
 * 1) Огромное число возраста: при скролле считает 0 → 15, а внутри цифр сменяются фото —
 *    от детских к сегодняшнему портрету. На «15» — маленький взрыв сердечек.
 * 2) Детские фото — россыпь полароидов с номерами 01, 02, 03…
 */
import { gsap, ScrollTrigger, media, mq } from '../core/gsap.js';
import { heartBurst } from '../core/hearts.js';
import { photo, foundPhotos, hasPhoto } from '../data/photos.js';
import { growingUp, childhoodPhotos, site } from '../data/memories.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const yearsWord = (n) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'год';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'года';
  return 'лет';
};

// Видимая область SVG (viewBox «0 110 1200 780») и параметры цифр — те же, что в index.html / CSS
const VB = { x: 0, y: 110, w: 1200, h: 780 };
const TEXT = { x: 600, y: 860, size: 1000, spacing: -60 };

/**
 * «Чернильный центр» числа: самая толстая точка штриха (максимум distance transform по маске цифр).
 * Туда ставится лицо — так оно всегда внутри цифры, а не в дырке «0» или в просвете между цифрами.
 */
/** Рисует число на canvas в масштабе k. Этим же рисунком делается маска — форма и расчёт всегда совпадают. */
function drawDigits(n, k, background) {
  const W = Math.round(VB.w * k);
  const H = Math.round(VB.h * k);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${TEXT.size * k}px Manrope`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${TEXT.spacing * k}px`;
  const text = String(n);
  // letterSpacing добавляется и после последней цифры — компенсируем, чтобы число стояло ровно по центру
  const shift = 'letterSpacing' in ctx ? (TEXT.spacing * k) / 2 : 0;
  ctx.fillText(text, (TEXT.x - VB.x) * k - shift, (TEXT.y - VB.y) * k);
  return { canvas, ctx, W, H };
}

const maskCache = new Map();
function digitMask(n) {
  if (!maskCache.has(n)) maskCache.set(n, drawDigits(n, 1.5, '#000').canvas.toDataURL('image/png'));
  return maskCache.get(n);
}

const inkCache = new Map();
function inkCenter(n) {
  if (inkCache.has(n)) return inkCache.get(n);
  const k = 0.2;
  const { ctx, W, H } = drawDigits(n, k);
  const alpha = ctx.getImageData(0, 0, W, H).data;

  // двухпроходная chamfer-дистанция до фона
  const d = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) d[i] = alpha[i * 4 + 3] > 127 ? 1e6 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[y * W + x]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414);
    }
  // габариты и центр масс «чернил» — лицо тянем к середине цифр, а не в угол
  let minX = W, minY = H, maxX = 0, maxY = 0, cx = 0, cy = 0, count = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (d[y * W + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        cx += x;
        cy += y;
        count++;
      }
  cx /= count || 1;
  cy /= count || 1;
  let best = { x: cx, y: cy, r: 1, score: -Infinity };
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414);
    }
  // среди самых толстых мест штриха (≥ 85% максимума) берём ближайшее к центру масс:
  // у «7» это середина диагонали, у «0» — бок овала, а не стык или угол
  let maxD = 0;
  for (let i = 0; i < W * H; i++) if (d[i] > maxD) maxD = d[i];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = d[y * W + x];
      if (v < maxD * 0.85) continue;
      const score = -Math.hypot(x - cx, (y - cy) * 1.2);
      if (score > best.score) best = { x, y, r: v, score };
    }
  const res = {
    x: best.x / k + VB.x,
    y: best.y / k + VB.y,
    r: best.r / k,
    box: { x: minX / k + VB.x, y: minY / k + VB.y, width: (maxX - minX + 1) / k, height: (maxY - minY + 1) / k },
  };
  inkCache.set(n, res);
  return res;
}

const DEFAULT_FACE = [0.5, 0.35, 0.3];

/** Где поставить фото, чтобы лицо попало в толстую часть цифры, а фото закрыло всё число. */
function placement(frame, n) {
  const [fx, fy, fw] = frame.face;
  const ink = inkCenter(n);
  const box = ink.box;
  const faceWidth = ink.r * 3; // лицо чуть шире штриха: глаза-нос-губы внутри цифры
  let s = faceWidth / (fw * frame.w);
  s = Math.max(s, box.width / frame.w, box.height / frame.h);
  const w = frame.w * s;
  const h = frame.h * s;
  let x = ink.x - fx * w;
  let y = ink.y - fy * h;
  // фото должно закрывать все цифры, без пустых краёв
  x = gsap.utils.clamp(box.x + box.width - w, box.x, x);
  y = gsap.utils.clamp(box.y + box.height - h, box.y, y);
  return { x, y, width: w, height: h };
}

function initAge(section) {
  const root = section.querySelector('.age');
  const svg = root.querySelector('.age__svg');
  const layer = root.querySelector('.age__photos');
  const mask = root.querySelector('.age__mask');
  const unit = root.querySelector('.age__unit');
  const hint = root.querySelector('.age__hint');
  const target = site.turning;

  // кадры: детские по порядку, последний — «сейчас»
  const frames = [...growingUp.frames.filter(hasPhoto).map((p) => photo(p)), photo(growingUp.now, 'сейчас')].map((f) => ({
    ...f,
    face: growingUp.faces[f.path] || DEFAULT_FACE,
  }));
  const images = frames.map((f) => {
    const img = document.createElementNS(SVG_NS, 'image');
    img.setAttribute('href', f.src);
    img.setAttribute('preserveAspectRatio', 'none');
    img.setAttribute('opacity', '0');
    layer.appendChild(img);
    return img;
  });

  function place(n, animate) {
    frames.forEach((f, i) => {
      const attr = placement(f, n);
      const visible = Number(images[i].getAttribute('opacity')) > 0.01;
      if (animate && visible) gsap.to(images[i], { attr, duration: 0.7, ease: 'power3.out', overwrite: true });
      else gsap.set(images[i], { attr });
    });
  }

  let shown = -1;
  let celebrated = false;
  function setNumber(n, animate) {
    if (n === shown) return;
    shown = n;
    mask.setAttribute('href', digitMask(n));
    unit.textContent = yearsWord(n);
    svg.setAttribute('aria-label', `${n} ${yearsWord(n)}`);
    place(n, animate);
    if (animate) gsap.fromTo(layer, { scale: 1.04 }, { scale: 1, duration: 0.5, ease: 'power3.out', overwrite: true });
    if (n === target && !celebrated && animate) {
      celebrated = true;
      const r = svg.getBoundingClientRect();
      heartBurst((r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, { count: 40, velocity: 22 });
    }
  }

  // p: 0..1 — прогресс скролла; число дорастает до 15 к 85% и держится
  function render(p, animate = true) {
    const k = gsap.utils.clamp(0, 1, p / 0.85);
    const f = k * (images.length - 1);
    images.forEach((img, i) => img.setAttribute('opacity', gsap.utils.clamp(0, 1, 1 - Math.abs(f - i)).toFixed(3)));
    setNumber(Math.round(k * target), animate);
  }

  // после загрузки шрифта цифр пересчитываем «чернильные центры»
  document.fonts?.load(`800 100px Manrope`).then(() => {
    inkCache.clear();
    maskCache.clear();
    const n = shown;
    shown = -1;
    setNumber(n < 0 ? 0 : n, false);
  });

  if (mq(media.reduce)) {
    root.classList.add('is-static');
    render(1, false);
    return;
  }

  render(0, false);
  const state = { p: 0 };
  gsap.to(state, {
    p: 1,
    ease: 'none',
    onUpdate: () => render(state.p),
    scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  });
  gsap.to(hint, { opacity: 0, ease: 'none', scrollTrigger: { trigger: root, start: 'top top', end: '+=200', scrub: true } });
}

function initSnaps(section, lightbox) {
  const grid = section.querySelector('.snaps');
  const items = foundPhotos(childhoodPhotos, 'детство');
  const TILT = [-6, 4, -3, 5, -5, 3, -4, 6];
  const LIFT = [0, 34, -8, 26, -4, 20, 8, -6];

  grid.innerHTML = items
    .map(
      (p, i) => `
      <button class="snap" style="--r:${TILT[i % TILT.length]}deg;--lift:${LIFT[i % LIFT.length]}px" data-index="${i}" data-cursor="Смотреть ♡" aria-label="Открыть детское фото ${i + 1}">
        <span class="snap__photo"><img src="${p.thumb}" alt="Детское фото ${i + 1}" loading="lazy" decoding="async" draggable="false" /></span>
        <span class="snap__num">${String(i + 1).padStart(2, '0')}</span>
      </button>`,
    )
    .join('');

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.snap');
    if (btn) lightbox.open(items.map((p) => ({ src: p.src })), Number(btn.dataset.index), btn);
  });

  if (!mq(media.reduce)) {
    const snaps = [...grid.children];
    // итоговая поза совпадает с CSS (наклон и сдвиг), поэтому после clearProps нет скачка
    const pose = (el) => {
      const r = parseFloat(el.style.getPropertyValue('--r')) || 0;
      const lift = parseFloat(el.style.getPropertyValue('--lift')) || 0;
      return mq(media.mobile) ? { rotation: r * 0.6, y: 0 } : { rotation: r, y: lift };
    };
    gsap.set(snaps, { opacity: 0, y: 140, rotation: 0, transition: 'none' });
    ScrollTrigger.batch(snaps, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          opacity: 1,
          y: (i, el) => pose(el).y,
          rotation: (i, el) => pose(el).rotation,
          duration: 1.2,
          ease: 'spring',
          stagger: 0.09,
          // дальше позой и наведением управляет CSS
          onComplete: () => gsap.set(batch, { clearProps: 'transform,transition,opacity' }),
        }),
    });
  }
}

export function initChildhood({ lightbox }) {
  const section = document.querySelector('.childhood');
  initAge(section);
  initSnaps(section, lightbox);
}
