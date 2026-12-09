/** Сцена 3: живой таймер «Мы вместе» с 18.04.2026 + отсчёт до дня рождения. */
import { gsap, media, mq } from '../core/gsap.js';
import { site } from '../data/memories.js';

const plural = (n, [one, few, many]) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};

const UNITS = {
  days: ['день', 'дня', 'дней'],
  hours: ['час', 'часа', 'часов'],
  minutes: ['минута', 'минуты', 'минут'],
  seconds: ['секунда', 'секунды', 'секунд'],
};

function birthdayLine(now) {
  const [, m, d] = site.birthday.split('-').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), m - 1, d);
  if (today.getTime() === next.getTime()) return 'А сегодня твой день, Любимость. С днём рождения ✦';
  if (today > next) next = new Date(now.getFullYear() + 1, m - 1, d);
  const days = Math.round((next - today) / 86400000);
  return `А до твоего дня рождения — ${days} ${plural(days, UNITS.days)}.`;
}

export function initTogether() {
  const section = document.querySelector('.together');
  const nums = Object.fromEntries([...section.querySelectorAll('[data-unit]')].map((el) => [el.dataset.unit, el]));
  const labels = Object.fromEntries(Object.keys(nums).map((k) => [k, nums[k].nextElementSibling]));
  const extra = section.querySelector('.together__extra');
  section.querySelector('.together__origin blockquote').textContent = site.metAt;
  const start = new Date(site.together);
  const reduce = mq(media.reduce);
  const prev = {};

  function update() {
    const now = new Date();
    let diff = Math.max(0, Math.floor((now - start) / 1000));
    const values = {
      days: Math.floor(diff / 86400),
      hours: Math.floor((diff % 86400) / 3600),
      minutes: Math.floor((diff % 3600) / 60),
      seconds: diff % 60,
    };
    for (const [unit, value] of Object.entries(values)) {
      if (prev[unit] === value) continue;
      prev[unit] = value;
      nums[unit].textContent = unit === 'days' ? String(value) : String(value).padStart(2, '0');
      labels[unit].textContent = plural(value, UNITS[unit]);
      if (!reduce && section.dataset.visible === 'true') {
        gsap.fromTo(nums[unit], { yPercent: 35, opacity: 0.2 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'silk' });
      }
    }
    const weeks = Math.floor(values.days / 7);
    const hoursTotal = Math.floor(diff / 3600);
    extra.textContent = `Это ${weeks} ${plural(weeks, ['неделя', 'недели', 'недель'])} и ${hoursTotal.toLocaleString('ru-RU')} ${plural(hoursTotal, UNITS.hours)} рядом с тобой. ${birthdayLine(now)}`;
  }

  new IntersectionObserver(([e]) => (section.dataset.visible = String(e.isIntersecting))).observe(section);
  update();
  setInterval(update, 1000);
}
