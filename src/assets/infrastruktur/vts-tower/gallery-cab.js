// Balkon pengamatan keliling oktagonal + pagar 1,10 m + kamera EO/IR PTZ,
// ruang kontrol panoramik 360° miring keluar 14° + pintu balkon,
// serta meja konsol operator VTS interior + 4 layar radar + 2 kursi + lampu plafon.
import * as THREE from 'three';
import {
  rbox, cyl, pipeBetween, at, nm, pivot, facets,
  BEVEL_PRESET, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';

const B_CONC = BEVEL_PRESET.concrete;
const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;
const OCT_COS = Math.cos(Math.PI / 8);
const OCT_TAN = Math.tan(Math.PI / 8);
const TILT_RAD = (14 * Math.PI) / 180; // 📐 spek §3: kaca ruang kontrol miring keluar 14°

function octPrism(rTop, rBot, h, mat) {
  const m = cyl(rTop, rBot, h, mat, facets(8));
  m.geometry.rotateY(Math.PI / 8);
  return m;
}

// Buat panel kaca trapesium 3D miring keluar 14° antara tepi bawah (y0, apothem0) dan tepi atas (y1, apothem1)
// pada salah satu muka oktagon (sudut normal faceAng). Semua titik di-bake dalam koordinat tegak.
function cantedTrapezoidGlass(faceAng, y0, ap0, y1, ap1, halfSpan0, halfSpan1, thick, mat) {
  const nx = Math.sin(faceAng);
  const nz = Math.cos(faceAng);
  const tx = Math.cos(faceAng);
  const tz = -Math.sin(faceAng);

  // Hitung normal bidang miring untuk ketebalan kaca
  const dy = y1 - y0;
  const dr = ap1 - ap0;
  const slopeLen = Math.hypot(dy, dr);
  const onx = (dy / slopeLen) * nx;
  const ony = -(dr / slopeLen);
  const onz = (dy / slopeLen) * nz;
  const ht = thick * 0.5;

  const pt = (ap, y, s, off) => [
    ap * nx + s * tx + off * onx,
    y + off * ony,
    ap * nz + s * tz + off * onz,
  ];

  // 8 sudut prisma trapesium (4 luar + 4 dalam)
  const v = [
    pt(ap0, y0, -halfSpan0, ht),  // 0: bot-L out
    pt(ap0, y0, halfSpan0, ht),   // 1: bot-R out
    pt(ap1, y1, halfSpan1, ht),   // 2: top-R out
    pt(ap1, y1, -halfSpan1, ht),  // 3: top-L out
    pt(ap0, y0, -halfSpan0, -ht), // 4: bot-L in
    pt(ap0, y0, halfSpan0, -ht),  // 5: bot-R in
    pt(ap1, y1, halfSpan1, -ht),  // 6: top-R in
    pt(ap1, y1, -halfSpan1, -ht), // 7: top-L in
  ];

  const idx = [
    0, 1, 2, 0, 2, 3, // muka luar
    5, 4, 7, 5, 7, 6, // muka dalam
    4, 0, 3, 4, 3, 7, // tepi kiri
    1, 5, 6, 1, 6, 2, // tepi kanan
    3, 2, 6, 3, 6, 7, // tepi atas
    4, 5, 1, 4, 1, 0, // tepi bawah
  ];

  const pos = new Float32Array(idx.length * 3);
  for (let i = 0; i < idx.length; i++) {
    const p = v[idx[i]];
    pos[i * 3] = p[0];
    pos[i * 3 + 1] = p[1];
    pos[i * 3 + 2] = p[2];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

// 1. Balkon pengamatan keliling + pagar 1,10 m + kamera pengawas EO/IR PTZ (+Z).
export function buildObservationGallery(cfg, mats) {
  const { galleryBotY, galleryTopY, galleryApothem } = cfg;
  const slabH = galleryTopY - galleryBotY;
  const galR = galleryApothem / OCT_COS;

  const galleryGrp = new THREE.Group();
  galleryGrp.name = 'observationGallery';

  // Pelat dek oktagonal & lis tepi (turun 3 cm di bawah muka atas dek agar bebas z-fighting)
  galleryGrp.add(nm('galleryDeckSlab', at(octPrism(galR, galR, slabH, mats.concrete), 0, galleryBotY + slabH / 2, 0)));
  galleryGrp.add(nm('galleryEdgeRim', at(octPrism(galR + 0.05, galR + 0.05, 0.14, mats.darkSteel), 0, galleryTopY - 0.10, 0)));

  // Pagar pengaman pipa baja 1,10 m + toe-board 0,14 m di sekeliling 8 sisi
  const railH = 1.10; // 📐 spek §3 & §6
  const railR = (galleryApothem - 0.08) / OCT_COS;
  const railHolder = new THREE.Group();
  const corners = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i + 0.5) * (Math.PI / 4);
    corners.push(new THREE.Vector3(Math.sin(ang) * railR, galleryTopY, Math.cos(ang) * railR));
  }

  for (let i = 0; i < 8; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 8];
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);

    // Tiang sudut & tiang tengah tiap sisi oktagon
    for (const [tag, p] of [[`cornerPost_${i}`, a], [`midPost_${i}`, mid]]) {
      railHolder.add(nm(tag, at(cyl(0.026, 0.026, railH, mats.darkSteel), p.x, galleryTopY + railH / 2, p.z)));
    }
    // Pipa pegangan atas (1,10 m) & tengah (0,58 m)
    railHolder.add(pipeBetween(
      new THREE.Vector3(a.x, galleryTopY + railH, a.z),
      new THREE.Vector3(b.x, galleryTopY + railH, b.z),
      0.028, mats.darkSteel, `topRail_${i}`,
    ));
    railHolder.add(pipeBetween(
      new THREE.Vector3(a.x, galleryTopY + 0.58, a.z),
      new THREE.Vector3(b.x, galleryTopY + 0.58, b.z),
      0.020, mats.darkSteel, `midRail_${i}`,
    ));
    // Papan tepi (toe-board) tinggi 0,14 m
    const edgeLen = a.distanceTo(b);
    const edgeAng = Math.atan2(b.x - a.x, b.z - a.z);
    const toe = rbox(0.03, 0.14, edgeLen, mats.darkSteel, B_PLATE);
    toe.position.set(mid.x, galleryTopY + 0.08, mid.z);
    toe.rotation.y = edgeAng;
    railHolder.add(nm(`toeBoard_${i}`, toe));
  }
  mergeStaticUpright(railHolder, galleryGrp, 'galleryRailing');
  mergeStaticByMaterial(galleryGrp, 'observationGallery', { recursive: true });

  // --- Kamera pengawas EO/IR PTZ pada pagar sisi +Z (joint ptzCameraPan ±180°) ---
  const ptzMountGrp = new THREE.Group();
  ptzMountGrp.name = 'ptzCamera';
  const camZ = galleryApothem - 0.06;
  const camBaseY = galleryTopY + railH + 0.02;

  // Dudukan tiang pendek di pagar +Z
  ptzMountGrp.add(nm('ptzPedestal', at(cyl(0.055, 0.068, 0.24, mats.darkSteel), 0, camBaseY + 0.12, camZ)));
  ptzMountGrp.add(nm('ptzFlange', at(cyl(0.09, 0.09, 0.04, mats.steel), 0, camBaseY + 0.02, camZ)));

  // Pivot putar azimuth PTZ (sumbu Y, ±180°)
  const ptzPanPivot = pivot('ptzCameraPanPivot', 0, camBaseY + 0.24, camZ);
  const head = new THREE.Group();
  head.name = 'ptzCameraHead';
  head.add(nm('ptzBaseHub', at(cyl(0.075, 0.075, 0.08, mats.acWhite), 0, 0.04, 0)));
  // Lengan garpu kiri/kanan + modul optik & termal ganda
  head.add(nm('ptzArmL', at(rbox(0.045, 0.22, 0.09, mats.acWhite, B_PLATE), -0.14, 0.16, 0)));
  head.add(nm('ptzArmR', at(rbox(0.045, 0.22, 0.09, mats.acWhite, B_PLATE), 0.14, 0.16, 0)));
  head.add(nm('ptzSensorBody', at(rbox(0.24, 0.18, 0.28, mats.acWhite, B_PLATE), 0, 0.22, 0.03)));
  // Lensa optik + termal menghadap +Z
  const lensOpt = cyl(0.048, 0.048, 0.06, mats.darkSteel);
  lensOpt.rotation.x = Math.PI / 2;
  head.add(nm('ptzLensOptical', at(lensOpt, -0.055, 0.22, 0.18)));
  const lensTh = cyl(0.036, 0.036, 0.06, mats.darkSteel);
  lensTh.rotation.x = Math.PI / 2;
  head.add(nm('ptzLensThermal', at(lensTh, 0.062, 0.22, 0.18)));
  head.add(nm('ptzSunVisor', at(rbox(0.26, 0.025, 0.34, mats.darkSteel, B_PLATE), 0, 0.32, 0.06)));
  mergeStaticByMaterial(head, 'ptzCameraHead', { recursive: true });
  ptzPanPivot.add(head);
  ptzMountGrp.add(ptzPanPivot);

  return { galleryGrp, ptzMountGrp, ptzPanPivot };
}

