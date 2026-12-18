// Material organik prosedural deterministik (R-MAT-01, R-DET-01) & builder geometri daun/batang realistis.
import * as THREE from 'three';
import { createRng } from '../../../core/rng.js';
import { arcSeg } from '../../../core/helpers.js';

const texCache = new Map();
const matCache = new Map();

function procTex(key, size, draw, { isColor = false, repeat = true } = {}) {
  if (texCache.has(key)) return texCache.get(key);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  } else {
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }
  t.anisotropy = 8;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

function makeBarkTex(key, baseHex, furrowHex, ridgeHex, seed, { horizontalRings = false } = {}) {
  return procTex(key, 256, (ctx, s) => {
    const rng = createRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, s, s);
    if (horizontalRings) {
      for (let y = 0; y < s; y += 14) {
        const jitter = (rng() - 0.5) * 3;
        ctx.fillStyle = furrowHex;
        ctx.globalAlpha = 0.34 + rng() * 0.16;
        ctx.fillRect(0, (y + jitter + s) % s, s, 2.2);
        ctx.fillStyle = ridgeHex;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(0, (y + jitter + 3 + s) % s, s, 2.5);
      }
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = rng() > 0.5 ? ridgeHex : furrowHex;
        ctx.fillRect(rng() * s, rng() * s, 3 + rng() * 14, 1.5);
      }
    } else {
      for (let i = 0; i < 160; i++) {
        const x = rng() * s;
        const w = 1.5 + rng() * 4.5;
        ctx.fillStyle = rng() > 0.45 ? furrowHex : ridgeHex;
        ctx.globalAlpha = 0.22 + rng() * 0.28;
        ctx.fillRect(x, 0, w, s);
      }
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = rng() > 0.5 ? furrowHex : ridgeHex;
        ctx.globalAlpha = 0.2 + rng() * 0.22;
        ctx.fillRect(rng() * s, rng() * s, 1 + rng() * 3, 12 + rng() * 38);
      }
    }
    ctx.globalAlpha = 1;
  }, { isColor: true });
}

function makeBarkBumpTex(key, seed, { horizontalRings = false } = {}) {
  return procTex(key, 256, (ctx, s) => {
    const rng = createRng(seed);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    if (horizontalRings) {
      for (let y = 0; y < s; y += 14) {
        ctx.fillStyle = '#525252';
        ctx.fillRect(0, y, s, 2.5);
        ctx.fillStyle = '#a4a4a4';
        ctx.fillRect(0, (y + 3) % s, s, 2.5);
      }
    } else {
      for (let i = 0; i < 200; i++) {
        ctx.fillStyle = rng() > 0.5 ? '#545454' : '#aaaaaa';
        ctx.globalAlpha = 0.35;
        ctx.fillRect(rng() * s, 0, 1.5 + rng() * 4, s);
      }
    }
    ctx.globalAlpha = 1;
  });
}

// Helper gambar satu helai daun runcing alami dengan urat tengah halus
function drawLeafShape(ctx, cx, cy, len, wid, ang, fillColor, veinColor) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = Math.max(1, wid * 0.14);
  ctx.beginPath();
  ctx.moveTo(len * 0.08, 0);
  ctx.lineTo(len * 0.86, 0);
  ctx.stroke();
  ctx.restore();
}

