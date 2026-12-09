// Makes the Atlas drawings from one black-on-white wireframe (docs/media/sources/atlas_wireframe.png).
// Output in public/media/cad/: atlas-ink (dark lines), atlas-lines (light lines) and atlas-color
// (theme fills: light dome, graphite structure, lime load).
// Usage: node scripts/build-atlas-drawing.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from './lib/sharp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'docs', 'media', 'sources', 'atlas_wireframe.png');
const out = path.join(root, 'public', 'media', 'cad');

const { data, info } = await sharp(source).greyscale().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const size = width * height;
const luma = new Uint8Array(size);
for (let p = 0; p < size; p++) luma[p] = data[p * channels];

// Line strength 0..255. Very light marks of the background do not count.
const line = new Uint8Array(size);
for (let p = 0; p < size; p++) line[p] = Math.max(0, Math.min(255, (225 - luma[p]) * 1.9));

// Regions between the lines. Region 1 is the background (it touches the border).
const region = new Int32Array(size);
const stack = new Int32Array(size);
const blocked = (p) => line[p] > 70;
const regions = [{ count: 0, x: 0, y: 0 }];
function fill(start) {
  const id = regions.length;
  const found = { count: 0, x: 0, y: 0 };
  let top = 0;
  stack[top++] = start;
  region[start] = id;
  while (top) {
    const p = stack[--top];
    const x = p % width;
    const y = (p / width) | 0;
    found.count++;
    found.x += x;
    found.y += y;
    for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y > 0 ? p - width : -1, y < height - 1 ? p + width : -1]) {
      if (q >= 0 && !region[q] && !blocked(q)) {
        region[q] = id;
        stack[top++] = q;
      }
    }
  }
  regions.push(found);
}
fill(0);
for (let p = 0; p < size; p++) if (!region[p] && !blocked(p)) fill(p);

// Areas of the drawing, as fractions of the picture.
const dome = [[0.434, 0.318], [0.472, 0.255], [0.525, 0.237], [0.563, 0.262], [0.586, 0.315], [0.584, 0.398], [0.52, 0.41], [0.447, 0.392], [0.434, 0.36]];
const load = [[0.455, 0.49], [0.52, 0.488], [0.545, 0.52], [0.578, 0.515], [0.582, 0.585], [0.53, 0.632], [0.5, 0.62], [0.5, 0.598], [0.447, 0.595], [0.445, 0.53]];
const inside = (polygon, x, y) => {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const colour = regions.map((r, id) => {
  if (id <= 1 || !r.count) return null;
  const x = r.x / r.count / width;
  const y = r.y / r.count / height;
  // A very large region is open space between the parts (for example between the legs).
  if (r.count > size * 0.012 && !inside(dome, x, y)) return null;
  if (inside(dome, x, y)) return [233, 235, 227];
  if (inside(load, x, y)) return [184, 224, 67];
  return [54, 63, 57];
});

const raw = { width, height, channels: 4 };
const save = (rgba, name) =>
  sharp(rgba, { raw }).resize({ width: 2000 }).webp({ quality: 90, alphaQuality: 92 }).toFile(path.join(out, name));

for (const [name, rgb] of [['atlas-ink.webp', [18, 22, 19]], ['atlas-lines.webp', [233, 235, 227]]]) {
  const rgba = Buffer.alloc(size * 4);
  for (let p = 0; p < size; p++) {
    rgba.set(rgb, p * 4);
    rgba[p * 4 + 3] = line[p];
  }
  await save(rgba, name);
}

const rgba = Buffer.alloc(size * 4);
const edge = [150, 160, 152];
for (let p = 0; p < size; p++) {
  const fillColour = colour[region[p]];
  const a = line[p] / 255;
  if (fillColour) {
    for (let c = 0; c < 3; c++) rgba[p * 4 + c] = fillColour[c] * (1 - a) + edge[c] * a;
    rgba[p * 4 + 3] = 255;
  } else {
    rgba.set(edge, p * 4);
    rgba[p * 4 + 3] = line[p];
  }
}
await save(rgba, 'atlas-color.webp');
console.log(`ok atlas drawing ${width}x${height}, ${regions.length - 2} regions`);
