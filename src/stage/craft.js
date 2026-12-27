// One platform: solid skin, ink lines, open and closed positions, moving parts, rotors and a soft shadow.
import * as THREE from 'three';
import { LIME, BONE, U, app, breathe, calm, clamp, color, flat, glow, lite, mix, pack, renderer, scene } from './core.js';

export const NAMES = ['ranger', 'sentinel', 'stryker', 'shockwave', 'atlas'];
/** Small data of all platforms (light copies, dots) and the full data of the platforms that a page needs. */
export const DATA = {};
const loading = {};
export const needCrowd = () =>
  (loading.crowd ??= pack('crowd').then((c) => {
    for (const n of NAMES) DATA[n] = { ...c[n], ...Object.fromEntries(['lP', 'lN', 'lA', 'lI', 'F'].map((k) => [k, c[`${n}_${k}`]])) };
  }));
export const need = async (...names) => {
  await Promise.all([
    needCrowd(),
    ...names.map(
      (n) =>
        (loading[n] ??= pack(lite ? n + '-s' : n).then(async (d) => {
          await needCrowd();
          Object.assign(DATA[n], d);
        })),
    ),
  ]);
  // One platform after the other, so that the page can scroll between two parts of the work.
  for (const n of names) {
    await breathe();
    geometry(n);
  }
};
/** The size on the screen: one CAD metre in scene units. */
export const SHOW = { ranger: 2.45, sentinel: 2.15, stryker: 5.6, shockwave: 1.62, atlas: 1.5 };

const PALETTE = [
  ['#4b5154', 0.5, 0.1],
  ['#17191a', 0.56, 0.05],
  ['#101213', 0.34, 0.25],
  ['#6d7274', 0.3, 0.85],
  ['#202324', 0.36, 0.35],
  ['#3f5a16', 0.5, 0.15],
  ['#ccd0c9', 0.4, 0],
  ['#a5cf2f', 0.5, 0],
  ['#1f6fa8', 0.42, 0.1],
  ['#b9bfbb', 0.46, 0],
  ['#121314', 0.5, 0], // 10 to 12: full black. The light shows the shapes.
  ['#131415', 0.3, 0.7],
  ['#0c0d0e', 0.16, 0.1],
];
const LIMBS = {
  // Parts that move together in a pose. 1 to 6: arms.
  ranger: () => 0, // The CAD package gives the arm of each part.
  sentinel: (p) => (p.g === 'gimbal' ? 7 : 0),
  stryker: (p) => (p.g === 'battery' ? 8 : 0),
  shockwave: () => 0,
  atlas: (p) =>
    p.g === 'cargo'
      ? 8
      : ['arm', 'mount', 'motor', 'prop'].includes(p.g)
        ? 1 + (Math.round((Math.atan2(-p.c[0], -p.c[2]) / Math.PI) * 3 + 6) % 6)
        : 0,
};
const DEFORM = /* glsl */ `
attribute vec4 aOff,aSpin;attribute vec3 aMat,aCol;
uniform float uEx,uAng[8],uSol[20];uniform vec2 uLean;uniform mat4 uPose[10];varying vec3 vRest,vMat3,vCol3;varying float vSol;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 deform(vec3 p,inout vec3 n){vRest=p;vMat3=aMat;vCol3=aCol;vSol=uSol[int(aMat.z+.5)];
  if(aSpin.z>.5){mat2 r=rot(uAng[int(aSpin.z+.5)-1]);
    // The motor shafts of some platforms lean to the centre: turn about the leaned shaft.
    vec2 l=-sign(aSpin.xy)*uLean.x;vec3 o=vec3(aSpin.x,uLean.y,aSpin.y),q=p-o;q.xz-=l*q.y;q.y+=dot(l,q.xz);q.xz=r*q.xz;q.y-=dot(l,q.xz);q.xz+=l*q.y;p=q+o;n.xz=r*n.xz;}
  float t=clamp((uEx-aOff.w)/.7,0.,1.);p+=aOff.xyz*t*t*(3.-2.*t);
  if(aSpin.w>.5){mat4 m=uPose[int(aSpin.w+.5)];p=(m*vec4(p,1.)).xyz;n=mat3(m)*n;}return p;}`;
