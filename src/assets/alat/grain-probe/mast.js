// Submodul tiang kolom utama, pondasi, bollard pelindung, unit hidrolik, pipa vakum, & lampu isyarat GP.
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import {
  BEVEL_PRESET, rbox, cyl, gussetPlate, pipeBetween,
  at, nm, canvasTexture, decal, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';

function makeStopSignTex() {
  if (typeof document === 'undefined') return null;
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e2b21c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b1e22';
    ctx.lineWidth = 10;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#1b1e22';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AMBIL SAMPEL', w / 2, h * 0.38);
    ctx.fillStyle = '#b8251e';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('BERHENTI / STOP', w / 2, h * 0.74);
  });
}

export function buildMast(spec, mats, hasBooth) {
  const mastGrp = new THREE.Group();
  mastGrp.name = 'mastAssembly';

  const { mastHeight } = spec;
  const { primaryMat, stainlessMat } = mats;
  const blackMat = paint('#1e2124', 0.52);

  // 1. Pondasi beton (1.0 x 0.30 x 1.0 m) tepat di y = 0 [📐]
  const pedH = 0.30;
  mastGrp.add(nm('mastPedestal', at(rbox(1.0, pedH, 1.0, M.concrete, BEVEL_PRESET.concrete), 0, pedH / 2, 0)));

  // Pelat dasar baja (0.66 x 0.04 x 0.66 m) + 8 baut angkur + 4 sirip penguat [📐]
  const plateT = 0.04;
  const plateY = pedH;
  mastGrp.add(nm('basePlate', at(rbox(0.66, plateT, 0.66, M.darkSteel, BEVEL_PRESET.steel), 0, plateY + plateT / 2, 0)));

  const boltY = plateY + plateT;
  const boltCoords = [
    [-0.25, -0.25], [0, -0.26], [0.25, -0.25],
    [-0.26, 0],                 [0.26, 0],
    [-0.25, 0.25],  [0, 0.26],  [0.25, 0.25],
  ];
  for (const [bx, bz] of boltCoords) {
    mastGrp.add(at(createAnchorBolt(0.018, 0.05, M.steel), bx, boltY, bz));
  }

  const colR = 0.16; // 📐 Ø 0,32 m kolom pipa baja tebal
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const gus = gussetPlate(0.14, 0.28, 0.018, M.darkSteel);
    gus.position.set(Math.cos(ang) * colR, boltY, Math.sin(ang) * colR);
    gus.rotation.y = -ang;
    mastGrp.add(nm('baseGusset', gus));
  }

  // 2. Empat bollard kuning-hitam pelindung benturan truk (tinggi 1.00 m, y = 0) [📐]
  const bollardPos = [
    [-0.78, 0.72],
    [0.78, 0.72],
    [-0.78, -0.08],
    [0.78, -0.08],
  ];
  for (const [bx, bz] of bollardPos) {
    const bGrp = new THREE.Group();
    bGrp.name = 'guardBollard';
    bGrp.position.set(bx, 0, bz);
    bGrp.add(nm('bollardBase', at(cyl(0.11, 0.115, 0.025, M.darkSteel), 0, 0.0125, 0)));
    bGrp.add(nm('bollardPost', at(cyl(0.078, 0.078, 0.90, M.safetyYel), 0, 0.025 + 0.45, 0)));
    // Pita hitam keselamatan
    bGrp.add(nm('bollardStripe', at(cyl(0.080, 0.080, 0.11, blackMat), 0, 0.68, 0)));
    bGrp.add(nm('bollardStripe', at(cyl(0.080, 0.080, 0.11, blackMat), 0, 0.42, 0)));
    // Tutup kubah puncak tepat di y = 1.00 m
    bGrp.add(nm('bollardCap', at(cyl(0.045, 0.078, 0.075, M.darkSteel), 0, 0.925 + 0.0375, 0)));
    mastGrp.add(bGrp);
  }

  // 3. Tiang kolom utama (Ø 0.32 m) + flens puncak + pintu servis [📐]
  const colBotY = boltY;
  const colTopY = mastHeight - 0.14;
  const colH = colTopY - colBotY;
  mastGrp.add(nm('mastColumn', at(cyl(colR, colR, colH, primaryMat), 0, colBotY + colH / 2, 0)));
  // Cincin flens puncak tempat bantalan putar duduk
  mastGrp.add(nm('mastTopFlange', at(cyl(0.23, 0.23, 0.05, M.darkSteel), 0, colTopY - 0.025, 0)));
  // Pintu akses kabel listrik di sisi +X
  mastGrp.add(nm('mastAccessPanel', at(rbox(0.04, 0.52, 0.20, M.darkSteel, BEVEL_PRESET.plate), colR + 0.005, 1.30, 0)));

  // 4. Unit tenaga hidrolik (hydPowerPack) di sisi -Z kolom [📐]
  const hpuGrp = new THREE.Group();
  hpuGrp.name = 'hydPowerPack';
  const hpuY = 0.56;
  const hpuZ = -0.48;
  // Braket penyangga ke kolom
  hpuGrp.add(nm('hpuBracket', at(rbox(0.56, 0.04, 0.48, M.darkSteel, BEVEL_PRESET.steel), 0, hpuY, -0.36)));
  for (const sx of [-0.22, 0.22]) {
    const g = gussetPlate(0.26, 0.24, 0.016, M.darkSteel);
    g.position.set(sx, hpuY - 0.24, -colR + 0.01);
    g.rotation.y = Math.PI / 2;
    hpuGrp.add(nm('hpuGusset', g));
  }
  // Tangki oli hidrolik + motor listrik + blok katup
  hpuGrp.add(nm('hydTank', at(rbox(0.52, 0.44, 0.38, M.darkSteel, BEVEL_PRESET.steel), 0, hpuY + 0.24, hpuZ)));
  const motor = cyl(0.11, 0.11, 0.34, primaryMat);
  motor.rotation.z = Math.PI / 2;
  hpuGrp.add(nm('hydMotor', at(motor, -0.04, hpuY + 0.58, hpuZ)));
  hpuGrp.add(nm('hydManifold', at(rbox(0.16, 0.16, 0.14, M.steel, BEVEL_PRESET.plate), 0.16, hpuY + 0.54, hpuZ + 0.04)));
  // Dua pipa hidrolik naik ke kepala putar
  for (const sx of [-0.06, 0.06]) {
    hpuGrp.add(pipeBetween(
      new THREE.Vector3(sx, hpuY + 0.46, -colR - 0.05),
      new THREE.Vector3(sx, colTopY - 0.06, -colR - 0.05),
      0.016, M.darkSteel, 'hydLine'
    ));
  }
  mastGrp.add(hpuGrp);

  // 5. Pipa hisap vakum (vacuumPipe) turun di sisi -Z kolom [📐]
  const vpZ = -colR - 0.095;
  const vpTopY = colTopY - 0.18;
  const vpBendY = hasBooth ? 1.98 : 1.35;
  mastGrp.add(pipeBetween(
    new THREE.Vector3(0.10, vpTopY, vpZ),
    new THREE.Vector3(0.10, vpBendY, vpZ),
    0.038, stainlessMat, 'vacuumPipe'
  ));
  // Klem pengikat pipa vakum ke kolom
  for (const cy of [2.25, 3.25, colTopY - 0.45]) {
    if (cy > vpBendY + 0.15) {
      mastGrp.add(nm('pipeClamp', at(rbox(0.12, 0.04, 0.12, M.darkSteel, BEVEL_PRESET.plate), 0.06, cy, vpZ + 0.04)));
    }
  }
  if (!hasBooth) {
    // Stub pipa vakum keluar ke pos timbang (-Z) bila tanpa pos grading [📐]
    mastGrp.add(pipeBetween(
      new THREE.Vector3(0.10, vpBendY, vpZ),
      new THREE.Vector3(0.10, vpBendY, -0.82),
      0.038, stainlessMat, 'vacuumOutletStub'
    ));
    const flange = cyl(0.068, 0.068, 0.025, M.darkSteel);
    flange.rotation.x = Math.PI / 2;
    mastGrp.add(nm('vacuumOutletFlange', at(flange, 0.10, vpBendY, -0.83)));
  }

  // 6. Lampu isyarat sopir (signalLight) & rambu (stopSign) menghadap -X [📐/❓]
  const sigY = 2.65;
  const sigX = -(colR + 0.16);
  mastGrp.add(pipeBetween(
    new THREE.Vector3(-colR + 0.02, sigY, 0),
    new THREE.Vector3(sigX + 0.06, sigY, 0),
    0.022, M.darkSteel, 'signalBracket'
  ));
  mastGrp.add(nm('signalHousing', at(rbox(0.16, 0.44, 0.20, M.darkSteel, BEVEL_PRESET.plate), sigX, sigY, 0)));
  // Visor tudung atas tiap lensa
  for (const dy of [0.10, -0.10]) {
    mastGrp.add(nm('signalVisor', at(rbox(0.08, 0.018, 0.14, M.darkSteel, BEVEL_PRESET.plate), sigX - 0.11, sigY + dy + 0.065, 0)));
  }

  // Material lensa merah & hijau emisif (noMerge agar bisa diubah oleh joint signalLight)
  const redLensMat = new THREE.MeshStandardMaterial({
    color: 0xff3b2f,
    emissive: 0xff3b2f,
    emissiveIntensity: 2.4,
    roughness: 0.25,
    metalness: 0.1,
  });
  redLensMat.userData.noMerge = true;

  const greenLensMat = new THREE.MeshStandardMaterial({
    color: 0x2fe06a,
    emissive: 0x2fe06a,
    emissiveIntensity: 0.08,
    roughness: 0.25,
    metalness: 0.1,
  });
  greenLensMat.userData.noMerge = true;

  const redLens = cyl(0.056, 0.056, 0.022, redLensMat);
  redLens.rotation.z = Math.PI / 2;
  redLens.position.set(sigX - 0.084, sigY + 0.10, 0);
  mastGrp.add(nm('signalRedLens', redLens));

  const greenLens = cyl(0.056, 0.056, 0.022, greenLensMat);
  greenLens.rotation.z = Math.PI / 2;
  greenLens.position.set(sigX - 0.084, sigY - 0.10, 0);
  mastGrp.add(nm('signalGreenLens', greenLens));

  // Pelat rambu AMBIL SAMPEL di bawah lampu isyarat menghadap -X
  const signY = 2.08;
  mastGrp.add(nm('stopSignPlate', at(rbox(0.025, 0.26, 0.50, M.darkSteel, BEVEL_PRESET.plate), -(colR + 0.05), signY, 0)));
  const signTex = makeStopSignTex();
  if (signTex) {
    const signDecal = decal(0.46, 0.22, signTex, { transparent: false });
    signDecal.rotation.y = -Math.PI / 2;
    signDecal.position.set(-(colR + 0.066), signY, 0);
    mastGrp.add(nm('stopSign', signDecal));
  }

  mergeStaticByMaterial(mastGrp, 'mastAssembly', { recursive: true });

  return {
    mastGrp,
    redLensMat,
    greenLensMat,
    vpTopY,
    vpBendY,
    vpZ,
  };
}
