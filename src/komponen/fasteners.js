// Komponen pakai ulang: baut pengikat & baut angkur + ring (R-MATE-01).
import * as THREE from 'three';
import { cyl, at, nm, facets } from '../core/helpers.js';

// Baut kepala heksagonal (sumbu tegak Y, alas di y = 0).
export function createBolt(radius, height, mat, name = 'bolt') {
  const b = cyl(radius, radius, height, mat, facets(6));
  b.position.y = height / 2;
  return nm(name, b);
}

// Baut angkur + ring (washer) untuk pelat dasar yang menempel ke beton/baja.
export function createAnchorBolt(radius, height, mat, { washerMat = mat, name = 'anchorBolt' } = {}) {
  const g = new THREE.Group();
  g.name = name;
  const washerH = Math.min(0.012, height * 0.25);
  g.add(nm('boltWasher', at(cyl(radius * 1.43, radius * 1.43, washerH, washerMat, 16), 0, washerH / 2, 0)));
  g.add(nm('boltHead', at(cyl(radius, radius, height, mat, facets(6)), 0, height / 2, 0)));
  return g;
}
