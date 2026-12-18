// Submodul struktur utama Gudang Logistik / Cross-Dock / Cold Store (WH).
// Bebas z-fighting (R-SURF-02), kolom H-beam interior selalu di tengah pilar antar-dock (aman untuk docks 2..8),
// tangga & pagar personel rata bordes berpelat dasar, serta pintu personel beraksen tanpa kedip tepi.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, extrude, ibeam, pipeBetween, BEVEL_PRESET, at, nm, pivot, decal, canvasTexture, mergeStaticByMaterial,
} from '../../../core/helpers.js';

// Hitung elevasi permukaan atas atap sawtooth pada koordinat x (satu sumber kebenaran).
export function roofTopAt(x, spec) {
  const { lenX, nMod, hLow, hHigh } = spec;
  const x0 = -lenX * 0.5;
  const modW = lenX / nMod;
  const k = THREE.MathUtils.clamp(Math.floor((x - x0) / modW), 0, nMod - 1);
  const localU = THREE.MathUtils.clamp((x - (x0 + k * modW)) / modW, 0, 1);
  return THREE.MathUtils.lerp(hHigh, hLow, localU);
}

let exitSignTexCache = null;
export function getExitSignTex() {
  if (exitSignTexCache) return exitSignTexCache;
  exitSignTexCache = canvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#1b7a46';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AKSES', w / 2, h / 2 + 2);
  });
  return exitSignTexCache;
}

// Bangun kontur dinding sawtooth di bidang XY (dari y = baseY ke puncak sawtooth) lalu extrude sepanjang Z.
function makeSawtoothUpperWall(lenX, nMod, baseY, hLow, hHigh, thick, mat) {
  const x0 = -lenX * 0.5;
  const modW = lenX / nMod;
  const s = new THREE.Shape();
  s.moveTo(x0, baseY);
  s.lineTo(x0 + lenX, baseY);
  s.lineTo(x0 + lenX, hLow);
  for (let k = nMod - 1; k >= 0; k--) {
    s.lineTo(x0 + k * modW, hHigh);
    if (k > 0) s.lineTo(x0 + k * modW, hLow);
  }
  s.closePath();
  const m = extrude(s, thick, mat, { bevel: 0.015, curveSegments: 2, bevelSegments: 1 });
  m.geometry.translate(0, 0, -thick * 0.5);
  return m;
}

