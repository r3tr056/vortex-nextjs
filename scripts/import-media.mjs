// Puts the generated images into the site slots (public/media/story/).
// Usage: node scripts/import-media.mjs <media-folder>
// A slot is filled from the first file whose path contains the text. Change the list for new media.
import { mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from './lib/sharp.mjs';
import { unmark } from './lib/unmark.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2];
if (!source) {
  console.error('Usage: node scripts/import-media.mjs <media-folder>');
  process.exit(1);
}
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const media = walk(source).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
const own = (file) => path.join(root, 'public', 'systems', file);

// [slot, source, crop (fractions of the source: left, top, width, height)]
const slots = [
  ['k1', 'Quadcopter_flying_over_mountain'],
  ['k2', 'Sun_rising_over_Himalayan_valley'],
  ['k3', 'Quadcopter_hovering_over'],
  ['k4', 'Warm_sun_over_mountain_ridge'],
  ['k5', 'Aircraft_flying_over_valley'],
  ['k6', 'Night_view_of_mountain_valley'],
  ['k7', 'Quadcopter_flying_above_flooded'],
  ['k8', 'Person_using_laptop_in_tent'],
  // A closer crop of the same picture, so that the page does not show one view two times.
  ['auto-flightcloud', 'Person_using_laptop_in_tent', [0.3, 0.2, 0.55, 0.62]],
  ['auto-ai', 'Person_waving_from_flooded_roof'],
  ['tile-sentinel', 'Drone_on_matte_pedestal'],
  ['tile-stryker', 'Drone_on_pedestal_in_studio'],
  ['tile-shockwave', 'Drone_on_black_pedestal'],
  ['sentinel-hero', 'Drone_on_matte_pedestal'],
  ['stryker-hero', 'Drone_on_pedestal_in_studio'],
  ['shockwave-hero', 'Drone_on_black_pedestal'],
  ['tile-ranger', own('ranger/ranger_on_matte.png')],
  ['ranger-hero', own('ranger/ranger_on_matte.png')],
  ['tile-atlas', own('atlas/atlas_solo_2.png')],
  ['atlas-hero', own('atlas/atlas_hero2.png')],
  ['atlas-hero-b', own('atlas/atlas_hero1.png')],
];

const out = path.join(root, 'public', 'media', 'story');
mkdirSync(out, { recursive: true });
for (const [name, wanted, crop] of slots) {
  const file = path.isAbsolute(wanted) ? wanted : media.find((f) => path.basename(f).startsWith(wanted));
  if (!file) {
    console.warn(`skip ${name}: no file "${wanted}"`);
    continue;
  }
  // The generator puts a small star in the lower right corner. Remove it from the source picture.
  const source = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mark = unmark(source.data, source.info.width, source.info.height, source.info.channels);
  if (!mark) console.warn(`  no star found in ${name}`);
  let image = sharp(source.data, { raw: source.info });
  if (crop) {
    const { width, height } = await image.metadata();
    const [x, y, w, h] = crop;
    image = image.extract({ left: Math.round(x * width), top: Math.round(y * height), width: Math.round(w * width), height: Math.round(h * height) });
  }
  const info = await image.resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(out, `${name}.webp`));
  console.log(`ok ${name} ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB`);
}
