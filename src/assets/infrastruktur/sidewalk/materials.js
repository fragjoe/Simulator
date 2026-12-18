// Material prosedural deterministik untuk aset SW (Trotoar & Kanstin Jalan, R-MAT-01, R-DET-01).
import * as THREE from 'three';
import { createRng } from '../../../core/rng.js';
import { M, paint } from '../../../core/materials.js';

const texCache = new Map();
const matCache = new Map();

function procTex(key, w, h, draw, { isColor = false } = {}) {
  if (texCache.has(key)) return texCache.get(key);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

function cachedMat(key, factory) {
  if (!matCache.has(key)) matCache.set(key, factory());
  return matCache.get(key);
}

// Tekstur kanstin belang (0,80 m per warna → 1,60 m per siklus) atau beton pracetak beralur nat
function makeCurbTex(style) {
  return procTex(`swCurb:${style}`, 256, 64, (ctx, w, h) => {
    const rng = createRng(style === 'Belang Kuning-Hitam' ? 912 : style === 'Beton Polos' ? 913 : 911);
    if (style === 'Beton Polos') {
      ctx.fillStyle = '#c4c7ca';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) {
        const v = 178 + Math.round((rng() - 0.5) * 28);
        ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
        ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 2 + rng() * 4);
      }
      // Garis nat modul kanstin pracetak tiap setengah siklus (0,80 m)
      ctx.fillStyle = 'rgba(70,74,80,0.45)';
      ctx.fillRect(0, 0, 3, h);
      ctx.fillRect(w / 2, 0, 3, h);
      return;
    }

    const isYel = style === 'Belang Kuning-Hitam';
    const c1 = isYel ? [224, 174, 24] : [232, 235, 238];
    const c2 = [34, 38, 44];
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const first = x < w / 2;
        const base = first ? c1 : c2;
        const g = (rng() - 0.5) * 14;
        const seam = x < 2 || Math.abs(x - w / 2) < 1.5 ? -26 : 0;
        const i = (y * w + x) * 4;
        img.data[i] = Math.max(14, Math.min(248, Math.round(base[0] + g + seam)));
        img.data[i + 1] = Math.max(14, Math.min(248, Math.round(base[1] + g + seam)));
        img.data[i + 2] = Math.max(14, Math.min(248, Math.round(base[2] + g + seam)));
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, { isColor: true });
}

// Tekstur dek trotoar beton nat kotak bersih (1,2 m × 1,2 m)
function makeConcreteDeckTex() {
  return procTex('swDeckConcrete', 256, 256, (ctx, s) => {
    const rng = createRng(921);
    const img = ctx.createImageData(s, s);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = x < 3 || y < 3;
        const base = seam ? 142 : 196;
        const n = (rng() - 0.5) * 14;
        const v = Math.max(115, Math.min(222, Math.round(base + n)));
        const i = (y * s + x) * 4;
        img.data[i] = v + 2;
        img.data[i + 1] = v;
        img.data[i + 2] = v - 5;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, { isColor: true });
}

// Tekstur paving blok interlocking (running-bond bata beton) + peta bump nat
function makePavingTex() {
  return procTex('swDeckPaving', 256, 256, (ctx, s) => {
    const rng = createRng(922);
    ctx.fillStyle = '#7b8086'; // warna nat pasir di sela paving
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 4;
    const rh = s / rows;
    const cw = s / cols;
    const gap = 3;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const y = r * rh;
        const tone = 166 + Math.round((rng() - 0.5) * 24);
        const warm = rng() < 0.22 ? 8 : 0;
        ctx.fillStyle = `rgb(${tone + warm},${tone},${tone - 4})`;
        ctx.fillRect(x + gap * 0.5, y + gap * 0.5, cw - gap, rh - gap);
        // Chamfer terang tipis di tepi atas-kiri tiap blok
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x + gap * 0.5, y + gap * 0.5, cw - gap, 2);
      }
    }
  }, { isColor: true });
}

