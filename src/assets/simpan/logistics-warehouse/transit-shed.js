// Submodul varian Gudang Transit Lebar Pelabuhan (Multipurpose Transit Shed 100×40 m / 64×30 m).
// Berongga penuh (bukan hitam saat pintu dibuka): seluruh 6–8 pintu kargo & 4 pintu personel adalah
// bukaan nyata menuju ruangan gudang beton + kolom/kuda-kuda baja + lampu high-bay, bebas pipa penghalang papan nama.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, extrude, ibeam, pipeBetween, BEVEL_PRESET, at, nm, decal, canvasTexture, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { addAccentedPersonnelDoor } from './structure.js';
import { createSectionalDoor } from './docks.js';

let seamTexCache = null;
function getRoofSeamMat(roofHex) {
  if (seamTexCache?.key === roofHex) return seamTexCache.mat;
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = roofHex;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(x + 2, 0, 2, h);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.50, metalness: 0.28 });
  mat.userData.proceduralTile = true;
  mat.userData.uvScale = 4.0;
  seamTexCache = { key: roofHex, mat };
  return mat;
}

let louverMatCache = null;
function getLouverMat() {
  if (louverMatCache) return louverMatCache;
  const tex = canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#3c4552';
    ctx.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 6; y += 12) {
      ctx.fillStyle = '#20262f';
      ctx.fillRect(6, y, w - 12, 5);
      ctx.fillStyle = '#687382';
      ctx.fillRect(6, y + 5, w - 12, 3);
    }
  });
  louverMatCache = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.36 });
  louverMatCache.userData.proceduralTile = true;
  louverMatCache.userData.uvScale = 2.0;
  return louverMatCache;
}

const doorSignCache = new Map();
function getDoorSignTex(num) {
  const key = `D${num}`;
  if (doorSignCache.has(key)) return doorSignCache.get(key);
  const tex = canvasTexture(192, 112, (ctx, w, h) => {
    ctx.fillStyle = '#232c3d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f2b82e';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#f4c038';
    ctx.font = '800 66px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(key, w / 2, h / 2 + 3);
  });
  doorSignCache.set(key, tex);
  return tex;
}

const shedSignCache = new Map();
function getShedSignTex(title, sub, accentHex) {
  const key = `${title}|${sub}|${accentHex}`;
  if (shedSignCache.has(key)) return shedSignCache.get(key);
  const tex = canvasTexture(1024, 208, (ctx, w, h) => {
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 26, h);
    ctx.strokeStyle = '#263447';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#182433';
    ctx.font = '800 72px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 54, 78);
    ctx.fillStyle = accentHex;
    ctx.font = '700 38px Inter, system-ui, sans-serif';
    ctx.fillText(sub, 56, 150);
  });
  shedSignCache.set(key, tex);
  return tex;
}

// Dinding segitiga pelana tipis (ketebalan wallT) di ujung ±X agar ruang di bawah atap pelana tetap berongga!
function makeGableEndTriangle(widthZ, riseY, thickX, mat) {
  const s = new THREE.Shape();
  s.moveTo(-widthZ * 0.5, 0);
  s.lineTo(widthZ * 0.5, 0);
  s.lineTo(0, riseY);
  s.closePath();
  const m = extrude(s, thickX, mat, { bevel: 0.012, curveSegments: 2, bevelSegments: 1 });
  m.geometry.translate(0, 0, -thickX * 0.5);
  m.geometry.rotateY(Math.PI * 0.5);
  return m;
}

