// Mekanisme gerak Mobile Bagging Unit (BU):
// - 2 pintu sayap kanopi berengsel atas (sideCanopyDoor) + pegas gas
// - 2 katup dosing pneumatik dasar hopper (hopperGate)
// - 2 jalur timbang-isi kembar & mesin jahit / FIBC (weighingLine)
// - 2 conveyor karung keluar lipat-bentang (outfeedConveyor) & aliran karung (cargoBags)
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import { rbox, cyl, BEVEL_PRESET, at, nm, pivot, mergeStaticByMaterial } from '../../../core/helpers.js';

const DEG = Math.PI / 180;

// 1. Pintu sayap kanopi kiri (-Z) & kanan (+Z), berengsel di rel atas kontainer (0°..95°).
export function buildSideCanopies(dim, bodyMat, plateMat) {
  const g = new THREE.Group();
  g.name = 'sideCanopyDoor';

  const { contL, contW, roofY, floorTopY, bayEndX } = dim;
  const halfL = contL / 2;
  const halfW = contW / 2;
  const doorL = halfL - bayEndX - 0.22; // ~3.84 m
  const doorCenterX = bayEndX + 0.11 + doorL / 2; // +0.99 m
  const hingeY = roofY - 0.10;
  const doorH = hingeY - (floorTopY + 0.08); // ~2.31 m (M140) / 2.61 m (XL 120)

  const panels = [];

  for (const sz of [-1, 1]) {
    // Pivot engsel tepat di tepi luar rel atas kontainer
    const hinge = pivot(sz < 0 ? 'canopyHingeLeft' : 'canopyHingeRight', doorCenterX, hingeY, sz * halfW);

    // Daun panel baja utama menggantung ke -Y dari garis engsel
    const leaf = new THREE.Group();
    leaf.add(nm('canopyPanel', at(rbox(doorL, doorH, 0.055, plateMat, BEVEL_PRESET.steel), 0, -doorH / 2, sz * 0.028)));
    // Bingkai keliling & rusuk pengaku daun kanopi
    leaf.add(nm('canopyTopFrame', at(rbox(doorL + 0.02, 0.08, 0.075, bodyMat, BEVEL_PRESET.plate), 0, -0.04, sz * 0.03)));
    leaf.add(nm('canopyBotFrame', at(rbox(doorL + 0.02, 0.08, 0.075, M.safetyYel, BEVEL_PRESET.plate), 0, -doorH + 0.04, sz * 0.03)));
    for (const fx of [-0.46, -0.15, 0.15, 0.46]) {
      leaf.add(nm('canopyRib', at(rbox(0.06, doorH - 0.12, 0.04, bodyMat, BEVEL_PRESET.plate), fx * doorL, -doorH / 2, sz * 0.055)));
    }
    // 3 engsel silinder di garis atas
    for (const fx of [-0.42, 0, 0.42]) {
      const hPin = cyl(0.022, 0.022, 0.14, M.darkSteel, 10);
      hPin.rotation.z = Math.PI / 2;
      leaf.add(nm('canopyHingePin', at(hPin, fx * doorL, 0, 0)));
    }
    mergeStaticByMaterial(leaf, 'canopyLeaf');
    hinge.add(leaf);
    g.add(hinge);

    // 2 pegas gas hidrolik (gasStrut) yang memanjang mengikuti bukaan kanopi
    const struts = [];
    for (const sx of [-1, 1]) {
      const ax = doorCenterX + sx * (doorL / 2 - 0.12);
      const anchorPost = new THREE.Vector3(ax, hingeY - 0.92, sz * (halfW - 0.07));
      const strutMesh = cyl(0.018, 0.024, 1.0, M.steel, 10);
      strutMesh.name = 'canopyGasStrut';
      g.add(strutMesh);
      struts.push({ mesh: strutMesh, anchorPost, sx, localAttachY: -0.92 });
    }

    panels.push({ hinge, sz, struts });
  }

  const tmpDir = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const applyCanopy = (deg) => {
    const rad = deg * DEG;
    for (const p of panels) {
      // sz = +1 (sisi +Z): rotasi -X mengangkat ujung bawah (-Y) ke arah luar (+Z)
      // sz = -1 (sisi -Z): rotasi +X mengangkat ujung bawah (-Y) ke arah luar (-Z)
      p.hinge.rotation.x = -p.sz * rad;
      for (const st of p.struts) {
        const attachY = hingeY + st.localAttachY * Math.cos(rad);
        const attachZ = p.sz * (halfW - st.localAttachY * Math.sin(rad));
        const attachPt = new THREE.Vector3(st.anchorPost.x, attachY, attachZ);
        tmpDir.subVectors(attachPt, st.anchorPost);
        const len = Math.max(0.08, tmpDir.length());
        st.mesh.position.addVectors(st.anchorPost, attachPt).multiplyScalar(0.5);
        st.mesh.scale.set(1, len, 1);
        st.mesh.quaternion.setFromUnitVectors(tmpUp, tmpDir.normalize());
      }
    }
  };

  return { group: g, panels, applyCanopy };
}

