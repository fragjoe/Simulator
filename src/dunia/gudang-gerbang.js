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
import portVehicle from '../assets/kendaraan/port-vehicle/index.js';
import guardPost from '../assets/properti/guard-post/index.js';
import { Y_DECK, STRUCTURES } from './layout.js';
import { createInstancedFromAsset } from './optimasi.js';

export function buildGudangGerbang(assets, { cargoType = 'Gandum', parkedTrucks = true } = {}) {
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
  wIn.root.userData.noDetailCull = true;
  group.add(wIn.root);
  assets.W_in = wIn;

  const wIn2 = weighbridge.create(wbBase);
  wIn2.root.position.set(STRUCTURES.weighbridgeIn2.x, Y_DECK, STRUCTURES.weighbridgeIn2.z);
  wIn2.root.rotation.y = STRUCTURES.weighbridgeIn2.rotY;
  wIn2.root.userData.noDetailCull = true;
  group.add(wIn2.root);
  assets.W_in_2 = wIn2;

  const wOut = weighbridge.create(wbBase);
  wOut.root.position.set(STRUCTURES.weighbridgeOut.x, Y_DECK, STRUCTURES.weighbridgeOut.z);
  wOut.root.rotation.y = STRUCTURES.weighbridgeOut.rotY;
  wOut.root.userData.noDetailCull = true;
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

  const obModular = portOffice.create({
    officeType: 'modularOffice',
    floors: 3,
    width: 20,
    depth: 8,
    colorScheme: 'Korporat Biru',
    parkingMode: 'Depan (+Z)',
    parkingCanopy: false,
  });
  obModular.root.position.set(STRUCTURES.modularOffice.x, Y_DECK, STRUCTURES.modularOffice.z);
  obModular.root.rotation.y = STRUCTURES.modularOffice.rotY;
  group.add(obModular.root);
  assets.OB_modular = obModular;

  const obOps = portOffice.create({
    officeType: 'opsIndustrial',
    floors: 4,
    width: 34,
    depth: 16,
    colorScheme: 'Abu Industri', // ❓ asumsi: mengikuti warna preset Operasional Lapangan
    parkingMode: 'Tanpa Parkir',
    parkingCanopy: false,
  });
  obOps.root.position.set(STRUCTURES.opsOffice.x, Y_DECK, STRUCTURES.opsOffice.z);
  obOps.root.rotation.y = STRUCTURES.opsOffice.rotY;
  group.add(obOps.root);
  assets.OB_ops = obOps;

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
    // 3 truk antre bergilir di jalur aspal Z ≈ -154,2 menuju W_in (@ X = -118, 👤 user)
    { id: 'T_1', x: -43.00, z: -154.19, rotY: Math.PI, type: 'tipper' },
    { id: 'T_2', x: -56.00, z: -154.25, rotY: Math.PI, type: 'tipper' },
    { id: 'T_3', x: -69.00, z: -154.24, rotY: Math.PI, type: 'tipper' },
    // 1 truk di atas dek W_in (segaris Z = -154,76, menghadap Timur -X menuju X = -152, 👤 user)
    { id: 'T_4', x: -118.00, z: -154.76, rotY: Math.PI, yOff: 0.42, type: 'hopper' },
    // 4 truk PENDEK Tipper 6×4 (~9,3 m) parkir ATRET di kolong SH1..SH4, menghadap Timur -X ke jalan pinggir X=+124!
    { id: 'T_5', x: 141.50, z: -94.00, rotY: Math.PI, type: 'tipper' },
    { id: 'T_7', x: 141.50, z: -84.50, rotY: Math.PI, type: 'tipper' },
    { id: 'T_8', x: 141.50, z: -75.00, rotY: Math.PI, type: 'tipper' },
    { id: 'T_9', x: 141.50, z: -65.50, rotY: Math.PI, type: 'tipper' },
    // 1 truk di W_out (segaris Z = -154,56, menghadap Kanan -X, 👤 user)
    { id: 'T_6', x:  38.00, z: -154.56, rotY: Math.PI, yOff: 0.42, type: 'tipper' },
  ];
  const bulkTrucks = [];
  for (const tp of parkedTrucks ? bulkTruckPositions : []) {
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

  if (parkedTrucks) {
    const ft2 = flatbedTruck.create(ftPreset);
    ft2.root.position.set(-82.00, Y_DECK, -154.25);
    ft2.root.rotation.y = Math.PI;
    group.add(ft2.root);
    assets.FT_2 = ft2;
  }

  const ft3 = flatbedTruck.create(ftSemiPreset);
  // §164: digeser dari depan pintu selatan WH Transit 2–3 (lorong truk tembus) ke kantong material Selatan (X 78..91,6)
  ft3.root.position.set(85.00, Y_DECK, -120.00);
  ft3.root.rotation.y = Math.PI / 2;
  group.add(ft3.root);
  assets.FT_3 = ft3;

  // 9× Kendaraan Staf, Patroli & Servis (PV — 6 di parkir OB_control & 3 di parkir OB_modular, 👤 tata letak user)
  const portVehicleSpecs = [
    { id: 'PV_1', preset: 'Pikap Patroli ISPS / K3 (4×4)',  x: -167.81, y: 3.58, z: -108.28, rotY: 0 },
    { id: 'PV_2', preset: 'SUV Kantor & Tamu (Parkir OB)',  x: -167.91, y: 3.58, z: -103.22, rotY: 0 },
    { id: 'PV_3', preset: 'SUV Kantor & Tamu (Parkir OB)',  x: -167.88, y: 3.58, z: -100.70, rotY: 0 },
    { id: 'PV_4', preset: 'Van Shuttle Pekerja (Halte PD)', x: -167.78, y: 3.58, z: -84.30,  rotY: 0 },
    { id: 'PV_5', preset: 'Mobil Pemadam Ringan Terminal',  x: -167.64, y: 3.58, z: -74.27,  rotY: 0 },
    { id: 'PV_6', preset: 'SUV Kantor & Tamu (Parkir OB)',  x: -173.79, y: 3.58, z: -115.52, rotY: Math.PI * 0.5 },
    { id: 'PV_7', preset: 'Ambulans Klinik Pelabuhan',      x:  216.63, y: 3.50, z: -166.76, rotY: -Math.PI * 0.5 },
    { id: 'PV_8', preset: 'Pikap Patroli ISPS / K3 (4×4)',  x:  223.09, y: 3.50, z: -166.70, rotY: -Math.PI * 0.5 },
    { id: 'PV_9', preset: 'Pikap Teknisi Lapangan (4×4)',   x:  225.61, y: 3.50, z: -166.69, rotY: -Math.PI * 0.5 },
  ];
  const portVehicles = [];
  for (const pvSpec of portVehicleSpecs) {
    const pv = portVehicle.create(portVehicle.presets[pvSpec.preset] || {});
    pv.root.position.set(pvSpec.x, pvSpec.y, pvSpec.z);
    pv.root.rotation.y = pvSpec.rotY;
    group.add(pv.root);
    assets[pvSpec.id] = pv;
    portVehicles.push(pv);
  }

  // 14× Pos Jaga & Pemeriksaan Pelabuhan (SP — 5 tipologi di titik-titik strategis, 👤 tata letak user)
  const guardPostSpecs = [
    { id: 'SP_1',  preset: 'trafficPost',     postNumber: 1, x: -144.00, y: 3.50, z: -143.00, rotY: 0 },
    { id: 'SP_2',  preset: 'dockGuardPost',   postNumber: 2, x: -146.56, y: 3.50, z:  -35.92, rotY: -Math.PI * 0.5 },
    { id: 'SP_3',  preset: 'dockGuardPost',   postNumber: 3, x:   88.18, y: 3.50, z:  -35.89, rotY:  Math.PI * 0.5 },
    { id: 'SP_4',  preset: 'dockGuardPost',   postNumber: 4, x:  237.83, y: 3.50, z:  278.64, rotY: 0 },
    { id: 'SP_5',  preset: 'pedestrianPost',  postNumber: 5, x:   77.29, y: 3.50, z:  -92.19, rotY: 0 },
    { id: 'SP_6',  preset: 'trafficPost',     postNumber: 6, x:  -16.57, y: 3.53, z: -125.76, rotY: 0 },
    { id: 'SP_7',  preset: 'tallyBooth',      postNumber: 7, x:   35.06, y: 3.50, z: -145.47, rotY: 0 },
    { id: 'SP_8',  preset: 'trafficPost',     postNumber: 8, x:  245.59, y: 3.50, z: -143.01, rotY:  Math.PI * 0.5 },
    { id: 'SP_9',  preset: 'checkpointBooth', postNumber: 9, x: -158.44, y: 3.50, z:  -94.81, rotY: 0 },
    { id: 'SP_10', preset: 'checkpointBooth', postNumber: 1, x:  218.47, y: 3.58, z: -158.32, rotY:  Math.PI * 0.5 },
    { id: 'SP_11', preset: 'pedestrianPost',  postNumber: 2, x:  130.55, y: 3.50, z:  -42.33, rotY: 0 },
    { id: 'SP_12', preset: 'tallyBooth',      postNumber: 3, x:  118.26, y: 3.56, z:  -36.42, rotY:  Math.PI * 0.5 },
    { id: 'SP_13', preset: 'pedestrianPost',  postNumber: 4, x:  -38.12, y: 3.53, z:  -97.68, rotY: 0 },
    { id: 'SP_14', preset: 'pedestrianPost',  postNumber: 5, x: -109.82, y: 3.53, z:  -75.77, rotY: 0 },
  ];
  const guardPosts = [];
  const trafficPosts = [];
  for (const spSpec of guardPostSpecs) {
    const sp = guardPost.create({
      ...(guardPost.presets[spSpec.preset] || {}),
      postNumber: spSpec.postNumber,
    });
    sp.root.position.set(spSpec.x, spSpec.y, spSpec.z);
    sp.root.rotation.y = spSpec.rotY;
    group.add(sp.root);
    assets[spSpec.id] = sp;
    guardPosts.push(sp);
    if (spSpec.preset === 'trafficPost') trafficPosts.push(sp);
  }

  return {
    group,
    vehicles: { bulkTrucks, flatbeds: [ft1, assets.FT_2, ft3].filter(Boolean), portVehicles, wheelLoader: wl, forklifts },
    facilities: { gh, wIn, wIn2, wOut, cb, obControl, obModular, obOps, wh, whHub, whTransit, whTransitWide, guardPosts },
    update(t, dt) {
      cb.update?.(t, dt);
      gh.update?.(t, dt);
      whTransit.set?.('turbineSpin', (t * 48) % 360);
      whTransitWide.set?.('turbineSpin', (t * 48 + 30) % 360);
      // Putar reflektor rotator kuning lembut pada 3 pos lalu lintas 360°
      const rotPhase = (t * 0.45) % 1;
      for (const tp of trafficPosts) tp.set?.('signalState', rotPhase);
    },
  };
}
