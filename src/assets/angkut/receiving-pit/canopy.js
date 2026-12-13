// Modul kanopi drive-through anti-hujan, kap & saluran aspirasi debu (dustHood),
// tirai strip PVC, bollard pelindung, lampu isyarat (entryLight), dan kotak kontrol.
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, ibeam, gussetPlate, tube, pipeBetween, at, nm, pivot,
} from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';

const DEG = Math.PI / 180;

// Bangun kap aspirasi debu + pipa hisap + unit kolektor kipas (aktif di semua preset).
function buildDustSystem(root, staticGroup, spec, mats) {
  const { grateLength, hasCanopy } = spec;
  const hoodZ = -2.62; // di luar jalur bersih truk (|z| >= 2,20 m + curb 0,26 m)
  const hoodL = Math.min(grateLength, 8.4);

  // Kap aspirasi berongga nyata di sisi -Z lubang kisi (dinding belakang + atas miring + samping + kisi pengarah, R-MESH-01)
  const hoodGroup = nm('dustHood', new THREE.Group());
  staticGroup.add(hoodGroup);
  const hBackZ = hoodZ - 0.34;
  // Pelat belakang, bawah, atas miring & 2 dinding tutup samping
  hoodGroup.add(nm('dustHoodBack', at(rbox(hoodL, 0.94, 0.05, mats.dustHood, BEVEL_PRESET.plate), 0, 0.78, hBackZ)));
  hoodGroup.add(nm('dustHoodBottom', at(rbox(hoodL, 0.05, 0.42, mats.dustHood, BEVEL_PRESET.plate), 0, 0.33, hBackZ + 0.21)));
  const topLip = rbox(hoodL, 0.05, 0.56, mats.dustHood, BEVEL_PRESET.plate);
  topLip.position.set(0, 1.24, hBackZ + 0.26);
  topLip.rotation.x = 0.22;
  hoodGroup.add(nm('dustHoodLip', topLip));
  for (const sx of [-1, 1]) {
    hoodGroup.add(nm('dustHoodSide', at(rbox(0.05, 0.94, 0.44, mats.dustHood, BEVEL_PRESET.plate), sx * (hoodL / 2 - 0.025), 0.78, hBackZ + 0.22)));
  }
  // Rongga gelap hisap + 4 bilah kisi pengarah (R-ART-01, R-LOOK-01)
  hoodGroup.add(nm('dustHoodCavity', at(rbox(hoodL - 0.12, 0.80, 0.03, mats.bunker, { bevel: 0.002, seg: 1 }), 0, 0.78, hBackZ + 0.05)));
  for (let i = 0; i < 4; i++) {
    const vy = 0.50 + i * 0.19;
    const vane = rbox(hoodL - 0.14, 0.024, 0.12, mats.frame, { bevel: 0.003, seg: 1 });
    vane.position.set(0, vy, hBackZ + 0.34);
    vane.rotation.x = 0.38;
    hoodGroup.add(nm('dustHoodVane', vane));
  }

  // Kaki penyangga kap menapak y = 0 (dengan pelat dasar)
  const postXs = [-hoodL / 2 + 0.4, 0, hoodL / 2 - 0.4];
  for (const px of postXs) {
    hoodGroup.add(nm('dustHoodLegBase', at(rbox(0.18, 0.025, 0.18, mats.frame, BEVEL_PRESET.steel), px, 0.0125, hBackZ + 0.16)));
    hoodGroup.add(nm('dustHoodLeg', at(rbox(0.08, 0.33, 0.08, mats.frame, BEVEL_PRESET.steel), px, 0.17, hBackZ + 0.16)));
  }

  // Unit kolektor & kipas hisap di sisi -Z luar (z = -4,45 m -> bebas >= 40 cm dari canopyBasePlate!)
  const colX = Math.min(hoodL / 2 - 0.3, 2.4);
  const colZ = -4.45;
  staticGroup.add(nm('dustCollectorBase', at(rbox(1.10, 0.08, 1.10, mats.concrete, BEVEL_PRESET.concrete), colX, 0.04, colZ)));
  staticGroup.add(nm('dustCollectorBody', at(cyl(0.46, 0.46, 2.20, mats.dustHood, 28), colX, 1.18, colZ)));
  // Cincin flens pengaku, pintu inspeksi filter & laci penampung debu bawah (R-DETAIL-01)
  for (const ry of [0.68, 1.48, 2.02]) {
    staticGroup.add(nm('dustCollectorRing', at(cyl(0.485, 0.485, 0.045, mats.frame, 28), colX, ry, colZ)));
  }
  staticGroup.add(nm('dustCollectorDoor', at(rbox(0.42, 0.56, 0.05, mats.claddingDark, BEVEL_PRESET.plate), colX, 1.08, colZ - 0.455)));
  staticGroup.add(nm('dustCollectorLatch', at(rbox(0.035, 0.12, 0.03, mats.grateSteel, { bevel: 0.003, seg: 1 }), colX + 0.16, 1.08, colZ - 0.485)));
  staticGroup.add(nm('dustCollectorBin', at(rbox(0.56, 0.44, 0.48, mats.frame, BEVEL_PRESET.plate), colX, 0.30, colZ - 0.28)));
  staticGroup.add(nm('dustCollectorCap', at(cyl(0.50, 0.50, 0.08, mats.frame, 28), colX, 2.32, colZ)));
  staticGroup.add(nm('dustExhaustStack', at(cyl(0.18, 0.18, 0.70, mats.frame, 20), colX, 2.71, colZ)));

  // 2 saluran hisap melengkung halus (tube) di bawah dinding kanopi (y <= 1,42 m < 1,80 m) + tiang penyangga (R-MATE-01)
  const ductStartXs = [-hoodL * 0.28, hoodL * 0.28];
  const headerZ = -3.56;
  const ductRunY = 1.24;
  let longCurve = null;
  for (let idx = 0; idx < ductStartXs.length; idx++) {
    const dx = ductStartXs[idx];
    const midX = THREE.MathUtils.lerp(dx, colX, 0.48);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dx, 0.96, hBackZ),
      new THREE.Vector3(dx, 1.12, -3.26),
      new THREE.Vector3(dx + Math.sign(colX - dx) * 0.22, ductRunY, headerZ),
      new THREE.Vector3(midX, ductRunY + 0.06, headerZ - 0.14),
      new THREE.Vector3(colX, ductRunY + 0.14, colZ + 0.38),
    ]);
    if (idx === 0) longCurve = curve;
    staticGroup.add(nm('dustDuct', tube(curve, 0.098, mats.frame)));
    const fl = cyl(0.14, 0.14, 0.04, mats.grateSteel, 18);
    fl.rotation.x = Math.PI / 2;
    staticGroup.add(nm('dustDuctFlange', at(fl, dx, 0.96, hBackZ - 0.02)));
  }
  const colFl = cyl(0.16, 0.16, 0.05, mats.grateSteel, 20);
  colFl.rotation.x = Math.PI / 2;
  staticGroup.add(nm('dustDuctFlange', at(colFl, colX, ductRunY + 0.14, colZ + 0.45)));

  // 2 tiang penyangga + klem pipa menempel tepat pada titik & arah kurva bentang panjang dustDuct (0 meleset!)
  for (const u of [0.46, 0.72]) {
    const sp = longCurve.getPoint(u);
    const tg = longCurve.getTangent(u).normalize();
    staticGroup.add(nm('dustDuctSupportBase', at(rbox(0.20, 0.025, 0.20, mats.frame, BEVEL_PRESET.steel), sp.x, 0.0125, sp.z)));
    staticGroup.add(nm('dustDuctSupport', at(cyl(0.034, 0.038, sp.y - 0.08, mats.frame, 14), sp.x, 0.025 + (sp.y - 0.08) / 2, sp.z)));
    const saddle = cyl(0.118, 0.118, 0.09, mats.grateSteel, 18);
    saddle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
    staticGroup.add(nm('dustDuctClamp', at(saddle, sp.x, sp.y, sp.z)));
  }

  // Indikator bergerak (dustHood joint): baling-baling kipas puncak + pita visual aliran hisap
  const fanPivot = pivot('dustFanPivot', colX, 3.06, colZ);
  root.add(fanPivot);
  fanPivot.add(nm('dustFanHub', cyl(0.06, 0.06, 0.08, mats.safetyYel, 16)));
  for (let i = 0; i < 4; i++) {
    const blade = rbox(0.28, 0.02, 0.07, mats.safetyYel, BEVEL_PRESET.plate);
    blade.rotation.y = (i * Math.PI) / 2;
    fanPivot.add(nm('dustFanBlade', blade));
  }

  // Pita visual aliran hisap (transparan, tidak digabung) di mulut kap
  const flowGroup = nm('dustSuctionFlow', new THREE.Group());
  root.add(flowGroup);
  const nStreams = 5;
  for (let i = 0; i < nStreams; i++) {
    const fx = -hoodL * 0.38 + (i / (nStreams - 1)) * (hoodL * 0.76);
    const ribbon = rbox(0.18, 0.03, 0.45, mats.dustFlow, { bevel: 0 });
    ribbon.position.set(fx, 0.72, hoodZ + 0.18);
    ribbon.rotation.x = -0.25;
    flowGroup.add(nm('dustSuctionRibbon', ribbon));
  }
  flowGroup.visible = false;

  let fanPhase = 0;
  let dustLevel = 0;
  return {
    fanPivot,
    flowGroup,
    setDustHood(v) {
      dustLevel = THREE.MathUtils.clamp(v, 0, 1);
      fanPivot.rotation.y = fanPhase + dustLevel * Math.PI * 4;
      flowGroup.visible = dustLevel > 0.02;
      const sc = 0.2 + 0.8 * dustLevel;
      flowGroup.scale.set(1, sc, sc);
    },
    tick(dt) {
      if (dustLevel > 0.01 && dt > 0) {
        fanPhase = (fanPhase + dt * dustLevel * 10.0) % (Math.PI * 2);
        fanPivot.rotation.y = fanPhase;
      }
    },
  };
}

