// Makes the turntable frames for the product scroll story.
// Source files (from the CAD sessions, in <project>/renders/website/):
//   <name>_turn_wire_NNN.png     wireframe, black lines on white or transparent
//   <name>_turn_shaded_NNN.png   shaded, on transparent or flat white (NNN = angle, three digits)
//   <name>_layout_wire_NN.png    frames of a layout change (Stryker battery), NN = 00, 01 ...
// Atlas has no CAD model. Put the generated pictures in media-src/turn/atlas/ as
//   wire_NNN.png (black lines on white) and real_NNN.png (on a flat #0b0d0c background).
// Output: public/media/turn/<name>/wire-NNN.webp (light lines), shaded-NNN.webp (cut-out)
// and public/media/turn/manifest.json.
// Usage: node scripts/build-turntable.mjs [hardware-folder]
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from './lib/sharp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hardware = path.resolve(process.argv[2] ?? path.join(root, '..', '..', 'hardware'));
const out = path.join(root, 'public', 'media', 'turn');

const jobs = [
  { name: 'ranger', dir: path.join(hardware, 'ranger_V1/renders/website'), prefix: 'ranger_turn_' },
  { name: 'sentinel', dir: path.join(hardware, 'sentinel-platform/renders/website'), prefix: 'sentinel_turn_' },
  { name: 'stryker', dir: path.join(hardware, 'stryker-platforms/renders/website'), prefix: 'stryker_turn_' },
  { name: 'shockwave', dir: path.join(hardware, 'td-avenger-vtol/renders/website'), prefix: 'shockwave_turn_' },
  // Generated pictures, no CAD model. The real frames keep their dark background.
  { name: 'atlas', dir: path.join(root, 'media-src', 'turn', 'atlas'), prefix: '', real: 'real', keepBackground: true },
];

const WIDTH = 1600;
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const light = [233, 235, 227];

// Black lines on white (or transparent) become light lines on transparent, 1 px thicker.
async function wire(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const alpha = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    alpha[p] = (data[i + 3] * (255 - luma(data[i], data[i + 1], data[i + 2]))) / 255;
  }
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      rgba.set(light, p * 4);
      rgba[p * 4 + 3] = Math.max(alpha[p], alpha[p - 1], alpha[p + 1], alpha[p - width], alpha[p + width]);
    }
  }
  return sharp(rgba, { raw: { width, height, channels: 4 } });
}

// A shaded render on flat white: remove the white that touches the border. White parts stay.
async function cutout(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const size = width * height;
  const alpha = new Uint8Array(size).fill(255);
  const hasAlpha = (() => {
    for (let p = 0; p < size; p += 97) if (data[p * 4 + 3] < 250) return true;
    return false;
  })();
  if (hasAlpha) {
    for (let p = 0; p < size; p++) alpha[p] = data[p * 4 + 3];
  } else {
    const white = (p) => {
      const r = data[p * 4];
      const g = data[p * 4 + 1];
      const b = data[p * 4 + 2];
      return luma(r, g, b) > 238 && Math.max(r, g, b) - Math.min(r, g, b) < 14;
    };
    const stack = [];
    const seen = new Uint8Array(size);
    const push = (p) => {
      if (!seen[p] && white(p)) {
        seen[p] = 1;
        stack.push(p);
      }
    };
    for (let x = 0; x < width; x++) {
      push(x);
      push((height - 1) * width + x);
    }
    for (let y = 0; y < height; y++) {
      push(y * width);
      push(y * width + width - 1);
    }
    while (stack.length) {
      const p = stack.pop();
      alpha[p] = 0;
      const x = p % width;
      if (x > 0) push(p - 1);
      if (x < width - 1) push(p + 1);
      if (p >= width) push(p - width);
      if (p < size - width) push(p + width);
    }
    // A soft edge: a pixel next to the removed white gets half of its alpha.
    const edge = alpha.slice();
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        if (alpha[p] && (!alpha[p - 1] || !alpha[p + 1] || !alpha[p - width] || !alpha[p + width])) edge[p] = 128;
      }
    }
    alpha.set(edge);
  }
  const rgba = Buffer.from(data);
  for (let p = 0; p < size; p++) rgba[p * 4 + 3] = alpha[p];
  return sharp(rgba, { raw: { width, height, channels: 4 } });
}

const save = (image, target) => image.resize({ width: WIDTH }).webp({ quality: 86, alphaQuality: 90 }).toFile(target);

const manifest = {};
for (const job of jobs) {
  if (!existsSync(job.dir)) continue;
  const files = readdirSync(job.dir);
  const list = (kind) =>
    files
      .map((f) => f.match(new RegExp(`^${job.prefix}${kind}_(\\d{3})\\.png$`)))
      .filter(Boolean)
      .map((m) => ({ angle: m[1], file: path.join(job.dir, m[0]) }))
      .sort((a, b) => a.angle.localeCompare(b.angle));
  const wires = list('wire');
  const shaded = list(job.real ?? 'shaded');
  if (!wires.length) continue;
  const folder = path.join(out, job.name);
  mkdirSync(folder, { recursive: true });
  for (const w of wires) await save(await wire(w.file), path.join(folder, `wire-${w.angle}.webp`));
  for (const s of shaded) {
    const image = job.keepBackground ? sharp(s.file).removeAlpha() : await cutout(s.file);
    await save(image, path.join(folder, `shaded-${s.angle}.webp`));
  }
  // Camera data from the CAD session, to place labels on the frames.
  let camera;
  const cameraFile = path.join(job.dir, 'website_turntable.json');
  if (existsSync(cameraFile)) {
    const data = JSON.parse(readFileSync(cameraFile, 'utf8'));
    // The CAD sessions use two key styles for the same data.
    const size = data.size_px ?? [data.picture.width, data.picture.height];
    camera = {
      width: size[0],
      height: size[1],
      elevation: data.elevation_deg,
      pivot: (data.pivot_mm_vehicle ?? data.pivot_vehicle_mm).map((v) => v + 0),
      scale: data.parallel_scale_mm,
    };
  }
  manifest[job.name] = { wire: wires.map((w) => w.angle), shaded: shaded.map((s) => s.angle), dark: Boolean(job.keepBackground), camera };
  console.log(`ok ${job.name}: ${wires.length} wire, ${shaded.length} shaded frames`);
}
// Layout sequences, for example the battery of Stryker that slides: <name>_layout_wire_NN.png
for (const job of jobs) {
  if (!existsSync(job.dir)) continue;
  const frames = readdirSync(job.dir)
    .map((f) => f.match(new RegExp(`^${job.prefix}layout_wire_(\\d{2})\\.png$`)))
    .filter(Boolean)
    .sort((a, b) => a[1].localeCompare(b[1]));
  if (!frames.length) continue;
  const folder = path.join(root, 'public', 'media', 'layout', job.name);
  mkdirSync(folder, { recursive: true });
  for (const m of frames) await save(await wire(path.join(job.dir, m[0])), path.join(folder, `${m[1]}.webp`));
  console.log(`ok ${job.name}: ${frames.length} layout frames`);
}
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest));
if (!Object.keys(manifest).length) console.log('No turntable files found yet.');
