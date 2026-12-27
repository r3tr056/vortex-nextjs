// Things that stand on the valley: routes, camera cones, radio links, houses, people, vehicles, a ground station.
import * as THREE from 'three';
import { $, U, app, clamp, flat, glow, mix, lite, project, scene } from './core.js';
import { height, riverX } from './world.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LIME = flat('#b8e043');
const material = (o) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    ...o,
    uniforms: { uA: { value: 0 }, uT: { value: 1 }, uC: { value: new THREE.Color(0.04, 0.04, 0.04) }, ...o.uniforms },
  });
const add = (m) => {
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
};

/** A flat band along a path. fn(0 to 1) gives the points. uT = the part that is flown; the other part is a broken line. */
export function route(fn, n, w = 0.1, lime = false) {
  const p = [],
    a = [],
    ix = [],
    q = Array.from({ length: n }, (_, i) => fn(i / (n - 1)));
  let len = 0;
  q.forEach((v, i) => {
    const t = q[Math.min(n - 1, i + 1)]
      .clone()
      .sub(q[Math.max(0, i - 1)])
      .setY(0)
      .normalize();
    if (i) len += v.distanceTo(q[i - 1]);
    for (const s of [-1, 1]) {
      p.push(v.x - t.z * s * w, v.y, v.z + t.x * s * w);
      a.push(i / (n - 1), len);
    }
    if (i < n - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(a, 2));
  g.setIndex(ix);
  const m = add(
    new THREE.Mesh(
      g,
      material({
        vertexShader: 'attribute vec2 aT;varying vec2 vT;void main(){vT=aT;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform float uA,uT;uniform vec3 uC;varying vec2 vT;void main(){gl_FragColor=vec4(uC,uA*mix(step(.45,fract(vT.y*.8))*.5,1.,step(vT.x,uT)));}',
      }),
    ),
  );
  if (lime) m.material.uniforms.uC.value = LIME;
  return m;
}

/** A cone of light for a camera view. */
export function cone() {
  return add(
    new THREE.Mesh(
      new THREE.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0),
      material({
        uniforms: { uDay: U.uDay },
        vertexShader:
          'varying float y;varying vec3 n,v;void main(){y=-position.y;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
        fragmentShader:
          'uniform float uA,uDay;varying float y;varying vec3 n,v;void main(){float e=pow(1.-abs(dot(normalize(n),normalize(v))),1.5);gl_FragColor=vec4(mix(vec3(.722,.878,.263),vec3(.45,.62,.08),uDay),uA*(.10+.45*e)*(.35+.65*y)*mix(.7,1.,uDay));}',
      }),
    ),
  );
}
export function aim(m, from, to, r) {
  m.position.copy(from);
  const d = to.clone().sub(from),
    l = d.length();
  m.scale.set(r, l, r);
  m.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize());
}

/** Radio links: curved lines of constant width on the screen, with light that moves along them. */
export class Links {
  constructor(n, seg = lite ? 20 : 36) {
    const t = [],
      ix = [];
    for (let k = 0; k < n; k++)
      for (let i = 0; i <= seg; i++) {
        for (const s of [-1, 1]) t.push(i / seg, s, k);
        const o = (k * (seg + 1) + i) * 2;
        if (i < seg) ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
    g.setIndex(ix);
    this.a = Array.from({ length: n }, () => V(0, 0, 0));
    this.b = Array.from({ length: n }, () => V(0, 0, 0));
    this.k = new Array(n).fill(0); // strength of each link
    this.sag = new Array(n).fill(0.12);
    this.mesh = add(
      new THREE.Mesh(
        g,
        material({
          blending: THREE.AdditiveBlending,
          uniforms: {
            uP: { value: this.a },
            uQ: { value: this.b },
            uK: { value: this.k },
            uS: { value: this.sag },
            uTime: U.uTime,
            uRes: { value: new THREE.Vector2(1, 1) },
          },
          vertexShader: /* glsl */ `uniform vec3 uP[${n}],uQ[${n}];uniform float uK[${n}],uS[${n}];uniform vec2 uRes;varying vec3 vL;varying float vLen;
          vec4 at(float t,int k){vec3 p=mix(uP[k],uQ[k],t);p.y+=4.*t*(1.-t)*uS[k]*distance(uP[k],uQ[k]);return projectionMatrix*viewMatrix*vec4(p,1.);}
          void main(){int k=int(position.z+.5);float t=position.x;vec4 c=at(t,k),d=at(t+(t>.5?-.01:.01),k);vec2 s=(d.xy/d.w-c.xy/c.w)*uRes*(t>.5?-1.:1.);vec2 n=normalize(vec2(-s.y,s.x)+1e-6);
          c.xy+=n*position.y*3./uRes*c.w;vL=vec3(t,position.y,uK[k]);vLen=distance(uP[k],uQ[k]);gl_Position=c;}`,
          fragmentShader: /* glsl */ `uniform float uTime;varying vec3 vL;varying float vLen;void main(){float e=smoothstep(1.,.3,abs(vL.y));float p=fract(vL.x*vLen*.05-uTime*.55),q=fract(-vL.x*vLen*.035-uTime*.4+.4);
          float m=pow(p,14.)+pow(q,18.)*.8;float drawn=step(vL.x,vL.z*1.001);gl_FragColor=vec4(mix(vec3(.45,.56,.25),vec3(.80,.95,.40),m),e*drawn*(.5+1.4*m)*smoothstep(0.,.1,vL.z));}`,
        }),
      ),
    );
  }
  frame() {
    this.mesh.visible = this.k.some((k) => k > 0.001);
    this.mesh.material.uniforms.uRes.value.set(app.W, app.H);
  }
}

/** Small houses. spots: [x, z, turn, size]. */
export function houses(spots) {
  const v = [
      [-0.5, 0, -0.7],
      [0.5, 0, -0.7],
      [0.5, 0, 0.7],
      [-0.5, 0, 0.7],
      [-0.5, 0.6, -0.7],
      [0.5, 0.6, -0.7],
      [0.5, 0.6, 0.7],
      [-0.5, 0.6, 0.7],
      [0, 1, -0.7],
      [0, 1, 0.7],
    ],
    // prettier-ignore
    f = [0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0, 4, 8, 5, 6, 9, 7, 5, 8, 9, 5, 9, 6, 7, 9, 8, 7, 8, 4];
  const roof = new THREE.BufferGeometry();
  roof.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      f.flatMap((i) => v[i]),
      3,
    ),
  );
  roof.computeVertexNormals();
  const m = add(new THREE.InstancedMesh(roof, new THREE.MeshStandardMaterial({ color: '#9aa19d', roughness: 0.85 }), spots.length)),
    q = new THREE.Object3D();
  spots.forEach(([x, z, a, k], i) => {
    q.position.set(x, height(x, z) - 0.15, z);
    q.rotation.y = a;
    q.scale.setScalar(k * 0.95);
    q.updateMatrix();
    m.setMatrixAt(i, q.matrix);
  });
  return m;
}
export const around = (c, n, r0, r1) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * 2.4 + 0.4,
      r = mix(r0, r1, (i * 0.618) % 1);
    return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, a, 0.7 + ((i * 0.37) % 1) * 0.7];
  });

