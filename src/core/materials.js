// Palet material global. Semua aset memakai material dari sini supaya gaya seragam.
// Ubah satu nilai di sini, semua aset ikut berubah.
import * as THREE from 'three';

const cache = new Map();

function std(key, opts) {
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial(opts));
  return cache.get(key);
}

// Cat (doff, sedikit kilap). Warna bebas, di-cache per warna.
export function paint(color, roughness = 0.55) {
  return std(`paint:${color}:${roughness}`, { color, roughness, metalness: 0.15 });
}

export const M = {
  get steel()      { return std('steel',      { color: 0xb9bec4, roughness: 0.32, metalness: 0.85 }); },
  get darkSteel()  { return std('darkSteel',  { color: 0x34373b, roughness: 0.5,  metalness: 0.6 }); },
  get castIron()   { return std('castIron',   { color: 0x232426, roughness: 0.7,  metalness: 0.35 }); },
  get rubber()     { return std('rubber',     { color: 0x1c1c1e, roughness: 0.9,  metalness: 0.0 }); },
  get uhmw()       { return std('uhmw',       { color: 0xe9e6da, roughness: 0.6,  metalness: 0.0 }); },
  get concrete()   { return std('concrete',   { color: 0xb8b3a8, roughness: 0.95, metalness: 0.0 }); },
  get concreteDk() { return std('concreteDk', { color: 0x8f8a80, roughness: 0.95, metalness: 0.0 }); },
  get asphalt()    { return std('asphalt',    { color: 0x55565a, roughness: 0.95, metalness: 0.0 }); },
  get safetyYel()  { return paint('#f2b705', 0.5); },
  get rope()       { return std('rope',       { color: 0xe8752a, roughness: 0.85, metalness: 0.0 }); },
  get wood()       { return std('wood',       { color: 0x8a6a47, roughness: 0.85, metalness: 0.0 }); },
  get interior()   { return std('interior',   { color: 0x5b5f63, roughness: 0.8, metalness: 0.3, side: THREE.BackSide }); },
  get water()      { return std('water',      { color: 0x2f8fa3, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }); },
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
