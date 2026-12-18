import * as THREE from 'three';
import { cyl, pivot, lathe } from '../../../core/helpers.js';
import { bridge, depth, sides, box, mat, lettering, rod, put } from './structure.js';

// 📷 J08 / J16. ❓ asumsi bentang sayap, posisi jendela, ukuran dan tinggi tingkat.
export function buildHouse(asset, body, fixed) {
  const house = pivot('superstructure', bridge, 0, 0);
  fixed.add(house);
  box(house, 'accommodation', mat.ivory, -12, 8.5, 0, 24, 17, 25, 0.32);
  box(house, 'engineCasing', mat.ivory, -29, 7.5, 0, 10.5, 15, 21.5, 0.25);
  for (const side of sides) {
    for (let floor = 0; floor < 5; floor++) {
      const y = 2.1 + floor * 3.12;
      for (let i = 0; i < 8; i++) {
        box(house, 'sideWindow', mat.glass, -1.6 - i * 2.93, y, side * 12.52, 0.86, 1.06, 0.12);
      }
      for (const z of [2.2, 5.5, 8.8, 10.6]) {
        if (floor === 3 && z < 8) continue;
        box(house, 'frontWindow', mat.glass, 0.03, y, side * z, 0.14, 1.05, 0.67);
      }
      const z = side * 13.8;
      box(house, 'gallery', mat.ivory, -17, y - 1.84, z, 14, 0.22, 3);
      box(house, 'galleryRail', mat.white, -17, y - 0.7, side * 15.2, 14, 0.09, 0.09);
      for (let i = 0; i <= 7; i++)
        box(house, 'stanchion', mat.white, -24 + i * 2, y - 1.25, side * 15.2, 0.085, 1.1, 0.085);
      for (let i = 0; i < 12; i++)
        box(house, 'ladderStep', mat.ivory, -16 + i * 0.36, y - 1.7 + i * 0.26, z, 0.38, 0.09, 1.25);
      for (const dz of [-0.6, 0.6])
        rod(house, 'ladderFrame', mat.ivory, 0.085, [-16.2, y - 1.8, z + dz], [-11.75, y + 1.27, z + dz]);
    }
    box(house, 'wingPillar', mat.ivory, -3, 8.8, side * 25, 2, 17.6, 1.65, 0.14);
    for (const offset of [-0.72, 0.72]) {
      rod(house, 'wingBrace', mat.ivory, 0.62, [-3 + offset, 8, side * 25], [-3 + offset, 17.25, side * 31]);
      rod(house, 'innerBrace', mat.ivory, 0.62, [-3 + offset, 8, side * 12], [-3 + offset, 17.25, side * 22]);
    }
    box(house, 'boatDeck', mat.ivory, -17, 3.5, side * 19, 19, 0.5, 8);
    for (const x of [-24, -11]) {
      box(house, 'boatDeckPost', mat.ivory, x, 1.75, side * 21, 0.65, 3.5, 0.65);
      rod(house, 'davit', mat.ivory, 0.29, [x, 3.5, side * 21], [x, 9, side * 23]);
      rod(house, 'davitArm', mat.ivory, 0.24, [x, 9, side * 23], [x, 9, side * 26]);
      rod(house, 'boatFall', mat.dark, 0.05, [x, 9, side * 26], [x < -17 ? -21 : -14, 6, side * 26]);
    }
    const boat = lathe(
      [
        [0.01, -4.6],
        [0.9, -4],
        [1.42, -2.6],
        [1.45, 2.4],
        [1.1, 3.6],
        [0.01, 4.6],
      ],
      mat.orange,
      96,
    );
    put(house, 'lifeboat', boat, -17.5, 5.9, side * 26).rotation.z = -Math.PI / 2;
    box(house, 'boatCabin', mat.white, -17.5, 7.12, side * 26, 4.6, 0.86, 1.78, 0.39);
    box(house, 'boatWindows', mat.glass, -17.5, 7.25, side * 26, 3.7, 0.35, 1.83);
  }
  lettering(house, 'safetyMark', ['NO SMOKING'], 0.09, 11.46, 0, 11, 2.3, Math.PI / 2, '#b92220');
  box(house, 'bridgeWings', mat.ivory, -3, 17.5, 0, 6.9, 1, 67, 0.16);
  box(house, 'wingBulwark', mat.ivory, 0.31, 18.48, 0, 0.24, 1.04, 67);
  box(house, 'wheelhouse', mat.ivory, -3, 19.9, 0, 7.4, 3.8, 17, 0.2);
  box(house, 'bridgeRoof', mat.white, -3, 21.96, 0, 8.6, 0.34, 18.8, 0.12);
  for (let i = -6; i <= 6; i++) box(house, 'bridgeGlass', mat.glass, 0.72, 20.1, i * 1.24, 0.12, 1.42, 1.1);
  for (const side of sides) {
    for (let i = 0; i < 5; i++)
      box(house, 'bridgeSideGlass', mat.glass, -0.15 - i * 1.39, 20.1, side * 8.51, 1.2, 1.42, 0.12);
    put(house, 'wingLight', cyl(0.25, 0.25, 0.48, side < 0 ? mat.red : mat.green), 0.3, 19.22, side * 33);
  }
  box(house, 'funnelBase', mat.ivory, -28, 17.9, 0, 9, 5.9, 9, 0.45);
  box(house, 'funnel', mat.blue, -28, 24.2, 0, 7.6, 7.6, 7.6, 1.55);
  box(house, 'funnelBand', mat.ivory, -28, 28.45, 0, 7.65, 1.1, 7.65, 0.45);
  for (const side of sides) {
    box(house, 'funnelStripe', mat.white, -28, 24.4, side * 3.81, 4, 3, 0.1);
    box(house, 'funnelCross', mat.red, -28, 24.4, side * 3.88, 4, 0.88, 0.08);
    box(house, 'funnelCross', mat.red, -28, 24.4, side * 3.89, 0.88, 3, 0.08);
    put(house, 'exhaust', cyl(1.1, 1.2, 1.8, mat.dark), -28, 29.8, side * 1.68);
  }
  // 📐 Titik tertinggi 75 m dari lunas.
  const top = 75 - depth;
  put(house, 'navigationMast', cyl(0.13, 0.55, top - 17, mat.ivory), -9, (top + 17) / 2, 0);
  for (const y of [26, 30, 34, 38]) {
    box(house, 'mastYard', mat.ivory, -9, y, 0, 0.35, 0.26, 10);
    for (const side of sides) {
      rod(house, 'mastBrace', mat.dark, 0.055, [-9, y - 3, 0], [-9, y, side * 4.8]);
      put(house, 'signalLamp', cyl(0.2, 0.22, 0.5, mat.white), -9, y + 0.35, side * 4.7);
    }
  }
  box(house, 'radarPlatform', mat.ivory, -7, 32, 0, 4.5, 0.32, 3.4);
  put(house, 'radarBase', cyl(0.44, 0.65, 1.25, mat.white), -5.4, 32.7, 0);
  const scanner = box(body, 'radarScanner', mat.white, bridge - 5.4, 33.5, 0, 0.45, 0.5, 5.4);
  asset.addJoint('radarSpin', { label: 'Putaran radar', obj: scanner, axis: 'y', max: 360 });
}
