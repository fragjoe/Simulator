import { shapeBody } from './body-contour.js';
// Bodi Road Sweeper Curah Kering (Dulevo 5000 / Bucher CityCat — 2 sikat putar + hopper jungkit)
// Dinding kabin 1-bagian berlubang jendela (0 pilar menonjol) + kabin berongga dalam (📐 REF-046).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, extrude, tube, pipeBetween,
  BEVEL_PRESET, at, nm, pivot, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import {
  buildWindowFrame, addSeamlessSideShell, addDoorOutline,
  buildDeepCabinInterior, buildSideMirrors, buildWindshieldWipers,
  buildRoofLightbar, buildWheelArchFlares, buildFrontFascia,
  buildRearBumper, addSideStripe,
} from './cab-parts.js';

const PI = Math.PI;

export function buildRoadSweeper(parent, spec, opts, mats) {
  const { bodyW, wheelR, frontAxleX, rearAxleX } = spec;
  const hw = bodyW * 0.5, wallT = 0.11;
  const staticG = new THREE.Group();
  staticG.name = 'sweeperCabAndFrame';
  const glassG = new THREE.Group();
  glassG.name = 'sweeperGlass';
  const lightG = new THREE.Group();
  lightG.name = 'sweeperLights';

  // Kabin panoramik COE: lantai tepat di atas ban depan (floorY 0,82 m > tyreTop 0,76 m; ruang 42 cm di bawah beltY)
  const cabX0 = 0.62, cabX1 = 2.46, yBot = 0.44;
  const archCy = wheelR, archR = wheelR + 0.10; // archTop = 0.86 m
  const floorY = 0.82, beltY = 1.24, roofBotY = 2.14, roofTopY = 2.34, wsTopX = 2.24;
  const wsSlopeAng = Math.atan2(cabX1 - wsTopX, roofBotY - beltY);
  const wsH = Math.hypot(cabX1 - wsTopX, roofBotY - beltY) - 0.04;
  const wsMidX = (cabX1 + wsTopX) * 0.5, wsMidY = (beltY + roofBotY) * 0.5;
  const aS = PI - Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));
  const aE = Math.asin(THREE.MathUtils.clamp((yBot - archCy) / archR, -0.92, 0.92));

  // 1. Dinding samping kabin 1-bagian utuh berlubang jendela pintu proporsional (0 pilar menonjol!)
  const makeCabSide = () => {
    const s = new THREE.Shape();
    s.moveTo(cabX0 + 0.05, yBot);
    s.absarc(frontAxleX, archCy, archR, aS, aE, true);
    s.lineTo(cabX1 - 0.06, yBot);
    s.quadraticCurveTo(cabX1, yBot, cabX1, yBot + 0.07);
    s.lineTo(cabX1, beltY);
    s.lineTo(wsTopX, roofTopY - 0.08);
    s.quadraticCurveTo(wsTopX - 0.03, roofTopY, wsTopX - 0.16, roofTopY);
    s.lineTo(cabX0 + 0.10, roofTopY);
    s.quadraticCurveTo(cabX0, roofTopY, cabX0, roofTopY - 0.10);
    s.lineTo(cabX0, yBot + 0.05);
    s.quadraticCurveTo(cabX0, yBot, cabX0 + 0.05, yBot);
    s.closePath();
    return s;
  };
  const winY0 = beltY + 0.02, winY1 = roofBotY - 0.02;
  addSeamlessSideShell(staticG, glassG, {
    makeOuterShape: makeCabSide,
    windows: [{ pts: [[1.14, winY0], [2.32, winY0], [2.14, winY1], [1.14, winY1]], r: 0.032 }],
    hw, wallT, bevel: 0.022, matBody: mats.body, matGlass: mats.glass,
    name: 'sweeperCabShell', winPrefix: 'sweeperSideWin',
  });

  // 2. Hidung depan, atap rata & dinding belakang kabin (ruang tengah 100% berongga!)
  const coreW = bodyW - 0.05;
  staticG.add(nm('sweeperCabFrontPanel', at(rbox(0.24, beltY - yBot, coreW, mats.body, BEVEL_PRESET.steel), cabX1 - 0.12, (yBot + beltY) * 0.5, 0)));
  staticG.add(nm('sweeperCabRearWall', at(rbox(0.14, roofTopY - yBot - 0.06, coreW, mats.body, BEVEL_PRESET.steel), cabX0 + 0.07, (yBot + roofTopY) * 0.5, 0)));
  const roofS = new THREE.Shape();
  roofS.moveTo(cabX0 + 0.02, roofBotY);
  roofS.lineTo(wsTopX - 0.02, roofBotY);
  roofS.lineTo(wsTopX - 0.06, roofTopY);
  roofS.lineTo(cabX0 + 0.10, roofTopY);
  roofS.closePath();
  const roofM = extrude(roofS, coreW, mats.body, { bevel: 0.022, curveSegments: 8, bevelSegments: 2 });
  roofM.geometry.translate(0, 0, -coreW * 0.5);
  staticG.add(nm('sweeperCabRoof', roofM));

  const wsW = bodyW - wallT * 2 + 0.04;
  const wsG = pivot('sweeperWindshield', wsMidX, wsMidY, 0);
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

  addDoorOutline(staticG, { x0: 1.04, x1: 2.34, y0: yBot + 0.08, y1: beltY - 0.02, hw, wheelArch: { ax: frontAxleX, cy: archCy, r: archR } });
  for (const sz of [-1, +1]) {
    staticG.add(nm('doorHandle', at(rbox(0.13, 0.03, 0.032, M.darkSteel, BEVEL_PRESET.plate), 1.18, beltY - 0.12, sz * (hw + 0.02))));
  }

  // Modul powerpack hidrolik & knalpot tegak menutup celah kabin <-> hopper
  staticG.add(nm('sweeperPowerpack', at(rbox(0.24, 1.04, bodyW - 0.34, M.darkSteel, BEVEL_PRESET.steel), 0.52, 1.12, 0)));
  staticG.add(nm('sweeperExhaustStack', at(cyl(0.038, 0.042, 1.15, M.steel), 0.54, 1.76, -(hw - 0.22))));

  // Interior BERONGGA DALAM (lantai COE bebas ban depan, kursi sejajar pintu & setir)
  buildDeepCabinInterior(staticG, {
    x0: cabX0 + 0.14, x1: cabX1 - 0.18, floorY, beltY, roofBotY, cabW: bodyW, wallT,
    seats: [{ x: 1.36, baseY: 1.12 }],
  }, mats);
  buildWheelArchFlares(staticG, [frontAxleX], archCy, archR, hw, yBot);
  buildSideMirrors(staticG, { x: cabX1 - 0.14, y: beltY + 0.06, hw: hw - 0.01, tall: true });
  buildFrontFascia(staticG, lightG, { xFront: cabX1, yBot, yTop: beltY - 0.06, bodyW, style: 'sweeper', bumperH: 0.24 }, mats);
  buildRearBumper(staticG, lightG, { xBack: -2.44, yBot: 0.44, lampY: 0.68, bodyW: bodyW - 0.08, bumperH: 0.20 }, mats);
  buildRoofLightbar(staticG, lightG, { x: 1.54, yBase: roofTopY - 0.01, width: 1.08, mode: 'amber' }, mats);
  addSideStripe(staticG, { x0: cabX0 + 0.08, x1: cabX1 - 0.14, y: 0.98, h: 0.075, hw, mat: M.darkSteel, cutXs: [1.04, 2.34] });

  // Spakbor roda belakang + kepet karet + mulut hisap bawah + selang hisap kurva R-FORM-01
  const rArchR = wheelR + 0.075;
  for (const sz of [-1, +1]) {
    const fPts = [];
    for (let i = 0; i <= 10; i++) {
      const a = THREE.MathUtils.lerp(PI * 0.85, PI * 0.15, i / 10);
      fPts.push(new THREE.Vector3(rearAxleX + Math.cos(a) * rArchR, wheelR + Math.sin(a) * rArchR, sz * (hw - 0.16)));
    }
    staticG.add(nm('sweeperRearFender', tube(new THREE.CatmullRomCurve3(fPts), 0.036, M.darkSteel, 12)));
    staticG.add(nm('sweeperRearFenderStay', at(rbox(0.08, 0.08, 0.42, M.darkSteel, BEVEL_PRESET.plate), rearAxleX, wheelR + rArchR + 0.03, sz * (hw - 0.36))));
    staticG.add(nm('sweeperMudflap', at(rbox(0.025, 0.34, 0.28, M.rubber, BEVEL_PRESET.plate), rearAxleX - rArchR + 0.02, 0.30, sz * (hw - 0.16))));
  }
  staticG.add(nm('suctionNozzleMount', at(rbox(0.24, 0.44, 0.78, M.darkSteel, BEVEL_PRESET.steel), 0.32, 0.56, 0)));
  staticG.add(nm('suctionNozzleHood', at(rbox(0.46, 0.22, 1.18, M.rubber, BEVEL_PRESET.rubber), 0.32, 0.22, 0)));
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.26, 0.32, 0), new THREE.Vector3(0.18, 0.64, 0),
    new THREE.Vector3(0.06, 0.94, 0), new THREE.Vector3(-0.08, 1.06, 0),
  ]);
  staticG.add(nm('suctionIntakeHose', tube(hoseCurve, 0.115, M.rubber, 14)));

  const hingeX = -2.22, hingeY = 0.92;
  for (const sz of [-0.42, +0.42]) {
    staticG.add(nm('hopperHingeBracket', at(rbox(0.18, 0.18, 0.12, M.castIron, BEVEL_PRESET.steel), hingeX, hingeY - 0.04, sz)));
  }

  // Subframe & pipa semprot air depan + sepasang sikat piringan putar (gutter brooms)
  staticG.add(nm('broomSubframeBeam', at(rbox(0.22, 0.14, 1.04, M.darkSteel, BEVEL_PRESET.steel), 2.26, 0.42, 0)));
  staticG.add(pipeBetween(new THREE.Vector3(2.44, 0.34, -0.68), new THREE.Vector3(2.44, 0.34, +0.68), 0.014, M.steel, 'sweeperSprayBar'));
  const broomArms = [], broomDiscs = [];
  for (const sz of [-1, +1]) {
    const armPiv = pivot(sz > 0 ? 'broomArmRight' : 'broomArmLeft', 2.26, 0.42, sz * 0.44);
    const armG = new THREE.Group();
    armG.add(pipeBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.44, -0.06, sz * 0.46), 0.032, M.darkSteel, 'broomSwingArm'));
    armG.add(nm('broomMotorHousing', at(cyl(0.085, 0.095, 0.16, M.castIron), 0.44, -0.08, sz * 0.46)));
    mergeStaticByMaterial(armG, 'broomArm');
    armPiv.add(armG);

    const discPiv = pivot(sz > 0 ? 'broomDiscRight' : 'broomDiscLeft', 0.44, -0.22, sz * 0.46);
    const discG = new THREE.Group();
    discG.add(nm('broomBrushPlate', at(cyl(0.24, 0.25, 0.04, M.darkSteel), 0, 0.05, 0)));
    discG.add(nm('broomBristleRing', at(cyl(0.27, 0.34, 0.15, M.safetyYel), 0, -0.045, 0)));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * PI * 2;
      const spoke = rbox(0.30, 0.13, 0.032, M.darkSteel, BEVEL_PRESET.plate);
      spoke.position.set(Math.cos(a) * 0.16, -0.04, Math.sin(a) * 0.16);
      spoke.rotation.y = -a;
      discG.add(nm('broomBristleTuft', spoke));
    }
    mergeStaticByMaterial(discG, 'broomDisc');
    discPiv.add(discG);
    armPiv.add(discPiv);
    parent.add(armPiv);
    broomArms.push({ piv: armPiv, sz });
    broomDiscs.push({ piv: discPiv, sz });
  }

  // Hopper penampung biji & debu jungkit + filter siklon + pintu buang ber-gasket karet
  const hopPivot = pivot('sweeperHopperPivot', hingeX, hingeY, 0);
  const hopG = new THREE.Group();
  const hopS = new THREE.Shape();
  hopS.moveTo(-0.24, 0); hopS.lineTo(2.74, 0); hopS.lineTo(2.74, 1.36);
  hopS.lineTo(2.42, 1.44); hopS.lineTo(-0.10, 1.44); hopS.lineTo(-0.24, 1.24); hopS.closePath();
  const hopBody = extrude(hopS, bodyW - 0.06, mats.body, { bevel: 0.032, curveSegments: 8, bevelSegments: 2 });
  hopBody.geometry.translate(0, 0, -(bodyW - 0.06) * 0.5);
  hopG.add(nm('sweeperHopperTank', hopBody));
  for (const rx of [0.35, 1.15, 1.95]) {
    hopG.add(nm('hopperSideRib', at(rbox(0.08, 1.18, bodyW - 0.01, M.darkSteel, BEVEL_PRESET.plate), rx, 0.72, 0)));
  }
  hopG.add(nm('sweeperFilterHood', at(rbox(1.56, 0.22, bodyW - 0.34, M.steel, BEVEL_PRESET.steel), 1.32, 1.53, 0)));
  hopG.add(nm('sweeperFilterGrille', at(rbox(1.10, 0.035, bodyW - 0.54, M.grating, BEVEL_PRESET.plate), 1.32, 1.65, 0)));
  hopG.add(nm('sweeperWaterTank', at(rbox(0.82, 0.32, 0.34, M.steel, BEVEL_PRESET.steel), 1.96, -0.14, -(hw - 0.24))));
  hopG.add(nm('sweeperDoorSeal', at(rbox(0.06, 1.18, bodyW - 0.14, M.rubber, BEVEL_PRESET.plate), -0.23, 0.64, 0)));
  addSideStripe(hopG, { x0: -0.06, x1: 2.58, y: 0.30, h: 0.09, hw: hw - 0.03, mat: M.darkSteel });
  buildRoofLightbar(hopG, hopPivot, { x: 0.08, yBase: 1.43, singleBeacon: true, mode: 'amber' }, mats);
  mergeStaticByMaterial(hopG, 'sweeperHopper');
  hopPivot.add(hopG);

  const doorPivot = pivot('sweeperDumpDoorPivot', -0.23, 1.24, 0);
  doorPivot.add(nm('sweeperDumpDoor', at(rbox(0.08, 1.16, bodyW - 0.14, M.darkSteel, BEVEL_PRESET.steel), -0.02, -0.58, 0)));
  hopPivot.add(doorPivot);
  parent.add(hopPivot);

  const hoistBase = new THREE.Vector3(-0.35, 0.66, 0);
  const hoistTopLocal = new THREE.Vector3(1.85, 0.06, 0);
  const hoistOuterPivot = pivot('sweeperHoistOuter', hoistBase.x, hoistBase.y, 0);
  hoistOuterPivot.add(nm('sweeperHoistBarrel', at(cyl(0.055, 0.06, 0.62, M.darkSteel), 0, 0.31, 0)));
  const hoistRodPivot = pivot('sweeperHoistRod', 0, 0.10, 0);
  hoistRodPivot.add(nm('sweeperHoistPiston', at(cyl(0.036, 0.038, 0.64, M.steel), 0, 0.32, 0)));
  hoistOuterPivot.add(hoistRodPivot);
  parent.add(hoistOuterPivot);

  const _topWorld = new THREE.Vector3();
  const updateHoist = (tipRad) => {
    const c = Math.cos(tipRad), s = Math.sin(tipRad);
    _topWorld.set(hingeX + hoistTopLocal.x * c - hoistTopLocal.y * s, hingeY + hoistTopLocal.x * s + hoistTopLocal.y * c, 0);
    const dx = _topWorld.x - hoistBase.x, dy = _topWorld.y - hoistBase.y;
    hoistOuterPivot.rotation.z = Math.atan2(dy, dx) - PI * 0.5;
    hoistRodPivot.position.y = Math.max(0.04, Math.hypot(dx, dy) - 0.62);
  };
  updateHoist(0);

  shapeBody([staticG, glassG, lightG], { hw, beltY, roofTopY, xFront: cabX1, cabX0, style: 'sweeper' });
  mergeStaticByMaterial(staticG, 'sweeper');
  parent.add(staticG, glassG, lightG);

  const applyBrooms = (deploy) => {
    const downY = THREE.MathUtils.lerp(0.14, -0.06, deploy);
    const flareAng = THREE.MathUtils.lerp(-0.18, 0.16, deploy);
    for (const { piv, sz } of broomArms) {
      piv.position.y = 0.42 + downY;
      piv.rotation.y = sz * flareAng;
    }
  };
  applyBrooms(1);

  return {
    applyAccess(v) {
      const doorDeg = Math.min(1, v * 1.6) * 68;
      const tipDeg = Math.max(0, (v - 0.15) / 0.85) * 38;
      const tipRad = THREE.MathUtils.degToRad(tipDeg);
      hopPivot.rotation.z = tipRad;
      doorPivot.rotation.z = THREE.MathUtils.degToRad(-doorDeg);
      updateHoist(tipRad);
    },
    applyWork(v) { applyBrooms(v); },
    applyTurret(deg) {
      const rad = THREE.MathUtils.degToRad(deg * 3);
      for (const { piv, sz } of broomDiscs) piv.rotation.y = sz * rad;
    },
    pivots: [{ obj: hopPivot, axis: 'z', sign: 1 }, { obj: doorPivot, axis: 'z', sign: -1 }],
  };
}
