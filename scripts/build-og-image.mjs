// Makes the share picture (1200 x 630) for links in chat and social apps: src/app/opengraph-image.jpg.
// It uses a keyframe of the home film, a dark fade, the logo and the tagline.
// Usage: node scripts/build-og-image.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from './lib/sharp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'src', 'app', 'opengraph-image.jpg');

const W = 1200;
const H = 630;
const photo = await sharp(path.join(root, 'public', 'media', 'story', 'k1.webp')).resize(W, H, { fit: 'cover', position: 'centre' }).toBuffer();
const logo = await sharp(path.join(root, 'public', 'media', 'brand', 'logo.png')).resize({ height: 64 }).toBuffer();
const fade = Buffer.from(
  `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
     <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
       <stop offset="0.25" stop-color="#0b0d0c" stop-opacity="0.1"/><stop offset="1" stop-color="#0b0d0c" stop-opacity="0.92"/>
     </linearGradient></defs>
     <rect width="${W}" height="${H}" fill="url(#g)"/>
     <text x="64" y="520" font-family="Consolas, 'Courier New', monospace" font-weight="700" font-size="76" fill="#e9ebe3" letter-spacing="-2">MAKING MACHINES THINK.</text>
     <text x="64" y="572" font-family="Consolas, 'Courier New', monospace" font-size="26" fill="#b8e043" letter-spacing="2">PHYSICAL AI · COMMAND SOFTWARE · PLATFORMS</text>
   </svg>`,
);
await sharp(photo)
  .composite([{ input: fade }, { input: logo, left: 64, top: 56 }])
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(out);
console.log('ok opengraph-image.jpg');
