// Submodul struktur rangka H-beam, pondasi, selubung dinding bergelombang (berlubang fisik pintu & jendela),
// dinding segitiga atap (gable), ventilasi atap berkerb, & lampu puncak untuk X Menara Transfer Conveyor.
// Sumber: 📐 spek menara transfer curah kering (R-MESH-01, R-MESH-02, R-MATE-01, R-DETAIL-01).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  BEVEL_PRESET,
  rbox,
  cyl,
  ibeam,
  extrude,
  gussetPlate,
  pipeBetween,
  at,
  nm,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';

const PI = Math.PI;

export function buildStructureAndCladding(R, ctx, mats) {
  const {
    H, W, D, hw, hd, openLower, pedH, plateT, colBaseY, eaveY, colH, colSize,
    platformY, cladBotY, dLeft, dRight, dBot, dTop, winX, winY, winSize,
    roofOverhang, roofRise, halfSpanZ, roofYAt,
  } = ctx;
  const { wallMat, frameMat, chuteMat, glassMat, beaconMat } = mats;

  // === 1. RANGKA STRUKTURAL H-BEAM + PONDASI + PENGAKU ===
  const frameGrp = new THREE.Group();
  frameGrp.name = 'structureFrame';
  const colOffX = hw - colSize / 2;
  const colOffZ = hd - colSize / 2;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * colOffX;
      const cz = sz * colOffZ;
      frameGrp.add(nm('basePedestal', at(rbox(0.56, pedH, 0.56, M.concrete, BEVEL_PRESET.concrete), cx, pedH / 2, cz)));
      frameGrp.add(nm('basePlate', at(rbox(0.44, plateT, 0.44, M.darkSteel, BEVEL_PRESET.steel), cx, pedH + plateT / 2, cz)));
      for (const bx of [-0.15, 0.15]) {
        for (const bz of [-0.15, 0.15]) {
          frameGrp.add(at(createAnchorBolt(0.018, 0.04, M.steel), cx + bx, colBaseY, cz + bz));
        }
      }
      frameGrp.add(nm('cornerColumn', at(ibeam(colSize, colSize, colH, frameMat, { axis: 'y' }), cx, colBaseY + colH / 2, cz)));
    }
  }

  // Balok pengikat horizontal per ~3 m + eave + lantai platform
  const girtLevels = [colBaseY + 0.14, platformY - 0.09, eaveY - 0.10];
  if (eaveY - platformY > 4.2) girtLevels.push((platformY + eaveY) / 2);
  if (platformY - colBaseY > 3.8) girtLevels.push((colBaseY + platformY) / 2);
  for (const gy of girtLevels) {
    for (const sz of [-1, 1]) {
      frameGrp.add(nm('girtBeam', at(ibeam(0.16, 0.20, W - colSize, frameMat, { axis: 'x' }), 0, gy, sz * colOffZ)));
    }
    for (const sx of [-1, 1]) {
      frameGrp.add(nm('girtBeam', at(ibeam(0.16, 0.20, D - colSize, frameMat, { axis: 'z' }), sx * colOffX, gy, 0)));
    }
  }

  // Pelat siku (gusset) rotasi murni (0 skala negatif, R-MESH-02) di sudut platform & atap
  for (const gy of [platformY - 0.18, eaveY - 0.18]) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const g1 = gussetPlate(0.32, 0.32, 0.018, frameMat);
        g1.position.set(sx * (colOffX - colSize / 2), gy, sz * colOffZ);
        if (sx < 0) g1.rotation.x = PI; // +X, -Y (det = +1)
        else g1.rotation.z = PI;        // -X, -Y (det = +1)
        frameGrp.add(nm('gussetPlate', g1));
      }
    }
  }

  // Pengaku diagonal X pada ruang bawah terbuka
  if (openLower) {
    const yA = colBaseY + 0.22;
    const yB = platformY - 0.18;
    const pairs = [
      [new THREE.Vector3(-colOffX, yA, -colOffZ), new THREE.Vector3(colOffX, yB, -colOffZ)],
      [new THREE.Vector3(colOffX, yA, -colOffZ), new THREE.Vector3(-colOffX, yB, -colOffZ)],
      [new THREE.Vector3(-colOffX, yA, -colOffZ), new THREE.Vector3(-colOffX, yB, colOffZ)],
      [new THREE.Vector3(-colOffX, yA, colOffZ), new THREE.Vector3(-colOffX, yB, -colOffZ)],
      [new THREE.Vector3(colOffX, yA, -colOffZ), new THREE.Vector3(colOffX, yB, colOffZ)],
      [new THREE.Vector3(colOffX, yA, colOffZ), new THREE.Vector3(colOffX, yB, -colOffZ)],
    ];
    for (const [pa, pb] of pairs) frameGrp.add(pipeBetween(pa, pb, 0.042, frameMat, 'diagBrace'));
  }

  // Lantai internal ruang katup di ketinggian platform
  frameGrp.add(nm('platformDeck', at(rbox(W - 0.18, 0.06, D - 0.18, M.grating, BEVEL_PRESET.plate), 0, platformY - 0.03, 0)));

  mergeStaticByMaterial(frameGrp, 'structureFrame', { recursive: true });
  R.add(frameGrp);

  // === 2. SELUBUNG DINDING BAJA BERGELOMBANG + BUKAAN PINTU & JENDELA + ATAP GABLE RAPAT ===
  const cladGrp = new THREE.Group();
  cladGrp.name = 'claddingShell';
  const wallH = eaveY - cladBotY;
  const wallMidY = cladBotY + wallH / 2;
  const wallT = 0.05;

  // 3 dinding penuh (-Z, -X, +X)
  cladGrp.add(nm('wallPanel', at(rbox(W - 0.06, wallH, wallT, wallMat, BEVEL_PRESET.plate), 0, wallMidY, -hd + 0.03)));
  cladGrp.add(nm('wallPanel', at(rbox(wallT, wallH, D - 0.06, wallMat, BEVEL_PRESET.plate), -hw + 0.03, wallMidY, 0)));
  cladGrp.add(nm('wallPanel', at(rbox(wallT, wallH, D - 0.06, wallMat, BEVEL_PRESET.plate), hw - 0.03, wallMidY, 0)));

  // Dinding depan (+Z) dengan 2 bukaan fisik nyata: pintu inspeksi (kiri) & jendela intip (kanan) (R-MESH-01)
  const leftEdge = -hw + 0.03;
  const rightEdge = hw - 0.03;
  const wLeft = winX - winSize / 2;
  const wRight = winX + winSize / 2;
  const wBot = winY - winSize / 2;
  const wTop = winY + winSize / 2;
  const addFrontRect = (x0, x1, y0, y1) => {
    const rw = x1 - x0;
    const rh = y1 - y0;
    if (rw > 0.04 && rh > 0.04) {
      cladGrp.add(nm('wallPanel', at(rbox(rw, rh, wallT, wallMat, BEVEL_PRESET.plate), (x0 + x1) / 2, (y0 + y1) / 2, hd - 0.03)));
    }
  };
  // Kolom kiri pintu, strip pintu (bawah & atas), strip antara pintu & jendela, strip jendela (bawah & atas), kolom kanan jendela
  addFrontRect(leftEdge, dLeft, cladBotY, eaveY);
  addFrontRect(dLeft, dRight, cladBotY, dBot);
  addFrontRect(dLeft, dRight, dTop, eaveY);
  addFrontRect(dRight, wLeft, cladBotY, eaveY);
  addFrontRect(wLeft, wRight, cladBotY, wBot);
  addFrontRect(wLeft, wRight, wTop, eaveY);
  addFrontRect(wRight, rightEdge, cladBotY, eaveY);

  // Kusen pintu baja gelap 4 sisi (termasuk ambang bawah)
  const frameT = 0.06;
  const doorW = dRight - dLeft;
  const doorX = (dLeft + dRight) / 2;
  cladGrp.add(nm('doorFrame', at(rbox(frameT, dTop - dBot, 0.09, M.darkSteel, BEVEL_PRESET.plate), dLeft, (dBot + dTop) / 2, hd - 0.02)));
  cladGrp.add(nm('doorFrame', at(rbox(frameT, dTop - dBot, 0.09, M.darkSteel, BEVEL_PRESET.plate), dRight, (dBot + dTop) / 2, hd - 0.02)));
  cladGrp.add(nm('doorFrame', at(rbox(doorW + frameT, frameT, 0.09, M.darkSteel, BEVEL_PRESET.plate), doorX, dTop, hd - 0.02)));
  cladGrp.add(nm('doorFrame', at(rbox(doorW + frameT, 0.04, 0.11, M.darkSteel, BEVEL_PRESET.plate), doorX, dBot + 0.015, hd - 0.01)));

  // Bingkai jendela intip 4 sisi rapat + lorong gelap di belakang kaca (0 rusuk/dinding menutup kaca!)
  const wfT = 0.045;
  cladGrp.add(nm('windowFrame', at(rbox(winSize + wfT * 2, wfT, 0.085, M.darkSteel, BEVEL_PRESET.plate), winX, wTop + wfT / 2 - 0.01, hd - 0.01)));
  cladGrp.add(nm('windowFrame', at(rbox(winSize + wfT * 2, wfT, 0.085, M.darkSteel, BEVEL_PRESET.plate), winX, wBot - wfT / 2 + 0.01, hd - 0.01)));
  cladGrp.add(nm('windowFrame', at(rbox(wfT, winSize, 0.085, M.darkSteel, BEVEL_PRESET.plate), wLeft - wfT / 2 + 0.01, winY, hd - 0.01)));
  cladGrp.add(nm('windowFrame', at(rbox(wfT, winSize, 0.085, M.darkSteel, BEVEL_PRESET.plate), wRight + wfT / 2 - 0.01, winY, hd - 0.01)));

  // Rusuk vertikal bergelombang keempat dinding (melewati rapi bukaan pintu & jendela)
  const ribStep = 0.36;
  const ribCountX = Math.floor((W - 0.5) / ribStep);
  for (let i = 0; i <= ribCountX; i++) {
    const rx = -hw + 0.25 + i * ((W - 0.5) / Math.max(1, ribCountX));
    cladGrp.add(nm('wallRib', at(rbox(0.045, wallH - 0.06, 0.032, wallMat, BEVEL_PRESET.plate), rx, wallMidY, -hd - 0.004)));
    const inDoor = rx >= dLeft - 0.06 && rx <= dRight + 0.06;
    const inWin = rx >= wLeft - 0.06 && rx <= wRight + 0.06;
    if (!inDoor && !inWin) {
      cladGrp.add(nm('wallRib', at(rbox(0.045, wallH - 0.06, 0.032, wallMat, BEVEL_PRESET.plate), rx, wallMidY, hd + 0.004)));
    } else if (inWin) {
      // Rusuk terputus rapi di bawah & atas jendela intip
      const bh = wBot - 0.04 - cladBotY;
      if (bh > 0.08) cladGrp.add(nm('wallRib', at(rbox(0.045, bh, 0.032, wallMat, BEVEL_PRESET.plate), rx, cladBotY + bh / 2, hd + 0.004)));
      const th = eaveY - 0.03 - (wTop + 0.04);
      if (th > 0.08) cladGrp.add(nm('wallRib', at(rbox(0.045, th, 0.032, wallMat, BEVEL_PRESET.plate), rx, wTop + 0.04 + th / 2, hd + 0.004)));
    } else if (inDoor) {
      const bh = dBot - 0.03 - cladBotY;
      if (bh > 0.08) cladGrp.add(nm('wallRib', at(rbox(0.045, bh, 0.032, wallMat, BEVEL_PRESET.plate), rx, cladBotY + bh / 2, hd + 0.004)));
      const th = eaveY - 0.03 - (dTop + 0.04);
      if (th > 0.08) cladGrp.add(nm('wallRib', at(rbox(0.045, th, 0.032, wallMat, BEVEL_PRESET.plate), rx, dTop + 0.04 + th / 2, hd + 0.004)));
    }
  }
  const ribCountZ = Math.floor((D - 0.5) / ribStep);
  for (let i = 0; i <= ribCountZ; i++) {
    const rz = -hd + 0.25 + i * ((D - 0.5) / Math.max(1, ribCountZ));
    cladGrp.add(nm('wallRib', at(rbox(0.032, wallH - 0.06, 0.045, wallMat, BEVEL_PRESET.plate), -hw - 0.004, wallMidY, rz)));
    cladGrp.add(nm('wallRib', at(rbox(0.032, wallH - 0.06, 0.045, wallMat, BEVEL_PRESET.plate), hw + 0.004, wallMidY, rz)));
  }

  // Lis pengikat horizontal tengah (girt trim) agar dinding tinggi lebih proporsional
  for (const ty of [cladBotY + 0.06, eaveY - 0.05]) {
    cladGrp.add(nm('wallTrim', at(rbox(W + 0.04, 0.08, 0.05, M.darkSteel, BEVEL_PRESET.plate), 0, ty, -hd - 0.008)));
    cladGrp.add(nm('wallTrim', at(rbox(0.05, 0.08, D + 0.04, M.darkSteel, BEVEL_PRESET.plate), -hw - 0.008, ty, 0)));
    cladGrp.add(nm('wallTrim', at(rbox(0.05, 0.08, D + 0.04, M.darkSteel, BEVEL_PRESET.plate), hw + 0.008, ty, 0)));
  }

  // Dinding segitiga atap (gable infill) rapat di ujung -X & +X (0 celah hujan!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-hd + 0.02, 0);
  gableShape.lineTo(hd - 0.02, 0);
  gableShape.lineTo(0, roofRise + 0.02);
  gableShape.closePath();
  for (const sx of [-1, 1]) {
    const gMesh = extrude(gableShape, wallT, wallMat, { bevel: 0.004, curveSegments: 2, bevelSegments: 1 });
    gMesh.geometry.translate(0, 0, -wallT / 2);
    gMesh.rotation.y = PI / 2;
    cladGrp.add(nm('gableWall', at(gMesh, sx * (hw - 0.03), eaveY - 0.02, 0)));
  }

  // Atap pelana miring ganda (pelindung hujan) + bubungan
  const slopeLen = Math.hypot(halfSpanZ, roofRise);
  const slopeAng = Math.atan2(roofRise, halfSpanZ);
  for (const sz of [-1, 1]) {
    const rp = rbox(W + roofOverhang * 2, 0.07, slopeLen, wallMat, BEVEL_PRESET.plate);
    rp.position.set(0, eaveY + roofRise / 2, sz * (halfSpanZ / 2));
    rp.rotation.x = sz * slopeAng;
    cladGrp.add(nm('roofPanel', rp));
  }
  cladGrp.add(nm('roofRidge', at(rbox(W + roofOverhang * 2 + 0.04, 0.10, 0.24, M.darkSteel, BEVEL_PRESET.plate), 0, H + 0.02, 0)));

  // Ventilasi pengumpul debu di atap dengan kerb menapak penuh menembus bidang atap miring (0 melayang!)
  const ventX = hw * 0.50;
  const ventZ = -hd * 0.38;
  const ventYLow = roofYAt(Math.abs(ventZ) + 0.30) - 0.10;
  const ventYTop = H + 0.28;
  const ventH = ventYTop - ventYLow;
  cladGrp.add(nm('dustVent', at(rbox(0.62, ventH, 0.56, chuteMat, BEVEL_PRESET.steel), ventX, ventYLow + ventH / 2, ventZ)));
  cladGrp.add(nm('dustVentCap', at(rbox(0.76, 0.075, 0.70, M.darkSteel, BEVEL_PRESET.plate), ventX, ventYTop + 0.04, ventZ)));
  for (const ly of [H + 0.06, H + 0.16]) {
    cladGrp.add(nm('dustVentLouver', at(rbox(0.66, 0.035, 0.60, M.darkSteel, BEVEL_PRESET.plate), ventX, ly, ventZ)));
  }

  // Tiang lampu penanda menapak rapat pada bidang atap miring + pelat flens (0 melayang!)
  const bpX = -hw + 0.28;
  const bpZ = hd - 0.28;
  const bpRoofY = roofYAt(bpZ);
  const bpTopY = H + 0.56;
  const bpH = bpTopY - (bpRoofY - 0.06);
  const bpFlange = rbox(0.16, 0.03, 0.16, M.darkSteel, BEVEL_PRESET.plate);
  bpFlange.position.set(bpX, bpRoofY + 0.015, bpZ);
  bpFlange.rotation.x = slopeAng;
  cladGrp.add(nm('beaconBase', bpFlange));
  cladGrp.add(nm('beaconPole', at(cyl(0.022, 0.026, bpH, M.steel), bpX, bpRoofY - 0.06 + bpH / 2, bpZ)));

  mergeStaticByMaterial(cladGrp, 'claddingShell', { recursive: true });
  R.add(cladGrp);

  // Lampu penanda puncak (terpisah karena emissive) & kaca intip transparan (terpisah karena transparent)
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), beaconMat);
  beacon.position.set(bpX, bpTopY + 0.05, bpZ);
  R.add(nm('statusBeacon', beacon));

  R.add(nm('inspectionWindow', at(rbox(winSize - 0.01, winSize - 0.01, 0.02, glassMat, { bevel: 0.002, seg: 1 }), winX, winY, hd - 0.01)));
}
