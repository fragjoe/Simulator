// Submodul kepala putar (slewTurret), boom kantilever teleskopik, kereta probe, tabung probe & selang vakum GP.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  BEVEL_PRESET, rbox, cyl, gussetPlate, pipeBetween,
  arcSeg, at, nm, pivot, mergeStaticByMaterial,
} from '../../../core/helpers.js';

export function buildBoom(spec, mats) {
  const { mastHeight, reachMax, probeLength } = spec;
  const { primaryMat, stainlessMat } = mats;

  // Pivot putar boom di puncak mastColumn (0, mastHeight, 0) [📐]
  const slewPivot = pivot('slewTurret', 0, mastHeight, 0);

  // 1. Kepala putar (slewTurret) + boom luar berongga (boomOuter) [📐]
  const outerGrp = new THREE.Group();
  outerGrp.name = 'boomOuter';

  // Bantalan putar (slewing ring) + motor putar hidrolik
  outerGrp.add(nm('slewBearing', at(cyl(0.24, 0.24, 0.14, M.darkSteel), 0, -0.07, 0)));
  outerGrp.add(nm('slewHousing', at(rbox(0.42, 0.34, 0.48, M.darkSteel, BEVEL_PRESET.steel), 0, -0.03, 0)));
  outerGrp.add(nm('slewDriveMotor', at(cyl(0.085, 0.085, 0.26, M.castIron), 0.22, -0.22, -0.04)));

  // Port sambungan vakum di puncak turret (titik pangkal selang vakum fleksibel)
  const hoseStart = new THREE.Vector3(0, 0.34, -0.22);
  outerGrp.add(nm('turretSwivelPort', at(cyl(0.052, 0.058, 0.24, stainlessMat), 0, 0.22, -0.22)));
  outerGrp.add(pipeBetween(
    new THREE.Vector3(0, 0.12, -0.22),
    new THREE.Vector3(0.10, -0.32, -0.255),
    0.036, stainlessMat, 'turretVacuumBridge'
  ));

  // Rangka boom luar (profil kotak berongga agar boomInner meluncur mulus di dalamnya, R-KIN-02) [📐]
  // Elevasi bawah boomOuter: y_local = -0.20 => world y = mastHeight - 0.20 = boomClearY (4.40 m / 4.80 m)
  const isLong = reachMax > 4.6;
  const outerBackZ = isLong ? -0.75 : -0.58;
  const outerFrontZ = isLong ? 3.25 : 2.68;
  const outerLen = outerFrontZ - outerBackZ;
  const outerMidZ = (outerBackZ + outerFrontZ) / 2;
  const boomCy = -0.06;
  const outerW = 0.24;
  const outerH = 0.28;
  const wallT = 0.024;

  // Pelat atas, bawah, kiri, kanan membentuk tabung kotak berongga
  outerGrp.add(nm('boomOuterTop', at(rbox(outerW, wallT, outerLen, primaryMat, BEVEL_PRESET.structural), 0, boomCy + outerH / 2 - wallT / 2, outerMidZ)));
  outerGrp.add(nm('boomOuterBottom', at(rbox(outerW, wallT, outerLen, primaryMat, BEVEL_PRESET.structural), 0, boomCy - outerH / 2 + wallT / 2, outerMidZ)));
  for (const sx of [-1, 1]) {
    outerGrp.add(nm('boomOuterSide', at(
      rbox(wallT, outerH - 2 * wallT + 0.008, outerLen, primaryMat, BEVEL_PRESET.steel),
      sx * (outerW / 2 - wallT / 2), boomCy, outerMidZ
    )));
  }
  // Tutup belakang + blok penyeimbang ekor
  outerGrp.add(nm('boomRearCap', at(rbox(outerW + 0.04, outerH + 0.04, 0.14, M.darkSteel, BEVEL_PRESET.steel), 0, boomCy, outerBackZ - 0.04)));
  // Krah pemandu geser (wear pad collar) di mulut depan boomOuter
  outerGrp.add(nm('boomFrontCollar', at(rbox(outerW + 0.03, 0.032, 0.12, M.darkSteel, BEVEL_PRESET.plate), 0, boomCy + outerH / 2 + 0.006, outerFrontZ - 0.06)));
  outerGrp.add(nm('boomFrontCollar', at(rbox(outerW + 0.03, 0.032, 0.12, M.darkSteel, BEVEL_PRESET.plate), 0, boomCy - outerH / 2 - 0.006, outerFrontZ - 0.06)));

  // Penyangga segitiga bawah antara kepala putar & boom luar
  for (const sx of [-0.09, 0.09]) {
    const brace = gussetPlate(0.88, 0.42, 0.02, primaryMat);
    brace.position.set(sx, boomCy - outerH / 2, 0.18);
    brace.rotation.set(Math.PI, -Math.PI / 2, 0);
    outerGrp.add(nm('boomKneeBrace', brace));
  }

  mergeStaticByMaterial(outerGrp, 'boomOuter', { recursive: true });
  slewPivot.add(outerGrp);

  // 2. Boom teleskopik dalam (boomInner) & kereta probe (probeCarriage) [📐]
  // carriagePivot bergerak sepanjang sumbu +Z lokal oleh joint trolleyReach (1.80..4.40 / 5.20 m)
  const carriagePivot = pivot('probeCarriage', 0, 0, 0);
  const carriageGrp = new THREE.Group();
  carriageGrp.name = 'boomInner';

  // Panjang boomInner dipilih agar selalu tetap masuk >= 0.50 m di dalam boomOuter dan tidak tembus belakang
  const innerLen = isLong ? 2.45 : 2.25;
  carriageGrp.add(nm('boomInnerBeam', at(
    rbox(0.17, 0.20, innerLen, M.darkSteel, BEVEL_PRESET.steel),
    0, boomCy, -innerLen / 2
  )));
  // Strip rel pemandu geser atas-bawah
  carriageGrp.add(nm('boomSlideRail', at(rbox(0.08, 0.016, innerLen - 0.12, M.steel, BEVEL_PRESET.plate), 0, boomCy + 0.105, -innerLen / 2)));

  // Rumah kereta penggerak vertikal di ujung depan boomInner (z = 0 pada carriagePivot)
  const guideBotY = -0.46; // world y = 4.14 m (standar) / 4.54 m (ganda), lega di atas truk 3.52 m
  const guideTopY = 1.56;
  const guideH = guideTopY - guideBotY;
  carriageGrp.add(nm('carriageHead', at(rbox(0.32, 0.36, 0.34, M.darkSteel, BEVEL_PRESET.steel), 0, boomCy, 0)));
  // Dua tiang rel pemandu vertikal + palang puncak + silinder penggerak hidrolik
  for (const sx of [-0.11, 0.11]) {
    carriageGrp.add(nm('probeGuideRail', at(cyl(0.022, 0.022, guideH, M.steel), sx, guideBotY + guideH / 2, 0)));
  }
  carriageGrp.add(nm('carriageTopBridge', at(rbox(0.28, 0.06, 0.16, M.darkSteel, BEVEL_PRESET.plate), 0, guideTopY, 0)));
  carriageGrp.add(nm('carriageLowerGuide', at(rbox(0.28, 0.08, 0.18, M.darkSteel, BEVEL_PRESET.plate), 0, guideBotY, 0)));
  carriageGrp.add(nm('plungeCylinder', at(cyl(0.036, 0.036, guideH - 0.16, primaryMat), 0, guideBotY + guideH / 2, -0.09)));

  mergeStaticByMaterial(carriageGrp, 'probeCarriage', { recursive: true });
  carriagePivot.add(carriageGrp);
  slewPivot.add(carriagePivot);

  // 3. Tabung probe vakum baja tahan karat (probeSpear, Ø 65 mm x 2.15 / 2.30 m) [📐]
  // Saat parkir (probePlunge = 0): ujung bawah di y_local = -0.70 => world y = 3.90 m (standar) / 4.30 m (ganda)
  const tipParkY = -0.70;
  const probePivot = pivot('probeSpear', 0, 0, 0);
  const spearGrp = new THREE.Group();
  spearGrp.name = 'probeSpearBody';

  const spearR = 0.0325; // 📐 Ø 65 mm
  const coneH = 0.14;
  const shaftH = probeLength - coneH;
  // Ujung kerucut runcing di bawah (y = tipParkY .. tipParkY + coneH)
  spearGrp.add(nm('probeTipCone', at(cyl(spearR, 0.004, coneH, stainlessMat), 0, tipParkY + coneH / 2, 0)));
  // Tabung utama baja tahan karat
  spearGrp.add(nm('probeTube', at(cyl(spearR, spearR, shaftH, stainlessMat), 0, tipParkY + coneH + shaftH / 2, 0)));
  // Cincin lubang kompartemen pengambil biji (compartment slots)
  for (let i = 0; i < 6; i++) {
    const sy = tipParkY + 0.28 + i * 0.26;
    if (sy < tipParkY + probeLength - 0.25) {
      spearGrp.add(nm('probeSlotRing', at(cyl(spearR + 0.003, spearR + 0.003, 0.045, M.darkSteel), 0, sy, 0)));
    }
  }
  // Klem sled penggerak yang menempel pada rel pemandu + leher angsa (gooseneck) puncak probe
  const spearTopY = tipParkY + probeLength;
  spearGrp.add(nm('probeDriveYoke', at(rbox(0.26, 0.07, 0.14, M.darkSteel, BEVEL_PRESET.plate), 0, spearTopY - 0.06, -0.02)));
  spearGrp.add(nm('probeGooseneck', at(cyl(0.036, 0.040, 0.16, stainlessMat), 0, spearTopY + 0.08, 0)));

  mergeStaticByMaterial(spearGrp, 'probeSpear', { recursive: true });
  probePivot.add(spearGrp);
  carriagePivot.add(probePivot);

  // 4. Selang vakum fleksibel hitam (vacuumHose) — diperbarui dinamis mengikuti trolleyReach & probePlunge [📐]
  const hoseR = 0.034;
  const hoseRadial = arcSeg(hoseR);
  const hoseMesh = new THREE.Mesh(new THREE.BufferGeometry(), M.rubber);
  hoseMesh.name = 'vacuumHose';
  hoseMesh.castShadow = true;
  hoseMesh.receiveShadow = true;
  slewPivot.add(hoseMesh);

  function updateHose(reach, plunge) {
    const topY = spearTopY + plunge + 0.14;
    const midY = Math.max(0.72, topY + 0.42);
    const curve = new THREE.CatmullRomCurve3([
      hoseStart.clone(),
      new THREE.Vector3(0, 0.62, 0.18),
      new THREE.Vector3(0, midY, reach * 0.48),
      new THREE.Vector3(0, topY + 0.34, Math.max(0.4, reach - 0.24)),
      new THREE.Vector3(0, topY, reach),
    ]);
    const oldGeo = hoseMesh.geometry;
    hoseMesh.geometry = new THREE.TubeGeometry(curve, 32, hoseR, hoseRadial, false);
    if (oldGeo) oldGeo.dispose();
  }

  return {
    slewPivot,
    carriagePivot,
    probePivot,
    hoseMesh,
    tipParkY,
    updateHose,
  };
}
