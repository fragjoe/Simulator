// Propulsi bawah air kapal pandu (PB): skeg, poros propeler kembar, P-bracket, anoda seng,
// 2 propeler 4 daun berpuntir (joint propSpin), 2 kemudi hidrofoil (joint rudderAngle),
// dan platform penyelamat MOB (Man Overboard) buritan dengan tangga lipat.
import * as THREE from 'three';
import { cyl, lathe, extrude, rbox, at, nm, pipeBetween } from '../../../core/helpers.js';

const DEG = Math.PI / 180;

// Propeler 4 daun berpuntir + hub lathe (pivot di pusat hub, putar sumbu X)
function buildPropeller(R, dir, mats, name) {
  const g = new THREE.Group();
  g.name = name;

  const hubR = R * 0.23;
  const hubL = R * 0.52;
  const hub = nm('propellerHub', lathe([
    [0.005, -hubL * 0.65],
    [hubR * 0.65, -hubL * 0.55],
    [hubR, -hubL * 0.25],
    [hubR * 0.96, hubL * 0.45],
    [hubR * 0.6, hubL * 0.55],
    [0.005, hubL * 0.55],
  ], mats.bronze, 20));
  hub.rotation.z = -Math.PI / 2;
  g.add(hub);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, hubR * 0.75);
  bladeShape.bezierCurveTo(-R * 0.28, R * 0.45, -R * 0.34, R * 0.85, 0, R);
  bladeShape.bezierCurveTo(R * 0.34, R * 0.85, R * 0.28, R * 0.45, 0, hubR * 0.75);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.x = ang;
    const b = nm('propellerBlade', extrude(bladeShape, 0.022, mats.bronze, { bevel: 0.005, curveSegments: 8, bevelSegments: 1 }));
    b.geometry.translate(0, 0, -0.011);
    b.rotation.y = dir * 32 * DEG;
    holder.add(b);
    g.add(holder);
  }
  return g;
}

// Daun kemudi profil hidrofoil + poros kemudi (pivot di sumbu poros Y)
function buildRudder(spec, yBottom, yTop, mats, name) {
  const g = new THREE.Group();
  g.name = name;
  const h = yTop - yBottom;
  const chord = 0.46 * spec.k;
  const thick = 0.065 * spec.k;

  const s = new THREE.Shape();
  s.moveTo(chord * 0.32, 0);
  s.quadraticCurveTo(chord * 0.26, thick * 0.52, 0, thick * 0.5);
  s.quadraticCurveTo(-chord * 0.45, thick * 0.32, -chord * 0.68, 0);
  s.quadraticCurveTo(-chord * 0.45, -thick * 0.32, 0, -thick * 0.5);
  s.quadraticCurveTo(chord * 0.26, -thick * 0.52, chord * 0.32, 0);

  const blade = nm('rudderBlade', extrude(s, h, mats.antifouling, { bevel: 0.008, curveSegments: 8, bevelSegments: 1 }));
  blade.rotation.x = -Math.PI / 2;
  blade.position.y = yBottom;
  g.add(blade);

  const stockH = 0.42;
  const stock = nm('rudderStock', cyl(0.036 * spec.k, 0.036 * spec.k, stockH, mats.steel, 12));
  at(stock, 0, yTop + stockH * 0.4, 0);
  g.add(stock);

  return g;
}

// Platform penyelamat MOB (Man Overboard) rendah di buritan transom + tangga lipat
export function buildSternRescuePlatform(F, spec, mats) {
  const g = new THREE.Group();
  g.name = 'sternRescuePlatform';
  const yPlat = F.T + 0.16;
  const vTr = F.vAtY(0, yPlat) ?? 0.5;
  const pTr = F.P(0, vTr);
  const platW = Math.min(pTr.z * 1.45, spec.beam * 0.54);
  const platD = 0.68 * spec.k;
  const xCenter = pTr.x - platD * 0.42;

  const frame = nm('rescuePlatformFrame', rbox(platD, 0.09, platW, mats.hull, { bevel: 0.01, seg: 1 }));
  at(frame, xCenter, yPlat, 0);
  g.add(frame);

  const grate = nm('rescuePlatformGrate', rbox(platD - 0.10, 0.03, platW - 0.12, mats.grating, { bevel: 0.004, seg: 1 }));
  at(grate, xCenter, yPlat + 0.045, 0);
  g.add(grate);

  for (const sgn of [-1, 1]) {
    const zBr = sgn * (platW * 0.38);
    g.add(pipeBetween(
      new THREE.Vector3(pTr.x + 0.04, yPlat + 0.45, zBr),
      new THREE.Vector3(xCenter - platD * 0.35, yPlat + 0.02, zBr),
      0.024, mats.darkSteel, 'rescuePlatformStay', 10,
    ));
  }

  const ladW = 0.42;
  const xLad = xCenter - platD * 0.5 - 0.03;
  for (const sgn of [-1, 1]) {
    g.add(pipeBetween(
      new THREE.Vector3(xLad, yPlat + 0.32, sgn * ladW * 0.5),
      new THREE.Vector3(xLad, yPlat - 0.48, sgn * ladW * 0.5),
      0.018, mats.steel, 'mobLadderRail', 10,
    ));
  }
  for (let i = 0; i < 3; i++) {
    const yr = yPlat - 0.08 - i * 0.18;
    g.add(pipeBetween(
      new THREE.Vector3(xLad, yr, -ladW * 0.5),
      new THREE.Vector3(xLad, yr, ladW * 0.5),
      0.014, mats.steel, 'mobLadderRung', 8,
    ));
  }
  // Pegangan bantu panjat di dinding transom kiri & kanan tangga MOB
  for (const sgn of [-1, 1]) {
    const zg = sgn * (ladW * 0.5 + 0.12);
    g.add(pipeBetween(
      new THREE.Vector3(pTr.x - 0.07, yPlat + 0.18, zg),
      new THREE.Vector3(pTr.x - 0.07, yPlat + 0.68, zg),
      0.016, mats.steel, 'mobGrabHandle', 8,
    ));
    for (const dy of [0.18, 0.68]) {
      g.add(pipeBetween(
        new THREE.Vector3(pTr.x + 0.03, yPlat + dy, zg),
        new THREE.Vector3(pTr.x - 0.07, yPlat + dy, zg),
        0.014, mats.steel, 'mobGrabBracket', 8,
      ));
    }
  }

  return g;
}

