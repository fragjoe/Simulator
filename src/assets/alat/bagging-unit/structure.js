// Rangka kontainer ISO 20 ft (containerFrame), ruang kompresor & PLC (compressorBay),
// hopper umpan atas (topHopper), tangga & pagar (accessLadder), dan lampu kerja/suar (beaconLights).
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  pipeBetween,
  applyBoxUV,
  BEVEL_PRESET,
  at,
  nm,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createLadder } from '../../../komponen/ladder.js';

// Piramida segi empat terpancung berongga (rectangular frustum) dengan tebal dinding nyata.
function buildRectHollowFrustum(lxBot, lzBot, lxTop, lzTop, h, wallT, outerMat, innerMat, prefix) {
  const g = new THREE.Group();
  const axO = lxBot / 2;
  const azO = lzBot / 2;
  const bxO = lxTop / 2;
  const bzO = lzTop / 2;
  const axI = Math.max(0.12, axO - wallT);
  const azI = Math.max(0.12, azO - wallT);
  const bxI = Math.max(0.12, bxO - wallT);
  const bzI = Math.max(0.12, bzO - wallT);

  const ring = (rx, rz, y) => [
    [-rx, y, +rz],
    [+rx, y, +rz],
    [+rx, y, -rz],
    [-rx, y, -rz],
  ];
  const oBot = ring(axO, azO, 0);
  const oTop = ring(bxO, bzO, h);
  const iBot = ring(axI, azI, 0);
  const iTop = ring(bxI, bzI, h);

  const outerPos = [];
  const innerPos = [];
  const pushQuad = (arr, p0, p1, p2, p3) => arr.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);

  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushQuad(outerPos, oBot[i], oBot[j], oTop[j], oTop[i]);
    pushQuad(innerPos, iBot[j], iBot[i], iTop[i], iTop[j]);
    pushQuad(outerPos, oTop[i], oTop[j], iTop[j], iTop[i]);
    pushQuad(outerPos, iBot[i], iBot[j], oBot[j], oBot[i]);
  }

  const makeMesh = (arr, mat, name) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    geo.computeVertexNormals();
    applyBoxUV(geo, mat.userData?.uvScale ?? 2.2);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return nm(name, m);
  };

  g.add(makeMesh(outerPos, outerMat, `${prefix}Outer`));
  g.add(makeMesh(innerPos, innerMat, `${prefix}Inner`));
  return g;
}

