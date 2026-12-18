// Lapis 2B & Lapis 3 — Zona Timur (Gudang Curah Datar Besar S + WL + WH Hub Logistik + 2× BU + FL),
// Zona Tengah Multipurpose (WH Transit Shed 64×30 m + Open Material Yard 20× MS + 6× Kontainer C + FL 7t + FT 40 ft),
// Gatehouse 6 Lajur (GH), Grain Probe (GP), 2× Jembatan Timbang (W_in & W_out), Gedung Kontrol (CB), & Armada Truk.
// R-COORD-01: +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import grainSilo from '../assets/simpan/grain-silo/index.js';
import logisticsWarehouse from '../assets/simpan/logistics-warehouse/index.js';
import materialStack from '../assets/muatan/material-stack/index.js';
import container from '../assets/muatan/container/index.js';
import wheelLoader from '../assets/kendaraan/wheel-loader/index.js';
import baggingUnit from '../assets/alat/bagging-unit/index.js';
import forklift from '../assets/kendaraan/forklift/index.js';
import gatehouse from '../assets/properti/gatehouse/index.js';
import weighbridge from '../assets/infrastruktur/weighbridge/index.js';
import controlBuilding from '../assets/infrastruktur/control-building/index.js';
import portOffice from '../assets/infrastruktur/port-office/index.js';
import highMastLight from '../assets/properti/high-mast-light/index.js';
import bulkTruck from '../assets/kendaraan/bulk-truck/index.js';
import flatbedTruck from '../assets/kendaraan/flatbed-truck/index.js';
import { Y_DECK, STRUCTURES } from './layout.js';
import { createInstancedFromAsset } from './optimasi.js';

