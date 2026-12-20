// Sistem Jaringan Jalan Aspal Terpadu (Node–Edge), Persimpangan Mulus ber-Fillet,
// Jalan Akses 6 Lajur (3 Masuk + 3 Keluar) Luar Gerbang, Jalan Tembus 2 Arah Non-Timbang,
// Trotoar & Kanstin Belang Hitam-Putih di Luar Aspal, serta Marka & Simbol Jalan.
// R-COORD-01: +X = Barat (Kiri layar), -X = Timur (Kanan layar), +Z = Laut (Atas layar), -Z = Darat (Bawah layar).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng.js';
import { Y_DECK, STRUCTURES, SH_ATRET_BAYS, buildSmoothPath } from './layout.js';
import { buildMarkingsGroup } from './jalan-marka.js';
import { buildWorldSidewalks } from './trotoar.js';

export const Y_ROAD = Y_DECK + 0.055;
export const Y_MARK = Y_ROAD + 0.008;

const EDGE_INSET = 0.34;

// Tekstur aspal industri bertekstur agregat & awan cuaca (abu-abu sedang realistis, bukan hitam pekat!)
function createRoadAsphaltTex({ withWheelTracks = true, asBump = false } = {}) {
  if (typeof document === 'undefined') return null;
  const rng = createRng(asBump ? 709 : (withWheelTracks ? 701 : 702));
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  // Grid noise frekuensi rendah (16×16 & 32×32) untuk variasi warna aspal alami tanpa pola berulang kaku
  const makeGrid = (n) => Array.from({ length: n * n }, () => rng() - 0.5);
  const g16 = makeGrid(16);
  const g32 = makeGrid(32);
  const sampleGrid = (g, n, u, v) => {
    const fx = u * n, fy = v * n;
    const x0 = Math.floor(fx) % n, y0 = Math.floor(fy) % n;
    const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
    const tx = fx - Math.floor(fx), ty = fy - Math.floor(fy);
    const a = g[y0 * n + x0] * (1 - tx) + g[y0 * n + x1] * tx;
    const b = g[y1 * n + x0] * (1 - tx) + g[y1 * n + x1] * tx;
    return a * (1 - ty) + b * ty;
  };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cloud = sampleGrid(g16, 16, u, v) * 5 + sampleGrid(g32, 32, u, v) * 3;
      const grain = (rng() - 0.5) * 9;
      let speck = 0;
      const rSp = rng();
      if (rSp > 0.965) speck = 8 + rng() * 6;         // butiran halus tipis
      else if (rSp < 0.035) speck = -(6 + rng() * 5); // pori halus tipis

      let val;
      if (asBump) {
        val = 128 + grain * 0.9 + speck * 0.6;
      } else {
        let base = 104 + cloud + grain * 0.55 + speck * 0.55; // abu-abu aspal halus bersih
        if (withWheelTracks) {
          const t1 = Math.exp(-Math.pow((u - 0.19) / 0.06, 2)) + Math.exp(-Math.pow((u - 0.31) / 0.06, 2));
          const t2 = Math.exp(-Math.pow((u - 0.69) / 0.06, 2)) + Math.exp(-Math.pow((u - 0.81) / 0.06, 2));
          base -= (t1 + t2) * 4.5;
        }
        val = base;
      }
      const g = Math.max(48, Math.min(220, Math.round(val)));
      const i = (y * size + x) * 4;
      img.data[i] = asBump ? g : Math.max(40, g - 2);
      img.data[i + 1] = g;
      img.data[i + 2] = asBump ? g : Math.min(230, g + 4);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = asBump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Tekstur kanstin belang hitam-putih (khas pelabuhan/industri Indonesia, 0,80 m per warna).
function createCurbStripeTex() {
  if (typeof document === 'undefined') return null;
  const rng = createRng(703);
  const w = 256, h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const isWhite = x < w / 2;
      const base = isWhite ? 232 : 34;
      const grain = (rng() - 0.5) * 14;
      const v = Math.max(18, Math.min(248, Math.round(base + grain)));
      const i = (y * w + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = Math.min(255, v + 2);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Tekstur beton trotoar bersih (pola nat 1,5 m × 1,5 m).
function createSidewalkTex() {
  if (typeof document === 'undefined') return null;
  const rng = createRng(704);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const seam = x < 3 || y < 3;
      const base = seam ? 148 : 196;
      const v = Math.max(120, Math.min(220, Math.round(base + (rng() - 0.5) * 14)));
      const i = (y * size + x) * 4;
      img.data[i] = v + 2;
      img.data[i + 1] = v;
      img.data[i + 2] = v - 6;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Tekstur gradasi transisi aspal -> beton dermaga (mulus memudar + 2 pasang jejak ban samar, bebas tepi kaku).
function createApronTransitionTex() {
  if (typeof document === 'undefined') return null;
  const rng = createRng(705);
  const w = 256, h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    // v=0 di tepi aspal (bawah kanvas karena flipY=true), v=1 di ujung beton (atas kanvas)
    const v = 1 - y / (h - 1);
    const baseFade = Math.pow(Math.max(0, 1 - v / 0.58), 1.85);
    const trackFade = Math.pow(Math.max(0, 1 - v), 1.55);
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      // 2 pasang jejak ban di lajur kiri & kanan (u ~0.19/0.31 & 0.69/0.81)
      const tr =
        Math.exp(-Math.pow((u - 0.19) / 0.055, 2)) +
        Math.exp(-Math.pow((u - 0.31) / 0.055, 2)) +
        Math.exp(-Math.pow((u - 0.69) / 0.055, 2)) +
        Math.exp(-Math.pow((u - 0.81) / 0.055, 2));
      const edgeMask = Math.min(1, u / 0.06, (1 - u) / 0.06);
      const grain = (rng() - 0.5) * 10;
      const g = Math.max(70, Math.min(132, Math.round(104 + grain)));
      const alpha = Math.max(0, Math.min(1, (baseFade * 0.90 + tr * trackFade * 0.19) * edgeMask));
      const i = (y * w + x) * 4;
      img.data[i] = g - 2;
      img.data[i + 1] = g;
      img.data[i + 2] = g + 4;
      img.data[i + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Tekstur pita jalur beton operasional sangat samar di dalam border kuning apron (jejak ban halus, bukan aspal!).
function createApronLaneWearTex() {
  if (typeof document === 'undefined') return null;
  const rng = createRng(706);
  const w = 256, h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const edgeFade = Math.min(1, u / 0.12, (1 - u) / 0.12);
      const tr =
        Math.exp(-Math.pow((u - 0.20) / 0.055, 2)) +
        Math.exp(-Math.pow((u - 0.32) / 0.055, 2)) +
        Math.exp(-Math.pow((u - 0.68) / 0.055, 2)) +
        Math.exp(-Math.pow((u - 0.80) / 0.055, 2));
      const grain = (rng() - 0.5) * 9;
      const g = Math.max(76, Math.min(126, Math.round(98 + grain)));
      const alpha = Math.max(0, Math.min(0.24, (0.075 + tr * 0.105) * edgeFade));
      const i = (y * w + x) * 4;
      img.data[i] = g - 2;
      img.data[i + 1] = g;
      img.data[i + 2] = g + 4;
      img.data[i + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Bangun pita transisi 2-tahap (miring tipis dari tepi aspal Y_ROAD turun rata ke beton Y_DECK + memudar 6 m).
function buildApronTransitionGeo(cx, zStart, zEnd, width, yStart, yEnd) {
  const steps = 10;
  const half = width * 0.5;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const z = zStart + (zEnd - zStart) * f;
    // Turun mulus dari ketinggian aspal ke ketinggian beton dalam 1,4 m pertama (f <= 0,24)
    const dropF = Math.min(1, f / 0.24);
    const y = yStart + (yEnd - yStart) * (dropF * dropF * (3 - 2 * dropF));
    pos.push(cx - half, y, z, cx + half, y, z);
    nor.push(0, 1, 0, 0, 1, 0);
    uv.push(0, f, 1, f);
    if (i < steps) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); // CCW dilihat dari +Y (normal menghadap atas!)
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo.toNonIndexed();
}

// Bangun geometri pita jalan datar di ketinggian y, mendukung lebar seragam atau bervariasi per titik.
function buildRoadRibbonGeo(pts, widthOrFn, y, { uvRepeatLen = 12 } = {}) {
  if (!pts || pts.length < 2) return null;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const cumLen = [0];
  for (let i = 1; i < pts.length; i++) {
    cumLen.push(cumLen[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const totalLen = cumLen[cumLen.length - 1] || 1;

  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    const w = typeof widthOrFn === 'function'
      ? widthOrFn(pts[i], cumLen[i], totalLen, i)
      : (Array.isArray(widthOrFn) ? widthOrFn[i] : widthOrFn);
    const half = w / 2;

    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;

    positions.push(x + nx * half, y, z + nz * half);
    positions.push(x - nx * half, y, z - nz * half);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, cumLen[i] / uvRepeatLen, 1, cumLen[i] / uvRepeatLen);

    if (i < pts.length - 1) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1);
      indices.push(b + 1, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo.toNonIndexed();
}

// Bangun poligon horizontal datar dari ring titik [x, z] dengan jaminan normal menghadap +Y.
function buildFlatPolygonGeo(ringXZ, y, uvScale = 12) {
  const contour = ringXZ.map(([x, z]) => new THREE.Vector2(x, z));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const positions = [];
  const normals = [];
  const uvs = [];

  for (const [ia, ib, ic] of tris) {
    const a = ringXZ[ia];
    const b = ringXZ[ib];
    const c = ringXZ[ic];
    const yCross = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    const ordered = yCross >= 0 ? [a, b, c] : [a, c, b];
    for (const [px, pz] of ordered) {
      positions.push(px, y, pz);
      normals.push(0, 1, 0);
      uvs.push(px / uvScale, pz / uvScale);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

// Hitung titik busur fillet sudut persimpangan antara dua tepi jalan tegak lurus.
function buildFilletArcData(kx, kz, uAx, uAz, uBx, uBz, radius, steps = 10) {
  const cx = kx + uAx * radius + uBx * radius;
  const cz = kz + uAz * radius + uBz * radius;
  const pAx = kx + uAx * radius;
  const pAz = kz + uAz * radius;
  const pBx = kx + uBx * radius;
  const pBz = kz + uBz * radius;
  const a1 = Math.atan2(pAz - cz, pAx - cx);
  const a2 = Math.atan2(pBz - cz, pBx - cx);
  let da = a2 - a1;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  const arcRoad = [];
  const arcLine = [];
  const lineR = radius + EDGE_INSET;
  for (let i = 0; i <= steps; i++) {
    const a = a1 + (da * i) / steps;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    arcRoad.push([cx + ca * radius, cz + sa * radius]);
    arcLine.push([cx + ca * lineR, cz + sa * lineR]);
  }
  return { cx, cz, arcRoad, arcLine };
}

function clipPathStart(pts, axis, target, keepAbove = true) {
  const out = [];
  const ok = (v) => (keepAbove ? v >= target : v <= target);
  let started = false;
  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    if (!started) {
      if (ok(cur[axis])) {
        if (i > 0) {
          const prev = pts[i - 1];
          const dv = cur[axis] - prev[axis];
          const t = Math.abs(dv) > 1e-6 ? (target - prev[axis]) / dv : 0;
          out.push([
            prev[0] + (cur[0] - prev[0]) * t,
            prev[1] + (cur[1] - prev[1]) * t,
          ]);
        }
        out.push([cur[0], cur[1]]);
        started = true;
      }
    } else {
      out.push([cur[0], cur[1]]);
    }
  }
  return out;
}

function clipPathEnd(pts, axis, target, keepAbove = true) {
  const rev = [...pts].reverse();
  return clipPathStart(rev, axis, target, keepAbove).reverse();
}

function extractEdgeLines(pts, halfWidthFn, side, skipPredicates = []) {
  // Subdivisi ruas lurus panjang (langkah <= 0,5 m) agar garis tepi selalu putus/sambung tepat di setiap simpang!
  const dense = [];
  for (let i = 0; i < pts.length; i++) {
    dense.push(pts[i]);
    if (i < pts.length - 1) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len > 0.2) {
        const steps = Math.ceil(len / 0.2);
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
    }
  }
  const lines = [];
  let cur = [];
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    const hw = typeof halfWidthFn === 'function' ? halfWidthFn(dense[i], i) : halfWidthFn;
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;
    const ex = x + side * nx * (hw - EDGE_INSET);
    const ez = z + side * nz * (hw - EDGE_INSET);
    const skip = skipPredicates.some((fn) => fn(ex, ez, x, z));
    if (skip) {
      if (cur.length >= 2) lines.push(cur);
      cur = [];
    } else {
      cur.push([ex, ez]);
    }
  }
  if (cur.length >= 2) lines.push(cur);
  return lines;
}

// Bangun satu blok prisma kuad terarah dengan vektor keluar eksplisit outDir = [ox, oz] (dijamin selalu di LUAR aspal!).
function addBoxStripOutward(geoms, p0, p1, w0, w1, y0, y1, u0, u1, outDir) {
  const dx = p1[0] - p0[0];
  const dz = p1[1] - p0[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const ol = Math.hypot(outDir[0], outDir[1]) || 1;
  const nx = outDir[0] / ol;
  const nz = outDir[1] / ol;

  const a0 = [p0[0] + nx * w0, p0[1] + nz * w0];
  const b0 = [p0[0] + nx * w1, p0[1] + nz * w1];
  const a1 = [p1[0] + nx * w0, p1[1] + nz * w0];
  const b1 = [p1[0] + nx * w1, p1[1] + nz * w1];

  const pos = [];
  const nrm = [];
  const uv = [];
  const pushQuad = (q0, q1, q2, q3, nVec, uvCoords) => {
    const v1 = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]];
    const v2 = [q2[0] - q0[0], q2[1] - q0[1], q2[2] - q0[2]];
    const cx = v1[1] * v2[2] - v1[2] * v2[1];
    const cy = v1[2] * v2[0] - v1[0] * v2[2];
    const cz = v1[0] * v2[1] - v1[1] * v2[0];
    const dot = cx * nVec[0] + cy * nVec[1] + cz * nVec[2];
    const pts = dot >= 0 ? [q0, q1, q2, q0, q2, q3] : [q0, q2, q1, q0, q3, q2];
    const uvs = dot >= 0
      ? [uvCoords[0], uvCoords[1], uvCoords[2], uvCoords[0], uvCoords[2], uvCoords[3]]
      : [uvCoords[0], uvCoords[2], uvCoords[1], uvCoords[0], uvCoords[3], uvCoords[2]];
    for (let k = 0; k < 6; k++) {
      pos.push(pts[k][0], pts[k][1], pts[k][2]);
      nrm.push(nVec[0], nVec[1], nVec[2]);
      uv.push(uvs[k][0], uvs[k][1]);
    }
  };

  // Atas (+Y)
  pushQuad(
    [a0[0], y1, a0[1]], [a1[0], y1, a1[1]], [b1[0], y1, b1[1]], [b0[0], y1, b0[1]],
    [0, 1, 0],
    [[u0, 0], [u1, 0], [u1, 1], [u0, 1]],
  );
  // Sisi menghadap jalan (-outDir)
  pushQuad(
    [a0[0], y0, a0[1]], [a1[0], y0, a1[1]], [a1[0], y1, a1[1]], [a0[0], y1, a0[1]],
    [-nx, 0, -nz],
    [[u0, 0], [u1, 0], [u1, 1], [u0, 1]],
  );
  // Sisi luar (+outDir)
  pushQuad(
    [b0[0], y0, b0[1]], [b1[0], y0, b1[1]], [b1[0], y1, b1[1]], [b0[0], y1, b0[1]],
    [nx, 0, nz],
    [[u0, 0], [u1, 0], [u1, 1], [u0, 1]],
  );
  // Tutup ujung awal & akhir
  pushQuad(
    [a0[0], y0, a0[1]], [b0[0], y0, b0[1]], [b0[0], y1, b0[1]], [a0[0], y1, a0[1]],
    [-dx / len, 0, -dz / len],
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  );
  pushQuad(
    [a1[0], y0, a1[1]], [b1[0], y0, b1[1]], [b1[0], y1, b1[1]], [a1[0], y1, a1[1]],
    [dx / len, 0, dz / len],
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  );

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geoms.push(geo);
}

// Bangun seluruh jaringan jalan, persimpangan, akses 6 lajur, jalan tembus 2 arah, trotoar & marka.
export function buildRoadNetwork() {
  const group = new THREE.Group();
  group.name = 'dunia:jalan';

  const disposables = [];
  const texRoad = createRoadAsphaltTex({ withWheelTracks: true });
  const texJunc = createRoadAsphaltTex({ withWheelTracks: false });
  const texAsphaltBump = createRoadAsphaltTex({ asBump: true });
  const texCurb = createCurbStripeTex();
  const texSidewalk = createSidewalkTex();
  const texApronTrans = createApronTransitionTex();
  const texApronWear = createApronLaneWearTex();
  for (const t of [texRoad, texJunc, texAsphaltBump, texCurb, texSidewalk, texApronTrans, texApronWear]) {
    if (t) disposables.push(t);
  }

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texRoad,
    bumpMap: texAsphaltBump,
    bumpScale: 0.005,
    roughness: 0.90,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2.5,
    polygonOffsetUnits: -2.5,
  });
  const juncMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texJunc,
    bumpMap: texAsphaltBump,
    bumpScale: 0.005,
    roughness: 0.90,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2.5,
    polygonOffsetUnits: -2.5,
  });
  const sealMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texJunc,
    roughness: 0.92,
    metalness: 0.0,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texCurb,
    roughness: 0.86,
    metalness: 0.0,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texSidewalk,
    roughness: 0.90,
    metalness: 0.0,
  });
  const edgingMat = new THREE.MeshStandardMaterial({
    color: 0xb0b5ba,
    roughness: 0.86,
    metalness: 0.0,
  });
  const drainMat = new THREE.MeshStandardMaterial({
    color: 0x2c3239,
    roughness: 0.62,
    metalness: 0.65,
  });
  const apronTransMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texApronTrans,
    transparent: true,
    depthWrite: false,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const apronWearMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texApronWear,
    transparent: true,
    depthWrite: false,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1.5,
    polygonOffsetUnits: -1.5,
  });
  disposables.push(roadMat, juncMat, sealMat, curbMat, sidewalkMat, edgingMat, drainMat, apronTransMat, apronWearMat);

  const roadGeos = [];
  const apronRoadGeos = [];
  const accessRoadGeos = [];
  const juncGeos = [];
  const sealGeos = [];
  const Y_SEAL = Y_ROAD - 0.012; // Penutup celah T-junction 1,2 cm di bawah aspal (anti-hairline sub-piksel!)
  const addSeamSeal = (x0, z0, x1, z1, width = 0.90) => {
    const g = buildRoadRibbonGeo([[x0, z0], [x1, z1]], width, Y_SEAL);
    if (g) sealGeos.push(g);
  };

  const whiteLines = [];
  const yellowLines = [];
  const dashedWhiteLines = [];
  const dashedYellowLines = [];
  const zebraCrossings = [];
  const stopLines = [];
  const arrowsAndSymbols = [];
  const hatchedZones = [];

  // =========================================================================
  // 1. JALAN AKSES 6 LAJUR (3 MASUK + 3 KELUAR) LUAR GERBANG GH (Z = -214..-188)
  // =========================================================================
  // Bentang X = -31,5 .. -4,5 (lebar 27,0 m) tepat segaris portal gerbang GH 6-lajur!
  accessRoadGeos.push(buildRoadRibbonGeo([[-18.0, -214.0], [-18.0, -188.0]], 27.0, Y_ROAD));
  // Garis tepi putih luar
  whiteLines.push(
    { pts: [[-31.15, -214.0], [-31.15, -188.0]], w: 0.16 },
    { pts: [[-4.85, -214.0], [-4.85, -188.0]], w: 0.16 },
  );
  // Garis kuning ganda pemisah 2 arah di tengah (X = -18,0)
  yellowLines.push(
    { pts: [[-18.16, -214.0], [-18.16, -188.2]], w: 0.14 },
    { pts: [[-17.84, -214.0], [-17.84, -188.2]], w: 0.14 },
  );
  // Garis putih putus-putus pembagi 3 lajur Keluar (kiri +X) & 3 lajur Masuk (kanan -X)
  for (const lx of [-8.45, -12.75, -23.25, -27.55]) {
    dashedWhiteLines.push({ pts: [[lx, -214.0], [lx, -195.2]], w: 0.15, dash: 2.0, gap: 1.6 });
  }

  // 6 lajur aspal di dalam kanopi GH_main (Z = -188..-176) mengapit pulau tengah & 4 pulau pemisah
  const gateInXs = [-21.10, -25.40, -29.70];  // 3 Lajur Masuk (kanan -X)
  const gateOutXs = [-14.90, -10.60, -6.30];  // 3 Lajur Keluar (kiri +X)
  for (const gx of [...gateInXs, ...gateOutXs]) {
    roadGeos.push(buildRoadRibbonGeo([[gx, -188.0], [gx, -176.0]], 3.60, Y_ROAD));
  }
  // Garis henti di depan terminal kartu / jendela loket (SEBELUM palang otomatis!)
  for (const gx of gateInXs) {
    stopLines.push({ x: gx, z: -183.65, fx: 0, fz: 1, w: 3.1, thickness: 0.30, color: 'white' });
  }
  for (const gx of gateOutXs) {
    stopLines.push({ x: gx, z: -180.35, fx: 0, fz: -1, w: 3.1, thickness: 0.30, color: 'white' });
  }

  // =========================================================================
  // 2. PLASA PERSIMPANGAN 4-ARAH DALAM GERBANG + JALAN TEMBUS 2 ARAH NON-TIMBANG
  // =========================================================================
  // Plasa persimpangan dalam gerbang (Z = -176..-147,6, X = -31,5..-4,5)
  juncGeos.push(buildFlatPolygonGeo([
    [-31.5, -176.0], [-4.5, -176.0], [-4.5, -147.6], [-31.5, -147.6],
  ], Y_ROAD));

  // JALAN TEMBUS 2 ARAH KHUSUS NON-TIMBANG (Area Lingkaran Kuning: X = -18, lebar 9,6 m, Z = -147,6..-138,4)
  // Mobil kantor/operasional lurus masuk pelabuhan tanpa lewat W_in, & langsung keluar ke gate tanpa memutar RP/W_out!
  roadGeos.push(buildRoadRibbonGeo([[-18.0, -147.6], [-18.0, -138.4]], 9.6, Y_ROAD));
  // Garis kuning ganda pemisah 2 arah di tengah jalan tembus
  yellowLines.push(
    { pts: [[-18.14, -147.2], [-18.14, -138.8]], w: 0.14 },
    { pts: [[-17.86, -147.2], [-17.86, -138.8]], w: 0.14 },
  );

  // =========================================================================
  // 3. RUAS JALAN 1 ARAH INTERNAL (disjoint, 0 tumpang tindih aspal!)
  // =========================================================================
  // 3a. Dua jalur masuk paralel dari Plasa Gerbang (-31,5) ke Koridor Vertikal Timur (-152):
  //     - Jalur Antre Aspal Z=-152 (melewati W_in @ X=-118)
  //     - Jalur Masuk Selatan Z=-166 (melewati W_in_2 @ X=-118) + Stub Kanan Z=-166 (-156,4..-198)
  //     - Perpanjangan Distribusi Z=-134 (-147,6..-42) + Stub Kanan Z=-134 (-156,4..-198, selatan OB_control)
  const inQueueLanePts = [[-31.5, -152.0], [-147.6, -152.0]];
  const inSouthLanePts = [[-31.5, -166.0], [-147.6, -166.0]];
  const distEastLanePts = [[-147.6, -134.0], [-42.0, -134.0]];
  // Putar balik ujung timur (sambung 2 jalur buntu Z=-166 & Z=-134 di X=-198 dengan sudut tegas r=8 m!)
  const eastOfficeLoopPts = buildSmoothPath([
    [-156.4, -166.0], [-198.0, -166.0, 8.0], [-198.0, -134.0, 8.0], [-156.4, -134.0],
  ], 14);
  roadGeos.push(
    buildRoadRibbonGeo(inQueueLanePts, 8.8, Y_ROAD),
    buildRoadRibbonGeo(inSouthLanePts, 8.8, Y_ROAD),
    buildRoadRibbonGeo(distEastLanePts, 8.8, Y_ROAD),
    buildRoadRibbonGeo(eastOfficeLoopPts, 8.8, Y_ROAD),
  );

  // 3c & 3d. R_TRUNK_SOUTH_WEST + U-TURN BARAT (2× belok 90° tegas r=7 m + ruas tegak 4 m!) + R_OUT:
  const southWestLoopPts = buildSmoothPath([
    [-42, -134], [254, -134, 7.0], [254, -152, 7.0], [-4.5, -152],
  ], 14);
  const betweenRp = [[187.0, -126.0], [211.0, -126.0]];
  roadGeos.push(
    buildRoadRibbonGeo(southWestLoopPts, 8.8, Y_ROAD),
    buildRoadRibbonGeo(betweenRp, 7.2, Y_ROAD),
  );

  // Transisi masuk cabang RP1 (disjoint di Z >= -129,6, X = 148..169)
  const rpInOuter = [];
  const rpInLine = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const mt = 1 - t;
    const ox = mt * mt * mt * 148.0 + 3 * mt * mt * t * 155.0 + 3 * mt * t * t * 161.0 + t * t * t * 169.0;
    const oz = mt * mt * mt * -129.6 + 3 * mt * mt * t * -129.6 + 3 * mt * t * t * -122.4 + t * t * t * -122.4;
    rpInOuter.push([ox, oz]);
    rpInLine.push([ox, oz - EDGE_INSET]);
  }
  juncGeos.push(buildFlatPolygonGeo([[169.0, -129.6], [148.0, -129.6], ...rpInOuter], Y_ROAD));
  whiteLines.push({ pts: rpInLine, w: 0.16 });

  // Transisi keluar cabang RP2 menuju bahu utara U-turn Barat (disjoint di Z >= -129,6, X = 229..245)
  const rpOutOuter = [];
  const rpOutLine = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const mt = 1 - t;
    const ox = mt * mt * mt * 229.0 + 3 * mt * mt * t * 235.5 + 3 * mt * t * t * 240.0 + t * t * t * 245.0;
    const oz = mt * mt * mt * -122.4 + 3 * mt * mt * t * -122.4 + 3 * mt * t * t * -129.6 + t * t * t * -129.6;
    rpOutOuter.push([ox, oz]);
    rpOutLine.push([ox, oz - EDGE_INSET]);
  }
  juncGeos.push(buildFlatPolygonGeo([[245.0, -129.6], [229.0, -129.6], ...rpOutOuter], Y_ROAD));
  // Potongan sudut luar U-turn NE (serong, sejajar jalur keluar RP2 C_RP 244,-126 → 254,-136; kanstin di trotoar.js)
  //   menggantikan busur luar r 11,4 → garis tepi transisi RP2 lama (rpOutLine) kini di dalam aspal, diganti garis serong
  juncGeos.push(buildFlatPolygonGeo([[229.0, -122.4], [246.4, -122.4], [258.4, -134.4], [258.4, -141.0], [254.0, -141.0], [245.0, -129.6]], Y_ROAD));
  whiteLines.push({ pts: [[246.4 - EDGE_INSET * 0.7071, -122.4 - EDGE_INSET * 0.7071], [258.4 - EDGE_INSET * 0.7071, -134.4 - EDGE_INSET * 0.7071], [258.4 - EDGE_INSET, -141.0]], w: 0.16 });
  void rpOutLine;

  // 3e. R_WEST_LOOP (A_APRON): aspal berhenti rapi di ujung fillet utara J4/J5 (Z=-37,8);
  //     area apron dermaga (Z > -37,8) dibiarkan beton dermaga mulus ber-border kuning 2 lajur 1 arah!
  const westToEast110Pts = buildSmoothPath([
    [-28, -129.6], [-28, -110, 7.5], [-147.6, -110],
  ], 14);
  const eastCorridorPts = [[-152.0, -170.4], [-152.0, -37.8]];
  const apronReturnNorthPts = [[96.0, -37.8], [96.0, -129.6]];
  const apronReturnSouthPts = [[96.0, -138.4], [96.0, -147.6]];
  const apronReturnPts = [...apronReturnNorthPts, [96.0, -138.4], [96.0, -147.6]];
  roadGeos.push(
    buildRoadRibbonGeo(westToEast110Pts, 8.8, Y_ROAD),
    buildRoadRibbonGeo(eastCorridorPts, 8.8, Y_ROAD),
    buildRoadRibbonGeo(apronReturnNorthPts, 8.8, Y_ROAD),
    buildRoadRibbonGeo(apronReturnSouthPts, 8.8, Y_ROAD),
  );

  // 3f. D_BAGGING lintasan tengah Z=-46 (jalan shortcut diagonal lama dihapus sesuai arahan user!)
  const baggingLinkPts = [[-147.6, -46.0], [91.6, -46.0]];
  roadGeos.push(buildRoadRibbonGeo(baggingLinkPts, 8.4, Y_ROAD));

  // 3g. R_HOPPER_LOOP (B_HOPPER untuk SH1..SH4 ATRET): (+124, -129,6..-41,8) + sambungan timur (+119,8..+100,4 @ Z=-46)
  const hopperShaftPts = [[124.0, -129.6], [124.0, -41.8]];
  const hopperEastLinkPts = [[119.8, -46.0], [100.4, -46.0]];
  roadGeos.push(
    buildRoadRibbonGeo(hopperShaftPts, 8.4, Y_ROAD),
    buildRoadRibbonGeo(hopperEastLinkPts, 8.4, Y_ROAD),
  );

  // 3i. F_WEST_PIER (Jalan 2 Arah Dermaga Barat + Bundaran Putar Balik Utara @ X=+237, Z=+268,5, R=8,2 m!)
  const westPierPts = buildSmoothPath([
    [124.0, -41.8], [124.0, -33.5, 6.0], [234.5, -33.5, 8.0], [234.5, 256.0],
  ], 14);
  roadGeos.push(buildRoadRibbonGeo(westPierPts, 8.4, Y_ROAD));

  // Bundaran putar balik ujung utara Dermaga Barat (bebas rel timur 225,5 & rel barat 249,5!)
  const wpBulbCx = 237.0, wpBulbCz = 268.5, wpBulbR = 8.2;
  const wpTangent = (px, pz, sign) => {
    const dx = px - wpBulbCx, dz = pz - wpBulbCz;
    const d = Math.hypot(dx, dz);
    return Math.atan2(dz, dx) + sign * Math.acos(Math.min(0.999, wpBulbR / d));
  };
  const wpAngRight = wpTangent(230.3, 256.0, -1); // sisi timur (-X) ke selatan
  const wpAngLeft = wpTangent(238.7, 256.0, 1);   // sisi barat (+X) ke utara
  let wpSweep = wpAngRight - wpAngLeft;
  while (wpSweep <= 0) wpSweep += Math.PI * 2;
  const wpBulbPoly = [[230.3, 256.0], [238.7, 256.0]];
  const wpBulbEdgeLine = [[238.7 - EDGE_INSET, 256.0]];
  const wpBulbSteps = 26;
  for (let i = 0; i <= wpBulbSteps; i++) {
    const a = wpAngLeft + (wpSweep * i) / wpBulbSteps;
    const ca = Math.cos(a), sa = Math.sin(a);
    wpBulbPoly.push([wpBulbCx + ca * wpBulbR, wpBulbCz + sa * wpBulbR]);
    wpBulbEdgeLine.push([wpBulbCx + ca * (wpBulbR - EDGE_INSET), wpBulbCz + sa * (wpBulbR - EDGE_INSET)]);
  }
  wpBulbEdgeLine.push([230.3 + EDGE_INSET, 256.0]);
  juncGeos.push(buildFlatPolygonGeo(wpBulbPoly, Y_ROAD));

  // 3h. R_MATERIAL_YARD (E_MATERIAL 1 arah Area Tengah, sudut tegas r=7,5 m!)
  const materialYardPts = buildSmoothPath([
    [-6.0, -129.6], [-6.0, -106.0, 7.5], [91.6, -106.0],
  ], 14);
  roadGeos.push(buildRoadRibbonGeo(materialYardPts, 8.4, Y_ROAD));

  // =========================================================================
  // 4. FILLET PERSIMPANGAN STANDAR PELABUHAN ASLI (3,5–5,0 m, bukan sirkuit!)
  // =========================================================================
  const fillets = [
    // J0a: Mulut kiri Plasa Gerbang bertemu W_out (X=-4,5, Z=-156,4)
    { k: [-4.5, -156.4],   uA: [1, 0],  uB: [0, -1], r: 5.0 },
    // J0b: Mulut kanan Plasa Gerbang bertemu Z=-152 & Z=-166 (X=-31,5)
    { k: [-31.5, -156.4],  uA: [-1, 0], uB: [0, -1], r: 2.4 },
    { k: [-31.5, -161.6],  uA: [-1, 0], uB: [0, 1],  r: 2.4 },
    { k: [-31.5, -170.4],  uA: [-1, 0], uB: [0, -1], r: 3.5 },
    // J0c: Jalan Tembus 2 Arah Non-Timbang (X=-22,8..-13,2) di Z=-147,6 & Z=-138,4
    { k: [-22.8, -147.6],  uA: [-1, 0], uB: [0, 1],  r: 2.8 },
    { k: [-13.2, -147.6],  uA: [1, 0],  uB: [0, 1],  r: 2.8 },
    { k: [-22.8, -138.4],  uA: [-1, 0], uB: [0, -1], r: 2.8 },
    { k: [-13.2, -138.4],  uA: [1, 0],  uB: [0, -1], r: 2.8 },
    // J1: Simpang T Koridor Vertikal X=-152 × Z=-110
    { k: [-147.6, -105.6], uA: [1, 0],  uB: [0, 1],  r: 4.0 },
    { k: [-147.6, -114.4], uA: [1, 0],  uB: [0, -1], r: 4.0 },
    // J2: Simpang 4 Koridor Vertikal X=-152 × Z=-134 (area kantor & putar balik timur)
    { k: [-147.6, -129.6], uA: [1, 0],  uB: [0, 1],  r: 4.0 },
    { k: [-147.6, -138.4], uA: [1, 0],  uB: [0, -1], r: 3.5 },
    { k: [-156.4, -129.6], uA: [-1, 0], uB: [0, 1],  r: 4.0 },
    { k: [-156.4, -138.4], uA: [-1, 0], uB: [0, -1], r: 4.0 },
    // J2b: Simpang Koridor Vertikal X=-152 × Jalur Antre W_in (Z=-152) & Jalur Bawah W_in_2 (Z=-166)
    { k: [-147.6, -147.6], uA: [1, 0],  uB: [0, 1],  r: 3.5 },
    { k: [-147.6, -156.4], uA: [1, 0],  uB: [0, -1], r: 2.4 },
    { k: [-147.6, -161.6], uA: [1, 0],  uB: [0, 1],  r: 2.4 },
    { k: [-156.4, -161.6], uA: [-1, 0], uB: [0, 1],  r: 4.0 },
    // Pelebaran tikungan dalam A_APRON/D_BAGGING (-28,-110): r 3,1 → 8 m (trailer truk gandeng, trotoar.js)
    { k: [-32.4, -114.4],  uA: [0, -1], uB: [-1, 0], r: 8.0 },
    // J3: Cabang Barat @ (-28, -134)
    { k: [-32.4, -129.6],  uA: [-1, 0], uB: [0, 1],  r: 5.0 },
    { k: [-23.6, -129.6],  uA: [1, 0],  uB: [0, 1],  r: 4.0 },
    // J4: D_BAGGING @ (-152, -46)
    { k: [-147.6, -50.2],  uA: [0, -1], uB: [1, 0],  r: 5.0 },
    { k: [-147.6, -41.8],  uA: [0, 1],  uB: [1, 0],  r: 4.0 },
    // J5a & J5b: D_BAGGING & B_HOPPER masuk X=+96 @ (+96, -46)
    { k: [91.6, -50.2],    uA: [0, -1], uB: [-1, 0], r: 5.0 },
    { k: [91.6, -41.8],    uA: [0, 1],  uB: [-1, 0], r: 4.0 },
    { k: [100.4, -50.2],   uA: [0, -1], uB: [1, 0],  r: 5.0 },
    { k: [100.4, -41.8],   uA: [0, 1],  uB: [1, 0],  r: 4.0 },
    // J6: X=+96 masuk OUT Z=-152
    { k: [91.6, -147.6],   uA: [-1, 0], uB: [0, 1],  r: 5.0 },
    { k: [100.4, -147.6],  uA: [1, 0],  uB: [0, 1],  r: 4.0 },
    // J7: B_HOPPER @ (+124, -134)
    { k: [119.8, -129.6],  uA: [-1, 0], uB: [0, 1],  r: 5.0 },
    { k: [128.2, -129.6],  uA: [1, 0],  uB: [0, 1],  r: 4.0 },
    // J8: Simpang-T B_HOPPER / F_WEST_PIER @ (+124, -46) menuju koridor pulang X=+96
    { k: [119.8, -50.2],   uA: [0, -1], uB: [-1, 0], r: 4.0 },
    { k: [119.8, -41.8],   uA: [0, 1],  uB: [-1, 0], r: 3.5 },
    // J9: Cabang Area Tengah E_MATERIAL masuk dari Z=-134 di X=-6,0
    { k: [-10.2, -129.6],  uA: [-1, 0], uB: [0, 1],  r: 4.0 },
    { k: [-1.8, -129.6],   uA: [1, 0],  uB: [0, 1],  r: 4.5 },
    // J10: Cabang Area Tengah E_MATERIAL bergabung masuk koridor pulang X=+96 @ (+91,6, -106,0)
    { k: [91.6, -110.2],   uA: [0, -1], uB: [-1, 0], r: 5.0 },
    { k: [91.6, -101.8],   uA: [0, 1],  uB: [-1, 0], r: 4.0 },
  ];

  for (const f of fillets) {
    const { arcRoad, arcLine } = buildFilletArcData(
      f.k[0], f.k[1], f.uA[0], f.uA[1], f.uB[0], f.uB[1], f.r, 10,
    );
    juncGeos.push(buildFlatPolygonGeo([f.k, ...arcRoad], Y_ROAD));
    whiteLines.push({ pts: arcLine, w: 0.16 });
    // Tutup celah sub-piksel di 2 sisi lurus fillet pada Y_SEAL (100% di dalam badan jalan!)
    const [kx, kz] = f.k;
    const [ax, az] = f.uA;
    const [bx, bz] = f.uB;
    const pad = 0.45;
    const pA = arcRoad[0];
    const pB = arcRoad[arcRoad.length - 1];
    sealGeos.push(buildFlatPolygonGeo([
      [kx - (ax + bx) * pad, kz - (az + bz) * pad],
      [pA[0] - bx * pad, pA[1] - bz * pad],
      pA,
      [kx, kz],
      pB,
      [pB[0] - ax * pad, pB[1] - az * pad],
    ], Y_SEAL));
  }

  // Tutup celah sub-piksel (T-junction hairline) di seluruh temu ruas jalan pada Y_SEAL (100% di dalam aspal!)
  const seamSeals = [
    // Koridor Vertikal Timur X=-152 (tepi kiri -147,6 & kanan -156,4)
    [-147.6, -170.2, -147.6, -161.8], [-147.6, -156.2, -147.6, -147.8],
    [-147.6, -138.2, -147.6, -129.8], [-147.6, -114.2, -147.6, -105.8], [-147.6, -50.0, -147.6, -42.0],
    [-156.4, -170.2, -156.4, -161.8], [-156.4, -138.2, -156.4, -129.8],
    // Plasa Gerbang & Jalan Tembus J0c
    [-31.5, -170.2, -31.5, -161.8], [-31.5, -156.2, -31.5, -147.8], [-4.5, -156.2, -4.5, -147.8],
    [-31.3, -176.0, -4.7, -176.0], [-22.6, -147.6, -13.4, -147.6], [-22.6, -138.4, -13.4, -138.4],
    // Sambungan Z=-134, J3, J9, J7, RP1/RP2
    [-42.0, -138.2, -42.0, -129.8], [-32.2, -129.6, -23.8, -129.6], [-10.0, -129.6, -2.0, -129.6],
    [120.0, -129.6, 128.0, -129.6], [148.2, -129.6, 168.8, -129.6], [229.2, -129.6, 244.8, -129.6],
    // Koridor Pulang Barat X=+96 (Z=-46, Z=-106, Crossing Z=-134, J6)
    [91.6, -50.0, 91.6, -42.0], [100.4, -50.0, 100.4, -42.0], [91.6, -110.0, 91.6, -102.0],
    [91.6, -138.2, 91.6, -129.8], [100.4, -138.2, 100.4, -129.8],
    [91.8, -129.6, 100.2, -129.6], [91.8, -138.4, 100.2, -138.4], [91.8, -147.6, 100.2, -147.6],
    // J8, F_WEST_PIER, & Bundaran Utara
    [119.8, -50.0, 119.8, -42.0], [120.0, -41.8, 128.0, -41.8], [230.5, 256.0, 238.5, 256.0],
  ];
  for (const [x0, z0, x1, z1] of seamSeals) addSeamSeal(x0, z0, x1, z1);

  // =========================================================================
  // 5. GARIS TEPI PUTIH / KUNING & GARIS PUTUS-PUTUS MULUT SIMPANG
  // =========================================================================
  const nearBox = (x, z, xmin, xmax, zmin, zmax) => x >= xmin && x <= xmax && z >= zmin && z <= zmax;

  const inQueueSkips = [
    (ex, ez) => ez < -155.0 && ex >= -34.0,                     // J0b fillet selatan Z=-152 (r=2,4)
    (ex, ez) => ez < -155.0 && ex <= -145.1,                    // J2b fillet selatan Z=-152 (r=2,4)
    (ex, ez) => ez > -149.0 && ex <= -144.0,                    // J2b fillet utara Z=-152 (r=3,5)
  ];
  const inSouthSkips = [
    (ex, ez) => ez < -169.0 && ex >= -35.1,                     // J0b fillet selatan Z=-166 (r=3,5)
    (ex, ez) => ez > -163.0 && ex >= -34.0,                     // J0b fillet utara Z=-166 (r=2,4)
    (ex, ez) => ez > -163.0 && ex <= -145.1,                    // J2b fillet utara Z=-166 (r=2,4)
  ];
  const distEastSkips = [
    (ex, ez) => ez > -131.0 && ex <= -143.5,                    // J2 fillet utara (r=4,0)
    (ex, ez) => ez < -137.0 && ex <= -144.0,                    // J2 fillet selatan (r=3,5)
  ];
  const eastOfficeSkips = [
    (ex, ez) => ez > -131.0 && ex >= -160.5,                    // J2 fillet kanan utara (r=4,0)
    (ex, ez) => ez < -137.0 && ez > -139.0 && ex >= -160.5,     // J2 fillet kanan selatan (r=4,0)
    (ex, ez) => ez > -163.0 && ez < -160.5 && ex >= -160.5,     // J2b fillet kanan utara (r=4,0)
  ];
  whiteLines.push(
    ...extractEdgeLines(inQueueLanePts, 4.4, 1, inQueueSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(inQueueLanePts, 4.4, -1, inQueueSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(inSouthLanePts, 4.4, 1, inSouthSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(inSouthLanePts, 4.4, -1, inSouthSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(distEastLanePts, 4.4, 1, distEastSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(distEastLanePts, 4.4, -1, distEastSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(eastOfficeLoopPts, 4.4, 1, eastOfficeSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(eastOfficeLoopPts, 4.4, -1, eastOfficeSkips).map((pts) => ({ pts, w: 0.16 })),
    // Garis tepi sisi luar Plasa Gerbang
    { pts: [[-4.84, -176.0], [-4.84, -161.4]], w: 0.16 },
    { pts: [[-31.16, -176.0], [-31.16, -173.9]], w: 0.16 },
    { pts: [[-31.16, -147.94], [-25.6, -147.94]], w: 0.16 },
    { pts: [[-10.4, -147.94], [-4.5, -147.94]], w: 0.16 },
    // Garis tepi Jalan Tembus 2 Arah
    { pts: [[-22.46, -144.8], [-22.46, -141.2]], w: 0.16 },
    { pts: [[-13.54, -144.8], [-13.54, -141.2]], w: 0.16 },
  );

  const southWestLoopSkips = [
    (ex, ez) => ez > -131.0 && ex >= -37.5 && ex <= -19.5,      // J3 (r=5,0/4,0)
    (ex, ez) => ez > -131.0 && ex >= -14.3 && ex <= 2.8,        // J9 (r=4,0/4,5)
    (ex, ez) => ez < -137.0 && ez > -139.0 && ex >= -25.7 && ex <= -10.3, // J0c (r=2,8)
    (ex, ez) => ez > -139.0 && ez < -129.0 && ex >= 91.95 && ex <= 100.05, // Crossing X=+96 @ Z=-134 (putus tepat di sudut!)
    (ex, ez) => ez > -131.0 && ex >= 114.7 && ex <= 132.3,      // J7 (r=5,0/4,0)
    (ex, ez) => ez > -131.0 && ex >= 147.9 && ex <= 169.1,      // Mulut masuk cabang RP1
    (ex, ez) => ez > -131.0 && ex >= 228.9 && ex <= 245.1,      // Mulut keluar cabang RP2
    (ex, ez) => ex > 245.0 && ez > -141.0 && Math.hypot(ex - 247.0, ez + 141.0) > 8.0, // busur luar U-turn NE → potongan serong
    (ex, ez) => ez < -155.0 && ex <= 0.6,                       // J0a fillet (r=5,0)
    (ex, ez) => ez < -155.0 && ex >= 216.5 && ex <= 223.3,      // Akses masuk parkir depan OB_modular
    (ex, ez) => ez < -147.0 && ez > -149.0 && ex >= 86.5 && ex <= 104.5, // J6 (r=5,0/4,0)
  ];
  whiteLines.push(
    ...extractEdgeLines(southWestLoopPts, 4.4, 1, southWestLoopSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(southWestLoopPts, 4.4, -1, southWestLoopSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(betweenRp, 3.6, 1).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(betweenRp, 3.6, -1).map((pts) => ({ pts, w: 0.16 })),
  );

  const westSkips = [
    (ex, ez) => ex > -148.5 && ex < -146.5 && ez >= -55.3 && ez <= -37.7,  // J4 (r=5,0/4,0)
    (ex, ez) => ex > 90.8 && ex < 92.6 && ez >= -55.3 && ez <= -37.7,      // J5a (r=5,0/4,0)
    (ex, ez) => ex > 99.4 && ex < 101.2 && ez >= -55.3 && ez <= -37.7,     // J5b (r=5,0/4,0)
    (ex, ez) => ex > 90.8 && ex < 92.6 && ez >= -115.3 && ez <= -97.7,     // J10 (r=5,0/4,0)
    (ex, ez) => ex > -40.6 && ex < -32.0 && ez > -122.6 && ez < -114.0,    // tikungan dalam dilebarkan (fillet r=8)
    (ex, ez) => ex > -33.0 && ex < -28.0 && ez <= -124.5,                  // J3 sisi kanan (r=5,0)
    (ex, ez) => ex >= -28.0 && ex < -23.0 && ez <= -125.5,                 // J3 sisi kiri (r=4,0)
    (ex, ez) => ex > 90.0 && ex < 102.0 && ez >= -138.05 && ez <= -129.95, // Crossing X=+96 @ Z=-134 (putus tepat di sudut!)
    (ex, ez) => ex > 90.0 && ex < 96.0 && ez <= -142.5,                    // J6 sisi kanan (r=5,0)
    (ex, ez) => ex >= 96.0 && ex < 102.0 && ez <= -143.5,                  // J6 sisi kiri (r=4,0)
    (ex, ez) => ex > -148.5 && ex < -146.5 && ez >= -118.5 && ez <= -101.5,// J1 vertikal (r=4,0)
    (ex, ez) => ex >= -146.5 && ex <= -143.5 && ez >= -115.0 && ez <= -105.0, // J1 horizontal Z=-110 (r=4,0)
    (ex, ez) => ex < -155.5 && ez >= -142.5 && ez <= -125.5,               // J2 sisi kanan (r=4,0)
    (ex, ez) => ex > -148.5 && ex < -146.5 && ez >= -142.0 && ez <= -125.5,// J2 sisi kiri (r=3,5/4,0)
    (ex, ez) => ex > -148.5 && ex < -146.5 && ez <= -144.0,                // J2b sisi kiri (mulut Z=-152 & Z=-166)
    (ex, ez) => ex < -155.5 && ez <= -157.5,                               // J2b sisi kanan (mulut loop timur)
    (ex, ez) => ez > -16.8,                                                // Apron curve (r=9,0)
  ];
  const materialSkips = [
    (ex, ez) => ex < -6.0 && ez <= -125.5,                                 // J9 kanan (r=4,0)
    (ex, ez) => ex >= -6.0 && ez <= -125.0,                                // J9 kiri (r=4,5)
    (ex, ez) => ez < -106.0 && ex >= 86.5,                                 // J10 selatan (r=5,0)
    (ex, ez) => ez >= -106.0 && ex >= 87.5,                                // J10 utara (r=4,0)
  ];
  whiteLines.push(
    ...extractEdgeLines(westToEast110Pts, 4.4, 1, westSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(westToEast110Pts, 4.4, -1, westSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(eastCorridorPts, 4.4, 1, westSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(eastCorridorPts, 4.4, -1, westSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(apronReturnPts, 4.4, 1, westSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(apronReturnPts, 4.4, -1, westSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(baggingLinkPts, 4.2, 1, [(ex, ez) => (ez < -46 ? (ex <= -142.5 || ex >= 86.5) : (ex <= -143.5 || ex >= 87.5))]).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(baggingLinkPts, 4.2, -1, [(ex, ez) => (ez < -46 ? (ex <= -142.5 || ex >= 86.5) : (ex <= -143.5 || ex >= 87.5))]).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(materialYardPts, 4.2, 1, materialSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(materialYardPts, 4.2, -1, materialSkips).map((pts) => ({ pts, w: 0.16 })),
    // Garis tepi selatan koridor X=-152 di Z=-170,06 (segaris tepi selatan Z=-166)
    { pts: [[-156.4, -170.06], [-147.6, -170.06]], w: 0.16 },
  );

  // Jalur beton apron dermaga (tanpa aspal): border kuning solid kiri-kanan + garis kuning putus-putus tengah
  // memakai busur lingkaran konsentris analitis (24 segmen/kuadran) agar sudut belokan 90° 100% mulus & rapi!
  const Y_APRON_MARK = Y_DECK + 0.012;
  const makeArcPts = (cx, cz, r, a0, a1, steps = 24) => {
    const arr = [];
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      arr.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
    return arr;
  };
  const apronR = 9.0;
  const apronHW = 3.85; // 7,70 m bersih (2 lajur 1 arah @ 3,85 m; tepi laut Z=-4,15 bebas rel laut Z=-3,50!)
  const apronOuterYellow = [
    [-156.06, -37.8],
    [-155.85, -17.0],
    ...makeArcPts(-143.0, -17.0, apronR + apronHW, Math.PI, Math.PI * 0.5, 24).slice(1),
    ...makeArcPts(87.0, -17.0, apronR + apronHW, Math.PI * 0.5, 0, 24),
    [100.06, -37.8],
  ];
  const apronInnerYellow = [
    [-147.94, -37.8],
    [-148.15, -17.0],
    ...makeArcPts(-143.0, -17.0, apronR - apronHW, Math.PI, Math.PI * 0.5, 24).slice(1),
    ...makeArcPts(87.0, -17.0, apronR - apronHW, Math.PI * 0.5, 0, 24),
    [91.94, -37.8],
  ];
  // Garis putus-putus tengah mulai dari Z=-29,5 (bersih di luar zona transisi & zebra cross Z=-35,8!)
  const apronCenterYellow = [
    [-152.0, -29.5],
    ...makeArcPts(-143.0, -17.0, apronR, Math.PI, Math.PI * 0.5, 24),
    ...makeArcPts(87.0, -17.0, apronR, Math.PI * 0.5, 0, 24),
    [96.0, -29.5],
  ];
  // Kurva penuh sumbu apron untuk pita jejak roda beton sangat halus (gradasi alami di dalam border kuning)
  const apronWearCenter = [
    [-152.0, -37.8],
    ...makeArcPts(-143.0, -17.0, apronR, Math.PI, Math.PI * 0.5, 24),
    ...makeArcPts(87.0, -17.0, apronR, Math.PI * 0.5, 0, 24),
    [96.0, -37.8],
  ];
  const apronWearGeo = buildRoadRibbonGeo(apronWearCenter, apronHW * 2, Y_DECK + 0.007, { uvRepeatLen: 16 });
  const apronTransGeos = [
    buildApronTransitionGeo(-152.0, -37.8, -31.8, 8.8, Y_ROAD, Y_DECK + 0.009),
    buildApronTransitionGeo(96.0, -37.8, -31.8, 8.8, Y_ROAD, Y_DECK + 0.009),
  ];

  yellowLines.push(
    { pts: apronOuterYellow, w: 0.24, y: Y_APRON_MARK, onConcrete: true },
    { pts: apronInnerYellow, w: 0.24, y: Y_APRON_MARK, onConcrete: true },
    // 3 garis peringatan kecepatan (rumble bars) kuning di mulut masuk (-152) & keluar (+96) apron
    ...[-30.8, -30.0, -29.2].map((rz) => ({ pts: [[-155.6, rz], [-148.4, rz]], w: 0.18, y: Y_APRON_MARK, onConcrete: true })),
    ...[-30.8, -30.0, -29.2].map((rz) => ({ pts: [[92.4, rz], [99.6, rz]], w: 0.18, y: Y_APRON_MARK, onConcrete: true })),
  );
  dashedYellowLines.push({
    pts: apronCenterYellow,
    w: 0.16,
    dash: 2.6,
    gap: 2.4,
    y: Y_APRON_MARK,
    onConcrete: true,
  });

  const hopperShaftSkips = [
    (ex, ez) => (ex < 124.0 ? ez <= -124.5 : ez <= -125.5),     // J7 (r=5,0 kanan / 4,0 kiri)
    (ex, ez) => ex < 121.0 && ez >= -54.3 && ez <= -38.2,       // Simpang-T J8 timur @ Z=-46
    (ex, ez) => ex > 127.0 && ez > -100.0 && ez < -58.0,        // Sisi SH1..SH4 ATRET
  ];
  const hopperEastSkips = [
    (ex, ez) => (ez < -46.0 ? (ex <= 105.5 || ex >= 115.7) : (ex <= 104.5 || ex >= 116.2)), // J5b & J8 fillet
  ];
  const westPierSkips = [
    (ex, ez) => ex < 121.0 && ez <= -38.2, // J8 fillet utara (r=3,5)
  ];
  whiteLines.push(
    ...extractEdgeLines(hopperShaftPts, 4.2, 1, hopperShaftSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(hopperShaftPts, 4.2, -1, hopperShaftSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(hopperEastLinkPts, 4.2, 1, hopperEastSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(hopperEastLinkPts, 4.2, -1, hopperEastSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(westPierPts, 4.2, 1, westPierSkips).map((pts) => ({ pts, w: 0.16 })),
    ...extractEdgeLines(westPierPts, 4.2, -1, westPierSkips).map((pts) => ({ pts, w: 0.16 })),
    // Garis tepi putih melingkari bundaran putar balik utara Dermaga Barat
    { pts: wpBulbEdgeLine, w: 0.16 },
  );
  // Garis kuning ganda pemisah 2 arah sepanjang F_WEST_PIER + pulau kuning tengah bundaran putar balik
  const westPierCenterPts = clipPathEnd(clipPathStart(westPierPts, 1, -39.0, true), 1, 255.0, false);
  const wpIslandRing = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    wpIslandRing.push([wpBulbCx + Math.cos(a) * 2.4, wpBulbCz + Math.sin(a) * 2.4]);
  }
  yellowLines.push(
    ...extractEdgeLines(westPierCenterPts, EDGE_INSET + 0.14, 1).map((pts) => ({ pts, w: 0.13 })),
    ...extractEdgeLines(westPierCenterPts, EDGE_INSET + 0.14, -1).map((pts) => ({ pts, w: 0.13 })),
    { pts: wpIslandRing, w: 0.22 },
  );
  dashedYellowLines.push({
    pts: [[127.86, -98.5], [127.86, -60.0]],
    w: 0.16,
    dash: 1.4,
    gap: 1.0,
  });

  // Pembagi 2 lajur searah saja (seluruh garis putus-putus mulut simpang dihapus agar persimpangan bersih!)
  dashedWhiteLines.push(
    // Pembagi 2 lajur searah (4,2–4,4 m × 2, standar pengetahuan/standar-jalan-trotoar.md)
    { pts: [[-38.5, -152.0], [-85.5, -152.0]], w: 0.14, dash: 2.6, gap: 2.4 }, // Jalur antre W_in (bebas zebra -35,2!)
    { pts: [[-39.0, -166.0], [-85.5, -166.0]], w: 0.14, dash: 2.6, gap: 2.4 }, // Jalur masuk W_in_2
    { pts: [[-143.0, -134.0], [-34.0, -134.0]], w: 0.14, dash: 2.6, gap: 2.4 }, // Trunk Z=-134 timur
    { pts: [[2.0, -134.0], [88.0, -134.0]], w: 0.14, dash: 2.6, gap: 2.4 },     // Trunk Z=-134 tengah
    { pts: [[104.0, -134.0], [116.0, -134.0]], w: 0.14, dash: 2.4, gap: 2.2 },  // Trunk Z=-134 J6..J7
    { pts: [[132.0, -134.0], [242.0, -134.0]], w: 0.14, dash: 2.6, gap: 2.4 },  // Trunk Z=-134 barat
    { pts: [[242.0, -152.0], [106.0, -152.0]], w: 0.14, dash: 2.6, gap: 2.4 },  // Pulang OUT barat
    { pts: [[86.0, -152.0], [69.5, -152.0]], w: 0.14, dash: 2.6, gap: 2.4 },    // Pulang OUT sebelum W_out
    { pts: [[12.0, -152.0], [3.5, -152.0]], w: 0.14, dash: 2.2, gap: 2.0 },     // Pulang OUT setelah W_out
    { pts: clipPathEnd(clipPathStart(southWestLoopPts, 0, 242.0, true), 0, 242.0, true), w: 0.14, dash: 2.4, gap: 2.2 }, // Lengkung U-Turn Barat
    { pts: [[-152.0, -125.0], [-152.0, -118.0]], w: 0.14, dash: 2.2, gap: 2.0 }, // Koridor X=-152 (J2..J1)
    { pts: [[-152.0, -95.0], [-152.0, -61.8]], w: 0.14, dash: 2.6, gap: 2.4 },  // Koridor X=-152 (bebas zebra OB -98 & CB -58!)
    // Pembagi 2 lajur searah di Putar Balik Timur (X=-198) & koridor utama
    { pts: [[-162.0, -166.0], [-190.0, -166.0]], w: 0.14, dash: 2.4, gap: 2.2 }, // Loop timur bawah
    { pts: [[-198.0, -158.0], [-198.0, -142.0]], w: 0.14, dash: 2.4, gap: 2.2 }, // Loop timur vertikal
    { pts: [[-190.0, -134.0], [-162.0, -134.0]], w: 0.14, dash: 2.4, gap: 2.2 }, // Loop timur atas
    { pts: [[96.0, -63.0], [96.0, -98.0]], w: 0.14, dash: 2.6, gap: 2.4 },       // Koridor X=+96 (bebas zebra J5 -60!)
    { pts: [[96.0, -114.0], [96.0, -128.0]], w: 0.14, dash: 2.4, gap: 2.2 },     // Koridor X=+96 (J10..Z=-134)
    { pts: [[-141.0, -46.0], [-66.5, -46.0]], w: 0.14, dash: 2.6, gap: 2.4 },    // D_BAGGING timur zebra
    { pts: [[-58.0, -46.0], [84.0, -46.0]], w: 0.14, dash: 2.6, gap: 2.4 },      // D_BAGGING barat zebra
    { pts: [[-141.0, -110.0], [-65.0, -110.0]], w: 0.14, dash: 2.6, gap: 2.4 },  // Z=-110 timur zebra
    { pts: [[-56.5, -110.0], [-39.0, -110.0]], w: 0.14, dash: 2.4, gap: 2.2 },   // Z=-110 barat zebra
    { pts: [[5.0, -106.0], [84.0, -106.0]], w: 0.14, dash: 2.6, gap: 2.4 },      // E_MATERIAL
    { pts: [[124.0, -122.0], [124.0, -108.5]], w: 0.14, dash: 2.4, gap: 2.2 },   // X=+124 selatan zebra
    { pts: [[124.0, -100.5], [124.0, -54.0]], w: 0.14, dash: 2.6, gap: 2.4 },    // X=+124 zona SH1..SH4
  );

  // Garis pemandu kuning simpel & rapi di tepi luar dek/ramp 3 Jembatan Timbang (tanpa silang/arsir ramai!)
  for (const [wx, wz] of [[-118.0, -152.0], [-118.0, -166.0], [38.0, -152.0]]) {
    for (const s of [-1, 1]) {
      yellowLines.push({
        pts: [
          [wx + 23.8, wz + s * 2.15],
          [wx - 23.8, wz + s * 2.15],
        ],
        w: 0.14,
      });
    }
  }

  // =========================================================================
  // 6. TROTOAR & KANSTIN CHAMFER STANDAR SW (LURUS + 31 BELOKAN FILLET + LENGKUNG + MEDIAN!)
  // =========================================================================
  const { curbGeos, deckGeos: sidewalkGeos, edgingGeos, drainGeos } = buildWorldSidewalks({
    yBase: Y_ROAD,
    fillets,
  });

  // =========================================================================
  // 7. ZEBRA CROSS & STOP LINE (termasuk mulut simpang gerbang sesuai Gambar #3!)
  // =========================================================================
  zebraCrossings.push(
    // 1. Luar Gerbang 6 Lajur (melintang penuh 25,6 m!)
    { x: -18.0, z: -191.5, fx: 0, fz: 1, spanWidth: 25.4, length: 3.0 },
    // 2. Mulut Kiri Persimpangan Gerbang (arah dari W_out, garis hijau kiri Gambar #3!)
    { x: -1.0, z: -152.0, fx: -1, fz: 0, spanWidth: 7.8, length: 3.0 },
    // 3. Mulut Kanan Persimpangan Gerbang (arah ke Staging Yard/GP, garis hijau kanan Gambar #3!)
    { x: -35.2, z: -166.0, fx: -1, fz: 0, spanWidth: 7.8, length: 3.0 },
    // 4. Selatan Gedung Kontrol CB (melintang Z=-110)
    { x: -61.5, z: -110.0, fx: -1, fz: 0, spanWidth: 7.6, length: 3.0 },
    // 5. Utara Gedung Kontrol CB (melintang Z=-46 ke Dermaga Utama)
    { x: -61.5, z: -46.0, fx: 1, fz: 0, spanWidth: 7.2, length: 3.0 },
    // 6. Akses Pekerja Zona Silo (melintang X=+124)
    { x: 124.0, z: -104.0, fx: 0, fz: 1, spanWidth: 7.2, length: 3.0 },
    // 7. Mulut Kanan Gerbang Jalur Antre W_in (pasangan zebra Z=-166 menuju pulau median & J0c)
    { x: -35.2, z: -152.0, fx: -1, fz: 0, spanWidth: 7.8, length: 3.0 },
    // 8. Akses Gedung Kantor 8 Lt OB_control (melintang X=-152 tepat utara simpang J1)
    { x: -152.0, z: -98.0, fx: 0, fz: 1, spanWidth: 7.8, length: 3.0 },
    // 9. Simpang Gedung Kontrol CB_main (melintang X=-152 tepat selatan simpang J4)
    { x: -152.0, z: -58.0, fx: 0, fz: 1, spanWidth: 7.8, length: 3.0 },
    // 10. Penghubung Gudang Transit Shed ↔ Zona Silo (melintang X=+96 tepat selatan simpang J5)
    { x: 96.0, z: -60.0, fx: 0, fz: -1, spanWidth: 7.8, length: 3.0 },
    // 11–13. Simpang 4 J2 (X=-152 × Z=-134, akses kantor & loop timur)
    { x: -152.0, z: -122.5, fx: 0, fz: 1, spanWidth: 7.8, length: 3.0 },
    { x: -162.5, z: -134.0, fx: 1, fz: 0, spanWidth: 7.8, length: 3.0 },
    { x: -141.0, z: -134.0, fx: 1, fz: 0, spanWidth: 7.8, length: 3.0 },
    // 14–16. Simpang J2b timur, J1 barat, & J4 barat
    { x: -162.5, z: -166.0, fx: -1, fz: 0, spanWidth: 7.8, length: 3.0 },
    { x: -141.0, z: -110.0, fx: -1, fz: 0, spanWidth: 7.8, length: 3.0 },
    { x: -139.0, z: -46.0, fx: 1, fz: 0, spanWidth: 7.4, length: 3.0 },
    // 17–18. Mulut cabang J3 (Z=-110) & J9 (E_MATERIAL)
    { x: -28.0, z: -122.0, fx: 0, fz: 1, spanWidth: 7.8, length: 3.0 },
    { x: -6.0, z: -122.0, fx: 0, fz: 1, spanWidth: 7.4, length: 3.0 },
    // 19–21. Perempatan Utama X=+96 × Z=-134 (sisi timur, barat, & utara)
    { x: 89.0, z: -134.0, fx: 1, fz: 0, spanWidth: 7.8, length: 3.0 },
    { x: 103.0, z: -134.0, fx: 1, fz: 0, spanWidth: 7.8, length: 3.0 },
    { x: 96.0, z: -126.5, fx: 0, fz: -1, spanWidth: 7.8, length: 3.0 },
    // 22–25. Simpang J5a timur, J5b/J8 tengah, J10 timur, & J7 utara
    { x: 84.0, z: -46.0, fx: 1, fz: 0, spanWidth: 7.4, length: 3.0 },
    { x: 110.5, z: -46.0, fx: -1, fz: 0, spanWidth: 7.4, length: 3.0 },
    { x: 84.0, z: -106.0, fx: 1, fz: 0, spanWidth: 7.4, length: 3.0 },
    { x: 124.0, z: -122.0, fx: 0, fz: 1, spanWidth: 7.4, length: 3.0 },
    // 26–27. Zebra Cross Transisi Mulut Masuk (-152) & Keluar (+96) Apron Dermaga (menyambung ujung landai trotoar!)
    { x: -152.0, z: -35.6, fx: 0, fz: 1, spanWidth: 7.4, length: 2.8, y: Y_APRON_MARK + 0.002, color: 'apronYellow' },
    { x: 96.0, z: -35.6, fx: 0, fz: -1, spanWidth: 7.4, length: 2.8, y: Y_APRON_MARK + 0.002, color: 'apronYellow' },
  );

  stopLines.push(
    // Stop line 3 lajur masuk sebelum Zebra Cross luar gerbang
    { x: -25.4, z: -194.2, fx: 0, fz: 1, w: 12.0, thickness: 0.36, color: 'white' },
    // Stop line di mulut kiri & kanan simpang gerbang
    { x: 2.0, z: -152.0, fx: -1, fz: 0, w: 7.8, thickness: 0.36, color: 'white' },
    { x: -32.4, z: -152.0, fx: -1, fz: 0, w: 7.8, thickness: 0.34, color: 'white' },
    // Stop line Jalan Tembus 2 Arah (sebelum masuk Z=-134 & sebelum turun ke Plasa Gerbang)
    { x: -20.4, z: -139.2, fx: 0, fz: 1, w: 4.0, thickness: 0.32, color: 'white' },
    { x: -15.6, z: -146.8, fx: 0, fz: -1, w: 4.0, thickness: 0.32, color: 'white' },
    // Stop line sebelum Jembatan Timbang Masuk (W_in @ Z=-152, W_in_2 @ Z=-166) & Keluar (W_out)
    { x: -91.5, z: -152.0, fx: -1, fz: 0, w: 7.6, thickness: 0.38, color: 'white' },
    { x: -91.5, z: -166.0, fx: -1, fz: 0, w: 7.6, thickness: 0.38, color: 'white' },
    { x: 63.6, z: -152.0, fx: -1, fz: 0, w: 7.6, thickness: 0.38, color: 'white' },
    // Stop line sisi datang sebelum seluruh Zebra Cross persimpangan
    { x: -58.6, z: -110.0, fx: -1, fz: 0, w: 7.6, thickness: 0.34, color: 'white' },
    { x: -64.4, z: -46.0, fx: 1, fz: 0, w: 7.2, thickness: 0.34, color: 'white' },
    { x: -152.0, z: -100.8, fx: 0, fz: 1, w: 7.8, thickness: 0.34, color: 'white' },
    { x: -152.0, z: -60.8, fx: 0, fz: 1, w: 7.8, thickness: 0.34, color: 'white' },
    { x: -165.3, z: -134.0, fx: 1, fz: 0, w: 7.8, thickness: 0.34, color: 'white' },
    { x: -159.7, z: -166.0, fx: -1, fz: 0, w: 7.8, thickness: 0.34, color: 'white' },
    { x: -138.2, z: -110.0, fx: -1, fz: 0, w: 7.8, thickness: 0.34, color: 'white' },
    { x: 86.2, z: -134.0, fx: 1, fz: 0, w: 7.8, thickness: 0.34, color: 'white' },
    { x: 96.0, z: -123.7, fx: 0, fz: -1, w: 7.8, thickness: 0.34, color: 'white' },
    { x: 96.0, z: -57.2, fx: 0, fz: -1, w: 7.8, thickness: 0.34, color: 'white' },
    { x: 81.2, z: -46.0, fx: 1, fz: 0, w: 7.4, thickness: 0.34, color: 'white' },
    { x: 81.2, z: -106.0, fx: 1, fz: 0, w: 7.4, thickness: 0.34, color: 'white' },
    { x: 124.0, z: -106.8, fx: 0, fz: 1, w: 7.2, thickness: 0.34, color: 'white' },
    // Stop line sebelum Receiving Pit RP1 & RP2 (arah Barat +X)
    { x: 167.8, z: -126.0, fx: 1, fz: 0, w: 7.0, thickness: 0.36, color: 'yellow' },
    { x: 209.8, z: -126.0, fx: 1, fz: 0, w: 7.0, thickness: 0.36, color: 'yellow' },
    // Stop line transisi mulut Apron Dermaga (sisi datang aspal di -152 & sisi datang beton di +96)
    { x: -152.0, z: -38.6, fx: 0, fz: 1, w: 7.8, thickness: 0.36, color: 'white' },
    { x: 96.0, z: -33.2, fx: 0, fz: -1, w: 7.6, thickness: 0.36, color: 'yellow', y: Y_APRON_MARK + 0.002, onConcrete: true },
  );

  // =========================================================================
  // 8. PANAH ARAH JALAN REALISTIS & SIMBOL TEKS (STOP / MAX 20 / ATRET)
  // =========================================================================
  arrowsAndSymbols.push(
    // 3 Lajur MASUK di Jalan Akses Luar Gerbang (kanan -X)
    { type: 'straight',      x: -21.1, z: -202.5, fx: 0, fz: 1, w: 1.9, l: 4.8 },
    { type: 'straight',      x: -25.4, z: -202.5, fx: 0, fz: 1, w: 1.9, l: 4.8 },
    { type: 'straight',      x: -29.7, z: -202.5, fx: 0, fz: 1, w: 1.9, l: 4.8 },
    { type: 'max20',         x: -25.4, z: -209.5, fx: 0, fz: 1, w: 2.2, l: 4.0 },
    { type: 'stopText',      x: -25.4, z: -196.6, fx: 0, fz: 1, w: 2.8, l: 3.4 },

    // 3 Lajur KELUAR di Jalan Akses Luar Gerbang (kiri +X)
    { type: 'straight',      x: -14.9, z: -202.5, fx: 0, fz: -1, w: 1.9, l: 4.8 },
    { type: 'straight',      x: -10.6, z: -202.5, fx: 0, fz: -1, w: 1.9, l: 4.8 },
    { type: 'straight',      x: -6.3,  z: -202.5, fx: 0, fz: -1, w: 1.9, l: 4.8 },

    // Di dalam Plasa Persimpangan Gerbang:
    // Lajur masuk dalam (-21,1): LURUS ke Jalan Tembus 2 Arah (mobil kantor/non-timbang)
    { type: 'straight',      x: -21.1, z: -170.5, fx: 0, fz: 1, w: 1.9, l: 4.6 },
    // Lajur masuk tengah & luar (-25,4 & -29,7): BELOK KANAN (-X) ke koridor truk (GP / W_in)!
    { type: 'turnRight',     x: -25.4, z: -170.5, fx: 0, fz: 1, w: 2.1, l: 4.6 },
    { type: 'turnRight',     x: -29.7, z: -170.5, fx: 0, fz: 1, w: 2.1, l: 4.6 },
    // 3 Lajur keluar di dalam plasa mengarah turun (-Z) ke 3 portal keluar
    { type: 'straight',      x: -14.9, z: -170.5, fx: 0, fz: -1, w: 1.9, l: 4.6 },
    { type: 'straight',      x: -10.6, z: -170.5, fx: 0, fz: -1, w: 1.9, l: 4.6 },
    { type: 'straight',      x: -6.3,  z: -170.5, fx: 0, fz: -1, w: 1.9, l: 4.6 },

    // Jalan Tembus 2 Arah Non-Timbang (Area Lingkaran Kuning!)
    { type: 'straight',      x: -20.4, z: -143.0, fx: 0, fz: 1,  w: 1.9, l: 4.4 }, // Masuk langsung pelabuhan
    { type: 'straight',      x: -15.6, z: -143.0, fx: 0, fz: -1, w: 1.9, l: 4.4 }, // Keluar langsung ke gate!

    // Koridor Masuk Selatan (Z=-166 → W_in_2) & Jalur Antre Aspal (Z=-152 → W_in) — 2 lajur searah!
    { type: 'straight',      x: -46.0,  z: -163.85, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -46.0,  z: -168.15, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'max20',         x: -66.0,  z: -163.85, fx: -1, fz: 0, w: 2.1, l: 3.8 },
    { type: 'stopText',      x: -88.2,  z: -166.0,  fx: -1, fz: 0, w: 2.6, l: 3.4 },
    { type: 'stopText',      x: -88.2,  z: -152.0,  fx: -1, fz: 0, w: 2.6, l: 3.4 },

    // Perpanjangan Koridor Vertikal Timur (X=-152) naik ke Utara (+Z)
    { type: 'straight',      x: -152.0,  z: -159.0, fx: 0, fz: 1, w: 1.9, l: 4.2 },
    { type: 'straightLeft',  x: -152.0,  z: -143.0, fx: 0, fz: 1, w: 2.2, l: 4.5 },

    // Koridor Distribusi Z=-134 (2 lajur searah ke Barat +X: lajur kiri -Z = -136,15, lajur kanan +Z = -131,85)
    { type: 'straight',      x: -125.0, z: -136.15, fx: 1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -125.0, z: -131.85, fx: 1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -75.0,  z: -136.15, fx: 1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -75.0,  z: -131.85, fx: 1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straightRight', x: -39.0,  z: -131.85, fx: 1, fz: 0, w: 2.0, l: 4.6 },
    { type: 'straightRight', x: -16.5,  z: -131.85, fx: 1, fz: 0, w: 2.0, l: 4.6 },
    { type: 'straight',      x: 15.0,   z: -136.15, fx: 1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 15.0,   z: -131.85, fx: 1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'max20',         x: 55.0,   z: -136.15, fx: 1, fz: 0, w: 2.1, l: 3.8 },
    { type: 'straightRight', x: 108.0,  z: -131.85, fx: 1, fz: 0, w: 2.0, l: 4.6 },

    // Jalur Internal Area Tengah E_MATERIAL (2 lajur searah: Z=-108,1 & Z=-103,9)
    { type: 'straight',      x: 18.0,   z: -108.1, fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: 18.0,   z: -103.9, fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: 56.0,   z: -108.1, fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: 56.0,   z: -103.9, fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'turnLeft',      x: 75.5,   z: -108.1, fx: 1, fz: 0, w: 2.0, l: 4.4 },

    // Loop Gudang, Control Building, & Apron (2 lajur searah!)
    { type: 'straight',      x: -46.0,   z: -107.85, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -46.0,   z: -112.15, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -92.0,   z: -107.85, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -92.0,   z: -112.15, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -149.85, z: -80.0,  fx: 0,  fz: 1, w: 1.8, l: 4.5 },
    { type: 'straight',      x: -154.15, z: -80.0,  fx: 0,  fz: 1, w: 1.8, l: 4.5 },
    { type: 'straightLeft',  x: -149.85, z: -65.5,  fx: 0,  fz: 1, w: 2.0, l: 4.6 },

    // Lintas Tengah D_BAGGING (Z=-46, 2 lajur searah: -48,1 & -43,9)
    { type: 'straight',      x: -95.0,  z: -48.1,  fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: -95.0,  z: -43.9,  fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: -25.0,  z: -48.1,  fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: -25.0,  z: -43.9,  fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: 40.0,   z: -48.1,  fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: 40.0,   z: -43.9,  fx: 1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'turnLeft',      x: 75.5,   z: -48.1,  fx: 1, fz: 0, w: 2.0, l: 4.4 },

    // Jalur Beton Apron Dermaga Utama (tanpa aspal, 2 lajur 1 arah ber-border & panah kuning tegas @ Y_APRON_MARK!)
    { type: 'max20',         x: -152.0,  z: -32.2,  fx: 0, fz: 1,  w: 2.0, l: 3.6, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: -149.95, z: -24.5,  fx: 0, fz: 1,  w: 1.7, l: 4.2, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: -154.05, z: -24.5,  fx: 0, fz: 1,  w: 1.7, l: 4.2, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: -102.0,  z: -6.12,  fx: 1, fz: 0,  w: 1.7, l: 4.4, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: -102.0,  z: -9.88,  fx: 1, fz: 0,  w: 1.7, l: 4.4, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: -45.0,   z: -6.12,  fx: 1, fz: 0,  w: 1.7, l: 4.4, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: -45.0,   z: -9.88,  fx: 1, fz: 0,  w: 1.7, l: 4.4, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: 10.0,    z: -6.12,  fx: 1, fz: 0,  w: 1.7, l: 4.4, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: 10.0,    z: -9.88,  fx: 1, fz: 0,  w: 1.7, l: 4.4, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: 58.0,    z: -6.12,  fx: 1, fz: 0,  w: 1.7, l: 4.4, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: 58.0,    z: -9.88,  fx: 1, fz: 0,  w: 1.7, l: 4.4, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: 93.95,   z: -24.5,  fx: 0, fz: -1, w: 1.7, l: 4.2, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'straight',      x: 98.05,   z: -24.5,  fx: 0, fz: -1, w: 1.7, l: 4.2, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },
    { type: 'stopText',      x: 96.0,    z: -28.0,  fx: 0, fz: -1, w: 2.3, l: 3.0, color: 'yellow', y: Y_APRON_MARK, onConcrete: true },

    // Koridor Pulang Selatan (X=+96, 2 lajur searah ke Selatan -Z: 93,85 & 98,15)
    { type: 'straight',      x: 93.85,  z: -74.0,  fx: 0, fz: -1, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 98.15,  z: -74.0,  fx: 0, fz: -1, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 93.85,  z: -118.0, fx: 0, fz: -1, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 98.15,  z: -118.0, fx: 0, fz: -1, w: 1.8, l: 4.5 },
    { type: 'turnLeft',      x: 93.85,  z: -141.5, fx: 0, fz: -1, w: 1.9, l: 4.4 },

    // Jalan Pinggir SH1..SH4 (X=+124, 2 lajur searah ke Utara +Z: 121,9 & 126,1) & Label ATRET
    { type: 'straight',      x: 126.1,  z: -116.0, fx: 0, fz: 1, w: 1.8, l: 4.4 },
    { type: 'straight',      x: 121.9,  z: -116.0, fx: 0, fz: 1, w: 1.8, l: 4.4 },
    { type: 'straight',      x: 126.1,  z: -80.0,  fx: 0, fz: 1, w: 1.8, l: 4.4 },
    { type: 'straight',      x: 121.9,  z: -80.0,  fx: 0, fz: 1, w: 1.8, l: 4.4 },
    { type: 'straightRight', x: 121.9,  z: -56.0,  fx: 0, fz: 1, w: 2.0, l: 4.5 },
    ...SH_ATRET_BAYS.map((b) => ({
      type: 'atretText', x: 134.8, z: b.z, fx: -1, fz: 0, w: 2.2, l: 3.8, color: 'yellow',
    })),

    // Jalan Baru 2 Arah Akses Dermaga Barat (F_WEST_PIER: lajur kiri Indonesia!)
    { type: 'straight',      x: 155.0,  z: -35.6,  fx: 1,  fz: 0, w: 1.7, l: 4.2 }, // Masuk ke Barat (+X)
    { type: 'straight',      x: 202.0,  z: -35.6,  fx: 1,  fz: 0, w: 1.7, l: 4.2 },
    { type: 'straight',      x: 155.0,  z: -31.4,  fx: -1, fz: 0, w: 1.7, l: 4.2 }, // Pulang ke Timur (-X)
    { type: 'straight',      x: 202.0,  z: -31.4,  fx: -1, fz: 0, w: 1.7, l: 4.2 },
    { type: 'straight',      x: 236.6,  z: 10.0,   fx: 0,  fz: 1, w: 1.7, l: 4.2 }, // Naik Dermaga Barat (+Z)
    { type: 'straight',      x: 236.6,  z: 120.0,  fx: 0,  fz: 1, w: 1.7, l: 4.2 },
    { type: 'straight',      x: 236.6,  z: 225.0,  fx: 0,  fz: 1, w: 1.7, l: 4.2 },
    { type: 'straight',      x: 232.4,  z: 10.0,   fx: 0,  fz: -1, w: 1.7, l: 4.2 }, // Turun Dermaga Barat (-Z)
    { type: 'straight',      x: 232.4,  z: 120.0,  fx: 0,  fz: -1, w: 1.7, l: 4.2 },
    { type: 'straight',      x: 232.4,  z: 225.0,  fx: 0,  fz: -1, w: 1.7, l: 4.2 },
    // Panah bundaran putar balik utara Dermaga Barat (kiri masuk +Z -> belok ke kanan -X -> turun -Z)
    { type: 'turnRight',     x: 241.4,  z: 268.5,  fx: 0,  fz: 1,  w: 1.7, l: 3.8 },
    { type: 'turnRight',     x: 237.0,  z: 273.3,  fx: -1, fz: 0,  w: 1.7, l: 3.8 },
    { type: 'straight',      x: 232.2,  z: 267.0,  fx: 0,  fz: -1, w: 1.7, l: 3.8 },
    // Panah putar balik ujung timur (X=-198)
    { type: 'straight',      x: -176.0, z: -163.85, fx: -1, fz: 0, w: 1.8, l: 4.4 },
    { type: 'straight',      x: -195.85, z: -150.0, fx: 0,  fz: 1, w: 1.8, l: 4.4 },
    { type: 'straight',      x: -176.0, z: -136.15, fx: 1,  fz: 0, w: 1.8, l: 4.4 },

    // Cabang Receiving Pit C_RP & Bypass Z=-134 (2 lajur searah!)
    { type: 'straightRight', x: 144.0,  z: -131.85, fx: 1,  fz: 0, w: 2.0, l: 4.6 },
    { type: 'straight',      x: 199.0,  z: -136.15, fx: 1,  fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 199.0,  z: -131.85, fx: 1,  fz: 0, w: 1.8, l: 4.5 },
    { type: 'stopText',      x: 164.8,  z: -126.0,  fx: 1,  fz: 0, w: 2.5, l: 3.2, color: 'yellow' },
    { type: 'straight',      x: 197.0,  z: -126.0,  fx: 1,  fz: 0, w: 2.1, l: 4.6 },
    { type: 'stopText',      x: 206.8,  z: -126.0,  fx: 1,  fz: 0, w: 2.5, l: 3.2, color: 'yellow' },
    { type: 'turnLeft',      x: 256.0,  z: -143.0,  fx: 0,  fz: -1, w: 2.0, l: 4.5 },
    { type: 'straight',      x: 212.0,  z: -149.85, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 212.0,  z: -154.15, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 162.0,  z: -149.85, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 162.0,  z: -154.15, fx: -1, fz: 0, w: 1.8, l: 4.5 },

    // Koridor Keluar W_out (Z=-152) -> Plasa Gerbang
    { type: 'straight',      x: 122.0,  z: -149.85, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'straight',      x: 122.0,  z: -154.15, fx: -1, fz: 0, w: 1.8, l: 4.5 },
    { type: 'stopText',      x: 66.5,   z: -152.0,  fx: -1, fz: 0, w: 2.6, l: 3.4 },
    { type: 'straightRight', x: 8.5,    z: -154.15, fx: -1, fz: 0, w: 2.0, l: 4.5 },
  );

  // =========================================================================
  // 9. GABUNGKAN GEOMETRI PER MATERIAL (hemat draw call!)
  // =========================================================================
  const mergeStatic = (geos, mat, name, { castShadow = false, receiveShadow = true } = {}) => {
    const valid = geos.filter(Boolean);
    if (!valid.length) return;
    const merged = valid.length === 1 ? valid[0] : mergeGeometries(valid, false);
    if (valid.length > 1) for (const g of valid) g.dispose();
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    disposables.push(merged);
    group.add(mesh);
  };

  mergeStatic(roadGeos, roadMat, 'road_network');
  mergeStatic(apronRoadGeos, roadMat, 'road_apron');
  mergeStatic(accessRoadGeos, roadMat, 'road_access2way');
  mergeStatic(juncGeos, juncMat, 'road_junctions');
  mergeStatic(sealGeos, sealMat, 'road_seam_seal');
  mergeStatic([apronWearGeo], apronWearMat, 'roadMark_apronLaneWear');
  mergeStatic(apronTransGeos, apronTransMat, 'roadMark_apronTransition');
  mergeStatic(curbGeos, curbMat, 'sidewalk_curb', { castShadow: true });
  mergeStatic(sidewalkGeos, sidewalkMat, 'sidewalk_deck', { castShadow: true });
  mergeStatic(edgingGeos, edgingMat, 'sidewalk_edging', { castShadow: true });
  mergeStatic(drainGeos, drainMat, 'sidewalk_drain', { castShadow: true });

  // Potong otomatis semua garis pembagi 2 lajur agar selalu bersih di sekitar zebra cross & garis henti!
  const avoidBoxes = [];
  for (const zc of zebraCrossings) {
    const horiz = Math.abs(zc.fx) > Math.abs(zc.fz);
    const padL = (zc.length ?? 3.0) * 0.5 + 3.6; // ruang aman sebelum/sesudah zebra & stop line
    const padW = (zc.spanWidth ?? 7.8) * 0.5 + 0.5;
    avoidBoxes.push([
      zc.x - (horiz ? padL : padW), zc.x + (horiz ? padL : padW),
      zc.z - (horiz ? padW : padL), zc.z + (horiz ? padW : padL),
    ]);
  }
  const clippedDashedWhite = [];
  for (const dl of dashedWhiteLines) {
    const pts = dl.pts;
    if (!pts || pts.length < 2) continue;
    const dense = [];
    for (let i = 0; i < pts.length; i++) {
      dense.push(pts[i]);
      if (i < pts.length - 1) {
        const a = pts[i], b = pts[i + 1];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len > 0.5) {
          const st = Math.ceil(len / 0.5);
          for (let s = 1; s < st; s++) dense.push([a[0] + (b[0] - a[0]) * (s / st), a[1] + (b[1] - a[1]) * (s / st)]);
        }
      }
    }
    const pushClipped = (segPts) => {
      if (segPts.length < 2) return;
      // Sederhanakan titik segaris agar buildDashedLineGeos menggambar putus-putus 2,6 m / 2,4 m utuh!
      const simp = [segPts[0]];
      for (let i = 1; i < segPts.length - 1; i++) {
        const a = simp[simp.length - 1], b = segPts[i], c = segPts[i + 1];
        const cross = Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]));
        if (cross > 1e-4) simp.push(b);
      }
      simp.push(segPts[segPts.length - 1]);
      clippedDashedWhite.push({ ...dl, pts: simp });
    };
    let cur = [];
    for (const p of dense) {
      const hit = avoidBoxes.some(([x0, x1, z0, z1]) => p[0] >= x0 && p[0] <= x1 && p[1] >= z0 && p[1] <= z1);
      if (hit) {
        pushClipped(cur);
        cur = [];
      } else {
        cur.push(p);
      }
    }
    pushClipped(cur);
  }

  const marks = buildMarkingsGroup({
    yMark: Y_MARK,
    whiteLines,
    yellowLines,
    dashedWhiteLines: clippedDashedWhite,
    dashedYellowLines,
    zebraCrossings,
    stopLines,
    arrowsAndSymbols,
    atretBays: SH_ATRET_BAYS,
    stagingSlots: STRUCTURES.stagingSlots,
    hatchedZones,
  });
  group.add(marks.group);
  disposables.push(marks);

  return {
    group,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
