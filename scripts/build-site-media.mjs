// Makes the website images from the CAD renders.
// Preferred source: <project>/renders/website/ (wireframe and shaded views from the CAD session).
// Without it, the script makes a cut-out and a line drawing from an older shaded render.
// Usage: node scripts/build-site-media.mjs [hardware-folder]
// The output goes to public/media/. Commit the output: the build does not need the CAD folder.
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from './lib/sharp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hardware = path.resolve(process.argv[2] ?? path.join(root, '..', '..', 'hardware'));
const out = path.join(root, 'public', 'media');

const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const ramp = (v, from, to) => Math.max(0, Math.min(1, (v - from) / (to - from)));

// Each render has a different background, so each has its own alpha rule (0 = background).
const keys = {
  // Light grey studio background.
  light: (r, g, b) => (Math.max(r, g, b) - Math.min(r, g, b) < 24 ? 1 - ramp(luma(r, g, b), 188, 208) : 1),
  // Vertical grey gradient: compare with the background level of the same row.
  gradient: (r, g, b, bg) => ramp(bg - luma(r, g, b), 14, 34),
  // Flat navy background with soft shadows: keep only the light and the very dark pixels.
  navy: (r, g, b) => Math.max(ramp(luma(r, g, b), 66, 92), 1 - ramp(luma(r, g, b), 22, 34)),
};

const jobs = [
  { name: 'ranger', views: 'ranger_V1/renders/website' },
  { name: 'sentinel', views: 'sentinel-platform/renders/website', src: 'sentinel-platform/docs/design_system/gps_cover/C06_drone.png', key: 'gradient' },
  // The Stryker render has text at the top and the bottom: remove those strips.
  { name: 'stryker', views: 'stryker-platforms/renders/website', src: 'stryker-platforms/renders/final/configB_hero.png', key: 'light', crop: { top: 50, bottom: 50 } },
  { name: 'shockwave', views: 'td-avenger-vtol/renders/website', src: 'td-avenger-vtol/renders/revE_full_iso.png', key: 'navy' },
];
// "lines" for dark backgrounds, "ink" for light datasheet backgrounds.
const colours = { lines: [233, 235, 227], ink: [18, 22, 19] };
const webp = { quality: 88, alphaQuality: 90 };

async function pixels(file, crop) {
  let img = sharp(file).removeAlpha();
  if (crop) {
    const { width, height } = await sharp(file).metadata();
    img = img.extract({ left: 0, top: crop.top, width, height: height - crop.top - crop.bottom });
  }
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

function cutout({ data, width, height }, key) {
  const rgba = Buffer.alloc(width * height * 4);
  // 85th percentile of a row = the background level (the aircraft is darker). An arm can fill a
  // full row, so use only the first and last rows and calculate the rows between them.
  const level = (y) => {
    const row = [];
    for (let x = 0; x < width; x += 4) {
      const i = (y * width + x) * 3;
      row.push(luma(data[i], data[i + 1], data[i + 2]));
    }
    row.sort((m, n) => m - n);
    return row[Math.floor(row.length * 0.85)];
  };
  const first = level(2);
  const last = level(height - 3);
  for (let y = 0; y < height; y++) {
    const bg = first + (last - first) * (y / (height - 1));
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      const o = (y * width + x) * 4;
      rgba[o] = data[i];
      rgba[o + 1] = data[i + 1];
      rgba[o + 2] = data[i + 2];
      rgba[o + 3] = Math.round(255 * keys[key](data[i], data[i + 1], data[i + 2], bg));
    }
  }
  return rgba;
}

// Sobel edges of the cut-out (shape and shade steps) as thin lines of one colour.
function lines(rgba, width, height, [red, green, blue]) {
  const grey = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const a = rgba[p * 4 + 3] / 255;
    // The gamma lift keeps edges between two dark parts visible.
    const l = luma(rgba[p * 4], rgba[p * 4 + 1], rgba[p * 4 + 2]) / 255;
    grey[p] = a * (0.35 + 0.65 * Math.sqrt(l));
  }
  const result = Buffer.alloc(width * height * 4);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      const t = p - width;
      const b = p + width;
      const gx = grey[t + 1] + 2 * grey[p + 1] + grey[b + 1] - grey[t - 1] - 2 * grey[p - 1] - grey[b - 1];
      const gy = grey[b - 1] + 2 * grey[b] + grey[b + 1] - grey[t - 1] - 2 * grey[t] - grey[t + 1];
      const edge = ramp(Math.hypot(gx, gy), 0.12, 0.5);
      result[p * 4] = red;
      result[p * 4 + 1] = green;
      result[p * 4 + 2] = blue;
      result[p * 4 + 3] = Math.round(255 * edge);
    }
  }
  return result;
}

