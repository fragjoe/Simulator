// Modul V3 Pos Jaga Dermaga ISPS (dockGuardPost) dan V5 Pos Pejalan Kaki & Parkir + Turnstile (pedestrianPost).
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, lathe, ibeam, extrude, pipeBetween,
  at, nm, applyBoxUV, smoothCreased, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import {
  makeSignPlate, buildSignalBox, buildBoothInterior, buildHollowBoxCabin,
} from './shared.js';

// Buat pengisi segitiga/trapesium dinding atas di bawah atap miring (R-MESH-02 outward-wound).
function makeClerestoryWedge(lenZ, hBack, hFront, thickX, mat) {
  const s = new THREE.Shape();
  s.moveTo(-lenZ / 2, 0);
  s.lineTo(lenZ / 2, 0);
  s.lineTo(lenZ / 2, hFront);
  s.lineTo(-lenZ / 2, hBack);
  s.closePath();
  const m = extrude(s, thickX, mat, { bevel: 0.004, curveSegments: 4, bevelSegments: 1 });
  // Extrude sepanjang +Z lokal → putar +90° di Y agar panjang Shape X sejajar -Z/+Z
  m.geometry.translate(0, 0, -thickX / 2);
  m.rotation.y = -Math.PI / 2;
  smoothCreased(m.geometry);
  applyBoxUV(m.geometry, 1.0);
  return m;
}