// A point is solid when the cut passed it and when its group is solid.
const SOLID = /* glsl */ `uniform float uCut;uniform vec2 uY;varying vec3 vRest,vMat3,vCol3;varying float vSol;
float solid(){float a=uCut-vRest.z,b=vSol*1.12-.06-(vRest.y-uY.x)/uY.y;return min(a,b*uY.y);}`;
// Carbon parts show a fine weave when the camera is near.
const CARBON = /* glsl */ `if(abs(vMat3.x-.34)<.004&&abs(vMat3.y-.25)<.004){vec2 w=vec2(vRest.x+vRest.z+vRest.y*.6,vRest.x-vRest.z+vRest.y*.8)*210.;float f=smoothstep(.55,.12,max(fwidth(w.x),fwidth(w.y)));
  float t=step(2.,mod(floor(w.x)+floor(w.y),4.));diffuseColor.rgb*=mix(1.,.62+.95*t,f);}`;
const inject = (uniforms) => (sh) => {
  Object.assign(sh.uniforms, uniforms);
  sh.vertexShader =
    DEFORM +
    '\n' +
    sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ndeform(position,objectNormal);')
      .replace(
        '#include <begin_vertex>',
        sh.vertexShader.includes('#include <beginnormal_vertex>')
          ? 'vec3 transformed;{vec3 n0=vec3(0.);transformed=deform(position,n0);}'
          : 'vec3 n0=vec3(0.);vec3 transformed=deform(position,n0);',
      );
  sh.fragmentShader =
    SOLID +
    '\n' +
    sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', 'float sK=solid();if(sK<0.)discard;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb=vCol3;' + CARBON)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat3.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat3.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.48,.75,.06)*smoothstep(.02,.0,sK)*2.2;');
};
const INK_LINE = flat('#0b0d0c'),
  BONE_LINE = flat('#cfd4ca');
