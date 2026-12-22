import { sunDirection } from './langit.js';
// Factory Utama Dunia Terminal Curah Kering (Baru · WebGPU) — merakit seluruh 32 aset curah kering & maritim
// sesuai spek/dunia-curah-kering.md.
import * as THREE from 'three';
import { applyBoxUV } from '../core/helpers.js';
import { optimizeWorldShadows, createDetailCull, DETAIL_LAYER } from './optimasi.js';
import { buildPerairan } from './perairan.js';
import { buildDermaga } from './dermaga.js';
import { buildDaratan } from './daratan.js';
import { buildJaringanCurah } from './jaringan-curah.js';
import { buildGudangGerbang } from './gudang-gerbang.js';
import { buildArmadaKapal } from './armada-kapal.js';
import { buildDekorasi } from './dekorasi.js';
import { LAYOUT_PRESETS, WORLD_QUICK_VIEWS, Y_DECK, RAIL, Z_FENDER, ROAD_WAYPOINTS, buildSmoothPath } from './layout.js';
import { createSimulation } from '../sim/index.js';

export { LAYOUT_PRESETS, WORLD_QUICK_VIEWS, Y_DECK, RAIL, Z_FENDER };

// Overlay opsional garis alur kendaraan 3D dari ROAD_WAYPOINTS (default nonaktif, tanpa biaya saat mati)
function buildRouteOverlay() {
  const group = new THREE.Group();
  group.name = 'penanda:alurTruk';
  group.visible = false;
  const COLORS = {
    IN_GP: 0x22d3ee, IN_BYPASS: 0x06b6d4, A_APRON: 0xf59e0b,
    B_HOPPER: 0xa855f7, C_RP: 0x22c55e, C_RP_BYPASS: 0x16a34a,
    D_BAGGING: 0xfb923c, E_MATERIAL: 0xec4899, F_WEST_PIER: 0x3b82f6, OUT: 0xf43f5e,
  };
  const disposables = [];
  const y = Y_DECK + 0.14;
  const hw = 0.24;
  for (const [key, wps] of Object.entries(ROAD_WAYPOINTS)) {
    const pts = buildSmoothPath(wps, 10);
    if (pts.length < 2) continue;
    const pos = [], nor = [], uv = [], idx = [];
    let uAcc = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i];
      if (i > 0) uAcc += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let dx = next[0] - prev[0], dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const nx = -dz, nz = dx;
      pos.push(x + nx * hw, y, z + nz * hw, x - nx * hw, y, z - nz * hw);
      nor.push(0, 1, 0, 0, 1, 0);
      uv.push(0, uAcc * 0.1, 1, uAcc * 0.1);
      if (i < pts.length - 1) {
        const b = i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color: COLORS[key] || 0xffffff, transparent: true, opacity: 0.78 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `penanda:rute_${key}`;
    group.add(mesh);
    disposables.push(geo, mat);
  }
  return { group, dispose: () => { for (const d of disposables) d.dispose?.(); } };
}