export function buildContainerAndBay(dim, bodyMat, plateMat) {
  const containerGroup = new THREE.Group();
  containerGroup.name = 'containerFrame';

  const { contL, contW, chassisH, contH, roofY, floorTopY, bayEndX } = dim;
  const halfL = contL / 2; // 3.03 m
  const halfW = contW / 2; // 1.22 m
  const postW = 0.16;
  const railH = 0.14;
  const deckT = floorTopY - chassisH; // 0.10 m

  // Lantai pelat bordes kontainer (duduk tepat di atas wheelChassis y = 0.85..0.95)
  containerGroup.add(nm('containerFloor', at(rbox(contL, deckT, contW, M.darkSteel, BEVEL_PRESET.steel), 0, chassisH + deckT / 2, 0)));
  // Lapisan lantai kerja grating di zona operator (+X)
  const workL = halfL - bayEndX - 0.12;
  containerGroup.add(
    nm('workDeckGrating', at(rbox(workL, 0.025, contW - 0.24, M.grating, BEVEL_PRESET.plate), bayEndX + 0.06 + workL / 2, floorTopY + 0.012, 0))
  );

  // 4 tiang sudut ISO + 8 corner casting
  const castSize = 0.175;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (halfL - postW / 2);
      const pz = sz * (halfW - postW / 2);
      containerGroup.add(nm('cornerPost', at(rbox(postW, contH, postW, bodyMat, BEVEL_PRESET.structural), px, chassisH + contH / 2, pz)));
      for (const cy of [chassisH + castSize / 2, roofY - castSize / 2]) {
        containerGroup.add(nm('cornerCasting', at(rbox(castSize, castSize, castSize, M.castIron, BEVEL_PRESET.steel), px, cy, pz)));
      }
    }
  }

  // Balok atas & bawah memanjang + melintang
  for (const sz of [-1, 1]) {
    const rz = sz * (halfW - 0.07);
    containerGroup.add(nm('topLongRail', at(rbox(contL - 0.28, railH, 0.14, bodyMat, BEVEL_PRESET.steel), 0, roofY - railH / 2, rz)));
    containerGroup.add(nm('botLongRail', at(rbox(contL - 0.28, railH, 0.14, bodyMat, BEVEL_PRESET.steel), 0, chassisH + railH / 2, rz)));
  }
  for (const sx of [-1, 1]) {
    const rx = sx * (halfL - 0.07);
    containerGroup.add(nm('topEndHeader', at(rbox(0.14, railH, contW - 0.28, bodyMat, BEVEL_PRESET.steel), rx, roofY - railH / 2, 0)));
  }
  // Tiang tengah pembatas antara ruang kompresor (-X) dan ruang kerja timbang (+X)
  for (const sz of [-1, 1]) {
    containerGroup.add(nm('midDividerPost', at(rbox(0.14, contH - railH * 2, 0.14, bodyMat, BEVEL_PRESET.steel), bayEndX, chassisH + contH / 2, sz * (halfW - 0.08))));
  }

  // Pelat atap kontainer penuh (sekeliling lubang hopper)
  containerGroup.add(nm('containerRoofDeck', at(rbox(contL - 0.10, 0.08, contW - 0.10, plateMat, BEVEL_PRESET.steel), 0, roofY - 0.04, 0)));
  // Balok melintang penopang hopper di bawah atap
  for (const bx of [-1.05, 0.40, 1.85]) {
    containerGroup.add(nm('roofCrossBeam', at(rbox(0.14, 0.14, contW - 0.26, M.darkSteel, BEVEL_PRESET.steel), bx, roofY - 0.14, 0)));
  }

  mergeStaticByMaterial(containerGroup, 'containerFrame');

  // --- Ruang Kompresor & Panel PLC (sepertiga belakang, x ∈ [-3.03 .. bayEndX]) ---
  const bayGroup = new THREE.Group();
  bayGroup.name = 'compressorBay';

  const bayL = bayEndX - (-halfL); // 2.00 m
  const bayCenterX = -halfL + bayL / 2; // -2.03 m
  const wallH = contH - railH * 2;
  const wallCenterY = chassisH + contH / 2;

  // Dinding berombak (corrugated steel) di sisi -X, +Z, -Z dan sekat dalam
  bayGroup.add(nm('bayRearWall', at(rbox(0.06, wallH, contW - 0.26, plateMat, BEVEL_PRESET.plate), -halfL + 0.06, wallCenterY, 0)));
  bayGroup.add(nm('bayPartitionWall', at(rbox(0.06, wallH, contW - 0.24, plateMat, BEVEL_PRESET.plate), bayEndX, wallCenterY, 0)));
  for (const sz of [-1, 1]) {
    bayGroup.add(nm('baySideWall', at(rbox(bayL - 0.18, wallH, 0.06, plateMat, BEVEL_PRESET.plate), bayCenterX, wallCenterY, sz * (halfW - 0.06))));
    // Rusuk gelombang vertikal (corrugation ribs)
    for (let rx = -halfL + 0.24; rx < bayEndX - 0.12; rx += 0.22) {
      bayGroup.add(nm('corrugationRib', at(rbox(0.08, wallH - 0.08, 0.04, bodyMat, BEVEL_PRESET.plate), rx, wallCenterY, sz * (halfW - 0.025))));
    }
    // Kisi ventilasi udara kompresor
    bayGroup.add(nm('bayVentFrame', at(rbox(0.76, 0.56, 0.05, M.darkSteel, BEVEL_PRESET.plate), bayCenterX - 0.20, floorTopY + 1.45, sz * (halfW - 0.01))));
    for (let ly = -0.20; ly <= 0.20; ly += 0.08) {
      bayGroup.add(nm('bayVentLouver', at(rbox(0.68, 0.03, 0.055, M.steel, BEVEL_PRESET.plate), bayCenterX - 0.20, floorTopY + 1.45 + ly, sz * (halfW + 0.004))));
    }
  }
  // Rusuk gelombang dinding belakang (-X)
  for (let rz = -halfW + 0.26; rz <= halfW - 0.26; rz += 0.24) {
    bayGroup.add(nm('corrugationRib', at(rbox(0.04, wallH - 0.08, 0.08, bodyMat, BEVEL_PRESET.plate), -halfL + 0.025, wallCenterY, rz)));
  }

  // Panel kontrol PLC di sisi darat (-Z) & sisi kerja (+X pada sekat dalam) agar mudah diakses operator
  const plcMat = paint('#d5d9de', 0.45);
  bayGroup.add(nm('plcCabinet', at(rbox(0.68, 0.92, 0.24, plcMat, BEVEL_PRESET.steel), bayCenterX + 0.48, floorTopY + 1.15, -halfW - 0.08)));
  bayGroup.add(nm('plcScreen', at(rbox(0.28, 0.20, 0.025, M.darkSteel, BEVEL_PRESET.plate), bayCenterX + 0.48, floorTopY + 1.35, -halfW - 0.205)));
  // Tombol darurat (E-stop) merah & lampu status PLC
  const redMat = paint('#cc2929', 0.35);
  const grnMat = paint('#2ca84a', 0.35);
  bayGroup.add(nm('plcEmergencyStop', at(cyl(0.032, 0.032, 0.04, redMat, 12), bayCenterX + 0.68, floorTopY + 1.05, -halfW - 0.21)));
  bayGroup.add(nm('plcStatusLamp', at(cyl(0.022, 0.022, 0.03, grnMat, 10), bayCenterX + 0.32, floorTopY + 1.50, -halfW - 0.205)));

  // Kotak kompresor udara & tangki penerima udara bertekanan (air receiver) menempel di sekat sisi kerja
  bayGroup.add(nm('airCompressorBox', at(rbox(0.54, 0.86, 0.78, M.darkSteel, BEVEL_PRESET.steel), bayEndX + 0.30, floorTopY + 0.43, -0.58)));
  const airTank = cyl(0.20, 0.20, 1.10, M.steel, 18);
  bayGroup.add(nm('airReceiverTank', at(airTank, bayEndX + 0.28, floorTopY + 0.60, 0.64)));
  bayGroup.add(nm('airTankBase', at(rbox(0.44, 0.06, 0.44, M.darkSteel, BEVEL_PRESET.plate), bayEndX + 0.28, floorTopY + 0.03, 0.64)));
  bayGroup.add(pipeBetween(new THREE.Vector3(bayEndX + 0.28, floorTopY + 1.15, 0.64), new THREE.Vector3(bayEndX + 0.28, floorTopY + 1.95, 0.64), 0.024, M.steel, 'airSupplyPipe', 8));

  mergeStaticByMaterial(bayGroup, 'compressorBay');

  return { containerGroup, bayGroup };
}

