// The platforms page: five drawings on one sheet. Each drawing becomes a platform and leaves the paper.
import * as THREE from 'three';
import { $, U, app, calm, curve, flat, ground, hump, lite, mix, orbit, phone, project, renderer, rig, scene, ss } from './core.js';
import { Craft, DATA, NAMES, SHOW, lightOn, need } from './craft.js';
import { craft, hideShades, shade } from './crafts.js';
import { SYSTEMS } from './beats.js';
import { showWorld } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  { FIRST, STEP, ALL, END } = SYSTEMS;
// The place of each drawing on the sheet, its size, and the camera of its part: azimuth, elevation, distance.
const tall = innerWidth < innerHeight * 0.8;
const SHEET = {
  ranger: [-3.95, -1.75, 1, [32, 17, 4.9]],
  sentinel: [-0.35, -1.85, 1, [-38, 14, 5.1]],
  stryker: [3.2, -1.75, 1, [40, 20, 4.3]],
  shockwave: [1.15, 1.75, 1, [146, 24, 5.6]],
  atlas: [4.75, 1.85, 1, [28, 12, 5.8]],
};
if (tall)
  Object.entries({ ranger: [-1.9, -3.6], sentinel: [1.9, -3.6], stryker: [-1.9, -0.2], atlas: [1.9, -0.2], shockwave: [0, 2.7] }).forEach(([n, p]) =>
    SHEET[n].splice(0, 2, ...p),
  );
const LIFT = 1.15,
  MID = tall ? 0 : 0.75;
let C, prints, pins;

/** The drawing: the platform from above, in ink, as one picture. */
function print(name) {
  const D = DATA[name],
    R = Math.max(D.max[0] - D.min[0], D.max[2] - D.min[2]) * 0.0005 * 1.3,
    size = phone ? 768 : lite ? 960 : 1280,
    cx = (D.max[0] + D.min[0]) / 2000,
    cz = (D.max[2] + D.min[2]) / 2000;
  const target = new THREE.WebGLRenderTarget(size, size, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  target.texture.anisotropy = 8;
  const c = new Craft(name),
    cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.01, 20),
    stage = new THREE.Scene();
  c.still();
  c.root.scale.setScalar(1);
  c.cut(0);
  c.G.hubs.forEach((h, i) => (c.u.uAng.value[i] = i % 2 ? 0.35 : -0.35));
  c.spin(0, 0);
  c.update(0);
  stage.add(c.root);
  cam.position.set(cx, 5, cz);
  cam.up.set(0, 0, -1);
  cam.lookAt(cx, 0, cz);
  const old = U.uBg.value.clone();
  U.uBg.value.copy(flat('#e9ebe3'));
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(stage, cam);
  renderer.setRenderTarget(null);
  U.uBg.value.copy(old);
  stage.remove(c.root);
  const k = SHOW[name] * SHEET[name][2] * 2 * R,
    plane = new THREE.Mesh(
      new THREE.PlaneGeometry(k, k).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: target.texture }, uA: { value: 1 }, uD: { value: 1 } },
        transparent: true,
        depthWrite: false,
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform sampler2D t;uniform float uA,uD;varying vec2 u;void main(){vec4 c=texture2D(t,u);float ink=c.a*smoothstep(.86,.2,c.r);float r=length(u-.5)*2.;gl_FragColor=vec4(.05,.055,.05,ink*uA*(1.-smoothstep(uD-.04,uD,r*.72)));}',
      }),
    );
  plane.position.set(SHEET[name][0] + cx * SHOW[name], 0, SHEET[name][1] + cz * SHOW[name]);
  plane.renderOrder = -3;
  plane.visible = false;
  scene.add(plane);
  return plane;
}

const keys = [
  [0, 0, 86, 13.2, 0.1, 0, 0.3, 34],
  [0.55, 2, 84, 12.8, 0.1, 0, 0.3, 34],
];
NAMES.forEach((n, i) => {
  const [x, z, , [az, el, d]] = SHEET[n],
    t = FIRST + i * STEP;
  keys.push([t + 0.1, az * 0.75, el + 12, d * 1.12, x, LIFT * 0.78, z, 34], [t + 0.72, az, el, d, x, LIFT, z, 34]);
});
keys.push([ALL + 0.05, 12, tall ? 48 : 34, 13.6, MID, 0.75, 0.2, 34], [END, -8, tall ? 44 : 29, 13.4, MID, 0.75, 0.2, 34]);

