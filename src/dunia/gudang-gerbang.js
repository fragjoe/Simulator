// Lapis 2B & Lapis 3 — Gudang Datar (S), Wheel Loader (WL), 2× Bagging Unit (BU), 2× Forklift (FL),
// Gatehouse (GH), Grain Probe (GP), 2× Jembatan Timbang (W_in & W_out), Gedung Kontrol (CB), 10× High-Mast (M),
// serta armada kendaraan awal (6× Truk Curah T & 2× Truk Flatbed FT).
// R-COORD-01: +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import grainSilo from '../assets/simpan/grain-silo/index.js';
import wheelLoader from '../assets/kendaraan/wheel-loader/index.js';
import baggingUnit from '../assets/alat/bagging-unit/index.js';
import forklift from '../assets/kendaraan/forklift/index.js';
import gatehouse from '../assets/properti/gatehouse/index.js';
import grainProbe from '../assets/alat/grain-probe/index.js';
import weighbridge from '../assets/infrastruktur/weighbridge/index.js';
import controlBuilding from '../assets/infrastruktur/control-building/index.js';
import highMastLight from '../assets/properti/high-mast-light/index.js';
import bulkTruck from '../assets/kendaraan/bulk-truck/index.js';
import flatbedTruck from '../assets/kendaraan/flatbed-truck/index.js';
import { Y_DECK, STRUCTURES } from './layout.js';
import { createInstancedFromAsset } from './optimasi.js';

