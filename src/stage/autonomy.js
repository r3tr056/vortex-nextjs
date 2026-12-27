// The autonomy page: a group works at night. The mind is on the platform, in the radio links and on the ground.
import { $, U, app, calm, clamp, curve, ground, mix, rig, ss, track } from './core.js';
import { light, lightOn, need, spinCrowd } from './craft.js';
import { craft } from './crafts.js';
import { AUTONOMY } from './beats.js';
import { Links, V, clearFlags, flag, overLand, pin, station } from './field.js';
import { NIGHT, mood } from './mood.js';
import { cloud, height, needWorld, parts, riverX, showWorld, table } from './world.js';

const { BOARD, MESH, GROUND, END } = AUTONOMY;
const HOME = V(3, 19, 26);
// The other platforms: name, size, place, radius of the slow circle.
const GROUP = [
  ['ranger', 1.6, -13, 22.5, 7, 3],
  ['stryker', 1.0, 13, 19.5, 11, 3],
  ['stryker', 1.0, 9, 18.5, -12, 4],
  ['shockwave', 2.2, -8, 27, -22, 9],
  ['atlas', 1.8, 22, 22.5, -4, 4],
];
const PAIRS = [
  [0, 1],
  [0, 2],
  [2, 3],
  [1, 4],
  [3, 4],
  [0, 5],
  [1, 6],
  [0, 6],
];
let S = null,
  c,
  keys,
  flags,
  since = 0;
const at = (i, tm) => {
  const [, , x, y, z, r] = GROUP[i],
    a = tm * 0.13 * (i % 2 ? 1 : -1) + i * 1.7;
  return V(x + Math.cos(a) * r, y + Math.sin(tm * 0.5 + i) * 0.4, z + Math.sin(a) * r);
};

