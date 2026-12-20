// Submodul Superstruktur berputar, Menara meruncing 4 sisi, Kabin atas & bawah, Tangga bersangkar,
// Boom kisi baja (lattice boom), 2 Silinder Hidrolik Luffing, Puli beralur & Kabel Hoist 2/4-tali (REF-013 📐/👤).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  lathe,
  ibeam,
  pipeBetween,
  gussetPlate,
  applyBoxUV,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  decal,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { addPipeHandrail, createChevronTexture, createPlacardTexture } from './undercarriage.js';

const PI = Math.PI;
const _up = new THREE.Vector3(0, 1, 0);
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();

// Geometri kolom menara piramida terpancung 4 sisi (winding 100% keluar + UV proyeksi kotak untuk paintedPlate).
function buildTaperedTowerMesh(xCenter, yBot, yTop, halfBot, halfTop, mat) {
  const b0 = [xCenter - halfBot, yBot, -halfBot];
  const b1 = [xCenter + halfBot, yBot, -halfBot];
  const b2 = [xCenter + halfBot, yBot, +halfBot];
  const b3 = [xCenter - halfBot, yBot, +halfBot];
  const t0 = [xCenter - halfTop, yTop, -halfTop];
  const t1 = [xCenter + halfTop, yTop, -halfTop];
  const t2 = [xCenter + halfTop, yTop, +halfTop];
  const t3 = [xCenter - halfTop, yTop, +halfTop];

  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad(b0, b1, b2, b3);
  quad(t0, t3, t2, t1);
  quad(b1, t1, t2, b2);
  quad(b0, b3, t3, t0);
  quad(b3, b2, t2, t3);
  quad(b0, t0, t1, b1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  applyBoxUV(geo, mat.userData?.uvScale ?? 2.6);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Roda puli kabel beralur V (lathe, sumbu Z) + 4 palang jari-jari agar putaran puli terlihat nyata!
function buildGroovedSheave(r, width, matWheel, matHub, name) {
  const g = pivot(name, 0, 0, 0);
  const hw = width * 0.5;
  const prof = [
    [r * 0.24, -hw],
    [r, -hw],
    [r, -hw * 0.62],
    [r * 0.78, 0],
    [r, +hw * 0.62],
    [r, +hw],
    [r * 0.24, +hw],
  ];
  const st = new THREE.Group();
  const wheel = lathe(prof, matWheel, 16);
  wheel.rotation.x = PI / 2;
  st.add(nm(`${name}Rim`, wheel));
  const hub = cyl(r * 0.30, r * 0.30, width * 1.28, matHub, 10);
  hub.rotation.x = PI / 2;
  st.add(nm(`${name}Hub`, hub));
  // 2 palang silang di sisi puli sebagai penanda rotasi visual
  st.add(nm(`${name}Spoke`, rbox(r * 1.44, r * 0.14, width * 0.72, matHub, { bevel: 0.005, seg: 1 })));
  st.add(nm(`${name}Spoke`, rbox(r * 0.14, r * 1.44, width * 0.72, matHub, { bevel: 0.005, seg: 1 })));
  mergeStaticByMaterial(st, name);
  g.add(st);
  return g;
}

// Hitung titik singgung atas luar eksak antara 2 puli di bidang XY agar kabel menempel tepat di alur puli!
function outerUpperTangent(ax, ay, ra, bx, by, rb) {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist <= Math.abs(ra - rb) + 0.02) {
    return { ax, ay: ay + ra, bx, by: by + rb };
  }
  const baseAng = Math.atan2(dy, dx);
  const sinAlpha = THREE.MathUtils.clamp((ra - rb) / dist, -0.98, 0.98);
  const nAng = baseAng + PI / 2 - Math.asin(sinAlpha);
  const nx = Math.cos(nAng);
  const ny = Math.sin(nAng);
  return {
    ax: ax + nx * ra,
    ay: ay + ny * ra,
    bx: bx + nx * rb,
    by: by + ny * rb,
  };
}

// Jendela berkusen berlapis (R-ART-01): kusen luar menonjol + kaca agak masuk reflektif.
function addRecessedWindow(frameParent, glassParent, { x, y, z, w, h, facing, matFrame, matGlass, name }) {
  const frameT = 0.07;
  const frameD = 0.09;
  const isX = facing === '+x' || facing === '-x';
  const sgn = facing === '+x' || facing === '+z' ? 1 : -1;

  // 4 batang kusen tepi
  if (isX) {
    frameParent.add(nm(`${name}Frame`, at(rbox(frameD, frameT, w, matFrame, BEVEL_PRESET.plate), x, y + h * 0.5, z)));
    frameParent.add(nm(`${name}Frame`, at(rbox(frameD, frameT, w, matFrame, BEVEL_PRESET.plate), x, y - h * 0.5, z)));
    frameParent.add(nm(`${name}Frame`, at(rbox(frameD, h, frameT, matFrame, BEVEL_PRESET.plate), x, y, z + w * 0.5)));
    frameParent.add(nm(`${name}Frame`, at(rbox(frameD, h, frameT, matFrame, BEVEL_PRESET.plate), x, y, z - w * 0.5)));
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.03, h - frameT * 0.8, w - frameT * 0.8), matGlass);
    glassParent.add(nm(`${name}Glass`, at(glass, x - sgn * 0.02, y, z)));
  } else {
    frameParent.add(nm(`${name}Frame`, at(rbox(w, frameT, frameD, matFrame, BEVEL_PRESET.plate), x, y + h * 0.5, z)));
    frameParent.add(nm(`${name}Frame`, at(rbox(w, frameT, frameD, matFrame, BEVEL_PRESET.plate), x, y - h * 0.5, z)));
    frameParent.add(nm(`${name}Frame`, at(rbox(frameT, h, frameD, matFrame, BEVEL_PRESET.plate), x + w * 0.5, y, z)));
    frameParent.add(nm(`${name}Frame`, at(rbox(frameT, h, frameD, matFrame, BEVEL_PRESET.plate), x - w * 0.5, y, z)));
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w - frameT * 0.8, h - frameT * 0.8, 0.03), matGlass);
    glassParent.add(nm(`${name}Glass`, at(glass, x, y, z - sgn * 0.02)));
  }
}

