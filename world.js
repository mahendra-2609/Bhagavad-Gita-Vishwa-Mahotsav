// The 3D world: battlefield, chariot, armies, arrows, universal form, globe and lamps.
import * as THREE from 'three';
import { sculptMaterial } from './sculpt.js';
import { V, clamp, mix, ss, random, NOISE, need, shape, bytes, lonlat, makeSky, petals, featherParts, palmLeaf, soft } from './engine.js';
const rnd = random(18);

/* Camera keys. b = scene number plus progress through it, p = position, t = target,
   s = how far the subject sits from centre (landscape x, portrait y), k = pull-back on tall screens. */
const CAM = [
  { b: 0, p: [7.5, 1.0, 17], t: [1.9, 3.0, 0], f: 34, s: [.2, .17], k: 1.35 },
  { b: .75, p: [4.5, 1.5, 15], t: [1.9, 3.0, 0], f: 34, s: [.17, .17], k: 1.35 },
  { b: 1.25, p: [-7, 13, 40], t: [1, 1.5, -14], f: 44, s: [0, .12], k: 1.25 },
  { b: 1.8, p: [-19, 6.5, 33], t: [0, 3, -10], f: 45, s: [0, .12], k: 1.2 },
  { b: 2.3, p: [-19, 2.6, 24], t: [2, 3.4, -3], f: 46, s: [.05, .1], k: 1.0 },
  { b: 2.85, p: [-10, 2.6, 15.5], t: [1.5, 3.4, 0], f: 42, s: [.08, .1], k: 1.15 },
  { b: 3.3, p: [-5.5, 4.6, 11.5], t: [1.5, 3.0, 0], f: 38, s: [.15, .14], k: 1.35 },
  { b: 3.85, p: [4.4, 3.4, 8.6], t: [.4, 2.7, 0], f: 34, s: [.17, .14], k: 1.5 },
  { b: 4.25, p: [1.7, 2.2, 2.5], t: [-.36, 2.02, 0], f: 30, s: [.19, .15], k: 1.4 },
  { b: 4.8, p: [1.2, 2.05, 1.95], t: [-.3, 2.06, 0], f: 29, s: [.2, .15], k: 1.4 },
  { b: 5.25, p: [-1.2, 2.6, 2.75], t: [.5, 2.55, 0], f: 31, s: [.2, .15], k: 1.4 },
  { b: 5.6, p: [-.95, 2.75, 2.05], t: [.5, 2.68, 0], f: 30, s: [.2, .15], k: 1.4 },
  { b: 5.95, p: [-.4, 2.5, 6], t: [.15, 2.4, 0], f: 34, s: [.14, .14], k: 1.4 },
  { b: 6.1, p: [-3, 3.0, 11.6], t: [.2, 2.75, 0], f: 36, s: [.17, .16], k: 1.4 },
  { b: 6.95, p: [3, 3.6, 11.6], t: [.2, 2.75, 0], f: 36, s: [.17, .16], k: 1.4 },
  { b: 7.25, p: [0, 1.5, 24], t: [0, 14, -30], f: 48, s: [0, .02], k: 1.1 },
  { b: 7.85, p: [0, 9, 13], t: [0, 27, -46], f: 46, s: [.12, .1], k: 1.15 },
  { b: 8.25, p: [0, 24, 4], t: [0, 24, -46], f: 38, s: [.16, .17], k: 1.35 },
  { b: 8.9, p: [0, 24, 6], t: [0, 24, -46], f: 38, s: [.16, .17], k: 1.35 },
  { b: 9.4, p: [0, 5.5, 4], t: [0, 6, -46], f: 44, s: [0, 0], k: 1 },
  { b: 10, p: [0, 3.2, -4], t: [0, 7, -46], f: 44, s: [0, 0], k: 1 }];
const curve = (get, b) => {
  let i = 0; while (i < CAM.length - 2 && b > CAM[i + 1].b) i++;
  const a = CAM[i], c = CAM[i + 1], h = c.b - a.b, t = clamp((b - a.b) / h), z = CAM[Math.max(0, i - 1)], e = CAM[Math.min(CAM.length - 1, i + 2)];
  const va = get(a), vc = get(c), m0 = i ? (vc - get(z)) / (c.b - z.b) * h : 0, m1 = i < CAM.length - 2 ? (get(e) - va) / (e.b - a.b) * h : 0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * va + (t3 - 2 * t2 + t) * m0 * .7 + (3 * t2 - 2 * t3) * vc + (t3 - t2) * m1 * .7;
};
/* Mood keys: sky top, sky mid, horizon, sun, fog density, sun strength, fill strength, exposure, stars, coolness */
const MOOD = [
  { b: 0, top: '#0c1030', mid: '#5b3150', hor: '#f0793a', sun: '#ffb066', fog: .0125, S: 3.2, F: 1.0, e: 1.0, st: .5, c: 0 },
  { b: 1.2, top: '#1c2a55', mid: '#a5604f', hor: '#ffae62', sun: '#ffc27c', fog: .0062, S: 3.6, F: 1.5, e: 1.0, st: .1, c: 0 },
  { b: 2.4, top: '#3b2a3e', mid: '#b2572f', hor: '#ff9a4c', sun: '#ffb468', fog: .013, S: 4.6, F: 1.5, e: 1.0, st: 0, c: 0 },
  { b: 3.12, top: '#16375a', mid: '#3f7488', hor: '#f2b983', sun: '#ffd09a', fog: .0085, S: 3.6, F: 1.7, e: 1.0, st: 0, c: .75 },
  { b: 4.4, top: '#142a4c', mid: '#50708a', hor: '#f3b985', sun: '#ffd3a0', fog: .011, S: 4.2, F: 2.1, e: 1.0, st: .1, c: .8 },
  { b: 5.4, top: '#123050', mid: '#8f7a78', hor: '#ffc98c', sun: '#ffd9a4', fog: .011, S: 4.6, F: 2.6, e: 1.05, st: .1, c: .3 },
  { b: 6.4, top: '#0d1a3c', mid: '#5a3e66', hor: '#e98a55', sun: '#ffc080', fog: .013, S: 3.6, F: 2.0, e: 1.0, st: .5, c: .1 },
  { b: 7.2, top: '#04040f', mid: '#0a0a22', hor: '#1c1538', sun: '#ffa060', fog: .022, S: 0, F: .5, e: 1.0, st: 1, c: 0 },
  { b: 9, top: '#04040f', mid: '#0a0a24', hor: '#1a1636', sun: '#ff9a50', fog: .02, S: 0, F: .4, e: 1.0, st: 1, c: 0 },
  { b: 9.6, top: '#0f1236', mid: '#4e2a55', hor: '#e8743c', sun: '#ffb066', fog: .008, S: 1, F: .6, e: 1.0, st: .6, c: 0 }];