export const autonomy = {
  load: () => Promise.all([needWorld(), need('sentinel')]),
  enter() {
    since = 0;
    showWorld(true);
    ground(NIGHT);
    c = craft('sentinel');
    c.still();
    S ??= (() => {
      const p = V(riverX(50) - 8, 0, 50);
      p.y = height(p.x, p.z);
      return { fly: GROUP.map(([n, k]) => light(n, k, 0.9 * k)), links: new Links(PAIRS.length), mast: station(p) };
    })();
    S.mast.visible = true;
    S.mast.scale.setScalar(1.35);
    const h = HOME,
      m = S.mast.position;
    keys = [
      [0, h.x - 2.0, h.y + 0.55, h.z + 5.4, h.x + 0.9, h.y + 0.15, h.z - 1, 42],
      [0.7, h.x - 2.7, h.y + 0.8, h.z + 5.1, h.x + 0.7, h.y + 0.15, h.z - 1, 42],
      [BOARD + 0.15, h.x - 1.7, h.y + 0.8, h.z + 2.9, h.x, h.y - 0.02, h.z + 0.3, 34],
      [BOARD + 0.8, h.x - 2.4, h.y + 0.95, h.z + 2.3, h.x, h.y - 0.02, h.z + 0.3, 34],
      [MESH + 0.25, h.x + 15, h.y + 15, h.z + 21, h.x - 1, h.y - 1, h.z - 20, 44],
      [MESH + 0.85, h.x + 25, h.y + 19, h.z + 15, h.x - 1, h.y - 2, h.z - 20, 44],
      [GROUND + 0.25, m.x + 6.2, m.y + 2.9, m.z + 8.6, m.x + 0.4, m.y + 3.5, m.z - 4, 42],
      [GROUND + 0.75, m.x + 2.0, m.y + 3.0, m.z + 10.4, m.x + 0.4, m.y + 3.6, m.z - 4, 42],
      [END, 96, 74, 122, 0, 5, 0, 34],
    ];
    flags = ['Ranger', 'Stryker', 'Stryker', 'Shockwave', 'Atlas'].map((n) => flag(n));
    flags.push(flag('Sentinel'), flag('Ground station'));
  },
  frame(t, dt) {
    since += dt;
    const tm = calm ? 4 : app.time,
      far = ss(GROUND + 0.95, END - 0.1, t),
      board = ss(BOARD - 0.2, BOARD + 0.15, t) * (1 - ss(MESH - 0.35, MESH - 0.05, t));
    mood({
      contour: mix(0.45, 1, ss(MESH - 0.3, MESH + 0.3, t)),
      points: mix(0.95, 0.45, far),
      fog: mix(0.012, 0, ss(MESH - 0.4, MESH + 0.4, t)),
      line: far,
      scan: 1,
      reveal: app.snap || calm ? 150 : mix(20, 150, ss(0, 2.4, since)),
    });
    U.uScan.value[0].set(HOME.x, 0, HOME.z, 0.45 * (1 - far));
    cloud.visible = true;
    parts.land.visible = true;
    parts.side.visible = table.visible = t > GROUND + 0.7;

    // Sentinel in front. On the first stop, only the computer and the camera stay solid.
    c.root.visible = t < GROUND + 0.9;
    c.root.position.copy(HOME).add(V(0, Math.sin(tm * 1.1) * 0.05, 0));
    c.root.rotation.set(Math.sin(tm * 0.8) * 0.02, Math.PI - 0.3 * (1 - board) + Math.sin(tm * 0.3) * 0.03, Math.sin(tm * 0.9) * 0.025);
    c.G.groups.forEach((g, i) => (c.u.uSol.value[i] = ['nose', 'gimbal', 'computer', 'prop'].includes(g) ? 1 : 1 - board));
    c.u.uInk.value = board;
    c.spin(dt, 1);
    c.update(1);
    const P = [c.root.position, ...GROUP.map((_, i) => at(i, tm)), S.mast.top];
    S.mast.top.copy(S.mast.position).add(V(0, 2.7 * 1.35, 0));
    S.fly.forEach((o, i) => {
      const p = P[i + 1],
        q = at(i, tm + 0.2);
      o.visible = true;
      o.position.copy(p);
      o.rotation.set(0, Math.atan2(p.x - q.x, p.z - q.z), 0.08);
      o.lamps.forEach((l, k) => (l.material.opacity = 0.75 + 0.25 * Math.sin(tm * 5 + k)));
    });
    spinCrowd(dt);
    S.mast.head.lookAt(P[1 + 4]);
    const on = app.snap || calm ? 1 : ss(0.6, 2.2, since);
    PAIRS.forEach(([a, b], i) => {
      S.links.a[i].copy(P[a]);
      S.links.b[i].copy(P[b]);
      S.links.k[i] =
        on * clamp(0.35 + ss(MESH - 0.3 + i * 0.05, MESH + 0.15 + i * 0.05, t) * 0.65) * (1 - board * 0.8) * (b === 6 ? ss(MESH - 0.4, MESH, t) : 1);
      S.links.sag[i] = b === 6 ? 0.06 : 0.1;
    });
    S.links.frame();

    lightOn(c.root.position, 2.6, 0.45, false);
    const [, x, y, z, tx, ty, tz, fov] = curve(keys, t),
      p = app.portrait,
      tg = V(tx, ty, tz),
      eye = V(x, y, z);
    if (t < MESH - 0.2)
      eye
        .sub(tg)
        .multiplyScalar(1 + p * 0.7)
        .add(tg);
    rig(eye, tg, fov + p * 14, {
      near: t < MESH - 0.4 ? 0.05 : 0.5,
      floor: overLand(1.5),
      lift: 0.14,
      shift: track(
        [
          [0, 0.17],
          [MESH - 0.4, 0.17],
          [MESH + 0.2, 0.2],
          [END - 0.3, 0.14],
          [END, 0.14],
        ],
        t,
      ),
    });
    clearFlags();
    const names = ss(MESH - 0.05, MESH + 0.2, t) * (1 - ss(GROUND - 0.3, GROUND - 0.05, t));
    [...S.fly.map((o) => o.position), c.root.position].forEach((v, i) => pin(flags[i], v, app.W < 760 ? 0 : names, -22));
    pin(flags[6], P[6], ss(GROUND, GROUND + 0.2, t) * (1 - ss(GROUND + 0.8, GROUND + 0.95, t)), -14);
    $('#vx-fade').style.opacity = 0.9;
  },
  exit() {
    showWorld(false);
    c.still();
    c.root.visible = S.mast.visible = S.links.mesh.visible = false;
    S.fly.forEach((o) => (o.visible = false));
  },
};
