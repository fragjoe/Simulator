// Lapis Perairan, Alur Pelayaran, Breakwater (P), Pelampung Navigasi (NB), & Menara VTS (VT).
// R-COORD-01: +Z = Laut (Atas layar), +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import breakwater from '../assets/infrastruktur/breakwater/index.js';
import navBuoy from '../assets/tambat/nav-buoy/index.js';
import vtsTower from '../assets/infrastruktur/vts-tower/index.js';
import { Y_DECK, SEA_DEPTH, STRUCTURES } from './layout.js';
import { createInstancedFromAsset, createFlattenedFromAsset } from './optimasi.js';

function stripStandaloneContext(root, names) {
  root.traverse((o) => {
    if (names.has(o.name)) o.visible = false;
  });
}

export function buildPerairan(assets) {
  const group = new THREE.Group();
  group.name = 'dunia:perairan';

  // 1. Laut dunia bersama (hanya sisi laut Z >= -1 m agar tidak menembus lubang pit RP di darat)
  const seaMat = M.water.clone();
  seaMat.opacity = 0.88;
  seaMat.transparent = true;
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1200), seaMat);
  waterMesh.name = 'worldSeaWater';
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(20, 0, 599);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  const bedMat = new THREE.MeshStandardMaterial({ color: 0x0d2735, roughness: 0.96, metalness: 0.0 });
  const bedMesh = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1200), bedMat);
  bedMesh.name = 'worldSeaBed';
  bedMesh.rotation.x = -Math.PI / 2;
  bedMesh.position.set(20, SEA_DEPTH, 599);
  group.add(bedMesh);

  // 2. Pemecah Ombak Tetrapod (user spec: tetrapod, armourSize 1.25, armourDepth 1, crestHeight 2, crestWidth 3, slope 1.25)
  // Digabung (flatten) penuh menjadi 1 mesh statis per material (castShadow: false)
  const bwProto = breakwater.create({
    length: 120,
    depth: 14,
    crestHeight: 2,
    crestWidth: 3,
    slope: 1.25,
    armourType: 'tetrapod',
    armourSize: 1.25,
    armourDepth: 1,
    crownWall: false,
    roundHead: true,
    seed: 12,
  });
  const bwTransforms = [
    { x:  275, y: 0, z: 325, rotY: Math.PI, sx: 1.08 },
    { x:  148, y: 0, z: 325, rotY: Math.PI, sx: 1.08 },
    { x: -120, y: 0, z: 325, rotY: 0,       sx: 1.0  },
    { x: -235, y: 0, z: 325, rotY: Math.PI, sx: 0.95 },
  ];
  const bwFlat = createFlattenedFromAsset(bwProto, bwTransforms, 'flat:breakwaters', { castShadow: false, receiveShadow: true });
  group.add(bwFlat.group);
  assets.P_breakwaters = { root: bwFlat.group, instanceCount: bwTransforms.length, dispose: () => bwFlat.dispose() };

  // 3. 6× Pelampung Navigasi (NB) via 2 prototipe (Merah & Hijau) + InstancedMesh (306 mesh -> ~10 draw call!)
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

  // 4. Menara Radar VTS (VT) di sudut Barat (Kiri layar, +232, -14)
  const vt = vtsTower.create({ ...(vtsTower.presets['VTS Utama 27 m (Putih-Biru)'] || {}) });
  vt.root.position.set(STRUCTURES.vtsTower.x, Y_DECK, STRUCTURES.vtsTower.z);
  vt.root.rotation.y = STRUCTURES.vtsTower.rotY;
  group.add(vt.root);
  assets.VT_main = vt;

  let curTide = 0;

  return {
    group,
    waterMesh,
    buoyGroup,
    vt,
    setTide(tideM) {
      curTide = tideM;
      waterMesh.position.y = curTide;
      buoyGroup.position.y = curTide;
    },
    update(t, dt) {
      const wave = Math.sin(t * 1.1) * 0.04;
      waterMesh.position.y = curTide + wave;
      buoyGroup.position.y = curTide + Math.sin(t * 1.4) * 0.12;
      vt.update?.(t, dt);
    },
    dispose() {
      waterMesh.geometry.dispose();
      seaMat.dispose();
      bedMesh.geometry.dispose();
      bedMat.dispose();
    },
  };
}