export function buildTopHopper(dim, bodyMat, plateMat) {
  const g = new THREE.Group();
  g.name = 'topHopper';

  const { roofY, hopperH, hopperX, mouthL, mouthW, transportMode } = dim;

  if (transportMode) {
    // Mode Transport (Lipat): hopper terlipat rata setinggi 0.40 m di atas atap kontainer
    g.add(nm('hopperFoldedDeck', at(rbox(mouthL, 0.14, mouthW - 0.06, plateMat, BEVEL_PRESET.steel), hopperX, roofY + 0.07, 0)));
    g.add(nm('hopperFoldedPanel', at(rbox(mouthL - 0.16, 0.22, mouthW - 0.20, bodyMat, BEVEL_PRESET.steel), hopperX, roofY + 0.25, 0)));
    g.add(nm('hopperFoldedLatch', at(rbox(mouthL - 0.06, 0.04, mouthW - 0.12, M.darkSteel, BEVEL_PRESET.plate), hopperX, roofY + hopperH - 0.02, 0)));
    mergeStaticByMaterial(g, 'topHopper');
    return g;
  }

  // Mode Operasi: piramida terpancung sudut ~52° + tudung debu atas (dust hood) + rusuk pengaku + kisi benturan
  const throatL = 1.90;
  const throatW = 0.72;
  const coneH = ((mouthW - throatW) / 2) * Math.tan((52 * Math.PI) / 180); // ~1.07 m
  const hoodH = Math.max(0.55, hopperH - coneH); // sisa tinggi sebagai tudung angin/debu atas

  // Flens baut duduk di atap kontainer
  g.add(nm('hopperBaseFlange', at(rbox(throatL + 0.26, 0.08, throatW + 0.26, M.darkSteel, BEVEL_PRESET.steel), hopperX, roofY + 0.04, 0)));

  // Kerucut piramida terpancung 52°
  const frustum = buildRectHollowFrustum(throatL, throatW, mouthL, mouthW, coneH, 0.07, plateMat, M.darkSteel, 'hopperCone');
  frustum.position.set(hopperX, roofY, 0);
  g.add(frustum);

  // Tudung angin / surge bin vertikal di atas kerucut
  const hood = buildRectHollowFrustum(mouthL, mouthW, mouthL, mouthW, hoodH, 0.06, plateMat, M.darkSteel, 'hopperDustHood');
  hood.position.set(hopperX, roofY + coneH, 0);
  g.add(hood);

  // Bibir penguat atas (rim) & cincin sabuk pengaku tengah (girth rib)
  const topY = roofY + hopperH;
  const rimT = 0.09;
  for (const sz of [-1, 1]) {
    g.add(nm('hopperTopRim', at(rbox(mouthL + 0.08, rimT, 0.08, bodyMat, BEVEL_PRESET.steel), hopperX, topY - rimT / 2, sz * (mouthW / 2))));
    g.add(nm('hopperGirthRib', at(rbox(mouthL + 0.06, 0.08, 0.07, bodyMat, BEVEL_PRESET.plate), hopperX, roofY + coneH, sz * (mouthW / 2 + 0.02))));
  }
  for (const sx of [-1, 1]) {
    g.add(nm('hopperTopRim', at(rbox(0.08, rimT, mouthW + 0.08, bodyMat, BEVEL_PRESET.steel), hopperX + sx * (mouthL / 2), topY - rimT / 2, 0)));
    g.add(nm('hopperGirthRib', at(rbox(0.07, 0.08, mouthW + 0.06, bodyMat, BEVEL_PRESET.plate), hopperX + sx * (mouthL / 2 + 0.02), roofY + coneH, 0)));
  }

  // Rusuk pengaku vertikal pada tudung debu & kaki penyangga sudut ke atap kontainer
  for (const fx of [-0.42, -0.14, 0.14, 0.42]) {
    const rx = hopperX + fx * mouthL;
    for (const sz of [-1, 1]) {
      g.add(nm('hopperVerticalRib', at(rbox(0.06, hoodH - 0.06, 0.06, bodyMat, BEVEL_PRESET.plate), rx, roofY + coneH + hoodH / 2, sz * (mouthW / 2 + 0.025))));
    }
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const topPt = new THREE.Vector3(hopperX + sx * (mouthL / 2 - 0.12), roofY + coneH, sz * (mouthW / 2 - 0.12));
      const botPt = new THREE.Vector3(hopperX + sx * (mouthL / 2 - 0.12), roofY + 0.02, sz * (mouthW / 2 - 0.12));
      g.add(pipeBetween(botPt, topPt, 0.048, M.darkSteel, 'hopperCornerProp', 10));
    }
  }

  // Kisi pelindung benturan (impactGrill) di dalam mulut hopper
  const grillY = topY - 0.18;
  for (let gx = -mouthL / 2 + 0.34; gx <= mouthL / 2 - 0.34; gx += 0.34) {
    g.add(nm('impactGrillBar', at(rbox(0.035, 0.09, mouthW - 0.14, M.darkSteel, BEVEL_PRESET.plate), hopperX + gx, grillY, 0)));
  }
  for (const gz of [-0.60, 0, 0.60]) {
    g.add(nm('impactGrillTie', at(rbox(mouthL - 0.14, 0.06, 0.035, M.darkSteel, BEVEL_PRESET.plate), hopperX, grillY, gz)));
  }

  mergeStaticByMaterial(g, 'topHopper', { recursive: true });
  return g;
}