// 2. Katup dosing pneumatik (hopperGate) & 2 jalur timbang-isi kembar (weighingLine).
export function buildWeighingAndGates(dim) {
  const gateGroup = new THREE.Group();
  gateGroup.name = 'hopperGate';

  const lineGroup = new THREE.Group();
  lineGroup.name = 'weighingLine';

  const { roofY, floorTopY, lineZ, hopperX, isBigBag } = dim;
  const gateY = roofY - 0.16;
  const gatePivots = [];

  for (const sz of [-1, 1]) {
    const lz = sz * lineZ; // ±0.55 m

    // --- Katup sektor dosing di dasar hopper (2 jalur) ---
    const colBox = nm('dosingCollar', at(rbox(0.52, 0.22, 0.44, M.darkSteel, BEVEL_PRESET.steel), hopperX, gateY, lz));
    lineGroup.add(colBox);

    const gPiv = pivot(sz < 0 ? 'hopperGateLeft' : 'hopperGateRight', hopperX, gateY - 0.10, lz);
    gPiv.add(nm('dosingGateLeaf', at(rbox(0.46, 0.045, 0.38, M.darkSteel, BEVEL_PRESET.plate), 0, -0.02, 0)));
    const cylAct = cyl(0.028, 0.028, 0.24, M.steel, 10);
    cylAct.rotation.z = Math.PI / 2;
    gPiv.add(nm('dosingAirCylinder', at(cylAct, -0.26, 0.04, 0)));
    gateGroup.add(gPiv);
    gatePivots.push(gPiv);

    // --- Unit timbang-isi kembar di dalam ruang kerja kontainer ---
    const weighY = gateY - 0.56;
    lineGroup.add(nm('netWeigherBox', at(rbox(0.68, 0.68, 0.58, M.steel, BEVEL_PRESET.steel), hopperX, weighY, lz)));
    lineGroup.add(nm('weigherFrame', at(rbox(0.74, 0.08, 0.64, M.darkSteel, BEVEL_PRESET.plate), hopperX, weighY + 0.34, lz)));
    // Corong klem jepit karung + rok karet penyegel debu
    const spoutY = weighY - 0.54;
    lineGroup.add(nm('baggingSpout', at(cyl(0.24, 0.14, 0.44, M.steel, 16), hopperX, spoutY, lz)));
    lineGroup.add(nm('spoutDustSleeve', at(cyl(0.15, 0.16, 0.14, M.rubber, 14), hopperX, spoutY - 0.24, lz)));

    if (!isBigBag) {
      // Varian Compac M140 (50 kg): tiang mesin jahit karung (stitching pedestal) di hilir (+X)
      const stX = hopperX + 1.35;
      const stH = 1.48;
      lineGroup.add(nm('stitcherBase', at(rbox(0.38, 0.08, 0.34, M.darkSteel, BEVEL_PRESET.plate), stX, floorTopY + 0.04, lz + sz * 0.36)));
      lineGroup.add(nm('stitcherColumn', at(cyl(0.045, 0.055, stH, M.steel, 12), stX, floorTopY + stH / 2, lz + sz * 0.36)));
      lineGroup.add(nm('stitcherHead', at(rbox(0.34, 0.24, 0.28, M.safetyYel, BEVEL_PRESET.steel), stX, floorTopY + 1.18, lz + sz * 0.18)));
      // Gulungan benang jahit putih di atas kepala mesin
      const spoolMat = paint('#f0ede6', 0.75);
      lineGroup.add(nm('stitcherThreadCone', at(cyl(0.03, 0.05, 0.14, spoolMat, 12), stX, floorTopY + 1.36, lz + sz * 0.24)));
    } else {
      // Varian Compac XL 120 (Big Bag 1 t): rangka gantung 4-kait FIBC berdiri di lantai
      for (const dx of [-0.46, 0.46]) {
        lineGroup.add(nm('fibcFramePost', at(rbox(0.09, 1.85, 0.09, M.darkSteel, BEVEL_PRESET.steel), hopperX + dx, floorTopY + 0.925, lz + sz * 0.46)));
      }
      lineGroup.add(nm('fibcHookBar', at(rbox(1.02, 0.08, 0.09, M.safetyYel, BEVEL_PRESET.plate), hopperX, floorTopY + 1.82, lz + sz * 0.46)));
    }

    // Rel pemandu & meja bantu di dalam kontainer menyambung ke pangkal conveyor (+X)
    const infeedL = 2.45;
    const infeedX = hopperX + infeedL / 2 - 0.10;
    lineGroup.add(nm('internalTransferFrame', at(rbox(infeedL, 0.12, 0.56, M.darkSteel, BEVEL_PRESET.steel), infeedX, floorTopY + 0.12, lz)));
  }

  mergeStaticByMaterial(lineGroup, 'weighingLine');

  const applyGate = (deg) => {
    const rad = deg * DEG;
    for (const gp of gatePivots) gp.rotation.z = rad;
  };

  return { gateGroup, lineGroup, gatePivots, applyGate };
}

