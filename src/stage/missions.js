// The missions page: the valley on a table, with four missions at the same time.
import { $, U, app, calm, clamp, curve, flat, ground, mix, rig, ss, track } from './core.js';
import { light, lightOn, needCrowd, spinCrowd } from './craft.js';
import { MISSIONS as T } from './beats.js';
import { V, aim, around, clearFlags, cone, face, flag, houses, overLand, person, pin, places, rect, route } from './field.js';
import { cloud, height, needWorld, parts, showWorld } from './world.js';

const END = T.END,
  paper = flat('#e9ebe3'),
  sun = V(0, 0, 0);
let S = null,
  K = null,
  flags = [];

function build() {
  const { watch, site, surveyAt, watchAt, searchAt, patrolAt, supplyAt } = places(),
    round = (f, n) => (t) => f(t * Math.PI * 2, n);
  const paths = {
    s0: route((t) => surveyAt(t, 0), 500),
    s1: route((t) => surveyAt(t, 1), 500),
    w: route(round(watchAt), 160, 0.09),
    f0: route((t) => searchAt(t), 300, 0.09),
    f1: route((t) => searchAt(t, 1), 300, 0.06),
    f2: route((t) => searchAt(t, -1), 300, 0.06),
    p: route(round(patrolAt), 260, 0.12),
    d: route(supplyAt, 260, 0.12),
  };
  const people = [
    [0.5, 0],
    [0.72, 1],
    [0.93, -1],
  ].map(([t, side]) => {
    const p = searchAt(t, side * 0.6),
      m = person();
    m.position.set(p.x + 1.2, height(p.x + 1.2, p.z), p.z);
    return { t, m };
  });
  const homes = houses([...around(watch, 11, 1.4, 4.6), ...around(site, 11, 3.0, 6.4)]);
  const fly = {
    r0: light('ranger', 2.1),
    r1: light('ranger', 2.1),
    w: light('sentinel', 2.2),
    f0: light('stryker', 1.15),
    f1: light('stryker', 1.15),
    f2: light('stryker', 1.15),
    p: light('shockwave', 3.6),
    d: light('atlas', 2.2),
  };
  K = [
    [0, 118, 96, 150, 0, -22, 0, 34],
    [0.45, 84, 70, 128, -4, -20, 6, 34],
    [1.05, 30, 32, 84, -16, -14, 25, 32],
    [1.7, 40, 28, 40, 2, -12, -4, 32],
    [2.3, 36, 22, 14, 6, -11, -9, 32],
    [3.0, 32, 22, -18, 0, -14, -46, 32],
    [3.7, 24, 24, -28, 0, -14, -54, 32],
    ...[
      [4.25, 0.286, 12, 12, 30],
      [4.55, 0.571, 15, 9, 26],
      [4.8, 0.81, 20, 9, 24],
    ].map(([t, k, x, y, z]) => {
      const p = supplyAt(k);
      return [t, p.x + x, p.y - 16 + y, p.z + z, p.x, p.y - 17, p.z, 34];
    }),
    [5.0, site.x + 22, site.y + 2, site.z + 26, site.x, site.y - 14, site.z, 32],
    [5.8, 120, 92, 146, 0, -20, 0, 34],
    [END, 98, 98, 160, 0, -20, 0, 34],
  ];
  return { paths, cones: [cone(), cone()], people, homes, fly };
}

