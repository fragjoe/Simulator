import { shapeBody } from './body-contour.js';
// Bodi Pikap Double Cabin 4×4 (Patroli ISPS/K3 & Teknisi) dan SUV / MPV Kantor (OB)
// Dinding samping 1-bagian berlubang jendela (0 pilar menonjol) + kabin berongga dalam (📐 REF-046).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, extrude, pipeBetween, BEVEL_PRESET,
  at, nm, pivot, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import {
  buildWindowFrame, addSeamlessSideShell, addDoorOutline,
  buildDeepCabinInterior, buildSideMirrors, buildWindshieldWipers,
  buildRoofLightbar, buildWheelArchFlares, buildFrontFascia,
  buildRearBumper, addSideStripe,
} from './cab-parts.js';

const PI = Math.PI;

// ---------- 1. PIKAP DOUBLE CABIN 4×4 (Patroli ISPS/K3 & Teknisi) ----------
export function buildPickupPatrol(parent, spec, opts, mats) {
  const { bodyW, wheelR, frontAxleX, rearAxleX } = spec;
  const hw = bodyW * 0.5, wallT = 0.11;
  const staticG = new THREE.Group();
  staticG.name = 'pickupBody';
  const glassG = new THREE.Group();
  glassG.name = 'pickupGlass';
  const lightG = new THREE.Group();
  lightG.name = 'pickupLights';

  const xBack = -2.58, xFront = 2.58, yBot = 0.34;
  const archCy = wheelR, archR = wheelR + 0.105; // archTop = 0.865 m
  const floorY = 0.56, beltY = 1.16, hoodX = 1.24, noseTopY = 1.02;
  const cabX0 = -0.66, roofBotY = 1.70, roofTopY = 1.84, wsTopX = 0.84;
  const wsSlopeAng = Math.atan2(hoodX - wsTopX, roofBotY - beltY);
  const wsH = Math.hypot(hoodX - wsTopX, roofBotY - beltY) - 0.04;
  const wsMidX = (hoodX + wsTopX) * 0.5, wsMidY = (beltY + roofBotY) * 0.5;
  const aS = PI - Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));
  const aE = Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));

  // 1. Dinding samping kabin ganda + kap mesin 1-bagian utuh berlubang 2 jendela (0 pilar menonjol!)
  const makeCabSide = () => {
    const s = new THREE.Shape();
    s.moveTo(cabX0 + 0.04, yBot);
    s.absarc(frontAxleX, archCy, archR, aS, aE, true);
    s.lineTo(xFront - 0.06, yBot);
    s.quadraticCurveTo(xFront, yBot, xFront, yBot + 0.07);
    s.lineTo(xFront, noseTopY - 0.05);
    s.quadraticCurveTo(xFront, noseTopY, xFront - 0.07, noseTopY + 0.02);
    s.lineTo(hoodX, beltY + 0.02);
    s.lineTo(wsTopX, roofTopY - 0.08);
    s.quadraticCurveTo(wsTopX - 0.04, roofTopY, wsTopX - 0.16, roofTopY);
    s.lineTo(cabX0 + 0.09, roofTopY);
    s.quadraticCurveTo(cabX0, roofTopY, cabX0, roofTopY - 0.09);
    s.lineTo(cabX0, yBot + 0.04);
    s.quadraticCurveTo(cabX0, yBot, cabX0 + 0.04, yBot);
    s.closePath();
    return s;
  };
  const winY0 = beltY + 0.02, winY1 = roofBotY - 0.01;
  const frontWinPts = [[0.24, winY0], [1.10, winY0], [0.76, winY1], [0.24, winY1]];
  const rearWinPts = [[-0.48, winY0], [0.08, winY0], [0.08, winY1], [-0.48, winY1]];
  addSeamlessSideShell(staticG, glassG, {
    makeOuterShape: makeCabSide,
    windows: [{ pts: frontWinPts, r: 0.03 }, { pts: rearWinPts, r: 0.03 }],
    hw, wallT, bevel: 0.022, matBody: mats.body, matGlass: mats.glass,
    name: 'pickupCabShell', winPrefix: 'pickupSideWin',
  });

  // 2. Ruang mesin depan (berpotongan lengkung roda agar ruang ban 100% terbuka!) + atap rata rapat kaca depan
  const coreW = bodyW - 0.05;
  const hoodS = new THREE.Shape();
  hoodS.moveTo(hoodX - 0.08, yBot + 0.04);
  hoodS.absarc(frontAxleX, archCy, archR + 0.01, aS, aE, true);
  hoodS.lineTo(xFront - 0.05, yBot + 0.04);
  hoodS.quadraticCurveTo(xFront, yBot + 0.04, xFront, yBot + 0.10);
  hoodS.lineTo(xFront, noseTopY - 0.05);
  hoodS.quadraticCurveTo(xFront, noseTopY, xFront - 0.07, noseTopY + 0.02);
  hoodS.lineTo(hoodX - 0.02, beltY + 0.02);
  hoodS.lineTo(hoodX - 0.08, beltY);
  hoodS.closePath();
  const hoodM = extrude(hoodS, coreW, mats.body, { bevel: 0.022, curveSegments: 8, bevelSegments: 2 });
  hoodM.geometry.translate(0, 0, -coreW * 0.5);
  staticG.add(nm('pickupEngineHood', hoodM));

  const roofFrontX = wsTopX + 0.06;
  const roofS = new THREE.Shape();
  roofS.moveTo(cabX0 + 0.02, roofBotY);
  roofS.lineTo(roofFrontX, roofBotY);
  roofS.lineTo(wsTopX, roofTopY - 0.06);
  roofS.quadraticCurveTo(wsTopX - 0.04, roofTopY, wsTopX - 0.16, roofTopY);
  roofS.lineTo(cabX0 + 0.08, roofTopY);
  roofS.quadraticCurveTo(cabX0 + 0.02, roofTopY, cabX0 + 0.02, roofTopY - 0.06);
  roofS.closePath();
  const roofM = extrude(roofS, coreW, mats.body, { bevel: 0.022, curveSegments: 8, bevelSegments: 2 });
  roofM.geometry.translate(0, 0, -coreW * 0.5);
  staticG.add(nm('pickupCabRoof', roofM));
  lightG.add(nm('cabHighBrakeLamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.28), mats.taillamp), cabX0 - 0.015, roofTopY - 0.06, 0)));

  // Dinding belakang kabin berlubang kaca belakang
  staticG.add(nm('pickupCabRearLower', at(rbox(0.11, beltY - yBot, coreW, mats.body, BEVEL_PRESET.plate), cabX0 + 0.06, (yBot + beltY) * 0.5, 0)));
  const rCabW = bodyW - 0.36, winH = roofBotY - beltY, cabMidY = (beltY + roofBotY) * 0.5;
  for (const sz of [-1, +1]) {
    staticG.add(nm('pickupCabRearPillar', at(rbox(0.11, winH + 0.04, 0.14, mats.body, BEVEL_PRESET.plate), cabX0 + 0.06, cabMidY, sz * (hw - 0.12))));
  }
  const rCabF = buildWindowFrame(rCabW, winH - 0.04, 0.038, 0.07, 0.032, M.rubber);
  rCabF.rotation.y = PI / 2;
  staticG.add(nm('cabRearWinFrame', at(rCabF, cabX0 + 0.06, cabMidY, 0)));
  glassG.add(nm('cabRearWinGlass', at(new THREE.Mesh(new THREE.BoxGeometry(0.016, winH - 0.10, rCabW - 0.08), mats.glass), cabX0 + 0.055, cabMidY, 0)));

  // Kaca depan miring rapat + wiper
  const wsW = bodyW - wallT * 2 + 0.04;
  const wsG = pivot('pickupWindshield', wsMidX, wsMidY, 0);
  wsG.rotation.z = wsSlopeAng;
  const wsF = buildWindowFrame(wsW + 0.06, wsH + 0.06, 0.038, 0.055, 0.04, M.rubber);
  wsF.rotation.y = PI / 2;
  wsG.add(nm('windshieldFrame', at(wsF, 0.01, 0, 0)));
  buildWindshieldWipers(wsG, wsW, wsH, 0.028);
  staticG.add(wsG);
  const wsGlass = nm('windshieldGlass', new THREE.Mesh(new THREE.BoxGeometry(0.016, wsH - 0.01, wsW - 0.01), mats.glass));
  wsGlass.position.set(wsMidX + 0.008, wsMidY, 0);
  wsGlass.rotation.z = wsSlopeAng;
  glassG.add(wsGlass);

  // Garis celah pintu depan & belakang proporsional + gagang + pijakan kaki
  addDoorOutline(staticG, { x0: 0.16, x1: 1.14, y0: yBot + 0.10, y1: beltY - 0.02, hw });
  addDoorOutline(staticG, { x0: -0.56, x1: 0.16, y0: yBot + 0.10, y1: beltY - 0.02, hw });
  for (const sz of [-1, +1]) {
    for (const hx of [0.28, -0.44]) {
      staticG.add(nm('doorHandle', at(rbox(0.13, 0.03, 0.032, M.darkSteel, BEVEL_PRESET.plate), hx, beltY - 0.10, sz * (hw + 0.02))));
    }
    staticG.add(nm('sideRunningBoard', at(rbox(1.80, 0.055, 0.15, M.darkSteel, BEVEL_PRESET.steel), 0.16, yBot - 0.01, sz * (hw + 0.025))));
    staticG.add(nm('sideStepTread', at(rbox(1.66, 0.016, 0.10, M.grating, { bevel: 0.002, seg: 1 }), 0.16, yBot + 0.02, sz * (hw + 0.03))));
  }

  // 3. Bak belakang berongga + penutup celah kabin-bak
  const bedFloorY = 0.78, bedWallT = 0.14;
  staticG.add(nm('pickupCabBedSeal', at(rbox(0.08, beltY - yBot - 0.14, bodyW - 0.22, M.darkSteel, BEVEL_PRESET.plate), cabX0 - 0.02, (yBot + beltY) * 0.5, 0)));
  staticG.add(nm('pickupBedFloor', at(rbox(cabX0 - xBack - 0.06, 0.08, bodyW - 0.06, M.darkSteel, BEVEL_PRESET.steel), (xBack + cabX0) * 0.5, bedFloorY, 0)));
  staticG.add(nm('pickupBedFrontWall', at(rbox(0.08, beltY - bedFloorY + 0.04, bodyW - 0.06, mats.body, BEVEL_PRESET.plate), cabX0 - 0.06, (bedFloorY + beltY) * 0.5, 0)));

  const bedSideS = new THREE.Shape();
  bedSideS.moveTo(xBack + 0.05, yBot);
  bedSideS.absarc(rearAxleX, archCy, archR, aS, aE, true);
  bedSideS.lineTo(cabX0 - 0.03, yBot);
  bedSideS.lineTo(cabX0 - 0.03, beltY);
  bedSideS.lineTo(xBack + 0.04, beltY);
  bedSideS.quadraticCurveTo(xBack, beltY, xBack, beltY - 0.05);
  bedSideS.lineTo(xBack, yBot + 0.05);
  bedSideS.quadraticCurveTo(xBack, yBot, xBack + 0.05, yBot);
  bedSideS.closePath();
  for (const sz of [-1, +1]) {
    const sideM = extrude(bedSideS, bedWallT, mats.body, { bevel: 0.022, curveSegments: 8, bevelSegments: 1 });
    sideM.geometry.translate(0, 0, sz > 0 ? hw - bedWallT : -hw);
    staticG.add(nm('pickupBedSideWall', sideM));
    staticG.add(nm('pickupBedRailCap', at(rbox(cabX0 - xBack - 0.06, 0.03, bedWallT + 0.01, M.rubber, BEVEL_PRESET.plate), (xBack + cabX0 - 0.03) * 0.5, beltY + 0.015, sz * (hw - bedWallT * 0.5))));
    staticG.add(nm('pickupBedWheelHouse', at(rbox(0.82, 0.24, 0.26, M.darkSteel, BEVEL_PRESET.plate), rearAxleX, bedFloorY + 0.14, sz * (hw - bedWallT - 0.11))));
  }

  // 4. Interior kabin BERONGGA DALAM (bebas roda depan, 2 baris kursi proporsional sejajar jendela pintu)
  buildDeepCabinInterior(staticG, {
    x0: cabX0 + 0.12, x1: 1.12, floorY, beltY, roofBotY, cabW: bodyW, wallT,
    seats: [
      { x: 0.34, baseY: 0.92 },
      { x: -0.34, baseY: 0.94, bench: true },
    ],
  }, mats);
  buildWheelArchFlares(staticG, [frontAxleX, rearAxleX], archCy, archR, hw, yBot);
  buildSideMirrors(staticG, { x: 1.02, y: beltY + 0.04, hw: hw - 0.01, tall: false });
  buildFrontFascia(staticG, lightG, { xFront, yBot, yTop: noseTopY, bodyW, style: 'pickup', bumperH: 0.24 }, mats);
  buildRearBumper(staticG, lightG, { xBack, yBot, lampY: 0.96, bodyW, bumperH: 0.22 }, mats);

  const tgPivot = pivot('tailgatePivot', xBack + 0.05, bedFloorY + 0.02, 0);
  const tgH = beltY - bedFloorY - 0.01;
  const tgBody = new THREE.Group();
  tgBody.add(nm('pickupTailgatePanel', at(rbox(0.09, tgH, bodyW - bedWallT * 2 - 0.01, mats.body, BEVEL_PRESET.plate), 0, tgH * 0.5, 0)));
  tgBody.add(nm('pickupTailgateCap', at(rbox(0.10, 0.028, bodyW - bedWallT * 2, M.rubber, BEVEL_PRESET.plate), 0, tgH + 0.005, 0)));
  tgBody.add(nm('pickupTailgateHandle', at(rbox(0.03, 0.05, 0.18, M.darkSteel, BEVEL_PRESET.plate), -0.052, tgH - 0.08, 0)));
  tgPivot.add(tgBody);
  parent.add(tgPivot);

  let flagPivot = null;
  if (opts.roleKit === 'patroli') {
    for (const sz of [-1, +1]) {
      staticG.add(pipeBetween(new THREE.Vector3(xFront + 0.06, yBot + 0.16, sz * 0.34), new THREE.Vector3(xFront + 0.16, noseTopY - 0.06, sz * 0.28), 0.028, M.darkSteel, 'frontBullbarPost'));
    }
    staticG.add(pipeBetween(new THREE.Vector3(xFront + 0.16, noseTopY - 0.06, -0.28), new THREE.Vector3(xFront + 0.16, noseTopY - 0.06, +0.28), 0.028, M.darkSteel, 'frontBullbarTop'));
    staticG.add(pipeBetween(new THREE.Vector3(xFront + 0.13, noseTopY - 0.26, -0.31), new THREE.Vector3(xFront + 0.13, noseTopY - 0.26, +0.31), 0.024, M.darkSteel, 'frontBullbarMid'));
    const rbZ = (hw - bedWallT * 0.5) * 0.88;
    for (const sz of [-1, +1]) {
      const rz = sz * (hw - bedWallT * 0.5);
      staticG.add(pipeBetween(new THREE.Vector3(cabX0 - 0.14, beltY - 0.02, rz), new THREE.Vector3(cabX0 - 0.14, roofTopY - 0.02, sz * rbZ), 0.034, M.steel, 'rollbarPost'));
      staticG.add(pipeBetween(new THREE.Vector3(cabX0 - 0.86, beltY - 0.02, rz), new THREE.Vector3(cabX0 - 0.14, roofTopY - 0.02, sz * rbZ), 0.030, M.steel, 'rollbarBrace'));
    }
    staticG.add(pipeBetween(new THREE.Vector3(cabX0 - 0.14, roofTopY - 0.02, -rbZ), new THREE.Vector3(cabX0 - 0.14, roofTopY - 0.02, +rbZ), 0.034, M.steel, 'rollbarCross'));
    staticG.add(nm('buggyWhipBase', at(cyl(0.025, 0.03, 0.08, M.darkSteel), cabX0 - 0.14, roofTopY + 0.02, -rbZ)));
    flagPivot = pivot('buggyWhipPivot', cabX0 - 0.14, roofTopY + 0.04, -rbZ);
    flagPivot.add(nm('buggyWhipPole', at(cyl(0.008, 0.012, 1.12, M.steel), 0, 0.56, 0)));
    const flagS = new THREE.Shape();
    flagS.moveTo(0, 0); flagS.lineTo(-0.32, 0.08); flagS.lineTo(0, 0.22); flagS.closePath();
    const flagM = extrude(flagS, 0.012, mats.orangeSafety, { bevel: 0.002, curveSegments: 4, bevelSegments: 1 });
    flagM.geometry.translate(0, 0, -0.006);
    flagPivot.add(nm('buggyWhipFlag', at(flagM, 0, 0.88, 0)));
    parent.add(flagPivot);
    for (const cz of [-0.42, -0.14]) {
      staticG.add(nm('bedTrafficConeBase', at(rbox(0.26, 0.03, 0.26, M.rubber, BEVEL_PRESET.plate), -1.88, bedFloorY + 0.055, cz)));
      staticG.add(nm('bedTrafficCone', at(cyl(0.035, 0.105, 0.44, mats.orangeSafety), -1.88, bedFloorY + 0.28, cz)));
    }
    staticG.add(nm('bedEquipmentBox', at(rbox(0.56, 0.34, 0.64, M.darkSteel, BEVEL_PRESET.steel), -1.24, bedFloorY + 0.21, 0.34)));
    buildRoofLightbar(staticG, lightG, { x: 0.14, yBase: roofTopY - 0.01, width: 1.06, mode: 'blueAmber' }, mats);
    addSideStripe(staticG, { x0: cabX0 + 0.06, x1: xFront - 0.18, y: 0.96, h: 0.085, hw, mat: mats.stripeYellow, cutXs: [-0.56, 0.16, 1.14] });
    addSideStripe(staticG, { x0: xBack + 0.14, x1: cabX0 - 0.08, y: 0.96, h: 0.085, hw, mat: mats.stripeYellow });
  } else if (opts.roleKit === 'teknisi') {
    staticG.add(nm('bedToolChest', at(rbox(0.56, 0.44, bodyW - bedWallT * 2 - 0.06, M.steel, BEVEL_PRESET.steel), cabX0 - 0.38, bedFloorY + 0.26, 0)));
    const rackZ = (hw - bedWallT * 0.5) * 0.90;
    for (const sz of [-1, +1]) {
      for (const rx of [cabX0 - 0.18, xBack + 0.24]) {
        staticG.add(pipeBetween(new THREE.Vector3(rx, beltY - 0.02, sz * (hw - bedWallT * 0.5)), new THREE.Vector3(rx, roofTopY + 0.06, sz * rackZ), 0.028, M.darkSteel, 'ladderRackPost'));
      }
      staticG.add(pipeBetween(new THREE.Vector3(xBack + 0.24, roofTopY + 0.06, sz * rackZ), new THREE.Vector3(cabX0 - 0.18, roofTopY + 0.06, sz * rackZ), 0.028, M.darkSteel, 'ladderRackRail'));
    }
    for (const rx of [cabX0 - 0.18, xBack + 0.24]) {
      staticG.add(pipeBetween(new THREE.Vector3(rx, roofTopY + 0.06, -rackZ), new THREE.Vector3(rx, roofTopY + 0.06, +rackZ), 0.028, M.darkSteel, 'ladderRackCross'));
    }
    for (const lz of [-0.22, +0.22]) {
      staticG.add(nm('techLadderRail', at(rbox(2.10, 0.06, 0.04, M.steel, BEVEL_PRESET.plate), -1.58, roofTopY + 0.11, lz)));
    }
    for (let i = 0; i < 6; i++) {
      staticG.add(nm('techLadderRung', at(rbox(0.035, 0.035, 0.42, M.steel, BEVEL_PRESET.plate), -2.42 + i * 0.34, roofTopY + 0.11, 0)));
    }
    buildRoofLightbar(staticG, lightG, { x: 0.20, yBase: roofTopY - 0.01, width: 0.96, mode: 'amber' }, mats);
    addSideStripe(staticG, { x0: cabX0 + 0.06, x1: xFront - 0.18, y: 0.96, h: 0.085, hw, mat: mats.stripeYellow, cutXs: [-0.56, 0.16, 1.14] });
    addSideStripe(staticG, { x0: xBack + 0.14, x1: cabX0 - 0.08, y: 0.96, h: 0.085, hw, mat: mats.stripeYellow });
  } else if (opts.beaconOn) {
    buildRoofLightbar(staticG, lightG, { x: 0.18, yBase: roofTopY - 0.01, singleBeacon: true, mode: 'amber' }, mats);
  }

  shapeBody([staticG, glassG, lightG, tgPivot], { hw, beltY, roofTopY, xFront, xBack, hoodX, cabX0, style: 'pickup' });
  mergeStaticByMaterial(tgBody, 'tailgate');
  mergeStaticByMaterial(staticG, 'pickup');
  parent.add(staticG, glassG, lightG);
  return {
    applyAccess(v) { tgPivot.rotation.z = THREE.MathUtils.degToRad(v * 92); },
    applyWork(v) { if (flagPivot) flagPivot.rotation.z = Math.sin(v * PI * 4) * 0.08; },
    applyTurret() {},
    pivots: [{ obj: tgPivot, axis: 'z', sign: 1 }],
  };
}

// ---------- 2. SUV / MPV OPERASIONAL KANTOR & TAMU (pas petak OB 2,5×5,0 m) ----------
export function buildOfficeSuv(parent, spec, opts, mats) {
  const { bodyW, wheelR, frontAxleX, rearAxleX } = spec;
  const hw = bodyW * 0.5, wallT = 0.11;
  const staticG = new THREE.Group();
  staticG.name = 'suvBody';
  const glassG = new THREE.Group();
  glassG.name = 'suvGlass';
  const lightG = new THREE.Group();
  lightG.name = 'suvLights';

  const xBack = -2.32, xFront = 2.32, yBot = 0.28;
  const archCy = wheelR, archR = wheelR + 0.095; // archTop = 0.815 m
  const floorY = 0.50, beltY = 1.12, hoodX = 1.12, noseTopY = 0.98;
  const roofBotY = 1.64, roofTopY = 1.78, wsTopX = 0.66, rearTopX = -2.14;
  const wsSlopeAng = Math.atan2(hoodX - wsTopX, roofBotY - beltY);
  const wsH = Math.hypot(hoodX - wsTopX, roofBotY - beltY) - 0.04;
  const wsMidX = (hoodX + wsTopX) * 0.5, wsMidY = (beltY + roofBotY) * 0.5;
  const dSlopeAng = -Math.atan2(rearTopX - xBack, roofBotY - beltY);
  const dH = Math.hypot(rearTopX - xBack, roofBotY - beltY);
  const aS = PI - Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));
  const aE = Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));

  // 1. Dinding samping SUV 1-bagian utuh berlubang 3 jendela (0 pilar menonjol, 0 celah atap!)
  const makeSuvSide = () => {
    const s = new THREE.Shape();
    s.moveTo(xBack + 0.06, yBot);
    s.absarc(rearAxleX, archCy, archR, aS, aE, true);
    s.absarc(frontAxleX, archCy, archR, aS, aE, true);
    s.lineTo(xFront - 0.06, yBot);
    s.quadraticCurveTo(xFront, yBot, xFront, yBot + 0.07);
    s.lineTo(xFront, noseTopY - 0.05);
    s.quadraticCurveTo(xFront, noseTopY, xFront - 0.07, noseTopY + 0.02);
    s.lineTo(hoodX, beltY + 0.02);
    s.lineTo(wsTopX, roofTopY - 0.08);
    s.quadraticCurveTo(wsTopX - 0.04, roofTopY, wsTopX - 0.18, roofTopY);
    s.lineTo(rearTopX + 0.12, roofTopY);
    s.quadraticCurveTo(rearTopX, roofTopY, rearTopX - 0.02, roofTopY - 0.08);
    s.lineTo(xBack, beltY);
    s.lineTo(xBack, yBot + 0.05);
    s.quadraticCurveTo(xBack, yBot, xBack + 0.06, yBot);
    s.closePath();
    return s;
  };
  const winY0 = beltY + 0.02, winY1 = roofBotY - 0.01;
  addSeamlessSideShell(staticG, glassG, {
    makeOuterShape: makeSuvSide,
    windows: [
      { pts: [[0.08, winY0], [0.98, winY0], [0.58, winY1], [0.08, winY1]], r: 0.028 },
      { pts: [[-0.92, winY0], [-0.06, winY0], [-0.06, winY1], [-0.92, winY1]], r: 0.028 },
      { pts: [[-2.05, winY0+0.115], [-1.06, winY0], [-1.06, winY1], [-1.82, winY1]], r: 0.078 },
    ],
    hw, wallT, bevel: 0.022, matBody: mats.body, matGlass: mats.glass,
    name: 'suvSideShell', winPrefix: 'suvSideWin',
  });

  // 2. Ruang mesin depan (berpotongan lengkung roda) + atap rata rapat kaca depan + dinding belakang
  const coreW = bodyW - 0.05;
  const hoodS = new THREE.Shape();
  hoodS.moveTo(hoodX - 0.08, yBot + 0.04);
  hoodS.absarc(frontAxleX, archCy, archR + 0.01, aS, aE, true);
  hoodS.lineTo(xFront - 0.05, yBot + 0.04);
  hoodS.quadraticCurveTo(xFront, yBot + 0.04, xFront, yBot + 0.10);
  hoodS.lineTo(xFront, noseTopY - 0.05);
  hoodS.quadraticCurveTo(xFront, noseTopY, xFront - 0.07, noseTopY + 0.02);
  hoodS.lineTo(hoodX - 0.02, beltY + 0.02);
  hoodS.lineTo(hoodX - 0.08, beltY);
  hoodS.closePath();
  const hoodM = extrude(hoodS, coreW, mats.body, { bevel: 0.022, curveSegments: 8, bevelSegments: 2 });
  hoodM.geometry.translate(0, 0, -coreW * 0.5);
  staticG.add(nm('suvEngineHood', hoodM));

  const roofFrontX = wsTopX + 0.06;
  const roofS = new THREE.Shape();
  roofS.moveTo(rearTopX + 0.02, roofBotY);
  roofS.lineTo(roofFrontX, roofBotY);
  roofS.lineTo(wsTopX, roofTopY - 0.06);
  roofS.quadraticCurveTo(wsTopX - 0.04, roofTopY, wsTopX - 0.16, roofTopY);
  roofS.lineTo(rearTopX + 0.08, roofTopY);
  roofS.closePath();
  const roofM = extrude(roofS, coreW, mats.body, { bevel: 0.022, curveSegments: 8, bevelSegments: 2 });
  roofM.geometry.translate(0, 0, -coreW * 0.5);
  staticG.add(nm('suvRoof', roofM));
  staticG.add(nm('suvRearLowerGate', at(rbox(0.11, beltY - yBot, coreW, mats.body, BEVEL_PRESET.plate), xBack + 0.06, (yBot + beltY) * 0.5, 0)));
  staticG.add(nm('suvSharkFinAntenna', at(rbox(0.18, 0.06, 0.035, M.darkSteel, BEVEL_PRESET.plate), -1.78, roofTopY + 0.025, 0)));

  // Garis celah pintu + roof rail + gagang + cladding bawah
  addDoorOutline(staticG, { x0: 0.01, x1: 1.02, wheelArch: { ax: frontAxleX, cy: archCy, r: archR }, y0: yBot + 0.12, y1: beltY - 0.02, hw });
  addDoorOutline(staticG, { x0: -0.98, x1: 0.01, wheelArch: { ax: rearAxleX, cy: archCy, r: archR }, y0: yBot + 0.12, y1: beltY - 0.02, hw });
  for (const sz of [-1, +1]) {
    // ❓ Pilar B dan C gelap menyambungkan bidang kaca samping.
    for (const px of [0.01, -0.99]) {
      staticG.add(nm('suvPillarTrim', at(rbox(0.154, winY1-winY0, 0.014, M.rubber, { bevel: 0 }), px, (winY1+winY0)*0.5, sz*(hw+0.005))));
    }
    const rz = sz * (hw - 0.24);
    for (const rx of [-1.86, -0.78, 0.30]) {
      staticG.add(nm('roofRailFoot', at(rbox(0.11, 0.06, 0.05, M.darkSteel, BEVEL_PRESET.plate), rx, roofTopY + 0.015, rz)));
    }
    staticG.add(nm('roofRailBar', at(rbox(2.26, 0.045, 0.052, M.darkSteel, BEVEL_PRESET.plate), -0.78, roofTopY + 0.055, rz)));
    for (const hx of [0.10, -0.78]) {
      staticG.add(nm('doorHandle', at(rbox(0.13, 0.03, 0.032, M.steel, BEVEL_PRESET.plate), hx, beltY - 0.10, sz * (hw + 0.02))));
    }
    staticG.add(nm('suvLowerCladding', at(rbox(1.86, 0.12, 0.025, M.rubber, BEVEL_PRESET.plate), 0.05, yBot + 0.10, sz * (hw + 0.01))));
    staticG.add(nm('sideRunningBoard', at(rbox(1.86, 0.05, 0.14, M.darkSteel, BEVEL_PRESET.steel), 0.05, yBot - 0.01, sz * (hw + 0.02))));
  }

  // Kaca depan + wiper + liftgate belakang rapat sejajar pilar D
  const wsW = bodyW - wallT * 2 + 0.04;
  const wsG = pivot('suvWindshield', wsMidX, wsMidY, 0);
  wsG.rotation.z = wsSlopeAng;
  const wsF = buildWindowFrame(wsW + 0.06, wsH + 0.06, 0.038, 0.055, 0.04, M.rubber);
  wsF.rotation.y = PI / 2;
  wsG.add(nm('windshieldFrame', at(wsF, 0.01, 0, 0)));
  buildWindshieldWipers(wsG, wsW, wsH, 0.028);
  staticG.add(wsG);
  const wsGlass = nm('windshieldGlass', new THREE.Mesh(new THREE.BoxGeometry(0.016, wsH - 0.01, wsW - 0.01), mats.glass));
  wsGlass.position.set(wsMidX + 0.008, wsMidY, 0);
  wsGlass.rotation.z = wsSlopeAng;
  glassG.add(wsGlass);

  const winH = roofBotY - beltY;
  const liftPivot = pivot('suvLiftgatePivot', rearTopX + 0.02, roofBotY + 0.02, 0);
  const liftBody = new THREE.Group();
  const rwW = bodyW - wallT * 2 + 0.02;
  const rwTilt = pivot('suvRearWinTilt', (xBack - rearTopX) * 0.5, -winH * 0.5, 0);
  rwTilt.rotation.z = dSlopeAng;
  const rwF = buildWindowFrame(rwW, dH - 0.02, 0.04, 0.06, 0.035, M.rubber);
  rwF.rotation.y = PI / 2;
  rwTilt.add(nm('suvRearWinFrame', rwF));
  liftBody.add(rwTilt);
  liftBody.add(nm('suvLiftgateSpoiler', at(rbox(0.18, 0.055, bodyW - 0.16, mats.body, BEVEL_PRESET.plate), -0.04, 0.03, 0)));
  liftBody.add(nm('suvRearGarnish', at(rbox(0.03, 0.045, bodyW - 0.54, M.steel, BEVEL_PRESET.plate), xBack - rearTopX - 0.03, -winH - 0.08, 0)));
  liftBody.add(nm('suvRearWiper', at(rbox(0.022, 0.022, 0.34, M.rubber, { bevel: 0.003, seg: 1 }), xBack - rearTopX - 0.04, -winH + 0.06, 0.12)));
  liftPivot.add(liftBody);
  const rwGlass = nm('suvRearWinGlass', new THREE.Mesh(new THREE.BoxGeometry(0.016, dH - 0.10, rwW - 0.08), mats.glass));
  rwGlass.position.set((xBack - rearTopX) * 0.5 - 0.008, -winH * 0.5, 0);
  rwGlass.rotation.z = dSlopeAng;
  liftPivot.add(rwGlass);
  parent.add(liftPivot);

  buildDeepCabinInterior(staticG, {
    x0: xBack + 0.14, x1: 0.98, floorY, beltY, roofBotY, cabW: bodyW, wallT,
    floorFullX0: -0.86, floorFullX1: 0.98, narrowW: 0.72,
    seats: [
      { x: 0.22, baseY: 0.86 },
      { x: -0.66, baseY: 0.88, bench: true },
    ],
  }, mats);
  // Dek bagasi belakang tinggi di atas rumah roda belakang (0 tabrak ban belakang)
  staticG.add(nm('suvRearCargoDeck', at(rbox(1.18, 0.05, bodyW - wallT * 2, mats.cabInterior, BEVEL_PRESET.plate), -1.56, 0.80, 0)));
  buildWheelArchFlares(staticG, [frontAxleX, rearAxleX], archCy, archR, hw, yBot);
  buildSideMirrors(staticG, { x: 0.88, y: beltY + 0.04, hw: hw - 0.01, tall: false });
  buildFrontFascia(staticG, lightG, { xFront, yBot, yTop: noseTopY, bodyW, style: 'suv', bumperH: 0.24 }, mats);
  buildRearBumper(staticG, lightG, { xBack, yBot, lampY: 0.94, bodyW, bumperH: 0.22 }, mats);

  if (opts.roleKit === 'patroli') {
    buildRoofLightbar(staticG, lightG, { x: -0.08, yBase: roofTopY - 0.01, width: 0.96, mode: 'amber' }, mats);
    addSideStripe(staticG, { x0: xBack + 0.16, x1: xFront - 0.20, y: 0.92, h: 0.08, hw, mat: mats.stripeBlue, cutXs: [-0.98, 0.01, 1.02] });
  } else if (opts.beaconOn) {
    buildRoofLightbar(staticG, lightG, { x: 0.05, yBase: roofTopY - 0.01, singleBeacon: true, mode: 'amber' }, mats);
  }

  shapeBody([staticG, glassG, lightG, liftPivot], { hw, beltY, roofTopY, xFront, xBack, hoodX, style: 'suv' });
  mergeStaticByMaterial(liftBody, 'suvLiftgate');
  mergeStaticByMaterial(staticG, 'suv');
  parent.add(staticG, glassG, lightG);
  return {
    applyAccess(v) { liftPivot.rotation.z = THREE.MathUtils.degToRad(-v * 68); },
    applyWork() {},
    applyTurret() {},
    pivots: [{ obj: liftPivot, axis: 'z', sign: -1 }],
  };
}
