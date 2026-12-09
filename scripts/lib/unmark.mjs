// Removes the small four-point star mark in the lower right corner of a picture.
// It finds the star, then fills the place from the pixels around it.
// The function changes the pixels in place. It returns the place of the star, or null if it found none.
//   unmark(pixels, width, height, channels, known?)   pixels = raw 8-bit data from sharp
// Pass the result of an earlier call as "known" for the frames of one video: the star stays in the same place.

const STAR = 0.6; // |x|^p + |y|^p <= 1 gives a four-point star when p is below 1
const inStar = (dx, dy, r) => Math.pow(Math.abs(dx) / r, STAR) + Math.pow(Math.abs(dy) / r, STAR) <= 1;

function luminance(pixels, width, height, channels, step) {
  const w = Math.floor(width / step);
  const h = Math.floor(height / step);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let j = 0; j < step; j++) {
        for (let i = 0; i < step; i++) {
          const o = ((y * step + j) * width + (x * step + i)) * channels;
          sum += 0.299 * pixels[o] + 0.587 * pixels[o + 1] + 0.114 * pixels[o + 2];
        }
      }
      out[y * w + x] = sum / (step * step);
    }
  }
  return { data: out, w, h };
}

function find(pixels, width, height, channels) {
  const step = Math.max(1, Math.round(width / 240));
  const { data, w, h } = luminance(pixels, width, height, channels, step);
  let best = null;
  // The mark is about 9 to 13 percent of the width from the right edge and 15 to 18 percent of the height from the bottom.
  for (let r = Math.max(3, Math.round(w * 0.02)); r <= Math.round(w * 0.03); r++) {
    for (let cy = Math.round(h * 0.78); cy <= Math.round(h * 0.88); cy++) {
      for (let cx = Math.round(w * 0.84); cx <= Math.round(w * 0.93); cx++) {
        let inside = 0;
        let nIn = 0;
        let ring = 0;
        let ring2 = 0;
        let nRing = 0;
        const reach = Math.ceil(r * 1.7);
        for (let dy = -reach; dy <= reach; dy++) {
          const y = cy + dy;
          if (y < 0 || y >= h) continue;
          for (let dx = -reach; dx <= reach; dx++) {
            const x = cx + dx;
            if (x < 0 || x >= w) continue;
            const v = data[y * w + x];
            if (inStar(dx, dy, r)) {
              inside += v;
              nIn++;
            } else if (!inStar(dx, dy, r * 1.3)) {
              ring += v;
              ring2 += v * v;
              nRing++;
            }
          }
        }
        if (nIn < 12 || nRing < 40) continue;
        const mean = ring / nRing;
        const sd = Math.sqrt(Math.max(0, ring2 / nRing - mean * mean));
        const score = (inside / nIn - mean) / (sd + 4);
        if (!best || score > best.score) best = { score, cx, cy, r };
      }
    }
  }
  if (!best || best.score < 1.4) return null;
  return { x: (best.cx + 0.5) * step, y: (best.cy + 0.5) * step, r: best.r * step, score: best.score };
}

function fill(pixels, width, height, channels, spot) {
  const reach = Math.ceil(spot.r * 1.9);
  const x0 = Math.max(0, Math.round(spot.x - reach));
  const x1 = Math.min(width - 1, Math.round(spot.x + reach));
  const y0 = Math.max(0, Math.round(spot.y - reach));
  const y1 = Math.min(height - 1, Math.round(spot.y + reach));
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const mask = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) mask[y * bw + x] = Math.pow(Math.abs(x + x0 - spot.x) / (spot.r * 1.3), 0.8) + Math.pow(Math.abs(y + y0 - spot.y) / (spot.r * 1.3), 0.8) <= 1 ? 1 : 0;
  }
  const at = (x, y, c) => pixels[((y + y0) * width + (x + x0)) * channels + c];
  const result = new Float32Array(bw * bh * 3);
  for (let c = 0; c < 3; c++) {
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        if (!mask[y * bw + x]) {
          result[(y * bw + x) * 3 + c] = at(x, y, c);
          continue;
        }
        // The nearest known pixel on each side, in a row and in a column.
        let l = x;
        while (l > 0 && mask[y * bw + l]) l--;
        let r = x;
        while (r < bw - 1 && mask[y * bw + r]) r++;
        let t = y;
        while (t > 0 && mask[t * bw + x]) t--;
        let b = y;
        while (b < bh - 1 && mask[b * bw + x]) b++;
        const row = (at(l, y, c) * (r - x) + at(r, y, c) * (x - l)) / Math.max(1, r - l);
        const col = (at(x, t, c) * (b - y) + at(x, b, c) * (y - t)) / Math.max(1, b - t);
        result[(y * bw + x) * 3 + c] = (row + col) / 2;
      }
    }
  }
  // Soften the filled place so that no streaks show.
  for (let pass = 0; pass < 3; pass++) {
    const copy = result.slice();
    for (let y = 1; y < bh - 1; y++) {
      for (let x = 1; x < bw - 1; x++) {
        if (!mask[y * bw + x]) continue;
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) sum += copy[((y + j) * bw + (x + i)) * 3 + c];
          result[(y * bw + x) * 3 + c] = sum / 9;
        }
      }
    }
  }
  // The smooth place has no texture. Take the fine detail from the area on the left of the star.
  const shift = Math.round(spot.r * 3.4);
  const radius = Math.max(2, Math.round(spot.r * 0.35));
  const detail = new Float32Array(bw * bh * 3);
  const sample = (x, y, c) => {
    const sx = Math.min(width - 1, Math.max(0, x + x0 - shift));
    const sy = Math.min(height - 1, Math.max(0, y + y0));
    return pixels[(sy * width + sx) * channels + c];
  };
  for (let c = 0; c < 3; c++) {
    const patch = new Float32Array(bw * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) patch[y * bw + x] = sample(x, y, c);
    // A box blur in two passes gives the coarse shape of the patch.
    const pass = (input, horizontal) => {
      const output = new Float32Array(bw * bh);
      for (let y = 0; y < bh; y++) {
        for (let x = 0; x < bw; x++) {
          let sum = 0;
          let n = 0;
          for (let k = -radius; k <= radius; k++) {
            const xx = horizontal ? x + k : x;
            const yy = horizontal ? y : y + k;
            if (xx < 0 || yy < 0 || xx >= bw || yy >= bh) continue;
            sum += input[yy * bw + xx];
            n++;
          }
          output[y * bw + x] = sum / n;
        }
      }
      return output;
    };
    const coarse = pass(pass(patch, true), false);
    for (let i = 0; i < bw * bh; i++) detail[i * 3 + c] = patch[i] - coarse[i];
  }
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      if (!mask[y * bw + x]) continue;
      const o = ((y + y0) * width + (x + x0)) * channels;
      for (let c = 0; c < 3; c++) {
        pixels[o + c] = Math.max(0, Math.min(255, Math.round(result[(y * bw + x) * 3 + c] + detail[(y * bw + x) * 3 + c])));
      }
    }
  }
}

export function unmark(pixels, width, height, channels, known) {
  const spot = known ?? find(pixels, width, height, channels);
  if (spot) fill(pixels, width, height, channels, spot);
  return spot;
}
