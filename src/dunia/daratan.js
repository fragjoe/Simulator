// Lapis 2 & 3 Permukaan Daratan, Jaringan Jalan Aspal + Persimpangan + Trotoar + Marka & Simbol, & Pagar Keliling.
// R-COORD-01: +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { at, nm } from '../core/helpers.js';
import { Y_DECK, ZONES, ROAD_WAYPOINTS, buildSmoothPath } from './layout.js';
import { flattenStaticGroup } from './optimasi.js';
import { buildRoadNetwork } from './jalan.js';

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

export function buildDaratan() {
  const group = new THREE.Group();
  group.name = 'dunia:daratan';

  const disposables = [];

  // 1. Lahan Daratan Utama Lapis 2 & 3 (X = -210..+265, Z = -48,06..-214 m — bebas koplanar cap dermaga Z=-48,06!)
  const landW = ZONES.landMaxX - ZONES.landMinX; // 475 m
  const landD = 165.94;
  const landCx = (ZONES.landMinX + ZONES.landMaxX) / 2; // +27.5
  const landCz = -48.06 - landD / 2; // -131.03
  const landMat = new THREE.MeshStandardMaterial({ color: 0xbcb6aa, roughness: 0.94, metalness: 0.0 });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xcdc8bd,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposables.push(landMat, padMat);

  const mainLand = at(box(landW, 4.0, landD, landMat), landCx, Y_DECK - 2.0, landCz);
  mainLand.receiveShadow = true;
  group.add(nm('landBaseSlab', mainLand));

  // Apron beton terpadu zona Kompleks Silo (+122..+258, Z=-130..-46), Area Tengah Multipurpose (-34..+91, Z=-129..-51),
  // Pulau Kendali CB+VT (-70..-36, Z=-84..-54), & Gudang Timur (-147..-70, Z=-105..-51, bebas Z=-110!)
  // Ketinggian plat beton (+0,026 m) < Jalan Aspal (+0,055 m) < Marka (+0,063 m)
  const siloPad = at(box(136, 0.026, 84, padMat), 190, Y_DECK + 0.013, -88);
  const centralPad = at(box(125, 0.026, 78, padMat), 28.5, Y_DECK + 0.013, -90);
  const controlPad = at(box(36, 0.026, 54, padMat), -52.0, Y_DECK + 0.013, -78);
  const warePad = at(box(77, 0.026, 54, padMat), -108.5, Y_DECK + 0.013, -78);
  siloPad.receiveShadow = true;
  centralPad.receiveShadow = true;
  controlPad.receiveShadow = true;
  warePad.receiveShadow = true;
  group.add(
    nm('siloConcretePad', siloPad),
    nm('centralCargoConcretePad', centralPad),
    nm('controlPlazaConcretePad', controlPad),
    nm('warehouseConcretePad', warePad),
  );

  // 2. Sistem Jaringan Jalan Aspal Terpadu, Persimpangan mulus, 2 Arah Luar Gerbang, Trotoar & Marka
  const roadNet = buildRoadNetwork();
  group.add(roadNet.group);
  disposables.push(roadNet);

  // Simpan jalur lengkung halus untuk kompatibilitas modul simulasi kendaraan
  const smoothRoads = {};
  for (const [key, wps] of Object.entries(ROAD_WAYPOINTS)) {
    smoothRoads[key] = buildSmoothPath(wps, 14);
  }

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
  addFenceSpan(265, -3.5, -182);
  addFenceSpan(-32.5, -210, -182);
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
