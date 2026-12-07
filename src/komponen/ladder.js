// Komponen pakai ulang: tangga monyet vertikal (rung ladder).
// Lebar w, tinggi h, menghadap +Z, alas di y = 0.
import * as THREE from 'three';
import { cyl, at, nm } from '../core/helpers.js';

export function createLadder(w, h, mat, spacing = 0.3) {
  const g = new THREE.Group();
  g.name = 'ladder';
  for (const sx of [-1, 1]) {
    g.add(nm('ladderRail', at(cyl(0.018, 0.018, h, mat, 10), (sx * w) / 2, h / 2, 0)));
  }
  for (let y = spacing; y < h - 0.05; y += spacing) {
    const r = cyl(0.014, 0.014, w, mat, 8);
    r.rotation.z = Math.PI / 2;
    g.add(nm('ladderRung', at(r, 0, y, 0)));
  }
  return g;
}
