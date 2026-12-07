// Submodul mekanisme gerak Eco-Hopper (R-KIN-01: Kinematic First):
//   1. Sistem penyekat debu Flex-Flap (balok prisma V-terbalik baja tekan + sirip karet berengsel)
//   2. Kotak leher & katup buang Clamshell (2 daun lengkung buka-tutup, terpisah bersih dari belalai)
//   3. Belalai teleskopik anti-debu + puli & kabel winch sejajar (mode 'truck') atau corong conveyor
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, extrude, at, nm, pivot } from '../../../core/helpers.js';

const DEG = Math.PI / 180;

// Buat profil 2D balok V-terbalik (atap runcing baja tekan SAMSON Flex-Flap, 📐 REF-001).
// Di bidang XY (Z hasil extrude sepanjang innerW, lalu diputar agar memanjang di sumbu X).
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
  // Extrude sepanjang +Z [0..len] → geser ke tengah lalu putar +90° di sumbu Y agar memanjang di sumbu X
  m.geometry.translate(0, 0, -len / 2);
  m.rotation.y = Math.PI / 2;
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

  // Balok baja tekan profil V-terbalik melintang sejajar sumbu X (jumlah = nBays + 1)
  for (let i = 0; i <= nBays; i++) {
    const z = -innerW / 2 + i * pitch;
    const isEdge = i === 0 || i === nBays;
    const wThis = isEdge ? beamBaseW * 0.65 : beamBaseW;
    const zPos = isEdge ? z - Math.sign(z) * (wThis / 2) : z;

    if (isEdge) {
      g.add(nm('flexFlapBeam', at(rbox(innerW, beamBaseH + beamRidgeH * 0.65, wThis, M.darkSteel, { bevel: 0.008, seg: 1 }), 0, flexY + (beamBaseH + beamRidgeH * 0.65) / 2, zPos)));
    } else {
      const vBeam = buildInvertedVBeam(innerW, wThis, beamBaseH, beamRidgeH, M.darkSteel);
      vBeam.position.set(0, flexY, zPos);
      g.add(nm('flexFlapBeam', vBeam));
    }
  }

  // Sepasang sirip karet fleksibel di tiap celah (engsel tepat di tepi bawah balok V-terbalik)
  for (let i = 0; i < nBays; i++) {
    const zMin = -innerW / 2 + i * pitch + (i === 0 ? beamBaseW * 0.65 : beamBaseW / 2);
    const zMax = -innerW / 2 + (i + 1) * pitch - (i === nBays - 1 ? beamBaseW * 0.65 : beamBaseW / 2);
    const span = (zMax - zMin) / 2 - 0.008;

    const pNeg = pivot(`flexFlapPivot_${i * 2 + 1}`, 0, flexY + 0.01, zMin);
    const leafNeg = rbox(innerW - 0.06, leafT, span, M.rubber, { bevel: 0.008, seg: 1 });
    leafNeg.position.set(0, -leafT / 2, span / 2);
    pNeg.add(nm('flexFlapLeaf', leafNeg));
    g.add(pNeg);
    flaps.push({ obj: pNeg, sign: 1 });

    const pPos = pivot(`flexFlapPivot_${i * 2 + 2}`, 0, flexY + 0.01, zMax);
    const leafPos = rbox(innerW - 0.06, leafT, span, M.rubber, { bevel: 0.008, seg: 1 });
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
// Susunan vertikal bertingkat bebas tumpang tindih:
//   yConeBottom (6,45 m) ─ kotak leher atas (6,08..6,45) ─ ruang ayun katup clamshell (5,76..6,08)
//   ─ pelat adaptor belalai (5,64..5,70) ─ belalai teleskopik (4,50..5,64, turun ke 2,70 m).
export function buildDischargeUnit(dim, dischargeMode, bodyMat) {
  const g = new THREE.Group();
  g.name = 'dischargeUnit';

  const { yConeBottom, yGateBottom, ySpoutTop, ySpoutTipRest, outletW } = dim;
  const boxW = outletW + 0.24; // 1,24 m
  const upperBoxBot = yGateBottom + 0.30; // 6,05 m
  const upperBoxH = yConeBottom - upperBoxBot; // 0,40 m

  // Kotak leher atas & flens baut ke dasar kerucut corong
  const boxGroup = new THREE.Group();
  boxGroup.name = 'dischargeBox';
  boxGroup.add(nm('dischargeCollar', at(rbox(boxW, upperBoxH, boxW, M.darkSteel, { bevel: 0.012, seg: 1 }), 0, upperBoxBot + upperBoxH / 2, 0)));
  boxGroup.add(nm('dischargeTopFlange', at(rbox(boxW + 0.16, 0.05, boxW + 0.16, M.steel, { bevel: 0.01, seg: 1 }), 0, yConeBottom - 0.025, 0)));

  // 2 pelat pipi samping (±X) pelindung ruang ayun katup menghubungkan leher atas ke pelat adaptor belalai (R-MATE-01)
  const cheekH = upperBoxBot - ySpoutTop;
  for (const sx of [-1, 1]) {
    boxGroup.add(
      nm('gateSidePlate', at(rbox(0.06, cheekH, boxW + 0.08, M.darkSteel, { bevel: 0.01, seg: 1 }), sx * (boxW / 2 - 0.03), ySpoutTop + cheekH / 2, 0))
    );
  }
  // Pelat adaptor bawah ruang katup di y = ySpoutTop (5,65 m) tempat pangkal belalai/corong dibaut
  boxGroup.add(nm('dischargeBottomFlange', at(rbox(boxW + 0.12, 0.055, boxW + 0.12, M.steel, { bevel: 0.01, seg: 1 }), 0, ySpoutTop + 0.028, 0)));

  // 2 Daun katup Clamshell (sector gate): poros sejajar X di y = 6,08 m, z = 0, radius = 0,28 m
  // Pada 0°: tepi bawah daun di y = 6,08 - 0,28 - 0,025 = 5,775 m → +12,5 cm DI ATAS ySpoutTop (5,65 m)!
  const gateY = upperBoxBot + 0.03; // 6,08 m
  const gateR = 0.28;
  const leafDepth = outletW / 2 - 0.01;
  const gates = [];

  for (const sz of [-1, 1]) {
    const gp = pivot(`clamshellPivot_${sz > 0 ? 'sea' : 'land'}`, 0, gateY, 0);
    for (const sx of [-1, 1]) {
      gp.add(
        nm(
          'clamshellArm',
          at(rbox(0.045, gateR, 0.10, M.steel, { bevel: 0.008, seg: 1 }), sx * (boxW / 2 + 0.035), -gateR / 2, sz * 0.14)
        )
      );
    }
    const jaw = rbox(boxW - 0.14, 0.05, leafDepth, M.castIron, { bevel: 0.01, seg: 1 });
    jaw.position.set(0, -gateR, sz * (leafDepth / 2));
    gp.add(nm('clamshellJaw', jaw));

    // Silinder hidrolik penggerak di dinding luar kotak leher atas
    boxGroup.add(nm('gateActuator', at(cyl(0.042, 0.042, 0.30, M.safetyYel, 10), boxW / 2 + 0.11, gateY + 0.14, sz * 0.30)));

    boxGroup.add(gp);
    gates.push({ obj: gp, sign: -sz });
  }
  g.add(boxGroup);

  const applyGate = (deg) => {
    const rad = deg * DEG;
    for (const gt of gates) gt.obj.rotation.x = gt.sign * rad;
  };
  applyGate(0);

  // Grup titik ujung buang (socket dischargeChute menempel di sini agar bergerak otomatis)
  const tipGroup = pivot('dischargeTipSocket', 0, ySpoutTipRest, 0);
  g.add(tipGroup);

  let applySpout = () => {};

  if (dischargeMode === 'truck') {
    const spoutGroup = new THREE.Group();
    spoutGroup.name = 'telescopicSpout';

    const cableX = 0.62; // sejajar persis: puli winch (0,62) → kabel vertikal (0,62) → telinga kait nozzle (0,62), +13 cm di luar bellows!
    const skirtH = 0.30;
    const nRings = 6;
    const rings = [];
    const cables = [];

    // 2 kotak motor winch + puli pengarah di x = ±cableX (0 cm melayang!)
    for (const sx of [-1, 1]) {
      boxGroup.add(nm('spoutWinchBox', at(rbox(0.24, 0.28, 0.32, bodyMat, { bevel: 0.01, seg: 1 }), sx * (boxW / 2 + 0.15), upperBoxBot + 0.22, 0)));
      // Lengan & roda puli pengarah kabel tepat di x = sx * cableX
      boxGroup.add(nm('winchSheaveBracket', at(rbox(0.18, 0.06, 0.10, M.darkSteel, { bevel: 0.008, seg: 1 }), sx * (cableX + 0.04), ySpoutTop + 0.12, 0)));
      const sheave = cyl(0.055, 0.055, 0.05, M.safetyYel, 12);
      sheave.rotation.x = Math.PI / 2;
      boxGroup.add(nm('winchSheave', at(sheave, sx * cableX, ySpoutTop + 0.08, 0)));

      const cable = cyl(0.011, 0.011, 1.0, M.steel, 8);
      cable.name = 'spoutCable';
      spoutGroup.add(cable);
      cables.push({ mesh: cable, sx });
    }

    // 6 segmen akordeon/bellows fleksibel (radius atas 0,46 m → selalu di dalam x = 0,62 m!)
    for (let i = 0; i < nRings; i++) {
      const t = i / (nRings - 1);
      const rOuter = 0.46 - t * 0.06;
      const segG = new THREE.Group();
      segG.name = 'spoutBellowsSegment';
      segG.add(nm('bellowsPleat', cyl(rOuter, rOuter * 0.92, 0.19, M.darkSteel, 18)));
      segG.add(nm('bellowsRing', at(cyl(rOuter + 0.022, rOuter + 0.022, 0.036, M.darkSteel, 18), 0, -0.08, 0)));
      spoutGroup.add(segG);
      rings.push(segG);
    }

    // Ujung bawah belalai: rok penyegel debu karet + kerah kuning + 2 telinga kait sejajar tepat di ±cableX
    const nozzleG = new THREE.Group();
    nozzleG.name = 'spoutNozzle';
    nozzleG.add(nm('dustSealingSkirt', at(cyl(0.39, 0.54, skirtH, M.rubber, 20), 0, skirtH / 2, 0)));
    nozzleG.add(nm('nozzleCollar', at(cyl(0.43, 0.43, 0.08, M.safetyYel, 20), 0, skirtH + 0.04, 0)));
    for (const sx of [-1, 1]) {
      // Lengan kait menjulur dari kerah (0,42) ke ujung kait (0,64) sehingga lubang kabel tepat di cableX = 0,62
      nozzleG.add(nm('cableLug', at(rbox(0.24, 0.06, 0.08, M.steel, { bevel: 0.008, seg: 1 }), sx * 0.53, skirtH + 0.04, 0)));
    }
    tipGroup.add(nozzleG);
    g.add(spoutGroup);

    applySpout = (ext) => {
      const tipY = ySpoutTipRest - ext;
      tipGroup.position.y = tipY;

      const bellowsTop = ySpoutTop; // 5,65 m (tepat menempel bawah pelat adaptor, 12,5 cm di bawah daun katup!)
      const bellowsBot = tipY + skirtH + 0.05;
      const span = Math.max(0.4, bellowsTop - bellowsBot);
      const segH = span / nRings;
      const scaleY = Math.max(0.72, (segH / 0.19) * 1.12);

      for (let i = 0; i < nRings; i++) {
        rings[i].position.y = bellowsTop - (i + 0.5) * segH;
        rings[i].scale.y = scaleY;
      }

      const cableTop = ySpoutTop + 0.08; // tepat dari pusat puli winchSheave!
      const cableBot = tipY + skirtH + 0.04; // tepat ke pusat telinga cableLug!
      const cableLen = Math.max(0.2, cableTop - cableBot);
      for (const c of cables) {
        c.mesh.scale.y = cableLen;
        c.mesh.position.set(c.sx * cableX, (cableTop + cableBot) / 2, 0);
      }
    };
    applySpout(0);
  } else {
    // Mode 'conveyor': corong transisi tertutup sampai y = 1,20 m (❓ asumsi elevasi conveyor dermaga)
    const convY = 1.2;
    tipGroup.position.y = convY;

    const chuteG = new THREE.Group();
    chuteG.name = 'conveyorChute';
    const upperH = ySpoutTop - convY - 0.35;
    chuteG.add(nm('conveyorTransition', at(rbox(0.92, upperH, 0.92, M.darkSteel, { bevel: 0.015, seg: 1 }), 0, convY + 0.35 + upperH / 2, 0)));
    chuteG.add(nm('conveyorSkirt', at(rbox(1.04, 0.35, 1.04, M.rubber, { bevel: 0.012, seg: 1 }), 0, convY + 0.175, 0)));

    const braceLen = dim.halfSpan - 0.46;
    for (const sz of [-1, 1]) {
      chuteG.add(
        nm('conveyorChuteBrace', at(rbox(0.14, 0.14, braceLen, M.steel, { bevel: 0.01, seg: 1 }), 0, convY + 1.1, sz * (0.46 + braceLen / 2)))
      );
    }
    g.add(chuteG);
  }

  return {
    group: g,
    tipGroup,
    applyGate,
    applySpout,
    gatePivots: gates.map((gt) => ({ obj: gt.obj, axis: 'x', sign: gt.sign })),
  };
}
