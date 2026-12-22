// Submodul mekanisme gerak Eco-Hopper (R-KIN-01: Kinematic First):
//   1. Sistem penyekat debu Flex-Flap (balok prisma V-terbalik baja tekan + sirip karet berengsel)
//   2. Kotak leher & katup buang Clamshell (2 daun lengkung busur buka-tutup, terpisah bersih dari belalai)
//   3. Belalai teleskopik anti-debu (lathe akordeon + puli beralur V + padeye) atau corong conveyor
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, BEVEL_PRESET, at, nm, pivot } from '../../../core/helpers.js';
import { createGrainStream } from '../../../komponen/aliran-biji.js';

const DEG = Math.PI / 180;

// Buat profil 2D balok V-terbalik (atap runcing baja tekan SAMSON Flex-Flap, 📐 REF-001).
function buildInvertedVBeam(len, baseW, baseH, ridgeH, mat) {
  const hw = baseW / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(+hw, 0);
  s.lineTo(+hw, baseH);
  s.lineTo(0.018, baseH + ridgeH);
  s.lineTo(-0.018, baseH + ridgeH);
  s.lineTo(-hw, baseH);
  s.closePath();

  const m = extrude(s, len, mat, { bevel: 0.008, curveSegments: 4 });
  m.geometry.translate(0, 0, -len / 2);
  m.rotation.y = Math.PI / 2;
  return m;
}

// Buat daun katup clamshell melengkung busur seperempat silinder (curved sector jaw, 📐 REF-002).
// Pusat busur di (0, 0) (sumbu poros engsel sejajar X); busur mengarah ke bawah (-Y) dan ke sisi sz (±Z).
function buildCurvedClamshellJaw(width, radius, thickness, sz, mat) {
  const rOut = radius;
  const rIn = radius - thickness;
  const a0 = 0.04;         // sedikit renggang dari sumbu vertikal bawah (celah bersih antar-daun saat 0°)
  const a1 = 62 * DEG;     // rentang busur daun kerang
  const segs = 7;

  // Profil 2D di bidang XY (X = zLokal, Y = yLokal), lalu diputar +90° di sumbu Y agar extrude sepanjang X
  const s = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = a0 + (a1 - a0) * (i / segs);
    const px = -sz * Math.sin(a) * rOut; // setelah rotateY(+PI/2): lokal X → -Z, jadi pakai -sz agar menuju +sz*Z!
    const py = -Math.cos(a) * rOut;
    if (i === 0) s.moveTo(px, py);
    else s.lineTo(px, py);
  }
  for (let i = segs; i >= 0; i--) {
    const a = a0 + (a1 - a0) * (i / segs);
    const px = -sz * Math.sin(a) * rIn;
    const py = -Math.cos(a) * rIn;
    s.lineTo(px, py);
  }
  s.closePath();

  const m = extrude(s, width, mat, { bevel: 0.008, curveSegments: 4 });
  m.geometry.translate(0, 0, -width / 2);
  m.rotation.y = Math.PI / 2;
  return m;
}

// Lengan samping tirus (tapered sector arm) menghubungkan poros engsel ke daun clamshell.
function buildClamshellArm(radius, thickness, sz, mat) {
  const aMid = 34 * DEG;
  const tipX = -sz * Math.sin(aMid) * (radius - 0.02);
  const tipY = -Math.cos(aMid) * (radius - 0.02);
  const perpX = Math.cos(aMid);
  const perpY = -sz * Math.sin(aMid);

  const s = new THREE.Shape();
  s.moveTo(-perpX * 0.048, -perpY * 0.048);
  s.lineTo(+perpX * 0.048, +perpY * 0.048);
  s.lineTo(tipX + perpX * 0.065, tipY + perpY * 0.065);
  s.lineTo(tipX - perpX * 0.065, tipY - perpY * 0.065);
  s.closePath();

  const m = extrude(s, thickness, mat, { bevel: 0.006, curveSegments: 4 });
  m.geometry.translate(0, 0, -thickness / 2);
  m.rotation.y = Math.PI / 2;
  return m;
}

