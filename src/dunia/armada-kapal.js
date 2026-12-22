// Armada Kapal Aktif (K Bulk Carrier / N Tongkang) & Kapal Layanan Service Berth (PB, 2× HT, A).
// Dermaga kosong secara default (👤 §160): SHIP_main & SHIP_load tersembunyi dan hanya muncul dari ujung alur lewat
//   pemicu skenario. Kapal Dermaga Barat (bongkar U), Floating Crane & tongkang transhipment dihapus (👤 dirumuskan ulang nanti).
// R-COORD-01: +Z = Laut (Atas layar), +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import bulkCarrier from '../assets/kapal/bulk-carrier/index.js';
import barge from '../assets/kapal/barge/index.js';
import pilotBoat from '../assets/kapal/pilot-boat/index.js';
import harborTug from '../assets/kapal/harbor-tug/index.js';
import tugboat from '../assets/kapal/tugboat/index.js';
import { Z_FENDER } from './layout.js';

const SHIP_HALF_BEAM = {
  Panamax: 16.13,
  Supramax: 16.13,
  Handysize: 14.20,
  Barge: 12.19,
};

export function buildArmadaKapal(assets, { shipClass = 'Panamax', cargoType = 'Gandum' } = {}) {
  const group = new THREE.Group();
  group.name = 'dunia:armadaKapal';

  const vessels = [];

  // 1. Kapal Aktif di Tambatan Utama (lambung kiri -Z menempel fender di Z = +1,35 m)
  let mainShip = null;
  if (shipClass === 'Barge') {
    mainShip = barge.create({
      ...(barge.presets['Tongkang 300 ft (Penuh · Terbuka)'] || {}),
      grainType: cargoType,
      showSea: false,
    });
    // x = 10: tepat di antara dua MHC (−32 & +52) → palka 3 & 1 dalam jangkauan. Di −25 capit G2 meleset 16,6 m & menggali
    //   dinding tongkang (📐 §198)
    mainShip.root.position.set(10, 0, Z_FENDER + SHIP_HALF_BEAM.Barge);
  } else {
    const presetName = shipClass === 'Supramax'
      ? 'Ultramax 63k DWT (Supramax · 4 Crane Grab)'
      : shipClass === 'Handysize'
        ? 'Handysize 38k DWT (4 Crane Kait/Hook)'
        : 'Kamsarmax 82k DWT (Panamax · Penuh)';
    mainShip = bulkCarrier.create({
      ...(bulkCarrier.presets[presetName] || {}),
      grainType: cargoType,
      showSea: false,
    });
    mainShip.root.position.set(0, 0, Z_FENDER + (SHIP_HALF_BEAM[shipClass] || 16.13));
  }
  group.add(mainShip.root);
  assets.SHIP_main = mainShip;
  vessels.push(mainShip);

  // 3. Kapal Layanan dipindah ke segmen ujung Timur & sudut Barat Tambatan Utama (bebas SHIP_main, SHIP_load, & Sisi Luar U!)
  const pb = pilotBoat.create({ ...(pilotBoat.presets['Standar 15 m (Oranye)'] || {}), showSea: false });
  pb.root.position.set(-129, 0, Z_FENDER + 2.4);
  pb.root.rotation.y = Math.PI;
  group.add(pb.root);
  assets.PB_1 = pb;
  vessels.push(pb);

  const ht1 = harborTug.create({ ...(harborTug.presets['ASD 2810 Pelabuhan (Merah)'] || {}), showSea: false });
  ht1.root.position.set(-158, 0, Z_FENDER + 5.85);
  ht1.root.rotation.y = Math.PI;
  group.add(ht1.root);
  assets.HT_1 = ht1;
  vessels.push(ht1);

  const ht2 = harborTug.create({ ...(harborTug.presets['ASD 2810 Pelabuhan (Merah)'] || {}), showSea: false });
  ht2.root.position.set(-194, 0, Z_FENDER + 5.85);
  ht2.root.rotation.y = Math.PI;
  group.add(ht2.root);
  assets.HT_2 = ht2;
  vessels.push(ht2);

  const tugA = tugboat.create({ ...(tugboat.presets['Tug 2.000 HP (Biru-Putih)'] || {}), showSea: false });
  tugA.root.position.set(140, 0, Z_FENDER + 4.41);
  tugA.root.rotation.y = 0;
  group.add(tugA.root);
  assets.A_tug = tugA;
  vessels.push(tugA);

  // 5. Kapal Muat Ekspor (SHIP_load) di Peron Timur / Sisi Dalam Dermaga Beton Barat (X = +210, fender +208,65; dilayani Shiploader L)
  const loadShip = bulkCarrier.create({
    ...(bulkCarrier.presets['Kamsarmax 82k DWT (Panamax · Penuh)'] || {}),
    grainType: cargoType,
    showSea: false,
  });
  loadShip.root.position.set(210 - Z_FENDER - SHIP_HALF_BEAM.Panamax, 0, 160);
  loadShip.root.rotation.y = -Math.PI / 2; // sisi kiri/kanan menempel fender Peron Timur (+208,65), bebas Tambatan Utama (+61 m)
  loadShip.root.visible = false;
  group.add(loadShip.root);
  assets.SHIP_load = loadShip;
  vessels.push(loadShip);

  // 6. (Kapal Tunggu/Jangkar "Kapal Parkir Barat" dihapus atas permintaan user: jarang terlihat & memberatkan render) 👤

  mainShip.root.visible = false;
  if (shipClass === 'Barge') mainShip.set?.('tarpCover', 1); else mainShip.set?.('hatchOpen', 0);
  loadShip.set?.('hatchOpen', 0);

  // Keadaan dasar: kedua kapal skenario disembunyikan (dipanggil juga setelah skenario selesai & kapal sudah keluar alur)
  function applyFleetPreset() {
    mainShip.root.visible = false;
    loadShip.root.visible = false;
  }

  return {
    group,
    mainShip,
    loadShip,
    service: { pb, ht1, ht2, tugA },
    applyFleetPreset,
    setTide(tideM) {
      for (const v of vessels) v.set?.('tide', tideM);
    },
    update(t, dt) {
      for (const v of vessels) v.update?.(t, dt);
    },
  };
}