// ============================================================================
// V3: POS JAGA DERMAGA / ISPS (dockGuardPost)
// ============================================================================
export function buildDockGuardPost(mats, accentHex, postNumber) {
  const root = new THREE.Group();
  root.name = 'dockGuardPost';

  const cabinW = 2.60;
  const cabinD = 2.00;
  const cabinH = 2.58;
  const floorY = 0.132; // puncak skid baja (basePlate 18 mm + ibeam 100 mm + pelat dek 14 mm)
  const roofBackY = floorY + cabinH; // 2,712 m
  const slopeRad = (6 * Math.PI) / 180; // 📐 atap miring 6° ke belakang (-Z)
  const tanSlope = Math.tan(slopeRad);
  const postLabel = `POS ${String(postNumber).padStart(2, '0')}`;

  // 1. Rangka skid baja I-beam + 4 base plate menapak tepat di y = 0 (tahan genangan dermaga)
  const skidGrp = new THREE.Group();
  skidGrp.name = 'skidFrame';
  for (const sx of [-1.16, 1.16]) {
    for (const sz of [-0.88, 0.88]) {
      skidGrp.add(nm('skidBasePlate', at(rbox(0.24, 0.018, 0.24, mats.darkSteel, BEVEL_PRESET.steel), sx, 0.009, sz)));
    }
  }
  for (const sz of [-0.88, 0.88]) {
    skidGrp.add(nm('skidMainBeam', at(ibeam(0.10, 0.10, 2.64, mats.darkSteel, { axis: 'x' }), 0, 0.068, sz)));
  }
  for (const sx of [-1.16, 0, 1.16]) {
    skidGrp.add(nm('skidCrossBeam', at(ibeam(0.09, 0.09, 1.66, mats.darkSteel, { axis: 'z' }), sx, 0.068, 0)));
  }
  skidGrp.add(nm('skidDeck', at(rbox(2.64, 0.014, 2.04, mats.steel, BEVEL_PRESET.plate), 0, 0.125, 0)));
  // Anak tangga baja kecil di depan pintu kanan (-X), menapak y = 0
  skidGrp.add(nm('doorStepPlate', at(rbox(0.32, 0.06, 0.92, mats.darkSteel, BEVEL_PRESET.steel), -cabinW / 2 - 0.18, 0.03, 0)));
  mergeStaticByMaterial(skidGrp, 'skidFrame', { recursive: true });
  root.add(skidGrp);

  // 2. Kabin baja berongga dengan rusuk panel vertikal, pintu di kanan (-X), loket geser di depan (+Z)
  const cabin = buildHollowBoxCabin({
    w: cabinW, d: cabinD, h: cabinH, floorY, mats,
    doorSide: 'right', sillH: 0.98, winTopH: 2.06, wallRibs: true,
  });
  root.add(cabin.cabinGroup);
  root.add(buildBoothInterior(cabinW, cabinD, cabin.innerFloorY, cabin.ceilingY, mats));

  // 3. Atap miring 6° ke belakang + overhang kanopi depan 0,72 m + pengisi celah samping/depan
  const roofGrp = new THREE.Group();
  roofGrp.name = 'roofCanopy';

  // Pengisi dinding clerestory di atas puncak kabin agar rapat 0 celah ke bidang bawah atap miring
  const frontDeltaY = cabinD * tanSlope; // 2,00 * 0,1051 = 0,210 m
  const wallT = 0.08;
  for (const sx of [-1, 1]) {
    const wedge = makeClerestoryWedge(cabinD, 0.02, frontDeltaY + 0.02, wallT, mats.panelWhite);
    wedge.position.set(sx * (cabinW / 2 - wallT / 2), roofBackY - 0.01, 0);
    roofGrp.add(nm('roofSideFiller', wedge));
  }
  roofGrp.add(nm('roofFrontFiller', at(rbox(cabinW - 0.02, frontDeltaY + 0.02, wallT, mats.panelWhite, BEVEL_PRESET.plate), 0, roofBackY + frontDeltaY / 2, cabinD / 2 - wallT / 2)));

  // Bidang atap miring 6° (naik ke +Z, turun ke -Z): rotasi X = -slopeRad
  const roofW = 2.94;
  const roofD = 2.98; // -1,24 .. +1,74 m (overhang depan 0,74 m)
  const roofCenterZ = 0.25;
  const roofCenterY = roofBackY + (roofCenterZ + cabinD / 2) * tanSlope + 0.11;
  const roofSlabGrp = new THREE.Group();
  roofSlabGrp.position.set(0, roofCenterY, roofCenterZ);
  roofSlabGrp.rotation.x = -slopeRad;
  roofSlabGrp.add(nm('roofFascia', at(rbox(roofW, 0.18, roofD, mats.accent, BEVEL_PRESET.plate), 0, 0, 0)));
  roofSlabGrp.add(nm('roofSheet', at(rbox(roofW - 0.05, 0.05, roofD - 0.05, mats.roofLight, BEVEL_PRESET.plate), 0, 0.11, 0)));
  // Lampu LED bawah overhang depan
  roofSlabGrp.add(nm('canopyLedFrame', at(rbox(0.60, 0.024, 0.12, mats.frameDark, { bevel: 0.004 }), 0, -0.10, roofD / 2 - 0.36)));
  roofSlabGrp.add(nm('canopyLedLens', at(rbox(0.54, 0.010, 0.08, mats.ledWhite, { bevel: 0 }), 0, -0.114, roofD / 2 - 0.36)));
  roofGrp.add(roofSlabGrp);

  // 2 konsol penopang overhang kanopi depan menempel dari pilar depan ke bawah atap miring
  const zStrutTop = cabinD / 2 + 0.52;
  const yStrutTop = roofBackY + (zStrutTop + cabinD / 2) * tanSlope + 0.01;
  for (const sx of [-1, 1]) {
    const cx = sx * (cabinW / 2 - 0.06);
    roofGrp.add(nm('canopyWallPlate', at(rbox(0.08, 0.14, 0.02, mats.darkSteel, { bevel: 0.004 }), cx, roofBackY - 0.24, cabinD / 2 + 0.01)));
    roofGrp.add(pipeBetween(
      new THREE.Vector3(cx, roofBackY - 0.24, cabinD / 2 + 0.015),
      new THREE.Vector3(cx, yStrutTop, zStrutTop),
      0.026, mats.darkSteel, 'canopyStrut'
    ));
  }
  mergeStaticByMaterial(roofGrp, 'roofCanopy', { recursive: true });
  root.add(roofGrp);

  // Papan ISPS Security Level 1 di fasia depan atap
  const frontEdgeZ = roofCenterZ + (roofD / 2) * Math.cos(slopeRad);
  const frontEdgeY = roofCenterY + (roofD / 2) * Math.sin(slopeRad);
  const sign = makeSignPlate(1.42, 0.26, { accentHex, topText: 'ISPS SECURITY LEVEL 1', mainText: postLabel, mats });
  sign.position.set(0, frontEdgeY + 0.01, frontEdgeZ + 0.02);
  root.add(sign);

  // Lampu status kecil di pilar kanan-depan (+X, +Z)
  const signal = buildSignalBox(mats, 'statusLight', { scale: 0.62 });
  signal.node.position.set(cabinW / 2 - 0.16, roofBackY - 0.20, cabinD / 2 + 0.09);
  root.add(signal.node);

  // 4. Perlengkapan Dermaga ISPS di dinding luar (AC outdoor belakang, Lifebuoy & APAR sisi +X)
  const eqGrp = new THREE.Group();
  eqGrp.name = 'dockEquipment';

  // (a) Unit AC outdoor di dinding belakang (-Z = -1,00 m) duduk di atas 2 braket L
  const acY = floorY + 0.42;
  const acZ = -cabinD / 2 - 0.17;
  eqGrp.add(nm('acHousing', at(rbox(0.76, 0.54, 0.28, mats.roofLight, BEVEL_PRESET.plate), 0.18, acY + 0.27, acZ)));
  eqGrp.add(nm('acFanRing', at(cyl(0.20, 0.20, 0.024, mats.frameDark), 0.04, acY + 0.27, acZ - 0.145)));
  const fanRing = eqGrp.children[eqGrp.children.length - 1];
  fanRing.rotation.x = Math.PI / 2;
  const fanHub = cyl(0.055, 0.055, 0.032, mats.darkSteel);
  fanHub.rotation.x = Math.PI / 2;
  eqGrp.add(nm('acFanHub', at(fanHub, 0.04, acY + 0.27, acZ - 0.148)));
  for (const bx of [-0.08, 0.44]) {
    // Braket L vertikal menempel dinding + lengan horizontal menopang AC
    eqGrp.add(nm('acBracketV', at(rbox(0.045, 0.34, 0.025, mats.darkSteel, { bevel: 0.004 }), bx, acY - 0.12, -cabinD / 2 - 0.012)));
    eqGrp.add(nm('acBracketH', at(rbox(0.045, 0.035, 0.33, mats.darkSteel, { bevel: 0.004 }), bx, acY - 0.018, -cabinD / 2 - 0.165)));
    eqGrp.add(pipeBetween(
      new THREE.Vector3(bx, acY - 0.25, -cabinD / 2 - 0.018),
      new THREE.Vector3(bx, acY - 0.02, -cabinD / 2 - 0.28),
      0.014, mats.darkSteel, 'acBracketBrace'
    ));
  }
  // Pipa refrigeran dari sisi AC masuk ke dinding belakang
  eqGrp.add(pipeBetween(
    new THREE.Vector3(0.56, acY + 0.14, acZ),
    new THREE.Vector3(0.56, acY + 0.14, -cabinD / 2 + 0.01),
    0.018, mats.rubber, 'acPipe'
  ));

  // (b) Pelampung cincin oranye (lifebuoy) di dinding kiri (+X = +1,30 m, z = +0,40 m) pada braket kait
  const lbX = cabinW / 2 + 0.082;
  const lbY = floorY + 0.56;
  const lbZ = 0.42;
  // 40 segmen radial agar 9°/potongan <= 10° (R-SMOOTH-01: 0 Major faceting!)
  const ringGeo = new THREE.TorusGeometry(0.28, 0.064, 16, 40);
  const ringMesh = new THREE.Mesh(ringGeo, mats.lifebuoyOrange);
  ringMesh.rotation.y = Math.PI / 2;
  ringMesh.position.set(lbX, lbY, lbZ);
  eqGrp.add(nm('lifebuoyRing', ringMesh));
  // 4 pita putih reflektif di sekeliling cincin
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 10, 20), mats.markWhite);
    band.position.set(lbX, lbY + Math.sin(a) * 0.28, lbZ + Math.cos(a) * 0.28);
    band.rotation.x = -a;
    eqGrp.add(nm('lifebuoyTape', band));
  }
  // Braket kait dinding menopang cincin pelampung
  eqGrp.add(nm('lifebuoyMountPlate', at(rbox(0.022, 0.30, 0.12, mats.darkSteel, { bevel: 0.004 }), cabinW / 2 + 0.011, lbY + 0.18, lbZ)));
  eqGrp.add(nm('lifebuoyHook', at(rbox(0.14, 0.028, 0.06, mats.darkSteel, { bevel: 0.004 }), cabinW / 2 + 0.07, lbY + 0.21, lbZ)));

  // (c) Rak & Tabung APAR merah (lathe) di dinding kiri (+X, z = -0,42 m)
  const feX = cabinW / 2 + 0.11;
  const feBaseY = floorY + 0.24;
  const feZ = -0.44;
  // Rak dudukan menempel dinding
  eqGrp.add(nm('aparRackBack', at(rbox(0.022, 0.56, 0.22, mats.darkSteel, { bevel: 0.004 }), cabinW / 2 + 0.011, feBaseY + 0.28, feZ)));
  eqGrp.add(nm('aparRackShelf', at(rbox(0.20, 0.024, 0.22, mats.darkSteel, { bevel: 0.004 }), cabinW / 2 + 0.10, feBaseY - 0.012, feZ)));
  eqGrp.add(nm('aparStrap', at(rbox(0.19, 0.032, 0.21, mats.darkSteel, { bevel: 0.003 }), cabinW / 2 + 0.10, feBaseY + 0.34, feZ)));
  // Tabung APAR profil lathe (r >= 0.001 m)
  const aparProf = [
    [0.001, 0.0],
    [0.082, 0.0],
    [0.082, 0.38],
    [0.070, 0.44],
    [0.030, 0.47],
    [0.024, 0.51],
    [0.001, 0.51],
  ];
  const aparMesh = lathe(aparProf, mats.fireRed);
  aparMesh.position.set(feX, feBaseY, feZ);
  eqGrp.add(nm('aparCylinder', aparMesh));
  eqGrp.add(nm('aparValve', at(rbox(0.04, 0.055, 0.10, mats.darkSteel, { bevel: 0.004 }), feX, feBaseY + 0.535, feZ + 0.02)));

  mergeStaticByMaterial(eqGrp, 'dockEquipment', { recursive: true });
  root.add(eqGrp);

  return {
    root,
    doorPivot: cabin.doorPivot,
    slidingGroup: cabin.slidingGroup,
    slideBaseX: cabin.slideBaseX,
    slideMax: cabin.slideMax,
    barrierPivot: null,
    barrierMode: 'none',
    setSignal: signal.setSignal,
    serviceFrontZ: cabinD / 2 + 0.90,
  };
}

