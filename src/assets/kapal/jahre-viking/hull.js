import * as THREE from 'three';
import { cyl, extrude, lathe, pivot } from '../../../core/helpers.js';
import { half, beam, depth, deck, mat, put, box, rod, lettering } from './structure.js';

// ❓ asumsi penampang horizontal berdasarkan J04, J19 dan profil J01.
// tinggi, batas buritan, batas haluan, setengah lebar, awal & akhir sisi sejajar, pangkat buritan.
// 📐 REF-042, sisi sejajar 261 m saat ballast dan 280 m saat penuh.
// ❓ asumsi: letak kedua ujung dan perubahan bertahap di antaranya.
const levels = [
  [-depth, -137, 185, 27, -112, 139, 0.8],
  [-29.55, -145, 200, 29, -114, 140, 0.8],
  [-28.7, -154, 212, 31, -115, 141, 0.85],
  [-27, -163, 221, 33, -116, 141, 0.87],
  [-24, -174, 225, 34.25, -117, 142, 0.94],
  [-21, -181, 226, beam / 2, -118, 142, 0.96],
  [-18, -188, 225, beam / 2, -119, 142, 0.95],
  [-15, -196, 222, beam / 2, -119, 142, 0.9],
  [-13, -204, 220, beam / 2, -122, 144, 0.82],
  [-11, -219, 219.5, beam / 2, -125, 146, 0.68],
  [-9, -226, 220, beam / 2, -127, 148, 0.55],
  [-deck, -half, 223, beam / 2, -130, 150, 0.42],
  [-2, -half, 226, beam / 2, -130, 150, 0.38],
  [0, -half, half, beam / 2, -130, 150, 0.36],
];

function contour([y, stern, bow, width, aft, fore, power]) {
  const points = [];
  for (let i = 0; i <= 40; i++) {
    const angle = (Math.PI * i) / 80;
    points.push([stern + (aft - stern) * (1 - Math.cos(angle)), y, width * Math.sin(angle) ** power]);
  }
  for (let i = 0; i <= 40; i++) {
    const angle = (Math.PI * i) / 80;
    points.push([fore + (bow - fore) * Math.cos(angle), y, width * Math.sin(angle)]);
  }
  // Depan dari batas sejajar ke ujung haluan.
  const side = points.slice(0, 41).concat(points.slice(41).reverse());
  return side.concat(
    side
      .slice(1, -1)
      .reverse()
      .map(([x, h, z]) => [x, h, -z]),
  );
}

