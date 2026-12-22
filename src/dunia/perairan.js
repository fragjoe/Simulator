// Lapis Perairan, Alur Pelayaran, Pelampung Navigasi (NB), & Menara VTS (VT).
// R-COORD-01: +Z = Laut (Atas layar), +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import { buildCoast } from './pesisir.js';
import { createSky } from './langit.js';
import { createWorldSea } from './gelombang.js';
import navBuoy from '../assets/tambat/nav-buoy/index.js';
import vtsTower from '../assets/infrastruktur/vts-tower/index.js';
import { Y_DECK, SEA_DEPTH, STRUCTURES } from './layout.js';
import { createInstancedFromAsset } from './optimasi.js';

function stripStandaloneContext(root, names) {
  root.traverse((o) => {
    if (names.has(o.name)) o.visible = false;
  });
}

export function buildPerairan(assets) {
  const group = new THREE.Group();
  group.name = 'dunia:perairan';

  // 1. Laut Dunia bersama dengan area daratan dikecualikan di gelombang.js
  const coast = buildCoast();
  group.add(coast.group);
  let wakeLevel=1;
  const sea = createWorldSea();
  const sky = createSky(sea.map, sea.elapsed);
  const waterMesh = new THREE.Mesh(sea.geometry, sea.material);
  waterMesh.name = 'worldSeaWater';
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(20, 0, 599);
  waterMesh.receiveShadow = true;
  group.add(waterMesh, sea.wakes.spray);

  const bedMat = new THREE.MeshStandardMaterial({ color: 0x0d2735, roughness: 0.96, metalness: 0.0 });
  const bedMesh = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1200), bedMat);
  bedMesh.name = 'worldSeaBed';
  bedMesh.rotation.x = -Math.PI / 2;
  bedMesh.position.set(20, SEA_DEPTH, 599);
  group.add(bedMesh);

  // 2. 6× Pelampung Navigasi (NB) via 2 prototipe (Merah & Hijau) + InstancedMesh (306 mesh -> ~10 draw call!)
  const buoyGroup = new THREE.Group();
  buoyGroup.name = 'inst:navBuoys';
  const portProto = navBuoy.create({ ...(navBuoy.presets['Lateral Kiri (Merah Kaleng)'] || {}), showSea: false, showSinker: false });
  const stbdProto = navBuoy.create({ ...(navBuoy.presets['Lateral Kanan (Hijau Kerucut)'] || {}), showSea: false, showSinker: false });
  const portBatch = createInstancedFromAsset(portProto, [340, 385, 430].map((z) => ({ x: 75, y: 0, z })), 'inst:nbPort', { castShadow: false });
  const stbdBatch = createInstancedFromAsset(stbdProto, [340, 385, 430].map((z) => ({ x: -55, y: 0, z })), 'inst:nbStbd', { castShadow: false });
  buoyGroup.add(portBatch.group, stbdBatch.group);
  group.add(buoyGroup);
  assets.NB_buoys = {
    root: buoyGroup,
    instanceCount: 6,
    dispose: () => { portBatch.dispose(); stbdBatch.dispose(); },
  };

  // 3. Menara Radar VTS (VT) di sudut Barat (Kiri layar, +232, -14)
  const vt = vtsTower.create({ ...(vtsTower.presets['VTS Utama 27 m (Putih-Biru)'] || {}) });
  vt.root.position.set(STRUCTURES.vtsTower.x, Y_DECK, STRUCTURES.vtsTower.z);
  vt.root.rotation.y = STRUCTURES.vtsTower.rotY;
  group.add(vt.root);
  assets.VT_main = vt;

  let curTide = 0;

  return {
    group,
    bindVessels: sea.wakes.bind,
    setWakeEffects: sea.wakes.enable,
    updateWakes(time) { sea.wakes.update(time,wakeLevel); },
    waterMesh, sky, setGrass: coast.setGrass,
    setCalmDistance(on) { sea.calm.value = on ? 1 : 0; },
    setWaves(percent) { sea.power.value = THREE.MathUtils.clamp(percent / 100, 0, 1); },
    reflect(renderer, camera, world, level) {
      wakeLevel=level;
      sea.wakes.sync(waterMesh.visible ? camera : null);
      coast.updateDetail(camera, level);
      if (waterMesh.visible) sea.reflection.render(renderer, camera, world, level);
    },
    buoyGroup,
    vt,
    setTide(tideM) {
      curTide = tideM;
      sea.tide.value = tideM;
      waterMesh.position.y = curTide;
      buoyGroup.position.y = curTide;
    },
    update(t, dt) {
      sea.elapsed.value = t;
      sea.wakes.rock(t,sea.power.value);
      buoyGroup.position.y = curTide + Math.sin(t * 1.4) * 0.12;
      vt.update?.(t, dt);
    },
    dispose() {
      coast.dispose();
      sky.removeFromParent();
      sky.geometry.dispose();
      sky.material.dispose();
      sea.wakes.dispose();
      sea.wakes.map.dispose();
      sea.map.dispose();
      sea.reflection.dispose();
      waterMesh.geometry.dispose();
      sea.material.dispose();
      bedMesh.geometry.dispose();
      bedMat.dispose();
    },
  };
}