export function buildGudangGerbang(assets, { cargoType = 'Gandum' } = {}) {
  const group = new THREE.Group();
  group.name = 'dunia:gudangGerbang';

  // 1. Zona Gudang Timur: Gudang Curah Datar Besar (30×18 m) + Wheel Loader High-Lift + WH Hub Logistik (3 Dock)
  const wh = grainSilo.create({
    siloType: 'warehouse',
    sizeClass: 'Besar',
    cargoType,
    showCargo: true,
    cutaway: false,
  });
  wh.root.position.set(STRUCTURES.flatWarehouse.x, Y_DECK, STRUCTURES.flatWarehouse.z);
  wh.root.rotation.y = STRUCTURES.flatWarehouse.rotY;
  group.add(wh.root);
  assets.S_warehouse = wh;

  const whHub = logisticsWarehouse.create({
    ...(logisticsWarehouse.presets['Hub Logistik (3 Loading Dock)'] || {}),
    accentColor: 'Biru Maritim',
  });
  whHub.root.position.set(STRUCTURES.hubWarehouse.x, Y_DECK, STRUCTURES.hubWarehouse.z);
  whHub.root.rotation.y = STRUCTURES.hubWarehouse.rotY;
  whHub.set?.('doorOpen', 0.65);
  whHub.set?.('dockSignal', 1);
  group.add(whHub.root);
  assets.WH_hub = whHub;

  const wl = wheelLoader.create({
    ...(wheelLoader.presets['High-Lift Muat Truk (Pin 4,65 m)'] || {}),
    cargoType,
  });
  wl.root.position.set(STRUCTURES.wheelLoader.x, Y_DECK, STRUCTURES.wheelLoader.z);
  wl.root.rotation.y = STRUCTURES.wheelLoader.rotY;
  group.add(wl.root);
  assets.WL_1 = wl;

  // 1B. Zona Tengah Multipurpose: WH Transit Shed Sedang (64×30 m · 6 Pintu) + Lebar (100×40 m · 8 Pintu) + Open Material Yard Padat (MS) + Kontainer (C)
  const whTransit = logisticsWarehouse.create({
    ...(logisticsWarehouse.presets['Transit Shed Sedang (64×30 m · 6 Pintu)'] || {}),
    accentColor: 'Biru Maritim',
  });
  whTransit.root.position.set(STRUCTURES.transitWarehouse.x, Y_DECK, STRUCTURES.transitWarehouse.z);
  whTransit.root.rotation.y = STRUCTURES.transitWarehouse.rotY;
  whTransit.set?.('doorOpen', 0.72);
  group.add(whTransit.root);
  assets.WH_transit = whTransit;

  const whTransitWide = logisticsWarehouse.create({
    ...(logisticsWarehouse.presets['Transit Shed Lebar (100×40 m · 8 Pintu)'] || {}),
    accentColor: 'Biru Maritim',
  });
  whTransitWide.root.position.set(STRUCTURES.transitWarehouseWide.x, Y_DECK, STRUCTURES.transitWarehouseWide.z);
  whTransitWide.root.rotation.y = STRUCTURES.transitWarehouseWide.rotY;
  whTransitWide.set?.('doorOpen', 0.65);
  group.add(whTransitWide.root);
  assets.WH_transit_wide = whTransitWide;

  // Kelompokkan MS per (kind + zona) memakai InstancedMesh agar hemat memori GPU & draw call
  const msGroups = new Map();
  for (const msSpec of STRUCTURES.materialStacks) {
    const zone = msSpec.x < -60 ? 'east' : (msSpec.z < -112 ? 'south' : 'yard');
    const gKey = `MS_${zone}_${msSpec.kind}`;
    if (!msGroups.has(gKey)) msGroups.set(gKey, { spec: msSpec, tfs: [] });
    msGroups.get(gKey).tfs.push({ x: msSpec.x, y: Y_DECK, z: msSpec.z, rotY: msSpec.rotY ?? 0 });
  }
  for (const [gKey, { spec, tfs }] of msGroups.entries()) {
    const proto = materialStack.create({ kind: spec.kind, layers: spec.layers ?? 3, seed: spec.seed ?? 1 });
    if (tfs.length === 1) {
      proto.root.position.set(tfs[0].x, tfs[0].y, tfs[0].z);
      proto.root.rotation.y = tfs[0].rotY;
      group.add(proto.root);
      assets[spec.id] = proto;
    } else {
      const batch = createInstancedFromAsset(proto, tfs, `inst:${gKey}`, { castShadow: true });
      group.add(batch.group);
      assets[gKey] = { root: batch.group, instanceCount: tfs.length, dispose: () => batch.dispose() };
    }
  }

  // Kelompokkan Petikemas ISO per ukuran (40' & 20') memakai InstancedMesh (~6 mesh total menggantikan 1.188 mesh!)
  const cGroups = new Map();
  for (const cSpec of STRUCTURES.containers) {
    const gKey = cSpec.preset.includes("40'") ? 'C_40_block' : 'C_20_block';
    if (!cGroups.has(gKey)) cGroups.set(gKey, { spec: cSpec, tfs: [] });
    cGroups.get(gKey).tfs.push({ x: cSpec.x, y: Y_DECK + (cSpec.yOff || 0), z: cSpec.z, rotY: cSpec.rotY ?? 0 });
  }
  for (const [gKey, { spec, tfs }] of cGroups.entries()) {
    const cBase = container.presets[spec.preset] || {};
    const proto = container.create({ ...cBase, color: spec.color || cBase.color });
    const batch = createInstancedFromAsset(proto, tfs, `inst:${gKey}`, { castShadow: true });
    group.add(batch.group);
    assets[gKey] = { root: batch.group, instanceCount: tfs.length, dispose: () => batch.dispose() };
  }

  // 2. 2× Bagging Unit (BU1 50 kg & BU2 Big Bag 1 t) + 4× Forklift (FL1/FL2 Timur, FL3 7t Open Yard, FL4 Transit Shed)
  const bu50 = baggingUnit.presets['Compac M140 (50 kg · 140 TPH)'] || {};
  const bu1t = baggingUnit.presets['Compac XL 120 (Big Bag 1 t · 120 TPH)'] || {};
  for (const buSpec of STRUCTURES.baggingUnits) {
    const bu = baggingUnit.create(buSpec.bigBag ? bu1t : bu50);
    bu.root.position.set(buSpec.x, Y_DECK, buSpec.z);
    bu.root.rotation.y = buSpec.rotY;
    group.add(bu.root);
    assets[buSpec.id] = bu;
  }

  const forklifts = [];
  for (const flSpec of STRUCTURES.forklifts) {
    const flPreset = forklift.presets[flSpec.preset || '5 Ton Pelabuhan'] || {};
    const fl = forklift.create(flPreset);
    fl.root.position.set(flSpec.x, Y_DECK, flSpec.z);
    fl.root.rotation.y = flSpec.rotY;
    group.add(fl.root);
    assets[flSpec.id] = fl;
    forklifts.push(fl);
  }

  // 3. Lapis 3 — Gatehouse 6 Lajur (GH: 3 Masuk + 3 Keluar), 2× Jembatan Timbang Masuk (W_in & W_in_2), W_out, Control Building (CB)
  const gh = gatehouse.create({ ...(gatehouse.presets['gerbang6Lajur'] || {}) });
  gh.root.position.set(STRUCTURES.gatehouse.x, Y_DECK, STRUCTURES.gatehouse.z);
  gh.root.rotation.y = STRUCTURES.gatehouse.rotY;
  group.add(gh.root);
  assets.GH_main = gh;

  const wbBase = { ...(weighbridge.presets['Dek Beton 18 m (Default · Truk Hopper)'] || {}), sampleTruck: 'none' };
  const wIn = weighbridge.create(wbBase);
  wIn.root.position.set(STRUCTURES.weighbridgeIn.x, Y_DECK, STRUCTURES.weighbridgeIn.z);
  wIn.root.rotation.y = STRUCTURES.weighbridgeIn.rotY;
  group.add(wIn.root);
  assets.W_in = wIn;

  const wIn2 = weighbridge.create(wbBase);
  wIn2.root.position.set(STRUCTURES.weighbridgeIn2.x, Y_DECK, STRUCTURES.weighbridgeIn2.z);
  wIn2.root.rotation.y = STRUCTURES.weighbridgeIn2.rotY;
  group.add(wIn2.root);
  assets.W_in_2 = wIn2;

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

  const obControl = portOffice.create({
    officeType: 'controlCenter',
    floors: 8,
    width: 42,
    depth: 20,
    colorScheme: 'Korporat Biru',
    parkingMode: 'Depan & Samping',
    parkingCanopy: false,
  });
  obControl.root.position.set(STRUCTURES.controlCenter.x, Y_DECK, STRUCTURES.controlCenter.z);
  obControl.root.rotation.y = STRUCTURES.controlCenter.rotY;
  group.add(obControl.root);
  assets.OB_control = obControl;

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
    // 3 truk antre bergilir di jalur aspal Z = -152,0 menuju W_in (@ X = -118)
    { id: 'T_1', x: -43, z: -152.0, rotY: Math.PI, type: 'tipper' },
    { id: 'T_2', x: -56, z: -152.0, rotY: Math.PI, type: 'tipper' },
    { id: 'T_3', x: -69, z: -152.0, rotY: Math.PI, type: 'tipper' },
    // 1 truk di atas dek W_in (segaris Z = -152,00, menghadap Timur -X menuju X = -152)
    { id: 'T_4', x: -118.00, z: -152.00, rotY: Math.PI, yOff: 0.42, type: 'hopper' },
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

  // 3× Truk Flatbed (FT1 Timur Bagging/Hub, FT2 Staging Yard, FT3 Semi-Trailer 40 ft di Area Tengah Material)
  const ftPreset = flatbedTruck.presets['Rigid 6×4 9,5 m'] || {};
  const ftSemiPreset = flatbedTruck.presets['Semi-Trailer 40 ft'] || {};
  const ft1 = flatbedTruck.create(ftPreset);
  ft1.root.position.set(-134.00, Y_DECK, -94.50);
  ft1.root.rotation.y = 0;
  group.add(ft1.root);
  assets.FT_1 = ft1;

  const ft2 = flatbedTruck.create(ftPreset);
  ft2.root.position.set(-82, Y_DECK, -152.0);
  ft2.root.rotation.y = Math.PI;
  group.add(ft2.root);
  assets.FT_2 = ft2;

  const ft3 = flatbedTruck.create(ftSemiPreset);
  ft3.root.position.set(62.00, Y_DECK, -97.50);
  ft3.root.rotation.y = 0;
  group.add(ft3.root);
  assets.FT_3 = ft3;

  return {
    group,
    vehicles: { bulkTrucks, flatbeds: [ft1, ft2, ft3], wheelLoader: wl, forklifts },
    facilities: { gh, wIn, wIn2, wOut, cb, obControl, wh, whHub, whTransit, whTransitWide },
    update(t, dt) {
      cb.update?.(t, dt);
      gh.update?.(t, dt);
      whTransit.set?.('turbineSpin', (t * 48) % 360);
      whTransitWide.set?.('turbineSpin', (t * 48 + 30) % 360);
    },
  };
}
