// Shared tools: numbers, the renderer, the uniforms of the world and the camera rig.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { job } from './decode.js';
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
/** A small computer or a phone: it gets the light 3D files and fewer points. */
export const lite = phone || (navigator.hardwareConcurrency ?? 8) <= 4 || (navigator.deviceMemory ?? 8) <= 4;
/** The picture quality that was correct on the last page of this visitor. */
const known = () => {
  try {
    return +localStorage.getItem('vx-quality') || 0;
  } catch {
    return 0;
  }
};
export const app = {
  W: 1,
  H: 1,
  time: 0,
  px: 0,
  py: 0,
  mouse: false,
  snap: false,
  vel: 0,
  light: false,
  portrait: 0,
  detail: 1,
  quality: known() || (phone ? 1.25 : lite ? 1 : 1.4),
};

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
let env = null;
/** Makes the light of the room, one time. The browser prepares the graphics program first, so that the page does not stop. */
export const environment = () =>
  (env ??= (async () => {
    const room = new RoomEnvironment(),
      pm = new THREE.PMREMGenerator(renderer),
      target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }),
      size = lite ? 128 : 256,
      filters = new THREE.Scene();
    // The filter programs of three.js are private. If a later version changes them, this step has no effect and no error.
    pm._setSize?.(size);
    pm._allocateTargets?.().dispose();
    for (const m of [pm._ggxMaterial, pm._blurMaterial]) if (m) filters.add(new THREE.Mesh(pm._lodMeshes[0].geometry, m));
    renderer.setRenderTarget(target);
    const ready = [room, filters].map((s) => renderer.compileAsync(s, cam));
    renderer.setRenderTarget(null);
    await Promise.all(ready);
    scene.environment = pm.fromScene(room, 0.03, 0.1, 100, { size }).texture;
    target.dispose();
    room.dispose();
    pm.dispose();
  })());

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

/** Gives the browser time for the page (scroll, clicks) between two parts of work. */
export const breathe = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

let worker,
  jobs = 0;
const open = new Map();
/** Runs one job in the worker. If the browser has no worker, the job runs here. */
function run(task) {
  if (worker === undefined)
    try {
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data: { id, out, error } }) => {
        const { done, fail } = open.get(id);
        open.delete(id);
        if (error) fail(new Error(error));
        else done(out);
      };
      worker.onerror = () => {
        // The worker did not start: do the open jobs here.
        worker = null;
        for (const { task: t, done, fail } of open.values()) job(t).then(done, fail);
        open.clear();
      };
    } catch {
      worker = null;
    }
  if (!worker) return job(task);
  return new Promise((done, fail) => {
    open.set(++jobs, { task, done, fail });
    worker.postMessage({ id: jobs, ...task });
  });
}
const address = (name) => new URL(`/3d/${name}.pack?v=${versions[name]}`, location.href).href;
/** Loads one 3D file. valley = [ground points, light points] also calculates the valley. */
export const pack = (name, valley) => run({ url: address(name), valley });
/** Puts files into the browser cache, so that the next page has no wait. */
export const store = (names) => names.reduce((p, n) => p.then(() => run({ url: address(n), store: true })), Promise.resolve()).catch(() => {});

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