const geos = {};
/** The shapes of a platform. The light copy is always there; the full shape comes when its data is loaded. */
function geometry(name) {
  const D = DATA[name],
    old = geos[name];
  if (old && (old.hi || !D.parts)) return old;
  const groups = [...new Set((D.parts ?? D.loParts).map((p) => p.g))],
    cols = PALETTE.map(([c]) => color(c).toArray()),
    hubs = D.hubs.map(([x, z, d]) => ({ x: x / 1000, z: z / 1000, d, r: 0, y: -9 }));
  const build = (parts, pos, ids, nor, idx) => {
    const n = ids.length,
      p = new Float32Array(n * 3),
      off = new Float32Array(n * 4),
      sp = new Float32Array(n * 4),
      mt = new Float32Array(n * 3),
      cl = new Float32Array(n * 3);
    const info = parts.map((q) => ({
      off: q.off.map((v) => v / 1000),
      hub: q.s ? 1 + D.hubs.findIndex((h) => Math.hypot(h[0] - q.s[0], h[1] - q.s[1]) < 3) : 0,
      limb: q.j ?? LIMBS[name](q),
      g: Math.max(0, groups.indexOf(q.g)),
      q,
    }));
    for (let i = 0; i < n; i++) {
      const f = info[ids[i]],
        h = f.hub ? hubs[f.hub - 1] : null;
      // This runs for each point: no new arrays here.
      const a = i * 3,
        b = i * 4,
        m = f.q.m,
        x = (p[a] = pos[a] / 25000),
        y = (p[a + 1] = pos[a + 1] / 25000),
        z = (p[a + 2] = pos[a + 2] / 25000);
      off[b] = f.off[0];
      off[b + 1] = f.off[1];
      off[b + 2] = f.off[2];
      off[b + 3] = f.q.d;
      sp[b + 2] = f.hub;
      sp[b + 3] = f.limb;
      mt[a] = PALETTE[m][1];
      mt[a + 1] = PALETTE[m][2];
      mt[a + 2] = f.g;
      cl[a] = cols[m][0];
      cl[a + 1] = cols[m][1];
      cl[a + 2] = cols[m][2];
      if (h) {
        sp[b] = h.x;
        sp[b + 1] = h.z;
        const r = Math.sqrt((x - h.x) ** 2 + (z - h.z) ** 2);
        if (r > h.r) h.r = r;
        if (y > h.y) h.y = y;
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [k, a, z] of [
      ['position', p, 3],
      ['aOff', off, 4],
      ['aSpin', sp, 4],
      ['aMat', mt, 3],
      ['aCol', cl, 3],
    ])
      g.setAttribute(k, new THREE.BufferAttribute(a, z));
    const f = new Float32Array(n * 3);
    if (nor) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = nor[i * 4 + k] / 127;
    g.setAttribute('normal', new THREE.BufferAttribute(f, 3));
    if (idx) g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  };
  const full = D.parts ? { hi: build(D.parts, D.P, D.A, D.N, D.I), lines: build(D.parts, D.L, D.LA) } : {};
  if (D.parts) {
    D.box = D.parts.map(() => [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]);
    for (let i = 0; i < D.A.length; i++) {
      const b = D.box[D.A[i]];
      for (let k = 0; k < 3; k++) {
        const v = D.P[i * 3 + k] / 25;
        if (v < b[k]) b[k] = v;
        if (v > b[k + 3]) b[k + 3] = v;
      }
    }
    D.P = D.N = D.I = D.L = null; // The graphics memory has them now.
  }
  return (geos[name] = Object.assign(old ?? {}, full, { groups, hubs, lo: old?.lo ?? build(D.loParts, D.lP, D.lA, D.lN, D.lI) }));
}
const DISC = {
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  vertexShader: `varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float uB,uDay,uTime;varying vec2 vP;void main(){float r=length(vP);if(r>1.)discard;float a=atan(vP.y,vP.x);float s=.55+.45*cos(a*2.+uTime*9.);float k=(smoothstep(.1,.35,r)*.5+smoothstep(.93,.985,r)*.5)*s;gl_FragColor=vec4(mix(vec3(.62,.68,.64),vec3(.08),uDay),k*mix(.17,.24,uDay)*uB);}`,
};
const discGeo = new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2);
const discFor = (B) => new THREE.Mesh(discGeo, new THREE.ShaderMaterial({ ...DISC, uniforms: { uB: B, uDay: U.uDay, uTime: U.uTime } }));
const uniforms = (D) => ({
  uEx: { value: 0 },
  uLean: { value: new THREE.Vector2(...(D.lean ?? [0, 0])) },
  uAng: { value: new Array(8).fill(0) },
  uSol: { value: new Array(20).fill(1) },
  uPose: { value: Array.from({ length: 10 }, () => new THREE.Matrix4()) },
  uCut: { value: 9 },
  uY: { value: new THREE.Vector2(D.min[1] / 1000, (D.max[1] - D.min[1]) / 1000) },
  uInk: { value: 1 },
  uDraw: { value: 9 },
  uBg: U.uBg,
  uLineC: { value: flat('#0b0d0c') },
});