// Tekstur ranting berdaun transparan (alpha-cutout leaf sprig) — 3 bentuk:
// - 'broad'   : ranting berdaun kecil rapat (Ketapang, Trembesi, Tabebuya, Semak)
// - 'lance'   : ranting berdaun panjang runcing menjuntai (Glodokan Tiang & Pucuk Merah)
// - 'blossom' : gugusan bunga terompet mekar (Tabebuya Kuning / Pink)
function makeSprigTex(key, shapeKind, [base, dark, light], seed) {
  return procTex(key, 512, (ctx, s) => {
    const rng = createRng(seed);
    ctx.clearRect(0, 0, s, s);
    const stemColor = shapeKind === 'blossom' ? '#4a5c32' : '#4a3d2e';

    if (shapeKind === 'lance') {
      // Ranting vertikal dengan deretan daun panjang runcing menjuntai khas Glodokan Tiang
      ctx.strokeStyle = stemColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(s * 0.5, s * 0.06);
      ctx.quadraticCurveTo(s * 0.52, s * 0.5, s * 0.49, s * 0.92);
      ctx.stroke();

      const count = 34;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const sy = s * (0.08 + t * 0.78);
        const side = i % 2 === 0 ? 1 : -1;
        const spreadA = side * (0.45 + rng() * 0.55) + Math.PI * 0.5;
        const len = s * (0.20 + Math.sin(t * Math.PI) * 0.16) * (0.85 + rng() * 0.3);
        const wid = len * (0.22 + rng() * 0.06);
        const col = rng() < 0.30 ? dark : rng() < 0.74 ? base : light;
        drawLeafShape(ctx, s * 0.5 + (rng() - 0.5) * 14, sy, len, wid, spreadA, col, dark);
      }
      // Daun tengah mengisi sumbu utama
      for (let i = 0; i < 14; i++) {
        const sy = s * (0.10 + (i / 13) * 0.74);
        const col = rng() < 0.5 ? base : light;
        drawLeafShape(ctx, s * 0.5 + (rng() - 0.5) * 26, sy, s * (0.18 + rng() * 0.12), s * 0.044, Math.PI * 0.5 + (rng() - 0.5) * 0.45, col, dark);
      }
      return;
    }

    if (shapeKind === 'blossom') {
      // Gugusan bunga Tabebuya (kelopak 5-lobus lembut + beberapa helai daun penyela)
      const cx = s * 0.5;
      const cy = s * 0.5;
      for (let i = 0; i < 28; i++) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * s * 0.34;
        const fx = cx + Math.cos(a) * r;
        const fy = cy + Math.sin(a) * r;
        const petLen = s * (0.065 + rng() * 0.045);
        const petW = petLen * 0.52;
        const col = rng() < 0.25 ? dark : rng() < 0.65 ? base : light;
        const rot0 = rng() * Math.PI * 2;
        for (let p = 0; p < 5; p++) {
          const pa = rot0 + (p / 5) * Math.PI * 2;
          drawLeafShape(ctx, fx, fy, petLen, petW, pa, col, dark);
        }
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.arc(fx, fy, petLen * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // 'broad': gugusan ranting bercabang dengan ~56 helai daun oval alami (Ketapang, Trembesi, Semak)
    const cx = s * 0.5;
    const cy = s * 0.52;
    ctx.strokeStyle = stemColor;
    ctx.lineCap = 'round';
    const twigs = 7;
    for (let t = 0; t < twigs; t++) {
      const a = (t / twigs) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const len = s * (0.28 + rng() * 0.14);
      const ex = cx + Math.cos(a) * len;
      const ey = cy + Math.sin(a) * len;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      const leavesOnTwig = 9;
      for (let k = 0; k < leavesOnTwig; k++) {
        const f = 0.18 + (k / (leavesOnTwig - 1)) * 0.82;
        const lx = cx + Math.cos(a) * len * f;
        const ly = cy + Math.sin(a) * len * f;
        const side = k % 2 === 0 ? 1 : -1;
        const la = a + side * (0.48 + rng() * 0.45);
        const lLen = s * (0.085 + rng() * 0.055);
        const lWid = lLen * (0.44 + rng() * 0.12);
        const col = rng() < 0.30 ? dark : rng() < 0.72 ? base : light;
        drawLeafShape(ctx, lx, ly, lLen, lWid, la, col, dark);
      }
    }
    // Daun penutup pusat ranting
    for (let i = 0; i < 16; i++) {
      const a = rng() * Math.PI * 2;
      const r = rng() * s * 0.14;
      const col = rng() < 0.4 ? dark : rng() < 0.78 ? base : light;
      drawLeafShape(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, s * (0.08 + rng() * 0.045), s * 0.038, a + (rng() - 0.5) * 0.8, col, dark);
    }
  }, { isColor: true, repeat: false });
}

function makeSoilTex() {
  return procTex('vegSoilColor', 256, (ctx, s) => {
    const rng = createRng(521);
    ctx.fillStyle = '#47392d';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1200; i++) {
      const p = rng();
      ctx.fillStyle = p < 0.4 ? '#352920' : p < 0.8 ? '#584737' : '#6c5a47';
      ctx.globalAlpha = 0.45 + rng() * 0.35;
      ctx.fillRect(rng() * s, rng() * s, 2 + rng() * 5, 2 + rng() * 5);
    }
    ctx.globalAlpha = 1;
  }, { isColor: true });
}

