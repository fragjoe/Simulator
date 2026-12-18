// Akses & utilitas Gedung Kantor Staf Pelabuhan (OB):
// pintu masuk utama ganda berengsel (mainDoor), tangga luar baja bertingkat di sisi -X,
// kabinet panel MCC berengsel di -Z (panelDoor), dan rak unit outdoor AC berkipas putar (acFanSpin).
import * as THREE from 'three';
import {
  rbox, cyl, pipeBetween, at, nm, pivot,
  BEVEL_PRESET, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';

const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;

// 1. Pintu masuk utama ganda (Lt.1 di +Z) dengan kusen berlapis R-ART-01 & 2 engsel kiri-kanan.
export function buildMainEntranceDoor(cfg, mats) {
  const { depth, floorYs, doorW, doorH } = cfg;
  const halfD = depth / 2;
  const y0 = floorYs[0];
  const fT = 0.08;
  const fD = 0.28;

  const doorRoot = new THREE.Group();
  doorRoot.name = 'mainDoor';

  // Kusen keliling menempel rapat pada lubang dinding Lt.1
  const frameGrp = new THREE.Group();
  frameGrp.name = 'mainDoorFrame';
  frameGrp.add(nm('doorFrameTop', at(rbox(doorW + 0.08, fT, fD, mats.darkSteel, B_PLATE), 0, y0 + doorH - fT / 2, halfD - 0.12)));
  for (const sx of [-1, 1]) {
    frameGrp.add(nm(
      `doorFrameJamb${sx > 0 ? 'R' : 'L'}`,
      at(rbox(fT, doorH, fD, mats.darkSteel, B_PLATE), sx * (doorW / 2 - fT / 2), y0 + doorH / 2, halfD - 0.12),
    ));
  }
  frameGrp.add(nm('doorThreshold', at(rbox(doorW, 0.03, fD + 0.04, mats.steel, B_PLATE), 0, y0 + 0.015, halfD - 0.12)));
  mergeStaticByMaterial(frameGrp, 'mainDoorFrame', { recursive: true });
  doorRoot.add(frameGrp);

  // 2 daun pintu ganda membuka keluar (+Z) pada engsel tepi kiri & kanan
  const leafW = (doorW - fT * 2) * 0.5 - 0.01;
  const leafH = doorH - fT - 0.04;
  const leafT = 0.055;
  const zHinge = halfD - 0.02;

  const makeLeaf = (side) => {
    const sx = side === 'L' ? -1 : 1;
    const p = pivot(`mainDoorPivot${side}`, sx * (doorW / 2 - fT), y0 + 0.03, zHinge);
    const leafGrp = new THREE.Group();
    const xDir = -sx; // dari engsel mengarah ke tengah bukaan

    // Bingkai daun pintu (atas, bawah, engsel, tengah) + panel kaca di tengah
    const railW = 0.11;
    leafGrp.add(nm(`doorLeafStileOuter${side}`, at(rbox(railW, leafH, leafT, mats.darkSteel, B_PLATE), xDir * (railW / 2), leafH / 2, -leafT / 2)));
    leafGrp.add(nm(`doorLeafStileInner${side}`, at(rbox(railW, leafH, leafT, mats.darkSteel, B_PLATE), xDir * (leafW - railW / 2), leafH / 2, -leafT / 2)));
    leafGrp.add(nm(`doorLeafTopRail${side}`, at(rbox(leafW - railW * 2, 0.14, leafT, mats.darkSteel, B_PLATE), xDir * (leafW / 2), leafH - 0.07, -leafT / 2)));
    leafGrp.add(nm(`doorLeafKickPlate${side}`, at(rbox(leafW - railW * 2, 0.42, leafT, mats.steel, B_PLATE), xDir * (leafW / 2), 0.21, -leafT / 2)));
    // Gagang tarik baja vertikal di kedua sisi daun
    const hx = xDir * (leafW - 0.14);
    for (const sz of [-1, 1]) {
      const hz = -leafT / 2 + sz * (leafT / 2 + 0.045);
      leafGrp.add(pipeBetween(
        new THREE.Vector3(hx, 0.90, hz),
        new THREE.Vector3(hx, 1.38, hz),
        0.016, mats.steel, `doorPullBar${side}_${sz > 0 ? 'Out' : 'In'}`,
      ));
      for (const hy of [0.94, 1.34]) {
        leafGrp.add(pipeBetween(
          new THREE.Vector3(hx, hy, -leafT / 2),
          new THREE.Vector3(hx, hy, hz),
          0.012, mats.steel, `doorPullPost${side}_${sz > 0 ? 'Out' : 'In'}_${hy}`,
        ));
      }
    }
    mergeStaticByMaterial(leafGrp, `mainDoorLeaf${side}`, { recursive: true });
    // Panel kaca terpisah (transparan noMerge)
    const pane = rbox(leafW - railW * 2, leafH - 0.56, 0.02, mats.glass, { bevel: 0 });
    p.add(leafGrp, nm(`doorLeafGlass${side}`, at(pane, xDir * (leafW / 2), 0.42 + (leafH - 0.56) / 2, -leafT / 2)));
    return p;
  };

  const mainDoorPivotL = makeLeaf('L');
  const mainDoorPivotR = makeLeaf('R');
  doorRoot.add(mainDoorPivotL, mainDoorPivotR);

  return { doorRoot, mainDoorPivotL, mainDoorPivotR };
}

// 2. Tangga luar baja 2-jalur sejajar (dog-leg / U-turn antar-bordes) di sisi kiri (-X) untuk gedung >= 2 lantai.
export function buildExternalStair(cfg, mats) {
  const { type, floors, width, floorYs, stairZRange } = cfg;
  const stairRoot = new THREE.Group();
  stairRoot.name = 'externalStair';
  if (floors < 2 || !stairZRange || stairZRange.maxFloor < 1) return { stairRoot };

  const halfW = width / 2;
  const { zFrontLand, zBackLand, landD, maxFloor } = stairZRange;
  const twoLanes = maxFloor >= 2;
  const laneW = twoLanes ? 1.15 : 1.25;
  const gapX = twoLanes ? 0.10 : 0;
  const totalW = twoLanes ? (laneW * 2 + gapX) : laneW;

  const xWall = -halfW;
  const xInRight = xWall - 0.04;
  const xInLeft = xInRight - laneW;
  const xInMid = (xInRight + xInLeft) * 0.5;
  const xOutRight = twoLanes ? (xInLeft - gapX) : xInRight;
  const xOutLeft = twoLanes ? (xOutRight - laneW) : xInLeft;
  const xOutMid = (xOutRight + xOutLeft) * 0.5;
  const xLandMid = (xInRight + xOutLeft) * 0.5;
  const xCol = xOutLeft + 0.07;

  // Tiang kolom sudut luar bordes (depan & belakang) duduk tepat di y = 0
  const topYFront = floorYs[maxFloor % 2 === 1 ? maxFloor : Math.max(1, maxFloor - 1)];
  const topYBack = twoLanes ? floorYs[maxFloor % 2 === 0 ? maxFloor : maxFloor - 1] : 0;
  const frontCols = [zFrontLand - landD * 0.5 + 0.08, zFrontLand + landD * 0.5 - 0.08];
  frontCols.forEach((cz, i) => {
    stairRoot.add(nm(`stairColF_${i}`, at(rbox(0.14, topYFront, 0.14, mats.darkSteel, B_PLATE), xCol, topYFront / 2, cz)));
    stairRoot.add(nm(`stairColFBase_${i}`, at(rbox(0.28, 0.04, 0.28, mats.darkSteel, B_PLATE), xCol, 0.02, cz)));
  });
  if (topYBack > 0.35) {
    const backCols = [zBackLand - landD * 0.5 + 0.08, zBackLand + landD * 0.5 - 0.08];
    backCols.forEach((cz, i) => {
      stairRoot.add(nm(`stairColB_${i}`, at(rbox(0.14, topYBack, 0.14, mats.darkSteel, B_PLATE), xCol, topYBack / 2, cz)));
      stairRoot.add(nm(`stairColBBase_${i}`, at(rbox(0.28, 0.04, 0.28, mats.darkSteel, B_PLATE), xCol, 0.02, cz)));
    });
  }

  const rH = 1.05;
  const addRailSeg = (p0, p1, tag) => {
    stairRoot.add(pipeBetween(
      new THREE.Vector3(p0[0], p0[1] + rH, p0[2]),
      new THREE.Vector3(p1[0], p1[1] + rH, p1[2]),
      0.024, mats.safetyYel, `${tag}Top`,
    ));
    stairRoot.add(pipeBetween(
      new THREE.Vector3(p0[0], p0[1] + rH * 0.52, p0[2]),
      new THREE.Vector3(p1[0], p1[1] + rH * 0.52, p1[2]),
      0.018, mats.darkSteel, `${tag}Mid`,
    ));
  };

  for (let f = 1; f <= maxFloor; f++) {
    const yBot = f === 1 ? 0 : floorYs[f - 1];
    const yTop = floorYs[f];
    const dy = yTop - yBot;
    // Ganjil: jalur dalam (dekat dinding) naik -Z -> +Z ke zFrontLand; Genap: jalur luar naik +Z -> -Z ke zBackLand
    const goForward = f % 2 === 1;
    const zTopLand = goForward ? zFrontLand : zBackLand;
    const zStart = goForward ? (zBackLand + landD * 0.5) : (zFrontLand - landD * 0.5);
    const zEnd = goForward ? (zFrontLand - landD * 0.5) : (zBackLand + landD * 0.5);
    const runZ = Math.abs(zEnd - zStart);
    const dirSign = Math.sign(zEnd - zStart);

    const xLaneInner = goForward ? xInRight : xOutRight;
    const xLaneOuter = goForward ? xInLeft : xOutLeft;
    const xLaneMid = goForward ? xInMid : xOutMid;

    // Bordes penuh selebar 2 jalur menempel rapat ke dinding -X agar U-turn & akses pintu 100% leluasa
    stairRoot.add(nm(
      `stairLandingF${f}`,
      at(rbox(totalW + 0.10, 0.12, landD, mats.grating, B_PLATE), xLandMid + 0.03, yTop - 0.06, zTopLand),
    ));
    stairRoot.add(nm(
      `stairLandingRimF${f}`,
      at(rbox(0.08, 0.18, landD + 0.06, mats.darkSteel, B_PLATE), xOutLeft + 0.04, yTop - 0.09, zTopLand),
    ));

    // Pelat dasar pijakan tangga Lt.1 duduk tepat di y = 0 (jalur dalam)
    if (f === 1) {
      stairRoot.add(nm('stairFootPad', at(rbox(laneW + 0.16, 0.08, 0.56, mats.concreteDk, B_PLATE), xLaneMid, 0.04, zStart)));
    }

    // Stringer miring + anak tangga kisi (digabung tegak agar Box3 akurat)
    const runHolder = new THREE.Group();
    const yStrBot = f === 1 ? 0.12 : yBot;
    const dyStr = yTop - yStrBot;
    const len = Math.max(0.5, Math.hypot(runZ, dyStr) - 0.14);
    const angle = Math.atan2(dyStr, runZ);
    for (const sx of [xLaneOuter + 0.04, xLaneInner - 0.04]) {
      const str = rbox(0.06, 0.18, len, mats.darkSteel, B_PLATE);
      str.position.set(sx, (yStrBot + yTop) * 0.5, (zStart + zEnd) * 0.5);
      str.rotation.x = -dirSign * angle;
      runHolder.add(nm(`stairStringerF${f}_${sx < xLaneMid ? 'O' : 'I'}`, str));
    }
    const stepN = Math.max(8, Math.round(dy / 0.22));
    for (let s = 1; s <= stepN; s++) {
      const frac = s / (stepN + 1);
      const sy = yBot + dy * frac;
      const sz = zStart + (zEnd - zStart) * frac;
      runHolder.add(nm(`stairTreadF${f}_${s}`, at(rbox(laneW - 0.08, 0.045, 0.26, mats.grating, { bevel: 0.004, seg: 1 }), xLaneMid, sy, sz)));
    }
    mergeStaticUpright(runHolder, stairRoot, `stairFlightF${f}`);

    // Pagar tangga miring: jalur dalam hanya di sisi luar celah tengah; jalur luar di kedua sisi
    const flightRailXs = goForward ? [xLaneOuter + 0.04] : [xLaneOuter + 0.04, xLaneInner - 0.04];
    flightRailXs.forEach((rx, ri) => {
      addRailSeg([rx, yBot, zStart], [rx, yTop, zEnd], `stairRailF${f}_${ri}`);
      for (let p = 0; p <= 3; p++) {
        const frac = p / 3;
        const py = yBot + dy * frac;
        const pz = zStart + (zEnd - zStart) * frac;
        stairRoot.add(pipeBetween(
          new THREE.Vector3(rx, py, pz),
          new THREE.Vector3(rx, py + rH, pz),
          0.020, mats.darkSteel, `stairPostF${f}_${ri}_${p}`,
        ));
      }
    });

    // Pagar tepi bordes lantai f (sisi luar penuh + ujung bordes; sisi buka tangga tetap terbuka untuk naik/turun!)
    const zLandOuter = zTopLand + dirSign * (landD * 0.5 - 0.04);
    const zLandInner = zTopLand - dirSign * (landD * 0.5 - 0.04);
    addRailSeg([xOutLeft + 0.04, yTop, zLandInner], [xOutLeft + 0.04, yTop, zLandOuter], `landRailOutF${f}`);
    for (const pz of [zLandInner, zLandOuter]) {
      stairRoot.add(pipeBetween(
        new THREE.Vector3(xOutLeft + 0.04, yTop, pz),
        new THREE.Vector3(xOutLeft + 0.04, yTop + rH, pz),
        0.020, mats.darkSteel, `landPostOutF${f}_${pz > zTopLand ? 'F' : 'B'}`,
      ));
    }

    // Pada bordes paling atas (tidak ada tangga lanjut), tutup tepi jalur sebelah agar tidak ada celah jatuh terbuka
    if (twoLanes && f === maxFloor) {
      const xBlockA = goForward ? (xOutLeft + 0.04) : (xInLeft + 0.04);
      const xBlockB = goForward ? (xOutRight - 0.04) : xWall;
      addRailSeg([xBlockA, yTop, zLandInner], [xBlockB, yTop, zLandInner], `landRailGuardF${f}`);
      stairRoot.add(pipeBetween(
        new THREE.Vector3(xBlockB, yTop, zLandInner),
        new THREE.Vector3(xBlockB, yTop + rH, zLandInner),
        0.020, mats.darkSteel, `landPostGuardF${f}`,
      ));
    }

    const isModularCorridor = type === 'modularOffice' && goForward;
    if (!isModularCorridor) {
      addRailSeg([xOutLeft + 0.04, yTop, zLandOuter], [xWall, yTop, zLandOuter], `landRailEndF${f}`);
      // Tiang tengah pagar ujung bordes bila 2 jalur
      if (twoLanes) {
        stairRoot.add(pipeBetween(
          new THREE.Vector3(xLandMid, yTop, zLandOuter),
          new THREE.Vector3(xLandMid, yTop + rH, zLandOuter),
          0.020, mats.darkSteel, `landPostMidF${f}`,
        ));
      }
      // Pintu akses tangga berkusen, daun pintu, kaca intip & gagang (R-ART-01) bebas pilaster
      stairRoot.add(nm(`stairDoorFrameF${f}`, at(rbox(0.08, 2.16, 1.02, mats.darkSteel, B_PLATE), xWall - 0.02, yTop + 1.08, zTopLand)));
      stairRoot.add(nm(`stairDoorLeafF${f}`, at(rbox(0.05, 2.04, 0.88, mats.steel, B_PLATE), xWall - 0.05, yTop + 1.06, zTopLand)));
      stairRoot.add(nm(`stairDoorWindowF${f}`, at(rbox(0.03, 0.52, 0.30, mats.windowCavity, { bevel: 0 }), xWall - 0.075, yTop + 1.54, zTopLand)));
      stairRoot.add(nm(`stairDoorHandleF${f}`, at(rbox(0.06, 0.16, 0.04, mats.darkSteel, B_PLATE), xWall - 0.09, yTop + 1.04, zTopLand + dirSign * 0.30)));
    }
  }

  mergeStaticByMaterial(stairRoot, 'externalStair', { recursive: true });
  return { stairRoot };
}

// 3. Zona utilitas: kabinet panel MCC di dinding belakang (-Z) & unit AC outdoor tersebar per jarak jendela di bawah ambang.
export function buildUtilityZone(cfg, mats) {
  const { width, depth, plinthH, baysX, mccBay, mccX } = cfg;
  const halfW = width / 2;
  const halfD = depth / 2;
  const bayW = width / baysX;

  // --- Kabinet Panel MCC di dinding belakang (-Z, sejajar bay masif bebas jendela) ---
  const mccGrp = new THREE.Group();
  mccGrp.name = 'mccPanelCabinet';
  const mccW = 1.45;
  const mccH = 1.75;
  const mccD = 0.46;
  const mccZ = -halfD - mccD / 2;

  // Pondasi dudukan beton MCC duduk tepat di y = 0 sampai plinthH
  mccGrp.add(nm('mccPedestal', at(rbox(mccW + 0.16, plinthH, mccD + 0.16, mats.concreteDk, B_PLATE), mccX, plinthH / 2, mccZ)));
  // Bodi kabinet MCC
  mccGrp.add(nm('mccCabinetBody', at(rbox(mccW, mccH, mccD - 0.05, mats.steel, B_STEEL), mccX, plinthH + mccH / 2, -halfD - (mccD - 0.05) / 2)));
  // Tray pipa kabel masuk ke dinding belakang
  mccGrp.add(nm('mccCableTray', at(rbox(0.24, 0.72, 0.14, mats.darkSteel, B_PLATE), mccX, plinthH + mccH + 0.34, -halfD - 0.07)));
  mergeStaticByMaterial(mccGrp, 'mccPanelCabinet', { recursive: true });

  // Pintu kabinet MCC berengsel (joint `panelDoor`)
  const panelDoorPivot = pivot('panelDoor', mccX + mccW / 2 - 0.03, plinthH + 0.05, -halfD - mccD);
  const pDoor = new THREE.Group();
  pDoor.add(nm('panelDoorLeaf', at(rbox(mccW - 0.06, mccH - 0.10, 0.04, mats.steel, B_PLATE), -(mccW - 0.06) / 2, (mccH - 0.10) / 2, 0.02)));
  pDoor.add(nm('panelDoorHandle', at(rbox(0.05, 0.22, 0.06, mats.darkSteel, B_PLATE), -(mccW - 0.18), (mccH - 0.10) * 0.5, -0.02)));
  mergeStaticByMaterial(pDoor, 'panelDoorLeaf', { recursive: true });
  panelDoorPivot.add(pDoor);
  mccGrp.add(panelDoorPivot);

  // --- Unit AC Outdoor berkipas tersebar berjarak per selang 2 bay di bawah ambang jendela (-Z, 0 tabrakan kaca!) ---
  const acGrp = new THREE.Group();
  acGrp.name = 'acOutdoorUnits';
  const fanPivots = [];

  const acBays = [];
  for (let i = 0; i < baysX; i += 2) {
    if (i === mccBay) {
      if (i + 1 < baysX && i + 1 !== mccBay) acBays.push(i + 1);
      continue;
    }
    acBays.push(i);
  }
  if (acBays.length === 0) {
    for (let i = 0; i < baysX; i++) {
      if (i !== mccBay) { acBays.push(i); break; }
    }
  }

  acBays.forEach((bayIdx, i) => {
    const ux = -halfW + (bayIdx + 0.5) * bayW;
    // Duduk di bawah sill jendela (sillY = plinthH + 0,95; atap bodi AC di plinthH + 0,76 → celah aman 19 cm)
    const uy = plinthH + 0.48;
    const uz = -halfD - 0.26;
    // Braket baja siku menempel dinding -Z di atas plinth
    for (const bx of [-0.36, 0.36]) {
      acGrp.add(nm(`acBracketH_${i}_${bx > 0 ? 'R' : 'L'}`, at(rbox(0.06, 0.05, 0.50, mats.darkSteel, B_PLATE), ux + bx, uy - 0.30, -halfD - 0.25)));
      acGrp.add(nm(`acBracketV_${i}_${bx > 0 ? 'R' : 'L'}`, at(rbox(0.06, 0.24, 0.06, mats.darkSteel, B_PLATE), ux + bx, uy - 0.38, -halfD - 0.03)));
    }
    // Bodi unit outdoor AC
    acGrp.add(nm(`acUnitBody_${i}`, at(rbox(0.92, 0.56, 0.42, mats.acWhite, B_STEEL), ux, uy, uz)));
    acGrp.add(nm(`acGrilleRing_${i}`, at(cyl(0.22, 0.22, 0.04, mats.darkSteel), ux - 0.14, uy, uz - 0.21)));
    acGrp.children[acGrp.children.length - 1].rotation.x = Math.PI / 2;

    // Kipas putar terpisah (tidak ikut merge)
    const fp = new THREE.Group();
    fp.name = `acFanPivot_${i}`;
    fp.position.set(ux - 0.14, uy, uz - 0.22);
    const hub = cyl(0.05, 0.05, 0.04, mats.darkSteel);
    hub.rotation.x = Math.PI / 2;
    fp.add(nm(`acFanHub_${i}`, hub));
    for (let b = 0; b < 3; b++) {
      const blade = rbox(0.16, 0.06, 0.015, mats.steel, { bevel: 0.003, seg: 1 });
      blade.position.x = 0.085;
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI * 2) / 3;
      arm.add(nm(`acFanBlade_${i}_${b}`, blade));
      fp.add(arm);
    }
    fanPivots.push({ piv: fp, axis: 'z' });
  });

  mergeStaticByMaterial(acGrp, 'acOutdoorUnits', { recursive: true });
  for (const f of fanPivots) acGrp.add(f.piv);

  return { mccGrp, acGrp, panelDoorPivot, fanPivots };
}
