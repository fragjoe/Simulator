// Lautan tunggal pelabuhan + dasar laut -17 m + lubang multi-cutout lambung kapal (R-WATER-01).
// Deterministik: pembaruan ombak memakai tSec (tanpa Date.now / Math.random).
import * as THREE from 'three';
import { M } from '../../core/materials.js';

/**
 * Buat kontur persegi panjang bersudut tumpul (pendekatan bidang garis air lambung)
 * dalam koordinat dunia [x, z] agar air tidak menembus palka/ruang dalam kapal.
 */
export function makeHullCutoutRect({ cx, cz, length, width, rotY = 0, inset = 0.6 }) {
  const hl = Math.max(1, length / 2 - inset);
  const hw = Math.max(0.5, width / 2 - inset);
  const bowTip = Math.min(hl * 0.22, hw * 0.9);
  // Kontur lambung sederhana: haluan runcing halus di +X lokal, buritan tumpul di -X lokal
  const localPts = [
    [-hl, -hw * 0.85],
    [-hl + bowTip * 0.4, -hw],
    [hl - bowTip, -hw],
    [hl, -hw * 0.25],
    [hl, hw * 0.25],
    [hl - bowTip, hw],
    [-hl + bowTip * 0.4, hw],
    [-hl, hw * 0.85],
  ];
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return localPts.map(([lx, lz]) => [
    cx + lx * c + lz * s,
    cz - lx * s + lz * c,
  ]);
}

function buildWaterGeometry(radius, cutoutHoles = []) {
  if (!Array.isArray(cutoutHoles) || cutoutHoles.length === 0) {
    return new THREE.CircleGeometry(radius, 96);
  }
  // Karena mesh diputar -90° di sumbu X: (sx, sy) pada Shape → (sx, 0, -sy) di ruang dunia.
  const shape = new THREE.Shape();
  const segs = 96;
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const sx = Math.cos(ang) * radius;
    const sy = Math.sin(ang) * radius;
    if (i === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  }
  shape.closePath();

  for (const poly of cutoutHoles) {
    if (!Array.isArray(poly) || poly.length < 3) continue;
    const pts = poly.map(([x, z]) => [x, -z]);
    // Orientasi lubang berlawanan kontur luar (signed area < 0)
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      area += x0 * y1 - x1 * y0;
    }
    if (area > 0) pts.reverse();
    const hole = new THREE.Path();
    hole.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) hole.lineTo(pts[i][0], pts[i][1]);
    hole.closePath();
    shape.holes.push(hole);
  }

  return new THREE.ShapeGeometry(shape, 1);
}

/**
 * Bangun komponen laut bersama untuk seluruh pelabuhan.
 * @param {object} opts
 * @param {number} [opts.radius=1200] jari-jari permukaan laut (m) — ❓
 * @param {number} [opts.seabed=-17] kedalaman dasar laut (m) — 📐/❓ aman untuk Panamax penuh 14,5 m + surut -1,2 m
 * @param {Array<Array<[number, number]>>} [opts.cutoutHoles=[]] daftar poligon lubang lambung [x, z] dunia
 */
export function createSeaWorld({
  radius = 1200,
  seabed = -17.0,
  waveSpeed = 1.25,
  waveAmp = 0.04,
  cutoutHoles = [],
} = {}) {
  const group = new THREE.Group();
  group.name = 'portSeaWorld';

  // Material air lokal (kloning dari M.water agar perubahan cuaca tidak merusak aset lain)
  const waterMat = M.water.clone();
  const water = new THREE.Mesh(buildWaterGeometry(radius, cutoutHoles), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  water.name = 'worldSeaWater';
  group.add(water);

  const bedMat = new THREE.MeshStandardMaterial({ color: 0x45635e, roughness: 1.0, metalness: 0.0 });
  const bed = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), bedMat);
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = seabed;
  bed.receiveShadow = true;
  bed.name = 'worldSeaBed';
  group.add(bed);

  let tide = 0;

  function setTide(v) {
    tide = THREE.MathUtils.clamp(v, -1.2, 1.2);
    water.position.y = tide;
  }

  function setCutouts(holes) {
    const oldGeo = water.geometry;
    water.geometry = buildWaterGeometry(radius, holes);
    oldGeo.dispose();
  }

  function setWeather(state = 0) {
    const rainIntensity = typeof state === 'number' ? state : (state?.rainIntensity ?? 0);
    const r = THREE.MathUtils.clamp(rainIntensity, 0, 1);
    // Air tampak sedikit lebih gelap & beriak lebih kasar saat hujan
    const c = new THREE.Color(0x2c869a).lerp(new THREE.Color(0x244854), r * 0.75);
    waterMat.color.copy(c);
    waterMat.roughness = THREE.MathUtils.lerp(0.14, 0.36, r);
  }

  function update(tSec = 0) {
    water.position.y = tide + Math.sin(tSec * waveSpeed) * waveAmp;
  }

  function dispose() {
    water.geometry.dispose();
    waterMat.dispose();
    bed.geometry.dispose();
    bedMat.dispose();
  }

  return {
    group,
    water,
    bed,
    get tide() { return tide; },
    setTide,
    setCutouts,
    setWeather,
    update,
    dispose,
  };
}
