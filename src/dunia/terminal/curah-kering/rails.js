// Sistem rel 3-jalur dermaga: menambahkan rel tengah 12 m (midRail di z = -14,50 m)
// untuk menopang roda darat Shiploader L, serta memasang aset Bumper Ujung Rel (rail-buffer).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, at, nm, shadowAll, mergeStaticByMaterial, BEVEL_PRESET } from '../../../core/helpers.js';
import railBufferAsset from '../../../assets/properti/rail-buffer/index.js';
import { DATUM } from './layout.js';

/**
 * Bangun rel tengah 12 m (z = -14,50 m, puncak rel y = +3,60 m) + bumper ujung rel (R).
 * Mengembalikan { group, assets } agar bumper ikut terdaftar di peta aset dunia.
 */
export function buildQuayRails() {
  const group = new THREE.Group();
  group.name = 'bulkQuayMidRails';
  const assets = {};

  const railGroup = new THREE.Group();
  railGroup.name = 'midRailSteelTrack';

  // Rel tengah 12 m sepanjang dermaga muat (x = -125 .. +10 m, panjang 135 m)
  const xStart = -125.0;
  const xEnd = 10.0;
  const len = xEnd - xStart;
  const cx = (xStart + xEnd) / 2;
  const zMid = DATUM.MID_RAIL_Z; // -14.50 m
  const yApron = DATUM.APRON_Y;  // +3.50 m

  // Pelat dasar tertanam (sole plate) + batang rel baja (puncak tepat di y = 3,60 m)
  railGroup.add(
    nm('midRailSolePlate', at(rbox(len, 0.022, 0.34, M.darkSteel, BEVEL_PRESET.plate), cx, yApron + 0.011, zMid))
  );
  railGroup.add(
    nm('midRailWeb', at(rbox(len, 0.048, 0.06, M.darkSteel, BEVEL_PRESET.plate), cx, yApron + 0.046, zMid))
  );
  railGroup.add(
    nm('midRailHead', at(rbox(len, 0.032, 0.11, M.steel, BEVEL_PRESET.steel), cx, yApron + 0.084, zMid))
  );

  // Klip baut pengikat rel tiap 3 m (R-MATE-01)
  for (let x = xStart + 1.5; x <= xEnd - 1.5; x += 3.0) {
    for (const sz of [-0.11, 0.11]) {
      railGroup.add(
        nm('midRailClip', at(rbox(0.14, 0.028, 0.07, M.castIron, BEVEL_PRESET.plate), x, yApron + 0.028, zMid + sz))
      );
    }
  }

  mergeStaticByMaterial(railGroup);
  shadowAll(railGroup);
  group.add(railGroup);

  // Pasang Bumper Ujung Rel (R) dari @properti di ujung rel tengah (Shiploader) & rel darat/laut utama
  const bufferSpecs = [
    // Ujung barat & timur midRail (12 m, Shiploader L)
    { key: 'R_mid_west',  x: xStart + 0.8, y: DATUM.RAIL_TOP_Y, z: zMid, rotY: 0,       bufferClass: 'Shiploader (Sedang)' },
    { key: 'R_mid_east',  x: xEnd - 0.8,   y: DATUM.RAIL_TOP_Y, z: zMid, rotY: Math.PI, bufferClass: 'Shiploader (Sedang)' },
    // Ujung barat & timur seaRail (-2,50 m) & landRail (-32,98 m) di dermaga utama (-150..+150 m)
    { key: 'R_sea_west',  x: -148.5, y: DATUM.RAIL_TOP_Y, z: DATUM.SEA_RAIL_Z,  rotY: 0,       bufferClass: 'Crane Dermaga (Berat)' },
    { key: 'R_sea_east',  x: 148.5,  y: DATUM.RAIL_TOP_Y, z: DATUM.SEA_RAIL_Z,  rotY: Math.PI, bufferClass: 'Crane Dermaga (Berat)' },
    { key: 'R_land_west', x: -148.5, y: DATUM.RAIL_TOP_Y, z: DATUM.LAND_RAIL_Z, rotY: 0,       bufferClass: 'Crane Dermaga (Berat)' },
    { key: 'R_land_east', x: 148.5,  y: DATUM.RAIL_TOP_Y, z: DATUM.LAND_RAIL_Z, rotY: Math.PI, bufferClass: 'Crane Dermaga (Berat)' },
  ];

  for (const spec of bufferSpecs) {
    const a = railBufferAsset.create({
      bufferClass: spec.bufferClass,
      color: 'Kuning Keselamatan',
    });
    a.root.position.set(spec.x, spec.y, spec.z);
    a.root.rotation.y = spec.rotY;
    a.root.name = spec.key;
    group.add(a.root);
    assets[spec.key] = a;
  }

  return { group, assets };
}
