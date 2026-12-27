// The swarm: up to 5,000 small drones that change from one formation to the next. Also the ink dots of the page change.
import * as THREE from 'three';
import { U, app, breathe, calm, lcg, lite, scene } from './core.js';
import { DATA, NAMES, SHOW } from './craft.js';
import { height } from './world.js';

const N = lite ? 2600 : 5000,
  rnd = lcg(5),
  // The points in the order of their angle. Each angle is calculated one time.
  order = (a) =>
    a
      .map((p) => [Math.atan2(p[2], p[0]), p])
      .sort((p, q) => p[0] - q[0])
      .map((p) => p[1]);
const table = (rows) => {
  const t = new THREE.DataTexture(new Float32Array(N * rows * 4), N, rows, THREE.RGBAFormat, THREE.FloatType);
  return t;
};
const fill = (tex, row, list) => {
  list.forEach((v, i) => tex.image.data.set(v, (row * N + i) * 4));
  tex.needsUpdate = true;
};
/** Points of a platform: x, y, z in metres, and rotor + 10 * colour. */
const points = (name) => {
  const F = DATA[name].F,
    n = F.length / 5;
  return Array.from({ length: N }, (_, i) => {
    const o = Math.floor((i * n) / N) * 5;
    return [F[o] / 25000, F[o + 1] / 25000, F[o + 2] / 25000, F[o + 4] + 10 * F[o + 3]];
  });
};

// ---------- the large swarm ----------
// Rows: 0 random, 1 ground, 2 and 3 platforms, 4 logo. Steps: 0 ground, 1 air, 2 vortex, 3 platform, 4 platform, 5 logo.
export const SKY = [
  ['ranger', 86],
  ['shockwave', 150],
];
const form = table(5),
  hubs = Array.from({ length: 12 }, () => new THREE.Vector4());
