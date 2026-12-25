// Shared 3D engine: one renderer for every page, plus the pieces the pages have in common.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { decode, sculptMaterial } from './sculpt.js';
import SIZES from './sizes.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const random = (seed = 18) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rnd = random(18);
export const NOISE = `float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}`;

/* ---- loading: every sculpture is its own file, fetched once ---- */
const raw = new Map(), geo = new Map();
export async function need(names, progress) {
  const todo = names.filter(n => !raw.has(n)), total = todo.reduce((a, n) => a + (SIZES[n] || 1e5), 0) || 1; let got = 0;
  todo.forEach(n => raw.set(n, (async () => { const r = await fetch(`./m/${n}.json`); if (!r.ok) throw Error('Could not load ' + n); if (!r.body) return (await r.json())[0]; const rd = r.body.getReader(), parts = []; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; progress?.(Math.min(1, got / total)); } return JSON.parse(await new Blob(parts).text())[0]; })()));
  try { return Object.fromEntries(await Promise.all(names.map(async n => [n, await raw.get(n)]))); } catch (e) { todo.forEach(n => raw.delete(n)); throw e; }
}
export async function shape(n) { if (!geo.has(n)) geo.set(n, decode((await need([n]))[n])); return geo.get(n); }
export const bytes = m => { const s = atob(m.d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
export const lonlat = (lo, la, r = 1) => { const a = la * Math.PI / 180, b = lo * Math.PI / 180; return V(Math.cos(a) * Math.sin(b) * r, Math.sin(a) * r, Math.cos(a) * Math.cos(b) * r); };

export function makeSky(sunDir) { const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: sunDir }, t: { value: 0 }, st: { value: 0 }, S: { value: 1 }, burst: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,hor,sun,dir;uniform float t,st,S,burst;${NOISE}
     void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.2,h));c=mix(c,top,smoothstep(.12,.62,h));
      float a=max(dot(v,dir),0.);float k=S*.25;
      vec2 u=v.xz/(h+.12);float cl=fbm(u*vec2(.55,1.3)+vec2(t*.006,0.));float w=fbm(u*vec2(1.6,3.8)+cl*2.);float cm=smoothstep(.42,.85,cl*.72+w*.34)*smoothstep(.015,.14,h)*(1.-smoothstep(.55,.95,h));
      vec3 lit=mix(mid*.42,hor*1.25+sun*pow(a,5.)*.9,smoothstep(.35,.9,w+.25*pow(a,3.)));c=mix(c,lit,cm*.82*min(1.,k*1.6));
      c+=sun*k*(pow(a,1400.)*26.+pow(a,120.)*.55+pow(a,10.)*.2);
      vec2 g=vec2(atan(v.x,-v.z)*90.,asin(clamp(v.y,-1.,1.))*90.);vec2 id=floor(g);float r=hh(id);vec2 o=fract(g)-.5-.35*(vec2(hh(id+7.),hh(id+3.))-.5);float s=step(.93,r)*smoothstep(.11*fract(r*91.)+.03,0.,length(o));
      c+=st*s*(.6+.4*sin(t*1.5+r*400.))*vec3(1.,.93,.82)*1.7*smoothstep(-.35,.1,v.y)*(1.-cm);
      float mw=fbm(v.xy*3.+v.z*2.);c+=st*st*.16*smoothstep(.42,.8,mw)*mix(vec3(.45,.25,.8),vec3(.95,.45,.3),fbm(v.yz*4.));
      if(v.y<0.)c=mix(c,hor*.5,(1.-st*.9)*smoothstep(0.,-.05,v.y));gl_FragColor=vec4(c,1.);}` })); sky.renderOrder = -10; sky.frustumCulled = false; return sky; }

export function petals(small, colours = ['#ff8a1c', '#ffb52e', '#e8481c', '#ffd15a']) { const S = { add(o) { this.o = o; } };
  const petalU = { t: { value: 0 }, amt: { value: 0 } };
  { const n = small ? 260 : 620, sh = new THREE.CircleGeometry(.09, 7); { const p = sh.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * .72); p.setZ(i, p.getX(i) ** 2 * 7 - p.getY(i) ** 2 * 3); } } const g = new THREE.InstancedBufferGeometry(); g.index = sh.index; g.setAttribute('position', sh.attributes.position); const a = new Float32Array(n * 4), c = new Float32Array(n * 3), cs = colours.map(x => new THREE.Color(x)); for (let i = 0; i < n; i++) { a.set([(rnd() - .5) * 46, rnd(), -rnd() * 46 + 4, rnd()], i * 4); const k = cs[i % 4]; c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('c', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, uniforms: petalU, vertexShader: 'attribute vec4 a;attribute vec3 c;uniform float t,amt;varying vec3 v;void main(){float y=fract(a.y-t*(.035+.02*a.w));float r=t*(1.+a.w*2.)+a.w*30.;vec3 p=position*(1.+a.w);float s=sin(r),k=cos(r);p.yz=mat2(k,-s,s,k)*p.yz;float s2=sin(r*.6),k2=cos(r*.6);p.xz=mat2(k2,-s2,s2,k2)*p.xz;p*=step(a.w,amt);v=c*(.45+.55*abs(k));p+=vec3(a.x+sin(t*.6+a.w*20.)*1.2,y*22.-1.,a.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec3 v;void main(){gl_FragColor=vec4(v,1.);\n#include <tonemapping_fragment>\n}' })); o.frustumCulled = false; S.add(o); }
  S.o.userData.u = petalU; return S.o; }

export function featherParts() {  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.lineCap = 'round';
    for (let i = 0; i < 900; i++) { const t = i / 900, y = 500 - t * 440, sd = i % 2 ? 1 : -1, w = (20 + 95 * Math.sin(Math.min(1, t * 1.12) * Math.PI) ** .7 * (.35 + t * .7)) * (.82 + .18 * rnd()); const g = x.createLinearGradient(128, y, 128 + sd * w, y - 60); g.addColorStop(0, '#7a5a1c'); g.addColorStop(.4, '#1f7a4c'); g.addColorStop(1, ['#2fa86a', '#7cae3a', '#1c8f86'][i % 3]); x.strokeStyle = g; x.lineWidth = 1.5; x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 + sd * w * .5, y - 14, 128 + sd * w, y - 58 * (.4 + t)); x.stroke(); }
    const e = (cy, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(128, cy, rx, ry, 0, 0, 7); x.fill(); };
    e(150, 66, 84, '#b98a2c'); e(152, 55, 71, '#2b9a80'); e(156, 43, 55, '#1fb6c4'); e(164, 31, 38, '#1c3bb0'); e(176, 18, 22, '#0b0d3a');
    x.strokeStyle = '#d8b25c'; x.lineWidth = 4; x.beginPath(); x.moveTo(128, 512); x.lineTo(128, 235); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const g = new THREE.PlaneGeometry(.15, .3, 4, 12); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .15; p.setZ(i, -y * y * 1.1 - Math.abs(p.getX(i)) * .25); } g.translate(0, .15, 0); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .35, side: 2, roughness: .35, metalness: .25, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12 });

  return { g, m }; }

let leafShape; export function palmLeaf(c, i) {
  if (!leafShape) { const leafGeo = new THREE.BoxGeometry(2.5, .56, .018, 24, 1, 1); { const p = leafGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getX(i) / 1.25) ** 2 * .16); leafGeo.computeVertexNormals(); } leafShape = leafGeo; }
    const k = document.createElement('canvas'); k.width = 1024; k.height = 230; const x = k.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 230); g.addColorStop(0, '#c89a58'); g.addColorStop(.5, '#e0bc7c'); g.addColorStop(1, '#b98646'); x.fillStyle = g; x.fillRect(0, 0, 1024, 230);
    for (let q = 0; q < 240; q++) { x.strokeStyle = `rgba(${rnd() > .5 ? '90,54,20' : '255,226,160'},${.04 + rnd() * .1})`; const y = rnd() * 230; x.beginPath(); x.moveTo(rnd() * 900 - 100, y); x.lineTo(rnd() * 900 + 200, y + (rnd() - .5) * 5); x.stroke(); }
    x.strokeStyle = '#7a2413'; x.lineWidth = 3; x.strokeRect(14, 14, 996, 202); x.fillStyle = '#7a2413'; for (const hx of [150, 874]) { x.beginPath(); x.arc(hx, 115, 26, 0, 7); x.lineWidth = 2; x.stroke(); x.fillStyle = '#2a1408'; x.beginPath(); x.arc(hx, 115, 11, 0, 7); x.fill(); }
    x.fillStyle = '#3a1608'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '78px "Tiro Devanagari Sanskrit", serif'; x.fillText(c.s, 512, 120, 640); x.font = '44px "Tiro Devanagari Sanskrit", serif'; const dn = '०१२३४५६७८९', no = String(i + 1).replace(/\d/g, d => dn[d]); x.fillText(no, 70, 118); x.fillText(no, 954, 118);
    const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { geo: leafShape, map: t }; }

export const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

/* real little flames: x, y, z, size, phase, and the moment each one is lit (0 to 1) */
export function flames(list, mirror = false) {
  const n = list.length, p = new Float32Array(n * 3), a = new Float32Array(n * 3); list.forEach((f, i) => { p.set([f[0], f[1], f[2]], i * 3); a.set([f[3], f[4] ?? rnd() * 9, f[5] ?? 0], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 3));
  const u = { t: { value: 0 }, px: { value: 1 }, lit: { value: 1.2 }, col: { value: new THREE.Color(1, 1, 1) }, fade: { value: 1 } };
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, defines: mirror ? { MIRROR: 1 } : {},
    vertexShader: `attribute vec3 a;uniform float t,px,lit;varying float s,ph;void main(){s=smoothstep(a.z-.001,a.z+.035,lit);ph=a.y;vec3 q=position;q.y+=a.x*.3*s;
     #ifdef MIRROR
     q.y=-q.y;
     #endif
     vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(900.,px*a.x*2.6*s/-m.z);}`,
    fragmentShader: `uniform float t,fade;uniform vec3 col;varying float s,ph;void main(){vec2 u=gl_PointCoord;float y=1.-u.y,x=u.x-.5;
     #ifdef MIRROR
     y=u.y;x+=sin(u.y*40.+t*3.+ph)*.03;
     #endif
     float f=clamp((y-.27)/.5,0.,1.);x+=sin(f*5.-t*7.+ph*3.)*.05*f*f+sin(t*2.3+ph)*.012*f;float w=.105*pow(f,.42)*pow(1.-f,.95)*2.;float d=step(.27,y)*step(y,.77)*smoothstep(1.,.25,abs(x)/max(w,.001));
     vec3 c=mix(vec3(1.,.3,.04),vec3(1.,.72,.3),d*(1.-f*.6));float h=length(vec2(x,(y-.45)*.9));vec3 k=c*d*1.55+vec3(1.,.45,.14)*(exp(-h*h*46.)*.42+exp(-h*9.)*.22)*smoothstep(.5,.3,h);
     #ifdef MIRROR
     k*=.35;
     #endif
     gl_FragColor=vec4(k*col*fade,s);}` })); o.frustumCulled = false; o.renderOrder = 7; o.userData.u = u; return o;
}

/* n points spread evenly over a sculpture, for the swarms of light */
export function scatter(g, n) { const p = g.attributes.position, c = g.attributes.tint, I = g.index.array, A = V(), B = V(), C = V(), cum = []; let sum = 0; for (let i = 0; i < I.length; i += 3) { A.fromBufferAttribute(p, I[i]); B.fromBufferAttribute(p, I[i + 1]); C.fromBufferAttribute(p, I[i + 2]); sum += B.sub(A).cross(C.sub(A)).length(); cum.push(sum); }
  const out = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = rnd() * sum; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = lo + hi >> 1; cum[m] < r ? lo = m + 1 : hi = m; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const k = lo * 3; for (let q = 0; q < 3; q++) { const f = j => p.array[I[k + j] * 3 + q]; out[i * 3 + q] = f(0) * (1 - u - v) + f(1) * u + f(2) * v; col[i * 3 + q] = (c.array[I[k] * 4 + q] / 255) ** 2.2; } } return { p: out, c: col }; }

export function createEngine(canvas, small) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const env = new THREE.Scene(); env.background = new THREE.Color(.11, .1, .13);
  const card = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  card('#ffac66', 9, -1, 1, -7, 9, 3); card('#8fb0ff', 1.8, 6, 5, 4, 8, 4); card('#ffdcb4', 2.2, -4, 7, 3, 6, 5); card('#c0703a', .8, 0, -5, 0, 12, 12); card('#fff0d8', 3, 4, 1.5, 6, 1.4, 4);
  const environment = new THREE.PMREMGenerator(R).fromScene(env, .03).texture;
  const S0 = new THREE.Scene(), C0 = new THREE.PerspectiveCamera();
  const comp = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 })), pass = new RenderPass(S0, C0); comp.addPass(pass);
  comp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D tDiffuse;void main(){vec3 k=texture2D(tDiffuse,u).rgb;if(!(k.r>=0.&&k.g>=0.&&k.b>=0.))k=vec3(0.);gl_FragColor=vec4(min(k,vec3(24.)),1.);}' })); // keeps one bad pixel from spreading through the glow
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .7, .82); comp.addPass(bloom); comp.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, cool: { value: 0 }, flash: { value: 0 }, sun: { value: new THREE.Vector3() }, asp: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,cool,flash,asp;uniform vec3 sun;float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
     void main(){vec2 c=u-.5;vec3 k=texture2D(tDiffuse,u).rgb;float ab=.0016*dot(c,c)*4.+flash*.006;k.r=texture2D(tDiffuse,u+c*ab).r;k.b=texture2D(tDiffuse,u-c*ab).b;
      ${small ? '' : `if(sun.z>.01){vec2 d=(sun.xy-u)/22.;vec2 q=u+d*r(u+t);vec3 g=vec3(0.);float w=1.;for(int i=0;i<20;i++){vec3 s=texture2D(tDiffuse,clamp(q,0.,1.)).rgb;g+=max(s-.72,0.)*w;w*=.94;q+=d;}k+=g*vec3(1.,.66,.34)*.05*sun.z;}`}
      float l=dot(k,vec3(.3,.59,.11));k=mix(k,mix(vec3(l),k,.62)*vec3(.9,1.,1.08),cool*.7);k=mix(k,k*k*(3.-2.*k),.22);
      k*=mix(vec3(1.),vec3(.62,.44,.46),smoothstep(.42,1.1,length(c*vec2(min(asp,1.35),1.)*1.25)));k+=(r(u+fract(t))-.5)*.035;k+=flash*vec3(1.,.97,.9);gl_FragColor=vec4(k,1.);}` }); comp.addPass(grade);


  const E = { R, small, environment, W: 1, H: 1, px: 1, asp: 1, bloom, comp, T: 0, ptr: { x: 0, y: 0, sx: 0, sy: 0 }, onresize: [] };
  E.resize = () => { E.W = innerWidth; E.H = innerHeight; E.asp = E.W / E.H; E.tall = E.asp < 1; R.setPixelRatio(ratio); R.setSize(E.W, E.H, false); comp.setPixelRatio(ratio); comp.setSize(E.W, E.H); bloom.resolution.set(E.W / 2, E.H / 2); E.px = E.H * ratio; grade.uniforms.asp.value = E.asp; E.onresize.forEach(f => f()); };
  E.resize(); addEventListener('resize', E.resize);
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { E.ptr.x = e.clientX / E.W * 2 - 1; E.ptr.y = e.clientY / E.H * 2 - 1; } }, { passive: true });
  // places the camera, keeps the subject clear of the text, and pulls back on tall screens
  E.aim = (C, pos, tgt, fov, s = [0, 0], k = 1.3, sway = 1) => {
    const { ptr } = E; if (E.tall) { pos.sub(tgt).multiplyScalar(mix(1, k, clamp((1 - E.asp) / .5))).add(tgt); fov *= 1.12; } const d = pos.distanceTo(tgt);
    C.position.set(pos.x + (ptr.sx * .03 + Math.sin(E.T * .3) * .004) * d * sway, pos.y + (-ptr.sy * .014 + Math.sin(E.T * .37) * .003) * d * sway, pos.z); C.fov = fov; C.lookAt(tgt);
    C.setViewOffset(E.W, E.H, E.tall ? 0 : -s[0] * clamp((E.asp - 1) / .55) * E.W, E.tall ? s[1] * E.H : 0, E.W, E.H); C.updateMatrixWorld(); };
  let slow = 0, frames = 0;
  E.draw = (S, C, dt, o = {}, still) => {
    pass.scene = S; pass.camera = C; const u = grade.uniforms; u.t.value = E.T % 97; u.cool.value = o.cool || 0; u.flash.value = o.flash || 0; o.sun ? u.sun.value.copy(o.sun) : u.sun.value.set(0, 0, 0); bloom.strength = o.bloom ?? .4; R.toneMappingExposure = o.exposure ?? 1; comp.render(dt);
    if (!still) { frames++; slow += dt; if (frames === 50) { if (slow / 50 > .03 && ratio > .8) { ratio = Math.max(.75, ratio * .82); E.resize(); } frames = 0; slow = 0; } } };
  E.tick = dt => { E.T += dt; E.ptr.sx += (E.ptr.x - E.ptr.sx) * .05; E.ptr.sy += (E.ptr.y - E.ptr.sy) * .05; };
  return E;
}
