/* ============================================================================
 * KARTU ASET — Eco-Hopper Anti-Debu (Dust-Controlled Bulk Reception Hopper)
 * ----------------------------------------------------------------------------
 * Kode QC   : H
 * Kategori  : alat/eco-hopper
 * Sumber    : 📐 REF-001 SAMSON Eco Hopper (AUMUND Group — seri EH 6 / 7.5 / 9,
 *                sudut corong 50°, balok V-terbalik Flex-Flap, 3 filter baghouse
 *                reverse-jet + kipas hisap, tudung angin berusuk & kisi benturan,
 *                4 bogie ban kembar / bogie rel / statis, kabin kaca miring)
 *             📐 REF-002 standar ruang kolong truk (≥ 4,5 m), katup clamshell,
 *                dan telescopic loading spout (1,0–2,5 m/menit)
 *             👤 konvensi arah dermaga §60 (+X sejajar dermaga, +Z laut, -Z darat)
 *             ❓ posisi kabin & tangga di sisi darat (-Z), elevasi conveyor 1,2 m,
 *                detail ukuran kotak filter & kipas
 * Orientasi : lintasan truk & gerak geser sepanjang X, sisi laut +Z, sisi darat -Z,
 *             alas roda/pelat tepat di y = 0
 * Parameter : sizeClass (EH 6 / EH 7.5 / EH 9), mobility (tyre / rail / static),
 *             dischargeMode (truck / conveyor), color (Biru / Kuning / Oranye),
 *             operatorCabin (boolean)
 * Joint     : flexFlap (0..55°), dischargeGate (0..45°), spoutExtend (0..1,8 m),
 *             travel (-5..+5 m), trafficLight (0..1)
 * Socket    : intakeMouth (grain_intake), dischargeChute (grain_drop, dinamis),
 *             underBay (truck_lane), railContactSea & railContactLand (rail_track)
 * Pakai ulang: createAnchorBolt (fasteners.js), submodul undercarriage.js & mechanisms.js
 * ============================================================================ */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { rbox, cyl, extrude, ibeam, pipeBetween, gussetPlate, applyBoxUV, BEVEL_PRESET, at, nm, shadowAll, canvasTexture, mergeStaticByMaterial } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { buildUndercarriage } from './undercarriage.js';
import { buildFlexFlap, buildDischargeUnit } from './mechanisms.js';

const SIZES = {
  'EH 6': 6.0,   // 📐 SAMSON EH 6 (grab 1–12 m³)
  'EH 7.5': 7.5, // 📐 SAMSON EH 7.5 (grab 7–24 m³)
  'EH 9': 9.0,   // 📐 SAMSON EH 9 (grab 19–37 m³)
};

const HOPPER_COLORS = {
  Biru: '#215387',   // 📐 warna korporat AUMUND/SAMSON (biru baja industri natural)
  Kuning: '#d49e15', // 📐 warna keselamatan alat berat realistis
  Oranye: '#cc671b', // 📐 warna industri pelabuhan realistis
};

// Piramida/prisma segi empat terpancung berongga (watertight, tebal dinding nyata wallT).
function buildHollowFrustum(wBot, wTop, h, wallT, outerMat, innerMat, namePrefix) {
  const g = new THREE.Group();
  const aO = wBot / 2;
  const bO = wTop / 2;
  const aI = Math.max(0.15, aO - wallT);
  const bI = Math.max(0.15, bO - wallT);

  const outerPos = [];
  const innerPos = [];
  const pushQuad = (arr, p0, p1, p2, p3) => {
    arr.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
  };

  const ring = (r, y) => [
    [-r, y, +r],
    [+r, y, +r],
    [+r, y, -r],
    [-r, y, -r],
  ];
  const oBot = ring(aO, 0);
  const oTop = ring(bO, h);
  const iBot = ring(aI, 0);
  const iTop = ring(bI, h);

  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushQuad(outerPos, oBot[i], oBot[j], oTop[j], oTop[i]);
    pushQuad(innerPos, iBot[j], iBot[i], iTop[i], iTop[j]);
    pushQuad(outerPos, oTop[i], oTop[j], iTop[j], iTop[i]);
    pushQuad(outerPos, iBot[i], iBot[j], oBot[j], oBot[i]);
  }

  const makeMesh = (arr, mat, nmStr) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    geo.computeVertexNormals();
    applyBoxUV(geo, mat.userData?.uvScale ?? 2.4);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return nm(nmStr, m);
  };

  g.add(makeMesh(outerPos, outerMat, `${namePrefix}Outer`));
  g.add(makeMesh(innerPos, innerMat, `${namePrefix}Inner`));
  return g;
}

// Helper InstancedMesh untuk komponen berulang agar hemat draw call (R-PERF-01).
function makeInstanced(geo, mat, matrices, name) {
  const im = new THREE.InstancedMesh(geo, mat, matrices.length);
  for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  im.castShadow = true;
  im.receiveShadow = true;
  return nm(name, im);
}

// Helper balok diagonal dari titik A ke titik B (R-MATE-01).
function strutBetween(a, b, thickness, mat, name) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = rbox(thickness, len, thickness, mat, BEVEL_PRESET.steel);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return nm(name, mesh);
}

