// Submodul muatan palet di atas garpu: palet kayu 1,20 × 1,00 × 0,15 m + karung biji 50 kg / jumbo bag FIBC 1 t.
// Sumber: 📐 spek/forklift.md (selaras BU Mobile Bagging Unit & FT Truk Flatbed).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  pipeBetween,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createRng } from '../../../core/rng.js';

// Bangun palet kayu standar 1,20 (X) × 1,00 (Z) × 0,15 (Y) m — duduk tepat pada y = 0 (permukaan atas garpu).
function buildWoodenPallet(parent, mats) {
  const palL = 1.00; // panjang sepanjang X (arah masuk garpu agar tidak menembus loadBackrest)
  const palW = 1.20; // lebar melintang Z (standar Euro/ISO 1,20 × 1,00 m)
  const palH = 0.15;
  const boardH = 0.022;
  const stringerH = palH - boardH * 2; // 0.106 m ruang masuk garpu

  const palGroup = new THREE.Group();
  // 3 balok pemikul (stringer) sejajar X (di kiri, tengah, kanan — bebas ruang garpu!)
  for (const sz of [-palW * 0.45, 0, palW * 0.45]) {
    palGroup.add(at(nm('palletStringer', rbox(palL, stringerH, 0.085, mats.palletWood, { bevel: 0.004, seg: 1 })),
      0, boardH + stringerH * 0.5, sz));
  }
  // 5 papan dek atas melintang Z
  for (let i = 0; i < 5; i++) {
    const bx = THREE.MathUtils.lerp(-palL * 0.42, palL * 0.42, i / 4);
    palGroup.add(at(nm('palletTopBoard', rbox(0.145, boardH, palW, mats.palletWood, { bevel: 0.004, seg: 1 })),
      bx, palH - boardH * 0.5, 0));
  }
  // 3 papan alas bawah melintang Z
  for (const bx of [-palL * 0.42, 0, palL * 0.42]) {
    palGroup.add(at(nm('palletBotBoard', rbox(0.13, boardH, palW, mats.palletWood, { bevel: 0.004, seg: 1 })),
      bx, boardH * 0.5, 0));
  }
  mergeStaticByMaterial(palGroup, 'woodenPallet', { recursive: true });
  parent.add(palGroup);
  return palH;
}

// Bangun tumpukan 20 karung biji 50 kg (4 lapis × 5 karung silang-menyilang, tinggi 1 karung = 0,16 m).
function buildGrainBagsStack(parent, baseY, mats) {
  const rng = createRng(5033);
  const stackGroup = new THREE.Group();
  const bagH = 0.16; // 📐 tinggi karung 50 kg

  // Pola 5 karung per lapis di atas palet 1,00 (X) × 1,20 (Z): 3 memanjang Z di sisi depan + 2 memanjang X di sisi belakang
  const layoutEven = [
    { x: -0.27, z: -0.37, l: 0.42, w: 0.36, rot: 0 },
    { x: -0.27, z:  0.00, l: 0.42, w: 0.36, rot: 0 },
    { x: -0.27, z:  0.37, l: 0.42, w: 0.36, rot: 0 },
    { x:  0.22, z: -0.28, l: 0.46, w: 0.52, rot: 0 },
    { x:  0.22, z:  0.28, l: 0.46, w: 0.52, rot: 0 },
  ];

  for (let layer = 0; layer < 4; layer++) {
    const flipX = layer % 2 === 1 ? -1 : 1;
    const ly = baseY + layer * (bagH - 0.008) + bagH * 0.5;
    for (let i = 0; i < layoutEven.length; i++) {
      const b = layoutEven[i];
      const jitterX = (rng() - 0.5) * 0.016;
      const jitterZ = (rng() - 0.5) * 0.016;
      const jitterYaw = (rng() - 0.5) * 0.04;
      const bag = rbox(b.l, bagH, b.w, mats.sack, { bevel: 0.042, seg: 2 });
      bag.position.set(b.x * flipX + jitterX, ly, b.z + jitterZ);
      bag.rotation.y = b.rot + jitterYaw;
      stackGroup.add(nm('grainBag50kg', bag));
    }
  }
  // Sabuk pengikat (strapping band) melingkari tumpukan karung
  const stackH = 4 * (bagH - 0.008);
  for (const sz of [-0.30, +0.30]) {
    stackGroup.add(at(nm('cargoStrap', rbox(0.96, stackH + 0.02, 0.018, M.darkSteel, { bevel: 0.002, seg: 1 })),
      0, baseY + stackH * 0.5, sz));
  }
  mergeStaticByMaterial(stackGroup, 'grainBagsStack', { recursive: true });
  parent.add(stackGroup);
}