/** The same shapes with other open positions: offsets(part) returns [x, y, z, delay] in metres. */
function relaid(name, offsets) {
  const G = geometry(name),
    D = DATA[name],
    list = D.parts.map((p, i) => offsets(p, i, D.box)),
    move = (g, ids, from) => {
      const c = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(g.attributes)) if (k !== 'aOff') c.setAttribute(k, a);
      if (g.index) c.setIndex(g.index);
      const o = new Float32Array(ids.length * 4);
      for (let i = 0; i < ids.length; i++) o.set(from[ids[i]], i * 4);
      return c.setAttribute('aOff', new THREE.BufferAttribute(o, 4));
    };
  // The light copy has fewer parts: find the same part by its group and its centre.
  const same = D.loParts.map((q) => {
    let best = 0,
      least = 1e9;
    D.parts.forEach((p, i) => {
      const d = p.g === q.g ? Math.hypot(...p.c.map((v, k) => v - q.c[k])) : 1e8;
      if (d < least) [least, best] = [d, i];
    });
    return best;
  });
  const lowList = same.map((i) => list[i]);
  return { ...G, hi: move(G.hi, D.A, list), lines: move(G.lines, D.LA, list), lo: move(G.lo, D.lA, lowList) };
}
export class Craft {
  constructor(name, offsets) {
    this.name = name;
    const D = (this.D = DATA[name]),
      G = (this.G = offsets ? relaid(name, offsets) : geometry(name)),
      u = (this.u = uniforms(D));
    this.root = new THREE.Group();
    this.root.scale.setScalar(SHOW[name]);
    scene.add(this.root);
    this.zr = [D.min[2] / 1000 - 0.03, D.max[2] / 1000 + 0.03];
    this.R = Math.hypot(Math.max(-D.min[0], D.max[0]), Math.max(-D.min[2], D.max[2])) / 1000;
    this.cutV = 1;
    this.angle = 0;
    this.power = new Array(8).fill(1);
    const skin = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
    skin.onBeforeCompile = inject(u);
    skin.customProgramCacheKey = () => 'craft';
    const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    depth.onBeforeCompile = inject(u);
    depth.customProgramCacheKey = () => 'craftDepth';
    this.body = new THREE.Mesh(G.hi, skin);
    this.body.castShadow = this.body.receiveShadow = true;
    this.body.customDepthMaterial = depth;
    const sm = (vs, fs, o, keep = '.45') =>
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: DEFORM + `void main(){vec3 n=normal;vec4 v=modelViewMatrix*vec4(deform(position,n),1.);${vs}gl_Position=projectionMatrix*v;}`,
        fragmentShader: `uniform float uInk,uDraw;uniform vec3 uBg,uLineC;${SOLID}void main(){float r=length(vRest);if(r>uDraw||(solid()>=0.&&vCol3.r<${keep}))discard;${fs}}`,
        ...o,
      });
    this.cover = new THREE.Mesh(
      G.hi,
      sm('', 'gl_FragColor=vec4(uBg,1.);', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 }, '9.'),
    );
    this.ink = new THREE.LineSegments(
      G.lines,
      sm('', 'float tip=smoothstep(.05,.0,uDraw-r);gl_FragColor=vec4(mix(uLineC,vec3(.35,.55,.02),tip),uInk*(.82+.18*tip));', {
        transparent: true,
        depthWrite: false,
      }),
    );
    this.outline = new THREE.Mesh(
      G.hi,
      sm('v.xyz+=normalize(normalMatrix*n)*(-v.z)*.0011;', 'gl_FragColor=vec4(uLineC,uInk);', { side: THREE.BackSide, transparent: true }),
    );
    for (const m of [this.body, this.cover, this.ink, this.outline]) {
      m.frustumCulled = false;
      this.root.add(m);
    }
    this.discs = G.hubs.map((h) => {
      const B = { value: 1 },
        m = discFor(B);
      m.B = B;
      m.position.set(h.x, h.y, h.z);
      if (D.lean) m.rotation.set(-Math.sign(h.z) * D.lean[0], 0, Math.sign(h.x) * D.lean[0]);
      m.scale.setScalar(h.r);
      this.root.add(m);
      return m;
    });
    this.lamps = G.hubs.map((h, i) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: glow, color: i % 2 ? BONE : LIME, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
      );
      s.position.set(h.x * 1.02, h.y - 0.06, h.z * 1.02);
      s.scale.setScalar(0.3 / SHOW[name]);
      this.root.add(s);
      return s;
    });
    this.white = D.parts.some((p) => p.m === 6 || p.m === 9);
    this.root.visible = false;
  }
  /** v: 0 lines only, 1 all solid. */
  cut(v) {
    this.cutV = v;
    this.u.uCut.value = v >= 1 ? 9 : v <= 0 ? -9 : mix(...this.zr, v);
  }
  draw(v) {
    this.u.uDraw.value = v >= 1 ? 9 : v * (this.R + 0.05);
  }
  /** Solid groups. Without a list, all groups are solid. rest = value for the other groups. */
  focus(list, k = 1, rest = 0) {
    this.G.groups.forEach((g, i) => {
      this.u.uSol.value[i] = !list || list.includes(g) ? 1 : mix(1, rest, k);
    });
  }
  pose(i, m) {
    this.u.uPose.value[i].copy(m);
  }
  still() {
    this.u.uPose.value.forEach((m) => m.identity());
    this.power.fill(1);
    this.focus(null);
    this.cut(1);
    this.draw(1);
    this.u.uEx.value = 0;
    this.u.uInk.value = 1;
    this.root.rotation.set(0, 0, 0);
    this.root.position.set(0, 0, 0);
    this.root.scale.setScalar(SHOW[this.name]);
    this.root.visible = true;
  }
  /** Rotors: power 0 to 1 for all, and this.power for each rotor. park = 1 puts the blades at the park angle of the CAD package. */
  spin(dt, power, park = 0) {
    this.G.hubs.forEach((h, i) => {
      const p = power * this.power[i];
      if (!calm) this.u.uAng.value[i] += dt * p * 26 * h.d;
      else this.u.uAng.value[i] = 0.6;
      if (park > 0) this.u.uAng.value[i] = mix(this.u.uAng.value[i], Math.round(this.u.uAng.value[i] / Math.PI) * Math.PI, park);
      this.discs[i].B.value = p;
      this.discs[i].visible = p > 0.02 && this.cutV > 0.98 && this.u.uEx.value < 0.02;
    });
  }
  update(night) {
    this.u.uLineC.value.copy(INK_LINE).lerp(BONE_LINE, night);
    const sol = this.u.uSol.value.slice(0, this.G.groups.length),
      ghost = this.cutV < 1 || sol.some((v) => v < 0.999),
      any = this.cutV > 0 && sol.some((v) => v > 0.001);
    const seen = this.u.uInk.value > 0.01 && this.u.uDraw.value > 0.01;
    this.body.visible = any;
    this.cover.visible = ghost && seen;
    this.ink.visible = this.outline.visible = seen && (ghost || (this.white && night < 0.5));
    this.lamps.forEach((l, i) => {
      l.material.opacity = night * (0.75 + (calm ? 0 : 0.25 * Math.sin(U.uTime.value * 5 + i))) * this.power[i];
      l.visible = l.material.opacity > 0.02;
    });
    this.root.updateMatrixWorld();
  }
  part(g, side = 0) {
    const l = this.D.parts.filter((p) => p.g === g);
    return l.find((p) => p.c[0] * side > 5) ?? l[0];
  }
  /** The world position of a part, with the open position in it. */
  where(p, ex = this.u.uEx.value) {
    const f = clamp((ex - p.d) / 0.7),
      k = f * f * (3 - 2 * f);
    return new THREE.Vector3(...p.c.map((c, i) => (c + p.off[i] * k) / 1000)).applyMatrix4(this.root.matrixWorld);
  }
}
/** Small, light copies for groups. All copies of one platform share the rotor angle. */
const crowd = {};
export function light(name, size = 1, lamps = 0) {
  const G = geometry(name),
    c = (crowd[name] ??= (() => {
      const u = uniforms(DATA[name]),
        m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
      m.onBeforeCompile = inject(u);
      m.customProgramCacheKey = () => 'craft';
      return { u, m, B: { value: 1 } };
    })());
  const g = new THREE.Group(),
    b = new THREE.Mesh(G.lo, c.m);
  b.frustumCulled = false;
  g.add(b);
  c.disc ??= discFor(c.B).material;
  G.hubs.forEach((h) => {
    const d = new THREE.Mesh(discGeo, c.disc);
    d.position.set(h.x, h.y, h.z);
    d.scale.setScalar(h.r);
    g.add(d);
  });
  if (lamps)
    g.lamps = G.hubs.map((h, i) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: glow, color: i % 2 ? BONE : LIME, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
      );
      s.position.set(h.x * 1.02, h.y - 0.06, h.z * 1.02);
      s.scale.setScalar(lamps / (SHOW[name] * size));
      g.add(s);
      return s;
    });
  g.scale.setScalar(SHOW[name] * size);
  g.base = SHOW[name] * size;
  g.visible = false;
  scene.add(g);
  return g;
}
export const spinCrowd = (dt) => {
  for (const [n, c] of Object.entries(crowd))
    geos[n].hubs.forEach((h, i) => {
      c.u.uAng.value[i] = calm ? 0.6 : c.u.uAng.value[i] + dt * 27 * h.d;
    });
};