export function buildAccessAndBeacons(dim) {
  const accessGroup = new THREE.Group();
  accessGroup.name = 'accessLadder';

  const { contL, contW, chassisH, roofY, transportMode } = dim;
  const halfL = contL / 2;
  const halfW = contW / 2;

  // Tangga akses vertikal (createLadder) di sisi belakang (-X) menempel pada rangka kontainer
  const ladderH = roofY - chassisH + 0.10;
  const lad = createLadder(0.42, ladderH, M.safetyYel, 0.30);
  lad.rotation.y = -Math.PI / 2;
  lad.position.set(-halfL - 0.09, chassisH, -0.62);
  accessGroup.add(lad);
  // Konsol pengikat tangga ke dinding belakang kontainer
  for (const ly of [chassisH + 0.40, chassisH + ladderH * 0.5, roofY - 0.18]) {
    for (const sz of [-0.21, 0.21]) {
      accessGroup.add(nm('ladderBracket', at(rbox(0.14, 0.04, 0.04, M.darkSteel, BEVEL_PRESET.plate), -halfL - 0.04, ly, -0.62 + sz)));
    }
  }

  // Pagar keselamatan atap 1.10 m di zona akses belakang (-X) saat mode operasi
  if (!transportMode) {
    const railH = 1.10; // 📐 standar pagar pengaman
    const x0 = -halfL + 0.08;
    const x1 = -1.62;
    const z0 = -halfW + 0.08;
    const z1 = halfW - 0.08;

    const addRailSeg = (ax, az, bx, bz) => {
      accessGroup.add(pipeBetween(new THREE.Vector3(ax, roofY + railH, az), new THREE.Vector3(bx, roofY + railH, bz), 0.02, M.safetyYel, 'roofHandrail', 8));
      accessGroup.add(pipeBetween(new THREE.Vector3(ax, roofY + railH * 0.52, az), new THREE.Vector3(bx, roofY + railH * 0.52, bz), 0.015, M.safetyYel, 'roofMidrail', 6));
    };
    const addPost = (px, pz) => {
      accessGroup.add(nm('roofRailPost', at(cyl(0.02, 0.02, railH, M.safetyYel, 8), px, roofY + railH / 2, pz)));
    };

    // Pagar belakang (-X) dengan celah masuk tangga di z ∈ [-0.88 .. -0.36]
    addRailSeg(x0, -0.34, x0, z1);
    addRailSeg(x0, z0, x0, -0.90);
    // Pagar samping kiri & kanan di dek servis atap
    addRailSeg(x0, z0, x1, z0);
    addRailSeg(x0, z1, x1, z1);
    for (const [px, pz] of [
      [x0, z0],
      [x0, -0.90],
      [x0, -0.34],
      [x0, z1],
      [x1, z0],
      [x1, z1],
    ]) {
      addPost(px, pz);
    }
  }

  mergeStaticByMaterial(accessGroup, 'accessLadder', { recursive: true });

  // Lampu kerja LED di bawah rel atap + lampu suar peringatan kuning (beaconLights)
  const beaconGroup = new THREE.Group();
  beaconGroup.name = 'beaconLights';

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3d1,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf5a600,
    emissive: 0xff9900,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  // 2 lampu kerja LED menghadap ke zona timbang-isi
  for (const lx of [0.15, 1.85]) {
    beaconGroup.add(nm('workLightBody', at(rbox(0.28, 0.08, 0.14, M.darkSteel, BEVEL_PRESET.plate), lx, roofY - 0.18, 0)));
    beaconGroup.add(nm('workLightLens', at(rbox(0.24, 0.025, 0.10, ledMat, BEVEL_PRESET.plate), lx, roofY - 0.22, 0)));
  }

  // 1 lampu suar kuning di sudut atas belakang-darat (-X, -Z)
  const beaconX = -halfL + 0.16;
  const beaconZ = -halfW + 0.16;
  beaconGroup.add(nm('beaconBase', at(cyl(0.055, 0.065, 0.07, M.darkSteel, 12), beaconX, roofY + 0.035, beaconZ)));
  const beaconDome = nm('beaconAmberDome', at(cyl(0.045, 0.052, 0.11, amberMat, 14), beaconX, roofY + 0.12, beaconZ));
  beaconGroup.add(beaconDome);

  return { accessGroup, beaconGroup, amberMat };
}
