// Makes the home page film frames from the clips c1 ... c8 in media-src/film/.
// Clip cN goes from keyframe k(N-1) to keyframe kN. A clip that does not exist is skipped.
// A clip is a video file (c2.mp4) or a folder of numbered frames (c2/).
// Output: public/media/film/ (d = desktop, m = phone) and manifest.json.
// Usage: node scripts/build-story-film.mjs [source-folder] [output-folder]
// Video files are read with ffmpeg, or with the installed Edge or Chrome.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from './lib/sharp.mjs';
import { unmark } from './lib/unmark.mjs';
import { videoFrames } from './lib/video-frames.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.resolve(process.argv[2] ?? path.join(root, 'media-src', 'film'));
const out = path.resolve(process.argv[3] ?? path.join(root, 'public', 'media', 'film'));

const FPS = 10;
const SEGMENTS = 8;
const BLEND = 8; // frames that mix with the last frame of the clip before, to hide a small jump
const sizes = [
  { dir: 'd', width: 1440, height: 810, quality: 58 },
  { dir: 'm', width: 960, height: 540, quality: 55 },
];

const temporary = [];

async function frames(index) {
  const folder = path.join(source, `c${index}`);
  const video = ['mp4', 'webm', 'mov'].map((e) => `${folder}.${e}`).find((f) => existsSync(f));
  let dir = folder;
  if (video) {
    dir = mkdtempSync(path.join(os.tmpdir(), 'film-'));
    temporary.push(dir);
    await videoFrames(video, dir, FPS);
  } else if (!existsSync(folder) || !statSync(folder).isDirectory()) {
    return null;
  }
  return readdirSync(dir)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .sort()
    .map((f) => path.join(dir, f));
}

const raw = (file, size) =>
  sharp(file).resize(size.width, size.height, { fit: 'cover' }).removeAlpha().raw().toBuffer();

const clips = [];
for (let i = 1; i <= SEGMENTS; i++) {
  const list = await frames(i);
  clips.push(list?.length ? list : null);
}
if (!clips.some(Boolean)) {
  console.error(`No clips found. Put c1.mp4, c2.mp4 ... in ${source}`);
  process.exit(1);
}

// The output folder holds only generated files.
rmSync(out, { recursive: true, force: true });
for (const size of sizes) mkdirSync(path.join(out, size.dir), { recursive: true });

const manifest = { clips: [] };
let number = 0;
let bytes = 0;
const previous = {};
const stars = {}; // where the generator star is, for each size
for (const [i, list] of clips.entries()) {
  if (!list) {
    manifest.clips.push(null);
    continue;
  }
  // The first frame of a clip repeats the last frame of the clip before it.
  const joined = Boolean(clips[i - 1]);
  const used = joined ? list.slice(1) : list;
  manifest.clips.push({ start: number, count: used.length });
  for (const [k, file] of used.entries()) {
    for (const size of sizes) {
      const pixels = await raw(file, size);
      stars[size.dir] = unmark(pixels, size.width, size.height, 3, stars[size.dir]) ?? stars[size.dir];
      if (joined && k < BLEND) {
        const weight = (k + 1) / (BLEND + 1);
        for (let p = 0; p < pixels.length; p++) pixels[p] = previous[size.dir][p] * (1 - weight) + pixels[p] * weight;
      }
      const target = path.join(out, size.dir, `${String(number).padStart(4, '0')}.webp`);
      const info = await sharp(pixels, { raw: { width: size.width, height: size.height, channels: 3 } })
        .webp({ quality: size.quality })
        .toFile(target);
      bytes += info.size;
      if (k === used.length - 1) previous[size.dir] = pixels;
    }
    number++;
  }
  console.log(`ok c${i + 1}: ${used.length} frames`);
}
writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest));
for (const dir of temporary) rmSync(dir, { recursive: true, force: true });
console.log(`${number} frames, ${(bytes / 1e6).toFixed(1)} MB (both sizes)`);
