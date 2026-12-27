// The stage: one 3D picture behind all pages. A page gives its name and its runs; the scroll position gives the time.
import { $, $$, U, app, calm, cam, clamp, phone, renderer, resize, scene, ss } from './core.js';
import { NAMES, need } from './craft.js';
import { sunShadow } from './world.js';
import { autonomy } from './autonomy.js';
import { company } from './company.js';
import { flightcloud } from './flightcloud.js';
import { home } from './home.js';
import { lost } from './lost.js';
import { missions } from './missions.js';
import { partner } from './partner.js';
import { platform } from './platform.js';
import { sight } from './sight.js';
import { systems } from './systems.js';

const SCENES = {
  home,
  systems,
  missions,
  autonomy,
  sight,
  flightcloud,
  company,
  partner,
  lost,
  ...Object.fromEntries(NAMES.map((n) => [n, platform])),
};
let page = null, // The scene on the stage now.
  name = null,
  runs = [],
  beats = [],
  rails = [],
  T = 0,
  target = 0,
  ticket = 0,
  last = 0,
  mx = 0,
  my = 0,
  slow = 0.012,
  frames = 0,
  hidden = false,
  drawn = 0,
  exit = 0, // How far the end of a run is above the lower edge of the window.
  told = null;
const watchers = new Set();

const stage = $('.vx-stage');
/** The time of the scene from the scroll position. Between two runs, the time waits. */
function read() {
  if (!runs.length) return;
  const h = app.H;
  let t = runs[0].from,
    seen = false,
    up = 0;
  for (const r of runs) {
    const b = r.el.getBoundingClientRect(),
      move = Math.max(1, b.height - h);
    if (b.top <= 0.5) t = r.from + clamp(-b.top / move) * (r.to - r.from);
    if (b.top < h && b.bottom > 0) seen = true;
    if (b.bottom < h && b.bottom > 0) up = h - b.bottom;
  }
  target = t;
  hidden = !seen;
  if (up !== exit) {
    exit = up;
    stage.style.setProperty('--exit', -up + 'px');
  }
}
/** The scroll position of a time. */
export function goTo(t, smooth = true) {
  const r = runs.find((q) => t >= q.from && t <= q.to) ?? runs[0];
  if (!r) return;
  const b = r.el.getBoundingClientRect();
  scrollTo({ top: scrollY + b.top + ((t - r.from) / (r.to - r.from)) * (b.height - app.H) + 1, behavior: smooth && !calm ? 'smooth' : 'instant' });
}

/** Starts the scene of a page. root holds the runs and the texts. Returns when the first picture is ready. */
export async function show(root, next, viaNext = false) {
  const mine = ++ticket,
    to = SCENES[next];
  runs = $$('[data-run]', root).map((el) => ({ el, from: +el.dataset.from, to: +el.dataset.to }));
  beats = $$('[data-a]', root).map((el) => ({
    el,
    a: +el.dataset.a,
    b: +el.dataset.b,
    first: +el.dataset.a <= 0,
    last: el.dataset.stay !== undefined,
  }));
  rails = $$('[data-p]', root).map((el) => ({ el, p: +el.dataset.p, q: +el.dataset.q }));
  read();
  texts(target);
  await to.load(next);
  if (mine !== ticket) return;
  const from = name;
  page?.exit();
  $('#vx-tags').replaceChildren();
  $('#vx-fade').style.opacity = 0;
  $('#vx-fade').style.removeProperty('--fx');
  page = to;
  name = next;
  resize();
  read();
  T = target;
  app.vel = 0;
  page.enter(next, from, viaNext);
  hidden = false;
  // Draw the later parts of the scene one time now. The first picture of a part can be slow, and here nobody sees it.
  for (const t of page.warm ?? []) if (!page.frame(t, 0.016)) renderer.render(scene, cam);
  draw(0.016);
  document.documentElement.classList.add('stage-ready');
}
/** The page goes away. When no other page comes, the stage becomes empty. */
export function leave() {
  ticket++;
  const mine = ticket;
  runs = beats = rails = [];
  setTimeout(() => {
    if (mine !== ticket) return;
    page?.exit();
    page = null;
    name = null;
    $('#vx-tags').replaceChildren();
  }, 400);
}
/** Loads the data of a platform early, so that the change to it has no wait. */
export const prepare = (n) => (NAMES.includes(n) ? need(n) : undefined);
/** Calls fn when the light of the scene changes: true = paper, false = night. */
export const onLight = (fn) => {
  watchers.add(fn);
  if (told !== null) fn(told);
  return () => watchers.delete(fn);
};

