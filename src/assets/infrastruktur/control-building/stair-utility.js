// Tangga luar baja 2 ruas (38°) + bordes Lt.2 + pagar pengaman 1,1 m (sisi stairSide),
// serta zona utilitas (sisi berlawanan): 2 kabinet panel MCC berengsel (joint panelDoor)
// dan rak baja 3 unit outdoor AC dengan kipas berputar (joint acFanSpin).
import * as THREE from 'three';
import {
  rbox, cyl, pipeBetween, at, nm, pivot, BEVEL_PRESET,
  mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';

const B_CONC = BEVEL_PRESET.concrete;
const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;
const STAIR_ANGLE = (38 * Math.PI) / 180; // 📐 spek §3: tangga miring 38°
const RAIL_H = 1.10; // 📐 spek §3: pagar pengaman tinggi 1,10 m

// Bantu buat segmen pagar pengaman lurus (tiang ujung, rel atas, rel tengah, kickplate).
function addGuardrail(parent, p0, p1, mats, tag) {
  const len = p0.distanceTo(p1);
  if (len < 0.05) return;
  const posts = Math.max(2, Math.ceil(len / 1.25) + 1);
  for (let i = 0; i < posts; i++) {
    const f = i / (posts - 1);
    const px = THREE.MathUtils.lerp(p0.x, p1.x, f);
    const py = THREE.MathUtils.lerp(p0.y, p1.y, f);
    const pz = THREE.MathUtils.lerp(p0.z, p1.z, f);
    parent.add(pipeBetween(
      new THREE.Vector3(px, py, pz),
      new THREE.Vector3(px, py + RAIL_H, pz),
      0.022,
      mats.darkSteel,
      `${tag}Post${i}`,
    ));
  }
  // Rel atas kuning keselamatan & rel tengah baja gelap
  parent.add(pipeBetween(
    p0.clone().add(new THREE.Vector3(0, RAIL_H, 0)),
    p1.clone().add(new THREE.Vector3(0, RAIL_H, 0)),
    0.026,
    mats.safetyYel,
    `${tag}TopRail`,
  ));
  parent.add(pipeBetween(
    p0.clone().add(new THREE.Vector3(0, RAIL_H * 0.52, 0)),
    p1.clone().add(new THREE.Vector3(0, RAIL_H * 0.52, 0)),
    0.018,
    mats.darkSteel,
    `${tag}MidRail`,
  ));
  // Kickplate bawah (10 cm)
  parent.add(pipeBetween(
    p0.clone().add(new THREE.Vector3(0, 0.08, 0)),
    p1.clone().add(new THREE.Vector3(0, 0.08, 0)),
    0.016,
    mats.safetyYel,
    `${tag}Kick`,
  ));
}

// 1. Tangga luar baja 2 ruas + bordes tengah + balkon Lt.2 + tiang penopang duduk di y = 0.
export function buildExternalStair(cfg, mats) {
  const { width, depth, floor2Y, sideSign, balconyDoorZ } = cfg;
  const halfW = width / 2;
  const s = sideSign; // +1 = sisi +X, -1 = sisi -X

  const stairRoot = new THREE.Group();
  stairRoot.name = 'externalStair';
  const staticParts = new THREE.Group();

  const midY = floor2Y * 0.5;
  const run = midY / Math.tan(STAIR_ANGLE);
  const zEntry = depth * 0.25; // selaras socket stairEntry (+depth*0.25)
  const zMidFront = zEntry - run;
  const midDepth = 1.10;
  const zMidBack = zMidFront - midDepth;
  const upperLen = 1.45;
  const zUpperBack = zEntry + upperLen; // bordes atas membentang zEntry .. zEntry + 1.45

  // Koordinat X (dari dinding bangunan keluar sejauh 2.02 m)
  const xWall = s * halfW;
  const xInner0 = s * (halfW + 0.04); // tepi dalam ruas 2 (naik ke balkon)
  const xInner1 = s * (halfW + 1.00); // tepi luar ruas 2
  const xOuter0 = s * (halfW + 1.04); // tepi dalam ruas 1 (dari tanah)
  const xOuter1 = s * (halfW + 2.00); // tepi luar ruas 1
  const xBalconyOut = s * (halfW + 1.40); // 📐 spek §3: bordes atas lebar 1,40 m

  // --- A. Bordes tengah (y = midY) ---
  const midW = 1.96;
  const midCx = s * (halfW + 0.04 + midW / 2);
  const midCz = (zMidFront + zMidBack) * 0.5;
  const midDeck = rbox(midW, 0.12, midDepth, mats.grating, B_PLATE);
  staticParts.add(nm('midLandingDeck', at(midDeck, midCx, midY - 0.06, midCz)));
  // Rangka baja tepi bordes tengah
  const midBeamF = rbox(midW + 0.04, 0.16, 0.07, mats.darkSteel, B_STEEL);
  staticParts.add(nm('midBeamFront', at(midBeamF, midCx, midY - 0.08, zMidFront)));
  const midBeamB = rbox(midW + 0.04, 0.16, 0.07, mats.darkSteel, B_STEEL);
  staticParts.add(nm('midBeamBack', at(midBeamB, midCx, midY - 0.08, zMidBack)));

  // --- B. Bordes atas / balkon Lt.2 (y = floor2Y, lebar 1,40 m) ---
  const upW = 1.40;
  const upCx = s * (halfW + upW / 2);
  const upCz = (zEntry + zUpperBack) * 0.5;
  const upDeck = rbox(upW, 0.14, upperLen, mats.grating, B_PLATE);
  staticParts.add(nm('upperBalconyDeck', at(upDeck, upCx, floor2Y - 0.07, upCz)));
  const upEdge = rbox(0.08, 0.18, upperLen + 0.04, mats.darkSteel, B_STEEL);
  staticParts.add(nm('upperBalconyEdgeBeam', at(upEdge, xBalconyOut, floor2Y - 0.09, upCz)));
  const upFrontBeam = rbox(upW + 0.04, 0.18, 0.08, mats.darkSteel, B_STEEL);
  staticParts.add(nm('upperBalconyEndBeam', at(upFrontBeam, upCx, floor2Y - 0.09, zUpperBack)));

  // --- C. Tiang kaki baja duduk tepat di y = 0.000 dengan pelat dasar ---
  const colSpecs = [
    { x: xOuter1 - s * 0.06, z: zMidBack + 0.06, h: midY - 0.06, tag: 'midColOutB' },
    { x: xOuter1 - s * 0.06, z: zMidFront - 0.06, h: midY - 0.06, tag: 'midColOutF' },
    { x: xInner0 + s * 0.06, z: zMidBack + 0.06, h: midY - 0.06, tag: 'midColInB' },
    { x: xBalconyOut - s * 0.06, z: zEntry + 0.06, h: floor2Y - 0.06, tag: 'upColOutF' },
    { x: xBalconyOut - s * 0.06, z: zUpperBack - 0.06, h: floor2Y - 0.06, tag: 'upColOutB' },
  ];
  for (const c of colSpecs) {
    const bpH = 0.04;
    const bp = rbox(0.24, bpH, 0.24, mats.darkSteel, B_PLATE);
    staticParts.add(nm(`${c.tag}BasePlate`, at(bp, c.x, bpH / 2, c.z)));
    const post = rbox(0.11, c.h - bpH, 0.11, mats.darkSteel, B_STEEL);
    staticParts.add(nm(c.tag, at(post, c.x, bpH + (c.h - bpH) / 2, c.z)));
  }

  // --- D. Ruas tangga 1 (tanah y=0 di zEntry → bordes tengah y=midY di zMidFront) ---
  const addFlight = (xA, xB, zStart, yStart, zEnd, yEnd, tag) => {
    const fW = Math.abs(xB - xA);
    const fCx = (xA + xB) * 0.5;
    const dz = zEnd - zStart;
    const dy = yEnd - yStart;
    const slopeLen = Math.hypot(dz, dy);
    const steps = Math.max(8, Math.round(dy / 0.18));

    // Dua stringer kanal C miring (ujung bawah dinaikkan sedikit agar tidak tembus y < 0)
    const strPitch = Math.atan2(dy, dz);
    for (const sx of [xA, xB]) {
      const str = rbox(0.06, 0.18, slopeLen - 0.06, mats.darkSteel, B_PLATE);
      str.position.set(sx, (yStart + yEnd) * 0.5 + 0.05, (zStart + zEnd) * 0.5);
      // Orientasikan stringer sepanjang vektor (0, dy, dz)
      str.rotation.x = -Math.atan2(dy, dz);
      // Pastikan hanya rotasi di bidang YZ: jika dz < 0, atan2(dy, dz) ~ pi - angle
      if (dz < 0) str.rotation.x = Math.atan2(dy, -dz);
      else str.rotation.x = -Math.atan2(dy, dz);
      staticParts.add(nm(`${tag}Stringer`, str));
    }

    // Anak tangga kisi baja + strip kuning anti-slip di tepi depan
    const treadD = Math.abs(dz) / steps;
    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const ty = yStart + dy * f - 0.02;
      const tz = zStart + dz * (f - 0.5 / steps);
      const tread = rbox(fW - 0.06, 0.04, Math.min(0.28, treadD + 0.04), mats.grating, { bevel: 0.004, seg: 1 });
      staticParts.add(nm(`${tag}Tread${i}`, at(tread, fCx, ty, tz)));
      const nosing = rbox(fW - 0.06, 0.014, 0.03, mats.safetyYel, { bevel: 0.002, seg: 1 });
      staticParts.add(nm(`${tag}Nose${i}`, at(nosing, fCx, ty + 0.02, tz - Math.sign(dz) * (treadD * 0.45))));
    }

    // Pagar tangga miring di dua sisi ruas
    addGuardrail(staticParts, new THREE.Vector3(xA, yStart, zStart), new THREE.Vector3(xA, yEnd, zEnd), mats, `${tag}RailA`);
    addGuardrail(staticParts, new THREE.Vector3(xB, yStart, zStart), new THREE.Vector3(xB, yEnd, zEnd), mats, `${tag}RailB`);
  };

  // Ruas 1: luar, naik dari zEntry (y = 0.02) ke zMidFront (y = midY)
  addFlight(xOuter0, xOuter1, zEntry, 0.02, zMidFront, midY, 'stairFlight1');
  // Ruas 2: dalam, naik dari zMidFront (y = midY) ke zEntry (y = floor2Y)
  addFlight(xInner0, xInner1, zMidFront, midY, zEntry, floor2Y, 'stairFlight2');

  // Pelat injakan beton kecil di kaki ruas 1 agar mendarat rapi di y = 0.000
  const footPad = rbox(1.16, 0.04, 0.50, mats.concrete, B_CONC);
  staticParts.add(nm('stairFootPad', at(footPad, (xOuter0 + xOuter1) * 0.5, 0.02, zEntry + 0.16)));

  // --- E. Pagar pengaman bordes tengah & balkon Lt.2 (tinggi 1,10 m) ---
  // Bordes tengah: 3 sisi luar (belakang -Z, sisi luar, dan celah kecil sisi dinding)
  addGuardrail(staticParts, new THREE.Vector3(xInner0, midY, zMidBack), new THREE.Vector3(xOuter1, midY, zMidBack), mats, 'midRailBack');
  addGuardrail(staticParts, new THREE.Vector3(xOuter1, midY, zMidBack), new THREE.Vector3(xOuter1, midY, zMidFront), mats, 'midRailOut');

  // Balkon Lt.2: sisi luar (xBalconyOut), ujung +Z (zUpperBack), dan ujung -Z di luar bukaan ruas 2
  addGuardrail(staticParts, new THREE.Vector3(xBalconyOut, floor2Y, zEntry), new THREE.Vector3(xBalconyOut, floor2Y, zUpperBack), mats, 'balconyRailOut');
  addGuardrail(staticParts, new THREE.Vector3(xWall + s * 0.06, floor2Y, zUpperBack), new THREE.Vector3(xBalconyOut, floor2Y, zUpperBack), mats, 'balconyRailEnd');
  addGuardrail(staticParts, new THREE.Vector3(xInner1, floor2Y, zEntry), new THREE.Vector3(xBalconyOut, floor2Y, zEntry), mats, 'balconyRailGap');

  mergeStaticUpright(staticParts, stairRoot, 'externalStair');
  return { stairRoot, zEntry, balconyDoorZ };
}

