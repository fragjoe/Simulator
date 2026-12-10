// Modul konveyor penarik keluar (-Z): saluran tertutup 0,65×0,55 m naik miring
// dari dasar pit (-pitDepth) ke flens keluar y = 1,20 m (conveyorOut),
// rangka penyangga menapak y = 0, motor penggerak, puli & indikator aliran biji.
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, ibeam, gussetPlate, at, nm, pivot, mergeStaticUpright,
} from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';

export function buildTakeaway(root, spec, mats) {
  const { pitDepth, takeawayOutZ, apronWidth } = spec;
  const casingW = 0.65; // 📐 lebar penampang saluran konveyor
  const casingH = 0.55; // 📐 tinggi penampang saluran konveyor

  // Titik awal (boot di dasar pit) dan titik puncak saluran sebelum corong jatuh ke y = 1,20 m
  const startZ = -0.35;
  const startY = -pitDepth + casingH / 2 + 0.06; // tetap di atas dasar pitFloor (-pitDepth)
  const endZ = -takeawayOutZ;
  const endY = 1.20 + 0.42; // puncak centerline di atas flens conveyorOut (y = 1,20 m)

  const dz = endZ - startZ; // negatif (ke arah -Z)
  const dy = endY - startY; // positif (naik)
  const runLen = Math.hypot(dz, dy);
  const inclineRad = Math.atan2(dy, -dz); // sudut naik ke -Z

  // 1. Saluran miring statis: dirakit di grup lokal miring, lalu digabung ke grup tegak via mergeStaticUpright
  //    sehingga Box3 cepat vs presisi = 0,000 m (R-SCALE-01 / R-PERF-01).
  const inclinedTemp = nm('takeawayHousing', new THREE.Group());
  inclinedTemp.position.set(0, (startY + endY) / 2, (startZ + endZ) / 2);
  inclinedTemp.rotation.x = inclineRad; // +X rotation tilts -Z upward into +Y
  root.add(inclinedTemp);

  // Bodi utama saluran tertutup
  inclinedTemp.add(nm('takeawayHousing', rbox(casingW, casingH, runLen, mats.cladding, BEVEL_PRESET.plate)));
  // Tutup atas berflens (inspeksi)
  inclinedTemp.add(nm('takeawayCover', at(rbox(casingW + 0.06, 0.035, runLen - 0.10, mats.frame, BEVEL_PRESET.plate), 0, casingH / 2 + 0.015, 0)));
  // Cincin flens pengaku tiap ~1,8 m sepanjang saluran
  const nFlanges = Math.max(3, Math.floor(runLen / 1.8));
  for (let i = 1; i < nFlanges; i++) {
    const lz = -runLen / 2 + (i / nFlanges) * runLen;
    inclinedTemp.add(nm('takeawayFlange', at(rbox(casingW + 0.08, casingH + 0.06, 0.04, mats.frame, BEVEL_PRESET.plate), 0, 0, lz)));
  }

  // Pindah & gabung saluran miring ke sumbu tegak agar AABB presisi
  const uprightHousing = mergeStaticUpright(inclinedTemp, root, 'takeawayHousing');

  // 2. Bagian statis tegak: boot kepala/ekor, corong keluar di conveyorOut (y = 1,20 m), penopang, dan motor
  const staticGroup = nm('takeawayAssembly', new THREE.Group());
  root.add(staticGroup);

  // Kotak boot ekor di dasar pit (menyatu dengan pitFloor, bottom >= -pitDepth + 0,02)
  const bootH = Math.min(casingH + 0.14, pitDepth - 0.1);
  const bootY = Math.max(-pitDepth + bootH / 2 + 0.02, startY);
  staticGroup.add(nm('takeawayBoot', at(rbox(casingW + 0.12, bootH, 0.72, mats.frame, BEVEL_PRESET.steel), 0, bootY, startZ + 0.12)));

  // Kepala konveyor (head box) & corong jatuh keluar tepat di y = 1,20 m (conveyorOut)
  staticGroup.add(nm('takeawayHead', at(rbox(casingW + 0.12, casingH + 0.16, 0.80, mats.cladding, BEVEL_PRESET.plate), 0, endY, endZ)));
  const chuteH = Math.max(0.14, (endY - casingH / 2) - 1.20);
  staticGroup.add(nm('takeawayChute', at(rbox(0.50, chuteH, 0.50, mats.frame, BEVEL_PRESET.plate), 0, 1.20 + chuteH / 2, endZ)));
  // Flens sambungan persegi di y = 1,20 m (selaras E.bootIn & V.feedIn)
  staticGroup.add(nm('takeawayOutletFlange', at(rbox(0.62, 0.03, 0.62, mats.grateSteel, BEVEL_PRESET.steel), 0, 1.20 + 0.015, endZ)));

  // 3. Rangka penyangga baja (takeawaySupport) di luar pelat apron, menapak y = 0
  const supportZs = [
    -(apronWidth / 2 + 1.15),
    endZ + 0.35,
  ];
  const legSpread = 0.52;
  for (const sz of supportZs) {
    if (sz < endZ - 0.2 || sz > -apronWidth / 2 - 0.3) continue;
    const tAlong = (sz - startZ) / dz;
    const beamTopY = startY + tAlong * dy - casingH / 2 + 0.04;
    if (beamTopY < 0.28) continue;

    // Pelat dasar & baut angkur di y = 0
    for (const sx of [-1, 1]) {
      const lx = sx * legSpread;
      staticGroup.add(nm('takeawaySupportBase', at(rbox(0.28, 0.03, 0.28, mats.frame, BEVEL_PRESET.steel), lx, 0.015, sz)));
      for (const bx of [-0.09, 0.09]) {
        for (const bz of [-0.09, 0.09]) {
          staticGroup.add(at(createAnchorBolt(0.014, 0.045, mats.steel, { name: 'takeawayAnchorBolt' }), lx + bx, 0.03, sz + bz));
        }
      }
      // Tiang H-beam tegak
      const colH = beamTopY - 0.03;
      staticGroup.add(nm('takeawaySupport', at(ibeam(0.14, 0.14, colH, mats.frame, { axis: 'y', bevel: 0.006 }), lx, 0.03 + colH / 2, sz)));
      // Pelat siku penguat atas
      const guss = gussetPlate(0.18, 0.18, 0.014, mats.frame);
      guss.position.set(lx - sx * 0.07, beamTopY - 0.22, sz);
      if (sx > 0) guss.rotation.y = Math.PI;
      staticGroup.add(nm('takeawaySupportGusset', guss));
    }
    // Balok melintang dudukan saluran
    staticGroup.add(nm('takeawaySupportBeam', at(rbox(legSpread * 2 + 0.20, 0.12, 0.16, mats.frame, BEVEL_PRESET.steel), 0, beamTopY - 0.06, sz)));
    // Batang pengaku horizontal tengah bila tinggi > 0,9 m
    if (beamTopY > 0.9) {
      staticGroup.add(nm('takeawaySupportBrace', at(rbox(legSpread * 2, 0.07, 0.07, mats.frame, BEVEL_PRESET.steel), 0, beamTopY * 0.48, sz)));
    }
  }

  // 4. Unit motor penggerak, gearbox, dan pelindung rantai kuning di sisi +X kepala konveyor
  const motorX = casingW / 2 + 0.42;
  const motorY = endY + 0.04;
  // Braket dudukan motor
  staticGroup.add(nm('takeawayMotorBracket', at(rbox(0.56, 0.05, 0.46, mats.frame, BEVEL_PRESET.steel), casingW / 2 + 0.28, motorY - 0.19, endZ)));
  // Badan motor listrik (silinder mendatar sumbu X)
  const motorBody = cyl(0.16, 0.16, 0.42, mats.motor, 24);
  motorBody.rotation.z = Math.PI / 2;
  staticGroup.add(nm('takeawayMotor', at(motorBody, motorX + 0.10, motorY, endZ)));
  // Gearbox reducer
  staticGroup.add(nm('takeawayGearbox', at(rbox(0.24, 0.26, 0.28, mats.frame, BEVEL_PRESET.castIron), casingW / 2 + 0.18, motorY, endZ)));
  // Pelindung rantai kuning keselamatan
  staticGroup.add(nm('takeawayChainGuard', at(rbox(0.10, 0.34, 0.44, mats.safetyYel, BEVEL_PRESET.plate), casingW / 2 + 0.05, motorY, endZ + 0.02)));

  // 5. Bagian bergerak (takeawaySpeed): puli indikator berputar & aliran biji di corong keluar
  const pulleyPivot = pivot('takeawayPulleyPivot', -(casingW / 2 + 0.07), endY, endZ);
  root.add(pulleyPivot);
  const disc = cyl(0.14, 0.14, 0.05, mats.safetyYel, 24);
  disc.rotation.z = Math.PI / 2;
  pulleyPivot.add(nm('takeawayPulley', disc));
  // Palang indikator putaran kontras gelap agar putaran mudah terlihat
  pulleyPivot.add(nm('takeawayPulleyBar', at(rbox(0.06, 0.24, 0.035, mats.grateSteel, BEVEL_PRESET.plate), -0.015, 0, 0)));

  // Indikator aliran biji keluar di bawah flens conveyorOut (skala & visibilitas mengikuti takeawaySpeed)
  const streamGroup = nm('takeawayGrainStream', new THREE.Group());
  streamGroup.position.set(0, 1.20, endZ);
  root.add(streamGroup);
  const streamCyl = cyl(0.12, 0.16, 0.32, mats.grain, 16);
  streamCyl.position.y = -0.16;
  streamGroup.add(nm('grainFlowCone', streamCyl));
  streamGroup.visible = false;

  let spinAngle = 0;
  let currentSpeed = 0;

  return {
    staticGroup,
    uprightHousing,
    pulleyPivot,
    streamGroup,
    setTakeawaySpeed(v) {
      currentSpeed = THREE.MathUtils.clamp(v, 0, 1);
      // Deterministik untuk QC & demo: sudut puli langsung mencerminkan kecepatan/fase
      pulleyPivot.rotation.x = spinAngle + currentSpeed * Math.PI * 2;
      streamGroup.visible = currentSpeed > 0.02;
      const s = 0.25 + 0.75 * currentSpeed;
      streamGroup.scale.set(s, Math.max(0.15, currentSpeed), s);
    },
    tick(dt) {
      if (currentSpeed > 0.01 && dt > 0) {
        spinAngle = (spinAngle + dt * currentSpeed * 6.0) % (Math.PI * 2);
        pulleyPivot.rotation.x = spinAngle;
      }
    },
  };
}
