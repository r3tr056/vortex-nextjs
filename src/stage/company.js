// The company page: all parts of one Ranger in rows on the paper. Then they become the platform.
import * as THREE from 'three';
import { $, U, app, calm, curve, flat, ground, mix, orbit, rig, ss } from './core.js';
import { Craft, DATA, SHOW, lightOn, need, Shade } from './craft.js';
import { COMPANY } from './beats.js';
import { showWorld } from './world.js';

const { BUILD, WHOLE, END } = COMPANY,
  FLOOR = -0.62;
let c = null,
  sh = null,
  since = 0;

/** Puts the parts in rows, large parts first, as on a workshop table. */
function rows(name, box) {
  const D = DATA[name];
  const W = app.portrait > 0.4 ? 1500 : 2700,
    GAP = 26,
    list = D.parts.map((p, i) => ({ i, w: box[i][3] - box[i][0] + GAP, d: box[i][5] - box[i][2] + GAP })).sort((a, b) => b.d - a.d || b.w - a.w),
    out = [],
    shelves = [];
  for (const q of list) {
    let s = shelves.find((r) => r.x + q.w <= W && q.d <= r.d);
    if (!s) shelves.push((s = { x: 0, z: (shelves.at(-1)?.z ?? 0) + (shelves.at(-1)?.d ?? 0), d: q.d, items: [] }));
    s.items.push(q);
    q.x = s.x + q.w / 2;
    q.z = s.z + s.d / 2;
    s.x += q.w;
  }
  const H = shelves.at(-1).z + shelves.at(-1).d;
  for (const s of shelves) {
    const free = (W - s.x) / Math.max(1, s.items.length); // Even space in each row.
    s.items.forEach((q, k) => {
      const mid = [0, 2].map((a) => (box[q.i][a] + box[q.i][a + 3]) / 2),
        x = q.x + free * (k + 0.5) - W / 2,
        z = q.z - H / 2;
      out[q.i] = [(x - mid[0]) / 1000, FLOOR / SHOW[name] - box[q.i][1] / 1000, (z - mid[1]) / 1000, 0.3 * (0.5 + 0.5 * Math.sin(q.i * 12.9))];
    });
  }
  return out;
}

const keys = [
  [0, 0, 84, 7.2, 0, FLOOR, -0.92, 36],
  [0.8, 10, 66, 6.8, 0, FLOOR, -0.5, 36],
  [BUILD + 0.9, 34, 24, 5.4, 0, -0.15, 0, 34],
  [WHOLE + 0.3, 58, 12, 4.7, 0, -0.05, 0, 34],
  [END, 104, 15, 4.9, 0, -0.05, 0, 34],
];
export const company = {
  load: () => need('ranger').then(() => (c ??= new Craft('ranger', layout()))),
  enter() {
    since = 0;
    showWorld(false);
    ground('#e9ebe3');
    c.still();
    sh ??= new Shade(c, 2.4);
  },
  frame(t, dt) {
    since += dt;
    const start = app.snap || calm || t > 0.4 ? 9 : since,
      tm = calm ? 0 : app.time,
      ex = 1 - ss(BUILD - 0.35, BUILD + 0.95, t),
      fly = ss(BUILD + 1.0, BUILD + 1.4, t);
    U.uTime.value = app.time;
    U.uDay.value = 1;
    U.uBg.value.copy(flat('#e9ebe3'));
    c.root.visible = true;
    c.u.uEx.value = ex;
    c.root.position.set(0, fly * (0.12 + Math.sin(tm * 1.1) * 0.035), 0);
    c.root.rotation.set(Math.sin(tm * 0.8) * 0.014 * fly, 0, Math.sin(tm * 0.9) * 0.018 * fly);
    // The parts come as ink first, and then as solid material.
    c.draw(ss(0, 1.1, start));
    c.cut(ss(0.7, 2.0, start));
    c.spin(dt, fly);
    c.update(0);
    sh.draw(FLOOR - 0.01 - fly * 0.05, ss(0.8, 1.8, start));
    lightOn(new THREE.Vector3(0, 0, 0), 3.2, 1, true);
    const [, az, el, d, x, y, z, fov] = curve(keys, t),
      p = app.portrait,
      low = 1 - ss(0.5, 1.2, t); // On a phone the rows start below the menu.
    rig(orbit(az, el, d * (1 + p * mix(1.05, 0.95, ss(0.6, 1.4, t))), [x, y, z + p * 0.75 * low]), new THREE.Vector3(x, y, z + p * 0.75 * low), fov, {
      shift: 0.17 * ss(0.5, 1.3, t),
      lift: 0.17,
    });
    app.light = true;
    $('#vx-fade').style.opacity = ss(0.8, 1.2, t);
  },
  exit() {
    c.still();
    c.root.visible = false;
    sh.plane.visible = false;
  },
};
/** The rows need the size of each part. The shapes give the sizes. */
let list = null;
function layout() {
  return (p, i, box) => (list ??= rows('ranger', box))[i];
}