function makeConcreteTex(key, baseHex, seed) {
  return procTex(key, 256, (ctx, s) => {
    const rng = createRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(30,36,42,0.07)';
      ctx.fillRect(rng() * s, rng() * s, 2 + rng() * 8, 2 + rng() * 6);
    }
  }, { isColor: true });
}

function cachedMat(key, factory) {
  if (!matCache.has(key)) matCache.set(key, factory());
  return matCache.get(key);
}

const FOLIAGE_TONES = {
  'Hijau Segar': {
    deep:   ['#294d26', '#1c371a', '#386333'],
    mid:    ['#3d6c33', '#2b5024', '#528743'],
    bright: ['#588a3f', '#416c2d', '#73a853'],
    accent: ['#6e9e47', '#537c33', '#88ba5d'],
    frond:  ['#3c6b31', '#2c5224', '#508441'],
  },
  'Hijau Tua': {
    deep:   ['#1e3b22', '#142a18', '#2b4f30'],
    mid:    ['#2c522f', '#1f3c21', '#3d6b3f'],
    bright: ['#3e6b3b', '#2d522b', '#52834d'],
    accent: ['#4c7943', '#385d31', '#639257'],
    frond:  ['#2d532c', '#203d20', '#3f6a3c'],
  },
  'Bunga Kuning': {
    deep:   ['#2c5028', '#1f3b1c', '#3c6635'],
    mid:    ['#416d34', '#305426', '#568645'],
    bright: ['#dab228', '#b58d19', '#f2cf46'],
    accent: ['#e5c032', '#be971d', '#f8dc5c'],
    frond:  ['#3f6e33', '#2e5525', '#558844'],
  },
  'Bunga Pink': {
    deep:   ['#2b4e29', '#1f3b1e', '#3a6237'],
    mid:    ['#3f6a36', '#2e5228', '#548348'],
    bright: ['#d2799b', '#ab5878', '#ea9ab8'],
    accent: ['#df88aa', '#ba6687', '#f3b0ca'],
    frond:  ['#3e6b34', '#2d5326', '#528545'],
  },
  'Pucuk Merah': {
    deep:   ['#254824', '#1a351a', '#335c31'],
    mid:    ['#3a6732', '#294f23', '#4f7f43'],
    bright: ['#b44228', '#892d19', '#d25b3e'],
    accent: ['#c64a2d', '#98321c', '#e06848'],
    frond:  ['#3b6931', '#2b5023', '#4f8241'],
  },
};

