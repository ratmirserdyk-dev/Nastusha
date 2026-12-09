/**
 * Автоматический импорт фото.
 *
 * 1. Рекурсивно сканирует ~/Desktop/photos (регистр не важен, .jpg/.jpeg/.png/.webp).
 * 2. Нормализует имена (например «solo1..jpg» → «solo1.jpg», «childhood2.jpg..jpg» → «childhood2.jpg»).
 * 3. Раскладывает по папкам:  public/photos/solo · public/photos/childhood · public/photos/moments
 *    и делает две версии: полноразмерную (≤ 2000px) и миниатюру (≤ 800px) в  …/thumbs/.
 * 4. Пишет src/data/photo-manifest.json — список реально найденных фото с размерами.
 *
 * Если папки ~/Desktop/photos нет (например, сайт собирают на другом компьютере),
 * шаги 1–3 пропускаются, а манифест строится по тому, что уже лежит в public/photos.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(os.homedir(), 'Desktop', 'photos');
const PUBLIC_PHOTOS = path.join(ROOT, 'public', 'photos');
const MANIFEST = path.join(ROOT, 'src', 'data', 'photo-manifest.json');
const EXT = /\.(jpe?g|png|webp)$/i;
const FULL_MAX = 2000;
const THUMB_MAX = 800;

let sharp = null;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('[photos] sharp недоступен — фото будут скопированы без сжатия.');
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    if (d.isDirectory()) return walk(full);
    return EXT.test(d.name) ? [full] : [];
  });
}

/** «solo1..jpg» → { stem: 'solo1', ext: 'jpg' } */
function normalize(file) {
  const base = path.basename(file).toLowerCase();
  const stem = (base.match(/^[a-z0-9_-]+/) || [base.replace(EXT, '')])[0];
  let ext = base.match(EXT)[1].toLowerCase();
  if (ext === 'jpeg') ext = 'jpg';
  return { stem, ext };
}

function category(stem) {
  if (stem.startsWith('solo')) return 'solo';
  if (stem.startsWith('childhood')) return 'childhood';
  return 'moments';
}

async function writeVersion(src, dest, max) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs) return;
  if (!sharp) {
    fs.copyFileSync(src, dest);
    return;
  }
  const img = sharp(src).rotate().resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true });
  if (dest.endsWith('.png')) await img.png({ compressionLevel: 9 }).toFile(dest);
  else if (dest.endsWith('.webp')) await img.webp({ quality: 82 }).toFile(dest);
  else await img.jpeg({ quality: 82, mozjpeg: true, progressive: true }).toFile(dest);
}

async function importFromDesktop() {
  const files = walk(SOURCE);
  if (!files.length) {
    console.log(`[photos] ${SOURCE} не найдена или пуста — используем уже импортированные фото.`);
    return;
  }
  let count = 0;
  for (const file of files) {
    const { stem, ext } = normalize(file);
    const cat = category(stem);
    const name = `${stem}.${ext}`;
    await writeVersion(file, path.join(PUBLIC_PHOTOS, cat, name), FULL_MAX);
    await writeVersion(file, path.join(PUBLIC_PHOTOS, cat, 'thumbs', name), THUMB_MAX);
    count++;
  }
  console.log(`[photos] импортировано ${count} фото из ${SOURCE}`);
}

async function size(file) {
  if (!sharp) return {};
  try {
    const m = await sharp(file).metadata();
    return { w: m.width, h: m.height };
  } catch {
    return {};
  }
}

async function buildManifest() {
  const manifest = {};
  for (const cat of ['solo', 'childhood', 'moments']) {
    const dir = path.join(PUBLIC_PHOTOS, cat);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).filter((n) => EXT.test(n)).sort()) {
      const key = `${cat}/${name}`;
      const hasThumb = fs.existsSync(path.join(dir, 'thumbs', name));
      manifest[key] = { ...(await size(path.join(dir, name))), thumb: hasThumb };
    }
  }
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`[photos] манифест: ${Object.keys(manifest).length} фото → src/data/photo-manifest.json`);
}

await importFromDesktop();
await buildManifest();
