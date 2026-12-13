// Lapis 2 & 3 Permukaan Daratan, Jalan Aspal Lengkung 1 Arah (R=10-18 m), Lapangan Antrian 6 Slot, & Pagar Keliling.
// R-COORD-01: +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { at, nm } from '../core/helpers.js';
import { Y_DECK, ZONES, ROAD_WAYPOINTS, STRUCTURES, SH_ATRET_BAYS, buildSmoothPath } from './layout.js';
import { flattenStaticGroup } from './optimasi.js';

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

function buildRoadRibbonGeometry(pts, width, y) {
  const half = width / 2;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let accLen = 0;

  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (i > 0) accLen += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;

    positions.push(x + nx * half, y, z + nz * half);
    positions.push(x - nx * half, y, z - nz * half);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, accLen / 10, 1, accLen / 10);

    if (i < pts.length - 1) {
      const b = i * 2;
      // Urutan counter-clockwise dilihat dari +Y agar normal segitiga menghadap ke atas (+Y) & tidak ter-cull!
      indices.push(b, b + 2, b + 1);
      indices.push(b + 1, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function buildDaratan() {
  const group = new THREE.Group();
  group.name = 'dunia:daratan';

  const disposables = [];

  // 1. Lahan Daratan Utama Lapis 2 & 3 (X = -210..+265, Z = -48..-214 m)
  const landW = ZONES.landMaxX - ZONES.landMinX; // 475 m
  const landD = 166;
  const landCx = (ZONES.landMinX + ZONES.landMaxX) / 2; // +27.5
  const landCz = -48 - landD / 2; // -131
  const landMat = new THREE.MeshStandardMaterial({ color: 0xbcb6aa, roughness: 0.94, metalness: 0.0 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xcdc8bd, roughness: 0.92, metalness: 0.0 });
  const asphaltMat = M.asphalt.clone();
  asphaltMat.color.setHex(0x3a3e44);
  const lineWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf0f4f8, roughness: 0.85, metalness: 0.0 });
  const lineYellowMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.85, metalness: 0.0 });
  disposables.push(landMat, padMat, asphaltMat, lineWhiteMat, lineYellowMat);

  const mainLand = at(box(landW, 4.0, landD, landMat), landCx, Y_DECK - 2.0, landCz);
  mainLand.receiveShadow = true;
  group.add(nm('landBaseSlab', mainLand));

  // Apron beton terpadu zona Kompleks Silo 2×4 + 4× SH + pelataran atret (+122..+258, Z=-130..-46), Gudang Datar (-110), & Staging Yard (-71, -156,5)
  // Ketinggian plat beton (+0,024 m) < Staging (+0,036 m) < Jalan Aspal (+0,044..0,058 m) < Marka (+0,064+ m)
  const siloPad = at(box(136, 0.024, 84, padMat), 190, Y_DECK + 0.012, -88);
  const warePad = at(box(86, 0.024, 54, padMat), -110, Y_DECK + 0.012, -86);
  const stagePad = at(box(74, 0.036, 13, asphaltMat), -71, Y_DECK + 0.018, -156.5);
  siloPad.receiveShadow = true;
  warePad.receiveShadow = true;
  stagePad.receiveShadow = true;
  group.add(
    nm('siloConcretePad', siloPad),
    nm('warehouseConcretePad', warePad),
    nm('stagingYardPad', stagePad)
  );

  // 2. Jalan Aspal 1 Arah Lengkung Halus (R=12-18 m, 0 lawan arus!)
  const smoothRoads = {};
  let layerIdx = 0;
  for (const [key, wps] of Object.entries(ROAD_WAYPOINTS)) {
    const pts = buildSmoothPath(wps, 14);
    smoothRoads[key] = pts;
    const idx = layerIdx++;
    const roadW = key === 'A_APRON' ? 8.2 : 8.8;
    const roadY = Y_DECK + 0.044 + idx * 0.002;
    const geo = buildRoadRibbonGeometry(pts, roadW, roadY);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, asphaltMat);
    mesh.name = `road_${key}`;
    mesh.receiveShadow = true;
    group.add(mesh);

    const lineGeo = buildRoadRibbonGeometry(pts, 0.28, Y_DECK + 0.064 + idx * 0.001);
    disposables.push(lineGeo);
    const lineMesh = new THREE.Mesh(lineGeo, key === 'A_APRON' ? lineYellowMat : lineWhiteMat);
    lineMesh.name = `roadMark_${key}`;
    group.add(lineMesh);
  }

  // 2b. Marka 4 Petak Manuver ATRET Truk Pendek Tipper 6×4 dari Jalan Pinggir X=+124 ke kolong SH1..SH4 (X=+141,5)
  const atretGroup = new THREE.Group();
  atretGroup.name = 'shAtretBayMarkings';
  for (const bay of SH_ATRET_BAYS) {
    const y = Y_DECK + 0.044;
    const x0 = bay.sideRoadX + 4.6;
    const x1 = bay.bayX + 3.6;
    const len = x1 - x0;
    const cx = (x0 + x1) / 2;
    const hw = bay.bayWidth / 2;
    atretGroup.add(
      nm(`atret_${bay.id}_n`, at(box(len, 0.015, 0.16, lineYellowMat), cx, y, bay.z + hw)),
      nm(`atret_${bay.id}_s`, at(box(len, 0.015, 0.16, lineYellowMat), cx, y, bay.z - hw)),
      nm(`atret_${bay.id}_stop`, at(box(0.20, 0.015, bay.bayWidth, lineYellowMat), x1, y, bay.z)),
      nm(`atret_${bay.id}_center`, at(box(len - 0.6, 0.015, 0.14, lineWhiteMat), cx, y, bay.z))
    );
  }
  group.add(atretGroup);

  // 3. Marka 6 Slot Lapangan Antrian Truk (Staging Yard di Kanan -X)
  const slotGroup = new THREE.Group();
  slotGroup.name = 'stagingSlotsMarkings';
  STRUCTURES.stagingSlots.forEach((sl, idx) => {
    const y = Y_DECK + 0.044;
    const w = 8.6, d = 3.8, t = 0.16;
    slotGroup.add(
      nm(`slot_${idx + 1}_top`, at(box(w, 0.015, t, lineYellowMat), sl.x, y, sl.z + d / 2)),
      nm(`slot_${idx + 1}_bot`, at(box(w, 0.015, t, lineYellowMat), sl.x, y, sl.z - d / 2)),
      nm(`slot_${idx + 1}_l`,   at(box(t, 0.015, d, lineYellowMat), sl.x - w / 2, y, sl.z)),
      nm(`slot_${idx + 1}_r`,   at(box(t, 0.015, d, lineYellowMat), sl.x + w / 2, y, sl.z))
    );
  });
  group.add(slotGroup);

  // 4. Pagar Besi Keamanan Pelabuhan (ISPS Palisade) sepanjang Z = -182 m (kiri & kanan Gatehouse GH di X = -18)
  const fenceSrc = new THREE.Group();
  fenceSrc.name = 'perimeterFenceSrc';
  const addFenceSpan = (x1, x2, z) => {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const len = maxX - minX;
    const cx = (minX + maxX) / 2;

    // Pondasi plin beton rendah (0,28 m)
    fenceSrc.add(at(box(len, 0.28, 0.26, M.concrete), cx, Y_DECK + 0.14, z));

    // 3 rel horizontal rangka pagar + 2 batang kawat pengaman atas pada lengan miring
    for (const ry of [0.42, 1.35, 2.28]) {
      fenceSrc.add(at(box(len, 0.06, 0.06, M.darkSteel), cx, Y_DECK + ry, z));
    }
    fenceSrc.add(at(box(len, 0.03, 0.03, M.steel), cx, Y_DECK + 2.52, z - 0.16));
    fenceSrc.add(at(box(len, 0.03, 0.03, M.steel), cx, Y_DECK + 2.70, z - 0.32));

    // Tiang baja utama tiap 3,5 m + lengan miring 45° pengaman puncak
    const postCount = Math.max(2, Math.round(len / 3.5));
    for (let i = 0; i <= postCount; i++) {
      const px = minX + (len * i) / postCount;
      fenceSrc.add(at(box(0.11, 2.42, 0.11, M.darkSteel), px, Y_DECK + 1.21, z));
      const arm = at(box(0.06, 0.52, 0.06, M.darkSteel), px, Y_DECK + 2.55, z - 0.17);
      arm.rotation.x = -Math.PI / 4;
      fenceSrc.add(arm);
    }

    // Jeruji vertikal pagar besi (jarak 0,42 m, tembus pandang & bebas moiré)
    const barStep = 0.42;
    for (let bx = minX + barStep * 0.5; bx < maxX - 0.15; bx += barStep) {
      fenceSrc.add(at(box(0.034, 1.98, 0.034, M.steel), bx, Y_DECK + 1.35, z));
    }
  };
  addFenceSpan(265, -5.5, -182);
  addFenceSpan(-30.5, -210, -182);
  // Gabungkan seluruh tiang, rel & jeruji pagar jadi 3 mesh statis (hemat draw call!)
  const fenceFlat = flattenStaticGroup(fenceSrc, 'perimeterFence', { castShadow: true, receiveShadow: true });
  fenceSrc.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); });
  disposables.push(fenceFlat);
  group.add(fenceFlat.group);

  return {
    group,
    smoothRoads,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