// 3. 2 conveyor karung keluar lipat-bentang (outfeedConveyor) & aliran karung (cargoBags).
export function buildOutfeedConveyors(dim, showBags) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'outfeedConveyor';

  const { contL, floorTopY, lineZ, convLen, isBigBag } = dim;
  const hingeX = contL / 2 - 0.02; // +3.01 m (ujung +X lantai kontainer)
  const hingeY = floorTopY + 0.12; // 1.07 m
  const beltW = isBigBag ? 0.92 : 0.54;
  const frameH = 0.14;
  const beltTopY = frameH / 2 + 0.025; // +0.095 m di atas poros engsel

  const bagMat = paint('#ece7da', 0.9); // 📐 kain karung PP / FIBC krem
  const seamMat = paint('#c7b99e', 0.85);

  const convPivots = [];
  const bagSlots = [];
  const tipSockets = [];

  for (let idx = 0; idx < 2; idx++) {
    const sz = idx === 0 ? -1 : 1; // 0 = kiri (-Z), 1 = kanan (+Z)
    const lz = sz * lineZ;
    const piv = pivot(idx === 0 ? 'conveyorPivotLeft' : 'conveyorPivotRight', hingeX, hingeY, lz);

    const frameG = new THREE.Group();
    // 2 balok samping rangka conveyor
    for (const bz of [-1, 1]) {
      frameG.add(nm('conveyorSideRail', at(rbox(convLen, frameH, 0.05, M.darkSteel, BEVEL_PRESET.steel), convLen / 2, 0, bz * (beltW / 2 + 0.03))));
      // Rel pemandu samping kuning pengaman karung
      frameG.add(nm('conveyorGuideRail', at(rbox(convLen - 0.16, 0.055, 0.025, M.safetyYel, BEVEL_PRESET.plate), convLen / 2, frameH / 2 + 0.075, bz * (beltW / 2 + 0.03))));
    }

    if (!isBigBag) {
      // Sabuk karet kontinu (M140 50 kg) + 2 rol ujung
      frameG.add(nm('conveyorBelt', at(rbox(convLen - 0.08, 0.04, beltW, M.rubber, BEVEL_PRESET.plate), convLen / 2, frameH / 2 + 0.005, 0)));
      for (const rx of [0.06, convLen - 0.06]) {
        const roller = cyl(0.068, 0.068, beltW + 0.02, M.steel, 14);
        roller.rotation.x = Math.PI / 2;
        frameG.add(nm('conveyorEndRoller', at(roller, rx, 0.01, 0)));
      }
    } else {
      // Meja roller bermotor (XL 120 Big Bag 1 t)
      const nRoll = 12;
      for (let r = 0; r < nRoll; r++) {
        const rx = 0.16 + (r / (nRoll - 1)) * (convLen - 0.32);
        const roller = cyl(0.055, 0.055, beltW, M.steel, 12);
        roller.rotation.x = Math.PI / 2;
        frameG.add(nm('conveyorMotorRoller', at(roller, rx, frameH / 2 - 0.01, 0)));
      }
    }
    // Motor penggerak di pangkal conveyor
    const drive = cyl(0.075, 0.075, 0.24, M.darkSteel, 12);
    drive.rotation.x = Math.PI / 2;
    frameG.add(nm('conveyorDriveMotor', at(drive, 0.22, -0.08, sz * (beltW / 2 + 0.15))));

    // Rantai penahan atas & tiang penyangga lipat di dekat ujung conveyor (tetap tinggi > y=0 saat dilipat)
    const propX = convLen * 0.72;
    frameG.add(nm('conveyorSupportFrame', at(rbox(0.07, 0.56, beltW * 0.85, M.darkSteel, BEVEL_PRESET.plate), propX, -0.32, 0)));

    mergeStaticByMaterial(frameG, 'outfeedConveyor');
    piv.add(frameG);

    // Muatan karung curah (cargoBags) duduk rapat di atas sabuk
    const bagsGroup = new THREE.Group();
    bagsGroup.name = 'cargoBags';
    bagsGroup.visible = Boolean(showBags);

    const nBags = isBigBag ? 2 : 5;
    for (let b = 0; b < nBags; b++) {
      const bg = new THREE.Group();
      bg.name = isBigBag ? 'fibcBigBag' : 'grainBag50kg';
      if (!isBigBag) {
        // Karung PP 50 kg (0.64 × 0.18 × 0.42 m berbevel tebal + lipatan jahit, 1 mesh per karung)
        bg.add(nm('bagBody', at(rbox(0.62, 0.18, 0.42, bagMat, { bevel: 0.05, seg: 2 }), 0, 0.09, 0)));
        bg.add(nm('bagSeam', at(rbox(0.04, 0.03, 0.40, bagMat, BEVEL_PRESET.plate), 0.30, 0.11, 0)));
        mergeStaticByMaterial(bg, 'grainBag50kg');
      } else {
        // Big Bag FIBC 1.000 kg (0.90 × 1.02 × 0.86 m + 4 loop angkat kuning + corong atas)
        bg.add(nm('bigBagBody', at(rbox(0.90, 1.00, 0.86, bagMat, { bevel: 0.07, seg: 2 }), 0, 0.50, 0)));
        bg.add(nm('bigBagTopSpout', at(cyl(0.16, 0.18, 0.14, seamMat, 14), 0, 1.05, 0)));
        for (const lx of [-0.36, 0.36]) {
          for (const lz2 of [-0.34, 0.34]) {
            bg.add(nm('bigBagLiftLoop', at(rbox(0.04, 0.18, 0.06, M.safetyYel, BEVEL_PRESET.plate), lx, 1.05, lz2)));
          }
        }
        mergeStaticByMaterial(bg, 'fibcBigBag');
      }
      bagsGroup.add(bg);
      bagSlots.push({ obj: bg, idx: b, total: nBags, lineIdx: idx });
    }
    piv.add(bagsGroup);

    // Titik ujung conveyor untuk socket bagOutLeft / bagOutRight
    const tipNode = new THREE.Object3D();
    tipNode.position.set(convLen, beltTopY, 0);
    piv.add(tipNode);
    tipSockets.push(tipNode);

    rootGroup.add(piv);
    convPivots.push(piv);
  }

  // Bentang conveyor: 0 = lipat tegak +85°, 1 = terbentang kerja +8° (naik lembut ke bak truk)
  const applyExtend = (v) => {
    const deg = 85 - v * 77; // 85° → 8°
    const rad = deg * DEG;
    for (const piv of convPivots) piv.rotation.z = rad;
  };

  // Aliran karung looping sepanjang sabuk conveyor (0..1)
  const applyBeltRun = (v) => {
    const startX = isBigBag ? 0.55 : 0.36;
    const spanX = convLen - (isBigBag ? 1.05 : 0.72);
    for (const s of bagSlots) {
      const phase = ((s.idx / s.total + v + s.lineIdx * 0.08) % 1 + 1) % 1;
      s.obj.position.set(startX + phase * spanX, beltTopY, 0);
    }
  };

  return { group: rootGroup, convPivots, tipSockets, applyExtend, applyBeltRun };
}
