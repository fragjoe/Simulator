// Elemen penghubung & properti pelabuhan:
// - Menara Transfer Conveyor (aset X transfer-tower dari @properti)
// - Tiang Lampu Sorot Pelabuhan (aset M high-mast-light dari @properti)
// - Galeri penghubung tertutup V_unload_gal -> E_1 (corong curam 54°), galeri datar atap silo + spout vertikal E -> S,
//   reclaim conveyor bawah silo S -> V_load_rise, & corong curam TT_load_3 -> L.quayConveyorStub
// - Tali tambat dinamis (B.neck <-> K.chock) & tali tunda (A.towHook <-> N.towPoint) memakai CatenaryCurve
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, pipeBetween, at, nm, shadowAll, mergeStaticByMaterial, BEVEL_PRESET } from '../../../core/helpers.js';
import { CatenaryCurve } from '../../../komponen/catenary.js';
import transferTowerAsset from '../../../assets/angkut/transfer-tower/index.js';
import highMastLightAsset from '../../../assets/properti/high-mast-light/index.js';
import { DATUM } from './layout.js';

function createRopeMesh(mat, name) {
  const geo = new THREE.TubeGeometry(
    new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1)),
    16,
    0.045,
    8,
    false
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.name = name;
  return mesh;
}

function updateRopeMesh(mesh, pA, pB, slackFactor = 1.04, radius = 0.045) {
  const dist = pA.distanceTo(pB);
  if (dist < 0.2) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  const curve = new CatenaryCurve(pA, pB, dist * slackFactor, { minY: 0.35 });
  const newGeo = new THREE.TubeGeometry(curve, 18, radius, 8, false);
  mesh.geometry.dispose();
  mesh.geometry = newGeo;
}