/** Joins simple shapes into one shape. */
function joined(...list) {
  const pos = [],
    nor = [];
  for (const g of list) {
    const q = g.toNonIndexed();
    pos.push(...q.attributes.position.array);
    nor.push(...q.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
const personGeo = joined(
  new THREE.SphereGeometry(0.095, 12, 10).translate(0, 0.98, 0),
  new THREE.CapsuleGeometry(0.135, 0.24, 4, 12).scale(1.15, 1, 0.8).translate(0, 0.66, 0),
  new THREE.CylinderGeometry(0.062, 0.05, 0.46, 8).translate(-0.075, 0.23, 0),
  new THREE.CylinderGeometry(0.062, 0.05, 0.46, 8).translate(0.075, 0.23, 0),
);
const personMat = new THREE.MeshStandardMaterial({ color: '#ff6a2b', emissive: '#ff5a18', emissiveIntensity: 0.55, roughness: 0.8 });
export const person = () => add(new THREE.Mesh(personGeo, personMat));
/** A plain relief vehicle: a body and a cabin. */
export function vehicle() {
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({ color: '#d9dcd3', roughness: 0.6 }),
    d = new THREE.MeshStandardMaterial({ color: '#2b3231', roughness: 0.4 });
  const box = (w, h, l, y, z, k) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), k);
    b.position.set(0, y, z);
    g.add(b);
  };
  box(0.62, 0.42, 0.95, 0.42, 0.2, m);
  box(0.6, 0.34, 0.42, 0.36, -0.5, m);
  box(0.56, 0.2, 0.3, 0.55, -0.46, d);
  box(0.66, 0.12, 1.3, 0.14, -0.04, d);
  return add(g);
}
/** The ground station: a tripod, a turning head and two antennas. */
export function station(p) {
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({ color: '#aeb5ac', roughness: 0.5, metalness: 0.35 }),
    d = new THREE.MeshStandardMaterial({ color: '#2a302f', roughness: 0.55 });
  const rod = (a, b, r, to = g, k = m) => {
    const v = b.clone().sub(a),
      c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v.length(), 12), k);
    c.position.copy(a).addScaledVector(v, 0.5);
    c.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
    to.add(c);
  };
  const box = (w, h, l, x, y, z, to, k) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), k);
    b.position.set(x, y, z);
    to.add(b);
  };
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4,
      foot = V(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85);
    rod(foot, V(0, 1.75, 0), 0.032);
    rod(foot.clone().multiplyScalar(0.55).setY(0.79), V(0, 0.72, 0), 0.016);
  }
  rod(V(0, 0.65, 0), V(0, 2.45, 0), 0.045, g, d);
  box(0.42, 0.3, 0.26, 0, 1.2, 0.16, g, d);
  const head = new THREE.Group();
  rod(V(0, -0.2, 0), V(0, 0.12, 0), 0.09, head, d);
  rod(V(-0.42, 0.05, 0), V(0.42, 0.05, 0), 0.03, head, d);
  box(0.34, 0.62, 0.07, -0.34, 0.1, 0.06, head, m);
  rod(V(0.34, 0.05, -0.15), V(0.34, 0.05, 1.05), 0.018, head, m); // The long antenna, with its cross bars.
  for (let i = 0; i < 7; i++) rod(V(0.34, -0.19 + i * 0.012, -0.05 + i * 0.16), V(0.34, 0.29 - i * 0.012, -0.05 + i * 0.16), 0.01, head, m);
  head.position.y = 2.55;
  g.add(head);
  g.position.copy(p);
  return Object.assign(add(g), { head, top: p.clone().add(V(0, 2.7, 0)) });
}
export const lamp = (size = 1) => {
  const s = add(
    new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow, color: '#b8e043', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    ),
  );
  s.scale.setScalar(size);
  return s;
};