// 2. Zona utilitas sisi berlawanan (-sideSign): kabinet panel MCC berengsel & rak 3 unit outdoor AC.
export function buildUtilityZone(cfg, mats) {
  const { width, depth, plinthH, floor1Y, sideSign } = cfg;
  const halfW = width / 2;
  const u = -sideSign; // arah luar sisi utilitas (-1 = sisi -X secara default)

  // --- A. Kabinet Panel MCC Luar (2 kotak panel + pintu engsel + tray kabel) ---
  const mccGrp = new THREE.Group();
  mccGrp.name = 'mccPanelCabinet';

  const cabW = 0.90; // lebar sepanjang Z per kabinet
  const cabH = 1.65;
  const cabD = 0.42; // kedalaman menonjol dari dinding
  const cabZ1 = -depth / 2 + 0.80; // kabinet 1 (dengan pintu engsel joint panelDoor)
  const cabZ2 = cabZ1 + cabW + 0.12; // kabinet 2 (statis di sebelahnya, bebas tabrakan dengan rak AC)
  const padH = plinthH;
  const cabY0 = padH + 0.04;

  // Pondasi beton kecil di bawah 2 kabinet (duduk tepat di y = 0.000)
  const mccPad = rbox(cabD + 0.22, padH, cabW * 2 + 0.36, mats.concrete, B_CONC);
  mccGrp.add(nm('mccConcretePad', at(mccPad, u * (halfW + (cabD + 0.16) / 2), padH / 2, (cabZ1 + cabZ2) * 0.5)));

  // Badan kabinet 1 (berongga di depan agar isi breaker terlihat saat panelDoor dibuka)
  const cx = u * (halfW + cabD / 2);
  const backWall1 = rbox(0.06, cabH, cabW, mats.steel, B_PLATE);
  mccGrp.add(nm('mccCab1Back', at(backWall1, u * (halfW + 0.03), cabY0 + cabH / 2, cabZ1)));
  for (const sy of [0, 1]) {
    const cap = rbox(cabD, 0.05, cabW, mats.steel, B_PLATE);
    mccGrp.add(nm(`mccCab1Cap${sy}`, at(cap, cx, cabY0 + (sy ? cabH - 0.025 : 0.025), cabZ1)));
  }
  for (const sz of [-1, 1]) {
    const side = rbox(cabD, cabH - 0.06, 0.05, mats.steel, B_PLATE);
    mccGrp.add(nm(`mccCab1Side${sz > 0 ? 'F' : 'B'}`, at(side, cx, cabY0 + cabH / 2, cabZ1 + sz * (cabW / 2 - 0.025))));
  }
  // Isi breaker / MCB & busbar di dalam kabinet 1
  const innerPlate = rbox(0.03, cabH - 0.24, cabW - 0.18, mats.darkSteel, { bevel: 0 });
  mccGrp.add(nm('mccInnerPlate', at(innerPlate, u * (halfW + 0.12), cabY0 + cabH / 2, cabZ1)));
  for (let row = 0; row < 3; row++) {
    const bar = rbox(0.05, 0.14, cabW - 0.28, mats.safetyYel, { bevel: 0.004, seg: 1 });
    mccGrp.add(nm(`mccBreakerRow${row}`, at(bar, u * (halfW + 0.16), cabY0 + 0.42 + row * 0.42, cabZ1)));
  }

  // Kabinet 2 (statis di samping kabinet 1) + kisi ventilasi + simbol peringatan kuning
  const cab2 = rbox(cabD, cabH, cabW, mats.steel, B_STEEL);
  mccGrp.add(nm('mccCab2Body', at(cab2, cx, cabY0 + cabH / 2, cabZ2)));
  const warnSign = rbox(0.02, 0.18, 0.18, mats.safetyYel, { bevel: 0.003, seg: 1 });
  mccGrp.add(nm('mccWarningBadge', at(warnSign, u * (halfW + cabD + 0.01), cabY0 + cabH * 0.72, cabZ2)));

  // Tray kabel & pipa konduit daya vertikal masuk ke dinding & tanah
  const trayX = u * (halfW + 0.10);
  const trayZ = cabZ1 - cabW / 2 - 0.22;
  const trayVert = rbox(0.14, floor1Y + 2.45, 0.22, mats.darkSteel, B_PLATE);
  mccGrp.add(nm('mccCableTrayVert', at(trayVert, trayX, (floor1Y + 2.45) / 2, trayZ)));
  const trayHoriz = rbox(0.14, 0.16, 0.36, mats.darkSteel, B_PLATE);
  mccGrp.add(nm('mccCableTrayBridge', at(trayHoriz, trayX, cabY0 + cabH - 0.22, trayZ + 0.18)));

  mergeStaticByMaterial(mccGrp, 'mccPanelCabinet', { recursive: true });

  // Pintu kabinet MCC berengsel (joint panelDoor: 0..110° membuka keluar)
  const pLeafW = cabW - 0.06;
  const pLeafH = cabH - 0.08;
  const pHingeZ = cabZ1 - u * (pLeafW / 2);
  const pLeafDir = u;
  const panelDoorPivot = pivot('panelDoor', u * (halfW + cabD + 0.01), cabY0 + 0.04, pHingeZ);
  const pLeaf = rbox(0.045, pLeafH, pLeafW, mats.steel, B_PLATE);
  panelDoorPivot.add(nm('panelDoorLeaf', at(pLeaf, 0, pLeafH / 2, pLeafDir * (pLeafW / 2))));
  const pWarn = rbox(0.02, 0.18, 0.18, mats.safetyYel, { bevel: 0.003, seg: 1 });
  panelDoorPivot.add(nm('panelDoorBadge', at(pWarn, u * 0.028, pLeafH * 0.72, pLeafDir * (pLeafW / 2))));
  const pHandle = rbox(0.03, 0.16, 0.03, mats.darkSteel, { bevel: 0.004, seg: 1 });
  panelDoorPivot.add(nm('panelDoorLatch', at(pHandle, u * 0.035, pLeafH * 0.50, pLeafDir * (pLeafW - 0.08))));
  mccGrp.add(panelDoorPivot);

  // --- B. Rak & 3 Unit Outdoor AC Kondensor dengan Kipas Berputar (joint acFanSpin) ---
  const acGrp = new THREE.Group();
  acGrp.name = 'acOutdoorRack';

  const unitW = 0.88; // sepanjang Z
  const unitH = 0.68;
  const unitD = 0.36; // menonjol dari dinding
  const unitGap = 0.20;
  const totalAcSpan = unitW * 3 + unitGap * 2;
  const acCenterZ = depth / 2 - 1.75; // terpisah bersih dari kabinet MCC di sisi -Z
  const acBaseY = 1.65; // 📐 spek §4: elevasi y = 1,4..2,6 m

  const rackStatic = new THREE.Group();
  // Rel penopang baja menempel dinding + 4 braket siku L
  const wallRail = rbox(0.06, 0.08, totalAcSpan + 0.20, mats.darkSteel, B_PLATE);
  rackStatic.add(nm('acWallRail', at(wallRail, u * (halfW + 0.03), acBaseY - 0.04, acCenterZ)));

  for (let i = 0; i < 4; i++) {
    const bz = acCenterZ - totalAcSpan / 2 + (totalAcSpan * i) / 3;
    const arm = rbox(unitD + 0.10, 0.06, 0.06, mats.darkSteel, B_PLATE);
    rackStatic.add(nm(`acBracketArm${i}`, at(arm, u * (halfW + (unitD + 0.10) / 2), acBaseY - 0.04, bz)));
    const leg = rbox(0.06, 0.42, 0.06, mats.darkSteel, B_PLATE);
    rackStatic.add(nm(`acBracketWall${i}`, at(leg, u * (halfW + 0.03), acBaseY - 0.25, bz)));
    rackStatic.add(pipeBetween(
      new THREE.Vector3(u * (halfW + 0.04), acBaseY - 0.42, bz),
      new THREE.Vector3(u * (halfW + unitD + 0.04), acBaseY - 0.05, bz),
      0.02,
      mats.darkSteel,
      `acBracketStrut${i}`,
    ));
  }

  const fanPivots = [];
  for (let i = 0; i < 3; i++) {
    const uz = acCenterZ - totalAcSpan / 2 + unitW / 2 + i * (unitW + unitGap);
    const ux = u * (halfW + 0.06 + unitD / 2);
    const uy = acBaseY + unitH / 2;

    // Bodi putih-abu kondensor AC
    const casing = rbox(unitD, unitH, unitW, mats.acWhite, B_PLATE);
    rackStatic.add(nm(`acUnitCasing${i}`, at(casing, ux, uy, uz)));

    // Cincin kisi pelindung kipas di muka luar
    const grilleX = u * (halfW + 0.06 + unitD + 0.015);
    const grilleRing = cyl(0.26, 0.26, 0.03, mats.darkSteel);
    grilleRing.rotation.z = Math.PI / 2;
    rackStatic.add(nm(`acGrilleRing${i}`, at(grilleRing, grilleX, uy, uz - 0.08)));

    // Pipa refrigeran tembaga masuk ke dinding
    rackStatic.add(pipeBetween(
      new THREE.Vector3(u * (halfW + 0.08), uy - 0.18, uz + 0.34),
      new THREE.Vector3(u * (halfW - 0.02), uy - 0.18, uz + 0.34),
      0.016,
      mats.copper,
      `acPipeA${i}`,
    ));
    rackStatic.add(pipeBetween(
      new THREE.Vector3(u * (halfW + 0.08), uy - 0.08, uz + 0.34),
      new THREE.Vector3(u * (halfW - 0.02), uy - 0.08, uz + 0.34),
      0.012,
      mats.copper,
      `acPipeB${i}`,
    ));

    // Rotor kipas berputar pada sumbu X lokal (tidak di-merge)
    const fanPiv = pivot(`acFanRotor${i}`, grilleX + u * 0.015, uy, uz - 0.08);
    const hub = cyl(0.045, 0.045, 0.03, mats.darkSteel);
    hub.rotation.z = Math.PI / 2;
    fanPiv.add(nm(`acFanHub${i}`, hub));
    for (let b = 0; b < 4; b++) {
      const ang = (b * Math.PI) / 2;
      const blade = rbox(0.012, 0.19, 0.055, mats.darkSteel, { bevel: 0.002, seg: 1 });
      blade.position.set(0, Math.cos(ang) * 0.11, Math.sin(ang) * 0.11);
      blade.rotation.x = ang;
      fanPiv.add(nm(`acFanBlade${i}_${b}`, blade));
    }
    acGrp.add(fanPiv);
    fanPivots.push(fanPiv);
  }

  mergeStaticUpright(rackStatic, acGrp, 'acOutdoorRack');

  return { mccGrp, acGrp, panelDoorPivot, fanPivots };
}