// Bangun 1 jumbo bag FIBC 1 ton (0,95 × 0,95 × 1,15 m) dengan 4 tali angkat sudut (lifting loops).
function buildJumboBag(parent, baseY, mats) {
  const bagGroup = new THREE.Group();
  const w = 0.95;
  const h = 1.15;

  // Badan karung FIBC polipropilena agak menggembung halus
  const body = rbox(w, h, w, mats.sack, { bevel: 0.11, seg: 2 });
  bagGroup.add(at(nm('jumboBagBody', body), 0, baseY + h * 0.5, 0));

  // Corong isi atas terikat (top filling spout)
  bagGroup.add(at(nm('jumboBagSpout', cyl(0.14, 0.19, 0.16, mats.sack, 20)), 0, baseY + h + 0.05, 0));
  bagGroup.add(at(nm('jumboBagTie', cyl(0.15, 0.15, 0.03, M.rope, 16)), 0, baseY + h + 0.06, 0));

  // Pita identitas biru/oranye melingkar di badan FIBC
  bagGroup.add(at(nm('jumboBagBand', rbox(w + 0.012, 0.12, w + 0.012, mats.fibcBand, { bevel: 0.02, seg: 1 })),
    0, baseY + h * 0.56, 0));

  // 4 tali angkat sudut (corner lifting loops)
  const loopOff = w * 0.36;
  const loopTopY = baseY + h + 0.18;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * loopOff;
      const cz = sz * loopOff;
      bagGroup.add(pipeBetween(
        new THREE.Vector3(cx - sx * 0.06, baseY + h - 0.08, cz),
        new THREE.Vector3(cx, loopTopY, cz),
        0.016,
        M.rope,
        'fibcLoop'
      ));
      bagGroup.add(pipeBetween(
        new THREE.Vector3(cx, baseY + h - 0.08, cz - sz * 0.06),
        new THREE.Vector3(cx, loopTopY, cz),
        0.016,
        M.rope,
        'fibcLoop'
      ));
    }
  }

  mergeStaticByMaterial(bagGroup, 'jumboBag1t', { recursive: true });
  parent.add(bagGroup);
}

export function buildCargo(carriageGroup, spec, mats, mastRig, cargoKind = 'karung50kg') {
  // Duduk tepat di atas permukaan atas garpu (y = 0 di carriageGroup), dengan jarak aman dari loadBackrest
  const cargoX = mastRig.forkFaceLocalX + Math.min(spec.forkLen * 0.50, 0.58);
  const cargoGroup = pivot('palletCargo', cargoX, 0, 0);
  carriageGroup.add(cargoGroup);

  const palH = buildWoodenPallet(cargoGroup, mats);
  if (cargoKind === 'jumboBag1t') {
    buildJumboBag(cargoGroup, palH, mats);
  } else {
    buildGrainBagsStack(cargoGroup, palH, mats);
  }

  const setPalletLoad = (v) => {
    const val = THREE.MathUtils.clamp(v, 0, 1);
    if (val <= 0.02) {
      cargoGroup.visible = false;
    } else {
      cargoGroup.visible = true;
      cargoGroup.scale.set(1, val, 1);
    }
  };
  setPalletLoad(1);

  return { cargoGroup, setPalletLoad };
}
