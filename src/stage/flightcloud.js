// The FlightCloud page: the command table at night. The plan, the flights, the results and the permitted air space.
import * as THREE from 'three';
import { $, U, app, calm, curve, ground, hump, mix, rig, scene, ss, track } from './core.js';
import { light, lightOn, needCrowd, spinCrowd } from './craft.js';
import { FLIGHTCLOUD } from './beats.js';
import { V, aim, clearFlags, cone, face, flag, overLand, person, pin, places, rect, route } from './field.js';
import { NIGHT, mood } from './mood.js';
import { cloud, height, needWorld, parts, showWorld } from './world.js';

const { FLEET, PLAN, RESULT, SPACE, END } = FLIGHTCLOUD;
let S = null,
  flags,
  since = 0;

/** The air space: walls of light around an area. They go up from the ground. */
function space(points, top) {
  const p = [],
    a = [],
    ix = [],
    N = 26;
  let len = 0;
  points.forEach((q, k) => {
    const r = points[(k + 1) % points.length],
      l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        x = mix(q[0], r[0], u),
        z = mix(q[1], r[1], u),
        h = height(x, z),
        o = p.length / 3;
      p.push(x, h, z, x, top, z);
      a.push(len + u * l, 0, len + u * l, top - h);
      if (i < N) ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
    len += l;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(a, 2));
  g.setIndex(ix);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 }, uTime: U.uTime },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec2 aT;varying vec2 v;void main(){v=aT;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: /* glsl */ `uniform float uK,uTime;varying vec2 v;void main(){float top=uK*34.;if(v.y>top)discard;vec2 w=max(fwidth(v),vec2(1e-3));
        float a=.05+.5*(1.-smoothstep(0.,w.y*2.2,abs(v.y-top+w.y*1.5)))+.55*(1.-smoothstep(0.,w.y*2.5,v.y));vec2 g=abs(fract(v/vec2(4.,3.)-.5)-.5)*vec2(4.,3.)/w;a+=.16*(1.-smoothstep(.2,1.4,g.x))+.10*(1.-smoothstep(.2,1.4,g.y));
        a+=.12*pow(fract(v.y*.06-uTime*.12),10.);gl_FragColor=vec4(vec3(.722,.878,.263),a*smoothstep(0.,.08,uK));}`,
    }),
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
}

function build() {
  const { surveyAt, watch, watchAt, searchAt, supplyAt, patrolAt } = places(),
    round = (f) => (t) => f(t * Math.PI * 2);
  const posts = [];
  for (let l = 0; l < 8; l++) for (const e of [0.02, 0.98]) posts.push(surveyAt(((l % 4) + (l % 2 ? 1 - e : e)) / 4, l >= 4 ? 1 : 0));
  // Each waypoint has a thin post to the ground.
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      posts.flatMap((p) => [p.x, p.y, p.z, p.x, height(p.x, p.z), p.z]),
      3,
    ),
  );
  const mast = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#b8e043', transparent: true, opacity: 0.5, toneMapped: false }));
  mast.frustumCulled = false;
  mast.visible = false;
  scene.add(mast);
  const knob = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.42),
      new THREE.MeshBasicMaterial({ color: '#b8e043', toneMapped: false }),
      posts.length,
    ),
    q = new THREE.Object3D();
  posts.forEach((p, i) => {
    q.position.copy(p);
    q.updateMatrix();
    knob.setMatrixAt(i, q.matrix);
  });
  knob.frustumCulled = false;
  knob.visible = false;
  scene.add(knob);
  const lime = (f, n, w = 0.13) => route(f, n, w, true);
  const paths = {
    s0: lime((t) => surveyAt(t, 0), 500),
    s1: lime((t) => surveyAt(t, 1), 500),
    w: lime(round(watchAt), 160, 0.1),
    f: lime((t) => searchAt(t), 300, 0.1),
    d: lime(supplyAt, 260),
    p: lime(round(patrolAt), 260),
  };
  const finds = [0.22, 0.47, 0.71, 0.9].map((k, i) => {
    const p = surveyAt(k, i % 2),
      m = person();
    m.position.set(p.x, height(p.x, p.z), p.z);
    m.scale.setScalar(2);
    return m;
  });
  return {
    watch,
    mast,
    knob,
    paths,
    finds,
    view: cone(),
    wall: space(
      [
        [-37, 8],
        [2, 6],
        [4, 32],
        [-14, 45],
        [-39, 42],
      ],
      34,
    ),
    fly: {
      r0: light('ranger', 2.4, 2.2),
      r1: light('ranger', 2.4, 2.2),
      w: light('sentinel', 2.6, 2.2),
      f: light('stryker', 1.5, 1.4),
      d: light('atlas', 2.5, 2.2),
      p: light('shockwave', 3.4, 2.2),
    },
  };
}
const keys = [
  [0, 96, 88, 142, 0, -12, 0, 34],
  [0.8, 70, 72, 128, 0, -10, 0, 34],
  [FLEET + 0.3, 34, 46, 92, 0, -8, 6, 36],
  [FLEET + 0.8, 14, 44, 88, 0, -8, 6, 36],
  [PLAN + 0.3, -14, 62, 58, -17, -6, 25, 34],
  [PLAN + 0.85, -20, 50, 60, -17, -6, 25, 34],
  [RESULT + 0.3, 4, 26, 62, -16, -8, 25, 34],
  [RESULT + 0.85, 12, 24, 56, -16, -8, 25, 34],
  [SPACE + 0.35, 44, 38, 92, -14, 0, 22, 34],
  [END, 58, 42, 96, -14, 0, 20, 34],
];

