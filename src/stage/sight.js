// The Physical AI page. The full picture is what the model knows. A window shows what the camera sees.
import { $, U, app, calm, curve, ground, project, renderer, rig, scene, cam, ss, track } from './core.js';
import { light, lightOn, needCrowd, spinCrowd } from './craft.js';
import { SIGHT } from './beats.js';
import { Links, V, aim, clearFlags, cone, flag, houses, overLand, person, pin, route, station, vehicle } from './field.js';
import { NIGHT, mood } from './mood.js';
import { cloud, height, needWorld, parts, riverX, showWorld } from './world.js';

const { FIND, FOLLOW, ALONE, MOVE, END } = SIGHT;
const up = V(0, 1, 0);
const on = (x, z) => V(x, height(x, z), z);
let S = null,
  keys,
  boxes,
  wall,
  tags,
  since = 0;

// People and vehicles that move on the river bank: start x from the river, start z, direction, speed.
const WALK = [
  [-7.5, 20, 0.1, 0.35],
  [-6.2, 17.5, 0.3, 0.3],
  [6.8, 14, -0.2, 0.32],
  [8.5, 24, 0.15, 0.28],
  [-8.4, 28, 0.2, 0.3],
];
const DRIVE = [
  [7.2, 30, 0.9],
  [-7.6, 11, -0.8],
];
const walkAt = (i, tm) => {
  const [dx, z0, k, v] = WALK[i],
    z = z0 + Math.sin(tm * 0.11 * (1 + k) + i * 2) * 4 * v * 3,
    x = riverX(z) + dx + Math.sin(tm * 0.17 + i * 3) * 0.8;
  return on(x, z);
};
const driveAt = (i, tm) => {
  const [dx, z0, v] = DRIVE[i],
    z = z0 + Math.sin(tm * 0.09 * v + i * 2.4) * 9;
  return on(riverX(z) + dx, z);
};
const flyAt = (tm) => {
  const z = 31 - Math.sin(tm * 0.1) * 9;
  return V(riverX(z) + Math.sin(tm * 0.21) * 3, 13 + Math.sin(tm * 0.4) * 0.3, z);
};