// Helper pintu akses personel beraksen tanpa z-fighting (bukaan dinding = doorW + 0,12 × doorH + 0,06).
// wallOuterX = muka luar dinding (±halfX), wallT = ketebalan dinding.
export function addAccentedPersonnelDoor(staticG, root, mats, { wallOuterX, wallT = 0.34, baseY, z, sideX = 1 }) {
  const doorW = 1.04;
  const doorH = 2.16;
  const jambW = 0.06;
  const frameDepth = wallT + 0.05; // menonjol bersih 2,5 cm keluar & ke dalam dari dinding
  const wallMidX = wallOuterX - sideX * (wallT * 0.5);

  // Pelat ambang baja (threshold sill) + kusen keliling pas di dalam bukaan dinding (0 koplanar)
  staticG.add(at(nm('serviceDoorSill', rbox(frameDepth + 0.04, 0.036, doorW + jambW * 2, M.steel, { bevel: 0.004, seg: 1 })),
    wallMidX, baseY + 0.018, z));
  staticG.add(at(nm('serviceDoorFrame', rbox(frameDepth, jambW, doorW + jambW * 2, mats.trim, { bevel: 0.006, seg: 1 })),
    wallMidX, baseY + doorH + jambW * 0.5, z));
  for (const sz of [-1, 1]) {
    staticG.add(at(nm('serviceDoorFrame', rbox(frameDepth, doorH, jambW, mats.trim, { bevel: 0.006, seg: 1 })),
      wallMidX, baseY + doorH * 0.5, z + sz * (doorW * 0.5 + jambW * 0.5)));
  }

  // Daun pintu berengsel dekat muka luar kusen agar bebas gesek saat dibuka keluar 0..95°
  const hingeX = wallOuterX - sideX * 0.03;
  const hingeZ = z - doorW * 0.5 + 0.01;
  const leafPiv = pivot('serviceDoorPivot', hingeX, baseY + 0.036, hingeZ);
  const leafG = new THREE.Group();
  const lw = doorW - 0.02;
  const lh = doorH - 0.04;
  const dz = lw * 0.5;

  // Badan daun pintu + lis keliling timbul (tanpa bidang sejajar bertumpuk)
  leafG.add(at(nm('serviceDoorLeaf', rbox(0.064, lh, lw, mats.accent, { bevel: 0.006, seg: 1 })),
    0, lh * 0.5, dz));
  // Pelat tendang bawah baja tahan karat (menonjol bersih +8 mm di kedua sisi)
  leafG.add(at(nm('serviceDoorKickPlate', rbox(0.080, 0.34, lw - 0.08, M.steel, { bevel: 0.003, seg: 1 })),
    0, 0.19, dz));
  // Bingkai kaca intip atas (menonjol +10 mm) & kaca (menonjol +14 mm) — 0 kedip!
  leafG.add(at(nm('serviceDoorWindowFrame', rbox(0.084, 0.62, 0.36, mats.trim, { bevel: 0.004, seg: 1 })),
    0, 1.50, dz));
  leafG.add(at(nm('serviceDoorGlass', rbox(0.092, 0.50, 0.24, mats.doorGlass, { bevel: 0.002, seg: 1 })),
    0, 1.50, dz));
  // Gagang luar bertapak + palang dorong darurat (panic push-bar) di dalam
  leafG.add(at(nm('serviceDoorEscutcheon', rbox(0.018, 0.18, 0.055, M.steel, { bevel: 0.003, seg: 1 })),
    sideX * 0.041, 1.00, lw - 0.10));
  leafG.add(at(nm('serviceDoorHandle', rbox(0.045, 0.032, 0.14, M.steel, { bevel: 0.004, seg: 1 })),
    sideX * 0.068, 1.00, lw - 0.15));
  leafG.add(at(nm('serviceDoorPushBar', rbox(0.052, 0.055, lw * 0.72, M.steel, { bevel: 0.004, seg: 1 })),
    -sideX * 0.058, 1.00, dz));
  // 3 engsel silinder di sisi engsel
  for (const hy of [0.34, 1.06, 1.78]) {
    leafG.add(at(nm('serviceDoorHinge', cyl(0.018, 0.018, 0.11, M.darkSteel, 10)),
      sideX * 0.038, hy, 0.012));
  }
  mergeStaticByMaterial(leafG, 'serviceDoorLeaf', { recursive: true });
  leafPiv.add(leafG);
  root.add(leafPiv);

  // Kanopi hujan + 2 batang penopang miring menempel bersih di wallOuterX
  const canY = baseY + doorH + 0.48;
  staticG.add(at(nm('serviceDoorCanopy', rbox(1.22, 0.10, 1.84, mats.trim, BEVEL_PRESET.steel)),
    wallOuterX + sideX * 0.61, canY, z));
  for (const sz of [-0.76, 0.76]) {
    staticG.add(pipeBetween(
      new THREE.Vector3(wallOuterX + sideX * 0.01, canY - 0.56, z + sz),
      new THREE.Vector3(wallOuterX + sideX * 1.06, canY - 0.03, z + sz),
      0.024, M.darkSteel, 'serviceCanopyBrace', 8,
    ));
  }

  // Lampu pintu (bulkhead porch light) + papan tanda hijau AKSES menempel di wallOuterX
  staticG.add(at(nm('serviceDoorLampHousing', rbox(0.11, 0.16, 0.34, mats.trim, { bevel: 0.006, seg: 1 })),
    wallOuterX + sideX * 0.055, baseY + doorH + 0.24, z));
  const porchMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6, emissive: 0xffe49e, emissiveIntensity: 1.0, roughness: 0.3,
  });
  root.add(at(nm('serviceDoorLamp', rbox(0.06, 0.10, 0.26, porchMat, { bevel: 0.004, seg: 1 })),
    wallOuterX + sideX * 0.125, baseY + doorH + 0.24, z));

  staticG.add(at(nm('serviceDoorSignPlate', rbox(0.04, 0.24, 0.62, mats.trim, { bevel: 0.004, seg: 1 })),
    wallOuterX + sideX * 0.02, canY + 0.22, z));
  const signDec = nm('serviceDoorExitSign', decal(0.58, 0.20, getExitSignTex(), { transparent: false }));
  signDec.position.set(wallOuterX + sideX * 0.048, canY + 0.22, z);
  signDec.rotation.y = sideX > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
  root.add(signDec);

  return { pivot: leafPiv, sign: sideX > 0 ? 1 : -1, lampMat: porchMat };
}