function makePavingBumpTex() {
  return procTex('swDeckPavingBump', 256, 256, (ctx, s) => {
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, s, s);
    const rows = 8, cols = 4, rh = s / rows, cw = s / cols, gap = 4;
    ctx.fillStyle = '#dcdcdc';
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillRect(c * cw + off + gap * 0.5, r * rh + gap * 0.5, cw - gap, rh - gap);
      }
    }
  });
}

// Tekstur ubin pemandu kuning (guiding block garis lurus & titik peringatan)
function makeTactileTex(dots = false) {
  return procTex(`swTactile:${dots ? 'dots' : 'lines'}`, 256, 256, (ctx, s) => {
    ctx.fillStyle = '#e2b21d';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#9e7a10';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, s - 4, s - 4);
    if (dots) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const cx = (c + 0.5) * (s / 5);
          const cy = (r + 0.5) * (s / 5);
          ctx.fillStyle = '#b48a10';
          ctx.beginPath();
          ctx.arc(cx + 2, cy + 2, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f6cf4c';
          ctx.beginPath();
          ctx.arc(cx, cy, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // 4 alur batang sejajar arah jalan (X)
      for (let r = 0; r < 4; r++) {
        const cy = (r + 0.5) * (s / 4);
        ctx.fillStyle = '#b48a10';
        ctx.fillRect(8, cy - 10 + 3, s - 16, 20);
        ctx.fillStyle = '#f6cf4c';
        ctx.fillRect(8, cy - 10, s - 16, 18);
      }
    }
  }, { isColor: true });
}

function makeSoilTex() {
  return procTex('swSoil', 128, 128, (ctx, s) => {
    const rng = createRng(931);
    ctx.fillStyle = '#4a3b2e';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = rng() < 0.5 ? '#362a20' : '#63513f';
      ctx.fillRect(rng() * s, rng() * s, 2 + rng() * 4, 2 + rng() * 4);
    }
  }, { isColor: true });
}

export function getSidewalkMaterials(curbStyle = 'Belang Hitam-Putih', pavingStyle = 'Beton Nat') {
  const isPaving = pavingStyle === 'Paving Blok';

  return {
    curb: cachedMat(`swCurbMat:${curbStyle}`, () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeCurbTex(curbStyle),
        roughness: 0.86,
        metalness: 0.0,
      });
      // noMerge: true agar UV belang panjang (0,80 m per warna) sepanjang lintasan lurus & lengkung tetap akurat!
      m.userData = { noMerge: true };
      return m;
    }),
    deck: cachedMat(`swDeckMat:${isPaving ? 'paving' : 'concrete'}`, () => {
      const m = new THREE.MeshStandardMaterial({
        map: isPaving ? makePavingTex() : makeConcreteDeckTex(),
        bumpMap: isPaving ? makePavingBumpTex() : null,
        bumpScale: isPaving ? 0.012 : 0,
        roughness: isPaving ? 0.90 : 0.88,
        metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: isPaving ? 1.0 : 1.35 };
      return m;
    }),
    edging: cachedMat('swEdging', () => new THREE.MeshStandardMaterial({
      color: 0xb0b5ba, roughness: 0.86, metalness: 0.0,
    })),
    tactileLine: cachedMat('swTactileLine', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeTactileTex(false), roughness: 0.62, metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 0.35 };
      return m;
    }),
    tactileDot: cachedMat('swTactileDot', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeTactileTex(true), roughness: 0.62, metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 0.35 };
      return m;
    }),
    soil: cachedMat('swSoilMat', () => {
      const m = new THREE.MeshStandardMaterial({
        map: makeSoilTex(), roughness: 0.96, metalness: 0.0,
      });
      m.userData = { proceduralTile: true, uvScale: 0.9 };
      return m;
    }),
    darkMetal: M.darkSteel,
    steel: M.steel,
    galv: paint('#9ea7b0', 0.38),
    yellow: paint('#dfa916', 0.38),
    white: paint('#f1f4f7', 0.34),
  };
}
