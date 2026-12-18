import * as THREE from 'three';
import { buildAnchor, buildDerrick } from './rig.js';
import { cyl, lathe, tube, pivot, mergeStaticByMaterial } from '../../../core/helpers.js';
import { beam, depth, manifold, mat, put, box, rod, sides } from './structure.js';

// 📷 J11/J15/J16. ❓ asumsi jarak dudukan, ukuran pipa luar, dan pencabangan.
function cargoLines(asset, body, fixed) {
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.87;
    const small = Math.abs(i) === 4;
    const end = small ? 192 : 164 - 4 * Math.abs(i);
    const material = i === -4 ? mat.white : mat.pipe;
    const radius = small ? 0.14 : 0.34;
    rod(fixed, 'cargoPipeRack', material, radius, [-167, 1.2, z], [end, 1.2, z]);
    rod(fixed, 'aftPipeDowncomer', material, radius, [-167, 1.2, z], [-167, 0, z]);
    rod(fixed, 'pipeDowncomer', material, radius, [end, 1.2, z], [end, 0, z]);
    for (let x = -147; x < end; x += 36) {
      rod(fixed, 'pipeCollar', mat.steel, radius + 0.045, [x, 1.2, z], [x + 0.23, 1.2, z]);
    }
  }
  for (let x = -164; x <= 160; x += 8) {
    box(fixed, 'pipeSaddle', mat.steel, x, 0.435, 0, 0.35, 0.87, 6.2);
    for (const side of sides) box(fixed, 'outerSaddle', mat.steel, x, 0.54, side * 3.48, 0.35, 1.08, 0.4);
  }
  for (const side of sides) {
    for (const x of [168, 176, 184]) box(fixed, 'outerSaddle', mat.steel, x, 0.54, side * 3.48, 0.35, 1.08, 0.4);
  }
  // 📐 REF-042. Pusat sambungan 31,50 m dari lunas.
  const height = 31.5 - depth;
  const outlet = beam / 2 - 4.6;
  for (const side of sides) {
    const line = (x, y, z) => new THREE.Vector3(x, y, side * z);
    box(fixed, 'manifoldTray', mat.steel, manifold, 0.17, side * 24, 13, 0.34, 13);
    for (let j = 0; j < 4; j++) {
      const x = manifold + (j - 1.5) * 2.65;
      const curve = new THREE.CatmullRomCurve3([
        line(x, 0, 5),
        line(x, 1.55, 5),
        line(x, 2.3, 6),
        line(x, 2.3, 12),
        line(x, height, 18),
        line(x, height, outlet - 0.28),
      ]);
      put(fixed, 'manifoldBranch', tube(curve, 0.27, mat.pipe, 20), 0, 0, 0);
      const flange = lathe(
        [
          [0.25, -0.35],
          [0.45, -0.35],
          [0.47, -0.33],
          [0.47, -0.02],
          [0.45, 0],
          [0.27, 0],
          [0.25, -0.02],
          [0.25, -0.35],
        ],
        mat.dark,
        96,
      );
      put(fixed, 'cargoManifold', flange, x, height, side * outlet).rotation.x = (side * Math.PI) / 2;
      box(fixed, 'flangeStand', mat.steel, x, 0.89, side * 28, 0.48, 1.1, 0.4);
      rod(fixed, 'valveStem', mat.dark, 0.08, [x, height, side * 25], [x, height + 0.92, side * 25]);
      put(
        fixed,
        'valveWheel',
        new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.042, 8, 40), mat.gold),
        x,
        height + 0.92,
        side * 25,
      ).rotation.x = Math.PI / 2;
      box(fixed, 'valveSpoke', mat.gold, x, height + 0.92, side * 25, 0.7, 0.065, 0.065);
    }
    asset.addSocket(
      side < 0 ? 'portCargoManifold' : 'starboardCargoManifold',
      body,
      manifold,
      height,
      side * outlet,
      { type: 'oil_manifold' },
    ).rotation.y = side < 0 ? Math.PI : 0;
    buildDerrick(asset, body, fixed, side);
  }
}

