// The heavy numbers of the stage: read a pack, and calculate the valley. No browser page is necessary, so a worker can run this.

const TYPES = { Int16Array, Int8Array, Uint8Array, Uint16Array, Uint32Array, Float32Array };
/** Loads one compressed pack and restores its arrays. */
export async function readPack(url) {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`The 3D file ${url} did not load (${res.status}).`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  for (const [k, [type, at, len, step]] of Object.entries(head.arrays)) {
    const out = new TYPES[type](len),
      w = out.BYTES_PER_ELEMENT,
      bytes = new Uint8Array(out.buffer),
      src = new Uint8Array(buf, 4 + n + at, len * w);
    // Each byte of the numbers has its own plane, and most numbers are differences.
    for (let b = 0; b < w; b++) for (let i = 0, o = b * len; i < len; i++) bytes[i * w + b] = src[o + i];
    if (step) for (let i = step; i < len; i++) out[i] += out[i - step];
    head[k] = out;
  }
  return head;
}

const clamp = (v) => Math.min(1, Math.max(0, v));
export const SIZE = 160,
  HALF = 80,
  S = 512;
/** The height of the valley at a place, from its table of heights. */
export function heightIn(H, x, z) {
  const u = clamp((x + HALF) / SIZE) * (S - 1.001),
    v = clamp((z + HALF) / SIZE) * (S - 1.001);
  const i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    o = j * S + i;
  return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + S] * (1 - a) + H[o + S + 1] * a) * b;
}

/** A small picture of noise that repeats: height and slope. It replaces many steps of noise for each pixel. */
function grain(size = 512, cells = 32) {
  const rnd = new Float32Array(256 * 256);
  let sd = 9;
  for (let i = 0; i < rnd.length; i++) rnd[i] = (sd = (sd * 48271) % 2147483647) / 2147483647;
  const vn = (x, y, w) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j,
      u = a * a * (3 - 2 * a),
      v = b * b * (3 - 2 * b),
      q = (p, r) => rnd[(((r % w) + w) % w) * 256 + (((p % w) + w) % w)];
    return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v;
  };
  const h = new Float32Array(size * size),
    d = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i / size) * cells,
        y = (j / size) * cells;
      h[j * size + i] =
        vn(x, y, cells) * 0.5 + vn(x * 2, y * 2, cells * 2) * 0.27 + vn(x * 4, y * 4, cells * 4) * 0.15 + vn(x * 8, y * 8, cells * 8) * 0.08;
    }
  const at = (i, j) => h[((j + size) % size) * size + ((i + size) % size)],
    side = (v) => 127.5 + Math.min(1, Math.max(-1, v * 1.6)) * 127.5;
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const o = (j * size + i) * 4,
        c = at(i, j);
      d[o] = c * 255;
      d[o + 1] = side(c - at(i + 3, j));
      d[o + 2] = side(c - at(i, j + 3));
      d[o + 3] = 255;
    }
  return d;
}

/** A number as a 16 bit float. */
const f32 = new Float32Array(1),
  u32 = new Uint32Array(f32.buffer);
function half(v) {
  f32[0] = v;
  const x = u32[0],
    e = ((x >> 23) & 255) - 112;
  if (e <= 0) return (x >> 16) & 0x8000;
  return ((x >> 16) & 0x8000) | (e << 10) | ((x >> 13) & 1023);
}

/** All arrays of the valley. N = points of the ground on each side, M = points of light on each side. */
export function makeValley(V, N, M) {
  const { AO, W } = V,
    H = new Float32Array(S * S),
    tex = new Uint16Array(S * S * 4);
  for (let i = 0; i < H.length; i++) {
    H[i] = V.low + (V.H[i] / 65535) * (V.top - V.low);
    tex[i * 4] = half(H[i]);
    tex[i * 4 + 1] = half(AO[i] / 255);
    tex[i * 4 + 2] = half(W[i] / 255);
  }
  const e = SIZE / (S - 1),
    height = (x, z) => heightIn(H, x, z),
    p = new Float32Array(N * N * 3),
    n = new Float32Array(N * N * 3),
    idx = new Uint32Array((N - 1) * (N - 1) * 6);
  for (let j = 0, k = 0; j < N; j++)
    for (let i = 0; i < N; i++, k += 3) {
      const x = (i / (N - 1)) * SIZE - HALF,
        z = (j / (N - 1)) * SIZE - HALF,
        a = (height(x - e, z) - height(x + e, z)) / (2 * e),
        b = (height(x, z - e) - height(x, z + e)) / (2 * e),
        l = Math.hypot(a, 1, b);
      p[k] = x;
      p[k + 1] = height(x, z);
      p[k + 2] = z;
      n[k] = a / l;
      n[k + 1] = 1 / l;
      n[k + 2] = b / l;
    }
  for (let j = 0, k = 0; j < N - 1; j++)
    for (let i = 0; i < N - 1; i++, k += 6) {
      const o = j * N + i;
      idx[k] = o;
      idx[k + 1] = idx[k + 4] = o + N;
      idx[k + 2] = idx[k + 3] = o + 1;
      idx[k + 5] = o + N + 1;
    }
  // The points of light. Their order is mixed, so that a part of the list is also an even cover of the ground.
  const cp = new Float32Array(M * M * 3),
    ca = new Float32Array(M * M * 4),
    order = new Uint32Array(M * M);
  let s = 3;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < order.length; i++) order[i] = i;
  for (let i = order.length - 1; i > 0; i--) {
    const q = Math.floor(rnd() * (i + 1)),
      t = order[i];
    order[i] = order[q];
    order[q] = t;
  }
  for (let k = 0; k < order.length; k++) {
    const i = order[k] % M,
      j = Math.floor(order[k] / M),
      x = ((i + rnd()) / M) * SIZE - HALF,
      z = ((j + rnd()) / M) * SIZE - HALF,
      nx = (height(x - e, z) - height(x + e, z)) / (2 * e),
      nz = (height(x, z - e) - height(x, z + e)) / (2 * e),
      l = Math.hypot(nx, 1, nz),
      o = Math.round((z + HALF) / e) * S + Math.round((x + HALF) / e);
    cp[k * 3] = x;
    cp[k * 3 + 1] = height(x, z) + 0.03;
    cp[k * 3 + 2] = z;
    ca[k * 4] = clamp((-nx * 0.62 + 0.5 - nz * 0.42) / l);
    ca[k * 4 + 1] = (AO[o] ?? 200) / 255;
    ca[k * 4 + 2] = (W[o] ?? 0) / 255;
    ca[k * 4 + 3] = rnd();
  }
  return { H, tex, grain: grain(), p, n, idx, cp, ca };
}
/** One job of the worker: a pack, or the valley with all its arrays. */
export const job = async ({ url, valley, store }) => {
  if (store) {
    // Only put the file into the browser cache.
    const res = await fetch(url, { priority: 'low' });
    await res.arrayBuffer();
    return null;
  }
  const head = await readPack(url);
  return valley ? makeValley(head, ...valley) : head;
};
