// A platform page: the assembly, made longer. Each platform has the same start and its own special scene.
import * as THREE from 'three';
import { $, INK, BONE, ground, U, app, breathe, calm, cam, clamp, curve, flat, hump, lcg, mix, orbit, lite, rig, scene, ss } from './core.js';
import { Craft, DATA, NAMES, SHOW, key, light, lightOn, need, spinCrowd } from './craft.js';
import { craft, crafts, hideShades, shade } from './crafts.js';
import { PLATFORM } from './beats.js';
import { DU, buildDots, dots, dotsRow } from './swarm.js';
import { showWorld } from './world.js';
import { labels } from './labels.js';

const { OPEN, STOP, STEP, SIG, SPEC, NEXT, END } = PLATFORM;
const M = () => new THREE.Matrix4(),
  V = (x, y, z) => new THREE.Vector3(x, y, z),
  about = (p, m) =>
    M()
      .makeTranslation(p.x, p.y, p.z)
      .multiply(m)
      .multiply(M().makeTranslation(-p.x, -p.y, -p.z));
// ---------- things on the stage ----------
const line = (n, vs, fs, u) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
  g.setAttribute(
    'aI',
    new THREE.BufferAttribute(
      Float32Array.from({ length: n * 2 }, (_, i) => i),
      1,
    ),
  );
  const m = new THREE.LineSegments(
    g,
    new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: vs, fragmentShader: fs }),
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
};
// The survey area: ink dots that appear below the scan line.
const SU = { uK: { value: 0 }, uO: { value: 0 }, uY: { value: 0 }, uPx: U.uPx, uTime: U.uTime },
  AREA = [7.4, 5.4];
const hill = (x, z) =>
  0.62 * Math.exp(-((x - 1.7) ** 2 + (z + 0.9) ** 2) / 1.5) +
  0.44 * Math.exp(-((x + 2.2) ** 2 + (z - 0.7) ** 2) / 2.2) +
  0.1 * Math.sin(x * 2.1 + z) * Math.cos(z * 1.7) +
  0.05 * Math.sin(x * 5 + 1) * Math.sin(z * 4.3) -
  0.24 * Math.exp(-((z - 0.5 * Math.sin(x * 0.9) - 0.1) ** 2) / 0.09);
