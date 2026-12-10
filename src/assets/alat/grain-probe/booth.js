// Submodul pos grading & pengumpul sampel (gradingBooth) + siklon sampel baja tahan karat (sampleCyclone).
import * as THREE from 'three';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import {
  BEVEL_PRESET, rbox, cyl, pipeBetween,
  at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';

export function buildBooth(mats, vpBendY, vpZ) {
  const boothGrp = new THREE.Group();
  boothGrp.name = 'gradingBooth';

  const { primaryMat, stainlessMat } = mats;
  const wallMat = paintedPlate('#e6e8eb', 0.46); // ❓ panel kabin prefab putih
  const roofMat = paintedPlate('#d4d8dc', 0.50);
  const deskMat = paint('#6c747e', 0.55);
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x1a2836,
    emissive: 0x2b6ea8,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.15,
  });
  screenMat.userData.noMerge = true;

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7ea8c2,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.42,
  });
  glassMat.userData.noMerge = true;

  // Posisi kabin di sisi -Z belakang kolom (z = -2.55 m; dinding depan di z = -1.35 m) [❓]
  const cz = -2.55;
  const bw = 2.40;
  const bd = 2.40;
  const slabH = 0.14;
  const wallH = 2.46; // puncak dinding y = 2.60 m
  const wallT = 0.10;

  // 1. Pelat beton alas pos tepat di y = 0 + anak tangga pintu di sisi +X [❓]
  boothGrp.add(nm('boothSlab', at(rbox(bw + 0.20, slabH, bd + 0.20, M.concrete, BEVEL_PRESET.concrete), 0, slabH / 2, cz)));
  boothGrp.add(nm('boothStep', at(rbox(0.36, slabH, 0.96, M.concreteDk, BEVEL_PRESET.concrete), bw / 2 + 0.24, slabH / 2, cz)));

  // 2. Dinding belakang (-Z), dinding kiri (-X), dinding kanan (+X dengan pintu), dinding depan (+Z dengan jendela)
  const wallMidY = slabH + wallH / 2;
  boothGrp.add(nm('boothBackWall', at(rbox(bw, wallH, wallT, wallMat, BEVEL_PRESET.plate), 0, wallMidY, cz - bd / 2 + wallT / 2)));
  boothGrp.add(nm('boothLeftWall', at(rbox(wallT, wallH, bd - 2 * wallT, wallMat, BEVEL_PRESET.plate), -bw / 2 + wallT / 2, wallMidY, cz)));
  boothGrp.add(nm('boothRightWall', at(rbox(wallT, wallH, bd - 2 * wallT, wallMat, BEVEL_PRESET.plate), bw / 2 - wallT / 2, wallMidY, cz)));

  // Dinding depan (+Z) dibagi bawah jendela, atas jendela, pilar kiri-kanan agar jendela berlubang nyata
  const frontZ = cz + bd / 2 - wallT / 2;
  const winBotY = slabH + 0.92;
  const winTopY = slabH + 1.98;
  const winW = 1.48;
  const winH = winTopY - winBotY;
  boothGrp.add(nm('boothFrontLower', at(rbox(bw, winBotY - slabH, wallT, wallMat, BEVEL_PRESET.plate), 0, slabH + (winBotY - slabH) / 2, frontZ)));
  boothGrp.add(nm('boothFrontUpper', at(rbox(bw, slabH + wallH - winTopY, wallT, wallMat, BEVEL_PRESET.plate), 0, winTopY + (slabH + wallH - winTopY) / 2, frontZ)));
  const pillarW = (bw - winW) / 2;
  for (const sx of [-1, 1]) {
    boothGrp.add(nm('boothFrontPillar', at(
      rbox(pillarW, winH, wallT, wallMat, BEVEL_PRESET.plate),
      sx * (winW / 2 + pillarW / 2), winBotY + winH / 2, frontZ
    )));
  }

  // Kusen & kaca jendela pengamatan menghadap truk (+Z)
  boothGrp.add(nm('windowSill', at(rbox(winW + 0.08, 0.05, wallT + 0.06, M.darkSteel, BEVEL_PRESET.plate), 0, winBotY, frontZ + 0.01)));
  boothGrp.add(nm('windowHeader', at(rbox(winW + 0.08, 0.05, wallT + 0.04, M.darkSteel, BEVEL_PRESET.plate), 0, winTopY, frontZ)));
  for (const sx of [-winW / 2, 0, winW / 2]) {
    boothGrp.add(nm('windowMullion', at(rbox(0.045, winH, 0.05, M.darkSteel, BEVEL_PRESET.plate), sx, winBotY + winH / 2, frontZ)));
  }
  const glass = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.04, winH - 0.04, 0.016), glassMat);
  glass.position.set(0, winBotY + winH / 2, frontZ);
  glass.castShadow = false;
  boothGrp.add(nm('boothWindowGlass', glass));

  // Pintu akses di dinding +X
  const doorH = 2.02;
  const doorW = 0.86;
  boothGrp.add(nm('boothDoorFrame', at(rbox(0.04, doorH + 0.06, doorW + 0.08, M.darkSteel, BEVEL_PRESET.plate), bw / 2 + 0.01, slabH + doorH / 2 + 0.02, cz)));
  boothGrp.add(nm('boothDoorPanel', at(rbox(0.045, doorH, doorW, primaryMat, BEVEL_PRESET.plate), bw / 2 + 0.025, slabH + doorH / 2, cz)));
  boothGrp.add(nm('boothDoorHandle', at(rbox(0.05, 0.03, 0.12, M.steel, BEVEL_PRESET.plate), bw / 2 + 0.06, slabH + 1.02, cz + 0.30)));

  // Atap & listplank biru/gelap
  const roofY = slabH + wallH;
  boothGrp.add(nm('boothRoof', at(rbox(bw + 0.24, 0.11, bd + 0.24, roofMat, BEVEL_PRESET.plate), 0, roofY + 0.055, cz)));
  boothGrp.add(nm('boothFascia', at(rbox(bw + 0.26, 0.05, bd + 0.26, primaryMat, BEVEL_PRESET.plate), 0, roofY + 0.10, cz)));

  // 3. Meja kontrol & layar operator di dalam kabin (terlihat dari jendela) [❓]
  boothGrp.add(nm('controlDesk', at(rbox(1.56, 0.06, 0.54, deskMat, BEVEL_PRESET.plate), 0, slabH + 0.78, cz + 0.72)));
  for (const sx of [-0.68, 0.68]) {
    boothGrp.add(nm('deskLeg', at(rbox(0.05, 0.76, 0.44, M.darkSteel, BEVEL_PRESET.plate), sx, slabH + 0.38, cz + 0.72)));
  }
  boothGrp.add(nm('joystickBox', at(rbox(0.24, 0.08, 0.18, M.darkSteel, BEVEL_PRESET.plate), 0.32, slabH + 0.85, cz + 0.74)));
  boothGrp.add(nm('joystickLever', at(cyl(0.012, 0.012, 0.12, M.steel), 0.32, slabH + 0.94, cz + 0.74)));
  const mon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.03), screenMat);
  mon.position.set(-0.26, slabH + 1.04, cz + 0.64);
  boothGrp.add(nm('gradingMonitor', mon));

  // 4. Unit outdoor AC di dinding belakang (-Z) [❓]
  const acZ = cz - bd / 2 - 0.16;
  boothGrp.add(nm('acUnit', at(rbox(0.68, 0.48, 0.28, roofMat, BEVEL_PRESET.plate), -0.55, slabH + 1.62, acZ)));
  const fanRing = cyl(0.17, 0.17, 0.03, M.darkSteel);
  fanRing.rotation.x = Math.PI / 2;
  boothGrp.add(nm('acFanGrille', at(fanRing, -0.68, slabH + 1.62, acZ - 0.14)));

  // 5. Siklon pengumpul sampel baja tahan karat (sampleCyclone) di sudut kanan depan pos [📐]
  const cycX = 0.86;
  const cycZ = cz + bd / 2 + 0.20; // menempel di muka +Z pos
  const cycGrp = new THREE.Group();
  cycGrp.name = 'sampleCyclone';
  // Silinder atas + kerucut pemisah + tabung pengumpul sampel + tutup knalpot udara atas
  cycGrp.add(nm('cycloneBody', at(cyl(0.16, 0.16, 0.48, stainlessMat), cycX, 1.88, cycZ)));
  cycGrp.add(nm('cycloneCone', at(cyl(0.16, 0.048, 0.46, stainlessMat), cycX, 1.41, cycZ)));
  cycGrp.add(nm('cycloneExhaust', at(cyl(0.065, 0.065, 0.26, M.darkSteel), cycX, 2.25, cycZ)));
  cycGrp.add(nm('cycloneBucket', at(cyl(0.10, 0.085, 0.28, M.steel), cycX, 1.04, cycZ)));
  // Braket pengikat siklon ke dinding pos
  for (const by of [1.72, 2.02]) {
    cycGrp.add(nm('cycloneBracket', at(rbox(0.06, 0.04, 0.24, M.darkSteel, BEVEL_PRESET.plate), cycX, by, cycZ - 0.12)));
  }
  boothGrp.add(cycGrp);

  // Pipa transfer pneumatik (pneumaticTube) menyambungkan vacuumPipe di kolom ke sampleCyclone [📐]
  boothGrp.add(pipeBetween(
    new THREE.Vector3(0.10, vpBendY, vpZ),
    new THREE.Vector3(cycX, vpBendY, cycZ),
    0.038, stainlessMat, 'pneumaticTube'
  ));

  mergeStaticByMaterial(boothGrp, 'gradingBooth', { recursive: true });
  return boothGrp;
}