export function getVegetationMaterials(tone = 'Hijau Segar') {
  const pal = FOLIAGE_TONES[tone] || FOLIAGE_TONES['Hijau Segar'];

  const makeSprigMat = (slot, shapeKind, palette, rough = 0.78) =>
    cachedMat(`vegSprig:${tone}:${shapeKind}:${slot}`, () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeSprigTex(`vegSprigTex:${tone}:${shapeKind}:${slot}`, shapeKind, palette, 600 + slot.length * 37 + shapeKind.length * 19 + tone.length * 11),
        alphaTest: 0.45,
        roughness: rough,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });
      // noMerge = true agar UV kartu daun (0..1) tidak ditimpa applyBoxUV; geometri sudah digabung per material oleh LeafBatcher
      m.userData = { noMerge: true };
      return m;
    });

  return {
    bark: cachedMat('vegBark:std', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeBarkTex('vegBarkStd', '#645446', '#46392f', '#7a6858', 701),
        bumpMap: makeBarkBumpTex('vegBarkStdB', 702),
        bumpScale: 0.018,
        roughness: 0.92,
        metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 0.85 };
      return m;
    }),
    barkDark: cachedMat('vegBark:dark', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeBarkTex('vegBarkDark', '#52453a', '#382e26', '#68594c', 711),
        bumpMap: makeBarkBumpTex('vegBarkDarkB', 712),
        bumpScale: 0.022,
        roughness: 0.94,
        metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 0.9 };
      return m;
    }),
    palmBark: cachedMat('vegBark:palm', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeBarkTex('vegBarkPalm', '#9c958b', '#7b746b', '#b3aca2', 721, { horizontalRings: true }),
        bumpMap: makeBarkBumpTex('vegBarkPalmB', 722, { horizontalRings: true }),
        bumpScale: 0.012,
        roughness: 0.86,
        metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 1.1 };
      return m;
    }),
    crownshaft: cachedMat('vegPalm:crownshaft', () => new THREE.MeshStandardMaterial({
      color: 0x4b7f3e, roughness: 0.56, metalness: 0.0,
    })),
    soil: cachedMat('vegSoil', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeSoilTex(), roughness: 0.96, metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 1.0 };
      return m;
    }),
    planter: cachedMat('vegPlanter:body', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeConcreteTex('vegPlanterTex', '#b8bec2', 801), roughness: 0.86, metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 1.4 };
      return m;
    }),
    planterTrim: cachedMat('vegPlanter:trim', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeConcreteTex('vegPlanterTrimTex', '#9ea5aa', 802), roughness: 0.84, metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 1.2 };
      return m;
    }),
    // Material daun alpha-cutout realistis (DoubleSide + alphaTest → tidak mungkin tembus pandang/inside-out!)
    leafDeep: makeSprigMat('deep', 'broad', pal.deep, 0.82),
    leafMid: makeSprigMat('mid', 'broad', pal.mid, 0.78),
    leafBright: makeSprigMat('bright', 'broad', pal.bright, 0.74),
    leafAccent: makeSprigMat('accent', 'broad', pal.accent, 0.72),
    lanceDeep: makeSprigMat('deep', 'lance', pal.deep, 0.80),
    lanceMid: makeSprigMat('mid', 'lance', pal.mid, 0.76),
    lanceBright: makeSprigMat('bright', 'lance', pal.bright, 0.72),
    lanceAccent: makeSprigMat('accent', 'lance', pal.accent, 0.70),
    blossomBright: makeSprigMat('bright', 'blossom', pal.bright, 0.72),
    blossomAccent: makeSprigMat('accent', 'blossom', pal.accent, 0.70),
    frondLeaf: cachedMat(`vegFrond:${tone}`, () => new THREE.MeshStandardMaterial({
      color: pal.frond[0], roughness: 0.70, metalness: 0.0, side: THREE.DoubleSide,
    })),
    frondStem: cachedMat('vegPalm:stem', () => new THREE.MeshStandardMaterial({
      color: 0x527d3b, roughness: 0.74, metalness: 0.0,
    })),
  };
}

// Samakan normal di garis jahitan (seam u=0 ↔ u=segU) agar 0 pita bayangan (R-SMOOTH-01).
function weldRingNormals(geo, rings, cols) {
  geo.computeVertexNormals();
  const nor = geo.attributes.normal;
  const stride = cols + 1;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const i0 = i * stride;
    const i1 = i * stride + cols;
    a.fromBufferAttribute(nor, i0);
    b.fromBufferAttribute(nor, i1);
    a.add(b).normalize();
    nor.setXYZ(i0, a.x, a.y, a.z);
    nor.setXYZ(i1, a.x, a.y, a.z);
  }
  nor.needsUpdate = true;
  return geo;
}