const survey = (() => {
  const g = new THREE.BufferGeometry();
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: SU,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 aD;uniform float uK,uO,uY,uPx;varying vec4 vC;void main(){vec2 r=vec2(position.x/${AREA[0]}+.5,position.z/${AREA[1]}+.5);float l=floor(r.y*3.);float a=mod(l,2.)<.5?r.x:1.-r.x;float b=uK*3.-(l+a);float on=step(0.,b),fr=exp(-max(b,0.)*16.)*on;
    vec3 p=position;p.y+=uY+(1.-smoothstep(0.,.05,b))*.12;vec4 v=viewMatrix*vec4(p,1.);vec3 c=mix(vec3(.05,.06,.055),vec3(.13,.42,.66),smoothstep(-.02,-.13,aD.z));c=mix(c,vec3(.45,.68,.02),max(fr,aD.y*.8));vC=vec4(c,on*uO*(.25+.75*aD.x+aD.y*.4));gl_PointSize=uPx*clamp((9.+17.*aD.x+8.*aD.y+18.*fr)/-v.z,1.,8.);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec4 vC;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.34,r));}`,
    }),
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
})();
/** Calculates the dots of the survey area, one time. Only the platform pages need them. */
function buildSurvey() {
  const g = survey.geometry;
  if (g.attributes.position) return;
  const nx = lite ? 150 : 236,
    nz = lite ? 110 : 172,
    p = [],
    a = [],
    r = lcg(21);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = ((i + r() * 0.7) / nx - 0.5) * AREA[0],
        z = ((j + r() * 0.7) / nz - 0.5) * AREA[1],
        h = hill(x, z),
        sl = hill(x + 0.04, z) - hill(x - 0.04, z) - (hill(x, z + 0.04) - hill(x, z - 0.04)) * 0.6,
        c = Math.abs(((((h * 14) % 1) + 1) % 1) - 0.5);
      p.push(x, h, z);
      a.push(clamp(0.42 + sl * 5), c < 0.12 ? 1 : 0, h);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aD', new THREE.Float32BufferAttribute(a, 3));
}
const fan = (() => {
  const n = 60,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 9), 3));
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ color: '#a5d61e', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return Object.assign(m, { n });
})();
// The camera view: a cone of light and a ring on the floor.
const beam = (() => {
  const u = { uA: { value: 0 }, uD: { value: 0 } },
    g = new THREE.Group();
  g.visible = false;
  const c = new THREE.Mesh(
    new THREE.ConeGeometry(1, 1, 64, 1, true).translate(0, -0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader:
        'varying float y;varying vec3 n,v;void main(){y=-position.y;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
      fragmentShader:
        'uniform float uA,uD;varying float y;varying vec3 n,v;void main(){float e=pow(1.-abs(dot(normalize(n),normalize(v))),1.4);gl_FragColor=vec4(mix(vec3(.45,.66,.02),vec3(.722,.878,.263),uD),uA*(.12+.4*e)*(.25+.75*y));}',
    }),
  );
  const r = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 96).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float uA,uD;varying vec2 p;void main(){float r=length(p),w=fwidth(r);float a=(1.-smoothstep(w,w*2.2,abs(r-.98)))+step(r,.98)*.18;vec2 g=abs(fract(p*4.-.5)-.5)/fwidth(p*4.);a+=step(r,.98)*(1.-smoothstep(0.,1.2,min(g.x,g.y)))*.35;gl_FragColor=vec4(mix(vec3(.30,.46,.0),vec3(.722,.878,.263),uD),a*uA);}`,
    }),
  );
  c.frustumCulled = r.frustumCulled = c.matrixAutoUpdate = false;
  g.add(c, r);
  scene.add(g);
  return { g, u, c, r };
})();
// The air: lines that move over the wing.
const WIND = { uTime: U.uTime, uA: { value: 0 }, uV: { value: 1 } };
const wind = line(
  lite ? 1400 : 3000,
  /* glsl */ `attribute float aI;uniform float uTime,uV;varying float vA;float h(float n){return fract(sin(n*127.1)*43758.5453);}
  void main(){float i=floor(aI/2.),e=mod(aI,2.);const float S=20.;float l=floor(i/S),k=mod(i,S)+e;float x=(h(l+.3)-.5)*8.6,y=(h(l+7.7)-.45)*1.7;float z0=fract(h(l+3.1)+uTime*(.13+.06*h(l+5.))*uV)*15.-7.5;float z=z0-k*.13;
    float near=exp(-y*y*5.)*exp(-pow(z+.05,2.)*2.2)*step(abs(x),1.86);float s=y>=0.?1.:-.35;y+=near*.16*s;float tip=exp(-pow(abs(x)-1.8,2.)*9.)*smoothstep(0.,2.5,z);float a=z*3.2*sign(x);x-=sin(a)*tip*.14*sign(x);y+=cos(a)*tip*.14;
    vA=(1.-k/S)*smoothstep(7.5,5.,abs(z0))*(.35+.65*h(l+9.));gl_Position=projectionMatrix*viewMatrix*vec4(x,y,z,1.);}`,
  'uniform float uA;varying float vA;void main(){gl_FragColor=vec4(.05,.06,.055,vA*uA);}',
  WIND,
);

// ---------- the platforms ----------
// cams of the special scene: [beat, azimuth, elevation, distance, target x, y, z, field of view]
const ROW = new THREE.Vector3(-0.63, 0, -0.78);
let twins = null,
  group = null;