export const missions = {
  load: () => Promise.all([needWorld(), needCrowd()]),
  enter() {
    ground('#e9ebe3');
    showWorld(true);
    S ??= build();
    flags = ['Two Rangers, survey', 'Sentinel, surveillance', 'Three Strykers, search', 'Atlas, supply', 'Shockwave, long patrol'].map((t) =>
      flag(t),
    );
    S.found = S.people.map(() => flag('Person found'));
    U.uRect.value.set(rect.x, rect.z, rect.w, rect.d);
    cloud.visible = false;
    for (const m of [S.homes, ...S.cones, ...Object.values(S.paths), ...Object.values(S.fly), ...S.people.map((p) => p.m)]) m.visible = true;
  },
  frame(t, dt) {
    const { watch, surveyAt, watchAt, searchAt, patrolAt, supplyAt } = places();
    const tm = calm ? 3 : app.time,
      k = (n) => clamp((t - T[n][0]) / (T[n][1] - T[n][0])),
      F = S.fly,
      dark = U.uShade.value;
    U.uTime.value = app.time;
    U.uDay.value = U.uLine.value = U.uContour.value = U.uPaint.value = 1;
    U.uVeil.value = U.uFog.value = U.uPts.value = U.uGlow.value = 0;
    U.uBg.value.copy(paper);
    U.uTop.value.copy(paper);
    const az = mix(-0.6, 2.2, ss(0, END, t)),
      el = mix(0.4, 0.86, Math.sin(ss(0, END, t) * Math.PI));
    U.uSun.value.copy(sun.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)));
    const sv = k('survey'),
      se = k('search'),
      sd = k('supply'),
      wa = tm * 0.28 + 0.8,
      pa = -tm * 0.09 + 2;
    U.uSurvey.value = Math.max(sv, 0.0006);
    const put = (o, p, q, i, r, roll = 0) => {
      o.position.copy(p);
      o.position.y += Math.sin(tm * 1.4 + i) * 0.08;
      if (p.distanceToSquared(q) > 1e-7) face(o, p, q);
      o.rotation.z = roll;
      dark[i].set(p.x, p.y, p.z, r);
    };
    [F.r0, F.r1].forEach((o, h) => put(o, surveyAt(sv, h), surveyAt(sv + 0.004, h), h, 1));
    put(F.w, watchAt(wa), watchAt(wa + 0.02), 2, 1, 0.12);
    [F.f0, F.f1, F.f2].forEach((o, i) => {
      const side = [0, 1, -1][i],
        e = clamp(se - (i ? 0.02 : 0), 0, 0.98);
      put(o, searchAt(e, side), searchAt(e + 0.01, side), 3 + i, 0.6);
    });
    put(F.p, patrolAt(pa), patrolAt(pa - 0.01), 6, 1.6, -0.22);
    put(F.d, supplyAt(sd), supplyAt(Math.min(sd, 0.85) + 0.01), 7, 1.2);
    if (sd <= 0 || sd > 0.85) F.d.rotation.y = -2.2;
    spinCrowd(dt);
    aim(S.cones[0], F.w.position, watch, 4.6);
    const sg = F.f0.position.clone();
    sg.y = height(sg.x, sg.z);
    aim(S.cones[1], F.f0.position, sg, 3.1);
    S.cones.forEach((c) => (c.material.uniforms.uA.value = 0.9));
    U.uFoot.value[0].set(watch.x, watch.z, 4.6, 1);
    U.uFoot.value[1].set(sg.x, sg.z, 3.1, 1);
    for (const [n, m] of Object.entries(S.paths)) {
      m.material.uniforms.uA.value = n === 'p' ? 0.5 : 1;
      m.material.uniforms.uT.value = { s0: sv, s1: sv, f0: se, f1: se, f2: se, d: sd, p: 0 }[n] ?? 1;
    }
    const a = (p, q, r, s) => ss(p, q, t) * (1 - ss(r, s, t)),
      wide = Math.max(1 - ss(0.35, 0.55, t), ss(5.5, 5.8, t));
    clearFlags();
    S.people.forEach((p, i) => {
      const f = ss(p.t - 0.03, p.t + 0.02, se);
      p.m.scale.setScalar(Math.max(f * 1.5, 0.001));
      pin(S.found[i], p.m.position, f * a(2.7, 2.8, 3.8, 3.95), -18);
    });
    [
      [F.r1, a(0.6, 0.75, 1.6, 1.75)],
      [F.w, a(1.7, 1.85, 2.6, 2.75)],
      [F.f0, a(2.6, 2.75, 3.8, 3.95)],
      [F.d, a(3.95, 4.1, 5.3, 5.5)],
      [F.p, 0],
    ].forEach(([o, v], i) => pin(flags[i], o.position, app.W < 760 && wide > 0.5 ? 0 : Math.max(v, wide), i === 4 ? -64 : -34));
    flags[0].textContent = t > 0.55 && t < 1.8 ? `Two Rangers, ${Math.round(sv * 100)}% mapped` : 'Two Rangers, survey';
    parts.land.visible = parts.side.visible = true;
    lightOn(V(0, 20, 0), 60, 1, false);
    const [, x, y, z, tx, ty, tz, fov] = curve(K, t);
    const shift = track(
      [
        [0, 0.14],
        [0.45, 0.1],
        [0.8, -0.14],
        [5.2, -0.14],
        [5.7, 0.14],
      ],
      t,
    );
    rig(V(x, y + 16, z), V(tx, ty + 16, tz), fov + app.portrait * 17, { near: 1, floor: overLand(), shift, lift: 0.1 });
    app.light = true;
    const fade = $('#vx-fade');
    fade.style.setProperty('--fx', t > 0.6 && t < 5.45 ? '92%' : '6%');
    fade.style.opacity = Math.max(1 - ss(0.4, 0.58, t), ss(0.68, 0.85, t) * (1 - ss(5.15, 5.4, t)), ss(5.55, 5.75, t));
  },
  exit() {
    showWorld(false);
    for (const m of [S.homes, ...Object.values(S.paths), ...S.cones, ...Object.values(S.fly), ...S.people.map((p) => p.m)]) m.visible = false;
    U.uFoot.value.forEach((f) => (f.w = 0));
    U.uShade.value.forEach((f) => (f.w = 0));
    U.uSurvey.value = 0;
  },
};
