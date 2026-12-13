// Builds a lofted 3D head/bust mesh from the approved clay FRONT view and a clay SIDE PROFILE view.
// node tools/build-head.mjs <front.png> <side.png> <outDir>
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [frontP, sideP, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const load = (p) => PNG.sync.read(readFileSync(p));
const F = load(frontP), S = load(sideP);
console.log('front', F.width, F.height, 'side', S.width, S.height);

function bgModel(img) {
  const { width: w, height: h, data } = img;
  const avg = (x0, y0) => { let r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y0 + 30; y++) for (let x = x0; x < x0 + 30; x++) { const i = (y * w + x) * 4; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; } return [r / n, g / n, b / n]; };
  const tl = avg(4, 4), tr = avg(w - 34, 4), bl = avg(4, h - 34), br = avg(w - 34, h - 34);
  return (x, y) => { const u = x / w, v = y / h; return [0, 1, 2].map(k => (tl[k] * (1 - u) + tr[k] * u) * (1 - v) + (bl[k] * (1 - u) + br[k] * u) * v); };
}
function maskOf(img, T = 34) {
  const { width: w, height: h, data } = img, bg = bgModel(img), m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
    const lum = 0.3 * r + 0.59 * g + 0.11 * b, sat = Math.max(r, g, b) - Math.min(r, g, b);
    m[y * w + x] = (lum < 88 || sat > 36) ? 1 : 0;
  }
  // remove specks: keep pixels that belong to a horizontal run >= 8
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { let x = 0; while (x < w) { if (m[y * w + x]) { let e = x; while (e < w && m[y * w + e]) e++; if (e - x >= 8) for (let k = x; k < e; k++) out[y * w + k] = 1; x = e; } else x++; } }
  return out;
}
function rows(mask, w, h, flip = false) {
  const L = new Array(h).fill(null), R = new Array(h).fill(null);
  for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (a < 0) a = x; b = x; } if (a >= 0) { L[y] = a; R[y] = b; } }
  return { L, R };
}
const fm = maskOf(F), sm = maskOf(S);
const fr = rows(fm, F.width, F.height), sr = rows(sm, S.width, S.height);

// debug masks
function dump(mask, img, name) { const p = new PNG({ width: img.width, height: img.height }); for (let i = 0; i < mask.length; i++) { const v = mask[i] ? 255 : 30; p.data[i * 4] = v; p.data[i * 4 + 1] = v; p.data[i * 4 + 2] = v; p.data[i * 4 + 3] = 255; } writeFileSync(resolve(outDir, name), PNG.sync.write(p)); }
dump(fm, F, '_mask-front.png'); dump(sm, S, '_mask-side.png');

const H = F.height, SC = 1000;
const first = fr.L.findIndex(v => v !== null);
const DY = 0;
// Front row -> side row alignment (landmarks: brow, eye, mouth, chin differ between the two renders)
const MAPP = [[0,0],[300,300],[460,468],[530,530],[760,735],[995,935],[1600,1540]];
const sideRow = (y) => { for (let i = 0; i < MAPP.length - 1; i++) { const [a0,b0] = MAPP[i], [a1,b1] = MAPP[i+1]; if (y <= a1) return b0 + (b1-b0) * (y-a0) / (a1-a0); } return y - 60; };
const EYE = Number(process.env.EYE_Y || 530);
const y0px = EYE; // world Y=0 at eye line
const x0px = (() => { let a = 0, n = 0; for (let y = 430; y < 640; y++) if (fr.L[y] !== null) { a += (fr.L[y] + fr.R[y]) / 2; n++; } return a / n; })();
// z origin: centre of skull at eye line from side silhouette
const sy = Math.min(S.height - 1, Math.round(sideRow(EYE)));
const z0px = (sr.L[sy] + sr.R[sy]) / 2 - 60;
console.log({ first, x0px, z0px, EYE });

const smooth = (arr, k = 5) => arr.map((_, i) => { let s = 0, n = 0; for (let j = -k; j <= k; j++) { const v = arr[i + j]; if (v !== undefined && v !== null) { const w = 1 - Math.abs(j) / (k + 1); s += v * w; n += w; } } return n ? s / n : null; });
const K = Number(process.env.SMOOTH_K || 14);
const sm2 = (a, k) => smooth(smooth(smooth(a, k), k), k);
const xl = sm2(fr.L, K), xr = sm2(fr.R, K), zb = sm2(sr.L, K), zf = smooth(smooth(sr.R, 4), 4); // keep nose sharp-ish

