// Modul 2 palang otomatis (inBarrier, outBarrier), lampu lajur & terminal kartu sopir (GH Gatehouse).
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, pipeBetween,
  at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';

// Bangun satu lengan palang aluminium 4,00 m belang merah-putih sepanjang sumbu -Z lokal.
function createBarrierArm(mats, namePrefix) {
  const armGrp = new THREE.Group();
  armGrp.name = `${namePrefix}Arm`;

  const armLen = 4.00;
  const segCount = 10;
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

// Bangun 2 palang otomatis, 2 tiang sandaran ujung, 2 lampu lajur & 2 terminal akses kartu sopir.
export function buildBarriersAndControls(mats) {
  const grp = new THREE.Group();
  grp.name = 'barriersAndControls';

  const islandY = 0.18;
  const pivotY = 0.95; // puncak lengan 4,00 m saat 88° = 0,95 + 4,00*sin(88°) = 4,95 m < 5,20 m (📐 spek §9)

  const staticGrp = new THREE.Group();
  staticGrp.name = 'barrierStatic';

  // 1. Kotak motor palang oranye di pulau tengah + tiang sandaran ujung di luar batas lajur (z = ±5,56 m)
  const setups = [
    { x: 3.05, zBox: -0.96, zPivot: -1.20, zRest: -5.56, zDir: -1 }, // lajur masuk (-Z)
    { x: -3.05, zBox: 0.96, zPivot: 1.20, zRest: 5.56, zDir: 1 },    // lajur keluar (+Z)
  ];

  for (const s of setups) {
    // Pelat dasar + kabinet motor oranye (0,38 x 0,94 x 0,34 m)
    staticGrp.add(nm('barrierBase', at(rbox(0.46, 0.04, 0.42, mats.darkSteel, BEVEL_PRESET.plate), s.x, islandY + 0.02, s.zBox)));
    staticGrp.add(nm('barrierCabinet', at(rbox(0.38, 0.92, 0.34, mats.barrierOrange, BEVEL_PRESET.steel), s.x, islandY + 0.50, s.zBox)));
    staticGrp.add(nm('barrierCap', at(rbox(0.42, 0.07, 0.38, mats.darkSteel, BEVEL_PRESET.plate), s.x, islandY + 0.99, s.zBox)));
    staticGrp.add(nm('barrierDoorPanel', at(rbox(0.30, 0.64, 0.02, mats.frameDark, BEVEL_PRESET.plate), s.x, islandY + 0.48, s.zBox + s.zDir * 0.175)));

    // Tiang sandaran ujung duduk rata di y = 0 di luar lajur bersih 4,20 m (|z| = 5,56 > 5,50)
    staticGrp.add(nm('barrierRestBase', at(rbox(0.24, 0.04, 0.24, mats.darkSteel, BEVEL_PRESET.plate), s.x, 0.02, s.zRest)));
    staticGrp.add(nm('barrierRestPost', at(rbox(0.09, 0.88, 0.09, mats.barrierOrange, BEVEL_PRESET.steel), s.x, 0.48, s.zRest)));
    // Lengan sandaran pendek ke arah tepi ujung lengan palang (|z| = 5,20 m)
    staticGrp.add(nm('barrierRestArm', at(rbox(0.07, 0.05, 0.40, mats.darkSteel, BEVEL_PRESET.plate), s.x, 0.86, s.zRest - s.zDir * 0.20)));
    staticGrp.add(nm('barrierRestFork', at(rbox(0.11, 0.08, 0.06, mats.rubber, BEVEL_PRESET.plate), s.x, 0.90, s.zRest - s.zDir * 0.38)));
  }

  // 2. 2 Terminal akses kartu & interkom sopir (tinggi puncak 2,20 m setara jendela truk T, 📐 spek §3)
  const terminals = [
    { x: -1.60, z: -1.06, dirZ: -1 }, // lajur masuk (-Z)
    { x: 1.60, z: 1.06, dirZ: 1 },    // lajur keluar (+Z)
  ];
  for (const t of terminals) {
    const postH = 1.94; // 0,18 + 1,94 = 2,12 m (+ kepala 0,16 → puncak ~2,20 m)
    staticGrp.add(nm('terminalBase', at(rbox(0.30, 0.04, 0.30, mats.darkSteel, BEVEL_PRESET.plate), t.x, islandY + 0.02, t.z)));
    staticGrp.add(nm('accessTerminal', at(rbox(0.16, postH, 0.16, mats.frameDark, BEVEL_PRESET.steel), t.x, islandY + 0.04 + postH / 2, t.z)));
    // Leher atas mengarah ke jendela sopir
    staticGrp.add(pipeBetween(
      new THREE.Vector3(t.x, 1.96, t.z),
      new THREE.Vector3(t.x, 2.04, t.z + t.dirZ * 0.16),
      0.036, mats.darkSteel, 'terminalNeck'
    ));
    // Kepala pembaca kartu RFID + kisi interkom (y = 2,06 m)
    staticGrp.add(nm('terminalHead', at(rbox(0.24, 0.30, 0.16, mats.accent, BEVEL_PRESET.plate), t.x, 2.05, t.z + t.dirZ * 0.18)));
    staticGrp.add(nm('terminalReader', at(rbox(0.16, 0.12, 0.025, mats.darkSteel, BEVEL_PRESET.plate), t.x, 2.08, t.z + t.dirZ * 0.265)));
    staticGrp.add(nm('terminalScreen', at(rbox(0.14, 0.08, 0.02, mats.steel, BEVEL_PRESET.plate), t.x, 1.96, t.z + t.dirZ * 0.265)));
  }

  mergeStaticByMaterial(staticGrp, 'barrierStatic', { recursive: true });
  grp.add(staticGrp);

  // 3. Pivot lengan palang masuk (inBarrier: -Z, rot X +0..88° naik tegak ke +Y)
  const inPivot = new THREE.Group();
  inPivot.name = 'inBarrier';
  inPivot.position.set(3.05, pivotY, -1.20);
  inPivot.add(createBarrierArm(mats, 'inBarrier'));
  grp.add(inPivot);

  // 4. Pivot lengan palang keluar (outBarrier: parent diputar 180° Y agar rot X +0..88° juga naik ke +Y)
  const outMount = new THREE.Group();
  outMount.name = 'outBarrierMount';
  outMount.position.set(-3.05, pivotY, 1.20);
  outMount.rotation.y = Math.PI;
  const outPivot = new THREE.Group();
  outPivot.name = 'outBarrier';
  outPivot.add(createBarrierArm(mats, 'outBarrier'));
  outMount.add(outPivot);
  grp.add(outMount);

  // 5. 2 Lampu lalu lintas lajur di muka fasia kanopi (inLight di -X menghadap truk masuk, outLight di +X)
  const inSig = createTrafficLight(mats, 'laneLightIn', -2.92, 5.56, -2.35, -Math.PI / 2);
  const outSig = createTrafficLight(mats, 'laneLightOut', 2.92, 5.56, 2.35, Math.PI / 2);
  grp.add(inSig.node, outSig.node);

  return {
    grp,
    inPivot,
    outPivot,
    setInLight: inSig.setSignal,
    setOutLight: outSig.setSignal,
    signals: { inSig, outSig },
  };
}
