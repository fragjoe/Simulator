// 👤 Titik rapat di dekat kamera. ❓ Asumsi jarak dalam meter dan jangkauan tiap tingkat.
// 📐 Sumbu lokal XY diputar −90° pada X oleh perairan.js. Sisi atas menghadap +Z lokal.
import { BufferGeometry, Float32BufferAttribute } from 'three';

export function createSeaGrid() {
  const half = 72, step = 0.18, levels = 6;
  const positions = [], normals = [], uv = [], indices = [];
  const seams = new Map();
  function vertex(x, y) {
    const id = positions.length / 3;
    positions.push(x, y, 0);
    normals.push(0, 0, 1);
    uv.push(x / 10400 + 0.5, y / 10400 + 0.5);
    return id;
  }
  function triangle(a, b, c) {
    if (a !== b && b !== c && a !== c) indices.push(a, b, c);
  }
  for (let level = 0; level <= levels; level++) {
    const outer = level === levels;
    const scale = 2 ** level;
    const hole = level ? half / 2 : -1;
    // Baris paling luar membentang hingga di balik kabut.
    const edge = outer ? hole + 1 : half;
    const row = 2 * edge + 1;
    const grid = new Uint32Array(row * row);
    for (let y = -edge; y <= edge; y++) {
      for (let x = -edge; x <= edge; x++) {
        const radius = Math.max(Math.abs(x), Math.abs(y));
        if (radius < hole) continue;
        const i = (y + edge) * row + x + edge;
        if (radius === edge && outer) {
          grid[i] = vertex(x * 5200 / edge, y * 5200 / edge);
        } else if (radius === edge || radius === hole) {
          // Dua ruas halus bertemu satu ruas kasar. Pakai indeks yang sama agar tak ada celah.
          const snap = n => (radius === edge ? Math.sign(n) * (Math.abs(n) + (n & 1)) : n) * scale;
          const u = snap(x), v = snap(y), key = u + ',' + v;
          if (!seams.has(key)) seams.set(key, vertex(u * step, v * step));
          grid[i] = seams.get(key);
        } else grid[i] = vertex(x * scale * step, y * scale * step);
      }
    }
    for (let y = -edge; y < edge; y++) {
      for (let x = -edge; x < edge; x++) {
        if (x >= -hole && x < hole && y >= -hole && y < hole) continue;
        const i = (y + edge) * row + x + edge;
        const a = grid[i], b = grid[i + 1], c = grid[i + row], d = grid[i + row + 1];
        triangle(a, b, c);
        triangle(c, b, d);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}