// The light of the platforms.
export const key = new THREE.DirectionalLight('#fff4e2', 3);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.bias = -0.0006;
key.shadow.normalBias = 0.004;
key.shadow.needsUpdate = true;
scene.add(key, key.target);
export const rim = new THREE.DirectionalLight('#9fd4ff', 2);
scene.add(rim, rim.target);
const lv = new THREE.Vector3();
let tick = 0;
// The shadow stays on: a change of castShadow compiles all materials again.
export function lightOn(pos, r, day, shadow) {
  key.position.copy(pos).add(lv.set(2.2, 3.4, -1.4).multiplyScalar(r * 0.55));
  key.target.position.copy(pos);
  key.intensity = mix(0.7, 2.6, day);
  key.shadow.intensity = shadow ? 1 : 0;
  // A slow computer draws the shadow in every second picture.
  tick++;
  key.shadow.autoUpdate = shadow && app.detail > 0.5;
  if (shadow && app.detail <= 0.5 && tick % 2) key.shadow.needsUpdate = true;
  const c = key.shadow.camera;
  if (Math.abs(c.right - r) > 0.02) {
    Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: r * 5 });
    c.updateProjectionMatrix();
  }
  rim.position.copy(pos).add(lv.set(-3, 1.6, -4));
  rim.target.position.copy(pos);
  rim.intensity = mix(8, 0.7, day);
  scene.environmentIntensity = mix(0.34, 0.62, day);
}