export function buildTerminalTransferAndProps({ placements, assets }) {
  const group = new THREE.Group();
  group.name = 'bulkTerminalTransferAndProps';
  const extraAssets = {};

  // 1. Menara Transfer Conveyor (X) di titik belok/naik jalur V
  for (const tt of placements.transferTowers || []) {
    const a = transferTowerAsset.create({
      height: tt.height ?? 9,
      footprint: 'Sedang (3,6×3,6 m)',
      cladding: 'Tertutup penuh',
      color: 'Abu Baja',
    });
    a.root.position.set(tt.x, tt.y, tt.z);
    a.root.rotation.y = tt.rotY || 0;
    a.root.name = tt.key;
    group.add(a.root);
    extraAssets[tt.key] = a;
  }

  // 2. Tiang Lampu Sorot Pelabuhan (M)
  for (const hm of placements.highMastLights || []) {
    const isApronEdge = hm.z > -50;
    const a = highMastLightAsset.create({
      mastHeight: '25 m',
      lampCount: 8,
      headType: isApronEdge ? 'Searah 180°' : 'Melingkar 360°',
      poleColor: 'Galvanis Abu',
    });
    a.root.position.set(hm.x, hm.y, hm.z);
    a.root.rotation.y = hm.rotY || 0;
    a.root.name = hm.key;
    group.add(a.root);
    extraAssets[hm.key] = a;
  }

  // 3. Struktur penghubung statis (galeri tertutup & corong curam >= 45°, nol pipa melayang datar)
  const linkGroup = new THREE.Group();
  linkGroup.name = 'conveyorSpoutsAndCatwalks';
  const yApron = DATUM.APRON_Y;

  // Helper lokal: tambah sepasang kaki baja H-beam + tapak beton untuk menopang galeri/jembatan tertutup
  const addSteelBent = (x, z, yTop, halfSpan, axis = 'x', namePrefix = 'galleryBent') => {
    const h = Math.max(0.4, yTop - yApron - 0.24);
    for (const s of [-1, 1]) {
      const px = axis === 'x' ? x + s * halfSpan : x;
      const pz = axis === 'z' ? z + s * halfSpan : z;
      linkGroup.add(nm(`${namePrefix}Footing`, at(rbox(0.56, 0.24, 0.56, M.concrete, BEVEL_PRESET.concrete), px, yApron + 0.12, pz)));
      linkGroup.add(nm(`${namePrefix}Column`, at(rbox(0.22, h, 0.22, M.darkSteel, BEVEL_PRESET.steel), px, yApron + 0.24 + h / 2, pz)));
    }
    const capW = axis === 'x' ? halfSpan * 2 + 0.36 : 0.28;
    const capD = axis === 'z' ? halfSpan * 2 + 0.36 : 0.28;
    linkGroup.add(nm(`${namePrefix}Cap`, at(rbox(capW, 0.24, capD, M.darkSteel, BEVEL_PRESET.steel), x, yTop - 0.12, z)));
  };

  // 3A. Jalur Bongkar: corong vertikal tertutup U_unloader.outChute (+4.25, 5.785, -8.50) -> V_unload_apron.feedIn (+4.25, 4.70, -8.50)
  linkGroup.add(
    nm('unloaderDropSleeve', at(cyl(0.36, 0.42, 1.12, M.darkSteel), 4.25, yApron + 1.74, -8.50))
  );

  // 3B. Jalur Bongkar: jembatan galeri datar tertutup dari ujung V_unload_gal (-19, 8.99, -70.35) ke depan E_1 (-19, 8.60, -83.50)
  // dilanjutkan corong curam 53,9° (≥ 45°) langsung ke E_1.bootIn (-20.35, 4.70, -86.0)
  const extY = yApron + 5.10; // +8.60 m (di bawah dischargeOut 8.99 m)
  const extZ0 = -70.35;
  const extZ1 = -83.50;
  const extLen = Math.abs(extZ1 - extZ0);
  const extMidZ = (extZ0 + extZ1) / 2;
  // Hood terima tepat di bawah V_unload_gal.dischargeOut (-19, 8.99, -70.35)
  linkGroup.add(
    nm('unloadExtIntakeHood', at(rbox(1.10, 0.65, 1.10, M.darkSteel, BEVEL_PRESET.steel), -19.0, extY + 0.28, extZ0))
  );
  // Selubung galeri tertutup + balok truss bawah
  linkGroup.add(
    nm('unloadExtGalleryCasing', at(rbox(1.12, 0.72, extLen, M.steel, BEVEL_PRESET.steel), -19.0, extY, extMidZ))
  );
  linkGroup.add(
    nm('unloadExtGalleryTruss', at(rbox(1.04, 0.48, extLen - 0.4, M.darkSteel, BEVEL_PRESET.steel), -19.0, extY - 0.60, extMidZ))
  );
  addSteelBent(-19.0, -70.6, extY - 0.84, 0.68, 'x', 'unloadExtBent');
  addSteelBent(-19.0, -82.8, extY - 0.84, 0.68, 'x', 'unloadExtBent');
  // Corong jatuh curam 53,9° ke E_1.bootIn (-20.35, 4.70, -86.0)
  linkGroup.add(
    nm(
      'galleryToElevatorChute',
      pipeBetween(
        new THREE.Vector3(-19.0, extY - 0.25, extZ1),
        new THREE.Vector3(-20.35, yApron + 1.20, -86.0),
        0.34,
        M.darkSteel
      )
    )
  );

  // 3C. Galeri Conveyor Tertutup Datar di Atas Atap Silo (y = 24,55 m, ΔY = 0 m) + Spout Jatuh Vertikal (90°)
  // Menggantikan pipa miring 5–7° melayang dari E_1/E_2 ke S_flat_1..3 & S_hop_1..2
  const roofGalY = yApron + 21.05; // +24.55 m (0,69 m di atas puncak S_flat.roofInlet 23,86 m)
  const crossGalY = yApron + 21.75; // +25.25 m (0,45 m di bawah E.headOut 25,70 m)

  // Jembatan galeri silang datar dari kepala E_1 (-17.0, -86) & E_2 (+5.0, -86) ke galeri utama silo (z = -100)
  for (const ex of [-17.0, 5.0]) {
    const tag = ex < 0 ? 'E1' : 'E2';
    // Corong jatuh vertikal pendek dari E.headOut (25.70) ke galeri silang (25.25)
    linkGroup.add(nm(`elevHeadDrop${tag}`, at(cyl(0.32, 0.34, 0.72, M.darkSteel), ex, crossGalY + 0.32, -86.0)));
    // Galeri silang datar tertutup (-86 -> -100, panjang 14 m, ΔY = 0)
    linkGroup.add(nm(`elevCrossGallery${tag}`, at(rbox(0.86, 0.56, 14.4, M.steel, BEVEL_PRESET.steel), ex, crossGalY, -93.0)));
    linkGroup.add(nm(`elevCrossTruss${tag}`, at(rbox(0.80, 0.42, 13.8, M.darkSteel, BEVEL_PRESET.steel), ex, crossGalY - 0.49, -93.0)));
    // Corong jatuh vertikal dari galeri silang (25.25) ke galeri atap utama (24.55)
    linkGroup.add(nm(`elevCrossDrop${tag}`, at(cyl(0.30, 0.32, 0.72, M.darkSteel), ex, (crossGalY + roofGalY) / 2, -100.0)));
  }

  // Galeri utama tertutup datar di atas 3 Silo Flat-Bottom (x = -30.5 .. +14.5, z = -100, y = 24.55 m)
  // Dipisah ke subgroup bernama 'siloOverheadGallery' agar Box3 & QC horizontalitas tetap terisolasi bersih
  const overheadGalleryGroup = new THREE.Group();
  overheadGalleryGroup.name = 'siloOverheadGallery';
  overheadGalleryGroup.add(
    nm('siloOverheadCasing', at(rbox(45.6, 0.58, 0.88, M.steel, BEVEL_PRESET.steel), -8.0, roofGalY, -100.0))
  );
  overheadGalleryGroup.add(
    nm('siloOverheadTruss', at(rbox(45.2, 0.42, 0.80, M.darkSteel, BEVEL_PRESET.steel), -8.0, roofGalY - 0.50, -100.0))
  );
  // Cabang galeri atap datar ke Silo Hopper S_hop_1..2 (x = +14 -> +60.5, z = -96, y = 24.55 m)
  overheadGalleryGroup.add(
    nm('siloHopperBridgeZ', at(rbox(0.84, 0.54, 4.8, M.steel, BEVEL_PRESET.steel), 14.0, roofGalY, -98.0))
  );
  overheadGalleryGroup.add(
    nm('siloHopperOverheadCasing', at(rbox(47.2, 0.54, 0.84, M.steel, BEVEL_PRESET.steel), 37.2, roofGalY, -96.0))
  );
  overheadGalleryGroup.add(
    nm('siloHopperOverheadTruss', at(rbox(46.6, 0.40, 0.76, M.darkSteel, BEVEL_PRESET.steel), 37.2, roofGalY - 0.47, -96.0))
  );
  mergeStaticByMaterial(overheadGalleryGroup, 'siloOverheadGallery');
  linkGroup.add(overheadGalleryGroup);

  // Spout vertikal (90°) + rangka dudukan atap tepat di atas S_flat_1..3.roofInlet (y = 23.86 m)
  for (const [idx, sx] of [-30.0, -8.0, 14.0].entries()) {
    linkGroup.add(
      nm(`spoutVertSiloFlat${idx + 1}`, at(cyl(0.28, 0.30, 0.75, M.darkSteel), sx, yApron + 20.68, -100.0))
    );
    // Rangka sadel penopang galeri di puncak atap silo
    for (const sz of [-0.55, 0.55]) {
      linkGroup.add(
        nm('siloRoofSupportPost', at(rbox(0.14, 0.62, 0.14, M.darkSteel, BEVEL_PRESET.steel), sx, yApron + 20.42, -100.0 + sz))
      );
    }
  }

  // Menara penyangga tengah di x = +32, z = -96 (bebas 9 m dari S_flat_3 dan 9 m dari jalan truk S_hop)
  addSteelBent(32.0, -96.0, roofGalY - 0.67, 1.1, 'z', 'hopperGalleryTower');
  // Spout vertikal (90°) + rangka penopang puncak S_hop_1 (+48, 19.96, -96) & S_hop_2 (+60, 19.96, -96)
  for (const [idx, hx] of [48.0, 60.0].entries()) {
    const hopTopY = yApron + 16.46; // 19.96 m
    const dropLen = roofGalY - 0.25 - hopTopY; // 4.34 m vertikal lurus
    linkGroup.add(
      nm(`spoutVertSiloHop${idx + 1}`, at(cyl(0.24, 0.26, dropLen, M.darkSteel), hx, hopTopY + dropLen / 2, -96.0))
    );
    for (const sz of [-0.65, 0.65]) {
      linkGroup.add(
        nm('hopperRoofSupportPost', at(rbox(0.16, dropLen + 0.2, 0.16, M.darkSteel, BEVEL_PRESET.steel), hx, hopTopY + dropLen / 2 - 0.1, -96.0 + sz))
      );
    }
  }

  // Jembatan catwalk pemeliharaan sejajar galeri di atas baterai 3 silo flat-bottom (x = -30 .. +14, z = -98.8, y = 24,15 m)
  const catwalkY = yApron + 20.65;
  const catwalkZ = -98.85;
  linkGroup.add(
    nm('siloRoofCatwalkDeck', at(rbox(46.0, 0.12, 1.05, M.grating, BEVEL_PRESET.plate), -8.0, catwalkY, catwalkZ))
  );
  for (const sz of [-0.50, 0.50]) {
    linkGroup.add(
      nm('siloRoofCatwalkRail', at(rbox(46.0, 0.05, 0.05, M.safetyYel, BEVEL_PRESET.plate), -8.0, catwalkY + 1.05, catwalkZ + sz))
    );
    linkGroup.add(
      nm('siloRoofCatwalkMidRail', at(rbox(46.0, 0.04, 0.04, M.safetyYel, BEVEL_PRESET.plate), -8.0, catwalkY + 0.55, catwalkZ + sz))
    );
  }
  for (let x = -30; x <= 14; x += 4.4) {
    for (const sz of [-0.50, 0.50]) {
      linkGroup.add(
        nm('siloRoofCatwalkPost', at(rbox(0.05, 1.05, 0.05, M.darkSteel, BEVEL_PRESET.plate), x, catwalkY + 0.525, catwalkZ + sz))
      );
    }
  }

  // 3D. Jalur Muat: Reclaim Conveyor Tertutup Bawah Silo (z = -100, x = +4 .. -56) -> V_load_rise.feedIn (-56, 4.70, -101.16)
  const reclaimY = yApron + 0.65; // +4.15 m
  const reclaimLen = 60.4; // x = -56.2 .. +4.2
  const reclaimMidX = -26.0;
  linkGroup.add(
    nm('siloReclaimConveyor', at(rbox(reclaimLen, 0.56, 0.92, M.steel, BEVEL_PRESET.steel), reclaimMidX, reclaimY, -100.0))
  );
  for (let rx = -55; rx <= 3; rx += 5.8) {
    linkGroup.add(
      nm('siloReclaimPedestal', at(rbox(0.32, 0.37, 1.08, M.darkSteel, BEVEL_PRESET.steel), rx, yApron + 0.185, -100.0))
    );
  }
  // 3 corong terima tepat di bawah S_flat_1..3.bottomOutlet (x = -40.85, -18.85, +3.15; y = 4.70)
  for (const [idx, ox] of [-40.85, -18.85, 3.15].entries()) {
    linkGroup.add(
      nm(`siloReclaimHopper${idx + 1}`, at(rbox(0.96, 0.52, 0.96, M.darkSteel, BEVEL_PRESET.steel), ox, yApron + 1.08, -100.0))
    );
  }
  // Transisi tertutup dari ujung reclaim (-56, 4.15, -100) ke V_load_rise.feedIn (-56, 4.70, -101.16)
  linkGroup.add(
    nm('reclaimToLoadRiseHood', at(rbox(1.18, 1.24, 1.85, M.darkSteel, BEVEL_PRESET.steel), -56.0, yApron + 0.64, -100.6))
  );

  // 3E. Jalur Muat: Corong buang curam 63° dari TT_load_3 (-56, 7.87, -6.15) jatuh bersih ke atas L_loader.quayConveyorStub (-56, 4.70, -4.50)
  linkGroup.add(
    nm(
      'loadTowerToQuayChute',
      pipeBetween(
        new THREE.Vector3(-56.0, yApron + 4.37, -6.15),
        new THREE.Vector3(-56.0, yApron + 1.20, -4.50),
        0.34,
        M.darkSteel
      )
    )
  );
  linkGroup.add(
    nm('loadQuayChuteSkirt', at(rbox(0.92, 0.18, 0.92, M.rubber, BEVEL_PRESET.rubber), -56.0, yApron + 1.18, -4.50))
  );

  mergeStaticByMaterial(linkGroup);
  shadowAll(linkGroup);
  group.add(linkGroup);

  // 4. Tali Tambat (B.neck <-> K.chock_*) & Tali Tunda (A.towHook <-> N.towPoint) Dinamis (CatenaryCurve)
  const ropesGroup = new THREE.Group();
  ropesGroup.name = 'dynamicMooringAndTowLines';
  group.add(ropesGroup);

  const mooringPairs = [];
  const kShip = assets.K_main;
  if (kShip) {
    // 4 tali tambat utama (2 haluan, 2 buritan) dari bollard dermaga (z = -0,90 m, y = 3,82 m)
    const chockBindings = [
      { chock: 'chock_bow_1',   bollardX: 118, name: 'mooringRopeBow1' },
      { chock: 'chock_bow_2',   bollardX: 103, name: 'mooringRopeBow2' },
      { chock: 'chock_stern_1', bollardX: -118, name: 'mooringRopeStern1' },
      { chock: 'chock_stern_2', bollardX: -103, name: 'mooringRopeStern2' },
    ];
    for (const b of chockBindings) {
      if (!kShip.sockets?.[b.chock]) continue;
      const mesh = createRopeMesh(M.rope, b.name);
      ropesGroup.add(mesh);
      mooringPairs.push({
        mesh,
        type: 'mooring',
        bollardPos: new THREE.Vector3(b.bollardX, DATUM.APRON_Y + 0.32, -0.90),
        socketObj: kShip.sockets[b.chock],
      });
    }
  }

  // Tali tunda kawat baja antara Kapal Tunda A dan Tongkang N
  const aTug = assets.A_tug;
  const nBarge = assets.N_barge;
  if (aTug?.sockets?.towHook && nBarge?.sockets?.towPoint) {
    const towMesh = createRopeMesh(M.darkSteel, 'tugToBargeTowLine');
    ropesGroup.add(towMesh);
    mooringPairs.push({
      mesh: towMesh,
      type: 'tow',
      socketA: aTug.sockets.towHook,
      socketB: nBarge.sockets.towPoint,
    });
  }

  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  let lastSig = '';

  function updateRopes(force = false) {
    if (mooringPairs.length === 0) return;
    // Bangun tanda tangan posisi agar geometri tabung tidak dibangun ulang setiap frame bila diam
    let sig = '';
    for (const p of mooringPairs) {
      if (p.type === 'mooring') {
        p.socketObj.updateWorldMatrix(true, false);
        p.socketObj.getWorldPosition(tmpB);
        sig += `${tmpB.x.toFixed(2)},${tmpB.y.toFixed(2)},${tmpB.z.toFixed(2)}|`;
      } else {
        p.socketA.updateWorldMatrix(true, false);
        p.socketB.updateWorldMatrix(true, false);
        p.socketA.getWorldPosition(tmpA);
        p.socketB.getWorldPosition(tmpB);
        sig += `${tmpA.x.toFixed(2)},${tmpA.y.toFixed(2)},${tmpB.x.toFixed(2)},${tmpB.y.toFixed(2)}|`;
      }
    }
    if (!force && sig === lastSig) return;
    lastSig = sig;

    for (const p of mooringPairs) {
      if (p.type === 'mooring') {
        p.socketObj.getWorldPosition(tmpB);
        updateRopeMesh(p.mesh, p.bollardPos, tmpB, 1.03, 0.045);
      } else {
        p.socketA.getWorldPosition(tmpA);
        p.socketB.getWorldPosition(tmpB);
        updateRopeMesh(p.mesh, tmpA, tmpB, 1.06, 0.04);
      }
    }
  }

  function setWeather(rainIntensity = 0) {
    const r = THREE.MathUtils.clamp(rainIntensity, 0, 1);
    // Saat hujan/mendung, lampu sorot pelabuhan menyala penuh (0.85 -> 1.0)
    for (const key of Object.keys(extraAssets)) {
      if (key.startsWith('HM_')) {
        extraAssets[key].set('lampOn', THREE.MathUtils.lerp(0.55, 1.0, r));
      }
    }
  }

  return {
    group,
    assets: extraAssets,
    updateRopes,
    setWeather,
  };
}
