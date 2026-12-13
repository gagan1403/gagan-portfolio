import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/instrument-sans/700.css';
import './style.css';
import { content, beats, stickers } from './content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BASE = import.meta.env.BASE_URL || './';
const params = new URLSearchParams(location.search);
const FORCE_BEAT = params.has('beat') ? parseFloat(params.get('beat')) : null;

/* ---------- fill the words ---------- */
$('#motto').textContent = content.motto;
$('#about-text').innerHTML = content.about.map(t => `<p>${t}</p>`).join('');
const tl = (items) => items.map(i => `<li><span class="when">${i.when}</span><span class="what">${i.what}</span><span class="sub">${i.sub}</span></li>`).join('');
$('#edu-list').innerHTML = tl(content.education);
$('#work-list').innerHTML = tl(content.work);
$('#skill-list').innerHTML = content.skills.map(s => `<li>${s}</li>`).join('');
$('#tool-list').innerHTML = content.tools.map(s => `<li>${s}</li>`).join('');
$('#portfolio-btn').href = content.portfolioUrl;
$('#portfolio-label').textContent = content.portfolioLabel;
$('#c-mail').href = `mailto:${content.contact.email}`; $('#c-mail').textContent = content.contact.email;
$('#c-phone').href = `tel:${content.contact.phone.replace(/\s/g, '')}`; $('#c-phone').textContent = content.contact.phone;
$('#c-li').href = content.contact.linkedin;
$('#c-be').href = content.contact.behance;
$$('.copy > *, .copy li').forEach(el => el.classList.add('rv'));

/* ---------- scene ---------- */
const canvas = $('#stage');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  renderer = null;
}
if (!renderer) {
  const img = new Image(); img.src = BASE + 'img/front.jpg'; img.alt = 'Clay portrait of Gagan';
  Object.assign(img.style, { position: 'fixed', left: '50%', top: '50%', height: '86vh', transform: 'translate(-50%,-50%)', zIndex: 2, borderRadius: '24px' });
  document.body.appendChild(img); $('#loader').classList.add('done');
  throw new Error('WebGL unavailable: showing still portrait');
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(1.5, 2, 3); scene.add(key);
scene.add(new THREE.AmbientLight(0xffffff, 0.5));

const pivot = new THREE.Group(); pivot.position.y = -0.42; scene.add(pivot);
const headGroup = new THREE.Group(); headGroup.position.y = 0.42; pivot.add(headGroup);

/* ---------- loading ---------- */
const manager = new THREE.LoadingManager();
const ldPct = $('#ld-pct');
manager.onProgress = (_u, loaded, total) => { ldPct.textContent = Math.round((loaded / total) * 100) + '%'; };
const texLoader = new THREE.TextureLoader(manager);
const loadTex = (url, srgb = true) => new Promise((res, rej) => texLoader.load(url, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); res(t); }, undefined, rej));

const frontTex = loadTex(BASE + 'img/front.jpg');
const sideTex = loadTex(BASE + 'img/side.jpg');
const frontDep = loadTex(BASE + 'img/front-depth.png', false);
const sideDep = loadTex(BASE + 'img/side-depth.png', false);
const stickerTex = Object.fromEntries(stickers.map(s => [s.id, null]));
const stickerLoads = Object.keys(stickerTex).map(id => loadTex(`${BASE}img/stickers/${id}.png`).then(t => { stickerTex[id] = t; }));

/* ---------- 2.5D character ----------
   Two painted portraits (front + profile) are each lifted into a relief using a depth map
   (Depth Anything V2), cut out by the same map, and lit softly. The camera orbits a little
   around the front card; for the profile it crossfades to the side card, which faces +X.
   World units = image px / 1000, Y = 0 at the eye line. */
const IMG_W = 1086, IMG_H = 1448;
const cards = {};
let headMat = null; // front card material (eye uniforms live here)
const decals = [];
const raycaster = new THREE.Raycaster();
const look = new THREE.Vector2(), lookS = new THREE.Vector2();

function readDepth(tex, gw, gh) {
  const c = document.createElement('canvas'); c.width = gw; c.height = gh;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(tex.image, 0, 0, gw, gh);
  const px = x.getImageData(0, 0, gw, gh).data, d = new Float32Array(gw * gh);
  for (let i = 0; i < d.length; i++) d[i] = px[i * 4] / 255;
  return d;
}

