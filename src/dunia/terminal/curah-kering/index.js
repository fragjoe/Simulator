// Blok Terminal Curah Kering Biji-Bijian (Lapis 2 — src/dunia/terminal/curah-kering/).
// Merakit 16 aset inti + 3 aset properti/transfer (@properti) menjadi satu blok terminal
// modular yang dapat ditempelkan ke composePort() bersama terminal lain.
import * as THREE from 'three';
import quayAsset from '../../../assets/infrastruktur/quay/index.js';
import breakwaterAsset from '../../../assets/infrastruktur/breakwater/index.js';
import weighbridgeAsset from '../../../assets/infrastruktur/weighbridge/index.js';
import bulkCarrierAsset from '../../../assets/kapal/bulk-carrier/index.js';
import bargeAsset from '../../../assets/kapal/barge/index.js';
import tugboatAsset from '../../../assets/kapal/tugboat/index.js';
import grabCraneAsset from '../../../assets/alat/grab-crane/index.js';
import ecoHopperAsset from '../../../assets/alat/eco-hopper/index.js';
import shipUnloaderAsset from '../../../assets/alat/ship-unloader/index.js';
import shiploaderAsset from '../../../assets/alat/shiploader/index.js';
import enclosedConveyorAsset from '../../../assets/angkut/enclosed-conveyor/index.js';
import bucketElevatorAsset from '../../../assets/angkut/bucket-elevator/index.js';
import grainSiloAsset from '../../../assets/simpan/grain-silo/index.js';
import bulkTruckAsset from '../../../assets/kendaraan/bulk-truck/index.js';

import { makeHullCutoutRect } from '../../inti/sea-world.js';
import {
  SHIP_SPECS,
  getTerminalPorts,
  evalBulkGroundY,
  buildTerminalPlacements,
} from './layout.js';
import { buildTerminalGround } from './ground.js';
import { buildQuayRails } from './rails.js';
import { buildTerminalTransferAndProps } from './transfer.js';

const DUPLICATE_CONTEXT_NAMES = new Set([
  'seaWater',
  'seaBed',
  'landContext',
  'asphaltContext',
]);

// Hapus mesh laut & daratan konteks lokal pada D (quay) dan P (breakwater)
// agar menyatu dengan 1 laut & daratan bersama milik pelabuhan (audit #6 poin 2).
function stripLocalContext(asset) {
  const toRemove = [];
  asset.root.traverse((obj) => {
    if (DUPLICATE_CONTEXT_NAMES.has(obj.name)) toRemove.push(obj);
  });
  for (const obj of toRemove) {
    if (obj.parent) obj.parent.remove(obj);
    if (obj.geometry) obj.geometry.dispose();
  }
  // Hentikan updater ombak lokal pada D/P karena laut dikelola sea-world.js
  if (Array.isArray(asset._updaters)) asset._updaters.length = 0;
}

function mountAsset(group, assets, descriptor, spec) {
  if (!spec) return null;
  const a = descriptor.create(spec.params || {});
  a.root.position.set(spec.x || 0, spec.y || 0, spec.z || 0);
  a.root.rotation.y = spec.rotY || 0;
  a.root.name = spec.key;
  group.add(a.root);
  assets[spec.key] = a;
  return a;
}

/**
 * Bangun blok Terminal Curah Kering Biji-Bijian.
 * @param {object} [opts]
 * @param {'penuh'|'fokusDermaga'} [opts.worldPreset='penuh']
 * @param {'Panamax'|'Supramax'|'Handysize'|'Barge'} [opts.shipClass='Panamax']
 * @param {'Gandum'|'Jagung'} [opts.cargoType='Gandum']
 * @param {boolean} [opts.cutawaySilo2=true] belah penampang Silo 2 untuk edukasi (default aktif)
 */