export const sight = {
  load: () => Promise.all([needWorld(), needCrowd()]),
  enter() {
    since = 0;
    showWorld(true);
    ground(NIGHT);
    S ??= (() => {
      const m = on(riverX(30) + 17, 30);
      const spots = Array.from({ length: 16 }, (_, i) => {
        const z = 2 + ((i * 7.3) % 34),
          side = i % 2 ? 1 : -1;
        return [riverX(z) + side * (10.4 + ((i * 2.7) % 5)), z, i * 1.3, 0.9 + ((i * 0.37) % 1) * 0.6];
      });
      return {
        people: WALK.map(person),
        cars: DRIVE.map(vehicle),
        homes: houses(spots),
        craft: light('sentinel', 2.3, 1.6),
        view: cone(),
        links: new Links(2),
        mast: station(m),
        path: route((k) => flyAt(k * 62.83), 400, 0.07, true),
      };
    })();
    keys = [
      [0, 2, 12.5, 45, 0, 1.5, 21, 44],
      [0.8, 1, 12, 41, 0, 1.2, 19, 44],
      [FIND + 0.2, 0, 10.5, 37, -0.4, 1, 19, 42],
      [FIND + 0.8, -1.5, 9.8, 35, -0.6, 1, 19, 42],
      [FOLLOW + 0.3, 9, 9.6, 31, 0, 1, 18, 42],
      [FOLLOW + 0.85, 13, 9.0, 24, 0.5, 1, 18, 42],
      [ALONE + 0.25, 17, 17.5, 57, 0, 6.5, 26, 42],
      [ALONE + 0.8, 14, 18.5, 61, 0, 6.5, 26, 42],
      [MOVE + 0.25, 34, 34, 56, 0, 6, 26, 40],
      [MOVE + 0.8, 40, 40, 48, 0, 6, 24, 40],
      [END, 44, 44, 46, 0, 6, 24, 40],
    ];
    boxes = [...WALK.map(() => 'Person'), ...DRIVE.map(() => 'Vehicle')].map((n) => {
      const b = flag('', 'box');
      b.innerHTML = '<i></i><span></span>';
      b.lastChild.textContent = n;
      return b;
    });
    wall = flag('', 'lens');
    wall.innerHTML = '<span>Camera</span>';
    tags = [flag('Link lost'), flag('Position from the camera')];
    for (const m of [...S.people, ...S.cars, S.homes, S.mast]) m.visible = true;
    S.people.forEach((p) => p.scale.setScalar(1.5));
    S.cars.forEach((p) => p.scale.setScalar(1.25));
    S.mast.scale.setScalar(1.5);
  },
  frame(t, dt) {
    since += dt;
    const tm = calm ? 7 : app.time,
      hand = app.mouse && !calm ? app.px * 0.03 : 0;
    // The window opens at the start. It closes when the model has the full picture.
    const lens = (app.snap || calm ? 1 : ss(0.6, 1.7, since)) * (1 - ss(0.55, FIND + 0.02, t)),
      out = ss(ALONE - 0.45, ALONE + 0.1, t);
    S.people.forEach((p, i) => p.position.copy(walkAt(i, tm)));
    S.cars.forEach((o, i) => {
      const p = driveAt(i, tm),
        q = driveAt(i, tm + 0.1);
      o.position.copy(p);
      if (p.distanceToSquared(q) > 1e-6) o.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
    });
    const fly = flyAt(tm),
      next = flyAt(tm + 0.1);
    S.craft.visible = out > 0.3;
    S.craft.position.copy(fly);
    S.craft.rotation.set(-0.08, Math.atan2(fly.x - next.x, fly.z - next.z), Math.sin(tm * 0.21) * 0.1);
    S.craft.lamps.forEach((l, k) => (l.material.opacity = 0.75 + 0.25 * Math.sin(tm * 5 + k)));
    spinCrowd(dt);
    const spot = on(riverX(fly.z - 11), fly.z - 11);
    S.view.visible = out > 0.3;
    S.view.material.uniforms.uA.value = out;
    aim(S.view, fly, spot, 9);
    // The radio link stops, and the work continues.
    const cut = ss(ALONE + 0.1, ALONE + 0.45, t);
    S.mast.top.copy(S.mast.position).add(V(0, 3.65, 0));
    S.links.a[0].copy(S.mast.top);
    S.links.b[0].copy(fly);
    S.links.k[0] = out * (1 - cut);
    S.links.frame();
    S.mast.head.lookAt(fly);
    const move = ss(MOVE - 0.3, MOVE + 0.1, t);
    S.path.visible = move > 0.01;
    S.path.material.uniforms.uA.value = move * 0.9;
    S.path.material.uniforms.uT.value = 1;

    lightOn(V(0, 10, 25), 30, 0.45, false);
    const [, x, y, z, tx, ty, tz, fov] = curve(keys, t),
      p = app.portrait,
      sway = calm ? 0 : 1 - out,
      rx = riverX(24);
    rig(
      V(x + rx + Math.sin(tm * 0.5) * 0.35 * sway, y + Math.sin(tm * 0.7) * 0.15 * sway, z),
      V(tx + rx - p * 5.2 * ss(FIND - 0.7, FIND, t) * (1 - out), ty, tz),
      fov + p * 16,
      {
        near: 0.4,
        floor: overLand(2),
        lift: 0.13,
        shift: track(
          [
            [0, 0],
            [FIND - 0.2, 0.06],
            [FIND + 0.2, 0.13],
            [END, 0.13],
          ],
          t,
        ),
      },
    );
    // Two pictures of the same moment: first the model on the full picture, then the camera in its window.
    this.model(t, fly, spot, out);
    renderer.render(scene, cam);
    const w = app.W,
      h = app.H,
      small = w < 760,
      size = lens * lens * (3 - 2 * lens),
      box = [w * (small ? 0.06 : 0.47) + hand * w, h * (small ? 0.13 : 0.15), w * (small ? 0.88 : 0.47), h * (small ? 0.36 : 0.62)];
    const lx = box[0] + (box[2] * (1 - size)) / 2,
      ly = box[1] + (box[3] * (1 - size)) / 2,
      lw = box[2] * size,
      lh = box[3] * size;
    if (lw > 4) {
      this.camera();
      renderer.setScissorTest(true);
      renderer.setScissor(lx, h - ly - lh, lw, lh);
      renderer.render(scene, cam);
      renderer.setScissorTest(false);
      app.light = false;
    }

    // Boxes around the people and vehicles, on the model side only.
    clearFlags();
    const follow = ss(FOLLOW - 0.1, FOLLOW + 0.15, t) * (1 - out);
    [...S.people, ...S.cars].forEach((o, i) => {
      const big = i >= WALK.length,
        half = big ? [0.45, 0.42, 0.95] : [0.26, 0.82, 0.22];
      // The box holds the eight corners of the object on the screen.
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9,
        front = true;
      for (let k = 0; k < 8; k++) {
        const c = V(k & 1 ? half[0] : -half[0], k & 2 ? half[1] * 2 : 0, k & 4 ? half[2] : -half[2])
            .applyAxisAngle(up, o.rotation.y)
            .add(o.position),
          q = project(c);
        front &&= q[2] < 1;
        x0 = Math.min(x0, q[0]);
        y0 = Math.min(y0, q[1]);
        x1 = Math.max(x1, q[0]);
        y1 = Math.max(y1, q[1]);
      }
      const px = (x0 + x1) / 2,
        py = (y0 + y1) / 2,
        inLens = lw > 4 && px > lx - 12 && px < lx + lw + 12 && py > ly - 12 && py < ly + lh + 12,
        // From outside, only the objects in the camera view have a box.
        seen =
          front &&
          !inLens &&
          !(lens > 0.3 && px < w * 0.4) &&
          !(small && py > h * 0.54) &&
          px > 0 &&
          px < w &&
          y0 > 96 &&
          (out < 0.5 || Math.hypot(o.position.x - spot.x, o.position.z - spot.z) < 9.2);
      const bw = Math.max(22, x1 - x0 + 12),
        bh = Math.max(26, y1 - y0 + 12);
      boxes[i].style.opacity = seen ? 1 : 0;
      boxes[i].style.width = bw.toFixed(1) + 'px';
      boxes[i].style.height = bh.toFixed(1) + 'px';
      boxes[i].style.transform = `translate(${(px - bw / 2).toFixed(1)}px,${(py - bh / 2).toFixed(1)}px)`;
      boxes[i].lastChild.textContent = (big ? 'Vehicle' : 'Person') + (follow > 0.5 ? ` ${big ? i - WALK.length + 1 : i + 1}` : '');
    });
    wall.style.opacity = lw > 40 ? 1 : 0;
    wall.style.width = lw.toFixed(1) + 'px';
    wall.style.height = lh.toFixed(1) + 'px';
    wall.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;
    pin(tags[0], S.mast.top, cut * (1 - ss(MOVE - 0.35, MOVE - 0.1, t)), -14);
    pin(tags[1], fly, move, -26);
    ground(NIGHT);
    app.light = false;
    $('#vx-fade').style.opacity = 0.92;
    return true; // The picture is already drawn.
  },
  camera() {
    mood({ day: 1, line: 0, contour: 0, points: 0, fog: 0.006 });
    U.uSun.value.set(0.55, 0.5, 0.35).normalize();
    parts.side.visible = false;
    cloud.visible = false;
  },
  model(t, fly, spot, out) {
    mood({ day: 0, line: 0, contour: 0.8, points: 1, fog: 0.007, scan: 1, reveal: 150 });
    U.uScan.value[0].set(fly.x, 0, fly.z, 1);
    if (out > 0.02) U.uFoot.value[0].set(spot.x, spot.z, 8.8, out);
    cloud.visible = true;
    parts.side.visible = false;
  },
  exit() {
    showWorld(false);
    for (const m of [...S.people, ...S.cars, S.homes, S.mast, S.craft, S.view, S.links.mesh, S.path]) m.visible = false;
    U.uFoot.value.forEach((f) => (f.w = 0));
  },
};