export const SU = {
  uForm: { value: form },
  uF: { value: 0 },
  uFp: { value: 0 },
  uT: { value: 0 },
  uTp: { value: 0 },
  uOn: { value: 0 },
  uSz: { value: 1 },
  uPx: U.uPx,
  uYaw: { value: 0 },
  uTilt: { value: 0 },
  uHub: { value: hubs },
  uRayO: { value: new THREE.Vector3() },
  uRayD: { value: new THREE.Vector3(0, 0, -1) },
  uPush: { value: 0 },
  uTrail: { value: 0 },
};
const SWARM = /* glsl */ `
attribute float aI;uniform highp sampler2D uForm;uniform float uF,uFp,uT,uTp,uOn,uSz,uPx,uYaw,uTilt,uPush,uTrail;uniform vec4 uHub[12];uniform vec3 uRayO,uRayD;
const vec3 CENTRE=vec3(0.,60.,0.);vec4 aR,a0;
vec4 row(int r){return texelFetch(uForm,ivec2(int(aI+.5),r),0);}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 craft(vec4 a,float tm){vec3 p=a.xyz;int h=int(mod(a.w+.5,10.));if(h>0){vec4 q=uHub[h-1];p.xz=rt(tm*1.5*q.z)*(p.xz-q.xy)+q.xy;}p.xz=rt(uYaw)*p.xz;p.yz=rt(uTilt)*p.yz;return p+CENTRE+vec3(0.,sin(tm*.8)*1.2,0.);}
vec3 place(int k,float tm){
  if(k==0)return a0.xyz;
  if(k==1)return vec3(a0.x*.86,30.+a0.y*1.35+sin(tm*1.3+a0.x*.07+a0.z*.05)*1.6,a0.z*.86);
  if(k==2){float h=pow(aR.x,.8);float arm=floor(aR.z*5.)/5.;float r=4.+44.*pow(h,1.7);float a=(arm+(aR.y-.5)*.09)*6.2832-h*5.2+tm*(1.5/(.45+h*1.5));r+=(aR.w-.5)*(2.+h*7.);return vec3(cos(a)*r,3.+h*76.+sin(a*2.+tm)*2.5*h,sin(a)*r);}
  if(k<5)return craft(row(k-1),tm);
  vec3 a5=row(4).xyz;return a5+CENTRE+vec3(0.,20.+sin(tm*1.4+a5.x*.11)*.7,sin(tm*1.1+a5.x*.09)*1.6);}
vec3 dye(float w){float c=floor(w/10.+.01);return c<.5?vec3(.914,.922,.89):c<1.5?vec3(.553,.604,.612):c<2.5?vec3(.722,.878,.263):vec3(.224,.663,.941);}
vec3 tint(int k){if(k<2)return mix(vec3(.914,.922,.89),vec3(.722,.878,.263),step(.7,aR.y));if(k==2)return mix(vec3(.224,.663,.941),vec3(.722,.878,.263),smoothstep(.15,.75,aR.x+(aR.y-.5)*.25));return dye(row(k-1).w);}
vec3 fly(float F,float tm,out float e,out vec3 dir){aR=row(0);a0=row(1);int k=int(min(floor(F),4.));float u=F-float(k);
  float d=mix(aR.w,fract(atan(a0.z,a0.x)/6.2832+.5),.55);e=clamp((u-d*.42)/.58,0.,1.);e=e*e*(3.-2.*e);
  vec3 A=place(k,tm),B=place(k+1,tm);dir=B-A;float m=sin(e*3.14159);vec3 p=mix(A,B,e);p.xz=mix(p.xz,rt(1.1)*p.xz,m*.55);
  p+=m*vec3(sin(aR.y*40.+tm*.7),cos(aR.x*37.+tm*.6)*.7+.35,sin(aR.z*31.+tm*.8))*7.;p+=vec3(sin(tm*2.1+aR.x*40.),sin(tm*1.7+aR.y*40.),cos(tm*1.9+aR.z*40.))*.12;
  vec3 q=p-uRayO;vec3 o=q-uRayD*dot(q,uRayD);float l=length(o);p+=o/max(l,.01)*uPush*9.*exp(-l*l/70.)*step(.5,float(k)+e);return p;}
vec3 hue(float e){int k=int(min(floor(uF),4.));return mix(tint(k),tint(k+1),e);}
float born(){return smoothstep(aR.w*.7,aR.w*.7+.3,uOn);}`;
export const swarm = new THREE.Group();
swarm.visible = false;
scene.add(swarm);
let built = false;
const ids = (r) => Float32Array.from({ length: N * r }, (_, i) => Math.floor(i / r)),
  empty = (n) => new THREE.BufferAttribute(new Float32Array(n * 3), 3);