// face plane (no nose): interpolate between rows
const NOSE_A = Number(process.env.NOSE_A || 500), NOSE_B = Number(process.env.NOSE_B || 770);
const zface = (y) => { const ya = Math.round(sideRow(NOSE_A)), yb = Math.round(sideRow(NOSE_B)); const yy = Math.min(S.height - 1, Math.round(sideRow(y))); const t = Math.max(0, Math.min(1, (yy - ya) / (yb - ya))); const zfa = zf[ya], zfb = zf[yb]; const lin = zfa + (zfb - zfa) * t; const real = zf[yy]; return (yy > ya && yy < yb) ? Math.min(real, lin) : real; };

const STEP = 6, SEG = 120;
const ringsY = []; for (let y = first + 3; y < H - 2; y += STEP) ringsY.push(y);
const pos = [], idx = [];
const meta = { rings: ringsY.length, seg: SEG };
// Face half-width landmarks read off the approved front view (px). Hair/ear/shoulder width comes from the silhouette.
const FACE = [[300, null], [500, 268], [530, 258], [600, 244], [700, 224], [770, 204], [850, 168], [930, 118], [985, 92], [1010, 104], [1040, null]];
const faceHalf = (y, maskHalf) => {
  if (y <= FACE[0][0]) return maskHalf;
  if (y >= FACE[FACE.length - 1][0]) return maskHalf;
  for (let i = 0; i < FACE.length - 1; i++) {
    const [y0, w0] = FACE[i], [y1, w1] = FACE[i + 1];
    if (y >= y0 && y <= y1) {
      const t = (y - y0) / (y1 - y0), A = w0 === null ? maskHalf : w0, B = w1 === null ? maskHalf : w1;
      const e = t * t * (3 - 2 * t);
      return Math.min(maskHalf, A + (B - A) * e);
    }
  }
  return maskHalf;
};
const EAR_Z = Number(process.env.EAR_Z || 520); // side-view x of the ear canal: the widest plane of the skull
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
for (let r = 0; r < ringsY.length; r++) {
  const y = ringsY[r], ys = Math.min(S.height - 2, Math.round(sideRow(y)));
  const aMask = (xr[y] - xl[y]) / 2, cx = (xr[y] + xl[y]) / 2;
  const aFace = faceHalf(y, aMask);
  const zbk = zb[ys], zfc = zface(y), zc = Math.min(EAR_Z, zfc - 60);
  const dF = zfc - zc, dB = zc - zbk;
  const nose = Math.max(0, zf[ys] - zfc);
  const sig = 30 + 0.8 * nose;
  const n = y > 1000 ? 3.0 : (y < 300 ? 2.6 : 2.3);
  for (let j = 0; j < SEG; j++) {
    const th = (j / SEG) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    const a = aMask + (aFace - aMask) * sstep(-0.1, 0.75, s);
    const px = cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
    let pz = zc + (s > 0 ? dF : dB) * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    if (s > 0 && nose > 1) pz += nose * Math.exp(-Math.pow((px - cx) / sig, 2)) * Math.pow(s, 2);
    pos.push((px - x0px) / SC, (y0px - y) / SC, (pz - z0px) / SC);
  }
}
const R = ringsY.length;
for (let r = 0; r < R - 1; r++) for (let j = 0; j < SEG; j++) { const a = r * SEG + j, b = r * SEG + (j + 1) % SEG, c = (r + 1) * SEG + j, d = (r + 1) * SEG + (j + 1) % SEG; idx.push(a, c, b, b, c, d); }
// top cap
const topC = pos.length / 3; { const yy = ringsY[0]; let cxs = 0, czs = 0; for (let j = 0; j < SEG; j++) { cxs += pos[j * 3]; czs += pos[j * 3 + 2]; } pos.push(cxs / SEG, (y0px - yy + 14) / SC, czs / SEG); for (let j = 0; j < SEG; j++) idx.push(topC, j, (j + 1) % SEG); }
// bottom cap
const botC = pos.length / 3; { const base = (R - 1) * SEG; let cxs = 0, czs = 0; for (let j = 0; j < SEG; j++) { cxs += pos[(base + j) * 3]; czs += pos[(base + j) * 3 + 2]; } pos.push(cxs / SEG, pos[(base) * 3 + 1] - 0.02, czs / SEG); for (let j = 0; j < SEG; j++) idx.push(botC, base + (j + 1) % SEG, base + j); }

for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } // outward-facing winding
meta.front = { w: F.width, h: F.height, x0: x0px, y0: y0px };
meta.side = { w: S.width, h: S.height, z0: z0px, dy: DY };
meta.scale = SC;
writeFileSync(resolve(outDir, 'head.json'), JSON.stringify({ meta, pos: pos.map(v => +v.toFixed(5)), idx }));
console.log('verts', pos.length / 3, 'tris', idx.length / 3);