// ---------- flags: names on the picture ----------
let placed = [];
export const clearFlags = () => (placed = []);
export const flag = (text, cls = 'flag') => {
  const b = document.createElement('b');
  b.className = cls;
  b.textContent = text;
  $('#vx-tags').append(b);
  return b;
};
/** Puts a flag above a point. Flags stay in the picture, and they do not cover each other. */
/** The width of a label. The browser measures it again only when the number of letters changes. */
export function widthOf(el) {
  const n = el.textContent.length;
  if (el.vxN !== n || !el.vxW) {
    el.vxN = n;
    el.vxW = el.offsetWidth;
  }
  return el.vxW;
}
export function pin(el, v, a, dy = -34) {
  let [x, y, z] = project(v);
  const seen = z < 1 && x > -40 && x < app.W + 40;
  if (a > 0.02 && seen) {
    const w = widthOf(el) / 2;
    x = clamp(x, w + 10, app.W - w - 10);
    for (const q of placed) if (Math.abs(q[0] - x) < q[2] + w + 6 && Math.abs(q[1] - y - dy) < 36) y = q[1] - dy - 38;
    y = Math.max(y, 104 - dy); // Not behind the menu.
    placed.push([x, y + dy, w]);
  }
  el.style.opacity = seen ? a : 0;
  el.style.transform = `translate(${x.toFixed(1)}px,${(y + dy).toFixed(1)}px) translate(-50%,-100%)`;
}
export const face = (o, p, q) => {
  o.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
};
/** The lowest height that the camera can have above the valley. */
export const overLand =
  (gap = 1.2) =>
  (a, b) =>
    Math.abs(a) < 80 && Math.abs(b) < 80 ? height(a, b) + gap : -99;

// ---------- places and flights in the valley ----------
export const rect = { x: -31, z: 14, w: 26, d: 24 };
let P = null;
/** The places need the heights, so they are made after the valley is loaded. */
export function places() {
  if (P) return P;
  let top = 0;
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) top = Math.max(top, height(rect.x + (rect.w * i) / 20, rect.z + (rect.d * j) / 20));
  top += 3.5;
  const watch = V(7, 0, -9);
  watch.y = height(watch.x, watch.z);
  let best = null; // A level place for the village that needs supplies.
  for (let x = 20; x < 62; x += 1.5)
    for (let z = 14; z < 62; z += 1.5) {
      const h = height(x, z);
      let r = h < 1.5 ? 3 : 0;
      for (let a = 0; a < 8; a++) r += Math.abs(height(x + Math.cos(a * 0.785) * 4, z + Math.sin(a * 0.785) * 4) - h);
      if (!best || r < best.r) best = { r, x, z, h };
    }
  const site = V(best.x, best.h, best.z),
    depot = V(-52, height(-52, 62), 62);
  const surveyAt = (t, half = 0) => {
    const k = clamp(t, 0, 0.9999) * 4,
      l = Math.floor(k),
      a = k - l;
    return V(rect.x + rect.w * (l % 2 ? 1 - a : a), top, rect.z + (rect.d * (l + half * 4 + 0.5)) / 8);
  };
  const watchAt = (t) => {
    const x = watch.x + Math.cos(t) * 11,
      z = watch.z + Math.sin(t) * 11;
    return V(x, Math.max(watch.y + 13, height(x, z) + 4), z);
  };
  const searchAt = (t, side = 0) => {
    const z = mix(-22, -72, t),
      x = riverX(z) + Math.sin(t * 24) * 2.6 + side * 6;
    return V(x, Math.max(height(x, z), height(riverX(z), z)) + 7.5, z);
  };
  const patrolAt = (a) => V(Math.cos(a) * 58, 41 + Math.sin(a * 2) * 2, Math.sin(a) * 52);
  const up = (t, a, b) => {
    const k = clamp((t - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  const supplyAt = (t) => {
    const p = depot.clone().lerp(site, up(t, 0.08, 0.86));
    p.x -= Math.sin(clamp((t - 0.08) / 0.78) * Math.PI) * 6;
    p.y = mix(mix(depot.y, site.y, t), Math.max(depot.y, site.y) + 21, up(t, 0, 0.2) * (1 - up(t, 0.8, 1))) + 1.75;
    return p;
  };
  return (P = { top, watch, site, depot, surveyAt, watchAt, searchAt, patrolAt, supplyAt });
}