for (const m of MOOD) for (const k of ['top', 'mid', 'hor', 'sun']) m[k] = new THREE.Color(m[k]);

export const HOME = 'krishna krishnaHead arjuna arjunaHead horseA horseB car wheel bow s0 s1 s2 s0l s1l s2l horseLo elephant vishwa land joints'.split(' ');
export async function home(E, { chapters, countries }) {
  const M = await need(HOME), R = E.R, small = E.small, shapes = {}; for (const n of HOME) if (M[n].i) shapes[n] = await shape(n); const G = n => shapes[n];
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(36, 1, .08, 1400);
  S.fog = new THREE.FogExp2('#f0793a', .01);
  const tick = () => new Promise(r => setTimeout(r, 0));

  /* sky */
  const sunDir = V(-.06, .075, -1).normalize();
  const sky = makeSky(sunDir); S.add(sky);

  S.environment = E.environment; S.environmentIntensity = .8;

  /* lights */
  const sunL = new THREE.DirectionalLight('#ffb066', 4); sunL.position.set(-9, 13, -26); sunL.castShadow = true; sunL.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sunL.shadow.camera, { left: -11, right: 11, top: 12, bottom: -9, near: 1, far: 70 }); sunL.shadow.bias = -.0006; sunL.shadow.normalBias = .035; S.add(sunL);
  const fill = new THREE.DirectionalLight('#ffd9b8', 1.4); fill.position.set(-6, 7, 14); S.add(fill);
  const cool = new THREE.DirectionalLight('#7fa6ff', .9); cool.position.set(12, 4, 6); S.add(cool);
  const aura = new THREE.PointLight('#ffcf8a', 0, 9, 1.6); aura.position.set(.2, 2.6, 1.1); S.add(aura);

  /* ground */
  const earth = new THREE.Group(); S.add(earth);
  const gMat = new THREE.MeshStandardMaterial({ color: '#8a6244', roughness: .96, metalness: 0, envMapIntensity: .25 });
  gMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;' + NOISE)
      .replace('#include <map_fragment>', `float n1=fbm(wp.xz*.09),n2=fbm(wp.xz*1.4),n3=ns(wp.xz*vec2(16.,24.));
        float rut=min(abs(abs(wp.z)-1.),1.)*step(wp.x,1.);float tr=smoothstep(.22,.05,abs(abs(wp.z)-1.))*smoothstep(1.,-1.,wp.x)*smoothstep(-60.,-4.,wp.x);
        diffuseColor.rgb*=(.52+.75*n1)*(.72+.5*n2)*(.88+.24*n3);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5,tr);`)
      .replace('#include <normal_fragment_maps>', `{float e=.05;vec2 q=wp.xz*2.2;float a=fbm(q);vec2 g=vec2(fbm(q+vec2(e,0.))-a,fbm(q+vec2(0.,e))-a)/e;float fd=1./(1.+length(vViewPosition)*.03);normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz*.55*fd);}`);
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), gMat); ground.receiveShadow = true; earth.add(ground);

  /* chariot and figures */
  const body = sculptMaterial(), hero = [body]; const mesh = (g, m = body, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
  const rath = new THREE.Group(); rath.rotation.y = Math.PI / 2; earth.add(rath);
  rath.add(mesh(G('car'))); const wg = G('wheel'); const wheels = [-1, 1].map(s => { const w = mesh(wg); w.position.set(s * 1.02, .86, -.15); rath.add(w); return w; }); await tick();
  const hA = G('horseA'), hB = G('horseB'); const horses = [[-1.22, hA], [-.42, hB], [.42, hA], [1.22, hB]].map(([x, g], i) => { const h = mesh(g); h.position.set(x, 0, 3.05 + (i % 3 ? .1 : -.06)); h.rotation.y = (i - 1.5) * -.025; h.scale.setScalar(.97 + .02 * (i % 2)); rath.add(h); return h; }); await tick();
  const j = i => V(...M.joints.j.slice(i * 3, i * 3 + 3));
  const figure = (b, h, o, face) => { const g = new THREE.Group(); g.add(mesh(G(b))); const m = sculptMaterial({ face }); hero.push(m); const hd = mesh(G(h), m); hd.matrixAutoUpdate = false; hd.matrix.makeBasis(j(o + 1), j(o + 2), j(o + 3)).scale(V(1.12, 1.12, 1.12)).setPosition(j(o)); g.add(hd); g.userData.head = hd; return g; };
  const krishna = figure('krishna', 'krishnaHead', 1, 1); krishna.position.set(0, 1.19, .62); krishna.rotation.y = Math.PI - .12; krishna.scale.setScalar(.95); rath.add(krishna); await tick();
  const arjuna = figure('arjuna', 'arjunaHead', 5, 2); arjuna.position.set(0, 1.17, -.42); arjuna.rotation.y = .08; rath.add(arjuna);
  const bow = mesh(G('bow')); bow.position.set(.6, 1.95, -.72); bow.rotation.set(-.32, .5, .12); bow.scale.setScalar(.98); rath.add(bow); await tick();

  { const { g, m } = featherParts();
    for (const [rx, rz, s] of [[-.05, -.2, 1], [-.12, -.5, .8]]) { const f = new THREE.Mesh(g, m); f.position.set(.112, .09, .04); f.rotation.set(rx, 1.0, rz); f.scale.setScalar(s); f.castShadow = true; krishna.userData.head.add(f); } }

  /* silk that moves with the wind, and stops with time */
  const wind = { value: 0 };
  const silk = (pts, w0, w1, col, edge, parent, amp = .1) => {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = 70, k = 10, pos = [], c = [], t = [], idx = [], A = new THREE.Color(col), B = new THREE.Color(edge);
    for (let i = 0; i <= n; i++) { const u = i / n, p = cv.getPoint(u), tg = cv.getTangent(u), w = V(...w0).lerp(V(...w1), u); w.addScaledVector(tg, -w.dot(tg)).normalize(); const nn = tg.clone().cross(w); for (let q = 0; q <= k; q++) { const v = q / k * 2 - 1, f = Math.sin(v * 9 + u * 3) * .012; pos.push(p.x + w.x * v * .1 + nn.x * f, p.y + w.y * v * .1 + nn.y * f, p.z + w.z * v * .1 + nn.z * f); const cc = Math.abs(v) > .79 || u > .965 ? B : A; c.push(cc.r, cc.g, cc.b); t.push(u); } }
    for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) { const a = i * (k + 1) + q, b = a + k + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .5, metalness: .15 });
    m.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT;uniform float wind;').replace('#include <begin_vertex>', `vec3 transformed=position;float ff=smoothstep(.45,1.,aT);transformed+=vec3(sin(aT*9.-wind*3.1),cos(aT*11.-wind*3.7),sin(aT*7.-wind*2.6+1.))*ff*${amp.toFixed(3)};`); };
    const o = new THREE.Mesh(g, m); o.castShadow = true; parent.add(o); hero.push(m);
  };
  silk([[-.3, .98, .2], [-.345, 1.2, .08], [-.31, 1.26, -.1], [-.14, 1.2, -.24], [.12, 1.17, -.24], [.3, 1.2, -.12], [.37, 1.1, .02], [.42, .98, -.2], [.62, .9, -.5], [.72, 1.05, -.9], [1.0, .98, -1.25]], [0, .5, 1], [.2, 1, .3], '#a81f16', '#e8b04a', krishna, .1);
  silk([[-.28, .4, .22], [-.33, .56, .1], [-.27, .62, -.1], [-.08, .58, -.2], [.14, .58, -.2], [.3, .58, -.04], [.35, .42, .06], [.42, .3, -.12], [.6, .32, -.4], [.7, .5, -.7]], [0, .5, 1], [.3, 1, .2], '#1c5f63', '#e8b04a', arjuna, .07);
  { // chariot flag
    const g = new THREE.PlaneGeometry(2.1, 1.05, 36, 12); const p = g.attributes.position, c = [], A = new THREE.Color('#c22a14'), B = new THREE.Color('#f0b440'); for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1.05) / 2.1, v = p.getY(i); p.setX(i, u * 2.1); p.setY(i, v * (1 - u * .92)); const e = Math.abs(v) > .42 || (Math.hypot(u * 2.1 - .5, v * .92) < .23 && Math.hypot(u * 2.1 - .5, v * .92) > .16) || Math.hypot(u * 2.1 - .5, v * .92) < .08; const q = e ? B : A; c.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .7, emissive: '#5a1208', emissiveIntensity: .5 }); m.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.z+=sin(position.x*3.4-wind*5.)*.17*position.x;transformed.y+=sin(position.x*2.3-wind*4.)*.05*position.x-position.x*.06;'); };
    const f = new THREE.Mesh(g, m); f.position.set(0, 5.95, -1.33); f.rotation.y = Math.PI / 2 + .25; rath.add(f); hero.push(m); }
  { // reins
    const m = new THREE.MeshStandardMaterial({ color: '#7c1d12', roughness: .6 }); hero.push(m); const from = V(-.27, 2.2, .45); for (const h of horses) { const to = V(h.position.x, 1.78, h.position.z + 1.3), mid = from.clone().lerp(to, .5); mid.y -= .16; const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, to), 24, .011, 5), m); rath.add(r); } }
  await tick();

  /* armies */
  const aMat = sculptMaterial({ army: true, env: .5, rim: 1.1 }); const armies = new THREE.Group(); earth.add(armies);
  const sides = [-1, 1].map(s => { const g = new THREE.Group(); armies.add(g); return g; });
  const place = (geo, list, kind, scale = 1, dy = 0) => { for (const s of [0, 1]) { const L = list.filter(e => e.s === s); if (!L.length) continue; const im = new THREE.InstancedMesh(geo, aMat, L.length), w = new Float32Array(L.length * 4), o = new THREE.Object3D(); L.forEach((e, i) => { o.position.set((s ? 1 : -1) * e.x, dy, e.z); o.rotation.y = (s ? -1 : 1) * Math.PI / 2 + (rnd() - .5) * .35; o.scale.setScalar(scale * (.94 + rnd() * .13)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); w.set([rnd() * 6.28, 7 + rnd() * 3, s, kind], i * 4); });
    const g2 = geo.clone(); g2.setAttribute('aWho', new THREE.InstancedBufferAttribute(w, 4)); im.geometry = g2; im.frustumCulled = false; sides[s].add(im); } };
  const line = (n, x0, x1, z0, z1, gap) => { const a = []; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * Math.pow(rnd(), 1.4), z = z0 + (z1 - z0) * rnd(); a.push({ x, z, s: i % 2 }); } return a; };
  const ranks = (n, o) => { const a = [], per = Math.ceil(Math.sqrt(n / 2 * .62)); for (let i = 0; i < n; i++) { const k = i >> 1, c = k % per, w = Math.floor(k / per), sp = small ? 2.9 : 1.75; a.push({ x: 5 + c * sp + Math.floor(c / 9) * 3 + o * .55 + rnd() * .5, z: 21 - w * sp - Math.floor(w / 12) * 4 - o * .5 + rnd() * .5, s: i % 2 }); } return a; };
  const nr = small ? 60 : 150, fr = small ? 420 : 1700;
  for (const [n, k] of [['s0', 0], ['s1', 0], ['s2', 0]]) { place(G(n), line(nr, 0, 7, -24, 14), k); place(G(n + 'l'), ranks(fr, k), k); }
  const el = line(small ? 14 : 34, 6, 80, -110, -10); place(G('elephant'), el, 3, 1.1);
  const hl = line(small ? 40 : 120, 2, 70, -90, 12); place(G('horseLo'), hl, 1); place(G('s1l'), hl.map(e => ({ ...e })), 2, 1, .72);
  { // banners
    const n = small ? 70 : 170, L = line(n, 3, 90, -120, 14), pole = new THREE.CylinderGeometry(.03, .04, 6, 5).translate(0, 3, 0), cl = new THREE.PlaneGeometry(1.7, .95, 10, 3).translate(.85, 5.4, 0); { const p = cl.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 5.4 + (p.getY(i) - 5.4) * (1 - p.getX(i) / 1.7 * .75)); }
    const pm = new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: .8 }), cm = new THREE.MeshStandardMaterial({ side: 2, roughness: .8 }); cm.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.z+=sin(position.x*4.-wind*5.+instanceMatrix[3].x*3.)*.16*position.x;'); };
    const cols = [['#d8481c', '#e8a02c', '#f2e2c0'], ['#23346e', '#6b1f4a', '#1d5a5c']].map(a => a.map(c => new THREE.Color(c)));
    for (const s of [0, 1]) { const q = L.filter(e => e.s === s), a = new THREE.InstancedMesh(pole, pm, q.length), b = new THREE.InstancedMesh(cl, cm, q.length), o = new THREE.Object3D(); q.forEach((e, i) => { o.position.set((s ? 1 : -1) * e.x, 0, e.z); o.rotation.set((rnd() - .5) * .12, .3 + rnd() * .4, (rnd() - .5) * .12); o.scale.setScalar(.85 + rnd() * .5); o.updateMatrix(); a.setMatrixAt(i, o.matrix); b.setMatrixAt(i, o.matrix); b.setColorAt(i, cols[s][i % 3]); }); a.frustumCulled = b.frustumCulled = false; sides[s].add(a, b); } }
  await tick();

  /* arrows: real flight paths, one clock. When the clock stops, they hang. */
  const flight = { value: 0 }, fall = { value: 0 }, arrowOn = { value: 0 };
  { const parts = [new THREE.CylinderGeometry(.009, .009, 1, 5).rotateX(Math.PI / 2), new THREE.ConeGeometry(.03, .13, 4).rotateX(Math.PI / 2).translate(0, 0, .56)]; for (let i = 0; i < 3; i++) parts.push(new THREE.PlaneGeometry(.05, .17).rotateX(Math.PI / 2).translate(.03, 0, -.41).rotateZ(i * 2.094));
    const pos = [], nor = [], col = [], idx = []; const cc = [new THREE.Color('#6b4426'), new THREE.Color('#d9dbe2'), ...Array(3).fill(new THREE.Color('#d8401c'))]; let o = 0; parts.forEach((g, i) => { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let q = 0; q < g.attributes.position.count; q++) col.push(cc[i].r, cc[i].g, cc[i].b); for (const x of g.index.array) idx.push(x + o); o += g.attributes.position.count; });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const n = small ? 480 : 1100, a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, near = i % 3 < 2; a.set([s * (near ? 24 + rnd() * 12 : 40 + rnd() * 25), 1.4 + rnd() * .8, near ? -7 + rnd() * 21 : -70 + rnd() * 74, rnd()], i * 4); const flat = i % 5 < 2, T = flat ? 1.05 + rnd() * .75 : 2.2 + rnd() * 1.6; if (flat) a.set([s * (20 + rnd() * 10), 1.2 + rnd() * 2.6, -9 + rnd() * 21, rnd()], i * 4); b.set([-s * (44 + rnd() * 26) / T, 4.9 * T, (rnd() - .5) * 3, T], i * 4); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .45, metalness: .35, envMapIntensity: 1.3 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { flight, fall, arrowOn });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aA,aB;uniform float flight,fall,arrowOn;mat3 arM;vec3 arP;
        void arrow(){float t=fract(aA.w+flight/aB.w)*aB.w;vec3 v=vec3(aB.x,aB.y-9.8*t,aB.z);arP=aA.xyz+vec3(aB.x*t,aB.y*t-4.9*t*t,aB.z*t);vec3 f=normalize(v),r=normalize(cross(vec3(0,1,0),f));arM=mat3(r,cross(f,r),f);
         float e=smoothstep(0.,1.,clamp(fall*1.6-aA.w*.6,0.,1.));arP.y-=e*e*(arP.y+1.);}`)
        .replace('#include <beginnormal_vertex>', 'arrow();vec3 objectNormal=arM*normal;')
        .replace('#include <begin_vertex>', `float cd=distance(arP,cameraPosition);vec2 ch=(arP.xz-vec2(1.6,0.))/vec2(5.2,2.6);float keep=step(1.,length(ch)+max(0.,arP.y-5.2)*.5);
          float sz=arrowOn*smoothstep(.7,2.2,cd)*keep;vec3 transformed=arP+arM*(position*vec3(1.5+cd*.014,1.5+cd*.014,1.15)*sz);`); };
    const o2 = new THREE.Mesh(g, m); o2.frustumCulled = false; earth.add(o2); }

  /* soft dust, embers and petals */
  const dustU = { t: { value: 0 }, map: { value: soft }, amt: { value: 0 }, col: { value: new THREE.Color() }, px: { value: 1 } };
  { const n = small ? 170 : 420, p = new Float32Array(n * 3), q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([(rnd() - .5) * 130, .3 + rnd() * rnd() * 7, 16 - rnd() * 90], i * 3); q.set([rnd(), rnd()], i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 2));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: dustU, vertexShader: 'attribute vec2 q;uniform float t,px;varying float a;void main(){vec3 p=position;p.x+=sin(t*.25+q.x*20.)*4.;p.y+=sin(t*.2+q.y*20.)*.6;vec4 m=modelViewMatrix*vec4(p,1.);a=(.35+.65*q.y)*smoothstep(4.,16.,-m.z);gl_PointSize=min(700.,px*(7.+9.*q.x)/-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform sampler2D map;uniform vec3 col;uniform float amt;varying float a;void main(){gl_FragColor=vec4(col,texture2D(map,gl_PointCoord).a*a*amt);\n#include <colorspace_fragment>\n}' })); o.frustumCulled = false; o.renderOrder = 5; earth.add(o); }
  const moteU = { t: { value: 0 }, amt: { value: 1 }, px: { value: 1 }, col: { value: new THREE.Color('#ffcf8a') } };
  { const n = small ? 380 : 900, p = new Float32Array(n * 3), q = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([(rnd() - .5) * 30, rnd() * 9, (rnd() - .35) * 24], i * 3); q[i] = rnd(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 1));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: moteU, vertexShader: 'attribute float q;uniform float t,px;varying float a;void main(){vec3 p=position;p+=vec3(sin(t*.5+q*40.),sin(t*.4+q*70.),cos(t*.45+q*30.))*.5;vec4 m=modelViewMatrix*vec4(p,1.);a=(.3+.7*fract(q*17.))*smoothstep(.4,2.,-m.z);gl_PointSize=min(14.,px*(.016+.03*q)/-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 col;uniform float amt;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col*1.6,smoothstep(.5,.0,d)*a*amt);}' })); o.frustumCulled = false; earth.add(o); }
  const petal = petals(small), petalU = petal.userData.u; S.add(petal);
  await tick();

  /* eighteen palm-leaf chapters */
  const leaves = new THREE.Group(); leaves.position.set(.2, 0, 0); S.add(leaves);
  const folios = chapters.map((c, i) => { const { geo: leafGeo, map: t } = palmLeaf(c, i);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: .62, emissive: '#ffb75e', emissiveMap: t, emissiveIntensity: .1, transparent: true }); const o = new THREE.Mesh(leafGeo, m); leaves.add(o); return o; });
  await tick();

  /* one swarm of light: stars, the universal form, the globe, the lamps */
  const vb = bytes(M.vishwa), vp = new Uint16Array(vb, 0, M.vishwa.v * 4), vc = new Uint8Array(vb, M.vishwa.v * 8), land = new Int16Array(bytes(M.land)), nl = M.land.v;
  const N = small ? 30000 : 56000, GC = V(0, 24, -46), GR = 13, H = 21;
  const ll = lonlat;
  const swU = { m: { value: 0 }, t: { value: 0 }, px: { value: 1 }, on: { value: 0 }, rot: { value: new THREE.Matrix3() }, gc: { value: GC }, amt: { value: 1 } };
  { const A = new Float32Array(N * 3), B = new Float32Array(N * 3), D = new Float32Array(N * 3), E = new Float32Array(N * 3), c = new Float32Array(N * 4), q = new Float32Array(N), lo = M.vishwa.lo, hi = M.vishwa.hi, col = new THREE.Color();
    for (let i = 0; i < N; i++) { const a = rnd() * 6.283, r = 6 + rnd() * 60; A.set([Math.cos(a) * r, rnd() * 34 - 1, -20 + Math.sin(a) * r * .7], i * 3);
      const ring = i % 100 < 9; if (ring) { const an = rnd() * 6.283, k = i % 3, rr = [11.5, 14.6, 18.6][k] + (Math.pow(rnd(), 3) * 3.2 * Math.abs(Math.sin(an * [9, 18, 27][k] / 2))); B.set([Math.cos(an) * rr, 1.62 * H + Math.sin(an) * rr, -49], i * 3); col.set('#ffa040'); c.set([col.r, col.g, col.b, .5], i * 4); }
      else { const e = i; B.set([(lo[0] + vp[e * 4] / 65535 * (hi[0] - lo[0])) * H, (lo[1] + vp[e * 4 + 1] / 65535 * (hi[1] - lo[1])) * H, -46 + (lo[2] + vp[e * 4 + 2] / 65535 * (hi[2] - lo[2])) * H], i * 3); col.setRGB(vc[e * 4] / 255, vc[e * 4 + 1] / 255, vc[e * 4 + 2] / 255, THREE.SRGBColorSpace); c.set([col.r * 1.5 + .05, col.g * 1.45 + .035, col.b * 1.5 + .05, vc[e * 4 + 3] / 150], i * 4); }
      const p = i % 5 ? ll(land[(i % nl) * 2] / 100 + (rnd() - .5) * 1.4, land[(i % nl) * 2 + 1] / 100 + (rnd() - .5) * 1.4, GR * (1 + (i % 7 ? 0 : rnd() * .012))) : (() => { const z = rnd() * 2 - 1, an = rnd() * 6.283, s = Math.sqrt(1 - z * z), r = GR * (i % 10 ? 1.0 : 1.12 + rnd() * .9); return V(s * Math.cos(an) * r, z * r, s * Math.sin(an) * r); })(); D.set([p.x, p.y, p.z], i * 3);
      const up = i % 9 === 0, z = -6 - Math.pow(rnd(), 1.5) * 150, x = (rnd() - .5) * (34 + -z * 2.4); E.set([x, up ? 3 + rnd() * 26 : .25 + rnd() * .5, z], i * 3); q[i] = rnd(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('b', new THREE.BufferAttribute(B, 3)); g.setAttribute('d', new THREE.BufferAttribute(D, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 3)); g.setAttribute('c', new THREE.BufferAttribute(c, 4)); g.setAttribute('q', new THREE.BufferAttribute(q, 1));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: swU,
      vertexShader: `attribute vec3 b,d,e;attribute vec4 c;attribute float q;uniform float m,t,px,on;uniform mat3 rot;uniform vec3 gc;varying vec4 v;
       float st(float a){return smoothstep(0.,1.,clamp((m-a)*1.5-q*.5,0.,1.));}
       void main(){float k1=st(0.),k2=st(1.),k3=st(2.);vec3 gd=rot*d;vec3 br=b+vec3(0.,sin(t*.6+b.x*.1)*.12,0.);vec3 p=mix(position,br,k1);p=mix(p,gd+gc,k2);vec3 ee=e+vec3(sin(t*.3+q*30.)*.3,e.y>2.5?sin(t*.25+q*20.)*1.2:sin(e.x*.3+e.z*.2+t*.8)*.12,0.);p=mix(p,ee,k3);
        float w=sin(k1*3.1416)*(1.-k2)+sin(k2*3.1416)+sin(k3*3.1416);float a=q*43.+t*.25;p+=vec3(sin(a+p.y*.12),cos(a*1.3+p.x*.1),sin(a*.7+p.y*.1))*w*5.;
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float tw=.7+.3*sin(t*(1.+q*3.)+q*90.);
        float face=mix(1.,smoothstep(-.12,.35,dot(normalize(gd),normalize(cameraPosition-gc))),k2*(1.-k3));bool isl=mod(floor(q*1e5),5.)>0.;
        vec3 g=mix(vec3(1.,.55,.18),vec3(1.,.8,.45),q);vec3 cc=mix(vec3(1.,.72,.42),c.rgb,k1);cc=mix(cc,g*.85,k2);cc=mix(cc,mix(vec3(1.,.42,.1),vec3(1.,.66,.26),q)*(e.y>2.5?1.3:.62),k3);
        float al=mix(.5*tw,min(1.,c.a*1.05+.06),k1);al=mix(al,.75*tw*face+.02,k2);al=mix(al,tw*mix(.3,1.,step(2.5,e.y)),k3);v=vec4(cc,al*on);
        float s=mix(.09,.19+.09*q,k1);s=mix(s,.12+.05*q,k2);s=mix(s,(e.y>2.5?.16:.09)+.12*q,k3);gl_PointSize=clamp(px*s/-mv.z,1.,26.);}`,
      fragmentShader: 'varying vec4 v;uniform float amt;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.08,d);gl_FragColor=vec4(v.rgb*(1.+a*.6),a*v.a*amt);}' }));
    o.frustumCulled = false; o.renderOrder = 6; S.add(o); }
  // country lamps and the threads from India
  const globe = new THREE.Group(); globe.position.copy(GC); S.add(globe); const lampM = new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(2.4, 1.3, .5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), hot = lampM.clone(); hot.color.set(4, 2.6, 1.4);
  const core = new THREE.Mesh(new THREE.SphereGeometry(GR * .985, 48, 32), new THREE.MeshBasicMaterial({ color: '#0b0a20', transparent: true, fog: false })); globe.add(core);
  const threadM = new THREE.LineBasicMaterial({ color: new THREE.Color(1.6, .7, .22), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const threadHot = threadM.clone(); threadHot.color.set(4, 2, .8); lampM.fog = hot.fog = false;
  const lamps = countries.map((c, i) => { const p = ll(c.at[0], c.at[1], GR * 1.01), s = new THREE.Sprite(lampM); s.position.copy(p); s.scale.setScalar(1.5); globe.add(s); let l = null; if (i) { const a = ll(countries[0].at[0], countries[0].at[1], GR * 1.01), pts = [], an = a.angleTo(p); for (let q = 0; q <= 48; q++) { const t = q / 48; pts.push(a.clone().multiplyScalar(Math.sin((1 - t) * an)).addScaledVector(p, Math.sin(t * an)).divideScalar(Math.sin(an)).multiplyScalar(1 + Math.sin(t * Math.PI) * an * .08)); } l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), threadM); globe.add(l); } return { s, l, c }; });
  // the light of a thousand suns, behind the universal form
  const suns = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float t,a;${NOISE} void main(){float r=length(u),g=atan(u.y,u.x);float n=pow(ns(vec2(g*9.+20.,t*.18)),2.)*.7+pow(ns(vec2(g*27.+90.,t*.3)),3.);float ray=n*smoothstep(1.,.12,r)*smoothstep(.03,.16,r);float ring=smoothstep(.012,.0,abs(r-.235))*.55+smoothstep(.006,.0,abs(r-.3))*.4+smoothstep(.006,0.,abs(r-.385))*.3;float core=exp(-r*r*40.)*.2+exp(-r*4.)*.17*smoothstep(1.,.5,r);gl_FragColor=vec4(mix(vec3(1.,.36,.12),vec3(1.,.78,.42),core*3.)*(core+ray*.42*smoothstep(.1,.34,r)+ring),a);}` }));
  suns.position.set(0, 1.62 * H, -54); suns.renderOrder = 4; S.add(suns);
  let picked = 0, spin = 0, spinTo = { lo: 78, la: 14 }, spinNow = { lo: 40, la: 10 };

  const resize = () => { dustU.px.value = moteU.px.value = swU.px.value = E.px; }; resize(); E.onresize.push(resize);

  const mood = { top: new THREE.Color(), mid: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color() }, tgt = V(), pos = V(), sp = V();
  const sunAt = V();
  let world = 0;

  /* One frame. b is the scene number with its progress, dt the seconds since the last frame. */
  function frame(b, dt, still) {
    const live = b < 2.9 ? 1 : 1 - ss(2.92, 3.08, b) * .985; const T = E.T, W = E.W, Hh = E.H, ptr = E.ptr; world += dt * live;
    const war = ss(1.55, 2.2, b), froze = ss(2.92, 3.08, b), cosmos = ss(6.85, 7.25, b), dissolve = ss(7.95, 8.25, b);
    // mood
    let i = 0; while (i < MOOD.length - 2 && b > MOOD[i + 1].b) i++; const a = MOOD[i], c = MOOD[i + 1], t = ss(a.b, c.b, b), L = k => mix(a[k], c[k], t); for (const k in mood) mood[k].lerpColors(a[k], c[k], t);
    const u = sky.material.uniforms; u.top.value.copy(mood.top); u.mid.value.copy(mood.mid); u.hor.value.copy(mood.hor); u.sun.value.copy(mood.sun); u.t.value = world; u.st.value = L('st'); u.S.value = L('S');
    S.fog.color.copy(mood.hor).lerp(mood.mid, .35); S.fog.density = L('fog'); sunL.color.copy(mood.sun); sunL.intensity = Math.max(L('S'), .9) * .95; fill.intensity = L('F') * .72; cool.intensity = .35 + L('c') * .7; S.environmentIntensity = .35 + L('F') * .27;
    aura.intensity = ss(4.0, 4.3, b) * (1 - ss(4.85, 5, b)) * 3.2 + ss(4.95, 5.3, b) * (1 - cosmos) * 3.4 + ss(7, 7.3, b) * (1 - dissolve) * 12;
    aura.position.set(b < 4.92 ? .75 : b < 7 ? -.55 : .2, b < 4.92 ? 2.2 : 2.6, b < 7 ? 1.35 : 1.1);
    // camera
    const tall = W / Hh < 1, g = f => curve(f, b); pos.set(g(k => k.p[0]), g(k => k.p[1]), g(k => k.p[2])); tgt.set(g(k => k.t[0]), g(k => k.t[1]), g(k => k.t[2])); let fov = g(k => k.f); const asp = W / Hh;
    if (tall) { const k = mix(1, g(k => k.k), clamp((1 - asp) / .5)); pos.sub(tgt).multiplyScalar(k).add(tgt); pos.y = Math.max(pos.y, .7); fov *= 1.12; }
    const dd = pos.distanceTo(tgt); pos.x += ptr.sx * dd * .025 + Math.sin(T * .3) * dd * .003; pos.y += -ptr.sy * dd * .012 + Math.sin(T * .37) * dd * .002; pos.y = Math.max(.55, pos.y);
    const sh = (1 - war * froze * 0) * war * (1 - froze) * .035; C.position.set(pos.x + (Math.random() - .5) * sh, pos.y + (Math.random() - .5) * sh, pos.z); C.fov = fov; C.lookAt(tgt);
    const sx = tall ? 0 : -g(k => k.s[0]) * clamp((asp - 1) / .55), sy = tall ? g(k => k.s[1]) : 0; C.setViewOffset(W, Hh, sx * W, sy * Hh, W, Hh); C.updateMatrixWorld();
    // battlefield
    earth.visible = b < 8.3; for (const m of hero) if (m.userData.u) m.userData.u.uFade.value = dissolve * 1.05; rath.visible = dissolve < .98; ground.visible = cosmos < .995; armies.visible = b < 7.1;
    const adv = mix(tall ? 8.6 : 17, tall ? 7.8 : 9.5, ss(1.5, 2.95, b)); sides[0].position.x = -adv; sides[1].position.x = adv; aMat.userData.u.uTime.value = world; aMat.userData.u.uCharge.value = war; wind.value = world;
    gMat.color.set('#8a6244').multiplyScalar(1 - cosmos * .97);
    flight.value = world; arrowOn.value = ss(1.95, 2.15, b) * (1 - ss(5.98, 6.15, b)); fall.value = ss(5.85, 6.12, b);
    dustU.t.value = world; dustU.amt.value = (.09 + war * .17) * (1 - ss(3, 4, b) * .55) * (1 - cosmos); dustU.col.value.copy(mood.hor).lerp(mood.mid, .3); moteU.t.value = world + T * .06; moteU.amt.value = (.45 + froze * .5) * (1 - dissolve);
    horses.forEach((h, i) => { h.position.y = Math.sin(world * 1.7 + i * 1.3) * .012; h.rotation.x = Math.sin(world * 1.1 + i * 2) * .008; });
    // chapters
    const cp = b - 6, on = ss(5.97, 6.1, b) * (1 - ss(6.93, 7.04, b)); leaves.visible = on > .001; if (leaves.visible) folios.forEach((o, i) => { const own = ss(i * .018, i * .018 + .28, cp + .02), an = i / 18 * 6.2832 + cp * 3.6 + T * .04, r = mix(1.5, tall ? 4.7 : 5.6, own), f = Math.cos(an); o.position.set(Math.sin(an) * r, 2.5 - f * 1.15 + Math.sin(an * 2 + T * .6) * .12, f * r); o.rotation.set(-f * .12, an, 0); o.scale.setScalar((tall ? .62 : .78) * own * on + .001); o.material.emissiveIntensity = .08 + .2 * Math.max(0, f); o.material.opacity = on; });
    // swarm
    swU.on.value = ss(6.9, 7.1, b); swU.m.value = ss(6.95, 7.45, b) + ss(7.92, 8.3, b) + ss(8.93, 9.45, b); swU.t.value = T; swU.amt.value = small ? 1.15 : .8;
    suns.material.uniforms.t.value = T; suns.material.uniforms.a.value = ss(7.02, 7.5, b) * (1 - ss(7.95, 8.15, b)); suns.visible = suns.material.uniforms.a.value > .002;
    const glo = ss(8.2, 8.36, b) * (1 - ss(8.88, 9.0, b)); globe.visible = glo > .01; core.material.opacity = glo * .82; lampM.opacity = hot.opacity = glo; threadM.opacity = glo * .45; threadHot.opacity = glo;
    if (b > 7.8) { let dl = spinTo.lo - spinNow.lo; dl = ((dl + 540) % 360) - 180; const e = still ? 1 : 1 - Math.exp(-dt * 2.6); spinNow.lo += dl * e; spinNow.la += (spinTo.la - spinNow.la) * e; const E = new THREE.Euler(spinNow.la * Math.PI / 180, -spinNow.lo * Math.PI / 180 + Math.sin(T * .2) * .05, 0, 'XYZ'); globe.rotation.copy(E); swU.rot.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(E)); }
    lamps.forEach((l, i) => { l.s.scale.setScalar((i === picked ? 2.7 : 1.4) * (1 + .12 * Math.sin(T * 3 + i))); });
    petalU.t.value = T; petalU.amt.value = ss(8.95, 9.5, b);
    // finishing
    sp.copy(sunDir).multiplyScalar(800).add(C.position).project(C); const f = V(0, 0, -1).applyQuaternion(C.quaternion).dot(sunDir); sunAt.set(sp.x * .5 + .5, sp.y * .5 + .5, f > .2 ? f * (1 - cosmos) * (Math.abs(sp.x) < 1.6 ? 1 : 0) : 0);
    const fl = 1 - Math.abs(b - 3.0) / .035;
    E.draw(S, C, dt, { cool: L('c'), flash: still ? 0 : clamp(fl) * .3, sun: sunAt, bloom: mix(.3, .62, cosmos) + ss(5, 5.4, b) * .04, exposure: L('e') }, still);
  }
  function pick(i) { lamps[picked].s.material = lampM; if (lamps[picked].l) lamps[picked].l.material = threadM; picked = i; lamps[i].s.material = hot; if (lamps[i].l) lamps[i].l.material = threadHot; spinTo = { lo: countries[i].at[0], la: clamp(countries[i].at[1] * .75, -35, 45) }; }
  pick(0); R.compile(S, C);
  return { frame, pick };
}