// Bangun kelengkapan pemandu truk: bollard kuning-hitam, lampu isyarat, dan panel kontrol (+Z).
function buildGuidance(root, staticGroup, spec, mats) {
  const { apronLength, canopyLength, hasCanopy } = spec;
  const halfAL = apronLength / 2;
  const bollardZ = 2.82; // di luar jalur bersih & curb

  // 1. Bollard pelindung (safetyBollard)
  const bollardXs = hasCanopy
    ? [-(canopyLength / 2 + 0.55), canopyLength / 2 + 0.55]
    : [-(spec.grateLength / 2 + 0.9), spec.grateLength / 2 + 0.9];
  for (const bx of bollardXs) {
    for (const sz of [-1, 1]) {
      const bz = sz * bollardZ;
      staticGroup.add(nm('safetyBollardBase', at(cyl(0.14, 0.14, 0.025, mats.frame, 16), bx, 0.0125, bz)));
      staticGroup.add(nm('safetyBollard', at(cyl(0.09, 0.09, 1.05, mats.safetyYel, 20), bx, 0.55, bz)));
      // Pita hitam kontras di bagian atas bollard
      staticGroup.add(nm('safetyBollardBand', at(cyl(0.094, 0.094, 0.12, mats.grateSteel, 20), bx, 0.86, bz)));
      staticGroup.add(nm('safetyBollardCap', at(cyl(0.088, 0.092, 0.04, mats.safetyYel, 16), bx, 1.08, bz)));
    }
  }

  // 2. Lampu isyarat jalur (signalLight) di ujung masuk -X sisi +Z (sopir setir kanan)
  const sigX = -(halfAL - 0.85);
  const sigZ = 2.75;
  staticGroup.add(nm('signalLightBase', at(rbox(0.32, 0.03, 0.32, mats.frame, BEVEL_PRESET.steel), sigX, 0.015, sigZ)));
  staticGroup.add(nm('signalLightPole', at(cyl(0.055, 0.065, 3.10, mats.frame, 16), sigX, 1.58, sigZ)));
  staticGroup.add(nm('signalLightHousing', at(rbox(0.24, 0.62, 0.28, mats.grateSteel, BEVEL_PRESET.plate), sigX, 2.95, sigZ)));

  // Lensa merah (atas) & hijau (bawah) menghadap -X — material emisif terpisah (noMerge)
  const redMat = new THREE.MeshStandardMaterial({
    color: 0x8a1c14, emissive: 0xff2a1a, emissiveIntensity: 1.5, roughness: 0.22, metalness: 0.1,
  });
  redMat.userData.noMerge = true;
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x136e32, emissive: 0x20e05a, emissiveIntensity: 0.08, roughness: 0.22, metalness: 0.1,
  });
  greenMat.userData.noMerge = true;

  const redLens = cyl(0.085, 0.085, 0.03, redMat, 20);
  redLens.rotation.z = Math.PI / 2;
  root.add(nm('signalLightRed', at(redLens, sigX - 0.125, 3.10, sigZ)));

  const greenLens = cyl(0.085, 0.085, 0.03, greenMat, 20);
  greenLens.rotation.z = Math.PI / 2;
  root.add(nm('signalLightGreen', at(greenLens, sigX - 0.125, 2.80, sigZ)));

  // Tudung silau (visor) di atas kedua lensa
  staticGroup.add(nm('signalLightVisor', at(rbox(0.14, 0.02, 0.20, mats.grateSteel, BEVEL_PRESET.plate), sigX - 0.18, 3.19, sigZ)));
  staticGroup.add(nm('signalLightVisor', at(rbox(0.14, 0.02, 0.20, mats.grateSteel, BEVEL_PRESET.plate), sigX - 0.18, 2.89, sigZ)));

  // 3. Panel tombol kontrol operator (controlBox) di sisi +Z tengah — dengan pelat dasar, pintu berbingkai & indikator
  const ctlX = 1.65;
  const ctlZ = 2.82;
  staticGroup.add(nm('controlBoxBase', at(rbox(0.28, 0.03, 0.28, mats.frame, BEVEL_PRESET.steel), ctlX, 0.015, ctlZ)));
  for (const bx of [-0.09, 0.09]) {
    for (const bz of [-0.09, 0.09]) {
      staticGroup.add(at(createAnchorBolt(0.011, 0.038, mats.steel, { name: 'controlBoxBolt' }), ctlX + bx, 0.03, ctlZ + bz));
    }
  }
  staticGroup.add(nm('controlBoxPost', at(rbox(0.11, 1.02, 0.11, mats.frame, BEVEL_PRESET.steel), ctlX, 0.54, ctlZ)));
  staticGroup.add(nm('controlBox', at(rbox(0.48, 0.58, 0.30, mats.cladding, BEVEL_PRESET.plate), ctlX, 1.24, ctlZ)));
  staticGroup.add(nm('controlBoxDoor', at(rbox(0.42, 0.50, 0.02, mats.claddingDark, { bevel: 0.004, seg: 1 }), ctlX, 1.24, ctlZ + 0.155)));
  staticGroup.add(nm('controlBoxDisplay', at(rbox(0.26, 0.12, 0.016, mats.bunker, { bevel: 0.002, seg: 1 }), ctlX, 1.38, ctlZ + 0.168)));
  staticGroup.add(nm('controlBoxLatch', at(rbox(0.03, 0.09, 0.025, mats.grateSteel, { bevel: 0.003, seg: 1 }), ctlX + 0.18, 1.24, ctlZ + 0.172)));
  staticGroup.add(nm('controlBoxHood', at(rbox(0.52, 0.03, 0.40, mats.frame, BEVEL_PRESET.plate), ctlX, 1.545, ctlZ + 0.04)));
  const btnRed = cyl(0.032, 0.032, 0.035, mats.safetyRed, 14);
  btnRed.rotation.x = Math.PI / 2;
  staticGroup.add(nm('controlStopButton', at(btnRed, ctlX - 0.10, 1.20, ctlZ + 0.175)));
  const btnGrn = cyl(0.028, 0.028, 0.035, mats.safetyGrn, 14);
  btnGrn.rotation.x = Math.PI / 2;
  staticGroup.add(nm('controlStartButton', at(btnGrn, ctlX + 0.02, 1.20, ctlZ + 0.175)));
  const btnYel = cyl(0.024, 0.024, 0.03, mats.safetyYel, 14);
  btnYel.rotation.x = Math.PI / 2;
  staticGroup.add(nm('controlResetButton', at(btnYel, ctlX + 0.12, 1.20, ctlZ + 0.175)));

  return {
    redMat,
    greenMat,
    setEntryLight(v) {
      const green = v >= 0.5;
      redMat.emissiveIntensity = green ? 0.08 : 1.6;
      greenMat.emissiveIntensity = green ? 1.6 : 0.08;
    },
  };
}