const SPEC_D = { ranger: 5.1, sentinel: 5.7, stryker: 4.8, shockwave: 7.7, atlas: 6.2 };
export const PLAN = {
  ranger: {
    size: 1,
    tags: [
      ['gnss', 'Two GNSS receivers'],
      ['canopy', 'Closed canopy'],
      ['computer', 'Compute module'],
      ['prop', 'Propellers', 1],
      ['fold', 'Folding arm joint'],
      ['gimbal', 'Gimbal camera'],
      ['gear', 'Landing gear'],
    ],
    stops: [
      ['gimbal', 28, -4, 1.9],
      ['computer', 62, 32, 2.3],
      ['gnss', 118, 12, 2.7, 1],
    ],
    cams: [
      [0.35, 140, 12, 4.4, 0, -0.25, 0, 34],
      [1.0, 158, 16, 4.4, 0, -0.25, 0, 34],
      [1.75, 176, 38, 10.4, 0.35, -0.1, 0, 34],
      [2.4, 188, 35, 11.4, 0.2, -0.1, 0, 34],
      [3.1, 200, 31, 11.8, 0.2, 0, 0, 34],
    ],
    act(u, c, s) {
      // The fold sequence of the CAD package: stop the rotors at the park angle, then turn the arms.
      const f = hump(0.18, 0.6, 0.8, 1.2, u);
      s.park = hump(-0.06, 0.06, 1.26, 1.4, u);
      s.power *= 1 - s.park;
      for (let i = 0; i < 4; i++) {
        // The hinge points, the axes and the angle (88 degrees) come from the package too.
        const sx = i % 2 ? 1 : -1,
          sz = i > 1 ? 1 : -1,
          d = V(sx, 0, sz).normalize();
        c.pose(i + 1, about(V(sx * 0.07772, 0.0155, sz * 0.07272), M().makeRotationAxis(V(d.z, 0, -d.x), f * 1.536)));
      }
      const g = hump(1.3, 1.65, 3.05, 3.4, u),
        k = clamp((u - 1.6) / 1.35);
      survey.visible = fan.visible = g > 0.01;
      if (!survey.visible) return;
      const y0 = s.floor + 0.28;
      SU.uK.value = k;
      SU.uO.value = g;
      SU.uY.value = y0;
      const l = Math.min(2, Math.floor(k * 3)),
        a = Math.min(1, k * 3 - l),
        x = ((l % 2 ? 1 - a : a) - 0.5) * AREA[0],
        z = ((l + 0.5) / 3 - 0.5) * AREA[1];
      s.pos.lerp(V(x, 0.85, z), g);
      s.scale = mix(1, 0.52, g);
      s.yaw = mix(0, l % 2 ? Math.PI / 2 : -Math.PI / 2, g);
      s.shade *= 1 - g;
      s.tilt -= 0.12 * g;
      const p = fan.geometry.attributes.position,
        zs = (i) => z + (i / fan.n - 0.5) * (AREA[1] / 3);
      for (let i = 0; i < fan.n; i++) {
        p.setXYZ(i * 3, x, 0.72, z);
        p.setXYZ(i * 3 + 1, x, y0 + hill(x, zs(i)), zs(i));
        p.setXYZ(i * 3 + 2, x, y0 + hill(x, zs(i + 1)), zs(i + 1));
      }
      p.needsUpdate = true;
      fan.material.opacity = 0.26 * g * (k > 0 && k < 1 ? 1 : 0);
    },
  },
  sentinel: {
    size: 1,
    tags: [
      ['gnss', 'Raised GNSS antenna'],
      ['canopy', 'Closed computer bay'],
      ['nose', 'Nose compute module'],
      ['gimbal', 'Stabilised camera'],
      ['prop', 'High-altitude propellers'],
      ['battery', 'Battery'],
      ['gear', 'Open truss landing gear'],
    ],
    stops: [
      ['gimbal', 32, -2, 1.8],
      ['nose', 58, 24, 2.3],
      ['prop+motor', 96, 16, 2.9, 1],
    ],
    cams: [
      [0.4, 62, 9, 6.1, 0, -0.3, -1.0, 36],
      [1.4, 38, 7, 5.9, 0, -0.3, -1.0, 36],
      [2.2, 74, 13, 6.2, 0, -0.3, -1.0, 36],
      [3.1, 108, 20, 5.9, 0, -0.3, -0.8, 36],
    ],
    act(u, c, s) {
      const k = hump(0.05, 0.4, 3.0, 3.35, u),
        tm = calm ? 1 : app.time;
      s.dark = hump(1.4, 1.8, 2.95, 3.35, u);
      s.roll += k * 0.3 * Math.sin(tm * 1.15);
      s.tilt += k * 0.2 * Math.sin(tm * 0.85 + 1);
      s.pos.x += k * 0.35 * Math.sin(tm * 0.6);
      s.pos.y += k * 0.3;
      // The yaw arm turns about the vertical axis, and the camera tilts in it. The axes come from the CAD package.
      const { yaw, pitch } = c.D.gimbal,
        neck = V(...yaw),
        pivot = V(...pitch);
      c.root.rotation.set(s.tilt, s.yaw, s.roll);
      c.root.position.copy(s.pos);
      c.root.updateMatrixWorld();
      const eye = pivot
          .clone()
          .add(V(0, -0.005, -0.02))
          .applyMatrix4(c.root.matrixWorld),
        to = V(0, s.floor + 0.01, -2.3),
        d = to.clone().sub(eye),
        look = d.clone().normalize().applyQuaternion(c.root.quaternion.clone().invert()),
        turn = about(neck, M().makeRotationY(Math.atan2(-look.x, -look.z) * k)),
        tilt = about(pivot, M().makeRotationX(Math.asin(look.y) * k));
      c.pose(5, turn);
      c.pose(7, turn.clone().multiply(tilt));
      beam.g.visible = k > 0.01;
      beam.u.uA.value = k;
      beam.u.uD.value = s.dark;
      const r = 0.62;
      beam.c.matrix.set(r, 0, 0, eye.x, 0, -d.y, 0, eye.y, 0, 0, r, eye.z, 0, 0, 0, 1);
      beam.c.matrix.elements[4] = -d.x;
      beam.c.matrix.elements[6] = -d.z;
      beam.r.position.copy(to);
      beam.r.scale.setScalar(r);
    },
  },
  stryker: {
    size: 1,
    tags: [
      ['battery', 'Movable battery'],
      ['shell', 'Top shell'],
      ['camera', 'Nose camera'],
      ['prop', 'Propellers'],
      ['antenna', 'Rear antennas'],
      ['motor', 'Motors'],
      ['gear', 'Landing legs'],
    ],
    stops: [
      ['camera', 26, 6, 1.9],
      ['computer', 60, 26, 2.2],
      ['antenna', 138, 14, 2.2],
    ],
    cams: [
      [0.35, 128, 10, 5.4, 0, 0.12, 0, 34],
      [1.0, 112, 4, 4.8, 0, -0.1, 0, 34],
      [1.4, 56, 15, 12.4, 0, -0.55, 0, 34],
      [2.1, 46, 15, 12.4, 0, -0.55, 0, 34],
      [2.7, 24, 9, 8.6, 0, 0.35, 1.2, 40],
      [3.2, 12, 12, 9, 0, 0.35, 1.2, 40],
    ],
    act(u, c, s) {
      const t = clamp((u - 0.1) / 0.9) * (1 - ss(2.0, 2.3, u)),
        y = curve(
          [
            [0, 0],
            [0.25, 0.065],
            [0.6, 0.045],
            [0.8, -0.155],
            [1, -0.128],
          ],
          t,
        )[1],
        x = curve(
          [
            [0, 0],
            [0.22, 0],
            [0.45, 0.21],
            [0.78, 0.19],
            [1, 0],
          ],
          t,
        )[1];
      c.pose(
        8,
        M()
          .makeTranslation(x, y, 0)
          .multiply(M().makeRotationZ(-Math.sin(clamp(t / 0.9) * Math.PI) * 0.5)),
      );
      if (u > -0.1 && u < 1.1) s.power = 0;
      if (!twins) {
        twins = [10 / 7, 15 / 7].map((k) => Object.assign(new Craft('stryker'), { k }));
        group = Array.from({ length: lite ? 12 : 20 }, () => light('stryker', 1));
      }
      const k = hump(1.05, 1.45, 2.05, 2.3, u);
      twins.forEach((w, i) => {
        w.root.visible = k > 0.01;
        if (k <= 0.01) return;
        w.still();
        w.root.visible = true;
        w.root.scale.setScalar(SHOW.stryker * 0.72 * w.k);
        w.root.position
          .copy(ROW)
          .multiplyScalar(i ? 2.35 : -0.55)
          .setY(s.pos.y + (i ? 0.4 : 0.12));
        w.cut(0);
        w.draw(ss(1.3 + i * 0.08, 1.6 + i * 0.1, u));
        w.u.uInk.value = k;
        w.spin(0.016, 0);
        w.update(0);
      });
      s.scale = mix(1, 0.72, k);
      s.pos.addScaledVector(ROW, -2.5 * hump(1.0, 1.35, 2.1, 2.4, u));
      const g = hump(2.05, 2.6, 3.1, 3.4, u);
      s.scale *= mix(1, 0.8, ss(2.05, 2.5, u) * (1 - ss(3.1, 3.4, u)));
      group.forEach((o, i) => {
        o.visible = g > 0.005;
        if (!o.visible) return;
        const n = i + 1,
          row = Math.ceil((Math.sqrt(8 * n + 1) - 1) / 2),
          col = n - (row * (row - 1)) / 2 - 1 - (row - 1) / 2,
          tm = calm ? 0 : app.time;
        const a = V(col * 1.95, Math.sin(tm * 1.1 + i * 1.7) * 0.09 + row * 0.16, row * 1.45),
          away = V(col * 5, 3 + row, 16);
        o.position.copy(away.lerp(a, ss(0, 0.5 + 0.5 * ((i * 0.37) % 1), g)));
        o.rotation.set(-0.14 + Math.sin(tm + i) * 0.02, 0, Math.sin(tm * 0.9 + i * 2) * 0.04);
        o.scale.setScalar(o.base * 0.8);
      });
      s.tilt -= 0.14 * g;
    },
  },
  shockwave: {
    size: 1.24,
    tags: [
      ['wing', 'Wing sections'],
      ['spar', 'Wing spar'],
      ['vtail', 'V-shaped tail'],
      ['prop', 'Four lift rotors'],
      ['pusher', 'Rear propeller'],
      ['hatch', 'Equipment hatch'],
      ['nose', 'Nose'],
    ],
    stops: [
      ['wing', 22, 30, 4.6, 1],
      ['motor+prop+boom', 56, 16, 3.7, 1],
      ['tail+vtail', 148, 30, 3.6],
    ],
    cams: [
      [0.3, 148, 7, 5.9, 0, -0.1, 0, 34],
      [1.0, 128, 8, 5.9, 0, 0.1, 0, 34],
      [1.8, 74, 12, 5.8, 0, 0, 0, 36],
      [2.5, 40, 22, 5.9, 0, 0, 0, 36],
      [3.1, 52, 30, 6.8, 0, 0, 0, 36],
    ],
    act(u, c, s) {
      const low = hump(-0.35, 0.05, 0.25, 0.9, u),
        cr = hump(1.05, 1.5, 3.0, 3.35, u),
        tm = calm ? 0.6 : app.time;
      s.pos.y = mix(s.pos.y, s.floor - (DATA.shockwave.min[1] / 1000) * SHOW.shockwave, low);
      s.still = low;
      s.power = ss(0.05, 0.3, u) * (1 - ss(1.05, 1.35, u)) + ss(3.05, 3.35, u);
      if (u < 0) s.power = 1 - low;
      if (cr > 0.02)
        for (let i = 0; i < 4; i++)
          c.u.uAng.value[i] += (Math.round(c.u.uAng.value[i] / Math.PI - 0.5) * Math.PI + Math.PI / 2 - c.u.uAng.value[i]) * 0.12 * cr; // The lift blades stop along the booms.
      s.push = ss(0.9, 1.3, u);
      s.steer = [cr * Math.cos(tm * 0.55), cr * Math.sin(tm * 0.8)]; // roll and pitch commands
      s.roll += cr * Math.sin(tm * 0.55) * 0.2;
      s.tilt += cr * Math.sin(tm * 0.8) * 0.03;
      s.pos.y += cr * (0.12 + Math.sin(tm * 0.7) * 0.1);
      s.shade *= 1 - cr * 0.85;
      wind.visible = cr > 0.01;
      WIND.uA.value = cr * 0.75;
      WIND.uV.value = 1;
    },
  },
  atlas: {
    size: 1.12,
    tags: [
      ['dome', 'Faceted dome'],
      ['computer', 'Flight electronics'],
      ['prop', 'Six rotors'],
      ['fold', 'Folding arm joint'],
      ['cargo', 'Cargo box'],
      ['load', 'Load plate'],
      ['gear', 'Tall landing gear'],
    ],
    stops: [
      ['load+cargo', 34, 8, 3.4],
      ['dome+computer', 66, 24, 2.8],
      ['fold+arm', 112, 26, 3.1, 1],
    ],
    cams: [
      [0.3, 140, 6, 6.0, 0, -0.35, 0, 34],
      [1.1, 158, 9, 5.8, 0, -0.35, 0, 34],
      [1.9, 196, 26, 5.4, 0, -0.1, 0, 34],
      [3.1, 222, 20, 5.4, 0, -0.1, 0, 34],
    ],
    act(u, c, s) {
      const o = (1 - ss(0.15, 1.05, u)) * ss(-0.45, -0.1, u),
        a = ss(0.5, 1, o),
        up = s.floor / SHOW.atlas;
      c.pose(8, M().makeTranslation(1.2 * ss(0, 0.6, o), (up + 0.292) * a, 0));
      const m = hump(1.5, 1.75, 2.95, 3.2, u);
      c.power[0] = 1 - m;
      if (m > 0.02) {
        const i = c.G.groups.indexOf('prop');
        c.u.uSol.value[i] = 1;
        s.roll += Math.exp(-Math.max(0, u - 1.6) * 6) * m * 0.16;
      }
      s.out = m;
    },
  },
};