// Tabung tirus mengikuti kurva 3D (batang & dahan mulus, outward winding terverifikasi).
export function taperedTube(curve, rStart, rEnd, mat, {
  tubularSeg = 14,
  radialSeg,
  radiusFn = null,
  capTop = true,
  capBottom = false,
} = {}) {
  const maxR = Math.max(rStart, rEnd);
  const segR = Math.max(radialSeg || 0, arcSeg(maxR));
  const segT = Math.max(4, tubularSeg);
  const frames = curve.computeFrenetFrames(segT, false);
  const stride = segR + 1;
  const ringVerts = (segT + 1) * stride;

  const positions = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    curve.getPointAt(t, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const rBase = THREE.MathUtils.lerp(rStart, rEnd, t);
    const r = Math.max(0.004, radiusFn ? rBase * radiusFn(t) : rBase);

    for (let j = 0; j <= segR; j++) {
      const ang = (j / segR) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      v.set(
        p.x + r * (ca * N.x + sa * B.x),
        p.y + r * (ca * N.y + sa * B.y),
        p.z + r * (ca * N.z + sa * B.z),
      );
      positions.push(v.x, v.y, v.z);
      uvs.push(j / segR, t);
    }
  }

  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  weldRingNormals(geo, segT, segR);

  if (capTop || capBottom) {
    const posArr = Array.from(geo.attributes.position.array);
    const norArr = Array.from(geo.attributes.normal.array);
    const uvArr = Array.from(geo.attributes.uv.array);
    const idxArr = Array.from(geo.index.array);

    const addCap = (atTop) => {
      const t = atTop ? 1 : 0;
      const ringStart = atTop ? segT * stride : 0;
      const center = curve.getPointAt(t);
      const tang = curve.getTangentAt(t).normalize();
      if (!atTop) tang.negate();
      const baseIdx = posArr.length / 3;
      posArr.push(center.x, center.y, center.z);
      norArr.push(tang.x, tang.y, tang.z);
      uvArr.push(0.5, 0.5);
      for (let j = 0; j <= segR; j++) {
        const src = (ringStart + j) * 3;
        posArr.push(posArr[src], posArr[src + 1], posArr[src + 2]);
        norArr.push(tang.x, tang.y, tang.z);
        uvArr.push(0.5, 0.5);
      }
      for (let j = 0; j < segR; j++) {
        if (atTop) idxArr.push(baseIdx, baseIdx + 1 + j, baseIdx + 1 + j + 1);
        else idxArr.push(baseIdx, baseIdx + 1 + j + 1, baseIdx + 1 + j);
      }
    };

    if (capTop && ringVerts > 0) addCap(true);
    if (capBottom && ringVerts > 0) addCap(false);

    geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norArr, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    geo.setIndex(idxArr);
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Pengumpul kartu ranting daun 3D melengkung per material (1 draw call per warna, UV terjaga, 0 faceting!).
export class LeafBatcher {
  constructor() {
    this.buckets = new Map();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler(0, 0, 0, 'YXZ');
    this._v = new THREE.Vector3();
    this._n = new THREE.Vector3();
  }

  _get(mat, name) {
    if (!this.buckets.has(mat)) {
      this.buckets.set(mat, { mat, name, pos: [], nor: [], uv: [], idx: [] });
    }
    return this.buckets.get(mat);
  }

  // Tambah 1 kartu daun melengkung lembut (2×2 segmen = 8 segitiga, normal halus mengarah keluar/atas)
  addCard(mat, name, center, w, h, rx, ry, rz, { bend = 0.14, normalBiasUp = 0.45, minY = -Infinity } = {}) {
    const b = this._get(mat, name);
    const baseIdx = b.pos.length / 3;
    this._e.set(rx, ry, rz, 'YXZ');
    this._q.setFromEuler(this._e);

    // 3×3 grid vertex (4 quad = 8 tris) dengan lengkung alami agar tidak kaku seperti papan kartu
    for (let iy = 0; iy <= 2; iy++) {
      const v = iy / 2; // 0..1
      const ly = (v - 0.5) * h;
      const dy = (v - 0.5) * 2; // -1..1
      for (let ix = 0; ix <= 2; ix++) {
        const u = ix / 2;
        const lx = (u - 0.5) * w;
        const dx = (u - 0.5) * 2;
        const lz = -bend * (dx * dx * 0.65 + dy * dy * 0.55) * Math.min(w, h);

        this._v.set(lx, ly, lz).applyQuaternion(this._q).add(center);
        if (this._v.y < minY) this._v.y = minY;
        b.pos.push(this._v.x, this._v.y, this._v.z);

        // Normal lembut berpadu sedikit ke atas (+Y) untuk pencahayaan kanopi yang rimbun & halus
        this._n.set(dx * 0.25, dy * 0.25, 1).normalize().applyQuaternion(this._q);
        this._n.y += normalBiasUp;
        this._n.normalize();
        b.nor.push(this._n.x, this._n.y, this._n.z);
        b.uv.push(u, v);
      }
    }

    for (let iy = 0; iy < 2; iy++) {
      for (let ix = 0; ix < 2; ix++) {
        const a = baseIdx + iy * 3 + ix;
        const c = a + 1;
        const d = a + 3;
        const e = a + 4;
        b.idx.push(a, c, d, c, e, d);
      }
    }
  }

  // Tambah 1 rumpun daun 3D (6–9 kartu daun bersilang & melengkung berbagai sudut agar padat dari semua sisi!)
  addSprigCluster(mat, name, center, rx, ry, rz, rng, {
    cards = 7,
    mode = 'bush', // 'bush' | 'flatPad' | 'droop'
    bend = 0.16,
    minY = -Infinity,
  } = {}) {
    for (let i = 0; i < cards; i++) {
      const yaw = (i / cards) * Math.PI * 2 + (rng() - 0.5) * 0.55;
      const dist = (i === 0 ? 0.05 : 0.22 + rng() * 0.36);
      const ox = Math.cos(yaw) * rx * dist;
      const oz = Math.sin(yaw) * rz * dist;
      const oy = (rng() - 0.45) * ry * (mode === 'flatPad' ? 0.55 : 0.72);
      const pos = new THREE.Vector3(center.x + ox, center.y + oy, center.z + oz);

      if (mode === 'flatPad') {
        const cw = rx * (1.05 + rng() * 0.35);
        const ch = rz * (1.05 + rng() * 0.35);
        const pitch = -Math.PI * 0.5 + (rng() - 0.5) * 0.46;
        this.addCard(mat, name, pos, cw, ch, pitch, yaw, (rng() - 0.5) * 0.35, { bend: 0.14, minY });
      } else if (mode === 'droop') {
        const cw = rx * (1.15 + rng() * 0.35);
        const ch = ry * (1.35 + rng() * 0.35);
        const pitch = (rng() - 0.5) * 0.35;
        this.addCard(mat, name, pos, cw, ch, pitch, yaw, (rng() - 0.5) * 0.28, { bend: 0.18, normalBiasUp: 0.30, minY });
      } else {
        const cw = (rx + rz) * 0.68 * (0.85 + rng() * 0.35);
        const ch = (ry * 1.15 + cw * 0.45) * (0.82 + rng() * 0.30);
        const pitch = i % 3 === 0 ? -Math.PI * 0.44 + (rng() - 0.5) * 0.32 : (rng() - 0.5) * 0.75;
        this.addCard(mat, name, pos, cw, ch, pitch, yaw, (rng() - 0.5) * 0.55, { bend, minY });
      }
    }
  }

  flushTo(parent) {
    for (const b of this.buckets.values()) {
      if (!b.pos.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      geo.setIndex(b.idx);
      const mesh = new THREE.Mesh(geo, b.mat);
      mesh.name = b.name;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
}

// Satu pelepah Palem Raja 3D: tangkai melengkung (rachis) + deretan anak daun menyirip kiri-kanan.
export function buildPalmFrond(length, leafletLen, archRise, archDrop, mats, rng) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, archRise * 0.65, length * 0.30),
    new THREE.Vector3(0, archRise * 0.45 - archDrop * 0.15, length * 0.68),
    new THREE.Vector3(0, -archDrop, length),
  ]);

  const stem = taperedTube(curve, 0.036, 0.008, mats.frondStem, {
    tubularSeg: 10,
    radialSeg: 8,
    capTop: true,
    capBottom: false,
  });
  stem.name = 'palmRachis';
  g.add(stem);

  const pairs = Math.max(24, Math.round(length * 14));
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const pt = new THREE.Vector3();
  const tang = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  const pushLeaflet = (origin, dir, upVec, len, halfW, droop) => {
    const baseIdx = positions.length / 3;
    const segs = 3;
    const sideDir = new THREE.Vector3().crossVectors(dir, upVec);
    if (sideDir.lengthSq() < 1e-6) sideDir.set(1, 0, 0);
    else sideDir.normalize();
    const localTang = new THREE.Vector3();
    const leafN = new THREE.Vector3();

    for (let s = 0; s <= segs; s++) {
      const f = s / segs;
      const wFactor = Math.sin(f * Math.PI * 0.90);
      const hw = Math.max(0.004, halfW * (0.34 + 0.66 * wFactor) * (1 - f * 0.48));
      const dLen = len * f;
      const dDrop = -droop * f * f;
      const cx = origin.x + dir.x * dLen + upVec.x * dDrop;
      const cy = origin.y + dir.y * dLen + upVec.y * dDrop;
      const cz = origin.z + dir.z * dLen + upVec.z * dDrop;

      localTang.copy(dir).multiplyScalar(len).addScaledVector(upVec, -2 * droop * f).normalize();
      leafN.crossVectors(sideDir, localTang).normalize();
      if (leafN.y < 0) leafN.negate();

      positions.push(
        cx - sideDir.x * hw, cy - sideDir.y * hw, cz - sideDir.z * hw,
        cx + sideDir.x * hw, cy + sideDir.y * hw, cz + sideDir.z * hw,
      );
      normals.push(leafN.x, leafN.y, leafN.z, leafN.x, leafN.y, leafN.z);
      uvs.push(0, f, 1, f);
    }

    for (let s = 0; s < segs; s++) {
      const a = baseIdx + s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  };

  for (let i = 0; i < pairs; i++) {
    const t = 0.08 + (i / (pairs - 1)) * 0.90;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tang).normalize();
    right.crossVectors(tang, worldUp);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    else right.normalize();
    up.crossVectors(right, tang).normalize();

    const env = Math.sin(((t - 0.06) / 0.94) * Math.PI);
    const lLen = leafletLen * (0.42 + 0.68 * Math.max(0.12, env)) * (0.92 + rng() * 0.16);
    const lW = 0.032 + 0.022 * env;

    for (const side of [-1, 1]) {
      const tiltUp = (i % 2 === 0 ? 0.42 : 0.08) + (rng() - 0.5) * 0.10;
      const fwd = 0.34 + (1 - env) * 0.20;
      const dir = new THREE.Vector3()
        .addScaledVector(right, side * 0.88)
        .addScaledVector(tang, fwd)
        .addScaledVector(up, tiltUp)
        .normalize();
      const droop = lLen * (0.30 + rng() * 0.16);
      pushLeaflet(pt, dir, worldUp, lLen, lW, droop);
    }
  }

  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  leafGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  leafGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  leafGeo.setIndex(indices);

  const leafMesh = new THREE.Mesh(leafGeo, mats.frondLeaf);
  leafMesh.name = 'palmLeaflets';
  leafMesh.castShadow = true;
  leafMesh.receiveShadow = true;
  g.add(leafMesh);
  return g;
}
