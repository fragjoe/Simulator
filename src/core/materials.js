// Palet material global. Semua aset memakai material dari sini supaya gaya seragam.
// Tekstur prosedural digambar lewat Canvas2D dengan seed deterministik (tanpa file gambar luar).
import * as THREE from 'three';
import { createRng } from './rng.js';

const cache = new Map();
const texCache = new Map();

function procTex(key, size, draw, { isColor = false } = {}) {
  if (texCache.has(key)) return texCache.get(key);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

// Helper noise halus tileable (bilinier grid periodik) untuk tekstur permukaan alami tanpa sambungan terlihat.
function tileNoiseGrid(seed, gridN) {
  const rng = createRng(seed);
  const arr = new Float32Array(gridN * gridN);
  for (let i = 0; i < arr.length; i++) arr[i] = rng();
  return (u, v) => {
    const x = ((u % 1) + 1) % 1 * gridN;
    const y = ((v % 1) + 1) % 1 * gridN;
    const x0 = Math.floor(x) % gridN;
    const y0 = Math.floor(y) % gridN;
    const x1 = (x0 + 1) % gridN;
    const y1 = (y0 + 1) % gridN;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = arr[y0 * gridN + x0];
    const b = arr[y0 * gridN + x1];
    const c = arr[y1 * gridN + x0];
    const d = arr[y1 * gridN + x1];
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  };
}

// 1. Peta cat industri halus (variasi kilap + mikro tekstur kulit jeruk bersih).
function paintMaps() {
  const rough = procTex('paintRough', 256, (ctx, s) => {
    const img = ctx.createImageData(s, s);
    const n1 = tileNoiseGrid(101, 12);
    const n2 = tileNoiseGrid(102, 48);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        const val = 212 + (n1(u, v) - 0.5) * 34 + (n2(u, v) - 0.5) * 18;
        const g = Math.max(150, Math.min(255, Math.round(val)));
        const i = (y * s + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });

  const bump = procTex('paintBump', 256, (ctx, s) => {
    const img = ctx.createImageData(s, s);
    const n1 = tileNoiseGrid(103, 16);
    const n2 = tileNoiseGrid(104, 64);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        const val = 128 + (n1(u, v) - 0.5) * 28 + (n2(u, v) - 0.5) * 22;
        const g = Math.max(60, Math.min(200, Math.round(val)));
        const i = (y * s + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });

  return { roughnessMap: rough, bumpMap: bump, bumpScale: 0.003 };
}

// 2. Peta pelat baja dicat dengan garis sambungan las halus (untuk bodi corong/tudung besar).
function paintedPlateMaps() {
  const rough = procTex('plateRough', 256, (ctx, s) => {
    const img = ctx.createImageData(s, s);
    const n1 = tileNoiseGrid(111, 10);
    const n2 = tileNoiseGrid(112, 44);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        let val = 212 + (n1(u, v) - 0.5) * 36 + (n2(u, v) - 0.5) * 16;
        // Garis sambungan pelat baja bersih (sedikit lebih doff di garis las)
        const seamX = x < 2 || x >= s - 1;
        const seamY = y < 2 || y >= s - 1 || Math.abs(y - s / 2) < 1;
        if (seamX || seamY) val += 26;
        const g = Math.max(150, Math.min(255, Math.round(val)));
        const i = (y * s + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });

  const bump = procTex('plateBump', 256, (ctx, s) => {
    const img = ctx.createImageData(s, s);
    const n1 = tileNoiseGrid(113, 14);
    const n2 = tileNoiseGrid(114, 56);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        let val = 128 + (n1(u, v) - 0.5) * 26 + (n2(u, v) - 0.5) * 18;
        // Alur tipis sambungan pelat + sedikit tonjolan manik las di tepinya
        if (x === 0 || y === 0 || y === s / 2) val = 72;
        else if (x === 1 || x === s - 1 || y === 1 || y === s - 1 || y === s / 2 + 1) val = 152;
        const g = Math.max(40, Math.min(220, Math.round(val)));
        const i = (y * s + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });

  return { roughnessMap: rough, bumpMap: bump, bumpScale: 0.007 };
}

// 3. Peta baja industri (goresan canai halus + variasi kilap logam).
function steelMaps() {
  const rough = procTex('steelRough', 256, (ctx, s) => {
    const img = ctx.createImageData(s, s);
    const nBroad = tileNoiseGrid(201, 10);
    const nStreak = tileNoiseGrid(202, 64);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        const streak = nStreak(u * 0.25, v * 2.0);
        const val = 205 + (nBroad(u, v) - 0.5) * 46 + (streak - 0.5) * 26;
        const g = Math.max(130, Math.min(255, Math.round(val)));
        const i = (y * s + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });

  const bump = procTex('steelBump', 256, (ctx, s) => {
    const img = ctx.createImageData(s, s);
    const nStreak = tileNoiseGrid(203, 64);
    const nFine = tileNoiseGrid(204, 48);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        const val = 128 + (nStreak(u * 0.25, v * 2.0) - 0.5) * 34 + (nFine(u, v) - 0.5) * 20;
        const g = Math.max(60, Math.min(200, Math.round(val)));
        const i = (y * s + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });

  return { roughnessMap: rough, bumpMap: bump, bumpScale: 0.004 };
}

// 4. Peta besi cor & karet (butiran mikro homogen).
function grainMaps(key, seed, bumpScale) {
  const bump = procTex(`${key}Bump`, 256, (ctx, s) => {
    const img = ctx.createImageData(s, s);
    const n1 = tileNoiseGrid(seed, 32);
    const n2 = tileNoiseGrid(seed + 1, 96);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        const val = 128 + (n1(u, v) - 0.5) * 42 + (n2(u, v) - 0.5) * 46;
        const g = Math.max(40, Math.min(220, Math.round(val)));
        const i = (y * s + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });
  return { bumpMap: bump, bumpScale };
}

// 5. Peta kisi-kisi baja lantai platform & anak tangga (industrial bar grating).
function gratingMaps() {
  const map = procTex('gratingColor', 256, (ctx, s) => {
    // Rongga gelap di antara batang kisi
    ctx.fillStyle = '#181b1f';
    ctx.fillRect(0, 0, s, s);
    // Batang pengikat melintang tipis
    ctx.fillStyle = '#474d54';
    for (let y = 0; y < s; y += 32) {
      ctx.fillRect(0, y, s, 4);
    }
    // Batang pikul utama vertikal (sedikit lebih terang di puncak serration)
    for (let x = 0; x < s; x += 16) {
      ctx.fillStyle = '#565d66';
      ctx.fillRect(x, 0, 5, s);
      ctx.fillStyle = '#737c86';
      ctx.fillRect(x + 1, 0, 2, s);
    }
  }, { isColor: true });

  const bump = procTex('gratingBump', 256, (ctx, s) => {
    ctx.fillStyle = '#202020';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#999999';
    for (let y = 0; y < s; y += 32) ctx.fillRect(0, y, s, 4);
    ctx.fillStyle = '#efefef';
    for (let x = 0; x < s; x += 16) ctx.fillRect(x, 0, 5, s);
  });

  return { map, bumpMap: bump, bumpScale: 0.015 };
}

function std(key, opts, userData = {}) {
  if (!cache.has(key)) {
    const m = new THREE.MeshStandardMaterial(opts);
    Object.assign(m.userData, userData);
    cache.set(key, m);
  }
  return cache.get(key);
}

// Cat baja industri (bersih realistis, sedikit kilap + tekstur mikro halus).
export function paint(color, roughness = 0.48) {
  return std(
    `paint:${color}:${roughness}`,
    { color, roughness, metalness: 0.22, ...paintMaps() },
    { proceduralTile: true, uvScale: 2.0 }
  );
}

// Pelat baja besar dicat dengan garis sambungan pelat halus (corong, tudung angin, dinding bodi besar).
export function paintedPlate(color, roughness = 0.48) {
  return std(
    `paintedPlate:${color}:${roughness}`,
    { color, roughness, metalness: 0.24, ...paintedPlateMaps() },
    { proceduralTile: true, uvScale: 2.6 }
  );
}

export const M = {
  get steel() {
    return std('steel', { color: 0xb4bac0, roughness: 0.34, metalness: 0.84, ...steelMaps() }, { proceduralTile: true, uvScale: 1.5 });
  },
  get darkSteel() {
    return std('darkSteel', { color: 0x2e3237, roughness: 0.46, metalness: 0.66, ...steelMaps() }, { proceduralTile: true, uvScale: 1.8 });
  },
  get castIron() {
    return std('castIron', { color: 0x242629, roughness: 0.66, metalness: 0.45, ...grainMaps('castIron', 301, 0.008) }, { proceduralTile: true, uvScale: 0.9 });
  },
  get rubber() {
    return std('rubber', { color: 0x1a1b1e, roughness: 0.88, metalness: 0.02, ...grainMaps('rubber', 401, 0.006) }, { proceduralTile: true, uvScale: 0.6 });
  },
  get grating() {
    return std('grating', { color: 0xc8cdd2, roughness: 0.54, metalness: 0.68, ...gratingMaps() }, { proceduralTile: true, uvScale: 0.55 });
  },
  get uhmw()       { return std('uhmw',       { color: 0xe6e3d8, roughness: 0.56, metalness: 0.0 }); },
  get concrete() {
    return std('concrete', { color: 0xb6b1a6, roughness: 0.94, metalness: 0.0, ...grainMaps('concrete', 501, 0.01) }, { proceduralTile: true, uvScale: 2.2 });
  },
  get concreteDk() {
    return std('concreteDk', { color: 0x8d887e, roughness: 0.94, metalness: 0.0, ...grainMaps('concrete', 501, 0.01) }, { proceduralTile: true, uvScale: 2.2 });
  },
  get asphalt() {
    return std('asphalt', { color: 0x525357, roughness: 0.94, metalness: 0.0, ...grainMaps('asphalt', 601, 0.012) }, { proceduralTile: true, uvScale: 1.6 });
  },
  get safetyYel()  { return paint('#dfa60c', 0.44); },
  get rope()       { return std('rope',       { color: 0xd96b27, roughness: 0.86, metalness: 0.0 }); },
  // Tali tambat/tunda poliester-nilon putih krem (👤 §161 dipilih user; ❓ warna dari foto umum tali tambat kapal curah)
  get mooringRope() { return std('mooringRope', { color: 0xe6dcc3, roughness: 0.92, metalness: 0.0 }); },
  get wood()       { return std('wood',       { color: 0x866644, roughness: 0.86, metalness: 0.0 }); },
  get interior()   { return std('interior',   { color: 0x565a5e, roughness: 0.78, metalness: 0.32, side: THREE.BackSide }); },
  get water()      { return std('water',      { color: 0x2c869a, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.86 }); },
};

// Warna khas petikemas (generik, bukan merek tertentu).
export const CONTAINER_COLORS = {
  Merah: '#b8352b',
  Biru: '#1f5fa8',
  Hijau: '#2f7d4a',
  Oranye: '#e07a1f',
  Abu: '#8c9196',
  Kuning: '#e3b21b',
  Putih: '#e8e8e3',
  Coklat: '#7a4a2e',
};
