// The valley, the sky, the table and the points. All shapes come from numbers.
import * as THREE from 'three';
import { U, clamp, pack, phone, renderer, scene } from './core.js';

export const SIZE = 160,
  HALF = 80;
const S = 512,
  BASE = -7,
  H = new Float32Array(S * S);
let aoRaw, wRaw;
export const height = (x, z) => {
  const u = clamp((x + HALF) / SIZE) * (S - 1.001),
    v = clamp((z + HALF) / SIZE) * (S - 1.001);
  const i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    o = j * S + i;
  return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + S] * (1 - a) + H[o + S + 1] * a) * b;
};
/** Loads the valley and builds its shapes, one time. */
let loading = null;
export const needWorld = () => (loading ??= pack('valley').then(build));
export const parts = {};
export let table = null,
  cloud = null;

/** A small picture of noise that repeats: height and slope. It replaces many steps of noise for each pixel. */
function grain(size = 512, cells = 32) {
  const rnd = new Float32Array(256 * 256);
  let sd = 9;
  for (let i = 0; i < rnd.length; i++) rnd[i] = (sd = (sd * 48271) % 2147483647) / 2147483647;
  const vn = (x, y, w) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j,
      u = a * a * (3 - 2 * a),
      v = b * b * (3 - 2 * b),
      q = (p, r) => rnd[(((r % w) + w) % w) * 256 + (((p % w) + w) % w)];
    return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v;
  };
  const h = new Float32Array(size * size),
    d = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i / size) * cells,
        y = (j / size) * cells;
      h[j * size + i] =
        vn(x, y, cells) * 0.5 + vn(x * 2, y * 2, cells * 2) * 0.27 + vn(x * 4, y * 4, cells * 4) * 0.15 + vn(x * 8, y * 8, cells * 8) * 0.08;
    }
  const at = (i, j) => h[((j + size) % size) * size + ((i + size) % size)];
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const o = (j * size + i) * 4,
        c = at(i, j);
      d[o] = c * 255;
      d[o + 1] = 127.5 + clamp((c - at(i + 3, j)) * 1.6, -1, 1) * 127.5;
      d[o + 2] = 127.5 + clamp((c - at(i, j + 3)) * 1.6, -1, 1) * 127.5;
      d[o + 3] = 255;
    }
  const t = new THREE.DataTexture(d, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const shadowMap = new THREE.WebGLRenderTarget(phone ? 384 : 640, phone ? 384 : 640, { depthBuffer: false });
Object.assign(U, {
  uH: { value: null },
  uGrain: { value: null },
  uSh: { value: shadowMap.texture },
  uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  uSurvey: { value: 0 },
  uPaint: { value: 1 },
  uGlow: { value: 0 },
  uFoot: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  uShade: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
});
let shadowPass = null;
const lastSun = new THREE.Vector3(9, 9, 9);
/** The sun shadow of the valley is one picture. It changes only when the sun moves. */
export function sunShadow() {
  if (!shadowPass || lastSun.distanceToSquared(U.uSun.value) < 4e-6) return;
  lastSun.copy(U.uSun.value);
  const auto = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(shadowMap);
  renderer.render(shadowPass.s, shadowPass.c);
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = auto;
}

function build(V) {
  const raw = V.H;
  aoRaw = V.AO;
  wRaw = V.W;
  for (let i = 0; i < H.length; i++) H[i] = V.low + (raw[i] / 65535) * (V.top - V.low);
  const half = new Uint16Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    half[i * 4] = THREE.DataUtils.toHalfFloat(H[i]);
    half[i * 4 + 1] = THREE.DataUtils.toHalfFloat(aoRaw[i] / 255);
    half[i * 4 + 2] = THREE.DataUtils.toHalfFloat(wRaw[i] / 255);
  }
  const hTex = new THREE.DataTexture(half, S, S, THREE.RGBAFormat, THREE.HalfFloatType);
  hTex.magFilter = hTex.minFilter = THREE.LinearFilter;
  hTex.needsUpdate = true;

  U.uH.value = hTex;
  U.uGrain.value = grain();
  const COMMON = /* glsl */ `
uniform sampler2D uH,uGrain,uSh; uniform float uTime,uDay,uFog,uSunK,uReveal,uPts,uContour,uPx,uSurvey,uLine,uVeil,uPaint,uGlow;
uniform vec3 uBg,uTop,uSun; uniform vec4 uScan[3],uRect; uniform vec4 uFoot[2]; uniform vec4 uShade[8];
const vec3 BONE=vec3(.914,.922,.890), LIME=vec3(.722,.878,.263), BLUE=vec3(.224,.663,.941);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}
vec2 huv(vec2 p){return (p/160.+.5)*(511./512.)+.5/512.;}
// Rings of light that leave each scan origin. Returns (soft tail, bright front).
vec2 pulse(vec2 p){vec2 o=vec2(0);const float per=26.;for(int i=0;i<3;i++){vec4 s=uScan[i];if(s.w<=0.)continue;
  float d=distance(p,s.xz)*(1.+.04*sin(atan(p.y-s.z,p.x-s.x)*9.));float b=mod(uTime*9.+float(i)*8.-d,per);o+=vec2(exp(-b*.16),exp(-b*1.7))*exp(-(d+b)*mix(.03,.017,step(float(i),.5)))*step(d,uReveal+6.)*s.w;}return o;}
float fogAt(vec3 w){float d=distance(w,cameraPosition);float n=.75+.5*vn(w.xz*.05+uTime*.05);float f=1.-exp(-pow(d*uFog*n,2.));
  return clamp(max(f,uVeil),0.,1.);}
`;
  const world = (vertexShader, fragmentShader, extra = {}) =>
    new THREE.ShaderMaterial({
      uniforms: { ...U, ...(extra.uniforms ?? {}) },
      vertexShader: COMMON + vertexShader,
      fragmentShader: COMMON + fragmentShader,
      ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'uniforms')),
    });

  // ---------- sky ----------
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 16),
    world(
      `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}`,
      `varying vec3 vD;void main(){vec3 d=normalize(vD);float t=smoothstep(-.02,.55,d.y);vec3 c=mix(uBg,uTop,t);
   vec2 g=vec2(atan(d.z,d.x)*150.,d.y*170.);float q=hash(floor(g));float s=step(.988,q)*smoothstep(.22,.0,length(fract(g)-.5))*(.4+60.*(q-.988));
   c+=BONE*s*.8*(1.-uDay)*(1.-uLine)*smoothstep(.02,.3,d.y)*(1.-uVeil);gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/200.,1.);}`,
      { side: THREE.BackSide, depthWrite: false },
    ),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  // ---------- ground ----------
  parts.sky = sky;
  const N = phone ? 220 : 340;
  {
    const p = new Float32Array(N * N * 3),
      n = new Float32Array(N * N * 3),
      idx = new Uint32Array((N - 1) * (N - 1) * 6);
    const e = SIZE / (S - 1);
    for (let j = 0, k = 0; j < N; j++)
      for (let i = 0; i < N; i++, k += 3) {
        const x = (i / (N - 1)) * SIZE - HALF,
          z = (j / (N - 1)) * SIZE - HALF;
        p[k] = x;
        p[k + 1] = height(x, z);
        p[k + 2] = z;
        const a = (height(x - e, z) - height(x + e, z)) / (2 * e),
          b = (height(x, z - e) - height(x, z + e)) / (2 * e),
          l = Math.hypot(a, 1, b);
        n[k] = a / l;
        n[k + 1] = 1 / l;
        n[k + 2] = b / l;
      }
    for (let j = 0, k = 0; j < N - 1; j++)
      for (let i = 0; i < N - 1; i++) {
        const o = j * N + i;
        idx.set([o, o + N, o + 1, o + 1, o + N, o + N + 1], k);
        k += 6;
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const land = new THREE.Mesh(
      g,
      world(
        `varying vec3 vW,vN;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        /* glsl */ `varying vec3 vW,vN;
    void main(){
      vec4 T=texture2D(uH,huv(vW.xz));float ao=T.g,wat=smoothstep(.25,.75,T.b);
      vec3 n=normalize(vN);float d=distance(vW,cameraPosition);
      float near=smoothstep(60.,8.,d);
      vec3 gA=texture2D(uGrain,vW.xz*.072).rgb,gB=texture2D(uGrain,vW.zx*.0193+.37).rgb;float b0=mix(gA.r,gB.r,.35);vec2 bn=(gA.gb-.5)*1.25+(gB.gb-.5)*.6;
      n=normalize(n+vec3(bn.x,0,bn.y)*(1.1*near+.35)*(1.-wat));
      vec3 l=normalize(uSun);float nl=max(dot(n,l),0.);float sh=texture2D(uSh,huv(vW.xz)).r;
      float steep=1.-vN.y;
      // Day: a bone model.
      vec3 rock=mix(vec3(.80,.805,.765),vec3(.93,.935,.905),smoothstep(.35,.1,steep));
      rock=mix(rock,vec3(.97,.975,.955),smoothstep(17.,27.,vW.y)*smoothstep(.55,.2,steep));
      rock*=.93+.14*b0;
      float hem=.5+.5*n.y;
      vec3 day=rock*(mix(vec3(.30,.335,.345),vec3(.50,.53,.54),hem)*ao+vec3(1.,.95,.86)*nl*sh*uSunK*.66);day=day/(1.+max(day-.72,0.)*.55);
      vec3 water=mix(BLUE*.62,BLUE*1.02,.35+.65*sh);water+=vec3(.5)*pow(max(dot(reflect(-l,vec3(0,1,0)),normalize(cameraPosition-vW)),0.),60.)*sh;
      day=mix(day,water,wat);
      // Night: graphite, with light only from the pulses.
      float moon=pow(max(dot(n,normalize(vec3(-.55,.55,-.35))),0.),1.6);
      vec3 night=vec3(.034,.045,.043)+vec3(.17,.215,.215)*moon*ao;
      vec2 pu=pulse(vW.xz);night+=(vec3(.20,.24,.205)*pu.x*(.25+moon)+LIME*pu.y*.42)*(.4+.6*ao);
      night=mix(night,BLUE*(.10+.25*pu.x),wat);
      night+=mix(BLUE,LIME,.55)*uGlow*(.05+.95*max(n.y,0.))*exp(-length(vW.xz)*.03)*ao;
      // Height lines.
      float ch=vW.y/1.25;float fw=fwidth(ch);float g1=abs(fract(ch-.5)-.5)/max(fw,1e-4);float line=(1.-smoothstep(.6,1.5,g1))*smoothstep(.9,.3,fw)*(1.-wat);
      night+=vec3(.13,.15,.135)*line*uContour*smoothstep(0.,1.,uReveal*.02);
      day=mix(day,day*.62,line*uContour*.42);
      vec3 c=mix(night,day,uDay);
      // The survey: the flown lanes paint the map.
      vec2 r=(vW.xz-uRect.xy)/uRect.zw;if(uSurvey>0.&&uPaint>0.&&r.x>0.&&r.x<1.&&r.y>0.&&r.y<1.){
        float lane=mod(floor(r.y*8.),4.);float a=mod(lane,2.)<.5?r.x:1.-r.x;float done=step((lane+a)/4.,uSurvey);
        vec2 gr=abs(fract(vW.xz/1.0-.5)-.5)/max(fwidth(vW.xz),vec2(1e-4));float gl=1.-smoothstep(.5,1.4,min(gr.x,gr.y));
        vec3 lit=mix(LIME,vec3(1.),.12)*(.40+.72*dot(day,vec3(.333)));c=mix(c,mix(lit,lit*.55,gl*.6),done*.86*uPaint*mix(.55,1.,uDay));
        vec2 ed=min(r,1.-r)*uRect.zw;float bd=1.-smoothstep(.10,.18,min(ed.x,ed.y));c=mix(c,mix(LIME,vec3(.05),uDay),bd*uPaint*step(.0005,uSurvey));}
      // Camera footprints.
      for(int i=0;i<2;i++){vec4 f=uFoot[i];if(f.w>0.){float k=distance(vW.xz,f.xy);float w=.13+fwidth(k);
        float in1=smoothstep(f.z,f.z-.3,k);c=mix(c,mix(c*1.5+LIME*.10,mix(c,LIME,.55),uDay),in1*f.w);
        c=mix(c,mix(LIME,vec3(.05),uDay),(1.-smoothstep(0.,w,abs(k-f.z)))*f.w);}}
      // Shadows of the platforms on the table.
      for(int i=0;i<8;i++){vec4 f=uShade[i];if(f.w>0.){vec3 a=vW-f.xyz;float t=dot(a,-l);float k=length(a+l*t);c*=1.-.55*uDay*min(f.w,1.)*sh*smoothstep(f.w*1.5,f.w*.25,k)*step(0.,t);}}
      c=mix(c,uBg,fogAt(vW));
      gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);}`,
      ),
    );
    land.frustumCulled = false;
    scene.add(land);
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: U,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:
          COMMON +
          /* glsl */ `varying vec2 vU;
    float shadow(vec3 p,vec3 l){float s=1.;float t=.5;for(int i=0;i<34;i++){vec3 q=p+l*t;if(q.y>36.||abs(q.x)>80.||abs(q.z)>80.)break;
      float h=q.y-textureLod(uH,huv(q.xz),0.).r;s=min(s,.5+9.*h/t);if(s<0.)break;t+=max(.45,h*.55);}s=clamp(s,0.,1.);return s*s*(3.-2.*s);}
    void main(){vec3 p=vec3((vU.x-.5)*160.,0.,(vU.y-.5)*160.);p.y=textureLod(uH,huv(p.xz),0.).r+.12;gl_FragColor=vec4(vec3(shadow(p,normalize(uSun))),1.);}`,
      }),
    );
    quad.frustumCulled = false;
    const qs = new THREE.Scene();
    qs.add(quad);
    shadowPass = { s: qs, c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };

    // The cut sides of the block.
    const sp = [],
      sn = [],
      si = [];
    const M = 260;
    [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ].forEach(([sx, sz]) => {
      const o = sp.length / 3;
      for (let i = 0; i < M; i++) {
        const t = (i / (M - 1)) * SIZE - HALF;
        const x = sx ? sx * HALF : t,
          z = sz ? sz * HALF : t;
        const h = height(x, z);
        sp.push(x, h, z, x, BASE, z);
        sn.push(sx, t, sz, h, sx, t, sz, h);
      }
      for (let i = 0; i < M - 1; i++) {
        const a = o + i * 2;
        si.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    });
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    sg.setAttribute('aN', new THREE.Float32BufferAttribute(sn, 4));
    sg.setIndex(si);
    const side = new THREE.Mesh(
      sg,
      world(
        `attribute vec4 aN;varying vec4 vS;varying vec3 vW;void main(){vS=aN;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        `varying vec4 vS;varying vec3 vW;void main(){vec3 n=vec3(vS.x,0.,vS.z);float u=vS.y;
     float dp=vS.w-vW.y;float w=vW.y*1.5+u*.05+sin(u*.09)*1.3+sin(u*.21+1.)*.5;float band=.5+.5*sin(w*1.3+sin(w*.53)*2.4);float thin=.5+.5*sin(w*7.3);vec3 day=mix(vec3(.60,.61,.57),vec3(.84,.845,.81),band)*(.93+.1*thin)*(.60+.52*max(dot(n,normalize(uSun)),0.));day=mix(day,vec3(.12),(1.-smoothstep(.12,.3,dp))*.8);
     vec3 nt=vec3(.028,.034,.032)*(.6+band)+BONE*.55*(1.-smoothstep(.06,.22,dp))*smoothstep(.0,1.,uLine);
     vec3 c=mix(nt,day,uDay);gl_FragColor=vec4(c,1.);}`,
        { side: THREE.DoubleSide },
      ),
    );
    scene.add(side);
    parts.side = side;
    parts.land = land;
  }
  // The table top with a soft shadow of the block.
  table = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2).translate(0, BASE, 0),
    world(
      `varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      `varying vec3 vW;float bx(vec2 p,float r){vec2 q=abs(p)-80.;return length(max(q,0.))/r;}
   void main(){vec2 l=normalize(uSun).xz;float a=exp(-bx(vW.xz,5.)*1.6)*.42+exp(-bx(vW.xz+l*14.,20.)*1.7)*.40;
   vec3 c=uBg*(1.-a*mix(.6,.8,uDay));float r=length(vW.xz);
   vec2 g=abs(fract(vW.xz/20.-.5)-.5)/fwidth(vW.xz/20.);float ln=1.-smoothstep(.0,1.2,min(g.x,g.y));c=mix(c,mix(vec3(.16,.18,.17),uBg*.86,uDay),ln*.5*smoothstep(230.,90.,r)*uLine);
   c=mix(uBg,c,uLine*smoothstep(330.,120.,r));gl_FragColor=vec4(mix(c,uBg,uVeil),1.);}`,
      { depthWrite: false },
    ),
  );
  table.renderOrder = -5;
  scene.add(table);

  // ---------- points ----------
  cloud = (() => {
    const M = phone ? 230 : 400,
      p = new Float32Array(M * M * 3),
      a = new Float32Array(M * M * 4);
    const e = SIZE / (S - 1);
    let s = 3;
    const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let j = 0, k = 0; j < M; j++)
      for (let i = 0; i < M; i++, k++) {
        const x = ((i + rnd()) / M) * SIZE - HALF,
          z = ((j + rnd()) / M) * SIZE - HALF,
          h = height(x, z);
        p.set([x, h + 0.03, z], k * 3);
        const nx = (height(x - e, z) - height(x + e, z)) / (2 * e),
          nz = (height(x, z - e) - height(x, z + e)) / (2 * e),
          l = Math.hypot(nx, 1, nz);
        const o = Math.round((z + HALF) / e) * S + Math.round((x + HALF) / e);
        a.set([clamp((-nx * 0.62 + 0.5 - nz * 0.42) / l), (aoRaw[o] ?? 200) / 255, (wRaw[o] ?? 0) / 255, rnd()], k * 4);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aD', new THREE.BufferAttribute(a, 4));
    const m = new THREE.Points(
      g,
      world(
        /* glsl */ `attribute vec4 aD;varying vec4 vC;void main(){vec3 w=position;
      float d0=min(distance(w.xz,uScan[0].xz),min(distance(w.xz,uScan[1].xz)+step(uScan[1].w,0.)*400.,distance(w.xz,uScan[2].xz)+step(uScan[2].w,0.)*400.));vec2 pu=pulse(w.xz);
      float seen=smoothstep(uReveal,uReveal-14.,d0);
      // New points fall into their place.
      float drop=smoothstep(uReveal-16.,uReveal,d0);w.y+=drop*drop*(3.+aD.w*9.);
      vec4 v=viewMatrix*vec4(w,1.);float dist=-v.z;
      float base=(.12+1.1*aD.x*aD.x+.35*aD.x)*aD.y;float I=seen*(base*1.25+pu.x*1.7*(.25+base))+pu.y*1.5;
      vec3 c=mix(BONE,LIME,clamp(pu.y*1.5,0.,1.));c=mix(c,mix(BLUE,vec3(1.),.2),step(.4,aD.z)*.9);
      float f=fogAt(w);vC=vec4(c,clamp(I,0.,1.9)*(1.-f)*uPts);
      gl_PointSize=clamp(uPx*(34.+18.*pu.y)/dist,1.35*uPx,5.*uPx);
      gl_Position=projectionMatrix*v;if(vC.a<.012)gl_Position=vec4(2.,2.,2.,1.);}`,
        `varying vec4 vC;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.25,r));}`,
        { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
      ),
    );
    m.frustumCulled = false;
    scene.add(m);
    return m;
  })();
}

/** Shows or hides the full world. */
export const showWorld = (on) => {
  if (table) for (const m of [parts.sky, parts.land, parts.side, table, cloud]) m.visible = on;
};
export const riverX = (z) => 9 * Math.sin(z * 0.043 + 0.6) + 4 * Math.sin(z * 0.11);
