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
    roofOverhang, roofRise, halfSpanZ, roofYAt, throughWall, portals = [],
  } = ctx;
  const { wallMat, frameMat, chuteMat, glassMat, beaconMat } = mats;

  const portalHolesFor = (face) => portals
    .filter((pt) => pt.face === face)
    .map((pt) => {
      const u = pt.u ?? 0;
      const w = pt.w ?? 1.56;
      const h = pt.h ?? 1.76;
      return { uMin: u - w / 2, uMax: u + w / 2, vMin: pt.y - h / 2, vMax: pt.y + h / 2, u, y: pt.y, w, h };
    });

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

  // Balok pengikat horizontal per ~3 m + eave + lantai platform (lewati bila menabrak bukaan portal)
  const girtLevels = [colBaseY + 0.14, platformY - 0.09, eaveY - 0.10];
  if (eaveY - platformY > 4.2) girtLevels.push((platformY + eaveY) / 2);
  if (platformY - colBaseY > 3.8) girtLevels.push((colBaseY + platformY) / 2);
  const faceClearOfPortal = (face, y) => !portalHolesFor(face).some((h) => y >= h.vMin - 0.14 && y <= h.vMax + 0.14);
  for (const gy of girtLevels) {
    for (const sz of [-1, 1]) {
      if (faceClearOfPortal(sz < 0 ? '-z' : '+z', gy)) {
        frameGrp.add(nm('girtBeam', at(ibeam(0.16, 0.20, W - colSize, frameMat, { axis: 'x' }), 0, gy, sz * colOffZ)));
      }
    }
    for (const sx of [-1, 1]) {
      if (faceClearOfPortal(sx < 0 ? '-x' : '+x', gy)) {
        frameGrp.add(nm('girtBeam', at(ibeam(0.16, 0.20, D - colSize, frameMat, { axis: 'z' }), sx * colOffX, gy, 0)));
      }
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

  // Lantai internal ruang katup di ketinggian platform (sisakan ruang tengah saat mode throughWall agar bebas conveyor)
  if (throughWall) {
    const walkD = Math.min(0.95, D * 0.30);
    frameGrp.add(nm('platformDeck', at(rbox(W - 0.18, 0.06, walkD, M.grating, BEVEL_PRESET.plate), 0, platformY - 0.03, hd - 0.09 - walkD / 2)));
  } else {
    frameGrp.add(nm('platformDeck', at(rbox(W - 0.18, 0.06, D - 0.18, M.grating, BEVEL_PRESET.plate), 0, platformY - 0.03, 0)));
  }

  mergeStaticByMaterial(frameGrp, 'structureFrame', { recursive: true });
  R.add(frameGrp);

  // === 2. SELUBUNG DINDING BAJA BERGELOMBANG + BUKAAN PINTU, JENDELA & PORTAL CONVEYOR + ATAP GABLE RAPAT ===
  const cladGrp = new THREE.Group();
  cladGrp.name = 'claddingShell';
  const wallH = eaveY - cladBotY;
  const wallMidY = cladBotY + wallH / 2;
  const wallT = 0.05;

  const wLeft = winX - winSize / 2;
  const wRight = winX + winSize / 2;
  const wBot = winY - winSize / 2;
  const wTop = winY + winSize / 2;

  // Bangun dinding berlubang fisik seragam (R-MESH-01) untuk keempat sisi:
  // sumbu horizontal u ∈ [uMin, uMax], vertikal v ∈ [cladBotY, eaveY], dan daftar lubang persegi.
  const buildWallWithHoles = (face, holes) => {
    const isZ = face === '-z' || face === '+z';
    const uMin = isZ ? -hw + 0.03 : -hd + 0.03;
    const uMax = isZ ? hw - 0.03 : hd - 0.03;
    const planePos = face === '-z' ? -hd + 0.03 : face === '+z' ? hd - 0.03 : face === '-x' ? -hw + 0.03 : hw - 0.03;
    const clipped = holes.map((h) => ({
      uMin: Math.max(uMin, h.uMin),
      uMax: Math.min(uMax, h.uMax),
      vMin: Math.max(cladBotY, h.vMin),
      vMax: Math.min(eaveY, h.vMax),
    })).filter((h) => h.uMax > h.uMin + 0.02 && h.vMax > h.vMin + 0.02);

    const us = [...new Set([uMin, uMax, ...clipped.flatMap((h) => [h.uMin, h.uMax])])].sort((a, b) => a - b);
    const vs = [...new Set([cladBotY, eaveY, ...clipped.flatMap((h) => [h.vMin, h.vMax])])].sort((a, b) => a - b);
    for (let i = 0; i < us.length - 1; i++) {
      const ua = us[i], ub = us[i + 1], uw = ub - ua;
      if (uw < 0.04) continue;
      for (let j = 0; j < vs.length - 1; j++) {
        const va = vs[j], vb = vs[j + 1], vh = vb - va;
        if (vh < 0.04) continue;
        const uc = (ua + ub) / 2, vc = (va + vb) / 2;
        if (clipped.some((h) => uc > h.uMin && uc < h.uMax && vc > h.vMin && vc < h.vMax)) continue;
        const m = isZ
          ? at(rbox(uw, vh, wallT, wallMat, BEVEL_PRESET.plate), uc, vc, planePos)
          : at(rbox(wallT, vh, uw, wallMat, BEVEL_PRESET.plate), planePos, vc, uc);
        cladGrp.add(nm('wallPanel', m));
      }
    }
  };

  const frontHoles = [
    { uMin: dLeft, uMax: dRight, vMin: dBot, vMax: dTop },
    { uMin: wLeft, uMax: wRight, vMin: wBot, vMax: wTop },
    ...portalHolesFor('+z'),
  ];
  const holesByFace = {
    '-z': portalHolesFor('-z'),
    '+z': frontHoles,
    '-x': portalHolesFor('-x'),
    '+x': portalHolesFor('+x'),
  };
  for (const face of ['-z', '+z', '-x', '+x']) buildWallWithHoles(face, holesByFace[face]);

  // Kerah bingkai portal 4 sisi rata dinding untuk setiap conveyor yang menembus menara
  for (const face of ['-z', '+z', '-x', '+x']) {
    const isZ = face === '-z' || face === '+z';
    const planeOut = face === '-z' ? -hd : face === '+z' ? hd : face === '-x' ? -hw : hw;
    const ft = 0.075, fd = 0.16;
    for (const pHole of portalHolesFor(face)) {
      const { u, y: py, w: pw, h: ph } = pHole;
      const v0 = Math.max(cladBotY, py - ph / 2);
      const v1 = Math.min(eaveY, py + ph / 2);
      const pvh = v1 - v0;
      const pvc = (v0 + v1) / 2;
      if (pvh < 0.10) continue;
      if (isZ) {
        cladGrp.add(nm('portalFrame', at(rbox(pw + ft * 2, ft, fd, M.darkSteel, BEVEL_PRESET.plate), u, v1 + ft / 2 - 0.01, planeOut)));
        if (v0 > cladBotY + 0.05) {
          cladGrp.add(nm('portalFrame', at(rbox(pw + ft * 2, ft, fd, M.darkSteel, BEVEL_PRESET.plate), u, v0 - ft / 2 + 0.01, planeOut)));
        }
        cladGrp.add(nm('portalFrame', at(rbox(ft, pvh, fd, M.darkSteel, BEVEL_PRESET.plate), u - pw / 2 - ft / 2 + 0.01, pvc, planeOut)));
        cladGrp.add(nm('portalFrame', at(rbox(ft, pvh, fd, M.darkSteel, BEVEL_PRESET.plate), u + pw / 2 + ft / 2 - 0.01, pvc, planeOut)));
      } else {
        cladGrp.add(nm('portalFrame', at(rbox(fd, ft, pw + ft * 2, M.darkSteel, BEVEL_PRESET.plate), planeOut, v1 + ft / 2 - 0.01, u)));
        if (v0 > cladBotY + 0.05) {
          cladGrp.add(nm('portalFrame', at(rbox(fd, ft, pw + ft * 2, M.darkSteel, BEVEL_PRESET.plate), planeOut, v0 - ft / 2 + 0.01, u)));
        }
        cladGrp.add(nm('portalFrame', at(rbox(fd, pvh, ft, M.darkSteel, BEVEL_PRESET.plate), planeOut, pvc, u - pw / 2 - ft / 2 + 0.01)));
        cladGrp.add(nm('portalFrame', at(rbox(fd, pvh, ft, M.darkSteel, BEVEL_PRESET.plate), planeOut, pvc, u + pw / 2 + ft / 2 - 0.01)));
      }
    }
  }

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

  // Rusuk vertikal bergelombang keempat dinding (terputus rapi melewati semua bukaan pintu, jendela, & portal)
  const addRibsForFace = (face, uSpan, outSign) => {
    const isZ = face === '-z' || face === '+z';
    const ribCount = Math.floor((uSpan - 0.5) / 0.36);
    const holes = holesByFace[face];
    const planeOut = (isZ ? hd : hw) + 0.004;
    for (let i = 0; i <= ribCount; i++) {
      const u = -uSpan / 2 + 0.25 + i * ((uSpan - 0.5) / Math.max(1, ribCount));
      const blocking = holes.filter((h) => u >= h.uMin - 0.06 && u <= h.uMax + 0.06).sort((a, b) => a.vMin - b.vMin);
      let cursor = cladBotY + 0.03;
      for (const h of blocking) {
        const segTop = h.vMin - 0.04;
        if (segTop - cursor > 0.08) {
          const rh = segTop - cursor;
          const m = isZ
            ? at(rbox(0.045, rh, 0.032, wallMat, BEVEL_PRESET.plate), u, cursor + rh / 2, outSign * planeOut)
            : at(rbox(0.032, rh, 0.045, wallMat, BEVEL_PRESET.plate), outSign * planeOut, cursor + rh / 2, u);
          cladGrp.add(nm('wallRib', m));
        }
        cursor = Math.max(cursor, h.vMax + 0.04);
      }
      const tailTop = eaveY - 0.03;
      if (tailTop - cursor > 0.08) {
        const rh = tailTop - cursor;
        const m = isZ
          ? at(rbox(0.045, rh, 0.032, wallMat, BEVEL_PRESET.plate), u, cursor + rh / 2, outSign * planeOut)
          : at(rbox(0.032, rh, 0.045, wallMat, BEVEL_PRESET.plate), outSign * planeOut, cursor + rh / 2, u);
        cladGrp.add(nm('wallRib', m));
      }
    }
  };
  addRibsForFace('-z', W, -1);
  addRibsForFace('+z', W, 1);
  addRibsForFace('-x', D, -1);
  addRibsForFace('+x', D, 1);

  // Lis pengikat horizontal (girt trim) — lewati bagian bawah jika terpotong portal bawah (apron)
  for (const ty of [cladBotY + 0.06, eaveY - 0.05]) {
    const clearTrim = (face) => !holesByFace[face].some((h) => ty >= h.vMin - 0.06 && ty <= h.vMax + 0.06);
    if (clearTrim('-z')) cladGrp.add(nm('wallTrim', at(rbox(W + 0.04, 0.08, 0.05, M.darkSteel, BEVEL_PRESET.plate), 0, ty, -hd - 0.008)));
    if (clearTrim('-x')) cladGrp.add(nm('wallTrim', at(rbox(0.05, 0.08, D + 0.04, M.darkSteel, BEVEL_PRESET.plate), -hw - 0.008, ty, 0)));
    if (clearTrim('+x')) cladGrp.add(nm('wallTrim', at(rbox(0.05, 0.08, D + 0.04, M.darkSteel, BEVEL_PRESET.plate), hw + 0.008, ty, 0)));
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
  const ventZ = (ctx.hasTopInlet && (ctx.topInletZ ?? 0) < -0.2) ? hd * 0.38 : -hd * 0.38;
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