function deckFittings(fixed) {
  // 📷 J16, penguat kotak di kedua sisi dengan sirip dan pipa melintang.
  for (const side of sides) {
    for (const [start, end] of [
      [-151, -8],
      [11, 146],
    ]) {
      const mid = (start + end) / 2;
      box(fixed, 'deckGirders', mat.steel, mid, 0.88, side * 21, end - start, 1.76, 4.4);
      box(fixed, 'girderCap', mat.pipe, mid, 1.83, side * 21, end - start, 0.14, 4.7);
      for (let x = start + 2; x < end; x += 5) {
        for (const sign of sides) {
          box(fixed, 'girderRib', mat.steel, x, 0.8, side * 21 + sign * 2.28, 0.15, 1.6, 0.3);
        }
      }
    }
    for (let x = -144; x <= 144; x += 18) {
      if (Math.abs(x) < 10) continue;
      const z = side * 13.4;
      put(fixed, 'tankNeck', cyl(0.96, 1, 0.64, mat.steel), x, 0.32, z);
      put(fixed, 'tankAccessHatches', cyl(1.07, 1.07, 0.17, mat.pipe), x, 0.72, z);
      box(fixed, 'hatchLock', mat.dark, x, 0.84, z, 1.82, 0.09, 0.18);
      rod(fixed, 'deckBranch', mat.pipe, 0.145, [x + 3, 0.35, side * 2], [x + 3, 0.35, side * 18.9]);
      for (const offset of [5, 11, 17])
        box(fixed, 'branchFoot', mat.steel, x + 3, 0.115, side * offset, 0.34, 0.23, 0.4);
      put(fixed, 'ventRiser', cyl(0.25, 0.32, 1.6, mat.steel), x, 0.8, side * 27);
      put(fixed, 'ventCap', cyl(0.47, 0.51, 0.26, mat.pipe), x, 1.68, side * 27);
    }
    for (const x of [-115, 77, 151]) {
      put(fixed, 'ventMast', cyl(0.22, 0.46, 12, mat.ivory), x, 6, side * 6);
      rod(fixed, 'mastStay', mat.dark, 0.045, [x, 11.6, side * 6], [x - 4, 0, side * 9]);
    }
  }
  for (const x of [-125, -46, 48, 118]) {
    box(fixed, 'pipeCrossing', mat.steel, x, 2.47, 0, 1.65, 0.2, 12);
    for (const side of sides) {
      box(fixed, 'crossingPost', mat.steel, x, 1.2, side * 5, 1.4, 2.4, 0.18);
      box(fixed, 'crossingRail', mat.pipe, x + side * 0.77, 3.47, 0, 0.08, 0.08, 12);
      for (const z of [-5.8, 0, 5.8]) box(fixed, 'railPost', mat.pipe, x + side * 0.77, 3, z, 0.08, 1, 0.08);
      for (let i = 0; i < 10; i++)
        box(fixed, 'crossingStep', mat.steel, x, 2.32 - i * 0.25, side * (6.15 + i * 0.26), 1.5, 0.15, 0.3);
      for (const edge of [-0.68, 0.68])
        rod(fixed, 'stairStringer', mat.steel, 0.1, [x + edge, 2.4, side * 6], [x + edge, 0, side * 8.6]);
    }
  }
}

function mooring(asset, body, fixed) {
  // 📷 Keppel. ❓ asumsi ukuran mesin, jangkar tersimpan dan jalur rantai.
  for (const side of sides) {
    for (const x of [200, -219]) {
      const z = side * 10;
      box(fixed, 'winchBed', mat.steel, x, 0.22, z, 4.8, 0.44, 7);
      const drum = pivot('winchRotor', x, 1.65, z);
      if (x > 0) {
        body.add(drum);
        buildAnchor(asset, body, fixed, side, drum);
      } else fixed.add(drum);
      rod(drum, 'mooringDrum', mat.dark, 1, [0, 0, -3], [0, 0, 3]);
      for (const dz of [-3, 0, 3]) {
        rod(drum, 'drumFlange', mat.steel, 1.28, [0, 0, dz - 0.13], [0, 0, dz + 0.13]);
        box(drum, 'drumSpoke', mat.gold, 0, 0, dz + 0.15, 2.3, 0.16, 0.1);
      }
      if (x > 0) mergeStaticByMaterial(drum, 'anchorWinch');
      for (const dz of [-2.8, 2.8]) box(fixed, 'drumBearing', mat.steel, x, 1, z + dz, 2.6, 1.7, 0.42);
    }
    for (const x of [-213, -200, -182, 171, 186, 197, 207]) {
      const z = side * (Math.abs(x) > 195 ? 18 : 24);
      box(fixed, 'bollardBase', mat.steel, x, 0.12, z, 3.7, 0.24, 1.65);
      for (const dx of [-1, 1]) {
        put(fixed, 'bollard', cyl(0.39, 0.46, 1.32, mat.dark), x + dx, 0.85, z);
        put(fixed, 'bollardHead', cyl(0.55, 0.55, 0.15, mat.dark), x + dx, 1.55, z);
      }
    }
  }
  put(fixed, 'foremast', cyl(0.3, 0.65, 21, mat.ivory), 203, 10.5, 0);
  box(fixed, 'foremastYard', mat.ivory, 203, 17, 0, 0.4, 0.42, 6);
  for (const [name, x] of [
    ['bowMooring', 224],
    ['sternMooring', -226],
  ]) {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.2, 36, 48), mat.dark);
    put(fixed, 'fairlead', eye, x, 0.94, 0).rotation.y = Math.PI / 2;
    asset.addSocket(name, body, x, 0.94, 0, { type: 'mooring_line' });
  }
}

export function buildDeck(asset, body, fixed) {
  cargoLines(asset, body, fixed);
  deckFittings(fixed);
  mooring(asset, body, fixed);
}