let since = 0;
export const systems = {
  load: () => need(...NAMES),
  enter() {
    since = 0;
    showWorld(false);
    ground('#e9ebe3');
    C = NAMES.map(craft);
    prints ??= NAMES.map(print);
    C.forEach((c, i) => {
      c.still();
      c.G.hubs.forEach((h, k) => (c.u.uAng.value[k] = k % 2 ? 0.35 : -0.35));
      prints[i].visible = true;
    });
    pins = NAMES.map((n) => {
      const a = document.createElement('a');
      a.href = '/systems/' + n;
      a.textContent = n[0].toUpperCase() + n.slice(1);
      a.className = 'pin';
      a.tabIndex = -1;
      $('#vx-tags').append(a);
      return a;
    });
  },
  frame(t, dt) {
    since += dt;
    const start = app.snap || calm || t > 0.5 ? 9 : since,
      all = ss(ALL - 0.45, ALL, t),
      tm = calm ? 0 : app.time;
    U.uTime.value = app.time;
    U.uDay.value = 1;
    U.uBg.value.copy(flat('#e9ebe3'));
    let best = 0,
      focus = 0;
    NAMES.forEach((n, i) => {
      const c = C[i],
        [x, z] = SHEET[n],
        b = FIRST + i * STEP,
        own = hump(b - 0.32, b + 0.22, b + 0.78, b + 1.18, t),
        up = Math.max(own, all),
        solid = Math.max(ss(b - 0.12, b + 0.3, t) * (1 - ss(b + 0.85, b + 1.15, t)), ss(ALL - 0.5, ALL + 0.05, t));
      prints[i].material.uniforms.uD.value = ss(i * 0.16, i * 0.16 + 1.5, start) * 1.1;
      prints[i].material.uniforms.uA.value = mix(0.92, 0.34, up);
      c.root.visible = up > 0.002;
      if (own > best) {
        best = own;
        focus = i;
      }
      if (!c.root.visible) {
        shade(n).plane.visible = false;
        return;
      }
      const s = (k) => Math.sin(tm * k + i * 2.1) * up;
      c.root.position.set(x, up * LIFT * mix(1, 0.8, all) + s(1.1) * 0.035, z);
      c.root.rotation.set(s(0.8) * 0.02, s(0.4) * 0.03, s(0.9) * 0.025);
      c.root.scale.set(SHOW[n], SHOW[n] * mix(0.02, 1, ss(0, 0.45, up)), SHOW[n]); // A flat drawing first, then the full height.
      c.cut(solid);
      c.u.uInk.value = 1;
      c.spin(dt, ss(b + 0.25, b + 0.5, t) * (1 - ss(b + 0.75, b + 0.9, t)) + ss(ALL - 0.1, ALL + 0.2, t));
      c.update(0);
      shade(n).draw(0.004, up * (1 - all * 0.15));
    });
    const p = C[focus].root.position;
    lightOn(all > 0.3 ? V(0, 0.6, 0) : V(p.x, p.y, p.z), all > 0.3 ? 7 : 3, 1, true);
    const [, az, el, d, x, y, z, fov] = curve(keys, t),
      wide = Math.max(1 - ss(0.4, 1, t), all),
      far = 1 + app.portrait * mix(0.72, 1.25, wide),
      at = V(x, y, z);
    rig(orbit(180 + az, el, d * far, [x, y, z]), at, fov, {
      shift: 0.17 * (1 - wide) * (1 - all),
      lift: mix(0.12, 0.1, wide),
      sway: 0.03,
    });
    const show = ss(ALL + 0.1, ALL + 0.35, t);
    pins.forEach((a, i) => {
      const v = C[i].root.position.clone();
      v.y += (C[i].D.max[1] / 1000) * SHOW[NAMES[i]] + 0.3;
      const [px, py] = project(v);
      a.style.opacity = show;
      a.style.visibility = show > 0.02 ? 'visible' : 'hidden';
      a.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;
    });
    app.light = true;
    $('#vx-fade').style.opacity = ss(FIRST - 0.2, FIRST + 0.1, t) * (1 - all);
  },
  exit() {
    prints.forEach((p) => (p.visible = false));
    C.forEach((c) => {
      c.still();
      c.root.visible = false;
    });
    hideShades();
  },
};
