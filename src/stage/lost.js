// The 404 page: the dots look for a platform, and they do not find one.
import { U, app, calm, flat, ground, orbit, rig, ss } from './core.js';
import { needCrowd } from './craft.js';
import { DU, buildDots, dots } from './swarm.js';
import { V } from './field.js';
import { showWorld } from './world.js';

let since = 0;
export const lost = {
  load: () => needCrowd().then(buildDots),
  enter() {
    since = 0;
    showWorld(false);
    ground('#e9ebe3');
    dots.visible = true;
  },
  frame(t, dt) {
    since += dt;
    const step = calm ? 0.5 : since / 5,
      i = Math.floor(step) % 5,
      k = step % 1;
    U.uTime.value = app.time;
    U.uDay.value = 1;
    U.uBg.value.copy(flat('#e9ebe3'));
    DU.uA.value = 1 + i;
    DU.uB.value = 1 + ((i + 1) % 5);
    DU.uK.value = 0.22 + 0.56 * k; // Never fully one platform.
    DU.uO.value = ss(0, 1, since) * ss(0, 0.12, k) * (1 - ss(0.88, 1, k));
    DU.uDark.value = 0;
    DU.uR0.value.identity();
    DU.uR1.value.identity();
    rig(orbit(30 + since * 3, 14, 5.2 * (1 + app.portrait * 0.6), [0, 0, 0]), V(0, 0, 0), 34, { shift: 0.16, lift: 0.14 });
    app.light = true;
  },
  exit() {
    dots.visible = false;
  },
};