const at = V(0, 0, 0),
  tmp = V(0, 0, 0),
  night = flat('#0a0d0c'),
  paper = flat('#e9ebe3');
let c,
  plan,
  name,
  since = 0,
  keys = [],
  prev = null,
  skip = false,
  pusher = null,
  pushA = 0,
  nextName;
/** Moves the ailerons and the tail surfaces about their hinge lines. check = the test movement before a flight. */
function steer(c, [roll, pitch], check) {
  const tm = calm ? 0 : app.time,
    r = clamp(roll + check * Math.sin(tm * 1.6), -1, 1) * 0.35,
    p = clamp(pitch + check * Math.sin(tm * 1.6 + 1.6), -1, 1) * 0.3;
  [r, -r, p, p].forEach((angle, i) => {
    const [a, b] = c.D.hinges[i].map((v) => V(...v));
    c.pose(i + 1, about(a, M().makeRotationAxis(b.sub(a).normalize(), angle)));
  });
}

export const platform = {
  load: (n) => need(n).then(buildDots).then(breathe).then(buildSurvey),
  enter(n, from, viaNext) {
    showWorld(false);
    name = n;
    c = craft(n);
    plan = PLAN[n];
    c.still();
    nextName = NAMES[(NAMES.indexOf(n) + 1) % 5];
    since = viaNext ? 1.35 : 0;
    skip = viaNext;
    prev = NAMES.includes(from) && from !== n ? from : null;
    $('#vx-under').replaceChildren(
      ...[n, nextName].map((k) => {
        const e = document.createElement('p');
        e.textContent = k[0].toUpperCase() + k.slice(1);
        return e;
      }),
    );
    fit();
    c.G.hubs.forEach((h, i) => (c.u.uAng.value[i] = 0.4 + i));
    if (n === 'shockwave' && !pusher) {
      const p = c.D.parts.find((q) => q.j === 9).c;
      pusher = { p: V(0, p[1] / 1000, p[2] / 1000), d: new THREE.Mesh(new THREE.CircleGeometry(0.168, 48), c.discs[0].material.clone()) };
      pusher.d.material.vertexShader =
        'varying vec2 vP;void main(){vP=position.xy/.168;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
      pusher.d.material.uniforms = { uB: { value: 0 }, uDay: U.uDay, uTime: U.uTime };
      pusher.d.position.copy(pusher.p);
      c.root.add(pusher.d);
    }
    // The camera path. The stops look at the open position of the part.
    c.root.updateMatrixWorld();
    const z = plan.size;
    keys = [
      [0, 30, 11, 4.5 * z, 0, 0.0, 0, 34],
      [0.9, 52, 20, 4.5 * z, 0, 0, 0, 34],
      [1.7, 66, 16, 4.6 * z, 0, 0, 0, 34],
      [OPEN + 0.85, 42, 14, (z > 1.3 ? 5.7 : 6.3) * z, 0, 0.12, 0, 36],
      [STOP - 0.35, 22, 12, (z > 1.3 ? 5.7 : 6.2) * z, 0, 0.12, 0, 36],
    ];
    plan.stops.forEach(([g, az, el, d, side], i) => {
      const w = c.where(c.part(g.split('+')[0], side ?? 0), 1),
        t = STOP + i * STEP + 0.12;
      keys.push([t, az, el, d, w.x, w.y, w.z, 34], [t + STEP * 0.5, az + 13, el + 2, d * 0.97, w.x, w.y, w.z, 34]);
    });
    plan.cams.forEach(([t, ...k]) => keys.push([SIG + t, ...k]));
    keys.push(
      [SPEC + 0.35, 180, 87, SPEC_D[n], 0, 0, 0, 34],
      [NEXT - 0.15, 180, 87, SPEC_D[n], 0, 0, 0, 34],
      [NEXT + 0.55, 210, 11, 5.0 * PLAN[nextName].size, 0, 0.02, 0, 34],
      [END, 210, 11, 5.0 * PLAN[nextName].size, 0, 0.02, 0, 34],
    );
  },
  frame(t, dt) {
    since += dt;
    const k0 = app.snap || calm || t > 0.6 ? 99 : since;
    if (k0 === 99) since = 99;
    const tm = calm ? 0 : app.time;
    const ex = ss(OPEN, OPEN + 0.8, t) * (1 - ss(SIG - 0.55, SIG - 0.05, t)),
      u = t - SIG,
      last = ss(NEXT - 0.05, NEXT + 0.15, t),
      D = DATA[name];
    const s = {
      pos: V(0, tm ? Math.sin(tm * 1.1) * 0.035 : 0, 0),
      yaw: 0,
      tilt: Math.sin(tm * 0.8) * 0.014 + clamp(app.vel * 0.05, -0.12, 0.12),
      roll: Math.sin(tm * 0.9) * 0.018,
      scale: 1,
      shade: 1,
      dark: 0,
      power: ss(2.6, 3.6, k0) * (1 - ss(OPEN - 0.3, OPEN, t)) + ss(SIG - 0.1, SIG + 0.3, t),
      push: 0,
      park: 0,
      still: 0,
      out: 0,
      floor: (D.min[1] / 1000) * SHOW[name] - 0.34 - ex * 0.55,
    };
    c.root.visible = last < 1 && k0 > 0.9;
    c.u.uEx.value = ex;
    c.power.fill(1);
    c.focus(null);
    c.u.uPose.value.forEach((m) => m.identity());
    // First the lines, then the solid parts. At the specifications the lines come back.
    const spec = ss(SPEC - 0.1, SPEC + 0.35, t);
    c.cut(ss(1.9, 3.1, k0) * (1 - spec));
    c.draw(ss(0.9, 2.0, k0));
    c.u.uInk.value = (k0 < 99 ? ss(0.9, 1.2, k0) : 1) * (1 - last) * mix(1, 0.16, spec * app.portrait);
    // The stops: one group stays solid.
    if (t > STOP - 0.3 && t < SIG - 0.4) {
      const i = clamp(Math.floor((t - STOP + 0.25) / STEP), 0, plan.stops.length - 1),
        f = t - STOP + 0.25 - i * STEP,
        k = Math.min(i ? 1 : ss(0, 0.25, f), i === plan.stops.length - 1 ? 1 - ss(STEP * 0.75, STEP, f) : 1),
        g = plan.stops[i][0].split('+'),
        p = i ? plan.stops[i - 1][0].split('+') : g,
        h = i ? ss(0, 0.28, f) : 1;
      c.G.groups.forEach((q, j) => {
        const on = Math.max(g.includes(q) ? h : 0, p.includes(q) ? 1 - h : 0);
        c.u.uSol.value[j] = Math.max(on, 1 - k);
      });
    }
    if (u > -0.6 && t < SPEC + 0.2) plan.act(u, c, s);
    else {
      survey.visible = fan.visible = beam.g.visible = wind.visible = false;
      twins?.forEach((w) => (w.root.visible = false));
      group?.forEach((g) => (g.visible = false));
    }
    if (spec > 0) {
      s.tilt *= 1 - spec;
      s.roll *= 1 - spec;
      s.power *= 1 - spec;
    }
    s.tilt *= 1 - s.still;
    s.roll *= 1 - s.still;
    c.root.position.copy(s.pos);
    c.root.rotation.set(s.tilt, s.yaw, s.roll);
    c.root.scale.setScalar(SHOW[name] * s.scale);
    c.spin(dt, s.power, s.park);
    spinCrowd(dt);
    if (D.hinges) steer(c, s.steer ?? [0, 0], k0 === 99 ? hump(0.05, 0.2, 0.5, 0.75, t) : ss(3.2, 3.6, k0));
    if (pusher) {
      pushA += dt * 30 * s.push;
      if (c === crafts.shockwave) c.pose(9, about(pusher.p, M().makeRotationZ(calm ? 0 : pushA)));
      pusher.d.visible = s.push > 0.02 && c.cutV > 0.98;
      pusher.d.material.uniforms.uB.value = s.push;
    }
    // Light and paper.
    const day = 1 - s.dark;
    U.uDay.value = day;
    U.uTime.value = app.time;
    U.uBg.value.copy(paper).lerp(night, s.dark);
    c.update(s.dark);
    ground('#' + new THREE.Color().copy(BONE).lerp(INK, s.dark).getHexString());
    lightOn(s.pos, c.R * SHOW[name] * (1.05 + ex * 0.6), day, true);
    if (s.dark > 0) key.intensity = mix(2.6, 4.2, s.dark);
    shade(name).draw(s.floor, s.shade * day * (1 - spec) * ss(1.6, 2.6, k0));
    // The dots: the last platform goes into the drawing, and the drawing goes into the next platform.
    const turn = M().makeRotationY(Math.PI),
      rest = M().compose(s.pos, c.root.quaternion, V(1, 1, 1));
    if (k0 < 2.3) {
      dots.visible = true;
      DU.uA.value = dotsRow(prev ?? nextName);
      DU.uB.value = dotsRow(name);
      DU.uK.value = skip ? 1 : clamp(k0 / 1.45);
      DU.uO.value = (skip ? 1 : ss(0, 0.35, k0)) * (1 - ss(1.6, 2.2, k0));
      DU.uR0.value.identity();
      DU.uR1.value.copy(rest);
    } else if (t > NEXT - 0.15) {
      dots.visible = true;
      DU.uA.value = dotsRow(name);
      DU.uB.value = dotsRow(nextName);
      DU.uK.value = clamp((t - NEXT) / 0.75);
      DU.uO.value = ss(NEXT - 0.12, NEXT + 0.05, t);
      DU.uR0.value.copy(rest);
      DU.uR1.value.copy(turn);
    } else dots.visible = false;
    DU.uDark.value = s.dark;
    // The camera.
    const [, az, el, d, x, y, z, fov] = curve(keys, t),
      pw = 1 + app.portrait * (0.62 + 0.5 * hump(SIG + 1.2, SIG + 1.5, SIG + 3.1, SIG + 3.4, t));
    at.set(x, y, z);
    tmp.copy(orbit(az, el, d * pw, [x, y, z]));
    const side = t < 0.8 ? 0 : 1,
      shift =
        mix(0, 0.16, ss(0.45, 1.0, t)) * (1 - hump(OPEN + 0.2, OPEN + 0.7, STOP - 0.45, STOP - 0.1, t)) * (1 - ss(NEXT - 0.1, NEXT + 0.4, t)) +
        spec * 0.075 * (1 - last);
    rig(tmp, at, fov, { shift: shift * side, lift: 0.1 + 0.05 * spec });
    cam.updateMatrixWorld();
    labels(c, plan.tags, ss(0.8, 1, ex) * (1 - ss(STOP - 0.5, STOP - 0.3, t)));
    const h = $('#vx-under').children,
      lift = -ss(0.25, 1.05, t) * 105;
    h[0].style.transform = `translateY(${lift}vh)`;
    h[0].style.opacity = t < 1.1 ? (k0 === 99 ? 1 : ss(0.1, 0.9, k0)) : 0;
    const nk = ss(NEXT + 0.1, NEXT + 0.6, t);
    h[1].style.opacity = nk;
    h[1].style.transform = `translateY(${(1 - nk) * 24}vh)`;
    app.light = day > 0.5;
    $('#vx-fade').style.opacity =
      ss(0.95, 1.15, t) * (1 - ex * ss(OPEN, OPEN + 0.5, t) * (1 - ss(STOP - 0.35, STOP - 0.1, t))) * (1 - ss(SPEC - 0.2, SPEC, t));
  },
  exit() {
    c.root.visible = dots.visible = survey.visible = fan.visible = beam.g.visible = wind.visible = false;
    twins?.forEach((w) => (w.root.visible = false));
    group?.forEach((g) => (g.visible = false));
    hideShades();
    $('#vx-under').replaceChildren();
    $('#vx-fade').style.opacity = 0;
    labels(null);
    c.still();
    c.root.visible = false;
  },
  fit,
};
/** Each name fills the width. */
function fit() {
  for (const e of $('#vx-under').children) {
    e.style.fontSize = '100px';
    const w = e.getBoundingClientRect().width / 100;
    e.style.fontSize = Math.min((app.W * 0.95) / w, app.H * 0.62) + 'px';
  }
}
