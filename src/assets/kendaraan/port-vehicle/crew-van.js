import { shapeBody } from './body-contour.js';
// Bodi Minibus / Van Shuttle Pekerja & Ambulans K3 (Toyota HiAce Commuter)
// Dinding samping 1-bagian berlubang jendela + lubang pintu geser nyata tembus ke kabin dalam! (📐 REF-046)
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, extrude, BEVEL_PRESET, at, nm, pivot, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import {
  buildWindowFrame, buildSlopedSideWindow, addSeamlessSideShell, addDoorOutline,
  buildDeepCabinInterior, buildSideMirrors, buildWindshieldWipers,
  buildRoofLightbar, buildWheelArchFlares, buildFrontFascia,
  buildRearBumper, addSideStripe,
} from './cab-parts.js';

const PI = Math.PI;

export function buildCrewVan(parent, spec, opts, mats) {
  const { bodyW, wheelR, frontAxleX, rearAxleX } = spec;
  const hw = bodyW * 0.5, wallT = 0.11;
  const staticG = new THREE.Group();
  staticG.name = 'vanBody';
  const glassG = new THREE.Group();
  glassG.name = 'vanGlass';
  const lightG = new THREE.Group();
  lightG.name = 'vanLights';

  const xBack = -2.64, xFront = 2.64, yBot = 0.28;
  const archCy = wheelR, archR = wheelR + 0.095; // archTop = 0.815 m
  const floorY = 0.52, beltY = 1.22, hoodX = 2.08, noseTopY = 1.04;
  const roofBotY = 2.04, roofTopY = 2.24, wsTopX = 1.66;
  const wsSlopeAng = Math.atan2(hoodX - wsTopX, roofBotY - beltY);
  const wsH = Math.hypot(hoodX - wsTopX, roofBotY - beltY) - 0.04;
  const wsMidX = (hoodX + wsTopX) * 0.5, wsMidY = (beltY + roofBotY) * 0.5;
  const aS = PI - Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));
  const aE = Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));
  const isAmb = opts.roleKit === 'ambulans';
  const stripeMat = isAmb ? mats.stripeRed : mats.stripeBlue;
  const stripeY = 0.96, stripeH = isAmb ? 0.115 : 0.105;

  // 1. Dinding samping 1-bagian utuh berlubang jendela; sisi kanan (+Z) punya LUBANG PINTU GESER PENUH!
  const makeVanSide = () => {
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
    s.quadraticCurveTo(wsTopX - 0.05, roofTopY, wsTopX - 0.20, roofTopY);
    s.lineTo(xBack + 0.14, roofTopY);
    s.quadraticCurveTo(xBack, roofTopY, xBack, roofTopY - 0.10);
    s.lineTo(xBack, yBot + 0.05);
    s.quadraticCurveTo(xBack, yBot, xBack + 0.06, yBot);
    s.closePath();
    return s;
  };
  const winY0 = beltY + 0.02, winY1 = roofBotY - 0.02;
  const frontW = { pts: [[1.00, winY0], [1.94, winY0], [1.58, winY1], [1.00, winY1]], r: 0.03 };
  const midW = { pts: [[-0.22, winY0], [0.80, winY0], [0.80, winY1], [-0.22, winY1]], r: 0.03 };
  const rearW = { pts: [[-2.42, winY0], [-0.40, winY0], [-0.40, winY1], [-2.42, winY1]], r: 0.03, solidMat: isAmb ? mats.body : null };
  // Lubang pintu geser fisik di sisi kanan (+Z) dari pijakan bawah y=0,42 sampai atas jendela y=2,02
  const slideOpening = { pts: [[-0.22, 0.42], [0.80, 0.42], [0.80, winY1], [-0.22, winY1]], r: 0.02, noGlass: true };

  addSeamlessSideShell(staticG, glassG, {
    makeOuterShape: makeVanSide,
    windows: (sz) => (sz > 0 ? [frontW, slideOpening, rearW] : [frontW, midW, rearW]),
    hw, wallT, bevel: 0.022, matBody: mats.body, matGlass: mats.glass,
    name: 'vanSideShell', winPrefix: 'vanSideWin',
  });

  // 2. Hidung mesin depan (dipotong lengkung roda depan absarc agar 0 tabrak ban Ambulans/Shuttle!)
  const coreW = bodyW - 0.05;
  const noseS = new THREE.Shape();
  noseS.moveTo(frontAxleX + archR + 0.015, yBot + 0.04);
  noseS.lineTo(xFront - 0.05, yBot + 0.04);
  noseS.quadraticCurveTo(xFront, yBot + 0.04, xFront, yBot + 0.10);
  noseS.lineTo(xFront, noseTopY - 0.05);
  noseS.quadraticCurveTo(xFront, noseTopY, xFront - 0.07, noseTopY + 0.02);
  noseS.lineTo(hoodX - 0.02, beltY + 0.02);
  noseS.lineTo(hoodX - 0.10, beltY);
  noseS.lineTo(hoodX - 0.10, archCy + archR + 0.01);
  noseS.quadraticCurveTo(frontAxleX + archR + 0.015, archCy + archR + 0.01, frontAxleX + archR + 0.015, yBot + 0.04);
  noseS.closePath();
  const noseM = extrude(noseS, coreW, mats.body, { bevel: 0.02, curveSegments: 8, bevelSegments: 2 });
  noseM.geometry.translate(0, 0, -coreW * 0.5);
  staticG.add(nm('vanFrontNose', noseM));

  const roofS = new THREE.Shape();
  roofS.moveTo(xBack + 0.02, roofBotY);
  roofS.lineTo(wsTopX + 0.06, roofBotY);
  roofS.lineTo(wsTopX, roofTopY - 0.08);
  roofS.quadraticCurveTo(wsTopX - 0.05, roofTopY, wsTopX - 0.20, roofTopY);
  roofS.lineTo(xBack + 0.10, roofTopY);
  roofS.quadraticCurveTo(xBack + 0.02, roofTopY, xBack + 0.02, roofTopY - 0.08);
  roofS.closePath();
  const roofM = extrude(roofS, coreW, mats.body, { bevel: 0.022, curveSegments: 8, bevelSegments: 2 });
  roofM.geometry.translate(0, 0, -coreW * 0.5);
  staticG.add(nm('vanRoof', roofM));

  const winH = roofBotY - beltY, midY = (beltY + roofBotY) * 0.5;
  staticG.add(nm('vanRearLowerWall', at(rbox(0.11, beltY - yBot, coreW, mats.body, BEVEL_PRESET.plate), xBack + 0.06, (yBot + beltY) * 0.5, 0)));
  for (const sz of [-1, +1]) {
    staticG.add(nm('vanRearCornerPillar', at(rbox(0.11, winH + 0.04, 0.16, mats.body, BEVEL_PRESET.plate), xBack + 0.06, midY, sz * (hw - 0.13))));
  }
  const rwW = bodyW - 0.36;
  const rwF = buildWindowFrame(rwW, winH - 0.06, 0.04, 0.07, 0.035, M.rubber);
  rwF.rotation.y = PI / 2;
  staticG.add(nm('vanRearWinFrame', at(rwF, xBack + 0.06, midY, 0)));
  glassG.add(nm('vanRearWinGlass', at(new THREE.Mesh(new THREE.BoxGeometry(0.016, winH - 0.14, rwW - 0.08), mats.glass), xBack + 0.055, midY, 0)));
  staticG.add(nm('vanRearDoorSeam', at(rbox(0.02, beltY - yBot - 0.16, 0.02, M.darkSteel, { bevel: 0.002, seg: 1 }), xBack - 0.012, (yBot + beltY) * 0.5 + 0.04, 0)));
  staticG.add(nm('vanRearDoorHandle', at(rbox(0.03, 0.05, 0.16, M.darkSteel, BEVEL_PRESET.plate), xBack - 0.02, beltY - 0.16, 0.14)));
  lightG.add(nm('vanHighBrakeLamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, 0.32), mats.taillamp), xBack + 0.015, roofTopY - 0.07, 0)));

  // Pijakan masuk kisi di ambang lubang pintu geser (+Z) + rel pemandu + pintu geser rata bodi
  staticG.add(nm('vanDoorEntryStep', at(rbox(1.02, 0.04, 0.18, M.grating, BEVEL_PRESET.plate), 0.29, 0.42, hw - 0.06)));
  staticG.add(nm('slidingDoorTrack', at(rbox(2.14, 0.045, 0.038, M.darkSteel, BEVEL_PRESET.plate), -0.96, beltY - 0.05, hw + 0.012)));

  const slidePivot = pivot('slidingDoorPivot', 0.29, 0, hw - 0.02);
  const slideDoorG = new THREE.Group();
  slideDoorG.add(nm('vanSlidingDoorPanel', at(rbox(1.06, beltY - 0.38, 0.055, mats.body, BEVEL_PRESET.plate), 0, (0.38 + beltY) * 0.5, 0.012)));
  slideDoorG.add(nm('vanSlidingDoorStripe', at(rbox(1.04, stripeH, 0.014, stripeMat, { bevel: 0.002, seg: 1 }), 0, stripeY, 0.042)));
  slideDoorG.add(nm('vanSlidingDoorHandle', at(rbox(0.13, 0.032, 0.03, M.darkSteel, BEVEL_PRESET.plate), 0.36, beltY - 0.12, 0.045)));
  const sdWin = buildSlopedSideWindow([[-0.51, winY0], [0.51, winY0], [0.51, winY1], [-0.51, winY1]], 0.036, 0.055, 0.028, { matFrame: M.rubber, matGlass: mats.glass });
  slideDoorG.add(nm('vanSlidingWinFrame', at(sdWin.frameMesh, 0, 0, -0.008)));
  slidePivot.add(slideDoorG);
  slidePivot.add(nm('vanSlidingWinGlass', at(sdWin.glassMesh, 0, 0, -0.008)));
  parent.add(slidePivot);

  // Kaca depan + garis pintu depan + gagang
  const wsW = bodyW - wallT * 2 + 0.04;
  const wsG = pivot('vanWindshield', wsMidX, wsMidY, 0);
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

  addDoorOutline(staticG, { x0: 0.90, x1: 2.02, y0: yBot + 0.10, y1: beltY - 0.02, hw, wheelArch: { ax: frontAxleX, cy: archCy, r: archR } });
  for (const sz of [-1, +1]) {
    staticG.add(nm('doorHandle', at(rbox(0.13, 0.03, 0.032, M.darkSteel, BEVEL_PRESET.plate), 1.06, beltY - 0.12, sz * (hw + 0.02))));
  }

  // Interior BERONGGA DALAM dengan lorong lantai menyempit di rumah roda (0 tabrak ban depan/belakang!)
  const seats = isAmb
    ? [{ x: 1.16, baseY: 0.96 }, { x: 0.14, baseY: 0.90, zs: [0.44] }]
    : [
      { x: 1.16, baseY: 0.96 },
      { x: 0.24, baseY: 0.92, bench: true, width: 1.38 },
      { x: -0.78, baseY: 0.92, bench: true, width: 1.38 },
      { x: -1.86, baseY: 0.94, bench: true, width: 1.14 },
    ];
  buildDeepCabinInterior(staticG, {
    x0: xBack + 0.14, x1: 1.98, floorY, beltY, roofBotY, cabW: bodyW, wallT,
    floorFullX0: -0.92, floorFullX1: 1.16, narrowW: 0.72, firewallNarrow: true, seats,
  }, mats);
  // Penutup rumah roda interior (wheelhouse) tepat di atas ban depan & belakang (y = 0,80 > tyreTop 0,72)
  for (const ax of [frontAxleX, rearAxleX]) {
    for (const sz of [-1, +1]) {
      staticG.add(nm('vanWheelhouseTop', at(rbox(0.84, 0.05, 0.42, mats.cabInterior, BEVEL_PRESET.plate), ax, 0.82, sz * (hw - wallT - 0.20))));
    }
  }

  // Strip samping terpotong rapi di setiap garis celah pintu (0 tabrakan garis pintu!)
  addSideStripe(staticG, { x0: xBack + 0.16, x1: xFront - 0.20, y: stripeY, h: stripeH, hw, mat: stripeMat, sides: [-1], cutXs: [0.90, 2.02] });
  addSideStripe(staticG, { x0: 0.86, x1: xFront - 0.20, y: stripeY, h: stripeH, hw, mat: stripeMat, sides: [+1], cutXs: [0.90, 2.02] });
  addSideStripe(staticG, { x0: xBack + 0.16, x1: -0.28, y: stripeY, h: stripeH, hw, mat: stripeMat, sides: [+1] });

  if (isAmb) {
    // Brankar & lemari medis aman dari rumah roda belakang (brankar di lorong -0,46..+0,10; lemari di atas y = 0,84)
    staticG.add(nm('ambulanceStretcherBase', at(rbox(1.82, 0.34, 0.50, M.darkSteel, BEVEL_PRESET.plate), -1.24, floorY + 0.20, -0.18)));
    staticG.add(nm('ambulanceStretcher', at(rbox(1.86, 0.15, 0.56, M.steel, BEVEL_PRESET.plate), -1.24, floorY + 0.44, -0.18)));
    staticG.add(nm('ambulanceMedCabinet', at(rbox(1.48, 1.04, 0.34, M.steel, BEVEL_PRESET.plate), -1.24, 1.38, +0.64)));
    for (const sz of [-1, +1]) {
      staticG.add(nm('medicalCrossV', at(rbox(0.11, 0.38, 0.016, mats.stripeRed, { bevel: 0.002, seg: 1 }), -1.46, 1.62, sz * (hw + 0.012))));
      staticG.add(nm('medicalCrossH', at(rbox(0.38, 0.11, 0.016, mats.stripeRed, { bevel: 0.002, seg: 1 }), -1.46, 1.62, sz * (hw + 0.012))));
    }
    buildRoofLightbar(staticG, lightG, { x: 1.25, yBase: roofTopY - 0.01, width: 1.16, mode: 'redBlue' }, mats);
    buildRoofLightbar(staticG, lightG, { x: xBack + 0.42, yBase: roofTopY - 0.01, singleBeacon: true, mode: 'redBlue' }, mats);
  } else {
    staticG.add(nm('vanRoofAcUnit', at(rbox(1.42, 0.17, 0.98, M.steel, BEVEL_PRESET.steel), -0.35, roofTopY + 0.075, 0)));
    staticG.add(nm('vanRoofAcGrille', at(rbox(0.96, 0.03, 0.64, M.darkSteel, BEVEL_PRESET.plate), -0.35, roofTopY + 0.165, 0)));
    if (opts.beaconOn) buildRoofLightbar(staticG, lightG, { x: 1.32, yBase: roofTopY - 0.01, singleBeacon: true, mode: 'amber' }, mats);
  }

  buildWheelArchFlares(staticG, [frontAxleX, rearAxleX], archCy, archR, hw, yBot);
  buildSideMirrors(staticG, { x: 1.88, y: beltY + 0.06, hw: hw - 0.01, tall: true });
  buildFrontFascia(staticG, lightG, { xFront, yBot, yTop: noseTopY, bodyW, style: 'van', bumperH: 0.24 }, mats);
  buildRearBumper(staticG, lightG, { xBack, yBot, lampY: 0.98, bodyW, bumperH: 0.22 }, mats);

  shapeBody([staticG, glassG, lightG, slidePivot], { hw, beltY, roofTopY, xFront, xBack, hoodX, style: 'van' });
  mergeStaticByMaterial(slideDoorG, 'vanSlidingDoor');
  mergeStaticByMaterial(staticG, 'van');
  parent.add(staticG, glassG, lightG);
  return {
    applyAccess(v) {
      const pop = Math.min(1, v * 3.5) * 0.085;
      const slide = Math.max(0, (v - 0.12) / 0.88) * 0.86;
      slidePivot.position.set(0.29 - slide, 0, hw - 0.02 + pop);
    },
    applyWork() {},
    applyTurret() {},
    pivots: [{ obj: slidePivot, axis: 'x', sign: -1 }],
  };
}
