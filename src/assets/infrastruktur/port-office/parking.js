// Area parkir opsional Gedung Kantor Staf Pelabuhan (OB):
// mendukung 4 mode ('Tanpa Parkir' | 'Depan (+Z)' | 'Samping (+X)' | 'Depan & Samping')
// + kanopi parkir baja miring opsional (parkingCanopy).
// Seluruh elemen duduk rapat di y = 0 / aspal / trotoar (0 celah melayang, 0 z-fighting).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  rbox, cyl, ibeam, gussetPlate, pipeBetween, at, nm,
  BEVEL_PRESET, canvasTexture, decal, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';

function mergeSingleMatMeshes(meshes, mat, name) {
  if (!meshes.length) return null;
  const geos = [];
  for (const m of meshes) {
    m.updateMatrix();
    let g = m.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(m.matrix);
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    }
    geos.push(g);
    m.geometry.dispose();
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return nm(name, new THREE.Mesh(merged, mat));
}

const B_CONC = BEVEL_PRESET.concrete;
const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;
const B_RUBBER = BEVEL_PRESET.rubber;

const ASPHALT_H = 0.08;
const WALK_H = 0.14;
const KERB_H = 0.20;
const SLOT_W = 2.50; // 📐 standar lebar petak parkir mobil 2,50 m
const SLOT_L = 5.00; // 📐 standar panjang petak parkir mobil 5,00 m

function makeParkingSign(mats, tag) {
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f5fa8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 150px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', w / 2, h * 0.48);
    ctx.font = 'bold 26px Inter, Arial, sans-serif';
    ctx.fillText('STAF', w / 2, h * 0.84);
  });
  const grp = new THREE.Group();
  grp.name = tag;
  // Tiang berhenti tepat di sisi bawah pelat rambu + flens dudukan agar tidak menembus teks P / STAF
  const post = cyl(0.036, 0.04, 2.11, mats.steel);
  grp.add(nm(`${tag}Post`, at(post, 0, 1.055, 0)));
  grp.add(nm(`${tag}Collar`, at(rbox(0.14, 0.04, 0.10, mats.darkSteel, B_PLATE), 0, 2.11, 0)));
  grp.add(nm(`${tag}Plate`, at(rbox(0.62, 0.62, 0.04, mats.darkSteel, B_PLATE), 0, 2.42, 0)));
  const faceF = decal(0.56, 0.56, tex, { transparent: false });
  faceF.position.set(0, 2.42, 0.026);
  const faceB = decal(0.56, 0.56, tex, { transparent: false });
  faceB.position.set(0, 2.42, -0.026);
  faceB.rotation.y = Math.PI;
  grp.add(nm(`${tag}FaceF`, faceF), nm(`${tag}FaceB`, faceB));
  return grp;
}

// Tiang lampu parkir berdiri di atas kerb/aspal + kepala LED (ikut sakelar `lighting`).
function addParkingLamp(staticGrp, lightMeshes, mats, x, yBase, z, aimDirX, aimDirZ, tag) {
  const poleH = 5.20;
  staticGrp.add(nm(`${tag}Base`, at(rbox(0.32, 0.06, 0.32, mats.darkSteel, B_PLATE), x, yBase + 0.03, z)));
  staticGrp.add(pipeBetween(
    new THREE.Vector3(x, yBase + 0.04, z),
    new THREE.Vector3(x, yBase + poleH, z),
    0.055, mats.darkSteel, `${tag}Pole`,
  ));
  const armLen = 0.85;
  const hx = x + aimDirX * armLen;
  const hz = z + aimDirZ * armLen;
  staticGrp.add(pipeBetween(
    new THREE.Vector3(x, yBase + poleH - 0.06, z),
    new THREE.Vector3(hx, yBase + poleH + 0.14, hz),
    0.035, mats.darkSteel, `${tag}Arm`,
  ));
  staticGrp.add(nm(`${tag}Head`, at(rbox(0.46, 0.10, 0.28, mats.darkSteel, B_PLATE), hx, yBase + poleH + 0.14, hz)));
  const lens = rbox(0.38, 0.04, 0.22, mats.parkingLightEmissive, { bevel: 0 });
  at(lens, hx, yBase + poleH + 0.08, hz);
  nm(`${tag}Lens`, lens);
  lightMeshes.push(lens);
}