export function buildSuperstructureAndBoom(spec, mats, hoistRig) {
  const {
    slewY,
    tailR,
    towerTopY,
    upperCabY,
    boomFootX,
    boomFootY,
    boomLength,
    luffMinDeg,
    luffMaxDeg,
    swlTonnes,
    modelLabel,
  } = spec;

  // Semua koordinat lokal di dalam superGroup:
  // +X = arah depan boom, +Z = sisi kanan (kabin atas & bawah), y = 0 pada slewY!
  const superGroup = pivot('superstructure', 0, slewY, 0);
  const superStatic = new THREE.Group();
  superStatic.name = 'superstructureStatic';
  const glassGroup = new THREE.Group();
  glassGroup.name = 'cabinGlazing';

  // --- 1. Cincin Putar, Rumah Mesin, Counterweight & Kabin Bawah ---
  superStatic.add(nm('slewingRingUpper', at(cyl(2.32, 2.32, 0.32, M.darkSteel, 24), 0, 0.16, 0)));

  const houseMinX = -(tailR - 0.55);
  const houseMaxX = 3.20;
  const houseL = houseMaxX - houseMinX;
  const houseMidX = (houseMinX + houseMaxX) * 0.5;
  const houseH = 3.90;
  const houseW = 5.20;

  // Bodi utama rumah mesin (putih industri) + lis bawah sewarna crane
  superStatic.add(
    nm('machineryHouse', at(rbox(houseL, houseH, houseW, mats.house, BEVEL_PRESET.structural), houseMidX, 0.30 + houseH * 0.5, 0))
  );
  superStatic.add(
    nm('machineryHouseSkirt', at(rbox(houseL + 0.08, 0.90, houseW + 0.08, mats.body, BEVEL_PRESET.steel), houseMidX, 0.76, 0))
  );

  // Radiator atap (di atas ruang mesin belakang) + cerobong knalpot + kisi ventilasi pendingin kedua sisi
  const radMidX = houseMinX + 1.35;
  superStatic.add(nm('roofRadiator', at(rbox(1.90, 0.58, 3.20, M.darkSteel, BEVEL_PRESET.steel), radMidX, 4.49, 0)));
  superStatic.add(nm('exhaustStack', at(cyl(0.18, 0.21, 1.35, M.steel, 12), radMidX - 0.35, 5.28, -1.15)));
  superStatic.add(nm('exhaustCap', at(cyl(0.24, 0.24, 0.06, M.darkSteel, 12), radMidX - 0.35, 5.98, -1.15)));

  for (const sz of [-1, +1]) {
    const zFace = sz * (houseW * 0.5 + 0.02);
    // Rongga kisi gelap + bilah louver horizontal
    superStatic.add(nm('engineLouverBox', at(rbox(2.50, 1.65, 0.08, M.castIron, BEVEL_PRESET.plate), houseMinX + 2.2, 2.55, zFace)));
    for (let ly = 1.85; ly <= 3.25; ly += 0.20) {
      superStatic.add(nm('engineLouverSlat', at(rbox(2.40, 0.055, 0.11, M.darkSteel, { bevel: 0.004, seg: 1 }), houseMinX + 2.2, ly, zFace + sz * 0.02)));
    }
  }

  // Pintu akses rumah mesin di sisi kiri (-Z) — pisahkan muka luar kusen & daun pintu (anti z-fighting R-SURF-02)
  superStatic.add(nm('machineryDoorFrame', at(rbox(1.02, 2.12, 0.08, M.darkSteel, BEVEL_PRESET.plate), 0.95, 2.24, -houseW * 0.5 - 0.015)));
  superStatic.add(nm('machineryDoorLeaf', at(rbox(0.86, 1.96, 0.05, mats.house, BEVEL_PRESET.plate), 0.95, 2.24, -houseW * 0.5 - 0.055)));
  superStatic.add(nm('machineryDoorHandle', at(rbox(0.05, 0.22, 0.08, M.steel, { bevel: 0.004, seg: 1 }), 1.28, 2.18, -houseW * 0.5 - 0.10)));

  // Drum winch hoist utama di belakang tangga menara & di depan radiator (100% bebas tembus menara & tangga!)
  const winchX = Math.max(radMidX + 1.65, -4.75); // LHM 550: -4.65 m, LHM 420: -4.40 m (bersih di belakang sangkar tangga -3.81 m!)
  const winchY = 4.92;
  const winchR = 0.62;
  const winchDrum = cyl(winchR, winchR, 2.24, M.darkSteel, 18);
  winchDrum.rotation.x = PI / 2;
  superStatic.add(nm('hoistWinchDrum', at(winchDrum, winchX, winchY, 0)));
  for (const sz of [-1.22, +1.22]) {
    superStatic.add(nm('hoistWinchStand', at(rbox(1.24, 1.18, 0.18, M.darkSteel, BEVEL_PRESET.steel), winchX, 4.78, sz)));
  }

  // Counterweight belakang (radius tailR) + 2 lug angkat + strip chevron bahaya
  const cwLen = 1.65;
  const cwMidX = -tailR + cwLen * 0.5;
  superStatic.add(nm('counterweight', at(rbox(cwLen, 3.35, houseW - 0.10, M.castIron, BEVEL_PRESET.structural), cwMidX, 2.02, 0)));
  for (const sz of [-1.75, +1.75]) {
    superStatic.add(nm('counterweightLug', at(rbox(0.55, 0.42, 0.22, mats.body, BEVEL_PRESET.steel), -tailR + 0.52, 3.85, sz)));
  }
  const cwChev = decal(houseW - 0.30, 0.44, createChevronTexture(), { transparent: false });
  cwChev.position.set(-tailR - 0.015, 0.88, 0);
  cwChev.rotation.y = -PI / 2;
  superGroup.add(nm('counterweightChevron', cwChev));

  // Pagar pengaman atap rumah mesin (y = 4.20 m)
  addPipeHandrail(
    superStatic,
    [
      [houseMinX + 0.18, 4.20, -houseW * 0.5 + 0.16],
      [houseMaxX - 0.18, 4.20, -houseW * 0.5 + 0.16],
      [houseMaxX - 0.18, 4.20, +houseW * 0.5 - 0.16],
      [houseMinX + 0.18, 4.20, +houseW * 0.5 - 0.16],
      [houseMinX + 0.18, 4.20, -houseW * 0.5 + 0.16],
    ],
    M.safetyYel,
    { height: 1.08, postStep: 1.8, name: 'houseRoofRail' }
  );

  // Kabin pengemudi bawah (sisi kanan depan +Z) dengan kaca berlapis R-ART-01
  const lCabX0 = 1.35;
  const lCabX1 = 3.55;
  const lCabZ0 = 1.55;
  const lCabZ1 = 3.22;
  superStatic.add(
    nm('lowerCabin', at(rbox(lCabX1 - lCabX0, 2.38, lCabZ1 - lCabZ0, mats.house, BEVEL_PRESET.steel), (lCabX0 + lCabX1) * 0.5, 1.80, (lCabZ0 + lCabZ1) * 0.5))
  );
  // Konsol penopang bawah kabin bawah agar tidak melayang di luar lebar rumah mesin
  superStatic.add(
    nm('lowerCabinBracket', at(rbox(1.90, 0.22, 0.85, M.darkSteel, BEVEL_PRESET.steel), (lCabX0 + lCabX1) * 0.5, 0.54, 2.82))
  );
  addRecessedWindow(superStatic, glassGroup, {
    x: lCabX1 + 0.01,
    y: 1.96,
    z: (lCabZ0 + lCabZ1) * 0.5,
    w: 1.32,
    h: 1.46,
    facing: '+x',
    matFrame: M.darkSteel,
    matGlass: mats.glass,
    name: 'lowerCabinFrontWin',
  });
  addRecessedWindow(superStatic, glassGroup, {
    x: (lCabX0 + lCabX1) * 0.5 + 0.12,
    y: 1.96,
    z: lCabZ1 + 0.01,
    w: 1.52,
    h: 1.42,
    facing: '+z',
    matFrame: M.darkSteel,
    matGlass: mats.glass,
    name: 'lowerCabinSideWin',
  });

  // --- 2. Menara Utama 4 Sisi Meruncing (`craneTower`) ---
  const towerX = -1.0;
  const towerTopLocalY = towerTopY - slewY; // LHM 550: 32.3 m, LHM 420: 29.2 m
  const towerShaftTopY = towerTopLocalY - 1.35;
  const halfBot = 2.08;
  const halfTop = 1.24;
  const towerHalfW = (y) => THREE.MathUtils.lerp(halfBot, halfTop, THREE.MathUtils.clamp((y - 0.30) / (towerShaftTopY - 0.30), 0, 1));

  superStatic.add(nm('craneTower', buildTaperedTowerMesh(towerX, 0.30, towerShaftTopY, halfBot, halfTop, mats.body)));

  // Crosshead puncak menara + puli deflektor belakang (bebas menara/tangga!) + puli utama depan (selaras ropeZs!)
  const activeRopeZs = hoistRig.ropeZs; // satu sumber kebenaran posisi Z tali & puli (R-SCALE-01)!
  const rearApexZs = [-0.90, +0.90];    // 2 jalur kabel utama dari winch di luar lebar tangga (±0.66 m)!
  const rearApexSheaveX = towerX - halfTop - 0.56; // -2.80 m (bersih di belakang menara & tangga!)
  const apexSheaveX = towerX + 0.85;
  const apexSheaveY = towerShaftTopY + 1.48;
  const apexSheaveR = 0.62;
  const rearApexR = 0.44;
  const headMinX = rearApexSheaveX - 0.35;
  const headMaxX = apexSheaveX + 0.55;
  superStatic.add(
    nm(
      'towerApexHead',
      at(rbox(headMaxX - headMinX, 1.32, 2.56, M.darkSteel, BEVEL_PRESET.structural), (headMinX + headMaxX) * 0.5, towerShaftTopY + 0.64, 0)
    )
  );
  // Pipi puli depan & belakang
  const cheekZs = activeRopeZs.length === 4 ? [-1.12, -0.64, 0, +0.64, +1.12] : [-0.96, -0.48, +0.48, +0.96];
  for (const sz of cheekZs) {
    superStatic.add(
      nm('towerSheaveCheek', at(rbox(1.45, 1.18, 0.10, M.darkSteel, BEVEL_PRESET.plate), apexSheaveX - 0.08, apexSheaveY - 0.12, sz))
    );
  }
  for (const sz of [-1.12, -0.68, +0.68, +1.12]) {
    superStatic.add(
      nm('towerRearSheaveCheek', at(rbox(0.95, 0.96, 0.10, M.darkSteel, BEVEL_PRESET.plate), rearApexSheaveX + 0.06, apexSheaveY - 0.10, sz))
    );
  }
  superStatic.add(nm('towerBeaconPost', at(cyl(0.05, 0.07, 0.45, M.steel, 8), towerX - 0.55, towerShaftTopY + 1.52, 0)));
  superGroup.add(nm('towerBeacon', at(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mats.redBeacon), towerX - 0.55, towerShaftTopY + 1.82, 0)));

  // Braket pangkal boom ber-gusset & pin engsel besar pada sisi depan menara (+X)
  const boomFootLocalY = boomFootY - slewY;
  const towerFrontAtFoot = towerX + towerHalfW(boomFootLocalY);
  const footBracketLen = boomFootX - towerFrontAtFoot + 0.42;
  superStatic.add(
    nm(
      'boomFootBracket',
      at(rbox(footBracketLen, 1.76, 2.54, M.darkSteel, BEVEL_PRESET.structural), (towerFrontAtFoot + boomFootX) * 0.5 + 0.05, boomFootLocalY, 0)
    )
  );
  for (const sz of [-1.05, +1.05]) {
    const gPl = gussetPlate(1.35, 1.65, 0.14, M.darkSteel, { bevel: 0.008 });
    gPl.position.set(towerFrontAtFoot - 0.06, boomFootLocalY - 0.88, sz);
    gPl.rotation.x = PI;
    superStatic.add(nm('boomFootGusset', gPl));
  }
  const footPin = cyl(0.24, 0.24, 2.94, M.steel, 14);
  footPin.rotation.x = PI / 2;
  superStatic.add(nm('boomFootPin', at(footPin, boomFootX, boomFootLocalY, 0)));

  // Braket bawah 2 silinder hidrolik luffing di sisi depan menara
  const cylTowerX = 3.85;
  const cylTowerLocalY = 4.65;
  const cylZ = 1.24;
  const towerFrontAtCyl = towerX + towerHalfW(cylTowerLocalY);
  const cylBrkLen = cylTowerX - towerFrontAtCyl + 0.48;
  superStatic.add(
    nm('luffCylLowerBracket', at(rbox(cylBrkLen, 1.24, 3.05, M.darkSteel, BEVEL_PRESET.structural), (towerFrontAtCyl + cylTowerX) * 0.5 + 0.10, cylTowerLocalY, 0))
  );
  // Konsol penopang bawah braket silinder ke atap rumah mesin (y = 4.20 m)
  for (const sz of [-1.20, +1.20]) {
    superStatic.add(
      nm('luffCylBracketSupport', at(rbox(1.10, 0.60, 0.36, M.darkSteel, BEVEL_PRESET.steel), cylTowerX - 0.42, 4.18, sz))
    );
  }
  const cylLowerPin = cyl(0.16, 0.16, 3.24, M.steel, 12);
  cylLowerPin.rotation.x = PI / 2;
  superStatic.add(nm('luffCylLowerPin', at(cylLowerPin, cylTowerX, cylTowerLocalY, 0)));

  // --- 3. Kabin Operator Atas Panoramik (`upperCabin`) ---
  const uCabFloorY = upperCabY - slewY - 1.30; // mata operator ~1.30 m di atas lantai kabin
  const hwAtCab = towerHalfW(uCabFloorY);
  const cabZ0 = hwAtCab + 0.04;
  const cabZ1 = cabZ0 + 2.38;
  const cabZMid = (cabZ0 + cabZ1) * 0.5;
  const cabX0 = towerX - 0.25;
  const cabX1 = towerX + 2.85;
  const cabXMid = (cabX0 + cabX1) * 0.5;
  const cabL = cabX1 - cabX0;
  const cabW = cabZ1 - cabZ0;
  const cabH = 2.75;

  // 2 balok kantilever I-beam + diagonal penopang kabin atas ke dinding menara (R-MATE-01)
  for (const bx of [cabX0 + 0.48, cabX1 - 0.56]) {
    superStatic.add(
      nm('upperCabinBeam', at(ibeam(0.24, 0.34, cabW + 0.42, M.darkSteel, { axis: 'z' }), bx, uCabFloorY - 0.18, cabZMid - 0.20))
    );
    superStatic.add(
      pipeBetween(
        new THREE.Vector3(bx, uCabFloorY - 1.95, hwAtCab - 0.05),
        new THREE.Vector3(bx, uCabFloorY - 0.24, cabZ1 - 0.26),
        0.095,
        M.darkSteel,
        'upperCabinBrace',
        8
      )
    );
  }
  // Bodi kabin atas putih + atap pelindung + visor depan
  superStatic.add(
    nm('upperCabin', at(rbox(cabL, cabH, cabW, mats.house, BEVEL_PRESET.steel), cabXMid, uCabFloorY + cabH * 0.5, cabZMid))
  );
  superStatic.add(
    nm('upperCabinVisor', at(rbox(0.65, 0.10, cabW + 0.14, mats.body, BEVEL_PRESET.plate), cabX1 + 0.24, uCabFloorY + cabH - 0.08, cabZMid))
  );
  // Jendela depan, samping luar, & JENDELA LANTAI PANDANG BAWAH (R-ART-01 + 📐 LHM)
  addRecessedWindow(superStatic, glassGroup, {
    x: cabX1 + 0.01,
    y: uCabFloorY + cabH * 0.50,
    z: cabZMid,
    w: cabW - 0.32,
    h: cabH - 0.58,
    facing: '+x',
    matFrame: M.darkSteel,
    matGlass: mats.glass,
    name: 'upperCabinFrontWin',
  });
  addRecessedWindow(superStatic, glassGroup, {
    x: cabXMid + 0.18,
    y: uCabFloorY + cabH * 0.52,
    z: cabZ1 + 0.01,
    w: cabL - 0.72,
    h: cabH - 0.64,
    facing: '+z',
    matFrame: M.darkSteel,
    matGlass: mats.glass,
    name: 'upperCabinSideWin',
  });
  // Kaca pandang bawah di lantai ujung depan kabin atas
  superStatic.add(nm('upperCabinFloorWinFrame', at(rbox(1.18, 0.08, cabW - 0.44, M.darkSteel, BEVEL_PRESET.plate), cabX1 - 0.72, uCabFloorY - 0.01, cabZMid)));
  glassGroup.add(nm('upperCabinFloorWinGlass', at(new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.03, cabW - 0.62), mats.glass), cabX1 - 0.72, uCabFloorY - 0.03, cabZMid)));
  // Wiper kaca depan + unit AC samping + pintu belakang kabin atas
  superStatic.add(
    pipeBetween(
      new THREE.Vector3(cabX1 + 0.05, uCabFloorY + cabH - 0.34, cabZMid - 0.25),
      new THREE.Vector3(cabX1 + 0.05, uCabFloorY + 0.85, cabZMid + 0.22),
      0.018,
      M.darkSteel,
      'upperCabinWiper',
      6
    )
  );
  superStatic.add(nm('upperCabinAC', at(rbox(0.56, 0.54, 0.72, M.steel, BEVEL_PRESET.plate), cabX0 + 0.55, uCabFloorY + cabH + 0.26, cabZMid)));
  superStatic.add(nm('upperCabinDoor', at(rbox(0.08, 1.98, 0.86, M.darkSteel, BEVEL_PRESET.plate), cabX0 - 0.02, uCabFloorY + 1.06, cabZMid)));
  // 2 lampu sorot bertudung di bawah kabin atas
  for (const lz of [cabZ0 + 0.42, cabZ1 - 0.42]) {
    superStatic.add(nm('upperCabinLightBox', at(rbox(0.28, 0.22, 0.34, M.darkSteel, BEVEL_PRESET.plate), cabX1 - 0.12, uCabFloorY - 0.16, lz)));
    superGroup.add(nm('upperCabinLightLens', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 0.26), mats.floodlight), cabX1 + 0.03, uCabFloorY - 0.16, lz)));
  }

  // --- 4. Tangga Menara Belakang Bersangkar & 5 Bordes Istirahat (`towerLadder`, R-MATE-02) ---
  const ladOff = 0.28;
  const ladX = (y) => towerX - towerHalfW(y) - ladOff;
  const ladBotY = 4.20;
  const ladTopY = towerShaftTopY;
  const xBot = ladX(ladBotY);
  const xTop = ladX(ladTopY);

  for (const sz of [-0.22, +0.22]) {
    superStatic.add(pipeBetween(new THREE.Vector3(xBot, ladBotY, sz), new THREE.Vector3(xTop, ladTopY, sz), 0.025, M.steel, 'towerLadderRail', 6));
  }
  for (let y = ladBotY + 0.32; y <= ladTopY - 0.1; y += 0.34) {
    const lx = ladX(y);
    superStatic.add(pipeBetween(new THREE.Vector3(lx, y, -0.22), new THREE.Vector3(lx, y, +0.22), 0.017, M.steel, 'towerLadderRung', 5));
    // Standoff bracket mengikat rel tangga langsung ke dinding belakang menara tiap ~2.4 m
    if (Math.abs((y - (ladBotY + 0.32)) % 2.38) < 0.35) {
      for (const sz of [-0.22, +0.22]) {
        superStatic.add(
          pipeBetween(
            new THREE.Vector3(lx, y, sz),
            new THREE.Vector3(towerX - towerHalfW(y) + 0.06, y, sz),
            0.022,
            M.darkSteel,
            'towerLadderBracket',
            5
          )
        );
      }
    }
    // Cincin sangkar pengaman U setiap 1.36 m mulai di atas y = 6.6 m
    if (y > 6.6 && Math.abs((y - 6.6) % 1.36) < 0.35) {
      superStatic.add(pipeBetween(new THREE.Vector3(lx, y, -0.22), new THREE.Vector3(lx - 0.56, y, -0.34), 0.015, M.steel, 'towerLadderCage', 5));
      superStatic.add(pipeBetween(new THREE.Vector3(lx - 0.56, y, -0.34), new THREE.Vector3(lx - 0.56, y, +0.34), 0.015, M.steel, 'towerLadderCage', 5));
      superStatic.add(pipeBetween(new THREE.Vector3(lx - 0.56, y, +0.34), new THREE.Vector3(lx, y, +0.22), 0.015, M.steel, 'towerLadderCage', 5));
    }
  }
  // 4 bordes istirahat + 1 bordes besar tersambung langsung ke pintu kabin atas (0 celah!)
  const restYs = [
    THREE.MathUtils.lerp(ladBotY, uCabFloorY, 0.34),
    THREE.MathUtils.lerp(ladBotY, uCabFloorY, 0.68),
    THREE.MathUtils.lerp(uCabFloorY, ladTopY, 0.50),
    ladTopY - 0.04,
  ];
  for (const ly of restYs) {
    const wallX = towerX - towerHalfW(ly);
    const lx = ladX(ly);
    const platW = wallX - (lx - 0.68) + 0.06;
    const platMidX = (wallX + 0.04 + (lx - 0.68)) * 0.5;
    superStatic.add(nm('towerRestLanding', at(rbox(platW, 0.07, 1.32, M.grating, { bevel: 0.006, seg: 1 }), platMidX, ly, 0)));
    // 2 konsol penopang miring dari bawah bordes ke dinding menara
    for (const sz of [-0.54, +0.54]) {
      superStatic.add(
        pipeBetween(
          new THREE.Vector3(lx - 0.58, ly - 0.02, sz),
          new THREE.Vector3(wallX + 0.04, ly - 0.68, sz),
          0.032,
          M.darkSteel,
          'towerLandingBrace',
          6
        )
      );
    }
    addPipeHandrail(
      superStatic,
      [
        [lx - 0.64, ly + 0.03, -0.62],
        [lx - 0.64, ly + 0.03, +0.62],
        [wallX + 0.02, ly + 0.03, +0.62],
      ],
      M.safetyYel,
      { height: 1.02, postStep: 0.9, name: 'towerLandingRail' }
    );
  }

  // Bordes akses pintu kabin atas: melingkar rapi dari tangga belakang langsung ke ambang pintu kabin (cabX0, cabZMid)
  const cabWallX = towerX - hwAtCab;
  const cabLadX = ladX(uCabFloorY);
  const rearPlatMinX = cabLadX - 0.68;
  const rearPlatMaxZ = cabZMid + 0.55;
  superStatic.add(
    nm(
      'upperCabinLanding',
      at(
        rbox(cabWallX + 0.06 - rearPlatMinX, 0.08, rearPlatMaxZ + 0.66, M.grating, { bevel: 0.006, seg: 1 }),
        (rearPlatMinX + cabWallX + 0.06) * 0.5,
        uCabFloorY,
        (rearPlatMaxZ - 0.66) * 0.5
      )
    )
  );
  // Jembatan samping dari sudut bordes belakang sampai pintu belakang kabin atas (cabX0)
  const bridgeLenX = cabX0 - rearPlatMinX + 0.08;
  superStatic.add(
    nm(
      'upperCabinBridge',
      at(
        rbox(bridgeLenX, 0.08, 1.12, M.grating, { bevel: 0.006, seg: 1 }),
        rearPlatMinX + bridgeLenX * 0.5,
        uCabFloorY,
        cabZMid
      )
    )
  );
  // Konsol penopang jembatan akses kabin ke dinding menara
  for (const bx of [cabWallX - 0.35, cabX0 - 0.10]) {
    superStatic.add(
      pipeBetween(
        new THREE.Vector3(bx, uCabFloorY - 0.02, cabZMid + 0.45),
        new THREE.Vector3(Math.max(bx, cabWallX), uCabFloorY - 0.85, hwAtCab - 0.05),
        0.04,
        M.darkSteel,
        'upperCabinBridgeBrace',
        6
      )
    );
  }
  addPipeHandrail(
    superStatic,
    [
      [rearPlatMinX + 0.04, uCabFloorY + 0.04, -0.62],
      [rearPlatMinX + 0.04, uCabFloorY + 0.04, cabZMid + 0.52],
      [cabX0 - 0.02, uCabFloorY + 0.04, cabZMid + 0.52],
    ],
    M.safetyYel,
    { height: 1.06, postStep: 1.2, name: 'upperCabinLandingRail' }
  );

  // Tanda model di menara & rumah mesin
  const brandTex = createPlacardTexture(modelLabel, '#1b1e23', '#f0b829');
  for (const sz of [-1, +1]) {
    const hW = towerHalfW(11.5);
    const tSign = decal(2.2, 0.46, brandTex, { transparent: false });
    tSign.position.set(towerX, 11.5, sz * (hW + 0.02));
    tSign.rotation.y = sz > 0 ? 0 : PI;
    superGroup.add(nm('towerModelSign', tSign));
  }

  mergeStaticByMaterial(superStatic, 'superstructureStatic');
  superGroup.add(superStatic);
  superGroup.add(glassGroup);

  // Puli puncak menara (depan selaras activeRopeZs + belakang deflektor di ±0.90 m) berputar aktif!
  const apexSheaves = activeRopeZs.map((sz, i) => {
    const sh = buildGroovedSheave(apexSheaveR, 0.18, M.steel, M.darkSteel, `apexSheave_${i + 1}`);
    sh.position.set(apexSheaveX, apexSheaveY, sz);
    superGroup.add(sh);
    return sh;
  });
  const rearApexSheaves = rearApexZs.map((sz, i) => {
    const sh = buildGroovedSheave(rearApexR, 0.18, M.steel, M.darkSteel, `rearApexSheave_${i + 1}`);
    sh.position.set(rearApexSheaveX, apexSheaveY, sz);
    superGroup.add(sh);
    return sh;
  });

  // --- 5. Boom Kisi Baja (`latticeBoom`) ---
  const boomGroup = pivot('latticeBoom', boomFootX, boomFootLocalY, 0);
  superGroup.add(boomGroup);

  const boomStatic = new THREE.Group();
  boomStatic.name = 'latticeBoomStatic';
  const L = boomLength;
  const bay = 2.7;
  const midEnd = L * 0.72;

  const profileAt = (s) => {
    if (s <= 6.0) {
      const t = s / 6.0;
      return { h: THREE.MathUtils.lerp(2.0, 2.45, t), w: THREE.MathUtils.lerp(2.55, 2.80, t) };
    }
    if (s <= midEnd) return { h: 2.45, w: 2.80 };
    const t = (s - midEnd) / (L - midEnd);
    return { h: THREE.MathUtils.lerp(2.45, 1.42, t), w: THREE.MathUtils.lerp(2.80, 1.85, t) };
  };

  // Pangkal boom ber-kupingan engsel bulat memeluk pin boomFootPin (R-FORM-01)
  for (const sz of [-1.22, +1.22]) {
    const lug = cyl(0.46, 0.46, 0.24, M.darkSteel, 14);
    lug.rotation.x = PI / 2;
    boomStatic.add(nm('boomRootEye', at(lug, 0, 0, sz)));
  }

  for (let s0 = 0; s0 < L - 0.01; s0 += bay) {
    const s1 = Math.min(L, s0 + bay);
    const p0 = profileAt(s0);
    const p1 = profileAt(s1);
    const y0B = -p0.h * 0.42;
    const y0T = +p0.h * 0.58;
    const y1B = -p1.h * 0.42;
    const y1T = +p1.h * 0.58;

    for (const sz of [-1, +1]) {
      const z0 = sz * p0.w * 0.5;
      const z1 = sz * p1.w * 0.5;
      // 4 pipa chord utama
      boomStatic.add(pipeBetween(new THREE.Vector3(s0, y0B, z0), new THREE.Vector3(s1, y1B, z1), 0.115, mats.body, 'boomChord', 7));
      boomStatic.add(pipeBetween(new THREE.Vector3(s0, y0T, z0), new THREE.Vector3(s1, y1T, z1), 0.115, mats.body, 'boomChord', 7));
      // Warren bracing sisi samping (tiang + diagonal)
      boomStatic.add(pipeBetween(new THREE.Vector3(s0, y0B, z0), new THREE.Vector3(s0, y0T, z0), 0.052, mats.body, 'boomBracing', 6));
      boomStatic.add(pipeBetween(new THREE.Vector3(s0, y0B, z0), new THREE.Vector3(s1, y1T, z1), 0.052, mats.body, 'boomBracing', 6));
    }
    // Palang melintang atas-bawah & pengaku diagonal atas
    boomStatic.add(pipeBetween(new THREE.Vector3(s0, y0T, -p0.w * 0.5), new THREE.Vector3(s0, y0T, +p0.w * 0.5), 0.056, mats.body, 'boomCrossTie', 6));
    boomStatic.add(pipeBetween(new THREE.Vector3(s0, y0B, -p0.w * 0.5), new THREE.Vector3(s0, y0B, +p0.w * 0.5), 0.056, mats.body, 'boomCrossTie', 6));
    boomStatic.add(pipeBetween(new THREE.Vector3(s0, y0T, -p0.w * 0.5), new THREE.Vector3(s1, y1T, +p1.w * 0.5), 0.044, mats.body, 'boomTopBrace', 5));
  }

  // Lantai catwalk kisi perawatan di sepanjang chord bawah boom
  boomStatic.add(nm('boomCatwalk', at(rbox(L - 3.2, 0.06, 0.64, M.grating, { bevel: 0.005, seg: 1 }), L * 0.5, -1.00, 0)));

  // Braket atas 2 silinder hidrolik luffing di bawah boom
  const cylBoomS = 13.5;
  const cylBoomN = -1.08;
  boomStatic.add(nm('luffCylUpperBracket', at(rbox(1.55, 0.62, 2.94, M.darkSteel, BEVEL_PRESET.steel), cylBoomS, cylBoomN + 0.14, 0)));
  const cylUpperPin = cyl(0.16, 0.16, 3.16, M.steel, 12);
  cylUpperPin.rotation.x = PI / 2;
  boomStatic.add(nm('luffCylUpperPin', at(cylUpperPin, cylBoomS, cylBoomN, 0)));

  // Kepala puli ujung boom (open cheek plates selaras 100% dengan activeRopeZs!) + lampu suar merah ujung boom
  const tipSheaveR = 0.60;
  boomStatic.add(nm('boomTipHead', at(rbox(1.30, 1.42, 2.32, M.darkSteel, BEVEL_PRESET.structural), L - 0.85, 0, 0)));
  for (const sz of cheekZs) {
    boomStatic.add(nm('boomTipCheek', at(rbox(1.22, 1.24, 0.10, M.darkSteel, BEVEL_PRESET.plate), L + 0.14, 0, sz)));
  }
  boomStatic.add(nm('boomTipBeaconBase', at(cyl(0.05, 0.07, 0.34, M.steel, 8), L - 0.72, 0.86, 0)));
  boomGroup.add(nm('boomTipBeacon', at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.redBeacon), L - 0.72, 1.08, 0)));

  // Lampu sorot kerja tengah & ujung boom (ber-tudung)
  for (const [fx, fy, fz] of [
    [L * 0.50, -1.24, -1.15],
    [L * 0.50, -1.24, +1.15],
    [L - 1.2, -0.86, -0.78],
    [L - 1.2, -0.86, +0.78],
  ]) {
    boomStatic.add(nm('boomFloodlightBox', at(rbox(0.42, 0.22, 0.32, M.darkSteel, BEVEL_PRESET.plate), fx, fy, fz)));
    boomGroup.add(nm('boomFloodlightLens', at(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.24), mats.floodlight), fx, fy - 0.12, fz)));
  }

  // Papan kapasitas SWL di kedua sisi pangkal boom
  const swlTex = createPlacardTexture(`SWL ${swlTonnes} t — MAX ${L.toFixed(0)} m`);
  for (const sz of [-1, +1]) {
    const swl = decal(4.6, 0.68, swlTex, { transparent: false });
    swl.position.set(7.2, 0.22, sz * 1.44);
    swl.rotation.y = sz > 0 ? 0 : PI;
    boomGroup.add(nm('boomSwlPlacard', swl));
  }

  mergeStaticByMaterial(boomStatic, 'latticeBoom');
  boomGroup.add(boomStatic);

  // Puli ujung boom beralur berputar aktif (selaras 100% dengan activeRopeZs!)
  const tipSheaves = activeRopeZs.map((sz, i) => {
    const sh = buildGroovedSheave(tipSheaveR, 0.18, M.steel, M.darkSteel, `tipSheave_${i + 1}`);
    sh.position.set(L, 0, sz);
    boomGroup.add(sh);
    return sh;
  });

  // --- 6. Twin Hydraulic Luffing Cylinders (panjang dihitung eksak dari min/max stroke!) ---
  const calcCylDist = (deg) => {
    const a = THREE.MathUtils.degToRad(deg);
    const bx = boomFootX + cylBoomS * Math.cos(a) - cylBoomN * Math.sin(a);
    const by = boomFootLocalY + cylBoomS * Math.sin(a) + cylBoomN * Math.cos(a);
    return Math.hypot(bx - cylTowerX, by - cylTowerLocalY);
  };
  const minCylD = calcCylDist(luffMinDeg);
  const maxCylD = calcCylDist(luffMaxDeg);
  // Panjang tabung & batang piston dipilih agar selalu bersarang aman (0 lepas di maks, 0 tembus belakang di min)
  const barrelLen = minCylD * 0.86;
  const rodLen = Math.max(maxCylD - barrelLen + 2.4, minCylD * 0.78);

  const luffCylinders = [];
  for (const sz of [-cylZ, +cylZ]) {
    const barrelG = pivot(sz > 0 ? 'luffCylinderPosZ' : 'luffCylinderNegZ', cylTowerX, cylTowerLocalY, sz);
    const bSt = new THREE.Group();
    // Tabung silinder memanjang sepanjang +Y lokal (orientasi mudah via setFromUnitVectors)
    bSt.add(nm('luffCylBarrel', at(cyl(0.24, 0.24, barrelLen, M.darkSteel, 14), 0, barrelLen * 0.5, 0)));
    bSt.add(nm('luffCylGland', at(cyl(0.29, 0.29, 0.34, M.steel, 14), 0, barrelLen - 0.14, 0)));
    bSt.add(nm('luffCylBaseCap', at(cyl(0.28, 0.28, 0.26, M.darkSteel, 14), 0, 0.12, 0)));
    mergeStaticByMaterial(bSt, barrelG.name);
    barrelG.add(bSt);
    superGroup.add(barrelG);

    const rodG = pivot(sz > 0 ? 'luffPistonPosZ' : 'luffPistonNegZ', 0, 0, 0);
    const rodMesh = nm('luffCylRod', at(cyl(0.145, 0.145, rodLen, mats.chrome, 12), 0, -rodLen * 0.5, 0));
    const eyeMesh = nm('luffCylRodEye', at(rbox(0.42, 0.42, 0.30, M.darkSteel, BEVEL_PRESET.plate), 0, 0, 0));
    rodG.add(rodMesh, eyeMesh);
    superGroup.add(rodG);

    luffCylinders.push({ barrelG, rodG, sz });
  }

  // --- 7. Kabel Baja Hoist Dinamis (winch → rearApex → frontApex → tip → headblock) ---
  const ropeGeo = new THREE.CylinderGeometry(0.030, 0.030, 1.0, 36, 1, true);
  const makeRope = (name) => {
    const m = nm(name, new THREE.Mesh(ropeGeo, mats.wireRope));
    m.castShadow = true;
    return m;
  };
  const winchRopes = rearApexZs.map((sz) => {
    const m = makeRope('hoistWinchRope');
    m.userData = { sz };
    superGroup.add(m);
    return m;
  });
  const crownRopes = rearApexZs.map((sz) => {
    const m = makeRope('hoistCrownRope');
    m.userData = { sz };
    superGroup.add(m);
    return m;
  });
  const apexRopes = activeRopeZs.map((sz) => {
    const m = makeRope('hoistBoomRope');
    m.userData = { sz };
    superGroup.add(m);
    return m;
  });

  // Grup tali jatuh keluar eksak dari setiap alur tipSheave (activeRopeZs!)
  const hoistAnchorGroup = pivot('hoistRigGroup', 0, 0, 0);
  superGroup.add(hoistAnchorGroup);
  const dropRopeGeo = new THREE.CylinderGeometry(0.026, 0.026, 1.0, 36, 1, true);
  dropRopeGeo.translate(0, -0.5, 0);
  const dropRopes = activeRopeZs.map((rz) => {
    const m = nm('hoistDropRope', new THREE.Mesh(dropRopeGeo, mats.wireRope));
    m.position.set(0, 0, rz);
    m.castShadow = true;
    hoistAnchorGroup.add(m);
    return m;
  });
  hoistAnchorGroup.add(hoistRig.headblockGroup);

  // Jangkar kamera FPV kabin atas & kamera ujung boom
  const upperCabinEye = pivot('upperCabinEye', cabX1 - 0.55, uCabFloorY + 1.32, cabZMid);
  superGroup.add(upperCabinEye);
  const boomTipCam = pivot('boomTipCam', L, -0.95, 0);
  boomGroup.add(boomTipCam);

  // --- 8. Sinkronisasi Kinematika Eksak ---
  let slewDeg = 0; // 0° = +Z (laut)
  let luffDeg = 42;
  let hoistLen = 18.0;
  let rotatorDeg = 0;
  let chassisLift = 0;

  const placeSegment = (mesh, ax, ay, az, bx, by, bz) => {
    _vA.set(ax, ay, az);
    _vB.set(bx, by, bz);
    _vDir.subVectors(_vB, _vA);
    const len = Math.max(0.05, _vDir.length());
    mesh.position.copy(_vA).addScaledVector(_vDir, 0.5);
    mesh.quaternion.setFromUnitVectors(_up, _vDir.normalize());
    mesh.scale.set(1, len, 1);
  };

  const sync = () => {
    superGroup.position.y = slewY + chassisLift;
    // slew = 0° → rotation.y = -PI/2 sehingga lokal +X boom menunjuk ke dunia +Z (laut)!
    superGroup.rotation.y = -PI * 0.5 + THREE.MathUtils.degToRad(slewDeg);
    const luffRad = THREE.MathUtils.degToRad(luffDeg);
    boomGroup.rotation.z = luffRad;

    // Posisi pusat puli ujung boom dalam koordinat lokal superGroup
    const tipCx = boomFootX + L * Math.cos(luffRad);
    const tipCy = boomFootLocalY + L * Math.sin(luffRad);

    // Posisi keluar vertikal tali di tepi depan puli ujung boom
    const dropX = tipCx + tipSheaveR * 0.88;
    const dropY = tipCy;
    hoistAnchorGroup.position.set(dropX, dropY, 0);

    hoistRig.headblockGroup.position.y = -hoistLen;
    hoistRig.rotatorGroup.rotation.y = THREE.MathUtils.degToRad(rotatorDeg);

    for (const r of dropRopes) {
      r.scale.y = hoistLen;
    }

    // Orientasi 2 silinder hidrolik luffing eksak di koordinat lokal superGroup
    const upX = boomFootX + cylBoomS * Math.cos(luffRad) - cylBoomN * Math.sin(luffRad);
    const upY = boomFootLocalY + cylBoomS * Math.sin(luffRad) + cylBoomN * Math.cos(luffRad);
    for (const c of luffCylinders) {
      _vA.set(cylTowerX, cylTowerLocalY, c.sz);
      _vB.set(upX, upY, c.sz);
      _vDir.subVectors(_vB, _vA).normalize();
      c.barrelG.position.copy(_vA);
      c.barrelG.quaternion.setFromUnitVectors(_up, _vDir);
      c.rodG.position.copy(_vB);
      c.rodG.quaternion.setFromUnitVectors(_up, _vDir);
    }

    // Kabel winch → puli deflektor belakang puncak menara (100% di belakang dinding menara & luar tangga!)
    for (const rope of winchRopes) {
      placeSegment(rope, winchX - winchR * 0.45, winchY + winchR * 0.72, rope.userData.sz, rearApexSheaveX - rearApexR * 0.85, apexSheaveY, rope.userData.sz);
    }
    // Kabel lintasan atas puncak menara (puli belakang → puli depan)
    for (const rope of crownRopes) {
      placeSegment(rope, rearApexSheaveX, apexSheaveY + rearApexR * 0.86, rope.userData.sz, apexSheaveX, apexSheaveY + apexSheaveR * 0.86, rope.userData.sz);
    }
    // Kabel puncak menara → ujung boom (singgung atas luar eksak antara setiap puli!)
    const tan = outerUpperTangent(apexSheaveX, apexSheaveY, apexSheaveR * 0.86, tipCx, tipCy, tipSheaveR * 0.86);
    for (const rope of apexRopes) {
      placeSegment(rope, tan.ax, tan.ay, rope.userData.sz, tan.bx, tan.by, rope.userData.sz);
    }

    // Putaran puli sinkron dengan panjang tali hoist
    const spinRad = -hoistLen / tipSheaveR;
    for (const sh of apexSheaves) sh.rotation.z = spinRad;
    for (const sh of rearApexSheaves) sh.rotation.z = -hoistLen / rearApexR;
    for (const sh of tipSheaves) sh.rotation.z = spinRad;

    // Hitung jarak dari dasar capit ke lantai y = 0 untuk panjang aliran tuang biji
    const mouthWorldY = slewY + chassisLift + dropY - hoistLen - hoistRig.totalDropFromHeadblock;
    hoistRig.attachment.refreshFloorDist(Math.max(0.6, mouthWorldY));
  };

  sync();

  return {
    group: superGroup,
    boomGroup,
    upperCabinEye,
    boomTipCam,
    luffCylinders,
    apexSheaves,
    tipSheaves,
    metrics: {
      boomFootX,
      boomFootLocalY,
      cylTowerX,
      cylTowerLocalY,
      cylBoomS,
      cylBoomN,
      barrelLen,
      rodLen,
      minCylD,
      maxCylD,
      apexSheaveX,
      apexSheaveY,
      apexSheaveR,
      tipSheaveR,
    },
    applySlew: (deg) => {
      slewDeg = deg;
      sync();
    },
    applyLuff: (deg) => {
      luffDeg = THREE.MathUtils.clamp(deg, luffMinDeg, luffMaxDeg);
      sync();
    },
    applyHoist: (len) => {
      hoistLen = THREE.MathUtils.clamp(len, 4.5, 65.0);
      sync();
    },
    applyRotator: (deg) => {
      rotatorDeg = deg;
      sync();
    },
    setChassisLift: (lift) => {
      chassisLift = lift;
      sync();
    },
    sync,
    getPose: () => ({ slewDeg, luffDeg, hoistLen, rotatorDeg }),
  };
}