// Bangun kanopi drive-through anti-hujan (opsional), sistem debu, & pemandu truk.
export function buildCanopyAndControls(root, spec, mats) {
  const staticGroup = nm('canopyAndControls', new THREE.Group());
  root.add(staticGroup);

  const dust = buildDustSystem(root, staticGroup, spec, mats);
  const guidance = buildGuidance(root, staticGroup, spec, mats);

  if (!spec.hasCanopy) {
    return { staticGroup, dust, guidance };
  }

  const {
    canopyLength, canopyClearW, canopyClearH, portalCount,
  } = spec;
  const colZ = canopyClearW / 2 + 0.14; // ±3,24 m (lebar bersih >= 6,20 m)
  const eaveY = canopyClearH;           // 5,40 m
  const roofPitch = 15 * DEG;           // 📐 atap pelana 15°
  const halfSpan = colZ;
  const ridgeRise = halfSpan * Math.tan(roofPitch); // ≈ 0,868 m
  const ridgeY = eaveY + ridgeRise;     // puncak rangka ≈ 6,27 m (+ atap ≈ 6,40 m)
  const halfCL = canopyLength / 2;

  // 1. Portal baja H-beam (canopyColumn + canopyRafter + pelat dasar berbaut + gusset)
  const portalXs = [];
  for (let i = 0; i < portalCount; i++) {
    portalXs.push(-halfCL + (i / (portalCount - 1)) * canopyLength);
  }
  const rafterSpanZ = halfSpan + 0.08; // berhenti rapi di dalam dinding samping (z=±3,44), tidak menembus cladding!
  const rafterLen = Math.hypot(rafterSpanZ, rafterSpanZ * Math.tan(roofPitch));

  for (const px of portalXs) {
    for (const sz of [-1, 1]) {
      const cz = sz * colZ;
      // Pelat dasar & 4 baut angkur di y = 0 (penuh di dalam apronWidth 7,20 m)
      staticGroup.add(nm('canopyBasePlate', at(rbox(0.46, 0.035, 0.46, mats.frame, BEVEL_PRESET.steel), px, 0.0175, cz)));
      for (const bx of [-0.15, 0.15]) {
        for (const bz of [-0.15, 0.15]) {
          staticGroup.add(at(createAnchorBolt(0.016, 0.055, mats.steel, { name: 'canopyAnchorBolt' }), px + bx, 0.035, cz + bz));
        }
      }
      // Tiang H-beam tegak
      const colH = eaveY - 0.035;
      staticGroup.add(nm('canopyColumn', at(ibeam(0.24, 0.24, colH, mats.frame, { axis: 'y', bevel: 0.008 }), px, 0.035 + colH / 2, cz)));

      // Pelat siku penguat lutut (sudut siku DI ATAS menempel balok eave, meruncing ke bawah sepanjang tiang — 0 skala negatif!)
      const guss = gussetPlate(0.42, 0.42, 0.020, mats.frame);
      guss.position.set(px, eaveY, cz - sz * 0.12);
      guss.rotation.z = Math.PI;
      guss.rotation.y = sz > 0 ? -Math.PI / 2 : Math.PI / 2;
      staticGroup.add(nm('canopyKneeGusset', guss));

      // Kuda-kuda miring (canopyRafter) dari puncak tengah hingga tepi luar tiang (tidak tembus dinding)
      const rMidZ = sz * (rafterSpanZ / 2);
      const rMidY = ridgeY - (Math.abs(rMidZ) * Math.tan(roofPitch)) + 0.08;
      const rafter = ibeam(0.16, 0.22, rafterLen, mats.frame, { axis: 'z', bevel: 0.008 });
      rafter.position.set(px, rMidY, rMidZ);
      rafter.rotation.x = sz * roofPitch;
      staticGroup.add(nm('canopyRafter', rafter));
    }
    // Balok pengikat horizontal di puncak eave (menjaga tinggi bebas >= 5,40 m)
    staticGroup.add(nm('canopyTieBeam', at(rbox(0.12, 0.14, canopyClearW, mats.frame, BEVEL_PRESET.steel), px, eaveY + 0.07, 0)));
  }

  // 2. Gording atap & balok tepi memanjang sepanjang X
  for (const sz of [-1, 1]) {
    staticGroup.add(nm('canopyEaveBeam', at(rbox(canopyLength + 0.40, 0.16, 0.14, mats.frame, BEVEL_PRESET.steel), 0, eaveY + 0.04, sz * colZ)));
    // Girt dinding samping (untuk cladding sebagian atas y = 1,80..5,40 m)
    for (const gy of [1.85, 3.60, 5.15]) {
      staticGroup.add(nm('canopyGirt', at(rbox(canopyLength, 0.10, 0.08, mats.frame, BEVEL_PRESET.plate), 0, gy, sz * (colZ + 0.14))));
    }
  }

  // 3. Atap pelana bergelombang 15° (canopyRoof) + nok puncak + talang
  const overhangZ = 0.42;
  const roofSlopeW = (halfSpan + overhangZ) / Math.cos(roofPitch);
  const roofL = canopyLength + 0.70;
  for (const sz of [-1, 1]) {
    const midZ = sz * ((halfSpan + overhangZ) / 2);
    const midY = ridgeY + 0.20 - Math.abs(midZ) * Math.tan(roofPitch);
    const panel = rbox(roofL, 0.05, roofSlopeW, mats.cladding, BEVEL_PRESET.plate);
    panel.position.set(0, midY, midZ);
    panel.rotation.x = sz * roofPitch;
    staticGroup.add(nm('canopyRoof', panel));

    // Rusuk profil atap memanjang ke bawah kemiringan tiap 1,1 m
    const nRibs = Math.floor(roofL / 1.1);
    for (let i = 0; i <= nRibs; i++) {
      const rx = -roofL / 2 + 0.2 + (i / nRibs) * (roofL - 0.4);
      const rib = rbox(0.045, 0.035, roofSlopeW - 0.04, mats.claddingDark, BEVEL_PRESET.plate);
      rib.position.set(rx, midY + 0.035, midZ);
      rib.rotation.x = sz * roofPitch;
      staticGroup.add(nm('canopyRoofRib', rib));
    }

    // Talang hujan di tepi bawah atap
    const gutZ = sz * (halfSpan + overhangZ + 0.04);
    const gutY = ridgeY + 0.14 - (halfSpan + overhangZ) * Math.tan(roofPitch);
    staticGroup.add(nm('canopyGutter', at(rbox(roofL, 0.12, 0.14, mats.frame, BEVEL_PRESET.plate), 0, gutY, gutZ)));
  }
  // Nok puncak atap (canopyPeakY ≈ 6,40 m)
  staticGroup.add(nm('canopyRidgeCap', at(rbox(roofL + 0.04, 0.08, 0.34, mats.frame, BEVEL_PRESET.plate), 0, ridgeY + 0.22, 0)));

  // 4. Dinding samping bergelombang sebagian (bawah terbuka 1,80 m, atas menyentuh bawah atap 5,54 m -> 0 celah!)
  const cladBotY = 1.80;
  const cladTopY = eaveY + 0.14;
  const cladH = cladTopY - cladBotY;
  for (const sz of [-1, 1]) {
    const cz = sz * (colZ + 0.20);
    staticGroup.add(nm('canopyCladding', at(rbox(canopyLength + 0.24, cladH, 0.04, mats.cladding, BEVEL_PRESET.plate), 0, cladBotY + cladH / 2, cz)));
    // Lis penutup tepi bawah dinding (flashing)
    staticGroup.add(nm('canopyCladdingTrim', at(rbox(canopyLength + 0.28, 0.06, 0.075, mats.frame, BEVEL_PRESET.plate), 0, cladBotY, cz)));
    // Profil gelombang vertikal
    const nCladRibs = Math.floor(canopyLength / 0.85);
    for (let i = 0; i <= nCladRibs; i++) {
      const rx = -halfCL + (i / nCladRibs) * canopyLength;
      staticGroup.add(nm('canopyCladdingRib', at(rbox(0.04, cladH - 0.04, 0.03, mats.claddingDark, BEVEL_PRESET.plate), rx, cladBotY + cladH / 2, cz + sz * 0.025)));
    }
  }

  // Segitiga gable ujung masuk & keluar (di atas tinggi bebas 5,40 m)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-colZ - 0.22, 0);
  gableShape.lineTo(colZ + 0.22, 0);
  gableShape.lineTo(0, ridgeRise + 0.18);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.04, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  for (const sx of [-1, 1]) {
    const gm = new THREE.Mesh(gableGeo.clone(), mats.cladding);
    gm.castShadow = true;
    gm.receiveShadow = true;
    gm.position.set(sx * (halfCL + 0.10) - 0.02, eaveY, 0);
    staticGroup.add(nm('canopyGable', gm));
  }
  gableGeo.dispose();

  // 5. Tirai strip PVC transparan di ujung masuk & keluar (stripCurtain, InstancedMesh, y = 4,45..5,40 m)
  const curtainGroup = nm('stripCurtain', new THREE.Group());
  root.add(curtainGroup);
  const stripW = 0.28;
  const stripH = 0.95;
  const nStrips = Math.floor((canopyClearW - 0.2) / (stripW + 0.03));
  const zStripStart = -((nStrips - 1) * (stripW + 0.03)) / 2;
  const clearCoords = [];
  const yellowCoords = [];
  for (const sx of [-1, 1]) {
    const cx = sx * (halfCL + 0.08);
    staticGroup.add(nm('stripCurtainRail', at(rbox(0.08, 0.08, canopyClearW, mats.frame, BEVEL_PRESET.plate), cx, eaveY - 0.04, 0)));
    for (let i = 0; i < nStrips; i++) {
      const pos = [cx, eaveY - 0.08 - stripH / 2, zStripStart + i * (stripW + 0.03)];
      if (i < 2 || i >= nStrips - 2) yellowCoords.push(pos);
      else clearCoords.push(pos);
    }
  }
  const stripGeo = new THREE.BoxGeometry(0.012, stripH, stripW);
  const dummy = new THREE.Object3D();
  const addStripInst = (name, coords, mat) => {
    if (!coords.length) return;
    const inst = new THREE.InstancedMesh(stripGeo, mat, coords.length);
    inst.name = name;
    inst.castShadow = false;
    inst.receiveShadow = true;
    coords.forEach(([x, y, z], idx) => {
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    curtainGroup.add(inst);
  };
  addStripInst('stripCurtainClear', clearCoords, mats.pvcClear);
  addStripInst('stripCurtainEdge', yellowCoords, mats.pvcYellow);

  return { staticGroup, dust, guidance };
}
