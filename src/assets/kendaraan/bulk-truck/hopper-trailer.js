// Submodul Varian 2: Trailer Hopper Biji Tertutup 40 ft (acuan Timpte Super Hopper / Wilson Pacesetter 40 ft 📐).
// Fitur: sendi belok fifth-wheel ±35° (bebas kabin & spakbor traktor R-COLL-03), 2 corong bongkar bawah (ground clearance 0,68 m)
// ber-pintu geser + engkol & aliran tuang, kaki penyangga (landing gear) 2 fase (R-KIN-02), tangga belakang, terpal gulung,
// 8 ban ganda tandem trailer (InstancedMesh), serta 2 kompartemen biji curah terklip rongga (R-BULK-01)!
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  pipeBetween,
  applyBoxUV,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  decal,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createBulkCargoVolume } from '../../../komponen/bulk-cargo.js';
import { createWheelSet, buildRollTarp, buildCurvedTandemFender, createReflectorTexture, createBogie, WHEEL_R, FIFTH_PITCH_DY } from './cab.js';

const PI = Math.PI;

// Geometri piramida terpancung berongga (corong bawah hopper miring ~38°, winding 100% keluar).
function buildHopperBowlMesh(lenTop, widTop, lenBot, widBot, height, mat) {
  const ax = lenTop * 0.5;
  const az = widTop * 0.5;
  const bx = lenBot * 0.5;
  const bz = widBot * 0.5;
  const t0 = [-ax, height, -az], t1 = [+ax, height, -az], t2 = [+ax, height, +az], t3 = [-ax, height, +az];
  const b0 = [-bx, 0, -bz], b1 = [+bx, 0, -bz], b2 = [+bx, 0, +bz], b3 = [-bx, 0, +bz];
  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad(b0, b1, t1, t0);
  quad(b1, b2, t2, t1);
  quad(b2, b3, t3, t2);
  quad(b3, b0, t0, t3);
  quad(b0, b3, b2, b1); // dasar mulut bawah
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  applyBoxUV(geo, mat.userData?.uvScale ?? 2.0);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Batas angguk trailer di fifth wheel (❓ asumsi: fifth wheel umum bisa ±15°; di sini dibatasi ±4° karena pelat
// kingpin hanya ±8 cm di atas spakbor tandem traktor (R-COLL-03); puncak/kaki ramp 5 % hanya butuh ±2,9°).
export const TRAILER_PITCH_MAX = 4;

export function buildHopperTrailer(parent, cfg, mats, { showCargo = true, fifthTilt = null } = {}) {
  const {
    fifthX,       // +2.75 m (pusat kingpin di atas fifth wheel traktor)
    fifthY,       // 1.24 m
    bodyW,        // 2.48 m (lebar jalan raya nyata 2,50 m 📐)
    tubYBot,      // 1.56 m (dasar dinding tegak bodi hopper)
    tubYTop,      // 3.24 m (bibir atas dinding; + terpal arch 0.21 m -> total 3.45 m!)
    hopperBotY,   // 0.68 m (ground clearance 27 in di bawah pintu corong 📐)
  } = cfg;

  // Pivot utama trailer tepat di kingpin fifth wheel!
  // Koordinat lokal trailer: x = 0 di kingpin; muka depan di +1.20 m, ekor belakang di -11.00 m (total 12.20 m = 40 ft 📐)
  const trailerPivot = pivot('hopperTrailer', fifthX, 0, 0);
  // Belok (yaw) di kingpin lalu angguk (pitch) di sumbu lintang trailer: urutan YZX = yaw di rangka traktor,
  // angguk di rangka trailer yang sudah berbelok (R-KIN-01: pivot di engsel nyata fifth wheel).
  trailerPivot.rotation.order = 'YZX';
  parent.add(trailerPivot);
  const pitchAxisY = fifthY + FIFTH_PITCH_DY; // sumbu angguk = pin trunnion fifth wheel (sama dengan cab.js)
  const _q = new THREE.Quaternion();
  const _axis = new THREE.Vector3();

  const txMax = +1.20;
  const txMin = -11.00;
  const trailerLen = txMax - txMin; // 12.20 m (40 ft)
  const txMid = (txMin + txMax) * 0.5;
  const hw = bodyW * 0.5;
  const wallT = 0.09;
  const tubH = tubYTop - tubYBot; // 1.68 m
  const tubMidY = (tubYBot + tubYTop) * 0.5;

  const trailerStatic = new THREE.Group();
  trailerStatic.name = 'hopperTrailerStatic';

  // --- 1. Pelat Leher Kingpin & Rangka Bawah Trailer ---
  trailerStatic.add(nm('trailerKingpinPlate', at(rbox(2.10, 0.22, bodyW - 0.14, M.darkSteel, BEVEL_PRESET.steel), 0.15, fifthY + 0.13, 0)));
  trailerStatic.add(nm('trailerKingpin', at(cyl(0.08, 0.08, 0.16, M.steel, 12), 0, fifthY - 0.04, 0)));
  // 2 balok longitudinal penopang sisi bawah tub & rangka tandem belakang
  for (const sz of [-hw + 0.10, +hw - 0.10]) {
    trailerStatic.add(nm('trailerSideSill', at(rbox(trailerLen, 0.18, 0.14, M.darkSteel, BEVEL_PRESET.steel), txMid, tubYBot - 0.06, sz)));
  }

  // --- 2. Bodi Dinding Tinggi Aluminium Berongga + 12 Rusuk Vertikal & Sekat Tengah ---
  for (const sz of [-1, +1]) {
    trailerStatic.add(nm('hopperSideWall', at(rbox(trailerLen, tubH, wallT, mats.hopperBody, BEVEL_PRESET.steel), txMid, tubMidY, sz * (hw - wallT * 0.5))));
    trailerStatic.add(nm('hopperTopRail', at(rbox(trailerLen + 0.04, 0.10, wallT + 0.04, M.steel, BEVEL_PRESET.plate), txMid, tubYTop, sz * (hw - wallT * 0.45))));
    // 11 rusuk pengaku vertikal khas Timpte/Wilson
    for (let k = 0; k < 11; k++) {
      const rx = THREE.MathUtils.lerp(txMin + 0.55, txMax - 0.55, k / 10);
      trailerStatic.add(nm('hopperSideRib', at(rbox(0.08, tubH - 0.08, 0.055, M.steel, { bevel: 0.004, seg: 1 }), rx, tubMidY, sz * (hw + 0.015))));
    }
  }
  // Dinding depan, dinding belakang, sekat tengah, dan dek depan-belakang rapat menyambung bibir 2 corong bawah (0 celah!)
  const dividerX = -5.30;
  trailerStatic.add(nm('hopperFrontWall', at(rbox(wallT, tubH, bodyW, mats.hopperBody, BEVEL_PRESET.steel), txMax - wallT * 0.5, tubMidY, 0)));
  trailerStatic.add(nm('hopperRearWall', at(rbox(wallT, tubH, bodyW, mats.hopperBody, BEVEL_PRESET.steel), txMin + wallT * 0.5, tubMidY, 0)));
  trailerStatic.add(nm('hopperCenterDivider', at(rbox(0.12, tubH * 0.86, bodyW - wallT * 2, M.steel, BEVEL_PRESET.plate), dividerX, tubYBot + tubH * 0.43, 0)));
  // Dek depan (-2.52..+1.16) & dek belakang (-10.96..-8.08) bertemu rapat 0 celah ke bibir 2 corong bawah!
  trailerStatic.add(nm('hopperFrontSlopeDeck', at(rbox(3.68, 0.12, bodyW - wallT * 2 + 0.04, M.darkSteel, BEVEL_PRESET.plate), -0.68, tubYBot + 0.06, 0)));
  trailerStatic.add(nm('hopperRearSlopeDeck', at(rbox(2.88, 0.12, bodyW - wallT * 2 + 0.04, M.darkSteel, BEVEL_PRESET.plate), -9.52, tubYBot + 0.06, 0)));

  // --- 3. Dua Corong Bongkar Bawah (Twin Hoppers, sudut ~38°, clearance 0,68 m 📐, rapat 0 celah ke dek & dinding!) ---
  const hopperCenters = [-3.90, -6.70]; // [-5.30..-2.50] & [-8.10..-5.30] -> 0 celah ke dek depan/belakang & divider!
  const bowlH = tubYBot - hopperBotY; // 0.88 m
  const trapGates = [];
  const pourMeshes = [];

  for (let i = 0; i < hopperCenters.length; i++) {
    const hx = hopperCenters[i];
    const bowl = buildHopperBowlMesh(2.80, bodyW - wallT * 2 + 0.04, 0.92, 0.86, bowlH + 0.04, mats.hopperBody);
    bowl.position.set(hx, hopperBotY, 0);
    trailerStatic.add(nm(`hopperBowl_${i + 1}`, bowl));

    // Flens mulut bawah corong & rel geser pintu
    trailerStatic.add(nm(`hopperOutletFrame_${i + 1}`, at(rbox(1.04, 0.09, 0.98, M.darkSteel, BEVEL_PRESET.plate), hx, hopperBotY, 0)));

    // Boks gir pintu corong + poros engkol + roda engkol manual di sisi kanan (+Z)
    trailerStatic.add(nm('hopperGearbox', at(rbox(0.22, 0.18, 0.18, M.castIron, BEVEL_PRESET.plate), hx, hopperBotY + 0.06, +0.52)));
    trailerStatic.add(pipeBetween(new THREE.Vector3(hx, hopperBotY + 0.06, +0.52), new THREE.Vector3(hx, hopperBotY + 0.06, +hw - 0.06), 0.025, M.steel, 'hopperCrankShaft', 6));
    const crankWheel = cyl(0.16, 0.16, 0.04, M.darkSteel, 12);
    crankWheel.rotation.x = PI / 2;
    trailerStatic.add(nm('hopperCrankWheel', at(crankWheel, hx, hopperBotY + 0.06, +hw - 0.02)));

    // Pintu geser bawah (joint hopperGate, bergeser sepanjang X)
    const gate = nm(`hopperTrapGate_${i + 1}`, at(rbox(0.94, 0.055, 0.88, M.steel, BEVEL_PRESET.plate), hx, hopperBotY - 0.045, 0));
    gate.userData.baseX = hx;
    trailerPivot.add(gate);
    trapGates.push(gate);

    // Aliran tuang biji vertikal ke lubang terima bawah (berhenti tepat di y = 0.02 m!)
    const pGeo = new THREE.CylinderGeometry(0.28, 0.44, hopperBotY - 0.04, 10, 1, true);
    pGeo.translate(0, -(hopperBotY - 0.04) * 0.5, 0);
    const pMesh = nm(`hopperCargoPour_${i + 1}`, new THREE.Mesh(pGeo, mats.grain));
    pMesh.position.set(hx, hopperBotY - 0.02, 0);
    pMesh.visible = false;
    trailerPivot.add(pMesh);
    pourMeshes.push(pMesh);
  }

  // --- 4. Rangka Tandem Belakang Trailer (menempel rapat 0 celah ke dek belakang!), Spakbor ber-braket, Tangga & Platform ---
  const trailerAxles = [-9.25, -10.57];
  // Bogie tandem trailer: gandar & pegas suspensi mengayun di trunnion tengah pegas (x = -9,91, y = 0,86)
  const trailerBogie = createBogie('trailerBogie', -9.91, 0.86);
  const tBogieSt = new THREE.Group();
  for (const sz of [-0.46, +0.46]) {
    trailerStatic.add(nm('trailerRearSubframe', at(rbox(2.72, 0.44, 0.14, M.darkSteel, BEVEL_PRESET.steel), -9.90, 1.38, sz)));
    // Pegas suspensi menghubungkan gardan tandem ke subframe (0 melayang!)
    tBogieSt.add(nm('trailerSuspensionBeam', at(rbox(1.56, 0.54, 0.12, M.darkSteel, BEVEL_PRESET.plate), 0, 0, sz)));
  }
  for (const rx of trailerAxles) {
    tBogieSt.add(nm('trailerAxleBeam', at(rbox(0.16, 0.16, 1.50, M.darkSteel, BEVEL_PRESET.plate), rx + 9.91, WHEEL_R - 0.86, 0)));
  }
  mergeStaticByMaterial(tBogieSt, 'trailerBogie');
  trailerBogie.group.add(tBogieSt);
  trailerPivot.add(trailerBogie.group);
  // Spakbor tandem LENGKUNG asli + 3 batang braket ke subframe + mudflap karet
  for (const sz of [-1, +1]) {
    const fender = buildCurvedTandemFender(-10.57, -9.25, WHEEL_R, 0.68, M.darkSteel);
    trailerStatic.add(nm('trailerMudguard', at(fender, 0, 0, sz * 0.88)));
    trailerStatic.add(nm('trailerMudflap', at(rbox(0.03, 0.56, 0.62, M.rubber, { bevel: 0.005, seg: 1 }), -11.22, 0.68, sz * 0.88)));
    for (const bx of [-10.88, -9.91, -8.92]) {
      trailerStatic.add(pipeBetween(new THREE.Vector3(bx, 1.24, sz * 0.46), new THREE.Vector3(bx, 1.18, sz * 1.10), 0.025, M.darkSteel, 'trailerMudguardBracket', 6));
    }
  }
  // Bumper belakang (ICC underride bar) & palang dudukan lampu belakang penuh selebar trailer (0 lampu menggantung!)
  trailerStatic.add(nm('trailerRearBumper', at(rbox(0.14, 0.20, bodyW - 0.12, M.darkSteel, BEVEL_PRESET.steel), txMin - 0.06, 0.62, 0)));
  trailerStatic.add(nm('trailerLampValance', at(rbox(0.16, 0.24, bodyW - 0.08, M.darkSteel, BEVEL_PRESET.steel), txMin + 0.02, 1.40, 0)));
  for (const sz of [-0.52, +0.52]) {
    trailerStatic.add(nm('trailerBumperStrut', at(rbox(0.12, 0.94, 0.10, M.darkSteel, BEVEL_PRESET.plate), txMin + 0.04, 1.10, sz)));
  }
  for (const sz of [-1, +1]) {
    const lz = sz * (hw - 0.30);
    trailerStatic.add(nm('trailerLampBox', at(rbox(0.08, 0.18, 0.46, M.castIron, BEVEL_PRESET.plate), txMin - 0.06, 1.40, lz)));
    trailerPivot.add(nm('trailerTaillamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.24), mats.taillamp), txMin - 0.105, 1.40, lz - sz * 0.06)));
    trailerPivot.add(nm('trailerTurnLamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.12), mats.amberLight), txMin - 0.105, 1.40, lz + sz * 0.13)));
  }

  // Tangga naik belakang di sisi kiri (z = -0.62..-0.22) & platform intip di sisi kanan (z = +0.06..+1.06) -> 0 tabrak tangga-platform!
  const ladX = txMin - 0.16;
  const ladZ0 = -0.62;
  const ladZ1 = -0.22;
  for (const sz of [ladZ0, ladZ1]) {
    trailerStatic.add(pipeBetween(new THREE.Vector3(ladX, 0.72, sz), new THREE.Vector3(ladX, tubYTop + 0.18, sz), 0.020, M.steel, 'trailerLadderRail', 6));
  }
  for (let ly = 0.92; ly <= tubYTop - 0.12; ly += 0.32) {
    trailerStatic.add(pipeBetween(new THREE.Vector3(ladX, ly, ladZ0), new THREE.Vector3(ladX, ly, ladZ1), 0.015, M.steel, 'trailerLadderRung', 5));
    if (Math.abs((ly - 0.92) % 0.96) < 0.33) {
      for (const sz of [ladZ0, ladZ1]) {
        trailerStatic.add(pipeBetween(new THREE.Vector3(ladX, ly, sz), new THREE.Vector3(txMin + 0.02, ly, sz), 0.018, M.darkSteel, 'trailerLadderStand', 5));
      }
    }
  }
  // Platform intip atas di sebelah kanan tangga (bersih 28 cm dari rel tangga!) + pagar pegangan
  trailerStatic.add(nm('trailerTopPlatform', at(rbox(0.46, 0.06, 1.04, M.grating, { bevel: 0.004, seg: 1 }), txMin - 0.22, tubYTop - 0.56, +0.58)));
  for (const sz of [+0.14, +1.00]) {
    trailerStatic.add(pipeBetween(new THREE.Vector3(txMin - 0.42, tubYTop - 0.58, sz), new THREE.Vector3(txMin + 0.02, tubYTop - 1.02, sz), 0.025, M.darkSteel, 'trailerPlatformBrace', 6));
  }

  // Dudukan atas kaki penyangga trailer (x_local = -2.35 m -> bersih penuh dari spakbor traktor saat belok ±35°!) + balok silang rapat ke dek!
  const lgX = -2.35;
  const lgZ = 0.88;
  trailerStatic.add(nm('landingGearCrossBeam', at(rbox(0.28, 0.16, bodyW - 0.16, M.darkSteel, BEVEL_PRESET.steel), lgX, tubYBot - 0.04, 0)));
  for (const sz of [-lgZ, +lgZ]) {
    trailerStatic.add(nm('landingGearUpper', at(rbox(0.18, 1.04, 0.18, M.darkSteel, BEVEL_PRESET.steel), lgX, tubYBot - 0.50, sz)));
  }
  trailerStatic.add(pipeBetween(new THREE.Vector3(lgX, tubYBot - 0.82, -lgZ), new THREE.Vector3(lgX, tubYBot - 0.16, +lgZ), 0.032, M.darkSteel, 'landingGearBrace', 6));
  trailerStatic.add(pipeBetween(new THREE.Vector3(lgX, tubYBot - 0.16, -lgZ), new THREE.Vector3(lgX, tubYBot - 0.82, +lgZ), 0.032, M.darkSteel, 'landingGearBrace', 6));

  mergeStaticByMaterial(trailerStatic, 'hopperTrailerStatic');
  trailerPivot.add(trailerStatic);

  // Pita reflektor samping sepanjang bodi trailer
  const reflTex = createReflectorTexture();
  for (const sz of [-1, +1]) {
    const strip = decal(trailerLen - 0.6, 0.08, reflTex, { transparent: false });
    strip.position.set(txMid, tubYBot - 0.04, sz * (hw + 0.025));
    strip.rotation.y = sz > 0 ? 0 : PI;
    trailerPivot.add(nm('trailerReflectorStrip', strip));
  }

  // --- 5. Kaki Penyangga Teleskopik Bawah (Landing Gear 2 Fase, R-KIN-02) ---
  // Saat landingGear = 0: sepatu terlipat di y = 0.46 m (aman di jalan). Saat = 1: sepatu menapak tepat y = 0.000 m!
  const lgLowerG = pivot('trailerLandingGear', lgX, 0.46, 0);
  const lgSt = new THREE.Group();
  for (const sz of [-lgZ, +lgZ]) {
    lgSt.add(nm('landingGearLeg', at(rbox(0.13, 0.78, 0.13, M.steel, BEVEL_PRESET.plate), 0, 0.42, sz)));
    lgSt.add(nm('landingGearShoe', at(rbox(0.32, 0.07, 0.30, M.darkSteel, BEVEL_PRESET.plate), 0, 0.035, sz)));
  }
  mergeStaticByMaterial(lgSt, 'trailerLandingGear');
  lgLowerG.add(lgSt);
  trailerPivot.add(lgLowerG);

  // --- 6. Terpal Gulung Anti-Hujan di atas Trailer (`hopperRollTarp`) ---
  const rollTarp = buildRollTarp(trailerPivot, {
    xMin: txMin + 0.08,
    xMax: txMax - 0.08,
    yBase: tubYTop + 0.05,
    halfW: hw - 0.04,
    archH: 0.20,
    bowCount: 8,
    mats,
    name: 'hopperRollTarp',
  });

  // --- 7. 2 Kompartemen Biji Curah Terklip Rongga (`bulk-cargo.js`, R-BULK-01) ---
  const innerWid = bodyW - wallT * 2 - 0.04;
  const innerH = tubH - 0.16;
  const compartments = [
    { name: 'hopperCargoFront', xMid: -2.05, len: 6.20 },
    { name: 'hopperCargoRear', xMid: -8.10, len: 5.45 },
  ];
  const cargoVolumes = compartments.map((c) => {
    const v = createBulkCargoVolume({
      cavity: {
        height: innerH,
        xHalf: () => c.len * 0.5,
        zHalf: () => innerWid * 0.5,
        yCeiling: () => innerH + 0.14,
      },
      material: mats.grain,
      name: c.name,
      angleOfReposeDeg: 27,
      nx: 8,
      nz: 6,
      uvScale: 1.5,
    });
    v.mesh.position.set(c.xMid, tubYBot + 0.10, 0);
    trailerPivot.add(v.mesh);
    return v;
  });

  // --- 8. 8 Roda Tandem Belakang Trailer dalam InstancedMesh (`R-PERF-01`) ---
  const trailerWheels = [];
  for (const rx of trailerAxles) {
    trailerWheels.push({ x: rx, z: -0.875, dual: true, steerable: false, bogie: trailerBogie });
    trailerWheels.push({ x: rx, z: +0.875, dual: true, steerable: false, bogie: trailerBogie });
  }
  const wheelSet = createWheelSet(trailerPivot, trailerWheels, 'trailerWheel');

  // Socket titik terima atas & titik buang bawah
  const bedInAnchor = pivot('cargoBedInAnchor', txMid, tubYTop + 0.08, 0);
  trailerPivot.add(bedInAnchor);
  const bedOutAnchor = pivot('cargoDischargeOutAnchor', (hopperCenters[0] + hopperCenters[1]) * 0.5, hopperBotY, 0);
  trailerPivot.add(bedOutAnchor);

  let gateFrac = 0;
  let cargoLvl = 0.80;
  let cargoEnabled = Boolean(showCargo);
  let artDeg = 0;
  let pitchDeg = 0; // + = ekor trailer turun (puncak ramp), - = ekor naik (kaki ramp)
  let lgFrac = 0;

  const sync = () => {
    const pitchRad = THREE.MathUtils.degToRad(pitchDeg);
    trailerPivot.rotation.set(0, THREE.MathUtils.degToRad(artDeg), pitchRad);
    // Putar di sekitar sumbu angguk (x = fifthX, y = pitchAxisY), bukan di y = 0: posisi = P + A − R·A
    _q.setFromEuler(trailerPivot.rotation);
    _axis.set(0, pitchAxisY, 0).applyQuaternion(_q);
    trailerPivot.position.set(fifthX - _axis.x, pitchAxisY - _axis.y, -_axis.z);
    if (fifthTilt) fifthTilt.rotation.z = pitchRad;
    // Landing gear: 0 = terlipat di y = 0.46 m; 1 = sepatu menapak tepat y = 0.000 m!
    lgLowerG.position.y = THREE.MathUtils.lerp(0.46, 0.0, lgFrac);

    // 2 pintu geser corong bawah + aliran tuang biji
    const pouring = cargoEnabled && gateFrac > 0.10 && cargoLvl > 0.04;
    for (let i = 0; i < trapGates.length; i++) {
      const g = trapGates[i];
      g.position.x = g.userData.baseX - gateFrac * 0.88;
      const pm = pourMeshes[i];
      pm.visible = pouring;
      if (pouring) {
        const s = THREE.MathUtils.clamp(gateFrac, 0.2, 1.0) * Math.sqrt(cargoLvl);
        pm.scale.set(s, 1, s);
      }
    }

    for (const cv of cargoVolumes) {
      cv.setLevel(cargoEnabled ? cargoLvl : 0);
    }
  };

  sync();

  return {
    trailerPivot,
    lgLowerG,
    wheelSet,
    bedInAnchor,
    bedOutAnchor,
    applyGate: (v) => {
      gateFrac = THREE.MathUtils.clamp(v, 0, 1);
      sync();
    },
    applyArticulation: (deg) => {
      artDeg = THREE.MathUtils.clamp(deg, -35, 35);
      sync();
    },
    applyPitch: (deg) => {
      pitchDeg = THREE.MathUtils.clamp(deg, -TRAILER_PITCH_MAX, TRAILER_PITCH_MAX);
      sync();
    },
    // Data geometri untuk menapakkan trailer di permukaan miring (dipakai aset lain, mis. W jembatan timbang)
    pitchAxis: { x: fifthX, y: pitchAxisY },
    axlesLocal: trailerAxles.slice(),
    trailerBogie,
    applyLandingGear: (v) => {
      lgFrac = THREE.MathUtils.clamp(v, 0, 1);
      sync();
    },
    applyTarp: (v) => rollTarp.setOpen(v),
    applyCargo: (v) => {
      cargoLvl = THREE.MathUtils.clamp(v, 0, 1);
      sync();
    },
    setCargoVisible: (vis) => {
      cargoEnabled = Boolean(vis);
      sync();
    },
    getState: () => ({
      gateFrac,
      cargoLvl,
      artDeg,
      pitchDeg,
      lgFrac,
      pouring: cargoEnabled && gateFrac > 0.10 && cargoLvl > 0.04,
    }),
  };
}