// Bangun kanopi parkir baja miring 6° di atas satu deret petak mobil.
function addParkingCanopyRow(parent, mats, {
  axis = 'x', uStart, uEnd, vBack, vDir, tag,
}) {
  const span = uEnd - uStart;
  if (span < 3.5) return;
  const depthC = SLOT_L + 0.30;
  const slope = (6 * Math.PI) / 180;
  const hLow = 2.65;
  const colCount = Math.max(2, Math.round(span / 5.0) + 1);
  const colOffBack = vBack + vDir * 0.45;
  const vCenter = vBack + vDir * (depthC * 0.5);
  const yCenter = ASPHALT_H + hLow + (depthC * 0.5) * Math.tan(slope);

  // Kolom I-beam + pelat kaki + gusset berdiri rapat di atas aspal (100% di bawah pelat atap, 0 tembus!)
  const colOffDist = 0.45;
  const colH = hLow + colOffDist * Math.tan(slope) - 0.02;
  for (let i = 0; i < colCount; i++) {
    const u = uStart + 0.45 + ((span - 0.90) * i) / Math.max(1, colCount - 1);
    const cx = axis === 'x' ? u : colOffBack;
    const cz = axis === 'x' ? colOffBack : u;
    parent.add(nm(`${tag}ColBase_${i}`, at(rbox(0.34, 0.05, 0.34, mats.darkSteel, B_PLATE), cx, ASPHALT_H + 0.025, cz)));
    parent.add(nm(`${tag}Col_${i}`, at(ibeam(0.18, 0.18, colH, mats.darkSteel, { axis: 'y' }), cx, ASPHALT_H + colH / 2, cz)));
    // Pelat siku penguat menghadap ke depan (+vDir) di bawah konsol (Euler XYZ: Rx(pi) membalik Z, jadi tanda Ry dibalik untuk sumbu X)
    const g = gussetPlate(0.95, 0.55, 0.03, mats.darkSteel);
    g.rotation.x = Math.PI;
    if (axis === 'x') {
      g.rotation.y = vDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      parent.add(nm(`${tag}Gusset_${i}`, at(g, cx, ASPHALT_H + colH - 0.02, cz)));
    } else {
      g.rotation.y = vDir > 0 ? 0 : Math.PI;
      parent.add(nm(`${tag}Gusset_${i}`, at(g, cx, ASPHALT_H + colH - 0.02, cz)));
    }
    const pA = new THREE.Vector3(cx, ASPHALT_H + colH, cz);
    const pB = new THREE.Vector3(
      axis === 'x' ? u : vBack + vDir * (depthC - 0.30),
      ASPHALT_H + hLow + (depthC - 0.30) * Math.tan(slope) - 0.02,
      axis === 'x' ? vBack + vDir * (depthC - 0.30) : u,
    );
    parent.add(pipeBetween(pA, pB, 0.052, mats.darkSteel, `${tag}Cantilever_${i}`));
  }

  // Pelat atap miring + lis korporat digabung tegak lewat mergeStaticUpright
  const holder = new THREE.Group();
  const lenSlope = depthC / Math.cos(slope);
  if (axis === 'x') {
    holder.position.set((uStart + uEnd) * 0.5, yCenter + 0.08, vCenter);
    holder.rotation.x = -vDir * slope;
    holder.add(nm(`${tag}Sheet`, rbox(span, 0.08, lenSlope, mats.steel, B_STEEL)));
    holder.add(nm(`${tag}FasciaF`, at(rbox(span + 0.04, 0.18, 0.07, mats.accent, B_PLATE), 0, -0.02, vDir * (lenSlope / 2))));
    holder.add(nm(`${tag}FasciaB`, at(rbox(span + 0.04, 0.18, 0.07, mats.accent, B_PLATE), 0, -0.02, -vDir * (lenSlope / 2))));
  } else {
    holder.position.set(vCenter, yCenter + 0.08, (uStart + uEnd) * 0.5);
    holder.rotation.z = vDir * slope;
    holder.add(nm(`${tag}Sheet`, rbox(lenSlope, 0.08, span, mats.steel, B_STEEL)));
    holder.add(nm(`${tag}FasciaF`, at(rbox(0.07, 0.18, span + 0.04, mats.accent, B_PLATE), vDir * (lenSlope / 2), -0.02, 0)));
    holder.add(nm(`${tag}FasciaB`, at(rbox(0.07, 0.18, span + 0.04, mats.accent, B_PLATE), -vDir * (lenSlope / 2), -0.02, 0)));
  }
  mergeStaticUpright(holder, parent, `${tag}Deck`);
}

