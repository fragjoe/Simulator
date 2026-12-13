// Kabin cab-over-engine (COE) modern untuk aset FT Truk Flatbed & Palet Karung (📐 spek/flatbed-truck.md).
// Mengikuti kualitas kabin halus bulk-truck: profil extrude melengkung, bingkai kaca utuh ber-ceruk interior gelap,
// kaca samping trapesium miring sejajar pilar A, wiper 3-bagian, spion tanduk, sun visor, strobo atap, & knalpot.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, extrude, tube, pipeBetween, arcSeg, BEVEL_PRESET, at, nm, pivot, decal, canvasTexture, mergeStaticByMaterial } from '../../../core/helpers.js';

const PI = Math.PI;

function roundedPolyPath(pts, r, asHole = false) {
  const n = pts.length;
  const p = asHole ? new THREE.Path() : new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0], v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const rr = Math.min(r, l1 * 0.4, l2 * 0.4);
    const p1x = curr[0] + (v1x / l1) * rr, p1y = curr[1] + (v1y / l1) * rr;
    const p2x = curr[0] + (v2x / l2) * rr, p2y = curr[1] + (v2y / l2) * rr;
    if (i === 0) p.moveTo(p1x, p1y);
    else p.lineTo(p1x, p1y);
    p.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  p.closePath();
  return p;
}

function insetConvexCCW(pts, dist) {
  const n = pts.length;
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    lines.push({ x: a[0] - (dy / len) * dist, y: a[1] + (dx / len) * dist, dx, dy });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const l1 = lines[(i - 1 + n) % n];
    const l2 = lines[i];
    const det = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(det) < 1e-6) out.push([l2.x, l2.y]);
    else {
      const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / det;
      out.push([l1.x + t * l1.dx, l1.y + t * l1.dy]);
    }
  }
  return out;
}

