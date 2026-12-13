// Armada Kapal Aktif (K Bulk Carrier / N Tongkang), Kapal Layanan Service Berth (PB, 2× HT, A, FC),
// & Kapal Parkir/Tunggu di Sisi Luar Dermaga Beton Barat (Lay-by Berth, Kiri layar +X).
// R-COORD-01: +Z = Laut (Atas layar), +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import bulkCarrier from '../assets/kapal/bulk-carrier/index.js';
import barge from '../assets/kapal/barge/index.js';
import pilotBoat from '../assets/kapal/pilot-boat/index.js';
import harborTug from '../assets/kapal/harbor-tug/index.js';
import tugboat from '../assets/kapal/tugboat/index.js';
import floatingCrane from '../assets/kapal/floating-crane/index.js';
import { Z_FENDER, EQUIP_POSES } from './layout.js';

const SHIP_HALF_BEAM = {
  Panamax: 16.13,
  Supramax: 16.13,
  Handysize: 14.20,
  Barge: 12.19,
};

export function buildArmadaKapal(assets, { shipClass = 'Panamax', cargoType = 'Gandum', showLaybyShip = true } = {}) {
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
    mainShip.root.position.set(-25, 0, Z_FENDER + SHIP_HALF_BEAM.Barge);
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

  // 2. Tongkang Transshipment opsional di sisi laut kapal (tampil saat mode P5 Transshipment)
  const transBarge = barge.create({
    ...(barge.presets['Tongkang 300 ft (Penuh · Terbuka)'] || {}),
    grainType: cargoType,
    showSea: false,
  });
  transBarge.root.position.set(-20, 0, 82);
  transBarge.root.visible = false;
  group.add(transBarge.root);
  assets.N_transship = transBarge;
  vessels.push(transBarge);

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

  // 4. Floating Crane (FC) — parkir di kolam timur (bebas SHIP_main & kapal layanan), boom mengarah +Z laut
  const fc = floatingCrane.create({ ...(floatingCrane.presets['Liebherr CBG 300 (30 t · 36 m)'] || {}), showSea: false });
  fc.root.position.set(EQUIP_POSES.FC.park.x, 0, EQUIP_POSES.FC.park.z);
  fc.root.rotation.y = EQUIP_POSES.FC.park.rotY;
  group.add(fc.root);
  assets.FC_1 = fc;
  vessels.push(fc);

  // 5. Kapal Muat Ekspor (SHIP_load) di Peron Timur / Sisi Dalam Dermaga Beton Barat (X = +210, fender +208,65; dilayani Shiploader L)
  const loadShip = bulkCarrier.create({
    ...(bulkCarrier.presets['Kamsarmax 82k DWT (Panamax · Penuh)'] || {}),
    grainType: cargoType,
    showSea: false,
  });
  loadShip.root.position.set(210 - Z_FENDER - SHIP_HALF_BEAM.Panamax, 0, 160);
  loadShip.root.rotation.y = -Math.PI / 2; // sisi kiri/kanan menempel fender Peron Timur (+208,65), bebas Tambatan Utama (+61 m)
  loadShip.set?.('hatchOpen', 1);
  loadShip.root.visible = false;
  group.add(loadShip.root);
  assets.SHIP_load = loadShip;
  vessels.push(loadShip);

  // 5b. Kapal Bongkar Curah (SHIP_unload) di Sisi Luar / Barat Dermaga Beton Barat (X = +265, fender +266,35; dilayani Ship Unloader U)
  const unloadShip = bulkCarrier.create({
    ...(bulkCarrier.presets['Kamsarmax 82k DWT (Panamax · Penuh)'] || {}),
    grainType: cargoType,
    showSea: false,
  });
  unloadShip.root.position.set(265 + Z_FENDER + SHIP_HALF_BEAM.Panamax, 0, 160);
  unloadShip.root.rotation.y = Math.PI / 2; // lambung menempel fender Sisi Luar Barat (+266,35), tepat di bawah jangkauan boom U!
  unloadShip.set?.('hatchOpen', 1);
  unloadShip.root.visible = false;
  group.add(unloadShip.root);
  assets.SHIP_unload = unloadShip;
  vessels.push(unloadShip);

  // 6. Kapal Tunggu (Anchorage / Lay-by) berlabuh di perairan jangkar luar di depan alur masuk pemecah ombak
  let laybyShip = null;
  if (showLaybyShip) {
    laybyShip = bulkCarrier.create({
      ...(bulkCarrier.presets['Handysize 38k DWT (4 Crane Kait/Hook)'] || {}),
      grainType: cargoType,
      showSea: false,
    });
    laybyShip.root.position.set(165, 0, 465);
    laybyShip.root.rotation.y = -0.35; // berlabuh di jangkar luar bebas dermaga muat Barat
    laybyShip.set?.('hatchOpen', 0);
    group.add(laybyShip.root);
    assets.SHIP_layby = laybyShip;
    vessels.push(laybyShip);
  }

  function applyFleetPreset(preset) {
    const isTrans = Boolean(preset?.transshipment);
    const isRain = Boolean(preset?.rain);
    const showMain = preset?.mainShipVisible !== false;
    const showLoad = Boolean(preset?.loadShip);
    const showUnload = Boolean(preset?.unloadShip);

    mainShip.root.visible = showMain;
    if (shipClass === 'Barge') {
      mainShip.set?.('tarpCover', isRain ? 1 : 0);
    } else {
      mainShip.set?.('hatchOpen', isRain ? 0 : 1);
    }

    loadShip.root.visible = showLoad;
    loadShip.set?.('hatchOpen', isRain ? 0 : 1);

    unloadShip.root.visible = showUnload;
    unloadShip.set?.('hatchOpen', isRain ? 0 : 1);

    transBarge.root.visible = isTrans;
    if (isTrans) {
      fc.root.position.set(EQUIP_POSES.FC.work.x, 0, EQUIP_POSES.FC.work.z);
      fc.root.rotation.y = EQUIP_POSES.FC.work.rotY;
      fc.set?.('spudDrop', 1);
    } else {
      fc.root.position.set(EQUIP_POSES.FC.park.x, 0, EQUIP_POSES.FC.park.z);
      fc.root.rotation.y = EQUIP_POSES.FC.park.rotY;
      fc.set?.('spudDrop', 0);
    }
  }

  return {
    group,
    mainShip,
    loadShip,
    unloadShip,
    transBarge,
    laybyShip,
    service: { pb, ht1, ht2, tugA, fc },
    applyFleetPreset,
    setTide(tideM) {
      for (const v of vessels) v.set?.('tide', tideM);
    },
    update(t, dt) {
      for (const v of vessels) v.update?.(t, dt);
    },
  };
}
