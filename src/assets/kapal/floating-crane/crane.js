// Crane Liebherr CBG 300/350: pedestal silinder + slew ring (cranePedestal), menara & rumah mesin
// putar 360° (craneTurret), kabin operator berkaca tinggi (operatorCabin), boom luffing 4-tali
// (craneBoom), 4 tali kawat dinamis (hoistRopes), dan clamshell grab 2-rahang (clamshellGrab).
import * as THREE from 'three';
import {
  rbox,
  cyl,
  gussetPlate,
  pipeBetween,
  at,
  nm,
  pivot,
  BEVEL_PRESET,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { M } from '../../../core/materials.js';
import { buildClamshellGrab } from './grab.js';

const PI = Math.PI;
const DEG = PI / 180;
const _up = new THREE.Vector3(0, 1, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();

function orientCyl(mesh, a, b) {
  _dir.subVectors(b, a);
  const len = Math.max(1e-3, _dir.length());
  _mid.addVectors(a, b).multiplyScalar(0.5);
  mesh.position.copy(_mid);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(_up, _dir.normalize());
}

// 1. Pedestal silinder baja + 8 gusset dasar + cincin putar (cranePedestal).
function buildPedestal(spec, F, mats) {
  const g = new THREE.Group();
  g.name = 'cranePedestal';
  const yD = F.yDeck + 0.07;
  const r = spec.pedestalR;
  const h = spec.pedestalH;
  const px = spec.pedX;
  const pz = spec.pedZ;

  // Flens dasar & tubuh silinder pedestal
  g.add(nm('pedestalBaseFlange', at(cyl(r + 0.45, r + 0.55, 0.24, M.darkSteel), px, yD + 0.12, pz)));
  g.add(nm('pedestalColumn', at(cyl(r, r + 0.14, h - 0.55, mats.craneMain), px, yD + (h - 0.55) / 2 + 0.20, pz)));

  // 8 pelat gusset penguat radial di sekeliling pangkal pedestal
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * PI * 2;
    const gus = gussetPlate(0.65, 1.35, 0.10, mats.craneMain);
    gus.rotation.y = -ang;
    gus.position.set(px + Math.cos(ang) * (r + 0.04), yD + 0.22, pz + Math.sin(ang) * (r + 0.04));
    g.add(nm('pedestalGusset', gus));
  }

  // Flens atas & cincin gigi slew ring
  const ySlew = yD + h;
  g.add(nm('pedestalTopFlange', at(cyl(r + 0.28, r + 0.22, 0.24, M.darkSteel), px, ySlew - 0.34, pz)));
  g.add(nm('slewRing', at(cyl(r + 0.16, r + 0.16, 0.34, M.castIron), px, ySlew - 0.12, pz)));

  // Tangga akses vertikal di sisi -X pedestal
  const lx = px - r - 0.28;
  for (const oz of [-0.22, +0.22]) {
    g.add(nm('pedestalLadderRail', at(cyl(0.025, 0.025, h - 0.3, M.safetyYel), lx, yD + (h - 0.3) / 2, pz + oz)));
  }
  const rungs = Math.floor((h - 0.5) / 0.34);
  for (let i = 1; i <= rungs; i++) {
    const rMesh = cyl(0.018, 0.018, 0.44, M.safetyYel);
    rMesh.rotation.x = PI / 2;
    g.add(nm('pedestalLadderRung', at(rMesh, lx, yD + i * 0.34, pz)));
  }

  mergeStaticByMaterial(g, 'cranePedestal', { recursive: true });
  return { group: g, ySlew };
}

// 2. Kabin operator berkaca tinggi panoramik dengan lengan menjorok (operatorCabin).
function buildOperatorCabin(spec, mats, boomFootY) {
  const g = new THREE.Group();
  g.name = 'operatorCabin';

  const armLen = spec.cabinExt; // 3.5 .. 8.0 m (CBG 350 extended cabin 📐)
  const cabY = boomFootY + 1.8;
  const cabZ = 2.45; // sisi kanan-depan menara (+Z lokal turret)

  // Lengan penyangga baja dari tubuh menara ke kabin
  g.add(nm('cabinSupportArm', at(rbox(armLen, 0.62, 0.54, mats.craneMain, BEVEL_PRESET.steel), 0.6 + armLen / 2, cabY - 0.55, cabZ)));
  g.add(pipeBetween(
    new THREE.Vector3(0.4, cabY - 2.35, cabZ * 0.72),
    new THREE.Vector3(0.6 + armLen * 0.85, cabY - 0.65, cabZ),
    0.14, mats.craneMain, 'cabinSupportStrut'
  ));
  // Catwalk akses kecil di samping lengan
  g.add(nm('cabinAccessWalk', at(rbox(armLen * 0.88, 0.08, 0.68, M.grating, { bevel: 0 }), 0.6 + armLen / 2, cabY - 0.22, cabZ - 0.58)));

  // Bodi kabin panoramik di ujung lengan
  const cx = 0.6 + armLen + 1.15;
  const cabL = 2.65;
  const cabH = 2.25;
  const cabW = 1.85;
  // Rangka belakang & atap kabin
  g.add(nm('cabinBodyRear', at(rbox(cabL * 0.48, cabH, cabW, mats.craneSecondary, BEVEL_PRESET.steel), cx - cabL * 0.26, cabY + cabH / 2 - 0.25, cabZ)));
  g.add(nm('cabinRoof', at(rbox(cabL + 0.26, 0.16, cabW + 0.14, mats.craneMain, BEVEL_PRESET.plate), cx + 0.08, cabY + cabH - 0.20, cabZ)));
  g.add(nm('cabinFloor', at(rbox(cabL, 0.14, cabW, M.darkSteel, BEVEL_PRESET.plate), cx, cabY - 0.22, cabZ)));
  // Kaca panoramik depan, samping, dan lantai pandang bawah
  g.add(nm('cabinFrontGlass', at(rbox(0.08, cabH * 0.82, cabW * 0.86, mats.glass, { bevel: 0 }), cx + cabL * 0.50, cabY + cabH * 0.42, cabZ)));
  for (const sz of [-1, 1]) {
    g.add(nm('cabinSideGlass', at(rbox(cabL * 0.52, cabH * 0.72, 0.06, mats.glass, { bevel: 0 }), cx + cabL * 0.22, cabY + cabH * 0.44, cabZ + sz * (cabW * 0.49))));
  }
  // Pilar sudut depan kabin & unit AC belakang
  for (const sz of [-cabW * 0.46, +cabW * 0.46]) {
    g.add(nm('cabinPillar', at(rbox(0.10, cabH * 0.92, 0.10, M.darkSteel, BEVEL_PRESET.plate), cx + cabL * 0.48, cabY + cabH * 0.40, cabZ + sz)));
  }
  g.add(nm('cabinAcUnit', at(rbox(0.45, 0.48, 0.78, mats.house, BEVEL_PRESET.plate), cx - cabL * 0.58, cabY + cabH * 0.55, cabZ)));

  return g;
}

// 3. Boom luffing kotak/kisi tirus (craneBoom) dengan kepala 4 puli & lampu sorot.
function buildBoom(spec, mats) {
  const boomPivot = pivot('craneBoom', spec.boomFootX, spec.boomFootY, 0);
  const L = spec.boomLength;
  const rootW = 2.4;
  const tipW = 1.35;
  const rootH = 2.0;
  const tipH = 1.1;

  const g = new THREE.Group();
  // 4 Pipa chord utama tirus dari pangkal (0,0,0) ke ujung (L,0,0)
  const chordPts = (end) => {
    const x = end ? L : 0;
    const hw = (end ? tipW : rootW) / 2;
    const hh = (end ? tipH : rootH) / 2;
    return [
      new THREE.Vector3(x, +hh, +hw),
      new THREE.Vector3(x, +hh, -hw),
      new THREE.Vector3(x, -hh, +hw),
      new THREE.Vector3(x, -hh, -hw),
    ];
  };
  const p0 = chordPts(false);
  const p1 = chordPts(true);
  for (let i = 0; i < 4; i++) {
    g.add(pipeBetween(p0[i], p1[i], 0.125, mats.craneMain, 'boomChord'));
  }

  // Pelat pangkal engsel boom (boom foot lugs)
  for (const sz of [-rootW / 2, +rootW / 2]) {
    g.add(nm('boomFootLug', at(rbox(1.1, 0.9, 0.16, M.darkSteel, BEVEL_PRESET.steel), 0.35, -rootH * 0.25, sz)));
  }

  // Rangka silang Warren di sisi kiri, kanan, atas, dan bawah (8–10 bay)
  const bays = Math.max(8, Math.round(L / 3.6));
  const lerp4 = (f) => p0.map((a, i) => new THREE.Vector3().lerpVectors(a, p1[i], f));
  for (let b = 0; b < bays; b++) {
    const cA = lerp4(b / bays);
    const cB = lerp4((b + 1) / bays);
    // Rangka kotak melintang di awal bay
    g.add(pipeBetween(cA[0], cA[1], 0.055, mats.craneMain, 'boomBatten'));
    g.add(pipeBetween(cA[2], cA[3], 0.055, mats.craneMain, 'boomBatten'));
    g.add(pipeBetween(cA[0], cA[2], 0.055, mats.craneMain, 'boomBatten'));
    g.add(pipeBetween(cA[1], cA[3], 0.055, mats.craneMain, 'boomBatten'));
    // Diagonal Warren selang-seling (sisi +Z, -Z, atas, bawah)
    const even = b % 2 === 0;
    g.add(pipeBetween(even ? cA[0] : cA[2], even ? cB[2] : cB[0], 0.05, mats.craneMain, 'boomDiagonal'));
    g.add(pipeBetween(even ? cA[1] : cA[3], even ? cB[3] : cB[1], 0.05, mats.craneMain, 'boomDiagonal'));
    g.add(pipeBetween(even ? cA[0] : cA[1], even ? cB[1] : cB[0], 0.045, mats.craneMain, 'boomTopBrace'));
    g.add(pipeBetween(even ? cA[2] : cA[3], even ? cB[3] : cB[2], 0.045, mats.craneMain, 'boomBotBrace'));
  }

  // Kepala ujung boom (boom head) + 4 puli kabel grab (2 holding + 2 closing)
  g.add(nm('boomHeadBox', at(rbox(1.35, tipH + 0.35, tipW + 0.25, M.darkSteel, BEVEL_PRESET.steel), L - 0.15, 0, 0)));
  const axle = cyl(0.09, 0.09, tipW + 0.45, M.steel);
  axle.rotation.x = PI / 2;
  g.add(nm('boomHeadAxle', at(axle, L, 0, 0)));

  const ropeZs = [-0.52, -0.18, +0.18, +0.52];
  for (const rz of ropeZs) {
    const shv = cyl(0.38, 0.38, 0.12, M.steel);
    shv.rotation.x = PI / 2;
    g.add(nm('boomHeadSheave', at(shv, L, 0, rz)));
  }

  // Lampu sorot kerja LED di bawah tengah boom
  for (const f of [0.45, 0.82]) {
    const lx = L * f;
    const ly = -THREE.MathUtils.lerp(rootH, tipH, f) * 0.55 - 0.18;
    g.add(nm('boomFloodlightHousing', at(rbox(0.32, 0.22, 0.56, M.darkSteel, BEVEL_PRESET.plate), lx, ly, 0)));
    g.add(nm('boomFloodlightLens', at(rbox(0.28, 0.06, 0.48, mats.floodlight, { bevel: 0 }), lx, ly - 0.11, 0)));
  }

  mergeStaticByMaterial(g, 'craneBoom', { recursive: true });
  boomPivot.add(g);
  return { boomPivot, ropeZs };
}

// Rakitan utama crane Liebherr CBG (pedestal + turret + boom + 4 hoist ropes + clamshell grab).
export function buildCrane(spec, F, mats) {
  const group = new THREE.Group();
  group.name = 'craneAssembly';

  const ped = buildPedestal(spec, F, mats);
  group.add(ped.group);

  // Menara putar & rumah mesin (craneTurret) berputar 360° di atas slewRing
  const turret = pivot('craneTurret', spec.pedX, ped.ySlew, spec.pedZ);
  group.add(turret);

  const towerH = spec.towerH;
  const apexX = -1.2;
  const apexY = towerH;
  const boomFootX = spec.boomFootX;
  const boomFootY = spec.boomFootY;

  const turretStatic = new THREE.Group();
  // Platform meja putar (slewing deck)
  turretStatic.add(nm('turretBaseDeck', at(rbox(7.8, 0.55, 4.4, M.darkSteel, BEVEL_PRESET.structural), -1.1, 0.28, 0)));
  // Rumah mesin belakang (machinery house) & penyeimbang (counterweight)
  turretStatic.add(nm('machineryHouse', at(rbox(5.8, 3.1, 3.9, mats.craneMain, BEVEL_PRESET.structural), -2.4, 2.1, 0)));
  turretStatic.add(nm('machineryRoofAccent', at(rbox(5.9, 0.24, 4.0, mats.craneSecondary, BEVEL_PRESET.plate), -2.4, 3.72, 0)));
  turretStatic.add(nm('counterweightBlock', at(rbox(1.5, 2.35, 4.15, M.darkSteel, BEVEL_PRESET.steel), -5.65, 1.75, 0)));
  turretStatic.add(nm('counterweightStripe', at(rbox(0.08, 0.35, 4.0, M.safetyYel, { bevel: 0 }), -6.42, 0.95, 0)));
  // Pendingin atap & knalpot mesin crane
  turretStatic.add(nm('craneCoolingUnit', at(rbox(1.8, 0.55, 2.1, M.darkSteel, BEVEL_PRESET.plate), -3.2, 4.12, 0)));
  turretStatic.add(nm('craneExhaust', at(cyl(0.16, 0.18, 1.35, M.darkSteel), -4.6, 4.45, -1.1)));

  // 4 Drum winch kabel (2 holding + 2 closing) terlihat di depan rumah mesin
  for (const wx of [-0.2, +0.9]) {
    for (const wz of [-0.95, +0.95]) {
      const drum = cyl(0.46, 0.46, 1.15, M.steel);
      drum.rotation.x = PI / 2;
      turretStatic.add(nm('craneWinchDrum', at(drum, wx, 1.15, wz)));
    }
  }

  // Menara A-frame / kotak tirus khas Liebherr CBG
  for (const sz of [-1.55, +1.55]) {
    turretStatic.add(pipeBetween(
      new THREE.Vector3(1.55, 0.55, sz),
      new THREE.Vector3(apexX, apexY, sz * 0.62),
      0.24, mats.craneMain, 'towerFrontLeg'
    ));
    turretStatic.add(pipeBetween(
      new THREE.Vector3(-4.2, 3.6, sz * 0.9),
      new THREE.Vector3(apexX, apexY, sz * 0.62),
      0.20, mats.craneMain, 'towerBackStay'
    ));
  }
  // Balok melintang puncak menara + 2 puli luffing
  turretStatic.add(nm('towerApexHead', at(rbox(1.15, 0.85, 2.55, M.darkSteel, BEVEL_PRESET.steel), apexX, apexY, 0)));
  for (const sz of [-0.72, +0.72]) {
    const shv = cyl(0.42, 0.42, 0.16, M.steel);
    shv.rotation.x = PI / 2;
    turretStatic.add(nm('towerApexSheave', at(shv, apexX, apexY + 0.15, sz)));
  }
  // Braket engsel pangkal boom
  for (const sz of [-1.25, +1.25]) {
    turretStatic.add(nm('boomFootBracket', at(rbox(1.1, 1.1, 0.24, M.darkSteel, BEVEL_PRESET.steel), boomFootX, boomFootY - 0.15, sz)));
  }
  const footPin = cyl(0.11, 0.11, 2.95, M.steel);
  footPin.rotation.x = PI / 2;
  turretStatic.add(nm('boomFootPin', at(footPin, boomFootX, boomFootY, 0)));

  // Kabin operator berkaca tinggi panoramik
  const cabinG = buildOperatorCabin(spec, mats, boomFootY);
  turretStatic.add(cabinG);

  mergeStaticByMaterial(turretStatic, 'craneTurret', { recursive: true });
  turret.add(turretStatic);

  // Boom luffing
  const boom = buildBoom(spec, mats);
  turret.add(boom.boomPivot);

  // 2 Tali luffing dinamis dari puncak menara ke ujung boom
  const luffRopes = [];
  for (const sz of [-0.72, +0.72]) {
    const lr = cyl(0.042, 0.042, 1.0, M.steel, 20);
    lr.name = 'boomLuffRope';
    turret.add(lr);
    luffRopes.push({ mesh: lr, z: sz });
  }

  // 4 Tali hoist dinamis (2 holding + 2 closing) lurus vertikal dari kepala boom ke grab
  const hoistGroup = new THREE.Group();
  hoistGroup.name = 'hoistRopes';
  const hoistRopes = [];
  for (const rz of boom.ropeZs) {
    const hr = cyl(0.032, 0.032, 1.0, M.steel, 20);
    hr.name = 'hoistWireRope';
    hoistGroup.add(hr);
    hoistRopes.push({ mesh: hr, z: rz });
  }
  turret.add(hoistGroup);

  // Clamshell grab 2-rahang
  const grab = buildClamshellGrab(spec, mats);
  turret.add(grab.grabGroup);

  // State kinematika internal agar luff & hoist selalu sinkron 100%
  let curLuffDeg = 45;
  let curHoistDrop = 12;

  const syncRig = () => {
    const rad = curLuffDeg * DEG;
    boom.boomPivot.rotation.z = rad;
    const tipX = boomFootX + spec.boomLength * Math.cos(rad);
    const tipY = boomFootY + spec.boomLength * Math.sin(rad);

    // Update 2 tali luffing dari apex ke kepala boom
    for (const lr of luffRopes) {
      _pA.set(apexX, apexY + 0.15, lr.z);
      _pB.set(tipX, tipY + 0.25, lr.z);
      orientCyl(lr.mesh, _pA, _pB);
    }

    // Update posisi grab & 4 tali hoist vertikal
    grab.grabGroup.position.set(tipX, tipY - curHoistDrop, 0);
    for (const hr of hoistRopes) {
      hr.mesh.position.set(tipX, tipY - curHoistDrop * 0.5, hr.z);
      hr.mesh.scale.set(1, curHoistDrop, 1);
    }
  };

  return {
    group,
    turret,
    boomPivot: boom.boomPivot,
    grabMouthAnchor: grab.grabMouthAnchor,
    jawPivots: grab.jawPivots,
    applySlew: (deg) => {
      // +90° → menghadap +Z (kapal induk K), -90° → menghadap -Z (hopper/tongkang N)
      turret.rotation.y = -deg * DEG;
    },
    applyLuff: (deg) => {
      curLuffDeg = deg;
      syncRig();
    },
    applyHoist: (drop) => {
      curHoistDrop = drop;
      syncRig();
    },
    applyGrabOpen: (deg) => {
      grab.applyGrabOpen(deg);
    },
  };
}