export function createBulkGrainTerminal({
  worldPreset = 'penuh',
  shipClass = 'Panamax',
  cargoType = 'Gandum',
  cutawaySilo2 = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'terminalCurahKering';

  const assets = {};
  const cutouts = [];
  const placements = buildTerminalPlacements({
    worldPreset,
    shipClass,
    cargoType,
    cutawaySilo2,
  });

  // 1. Infrastruktur dermaga (D), pemecah ombak (P), & jembatan timbang (W)
  for (const qSpec of placements.quays) {
    const q = mountAsset(root, assets, quayAsset, qSpec);
    if (q) stripLocalContext(q);
  }
  if (placements.breakwater) {
    const bw = mountAsset(root, assets, breakwaterAsset, placements.breakwater);
    if (bw) stripLocalContext(bw);
  }
  mountAsset(root, assets, weighbridgeAsset, placements.weighbridge);

  // 2. Kapal & aset perairan (K, N, A) + daftarkan lubang multi-cutout lambung (R-WATER-01)
  const vesselKeys = [];
  if (placements.bulkCarrier) {
    mountAsset(root, assets, bulkCarrierAsset, placements.bulkCarrier);
    vesselKeys.push(placements.bulkCarrier.key);
    const sp = SHIP_SPECS[shipClass] || SHIP_SPECS.Panamax;
    cutouts.push(makeHullCutoutRect({
      cx: placements.bulkCarrier.x,
      cz: placements.bulkCarrier.z,
      length: sp.loa,
      width: sp.beam,
      rotY: placements.bulkCarrier.rotY,
      inset: 1.0,
    }));
  }
  if (placements.barge) {
    mountAsset(root, assets, bargeAsset, placements.barge);
    vesselKeys.push(placements.barge.key);
    const sp = SHIP_SPECS.Barge;
    cutouts.push(makeHullCutoutRect({
      cx: placements.barge.x,
      cz: placements.barge.z,
      length: sp.loa,
      width: sp.beam,
      rotY: placements.barge.rotY,
      inset: 0.7,
    }));
  }
  if (placements.tugboat) {
    mountAsset(root, assets, tugboatAsset, placements.tugboat);
    vesselKeys.push(placements.tugboat.key);
    const sp = SHIP_SPECS.Tugboat;
    cutouts.push(makeHullCutoutRect({
      cx: placements.tugboat.x,
      cz: placements.tugboat.z,
      length: sp.loa,
      width: sp.beam,
      rotY: placements.tugboat.rotY,
      inset: 0.5,
    }));
  }

  // 3. Alat bongkar-muat Zona 2 (G, H, U, L)
  mountAsset(root, assets, grabCraneAsset, placements.grabCrane);
  mountAsset(root, assets, ecoHopperAsset, placements.ecoHopper);
  mountAsset(root, assets, shipUnloaderAsset, placements.shipUnloader);
  mountAsset(root, assets, shiploaderAsset, placements.shiploader);

  // 4. Rantai angkut (V), angkat vertikal (E), penyimpanan (S), & truk curah (T)
  for (const vSpec of placements.conveyors) mountAsset(root, assets, enclosedConveyorAsset, vSpec);
  for (const eSpec of placements.elevators) mountAsset(root, assets, bucketElevatorAsset, eSpec);
  for (const sSpec of placements.silos) mountAsset(root, assets, grainSiloAsset, sSpec);
  for (const tSpec of placements.trucks) mountAsset(root, assets, bulkTruckAsset, tSpec);

  // 5. Lingkungan daratan Zona 2–4 (pelat beton, jalan aspal, marka, pagar)
  const ground = buildTerminalGround({ worldPreset });
  root.add(ground.group);

  // 6. Sistem rel tengah 12 m + bumper ujung rel (R)
  const rails = buildQuayRails();
  root.add(rails.group);
  Object.assign(assets, rails.assets);

  // 7. Menara transfer (X), lampu sorot (M), pipa spout & catwalk, serta tali tambat/tunda dinamis
  const transfer = buildTerminalTransferAndProps({ placements, assets });
  root.add(transfer.group);
  Object.assign(assets, transfer.assets);

  // Perbarui matriks dunia awal lalu gambar tali tambat & tunda pertama kali
  root.updateMatrixWorld(true);
  transfer.updateRopes(true);

  const ports = getTerminalPorts(worldPreset);

  function setTide(tideY) {
    for (const k of vesselKeys) {
      if (assets[k]) assets[k].root.position.y = tideY;
    }
    transfer.updateRopes();
  }

  function set(assetKey, jointName, value) {
    const a = assets[assetKey];
    if (!a || typeof a.set !== 'function') return;
    a.set(jointName, value);
    // Bila sarat kapal/tongkang berubah, perbarui kurva tali tambat/tunda
    if (vesselKeys.includes(assetKey) && (jointName === 'cargoLevel' || jointName.startsWith('cargoHold'))) {
      transfer.updateRopes();
    }
  }

  function setWeather(state = 0) {
    const rainIntensity = typeof state === 'number' ? state : (state?.rainIntensity ?? 0);
    transfer.setWeather(rainIntensity);
  }

  function update(tSec = 0, dtFixed = 1 / 30) {
    for (const a of Object.values(assets)) {
      if (a && typeof a.update === 'function') a.update(tSec, dtFixed);
    }
    transfer.updateRopes();
  }

  function dispose() {
    for (const a of Object.values(assets)) {
      if (a && typeof a.dispose === 'function') a.dispose();
    }
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    for (const mat of ground.wetMaterials) mat.dispose();
  }

  return {
    id: 'curahKering',
    label: 'Terminal Curah Kering Biji-Bijian',
    root,
    assets,
    ports,
    cutouts,
    wetMaterials: ground.wetMaterials,
    options: { worldPreset, shipClass, cargoType, cutawaySilo2 },
    getGroundY: evalBulkGroundY,
    setTide,
    set,
    setWeather,
    update,
    dispose,
  };
}
