// The stage: one 3D picture behind all pages. A page gives its name and its runs; the scroll position gives the time.
import { $, $$, U, app, breathe, calm, cam, clamp, environment, lite, phone, renderer, resize, scene, ss, store } from './core.js';
import { NAMES, need } from './craft.js';
import { sunShadow, thin } from './world.js';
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
  busy = false,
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
  await Promise.all([to.load(next), environment()]);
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
  if (!viaNext) {
    // The browser prepares its graphics programs now, at the same time as other work.
    busy = true;
    await renderer.compileAsync(scene, cam);
    // Draw the later parts of the scene one time now. The first picture of a part can be slow, and here nobody sees it.
    for (const t of page.warm ?? []) {
      await breathe();
      if (mine !== ticket) return;
      if (!page.frame(t, 0.016)) renderer.render(scene, cam);
    }
    if (mine !== ticket) return;
  }
  busy = false;
  meter.start();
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
/** Puts the files of the other pages into the browser cache, when the connection is good. */
export function storeAll() {
  const line = navigator.connection;
  if (phone || line?.saveData || (line?.effectiveType && line.effectiveType !== '4g')) return;
  store(['crowd', 'valley', ...NAMES.map((n) => (lite ? n + '-s' : n))]);
}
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
/** Finds the best picture quality that this computer can draw with a good speed. */
const meter = {
  times: [],
  wait: 0,
  best: 9, // The quality that was too slow.
  tried: null,
  ms: 16,
  start() {
    this.times.length = 0;
    this.wait = 6; // The first pictures of a page are not usual.
  },
  set(q) {
    const top = Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.6);
    q = Math.round(clamp(q, 0.5, top) * 20) / 20;
    if (Math.abs(q - app.quality) < 0.04) return false;
    app.quality = q;
    app.detail = clamp((q - 0.5) / 0.4);
    resize();
    thin();
    this.start();
    try {
      localStorage.setItem('vx-quality', q);
    } catch {}
    return true;
  },
  add(ms) {
    if (this.wait-- > 0) return;
    this.times.push(ms);
    if (this.times.length < 24) return;
    this.ms = this.times.sort((a, b) => a - b)[14]; // A little above the middle: one long picture has no effect.
    this.times.length = 0;
    const old = this.tried;
    this.tried = null;
    if (old && this.ms > old.ms * 0.93) {
      // Fewer pixels did not help: the processor or the browser sets the speed. Go back, and do not try again soon.
      this.set(old.q);
      this.still = 40;
      return;
    }
    if (this.still > 0) return void this.still--;
    if (this.ms > 21) {
      const q = app.quality;
      this.best = Math.min(this.best, q);
      if (this.set(q * clamp(Math.sqrt(17 / this.ms), 0.6, 0.93))) this.tried = { q, ms: this.ms };
    } else if (this.ms < 17.6 && ++this.calm > 3) {
      // Fast for some time: try a better picture, but not one that was too slow before.
      this.calm = 0;
      if (app.quality + 0.1 < this.best) this.set(app.quality + 0.1);
    }
  },
  calm: 0,
  still: 0,
};
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last,
    dt = Math.min(0.08, ms / 1000 || 0.016);
  last = now;
  if (!page || hidden || busy) return; // Normal page content covers the picture, or the picture is not ready.
  if (ms < 400) meter.add(ms); // Not after a pause of the browser tab.
  draw(dt);
}

export function start() {
  app.quality = Math.min(app.quality, devicePixelRatio || 1);
  app.detail = clamp((app.quality - 0.5) / 0.4);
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
      ms: +meter.ms.toFixed(1),
      quality: +app.quality.toFixed(2),
      detail: +app.detail.toFixed(2),
      lite,
      drawn,
      hidden,
      ...renderer.info.render,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    }),
  };
}