/** A soft shadow on the paper: a picture from above, made blurred. */
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null),
  qs = new THREE.Scene(),
  qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quad.frustumCulled = false;
qs.add(quad);
const blur = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } },
  depthTest: false,
  depthWrite: false,
  blending: THREE.NoBlending,
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:
    'uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){float a=0.,w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/24.);a+=texture2D(t,u+d*float(i)).a*g;w+=g;}gl_FragColor=vec4(0.,0.,0.,a/w);}',
});
export class Shade {
  constructor(craft, reach = 1.9) {
    this.c = craft;
    this.reach = reach;
    const o = { depthBuffer: false };
    this.a = new THREE.WebGLRenderTarget(256, 256, o);
    this.b = new THREE.WebGLRenderTarget(256, 256, o);
    this.s = new THREE.Scene();
    this.m = new THREE.Mesh(
      craft.G.lo,
      new THREE.ShaderMaterial({
        uniforms: craft.u,
        side: THREE.DoubleSide,
        depthTest: false,
        vertexShader: DEFORM + 'void main(){vec3 n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(deform(position,n),1.);}',
        fragmentShader: 'uniform float uDraw;varying vec3 vRest;void main(){if(length(vRest)>uDraw)discard;gl_FragColor=vec4(0.,0.,0.,1.);}',
      }),
    );
    this.m.frustumCulled = false;
    this.m.matrixAutoUpdate = false;
    this.s.add(this.m);
    const w = craft.R * SHOW[craft.name] * reach;
    this.cam = new THREE.OrthographicCamera(-w, w, w, -w, 0.1, 60);
    this.plane = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * w, 2 * w).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: this.a.texture, transparent: true, depthWrite: false, toneMapped: false }),
    );
    this.plane.renderOrder = -2;
    scene.add(this.plane);
    this.plane.visible = false;
  }
  draw(floor, k) {
    this.plane.visible = k > 0.01 && this.c.root.visible;
    if (!this.plane.visible) return;
    const p = this.c.root.position,
      up = Math.max(0.05, p.y - floor);
    this.plane.position.set(p.x, floor, p.z);
    this.plane.material.opacity = k * clamp(0.62 - up * 0.09, 0.1, 0.6);
    // The shadow is soft: on a slow computer, every third picture is sufficient.
    if (this.drawn && app.detail <= 0.5 && !app.snap && this.drawn++ % 3) return;
    this.drawn ||= 1;
    this.cam.position.set(p.x, p.y + 20, p.z);
    this.cam.up.set(0, 0, -1);
    this.cam.lookAt(p.x, p.y, p.z);
    this.cam.updateMatrixWorld();
    this.m.matrix.copy(this.c.root.matrixWorld);
    this.m.matrixWorldNeedsUpdate = true;
    const r = renderer,
      auto = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.a);
    r.clear();
    r.render(this.s, this.cam);
    quad.material = blur;
    const e = clamp(up * 0.0045, 0.002, 0.011);
    for (const f of [1, 0.45]) {
      blur.uniforms.t.value = this.a.texture;
      blur.uniforms.d.value.set(e * f, 0);
      r.setRenderTarget(this.b);
      r.clear();
      r.render(qs, qc);
      blur.uniforms.t.value = this.b.texture;
      blur.uniforms.d.value.set(0, e * f);
      r.setRenderTarget(this.a);
      r.clear();
      r.render(qs, qc);
    }
    r.setRenderTarget(null);
    r.shadowMap.autoUpdate = auto;
  }
}
