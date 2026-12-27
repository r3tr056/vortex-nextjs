// The partners page: three groups come from three directions and become one formation.
import * as THREE from 'three';
import { $, U, app, calm, curve, flat, ground, mix, orbit, renderer, rig, scene, ss } from './core.js';
import { key, light, lightOn, needCrowd, spinCrowd } from './craft.js';
import { PARTNER } from './beats.js';
import { V } from './field.js';
import { showWorld } from './world.js';

const { MEET, END } = PARTNER;
// name, size, place in the formation (x, y, z), group
const CREW = [
  ['ranger', 0.62, 0, 0, -1.6, 0],
  ['sentinel', 0.62, -2.0, 0.12, -0.3, 0],
  ['ranger', 0.62, 2.0, 0.12, -0.3, 0],
  ['stryker', 0.42, -3.7, 0.3, 1.0, 1],
  ['stryker', 0.42, -1.3, 0.2, 1.1, 1],
  ['stryker', 0.42, 1.3, 0.2, 1.1, 1],
  ['stryker', 0.42, 3.7, 0.3, 1.0, 1],
  ['atlas', 0.66, 0, 0.4, 2.7, 2],
  ['shockwave', 0.62, 0, 1.5, 4.4, 2],
];
const FROM = [
  [-2.2, -0.3, -2.4],
  [4.6, 0.5, 1.2],
  [-2.2, 0.9, 6.0],
];
let fly = null,
  floor = null,
  since = 0;
const keys = [
  [0, 28, 24, 13.5, 0, 0.1, 0.6, 34],
  [MEET, 6, 17, 13, 0, 0.1, 0.8, 34],
  [END, -24, 13, 13.4, 0, 0.1, 0.8, 34],
];
export const partner = {
  load: needCrowd,
  enter() {
    since = 0;
    showWorld(false);
    ground('#e9ebe3');
    fly ??= CREW.map(([n, k]) => {
      const g = light(n, k);
      g.children[0].castShadow = true;
      return g;
    });
    floor ??= (() => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.2 }));
      m.receiveShadow = true;
      m.position.y = -1.5;
      scene.add(m);
      return m;
    })();
    floor.visible = true;
  },
  frame(t, dt) {
    since += dt;
    const tm = calm ? 0 : app.time,
      begin = app.snap || calm ? 1 : ss(0, 2.4, since),
      meet = ss(0.1, MEET + 0.15, t);
    U.uTime.value = app.time;
    U.uDay.value = 1;
    U.uBg.value.copy(flat('#e9ebe3'));
    CREW.forEach(([, , x, y, z, g], i) => {
      const o = fly[i],
        [fx, fy, fz] = FROM[g],
        far = mix(1.9, 1, begin) * (1 - ss(0, 1, meet + (g - 1) * 0.0)),
        a = V(x * mix(0.72, 1, meet) + fx * far * 0.62, y + fy * far * 0.5 + Math.sin(tm * 1.1 + i * 1.7) * 0.05, z + fz * far * 0.62);
      o.visible = true;
      o.position.copy(a);
      o.rotation.set(
        -0.12 * (1 - meet * 0.4) + Math.sin(tm * 0.8 + i) * 0.015,
        [-0.9, 0.75, 0.1][g] * (1 - meet) * 0.8,
        [-0.16, 0.16, 0][g] * (1 - meet) + Math.sin(tm * 0.9 + i * 2) * 0.03,
      );
    });
    spinCrowd(dt);
    lightOn(V(0, 0, 0.5), 8.5, 1, true);
    key.shadow.radius = 5;
    renderer.shadowMap.needsUpdate = true;
    const [, az, el, d, x, y, z, fov] = curve(keys, t);
    rig(orbit(az, el, d * (1 + app.portrait * 0.75), [x, y, z]), V(x, y, z), fov, { shift: 0.18, lift: 0.17 });
    app.light = true;
    $('#vx-fade').style.opacity = 0.95;
  },
  exit() {
    fly.forEach((o) => (o.visible = false));
    floor.visible = false;
    key.shadow.radius = 1;
  },
};
