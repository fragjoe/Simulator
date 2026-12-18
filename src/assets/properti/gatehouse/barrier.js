// Modul 2 palang otomatis (inBarrier, outBarrier), lampu lajur & terminal kartu sopir (GH Gatehouse).
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, pipeBetween,
  at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';

// Bangun satu lengan palang aluminium (4,00 m standar atau 3,40 m pada 6-lajur) belang merah-putih sepanjang -Z lokal.
function createBarrierArm(mats, namePrefix, armLen = 4.00) {
  const armGrp = new THREE.Group();
  armGrp.name = `${namePrefix}Arm`;

  const segCount = Math.max(8, Math.round(armLen / 0.40));
  const segLen = armLen / segCount;

  // Dudukan penjepit poros di pangkal (z = -0,06..+0,14 m)
  armGrp.add(nm('barrierHub', at(rbox(0.11, 0.14, 0.24, mats.darkSteel, BEVEL_PRESET.steel), 0, 0, 0.02)));
  const shaft = cyl(0.036, 0.036, 0.16, mats.steel);
  shaft.rotation.z = Math.PI / 2;
  armGrp.add(nm('barrierShaft', shaft));

  // 10 segmen belang merah-putih (0..-4,00 m)
  for (let i = 0; i < segCount; i++) {
    const zMid = -(i + 0.5) * segLen;
    const mat = i % 2 === 0 ? mats.stripeRed : mats.markWhite;
    armGrp.add(nm('barrierBoom', at(
      rbox(0.055, 0.10, segLen - 0.004, mat, BEVEL_PRESET.plate),
      0, 0, zMid
    )));
  }

  // Bantalan karet pelindung di sisi bawah lengan & tutup ujung
  armGrp.add(nm('barrierBumper', at(rbox(0.045, 0.025, armLen - 0.12, mats.rubber, { bevel: 0 }), 0, -0.062, -armLen / 2)));
  armGrp.add(nm('barrierTip', at(rbox(0.06, 0.11, 0.04, mats.darkSteel, BEVEL_PRESET.plate), 0, 0, -armLen - 0.01)));

  mergeStaticByMaterial(armGrp, `${namePrefix}Arm`, { recursive: true });
  return armGrp;
}

// Bangun kotak lampu lalu lintas merah-hijau (emisif terpisah untuk joint inLight / outLight).
function createTrafficLight(mats, name, x, y, z, yawY) {
  const node = new THREE.Group();
  node.name = name;
  node.position.set(x, y, z);
  node.rotation.y = yawY;

  const boxGrp = new THREE.Group();
  boxGrp.add(nm('signalHousing', rbox(0.26, 0.62, 0.22, mats.darkSteel, BEVEL_PRESET.steel)));
  boxGrp.add(nm('signalBracket', at(rbox(0.08, 0.10, 0.20, mats.frameDark, BEVEL_PRESET.plate), 0, 0, -0.18)));
  // Visor pelindung silau atas tiap lensa
  for (const ly of [0.15, -0.15]) {
    boxGrp.add(nm('signalVisor', at(rbox(0.22, 0.03, 0.18, mats.darkSteel, BEVEL_PRESET.plate), 0, ly + 0.10, 0.14)));
  }
  mergeStaticByMaterial(boxGrp, `${name}Body`, { recursive: true });
  node.add(boxGrp);

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xc92626,
    emissive: 0xff2222,
    emissiveIntensity: 2.6,
    roughness: 0.25,
    metalness: 0.1,
  });
  redMat.userData.noMerge = true;

  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x1e9e4a,
    emissive: 0x22ee66,
    emissiveIntensity: 0.12,
    roughness: 0.25,
    metalness: 0.1,
  });
  greenMat.userData.noMerge = true;

  const rLens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), redMat);
  rLens.position.set(0, 0.15, 0.114);
  node.add(nm('signalRedLens', rLens));

  const gLens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), greenMat);
  gLens.position.set(0, -0.15, 0.114);
  node.add(nm('signalGreenLens', gLens));

  const setSignal = (v) => {
    const isGreen = v >= 0.5;
    redMat.emissiveIntensity = isGreen ? 0.12 : 2.6;
    greenMat.emissiveIntensity = isGreen ? 2.6 : 0.12;
  };

  return { node, setSignal, redMat, greenMat };
}