/** The texts appear and go at their times. */
function texts(t) {
  for (const { el, a, b, first, last: stay } of beats) {
    const o = Math.min(first ? 1 : ss(a, a + 0.2, t), stay ? 1 - ss(0.32, 0.5, exit / app.H) : 1 - ss(b - 0.2, b, t));
    if (el.vxO === o) continue;
    el.vxO = o;
    el.style.opacity = o;
    el.style.transform = `translateY(${((t < (a + b) / 2 ? 1 : -1) * (1 - o) * 34).toFixed(1)}px)`;
    el.classList.toggle('is-off', o < 0.4);
  }
  for (const { el, p, q } of rails) {
    el.classList.toggle('is-on', t >= p && t < q);
    el.style.setProperty('--p', clamp((t - p) / (q - p)).toFixed(4));
  }
}
function draw(dt) {
  const before = T;
  // Reduced motion: the picture stops at the middle of each text, and there is no movement between.
  if (calm) {
    const b = beats.filter((q) => target >= q.a - 0.05).at(-1);
    T = b ? (b.first ? 0 : b.last ? b.b : (b.a + b.b) / 2) : target;
  } else T = app.snap ? target : T + (target - T) * (1 - Math.exp(-dt * 5.5));
  if (Math.abs(target - T) < 1e-4) T = target;
  app.vel += ((T - before) / Math.max(dt, 0.001) - app.vel) * 0.1;
  if (!calm) app.time += dt;
  app.px += (mx - app.px) * 0.05;
  app.py += (my - app.py) * 0.05;
  if (U.uDay.value > 0) sunShadow();
  if (!page.frame(T, dt)) renderer.render(scene, cam);
  drawn++;
  texts(T);
  if (told !== app.light) {
    told = app.light;
    watchers.forEach((fn) => fn(told));
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (!page || hidden) return; // Normal page content covers the picture.
  // A slow scene gets fewer pixels. A fast scene gets them back.
  slow = slow * 0.95 + dt * 0.05;
  if (++frames % 60 === 0) {
    const top = Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.6),
      q = slow > 0.024 ? Math.max(0.8, app.quality - 0.15) : slow < 0.0125 ? Math.min(top, app.quality + 0.1) : app.quality;
    if (Math.abs(q - app.quality) > 0.01 && !(q > app.quality && app.ceiling && q > app.ceiling)) {
      if (q < app.quality) app.ceiling = app.quality - 0.05; // Do not go up and down again and again.
      app.quality = q;
      resize();
    }
  }
  draw(dt);
}

export function start() {
  app.quality = Math.min(app.quality, devicePixelRatio || 1);
  resize();
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', () => {
    resize();
    platform.fit();
    read();
  });
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      app.mouse = true;
      mx = (e.clientX / innerWidth) * 2 - 1;
      my = (e.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  // The Tab key can reach a link of a text that is not visible yet: go to its time.
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest?.('[data-a]');
    if (!el || !e.target.matches(':focus-visible')) return;
    const b = beats.find((q) => q.el === el);
    if (b && (b.el.vxO ?? 1) < 0.6) {
      goTo(b.last ? b.b : (b.a + b.b) / 2, false);
      read();
      T = target; // The focus must be visible immediately.
    }
  });
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    page = null;
    document.documentElement.classList.remove('stage', 'stage-ready');
  });
  requestAnimationFrame(frame);
  // Test tools: hold the picture at a time, and read the speed.
  window.__vx = {
    at(t) {
      app.snap = true;
      goTo(t, false);
      read();
    },
    stats: () => ({
      page: name,
      T: +T.toFixed(2),
      ms: +(slow * 1000).toFixed(1),
      quality: +app.quality.toFixed(2),
      drawn,
      hidden,
      ...renderer.info.render,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    }),
  };
}