export function buildWarehouseStructure(spec, mats, root) {
  const { lenX, widZ, nMod, hLow, hHigh, dockFloorH, doorW, doorH, dockXs, variant } = spec;
  const halfX = lenX * 0.5;
  const halfZ = widZ * 0.5;
  const wallT = 0.34;
  const footH = 0.08;
  const apronD = 6.0;
  const apronH = 0.06;
  const modW = lenX / nMod;
  const headerY = dockFloorH + doorH; // 4,40 m

  const staticG = new THREE.Group();
  staticG.name = 'warehouseStructureStatic';

  // --- 1. Pelat dasar gedung (0..0,08), dinding pondasi dock (0,08..1,20) & apron (bersih tanpa tumpang tindih!) ---
  staticG.add(at(nm('buildingFootSlab', rbox(lenX + 0.6, footH, widZ + 0.6, M.concrete, BEVEL_PRESET.concrete)),
    0, footH * 0.5, 0));
  staticG.add(at(nm('dockFoundationWall', rbox(lenX, dockFloorH - footH, widZ, M.concrete, BEVEL_PRESET.concrete)),
    0, footH + (dockFloorH - footH) * 0.5, 0));
  // Apron truk menempel tepat di tepi depan pelat dasar (z = halfZ + 0,30) — 0 z-fighting!
  staticG.add(at(nm('truckApron', rbox(lenX + 2.4, apronH, apronD, M.concreteDk, BEVEL_PRESET.concrete)),
    0, apronH * 0.5, halfZ + 0.30 + apronD * 0.5));

  // Marka jalur parkir truk + pipa pemandu roda (wheel guides) tiap bay dock
  for (const dx of dockXs) {
    for (const sx of [-1, 1]) {
      staticG.add(at(nm('dockLaneMark', rbox(0.14, 0.012, apronD - 0.7, M.safetyYel, { bevel: 0.002, seg: 1 })),
        dx + sx * 1.95, apronH + 0.007, halfZ + 0.30 + apronD * 0.5));
      const gx = dx + sx * 1.48;
      const gz0 = halfZ + 0.60;
      const gz1 = halfZ + 2.35;
      staticG.add(at(nm('wheelGuideBase', rbox(0.22, 0.03, 0.22, M.darkSteel, { bevel: 0.004, seg: 1 })),
        gx, apronH + 0.015, gz0));
      staticG.add(at(nm('wheelGuideBase', rbox(0.22, 0.03, 0.22, M.darkSteel, { bevel: 0.004, seg: 1 })),
        gx, apronH + 0.015, gz1));
      staticG.add(pipeBetween(new THREE.Vector3(gx, apronH + 0.02, gz0), new THREE.Vector3(gx, apronH + 0.24, gz0), 0.055, M.safetyYel, 'wheelGuidePipe'));
      staticG.add(pipeBetween(new THREE.Vector3(gx, apronH + 0.02, gz1), new THREE.Vector3(gx, apronH + 0.24, gz1), 0.055, M.safetyYel, 'wheelGuidePipe'));
      staticG.add(pipeBetween(new THREE.Vector3(gx, apronH + 0.24, gz0), new THREE.Vector3(gx, apronH + 0.24, gz1), 0.055, M.safetyYel, 'wheelGuidePipe'));
    }
  }

  // --- 2. Dinding muka (+Z) berlubang nyata (tepat berhenti di headerY, 0 tumpang tindih dengan dinding atas!) ---
  const spans = [];
  let cursor = -halfX;
  for (const dx of dockXs) {
    const left = dx - doorW * 0.5;
    if (left - cursor > 0.05) spans.push([cursor, left]);
    cursor = dx + doorW * 0.5;
  }
  if (halfX - cursor > 0.05) spans.push([cursor, halfX]);

  for (const [xA, xB] of spans) {
    const sw = xB - xA;
    staticG.add(at(nm('frontWallPier', rbox(sw, doorH, wallT, mats.wall, BEVEL_PRESET.steel)),
      (xA + xB) * 0.5, dockFloorH + doorH * 0.5, halfZ - wallT * 0.5));
  }
  const frontUpper = nm('frontSawtoothWall', makeSawtoothUpperWall(lenX, nMod, headerY, hLow, hHigh, wallT, mats.wall));
  frontUpper.position.set(0, 0, halfZ - wallT * 0.5);
  staticG.add(frontUpper);

  // --- 3. Dinding belakang (-Z) & dinding ujung (±X, tepat di antara dinding depan/belakang, 0 koplanar!) ---
  const backWall = nm('backSawtoothWall', makeSawtoothUpperWall(lenX, nMod, dockFloorH, hLow, hHigh, wallT, mats.wall));
  backWall.position.set(0, 0, -halfZ + wallT * 0.5);
  staticG.add(backWall);

  const sideLen = widZ - wallT * 2;
  staticG.add(at(nm('westEndWall', rbox(wallT, hHigh - dockFloorH, sideLen, mats.wall, BEVEL_PRESET.steel)),
    -halfX + wallT * 0.5, dockFloorH + (hHigh - dockFloorH) * 0.5, 0));

  // Dinding timur (+X): bukaan diperlebar pas seukuran luar kusen pintu personel (1,16 × 2,22 m) → 0 kedip!
  const doorZ = halfZ - 3.6;
  const openW = 1.16;
  const openH = 2.22;
  const zMin = -halfZ + wallT;
  const zMax = halfZ - wallT;
  const southLen = (doorZ - openW * 0.5) - zMin;
  const northLen = zMax - (doorZ + openW * 0.5);
  staticG.add(at(nm('eastEndWall', rbox(wallT, openH, southLen, mats.wall, BEVEL_PRESET.steel)),
    halfX - wallT * 0.5, dockFloorH + openH * 0.5, zMin + southLen * 0.5));
  staticG.add(at(nm('eastEndWall', rbox(wallT, openH, northLen, mats.wall, BEVEL_PRESET.steel)),
    halfX - wallT * 0.5, dockFloorH + openH * 0.5, zMax - northLen * 0.5));
  const eastUpperH = hLow - (dockFloorH + openH);
  staticG.add(at(nm('eastEndWall', rbox(wallT, eastUpperH, sideLen, mats.wall, BEVEL_PRESET.steel)),
    halfX - wallT * 0.5, dockFloorH + openH + eastUpperH * 0.5, 0));

  // --- 4. Ruang dalam gudang nyata (kosong, terang, berdinding, kolom H-beam dijamin bebas pintu dock!) ---
  const inW = lenX - wallT * 2 - 0.04;
  const inD = widZ - wallT * 2 - 0.04;
  staticG.add(at(nm('interiorWarehouseFloor', rbox(inW, 0.04, inD, mats.interiorFloor, { bevel: 0.004, seg: 1 })),
    0, dockFloorH + 0.02, 0));
  staticG.add(at(nm('interiorSafetyLine', rbox(inW - 1.6, 0.012, 0.14, M.safetyYel, { bevel: 0.002, seg: 1 })),
    0, dockFloorH + 0.046, halfZ - wallT - 3.6));
  staticG.add(at(nm('interiorSafetyLine', rbox(inW - 1.6, 0.012, 0.14, M.safetyYel, { bevel: 0.002, seg: 1 })),
    0, dockFloorH + 0.046, -halfZ + wallT + 1.4));

  const dadoH = 1.20;
  staticG.add(at(nm('interiorWallDado', rbox(inW - 0.04, dadoH, 0.10, M.concrete, { bevel: 0.008, seg: 1 })),
    0, dockFloorH + 0.04 + dadoH * 0.5, -halfZ + wallT + 0.06));
  staticG.add(at(nm('interiorWallDado', rbox(0.10, dadoH, inD - 0.24, M.concrete, { bevel: 0.008, seg: 1 })),
    -halfX + wallT + 0.06, dockFloorH + 0.04 + dadoH * 0.5, 0));

  // Kolom H-beam interior selalu ditempatkan di ujung dinding & tepat di tengah pilar antar-pintu dock!
  // Secara matematis 100% bebas dari pintu roll-up untuk jumlah docks berapapun (2..8).
  const colXs = [-halfX + wallT + 0.30, halfX - wallT - 0.30];
  const stepPier = dockXs.length >= 6 ? 2 : 1;
  for (let i = 0; i < dockXs.length - 1; i += stepPier) {
    colXs.push((dockXs[i] + dockXs[i + 1]) * 0.5);
  }
  colXs.sort((a, b) => a - b);

  const trussH = hLow - 0.35;
  for (const cx of colXs) {
    const colH = trussH - (dockFloorH + 0.04);
    for (const sz of [-1, 1]) {
      staticG.add(at(nm('interiorSteelColumn', ibeam(0.28, 0.28, colH, mats.interiorSteel, { axis: 'y' })),
        cx, dockFloorH + 0.04 + colH * 0.5, sz * (halfZ - wallT - 0.24)));
    }
    staticG.add(at(nm('interiorRoofBeam', ibeam(0.24, 0.42, inD - 0.18, mats.interiorSteel, { axis: 'z' })),
      cx, trussH - 0.20, 0));
  }
  for (const pz of [-widZ * 0.25, 0, widZ * 0.25]) {
    staticG.add(at(nm('interiorRoofPurlin', ibeam(0.16, 0.22, inW - 0.22, mats.interiorSteel, { axis: 'x' })),
      0, trussH + 0.08, pz));
  }

  // --- 5. Rusuk vertikal cladding luar, pilaster sudut & lis aksen ---
  const ribPitch = 2.4;
  for (let x = -halfX + 1.2; x <= halfX - 1.1; x += ribPitch) {
    const topY = roofTopAt(x, spec) - 0.15;
    const bH = topY - dockFloorH;
    staticG.add(at(nm('wallCladdingRib', rbox(0.09, bH, 0.055, mats.wallRib, { bevel: 0.006, seg: 1 })),
      x, dockFloorH + bH * 0.5, -halfZ - 0.028));
    const inDoor = dockXs.some((dx) => Math.abs(x - dx) < doorW * 0.5 + 0.55);
    const inSign = Math.abs(x) < 3.6;
    const fBase = inDoor ? headerY + 0.48 : dockFloorH;
    const fTop = inSign ? Math.min(topY, 5.85) : topY;
    const fH = fTop - fBase;
    if (fH > 0.4) {
      staticG.add(at(nm('wallCladdingRib', rbox(0.09, fH, 0.055, mats.wallRib, { bevel: 0.006, seg: 1 })),
        x, fBase + fH * 0.5, halfZ + 0.028));
    }
  }
  for (let z = -halfZ + 1.5; z <= halfZ - 1.4; z += ribPitch) {
    const wH = hHigh - dockFloorH - 0.15;
    staticG.add(at(nm('wallCladdingRib', rbox(0.055, wH, 0.09, mats.wallRib, { bevel: 0.006, seg: 1 })),
      -halfX - 0.028, dockFloorH + wH * 0.5, z));
    if (Math.abs(z - doorZ) > 1.35) {
      const eH = hLow - dockFloorH - 0.15;
      staticG.add(at(nm('wallCladdingRib', rbox(0.055, eH, 0.09, mats.wallRib, { bevel: 0.006, seg: 1 })),
        halfX + 0.028, dockFloorH + eH * 0.5, z));
    }
  }

  for (const [cx, cz, ch] of [
    [-halfX, halfZ, hHigh], [halfX, halfZ, hLow], [-halfX, -halfZ, hHigh], [halfX, -halfZ, hLow],
  ]) {
    staticG.add(at(nm('cornerPilaster', rbox(0.44, ch - footH + 0.12, 0.44, mats.trim, BEVEL_PRESET.structural)),
      cx, footH + (ch - footH + 0.12) * 0.5, cz));
  }
  staticG.add(at(nm('waistTrim', rbox(lenX - 0.44, 0.16, 0.08, mats.accent, { bevel: 0.008, seg: 1 })),
    0, dockFloorH + 0.04, -halfZ - 0.04));
  for (const sx of [-1, 1]) {
    staticG.add(at(nm('waistTrim', rbox(0.08, 0.16, widZ - 0.44, mats.accent, { bevel: 0.008, seg: 1 })),
      sx * (halfX + 0.04), dockFloorH + 0.04, 0));
  }

  // --- 6. Atap gigi gergaji (sawtooth) + plafon terang + kaca clerestory + pipa hujan bebas papan nama ---
  const roofAng = Math.atan2(hLow - hHigh, modW);
  const slopeLen = Math.hypot(modW, hHigh - hLow) + 0.35;
  const glassG = new THREE.Group();
  glassG.name = 'clerestoryGlassGroup';

  for (let k = 0; k < nMod; k++) {
    const aX = -halfX + k * modW;
    const midX = aX + modW * 0.5;
    const midY = (hHigh + hLow) * 0.5 + 0.12;

    const panel = nm('sawtoothRoofPanel', rbox(slopeLen, 0.24, widZ + 0.90, mats.roof, BEVEL_PRESET.steel));
    panel.position.set(midX, midY, 0);
    panel.rotation.z = roofAng;
    staticG.add(panel);

    const liner = nm('interiorCeilingLiner', rbox(slopeLen - 0.45, 0.06, inD, mats.interiorWall, { bevel: 0.004, seg: 1 }));
    liner.position.set(midX, midY - 0.18, 0);
    liner.rotation.z = roofAng;
    staticG.add(liner);

    for (const sz of [-1, 1]) {
      const fascia = nm('roofFasciaTrim', rbox(slopeLen + 0.18, 0.38, 0.22, mats.trim, BEVEL_PRESET.steel));
      fascia.position.set(midX, midY + 0.08, sz * (halfZ + 0.46));
      fascia.rotation.z = roofAng;
      staticG.add(fascia);
    }

    const gX = aX + modW;
    staticG.add(at(nm('roofGutter', rbox(0.36, 0.30, widZ + 1.05, mats.trim, BEVEL_PRESET.steel)),
      gX + 0.08, hLow + 0.02, 0));

    const backPipeX = k < nMod - 1 ? gX - 0.14 : halfX - 0.52;
    const addDownpipe = (px, sz) => {
      const pipeZ = sz * (halfZ + 0.12);
      staticG.add(pipeBetween(
        new THREE.Vector3(px, hLow - 0.08, sz * (halfZ + 0.36)),
        new THREE.Vector3(px, hLow - 0.28, pipeZ),
        0.075, mats.trim, 'rainDownpipe', 12,
      ));
      staticG.add(pipeBetween(
        new THREE.Vector3(px, hLow - 0.28, pipeZ),
        new THREE.Vector3(px, 0.10, pipeZ),
        0.075, mats.trim, 'rainDownpipe', 12,
      ));
      for (const py of [2.2, 5.2, hLow - 1.0]) {
        staticG.add(at(nm('downpipeClamp', rbox(0.20, 0.08, 0.22, M.darkSteel, { bevel: 0.004, seg: 1 })),
          px, py, sz * (halfZ + 0.06)));
      }
    };
    addDownpipe(backPipeX, -1);
    if (k === nMod - 1) addDownpipe(halfX - 0.52, 1);

    if (k < nMod - 1) {
      const stepX = aX + modW;
      const stepH = hHigh - hLow;
      const cY = hLow + stepH * 0.5;
      staticG.add(at(nm('clerestoryFrame', rbox(0.28, 0.18, widZ - 0.2, mats.trim, BEVEL_PRESET.steel)),
        stepX, hHigh - 0.05, 0));
      staticG.add(at(nm('clerestoryFrame', rbox(0.28, 0.18, widZ - 0.2, mats.trim, BEVEL_PRESET.steel)),
        stepX, hLow + 0.14, 0));
      const nMullions = Math.max(4, Math.round(widZ / 3.5));
      for (let m = 0; m <= nMullions; m++) {
        const mz = THREE.MathUtils.lerp(-halfZ + 0.4, halfZ - 0.4, m / nMullions);
        staticG.add(at(nm('clerestoryMullion', rbox(0.18, stepH - 0.15, 0.10, mats.trim, { bevel: 0.006, seg: 1 })),
          stepX, cY + 0.04, mz));
      }
      if (variant === 'coldStore') {
        staticG.add(at(nm('insulatedClerestoryPanel', rbox(0.14, stepH - 0.22, widZ - 0.6, mats.wall, BEVEL_PRESET.steel)),
          stepX, cY + 0.04, 0));
      } else {
        glassG.add(at(nm('clerestoryGlass', rbox(0.08, stepH - 0.28, widZ - 0.6, mats.glass, { bevel: 0.004, seg: 1 })),
          stepX, cY + 0.04, 0));
      }
    }
  }
  staticG.add(at(nm('roofFasciaTrim', rbox(0.32, 0.36, widZ + 1.05, mats.trim, BEVEL_PRESET.steel)),
    -halfX - 0.10, hHigh + 0.12, 0));

  // --- 7. Tangga beton rata bordes + pagar keselamatan lengkap (mid-rail + pelat dasar, fix WH:serviceStairRail#2) ---
  const landW = 1.45;
  const landD = 1.80;
  const landCenterX = halfX + landW * 0.5;
  staticG.add(at(nm('serviceLanding', rbox(landW, dockFloorH, landD, M.concrete, BEVEL_PRESET.concrete)),
    landCenterX, dockFloorH * 0.5, doorZ));

  // 6 anak tangga beton selebar penuh bordes (1,45 m) sehingga tiang pagar duduk tepat di atas tepi tangga!
  const nSteps = 6;
  const stepD = 0.30;
  for (let i = 0; i < nSteps; i++) {
    const sh = dockFloorH * (1 - (i + 1) / (nSteps + 1));
    const sz = doorZ - landD * 0.5 - (i + 0.5) * stepD;
    staticG.add(at(nm('serviceStairStep', rbox(landW, sh, stepD, M.concrete, { bevel: 0.008, seg: 1 })),
      landCenterX, sh * 0.5, sz));
  }
  // Landasan beton kecil di kaki tangga bawah tempat duduk tiang bawah pagar
  const stairBotZ = doorZ - landD * 0.5 - nSteps * stepD;
  staticG.add(at(nm('serviceStairFootPad', rbox(landW, 0.08, 0.36, M.concrete, { bevel: 0.006, seg: 1 })),
    landCenterX, 0.04, stairBotZ - 0.18));

  // Pagar pegangan pipa keselamatan kuning: tiang berpelat dasar duduk tepat di bordes & tapak tangga + mid-rail + pagar sisi +Z
  const railX = halfX + landW - 0.10;
  const postZ0 = doorZ + landD * 0.5 - 0.10;
  const postZ1 = doorZ - landD * 0.5 + 0.08;
  const postZ2 = stairBotZ - 0.14;
  const railH = 1.02;
  const midH = 0.54;
  const addRailPost = (px, baseY, pz) => {
    staticG.add(at(nm('serviceRailBasePlate', rbox(0.14, 0.025, 0.14, M.darkSteel, { bevel: 0.003, seg: 1 })),
      px, baseY + 0.012, pz));
    staticG.add(pipeBetween(new THREE.Vector3(px, baseY + 0.02, pz), new THREE.Vector3(px, baseY + railH, pz),
      0.026, M.safetyYel, 'serviceStairRail', 10));
  };
  addRailPost(railX, dockFloorH, postZ0);
  addRailPost(railX, dockFloorH, postZ1);
  addRailPost(railX, 0.08, postZ2);
  // Pegangan atas & palang tengah (mid-rail) sepanjang bordes & miring mengikuti tangga
  for (const hOff of [railH, midH]) {
    staticG.add(pipeBetween(new THREE.Vector3(railX, dockFloorH + hOff, postZ0), new THREE.Vector3(railX, dockFloorH + hOff, postZ1), 0.024, M.safetyYel, 'serviceStairRail', 10));
    staticG.add(pipeBetween(new THREE.Vector3(railX, dockFloorH + hOff, postZ1), new THREE.Vector3(railX, 0.08 + hOff, postZ2), 0.024, M.safetyYel, 'serviceStairRail', 10));
    // Pagar penutup sisi depan (+Z) bordes tersambung ke dinding +X
    staticG.add(pipeBetween(new THREE.Vector3(halfX + 0.01, dockFloorH + hOff, postZ0), new THREE.Vector3(railX, dockFloorH + hOff, postZ0), 0.024, M.safetyYel, 'serviceStairRail', 10));
  }

  const personDoor = addAccentedPersonnelDoor(staticG, root, mats, {
    wallOuterX: halfX, wallT, baseY: dockFloorH, z: doorZ, sideX: 1,
  });

  // Panel listrik utama di dinding barat (-X)
  staticG.add(at(nm('electricalPad', rbox(0.60, 0.14, 1.35, M.concrete, BEVEL_PRESET.concrete)),
    -halfX - 0.30, 0.07, -halfZ + 3.2));
  staticG.add(at(nm('mainElectricalCabinet', rbox(0.45, 1.65, 1.15, mats.trim, BEVEL_PRESET.steel)),
    -halfX - 0.24, 0.14 + 0.825, -halfZ + 3.2));

  mergeStaticByMaterial(staticG, 'warehouseStructure', { recursive: true });
  root.add(staticG);
  if (glassG.children.length) root.add(glassG);

  return { personDoors: [personDoor] };
}