function buildCard({ col, dep, mirror, cx, cy, S, ref, bulge, rx, eyes }) {
  const step = 4, gw = Math.round(IMG_W / step) + 1, gh = Math.round(IMG_H / step) + 1;
  const d = readDepth(dep, gw, gh);
  const z = new Float32Array(gw * gh), fg = new Uint8Array(gw * gh);
  for (let i = 0; i < d.length; i++) { fg[i] = d[i] > 0.2 ? 1 : 0; z[i] = S * (d[i] - ref); }
  // pull background cells to the nearest subject depth so the cut edge has no stretched skirt
  let known = fg.slice();
  for (let pass = 0; pass < 14; pass++) {
    const nk = known.slice();
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const k = j * gw + i; if (known[k]) continue;
      let sum = 0, n = 0;
      for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= gw || jj >= gh) continue;
        const kk = jj * gw + ii; if (known[kk]) { sum += z[kk]; n++; }
      }
      if (n) { z[k] = sum / n - 0.004; nk[k] = 1; }
    }
    known = nk;
  }
  for (let k = 0; k < z.length; k++) if (!known[k]) z[k] = -0.2;
  // flatten the shirt/shoulders: their depth cliffs stretch when the card turns
  {
    const hv = z.slice();
    for (let pass = 0; pass < 12; pass++) { const t = hv.slice(); for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const k = j * gw + i; hv[k] = (t[k] * 2 + t[k - 1] + t[k + 1] + t[k - gw] + t[k + gw]) / 6; } }
    for (let j = 0; j < gh; j++) {
      const Y = (cy - j * step) / 1000, wl = Math.min(1, Math.max(0, (-0.42 - Y) / 0.16));
      for (let i = 0; i < gw; i++) { const k = j * gw + i; z[k] = z[k] * (1 - wl) + hv[k] * 0.45 * wl; }
    }
  }
  // soften stair steps
  for (let pass = 0; pass < 2; pass++) {
    const t = z.slice();
    for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) {
      const k = j * gw + i;
      z[k] = (t[k] * 4 + t[k - 1] + t[k + 1] + t[k - gw] + t[k + gw]) / 8;
    }
  }
  const pos = new Float32Array(gw * gh * 3), uv = new Float32Array(gw * gh * 2);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const k = j * gw + i, sx = Math.min(IMG_W, i * step), sy = Math.min(IMG_H, j * step);
    const X = (sx - cx) / 1000, Y = (cy - sy) / 1000;
    const bz = bulge * Math.sqrt(Math.max(0, 1 - (X / rx) * (X / rx)));
    pos[k * 3] = X; pos[k * 3 + 1] = Y; pos[k * 3 + 2] = z[k] + bz;
    uv[k * 2] = (mirror ? IMG_W - sx : sx) / IMG_W; uv[k * 2 + 1] = 1 - sy / IMG_H;
  }
  const idx = [];
  for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
    const a = j * gw + i, b = a + 1, c = a + gw, e = c + 1;
    if (!(known[a] || known[b] || known[c] || known[e])) continue;
    idx.push(a, c, b, b, c, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    defines: eyes ? { EYES: 1 } : {},
    uniforms: { tC: { value: col }, tD: { value: dep }, uVis: { value: 1 }, uBg: { value: new THREE.Color('#f4c9a8') }, uLook: { value: lookS } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vP; varying vec3 vWN;
      void main(){ vUv = uv; vP = position; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tC; uniform sampler2D tD; uniform float uVis; uniform vec3 uBg; uniform vec2 uLook;
      varying vec2 vUv; varying vec3 vP; varying vec3 vWN;
      void main(){
        // dithered crossfade between the two portraits (full coverage at every step)
        float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        if (uVis < 0.999 && ign > uVis) discard;
        float m = smoothstep(0.22, 0.3, texture2D(tD, vUv).r);
        if (m < 0.5) discard;
        vec2 uv = vUv;
        #ifdef EYES
        // eyes follow the cursor: slide what is inside each eye opening, pinned at the lids
        vec2 p = vec2(uv.x * ${IMG_W}.0, (1.0 - uv.y) * ${IMG_H}.0);
        vec2 o = vec2(0.0);
        float r1 = length((p - vec2(405.0, 536.0)) / vec2(74.0, 31.0));
        float r2 = length((p - vec2(675.0, 533.0)) / vec2(74.0, 31.0));
        o += uLook * (1.0 - smoothstep(0.42, 1.0, r1));
        o += uLook * (1.0 - smoothstep(0.42, 1.0, r2));
        p -= o;
        uv = vec2(p.x / ${IMG_W}.0, 1.0 - p.y / ${IMG_H}.0);
        #endif
        vec3 col = texture2D(tC, uv).rgb;
        float l = 0.9 + 0.12 * dot(normalize(vWN), normalize(vec3(0.35, 0.5, 0.8)));
        col *= l;
        col = mix(col, uBg, smoothstep(-0.48, -0.84, vP.y));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  return mesh;
}

function makeHead(tF, tS, dF, dS) {
  cards.front = buildCard({ col: tF, dep: dF, mirror: false, cx: 543, cy: 533, S: 0.62, ref: 0.78, bulge: 0.1, rx: 0.42, eyes: true });
  headMat = cards.front.material;
  headGroup.add(cards.front);
  // profile: mirrored so the nose points the way the camera turns; its card faces +X
  cards.side = buildCard({ col: tS, dep: dS, mirror: true, cx: 596, cy: 530, S: 0.5, ref: 0.6, bulge: 0, rx: 1 });
  const sg = new THREE.Group(); sg.rotation.y = Math.PI / 2; sg.position.x = 0.02; sg.add(cards.side);
  headGroup.add(sg);
  cards.sideGroup = sg;
  headGroup.updateMatrixWorld(true);
}

// Stickers are flat die-cut cards seated on the relief: the card's tilt is fitted to five
// surface hits under it (so it lies on the cheek or forehead), then nudged toward the viewer
// so it stays readable. Drawn on top of the portrait, so hair bumps never cut through it.
function placeStickers() {
  const root = new THREE.Group(); headGroup.add(root);
  const dummy = new THREE.Object3D();
  const hitAt = (target, o, d) => { raycaster.set(o, d); const h = raycaster.intersectObject(target)[0]; return h ? h.point : null; };
  for (const def of stickers) {
    const tex = stickerTex[def.id]; if (!tex) continue;
    const iw = tex.image.width, ih = tex.image.height;
    const w = def.w, h = w * ih / iw;
    let o, d, U, V;
    if (def.view === 'front') { o = new THREE.Vector3(def.a, def.b, 3); d = new THREE.Vector3(0, 0, -1); U = new THREE.Vector3(1, 0, 0); }
    else { o = new THREE.Vector3(3, def.b, def.a); d = new THREE.Vector3(-1, 0, 0); U = new THREE.Vector3(0, 0, -1); }
    V = new THREE.Vector3(0, 1, 0);
    const target = def.view === 'front' ? cards.front : cards.side;
    const c = hitAt(target, o, d);
    if (!c) { console.warn('sticker missed head:', def.id); continue; }
    const sU = w * 0.4, sV = h * 0.4;
    const pR = hitAt(target, o.clone().addScaledVector(U, sU), d) || c, pL = hitAt(target, o.clone().addScaledVector(U, -sU), d) || c;
    const pT = hitAt(target, o.clone().addScaledVector(V, sV), d) || c, pB = hitAt(target, o.clone().addScaledVector(V, -sV), d) || c;
    const n = new THREE.Vector3().crossVectors(pR.clone().sub(pL), pT.clone().sub(pB)).normalize();
    if (n.dot(d) > 0) n.negate();
    n.lerp(d.clone().negate(), 0.5).normalize();
    const p = c.clone().add(pR).add(pL).add(pT).add(pB).multiplyScalar(0.2);
    p.z = Math.max(p.z, c.z); p.addScaledVector(n, 0.012);
    dummy.position.copy(p); dummy.up.set(0, 1, 0); dummy.lookAt(p.clone().add(n));
    dummy.rotateZ(THREE.MathUtils.degToRad(def.roll || 0));
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, alphaTest: 0.02 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.copy(p); mesh.scale.setScalar(0.0001); mesh.visible = false; mesh.renderOrder = 3;
    root.add(mesh);
    const order = stickers.filter(x => x.on === def.on).indexOf(def);
    decals.push({ def, mesh, mat, q0: dummy.quaternion.clone(), s: 0, v: 0, on: false, wait: -1, order, spin: (order % 2 ? 1 : -1) * 0.22, p: p.clone(), n: n.clone() });
  }
}

/* ---------- scroll model ---------- */
const sections = $$('.sec');
let centers = [], maxScroll = 1;
function measure() {
  maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  centers = sections.map(el => Math.min(maxScroll, Math.max(0, el.offsetTop + el.offsetHeight / 2 - innerHeight / 2)));
  centers[centers.length - 1] = maxScroll;
  centers[0] = 0;
}
function beatFloat() {
  if (FORCE_BEAT !== null) return FORCE_BEAT;
  const y = window.scrollY;
  if (y <= centers[0]) return 0;
  for (let i = 0; i < centers.length - 1; i++) if (y <= centers[i + 1]) return i + (y - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
  return centers.length - 1;
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const ease = (f) => smoother(clamp((f - 0.16) / 0.68, 0, 1));
const lerp = (a, b, t) => a + (b - a) * t;
const cA = new THREE.Color(), cB = new THREE.Color(), bgNow = new THREE.Color(), inkNow = new THREE.Color();

function sampleBeat(bf) {
  const n = beats.length;
  bf = clamp(bf, 0, n - 1);
  const i = Math.min(n - 2, Math.floor(bf)), f = bf - i, e = ease(f);
  const A = beats[i], B = beats[i + 1], o = {};
  for (const k of ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz', 'sx', 'fov']) o[k] = lerp(A[k], B[k], e);
  o.mDist = lerp(A.mDist || 1, B.mDist || 1, e); o.mTy = lerp(A.mTy || 0, B.mTy || 0, e);
  cA.set(A.bg); cB.set(B.bg); bgNow.copy(cA).lerp(cB, e);
  cA.set(A.ink); cB.set(B.ink); inkNow.copy(cA).lerp(cB, e);
  return o;
}

/* ---------- loop ---------- */
let bfS = 0, mx = 0, my = 0, smx = 0, smy = 0, intro = 0, lastDot = -1;
addEventListener('pointermove', e => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
const backType = $('#back-type span');
const dots = $$('#dots li');
const root = document.documentElement;
const clock = new THREE.Timer();
const tmpV = new THREE.Vector3(), tmpD = new THREE.Vector3(), tmpE = new THREE.Vector3();
let curFov = 0;

function frame(ts) {
  clock.update(ts);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsed();
  const target = beatFloat();
  bfS += (target - bfS) * (1 - Math.exp(-dt * 7));
  if (Math.abs(target - bfS) < 0.0005) bfS = target;
  intro = Math.min(1, intro + dt / 2.2);
  const ie = 1 - Math.pow(1 - intro, 3);

  const cam = sampleBeat(bfS);
  const aspect = innerWidth / innerHeight;
  let { yaw, pitch, dist, tx, ty, tz, sx } = cam;
  if (aspect < 0.9) { dist *= 1.65 * cam.mDist; sx *= 0; tz *= 0.35; ty -= 0.3 - cam.mTy; }
  else if (aspect < 1.3) { dist *= 1.2; sx *= 0.6; }
  else sx *= clamp(aspect / 1.78, 0.8, 1.15) * clamp(dist / 2.5, 0.75, 1.4);
  dist *= lerp(1.35, 1, ie);
  yaw += lerp(-0.22, 0, ie);
  if (cam.fov !== curFov) { camera.fov = cam.fov; curFov = cam.fov; camera.updateProjectionMatrix(); }
  tx -= Math.cos(yaw) * sx; tz += Math.sin(yaw) * sx;
  const cp = Math.cos(pitch);
  camera.position.set(tx + dist * Math.sin(yaw) * cp, ty + dist * Math.sin(pitch), tz + dist * Math.cos(yaw) * cp);
  camera.lookAt(tx, ty, tz);

  smx += (mx - smx) * (1 - Math.exp(-dt * 4)); smy += (my - smy) * (1 - Math.exp(-dt * 4));
  const close = clamp(1 - (3.2 - dist) / 2.2, 0, 1);
  pivot.rotation.y = smx * 0.1 * (1 - close * 0.6) + Math.sin(t * 0.6) * 0.025;
  pivot.rotation.x = smy * 0.07 * (1 - close * 0.6) + Math.sin(t * 0.8 + 1) * 0.008;
  pivot.position.y = -0.42 + Math.sin(t * 1.4) * 0.004;

  // palette
  const bgHex = '#' + bgNow.getHexString();
  document.body.style.background = bgHex;
  root.style.setProperty('--fg', '#' + inkNow.getHexString());
  if (headMat) {
    cards.front.material.uniforms.uBg.value.copy(bgNow); cards.side.material.uniforms.uBg.value.copy(bgNow);
    // which portrait: the profile takes over as the camera swings past ~40 degrees
    const yawNow = yaw + pivot.rotation.y;
    const sv = smoother(clamp((yawNow - 0.62) / 0.36, 0, 1));
    cards.side.material.uniforms.uVis.value = sv; cards.front.material.uniforms.uVis.value = 1 - sv;
    cards.front.visible = sv < 0.999; cards.side.visible = sv > 0.001;
    // eyes: aim at the cursor relative to where the eyes are on screen
    tmpE.set(0, 0, 0.3); headGroup.localToWorld(tmpE); tmpE.project(camera);
    look.set(clamp((mx - tmpE.x) * 1.1, -1, 1) * 12, clamp((my + tmpE.y) * 1.1, -1, 1) * 5);
    lookS.lerp(look, 1 - Math.exp(-dt * 9));
  }
  document.querySelector('meta[name=theme-color]').setAttribute('content', bgHex);

  // hero back type
  const heroOut = clamp(bfS / 0.8, 0, 1);
  backType.style.opacity = (1 - smoother(heroOut)) * ie;
  backType.style.transform = `translate3d(${smx * -14}px,${-heroOut * 22}vh,0) scale(${1 + heroOut * 0.12})`;

  // stickers
  headGroup.updateWorldMatrix(true, false);
  tmpV.copy(camera.position); headGroup.worldToLocal(tmpV);
  // Each sticker lives only inside its section's beat window. Enter: soft spring with one gentle
  // overshoot, staggered 70 ms, fading in and settling its roll. Exit: critically damped, no bounce.
  for (const d of decals) {
    tmpD.copy(tmpV).sub(d.p).normalize();
    const facing = d.n.dot(tmpD);
    const [a0, a1] = d.def.on;
    const inWin = d.on ? (bfS >= a0 - 0.06 && bfS <= a1 + 0.06) : (bfS >= a0 && bfS <= a1);
    const visible = d.on ? facing > 0.2 : facing > 0.38;
    const want = inWin && visible && intro > 0.2;
    if (want && !d.on) {
      if (d.wait < 0) d.wait = d.order * 0.07;
      d.wait -= dt;
      if (d.wait <= 0) { d.on = true; d.wait = -1; }
    } else if (!want) {
      d.wait = -1;
      if (d.on) d.on = false;
    }
    const goal = d.on ? 1 : 0;
    const k = d.on ? 120 : 95, c = d.on ? 13 : 2 * Math.sqrt(95);
    d.v += ((goal - d.s) * k - d.v * c) * dt; d.s += d.v * dt;
    if (d.s < 0.0005 && !d.on) { d.s = 0; d.v = 0; }
    const s = Math.max(0, d.s);
    d.mesh.visible = s > 0.002;
    d.mesh.scale.setScalar(Math.max(0.0001, 0.55 + 0.45 * Math.min(s, 1.2)) * (s > 0.002 ? 1 : 0.0001));
    d.mat.opacity = clamp(s * 1.7, 0, 1);
    d.mesh.quaternion.setFromAxisAngle(d.n, (1 - clamp(s, 0, 1.2)) * d.spin).multiply(d.q0);
  }

  // nav dots + section classes
  const di = Math.round(bfS);
  if (di !== lastDot) { lastDot = di; dots.forEach((el, i) => el.classList.toggle('on', i === di)); }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  measure();
}
addEventListener('resize', resize);

/* reveal copy as it enters */
const io = new IntersectionObserver((ents) => {
  for (const e of ents) if (e.isIntersecting) { e.target.classList.add('in'); } else if (e.boundingClientRect.top > 0) e.target.classList.remove('in');
}, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
$$('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 6) * 70 + 'ms'; io.observe(el); });

/* nav smooth scroll to section centres */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', ev => {
  const id = a.getAttribute('href').slice(1); const i = sections.findIndex(s => s.id === id);
  if (i < 0) return; ev.preventDefault();
  window.scrollTo({ top: centers[i], behavior: 'smooth' });
}));

/* ---------- boot ---------- */
(async () => {
  try {
    const [tF, tS, dF, dS] = await Promise.all([frontTex, sideTex, frontDep, sideDep]);
    await Promise.all(stickerLoads);
    makeHead(tF, tS, dF, dS);
    placeStickers();
    resize();
    window.addEventListener('load', measure);
    setTimeout(measure, 400);
    $('#loader').classList.add('done');
    window.__gp = { ready: true, cards, cam: camera, decals: decals.length, centers: () => centers, setBeat: (b) => { location.search = '?beat=' + b; }, state: () => ({ bf: bfS, target: beatFloat(), decals: decals.map(d => [d.def.id, +d.s.toFixed(2)]) }) };
    requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    $('#loader .ld-card b').textContent = 'Could not load the scene. Please refresh.';
  }
})();
