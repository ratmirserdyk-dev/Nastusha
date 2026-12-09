/**
 * Резолвер фото: превращает путь вида 'solo/solo1.jpg' в готовые URL.
 * Если файла нет в манифесте — отдаёт изящную латте-заглушку (SVG),
 * поэтому сайт всегда выглядит законченным.
 */
import manifest from './photo-manifest.json';

const BASE = import.meta.env.BASE_URL;

export const hasPhoto = (path) => Boolean(manifest[path]);

function placeholder(label = 'фото скоро появится') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
  <defs>
    <radialGradient id="g" cx="50%" cy="35%" r="75%">
      <stop offset="0" stop-color="#E6D3BC"/><stop offset=".55" stop-color="#C8A98E"/><stop offset="1" stop-color="#8A6A52"/>
    </radialGradient>
  </defs>
  <rect width="800" height="1000" fill="url(#g)"/>
  <rect x="40" y="40" width="720" height="920" fill="none" stroke="#F3E5D8" stroke-opacity=".55" stroke-width="2"/>
  <text x="400" y="470" text-anchor="middle" font-family="Georgia, serif" font-size="120" fill="#F3E5D8">✦</text>
  <text x="400" y="580" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="40" fill="#231914" fill-opacity=".75">${label}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * @param {string|string[]} pathOrChain путь или цепочка запасных путей (берётся первый найденный)
 * @param {string} [label] подпись для заглушки
 */
export function photo(pathOrChain, label) {
  const chain = Array.isArray(pathOrChain) ? pathOrChain : [pathOrChain];
  const path = chain.find(hasPhoto);
  if (!path) {
    const src = placeholder(label);
    return { src, thumb: src, w: 800, h: 1000, found: false, path: chain[0] };
  }
  const meta = manifest[path];
  const [dir, name] = path.split('/');
  const src = `${BASE}photos/${path}`;
  const thumb = meta.thumb ? `${BASE}photos/${dir}/thumbs/${name}` : src;
  return { src, thumb, w: meta.w || 800, h: meta.h || 1000, found: true, path };
}

/** Только найденные фото (без пустых рамок). Если не нашлось ни одного — одна заглушка. */
export function foundPhotos(list, label) {
  const found = list.filter((item) => hasPhoto(typeof item === 'string' ? item : item.src));
  if (!found.length) return [{ ...photo('__missing__', label), caption: label || '' }];
  return found.map((item) => {
    const entry = typeof item === 'string' ? { src: item } : item;
    return { ...photo(entry.src), caption: entry.caption || '' };
  });
}
