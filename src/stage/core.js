// Shared tools: numbers, the renderer, the uniforms of the world and the camera rig.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { versions } from './versions.js';

/** The colour behind the scene, for the text fade and the page. */
export const ground = (hex) => document.documentElement.style.setProperty('--ground', hex);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Up between a and b, down between c and d. */
export const hump = (a, b, c, d, v) => ss(a, b, v) * (1 - ss(c, d, v));
export const track = (k, t) => {
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) i++;
  return mix(k[i][1], k[i + 1][1], ss(k[i][0], k[i + 1][0], t));
};
export const lcg = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
/** A smooth curve through keys [t, ...values]. The tangents are limited: no overshoot. */
export function curve(K, t) {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[Math.max(0, i - 1)],
    b = K[i],
    c = K[i + 1],
    d = K[Math.min(K.length - 1, i + 2)],
    h = c[0] - b[0],
    u = clamp((t - b[0]) / h),
    u2 = u * u,
    u3 = u2 * u,
    lim = (p, q) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q));
  return b.map((v, k) => {
    if (!k) return 0;
    const s = (c[k] - v) / h,
      m0 = i ? lim((v - a[k]) / (b[0] - a[0]), s) : s,
      m1 = i < K.length - 2 ? lim(s, (d[k] - c[k]) / (d[0] - c[0])) : 0;
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * h * m1;
  });
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = innerWidth < 760;
export const app = { W: 1, H: 1, time: 0, px: 0, py: 0, mouse: false, snap: false, vel: 0, light: false, portrait: 0, quality: phone ? 1.25 : 1.4 };

export const color = (h) => new THREE.Color(h);
/** The same colour, as the value that a custom shader writes to the screen. */
export const flat = (h) => new THREE.Color(h).convertLinearToSRGB();
export const BONE = color('#e9ebe3'),
  INK = color('#0b0d0c'),
  LIME = color('#b8e043'),
  BLUE = color('#39a9f0');

export const renderer = new THREE.WebGLRenderer({ canvas: $('#vx-gl'), antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.setClearColor(0, 0);
renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'; // The check makes the start slower.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 600);
{
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
}

export const U = {
  uTime: { value: 0 },
  uDay: { value: 0 },
  uFog: { value: 0.02 },
  uBg: { value: flat('#0b0d0c') },
  uTop: { value: flat('#0b0d0c') },
  uSun: { value: new THREE.Vector3(0.5, 0.5, 0.3) },
  uSunK: { value: 1 },
  uScan: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) },
  uReveal: { value: 0 },
  uPts: { value: 1 },
  uContour: { value: 0 },
  uPx: { value: 1 },
  uLine: { value: 0 },
  uVeil: { value: 0 },
};

export function resize() {
  const box = renderer.domElement.getBoundingClientRect();
  app.W = Math.round(box.width) || innerWidth;
  app.H = Math.round(box.height) || innerHeight;
  const r = Math.min(devicePixelRatio || 1, app.quality);
  renderer.setPixelRatio(r);
  renderer.setSize(app.W, app.H, false);
  cam.aspect = app.W / app.H;
  app.portrait = clamp((1.25 - cam.aspect) / 0.8);
  U.uPx.value = r * clamp(app.H / 900, 0.8, 1.5);
  $('#vx-lead').setAttribute('viewBox', `0 0 ${app.W} ${app.H}`);
}
const right = new THREE.Vector3(),
  eye = new THREE.Vector3();
/** Puts the camera. shift and lift move the picture aside for the text (part of the screen). */
export function rig(pos, tg, fov, { shift = 0, lift = 0, near = 0.05, floor = null, sway = 0.022 } = {}) {
  cam.fov = fov;
  cam.position.copy(pos);
  if (!calm) {
    const k = cam.position.distanceTo(tg) * sway;
    right.subVectors(tg, cam.position).normalize().cross(cam.up).normalize();
    cam.position.addScaledVector(right, app.px * k);
    cam.position.y -= app.py * k * 0.6;
  }
  if (floor) cam.position.y = Math.max(cam.position.y, floor(cam.position.x, cam.position.z));
  cam.setViewOffset(app.W, app.H, -shift * app.W * (1 - app.portrait), lift * app.H * app.portrait, app.W, app.H);
  cam.near = near;
  cam.lookAt(tg);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}
export const orbit = (az, el, d, t = [0, 0, 0]) => {
  const a = (az * Math.PI) / 180,
    e = (el * Math.PI) / 180;
  return eye.set(t[0] + Math.sin(a) * Math.cos(e) * d, t[1] + Math.sin(e) * d, t[2] - Math.cos(a) * Math.cos(e) * d).clone();
};
const pv = new THREE.Vector3();
export const project = (v) => {
  pv.copy(v).project(cam);
  return [(pv.x * 0.5 + 0.5) * app.W, (-pv.y * 0.5 + 0.5) * app.H, pv.z];
};

const TYPES = { Int16Array, Int8Array, Uint8Array, Uint16Array, Uint32Array, Float32Array };
/** Loads one compressed pack from /3d and restores its arrays. */
export async function pack(name) {
  const res = await fetch(`/3d/${name}.pack?v=${versions[name]}`);
  if (!res.ok || !res.body) throw new Error(`The 3D file ${name} did not load (${res.status}).`);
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
export const canvasTexture = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
};
export const glow = canvasTexture(64, 64, (x) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.18, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
});