// 2. Ruang kontrol 360° berkaca miring keluar 14° + pintu balkon (-Z).
export function buildControlCab(cfg, mats) {
  const { cabDia, galleryTopY, cabH } = cfg;
  const baseAp = cabDia / 2;
  const sillH = 0.96;
  const headH = 0.20;
  const winH = cabH - sillH - headH; // 3,14 m
  const lean = winH * Math.tan(TILT_RAD); // ~0,78 m miring keluar 14°
  const topAp = baseAp + lean;
  const ySill = galleryTopY + sillH;
  const yTop = galleryTopY + cabH - headH;
  const yCeil = galleryTopY + cabH;

  const cabGrp = new THREE.Group();
  cabGrp.name = 'controlCab';

  // Lantai interior ruang kontrol & inti lift/tangga sentral di belakang
  const floorR = (baseAp - 0.12) / OCT_COS;
  cabGrp.add(nm('cabInteriorFloor', at(octPrism(floorR, floorR, 0.08, mats.interiorFloor), 0, galleryTopY + 0.04, 0)));

  // Dinding bawah (knee wall) pada 8 sisi — sisi -Z (i = 4) diberi bukaan pintu balkon 0,96 m (R-MESH-01)
  const doorW = 0.96;
  const doorH = 2.12;
  const wallT = 0.20;
  const frameHolder = new THREE.Group();

  for (let i = 0; i < 8; i++) {
    const faceAng = i * (Math.PI / 4); // 0 = +Z, 4 = -Z
    const sideLen = 2 * baseAp * OCT_TAN;
    const sub = new THREE.Group();
    sub.rotation.y = faceAng;

    if (i === 4) {
      // Sisi -Z: bukaan pintu balkon vertikal + dinding kiri/kanan pintu
      const sw = (sideLen - doorW) / 2;
      if (sw > 0.06) {
        sub.add(nm('cabKneeSouthL', at(rbox(sw, sillH, wallT, mats.wall, B_PLATE), -(doorW / 2 + sw / 2), galleryTopY + sillH / 2, baseAp - wallT / 2)));
        sub.add(nm('cabKneeSouthR', at(rbox(sw, sillH, wallT, mats.wall, B_PLATE), doorW / 2 + sw / 2, galleryTopY + sillH / 2, baseAp - wallT / 2)));
      }
      // Kusen pintu balkon vertikal (duduk di muka -Z)
      sub.add(nm('galleryDoorJambL', at(rbox(0.07, doorH, 0.24, mats.darkSteel, B_PLATE), -doorW / 2 + 0.035, galleryTopY + doorH / 2, baseAp - 0.06)));
      sub.add(nm('galleryDoorJambR', at(rbox(0.07, doorH, 0.24, mats.darkSteel, B_PLATE), doorW / 2 - 0.035, galleryTopY + doorH / 2, baseAp - 0.06)));
      sub.add(nm('galleryDoorHead', at(rbox(doorW + 0.08, 0.09, 0.28, mats.darkSteel, B_PLATE), 0, galleryTopY + doorH + 0.04, baseAp - 0.04)));
      // Pelat tutup miring di atas kusen pintu menyambung ke kaca miring 14°
      const doorLean = (doorH - sillH) * Math.tan(TILT_RAD);
      sub.add(nm('galleryDoorHood', at(rbox(doorW + 0.14, 0.08, doorLean + 0.24, mats.darkSteel, B_PLATE), 0, galleryTopY + doorH + 0.05, baseAp + doorLean * 0.5)));
    } else {
      sub.add(nm(`cabKneeWall_${i}`, at(rbox(sideLen + 0.06, sillH, wallT, mats.wall, B_PLATE), 0, galleryTopY + sillH / 2, baseAp - wallT / 2)));
      // Cincin ambang kaca (sill bar)
      sub.add(nm(`cabSillBar_${i}`, at(rbox(sideLen + 0.10, 0.08, 0.22, mats.darkSteel, B_PLATE), 0, ySill + 0.02, baseAp)));
    }

    // Balok ambang atas kaca (head bar) di radius puncak miring 14°
    const topSideLen = 2 * topAp * OCT_TAN;
    sub.add(nm(`cabHeadBar_${i}`, at(rbox(topSideLen + 0.10, 0.12, 0.22, mats.darkSteel, B_PLATE), 0, yTop + 0.05, topAp)));

    // Mullion tengah miring 14° (kecuali tepat di bukaan pintu -Z, di sana hanya di atas pintu)
    const mulStartY = i === 4 ? galleryTopY + doorH + 0.06 : ySill;
    const mulStartAp = baseAp + (mulStartY - ySill) * Math.tan(TILT_RAD);
    sub.add(pipeBetween(
      new THREE.Vector3(0, mulStartY, mulStartAp),
      new THREE.Vector3(0, yTop, topAp),
      0.032, mats.darkSteel, `cabMidMullion_${i}`,
    ));

    // Transom horizontal di 72% tinggi kaca
    const trY = ySill + winH * 0.72;
    const trAp = baseAp + (trY - ySill) * Math.tan(TILT_RAD);
    const trLen = 2 * trAp * OCT_TAN;
    sub.add(nm(`cabTransom_${i}`, at(rbox(trLen, 0.05, 0.09, mats.darkSteel, B_PLATE), 0, trY, trAp)));

    frameHolder.add(sub);
  }

  // 8 kolom sudut baja tipis miring keluar 14° dari dek balkon ke atap kabin
  const rBot = baseAp / OCT_COS;
  const rTop = topAp / OCT_COS;
  for (let i = 0; i < 8; i++) {
    const ang = (i + 0.5) * (Math.PI / 4);
    const sx = Math.sin(ang);
    const sz = Math.cos(ang);
    // Bagian vertikal bawah (setinggi sillH)
    frameHolder.add(pipeBetween(
      new THREE.Vector3(sx * rBot, galleryTopY, sz * rBot),
      new THREE.Vector3(sx * rBot, ySill, sz * rBot),
      0.075, mats.darkSteel, `cabCornerBot_${i}`,
    ));
    // Bagian miring 14° (dari sillH ke atap kabin)
    frameHolder.add(pipeBetween(
      new THREE.Vector3(sx * rBot, ySill, sz * rBot),
      new THREE.Vector3(sx * rTop, yCeil, sz * rTop),
      0.072, mats.darkSteel, `cabCornerCol_${i}`,
    ));
  }
  mergeStaticUpright(frameHolder, cabGrp, 'controlCabFrame');

  // 8 panel kaca panoramik trapesium miring keluar 14° (semi-transparan, tidak di-merge)
  for (let i = 0; i < 8; i++) {
    const faceAng = i * (Math.PI / 4);
    if (i === 4) {
      // Sisi -Z: kaca atas di atas pintu balkon + 2 panel kaca samping kiri/kanan pintu
      const yDoorTop = galleryTopY + doorH + 0.06;
      const apDoorTop = baseAp + (yDoorTop - ySill) * Math.tan(TILT_RAD);
      const hsBot = apDoorTop * OCT_TAN - 0.04;
      const hsTop = topAp * OCT_TAN - 0.04;
      cabGrp.add(nm('cabGlassSouthUpper', cantedTrapezoidGlass(faceAng, yDoorTop, apDoorTop, yTop, topAp, hsBot, hsTop, 0.022, mats.glass)));
    } else {
      const hsBot = baseAp * OCT_TAN - 0.04;
      const hsTop = topAp * OCT_TAN - 0.04;
      cabGrp.add(nm(`cabGlass_${i}`, cantedTrapezoidGlass(faceAng, ySill + 0.04, baseAp, yTop - 0.02, topAp, hsBot, hsTop, 0.022, mats.glass)));
    }
  }

  // Lampu plafon ruang kontrol (emisif dikontrol joint controlRoomLight)
  const ceilY = yCeil - 0.12;
  const lightRingR = baseAp * 0.58;
  for (let i = 0; i < 4; i++) {
    const ang = (i + 0.5) * (Math.PI / 2);
    const lx = Math.sin(ang) * lightRingR;
    const lz = Math.cos(ang) * lightRingR;
    const housing = rbox(0.86, 0.05, 0.24, mats.steel, B_PLATE);
    housing.rotation.y = ang;
    cabGrp.add(nm(`cabLightHousing_${i}`, at(housing, lx, ceilY, lz)));
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.022, 0.18), mats.ceilingLightEmissive);
    lens.rotation.y = ang;
    lens.castShadow = false;
    cabGrp.add(nm(`cabCeilingLight_${i}`, at(lens, lx, ceilY - 0.032, lz)));
  }

  // --- Pintu keluar balkon di sisi -Z ruang kontrol (joint galleryDoor 0..95°) ---
  const gLeafW = doorW - 0.14;
  const gLeafH = doorH - 0.06;
  const galleryDoorPivot = pivot('galleryDoor', -doorW / 2 + 0.07, galleryTopY + 0.03, -baseAp);
  const gLeaf = new THREE.Group();
  gLeaf.name = 'galleryDoorLeaf';
  gLeaf.add(nm('galDoorStileL', at(rbox(0.09, gLeafH, 0.05, mats.darkSteel, B_PLATE), 0.045, gLeafH / 2, 0)));
  gLeaf.add(nm('galDoorStileR', at(rbox(0.09, gLeafH, 0.05, mats.darkSteel, B_PLATE), gLeafW - 0.045, gLeafH / 2, 0)));
  gLeaf.add(nm('galDoorBotPanel', at(rbox(gLeafW - 0.16, 0.90, 0.045, mats.darkSteel, B_PLATE), gLeafW / 2, 0.45, 0)));
  gLeaf.add(nm('galDoorTopRail', at(rbox(gLeafW - 0.16, 0.14, 0.05, mats.darkSteel, B_PLATE), gLeafW / 2, gLeafH - 0.07, 0)));
  gLeaf.add(nm('galDoorHandleOut', at(rbox(0.028, 0.24, 0.055, mats.steel, B_PLATE), gLeafW - 0.07, 1.00, -0.045)));
  mergeStaticByMaterial(gLeaf, 'galleryDoorLeaf', { recursive: true });
  galleryDoorPivot.add(gLeaf);
  const gDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(gLeafW - 0.18, gLeafH - 1.04, 0.016), mats.glass);
  gDoorGlass.castShadow = false;
  galleryDoorPivot.add(nm('galDoorGlass', at(gDoorGlass, gLeafW / 2, 0.90 + (gLeafH - 1.04) / 2, 0)));

  return { cabGrp, galleryDoorPivot, cabTopApothem: topAp };
}