mkdirSync(path.join(out, 'cad'), { recursive: true });
mkdirSync(path.join(out, 'brand'), { recursive: true });

// A CAD wireframe (black lines on white or on nothing) as lines of one colour, 1 px thicker.
async function wireframe(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const alpha = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    alpha[p] = (data[i + 3] * (255 - luma(data[i], data[i + 1], data[i + 2]))) / 255;
  }
  const thick = new Uint8Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      thick[p] = Math.max(alpha[p], alpha[p - 1], alpha[p + 1], alpha[p - width], alpha[p + width]);
    }
  }
  return async (colour, target) => {
    const rgba = Buffer.alloc(width * height * 4);
    for (let p = 0; p < width * height; p++) {
      rgba.set(colour, p * 4);
      rgba[p * 4 + 3] = thick[p];
    }
    await sharp(rgba, { raw: { width, height, channels: 4 } }).resize({ width: 2000 }).webp(webp).toFile(target);
  };
}

const target = (file) => path.join(out, 'cad', file);

for (const job of jobs) {
  const view = (kind) => path.join(hardware, job.views, `${job.name}_${kind}.png`);
  if (existsSync(view('iso_shaded')) && existsSync(view('iso_wire'))) {
    await sharp(view('iso_shaded')).resize({ width: 2000 }).webp(webp).toFile(target(`${job.name}.webp`));
    const iso = await wireframe(view('iso_wire'));
    for (const [suffix, colour] of Object.entries(colours)) await iso(colour, target(`${job.name}-${suffix}.webp`));
    for (const side of ['front', 'side', 'top']) {
      if (!existsSync(view(`${side}_wire`))) continue;
      await (await wireframe(view(`${side}_wire`)))(colours.ink, target(`${job.name}-${side}-ink.webp`));
    }
    console.log(`ok ${job.name} (CAD views)`);
    continue;
  }
  const file = job.src && path.join(hardware, job.src);
  if (!file || !existsSync(file)) {
    console.warn(`skip ${job.name}: no source found`);
    continue;
  }
  const px = await pixels(file, job.crop);
  const raw = { width: px.width, height: px.height, channels: 4 };
  const solid = cutout(px, job.key);
  await sharp(solid, { raw }).webp({ quality: 90, alphaQuality: 90 }).toFile(target(`${job.name}.webp`));
  for (const [suffix, colour] of Object.entries(colours)) {
    await sharp(lines(solid, px.width, px.height, colour), { raw }).webp(webp).toFile(target(`${job.name}-${suffix}.webp`));
  }
  console.log(`ok ${job.name} (from a shaded render)`);
}

// Stryker configurations: one wireframe and one shaded view each.
for (const id of ['a', 'b', 'c']) {
  const view = (kind) => path.join(hardware, 'stryker-platforms/renders/website', `stryker_cfg_${id}_iso_${kind}.png`);
  if (existsSync(view('wire'))) await (await wireframe(view('wire')))(colours.ink, target(`stryker-cfg-${id}-ink.webp`));
  if (existsSync(view('shaded'))) await sharp(view('shaded')).resize({ width: 2000 }).webp(webp).toFile(target(`stryker-cfg-${id}.webp`));
}

// The logo file has large empty margins. Remove them, so that CSS can set the true height.
const logo = await sharp(path.join(root, 'public', 'vortex_logo.png')).trim().png().toBuffer({ resolveWithObject: true });
await sharp(logo.data).toFile(path.join(out, 'brand', 'logo.png'));
console.log(`ok logo ${logo.info.width}x${logo.info.height}`);

// Favicon: the V mark on the left of the logo.
const mark = await sharp(logo.data)
  .extract({ left: 0, top: 0, width: logo.info.height + 6, height: logo.info.height })
  .trim()
  .resize(96, 96, { fit: 'contain', background: '#0b0d0c' })
  .flatten({ background: '#0b0d0c' })
  .extend({ top: 16, bottom: 16, left: 16, right: 16, background: '#0b0d0c' })
  .png()
  .toBuffer();
await sharp(mark).toFile(path.join(root, 'src', 'app', 'icon.png'));
console.log('ok icon');