/** Builds the swarm. It needs the valley and the small data of the platforms. */
export function buildSwarm(logo) {
  if (built) return;
  built = true;
  let used = 0;
  {
    let s = lcg(77);
    fill(
      form,
      0,
      Array.from({ length: N }, () => [s(), s(), s(), s()]),
    );
  }
  {
    const m = Math.ceil(Math.sqrt(N));
    fill(
      form,
      1,
      order(
        Array.from({ length: N }, (_, i) => {
          const x = (((i % m) + 0.5 + (rnd() - 0.5) * 0.7) / m) * 154 - 77,
            z = ((Math.floor(i / m) + 0.5 + (rnd() - 0.5) * 0.7) / m) * 154 - 77;
          return [x, height(x, z) + 0.4, z, 0];
        }),
      ),
    );
  }
  SKY.forEach(([name, wide], r) => {
    const D = DATA[name],
      k = wide / ((D.max[0] - D.min[0]) / 1000),
      first = used;
    D.hubs.forEach(([x, z, d]) => hubs[used++].set((x / 1000) * k, (z / 1000) * k, d, 0));
    fill(form, 2 + r, order(points(name).map(([x, y, z, w]) => [x * k, y * k, z * k, w % 10 ? w + first : w])));
  });
  const p = [],
    kd = [],
    quad = (a, b, c, d, k) => {
      for (const v of [a, b, c, a, c, d]) {
        p.push(...v);
        kd.push(k);
      }
    },
    w = 0.05,
    L = 0.36,
    b = 0.13,
    h = 0.09;
  for (const [x, z] of [
    [1, 1],
    [1, -1],
  ]) {
    const ox = -z * w,
      oz = x * w;
    quad([-x * L - ox, 0.03, -z * L - oz], [x * L - ox, 0.03, z * L - oz], [x * L + ox, 0.03, z * L + oz], [-x * L + ox, 0.03, -z * L + oz], 0);
  }
  quad([-b, h, -b], [-b, h, b], [b, h, b], [b, h, -b], 0.4);
  for (const [x, z] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const c = [x * b - z * b, z * b + x * b],
      d = [x * b + z * b, z * b - x * b];
    quad([c[0], h, c[1]], [c[0], -h, c[1]], [d[0], -h, d[1]], [d[0], h, d[1]], 0.2);
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3,
          c = ((i + 1) * Math.PI) / 3;
        p.push(
          x * L,
          0.1,
          z * L,
          x * L + Math.cos(a) * 0.23,
          0.1,
          z * L + Math.sin(a) * 0.23,
          x * L + Math.cos(c) * 0.23,
          0.1,
          z * L + Math.sin(c) * 0.23,
        );
        kd.push(1, 2, 2);
      }
  const g = new THREE.InstancedBufferGeometry();
  g.instanceCount = N;
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(kd, 1));
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(ids(1), 1));
  const add = (o) => {
      o.frustumCulled = false;
      swarm.add(o);
    },
    soft = { uniforms: SU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  add(
    new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: SU,
        side: THREE.DoubleSide,
        vertexShader:
          SWARM +
          `attribute float aK;varying vec3 vC;varying float vK;void main(){float e;vec3 dir;vec3 c=fly(uF,uT,e,dir);vec3 t=vec3(dir.xz,0.)*inversesqrt(dot(dir,dir)+1.)*sin(e*3.14159)*.75;vec3 q=position;q.xz=rt(aR.y*6.28)*q.xz;q.y-=dot(q.xz,t.xy);vC=hue(e);vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(c+q*uSz*born(),1.);}`,
        fragmentShader: `varying vec3 vC;varying float vK;void main(){vec3 c=vK<.9?mix(vec3(.10,.12,.115),vC,.30+vK*.9):vC*(.25+.75*smoothstep(1.55,2.,vK));gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  );
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', empty(N));
  pg.setAttribute('aI', new THREE.BufferAttribute(ids(1), 1));
  add(
    new THREE.Points(
      pg,
      new THREE.ShaderMaterial({
        ...soft,
        vertexShader:
          SWARM +
          `varying vec4 vC;void main(){float e;vec3 dir;vec4 v=viewMatrix*vec4(fly(uF,uT,e,dir),1.);vC=vec4(hue(e),born()*(.75+.25*sin(uT*4.+aR.x*60.)));gl_PointSize=uPx*clamp(1500.*uSz/-v.z,3.,60.);gl_Position=projectionMatrix*v;}`,
        fragmentShader: `varying vec4 vC;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k=exp(-r*r*5.)-.0067;gl_FragColor=vec4(mix(vC.rgb,vec3(1.),smoothstep(.25,0.,r)*.6),vC.a*(k*.42+smoothstep(.22,.05,r)*.8));}`,
      }),
    ),
  );
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', empty(N * 2));
  lg.setAttribute(
    'aE',
    new THREE.BufferAttribute(
      Float32Array.from({ length: N * 2 }, (_, i) => i % 2),
      1,
    ),
  );
  lg.setAttribute('aI', new THREE.BufferAttribute(ids(2), 1));
  add(
    new THREE.LineSegments(
      lg,
      new THREE.ShaderMaterial({
        ...soft,
        vertexShader:
          SWARM +
          `attribute float aE;varying vec4 vC;void main(){float e;vec3 dir;vec3 p=fly(mix(uF,uFp,aE),mix(uT,uTp,aE),e,dir);vC=vec4(hue(e),(1.-aE)*born()*uTrail);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec4 vC;void main(){gl_FragColor=vC;}`,
      }),
    ),
  );
  // The logo formation comes from the pixels of the logo. The small second line is too fine for the swarm.
  const im = new Image();
  im.src = logo;
  im.decode().then(() => {
    const w = im.naturalWidth,
      h = im.naturalHeight,
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, w, h).data,
      px = [];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const o = (j * w + i) * 4;
        if (d[o + 3] > 150 && !(i > w * 0.3 && j > h * 0.62))
          px.push([i, j, Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]) < 50 ? 0 : d[o + 2] > d[o] ? 30 : 20]);
      }
    const r = lcg(9),
      k = 112 / w;
    fill(
      form,
      4,
      Array.from({ length: N }, (_, i) => {
        const q = px[Math.min(px.length - 1, Math.floor(((i + r()) / N) * px.length))];
        return [(q[0] + r() - w / 2) * k, -(q[1] + r() - h / 2) * k, (r() - 0.5) * 1.2, q[2]];
      }).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])),
    );
  });
}
/** The pointer pushes the drones away. */
export function push(cam) {
  SU.uPush.value += ((app.mouse && !calm ? 1 : 0) - SU.uPush.value) * 0.08;
  SU.uRayO.value.copy(cam.position);
  SU.uRayD.value.set(app.px, -app.py, 0.5).unproject(cam).sub(cam.position).normalize();
}

// ---------- the ink dots ----------
const DT = table(NAMES.length + 1);
fill(
  DT,
  0,
  Array.from({ length: N }, () => [rnd(), rnd(), rnd(), rnd()]),
);
let dotsReady = null;
export const buildDots = () =>
  (dotsReady ??= (async () => {
    for (const [r, n] of NAMES.entries()) {
      await breathe();
      fill(DT, r + 1, order(points(n).map(([x, y, z, w]) => [x * SHOW[n], y * SHOW[n], z * SHOW[n], w])));
    }
  })());
export const DU = {
  uForm: { value: DT },
  uA: { value: 1 },
  uB: { value: 2 },
  uK: { value: 0 },
  uO: { value: 0 },
  uT: U.uTime,
  uPx: U.uPx,
  uDark: { value: 0 },
  uR0: { value: new THREE.Matrix4() },
  uR1: { value: new THREE.Matrix4() },
};
const dg = new THREE.BufferGeometry();
dg.setAttribute('position', empty(N));
dg.setAttribute('aI', new THREE.BufferAttribute(ids(1), 1));
export const dots = new THREE.Points(
  dg,
  new THREE.ShaderMaterial({
    uniforms: DU,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `attribute float aI;uniform highp sampler2D uForm;uniform float uK,uO,uT,uPx,uDark,uA,uB;uniform mat4 uR0,uR1;varying vec4 vC;
  vec4 row(float r){return texelFetch(uForm,ivec2(int(aI+.5),int(r+.5)),0);}mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
  vec3 dye(float w){float c=floor(w/10.+.01);return c<.5?mix(vec3(.27,.30,.31),vec3(.914,.922,.89),uDark):c<1.5?mix(vec3(.06,.07,.065),vec3(.55,.6,.61),uDark):c<2.5?mix(vec3(.42,.58,.05),vec3(.722,.878,.263),uDark):vec3(.12,.50,.76);}
  void main(){vec4 q=row(0.),a=row(uA),b=row(uB);float d=mix(q.x,fract(atan(a.z,a.x)/6.2832+.5),.5);float e=clamp((uK-d*.4)/.6,0.,1.);e=e*e*(3.-2.*e);float m=sin(e*3.14159);
    vec3 p=mix((uR0*vec4(a.xyz,1.)).xyz,(uR1*vec4(b.xyz,1.)).xyz,e);p.xz=mix(p.xz,rt(1.6)*p.xz*1.25,m*.7);p+=m*vec3(sin(q.y*40.+uT*.7),cos(q.x*37.+uT*.6)*.8+.3,sin(q.z*31.+uT*.8))*.55;
    vec4 v=viewMatrix*vec4(p,1.);vC=vec4(mix(dye(a.w),dye(b.w),e),uO);gl_PointSize=uPx*clamp((9.+9.*q.w)/-v.z,1.6,9.);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec4 vC;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.36,r));}`,
  }),
);
dots.frustumCulled = false;
dots.visible = false;
scene.add(dots);
export const dotsRow = (name) => 1 + NAMES.indexOf(name);
