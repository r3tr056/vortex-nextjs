// The first page: machine sight, the assembly of the five platforms, and the swarm.
import * as THREE from 'three';
import { $, BONE, U, app, breathe, calm, cam, clamp, color, curve, ground, hump, mix, orbit, project, rig, scene, ss, track } from './core.js';
import { NAMES, SHOW, light, lightOn, need, spinCrowd } from './craft.js';
import { craft, hideShades, shade } from './crafts.js';
import { HOME } from './beats.js';
import { SU, buildDots, buildSwarm, push, swarm } from './swarm.js';
import { cloud, height, needWorld, parts, riverX, showWorld, table } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BAY = [0, 9, 17, 26.5, 37],
  { BT, FAM, NIGHT } = HOME; // The swarm beats: s = t + 1.
const FAMILY = [
    [16.7, 0.75, 0.2],
    [22.6, -0.25, -2.4],
    [18.7, -0.3, -2.6],
    [20.5, 1.9, 2.2],
    [24.6, 0.75, 0.6],
  ],
  WING = [null, [-3.1, 1.15, -8.5], null, [1.4, 3.1, -13], [6.2, 0.5, -11]];
const LOOK = [
  [150, 58, 13, 5.7],
  [28, 52, 13, 4.9],
  [150, 118, 10, 4.3],
  [34, 62, 20, 7.0],
  [152, 118, 9, 5.7],
];
const near = [
  [0.0, 0.5, 0.55, 4.5, -1.5, -0.6, -6, 36],
  [0.9, 0.9, 1.0, 5.4, -1.8, -0.9, -7, 42],
  [1.7, -2.5, 1.5, 6.0, 0.3, -1.1, -6, 46],
  [2.4, -2.1, 0.9, 6.2, 0, -0.3, -3, 40],
  [3.0, 0.9, 0.5, 5.6, 0, -0.05, 0, 34],
];
const K = [...near];
BT.forEach((t, i) => {
  const [a, b, el, d] = LOOK[i],
    x = BAY[i];
  for (const [dt, az] of [
    [-0.38, a],
    [0.42, b],
  ]) {
    const e = orbit(az, el, d * (dt > 0 ? 1.22 : 1), [x, 0, 0]);
    K.push([t + dt, e.x, e.y, e.z, x, 0, 0, 34]);
  }
});
K.push(
  [FAM + 0.05, 22.4, 1.9, -11.6, 20.6, -0.75, 0, 40],
  [FAM + 0.75, 19.4, 1.2, -11.2, 20.6, -0.6, 0, 40],
  [NIGHT, 19.0, 0.6, -11, 20.6, 6.2, 0, 42],
);
const SKYCAM = [
  [12.0, 128, 58, 138, 0, -14, 0, 34],
  [12.95, 118, 26, 150, 0, 16, 0, 38],
  [13.75, 30, -4, 164, 0, 32, 0, 42],
  [14.75, 84, 76, 116, 0, 42, 0, 38],
  [15.8, -70, 66, 122, 0, 41, 0, 38],
  [17.1, 0, 50, 172, 0, 52, 0, 38],
  [17.4, 0, 50, 172, 0, 52, 0, 38],
];
const heroPos = (t) => {
  const z = mix(54, 0, ss(-0.4, 2.95, t)),
    up = mix(9.7, 16, ss(1.2, 2.9, t));
  return V(mix(riverX(z) * 0.12 - 0.1, 0, ss(2, 3, t)) + 0.95 * ss(1.9, 0.6, t), up, z);
};

const RAYS = 180,
  rays = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uA: { value: 1 } },
      vertexShader: `attribute float aK;varying float vK;void main(){vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float uA;varying float vK;void main(){gl_FragColor=vec4(.722,.878,.263,vK*uA);}`,
    }),
  );
rays.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAYS * 6), 3));
rays.geometry.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(RAYS * 2), 1));
rays.frustumCulled = false;
rays.visible = false;
scene.add(rays);

let C,
  small,
  pins,
  shades,
  since = 0;
const cBg = color('#000'),
  dark = color('#0b0f0e'),
  darkTop = color('#050706'),
  dawn = color('#dfe3dc'),
  dawnTop = color('#c3cdce');
