import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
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

const headData = fetch(BASE + 'head/head.json').then(r => r.json());
const frontTex = loadTex(BASE + 'img/front.jpg');
const sideTex = loadTex(BASE + 'img/side.jpg');
const stickerTex = Object.fromEntries(stickers.map(s => [s.id, null]));
const stickerLoads = Object.keys(stickerTex).map(id => loadTex(`${BASE}img/stickers/${id}.png`).then(t => { stickerTex[id] = t; }));

let headMesh = null, headMat = null;
const decals = [];
const raycaster = new THREE.Raycaster();

function makeHead(data, tF, tS) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
  g.setIndex(data.idx);
  g.computeVertexNormals();
  const m = data.meta;
  headMat = new THREE.ShaderMaterial({
    defines: Object.assign({ DOWNK: params.get('down') || '1.0', EPSW: params.get('eps') || '0.01' }, params.get('debug') === 'weights' ? { DBG_W: 1 } : {}),
    uniforms: {
      tF: { value: tF }, tS: { value: tS },
      fInfo: { value: new THREE.Vector4(m.front.x0, m.front.y0, m.front.w, m.front.h) },
      sInfo: { value: new THREE.Vector4(m.side.z0, m.side.dy, m.side.w, m.side.h) },
      SC: { value: m.scale }, uBg: { value: new THREE.Color('#f4c9a8') },
    },
    vertexShader: /* glsl */`
      varying vec3 vP; varying vec3 vN; varying vec3 vWN;
      void main(){ vP = position; vN = normal; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tF; uniform sampler2D tS; uniform vec4 fInfo; uniform vec4 sInfo; uniform float SC; uniform vec3 uBg;
      varying vec3 vP; varying vec3 vN; varying vec3 vWN;
      vec3 unbg(sampler2D t, vec2 uv, vec2 toC){
        vec3 c = texture2D(t, uv).rgb;
        for(int i=0;i<3;i++){
          float mx = max(c.r,max(c.g,c.b)), mn = min(c.r,min(c.g,c.b));
          float lum = dot(c, vec3(0.3,0.59,0.11));
          float bgish = (1.0 - smoothstep(0.02,0.06,mx-mn)) * smoothstep(0.17,0.24,lum);
          if(bgish < 0.5) break;
          uv += toC * 0.006; c = texture2D(t, uv).rgb;
        }
        return c;
      }
      void main(){
        vec3 n = normalize(vN);
        vec2 uf = vec2((vP.x*SC + fInfo.x)/fInfo.z, 1.0 - (fInfo.y - vP.y*SC)/fInfo.w);
        float fy = fInfo.y - vP.y*SC;
        float sy = fy < 300.0 ? fy : fy < 460.0 ? mix(300.0,468.0,(fy-300.0)/160.0) : fy < 530.0 ? mix(468.0,530.0,(fy-460.0)/70.0) : fy < 760.0 ? mix(530.0,735.0,(fy-530.0)/230.0) : fy < 995.0 ? mix(735.0,935.0,(fy-760.0)/235.0) : fy - 60.0;
        vec2 us = vec2((vP.z*SC + sInfo.x)/sInfo.z, 1.0 - sy/sInfo.w);
        // under-chin / under-jaw: reuse beard skin instead of the grey backdrop under the chin
        float down = DOWNK * smoothstep(0.25, 0.7, -n.y) * smoothstep(-0.38, -0.44, vP.y) * smoothstep(-0.66, -0.56, vP.y);
                float cxn = fInfo.x / fInfo.z; uf.x = cxn + (uf.x - cxn) * mix(1.0, 0.55, clamp(down,0.0,1.0));
        vec3 cf = unbg(tF, uf, normalize(vec2(0.5,0.4) - uf));
        vec3 cs = unbg(tS, us, normalize(vec2(0.45,0.4) - us));
        vec2 nh = n.xz / max(length(n.xz), 1e-3);
        float wf = pow(max(n.z,0.0), 4.0) + EPSW * pow(max(nh.y,0.0), 4.0) + down * 2.0;
        float ws = pow(abs(n.x), 4.0) + EPSW * pow(abs(nh.x), 4.0) + 1e-5;
        float wt = wf + ws;
        vec3 proj = (cf*wf + cs*ws) / wt;
        vec3 back = mix(vec3(0.012,0.011,0.015), vec3(0.018,0.018,0.085), smoothstep(-0.52,-0.7,vP.y));
        float bm = smoothstep(0.05, -0.45, n.z) * (1.0 - smoothstep(0.35, 0.8, abs(n.x)));
        vec3 col = mix(proj, back, bm);
        #ifdef DBG_W
        col = vec3(wf/wt, ws/wt, bm);
        #endif
        float l = 0.80 + 0.2 * dot(normalize(vWN), normalize(vec3(0.35,0.55,0.75)));
        col *= l * mix(1.0, 0.5, clamp(down,0.0,1.0));
        float fade = smoothstep(-0.5, -0.86, vP.y);
        col = mix(col, uBg, fade);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  headMesh = new THREE.Mesh(g, params.get('debug') === 'normals' ? new THREE.MeshNormalMaterial() : headMat);
  headMesh.frustumCulled = false;
  headGroup.add(headMesh);
}

function placeStickers() {
  const root = new THREE.Group(); headGroup.add(root);
  const dummy = new THREE.Object3D();
  for (const def of stickers) {
    const tex = stickerTex[def.id]; if (!tex) continue;
    const iw = tex.image.width, ih = tex.image.height;
    let o, d;
    if (def.view === 'front') { o = new THREE.Vector3(def.a, def.b, 3); d = new THREE.Vector3(0, 0, -1); }
    else if (def.view === 'right') { o = new THREE.Vector3(3, def.b, def.a); d = new THREE.Vector3(-1, 0, 0); }
    else { o = new THREE.Vector3(-3, def.b, def.a); d = new THREE.Vector3(1, 0, 0); }
    raycaster.set(o, d);
    const hit = raycaster.intersectObject(headMesh)[0];
    if (!hit) { console.warn('sticker missed head:', def.id); continue; }
    const p = hit.point.clone();
    // smooth normal: blend the three vertex normals at the hit point
    const nA = headMesh.geometry.attributes.normal, pA = headMesh.geometry.attributes.position, f = hit.face;
    const va = new THREE.Vector3().fromBufferAttribute(pA, f.a), vb = new THREE.Vector3().fromBufferAttribute(pA, f.b), vc = new THREE.Vector3().fromBufferAttribute(pA, f.c);
    const na = new THREE.Vector3().fromBufferAttribute(nA, f.a), nb = new THREE.Vector3().fromBufferAttribute(nA, f.b), nc = new THREE.Vector3().fromBufferAttribute(nA, f.c);
    const n = new THREE.Vector3(); THREE.Triangle.getInterpolation(p, va, vb, vc, na, nb, nc, n); n.normalize();
    dummy.position.copy(p); dummy.up.set(0, 1, 0); dummy.lookAt(p.clone().add(n));
    dummy.rotateZ(THREE.MathUtils.degToRad(def.roll || 0));
    const eul = new THREE.Euler().setFromQuaternion(dummy.quaternion, 'XYZ');
    const w = def.w, h = w * ih / iw;
    const geo = new DecalGeometry(headMesh, p, eul, new THREE.Vector3(w, h, 0.34));
    geo.computeBoundingBox();
    const c = new THREE.Vector3(); geo.boundingBox.getCenter(c);
    geo.translate(-c.x, -c.y, -c.z);
    const mat = new THREE.MeshStandardMaterial({
      map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.62,
      transparent: true, roughness: 0.34, metalness: 0, envMapIntensity: 0.7,
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, depthWrite: false, alphaTest: 0.02,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(c); mesh.scale.setScalar(0.0001); mesh.visible = false; mesh.renderOrder = 2;
    root.add(mesh);
    const order = stickers.filter(o => o.on === def.on).indexOf(def);
    decals.push({ def, mesh, mat, s: 0, v: 0, on: false, wait: -1, order, spin: (order % 2 ? 1 : -1) * 0.22, p: p.clone(), n: n.clone() });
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
const tmpV = new THREE.Vector3(), tmpD = new THREE.Vector3();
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
  if (aspect < 0.9) { dist *= 1.65; sx *= 0; tz *= 0.35; ty -= 0.3; }
  else if (aspect < 1.3) { dist *= 1.2; sx *= 0.6; }
  else sx *= clamp(aspect / 1.78, 0.8, 1.15) * clamp(dist / 2.5, 0.75, 1.4);
  dist *= lerp(1.35, 1, ie);
  yaw += lerp(-0.5, 0, ie);
  if (cam.fov !== curFov) { camera.fov = cam.fov; curFov = cam.fov; camera.updateProjectionMatrix(); }
  tx -= Math.cos(yaw) * sx; tz += Math.sin(yaw) * sx;
  const cp = Math.cos(pitch);
  camera.position.set(tx + dist * Math.sin(yaw) * cp, ty + dist * Math.sin(pitch), tz + dist * Math.cos(yaw) * cp);
  camera.lookAt(tx, ty, tz);

  smx += (mx - smx) * (1 - Math.exp(-dt * 4)); smy += (my - smy) * (1 - Math.exp(-dt * 4));
  const close = clamp(1 - (3.2 - dist) / 2.2, 0, 1);
  pivot.rotation.y = smx * 0.2 * (1 - close * 0.6) + Math.sin(t * 0.6) * 0.025;
  pivot.rotation.x = smy * 0.07 * (1 - close * 0.6) + Math.sin(t * 0.8 + 1) * 0.008;
  pivot.position.y = -0.42 + Math.sin(t * 1.4) * 0.004;

  // palette
  const bgHex = '#' + bgNow.getHexString();
  document.body.style.background = bgHex;
  root.style.setProperty('--fg', '#' + inkNow.getHexString());
  if (headMat) headMat.uniforms.uBg.value.copy(bgNow);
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
    d.mesh.quaternion.setFromAxisAngle(d.n, (1 - clamp(s, 0, 1.2)) * d.spin);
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
    const [data, tF, tS] = await Promise.all([headData, frontTex, sideTex]);
    await Promise.all(stickerLoads);
    makeHead(data, tF, tS);
    placeStickers();
    resize();
    window.addEventListener('load', measure);
    setTimeout(measure, 400);
    $('#loader').classList.add('done');
    window.__gp = { ready: true, head: headMesh, cam: camera, decals: decals.length, centers: () => centers, setBeat: (b) => { location.search = '?beat=' + b; }, state: () => ({ bf: bfS, target: beatFloat(), decals: decals.map(d => [d.def.id, +d.s.toFixed(2)]) }) };
    requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    $('#loader .ld-card b').textContent = 'Could not load the scene. Please refresh.';
  }
})();