export function buildParkingArea(cfg, mats) {
  const {
    parkingMode, parkingCanopy, width, depth,
    frontFootprintZ, rightFootprintX, doorW,
  } = cfg;

  const parkingGrp = new THREE.Group();
  parkingGrp.name = 'parkingArea';
  const parkingLights = [];
  const signs = [];
  let carSlots = 0;
  let motoSlots = 0;

  const hasFront = parkingMode === 'Depan (+Z)' || parkingMode === 'Depan & Samping';
  const hasSide = parkingMode === 'Samping (+X)' || parkingMode === 'Depan & Samping';

  if (!hasFront && !hasSide) {
    return {
      parkingGrp,
      parkingLights,
      carSlots: 0,
      motoSlots: 0,
      parkingAccessPos: [0, 0, frontFootprintZ + 1.2],
    };
  }

  const walkFrontD = 2.20;
  const walkSideW = 1.60;
  const frontLotD = 11.20; // 5,0 m petak mobil + 6,2 m jalur manuver
  const sideLotW = 10.80;  // 5,0 m petak mobil + 5,8 m jalur manuver

  const zWalkStart = frontFootprintZ;
  const zWalkEnd = zWalkStart + walkFrontD;
  const zLotEnd = zWalkEnd + frontLotD;

  const xWalkStart = rightFootprintX;
  const xWalkEnd = xWalkStart + walkSideW;
  const xLotEnd = xWalkEnd + sideLotW;

  const halfW = width / 2;
  const halfD = depth / 2;
  const xLeftLot = -rightFootprintX;

  // --- 1. Zona Parkir Depan (+Z) ---
  if (hasFront) {
    const lotXEnd = hasSide ? xLotEnd : rightFootprintX;
    const frontSpanW = lotXEnd - xLeftLot;
    const frontXMid = (xLeftLot + lotXEnd) * 0.5;

    // Trotoar penghubung duduk di y = 0..WALK_H, menempel langsung ke plinth depan
    parkingGrp.add(nm(
      'frontSidewalk',
      at(rbox(rightFootprintX - xLeftLot, WALK_H, walkFrontD, mats.concrete, B_CONC), 0, WALK_H / 2, zWalkStart + walkFrontD / 2),
    ));
    const gateW = Math.min(6.4, frontSpanW * 0.42);
    const kerbSegW = (frontSpanW - gateW) * 0.5;
    const hasOuterKerb = kerbSegW > 0.6;
    const kerbInset = 0.18; // aspal berhenti 18 cm di dalam tepi luar kerb (0 koplanar R-SURF-02)
    const frontAsphW = Math.max(0.5, frontSpanW - kerbInset * 2);
    const frontAsphD = hasOuterKerb ? (frontLotD - kerbInset) : frontLotD;

    // Pelat aspal parkir depan (y = 0..ASPHALT_H, tersembunyi bersih di balik kerb tanpa koplanar tepi)
    parkingGrp.add(nm(
      'frontParkingAsphalt',
      at(rbox(frontAsphW, ASPHALT_H, frontAsphD, mats.asphalt, { bevel: 0.01, seg: 1 }), frontXMid, ASPHALT_H / 2, zWalkEnd + frontAsphD / 2),
    ));
    if (hasOuterKerb) {
      parkingGrp.add(nm(
        'frontGateAsphalt',
        at(rbox(gateW, ASPHALT_H, kerbInset, mats.asphalt, { bevel: 0.01, seg: 1 }), frontXMid, ASPHALT_H / 2, zLotEnd - kerbInset / 2),
      ));
    }

    // Kerb pembatas kiri, kanan, & ujung depan (dipotong pas di sudut agar 0 tumpang tindih 0,22×0,22 m!)
    parkingGrp.add(nm('frontKerbL', at(rbox(0.22, KERB_H, frontLotD, mats.concreteDk, B_CONC), xLeftLot + 0.11, KERB_H / 2, zWalkEnd + frontLotD / 2)));
    if (!hasSide) {
      parkingGrp.add(nm('frontKerbR', at(rbox(0.22, KERB_H, frontLotD, mats.concreteDk, B_CONC), lotXEnd - 0.11, KERB_H / 2, zWalkEnd + frontLotD / 2)));
    }
    if (hasOuterKerb) {
      const outerLen = kerbSegW - 0.22;
      parkingGrp.add(nm('frontOuterKerbL', at(rbox(outerLen, KERB_H, 0.22, mats.concreteDk, B_CONC), xLeftLot + 0.22 + outerLen / 2, KERB_H / 2, zLotEnd - 0.11)));
      parkingGrp.add(nm('frontOuterKerbR', at(rbox(outerLen, KERB_H, 0.22, mats.concreteDk, B_CONC), lotXEnd - 0.22 - outerLen / 2, KERB_H / 2, zLotEnd - 0.11)));
    }

    // Petak mobil depan (sisi kiri & sisi kanan dari jalur pejalan kaki tengah depan pintu!)
    const walkGapHalf = Math.max(1.8, doorW * 0.5 + 0.85);
    const zSlotFront = zWalkEnd + 0.15;
    const zSlotCenter = zSlotFront + SLOT_L * 0.5;
    const zStopper = zSlotFront + 0.68;

    const drawFrontCarRow = (xFrom, xTo, sideTag) => {
      const avail = xTo - xFrom;
      const count = Math.floor(avail / SLOT_W);
      if (count <= 0) return;
      const usedW = count * SLOT_W;
      const startX = sideTag === 'L' ? xTo - usedW : xFrom;

      for (let i = 0; i <= count; i++) {
        const lx = startX + i * SLOT_W;
        parkingGrp.add(nm(
          `parkingMarkFront_${sideTag}_${i}`,
          at(rbox(0.11, 0.014, SLOT_L, mats.markWhite, { bevel: 0 }), lx, ASPHALT_H + 0.005, zSlotCenter),
        ));
        if (i < count) {
          const cx = lx + SLOT_W * 0.5;
          carSlots++;
          // Stopper ban karet + strip kuning keselamatan duduk di aspal
          parkingGrp.add(nm(`wheelStopFront_${sideTag}_${i}`, at(rbox(1.65, 0.12, 0.18, mats.rubber, B_RUBBER), cx, ASPHALT_H + 0.06, zStopper)));
          parkingGrp.add(nm(`wheelStopStripeF_${sideTag}_${i}`, at(rbox(0.45, 0.02, 0.19, mats.safetyYel, { bevel: 0 }), cx, ASPHALT_H + 0.12, zStopper)));
        }
      }
      if (parkingCanopy) {
        addParkingCanopyRow(parkingGrp, mats, {
          axis: 'x',
          uStart: startX,
          uEnd: startX + usedW,
          vBack: zWalkEnd + 0.05,
          vDir: 1,
          tag: `frontCanopy${sideTag}`,
        });
      }
    };

    // Sisakan ujung paling kiri (jika cukup lebar) untuk zona parkir motor staf
    const motoZoneW = width >= 16 ? 3.2 : 0;
    const leftCarStart = xLeftLot + 0.60 + motoZoneW;
    drawFrontCarRow(leftCarStart, -walkGapHalf, 'L');
    drawFrontCarRow(walkGapHalf, rightFootprintX - 0.50, 'R');

    // Zona parkir motor staf (petak 0,9 × 2,0 m, marka kuning) di sisi kiri depan
    if (motoZoneW > 0) {
      const mCount = Math.floor((motoZoneW - 0.4) / 0.90);
      const mStartX = xLeftLot + 0.55;
      for (let m = 0; m <= mCount; m++) {
        const mx = mStartX + m * 0.90;
        parkingGrp.add(nm(
          `parkingMarkMoto_${m}`,
          at(rbox(0.08, 0.014, 2.10, mats.safetyYel, { bevel: 0 }), mx, ASPHALT_H + 0.005, zWalkEnd + 1.25),
        ));
      }
      motoSlots += mCount;
    }

    // Zebra cross penyeberangan pejalan kaki tepat di depan jalur pintu utama (x = 0)
    for (let zc = -2; zc <= 2; zc++) {
      parkingGrp.add(nm(
        `parkingCrosswalk_${zc + 2}`,
        at(rbox(0.36, 0.014, 2.20, mats.markWhite, { bevel: 0 }), zc * 0.66, ASPHALT_H + 0.005, zWalkEnd + 1.35),
      ));
    }

    // Bollard pelindung trotoar di tepi jalur pejalan kaki (kiri & kanan pintu)
    const bollardXs = [-walkGapHalf - 0.35, -walkGapHalf + 0.35, walkGapHalf - 0.35, walkGapHalf + 0.35];
    bollardXs.forEach((bx, bi) => {
      const bz = zWalkEnd - 0.25;
      parkingGrp.add(nm(`parkingBollard_${bi}`, at(cyl(0.075, 0.075, 0.88, mats.safetyYel), bx, WALK_H + 0.44, bz)));
      parkingGrp.add(nm(`parkingBollardBand_${bi}`, at(cyl(0.079, 0.079, 0.14, mats.darkSteel), bx, WALK_H + 0.72, bz)));
    });

    // Rambu P & tiang lampu parkir depan
    const signF = makeParkingSign(mats, 'parkingSignFront');
    at(signF, -walkGapHalf - 0.65, WALK_H, zWalkEnd - 0.35);
    signs.push(signF);

    const lampXs = width >= 26 ? [xLeftLot + 2.4, 0, lotXEnd - 2.4] : [xLeftLot + 2.2, lotXEnd - 2.2];
    lampXs.forEach((lx, li) => {
      addParkingLamp(parkingGrp, parkingLights, mats, lx, ASPHALT_H, zLotEnd - 0.55, 0, -1, `parkingLampF_${li}`);
    });
  }

  // --- 2. Zona Parkir Samping (+X) ---
  if (hasSide) {
    const zSideStart = -(halfD + 0.20);
    const zSideEnd = hasFront ? zWalkEnd : frontFootprintZ;
    const sideSpanZ = zSideEnd - zSideStart;
    const sideZMid = (zSideStart + zSideEnd) * 0.5;

    // Trotoar samping menempel langsung ke plinth sisi +X
    parkingGrp.add(nm(
      'sideSidewalk',
      at(rbox(walkSideW, WALK_H, sideSpanZ, mats.concrete, B_CONC), xWalkStart + walkSideW / 2, WALK_H / 2, sideZMid),
    ));
    // Pelat aspal samping (y = 0..ASPHALT_H, inset 18 cm dari tepi luar kerb belakang & kanan — 0 koplanar R-SURF-02)
    const sideKerbInset = 0.18;
    const sideAsphW = sideLotW - sideKerbInset;
    const sideAsphD = sideSpanZ - sideKerbInset;
    parkingGrp.add(nm(
      'sideParkingAsphalt',
      at(rbox(sideAsphW, ASPHALT_H, sideAsphD, mats.asphalt, { bevel: 0.01, seg: 1 }), xWalkEnd + sideAsphW / 2, ASPHALT_H / 2, zSideStart + sideKerbInset + sideAsphD / 2),
    ));

    // Kerb belakang (-Z, dipotong pas sebelum kerb luar) & sisi luar kanan (+X)
    const backKerbW = sideLotW - 0.22;
    parkingGrp.add(nm('sideKerbBack', at(rbox(backKerbW, KERB_H, 0.22, mats.concreteDk, B_CONC), xWalkEnd + backKerbW / 2, KERB_H / 2, zSideStart + 0.11)));
    const kerbRightZ0 = zSideStart;
    const kerbRightZ1 = hasFront ? zLotEnd : zSideEnd;
    const kerbRightLen = kerbRightZ1 - kerbRightZ0;
    parkingGrp.add(nm('sideKerbOuter', at(rbox(0.22, KERB_H, kerbRightLen, mats.concreteDk, B_CONC), xLotEnd - 0.11, KERB_H / 2, (kerbRightZ0 + kerbRightZ1) * 0.5)));

    // Petak mobil samping berjajar sepanjang sumbu Z (menghadap gedung di +X)
    const slotCountS = Math.floor((sideSpanZ - 1.20) / SLOT_W);
    if (slotCountS > 0) {
      const usedZ = slotCountS * SLOT_W;
      const zS0 = zSideStart + 0.65;
      const xSlotCenter = xWalkEnd + 0.15 + SLOT_L * 0.5;
      const xStopper = xWalkEnd + 0.15 + 0.68;

      for (let i = 0; i <= slotCountS; i++) {
        const lz = zS0 + i * SLOT_W;
        parkingGrp.add(nm(
          `parkingMarkSide_${i}`,
          at(rbox(SLOT_L, 0.014, 0.11, mats.markWhite, { bevel: 0 }), xSlotCenter, ASPHALT_H + 0.005, lz),
        ));
        if (i < slotCountS) {
          const cz = lz + SLOT_W * 0.5;
          carSlots++;
          parkingGrp.add(nm(`wheelStopSide_${i}`, at(rbox(0.18, 0.12, 1.65, mats.rubber, B_RUBBER), xStopper, ASPHALT_H + 0.06, cz)));
          parkingGrp.add(nm(`wheelStopStripeS_${i}`, at(rbox(0.19, 0.02, 0.45, mats.safetyYel, { bevel: 0 }), xStopper, ASPHALT_H + 0.12, cz)));
        }
      }
      if (parkingCanopy) {
        addParkingCanopyRow(parkingGrp, mats, {
          axis: 'z',
          uStart: zS0,
          uEnd: zS0 + usedZ,
          vBack: xWalkEnd + 0.05,
          vDir: 1,
          tag: 'sideCanopy',
        });
      }
    }

    // Rambu P samping & 2 tiang lampu parkir samping
    const signS = makeParkingSign(mats, 'parkingSignSide');
    signS.rotation.y = Math.PI / 2;
    at(signS, xWalkEnd - 0.35, WALK_H, zSideEnd - 0.85);
    signs.push(signS);

    const sideLampZs = [zSideStart + 1.8, zSideEnd - 1.8];
    sideLampZs.forEach((lz, li) => {
      addParkingLamp(parkingGrp, parkingLights, mats, xLotEnd - 0.55, ASPHALT_H, lz, -1, 0, `parkingLampS_${li}`);
    });
  }

  mergeStaticByMaterial(parkingGrp, 'parkingArea', { recursive: true });
  for (const s of signs) parkingGrp.add(s);
  const mergedParkLights = mergeSingleMatMeshes(parkingLights, mats.parkingLightEmissive, 'parkingLampLenses');
  if (mergedParkLights) parkingGrp.add(mergedParkLights);

  const parkingAccessPos = hasFront
    ? [0, 0, zLotEnd]
    : [xWalkEnd + sideLotW * 0.72, 0, frontFootprintZ];

  return { parkingGrp, parkingLights, carSlots, motoSlots, parkingAccessPos };
}