function roundedRectPath(w, h, r, asHole = false) {
  const hw = w * 0.5, hh = h * 0.5;
  const rr = Math.min(r, hw - 0.005, hh - 0.005);
  const p = asHole ? new THREE.Path() : new THREE.Shape();
  p.moveTo(-hw + rr, -hh);
  p.lineTo(hw - rr, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  p.lineTo(hw, hh - rr);
  p.quadraticCurveTo(hw, hh, hw - rr, hh);
  p.lineTo(-hw + rr, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  p.lineTo(-hw, -hh + rr);
  p.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  return p;
}

function buildWindowFrame(outerW, outerH, frameT, depth, outerR, mat) {
  const s = roundedRectPath(outerW, outerH, outerR, false);
  const innerR = Math.max(0.015, outerR - frameT * 0.65);
  s.holes.push(roundedRectPath(Math.max(0.1, outerW - frameT * 2), Math.max(0.1, outerH - frameT * 2), innerR, true));
  const m = extrude(s, depth, mat, { bevel: 0.008, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -depth * 0.5);
  return m;
}

function buildSlopedSideWindow(outerPts, frameT, depth, outerR, { matFrame, matGlass }) {
  const innerPts = insetConvexCCW(outerPts, frameT);
  const innerR = Math.max(0.015, outerR - frameT * 0.65);
  const frameShape = roundedPolyPath(outerPts, outerR, false);
  frameShape.holes.push(roundedPolyPath(innerPts, innerR, true));
  const frameMesh = extrude(frameShape, depth, matFrame, { bevel: 0.008, curveSegments: 8, bevelSegments: 1 });
  frameMesh.geometry.translate(0, 0, -depth * 0.5);

  const glassMesh = extrude(roundedPolyPath(insetConvexCCW(outerPts, frameT * 0.88), innerR, false), 0.016, matGlass, { bevel: 0, curveSegments: 8, bevelSegments: 1 });
  glassMesh.geometry.translate(0, 0, -0.008);
  return { frameMesh, glassMesh };
}

function createDoorOutlineTexture(geom, flipX = false) {
  const { xMin, xMax, yMin, yMax, doorX0, ax, archCy, archR, kneeBotY, slopeBotY, slopeTopY, cabX1, frontSlopeDx } = geom;
  const W = 512, H = 512;
  const px = (x) => {
    const u = (x - xMin) / (xMax - xMin);
    return (flipX ? 1 - u : u) * W;
  };
  const py = (y) => (1 - (y - yMin) / (yMax - yMin)) * H;
  const frontDoorAtY = (y) => {
    const inset = 0.135;
    if (y <= kneeBotY) return cabX1 - inset;
    if (y < slopeBotY) {
      const u = THREE.MathUtils.clamp((y - kneeBotY) / (slopeBotY - kneeBotY), 0, 1);
      return cabX1 - 0.035 * (u * u) - inset;
    }
    const t = THREE.MathUtils.clamp((y - slopeBotY) / (slopeTopY - slopeBotY), 0, 1);
    return cabX1 - 0.035 - frontSlopeDx * t - inset;
  };
  return canvasTexture(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(14, 18, 24, 0.85)';
    g.lineWidth = 6;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const rArch = archR + 0.05;
    const yTop = Math.min(yMax - 0.14, slopeTopY - 0.01);
    const yStepBot = yMin + 0.04;
    const aB = Math.acos(THREE.MathUtils.clamp((doorX0 - ax) / rArch, -0.95, 0.95));
    const aF = Math.asin(THREE.MathUtils.clamp((yStepBot - archCy) / rArch, -0.95, 0.95));
    const archFrontX = ax + Math.cos(aF) * rArch;
    g.beginPath();
    g.moveTo(px(doorX0), py(yTop));
    g.lineTo(px(frontDoorAtY(yTop)), py(yTop));
    g.lineTo(px(frontDoorAtY(slopeBotY)), py(slopeBotY));
    g.lineTo(px(frontDoorAtY(kneeBotY)), py(kneeBotY));
    g.lineTo(px(frontDoorAtY(yStepBot)), py(yStepBot));
    g.lineTo(px(archFrontX), py(yStepBot));
    for (let i = 1; i <= 18; i++) {
      const a = THREE.MathUtils.lerp(aF, aB, i / 18);
      g.lineTo(px(ax + Math.cos(a) * rArch), py(archCy + Math.sin(a) * rArch));
    }
    g.closePath();
    g.stroke();
    const yBelt = slopeBotY - 0.12;
    g.strokeStyle = 'rgba(16, 20, 26, 0.34)';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(px(xMin + 0.08), py(yBelt));
    g.lineTo(px(frontDoorAtY(yBelt)), py(yBelt));
    g.stroke();
  });
}

// Bangun kabin COE modern lengkap (bodi, gril, bumper, kaca berkusen, wiper, spion, visor, strobo, knalpot).
export function buildTruckCab(parent, spec, mats) {
  const { cabX0, cabX1, cabTopY, cabW, wheelR, frontAxleX, railZ, isSemi } = spec;
  const staticG = new THREE.Group();
  staticG.name = 'truckCab';
  const glassG = new THREE.Group();
  glassG.name = 'cabGlass';

  const hw = cabW * 0.5;
  const cabBotY = wheelR + 0.14;
  const archR = wheelR + 0.125;
  const ax = frontAxleX;
  const archCy = wheelR;
  const aStart = PI - Math.asin(THREE.MathUtils.clamp((cabBotY - archCy) / archR, -0.95, 0.95));
  const aEnd = Math.asin(THREE.MathUtils.clamp((cabBotY - archCy) / archR, -0.95, 0.95));
  const cabH = cabTopY - cabBotY;
  const kneeBotY = cabBotY + cabH * 0.38;
  const slopeBotY = cabBotY + cabH * 0.46;
  const slopeTopY = cabTopY - 0.15;
  const frontSlopeDx = 0.17; // kemiringan muka depan ±6–8° (📐 spek §3)
  const wsSlopeAng = Math.atan2(frontSlopeDx, slopeTopY - slopeBotY);
  const wsY0 = slopeBotY + 0.03;
  const wsY1 = cabTopY - 0.19;
  const wsH = wsY1 - wsY0;
  const wsMidY = (wsY0 + wsY1) * 0.5;
  const wsMidX = cabX1 - 0.035 - (wsMidY - slopeBotY) * Math.tan(wsSlopeAng);
  const wsW = cabW - 0.28;
  const doorX0 = ax - 0.14;

  // 1. Bodi kabin COE berongga (bagian bawah + atap + dinding belakang + pilar A/B/C) agar interior terlihat (R-DETAIL-01)
  const lowTopY = wsY0 + 0.03;
  const lowFrontX = cabX1 - 0.035 - (lowTopY - slopeBotY) * Math.tan(wsSlopeAng);
  const lowS = new THREE.Shape();
  lowS.moveTo(cabX0 + 0.06, cabBotY);
  if (ax - archR > cabX0 + 0.08) lowS.lineTo(ax - archR, cabBotY);
  lowS.absarc(ax, archCy, archR, aStart, aEnd, true);
  lowS.lineTo(cabX1 - 0.09, cabBotY);
  lowS.quadraticCurveTo(cabX1, cabBotY, cabX1, cabBotY + 0.14);
  lowS.lineTo(cabX1, kneeBotY);
  lowS.quadraticCurveTo(cabX1, slopeBotY - 0.06, cabX1 - 0.035, slopeBotY);
  lowS.lineTo(lowFrontX, lowTopY);
  lowS.lineTo(cabX0, lowTopY);
  lowS.lineTo(cabX0, cabBotY + 0.06);
  lowS.quadraticCurveTo(cabX0, cabBotY, cabX0 + 0.06, cabBotY);
  lowS.closePath();
  const cabLow = extrude(lowS, cabW, mats.cab, { bevel: 0.055, curveSegments: 10, bevelSegments: 2 });
  cabLow.geometry.translate(0, 0, -hw);
  staticG.add(nm('truckCabBody', cabLow));

  const roofBotY = wsY1 - 0.02;
  const roofFrontX = cabX1 - 0.035 - (roofBotY - slopeBotY) * Math.tan(wsSlopeAng);
  const roofS = new THREE.Shape();
  roofS.moveTo(cabX0, roofBotY);
  roofS.lineTo(roofFrontX, roofBotY);
  roofS.lineTo(cabX1 - 0.035 - frontSlopeDx, slopeTopY);
  roofS.quadraticCurveTo(cabX1 - 0.07 - frontSlopeDx, cabTopY, cabX1 - 0.28 - frontSlopeDx, cabTopY);
  roofS.lineTo(cabX0 + 0.14, cabTopY);
  roofS.quadraticCurveTo(cabX0, cabTopY, cabX0, cabTopY - 0.14);
  roofS.closePath();
  const cabRoof = extrude(roofS, cabW, mats.cab, { bevel: 0.055, curveSegments: 10, bevelSegments: 2 });
  cabRoof.geometry.translate(0, 0, -hw);
  staticG.add(nm('truckCabRoof', cabRoof));

  // Dinding belakang kabin + pilar A miring, pilar B, & pilar C (membingkai rapat kaca tanpa celah)
  staticG.add(nm('cabRearWall', at(rbox(0.14, wsH + 0.12, cabW - 0.04, mats.cab, BEVEL_PRESET.plate), cabX0 + 0.07, wsMidY, 0)));
  for (const sz of [-1, +1]) {
    const pA = rbox(0.16, wsH + 0.14, 0.15, mats.cab, BEVEL_PRESET.plate);
    pA.position.set(wsMidX - 0.065, wsMidY, sz * (hw - 0.075));
    pA.rotation.z = wsSlopeAng;
    staticG.add(nm('cabPillarA', pA));
    staticG.add(nm('cabPillarB', at(rbox(0.24, wsH + 0.12, 0.12, mats.cab, BEVEL_PRESET.plate), doorX0 - 0.01, wsMidY, sz * (hw - 0.06))));
    staticG.add(nm('cabPillarC', at(rbox(0.18, wsH + 0.12, 0.12, mats.cab, BEVEL_PRESET.plate), cabX0 + 0.09, wsMidY, sz * (hw - 0.06))));
  }

  // Interior kokpit di balik kaca transparan: dek interior, dasbor, panel instrumen, setir kanan (RHD), & 2 kursi (R-DETAIL-01)
  const intW = cabW - 0.26;
  staticG.add(nm('cabInteriorFloor', at(rbox(cabX1 - cabX0 - 0.34, 0.06, intW, mats.cabInterior, { bevel: 0.004, seg: 1 }), (cabX0 + cabX1) * 0.5 - 0.04, wsY0 - 0.02, 0)));
  staticG.add(nm('cabDashboard', at(rbox(0.36, 0.20, intW, mats.cabInterior, BEVEL_PRESET.plate), wsMidX - 0.24, wsY0 + 0.06, 0)));
  const driverZ = hw * 0.44; // 📐 posisi setir kanan truk Hino Indonesia
  staticG.add(nm('cabGaugeHood', at(rbox(0.24, 0.11, 0.46, M.darkSteel, BEVEL_PRESET.plate), wsMidX - 0.22, wsY0 + 0.19, driverZ)));
  staticG.add(pipeBetween(new THREE.Vector3(wsMidX - 0.26, wsY0 + 0.04, driverZ), new THREE.Vector3(wsMidX - 0.44, wsY0 + 0.24, driverZ), 0.026, M.darkSteel, 'cabSteeringColumn'));
  const stWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.020, 10, arcSeg(0.16)), M.rubber);
  stWheel.position.set(wsMidX - 0.45, wsY0 + 0.23, driverZ);
  stWheel.rotation.y = PI * 0.5;
  stWheel.rotation.z = -0.45;
  staticG.add(nm('cabSteeringWheel', stWheel));
  const seatBackH = Math.min(0.54, wsH * 0.66);
  for (const sz of [-1, +1]) {
    const seatZ = sz * (hw * 0.44);
    const seatX = cabX0 + 0.50;
    staticG.add(nm('cabSeatBase', at(rbox(0.46, 0.10, 0.48, M.rubber, BEVEL_PRESET.plate), seatX + 0.12, wsY0 + 0.05, seatZ)));
    const back = rbox(0.10, seatBackH, 0.46, M.rubber, BEVEL_PRESET.plate);
    back.position.set(seatX - 0.10, wsY0 + 0.06 + seatBackH * 0.5, seatZ);
    back.rotation.z = 0.16;
    staticG.add(nm('cabSeatBack', back));
    staticG.add(nm('cabSeatHeadrest', at(rbox(0.08, 0.13, 0.26, M.darkSteel, BEVEL_PRESET.plate), seatX - 0.14, wsY0 + 0.06 + seatBackH + 0.075, seatZ)));
  }

  // Bibir karet lengkung roda depan
  for (const sz of [-1, +1]) {
    const flarePts = [];
    for (let i = 0; i <= 10; i++) {
      const a = THREE.MathUtils.lerp(aStart, aEnd, i / 10);
      flarePts.push(new THREE.Vector3(ax + Math.cos(a) * (archR + 0.01), archCy + Math.sin(a) * (archR + 0.01), sz * (hw + 0.01)));
    }
    staticG.add(nm('cabWheelArchFlare', tube(new THREE.CatmullRomCurve3(flarePts), 0.03, M.rubber, 12)));
  }

  // Deflektor angin atap khusus traktor Semi-Trailer (berhenti di belakang strobo atap agar 0 tumpang tindih)
  if (isSemi) {
    const defS = new THREE.Shape();
    defS.moveTo(cabX0 + 0.10, cabTopY - 0.02);
    defS.lineTo(cabX1 - 0.78, cabTopY - 0.02);
    defS.quadraticCurveTo(cabX0 + 0.68, cabTopY + 0.28, cabX0 + 0.10, cabTopY + 0.22);
    defS.closePath();
    const defM = extrude(defS, cabW - 0.26, mats.cab, { bevel: 0.028, curveSegments: 8, bevelSegments: 1 });
    defM.geometry.translate(0, 0, -(cabW - 0.26) * 0.5);
    staticG.add(nm('cabRoofDeflector', defM));
  }

  // 2. Bumper depan baja + lampu utama + sein + plat nomor
  const bumperX = cabX1 + 0.015;
  const bumperY = cabBotY + 0.04;
  staticG.add(nm('cabBumper', at(rbox(0.22, 0.40, cabW + 0.04, M.darkSteel, BEVEL_PRESET.structural), bumperX, bumperY, 0)));
  staticG.add(nm('cabBumperStep', at(rbox(0.07, 0.11, 0.70, M.grating, { bevel: 0.004, seg: 1 }), bumperX + 0.09, bumperY + 0.04, 0)));
  staticG.add(nm('frontLicensePlate', at(rbox(0.02, 0.11, 0.42, M.steel, { bevel: 0.003, seg: 1 }), bumperX + 0.115, bumperY - 0.11, 0)));
  for (const sz of [-1, +1]) {
    const lz = sz * (hw - 0.28);
    staticG.add(nm('cabHeadlampBox', at(rbox(0.07, 0.18, 0.38, M.castIron, BEVEL_PRESET.plate), bumperX + 0.09, bumperY + 0.02, lz)));
    parent.add(nm('cabHeadlamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, 0.22), mats.headlamp), bumperX + 0.13, bumperY + 0.02, lz - sz * 0.045)));
    parent.add(nm('cabTurnSignal', at(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, 0.09), mats.amberLight), bumperX + 0.13, bumperY + 0.02, lz + sz * 0.12)));
  }

  // 3. Gril radiator depan bertingkat + emblem
  const grilY0 = cabBotY + 0.28;
  const grilY1 = slopeBotY - 0.08;
  const grilH = Math.max(0.38, grilY1 - grilY0);
  const grilY = (grilY0 + grilY1) * 0.5;
  const grilW = cabW - 0.78;
  const grilFrame = buildWindowFrame(grilW + 0.12, grilH + 0.08, 0.06, 0.055, 0.075, M.darkSteel);
  grilFrame.rotation.y = PI / 2;
  staticG.add(nm('cabGrilleFrame', at(grilFrame, cabX1 + 0.012, grilY, 0)));
  staticG.add(nm('cabGrilleRecess', at(rbox(0.045, grilH - 0.04, grilW, mats.cabInterior, { bevel: 0.004, seg: 1 }), cabX1 - 0.005, grilY, 0)));
  for (let k = 0; k < 4; k++) {
    const sy = THREE.MathUtils.lerp(grilY0 + 0.08, grilY1 - 0.08, k / 3);
    staticG.add(nm('cabGrilleSlat', at(rbox(0.04, 0.046, grilW - 0.08 + k * 0.02, M.steel, BEVEL_PRESET.plate), cabX1 + 0.024, sy, 0)));
  }
  staticG.add(nm('cabEmblemPlate', at(rbox(0.036, 0.10, 0.24, M.steel, BEVEL_PRESET.plate), cabX1 + 0.03, grilY1 - 0.10, 0)));

  // 4. Kaca depan lebar berkusen karet hitam (tembus pandang ke interior) + 2 wiper istirahat natural
  const wsGroup = pivot('cabWindshield', wsMidX, wsMidY, 0);
  wsGroup.rotation.z = wsSlopeAng;
  const wsFrame = buildWindowFrame(wsW + 0.06, wsH + 0.06, 0.06, 0.07, 0.075, M.rubber);
  wsFrame.rotation.y = PI / 2;
  wsGroup.add(nm('cabWindshieldFrame', at(wsFrame, 0.022, 0, 0)));
  for (const wz of [-wsW * 0.30, +wsW * 0.05]) {
    const pShaft = cyl(0.020, 0.024, 0.055, M.darkSteel);
    pShaft.rotation.z = PI / 2;
    wsGroup.add(nm('cabWiperPivot', at(pShaft, 0.036, -wsH * 0.5 - 0.034, wz)));
    wsGroup.add(pipeBetween(new THREE.Vector3(0.058, -wsH * 0.5 - 0.034, wz), new THREE.Vector3(0.056, -wsH * 0.36, wz + 0.34), 0.009, M.darkSteel, 'cabWiperArm'));
    wsGroup.add(pipeBetween(new THREE.Vector3(0.048, -wsH * 0.38, wz + 0.14), new THREE.Vector3(0.048, -wsH * 0.33, wz + 0.54), 0.012, M.rubber, 'cabWiperBlade'));
  }
  staticG.add(wsGroup);

  const wsGlass = nm('cabWindshieldGlass', new THREE.Mesh(new THREE.BoxGeometry(0.016, wsH - 0.06, wsW - 0.06), mats.glass));
  wsGlass.position.set(wsMidX + 0.030 * Math.cos(wsSlopeAng), wsMidY + 0.030 * Math.sin(wsSlopeAng), 0);
  wsGlass.rotation.z = wsSlopeAng;
  glassG.add(wsGlass);

  // 5. Sun visor + lampu clearance + lampu strobo kuning atap
  const visorX = cabX1 - 0.16;
  const visorY = cabTopY - 0.10;
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.06, -0.02);
  vShape.lineTo(0.24, -0.05);
  vShape.lineTo(0.22, -0.10);
  vShape.lineTo(-0.08, -0.055);
  vShape.closePath();
  const visorMesh = extrude(vShape, cabW - 0.06, M.darkSteel, { bevel: 0.01, curveSegments: 4, bevelSegments: 1 });
  visorMesh.geometry.translate(0, 0, -(cabW - 0.06) * 0.5);
  staticG.add(nm('cabSunVisor', at(visorMesh, visorX, visorY, 0)));
  for (const vz of [-hw + 0.26, -0.40, +0.40, +hw - 0.26]) {
    staticG.add(nm('cabSunVisorBracket', at(rbox(0.16, 0.04, 0.04, M.darkSteel, BEVEL_PRESET.plate), visorX - 0.07, visorY - 0.06, vz)));
  }
  for (const lz of [-0.66, +0.66]) {
    staticG.add(nm('cabClearanceHousing', at(rbox(0.036, 0.04, 0.16, M.castIron, { bevel: 0.004, seg: 1 }), visorX + 0.23, visorY - 0.07, lz)));
    parent.add(nm('cabClearanceLens', at(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.12), mats.amberLight), visorX + 0.25, visorY - 0.07, lz)));
  }
  const beaconX = isSemi ? cabX1 - 0.56 : cabX1 - 0.68;
  staticG.add(nm('cabBeaconBase', at(cyl(0.08, 0.095, 0.05, M.darkSteel), beaconX, cabTopY + 0.022, 0)));
  parent.add(nm('cabSafetyBeacon', at(cyl(0.064, 0.074, 0.11, mats.amberLight), beaconX, cabTopY + 0.10, 0)));

  // 6. Kaca samping trapesium miring + kaca belakang pilar B + garis pintu + spion tanduk + tangga
  const archFrontBot = ax + Math.sqrt(Math.max(0.01, archR * archR - (cabBotY - archCy) * (cabBotY - archCy)));
  const doorX1 = cabX1 - 0.135;
  const stepX = (archFrontBot + 0.06 + doorX1 - 0.02) * 0.5;
  const stepW = Math.min(0.36, Math.max(0.24, doorX1 - archFrontBot - 0.09));
  const winBackX = doorX0 + 0.10;
  const winBotY = wsY0 - 0.01;
  const winTopY = wsY1 + 0.01;
  const winFrontAtY = (y) => cabX1 - 0.035 - (y - slopeBotY) * Math.tan(wsSlopeAng) - 0.135 - 0.085;
  const doorWinPts = [[winBackX, winBotY], [winFrontAtY(winBotY), winBotY], [winFrontAtY(winTopY), winTopY], [winBackX, winTopY]];
  const qWinX0 = cabX0 + 0.16;
  const qWinX1 = doorX0 - 0.12;
  const qWinLen = Math.max(0.34, qWinX1 - qWinX0);
  const qWinMidX = (qWinX0 + qWinX1) * 0.5;

  const outlineGeom = { xMin: cabX0, xMax: cabX1, yMin: cabBotY, yMax: cabTopY, doorX0, ax, archCy, archR, kneeBotY, slopeBotY, slopeTopY, cabX1, frontSlopeDx };
  const doorTexR = createDoorOutlineTexture(outlineGeom, false);
  const doorTexL = createDoorOutlineTexture(outlineGeom, true);

  for (const sz of [-1, +1]) {
    const zFace = sz * hw;
    const dOut = decal(cabX1 - cabX0, cabTopY - cabBotY, sz > 0 ? doorTexR : doorTexL, { transparent: true });
    dOut.position.set((cabX0 + cabX1) * 0.5, (cabBotY + cabTopY) * 0.5, zFace + sz * 0.004);
    dOut.rotation.y = sz > 0 ? 0 : PI;
    parent.add(nm('cabDoorOutline', dOut));

    const doorWin = buildSlopedSideWindow(doorWinPts, 0.05, 0.06, 0.06, { matFrame: M.rubber, matGlass: mats.glass });
    staticG.add(nm('cabSideWinFrame', at(doorWin.frameMesh, 0, 0, zFace + sz * 0.010)));
    glassG.add(nm('cabSideWinGlass', at(doorWin.glassMesh, 0, 0, zFace + sz * 0.012)));

    const qFrame = buildWindowFrame(qWinLen + 0.05, wsH + 0.03, 0.05, 0.06, 0.055, M.rubber);
    staticG.add(nm('cabRearQuarterFrame', at(qFrame, qWinMidX, wsMidY, zFace + sz * 0.010)));
    glassG.add(nm('cabRearQuarterGlass', at(new THREE.Mesh(new THREE.BoxGeometry(qWinLen - 0.06, wsH - 0.07, 0.014), mats.glass), qWinMidX, wsMidY, zFace + sz * 0.012)));

    staticG.add(nm('cabDoorHandle', at(rbox(0.16, 0.048, 0.042, M.darkSteel, BEVEL_PRESET.plate), doorX0 + 0.14, wsY0 - 0.18, zFace + sz * 0.02)));
    // Pegangan pintu vertikal dengan 2 braket atas-bawah menambat rapat ke bodi kabin (R-MATE-02)
    const ghX = doorX0 - 0.05, ghY0 = cabBotY + 0.48, ghY1 = Math.min(wsY0 + 0.18, cabBotY + 0.96), ghZ = zFace + sz * 0.050;
    staticG.add(pipeBetween(new THREE.Vector3(ghX, ghY0, ghZ), new THREE.Vector3(ghX, ghY1, ghZ), 0.015, M.darkSteel, 'cabGrabHandle'));
    for (const gy of [ghY0, ghY1]) {
      staticG.add(pipeBetween(new THREE.Vector3(ghX, gy, zFace - sz * 0.01), new THREE.Vector3(ghX, gy, ghZ), 0.014, M.darkSteel, 'cabGrabHandleBracket'));
    }

    // Spion tanduk kiri-kanan (menambat ke pilar A padat)
    const mTopY = wsY1 - 0.04, mBotY = wsY0 + 0.04;
    const mTopX = cabX1 - 0.035 - frontSlopeDx - 0.14;
    const mBotX = cabX1 - 0.14;
    const mOuterX = mBotX + 0.10;
    const mZ = sz * (hw + 0.22);
    staticG.add(pipeBetween(new THREE.Vector3(mTopX, mTopY, zFace - sz * 0.04), new THREE.Vector3(mOuterX, mTopY, mZ), 0.016, M.darkSteel, 'cabMirrorArm'));
    staticG.add(pipeBetween(new THREE.Vector3(mBotX, mBotY, zFace - sz * 0.04), new THREE.Vector3(mOuterX, mBotY, mZ), 0.016, M.darkSteel, 'cabMirrorArm'));
    staticG.add(pipeBetween(new THREE.Vector3(mOuterX, mBotY, mZ), new THREE.Vector3(mOuterX, mTopY, mZ), 0.016, M.darkSteel, 'cabMirrorPost'));
    staticG.add(nm('cabMirrorHousing', at(rbox(0.075, Math.min(0.36, wsH * 0.46), 0.15, M.darkSteel, BEVEL_PRESET.plate), mOuterX + 0.015, wsMidY + 0.05, mZ)));
    staticG.add(nm('cabMirrorWide', at(rbox(0.07, 0.13, 0.14, M.darkSteel, BEVEL_PRESET.plate), mOuterX + 0.015, wsMidY - wsH * 0.26, mZ)));

    // 2 anak tangga masuk pintu rapi sejajar rok kabin & ujung bawah bumper (tidak menggantung rendah)
    const stepZ = zFace - sz * 0.04;
    staticG.add(nm('cabStepRecess', at(rbox(stepW + 0.03, 0.20, 0.13, M.darkSteel, BEVEL_PRESET.plate), stepX, cabBotY + 0.09, stepZ)));
    staticG.add(nm('cabEntryStep', at(rbox(stepW, 0.032, 0.14, M.grating, { bevel: 0.004, seg: 1 }), stepX, cabBotY + 0.06, stepZ + sz * 0.035)));
    staticG.add(nm('cabEntryStep', at(rbox(stepW, 0.032, 0.14, M.grating, { bevel: 0.004, seg: 1 }), stepX, cabBotY - 0.11, stepZ + sz * 0.025)));
    for (const dx of [-stepW * 0.44, +stepW * 0.44]) {
      staticG.add(nm('cabStepHanger', at(rbox(0.028, 0.18, 0.032, M.darkSteel, { bevel: 0.003, seg: 1 }), stepX + dx, cabBotY - 0.02, stepZ + sz * 0.01)));
    }
  }

  // 7. Knalpot tegak + pelindung panas + siku bawah mulus (CatmullRomCurve3 + tube, R-FORM-01)
  const exX = cabX0 - 0.09;
  const exZ = hw - 0.22;
  staticG.add(nm('exhaustStack', at(cyl(0.052, 0.058, cabTopY - 0.96, M.steel), exX, (cabTopY + 1.00) * 0.5, exZ)));
  staticG.add(nm('exhaustShield', at(cyl(0.078, 0.078, Math.min(0.92, cabH * 0.46), M.darkSteel), exX, cabBotY + cabH * 0.48, exZ)));
  for (const by of [cabBotY + 0.52, cabTopY - 0.36]) {
    staticG.add(nm('exhaustCabBracket', at(rbox(0.16, 0.06, 0.14, M.darkSteel, BEVEL_PRESET.plate), exX + 0.06, by, exZ)));
  }
  staticG.add(nm('exhaustLowerPipe', tube(new THREE.CatmullRomCurve3([
    new THREE.Vector3(exX, 1.02, exZ),
    new THREE.Vector3(exX, 0.90, exZ - 0.08),
    new THREE.Vector3(exX, 0.86, (exZ + railZ) * 0.5),
    new THREE.Vector3(exX, 0.86, railZ),
  ]), 0.048, M.steel, 16)));

  mergeStaticByMaterial(staticG, 'truckCab', { recursive: true });
  parent.add(staticG);
  parent.add(glassG);
  return { staticG, glassG };
}