export function createDryBulkWorld(opts = {}) {
  const steps = buildWorldSteps(opts);
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

// Client memberi browser kesempatan menggambar kemajuan di antara modul.
// Studio tetap menyelesaikan urutan yang sama secara sinkron.
export function* buildWorldSteps(opts = {}) {
  const presetKey = opts.layoutPreset && LAYOUT_PRESETS[opts.layoutPreset] ? opts.layoutPreset : 'base';
  const preset = LAYOUT_PRESETS[presetKey];
  const shipClass = opts.shipClass || preset.shipClass || 'Panamax';
  const cargoType = opts.cargoType || 'Gandum';
  const cutawaySilo3 = Boolean(opts.cutawaySilo3);

  const root = new THREE.Group();
  root.name = 'world:terminalCurahKering';

  const assets = {};

  // 1. Perairan, 6× Nav Buoy, & Menara VTS
  yield 'Perairan';
  const perairan = buildPerairan(assets);
  root.add(perairan.group);

  // 2. Dermaga Utama 420 m, Dermaga Beton Barat 2 Sisi 290 m, Fender, Bollard, Rel 12 m + R, & Alat (U, L, G, H1, H2)
  yield 'Dermaga';
  const dermaga = buildDermaga(assets, { cargoType });
  root.add(dermaga.group);

  // 3. Daratan 3 Lapis, Jalan Aspal Lengkung 1 Arah, 6 Slot Antrian, & Pagar Keliling
  yield 'Jalan terminal';
  const daratan = buildDaratan();
  perairan.setGrass(daratan.grassMat);
  root.add(daratan.group);

  // 4. Kompleks Silo (4× Flat + 2× Hopper), 2× Bucket Elevator, RP, 2× X, & Jaringan Conveyor + Galeri Layang
  yield 'Silo dan konveyor';
  const jaringan = buildJaringanCurah(assets, { cargoType, cutawaySilo3 });
  root.add(jaringan.group);

  // 5. Gudang Datar + WL, 2× BU + 2× FL, GH, GP, W_in, W_out, CB, 10× High-Mast, & Armada Truk (6× T + 2× FT)
  yield 'Gudang dan gerbang';
  const gudang = buildGudangGerbang(assets, { cargoType, parkedTrucks: !opts.liveTrafficOnly });
  root.add(gudang.group);

  // 6. Armada Kapal Aktif (K/N, tersembunyi sampai dipicu skenario) & Service Berth (PB, 2× HT, A)
  yield 'Armada kapal';
  const armada = buildArmadaKapal(assets, { shipClass, cargoType });
  root.add(armada.group);
  perairan.bindVessels(assets);

  // 6B. Penghijauan (TR) & Dekorasi/Perlengkapan Pelabuhan (PD)
  yield 'Lingkungan terminal';
  const dekorasi = buildDekorasi(assets);
  root.add(dekorasi.group);

  // 7. Penanda opsional Alur Truk 3D (toggle dari UI tanpa membangun ulang Dunia)
  yield 'Jalur dan simulasi';
  const routeOverlay = buildRouteOverlay();
  routeOverlay.group.visible = Boolean(opts.showRoutes);
  root.add(routeOverlay.group);

  // Pengaman UV WebGPU + optimasi castShadow objek mikro (< 0,65 m)
  root.traverse((o) => {
    if (o.isMesh && o.geometry?.attributes?.position && !o.geometry.attributes.uv) {
      applyBoxUV(o.geometry, 2.0);
    }
  });
  optimizeWorldShadows(root, 0.65);
  const detailCull = createDetailCull(root);

  // Terapkan preset posisi parkir/kerja awal
  let currentPreset = preset;
  function applyPreset(key) {
    const p = LAYOUT_PRESETS[key] || LAYOUT_PRESETS.base;
    currentPreset = p;
    dermaga.applyEquipmentMode(p);
    armada.applyFleetPreset(p);
    jaringan.setUnloaderZ?.(dermaga.equipment.U.root.position.z);
    const hasLoad = p.activeEquip.includes('L');
    const hasUnload = p.activeEquip.some((k) => k === 'U' || k === 'G' || k === 'H1' || k === 'H2');
    const flowMode = p.rain ? 'stop' : (hasLoad && hasUnload ? 'both' : hasLoad ? 'load' : hasUnload ? 'unload' : 'stop');
    jaringan.setFlow(flowMode);
  }
  applyPreset(presetKey);

  // Pengaturan pencahayaan & bayangan luas untuk skala pelabuhan ±700 m
  const savedLight = {};
  const lighting = {
    applyToScene(scene, sun, hemi) {
      savedLight.fogNear = scene.fog?.near;
      savedLight.fogFar = scene.fog?.far;
      if (scene.fog) {
        scene.fog.near = 420;
        scene.fog.far = 1850;
      }
      if (sun?.shadow?.camera) {
        savedLight.sunLeft = sun.shadow.camera.left;
        savedLight.sunRight = sun.shadow.camera.right;
        savedLight.sunTop = sun.shadow.camera.top;
        savedLight.sunBottom = sun.shadow.camera.bottom;
        savedLight.sunFar = sun.shadow.camera.far;
        const r = 365;
        sun.shadow.camera.left = -r;
        sun.shadow.camera.right = r;
        sun.shadow.camera.top = r;
        sun.shadow.camera.bottom = -r;
        sun.shadow.camera.near = 1;
        sun.shadow.camera.far = 1650;
        sun.shadow.camera.updateProjectionMatrix();
        sun.shadow.camera.layers.enable(DETAIL_LAYER); // detail yang di-cull kamera tetap menghasilkan bayangan
        sun.target.position.set(25, 0, 10);
        sun.position.copy(sun.target.position).addScaledVector(sunDirection, 610);
      }
      if (hemi) savedLight.hemiInt = hemi.intensity;
    },
    restoreScene(scene) {
      if (scene?.fog && savedLight.fogNear !== undefined) {
        scene.fog.near = savedLight.fogNear;
        scene.fog.far = savedLight.fogFar;
      }
    },
  };

  let curTide = 0;
  function setTide(tideM = 0) {
    curTide = tideM;
    perairan.setTide(tideM);
    armada.setTide(tideM);
  }

  let sim = null;
  function update(t, dt) {
    perairan.update(t, dt);
    jaringan.update(t, dt);
    gudang.update(t, dt);
    armada.update(t, dt);
    dekorasi.update(t, dt);
    // sim di-update dari Viewer (src/viewer/sim-ui.js) agar tetap jalan walau 'Ombak & Radar' dimatikan
  }

  function dispose() {
    sim?.dispose();
    for (const a of Object.values(assets)) a.dispose?.();
    perairan.dispose?.();
    dermaga.dispose?.();
    daratan.dispose?.();
    routeOverlay.dispose?.();
  }

  function setShowRoutes(show) {
    routeOverlay.group.visible = Boolean(show);
  }

  const api = {
    root,
    assets,
    modules: { perairan, dermaga, daratan, jaringan, gudang, armada, dekorasi },
    lighting,
    applyPreset,
    setTide,
    setShowRoutes,
    update,
    dispose,
    // Culling detail jarak jauh (dipanggil viewer tiap beberapa frame): mesh mungil yang tampil < ±2 piksel dipindah ke
    //   layer 1 (tidak digambar kamera, tetap ikut peta bayangan). pxFactor = (tinggi layar/2)/tan(fov/2). off=true → semua tampil.
    forgetDetail(removed) { detailCull.forget(removed); }, // bagian yang sudah digabung Client
    updateDetailCull(camera, pxFactor, off = false) { detailCull.update(camera, pxFactor, off); },
    getSummary() {
      const totalInstances = Object.values(assets).reduce((sum, a) => sum + (a?.instanceCount ?? 1), 0);
      return {
        preset: currentPreset.id,
        shipClass,
        cargoType,
        cutawaySilo3,
        assetCount: totalInstances,
      };
    },
  };
  // Lapis Suasana + Skenario + Pameran (src/sim); lalu lintas diaktifkan dari UI Viewer
  sim = createSimulation(api, { cargoType, seed: opts.simSeed ?? 7 });
  api.sim = sim;
  return api;
}