export const flightcloud = {
  load: () => Promise.all([needWorld(), needCrowd()]),
  enter() {
    since = 0;
    showWorld(true);
    ground(NIGHT);
    S ??= build();
    U.uRect.value.set(rect.x, rect.z, rect.w, rect.d);
    flags = ['Ranger 1', 'Ranger 2', 'Sentinel', 'Stryker', 'Atlas', 'Shockwave'].map((n) => {
      const b = flag(n);
      b.append(document.createElement('small'));
      return b;
    });
    flags.push(flag('Permitted area'));
    for (const m of [...Object.values(S.paths), ...Object.values(S.fly), S.view]) m.visible = true;
  },
  frame(t, dt) {
    since += dt;
    const { surveyAt, watchAt, searchAt, supplyAt, patrolAt } = places(),
      tm = calm ? 3 : app.time,
      F = S.fly;
    mood({ contour: 1, points: 0.42, line: 1, scan: 0, reveal: app.snap || calm ? 150 : mix(10, 150, ss(0, 2, since)), glow: 0.05 });
    U.uScan.value[0].set(0, 0, 0, 0);
    cloud.visible = true;
    parts.land.visible = parts.side.visible = true;
    const plan = ss(PLAN - 0.25, PLAN + 0.75, t),
      done = ss(RESULT - 0.35, RESULT + 0.75, t);
    U.uSurvey.value = Math.max(0.0006, done);
    U.uPaint.value = ss(PLAN - 0.3, PLAN, t);

    const put = (o, p, q, roll = 0) => {
      o.position.copy(p);
      if (p.distanceToSquared(q) > 1e-7) face(o, p, q);
      o.rotation.z = roll;
      o.lamps.forEach((l, k) => (l.material.opacity = 0.7 + 0.3 * Math.sin(tm * 5 + k)));
    };
    const wa = tm * 0.25 + 0.8,
      pa = -tm * 0.08 + 2.2,
      fa = 0.5 + 0.44 * Math.sin(tm * 0.07),
      da = 0.5 - 0.5 * Math.cos(tm * 0.09);
    [F.r0, F.r1].forEach((o, h) => put(o, surveyAt(done, h), surveyAt(done + 0.004, h)));
    put(F.w, watchAt(wa), watchAt(wa + 0.02), 0.12);
    put(F.f, searchAt(fa), searchAt(fa + 0.01 * Math.sign(Math.cos(tm * 0.07) || 1)));
    put(F.d, supplyAt(mix(0.05, 0.95, da)), supplyAt(mix(0.05, 0.95, da) + 0.01 * Math.sign(Math.sin(tm * 0.09) || 1)));
    put(F.p, patrolAt(pa), patrolAt(pa - 0.01), -0.22);
    F.p.visible = !(app.portrait > 0.5 && t > PLAN - 0.2 && t < SPACE - 0.2); // On a phone, Shockwave would cover the text.
    spinCrowd(dt);
    aim(S.view, F.w.position, S.watch, 4.6);
    S.view.material.uniforms.uA.value = 0.8 * (1 - ss(PLAN - 0.2, PLAN + 0.1, t));
    U.uFoot.value[0].set(S.watch.x, S.watch.z, 4.6, S.view.material.uniforms.uA.value);

    // The plan draws itself, and then the flight goes along it.
    const fleet = mix(0.55, 1, ss(FLEET - 0.3, FLEET, t)) * (1 - ss(PLAN - 0.3, PLAN, t) * 0.75);
    for (const [n, m] of Object.entries(S.paths)) {
      const own = n === 's0' || n === 's1';
      m.material.uniforms.uA.value = own ? ss(FLEET - 0.4, FLEET, t) * (t > PLAN - 0.3 ? 1 : 0.4) : fleet * 0.75;
      m.material.uniforms.uT.value = own ? (t < RESULT - 0.4 ? plan : 1) : ({ f: fa, d: da }[n] ?? 0);
    }
    S.mast.visible = S.knob.visible = plan > 0.01;
    S.mast.material.opacity = plan * 0.45 * (1 - done * 0.6);
    S.knob.count = Math.round(plan * 16);
    S.finds.forEach((m, i) => {
      m.visible = done > [0.22, 0.47, 0.71, 0.9][i];
    });
    S.wall.material.uniforms.uK.value = ss(SPACE - 0.3, SPACE + 0.4, t);
    S.wall.visible = S.wall.material.uniforms.uK.value > 0.001;

    lightOn(V(0, 20, 0), 60, 0.1, false);
    const [, x, y, z, tx, ty, tz, fov] = curve(keys, t);
    const wide = app.portrait * hump(FLEET - 0.2, FLEET + 0.3, FLEET + 0.8, PLAN + 0.2, t); // A phone shows the full fleet from farther away.
    rig(V(x - wide * 6, y + 14 + wide * 10, z + wide * 12), V(tx - wide * 15, ty + 14, tz), fov + app.portrait * 17, {
      near: 1,
      floor: overLand(3),
      lift: 0.13,
      shift: track(
        [
          [0, 0.15],
          [FLEET + 0.3, 0.13],
          [END, 0.14],
        ],
        t,
      ),
    });
    clearFlags();
    const list = ss(FLEET - 0.15, FLEET + 0.1, t) * (1 - ss(PLAN - 0.35, PLAN - 0.15, t)),
      crew = ss(RESULT - 0.3, RESULT, t) * (1 - ss(SPACE - 0.35, SPACE - 0.1, t)),
      work = done < 0.005 ? 'Ready' : done > 0.995 ? 'Survey complete' : `Survey, ${Math.round(done * 100)}%`,
      say = [work, work, 'Holds position', 'Search', da > 0.93 || da < 0.07 ? 'On the ground' : 'Brings supplies', 'Long patrol'];
    [F.r0, F.r1, F.w, F.f, F.d, F.p].forEach((o, i) => {
      flags[i].lastChild.textContent = say[i];
      pin(flags[i], o.position, app.W < 760 && i > 1 && i !== 2 ? 0 : i < 2 ? Math.max(list, crew) : list, i === 5 ? -44 : -30);
    });
    pin(flags[6], V(3, 34, 20), ss(SPACE + 0.2, SPACE + 0.4, t), -6);
    $('#vx-fade').style.opacity = 0.9;
  },
  exit() {
    showWorld(false);
    for (const m of [...Object.values(S.paths), ...Object.values(S.fly), ...S.finds, S.view, S.mast, S.knob, S.wall]) m.visible = false;
    U.uFoot.value.forEach((f) => (f.w = 0));
    U.uSurvey.value = 0;
  },
};
