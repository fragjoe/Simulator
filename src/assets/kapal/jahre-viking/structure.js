import * as THREE from 'three';
import { paint, paintedPlate } from '../../../core/materials.js';
import { at, nm, pipeBetween, rbox, canvasTexture, decal } from '../../../core/helpers.js';

// 📐 REF-042, patokan tengah LOA, semua elevasi lokal diukur dari dek acuan.
export const length = 458.45;
export const half = length / 2;
export const beam = 68.8;
export const depth = 29.8;
export const draft = 24.611;
export const deck = depth - draft;
export const bridge = half - 399.45;
export const manifold = half - 227.55;
export const sides = [-1, 1];

// 📷 Keppel, J08 & J16. ❓ asumsi warna dan kekasaran di bawah cahaya netral.
export const mat = {
  hull: paintedPlate(0x812b29),
  bottom: paintedPlate(0xab4335),
  deck: paintedPlate(0xb45044),
  steel: paint(0x923932),
  pipe: paint(0xc26050),
  ivory: paint(0xf4e5c4),
  white: paint(0xfff9e9),
  gold: paint(0xc79951),
  dark: paint(0x292d32),
  glass: paint(0x203747, 0.17),
  blue: paint(0x183965),
  orange: paint(0xf76022),
  bronze: paint(0xb89453, 0.34),
  green: paint(0x16824d),
  red: paint(0xd22d24),
};

export function put(parent, name, mesh, x, y, z) {
  parent.add(nm(name, at(mesh, x, y, z)));
  return mesh;
}

export function box(parent, name, material, x, y, z, w, h, d, bevel = 0) {
  return put(parent, name, rbox(w, h, d, material, { bevel, seg: 1 }), x, y, z);
}

export function rod(parent, name, material, radius, a, b) {
  const pipe = pipeBetween(new THREE.Vector3(...a), new THREE.Vector3(...b), radius, material, name);
  parent.add(pipe);
  return pipe;
}

export function lettering(parent, name, lines, x, y, z, width, height, yaw, color = '#fff8e9') {
  const texture = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => {
      ctx.font = 'bold ' + (i ? 78 : 126) + 'px Arial';
      ctx.fillText(line, w / 2, lines.length === 1 ? 128 : 76 + i * 122, 1000);
    });
  });
  const plaque = put(parent, name, decal(width, height, texture), x, y, z);
  plaque.rotation.y = yaw;
  return plaque;
}
