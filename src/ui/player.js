/**
 * Мини-окошко с нашей песней. С файлом zombie.mp3 — свой плеер (play/pause, перемотка);
 * без файла — кнопка разворачивает окно со встроенным Spotify, который играет прямо на сайте.
 */
import { gsap } from '../core/gsap.js';
import { soundtrack } from '../core/audio.js';
import { site } from '../data/memories.js';

const fmt = (s) => {
  if (!Number.isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

export function initPlayer() {
  const root = document.querySelector('.player');
  const btn = root.querySelector('.player__btn');
  const toggle = root.querySelector('.player__toggle');
  const panel = root.querySelector('.player__panel');
  const progress = root.querySelector('.player__progress');
  const fill = progress.querySelector('span');
  const time = root.querySelector('.player__time');
  const cur = root.querySelector('.player__cur');
  const dur = root.querySelector('.player__dur');
  const links = root.querySelector('.player__links');

  links.innerHTML = Object.entries(site.song.links)
    .map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`)
    .join('');

  let embed = null;
  function ensureEmbed() {
    if (embed || soundtrack.hasSong) return;
    embed = document.createElement('iframe');
    embed.className = 'player__embed';
    embed.title = 'Zombie — The Cranberries (Spotify)';
    embed.loading = 'lazy';
    embed.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    embed.src = `https://open.spotify.com/embed/track/${site.song.spotifyId}?utm_source=generator&theme=0`;
    panel.prepend(embed);
  }

  function setOpen(open) {
    root.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Свернуть плеер' : 'Развернуть плеер');
    if (open) {
      ensureEmbed();
      gsap.fromTo(panel, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'silk' });
    }
  }

  toggle.addEventListener('click', () => setOpen(root.dataset.open !== 'true'));

  btn.addEventListener('click', async () => {
    await soundtrack.ready;
    if (soundtrack.hasSong) soundtrack.toggle();
    else setOpen(true);
  });

  // перемотка по полосе прогресса
  const seekAt = (e) => {
    const r = progress.getBoundingClientRect();
    soundtrack.seek(gsap.utils.clamp(0, 1, (e.clientX - r.left) / r.width));
  };
  progress.addEventListener('pointerdown', (e) => {
    progress.setPointerCapture(e.pointerId);
    seekAt(e);
  });
  progress.addEventListener('pointermove', (e) => progress.hasPointerCapture(e.pointerId) && seekAt(e));
  progress.addEventListener('keydown', (e) => {
    const a = soundtrack.audio;
    if (!a) return;
    if (e.key === 'ArrowRight') a.currentTime = Math.min(a.duration, a.currentTime + 5);
    if (e.key === 'ArrowLeft') a.currentTime = Math.max(0, a.currentTime - 5);
  });

  soundtrack.onChange((s) => {
    root.dataset.state = s.playing ? 'playing' : 'paused';
    btn.setAttribute('aria-label', s.playing ? 'Пауза' : 'Включить песню');
    progress.hidden = !s.hasSong;
    time.hidden = !s.hasSong;
    if (s.hasSong && s.audio) {
      fill.style.width = `${s.progress * 100}%`;
      progress.setAttribute('aria-valuenow', String(Math.round(s.progress * 100)));
      cur.textContent = fmt(s.audio.currentTime);
      dur.textContent = fmt(s.audio.duration);
    }
  });

  return {
    /** Вход «со звуком»: играем файл или раскрываем окно со Spotify. */
    async start() {
      await soundtrack.ready;
      if (soundtrack.hasSong) soundtrack.play();
      else setOpen(true);
    },
  };
}
