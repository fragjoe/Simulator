// Submodul Varian 1: Bak Curah Berterpal 6×4 / 10 Roda (acuan Hino 500 FM 260 JD / Volvo FMX 6×4 📐 + adaptasi Portacaba 👤).
// Fitur: bak berongga nyata, pintu belakang (tailgate) menggantung tegak, silinder hidrolik 4 tingkat bersarang eksak (R-KIN-02),
// terpal gulung anti-hujan, serta gundukan biji gandum/jagung terklip rongga bak (R-BULK-01) & aliran tuang saat jungkit!
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  decal,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createBulkCargoVolume } from '../../../komponen/bulk-cargo.js';
import { buildRollTarp, createReflectorTexture } from './cab.js';

const PI = Math.PI;
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);

export function buildTipperBody(parent, cfg, mats, { showCargo = true } = {}) {
  const {
    hingeX,       // -4.22 m
    hingeY,       // 1.34 m
    bedXMin,      // -4.45 m
    bedXMax,      // +1.55 m (panjang bak 6,00 m)
    bedW,         // 2.46 m
    bedH,         // 1.60 m (y = 1.36 .. 2.96 m)
    railZ,        // 0.44 m
    hoistBaseX,   // -1.45 m (dudukan bawah silinder miring ke depan, ratio max/min = 1.97!)
    hoistBaseY,   // 0.84 m
    hoistTopX0,   // +0.55 m (titik pasang atas di bawah bak saat tip = 0°)
  } = cfg;

  // Dudukan engsel belakang bak di atas balok sasis + dudukan trunnion clevis ber-pin nyata untuk silinder jungkit!
  const bracketG = new THREE.Group();
  for (const sz of [-railZ, +railZ]) {
    bracketG.add(nm('tipperHingeBracket', at(rbox(0.46, 0.36, 0.18, M.darkSteel, BEVEL_PRESET.steel), hingeX, hingeY - 0.16, sz)));
    // Pin engsel pendek terpisah per sisi (bukan 1 batang panjang melintang!)
    const hPin = cyl(0.052, 0.052, 0.30, M.steel, 12);
    hPin.rotation.x = PI / 2;
    bracketG.add(nm('tipperHingePin', at(hPin, hingeX, hingeY, sz)));
  }
  // Dudukan bawah silinder hidrolik (trunnion cradle): balok silang + 2 kuping clevis tegak + pin putar horizontal!
  bracketG.add(nm('hoistBaseCradle', at(rbox(0.44, 0.16, railZ * 2 + 0.04, M.darkSteel, BEVEL_PRESET.steel), hoistBaseX, hoistBaseY - 0.14, 0)));
  for (const sz of [-0.20, +0.20]) {
    bracketG.add(nm('hoistLowerClevisEar', at(rbox(0.32, 0.30, 0.08, M.darkSteel, BEVEL_PRESET.plate), hoistBaseX, hoistBaseY + 0.02, sz)));
  }
  const lowerPin = cyl(0.048, 0.048, 0.56, M.steel, 12);
  lowerPin.rotation.x = PI / 2;
  bracketG.add(nm('hoistLowerTrunnionPin', at(lowerPin, hoistBaseX, hoistBaseY, 0)));

  // Tangki oli hidrolik di samping sasis belakang kabin (di bawah depan bak)
  bracketG.add(nm('hydraulicOilTank', at(rbox(0.46, 0.44, 0.36, M.darkSteel, BEVEL_PRESET.steel), bedXMax - 0.36, 1.02, -railZ - 0.24)));
  bracketG.add(nm('hydraulicTankBracket', at(rbox(0.38, 0.22, 0.24, M.darkSteel, BEVEL_PRESET.plate), bedXMax - 0.36, 0.96, -railZ - 0.06)));
  mergeStaticByMaterial(bracketG, 'tipperHingeAssembly');
  parent.add(bracketG);

  // --- 1. Grup Bak Jungkit Berongga (`tipperBed`, berengsel di hingeX, hingeY) ---
  const bedPivot = pivot('tipperBed', hingeX, hingeY, 0);
  parent.add(bedPivot);

  // Koordinat lokal bak relatif terhadap engsel (hingeX, hingeY):
  const lxMin = bedXMin - hingeX; // -0.23 m
  const lxMax = bedXMax - hingeX; // +5.77 m
  const bedLen = lxMax - lxMin;   // 6.00 m
  const lxMid = (lxMin + lxMax) * 0.5;
  const hw = bedW * 0.5;
  const wallT = 0.11;
  const floorT = 0.14;

  const bedStatic = new THREE.Group();
  bedStatic.name = 'tipperBedStatic';

  // Balok sub-frame memanjang di bawah lantai bak
  for (const sz of [-railZ, +railZ]) {
    bedStatic.add(nm('bedSubframeRail', at(rbox(bedLen - 0.24, 0.14, 0.14, M.darkSteel, BEVEL_PRESET.plate), lxMid, 0.02, sz)));
  }
  // Lantai pelat baja bak
  bedStatic.add(nm('bedFloor', at(rbox(bedLen, floorT, bedW, mats.bed, BEVEL_PRESET.steel), lxMid, floorT * 0.5 + 0.04, 0)));

  // 2 dinding samping berongga + rel bibir atas + 4 rusuk vertikal pengaku (R-FORM-01)
  const wallH = bedH - floorT;
  const wallMidY = floorT + 0.04 + wallH * 0.5;
  for (const sz of [-1, +1]) {
    const wz = sz * (hw - wallT * 0.5);
    bedStatic.add(nm('bedSideWall', at(rbox(bedLen, wallH, wallT, mats.bed, BEVEL_PRESET.steel), lxMid, wallMidY, wz)));
    // Bibir rel atas tebal
    bedStatic.add(nm('bedTopRail', at(rbox(bedLen + 0.04, 0.12, wallT + 0.05, mats.bed, BEVEL_PRESET.steel), lxMid, bedH + 0.02, sz * (hw - wallT * 0.4))));
    // Rel bawah penguat tepi
    bedStatic.add(nm('bedBottomRail', at(rbox(bedLen, 0.14, 0.06, M.darkSteel, BEVEL_PRESET.plate), lxMid, 0.12, sz * (hw + 0.01))));
    // 4 rusuk pengaku vertikal tiap sisi
    for (let k = 0; k < 4; k++) {
      const rx = THREE.MathUtils.lerp(lxMin + 0.65, lxMax - 0.65, k / 3);
      bedStatic.add(nm('bedSideRib', at(rbox(0.11, wallH - 0.10, 0.075, mats.bed, BEVEL_PRESET.plate), rx, wallMidY, sz * (hw + 0.025))));
    }
  }

  // Dinding depan bak + kanopi pelindung atap kabin (bebas kabin di 0°..48°!)
  const frontWallH = bedH + 0.40;
  bedStatic.add(nm('bedFrontWall', at(rbox(wallT + 0.03, frontWallH, bedW, mats.bed, BEVEL_PRESET.steel), lxMax - wallT * 0.5, frontWallH * 0.5 + 0.04, 0)));
  // Kanopi pelindung atap kabin (y_world = 1.34 + 1.88 .. 1.34 + 2.00 = 3.22 .. 3.34 m, +17 cm di atas atap kabin 3.05 m!)
  bedStatic.add(nm('bedCabCanopy', at(rbox(0.82, 0.12, bedW - 0.08, mats.bed, BEVEL_PRESET.steel), lxMax + 0.34, bedH + 0.36, 0)));
  // Braket clevis atas + pin putar dudukan ujung silinder hidrolik di bawah lantai bak (jelas mekanik putarnya!)
  const hoistTopLocalX = hoistTopX0 - hingeX; // +5.14 m
  bedStatic.add(nm('hoistUpperCradle', at(rbox(0.46, 0.12, 0.56, M.darkSteel, BEVEL_PRESET.steel), hoistTopLocalX, 0.04, 0)));
  for (const sz of [-0.16, +0.16]) {
    bedStatic.add(nm('hoistUpperClevisEar', at(rbox(0.28, 0.24, 0.07, M.darkSteel, BEVEL_PRESET.plate), hoistTopLocalX, -0.06, sz)));
  }
  const upperPin = cyl(0.042, 0.042, 0.44, M.steel, 12);
  upperPin.rotation.x = PI / 2;
  bedStatic.add(nm('hoistUpperTrunnionPin', at(upperPin, hoistTopLocalX, -0.08, 0)));

  // 2 dudukan engsel sudut atas kiri & kanan di ujung belakang dinding bak (terpisah, bukan 1 batang melintang!)
  for (const sz of [-1, +1]) {
    const hz = sz * (hw - wallT * 0.45);
    bedStatic.add(nm('tailgateUpperLug', at(rbox(0.20, 0.20, 0.14, M.darkSteel, BEVEL_PRESET.plate), lxMin - 0.02, bedH - 0.02, hz)));
    // Pengunci kait mekanis bawah pintu belakang di kedua sudut bawah bak
    bedStatic.add(nm('tailgateLowerLatch', at(rbox(0.18, 0.16, 0.10, M.darkSteel, BEVEL_PRESET.plate), lxMin - 0.02, 0.22, sz * (hw - 0.04))));
  }

  mergeStaticByMaterial(bedStatic, 'tipperBed');
  bedPivot.add(bedStatic);

  // Pita reflektor merah-putih di sisi bawah bak
  const reflTex = createReflectorTexture();
  for (const sz of [-1, +1]) {
    const strip = decal(bedLen - 0.40, 0.08, reflTex, { transparent: false });
    strip.position.set(lxMid, 0.16, sz * (hw + 0.045));
    strip.rotation.y = sz > 0 ? 0 : PI;
    bedPivot.add(nm('bedReflectorStrip', strip));
  }

  // --- 2. Pintu Belakang Berengsel 2 Sudut Atas (`tipperTailgate`, 2 pin engsel pendek terpisah — 0 batang tembus!) ---
  const gatePivot = pivot('tipperTailgate', lxMin - 0.02, bedH - 0.02, 0);
  bedPivot.add(gatePivot);
  const gateH = bedH - floorT - 0.06;
  const gateG = new THREE.Group();
  gateG.add(nm('tailgatePanel', at(rbox(0.09, gateH, bedW - 0.12, mats.bed, BEVEL_PRESET.steel), -0.02, -gateH * 0.5, 0)));
  for (const gz of [-0.72, 0, +0.72]) {
    gateG.add(nm('tailgateRib', at(rbox(0.06, gateH - 0.16, 0.09, mats.bed, BEVEL_PRESET.plate), -0.08, -gateH * 0.5, gz)));
  }
  // 2 kupingan engsel & 2 pin pendek terpisah di sudut kiri & kanan atas (tidak melintang melintasi bak!)
  for (const sz of [-1, +1]) {
    const hz = sz * (hw - wallT * 0.45);
    gateG.add(nm('tailgateHingeEar', at(rbox(0.16, 0.18, 0.06, M.darkSteel, BEVEL_PRESET.plate), 0.0, 0.0, hz + sz * 0.09)));
    const gPin = cyl(0.036, 0.036, 0.24, M.steel, 10);
    gPin.rotation.x = PI / 2;
    gateG.add(nm('tailgateHingePin', at(gPin, 0, 0, hz + sz * 0.04)));
  }
  mergeStaticByMaterial(gateG, 'tipperTailgate');
  gatePivot.add(gateG);

  // --- 3. Terpal Gulung Anti-Hujan di atas Bak (`rollTarp`) ---
  const rollTarp = buildRollTarp(bedPivot, {
    xMin: lxMin + 0.04,
    xMax: lxMax - 0.12,
    yBase: bedH + 0.08,
    halfW: hw - 0.04,
    archH: 0.20,
    bowCount: 5,
    mats,
    name: 'tipperRollTarp',
  });

  // --- 4. Muatan Biji Curah Terklip Rongga Bak (`bulk-cargo.js`, R-BULK-01) + Aliran Tuang ---
  const innerLen = bedLen - wallT * 2 - 0.08;
  const innerWid = bedW - wallT * 2 - 0.04;
  const innerH = bedH - floorT - 0.06;
  const bulkCargo = createBulkCargoVolume({
    cavity: {
      height: innerH,
      xHalf: () => innerLen * 0.5,
      zHalf: () => innerWid * 0.5,
      yCeiling: () => innerH + 0.16,
    },
    material: mats.grain,
    name: 'bulkCargoPile',
    angleOfReposeDeg: 27,
    nx: 10,
    nz: 6,
    uvScale: 1.5,
  });
  bulkCargo.mesh.position.set(lxMid, floorT + 0.08, 0);
  bedPivot.add(bulkCargo.mesh);

  // Aliran tuang biji melengkung parabolik dari bibir lantai bak ke tanah (bebas palang lampu belakang & tailgate, berhenti tepat di y = 0!)
  const pourSegY = 12;
  const pourSegRing = 14;
  const pourPos = [];
  const pourUv = [];
  const pourIdx = [];
  for (let iy = 0; iy <= pourSegY; iy++) {
    const v = iy / pourSegY; // 0 = bibir bak, 1 = permukaan tanah (y = -1)
    const cx = -0.10 - 0.62 * Math.pow(v, 0.78);
    const cy = -v;
    const rx = THREE.MathUtils.lerp(0.11, 0.28, v);
    const rz = THREE.MathUtils.lerp(0.76, 0.96, v);
    for (let ir = 0; ir <= pourSegRing; ir++) {
      const u = ir / pourSegRing;
      const a = u * PI * 2;
      pourPos.push(cx + Math.cos(a) * rx, cy, Math.sin(a) * rz);
      pourUv.push(u * 2.2, v * 1.6);
    }
  }
  const stride = pourSegRing + 1;
  for (let iy = 0; iy < pourSegY; iy++) {
    for (let ir = 0; ir < pourSegRing; ir++) {
      const a = iy * stride + ir;
      const b = a + 1;
      const c = (iy + 1) * stride + ir;
      const d = c + 1;
      pourIdx.push(a, b, c, b, d, c);
    }
  }
  const pourGeo = new THREE.BufferGeometry();
  pourGeo.setAttribute('position', new THREE.Float32BufferAttribute(pourPos, 3));
  pourGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pourUv, 2));
  pourGeo.setIndex(pourIdx);
  pourGeo.computeVertexNormals();
  const pourMesh = nm('tipperCargoPour', new THREE.Mesh(pourGeo, mats.grain));
  pourMesh.position.set(hingeX, hingeY, 0);
  pourMesh.scale.set(0.01, 0.01, 0.01);
  pourMesh.visible = false;
  parent.add(pourMesh);

  // --- 5. Silinder Hidrolik Jungkit 4 Tingkat Teleskopik ber-Mata Clevis Bawah & Atas (`tipperHoistCyl`, R-KIN-02) ---
  const STAGE_LEN = 1.48;
  const stageRadii = [0.135, 0.112, 0.092, 0.074];
  const hoistStages = stageRadii.map((r, i) => {
    const geo = new THREE.CylinderGeometry(r, r, 1.0, 14);
    geo.translate(0, 0.5, 0);
    const m = nm(`tipperHoistStage_${i + 1}`, new THREE.Mesh(geo, i === 0 ? M.darkSteel : mats.chrome));
    m.castShadow = true;
    parent.add(m);
    return m;
  });
  // Mata engsel bawah (memeluk hoistLowerTrunnionPin) & mata engsel atas (memeluk hoistUpperTrunnionPin)
  const lowerEye = nm('hoistLowerEye', cyl(0.11, 0.11, 0.28, M.darkSteel, 12));
  lowerEye.rotation.x = PI / 2;
  lowerEye.position.set(hoistBaseX, hoistBaseY, 0);
  parent.add(lowerEye);
  const upperEye = nm('hoistUpperEye', cyl(0.095, 0.095, 0.22, M.darkSteel, 12));
  upperEye.rotation.x = PI / 2;
  parent.add(upperEye);

  // Socket titik terima atas bak & titik buang belakang bak
  const bedInAnchor = pivot('cargoBedInAnchor', lxMid, bedH + 0.10, 0);
  bedPivot.add(bedInAnchor);
  const bedOutAnchor = pivot('cargoDischargeOutAnchor', lxMin, floorT + 0.08, 0);
  bedPivot.add(bedOutAnchor);

  const hoistBase = new THREE.Vector3(hoistBaseX, hoistBaseY, 0);
  const _upperWorld = new THREE.Vector3();
  const _lipWorld = new THREE.Vector3();

  let tipDeg = 0;
  let cargoLvl = 0.80;
  let cargoEnabled = Boolean(showCargo);
  let lastHoistStats = { len: 0, minStageOverlap: 0 };

  const sync = () => {
    const rad = THREE.MathUtils.degToRad(tipDeg);
    bedPivot.rotation.z = rad;
    // Pintu belakang menggantung tegak lurus gravitasi saat bak naik!
    gatePivot.rotation.z = -rad;

    // Posisi dunia titik pin atas silinder (hoistTopLocalX, -0.08)
    const ux = hingeX + hoistTopLocalX * Math.cos(rad) - (-0.08) * Math.sin(rad);
    const uy = hingeY + hoistTopLocalX * Math.sin(rad) + (-0.08) * Math.cos(rad);
    _upperWorld.set(ux, uy, 0);
    upperEye.position.copy(_upperWorld);

    _vDir.subVectors(_upperWorld, hoistBase);
    const totalLen = Math.max(0.5, _vDir.length());
    const dirNorm = _vDir.clone().normalize();
    const nStages = hoistStages.length;
    const effStageLen = Math.min(STAGE_LEN, totalLen * 0.84);
    const step = (totalLen - effStageLen) / (nStages - 1);
    const overlap = effStageLen - step;
    lastHoistStats = { len: +totalLen.toFixed(3), stageLen: +effStageLen.toFixed(3), minStageOverlap: +overlap.toFixed(3) };

    for (let i = 0; i < nStages; i++) {
      const m = hoistStages[i];
      const start = i * step;
      m.position.copy(hoistBase).addScaledVector(dirNorm, start);
      m.quaternion.setFromUnitVectors(_vUp, dirNorm);
      m.scale.set(1, effStageLen, 1);
    }

    // Muatan biji di dalam bak
    bulkCargo.setLevel(cargoEnabled ? cargoLvl : 0);

    // Aliran tuang biji melengkung dari bibir lantai belakang bak saat jungkit > 16°
    const pouring = cargoEnabled && tipDeg > 16 && cargoLvl > 0.04;
    pourMesh.visible = pouring;
    if (pouring) {
      const lx = hingeX + (lxMin + 0.08) * Math.cos(rad) - (floorT + 0.12) * Math.sin(rad);
      const ly = hingeY + (lxMin + 0.08) * Math.sin(rad) + (floorT + 0.12) * Math.cos(rad);
      _lipWorld.set(lx, Math.max(0.25, ly), 0);
      pourMesh.position.copy(_lipWorld);
      const flowScale = THREE.MathUtils.clamp((tipDeg - 16) / 28, 0.35, 1.0) * Math.sqrt(cargoLvl);
      pourMesh.scale.set(0.95, Math.max(0.2, _lipWorld.y - 0.01), flowScale);
    } else {
      pourMesh.position.set(hingeX, hingeY, 0);
      pourMesh.scale.set(0.01, 0.01, 0.01);
    }
  };

  sync();

  return {
    bedPivot,
    gatePivot,
    hoistStages,
    bedInAnchor,
    bedOutAnchor,
    applyTip: (deg) => {
      tipDeg = THREE.MathUtils.clamp(deg, 0, 48);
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
      tipDeg,
      cargoLvl,
      pouring: cargoEnabled && tipDeg > 16 && cargoLvl > 0.04,
      hoist: lastHoistStats,
    }),
  };
}