export function buildGudangGerbang(assets, { cargoType = 'Gandum' } = {}) {
  const group = new THREE.Group();
  group.name = 'dunia:gudangGerbang';

  // 1. Gudang Curah Datar (Flat Warehouse) + Wheel Loader (WL)
  const whPreset = grainSilo.presets['Gudang Curah Datar Tertutup 24×16 m (Jagung)'] || {};
  const wh = grainSilo.create({ ...whPreset, cargoType });
  wh.root.position.set(STRUCTURES.flatWarehouse.x, Y_DECK, STRUCTURES.flatWarehouse.z);
  wh.root.rotation.y = STRUCTURES.flatWarehouse.rotY;
  group.add(wh.root);
  assets.S_warehouse = wh;

  const wl = wheelLoader.create({
    ...(wheelLoader.presets['Curah Biji 5,0 m³ (Standar)'] || {}),
    cargoType,
  });
  wl.root.position.set(STRUCTURES.wheelLoader.x, Y_DECK, STRUCTURES.wheelLoader.z);
  wl.root.rotation.y = STRUCTURES.wheelLoader.rotY;
  group.add(wl.root);
  assets.WL_1 = wl;

  // 2. 2× Bagging Unit (BU1 50 kg & BU2 Big Bag 1 t) + 2× Forklift (FL1, FL2)
  const bu50 = baggingUnit.presets['Compac M140 (50 kg · 140 TPH)'] || {};
  const bu1t = baggingUnit.presets['Compac XL 120 (Big Bag 1 t · 120 TPH)'] || {};
  for (const buSpec of STRUCTURES.baggingUnits) {
    const bu = baggingUnit.create(buSpec.bigBag ? bu1t : bu50);
    bu.root.position.set(buSpec.x, Y_DECK, buSpec.z);
    bu.root.rotation.y = buSpec.rotY;
    group.add(bu.root);
    assets[buSpec.id] = bu;
  }

  const flPreset = forklift.presets['5 Ton Pelabuhan'] || {};
  for (const flSpec of STRUCTURES.forklifts) {
    const fl = forklift.create(flPreset);
    fl.root.position.set(flSpec.x, Y_DECK, flSpec.z);
    fl.root.rotation.y = flSpec.rotY;
    group.add(fl.root);
    assets[flSpec.id] = fl;
  }

  // 3. Lapis 3 — Gatehouse (GH), Grain Probe (GP), W_in, W_out, Control Building (CB)
  const gh = gatehouse.create({ ...(gatehouse.presets['gerbangSaja'] || {}) });
  gh.root.position.set(STRUCTURES.gatehouse.x, Y_DECK, STRUCTURES.gatehouse.z);
  gh.root.rotation.y = STRUCTURES.gatehouse.rotY;
  group.add(gh.root);
  assets.GH_main = gh;

  const gp = grainProbe.create({ ...(grainProbe.presets['standar'] || {}) });
  gp.root.position.set(STRUCTURES.grainProbe.x, Y_DECK, STRUCTURES.grainProbe.z);
  gp.root.rotation.y = STRUCTURES.grainProbe.rotY;
  group.add(gp.root);
  assets.GP_main = gp;

  const wbBase = { ...(weighbridge.presets['Dek Beton 18 m (Default · Truk Hopper)'] || {}), sampleTruck: 'none' };
  const wIn = weighbridge.create(wbBase);
  wIn.root.position.set(STRUCTURES.weighbridgeIn.x, Y_DECK, STRUCTURES.weighbridgeIn.z);
  wIn.root.rotation.y = STRUCTURES.weighbridgeIn.rotY;
  group.add(wIn.root);
  assets.W_in = wIn;

  const wOut = weighbridge.create(wbBase);
  wOut.root.position.set(STRUCTURES.weighbridgeOut.x, Y_DECK, STRUCTURES.weighbridgeOut.z);
  wOut.root.rotation.y = STRUCTURES.weighbridgeOut.rotY;
  group.add(wOut.root);
  assets.W_out = wOut;

  const cb = controlBuilding.create({ ...(controlBuilding.presets['Standar Dermaga (Biru)'] || {}) });
  cb.root.position.set(STRUCTURES.controlBldg.x, Y_DECK, STRUCTURES.controlBldg.z);
  cb.root.rotation.y = STRUCTURES.controlBldg.rotY;
  group.add(cb.root);
  assets.CB_main = cb;

  // 4. High-Mast Light (M) — opsional (kosong saat user menghapus lampu tiang sementara)
  if (STRUCTURES.highMastLights.length > 0) {
    const hmProto = highMastLight.create(highMastLight.presets['Dermaga 25m (8 LED 360°)'] || {});
    const hmTransforms = STRUCTURES.highMastLights.map((p) => ({ x: p.x, y: Y_DECK, z: p.z, rotY: 0 }));
    const hmBatch = createInstancedFromAsset(hmProto, hmTransforms, 'inst:highMasts', { castShadow: false });
    group.add(hmBatch.group);
    assets.M_masts = { root: hmBatch.group, instanceCount: hmTransforms.length, dispose: () => hmBatch.dispose() };
  }

  // 5. Armada Kendaraan Darat (6× Truk Curah T + 2× Truk Flatbed FT) pada posisi rapi Tahap 2
  const tipperPreset = bulkTruck.presets['Bak Curah Berterpal 6×4 (Hino/Volvo · Gandum)'] || {};
  const hopperTruckPreset = bulkTruck.presets['Hopper Biji Tertutup 40 ft (Putih · Gandum)'] || {};
  const bulkTruckPositions = [
    // 3 truk antre di Staging Yard (Z = -156,5, bebas jalan masuk Z = -166)
    { id: 'T_1', x: -43, z: -156.5, rotY: Math.PI, type: 'tipper' },
    { id: 'T_2', x: -54, z: -156.5, rotY: Math.PI, type: 'tipper' },
    { id: 'T_3', x: -65, z: -156.5, rotY: Math.PI, type: 'tipper' },
    // 1 truk di W_in (segaris Z = -134,00, menghadap Kiri +X)
    { id: 'T_4', x: -72.00, z: -134.00, rotY: 0, yOff: 0.42, type: 'hopper' },
    // 4 truk PENDEK Tipper 6×4 (~9,3 m) parkir ATRET di kolong SH1..SH4, menghadap Timur -X ke jalan pinggir X=+124!
    { id: 'T_5', x: 141.50, z: -94.00, rotY: Math.PI, type: 'tipper' },
    { id: 'T_7', x: 141.50, z: -84.50, rotY: Math.PI, type: 'tipper' },
    { id: 'T_8', x: 141.50, z: -75.00, rotY: Math.PI, type: 'tipper' },
    { id: 'T_9', x: 141.50, z: -65.50, rotY: Math.PI, type: 'tipper' },
    // 1 truk di W_out (segaris Z = -152,00, menghadap Kanan -X)
    { id: 'T_6', x:  38.00, z: -152.00, rotY: Math.PI, yOff: 0.42, type: 'tipper' },
  ];
  const bulkTrucks = [];
  for (const tp of bulkTruckPositions) {
    const tr = bulkTruck.create({
      ...(tp.type === 'hopper' ? hopperTruckPreset : tipperPreset),
      cargoType,
    });
    tr.root.position.set(tp.x, Y_DECK + (tp.yOff || 0), tp.z);
    tr.root.rotation.y = tp.rotY;
    group.add(tr.root);
    assets[tp.id] = tr;
    bulkTrucks.push(tr);
  }

  // 2× Truk Flatbed (FT) di pelataran muat BU & Staging Yard
  const ftPreset = flatbedTruck.presets['Rigid 6×4 9,5 m'] || {};
  const ft1 = flatbedTruck.create(ftPreset);
  ft1.root.position.set(-123.63, Y_DECK, -94.97);
  ft1.root.rotation.y = Math.PI / 2;
  group.add(ft1.root);
  assets.FT_1 = ft1;

  const ft2 = flatbedTruck.create(ftPreset);
  ft2.root.position.set(-87, Y_DECK, -156.5);
  ft2.root.rotation.y = Math.PI;
  group.add(ft2.root);
  assets.FT_2 = ft2;

  return {
    group,
    vehicles: { bulkTrucks, flatbeds: [ft1, ft2], wheelLoader: wl, forklifts: [assets.FL1, assets.FL2] },
    facilities: { gh, gp, wIn, wOut, cb, wh },
    update(t, dt) {
      cb.update?.(t, dt);
      gp.update?.(t, dt);
      gh.update?.(t, dt);
    },
  };
}