// 3. Konsol operator VTS interior: meja melingkar + 4 layar radar + 2 kursi operator + rak server.
export function buildVtsConsole(cfg, mats) {
  const { cabDia, galleryTopY } = cfg;
  const baseAp = cabDia / 2;
  const floorY = galleryTopY + 0.08;

  const consoleGrp = new THREE.Group();
  consoleGrp.name = 'vtsConsole';

  const deskH = 0.80;
  const deskR = baseAp * 0.56;
  const deskHolder = new THREE.Group();

  // 4 segmen meja konsol membentuk busur setengah lingkaran menghadap +Z (alur laut)
  const segAngles = [-0.84, -0.28, 0.28, 0.84];
  const segW = Math.max(1.05, deskR * 0.52);

  for (let i = 0; i < segAngles.length; i++) {
    const ang = segAngles[i];
    const sub = new THREE.Group();
    sub.position.set(Math.sin(ang) * deskR, floorY, Math.cos(ang) * deskR);
    sub.rotation.y = ang;

    // Kabinet bawah & daun meja konsol
    sub.add(nm(`vtsDeskBase_${i}`, at(rbox(segW - 0.06, deskH - 0.06, 0.68, mats.darkSteel, B_PLATE), 0, (deskH - 0.06) / 2, 0)));
    sub.add(nm(`vtsDeskTop_${i}`, at(rbox(segW, 0.055, 0.82, mats.consoleTop, B_PLATE), 0, deskH, 0)));

    // Penyangga & bingkai layar radar VTS (4 layar)
    sub.add(nm(`radarMonStand_${i}`, at(cyl(0.024, 0.032, 0.22, mats.steel), 0, deskH + 0.12, 0.18)));
    sub.add(nm(`radarMonBezel_${i}`, at(rbox(0.68, 0.42, 0.045, mats.darkSteel, B_PLATE), 0, deskH + 0.34, 0.18)));
    // Keyboard & trackball VTS
    sub.add(nm(`vtsKeyboard_${i}`, at(rbox(0.42, 0.024, 0.16, mats.darkSteel, B_PLATE), 0, deskH + 0.035, -0.18)));

    deskHolder.add(sub);

    // Layar radar emisif (terpisah agar emissiveIntensity bisa diubah joint controlRoomLight)
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.012), mats.screenEmissive);
    screen.position.set(
      Math.sin(ang) * (deskR + 0.155),
      floorY + deskH + 0.34,
      Math.cos(ang) * (deskR + 0.155),
    );
    screen.rotation.y = ang;
    screen.castShadow = false;
    consoleGrp.add(nm(`vtsRadarScreen_${i}`, screen));
  }

  // 2 kursi operator VTS di belakang busur konsol
  const chairR = deskR - 0.92;
  for (const [idx, ang] of [[0, -0.45], [1, 0.45]]) {
    const ch = new THREE.Group();
    ch.position.set(Math.sin(ang) * chairR, floorY, Math.cos(ang) * chairR);
    ch.rotation.y = ang;
    ch.add(nm(`opChairBase_${idx}`, at(cyl(0.28, 0.30, 0.05, mats.darkSteel), 0, 0.03, 0)));
    ch.add(nm(`opChairStem_${idx}`, at(cyl(0.03, 0.03, 0.40, mats.steel), 0, 0.24, 0)));
    ch.add(nm(`opChairSeat_${idx}`, at(rbox(0.48, 0.08, 0.46, mats.chairMat, B_PLATE), 0, 0.46, 0)));
    ch.add(nm(`opChairBack_${idx}`, at(rbox(0.46, 0.54, 0.07, mats.chairMat, B_PLATE), 0, 0.75, -0.20)));
    deskHolder.add(ch);
  }

  // Core lift/tangga & rak radio VHF di belakang ruang kontrol (jauh dari pintu -Z)
  deskHolder.add(nm('vtsRadioRackL', at(rbox(0.68, 1.50, 0.52, mats.darkSteel, B_PLATE), -baseAp * 0.44, floorY + 0.75, -baseAp * 0.25)));
  deskHolder.add(nm('vtsRadioRackR', at(rbox(0.68, 1.50, 0.52, mats.darkSteel, B_PLATE), baseAp * 0.44, floorY + 0.75, -baseAp * 0.25)));

  mergeStaticUpright(deskHolder, consoleGrp, 'vtsConsoleStatic');

  return { consoleGrp };
}