// Telinga kait kabel membulat (padeye) di ujung belalai.
function buildPadeyeLug(len, h, thickness, dirX, mat) {
  const r = h / 2;
  const s = new THREE.Shape();
  if (dirX > 0) {
    s.moveTo(0, -r);
    s.lineTo(len - r, -r);
    s.absarc(len - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(0, r);
  } else {
    s.moveTo(0, r);
    s.lineTo(-(len - r), r);
    s.absarc(-(len - r), 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
    s.lineTo(0, -r);
  }
  s.closePath();
  const m = extrude(s, thickness, mat, { bevel: 0.006, curveSegments: 8 });
  m.geometry.translate(0, 0, -thickness / 2);
  return m;
}

// 1. Sistem Flex-Flap di dalam leher corong (📐 REF-001 SAMSON Eco Hopper)
export function buildFlexFlap(dim) {
  const g = new THREE.Group();
  g.name = 'flexFlapAssembly';

  const innerW = dim.mouthWidth - 2 * dim.wallT - 0.04;
  const flexY = dim.yConeTop + 0.68; // di dalam seksi persegi tegak → margin aman > 10 cm saat 55°
  const nBays = Math.max(4, Math.round(innerW / 1.15));
  const pitch = innerW / nBays;
  const beamBaseW = 0.18;
  const beamBaseH = 0.07;
  const beamRidgeH = 0.21;
  const leafT = 0.028;
  const baseTiltDeg = 14; // kemiringan awal ringan membentuk V rapat saat tertutup (❓ asumsi)

  const flaps = [];

  for (let i = 0; i <= nBays; i++) {
    const z = -innerW / 2 + i * pitch;
    const isEdge = i === 0 || i === nBays;
    const wThis = isEdge ? beamBaseW * 0.65 : beamBaseW;
    const zPos = isEdge ? z - Math.sign(z) * (wThis / 2) : z;

    if (isEdge) {
      g.add(nm('flexFlapBeam', at(rbox(innerW, beamBaseH + beamRidgeH * 0.65, wThis, M.darkSteel, BEVEL_PRESET.plate), 0, flexY + (beamBaseH + beamRidgeH * 0.65) / 2, zPos)));
    } else {
      const vBeam = buildInvertedVBeam(innerW, wThis, beamBaseH, beamRidgeH, M.darkSteel);
      vBeam.position.set(0, flexY, zPos);
      g.add(nm('flexFlapBeam', vBeam));
    }
  }

  for (let i = 0; i < nBays; i++) {
    const zMin = -innerW / 2 + i * pitch + (i === 0 ? beamBaseW * 0.65 : beamBaseW / 2);
    const zMax = -innerW / 2 + (i + 1) * pitch - (i === nBays - 1 ? beamBaseW * 0.65 : beamBaseW / 2);
    const span = (zMax - zMin) / 2 - 0.008;

    const pNeg = pivot(`flexFlapPivot_${i * 2 + 1}`, 0, flexY + 0.01, zMin);
    const leafNeg = rbox(innerW - 0.06, leafT, span, M.rubber, { bevel: 0.012, seg: 1 });
    leafNeg.position.set(0, -leafT / 2, span / 2);
    pNeg.add(nm('flexFlapLeaf', leafNeg));
    g.add(pNeg);
    flaps.push({ obj: pNeg, sign: 1 });

    const pPos = pivot(`flexFlapPivot_${i * 2 + 2}`, 0, flexY + 0.01, zMax);
    const leafPos = rbox(innerW - 0.06, leafT, span, M.rubber, { bevel: 0.012, seg: 1 });
    leafPos.position.set(0, -leafT / 2, -span / 2);
    pPos.add(nm('flexFlapLeaf', leafPos));
    g.add(pPos);
    flaps.push({ obj: pPos, sign: -1 });
  }

  const applyFlexFlap = (deg) => {
    const rad = (baseTiltDeg + deg) * DEG;
    for (const f of flaps) f.obj.rotation.x = f.sign * rad;
  };
  applyFlexFlap(0);

  return {
    group: g,
    applyFlexFlap,
    samplePivots: flaps.slice(Math.floor(flaps.length / 2) - 1, Math.floor(flaps.length / 2) + 1).map((f) => ({
      obj: f.obj,
      axis: 'x',
      sign: f.sign,
    })),
  };
}

// 2 & 3. Kotak katup buang Clamshell + Belalai Teleskopik / Corong Conveyor (📐 REF-002)
export const GATE_OPEN_DEG = 42; // katup clamshell terbuka penuh (sendi 0..45°)

export function buildDischargeUnit(dim, dischargeMode, bodyMat, grain = 'Gandum') {
  const g = new THREE.Group();
  g.name = 'dischargeUnit';

  const { yConeBottom, yGateBottom, ySpoutTop, ySpoutTipRest, outletW } = dim;
  const boxW = outletW + 0.24; // 1,24 m
  const upperBoxBot = yGateBottom + 0.30; // 6,05 m
  const upperBoxH = yConeBottom - upperBoxBot; // 0,40 m

  const boxGroup = new THREE.Group();
  boxGroup.name = 'dischargeBox';
  boxGroup.add(nm('dischargeCollar', at(rbox(boxW, upperBoxH, boxW, M.darkSteel, BEVEL_PRESET.steel), 0, upperBoxBot + upperBoxH / 2, 0)));
  boxGroup.add(nm('dischargeTopFlange', at(rbox(boxW + 0.18, 0.055, boxW + 0.18, M.steel, BEVEL_PRESET.steel), 0, yConeBottom - 0.028, 0)));

  // 2 pelat pipi samping (±X) pelindung ruang ayun katup menghubungkan leher atas ke pelat adaptor belalai (R-MATE-01)
  const cheekH = upperBoxBot - ySpoutTop;
  for (const sx of [-1, 1]) {
    boxGroup.add(
      nm('gateSidePlate', at(rbox(0.06, cheekH, boxW + 0.08, M.darkSteel, BEVEL_PRESET.plate), sx * (boxW / 2 - 0.03), ySpoutTop + cheekH / 2, 0))
    );
  }
  boxGroup.add(nm('dischargeBottomFlange', at(rbox(boxW + 0.14, 0.055, boxW + 0.14, M.steel, BEVEL_PRESET.steel), 0, ySpoutTop + 0.028, 0)));

  // Poros engsel utama katup clamshell melintang di ±X
  const gateY = upperBoxBot + 0.03; // 6,08 m
  const gateR = 0.28;
  const hingeShaft = cyl(0.032, 0.032, boxW + 0.18, M.steel, 12);
  hingeShaft.rotation.z = Math.PI / 2;
  boxGroup.add(nm('clamshellShaft', at(hingeShaft, 0, gateY, 0)));

  // 2 Daun katup Clamshell melengkung busur (curved sector gate):
  // Pada 0°: titik terendah busur di y = 6,08 - 0,28 = 5,80 m → +15 cm DI ATAS ySpoutTop (5,65 m)!
  const gates = [];
  for (const sz of [-1, 1]) {
    const gp = pivot(`clamshellPivot_${sz > 0 ? 'sea' : 'land'}`, 0, gateY, 0);
    for (const sx of [-1, 1]) {
      gp.add(nm('clamshellArm', at(buildClamshellArm(gateR, 0.042, sz, M.steel), sx * (boxW / 2 + 0.036), 0, 0)));
    }
    gp.add(nm('clamshellJaw', buildCurvedClamshellJaw(boxW - 0.14, gateR, 0.038, sz, M.castIron)));

    // Silinder hidrolik penggerak lengkap (tabung + flens tutup + batang piston krom)
    boxGroup.add(nm('gateActuator', at(cyl(0.044, 0.044, 0.24, M.safetyYel, 12), boxW / 2 + 0.11, gateY + 0.18, sz * 0.28)));
    boxGroup.add(nm('gateActuatorRod', at(cyl(0.020, 0.020, 0.14, M.steel, 10), boxW / 2 + 0.11, gateY + 0.02, sz * 0.28)));
    boxGroup.add(nm('gateActuatorMount', at(rbox(0.14, 0.05, 0.09, M.darkSteel, BEVEL_PRESET.plate), boxW / 2 + 0.07, gateY + 0.28, sz * 0.28)));

    boxGroup.add(gp);
    gates.push({ obj: gp, sign: -sz });
  }
  g.add(boxGroup);

  const applyGate = (deg) => {
    const rad = deg * DEG;
    for (const gt of gates) gt.obj.rotation.x = gt.sign * rad;
    stream?.set({ flow: Math.min(1, deg / GATE_OPEN_DEG) });
  };

  const tipGroup = pivot('dischargeTipSocket', 0, ySpoutTipRest, 0);
  g.add(tipGroup);

  let applySpout = () => {};
  let stream = null; // mode conveyor tertutup rapat, alirannya tidak terlihat

  if (dischargeMode === 'truck') {
    const spoutGroup = new THREE.Group();
    spoutGroup.name = 'telescopicSpout';

    const cableX = 0.62; // sejajar persis: puli winch (0,62) → kabel vertikal (0,62) → telinga kait nozzle (0,62)
    const skirtH = 0.30;
    const nRings = 6;
    const rings = [];
    const cables = [];

    // Profil puli beralur V (lathe)
    const sheaveProfile = [
      [0.015, -0.028],
      [0.062, -0.028],
      [0.062, -0.018],
      [0.042, 0.0],
      [0.062, +0.018],
      [0.062, +0.028],
      [0.015, +0.028],
    ];

    for (const sx of [-1, 1]) {
      // Gearbox winch + motor penggerak silinder samping
      boxGroup.add(nm('spoutWinchBox', at(rbox(0.24, 0.26, 0.30, bodyMat, BEVEL_PRESET.steel), sx * (boxW / 2 + 0.14), upperBoxBot + 0.22, 0)));
      const motor = cyl(0.085, 0.085, 0.22, M.darkSteel, 14);
      motor.rotation.x = Math.PI / 2;
      boxGroup.add(nm('spoutWinchMotor', at(motor, sx * (boxW / 2 + 0.14), upperBoxBot + 0.22, 0.24)));

      boxGroup.add(nm('winchSheaveBracket', at(rbox(0.18, 0.06, 0.10, M.darkSteel, BEVEL_PRESET.plate), sx * (cableX + 0.04), ySpoutTop + 0.12, 0)));
      const sheave = lathe(sheaveProfile, M.safetyYel, 16);
      sheave.rotation.x = Math.PI / 2;
      boxGroup.add(nm('winchSheave', at(sheave, sx * cableX, ySpoutTop + 0.08, 0)));

      const cable = cyl(0.011, 0.011, 1.0, M.steel, 8);
      cable.name = 'spoutCable';
      spoutGroup.add(cable);
      cables.push({ mesh: cable, sx });
    }

    // 6 segmen akordeon/bellows fleksibel memakai profil lathe bergelombang + cincin tepi menyatu (1 mesh/segmen)
    for (let i = 0; i < nRings; i++) {
      const t = i / (nRings - 1);
      const rOut = 0.455 - t * 0.055;
      const rIn = rOut * 0.88;
      const bProf = [
        [rIn, -0.095],
        [rOut + 0.012, -0.052],
        [rOut + 0.012, -0.036],
        [rIn * 1.01, 0.0],
        [rOut, +0.048],
        [rIn, +0.095],
      ];
      const segG = new THREE.Group();
      segG.name = 'spoutBellowsSegment';
      segG.add(nm('bellowsPleat', lathe(bProf, M.rubber, 16)));
      spoutGroup.add(segG);
      rings.push(segG);
    }

    // Ujung bawah belalai: rok penyegel karet berbibir melengkung (lathe) + kerah kuning + padeye membulat
    const nozzleG = new THREE.Group();
    nozzleG.name = 'spoutNozzle';
    const skirtProfile = [
      [0.535, 0.0],
      [0.545, 0.025],
      [0.50, 0.09],
      [0.44, 0.21],
      [0.39, skirtH],
    ];
    nozzleG.add(nm('dustSealingSkirt', lathe(skirtProfile, M.rubber, 24)));
    nozzleG.add(nm('nozzleCollar', at(cyl(0.425, 0.435, 0.085, M.safetyYel, 22), 0, skirtH + 0.042, 0)));
    for (const sx of [-1, 1]) {
      // Padeye menjulur dari kerah (±0,40) hingga ujung membulat di ±0,65 (lubang pusat di cableX = ±0,62)
      nozzleG.add(nm('cableLug', at(buildPadeyeLug(0.25, 0.072, 0.045, sx, M.steel), sx * 0.40, skirtH + 0.042, 0)));
    }
    tipGroup.add(nozzleG);

    // Aliran biji (§202) keluar dari lubang dalam belalai: rIn cincin terbawah 0,40 × 0,88 = 0,35 m
    stream = createGrainStream({ name: 'spoutGrainPour', grain, shape: { r: 0.352 }, v0: 3.5, dust: 0.5, seed: 7 }); // ❓ 3,5 m/s setelah turun ±1 m di belalai
    stream.group.position.y = skirtH + 0.05;
    tipGroup.add(stream.group);
    g.add(spoutGroup);

    applySpout = (ext) => {
      const tipY = ySpoutTipRest - ext;
      tipGroup.position.y = tipY;

      const bellowsTop = ySpoutTop;
      const bellowsBot = tipY + skirtH + 0.05;
      const span = Math.max(0.4, bellowsTop - bellowsBot);
      const segH = span / nRings;
      const scaleY = Math.max(0.72, (segH / 0.19) * 1.12);

      for (let i = 0; i < nRings; i++) {
        rings[i].position.y = bellowsTop - (i + 0.5) * segH;
        rings[i].scale.y = scaleY;
      }

      const cableTop = ySpoutTop + 0.08;
      const cableBot = tipY + skirtH + 0.042;
      const cableLen = Math.max(0.2, cableTop - cableBot);
      for (const c of cables) {
        c.mesh.scale.y = cableLen;
        c.mesh.position.set(c.sx * cableX, (cableTop + cableBot) / 2, 0);
      }
    };
    applySpout(0);
  } else {
    // Mode 'conveyor': corong transisi tertutup dengan flens penguat sampai y = 1,20 m (❓ asumsi elevasi conveyor dermaga)
    const convY = 1.2;
    tipGroup.position.y = convY;

    const chuteG = new THREE.Group();
    chuteG.name = 'conveyorChute';
    const upperH = ySpoutTop - convY - 0.35;
    chuteG.add(nm('conveyorTransition', at(rbox(0.92, upperH, 0.92, M.darkSteel, BEVEL_PRESET.structural), 0, convY + 0.35 + upperH / 2, 0)));
    // 2 cincin flens pengaku di badan corong conveyor agar tidak seperti balok polos
    for (const fy of [convY + 1.35, convY + 2.75]) {
      chuteG.add(nm('conveyorFlange', at(rbox(1.04, 0.06, 1.04, M.steel, BEVEL_PRESET.plate), 0, fy, 0)));
    }
    chuteG.add(nm('conveyorSkirt', at(rbox(1.04, 0.35, 1.04, M.rubber, BEVEL_PRESET.rubber), 0, convY + 0.175, 0)));

    const braceLen = dim.halfSpan - 0.46;
    for (const sz of [-1, 1]) {
      chuteG.add(
        nm('conveyorChuteBrace', at(rbox(0.14, 0.14, braceLen, M.steel, BEVEL_PRESET.steel), 0, convY + 1.1, sz * (0.46 + braceLen / 2)))
      );
    }
    g.add(chuteG);
  }

  return {
    group: g,
    tipGroup,
    stream,
    applyGate,
    applySpout,
    gatePivots: gates.map((gt) => ({ obj: gt.obj, axis: 'x', sign: gt.sign })),
  };
}