// Bangun skeg + poros kembar + braket + propeler & kemudi bergerak
export function buildPropulsion(F, spec, mats) {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'propulsionStatic';

  // Skeg tengah (sirip lunas & pelindung poros)
  const skegShape = new THREE.Shape();
  const xSkegAft = F.xS + 0.10 * F.L;
  const xSkegFwd = F.xS + 0.56 * F.L;
  skegShape.moveTo(xSkegAft, 0.16);
  skegShape.lineTo(xSkegFwd, 0.02);
  skegShape.lineTo(xSkegFwd, F.yKeel(0.56) + 0.18);
  skegShape.lineTo(xSkegAft, F.yKeel(0.10) + 0.12);
  skegShape.closePath();
  const skegT = 0.14 * spec.k;
  const skeg = nm('skeg', extrude(skegShape, skegT, mats.antifouling, { bevel: 0.01, curveSegments: 4, bevelSegments: 1 }));
  skeg.geometry.translate(0, 0, -skegT / 2);
  staticGroup.add(skeg);

  const xProp = F.xS + 0.155 * F.L;
  const zProp = 0.21 * F.B;
  const propR = spec.propR;
  const hullBotAtProp = F.bottomY(xProp, zProp);
  const yProp = Math.max(propR + 0.16, hullBotAtProp - propR - 0.14);
  const xRudder = xProp - propR - 0.34 * spec.k;

  const propellers = [];
  const rudders = [];

  for (const sgn of [-1, 1]) {
    const zp = sgn * zProp;
    const xBoss = xProp + 1.45 * spec.k;
    const yBoss = F.bottomY(xBoss, zp) + 0.08;

    staticGroup.add(pipeBetween(
      new THREE.Vector3(xBoss, yBoss, zp),
      new THREE.Vector3(xProp, yProp, zp),
      0.038 * spec.k, mats.steel, 'propShaft', 12,
    ));

    const boss = nm('sternTubeBoss', cyl(0.075 * spec.k, 0.095 * spec.k, 0.42 * spec.k, mats.antifouling, 12));
    boss.rotation.z = Math.PI / 2 - 0.16;
    at(boss, xBoss - 0.15, yBoss - 0.04, zp);
    staticGroup.add(boss);

    const xBrk = xProp + 0.26 * spec.k;
    const yBrk = yProp + 0.04;
    const yHullBrk = F.bottomY(xBrk, zp) + 0.06;
    staticGroup.add(pipeBetween(
      new THREE.Vector3(xBrk, yBrk, zp),
      new THREE.Vector3(xBrk, yHullBrk, zp * 0.94),
      0.032 * spec.k, mats.antifouling, 'shaftBracket', 10,
    ));

    const anode = nm('zincAnode', rbox(0.03, 0.06, 0.20, mats.steel, { bevel: 0.004, seg: 1 }));
    at(anode, F.P(0, 0.3).x - 0.02, F.yKeel(0) + 0.12, sgn * 0.55);
    staticGroup.add(anode);

    const propObj = buildPropeller(propR, sgn, mats, sgn < 0 ? 'propellerPort' : 'propellerStbd');
    at(propObj, xProp, yProp, zp);
    propellers.push({ obj: propObj, dir: sgn });

    const yRudTop = F.bottomY(xRudder, zp) - 0.04;
    const yRudBot = Math.max(0.22, yProp - propR * 0.85);
    const rudObj = buildRudder(spec, yRudBot, yRudTop, mats, sgn < 0 ? 'rudderPort' : 'rudderStbd');
    at(rudObj, xRudder, 0, zp);
    rudders.push(rudObj);
  }

  return { staticGroup, propellers, rudders, propPos: { xProp, yProp, zProp, xRudder } };
}