export function buildTransitShed(spec, mats, root) {
  const { lenX, widZ, wallH, dockXs: doorXs, accentHex, signTitle, signSub } = spec;
  const halfX = lenX * 0.5;
  const halfZ = widZ * 0.5;
  const wallT = 0.36;
  const plinthH = 0.34;
  const doorW = 6.0;
  const doorH = 5.6;
  const doorTopY = plinthH + doorH; // 5,94 m
  const ridgeRise = Math.max(2.6, widZ * 0.085);
  const overhangZ = 1.5;
  const overhangX = 1.4;
  const ridgeY = wallH + ridgeRise + 0.22;

  const signW = Math.min(lenX * 0.14, 12.2);
  const signH = signW * 0.20;
  const signY = wallH - signH * 0.5 - 1.05; // bersih di atas pelat D1..Dn & di bawah atap

  const staticG = new THREE.Group();
  staticG.name = 'transitShedStatic';
  const skylightGeos = [];

  const roofSeamMat = getRoofSeamMat(spec.roofHex);
  const louverMat = getLouverMat();
  const skylightMat = new THREE.MeshStandardMaterial({
    color: 0xd9effc, emissive: 0x9cd1f2, emissiveIntensity: 0.28,
    roughness: 0.18, metalness: 0.05, transparent: true, opacity: 0.64,
  });

  // --- 1. Pelat lantai beton gedung (tanpa pelat apron tambahan agar menyatu langsung dengan beton lapangan) ---
  staticG.add(at(nm('buildingFootSlab', rbox(lenX + 1.0, plinthH, widZ + 1.0, M.concrete, BEVEL_PRESET.concrete)),
    0, plinthH * 0.5, 0));
  // Ramp kendaraan di depan setiap pintu kargo, 2 sisi (§164 gudang tembus: truk masuk pintu selatan → keluar pintu utara)
  //   ❓ asumsi kemiringan 10 % (naik 0,34 m dalam 3,4 m), lebar = pintu + 2 × 0,3 m; mulai di tepi pelat lantai (+0,5 m)
  const RAMP_L = 3.4;
  const rampW = doorW + 0.6;
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(RAMP_L, 0);
  rampShape.lineTo(0, plinthH);
  rampShape.closePath();
  for (const dx of doorXs) {
    for (const sd of [-1, 1]) {
      const ramp = nm('doorRamp', extrude(rampShape, rampW, M.concrete, { bevel: 0.01, curveSegments: 1, bevelSegments: 1 }));
      ramp.geometry.translate(0, 0, -rampW * 0.5);
      ramp.geometry.rotateY(-sd * Math.PI * 0.5);
      staticG.add(at(ramp, dx, 0, sd * (halfZ + 0.5)));
    }
  }
  const inW = lenX - wallT * 2 - 0.04;
  const inD = widZ - wallT * 2 - 0.04;
  staticG.add(at(nm('interiorWarehouseFloor', rbox(inW, 0.04, inD, mats.interiorFloor, { bevel: 0.004, seg: 1 })),
    0, plinthH + 0.02, 0));
  // Garis marka keselamatan kuning sepanjang lorong tengah & jalur masuk pintu
  for (const lz of [-2.4, 2.4]) {
    staticG.add(at(nm('interiorSafetyLine', rbox(inW - 2.4, 0.012, 0.18, M.safetyYel, { bevel: 0.002, seg: 1 })),
      0, plinthH + 0.044, lz));
  }
  for (const dx of doorXs) {
    for (const sx of [-1, 1]) {
      staticG.add(at(nm('interiorSafetyLine', rbox(0.16, 0.012, inD - 1.2, M.safetyYel, { bevel: 0.002, seg: 1 })),
        dx + sx * (doorW * 0.5 + 0.25), plinthH + 0.044, 0));
    }
  }

  // --- 2. Dinding keliling BERONGGA (bukaan nyata pada seluruh 6–8 pintu kargo & 4 pintu personel) ---
  const spansX = [];
  let cursor = -halfX;
  for (const dx of doorXs) {
    const left = dx - doorW * 0.5;
    if (left - cursor > 0.05) spansX.push([cursor, left]);
    cursor = dx + doorW * 0.5;
  }
  if (halfX - cursor > 0.05) spansX.push([cursor, halfX]);

  for (const sd of [-1, 1]) {
    const wz = sd * (halfZ - wallT * 0.5);
    // Pilar dinding antar pintu kargo (tepat plinthH..doorTopY — 0 tumpang tindih dengan dinding atas!)
    for (const [xA, xB] of spansX) {
      const sw = xB - xA;
      staticG.add(at(nm('shedMainWall', rbox(sw, doorH, wallT, mats.wall, BEVEL_PRESET.steel)),
        (xA + xB) * 0.5, plinthH + doorH * 0.5, wz));
      staticG.add(at(nm('interiorWallDado', rbox(Math.max(0.2, sw - 0.14), 1.65, 0.12, M.concrete, { bevel: 0.008, seg: 1 })),
        (xA + xB) * 0.5, plinthH + 0.04 + 0.825, sd * (halfZ - wallT - 0.06)));
    }
    const upperH = wallH - doorTopY;
    staticG.add(at(nm('shedMainWall', rbox(lenX, upperH, wallT, mats.wall, BEVEL_PRESET.steel)),
      0, doorTopY + upperH * 0.5, wz));
  }

  // Dinding ujung timur & barat (±X): bukaan diperlebar pas seukuran luar kusen pintu personel (1,16 × 2,22 m → 0 kedip!)
  const pDoorZs = [-widZ * 0.26, widZ * 0.26];
  const openW = 1.16;
  const openH = 2.22;
  const spansZ = [];
  let zCur = -halfZ + wallT;
  for (const pz of pDoorZs) {
    spansZ.push([zCur, pz - openW * 0.5]);
    zCur = pz + openW * 0.5;
  }
  spansZ.push([zCur, halfZ - wallT]);

  const personDoors = [];
  for (const sx of [-1, 1]) {
    const wx = sx * (halfX - wallT * 0.5);
    for (const [zA, zB] of spansZ) {
      const sl = zB - zA;
      staticG.add(at(nm('shedEndWall', rbox(wallT, openH, sl, mats.wall, BEVEL_PRESET.steel)),
        wx, plinthH + openH * 0.5, (zA + zB) * 0.5));
      staticG.add(at(nm('interiorWallDado', rbox(0.12, 1.65, Math.max(0.2, sl - 0.14), M.concrete, { bevel: 0.008, seg: 1 })),
        sx * (halfX - wallT - 0.06), plinthH + 0.04 + 0.825, (zA + zB) * 0.5));
    }
    const endUpperH = wallH - (plinthH + openH);
    staticG.add(at(nm('shedEndWall', rbox(wallT, endUpperH, widZ - wallT * 2, mats.wall, BEVEL_PRESET.steel)),
      wx, plinthH + openH + endUpperH * 0.5, 0));

    // Segitiga pelana (gable) duduk tepat di y = wallH (0 koplanar dengan dinding bawah)
    const gable = nm('shedGableWall', makeGableEndTriangle(widZ - 0.1, ridgeRise + 0.15, wallT, mats.wall));
    gable.position.set(wx, wallH, 0);
    staticG.add(gable);

    // 2 pintu akses personel beraksen di tiap dinding ujung (wallOuterX = muka luar dinding ±halfX)
    for (const pz of pDoorZs) {
      personDoors.push(addAccentedPersonnelDoor(staticG, root, mats, {
        wallOuterX: sx * halfX, wallT, baseY: plinthH, z: pz, sideX: sx,
      }));
    }
  }

  // --- 3. Rangka portal baja H-beam interior + kuda-kuda atap + lampu high-bay terang ---
  const bayXs = [-halfX + wallT + 0.35, halfX - wallT - 0.35];
  for (let i = 0; i < doorXs.length - 1; i++) bayXs.push((doorXs[i] + doorXs[i + 1]) * 0.5);
  bayXs.sort((a, b) => a - b);

  const highBayMat = new THREE.MeshStandardMaterial({
    color: 0xf7faff, emissive: 0xfff0cc, emissiveIntensity: 1.25, roughness: 0.22,
  });
  const wallPackMat = new THREE.MeshStandardMaterial({
    color: 0xfff2c2, emissive: 0xffdf85, emissiveIntensity: 0.85, roughness: 0.3,
  });
  for (const bx of bayXs) {
    const colH = wallH - plinthH - 0.1;
    for (const sd of [-1, 1]) {
      staticG.add(at(nm('interiorSteelColumn', ibeam(0.36, 0.36, colH, mats.interiorSteel, { axis: 'y' })),
        bx, plinthH + colH * 0.5, sd * (halfZ - wallT - 0.25)));
    }
    // Balok tarik horizontal & kuda-kuda miring melintang lebar gudang
    staticG.add(at(nm('interiorRoofBeam', ibeam(0.28, 0.48, inD - 0.2, mats.interiorSteel, { axis: 'z' })),
      bx, wallH - 0.35, 0));
    const raftAng = Math.atan2(ridgeRise, halfZ - wallT);
    const raftLen = Math.hypot(halfZ - wallT, ridgeRise) - 0.2;
    for (const sd of [-1, 1]) {
      const rafter = nm('interiorRoofRafter', ibeam(0.24, 0.38, raftLen, mats.interiorSteel, { axis: 'z' }));
      rafter.position.set(bx, wallH + ridgeRise * 0.5 - 0.32, sd * ((halfZ - wallT) * 0.5));
      rafter.rotation.x = sd * raftAng;
      staticG.add(rafter);
    }
    // Tiang king-post di tengah kuda-kuda
    staticG.add(at(nm('interiorRoofTrussPost', ibeam(0.20, 0.20, ridgeRise - 0.25, mats.interiorSteel, { axis: 'y' })),
      bx, wallH + (ridgeRise - 0.25) * 0.5 - 0.2, 0));
  }

  // Lampu LED high-bay digantung rapi di sepanjang sumbu pintu (menerangi seluruh isi gudang)
  const lampY = wallH - 0.72;
  for (const dx of doorXs) {
    for (const lz of [-widZ * 0.28, 0, widZ * 0.28]) {
      staticG.add(at(nm('highBayHousing', rbox(0.68, 0.20, 0.68, M.darkSteel, { bevel: 0.01, seg: 1 })),
        dx, lampY + 0.10, lz));
      staticG.add(at(nm('interiorHighBayLamp', rbox(0.56, 0.07, 0.56, highBayMat, { bevel: 0.004, seg: 1 })),
        dx, lampY - 0.02, lz));
    }
  }

  // Pilaster sudut & rusuk cladding luar (duduk bersih di atas plinthH, bebas zona papan nama)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      staticG.add(at(nm('cornerPilaster', rbox(0.46, wallH - plinthH + 0.1, 0.46, mats.trim, BEVEL_PRESET.structural)),
        sx * halfX, plinthH + (wallH - plinthH + 0.1) * 0.5, sz * halfZ));
    }
  }
  for (let x = -halfX + 4.0; x <= halfX - 3.9; x += 4.0) {
    const nearDoor = doorXs.some((dx) => Math.abs(x - dx) < doorW * 0.5 + 0.9);
    const inSign = Math.abs(x) < signW * 0.5 + 0.5;
    const ribBase = nearDoor ? doorTopY + 1.45 : plinthH;
    const ribTop = inSign ? Math.min(wallH - 0.2, signY - signH * 0.5 - 0.25) : wallH - 0.2;
    const ribH = ribTop - ribBase;
    if (ribH > 0.5) {
      for (const sd of [-1, 1]) {
        staticG.add(at(nm('wallCladdingRib', rbox(0.11, ribH, 0.06, mats.wallRib, { bevel: 0.006, seg: 1 })),
          x, ribBase + ribH * 0.5, sd * (halfZ + 0.025)));
      }
    }
  }

  // --- 4. Atap pelana standing seam + plafon terang dalam + skylight berbingkai ---
  const roofAng = Math.atan2(ridgeRise, halfZ);
  const halfSpan = halfZ + overhangZ;
  const slopeLen = halfSpan / Math.cos(roofAng) + 0.25;
  const midY = wallH + (ridgeRise - overhangZ * Math.tan(roofAng)) * 0.5 + 0.25;
  const roofYAtZ = (absZ) => wallH + ridgeRise - absZ * Math.tan(roofAng) + 0.35;

  for (const sd of [-1, 1]) {
    const slope = nm('gableRoofSlope', rbox(lenX + overhangX * 2, 0.36, slopeLen, roofSeamMat, BEVEL_PRESET.steel));
    slope.position.set(0, midY, sd * (halfSpan * 0.5));
    slope.rotation.x = sd * roofAng;
    staticG.add(slope);

    const liner = nm('interiorCeilingLiner', rbox(inW, 0.06, (halfZ - wallT) / Math.cos(roofAng), mats.interiorWall, { bevel: 0.004, seg: 1 }));
    liner.position.set(0, wallH + ridgeRise * 0.5 + 0.02, sd * ((halfZ - wallT) * 0.5));
    liner.rotation.x = sd * roofAng;
    staticG.add(liner);

    staticG.add(at(nm('roofGutter', rbox(lenX + overhangX * 2, 0.38, 0.36, mats.trim, BEVEL_PRESET.steel)),
      0, wallH - overhangZ * Math.tan(roofAng) + 0.12, sd * (halfZ + overhangZ - 0.14)));
    for (const sx of [-1, 1]) {
      const barge = nm('roofFasciaTrim', rbox(0.32, 0.46, slopeLen, mats.trim, BEVEL_PRESET.steel));
      barge.position.set(sx * (halfX + overhangX - 0.12), midY, sd * (halfSpan * 0.5));
      barge.rotation.x = sd * roofAng;
      staticG.add(barge);
    }

    // Panel skylight berbingkai di kedua lereng atap
    const skyZ = widZ * 0.27;
    const skyW = 6.2;
    const skyD = 4.0;
    const nVec = new THREE.Vector3(0, Math.cos(roofAng), sd * Math.sin(roofAng));
    const zVec = new THREE.Vector3(0, -sd * Math.sin(roofAng), Math.cos(roofAng));
    const nSky = Math.max(2, Math.floor((lenX * 0.76) / 16) + 1);
    for (let i = 0; i < nSky; i++) {
      const sxPos = THREE.MathUtils.lerp(-lenX * 0.36, lenX * 0.36, i / (nSky - 1));
      const basePt = new THREE.Vector3(sxPos, roofYAtZ(skyZ) + 0.05, sd * skyZ);
      const pan = basePt.clone().addScaledVector(nVec, 0.08);
      const panMesh = nm('roofSkylightPanel', rbox(skyW - 0.34, 0.05, skyD - 0.34, skylightMat, { bevel: 0.004, seg: 1 }));
      panMesh.position.copy(pan);
      panMesh.rotation.x = sd * roofAng;
      panMesh.updateMatrix();
      const sg = panMesh.geometry.clone();
      sg.applyMatrix4(panMesh.matrix);
      skylightGeos.push(sg);
      panMesh.geometry.dispose();

      const frm = basePt.clone().addScaledVector(nVec, 0.10);
      for (const sSide of [-1, 1]) {
        const sideBar = nm('skylightCurb', rbox(0.24, 0.16, skyD, mats.trim, { bevel: 0.008, seg: 1 }));
        sideBar.position.set(frm.x + sSide * (skyW * 0.5 - 0.12), frm.y, frm.z);
        sideBar.rotation.x = sd * roofAng;
        staticG.add(sideBar);

        // Bar ujung dipotong pas di antara 2 bar samping agar 0 kedip di 4 sudut bingkai skylight!
        const edgePt = frm.clone().addScaledVector(zVec, sSide * (skyD * 0.5 - 0.12));
        const endBar = nm('skylightCurb', rbox(skyW - 0.48, 0.16, 0.24, mats.trim, { bevel: 0.008, seg: 1 }));
        endBar.position.copy(edgePt);
        endBar.rotation.x = sd * roofAng;
        staticG.add(endBar);
      }
    }
  }

  // --- 5. Pipa air hujan (DI LUAR zona papan nama & bebas pintu!) ---
  const downspoutXs = [-lenX * 0.48, lenX * 0.48];
  for (let i = 0; i < doorXs.length - 1; i++) {
    const mid = (doorXs[i] + doorXs[i + 1]) * 0.5;
    if (Math.abs(mid) >= signW * 0.5 + 1.2) downspoutXs.push(mid);
  }
  for (const sd of [-1, 1]) {
    for (const x of downspoutXs) {
      const pipeZ = sd * (halfZ + 0.14);
      staticG.add(pipeBetween(
        new THREE.Vector3(x, wallH - 0.12, sd * (halfZ + overhangZ - 0.16)),
        new THREE.Vector3(x, wallH - 0.45, pipeZ),
        0.10, mats.trim, 'rainDownpipe', 12,
      ));
      staticG.add(at(nm('rainDownpipe', cyl(0.10, 0.10, wallH - 0.55, mats.trim, 12)),
        x, 0.10 + (wallH - 0.55) * 0.5, pipeZ));
      for (const py of [3.0, 7.5, wallH - 2.2]) {
        staticG.add(at(nm('downpipeClamp', rbox(0.26, 0.09, 0.24, M.darkSteel, { bevel: 0.004, seg: 1 })),
          x, py, sd * (halfZ + 0.07)));
      }
    }
  }

  // --- 6. Bubungan ventilator (ridge monitor) + turbin angin berputar + penangkal petir ---
  staticG.add(at(nm('ridgeCap', rbox(lenX + overhangX * 2, 0.44, 1.4, mats.roof, BEVEL_PRESET.steel)), 0, ridgeY, 0));
  const monW = 5.0;
  const monLen = lenX * 0.84;
  const monBaseY = ridgeY - 0.55;
  const monTopY = ridgeY + 1.15;
  const monRise = 0.52;
  const monAng = Math.atan2(monRise, monW * 0.5);
  const monSlopeLen = (monW * 0.5 + 0.45) / Math.cos(monAng);

  staticG.add(at(nm('ridgeMonitorBody', rbox(monLen, monTopY - monBaseY, monW, mats.roof, BEVEL_PRESET.steel)),
    0, (monBaseY + monTopY) * 0.5, 0));
  for (const sx of [-1, 1]) {
    const mg = nm('ridgeMonitorGable', makeGableEndTriangle(monW - 0.12, monRise, 0.24, mats.roof));
    mg.position.set(sx * (monLen * 0.5 - 0.12), monTopY - 0.06, 0);
    staticG.add(mg);
  }
  for (const sd of [-1, 1]) {
    staticG.add(at(nm('ridgeMonitorLouver', rbox(monLen - 1.2, 0.46, 0.16, louverMat, { bevel: 0.008, seg: 1 })),
      0, ridgeY + 0.62, sd * (monW * 0.5 + 0.02)));
    const mSlope = nm('ridgeMonitorRoof', rbox(monLen + 0.8, 0.24, monSlopeLen, mats.roof, BEVEL_PRESET.steel));
    mSlope.position.set(0, monTopY + monRise * 0.5 - 0.04, sd * (monW * 0.25 + 0.15));
    mSlope.rotation.x = sd * monAng;
    staticG.add(mSlope);
  }
  staticG.add(at(nm('ridgeMonitorSaddle', rbox(monLen + 0.8, 0.22, 1.65, mats.roof, BEVEL_PRESET.steel)),
    0, monTopY + monRise - 0.02, 0));

  for (const sx of [-1, 1]) {
    const lx = sx * (lenX * 0.46);
    staticG.add(at(nm('lightningRodBase', rbox(0.34, 0.14, 0.34, mats.trim, { bevel: 0.006, seg: 1 })), lx, ridgeY + 0.24, 0));
    staticG.add(at(nm('lightningRodMast', cyl(0.035, 0.055, 2.35, M.steel, 12)), lx, ridgeY + 1.455, 0));
    staticG.add(at(nm('lightningRodTip', cyl(0.01, 0.06, 0.24, M.safetyYel, 12)), lx, ridgeY + 2.68, 0));
  }

  const turbinePivots = [];
  const nTurbines = Math.max(3, Math.floor((monLen - 6) / 14) + 1);
  const turbBaseY = monTopY + monRise + 0.16;
  for (let i = 0; i < nTurbines; i++) {
    const tx = THREE.MathUtils.lerp(-lenX * 0.38, lenX * 0.38, i / (nTurbines - 1));
    staticG.add(at(nm('turbineCurb', rbox(1.42, 0.28, 1.42, mats.trim, BEVEL_PRESET.steel)), tx, turbBaseY, 0));
    staticG.add(at(nm('turbineNeck', cyl(0.45, 0.45, 0.42, M.steel, 24)), tx, turbBaseY + 0.32, 0));

    const tPiv = new THREE.Group();
    tPiv.name = 'roofTurbineHead';
    tPiv.position.set(tx, turbBaseY + 0.50, 0);
    const tParts = new THREE.Group();
    tParts.add(at(nm('turbineDrum', cyl(0.68, 0.62, 0.62, M.steel, 36)), 0, 0.31, 0));
    tParts.add(at(nm('turbineCap', cyl(0.22, 0.66, 0.32, M.steel, 36)), 0, 0.78, 0));
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2;
      const fin = nm('turbineFin', rbox(0.07, 0.56, 0.16, M.darkSteel, { bevel: 0.005, seg: 1 }));
      fin.position.set(Math.cos(a) * 0.64, 0.31, Math.sin(a) * 0.64);
      fin.rotation.set(0, -a, 0.16);
      tParts.add(fin);
    }
    mergeStaticByMaterial(tParts, 'roofTurbineHead', { recursive: true });
    tPiv.add(tParts);
    root.add(tPiv);
    turbinePivots.push({ obj: tPiv, axis: 'y', sign: 1 });
  }

  // --- 7. Deretan Pintu Kargo Sektional Multi-Panel di 2 Sisi (±Z) + Kanopi + Lampu + Bollard ---
  const doors = [];
  doorXs.forEach((dx, idx) => {
    for (const sd of [-1, 1]) {
      const wz = sd * halfZ;
      // Kisi ventilasi dinding atas hanya dipasang di luar area papan nama
      if (Math.abs(dx) >= signW * 0.5 + 2.8) {
        staticG.add(at(nm('upperWallLouver', rbox(5.4, 1.05, 0.14, louverMat, { bevel: 0.008, seg: 1 })),
          dx, wallH - 2.0, wz + sd * 0.04));
      }

      // Kusen keliling + kotak gulung drum atas
      staticG.add(at(nm('shedDoorFrame', rbox(doorW + 0.76, 0.30, wallT + 0.10, mats.trim, BEVEL_PRESET.steel)),
        dx, doorTopY + 0.13, sd * (halfZ - wallT * 0.5)));
      for (const sx of [-1, 1]) {
        staticG.add(at(nm('shedDoorFrame', rbox(0.32, doorH + 0.18, wallT + 0.10, mats.trim, BEVEL_PRESET.steel)),
          dx + sx * (doorW * 0.5 + 0.22), plinthH + doorH * 0.5, sd * (halfZ - wallT * 0.5)));
      }
      staticG.add(at(nm('dockShutterDrumBox', rbox(doorW + 0.76, 0.68, 0.62, mats.trim, BEVEL_PRESET.steel)),
        dx, doorTopY + 0.52, wz + sd * 0.26));

      // Kanopi hujan miring + 2 batang tarik baja ke dinding
      const canY = doorTopY + 0.94;
      const can = nm('shedDoorCanopy', rbox(doorW + 1.35, 0.20, 2.0, mats.roof, BEVEL_PRESET.steel));
      can.position.set(dx, canY, wz + sd * 1.02);
      can.rotation.x = sd * 0.12;
      staticG.add(can);
      for (const sx of [-2.8, 2.8]) {
        staticG.add(pipeBetween(
          new THREE.Vector3(dx + sx, canY - 0.06, wz + sd * 1.82),
          new THREE.Vector3(dx + sx, canY + 1.05, wz + sd * 0.04),
          0.035, M.darkSteel, 'canopyTieRod', 8,
        ));
      }

      staticG.add(at(nm('dockSignalHousing', rbox(0.62, 0.26, 0.30, mats.trim, { bevel: 0.01, seg: 1 })),
        dx, canY + 0.44, wz + sd * 0.15));
      staticG.add(at(nm('shedDoorLamp', rbox(0.46, 0.12, 0.18, wallPackMat, { bevel: 0.005, seg: 1 })),
        dx, canY + 0.32, wz + sd * 0.22));

      for (const sx of [-3.65, 3.65]) {
        staticG.add(at(nm('safetyBollardBase', cyl(0.22, 0.22, 0.08, M.darkSteel, 14)),
          dx + sx, 0.04, wz + sd * 0.80));
        staticG.add(at(nm('safetyBollard', cyl(0.14, 0.14, 0.96, M.safetyYel, 16)),
          dx + sx, 0.08 + 0.48, wz + sd * 0.80));
      }

      // Pintu roller shutter baja galvanis gelap 3D berusuk rapat + T-bar kuning bawah (khas Gudang Transit)
      doors.push(createSectionalDoor(root, {
        x: dx, baseY: plinthH, z: sd * (halfZ - 0.14), width: doorW, height: doorH,
        nPanels: 4, doorStyle: 'transitShed', faceSign: sd,
      }));

      // Papan nomor bay D1..Dn (di bawah area papan nama utama)
      const num = sd > 0 ? idx + 1 : idx + 1 + doorXs.length;
      const numY = doorTopY + 2.05;
      staticG.add(at(nm('dockNumberPlate', rbox(1.56, 0.92, 0.06, mats.trim, { bevel: 0.006, seg: 1 })),
        dx, numY, wz + sd * 0.03));
      const signDecal = nm('dockNumberDecal', decal(1.50, 0.86, getDoorSignTex(num), { transparent: false }));
      signDecal.position.set(dx, numY, wz + sd * 0.068);
      if (sd < 0) signDecal.rotation.y = Math.PI;
      root.add(signDecal);
    }
  });

  // --- 8. Papan nama gudang utama (bersih bebas pipa & bebas louver di kedua sisi ±Z) + panel listrik ---
  for (const sd of [-1, 1]) {
    staticG.add(at(nm('warehouseSignFrame', rbox(signW + 0.18, signH + 0.18, 0.12, mats.trim, BEVEL_PRESET.steel)),
      0, signY, sd * (halfZ + 0.06)));
    const sDecal = nm('warehouseSignDecal', decal(signW, signH, getShedSignTex(signTitle, signSub, accentHex), { transparent: false }));
    sDecal.position.set(0, signY, sd * (halfZ + 0.13));
    if (sd < 0) sDecal.rotation.y = Math.PI;
    root.add(sDecal);
  }

  staticG.add(at(nm('mainElectricalCabinet', rbox(0.45, 1.70, 1.20, mats.trim, BEVEL_PRESET.steel)),
    -halfX - 0.20, 0.90, 0));
  staticG.add(at(nm('electricalPad', rbox(0.62, 0.16, 1.40, M.concrete, BEVEL_PRESET.concrete)),
    -halfX - 0.25, 0.08, 0));

  mergeStaticByMaterial(staticG, 'transitShed', { recursive: true });
  root.add(staticG);
  if (skylightGeos.length) {
    const mergedSky = mergeGeometries(skylightGeos, false);
    for (const g of skylightGeos) g.dispose();
    const skyMesh = nm('roofSkylightPanel', new THREE.Mesh(mergedSky, skylightMat));
    skyMesh.receiveShadow = true;
    root.add(skyMesh);
  }

  const applyDoorOpen = (k) => { for (const d of doors) d.setOpen(k); };
  const applyDockSignal = (k) => {
    wallPackMat.emissiveIntensity = 0.55 + k * 1.6;
    highBayMat.emissiveIntensity = 0.75 + k * 1.5;
  };
  const applyTurbineSpin = (deg) => {
    const rad = (deg * Math.PI) / 180;
    for (let i = 0; i < turbinePivots.length; i++) {
      turbinePivots[i].obj.rotation.y = rad * (1 + (i % 3) * 0.12);
    }
  };

  return { applyDoorOpen, applyDockSignal, applyTurbineSpin, turbinePivots, personDoors, ridgeY };
}
