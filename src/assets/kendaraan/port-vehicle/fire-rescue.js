import { shapeBody } from './body-contour.js';
// Bodi Mobil Pemadam Ringan Terminal (Hino 300 / Isuzu Elf Fire 3,5kL, NFPA 61)
// Dinding kabin 1-bagian berlubang jendela pintu proporsional + jendela kuarter (selaras T),
// kabin berongga dalam seperti WL, 0 pilar menonjol, & meriam air atap 2 sumbu (📐 REF-046).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, lathe, extrude, tube, pipeBetween,
  BEVEL_PRESET, at, nm, pivot, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import {
  buildWindowFrame, addSeamlessSideShell, addDoorOutline,
  buildDeepCabinInterior, buildSideMirrors, buildWindshieldWipers,
  buildRoofLightbar, buildWheelArchFlares, buildFrontFascia,
  buildRearBumper, addSideStripe,
} from './cab-parts.js';

const PI = Math.PI;

export function buildFireRescue(parent, spec, opts, mats) {
  const { bodyW, wheelR, frontAxleX, rearAxleX } = spec;
  const hw = bodyW * 0.5, wallT = 0.11;
  const staticG = new THREE.Group();
  staticG.name = 'fireTruckBody';
  const glassG = new THREE.Group();
  glassG.name = 'fireTruckGlass';
  const lightG = new THREE.Group();
  lightG.name = 'fireTruckLights';

  // 1. Kabin COE Hino 300 proporsional: lantai tepat di atas ban depan (floorY 0,90 m > tyreTop 0,84 m;
  // ruang 48 cm di bawah ambang kaca beltY 1,38 m), pintu depan 1,20 m + pilar B + kaca kuarter belakang
  const cabX0 = 1.06, cabX1 = 3.02, yBot = 0.48;
  const archCy = wheelR, archR = wheelR + 0.11; // archTop = 0.95 m
  const floorY = 0.90, beltY = 1.38, roofBotY = 2.18, roofTopY = 2.44, wsTopX = 2.84;
  const wsSlopeAng = Math.atan2(cabX1 - wsTopX, roofBotY - beltY);
  const wsH = Math.hypot(cabX1 - wsTopX, roofBotY - beltY) - 0.04;
  const wsMidX = (cabX1 + wsTopX) * 0.5, wsMidY = (beltY + roofBotY) * 0.5;
  const aS = PI - Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));
  const aE = Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));

  const makeCabSide = () => {
    const s = new THREE.Shape();
    s.moveTo(cabX0 + 0.05, yBot);
    s.absarc(frontAxleX, archCy, archR, aS, aE, true);
    s.lineTo(cabX1 - 0.06, yBot);
    s.quadraticCurveTo(cabX1, yBot, cabX1, yBot + 0.08);
    s.lineTo(cabX1, beltY);
    s.lineTo(wsTopX, roofTopY - 0.10);
    s.quadraticCurveTo(wsTopX - 0.03, roofTopY, wsTopX - 0.16, roofTopY);
    s.lineTo(cabX0 + 0.10, roofTopY);
    s.quadraticCurveTo(cabX0, roofTopY, cabX0, roofTopY - 0.10);
    s.lineTo(cabX0, yBot + 0.05);
    s.quadraticCurveTo(cabX0, yBot, cabX0 + 0.05, yBot);
    s.closePath();
    return s;
  };
  const winY0 = beltY + 0.02, winY1 = roofBotY - 0.02;
  const doorWinPts = [[1.76, winY0], [2.84, winY0], [2.72, winY1], [1.76, winY1]];
  const quarterWinPts = [[1.20, winY0 + 0.06], [1.54, winY0 + 0.06], [1.54, winY1 - 0.04], [1.20, winY1 - 0.04]];
  addSeamlessSideShell(staticG, glassG, {
    makeOuterShape: makeCabSide,
    windows: [{ pts: doorWinPts, r: 0.032 }, { pts: quarterWinPts, r: 0.025 }],
    hw, wallT, bevel: 0.022, matBody: mats.body, matGlass: mats.glass,
    name: 'fireCabShell', winPrefix: 'fireSideWin',
  });

  // Panel depan bawah, atap rata & dinding belakang (ruang tengah kabin 100% berongga dalam!)
  const coreW = bodyW - 0.05;
  staticG.add(nm('fireCabFrontPanel', at(rbox(0.24, beltY - yBot, coreW, mats.body, BEVEL_PRESET.steel), cabX1 - 0.12, (yBot + beltY) * 0.5, 0)));
  staticG.add(nm('fireCabRearWall', at(rbox(0.14, roofTopY - yBot - 0.06, coreW, mats.body, BEVEL_PRESET.steel), cabX0 + 0.07, (yBot + roofTopY) * 0.5, 0)));
  const roofS = new THREE.Shape();
  roofS.moveTo(cabX0 + 0.02, roofBotY);
  roofS.lineTo(wsTopX - 0.02, roofBotY);
  roofS.lineTo(wsTopX - 0.06, roofTopY);
  roofS.lineTo(cabX0 + 0.10, roofTopY);
  roofS.closePath();
  const roofM = extrude(roofS, coreW, mats.body, { bevel: 0.022, curveSegments: 8, bevelSegments: 2 });
  roofM.geometry.translate(0, 0, -coreW * 0.5);
  staticG.add(nm('fireCabRoof', roofM));

  const wsW = bodyW - wallT * 2 + 0.04;
  const wsG = pivot('fireWindshield', wsMidX, wsMidY, 0);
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

  // Garis celah pintu depan realistis (1,20 m lebar) + gagang + pijakan masuk + pegangan krom
  addDoorOutline(staticG, { x0: 1.66, x1: 2.86, y0: yBot + 0.10, y1: beltY - 0.02, hw, wheelArch: { ax: frontAxleX, cy: archCy, r: archR } });
  for (const sz of [-1, +1]) {
    staticG.add(nm('doorHandle', at(rbox(0.13, 0.032, 0.032, M.darkSteel, BEVEL_PRESET.plate), 1.80, beltY - 0.12, sz * (hw + 0.02))));
    staticG.add(nm('fireCabStep', at(rbox(0.42, 0.05, 0.12, M.grating, BEVEL_PRESET.plate), 1.46, yBot - 0.01, sz * (hw + 0.01))));
    staticG.add(pipeBetween(new THREE.Vector3(1.62, beltY - 0.12, sz * (hw + 0.028)), new THREE.Vector3(1.62, beltY + 0.34, sz * (hw + 0.028)), 0.014, M.steel, 'fireCabGrabRail'));
  }

  // Penutup celah kabin <-> tangki + knalpot tegak
  staticG.add(nm('fireCabBodyConnector', at(rbox(0.18, 1.56, bodyW - 0.36, M.darkSteel, BEVEL_PRESET.steel), 1.00, 1.44, 0)));
  staticG.add(nm('fireExhaustStack', at(cyl(0.042, 0.046, 1.60, M.steel), 1.00, 1.66, -(hw - 0.18))));

  // Interior BERONGGA DALAM (lantai COE 0,90 m bebas ban depan, kursi sejajar jendela pintu & setir!)
  buildDeepCabinInterior(staticG, {
    x0: cabX0 + 0.16, x1: cabX1 - 0.20, floorY, beltY, roofBotY, cabW: bodyW, wallT,
    seats: [{ x: 1.94, baseY: 1.22 }],
  }, mats);
  buildSideMirrors(staticG, { x: cabX1 - 0.14, y: beltY + 0.06, hw: hw - 0.01, tall: true });
  buildFrontFascia(staticG, lightG, { xFront: cabX1, yBot, yTop: beltY - 0.08, bodyW, style: 'fireRescue', bumperH: 0.26 }, mats);
  buildRoofLightbar(staticG, lightG, { x: 2.34, yBase: roofTopY - 0.01, width: 1.40, mode: 'redBlue' }, mats);

  // 2. Bodi kompartemen pompa & tangki air/busa 3.500 L (tinggi rata kabin 2,44 m)
  const bX0 = -3.05, bX1 = 0.94, bY0 = 0.56, bY1 = 2.44;
  const raS = PI - Math.asin(THREE.MathUtils.clamp((bY0 - archCy) / archR, -0.92, 0.92));
  const raE = Math.asin(THREE.MathUtils.clamp((bY0 - archCy) / archR, -0.92, 0.92));
  const bodyS = new THREE.Shape();
  bodyS.moveTo(bX0 + 0.05, bY0);
  bodyS.absarc(rearAxleX, archCy, archR, raS, raE, true);
  bodyS.lineTo(bX1 - 0.05, bY0);
  bodyS.lineTo(bX1, bY0 + 0.05);
  bodyS.lineTo(bX1, bY1 - 0.06);
  bodyS.quadraticCurveTo(bX1, bY1, bX1 - 0.06, bY1);
  bodyS.lineTo(bX0 + 0.06, bY1);
  bodyS.quadraticCurveTo(bX0, bY1, bX0, bY1 - 0.06);
  bodyS.lineTo(bX0, bY0 + 0.05);
  bodyS.closePath();
  const fireBodyM = extrude(bodyS, bodyW - 0.24, mats.body, { bevel: 0.025, curveSegments: 8, bevelSegments: 2 });
  fireBodyM.geometry.translate(0, 0, -(bodyW - 0.24) * 0.5);
  staticG.add(nm('firePumpTankBody', fireBodyM));

  // Dinding luar 1-bagian berlubang 2 kompartemen roller shutter (rata sempurna tanpa pilar terpisah!)
  const makeTankSide = () => {
    const s = new THREE.Shape();
    s.moveTo(bX0 + 0.04, bY0);
    s.absarc(rearAxleX, archCy, archR, raS, raE, true);
    s.lineTo(bX1 - 0.04, bY0);
    s.lineTo(bX1, bY0 + 0.04);
    s.lineTo(bX1, bY1 - 0.04);
    s.quadraticCurveTo(bX1, bY1, bX1 - 0.04, bY1);
    s.lineTo(bX0 + 0.04, bY1);
    s.quadraticCurveTo(bX0, bY1, bX0, bY1 - 0.04);
    s.lineTo(bX0, bY0 + 0.04);
    s.closePath();
    return s;
  };
  const bays = [
    { x: -0.02, w: 1.38, recW: 1.30, yBot: 0.78, yTop: 2.10 },
    { x: -2.56, w: 0.68, recW: 0.60, yBot: 0.78, yTop: 2.10 },
  ];
  addSeamlessSideShell(staticG, glassG, {
    makeOuterShape: makeTankSide,
    windows: bays.map((b) => ({
      pts: [[b.x - b.w * 0.5, b.yBot], [b.x + b.w * 0.5, b.yBot], [b.x + b.w * 0.5, b.yTop], [b.x - b.w * 0.5, b.yTop]],
      r: 0.02, noGlass: true,
    })),
    hw, wallT: 0.13, bevel: 0.018, matBody: mats.body, matGlass: mats.glass,
    name: 'fireTankSideWall', winPrefix: 'fireBay',
  });

  // Isi kompartemen pompa & selang di balik roller shutter
  for (const sz of [-1, +1]) {
    for (const bay of bays) {
      staticG.add(nm('fireBayRecess', at(rbox(bay.recW, 1.26, 0.06, mats.cabInterior, { bevel: 0.004, seg: 1 }), bay.x, 1.44, sz * (hw - 0.12))));
      const reelR = bay.w > 1.0 ? 0.26 : 0.19;
      const reel = cyl(reelR, reelR, 0.09, mats.stripeRed);
      reel.rotation.x = PI / 2;
      staticG.add(nm('fireHoseReel', at(reel, bay.x - bay.recW * 0.18, 1.56, sz * (hw - 0.095))));
      staticG.add(nm('fireExtinguisherCyl', at(cyl(0.075, 0.075, 0.48, M.safetyYel), bay.x + bay.recW * 0.24, 1.24, sz * (hw - 0.085))));
    }
  }

  // 4 Pintu Roller Shutter aluminium kiri-kanan
  const shutters = [];
  for (const sz of [-1, +1]) {
    for (const bay of bays) {
      const shH = bay.yTop - bay.yBot;
      const shPivot = pivot('fireShutterPivot', bay.x, bay.yTop, sz * (hw - 0.025));
      const shG = new THREE.Group();
      shG.add(nm('fireShutterCurtain', at(rbox(bay.w, shH, 0.034, M.steel, { bevel: 0.005, seg: 1 }), 0, -shH * 0.5, 0)));
      for (let s = 1; s < 6; s++) {
        shG.add(nm('fireShutterSlat', at(rbox(bay.w - 0.03, 0.016, 0.044, M.darkSteel, { bevel: 0.002, seg: 1 }), 0, -shH * (s / 6), 0)));
      }
      shG.add(nm('fireShutterBar', at(rbox(bay.w - 0.10, 0.042, 0.052, M.darkSteel, BEVEL_PRESET.plate), 0, -shH + 0.055, sz * 0.012)));
      mergeStaticByMaterial(shG, 'fireShutter');
      shPivot.add(shG);
      parent.add(shPivot);
      shutters.push(shPivot);
    }
  }

  // 3. Dek atap berpagar kisi + tangga belakang + kopling hidran + meriam air 2 sumbu
  staticG.add(nm('fireRoofWalkway', at(rbox(bX1 - bX0 - 0.40, 0.045, bodyW - 0.38, M.grating, BEVEL_PRESET.plate), (bX0 + bX1) * 0.5 + 0.04, bY1 + 0.02, 0)));
  for (const sz of [-1, +1]) {
    const rz = sz * (hw - 0.15);
    for (const rx of [bX0 + 0.25, -1.05, bX1 - 0.25]) {
      staticG.add(pipeBetween(new THREE.Vector3(rx, bY1 - 0.02, rz), new THREE.Vector3(rx, bY1 + 0.30, rz), 0.022, M.steel, 'fireRoofRailPost'));
    }
    staticG.add(pipeBetween(new THREE.Vector3(bX0 + 0.25, bY1 + 0.30, rz), new THREE.Vector3(bX1 - 0.25, bY1 + 0.30, rz), 0.022, M.steel, 'fireRoofRailBar'));
  }
  for (const lz of [-0.22, +0.22]) {
    staticG.add(pipeBetween(new THREE.Vector3(bX0 - 0.10, 0.72, lz), new THREE.Vector3(bX0 - 0.10, bY1 + 0.26, lz), 0.02, M.steel, 'fireRearLadderRail'));
    for (const sy of [0.82, 1.62, bY1 - 0.08]) {
      staticG.add(pipeBetween(new THREE.Vector3(bX0 + 0.02, sy, lz), new THREE.Vector3(bX0 - 0.10, sy, lz), 0.018, M.darkSteel, 'fireRearLadderStay'));
    }
  }
  for (let i = 0; i < 6; i++) {
    staticG.add(pipeBetween(new THREE.Vector3(bX0 - 0.10, 0.88 + i * 0.30, -0.22), new THREE.Vector3(bX0 - 0.10, 0.88 + i * 0.30, +0.22), 0.016, M.steel, 'fireRearLadderRung'));
  }
  for (const cz of [0.56, 0.76]) {
    const coup = cyl(0.058, 0.068, 0.11, M.steel);
    coup.rotation.z = PI / 2;
    staticG.add(nm('fireHydrantCoupling', at(coup, bX0 - 0.045, 1.04, cz)));
  }
  staticG.add(nm('fireRearControlPanel', at(rbox(0.04, 0.44, 0.56, M.darkSteel, BEVEL_PRESET.plate), bX0 - 0.015, 1.56, -0.56)));

  const monX = -0.35, monY = bY1 + 0.04;
  staticG.add(nm('fireMonitorFlange', at(cyl(0.22, 0.23, 0.04, M.darkSteel), monX, monY + 0.01, 0)));
  staticG.add(nm('fireMonitorPedestal', at(cyl(0.13, 0.16, 0.18, M.darkSteel), monX, monY + 0.10, 0)));
  const monYaw = pivot('fireMonitorYawPivot', monX, monY + 0.18, 0);
  monYaw.add(nm('fireMonitorSwivel', at(cyl(0.095, 0.105, 0.18, M.steel), 0, 0.09, 0)));
  const monPitch = pivot('fireMonitorPitchPivot', 0, 0.18, 0);
  const monPipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.08, 0.14, 0),
    new THREE.Vector3(0.14, 0.24, 0), new THREE.Vector3(0.56, 0.24, 0),
  ]);
  const monHeadG = new THREE.Group();
  monHeadG.add(nm('fireMonitorGooseneck', tube(monPipeCurve, 0.055, mats.body, 14)));
  const noz = lathe([[0.056, 0], [0.068, 0.08], [0.048, 0.24], [0.058, 0.30], [0.042, 0.34]], M.steel);
  noz.rotation.z = -PI / 2;
  monHeadG.add(nm('fireMonitorNozzle', at(noz, 0.54, 0.24, 0)));
  monHeadG.add(pipeBetween(new THREE.Vector3(-0.06, 0.14, 0), new THREE.Vector3(-0.34, 0.14, 0), 0.018, M.darkSteel, 'fireMonitorHandle'));
  mergeStaticByMaterial(monHeadG, 'fireMonitor');
  monPitch.add(monHeadG);
  monYaw.add(monPitch);
  parent.add(monYaw);

  buildWheelArchFlares(staticG, [frontAxleX, rearAxleX], archCy, archR, hw, yBot, spec.dualRear);
  buildRearBumper(staticG, lightG, { xBack: bX0, yBot: 0.48, lampY: 0.72, bodyW, bumperH: 0.22 }, mats);
  buildRoofLightbar(staticG, lightG, { x: bX0 + 0.14, yBase: bY1 - 0.01, singleBeacon: true, mode: 'redBlue' }, mats);
  addSideStripe(staticG, { x0: cabX0 + 0.08, x1: cabX1 - 0.14, y: 1.06, h: 0.085, hw, mat: mats.stripeYellow, cutXs: [1.66, 2.86] });
  addSideStripe(staticG, { x0: -2.14, x1: -0.84, y: 1.06, h: 0.085, hw, mat: mats.stripeYellow });
  addSideStripe(staticG, { x0: bX0 + 0.08, x1: bX1 - 0.08, y: 2.26, h: 0.085, hw, mat: mats.stripeYellow });

  shapeBody([staticG, glassG, lightG], { hw, beltY, roofTopY, xFront: cabX1, cabX0, style: 'fireRescue' });
  mergeStaticByMaterial(staticG, 'fireRescue');
  parent.add(staticG, glassG, lightG);
  return {
    applyAccess(v) {
      const sy = Math.max(0.08, 1 - v * 0.90);
      for (const sh of shutters) sh.scale.set(1, sy, 1);
    },
    applyWork(v) { monPitch.rotation.z = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(-8, 48, v)); },
    applyTurret(deg) { monYaw.rotation.y = THREE.MathUtils.degToRad(deg); },
    pivots: [{ obj: monYaw, axis: 'y', sign: 1 }, { obj: monPitch, axis: 'z', sign: 1 }],
  };
}