// Rumah kipas sentrifugal (bentuk keong/volute melengkung + motor penggerak silinder, 📐 REF-001).
function buildCentrifugalFan(matHouse, matMotor) {
  const fg = new THREE.Group();
  // Profil 2D keong sentrifugal di bidang XY (lebar ~0,56 m, tinggi ~0,54 m), extrude sepanjang Z (tebal 0,34 m)
  const s = new THREE.Shape();
  const cx = 0, cy = 0.28;
  const pts = 32;
  for (let i = 0; i <= pts; i++) {
    const t = i / pts;
    const ang = -Math.PI * 0.15 + t * Math.PI * 1.65;
    const rad = 0.19 + t * 0.11;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  // Leher keluaran vertikal ke atas menyambung ke cerobong udara bersih
  s.lineTo(0.18, 0.56);
  s.lineTo(0.30, 0.56);
  s.lineTo(0.30, 0.22);
  s.closePath();

  const volute = extrude(s, 0.34, matHouse, { bevel: 0.012, curveSegments: 8, bevelSegments: 3 });
  volute.geometry.translate(0, 0, -0.17);
  fg.add(nm('extractorFanBox', volute));

  // Motor listrik silinder di sisi samping rumah keong + kaki dudukan
  const motor = cyl(0.125, 0.125, 0.28, matMotor, 14);
  motor.rotation.x = Math.PI / 2;
  fg.add(nm('extractorFanMotor', at(motor, 0.0, 0.28, -0.29)));
  fg.add(nm('extractorFanBase', at(rbox(0.46, 0.06, 0.42, matHouse, BEVEL_PRESET.plate), 0.04, 0.03, -0.02)));
  return fg;
}

// Tekstur kisi ventilasi unit AC kabin (prosedural Canvas2D).
function acGrilleTexture() {
  return canvasTexture(256, 192, (c, w, h) => {
    c.fillStyle = '#aeb4ba';
    c.fillRect(0, 0, w, h);
    // Kisi kipas bundar sebelah kanan
    c.fillStyle = '#24282d';
    c.beginPath();
    c.arc(w * 0.66, h * 0.52, h * 0.34, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#6c737b';
    c.lineWidth = 4;
    for (const r of [0.12, 0.22, 0.32]) {
      c.beginPath();
      c.arc(w * 0.66, h * 0.52, h * r, 0, Math.PI * 2);
      c.stroke();
    }
    // Kisi louver kiri
    c.fillStyle = '#3b4046';
    for (let y = 26; y < h - 24; y += 14) {
      c.fillRect(18, y, w * 0.28, 6);
    }
  });
}

// Pita keselamatan kuning-hitam datar (R-ART-01).
function hazardTexture() {
  const t = canvasTexture(256, 64, (c, w, h) => {
    c.fillStyle = '#dfa60c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1b1c1e';
    for (let x = -h; x < w + h; x += 64) {
      c.beginPath();
      c.moveTo(x, h);
      c.lineTo(x + 32, h);
      c.lineTo(x + 32 + h, 0);
      c.lineTo(x + h, 0);
      c.fill();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// Bangun 1 unit kotak filter baghouse reverse-jet + kipas sentrifugal + pipa pulse-jet (📐 REF-001).
// Lokal: menempel pada bidang z = 0, menonjol ke +Z sejauh filterD (0,88 m) — sepenuhnya di dalam tepi dalam platform!
function buildBaghouseUnit(width, filterD, bodyMat, idx) {
  const g = new THREE.Group();
  g.name = `baghouseFilter_${idx}`;

  const h = 2.05; // ❓ asumsi tinggi kotak filter
  const d = filterD;
  const body = rbox(width, h, d, bodyMat, BEVEL_PRESET.structural);
  body.position.set(0, h / 2, d / 2);
  g.add(nm('filterHousing', body));

  // Tutup atas berflens + header tangki udara tekan berkubah (reverse-jet pulse manifold) + 3 pipa injeksi
  g.add(nm('filterTopCap', at(rbox(width + 0.08, 0.085, d + 0.08, M.darkSteel, BEVEL_PRESET.steel), 0, h + 0.042, d / 2)));
  const tankLen = width * 0.56;
  const tankX = -width * 0.16;
  const tankY = h + 0.25;
  const tankZ = d * 0.36;
  const tank = cyl(0.105, 0.105, tankLen, M.steel, 16);
  tank.rotation.z = Math.PI / 2;
  g.add(nm('pulseAirHeader', at(tank, tankX, tankY, tankZ)));
  // Tutup kubah di kedua ujung tabung udara tekan + 2 dudukan sadel + 3 pipa vertikal pulse-jet
  for (const sx of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 8), M.steel);
    cap.scale.set(0.65, 1, 1);
    g.add(nm('pulseAirCap', at(cap, tankX + sx * (tankLen / 2), tankY, tankZ)));
    g.add(nm('pulseAirStand', at(rbox(0.06, 0.16, 0.14, M.darkSteel, BEVEL_PRESET.plate), tankX + sx * (tankLen * 0.34), h + 0.12, tankZ)));
  }
  for (const f of [-0.30, 0, 0.30]) {
    g.add(nm('pulseJetPipe', at(cyl(0.022, 0.022, 0.16, M.darkSteel, 8), tankX + f * tankLen, h + 0.14, tankZ + 0.11)));
  }

  // Kipas hisap sentrifugal berbentuk rumah keong + saluran hisap miring + cerobong udara bersih + topi hujan
  const fanX = width * 0.26;
  const fan = buildCentrifugalFan(M.darkSteel, M.steel);
  fan.position.set(fanX, h + 0.08, d * 0.54);
  g.add(fan);

  const duct = cyl(0.13, 0.15, 0.42, M.steel, 14);
  duct.rotation.z = Math.PI / 2;
  g.add(nm('extractorDuct', at(duct, fanX - 0.32, h + 0.36, d * 0.54)));
  g.add(nm('exhaustStack', at(cyl(0.14, 0.16, 0.56, M.darkSteel, 16), fanX + 0.22, h + 0.88, d * 0.54)));
  g.add(nm('exhaustWeatherCap', at(cyl(0.04, 0.25, 0.11, M.steel, 16), fanX + 0.22, h + 1.24, d * 0.54)));

  // 2 Pintu servis inspeksi kantong filter berlapis (R-ART-01) lengkap dengan engsel & tuas penjepit
  const doorW = Math.min(0.92, width * 0.36);
  const doorH = 1.22;
  for (const sx of [-1, 1]) {
    const dx = sx * (width * 0.24);
    g.add(nm('filterDoorFrame', at(rbox(doorW + 0.06, doorH + 0.06, 0.036, M.darkSteel, BEVEL_PRESET.plate), dx, h * 0.52, d + 0.012)));
    g.add(nm('filterDoorPanel', at(rbox(doorW - 0.04, doorH - 0.04, 0.024, M.steel, BEVEL_PRESET.plate), dx, h * 0.52, d + 0.026)));
    // 2 engsel kecil di sisi luar & 2 tuas kunci di sisi dalam pintu (tetap di dalam z <= d + 0,048 → 0 sentuh platform!)
    for (const sy of [-0.34, 0.34]) {
      const hinge = cyl(0.014, 0.014, 0.09, M.darkSteel, 8);
      g.add(nm('filterDoorHinge', at(hinge, dx + sx * (doorW / 2 - 0.01), h * 0.52 + sy * doorH, d + 0.035)));
      g.add(nm('filterDoorLatch', at(rbox(0.07, 0.026, 0.022, M.safetyYel, BEVEL_PRESET.plate), dx - sx * (doorW / 2 - 0.06), h * 0.52 + sy * doorH, d + 0.040)));
    }
  }

  // 2 Konsol siku baja + pelat gusset menopang kotak filter ke rangka seksi corong (tetap di dalam z <= d - 0,08)
  for (const sx of [-1, 1]) {
    const bx = sx * (width * 0.36);
    g.add(strutBetween(new THREE.Vector3(bx, -0.68, 0.03), new THREE.Vector3(bx, 0.02, d - 0.10), 0.10, M.darkSteel, 'filterSupportBracket'));
  }

  return mergeStaticByMaterial(g, 'baghouseFilter');
}

// Bangun kabin operator di sisi darat (-Z) dengan kaca depan miring, atap miring + visor, bingkai karet (📐 REF-001).
function buildOperatorCabin(bodyMat, dim) {
  const g = new THREE.Group();
  g.name = 'operatorCabin';

  const w = dim.cabW; // 1,95 m
  const h = 2.35;     // 2,35 m
  const d = dim.cabD; // 1,62 m
  const frontOverhang = 0.26;
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x264457,
    roughness: 0.08,
    metalness: 0.32,
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 0.72,
  });

  // Lantai pelat baja bawah ber-bevel struktural
  g.add(nm('cabinFloor', at(rbox(w + 0.08, 0.14, d + 0.10, M.darkSteel, BEVEL_PRESET.steel), 0, 0.07, 0)));

  // Atap miring membuang air hujan ke belakang + visor pelindung silau menjorok di atas kaca depan (❓ asumsi realistis)
  const roofShape = new THREE.Shape();
  const zBack = -(d / 2 + 0.08);
  const zFront = d / 2 + frontOverhang + 0.16;
  roofShape.moveTo(zBack, h - 0.14);
  roofShape.lineTo(zFront, h - 0.14);
  roofShape.lineTo(zFront, h + 0.04);
  roofShape.lineTo(zBack, h - 0.04);
  roofShape.closePath();
  const roof = extrude(roofShape, w + 0.10, bodyMat, { bevel: 0.015, curveSegments: 4 });
  roof.geometry.translate(0, 0, -(w + 0.10) / 2);
  roof.rotation.y = -Math.PI / 2; // lokal X (z) → +Z, lokal Z (lebar) → X
  g.add(nm('cabinRoof', roof));

  // Dinding bawah padat (parapet) ber-bevel lembut
  const wallH = 0.92;
  g.add(nm('cabinLowerWall', at(rbox(w, wallH, d, bodyMat, BEVEL_PRESET.structural), 0, 0.14 + wallH / 2, 0)));

  const winY = 0.14 + wallH;
  const winTopY = h - 0.14;
  const winH = winTopY - winY;

  for (const sx of [-1, 1]) {
    g.add(nm('cabinCornerPost', at(rbox(0.13, winH, 0.13, M.darkSteel, BEVEL_PRESET.steel), sx * (w / 2 - 0.065), winY + winH / 2, -d / 2 + 0.065)));
  }
  g.add(nm('cabinRearWall', at(rbox(w - 0.14, winH, 0.10, bodyMat, BEVEL_PRESET.steel), 0, winY + winH / 2, -d / 2 + 0.05)));

  // Unit AC kabin lengkap dengan kisi ventilasi kipas (R-ART-01)
  g.add(nm('cabinAcUnit', at(rbox(0.68, 0.52, 0.28, M.steel, BEVEL_PRESET.steel), -0.32, 1.32, -d / 2 - 0.14)));
  const acGrille = new THREE.Mesh(
    new THREE.PlaneGeometry(0.60, 0.44),
    new THREE.MeshStandardMaterial({ map: acGrilleTexture(), roughness: 0.6, metalness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  acGrille.position.set(-0.32, 1.32, -d / 2 - 0.283);
  acGrille.rotation.y = Math.PI;
  g.add(nm('cabinAcGrille', acGrille));

  const zFrontBot = d / 2 - 0.05;
  const zFrontTop = d / 2 + frontOverhang - 0.05;
  for (const sx of [-1, 1]) {
    g.add(
      strutBetween(
        new THREE.Vector3(sx * (w / 2 - 0.065), winY, zFrontBot),
        new THREE.Vector3(sx * (w / 2 - 0.065), winTopY, zFrontTop),
        0.11,
        M.darkSteel,
        'cabinFrontPost'
      )
    );
  }
  g.add(strutBetween(new THREE.Vector3(0, winY, zFrontBot), new THREE.Vector3(0, winTopY, zFrontTop), 0.055, M.darkSteel, 'cabinMullion'));
  g.add(nm('cabinWindowSill', at(rbox(w - 0.06, 0.065, 0.16, M.darkSteel, BEVEL_PRESET.steel), 0, winY + 0.032, zFrontBot + 0.01)));

  // Kaca depan miring + bingkai karet seal (articulation §34)
  const tiltAngle = Math.atan2(frontOverhang, winH);
  const frontGlassH = Math.hypot(winH, frontOverhang) - 0.08;
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, frontGlassH, 0.028), glassMat);
  frontGlass.position.set(0, (winY + winTopY) / 2, (zFrontBot + zFrontTop) / 2 - 0.02);
  frontGlass.rotation.x = tiltAngle;
  g.add(nm('cabinFrontGlass', frontGlass));

  // Bingkai karet tipis keliling kaca samping
  for (const sx of [-1, 1]) {
    const gx = sx * (w / 2 - 0.06);
    g.add(nm('cabinSideGlass', at(new THREE.Mesh(new THREE.BoxGeometry(0.028, winH - 0.14, d - 0.28), glassMat), gx, winY + winH / 2, 0)));
    g.add(nm('cabinWindowGasket', at(rbox(0.05, 0.04, d - 0.22, M.rubber, BEVEL_PRESET.plate), gx, winY + 0.05, 0)));
    g.add(nm('cabinWindowGasket', at(rbox(0.05, 0.04, d - 0.22, M.rubber, BEVEL_PRESET.plate), gx, winTopY - 0.05, 0)));
  }

  // --- Penopang struktural kabin (R-MATE-01: 0 ujung menggantung!) ---
  const zPortalLocal = -dim.halfSpan - dim.cabZ;
  const cantLen = zPortalLocal - (-d / 2 + 0.08);
  const cantMidZ = (zPortalLocal + (-d / 2 + 0.08)) / 2;
  const cantY = -0.07;

  for (const sx of [-1, 1]) {
    const lx = sx * (w / 2 - 0.20);
    g.add(nm('cabinCantileverBeam', at(rbox(0.14, 0.16, cantLen, M.darkSteel, BEVEL_PRESET.steel), lx, cantY, cantMidZ)));

    if (sx < 0) {
      const colLocalX = -dim.halfSpan - dim.cabX;
      g.add(
        strutBetween(
          new THREE.Vector3(colLocalX, -1.25, zPortalLocal),
          new THREE.Vector3(lx, cantY - 0.02, -d / 2 + 0.22),
          0.12,
          M.darkSteel,
          'cabinSupportBracket'
        )
      );
    } else {
      const worldX = dim.cabX + lx;
      const braceLocalY = dim.yBraceAt(worldX) - (dim.portalBeamY - 0.02);
      g.add(
        strutBetween(
          new THREE.Vector3(lx, braceLocalY, zPortalLocal),
          new THREE.Vector3(lx, cantY - 0.02, -d / 2 + 0.22),
          0.12,
          M.darkSteel,
          'cabinSupportBracket'
        )
      );
    }
  }
  return mergeStaticByMaterial(g, 'operatorCabin');
}

// Bangun tangga akses miring 2 tingkat sepenuhnya DI LUAR tepi platform (-Z) menuju bukaan pintu pagar resmi!
// Semua konsol menancap presisi ke portalLongBeam & portalBracing; semua ujung pegangan bertemu tiang sudut (0 melayang!).
function buildAccessStair(dim, hasCabin) {
  const g = new THREE.Group();
  g.name = 'accessStair';

  const { outerFilter, portalBeamY, yConeTop, stairEntryX, midLeftX, midRightX } = dim;
  const stairW = 0.84;
  const railH = 1.05; // tinggi pagar seragam untuk tangga & bordes agar sambungan mulus
  const zTopFlight = -outerFilter - 0.48;
  const zBotFlight = -outerFilter - 1.42;
  const xBotStart = stairEntryX;
  const xTopEnd = stairEntryX;

  const stepMats = [];
  const postMats = [];
  const dummy = new THREE.Object3D();

  const pushPost = (x, yBot, z, h = railH) => {
    dummy.position.set(x, yBot + h / 2, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    postMats.push(dummy.matrix.clone());
  };

  const addFlight = (x0, y0, z0, x1, y1, z1, h0 = railH, h1 = railH) => {
    const dy = y1 - y0;
    const dx = x1 - x0;
    const nSteps = Math.max(8, Math.round(dy / 0.26));

    for (const sz of [-1, 1]) {
      const offZ = sz * (stairW / 2);
      g.add(strutBetween(new THREE.Vector3(x0, y0, z0 + offZ), new THREE.Vector3(x1, y1, z1 + offZ), 0.11, M.darkSteel, 'stairStringer'));
      g.add(pipeBetween(new THREE.Vector3(x0, y0 + h0, z0 + offZ), new THREE.Vector3(x1, y1 + h1, z1 + offZ), 0.022, M.safetyYel, 'stairHandrail', 8));
      g.add(pipeBetween(new THREE.Vector3(x0, y0 + h0 * 0.52, z0 + offZ), new THREE.Vector3(x1, y1 + h1 * 0.52, z1 + offZ), 0.016, M.safetyYel, 'stairHandrail', 6));
      // Tiang wajib di ujung awal (f = 0) dan ujung akhir (f = 1) tangga agar 0 pegangan nanggung!
      pushPost(x0, y0, z0 + offZ, h0);
      pushPost(x1, y1, z1 + offZ, h1);
    }

    for (let i = 1; i < nSteps; i++) {
      const f = i / nSteps;
      const sx = x0 + dx * f;
      const sy = y0 + dy * f;
      dummy.position.set(sx, sy, z0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stepMats.push(dummy.matrix.clone());

      if (i % 4 === 0) {
        const hh = h0 + (h1 - h0) * f;
        for (const sz of [-1, 1]) pushPost(sx, sy, z0 + sz * (stairW / 2), hh);
      }
    }
  };

  // Tingkat 1: lantai dermaga (y = 0,05) naik ke bordes tengah (y = portalBeamY)
  addFlight(xBotStart, 0.05, zBotFlight, midRightX, portalBeamY, zBotFlight, railH, railH);
  g.add(nm('stairFootPlate', at(rbox(0.54, 0.06, stairW + 0.24, M.darkSteel, { bevel: 0.01, seg: 1 }), xBotStart, 0.03, zBotFlight)));

  // Bordes tengah di x ∈ [midLeftX..midRightX], menghubungkan tangga 1, tangga 2, dan pintu samping kabin
  const midW = midRightX - midLeftX;
  const midX = (midLeftX + midRightX) / 2;
  const midZMin = zBotFlight - stairW / 2 - 0.04;
  const midZMax = -dim.halfSpan - dim.colW / 2 - 0.04;
  const midD = midZMax - midZMin;
  const midZ = (midZMin + midZMax) / 2;

  g.add(nm('stairMidLanding', at(rbox(midW, 0.10, midD, M.grating, BEVEL_PRESET.steel), midX, portalBeamY - 0.05, midZ)));

  // Penopang struktural bordes tengah (R-MATE-01: 0 besi menggantung!):
  const cantZEnd = -dim.halfSpan;
  const cantLen = cantZEnd - (midZMin + 0.08);
  const cantMidZ = (cantZEnd + (midZMin + 0.08)) / 2;
  for (const bx of [midLeftX + 0.16, midRightX - 0.16]) {
    g.add(nm('landingCantileverBeam', at(rbox(0.12, 0.16, cantLen, M.darkSteel, BEVEL_PRESET.steel), bx, portalBeamY - 0.14, cantMidZ)));
    g.add(
      strutBetween(
        new THREE.Vector3(bx, dim.yBraceAt(bx), -dim.halfSpan),
        new THREE.Vector3(bx, portalBeamY - 0.14, midZMin + 0.18),
        0.11,
        M.darkSteel,
        'landingBracket'
      )
    );
  }

  // Helper segmen pagar pipa bulat bordes lengkap dengan 2 tiang ujungnya (dijamin 0 ujung pagar melayang!)
  const addLandingRail = (x0, z0, x1, z1, yBase = portalBeamY, h = railH) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.04) return;
    g.add(pipeBetween(new THREE.Vector3(x0, yBase + h, z0), new THREE.Vector3(x1, yBase + h, z1), 0.022, M.safetyYel, 'landingRail', 8));
    g.add(pipeBetween(new THREE.Vector3(x0, yBase + h * 0.52, z0), new THREE.Vector3(x1, yBase + h * 0.52, z1), 0.016, M.safetyYel, 'landingRail', 6));
    pushPost(x0, yBase, z0, h);
    pushPost(x1, yBase, z1, h);
  };

  // Pagar bordes tengah yang menyambung rapat dengan ujung pegangan tangga 1 & 2:
  const xL = midLeftX + 0.04;
  const xR = midRightX; // tepat bertemu ujung atas tangga 1 & ujung bawah tangga 2!
  const zBack = midZMin + 0.04; // tepat sejajar sisi -Z tangga 1
  const zFront = midZMax - 0.04;

  // Sisi belakang (-Z) & sisi depan (+Z) penuh dari xL ke xR
  addLandingRail(xL, zBack, xR, zBack);
  addLandingRail(xL, zFront, xR, zFront);
  // Sisi kanan (+X): tutup celah antara tangga 1 & tangga 2, serta dari tangga 2 ke sisi depan (+Z)
  addLandingRail(xR, zBotFlight + stairW / 2, xR, zTopFlight - stairW / 2);
  addLandingRail(xR, zTopFlight + stairW / 2, xR, zFront);
  // Sisi kiri (-X): penuh bila tanpa kabin; bila ada kabin, tutup sisi belakang hingga tepi kabin (pintu masuk kabin tetap terbuka!)
  if (!hasCabin) {
    addLandingRail(xL, zBack, xL, zFront);
  } else {
    const zCabBack = dim.cabZ - dim.cabD / 2;
    if (zCabBack > zBack + 0.10) addLandingRail(xL, zBack, xL, zCabBack);
  }

  // Tingkat 2: bordes tengah (y = portalBeamY) naik ke pelat pendaratan atas (y = yConeTop, tinggi pagar bertemu 1,10 m platform!)
  const platRailH = 1.10;
  addFlight(midRightX, portalBeamY, zTopFlight, xTopEnd - 0.52, yConeTop, zTopFlight, railH, platRailH);

  // Pelat pendaratan atas (top landing tab) menempel tepat di bibir luar platform (z = -outerFilter) di depan bukaan pintu!
  const tabW = 1.04;
  const tabD = 0.96;
  const tabZ = -outerFilter - tabD / 2;
  g.add(nm('stairTopLanding', at(rbox(tabW, 0.09, tabD, M.grating, BEVEL_PRESET.steel), xTopEnd, yConeTop - 0.045, tabZ)));
  // 2 balok kantilever horizontal menancap langsung ke portalRingBeam (-halfSpan, y = yConeTop - 0,17) → tepat di bawah lantai platform!
  const topCantZ0 = -outerFilter - tabD + 0.10;
  const topCantZ1 = -dim.halfSpan;
  const topCantLen = topCantZ1 - topCantZ0;
  for (const sx of [-1, 1]) {
    g.add(
      nm(
        'landingCantileverBeam',
        at(rbox(0.11, 0.14, topCantLen, M.darkSteel, BEVEL_PRESET.steel), xTopEnd + sx * (tabW / 2 - 0.14), yConeTop - 0.17, (topCantZ0 + topCantZ1) / 2)
      )
    );
  }
  // Pagar pelat pendaratan atas menyambung rapat dari ujung tangga 2 ke tiang sudut dan ke kusen bukaan platform!
  const txL = xTopEnd - tabW / 2;
  const txR = xTopEnd + tabW / 2 - 0.04;
  const tzBack = -outerFilter - tabD + 0.04;
  const tzJoin = -outerFilter - 0.04;
  addLandingRail(txL, tzBack, txR, tzBack, yConeTop, platRailH);
  addLandingRail(txR, tzBack, txR, tzJoin, yConeTop, platRailH);

  mergeStaticByMaterial(g, 'accessStair');
  const treadGeo = applyBoxUV(new RoundedBoxGeometry(0.28, 0.04, stairW - 0.08, 1, 0.006), 0.55);
  g.add(makeInstanced(treadGeo, M.grating, stepMats, 'stairTread'));
  g.add(makeInstanced(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 10), M.safetyYel, postMats, 'stairRailPost'));

  return g;
}

export default {
  id: 'ecoHopper',
  code: 'H',
  icon: 'filter',
  label: 'Eco-hopper anti-debu',
  presets: {
    'SAMSON EH 7.5 (Ban · Truk)': {
      sizeClass: 'EH 7.5',
      mobility: 'tyre',
      dischargeMode: 'truck',
      color: 'Biru',
      operatorCabin: true,
    },
    'SAMSON EH 7.5 (Rel · Conveyor)': {
      sizeClass: 'EH 7.5',
      mobility: 'rail',
      dischargeMode: 'conveyor',
      color: 'Biru',
      operatorCabin: true,
    },
    'SAMSON EH 6 (Kecil · Tongkang)': {
      sizeClass: 'EH 6',
      mobility: 'tyre',
      dischargeMode: 'truck',
      color: 'Kuning',
      operatorCabin: false,
    },
    'SAMSON EH 9 (Besar · Panamax)': {
      sizeClass: 'EH 9',
      mobility: 'rail',
      dischargeMode: 'conveyor',
      color: 'Oranye',
      operatorCabin: true,
    },
  },
  params: {
    sizeClass: { label: 'Kelas ukuran', value: 'EH 7.5', options: Object.keys(SIZES) },
    mobility: {
      label: 'Sistem kaki',
      value: 'tyre',
      options: { 'Ban karet': 'tyre', 'Roda rel': 'rail', Statis: 'static' },
    },
    dischargeMode: {
      label: 'Mode buang',
      value: 'truck',
      options: { 'Belalai truk': 'truck', 'Corong conveyor': 'conveyor' },
    },
    color: { label: 'Warna cat', value: 'Biru', options: Object.keys(HOPPER_COLORS) },
    operatorCabin: { label: 'Kabin operator', value: true },
    cargoType: { label: 'Jenis biji', value: 'Gandum', options: ['Gandum', 'Jagung'] },
  },
  labels: {
    spoutGrainPour: 'Aliran biji ke bak truk',
    undercarriage: 'Rangka bawah & roda',
    bogieBeam: 'Kepala bogie ban',
    bogieTieBeam: 'Balok pengikat bogie',
    bogieStiffener: 'Pelat pengaku bogie',
    steeringTurntable: 'Cincin kemudi bogie',
    railBogieBeam: 'Balok bogie rel',
    railBufferPlate: 'Pelat duduk bumper rel',
    columnSeatPlate: 'Pelat duduk tiang',
    axleBracket: 'Garpu roda ban',
    axleBearingBoss: 'Rumah bantalan poros',
    wheelAxle: 'Poros roda',
    tyreTread: 'Ban karet',
    wheelRim: 'Velg roda',
    wheelHub: 'Poros hub roda',
    wheelLug: 'Mur roda',
    railWheelHousing: 'Rumah roda rel',
    railWheelTread: 'Tapak roda rel',
    railWheelFlange: 'Flens roda rel',
    railWheelHub: 'Poros roda rel',
    railBuffer: 'Bumper karet rel',
    stormAnchorLug: 'Kait tambat badai',
    staticBasePlate: 'Pelat kaki statis',
    staticPedestal: 'Pedestal kaki',
    pedestalGusset: 'Pelat siku pedestal',
    anchorBolt: 'Baut angkur',
    portalFrame: 'Rangka kaki portal',
    portalColumn: 'Tiang portal (H-beam)',
    portalLongBeam: 'Balok portal sisi (I-beam)',
    portalGateBeam: 'Balok gerbang truk (I-beam)',
    portalGateFascia: 'Pelat muka balok gerbang',
    portalBracing: 'Pengaku diagonal portal',
    portalRingBeam: 'Balok cincin corong (I-beam)',
    beamWebStiffener: 'Pelat pengaku badan balok',
    portalGusset: 'Pelat siku penguat portal',
    hopperSupportStrut: 'Penyangga kerucut corong',
    hazardStripe: 'Pita keselamatan gerbang',
    hopperBody: 'Badan kerucut corong',
    hopperConeOuter: 'Dinding luar corong',
    hopperConeInner: 'Dinding dalam corong',
    coneCornerRib: 'Rusuk sudut corong',
    coneGirthRib: 'Cincin pengaku corong',
    flexSectionOuter: 'Dinding seksi Flex-Flap',
    flexSectionInner: 'Interior seksi Flex-Flap',
    moduleFlange: 'Flens sambungan modul corong',
    topShroudOuter: 'Tudung angin atas (luar)',
    topShroudInner: 'Tudung angin atas (dalam)',
    shroudVerticalRib: 'Rusuk pengaku tudung angin',
    shroudTopRim: 'Bibir penguat tudung',
    impactGrillBar: 'Kisi pelindung benturan grab',
    flexFlapAssembly: 'Sistem penyekat Flex-Flap',
    flexFlapBeam: 'Balok V-terbalik Flex-Flap',
    flexFlapLeaf: 'Sirip karet Flex-Flap',
    baghouseFilter: 'Unit filter debu baghouse',
    filterHousing: 'Kotak filter baghouse',
    filterTopCap: 'Tutup atas filter',
    pulseAirHeader: 'Tabung udara pulse-jet',
    pulseAirCap: 'Tutup kubah tabung udara',
    pulseAirStand: 'Dudukan tabung udara',
    pulseJetPipe: 'Pipa injeksi pulse-jet',
    extractorFanBox: 'Rumah keong kipas hisap',
    extractorFanMotor: 'Motor kipas hisap',
    extractorFanBase: 'Dudukan kipas hisap',
    extractorDuct: 'Saluran hisap filter',
    exhaustStack: 'Cerobong udara bersih',
    exhaustWeatherCap: 'Topi hujan cerobong',
    filterDoorFrame: 'Bingkai pintu filter',
    filterDoorPanel: 'Pintu servis filter',
    filterDoorHinge: 'Engsel pintu filter',
    filterDoorLatch: 'Tuas pengunci pintu filter',
    filterSupportBracket: 'Konsol penopang filter',
    dischargeUnit: 'Unit buang bawah',
    dischargeBox: 'Kotak katup buang',
    dischargeCollar: 'Leher buang bawah',
    gateSidePlate: 'Pelat pelindung ruang katup',
    dischargeTopFlange: 'Flens atas leher buang',
    dischargeBottomFlange: 'Flens bawah adaptor belalai',
    clamshellShaft: 'Poros engsel katup clamshell',
    clamshellArm: 'Lengan katup clamshell',
    clamshellJaw: 'Daun lengkung katup clamshell',
    gateActuator: 'Silinder hidrolik katup',
    gateActuatorRod: 'Batang piston katup',
    gateActuatorMount: 'Dudukan silinder katup',
    telescopicSpout: 'Belalai teleskopik',
    spoutWinchBox: 'Gearbox winch belalai',
    spoutWinchMotor: 'Motor winch belalai',
    winchSheaveBracket: 'Dudukan puli kabel',
    winchSheave: 'Puli beralur pengarah kabel',
    spoutCable: 'Kabel penarik belalai',
    spoutBellowsSegment: 'Segmen akordeon belalai',
    bellowsPleat: 'Lipatan akordeon belalai',
    bellowsRing: 'Cincin penguat belalai',
    spoutNozzle: 'Ujung corong belalai',
    dustSealingSkirt: 'Rok karet penyegel debu',
    nozzleCollar: 'Kerah ujung belalai',
    cableLug: 'Telinga kait kabel (padeye)',
    conveyorChute: 'Corong buang conveyor',
    conveyorTransition: 'Corong transisi conveyor',
    conveyorFlange: 'Flens pengaku conveyor',
    conveyorSkirt: 'Rok karet conveyor',
    conveyorChuteBrace: 'Penyangga corong conveyor',
    servicePlatform: 'Platform perawatan',
    platformDeck: 'Lantai kisi baja platform',
    platformHandrail: 'Pagar pipa pengaman atas',
    platformMidrail: 'Pagar pipa pengaman tengah',
    platformKickplate: 'Pelat pengaman kaki',
    platformPost: 'Tiang pagar platform',
    platformBracket: 'Konsol penopang platform',
    accessStair: 'Tangga akses miring',
    stairStringer: 'Balok miring tangga',
    stairHandrail: 'Pegangan pipa tangga',
    stairTread: 'Anak tangga kisi baja',
    stairRailPost: 'Tiang pegangan tangga',
    stairMidLanding: 'Bordes tengah kisi baja',
    stairTopLanding: 'Pelat pendaratan tangga atas',
    landingBracket: 'Konsol bordes tangga',
    operatorCabin: 'Kabin operator',
    cabinFloor: 'Lantai kabin',
    cabinRoof: 'Atap miring & visor kabin',
    cabinLowerWall: 'Dinding bawah kabin',
    cabinFrontPost: 'Tiang kaca miring kabin',
    cabinFrontGlass: 'Kaca pandang miring kabin',
    cabinSideGlass: 'Kaca samping kabin',
    cabinWindowGasket: 'Seal karet kaca kabin',
    cabinAcUnit: 'Unit AC kabin',
    cabinAcGrille: 'Kisi kipas AC kabin',
    cabinSupportBracket: 'Konsol penopang kabin',
    trafficLightGroup: 'Lampu lalu lintas truk',
    trafficLightBox: 'Rumah lampu isyarat',
    trafficLightVisor: 'Tudung silau lampu isyarat',
    trafficLightRed: 'Lampu merah (berhenti)',
    trafficLightGreen: 'Lampu hijau (melaju)',
  },

  create(p) {
    const a = new Asset('ecoHopper');
    const R = a.root;

    const bodyRoot = new THREE.Group();
    bodyRoot.name = 'ecoHopperBody';
    R.add(bodyRoot);

    // --- 1. Satu Sumber Kebenaran Dimensi (R-SCALE-01) ---
    const mouthWidth = SIZES[p.sizeClass] ?? 7.5; // 📐 REF-001
    const wallT = 0.14;                           // ❓ tebal dinding corong
    const outletW = 1.0;                          // 📐 REF-002 (0,8–1,2 m)
    const truckClearance = 4.5;                   // 📐 REF-002 (≥ 4,0–4,5 m)
    const spoutCollapsedH = 1.15;                 // ❓ tinggi belalai terlipat penuh
    const gateZoneH = 0.80;                       // ruang gerak katup clamshell + kotak leher (terpisah bersih dari belalai!)
    const undercarriageH = 1.25;                  // bersih di atas puncak ban (0,92 m) & roda rel (0,68 m) → 0 tembus!
    const colW = 0.42;
    const portalSpan = mouthWidth + 0.50;
    const halfSpan = portalSpan / 2;
    const coneAngleRad = (50 * Math.PI) / 180;    // 📐 REF-001 (sudut 50°)
    const coneH = ((mouthWidth - outletW) / 2) * Math.tan(coneAngleRad);
    const flexSectionH = 1.60;
    const shroudH = 2.20;
    const shroudTopWidth = mouthWidth + 0.70;     // 📐 REF-001

    const ySpoutTipRest = truckClearance;         // 4,50 m
    const ySpoutTop = ySpoutTipRest + spoutCollapsedH; // 5,65 m
    const yGateBottom = ySpoutTop + 0.10;         // 5,75 m (10 cm bersih di atas puncak belalai!)
    const yConeBottom = ySpoutTop + gateZoneH;    // 6,45 m
    const yConeTop = yConeBottom + coneH;
    const yFlexTop = yConeTop + flexSectionH;
    const yTotal = yFlexTop + shroudH;
    const portalBeamY = 5.45;

    // Ukuran filter baghouse & platform keliling (platform sepenuhnya DI LUAR kotak filter → walkway bersih 0,95 m!)
    const filterD = 0.88;
    const filterW = mouthWidth * 0.54;
    const walkW = 0.95;
    const innerSea = halfSpan + colW / 2;
    const innerFilter = mouthWidth / 2 + filterD + 0.06; // 4,69 m di EH 7.5 (celah 6 cm di depan pintu filter!)
    const outerFilter = innerFilter + walkW;             // 5,64 m di EH 7.5

    // Tata letak kabin & tangga di sisi darat (-Z), semuanya relatif terhadap halfSpan (0 overhang di EH 6/7.5/9!)
    const cabW = 1.95;
    const cabD = 1.62;
    const cabX = -halfSpan + cabW / 2 + 0.12;
    const cabZ = -halfSpan - colW / 2 - cabD / 2 - 0.05;
    const cabMaxX = cabX + cabW / 2;
    const midLeftX = cabMaxX + 0.08;
    const midRightX = midLeftX + 1.24;
    const stairEntryX = halfSpan - 0.55;

    // Fungsi elevasi tepat pada batang diagonal portalBracing bawah di z = ±halfSpan (agar konsol kabin & bordes 100% menancap!)
    const braceSpan = halfSpan - 0.15;
    const yBraceAt = (x) =>
      undercarriageH + 0.25 + (1 - Math.min(1, Math.abs(x) / braceSpan)) * (portalBeamY - 0.15 - (undercarriageH + 0.25));

    const dim = {
      mouthWidth,
      shroudTopWidth,
      wallT,
      outletW,
      truckClearance,
      undercarriageH,
      colW,
      portalSpan,
      halfSpan,
      coneH,
      flexSectionH,
      shroudH,
      ySpoutTipRest,
      ySpoutTop,
      yGateBottom,
      yConeBottom,
      yConeTop,
      yFlexTop,
      yTotal,
      portalBeamY,
      filterD,
      filterW,
      walkW,
      innerSea,
      innerFilter,
      outerFilter,
      cabW,
      cabD,
      cabX,
      cabZ,
      midLeftX,
      midRightX,
      stairEntryX,
      yBraceAt,
    };

    const colorHex = HOPPER_COLORS[p.color] ?? HOPPER_COLORS.Biru;
    const bodyMat = paint(colorHex, 0.46);
    const bodyPlateMat = paintedPlate(colorHex, 0.46);

    // --- 2. Sistem Kaki & Mobilitas (undercarriage.js — 0 tembus ban/roda rel) ---
    const uc = buildUndercarriage(dim, p.mobility, bodyMat);
    mergeStaticByMaterial(uc.group, 'undercarriage', { recursive: p.mobility === 'static' });
    for (const w of uc.wheels) mergeStaticByMaterial(w, w.name);
    bodyRoot.add(uc.group);

    // --- 3. Rangka Kaki Portal Profil H/I-Beam & Pelat Siku Gusset (lorong truk sumbu X bebas bersih) ---
    const portalG = new THREE.Group();
    portalG.name = 'portalFrame';
    const colH = yConeTop - undercarriageH;

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        // Kolom utama profil baja H-beam (flens menghadap ±Z agar muka luar tepat di ±(halfSpan + colW/2))
        portalG.add(
          nm('portalColumn', at(ibeam(colW, colW, colH, bodyMat, { axis: 'y', flangeT: 0.055, webT: 0.065 }), sx * halfSpan, undercarriageH + colH / 2, sz * halfSpan))
        );
      }
    }

    const beamH = 0.44;
    const beamT = 0.34;
    for (const sz of [-1, 1]) {
      const z = sz * halfSpan;
      // Balok sisi & balok cincin atas memakai profil baja I-beam
      portalG.add(nm('portalLongBeam', at(ibeam(beamT, beamH, portalSpan - colW, bodyMat, { axis: 'x', flangeT: 0.05, webT: 0.06 }), 0, portalBeamY, z)));
      portalG.add(nm('portalRingBeam', at(ibeam(0.44, 0.44, portalSpan + colW, bodyMat, { axis: 'x', flangeT: 0.055, webT: 0.065 }), 0, yConeTop - 0.22, z)));

      // Pelat pengaku badan vertikal (web stiffeners) pada portalRingBeam (termasuk tepat di titik beban kantilever tangga!)
      const stiffXs = sz < 0
        ? [-halfSpan + 0.45, 0, stairEntryX - 0.38, stairEntryX + 0.38]
        : [-halfSpan + 0.45, 0, halfSpan - 0.45];
      for (const stx of stiffXs) {
        portalG.add(nm('beamWebStiffener', at(rbox(0.04, 0.35, 0.44, bodyMat, BEVEL_PRESET.plate), stx, yConeTop - 0.22, z)));
      }

      // Pelat penguat segitiga (gusset plates) pada pertemuan kolom portal dengan balok sisi & balok cincin (bidang Z)
      for (const sx of [-1, 1]) {
        const colInnerX = sx * (halfSpan - colW / 2);
        const g1 = gussetPlate(0.48, 0.48, 0.036, M.darkSteel);
        if (sx > 0) g1.rotation.y = Math.PI;
        portalG.add(nm('portalGusset', at(g1, colInnerX, portalBeamY - beamH / 2 - 0.48, z)));

        const g2 = gussetPlate(0.48, 0.48, 0.036, M.darkSteel);
        if (sx > 0) g2.rotation.y = Math.PI;
        g2.scale.y = -1;
        portalG.add(nm('portalGusset', at(g2, colInnerX, yConeTop - 0.44, z)));
      }

      // Pengaku diagonal chevron di dinding samping ±Z (lorong truk sumbu X tetap terbuka!)
      portalG.add(
        strutBetween(new THREE.Vector3(-halfSpan + 0.15, undercarriageH + 0.25, z), new THREE.Vector3(0, portalBeamY - 0.15, z), 0.18, M.darkSteel, 'portalBracing')
      );
      portalG.add(
        strutBetween(new THREE.Vector3(+halfSpan - 0.15, undercarriageH + 0.25, z), new THREE.Vector3(0, portalBeamY - 0.15, z), 0.18, M.darkSteel, 'portalBracing')
      );
      portalG.add(
        strutBetween(new THREE.Vector3(0, portalBeamY + 0.15, z), new THREE.Vector3(-halfSpan + 0.15, yConeTop - 0.4, z), 0.16, M.darkSteel, 'portalBracing')
      );
      portalG.add(
        strutBetween(new THREE.Vector3(0, portalBeamY + 0.15, z), new THREE.Vector3(+halfSpan - 0.15, yConeTop - 0.4, z), 0.16, M.darkSteel, 'portalBracing')
      );
    }

    const hazTex = hazardTexture();
    hazTex.repeat.set(portalSpan / 1.4, 1);
    const hazMat = new THREE.MeshStandardMaterial({ map: hazTex, roughness: 0.52, polygonOffset: true, polygonOffsetFactor: -2 });

    for (const sx of [-1, 1]) {
      const x = sx * halfSpan;
      // Balok gerbang truk memakai I-beam + pelat fascia luar tipis tempat pita keselamatan menempel rata (0 celah!)
      portalG.add(nm('portalGateBeam', at(ibeam(beamT, beamH, portalSpan - colW, bodyMat, { axis: 'z', flangeT: 0.05, webT: 0.06 }), x, portalBeamY, 0)));
      portalG.add(nm('portalGateFascia', at(rbox(0.03, 0.26, portalSpan - colW - 0.06, bodyMat, BEVEL_PRESET.plate), x + sx * (beamT / 2 - 0.015), portalBeamY - 0.06, 0)));
      portalG.add(nm('portalRingBeam', at(ibeam(0.44, 0.44, portalSpan - colW, bodyMat, { axis: 'z', flangeT: 0.055, webT: 0.065 }), x, yConeTop - 0.22, 0)));

      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(portalSpan - colW - 0.2, 0.22), hazMat);
      stripe.position.set(x + sx * (beamT / 2 + 0.004), portalBeamY - 0.06, 0);
      stripe.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      portalG.add(nm('hazardStripe', stripe));
    }

    // 4 Penyangga miring dari balok portal ke cincin bawah kerucut corong
    const yStrutCone = yConeBottom + 0.55;
    const coneHalfAtStrut = outletW / 2 + (yStrutCone - yConeBottom) / Math.tan(coneAngleRad);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        portalG.add(
          strutBetween(
            new THREE.Vector3(sx * (halfSpan - 0.12), portalBeamY + 0.10, sz * (halfSpan - 0.12)),
            new THREE.Vector3(sx * (coneHalfAtStrut - 0.05), yStrutCone, sz * (coneHalfAtStrut - 0.05)),
            0.18,
            M.darkSteel,
            'hopperSupportStrut'
          )
        );
      }
    }
    mergeStaticByMaterial(portalG, 'portalFrame');
    bodyRoot.add(portalG);

    // --- 4. Badan Kerucut Corong (Pelat Bercat Garis Las), Seksi Flex-Flap, Tudung Angin, & Flens Modular ---
    const hopperG = new THREE.Group();
    hopperG.name = 'hopperBody';

    const coneMeshG = buildHollowFrustum(outletW + 2 * wallT, mouthWidth, coneH, wallT, bodyPlateMat, M.darkSteel, 'hopperCone');
    coneMeshG.position.y = yConeBottom;
    hopperG.add(coneMeshG);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        hopperG.add(
          strutBetween(
            new THREE.Vector3(sx * (outletW / 2 + wallT), yConeBottom, sz * (outletW / 2 + wallT)),
            new THREE.Vector3(sx * (mouthWidth / 2), yConeTop, sz * (mouthWidth / 2)),
            0.14,
            M.darkSteel,
            'coneCornerRib'
          )
        );
      }
    }
    for (const frac of [0.32, 0.68]) {
      const yRib = yConeBottom + coneH * frac;
      const wRib = outletW + 2 * wallT + (mouthWidth - (outletW + 2 * wallT)) * frac + 0.14;
      for (const sz of [-1, 1]) {
        hopperG.add(nm('coneGirthRib', at(rbox(wRib, 0.14, 0.13, M.darkSteel, BEVEL_PRESET.steel), 0, yRib, sz * (wRib / 2 - 0.05))));
      }
      for (const sx of [-1, 1]) {
        hopperG.add(nm('coneGirthRib', at(rbox(0.13, 0.14, wRib - 0.12, M.darkSteel, BEVEL_PRESET.steel), sx * (wRib / 2 - 0.05), yRib, 0)));
      }
    }

    const flexBoxG = buildHollowFrustum(mouthWidth, mouthWidth, flexSectionH, wallT, bodyPlateMat, M.darkSteel, 'flexSection');
    flexBoxG.position.y = yConeTop;
    hopperG.add(flexBoxG);

    // Flens sambungan modular keliling antara seksi Flex-Flap & tudung angin (📐 konstruksi modular SAMSON)
    const modFlangeW = mouthWidth + 0.22;
    for (const sz of [-1, 1]) {
      hopperG.add(nm('moduleFlange', at(rbox(modFlangeW, 0.10, 0.14, M.darkSteel, BEVEL_PRESET.steel), 0, yFlexTop, sz * (mouthWidth / 2 + 0.04))));
    }
    for (const sx of [-1, 1]) {
      hopperG.add(nm('moduleFlange', at(rbox(0.14, 0.10, modFlangeW - 0.16, M.darkSteel, BEVEL_PRESET.steel), sx * (mouthWidth / 2 + 0.04), yFlexTop, 0)));
    }

    const shroudG = buildHollowFrustum(mouthWidth, shroudTopWidth, shroudH, wallT, bodyPlateMat, M.darkSteel, 'topShroud');
    shroudG.position.y = yFlexTop;
    hopperG.add(shroudG);

    // Rusuk pengaku vertikal miring di 4 sisi luar tudung angin (📐 REF-001 SAMSON)
    const halfM = mouthWidth / 2;
    const halfST = shroudTopWidth / 2;
    for (const frac of [-0.32, 0, 0.32]) {
      const offBot = frac * mouthWidth;
      const offTop = frac * shroudTopWidth;
      for (const s of [-1, 1]) {
        hopperG.add(
          strutBetween(new THREE.Vector3(offBot, yFlexTop + 0.05, s * (halfM + 0.04)), new THREE.Vector3(offTop, yTotal - 0.12, s * (halfST + 0.04)), 0.10, M.darkSteel, 'shroudVerticalRib')
        );
        hopperG.add(
          strutBetween(new THREE.Vector3(s * (halfM + 0.04), yFlexTop + 0.05, offBot), new THREE.Vector3(s * (halfST + 0.04), yTotal - 0.12, offTop), 0.10, M.darkSteel, 'shroudVerticalRib')
        );
      }
    }

    // Bibir penguat kuning di puncak tudung angin ber-bevel struktural
    const rimT = 0.20;
    for (const sz of [-1, 1]) {
      hopperG.add(nm('shroudTopRim', at(rbox(shroudTopWidth + 0.08, 0.16, rimT, M.safetyYel, BEVEL_PRESET.structural), 0, yTotal - 0.06, sz * (halfST - rimT / 2 + 0.02))));
    }
    for (const sx of [-1, 1]) {
      hopperG.add(nm('shroudTopRim', at(rbox(rimT, 0.16, shroudTopWidth - rimT * 2 + 0.04, M.safetyYel, BEVEL_PRESET.structural), sx * (halfST - rimT / 2 + 0.02), yTotal - 0.06, 0)));
    }

    // Kisi baja pelindung benturan grab (InstancedMesh)
    const grillY = yFlexTop + 0.14;
    const grillW = mouthWidth - 2 * wallT + 0.04;
    const nGrill = Math.max(5, Math.round(grillW / 0.85));
    const grillPitch = grillW / nGrill;
    const grillMats = [];
    const dummy = new THREE.Object3D();
    for (let i = 1; i < nGrill; i++) {
      const off = -grillW / 2 + i * grillPitch;
      dummy.position.set(0, grillY, off);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      grillMats.push(dummy.matrix.clone());

      dummy.position.set(off, grillY + 0.05, 0);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      grillMats.push(dummy.matrix.clone());
    }
    mergeStaticByMaterial(hopperG, 'hopperBody');
    hopperG.add(makeInstanced(new RoundedBoxGeometry(grillW, 0.14, 0.05, 1, 0.008), M.darkSteel, grillMats, 'impactGrillBar'));
    bodyRoot.add(hopperG);

    // --- 5. Mekanisme Flex-Flap V-Terbalik & Unit Buang Bawah (mechanisms.js) ---
    const flex = buildFlexFlap(dim);
    mergeStaticByMaterial(flex.group, 'flexFlapFrame');
    bodyRoot.add(flex.group);

    const discharge = buildDischargeUnit(dim, p.dischargeMode, bodyMat, p.cargoType);
    for (const ch of discharge.group.children) {
      if (ch.name === 'dischargeBox') {
        mergeStaticByMaterial(ch, ch.name);
        for (const sub of ch.children) {
          if (sub.name.startsWith('clamshellPivot_')) mergeStaticByMaterial(sub, 'clamshellJaw');
        }
      } else if (ch.name === 'conveyorChute') {
        mergeStaticByMaterial(ch, ch.name);
      } else if (ch.name === 'telescopicSpout') {
        for (const sg of ch.children) {
          if (sg.name === 'spoutBellowsSegment') mergeStaticByMaterial(sg, sg.name);
        }
      } else if (ch.name === 'dischargeTipSocket') {
        for (const sg of ch.children) {
          if (sg.name === 'spoutNozzle') mergeStaticByMaterial(sg, sg.name);
        }
      }
    }
    bodyRoot.add(discharge.group);

    // --- 6. Tiga Unit Filter Baghouse + Kipas Hisap di sisi +X, -X, -Z (seluruhnya di dalam innerFilter) ---
    const baghouseG = new THREE.Group();
    baghouseG.name = 'baghouseFilter';
    const filterBaseY = yConeTop + 0.04;
    const filterPlacements = [
      { pos: [halfM, filterBaseY, 0], rotY: Math.PI / 2 },
      { pos: [-halfM, filterBaseY, 0], rotY: -Math.PI / 2 },
      { pos: [0, filterBaseY, -halfM], rotY: Math.PI },
    ];
    filterPlacements.forEach((fp, i) => {
      const f = buildBaghouseUnit(filterW, filterD, bodyMat, i + 1);
      f.position.set(...fp.pos);
      f.rotation.y = fp.rotY;
      baghouseG.add(f);
    });
    mergeStaticByMaterial(baghouseG, 'baghouseFilter', { recursive: true });
    bodyRoot.add(baghouseG);

    // --- 7. Platform Perawatan Keliling DI LUAR 3 Kotak Filter + Bukaan Pintu Tangga Resmi ---
    const platG = new THREE.Group();
    platG.name = 'servicePlatform';
    const platY = yConeTop;
    const railH = 1.10;
    const railSpan = outerFilter * 2;

    // Lantai kisi baja (M.grating) sisi -Z (darat) & sisi +Z (laut)
    platG.add(nm('platformDeck', at(rbox(railSpan, 0.09, walkW, M.grating, BEVEL_PRESET.steel), 0, platY - 0.045, -(innerFilter + walkW / 2))));
    const seaWalkW = outerFilter - innerSea;
    platG.add(nm('platformDeck', at(rbox(railSpan, 0.09, seaWalkW, M.grating, BEVEL_PRESET.steel), 0, platY - 0.045, innerSea + seaWalkW / 2)));

    // Lantai kisi sisi +X & -X (di luar filter kiri & kanan)
    const sideDeckLen = innerFilter + innerSea;
    const sideDeckMidZ = (innerSea - innerFilter) / 2;
    for (const sx of [-1, 1]) {
      platG.add(nm('platformDeck', at(rbox(walkW, 0.09, sideDeckLen, M.grating, BEVEL_PRESET.steel), sx * (innerFilter + walkW / 2), platY - 0.045, sideDeckMidZ)));
    }
    // 4 Pelat sudut penghubung (kisi baja)
    const cornerGap = innerFilter - innerSea;
    const cornerLen = innerFilter - (filterW / 2 + 0.14);
    if (cornerGap > 0.05 && cornerLen > 0.1) {
      for (const sx of [-1, 1]) {
        platG.add(
          nm('platformDeck', at(rbox(cornerLen, 0.09, cornerGap, M.grating, BEVEL_PRESET.steel), sx * (innerFilter - cornerLen / 2), platY - 0.045, -(innerSea + cornerGap / 2)))
        );
        for (const sz of [-1, 1]) {
          if (sz === 1) {
            platG.add(
              nm('platformDeck', at(rbox(cornerGap, 0.09, cornerLen, M.grating, BEVEL_PRESET.steel), sx * (innerSea + cornerGap / 2), platY - 0.045, innerSea - cornerLen / 2))
            );
          }
        }
      }
    }

    // Pagar pipa bulat kuning keliling — sisi -Z TERPUTUS BERSIH di bukaan pintu tangga [stairEntryX - 0,52 .. +0,52]!
    const addRailSegmentX = (x0, x1, z) => {
      const len = x1 - x0;
      if (len < 0.08) return;
      const cx = (x0 + x1) / 2;
      platG.add(pipeBetween(new THREE.Vector3(x0, platY + railH, z), new THREE.Vector3(x1, platY + railH, z), 0.022, M.safetyYel, 'platformHandrail', 8));
      platG.add(pipeBetween(new THREE.Vector3(x0, platY + railH * 0.55, z), new THREE.Vector3(x1, platY + railH * 0.55, z), 0.017, M.safetyYel, 'platformMidrail', 6));
      platG.add(nm('platformKickplate', at(rbox(len, 0.12, 0.025, M.safetyYel, BEVEL_PRESET.plate), cx, platY + 0.06, z)));
    };
    const zRailPos = outerFilter - 0.04;
    addRailSegmentX(-outerFilter, outerFilter, zRailPos);
    const gateHalf = 0.52;
    addRailSegmentX(-outerFilter, stairEntryX - gateHalf, -zRailPos);
    addRailSegmentX(stairEntryX + gateHalf, outerFilter, -zRailPos);

    for (const sx of [-1, 1]) {
      const x = sx * (outerFilter - 0.04);
      platG.add(pipeBetween(new THREE.Vector3(x, platY + railH, -zRailPos), new THREE.Vector3(x, platY + railH, zRailPos), 0.022, M.safetyYel, 'platformHandrail', 8));
      platG.add(pipeBetween(new THREE.Vector3(x, platY + railH * 0.55, -zRailPos), new THREE.Vector3(x, platY + railH * 0.55, zRailPos), 0.017, M.safetyYel, 'platformMidrail', 6));
      platG.add(nm('platformKickplate', at(rbox(0.025, 0.12, railSpan, M.safetyYel, BEVEL_PRESET.plate), x, platY + 0.06, 0)));
    }

    // Tiang pagar keliling (InstancedMesh), melewati bukaan pintu tangga & menambah 2 tiang kusen pintu!
    const postMats = [];
    const nPostsSide = Math.max(6, Math.round(railSpan / 1.55));
    const pushPost = (px, pz) => {
      dummy.position.set(px, platY + railH / 2, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postMats.push(dummy.matrix.clone());
    };
    for (let i = 0; i <= nPostsSide; i++) {
      const v = -outerFilter + 0.04 + (i / nPostsSide) * (railSpan - 0.08);
      pushPost(v, zRailPos);
      // Lewati tiang di dalam bukaan pintu tangga sisi -Z
      if (v < stairEntryX - gateHalf - 0.05 || v > stairEntryX + gateHalf + 0.05) {
        pushPost(v, -zRailPos);
      }
      if (i > 0 && i < nPostsSide) {
        pushPost(-zRailPos, v);
        pushPost(zRailPos, v);
      }
    }
    // 2 Tiang kusen bukaan pintu tangga di sisi -Z
    pushPost(stairEntryX - gateHalf, -zRailPos);
    pushPost(stairEntryX + gateHalf, -zRailPos);
    platG.add(makeInstanced(new THREE.CylinderGeometry(0.022, 0.022, railH, 8), M.safetyYel, postMats, 'platformPost'));

    // 8 Konsol siku baja menopang platform di posisi sudut (di luar lebar kotak filter → 0 tabrakan konsol filter!)
    const brkOff = halfSpan - 0.15;
    for (const s of [-1, 1]) {
      for (const off of [-brkOff, brkOff]) {
        platG.add(
          strutBetween(new THREE.Vector3(off, platY - 1.05, s * (halfSpan + 0.10)), new THREE.Vector3(off, platY - 0.05, s * (outerFilter - 0.15)), 0.11, M.darkSteel, 'platformBracket')
        );
        platG.add(
          strutBetween(new THREE.Vector3(s * (halfSpan + 0.10), platY - 1.05, off), new THREE.Vector3(s * (outerFilter - 0.15), platY - 0.05, off), 0.11, M.darkSteel, 'platformBracket')
        );
      }
    }
    mergeStaticByMaterial(platG, 'servicePlatform');
    bodyRoot.add(platG);

    // --- 8. Tangga Akses Miring & Kabin Operator Kaca Miring di sisi darat (-Z) ---
    bodyRoot.add(buildAccessStair(dim, p.operatorCabin));

    if (p.operatorCabin) {
      const cab = buildOperatorCabin(bodyMat, dim);
      // Posisi X relatif terhadap halfSpan (0 overhang di EH 6/7.5/9!), menempel rapi ke rangka sisi darat (-Z)
      cab.position.set(cabX, portalBeamY - 0.02, cabZ);
      bodyRoot.add(cab);
    }

    // --- 9. Lampu Lalu Lintas Truk dengan Tudung Silau (Visor) di kedua ujung gerbang kolong (±X) ---
    const lightGroup = new THREE.Group();
    lightGroup.name = 'trafficLightGroup';
    const redMat = new THREE.MeshStandardMaterial({ color: 0x551111, emissive: 0xff2222, emissiveIntensity: 0.1, roughness: 0.22 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x115522, emissive: 0x22ee55, emissiveIntensity: 1.8, roughness: 0.22 });

    // Bentuk tudung silau setengah lingkaran (solid visor) di atas tiap lensa (📐 spek/eco-hopper.md)
    const makeVisor = (dirX) => {
      const rOut = 0.095, rIn = 0.080;
      const vs = new THREE.Shape();
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI;
        const px = Math.cos(a) * rOut;
        const py = Math.sin(a) * rOut;
        if (i === 0) vs.moveTo(px, py);
        else vs.lineTo(px, py);
      }
      for (let i = n; i >= 0; i--) {
        const a = (i / n) * Math.PI;
        vs.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      }
      vs.closePath();
      const m = extrude(vs, 0.12, M.darkSteel, { bevel: 0.004, curveSegments: 6 });
      m.rotation.y = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      return m;
    };

    for (const sx of [-1, 1]) {
      const lx = sx * (halfSpan + colW / 2 + 0.14);
      const lz = halfSpan - 0.15;
      const ly = 4.25;
      lightGroup.add(nm('trafficLightBracket', at(rbox(0.28, 0.08, 0.08, M.darkSteel, BEVEL_PRESET.plate), sx * (halfSpan + colW / 2 + 0.06), ly, lz)));
      lightGroup.add(nm('trafficLightBox', at(rbox(0.22, 0.56, 0.24, M.darkSteel, BEVEL_PRESET.steel), lx, ly, lz)));

      for (const [dy, bMat, bName] of [[+0.12, redMat, 'trafficLightRed'], [-0.12, greenMat, 'trafficLightGreen']]) {
        const bulb = cyl(0.075, 0.075, 0.05, bMat, 16);
        bulb.rotation.z = Math.PI / 2;
        bulb.position.set(lx + sx * 0.10, ly + dy, lz);
        lightGroup.add(nm(bName, bulb));
        lightGroup.add(nm('trafficLightVisor', at(makeVisor(sx), lx + sx * 0.10, ly + dy, lz)));
      }
    }
    mergeStaticByMaterial(lightGroup, 'trafficLightGroup');
    bodyRoot.add(lightGroup);

    // --- 10. Daftarkan 5 Joint (R-KIN-01) ---
    a.addJoint('flexFlap', {
      label: 'Sirip Flex-Flap',
      type: 'fn',
      min: 0,
      max: 55,
      value: 0,
      unit: '°',
      apply: flex.applyFlexFlap,
      pivots: flex.samplePivots,
    });

    a.addJoint('dischargeGate', {
      label: 'Katup buang',
      type: 'fn',
      min: 0,
      max: 45,
      value: 0,
      unit: '°',
      apply: discharge.applyGate,
      pivots: discharge.gatePivots,
    });

    if (p.dischargeMode === 'truck') {
      a.addJoint('spoutExtend', {
        label: 'Belalai teleskopik',
        type: 'fn',
        min: 0,
        max: 1.8,
        value: 0,
        unit: 'm',
        apply: discharge.applySpout,
      });
    }

    if (p.mobility !== 'static') {
      a.addJoint('travel', {
        label: 'Geser dermaga',
        type: 'fn',
        min: -5,
        max: 5,
        value: 0,
        unit: 'm',
        apply: (x) => {
          bodyRoot.position.x = x;
          const rotZ = -x / uc.wheelRadius;
          for (const w of uc.wheels) w.rotation.z = rotZ;
        },
      });
    }

    a.addJoint('trafficLight', {
      label: 'Lampu truk (0=M, 1=H)',
      type: 'fn',
      min: 0,
      max: 1,
      value: 1,
      unit: '',
      apply: (v) => {
        const go = v >= 0.5;
        redMat.emissiveIntensity = go ? 0.08 : 2.2;
        redMat.color.setHex(go ? 0x441111 : 0xcc2222);
        greenMat.emissiveIntensity = go ? 2.0 : 0.08;
        greenMat.color.setHex(go ? 0x22bb44 : 0x114422);
      },
    });

    // --- 11. Daftarkan Socket Bertipe ---
    a.addSocket('intakeMouth', bodyRoot, 0, yTotal, 0, { type: 'grain_intake' });
    a.addSocket('dischargeChute', discharge.tipGroup, 0, 0, 0, { type: 'grain_drop' });
    a.addSocket('underBay', bodyRoot, 0, 0, 0, { type: 'truck_lane' });
    a.addSocket('railContactSea', bodyRoot, 0, 0, halfSpan, { type: 'rail_track' });
    a.addSocket('railContactLand', bodyRoot, 0, 0, -halfSpan, { type: 'rail_track' });

    // Aliran biji (§202): di Studio jatuh ke tanah; di Dunia simulasi mengarahkannya ke tumpukan di bak truk
    a.grainStreams = discharge.stream ? [discharge.stream] : [];
    a.flapY = yFlexTop; // tinggi sirip flex-flap: tempat tuangan capit menghilang ke dalam corong
    for (const s of a.grainStreams) {
      s.set({ floor: () => a.root.position.y });
      a.onUpdate((time, dt) => s.step(dt));
    }

    // --- 12. Siklus Demo Otomatis (t = 0..1) ---
    a.demoDuration = 10;
    a.demo = (t) => {
      a.set('flexFlap', 50 * hold(t, 0.08, 0.14, 0.20, 0.26));

      if (p.dischargeMode === 'truck') {
        const loadingActive = t >= 0.24 && t <= 0.86;
        a.set('trafficLight', loadingActive ? 0 : 1);
        a.set('spoutExtend', 1.65 * hold(t, 0.26, 0.38, 0.72, 0.84));
        a.set('dischargeGate', 42 * hold(t, 0.40, 0.46, 0.64, 0.70));
      } else {
        a.set('trafficLight', 1);
        a.set('dischargeGate', 42 * hold(t, 0.25, 0.35, 0.75, 0.85));
      }
    };

    a.info = {
      length: +shroudTopWidth.toFixed(2),
      width: +shroudTopWidth.toFixed(2),
      height: +yTotal.toFixed(2),
    };

    a.views = {
      'Mulut & Flex-Flap': { cam: [shroudTopWidth * 0.75, yTotal + 4.8, shroudTopWidth * 0.85], target: [0, yConeTop + 0.7, 0] },
      'Kolong & Belalai': { cam: [halfSpan + 5.8, 3.6, 3.2], target: [0, 4.0, 0] },
      'Sisi darat & Kabin': { cam: [-halfSpan - 5.5, 7.8, -outerFilter - 6.8], target: [0, 6.4, -halfSpan * 0.5] },
      'Filter & Platform': { cam: [outerFilter + 4.2, yConeTop + 2.8, -outerFilter - 2.5], target: [0, yConeTop + 1.1, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
