// Factory Utama Dunia Terminal Curah Kering (Baru · WebGPU) — merakit seluruh 32 aset curah kering & maritim
// sesuai spek/dunia-curah-kering.md.
import * as THREE from 'three';
import { applyBoxUV } from '../core/helpers.js';
import { optimizeWorldShadows } from './optimasi.js';
import { buildPerairan } from './perairan.js';
import { buildDermaga } from './dermaga.js';
import { buildDaratan } from './daratan.js';
import { buildJaringanCurah } from './jaringan-curah.js';
import { buildGudangGerbang } from './gudang-gerbang.js';
import { buildArmadaKapal } from './armada-kapal.js';
import { LAYOUT_PRESETS, WORLD_QUICK_VIEWS, Y_DECK, RAIL, Z_FENDER } from './layout.js';

export { LAYOUT_PRESETS, WORLD_QUICK_VIEWS, Y_DECK, RAIL, Z_FENDER };

export function createDryBulkWorld(opts = {}) {
  const presetKey = opts.layoutPreset && LAYOUT_PRESETS[opts.layoutPreset] ? opts.layoutPreset : 'P1';
  const preset = LAYOUT_PRESETS[presetKey];
  const shipClass = opts.shipClass || preset.shipClass || 'Panamax';
  const cargoType = opts.cargoType || 'Gandum';
  const cutawaySilo3 = opts.cutawaySilo3 !== false;
  const showLaybyShip = opts.showLaybyShip !== false;

  const root = new THREE.Group();
  root.name = 'world:terminalCurahKering';

  const assets = {};

  // 1. Perairan, Breakwater, 6× Nav Buoy, & Menara VTS
  const perairan = buildPerairan(assets);
  root.add(perairan.group);

  // 2. Dermaga Utama 420 m, Dermaga Beton Barat 2 Sisi 290 m, Fender, Bollard, Rel 12 m + R, & Alat (U, L, G, H1, H2)
  const dermaga = buildDermaga(assets, { cargoType });
  root.add(dermaga.group);

  // 3. Daratan 3 Lapis, Jalan Aspal Lengkung 1 Arah, 6 Slot Antrian, & Pagar Keliling
  const daratan = buildDaratan();
  root.add(daratan.group);

  // 4. Kompleks Silo (4× Flat + 2× Hopper), 2× Bucket Elevator, RP, 2× X, & Jaringan Conveyor + Galeri Layang
  const jaringan = buildJaringanCurah(assets, { cargoType, cutawaySilo3 });
  root.add(jaringan.group);

  // 5. Gudang Datar + WL, 2× BU + 2× FL, GH, GP, W_in, W_out, CB, 10× High-Mast, & Armada Truk (6× T + 2× FT)
  const gudang = buildGudangGerbang(assets, { cargoType });
  root.add(gudang.group);

  // 6. Armada Kapal Aktif (K/N), Service Berth (PB, 2× HT, A, FC), & Kapal Parkir Lay-by
  const armada = buildArmadaKapal(assets, { shipClass, cargoType, showLaybyShip });
  root.add(armada.group);

  // Pengaman UV WebGPU + optimasi castShadow objek mikro (< 0,65 m)
  root.traverse((o) => {
    if (o.isMesh && o.geometry?.attributes?.position && !o.geometry.attributes.uv) {
      applyBoxUV(o.geometry, 2.0);
    }
  });
  optimizeWorldShadows(root, 0.65);

  // Terapkan preset posisi parkir/kerja awal
  let currentPreset = preset;
  function applyPreset(key) {
    const p = LAYOUT_PRESETS[key] || LAYOUT_PRESETS.P1;
    currentPreset = p;
    dermaga.applyEquipmentMode(p);
    armada.applyFleetPreset(p);
    jaringan.setUnloaderZ?.(dermaga.equipment.U.root.position.z);
    const hasLoad = p.activeEquip.includes('L');
    const hasUnload = p.activeEquip.some((k) => k === 'U' || k === 'G' || k === 'H1' || k === 'H2');
    const flowMode = p.rain ? 'stop' : (hasLoad && hasUnload ? 'both' : hasLoad ? 'load' : 'unload');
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
        sun.target.position.set(25, 0, 10);
        sun.position.set(280, 340, 200);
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

  function update(t, dt) {
    perairan.update(t, dt);
    jaringan.update(t, dt);
    gudang.update(t, dt);
    armada.update(t, dt);
  }

  function dispose() {
    for (const a of Object.values(assets)) a.dispose?.();
    perairan.dispose?.();
    dermaga.dispose?.();
    daratan.dispose?.();
  }

  return {
    root,
    assets,
    modules: { perairan, dermaga, daratan, jaringan, gudang, armada },
    lighting,
    applyPreset,
    setTide,
    update,
    dispose,
    getSummary() {
      const totalInstances = Object.values(assets).reduce((sum, a) => sum + (a?.instanceCount ?? 1), 0);
      return {
        preset: currentPreset.id,
        shipClass,
        cargoType,
        cutawaySilo3,
        showLaybyShip,
        assetCount: totalInstances,
      };
    },
  };
}
