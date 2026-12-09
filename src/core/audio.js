/**
 * Наша песня — Zombie (The Cranberries).
 * Играет файл public/audio/zombie.mp3 прямо на сайте. Если файла нет, hasSong = false,
 * и мини-плеер показывает встроенный Spotify.
 */
import { gsap } from './gsap.js';
import { site } from '../data/memories.js';

const SONG_URL = `${import.meta.env.BASE_URL}${site.song.file}`;

class Soundtrack {
  constructor() {
    this.hasSong = false;
    this.playing = false;
    this.audio = null;
    this.listeners = new Set();
    this.ready = this.detect();
  }

  async detect() {
    try {
      const res = await fetch(SONG_URL, { method: 'HEAD', cache: 'no-store' });
      const type = res.headers.get('content-type') || '';
      this.hasSong = res.ok && /audio|mpeg|octet-stream/.test(type);
    } catch {
      this.hasSong = false;
    }
    if (this.hasSong) {
      this.audio = new Audio(SONG_URL);
      this.audio.loop = true;
      this.audio.preload = 'metadata';
      ['timeupdate', 'loadedmetadata'].forEach((ev) => this.audio.addEventListener(ev, () => this.emit()));
    }
    this.emit();
    return this.hasSong;
  }

  onChange(cb) {
    this.listeners.add(cb);
    cb(this);
    return () => this.listeners.delete(cb);
  }

  emit() {
    this.listeners.forEach((cb) => cb(this));
  }

  get progress() {
    const a = this.audio;
    return a && a.duration ? a.currentTime / a.duration : 0;
  }

  seek(fraction) {
    if (this.audio?.duration) this.audio.currentTime = fraction * this.audio.duration;
  }

  async play() {
    await this.ready;
    if (!this.hasSong || this.playing) return;
    this.playing = true;
    this.emit();
    gsap.killTweensOf(this.audio);
    this.audio.volume = 0;
    try {
      await this.audio.play();
      gsap.to(this.audio, { volume: 0.85, duration: 1.4, ease: 'power2.out' });
    } catch {
      this.playing = false;
      this.emit();
    }
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    this.emit();
    const a = this.audio;
    gsap.to(a, { volume: 0, duration: 0.6, ease: 'power2.out', onComplete: () => !this.playing && a.pause() });
  }

  toggle() {
    return this.playing ? this.pause() : this.play();
  }
}

export const soundtrack = new Soundtrack();