function skin(parent, name, rings, material, cap) {
  const vertices = rings.flat(2);
  const indices = [];
  const n = rings[0].length;
  for (let row = 0; row < rings.length - 1; row++) {
    for (let i = 0; i < n; i++) {
      const a = row * n + i,
        b = row * n + ((i + 1) % n);
      indices.push(a, b, a + n, b, b + n, a + n);
    }
  }
  if (cap) {
    const offset = cap === 'deck' ? (rings.length - 1) * n : 0;
    const center = vertices.length / 3;
    vertices.push(0, vertices[offset * 3 + 1], 0);
    for (let i = 0; i < n; i++) {
      const a = offset + i,
        b = offset + ((i + 1) % n);
      indices.push(center, ...(cap === 'deck' ? [a, b] : [b, a]));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  put(parent, name, new THREE.Mesh(geo, material), 0, 0, 0);
}

export function buildHull(parent) {
  const rings = levels.map(contour);
  const water = levels.findIndex((row) => row[0] === -deck);
  skin(parent, 'hullBottom', rings.slice(0, water + 1), mat.bottom, 'bottom');
  skin(parent, 'hullTopsides', rings.slice(water), mat.hull);
  skin(parent, 'mainDeck', [rings.at(-1)], mat.deck, 'deck');
  addRails(parent, rings.at(-1));
  addNames(parent);
  return rings;
}

export function buildSteering(asset, body, fixed) {
  // 📐 Ø9 m, 5 daun, putar kanan. ❓ asumsi letak memanjang poros, nozel, daun, kemudi dan batas belok.
  // 📐 Sarat buritan untuk merendam ujung daun paling atas di REF-042.
  const axis = 12.529 - 4.5 - depth;
  const shaft = -211;
  const nozzle = lathe(
    [
      [4.8, -1.8],
      [5.1, -1.9],
      [5.32, -1.6],
      [5.4, 1.75],
      [5.2, 2.1],
      [4.96, 2.05],
      [4.72, 1.5],
      [4.7, 0],
      [4.8, -1.8],
    ],
    mat.bottom,
    96,
  );
  put(fixed, 'propellerNozzle', nozzle, shaft, axis, 0).rotation.z = -Math.PI / 2;
  const bracketBase = axis + 5.05;
  const bracketTop = -10.1;
  box(
    fixed,
    'nozzleBracket',
    mat.bottom,
    shaft,
    (bracketBase + bracketTop) / 2,
    0,
    3,
    bracketTop - bracketBase,
    1.6,
    0.15,
  );
  rod(fixed, 'shaftHousing', mat.bottom, 1.12, [shaft + 1.2, axis, 0], [-163, axis, 0]);
  const prop = pivot('propeller', shaft, axis, 0);
  body.add(prop);
  put(prop, 'hub', cyl(1.04, 0.68, 3, mat.bronze), 0, 0, 0).rotation.z = -Math.PI / 2;
  const blade = new THREE.Shape();
  blade.moveTo(-0.4, 0.55);
  blade.bezierCurveTo(-1, 2.5, -1.35, 4.45, 0.15, 4.46);
  blade.bezierCurveTo(2, 4.25, 1.85, 2.95, 0.38, 0.55);
  blade.closePath();
  const bladeMesh = extrude(blade, 0.16, mat.bronze, { bevel: 0.04 });
  bladeMesh.geometry.translate(0, 0, -0.08);
  bladeMesh.geometry.rotateY(1.13);
  const points = bladeMesh.geometry.attributes.position;
  let radius = 0;
  for (let i = 0; i < points.count; i++) radius = Math.max(radius, Math.hypot(points.getY(i), points.getZ(i)));
  bladeMesh.geometry.scale(1, 4.5 / radius, 4.5 / radius);
  for (let i = 0; i < 5; i++) {
    const root = pivot('bladeRoot');
    prop.add(root);
    root.rotation.x = (i * Math.PI * 2) / 5;
    put(root, 'blade', bladeMesh.clone(), 0, 0, 0);
  }
  const rudder = pivot('rudder', -220, -13, 0);
  body.add(rudder);
  put(rudder, 'rudderStock', cyl(0.95, 0.95, 6, mat.bottom), 0, 0, 0);
  const foil = new THREE.Shape();
  foil.moveTo(-8, 0);
  foil.bezierCurveTo(-5, 0.48, 2.5, 1.48, 2.5, 0);
  foil.bezierCurveTo(2.5, -1.48, -5, -0.48, -8, 0);
  put(rudder, 'rudderBlade', extrude(foil, 14.8, mat.bottom, { bevel: 0.12 }), 0, -1, 0).rotation.x = Math.PI / 2;
  asset.addJoint('propellerSpin', { label: 'Putaran baling-baling', obj: prop, axis: 'x', max: 360 });
  asset.addJoint('rudderAngle', { label: 'Sudut kemudi', obj: rudder, axis: 'y', min: -32, max: 32 });
}

// 📷 Keppel & J08. Proyeksikan tulisan langsung ke permukaan lambung.
function addNames(parent) {
  const shell = parent.getObjectByName('hullTopsides');
  const ray = new THREE.Raycaster();
  const position = new THREE.Vector3();
  function project(name, lines, width, height, origin, across, forward) {
    const label = lettering(parent, name, lines, 0, 0, 0, width, height, 0);
    label.geometry.dispose();
    label.geometry = new THREE.PlaneGeometry(width, height, 48, 8);
    const vertices = label.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      position.copy(origin).addScaledVector(across, vertices.getX(i));
      position.y += vertices.getY(i);
      ray.set(position, forward);
      const hit = ray.intersectObject(shell, false)[0];
      if (!hit) throw new Error('Proyeksi nama di luar lambung');
      position.copy(hit.point).addScaledVector(forward, -0.001);
      vertices.setXYZ(i, position.x, position.y, position.z);
    }
    label.geometry.computeVertexNormals();
  }
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  project('sternName', ['JAHRE VIKING', 'SANDEFJORD'], 12, 3.1, v(-240, -2.2, 0), v(0, 0, 1), v(1, 0, 0));
  for (const side of [-1, 1]) {
    project('bowName', ['JAHRE VIKING'], 13, 2.45, v(199, -1.85, side * 40), v(side, 0, 0), v(0, 0, -side));
  }
}

// ❓ asumsi tinggi pagar dan jarak antar tiang, mengikuti garis tepi dek.
function addRails(parent, ring) {
  const edges = ring.map(([x, , z]) => new THREE.Vector3(x * 0.997, 0, z * 0.988));
  edges.forEach((a, i) => {
    const b = edges[(i + 1) % edges.length];
    const length = a.distanceTo(b);
    const yaw = -Math.atan2(b.z - a.z, b.x - a.x);
    for (const y of [0.58, 1.12]) {
      box(
        parent,
        'railings',
        mat.steel,
        (a.x + b.x) / 2,
        y,
        (a.z + b.z) / 2,
        length + 0.03,
        0.075,
        0.075,
      ).rotation.y = yaw;
    }
    const count = Math.ceil(length / 3.6);
    for (let k = 0; k < count; k++) {
      const pt = a.clone().lerp(b, k / count);
      box(parent, 'railPost', mat.steel, pt.x, 0.56, pt.z, 0.09, 1.12, 0.09);
    }
  });
}