// Bangun palang otomatis (1+1 standar atau 3+3 pada mode 6-lajur), tiang sandaran, lampu lajur & terminal kartu.
export function buildBarriersAndControls(mats, layout = null) {
  const grp = new THREE.Group();
  grp.name = 'barriersAndControls';

  const islandY = 0.18;
  const pivotY = 0.95; // puncak lengan saat 88° < 5,20 m (📐 spek §9)
  const lanesPerSide = layout?.lanesPerSide ?? 1;
  const inSign = layout?.inSign ?? -1; // -1 (-Z) untuk 1+1 standar, +1 (+Z) untuk 3+3 kanan-masuk
  const outSign = -inSign;
  const armLen = lanesPerSide > 1 ? 3.60 : 4.00;

  const staticGrp = new THREE.Group();
  staticGrp.name = 'barrierStatic';

  // 1. Daftar posisi motor palang (selalu SETELAH pos sekuriti searah laju: Masuk x=+3,05, Keluar x=-3,05)
  const setups = lanesPerSide === 1
    ? [
        { side: 'in',  x: 3.05,  zBox: inSign * 0.96,  zPivot: inSign * 1.20,  zRest: inSign * 5.56,  zDir: inSign,  restY: 0 },
        { side: 'out', x: -3.05, zBox: outSign * 0.96, zPivot: outSign * 1.20, zRest: outSign * 5.56, zDir: outSign, restY: 0 },
      ]
    : [
        // 3 Palang Masuk (x = +3,05, setelah loket/terminal!)
        { side: 'in',  x: 3.05,  zBox: inSign * 1.00,  zPivot: inSign * 1.22,  zRest: inSign * 5.02,  zDir: inSign,  restY: islandY },
        { side: 'in',  x: 3.05,  zBox: inSign * 5.25,  zPivot: inSign * 5.54,  zRest: inSign * 9.32,  zDir: inSign,  restY: islandY },
        { side: 'in',  x: 3.05,  zBox: inSign * 9.55,  zPivot: inSign * 9.84,  zRest: inSign * 13.68, zDir: inSign,  restY: 0 },
        // 3 Palang Keluar (x = -3,05, setelah loket/terminal!)
        { side: 'out', x: -3.05, zBox: outSign * 1.00, zPivot: outSign * 1.22, zRest: outSign * 5.02, zDir: outSign, restY: islandY },
        { side: 'out', x: -3.05, zBox: outSign * 5.25, zPivot: outSign * 5.54, zRest: outSign * 9.32, zDir: outSign, restY: islandY },
        { side: 'out', x: -3.05, zBox: outSign * 9.55, zPivot: outSign * 9.84, zRest: outSign * 13.68, zDir: outSign, restY: 0 },
      ];

  for (const s of setups) {
    staticGrp.add(nm('barrierBase', at(rbox(0.46, 0.04, 0.42, mats.darkSteel, BEVEL_PRESET.plate), s.x, islandY + 0.02, s.zBox)));
    staticGrp.add(nm('barrierCabinet', at(rbox(0.38, 0.92, 0.34, mats.barrierOrange, BEVEL_PRESET.steel), s.x, islandY + 0.50, s.zBox)));
    staticGrp.add(nm('barrierCap', at(rbox(0.42, 0.07, 0.38, mats.darkSteel, BEVEL_PRESET.plate), s.x, islandY + 0.99, s.zBox)));
    staticGrp.add(nm('barrierDoorPanel', at(rbox(0.30, 0.64, 0.02, mats.frameDark, BEVEL_PRESET.plate), s.x, islandY + 0.48, s.zBox + s.zDir * 0.175)));

    // Tiang sandaran ujung (duduk di islandY bila di pulau pemisah, atau y = 0 di tepi luar)
    const restH = 0.88 - s.restY;
    staticGrp.add(nm('barrierRestBase', at(rbox(0.24, 0.04, 0.24, mats.darkSteel, BEVEL_PRESET.plate), s.x, s.restY + 0.02, s.zRest)));
    staticGrp.add(nm('barrierRestPost', at(rbox(0.09, restH, 0.09, mats.barrierOrange, BEVEL_PRESET.steel), s.x, s.restY + 0.04 + restH / 2, s.zRest)));
    staticGrp.add(nm('barrierRestArm', at(rbox(0.07, 0.05, 0.36, mats.darkSteel, BEVEL_PRESET.plate), s.x, 0.86, s.zRest - s.zDir * 0.18)));
    staticGrp.add(nm('barrierRestFork', at(rbox(0.11, 0.08, 0.06, mats.rubber, BEVEL_PRESET.plate), s.x, 0.90, s.zRest - s.zDir * 0.34)));
  }

  // 2. Terminal akses kartu & interkom sopir (SEBELUM palang: Masuk x=-1,60, Keluar x=+1,60)
  const terminals = lanesPerSide === 1
    ? [
        { x: -1.60, z: inSign * 1.06,  dirZ: inSign },
        { x: 1.60,  z: outSign * 1.06, dirZ: outSign },
      ]
    : [
        { x: -1.60, z: inSign * 1.06,  dirZ: inSign },
        { x: -1.60, z: inSign * 5.25,  dirZ: inSign },
        { x: -1.60, z: inSign * 9.55,  dirZ: inSign },
        { x: 1.60,  z: outSign * 1.06, dirZ: outSign },
        { x: 1.60,  z: outSign * 5.25, dirZ: outSign },
        { x: 1.60,  z: outSign * 9.55, dirZ: outSign },
      ];
  for (const t of terminals) {
    const postH = 1.94;
    staticGrp.add(nm('terminalBase', at(rbox(0.30, 0.04, 0.30, mats.darkSteel, BEVEL_PRESET.plate), t.x, islandY + 0.02, t.z)));
    staticGrp.add(nm('accessTerminal', at(rbox(0.16, postH, 0.16, mats.frameDark, BEVEL_PRESET.steel), t.x, islandY + 0.04 + postH / 2, t.z)));
    staticGrp.add(pipeBetween(
      new THREE.Vector3(t.x, 1.96, t.z),
      new THREE.Vector3(t.x, 2.04, t.z + t.dirZ * 0.16),
      0.036, mats.darkSteel, 'terminalNeck'
    ));
    staticGrp.add(nm('terminalHead', at(rbox(0.24, 0.30, 0.16, mats.accent, BEVEL_PRESET.plate), t.x, 2.05, t.z + t.dirZ * 0.18)));
    staticGrp.add(nm('terminalReader', at(rbox(0.16, 0.12, 0.025, mats.darkSteel, BEVEL_PRESET.plate), t.x, 2.08, t.z + t.dirZ * 0.265)));
    staticGrp.add(nm('terminalScreen', at(rbox(0.14, 0.08, 0.02, mats.steel, BEVEL_PRESET.plate), t.x, 1.96, t.z + t.dirZ * 0.265)));
  }

  mergeStaticByMaterial(staticGrp, 'barrierStatic', { recursive: true });
  grp.add(staticGrp);

  // 3. Pivot lengan palang masuk & keluar (rot X +0..88° selalu mengangkat tegak ke +Y!)
  const inPivots = [];
  const outPivots = [];
  let inIdx = 0;
  let outIdx = 0;
  for (const s of setups) {
    const isIn = s.side === 'in';
    const idx = isIn ? ++inIdx : ++outIdx;
    const baseName = isIn ? 'inBarrier' : 'outBarrier';
    const name = idx === 1 ? baseName : `${baseName}_${idx}`;
    const piv = new THREE.Group();
    piv.name = name;
    piv.add(createBarrierArm(mats, name, armLen));

    if (s.zDir > 0) {
      // Lengan memanjang ke +Z → putar mount 180° Y agar rot X +0..88° tetap naik ke +Y
      const mount = new THREE.Group();
      mount.name = `${name}Mount`;
      mount.position.set(s.x, pivotY, s.zPivot);
      mount.rotation.y = Math.PI;
      mount.add(piv);
      grp.add(mount);
    } else {
      piv.position.set(s.x, pivotY, s.zPivot);
      grp.add(piv);
    }
    if (isIn) inPivots.push(piv);
    else outPivots.push(piv);
  }

  // 4. Lampu lalu lintas lajur di muka fasia kanopi (inLight di -X menghadap masuk, outLight di +X menghadap keluar)
  const laneOffsets = layout?.laneOffsets ?? [3.40];
  const inSigs = [];
  const outSigs = [];
  laneOffsets.forEach((off, idx) => {
    const lzIn = inSign * (lanesPerSide === 1 ? 2.35 : off);
    const lzOut = outSign * (lanesPerSide === 1 ? 2.35 : off);
    const sIn = createTrafficLight(mats, idx === 0 ? 'laneLightIn' : `laneLightIn_${idx + 1}`, -2.92, 5.56, lzIn, -Math.PI / 2);
    const sOut = createTrafficLight(mats, idx === 0 ? 'laneLightOut' : `laneLightOut_${idx + 1}`, 2.92, 5.56, lzOut, Math.PI / 2);
    grp.add(sIn.node, sOut.node);
    inSigs.push(sIn);
    outSigs.push(sOut);
  });

  return {
    grp,
    inPivot: inPivots[0],
    outPivot: outPivots[0],
    inPivots,
    outPivots,
    setInLight: (v) => { for (const s of inSigs) s.setSignal(v); },
    setOutLight: (v) => { for (const s of outSigs) s.setSignal(v); },
    signals: { inSig: inSigs[0], outSig: outSigs[0], inSigs, outSigs },
  };
}