// ============================================================================
// V5: POS PEJALAN KAKI & PARKIR + TRIPOD TURNSTILE (pedestrianPost)
// ============================================================================
export function buildPedestrianPost(mats, accentHex, postNumber) {
  const root = new THREE.Group();
  root.name = 'pedestrianPost';

  const baseH = 0.12;
  const cabinW = 1.50;
  const cabinD = 1.50;
  const cabinH = 2.40;
  const padT = 0.024; // pelat lantai koridor turnstile di sisi +X, menapak tepat di y = 0
  const postLabel = `POS ${String(postNumber).padStart(2, '0')}`;

  // 1. Alas beton kios + pelat koridor pejalan kaki sisi +X (menapak tepat di y = 0)
  const baseGrp = new THREE.Group();
  baseGrp.name = 'basePlatform';
  baseGrp.add(nm('kioskBase', at(rbox(1.72, baseH, 1.72, mats.concrete, BEVEL_PRESET.concrete), 0, baseH / 2, 0)));
  baseGrp.add(nm('walkwayPad', at(rbox(1.36, padT, 1.72, mats.concrete, { bevel: 0.006 }), 0.86 + 0.68, padT / 2, 0)));
  // Garis panduan kuning di lantai koridor pejalan kaki
  baseGrp.add(nm('walkwayStripe', at(rbox(0.46, 0.004, 1.54, mats.safetyYel, { bevel: 0 }), 1.56, padT + 0.002, 0)));
  mergeStaticByMaterial(baseGrp, 'basePlatform', { recursive: true });
  root.add(baseGrp);

  // 2. Kios mungil berongga + interior kompak
  const cabin = buildHollowBoxCabin({
    w: cabinW, d: cabinD, h: cabinH, floorY: baseH, mats,
    doorSide: 'back', sillH: 0.96, winTopH: 2.02,
  });
  root.add(cabin.cabinGroup);
  root.add(buildBoothInterior(cabinW, cabinD, cabin.innerFloorY, cabin.ceilingY, mats));

  // 3. Atap datar overhang modern + fasia aksen + lampu bawah overhang + papan POS
  const roofW = 1.94;
  const roofD = 1.94;
  const roofY = baseH + cabinH;
  const roofGrp = new THREE.Group();
  roofGrp.name = 'roofCanopy';
  roofGrp.add(nm('roofDeck', at(rbox(roofW - 0.06, 0.07, roofD - 0.06, mats.roofLight, BEVEL_PRESET.plate), 0, roofY + 0.16, 0)));
  roofGrp.add(nm('roofFascia', at(rbox(roofW, 0.18, roofD, mats.accent, BEVEL_PRESET.plate), 0, roofY + 0.09, 0)));
  roofGrp.add(nm('roofSoffit', at(rbox(roofW - 0.04, 0.03, roofD - 0.04, mats.panelWhite, { bevel: 0 }), 0, roofY + 0.015, 0)));
  roofGrp.add(nm('canopyLedFrame', at(rbox(0.46, 0.022, 0.10, mats.frameDark, { bevel: 0.004 }), 0, roofY - 0.01, roofD / 2 - 0.11)));
  roofGrp.add(nm('canopyLedLens', at(rbox(0.40, 0.010, 0.07, mats.ledWhite, { bevel: 0 }), 0, roofY - 0.022, roofD / 2 - 0.11)));
  mergeStaticByMaterial(roofGrp, 'roofCanopy', { recursive: true });
  root.add(roofGrp);

  const sign = makeSignPlate(1.06, 0.24, { accentHex, topText: 'AKSES STAF / PEJALAN', mainText: postLabel, mats });
  sign.position.set(0, roofY + 0.10, roofD / 2 + 0.013);
  root.add(sign);

  // 4. Unit Tripod Turnstile + Pagar Pengarah Stainless di sisi +X (menapak padT = 0,024 m)
  const tsX = 1.08;
  const tsW = 0.28;
  const tsH = 0.96;
  const tsD = 1.12;
  const tsGrp = new THREE.Group();
  tsGrp.name = 'turnstileStatic';

  // Bodi trapezoid stainless turnstile + pelat dasar berbaut
  tsGrp.add(nm('turnstileBase', at(rbox(tsW + 0.06, 0.022, tsD + 0.06, mats.darkSteel, BEVEL_PRESET.steel), tsX, padT + 0.011, 0)));
  tsGrp.add(nm('turnstileBody', at(rbox(tsW, tsH - 0.06, tsD, mats.stainless, BEVEL_PRESET.plate), tsX, padT + 0.022 + (tsH - 0.06) / 2, 0)));
  tsGrp.add(nm('turnstileTop', at(rbox(tsW + 0.02, 0.042, tsD + 0.02, mats.frameDark, BEVEL_PRESET.plate), tsX, padT + tsH - 0.015, 0)));
  // Pembaca kartu RFID di atas bodi turnstile
  tsGrp.add(nm('turnstileReader', at(rbox(0.14, 0.016, 0.18, mats.darkSteel, { bevel: 0.003 }), tsX, padT + tsH + 0.014, 0.34)));

  // Pagar pengarah stainless di sisi luar koridor (x = +1,90 m, lebar koridor bersih ~0,62 m)
  const railX = 1.90;
  const railH = 0.92;
  const postZs = [-0.66, 0, 0.66];
  for (const pz of postZs) {
    tsGrp.add(nm('railBasePlate', at(cyl(0.065, 0.070, 0.02, mats.darkSteel), railX, padT + 0.01, pz)));
    tsGrp.add(nm('railPost', at(cyl(0.022, 0.022, railH - 0.02, mats.stainless), railX, padT + 0.02 + (railH - 0.02) / 2, pz)));
  }
  tsGrp.add(pipeBetween(
    new THREE.Vector3(railX, padT + railH, -0.66),
    new THREE.Vector3(railX, padT + railH, 0.66),
    0.022, mats.stainless, 'guideRailTop'
  ));
  tsGrp.add(pipeBetween(
    new THREE.Vector3(railX, padT + 0.50, -0.66),
    new THREE.Vector3(railX, padT + 0.50, 0.66),
    0.018, mats.stainless, 'guideRailMid'
  ));
  mergeStaticByMaterial(tsGrp, 'turnstileStatic', { recursive: true });
  root.add(tsGrp);

  // Lampu LED indikator akses di muka depan (+Z) turnstile (terkalibrasi WebGPU R-LOOK-01)
  const accessMat = new THREE.MeshStandardMaterial({
    color: 0xc92626,
    emissive: 0xe63946,
    emissiveIntensity: 0.80,
    roughness: 0.22,
    metalness: 0.08,
  });
  accessMat.userData.noMerge = true;
  const accessLed = at(rbox(0.14, 0.07, 0.016, accessMat, { bevel: 0.003 }), tsX, padT + tsH - 0.14, tsD / 2 + 0.010);
  root.add(nm('turnstileLed', accessLed));

  const setSignal = (v) => {
    const isGreen = v >= 0.5;
    accessMat.color.setHex(isGreen ? 0x16803c : 0xc92626);
    accessMat.emissive.setHex(isGreen ? 0x22c55e : 0xe63946);
    accessMat.emissiveIntensity = 0.80;
  };

  // Rotor Tripod Turnstile (3 lengan stainless 120° pada poros miring 45° — 1 lengan horizontal +X!)
  const hubMount = new THREE.Group();
  hubMount.name = 'turnstileHubMount';
  hubMount.position.set(tsX + tsW / 2 + 0.01, padT + 0.78, 0);
  hubMount.rotation.z = -Math.PI / 4; // poros lokal +X miring 45° ke kanan-bawah

  const rotorPivot = new THREE.Group();
  rotorPivot.name = 'turnstileUnit';
  const hubDrum = cyl(0.068, 0.076, 0.11, mats.darkSteel);
  hubDrum.rotation.z = Math.PI / 2;
  rotorPivot.add(nm('turnstileHub', hubDrum));

  const armLen = 0.52;
  const coneCos = Math.SQRT1_2; // cos(45°)
  const coneSin = Math.SQRT1_2; // sin(45°)
  for (let i = 0; i < 3; i++) {
    const phi = (i * Math.PI * 2) / 3;
    const tip = new THREE.Vector3(
      coneCos * armLen,
      coneSin * Math.cos(phi) * armLen,
      coneSin * Math.sin(phi) * armLen
    );
    rotorPivot.add(pipeBetween(new THREE.Vector3(0.02, 0, 0), tip, 0.018, mats.stainless, 'turnstileArm'));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.019, 14, 10), mats.darkSteel);
    cap.position.copy(tip);
    rotorPivot.add(nm('turnstileArmCap', cap));
  }
  mergeStaticByMaterial(rotorPivot, 'turnstileUnit', { recursive: true });
  hubMount.add(rotorPivot);
  root.add(hubMount);

  return {
    root,
    doorPivot: cabin.doorPivot,
    slidingGroup: cabin.slidingGroup,
    slideBaseX: cabin.slideBaseX,
    slideMax: cabin.slideMax,
    barrierPivot: rotorPivot,
    barrierMode: 'turnstile',
    setSignal,
    serviceFrontZ: roofD / 2 + 0.45,
  };
}