export const home = {
  warm: [2.8, 3.8, 11.4, 13.2],
  load: () =>
    Promise.all([needWorld(), need(...NAMES)])
      .then(buildDots)
      .then(breathe)
      .then(() => buildSwarm('/media/brand/logo.png')),
  enter() {
    ground('#0b0f0e');
    showWorld(true);
    C = NAMES.map(craft);
    C.forEach((c) => {
      c.still();
      c.root.visible = false;
    });
    small ??= [0, 1, 2].map(() => light('stryker', 0.62));
    shades ??= NAMES.map(shade);
    since = 0;
    rays.visible = true;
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
    const tm = app.time,
      s = t + 1,
      sky = t > NIGHT;
    U.uTime.value = tm;
    const day = ss(2.25, 3.0, t) * (1 - ss(FAM + 0.62, NIGHT - 0.22, t));
    U.uDay.value = day;
    U.uLine.value = ss(NIGHT, NIGHT + 0.1, t);
    cBg.copy(dark).lerp(t < 3.2 ? dawn.clone().lerp(BONE, ss(2.7, 3.1, t)) : BONE, day);
    U.uBg.value.copy(cBg).convertLinearToSRGB();
    U.uTop.value
      .copy(darkTop)
      .lerp(dawnTop, day * (1 - ss(2.6, 3.05, t)))
      .lerp(cBg, ss(2.6, 3.05, t) * day + ss(NIGHT - 0.5, NIGHT, t) * (1 - day))
      .convertLinearToSRGB();
    U.uVeil.value = ss(2.55, 3.05, t) * (1 - ss(NIGHT, NIGHT + 0.45, t));
    U.uFog.value = sky ? 0 : mix(0.0135, 0.05, ss(2.0, 2.9, t));
    U.uContour.value = ss(1.1, 2.0, t) * (1 - ss(2.6, 3, t)) + (sky ? 1 : 0);
    U.uSun.value.set(0.62, 0.34, 0.2).normalize();
    U.uSurvey.value = 0;
    U.uFoot.value.forEach((f) => (f.w = 0));
    U.uShade.value.forEach((f) => (f.w = 0));

    // The platforms: first a group in the valley, then one bay for each platform, then the family.
    const hp = heroPos(t),
      hv = heroPos(t + 0.03).sub(hp),
      flight = 1 - ss(2.6, 3.1, t),
      fam = ss(BT[4] + 0.42, FAM + 0.1, t),
      up = ss(FAM + 0.6, NIGHT - 0.02, t),
      base = V(0, 16, 0);
    let lit = 0;
    C.forEach((c, i) => {
      const w = WING[i],
        b = BT[i],
        sw = (k) => (calm ? 0 : Math.sin(tm * k + i * 1.9)),
        out = ss(1.9, 2.75, t);
      let show, p;
      if (t < 3.02) {
        show = i === 0 || (!!w && out < 0.995);
        p = hp.clone();
        if (w) p.add(V(w[0] * (1 + out * 2.4) + sw(0.5) * 0.25, w[1] + out * 7 + sw(0.7) * 0.15, w[2] - out * 22));
        c.cut(i === 0 && t > 2.96 ? 0 : 1);
        c.draw(1);
      } else {
        show = Math.abs(t - b) < 1.05 || t > BT[4] - 0.1;
        p = base.clone().add(V(BAY[i], 0, 0).lerp(V(...FAMILY[i]), fam));
        p.y += up * up * (8.5 + i * 0.5);
        if (sky) show = false;
      }
      c.root.visible = show;
      if (!show) {
        shades[i].plane.visible = false;
        return;
      }
      if (t > b - 0.7 && t > 3) lit = i;
      const ex = t < 3 ? 0 : hump(b - 0.05, b + 0.3, b + 0.42, b + 0.72, t) * 0.78;
      c.u.uEx.value = ex;
      if (t >= 3.02) {
        c.draw(ss(i ? b - 1.0 : 3.0, i ? b - 0.45 : 3.5, t));
        c.cut(ss(b - 0.5, b - 0.08, t));
      }
      if (i === 0 && t > 2.92 && t < 3.02) c.draw(0.02);
      const run = Math.max(t < 2.95 ? 1 - ss(2.72, 2.92, t) : 0, ss(b + 0.72, b + 0.95, t));
      c.spin(dt, run);
      p.y += (sw(1.1) * 0.035 + (t > 3 ? 0.02 : 0)) * (1 - ex);
      c.root.position.copy(p);
      c.root.rotation.set(
        -0.1 * flight * clamp(hv.length() * 1.5) + sw(0.8) * 0.014 - up * 0.16,
        (i ? 0 : 0.32 * ss(1.4, 0, t)) + sw(0.5) * 0.02,
        sw(0.9) * 0.02,
      );
      c.update(1 - day);
      shades[i].draw(base.y + (c.D.min[1] / 1000) * SHOW[c.name] - 0.36 - ex * 0.5, t < 3 || t > NIGHT - 0.6 ? 0 : ss(b - 0.4, b, t) * (1 - fam));
    });
    small.forEach((g, i) => {
      const o = ss(1.8, 2.7, t);
      g.visible = t < 2.8;
      g.position
        .copy(hp)
        .add(V([-3.6, -2.2, -0.7][i] * (1 + o * 5) + 0.1 * Math.sin(tm + i * 2), [-0.75, -1.15, -0.9][i] - o * 0.6, [-5.6, -7.6, -6.4][i] - o * 26));
      g.rotation.set(-0.16, 0, 0.05 * Math.sin(tm * 1.3 + i));
    });
    spinCrowd(dt);
    const f = t < 3 ? hp : fam > 0.4 ? V(20.5, 16.6 + up * up * 8, 0) : C[lit].root.position;
    lightOn(f, fam > 0.4 ? 6.5 : C[lit].R * SHOW[C[lit].name] * 1.5, day, day > 0.05 && t > 2.4);

    parts.land.visible = U.uVeil.value < 0.999;
    parts.side.visible = table.visible = sky;
    // The scan: three platforms measure at the same time.
    const S = U.uScan.value;
    if (sky) {
      S[0].set(0, 0, 0, 1);
      S[1].w = S[2].w = 0;
    } else {
      S[0].set(hp.x, 0, hp.z, 1);
      for (const [k, i] of [
        [1, 1],
        [2, 4],
      ]) {
        const q = C[i].root.position;
        S[k].set(q.x, 0, q.z, t < 2.6 ? 0.8 : 0);
      }
    }
    U.uReveal.value = sky ? 150 : mix(16, 95, ss(0, 1.6, t)) * (app.snap || calm ? 1 : ss(0, 2.2, since));
    const sw = ss(NIGHT + 0.2, 12.0, t);
    U.uPts.value = (1 - day) * (sky ? mix(1, 0.42, sw) : 1);
    if (sky) U.uContour.value = mix(1, 0.5, sw);
    cloud.visible = day < 0.98 && (t < 3 || sky);
    const ra = 1 - ss(1.9, 2.5, t);
    rays.visible = ra > 0;
    rays.material.uniforms.uA.value = ra;
    if (ra > 0) {
      const pa = rays.geometry.attributes.position,
        ka = rays.geometry.attributes.aK,
        from = [0, 1, 4].map((i) => V(0, -0.09, -0.12).applyMatrix4(C[i].root.matrixWorld));
      for (let i = 0; i < RAYS; i++) {
        const e = i % 5 < 3 ? 0 : (i % 5) - 2,
          o = from[e],
          a = -Math.PI / 2 + (((i * 0.618) % 1) - 0.5) * 2.5,
          w = calm ? 0.5 : (tm * 0.45 + 0.13 * Math.sin(i * 2.4) + 1) % 1,
          R = 5 + w * (e ? 16 : 26),
          x = o.x + Math.cos(a) * R,
          z = o.z + Math.sin(a) * R,
          k = Math.sin(w * Math.PI) * (e ? 1.25 : 1);
        pa.setXYZ(i * 2, o.x, o.y, o.z);
        pa.setXYZ(i * 2 + 1, x, height(x, z), z);
        ka.setX(i * 2, 0.17 * k);
        ka.setX(i * 2 + 1, 0.015 * k);
      }
      pa.needsUpdate = ka.needsUpdate = true;
    }

    // The swarm.
    swarm.visible = sky;
    U.uPaint.value = 0;
    U.uGlow.value = sky
      ? sw *
        track(
          [
            [12.9, 0.05],
            [13.7, 0.2],
            [14.6, 0.1],
            [16.5, 0.07],
          ],
          s,
        )
      : 0;
    if (sky) {
      const F = [
        [12.35, 12.85],
        [13.0, 13.6],
        [14.0, 14.6],
        [15.0, 15.6],
        [16.1, 16.8],
      ].reduce((a, [p, q]) => a + ss(p, q, s), 0);
      SU.uOn.value = ss(NIGHT + 0.05, NIGHT + 0.4, t);
      SU.uF.value = F;
      SU.uFp.value += (F - SU.uFp.value) * (app.snap ? 1 : 1 - Math.exp(-dt * 5));
      SU.uT.value = tm;
      SU.uTp.value = tm - 0.22;
      SU.uSz.value = track(
        [
          [12.3, 1.7],
          [13.6, 1.8],
          [14.5, 1.25],
          [15.9, 1.3],
          [16.7, 0.85],
        ],
        s,
      );
      SU.uTrail.value = calm ? 0 : 0.2 + 0.35 * clamp(Math.abs(F - SU.uFp.value) * 12);
      SU.uYaw.value = calm ? 0.4 : Math.sin(tm * 0.16) * 0.4 + 0.35;
      SU.uTilt.value = track(
        [
          [14, 0],
          [14.6, 0.2],
          [15.2, 0.2],
          [15.6, 0.42],
        ],
        s,
      );
    }

    // The camera.
    const [, x, y, z, tx, ty, tz, fov] = sky ? curve(SKYCAM, s) : curve(K, t),
      o = t < 3.02 ? hp : base,
      po = app.portrait,
      tg = V(tx, ty, tz).add(o),
      at = V(x, y, z);
    if (!sky && t > 3)
      at.sub(V(tx, ty, tz))
        .multiplyScalar(1 + po * (0.75 + 0.75 * fam))
        .add(V(tx, ty, tz));
    if (sky && s > 15) at.multiplyScalar(1 + po * 0.42 * ss(15.6, 16.6, s));
    at.add(o);
    if (po && t < 3) {
      tg.x = mix(tg.x, hp.x, po);
      tg.y -= po * 0.32 * (1 - ss(0.6, 1.4, t)); // On a phone the title is below the platform.
    }
    rig(at, tg, fov + po * (sky ? 20 : 8), {
      near: sky ? 1 : 0.05,
      floor: t < 2.9 || sky ? (a, b) => (Math.abs(a) < 80 && Math.abs(b) < 80 ? height(a, b) + 1.2 : -99) : null,
      shift: sky
        ? track(
            [
              [12.1, 0.17],
              [13.8, 0.14],
              [14.8, 0.14],
              [15.8, 0.12],
              [16.8, 0],
            ],
            s,
          )
        : track(
            [
              [0, 0.2],
              [0.9, 0.14],
              [2, 0.12],
              [3, 0.17],
              [BT[4] + 0.4, 0.17],
              [FAM, 0.0],
            ],
            t,
          ),
      lift: sky ? 0.12 : 0.16,
    });
    if (sky) push(cam);
    const pa = hump(FAM + 0.05, FAM + 0.25, FAM + 0.65, FAM + 0.9, t);
    pins.forEach((a, i) => {
      const v = C[i].root.position.clone();
      v.y += (C[i].D.max[1] / 1000) * SHOW[C[i].name] + 0.12;
      const [px, py] = project(v);
      a.style.opacity = pa;
      a.style.visibility = pa > 0.02 ? 'visible' : 'hidden';
      a.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;
    });
    app.light = day > 0.5;
  },
  exit() {
    showWorld(false);
    swarm.visible = rays.visible = false;
    C.forEach((c) => {
      c.still();
      c.root.visible = false;
    });
    small.forEach((g) => (g.visible = false));
    hideShades();
    pins.forEach((p) => p.remove());
    U.uVeil.value = 0;
  },
};
