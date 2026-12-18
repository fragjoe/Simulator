// Modul pulau tengah, landasan jalan, bollard & pos sekuriti (GH Gatehouse).
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, extrude, pipeBetween,
  at, nm, canvasTexture, decal, mergeStaticByMaterial,
} from '../../../core/helpers.js';

// Buat tekstur marka panah arah lajur pada permukaan aspal (tanpa gambar luar).
function makeLaneArrowTex(direction = 1) {
  if (typeof document === 'undefined') return null;
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#edf0f2';
    ctx.save();
    if (direction < 0) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    // Batang panah + ujung segitiga ke kanan (+X)
    ctx.fillRect(28, h * 0.38, 134, h * 0.24);
    ctx.beginPath();
    ctx.moveTo(156, h * 0.16);
    ctx.lineTo(232, h * 0.50);
    ctx.lineTo(156, h * 0.84);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

// Bentuk 2D stadion (persegi panjang + ujung setengah lingkaran) untuk pulau tengah beton.
function makeIslandShape(lengthX, widthZ) {
  const r = widthZ / 2;
  const halfStraight = Math.max(0.05, lengthX / 2 - r);
  const s = new THREE.Shape();
  s.absarc(halfStraight, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.absarc(-halfStraight, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  s.closePath();
  return s;
}

// Bangun landasan jalan aspal, pulau tengah beton 9,0 x 2,6 x 0,18 m, pulau pemisah (jika 3+3 lajur), & bollard.
export function buildRoadAndIsland(mats, layout = null) {
  const grp = new THREE.Group();
  grp.name = 'roadAndIsland';

  const lanesPerSide = layout?.lanesPerSide ?? 1;
  const inSign = layout?.inSign ?? -1; // default -1 (-Z lokal), 6-lajur +1 (+Z lokal = kanan saat rotY=-90°)
  const outSign = -inSign;
  const laneOffsets = layout?.laneOffsets ?? [3.40];
  const splitterZs = layout?.splitterZs ?? [];
  const roadSpanZ = layout?.roadSpanZ ?? 12.6;
  const outerLineZ = layout?.outerLineZ ?? 5.46;

  // 1. Landasan jalan aspal tipis duduk rata di y = 0 (tebal 2 cm)
  const padT = 0.02;
  grp.add(nm('roadPad', at(rbox(12.0, padT, roadSpanZ, mats.asphalt, { bevel: 0 }), 0, padT / 2, 0)));

  // Garis tepi lajur & garis henti putih
  for (const z of [-outerLineZ, outerLineZ]) {
    grp.add(nm('laneLine', at(rbox(11.6, 0.004, 0.12, mats.markWhite, { bevel: 0 }), 0, padT + 0.002, z)));
  }
  const stopW = lanesPerSide > 1 ? 3.20 : 3.80;
  for (const off of laneOffsets) {
    grp.add(nm('stopLine', at(rbox(0.28, 0.004, stopW, mats.markWhite, { bevel: 0 }), -1.65, padT + 0.002, inSign * off)));
    grp.add(nm('stopLine', at(rbox(0.28, 0.004, stopW, mats.markWhite, { bevel: 0 }), 1.65, padT + 0.002, outSign * off)));
  }

  // 2. Pulau tengah beton 9,00 x 2,60 x 0,18 m berujung setengah lingkaran (📐 spek §2)
  const islandH = 0.18;
  const islandMesh = extrude(makeIslandShape(9.0, 2.6), islandH, mats.concrete, {
    bevel: BEVEL_PRESET.concrete.bevel,
    curveSegments: 24,
    bevelSegments: 2,
  });
  islandMesh.rotation.x = -Math.PI / 2; // Z extrude [0..0.18] → Y [0..0.18]
  grp.add(nm('centerIsland', islandMesh));

  // Lis keselamatan kuning-hitam di kedua sisi pulau tengah
  for (const sz of [-1, 1]) {
    const zCurb = sz * 1.295;
    for (let i = 0; i < 8; i++) {
      const x = -2.80 + i * 0.80;
      const mat = i % 2 === 0 ? mats.safetyYel : mats.darkSteel;
      grp.add(nm('curbStripe', at(rbox(0.76, 0.07, 0.025, mat, { bevel: 0 }), x, 0.095, zCurb)));
    }
  }

  // Pulau pemisah ramping antar-lajur pada mode 3 Masuk + 3 Keluar (0,70 x 7,60 x 0,18 m)
  const addBollard = (bx, bz) => {
    const bH = 0.95;
    grp.add(nm('islandBollard', at(cyl(0.09, 0.095, bH, mats.safetyYel), bx, islandH + bH / 2, bz)));
    grp.add(nm('bollardBase', at(cyl(0.14, 0.14, 0.03, mats.darkSteel), bx, islandH + 0.015, bz)));
    grp.add(nm('bollardBand', at(cyl(0.093, 0.093, 0.14, mats.darkSteel), bx, islandH + 0.66, bz)));
    grp.add(nm('bollardCap', at(cyl(0.075, 0.092, 0.04, mats.darkSteel), bx, islandH + bH + 0.02, bz)));
  };

  for (const sz of splitterZs) {
    const sp = extrude(makeIslandShape(7.6, 0.70), islandH, mats.concrete, {
      bevel: BEVEL_PRESET.concrete.bevel,
      curveSegments: 16,
      bevelSegments: 2,
    });
    sp.rotation.x = -Math.PI / 2;
    sp.position.z = sz;
    grp.add(nm('splitterIsland', sp));
    for (const bx of [-3.40, 3.40]) addBollard(bx, sz);
  }

  // 3. 4 Bollard pelindung di kedua ujung pulau tengah (tinggi 0,95 m, 📐 spek §4)
  const bollardPos = [
    [-4.12, -0.58], [-4.12, 0.58],
    [4.12, -0.58], [4.12, 0.58],
  ];
  for (const [bx, bz] of bollardPos) addBollard(bx, bz);

  mergeStaticByMaterial(grp, 'roadAndIsland', { recursive: true });

  // Marka panah arah lajur (decal terpisah agar tidak digabung)
  const arrowInTex = makeLaneArrowTex(1);
  const arrowOutTex = makeLaneArrowTex(-1);
  for (const off of laneOffsets) {
    if (arrowInTex) {
      const dIn = decal(2.2, 1.1, arrowInTex);
      dIn.rotation.x = -Math.PI / 2;
      dIn.position.set(-4.1, padT + 0.005, inSign * off);
      grp.add(nm('laneArrowIn', dIn));
    }
    if (arrowOutTex) {
      const dOut = decal(2.2, 1.1, arrowOutTex);
      dOut.rotation.x = -Math.PI / 2;
      dOut.position.set(4.1, padT + 0.005, outSign * off);
      grp.add(nm('laneArrowOut', dOut));
    }
  }

  return grp;
}

// Bangun pos sekuriti 4,80 x 2,20 x 2,65 m di atas pulau tengah (y = 0,18 m) + pintu joint boothDoor.
export function buildSecurityBooth(mats) {
  const boothGrp = new THREE.Group();
  boothGrp.name = 'securityBooth';

  const baseY = 0.18; // duduk di atas centerIsland
  const W = 4.80; // X
  const D = 2.20; // Z
  const H = 2.65; // Y (puncak 2,83 m)
  const wallT = 0.10;
  const sillH = 1.02; // tinggi dinding bawah di bawah jendela
  const winH = 1.18;  // tinggi bukaan kaca (y lokal 1,02..2,20)
  const topBandH = H - sillH - winH; // 0,45 m

  const staticGrp = new THREE.Group();
  staticGrp.name = 'boothShell';

  // Pelat lantai kabin & skirting dasar
  staticGrp.add(nm('boothFloor', at(rbox(W + 0.04, 0.08, D + 0.04, mats.darkSteel, BEVEL_PRESET.plate), 0, baseY + 0.04, 0)));

  // Dinding bawah keliling (kecuali bukaan pintu di ujung +X, z ∈ [-0.15, +0.67])
  staticGrp.add(nm('boothLowerWall', at(rbox(W, sillH, wallT, mats.boothWhite, BEVEL_PRESET.plate), 0, baseY + sillH / 2, -D / 2 + wallT / 2)));
  staticGrp.add(nm('boothLowerWall', at(rbox(W, sillH, wallT, mats.boothWhite, BEVEL_PRESET.plate), 0, baseY + sillH / 2, D / 2 - wallT / 2)));
  staticGrp.add(nm('boothLowerWall', at(rbox(wallT, sillH, D - wallT * 2, mats.boothWhite, BEVEL_PRESET.plate), -W / 2 + wallT / 2, baseY + sillH / 2, 0)));

  // Dinding ujung +X dibagi di kiri & kanan bukaan pintu (z ∈ [-0.15, +0.67])
  const doorZ0 = -0.15;
  const doorW = 0.82;
  const doorH = 2.08;
  const leftEndW = doorZ0 - (-D / 2 + wallT); // 0,85 m
  const rightEndW = (D / 2 - wallT) - (doorZ0 + doorW); // 0,33 m
  staticGrp.add(nm('boothEndWall', at(
    rbox(wallT, H - 0.12, leftEndW, mats.boothWhite, BEVEL_PRESET.plate),
    W / 2 - wallT / 2, baseY + (H - 0.12) / 2, -D / 2 + wallT + leftEndW / 2
  )));
  staticGrp.add(nm('boothEndWall', at(
    rbox(wallT, H - 0.12, rightEndW, mats.boothWhite, BEVEL_PRESET.plate),
    W / 2 - wallT / 2, baseY + (H - 0.12) / 2, doorZ0 + doorW + rightEndW / 2
  )));
  // Ambang atas pintu
  const lintelH = H - 0.12 - doorH;
  staticGrp.add(nm('boothDoorLintel', at(
    rbox(wallT, lintelH, doorW, mats.boothWhite, BEVEL_PRESET.plate),
    W / 2 - wallT / 2, baseY + doorH + lintelH / 2, doorZ0 + doorW / 2
  )));

  // Kusen sudut & tiang jendela (4 sudut + mullion sisi panjang)
  const postY = baseY + H / 2;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      staticGrp.add(nm('boothCornerPost', at(
        rbox(0.11, H - 0.04, 0.11, mats.frameDark, BEVEL_PRESET.plate),
        sx * (W / 2 - 0.055), postY, sz * (D / 2 - 0.055)
      )));
    }
  }
  // Mullion vertikal & ambang jendela loket di sisi -Z dan +Z
  for (const sz of [-1, 1]) {
    const wz = sz * (D / 2 - wallT / 2);
    // Ambang bawah & atas kaca
    staticGrp.add(nm('windowSill', at(rbox(W - 0.12, 0.055, wallT + 0.06, mats.frameDark, BEVEL_PRESET.plate), 0, baseY + sillH + 0.02, wz)));
    staticGrp.add(nm('windowHeader', at(rbox(W - 0.12, 0.055, wallT + 0.04, mats.frameDark, BEVEL_PRESET.plate), 0, baseY + sillH + winH - 0.02, wz)));
    // Mullion pemisah panel jendela geser (3 bagian: loket tengah geser + 2 panel tetap)
    for (const mx of [-0.95, 0.95]) {
      staticGrp.add(nm('windowMullion', at(rbox(0.055, winH, 0.08, mats.frameDark, BEVEL_PRESET.plate), mx, baseY + sillH + winH / 2, wz)));
    }
    // Bingkai daun jendela loket geser (sedikit maju agar berdimensi)
    staticGrp.add(nm('slidingWindowFrame', at(rbox(0.92, 0.04, 0.04, mats.steel, BEVEL_PRESET.plate), -0.45, baseY + sillH + 0.06, wz + sz * 0.025)));
    staticGrp.add(nm('slidingWindowFrame', at(rbox(0.92, 0.04, 0.04, mats.steel, BEVEL_PRESET.plate), -0.45, baseY + sillH + winH - 0.06, wz + sz * 0.025)));
    staticGrp.add(nm('slidingWindowFrame', at(rbox(0.04, winH - 0.08, 0.04, mats.steel, BEVEL_PRESET.plate), 0.0, baseY + sillH + winH / 2, wz + sz * 0.025)));
    // Meja loket luar tipis untuk transaksi dokumen sopir
    staticGrp.add(nm('counterShelf', at(rbox(1.50, 0.04, 0.22, mats.steel, BEVEL_PRESET.plate), 0, baseY + sillH + 0.01, sz * (D / 2 + 0.09))));
  }

  // Kusen jendela ujung depan (-X)
  const fx = -W / 2 + wallT / 2;
  staticGrp.add(nm('windowSill', at(rbox(wallT + 0.04, 0.055, D - 0.16, mats.frameDark, BEVEL_PRESET.plate), fx, baseY + sillH + 0.02, 0)));
  staticGrp.add(nm('windowHeader', at(rbox(wallT + 0.04, 0.055, D - 0.16, mats.frameDark, BEVEL_PRESET.plate), fx, baseY + sillH + winH - 0.02, 0)));

  // Pita dinding atas + atap pos sekuriti dengan lis aksen warna
  staticGrp.add(nm('boothTopBand', at(rbox(W, topBandH, D, mats.boothWhite, BEVEL_PRESET.plate), 0, baseY + sillH + winH + topBandH / 2, 0)));
  staticGrp.add(nm('boothRoof', at(rbox(W + 0.36, 0.12, D + 0.32, mats.accent, BEVEL_PRESET.steel), 0, baseY + H - 0.04, 0)));
  staticGrp.add(nm('boothRoofCap', at(rbox(W + 0.26, 0.04, D + 0.22, mats.boothWhite, BEVEL_PRESET.plate), 0, baseY + H + 0.04, 0)));

  // Interior sederhana (meja kerja petugas + 2 monitor CCTV, terlihat lewat kaca)
  staticGrp.add(nm('interiorDesk', at(rbox(2.80, 0.05, 0.65, mats.wood, BEVEL_PRESET.plate), -0.45, baseY + 0.80, 0)));
  for (const mz of [-0.28, 0.28]) {
    staticGrp.add(nm('deskMonitor', at(rbox(0.05, 0.32, 0.48, mats.darkSteel, BEVEL_PRESET.plate), -1.15, baseY + 1.08, mz)));
    staticGrp.add(nm('deskStand', at(rbox(0.06, 0.16, 0.08, mats.darkSteel, BEVEL_PRESET.plate), -1.15, baseY + 0.88, mz)));
  }

  // Unit AC luar di atas atap belakang pos (+X) lengkap dengan kisi kipas & pipa freon
  const acY = baseY + H + 0.06;
  staticGrp.add(nm('acOutdoorUnit', at(rbox(0.32, 0.56, 0.78, mats.boothWhite, BEVEL_PRESET.plate), 1.55, acY + 0.28, -0.52)));
  staticGrp.add(nm('acFanGrille', at(cyl(0.20, 0.20, 0.03, mats.darkSteel), 1.72, acY + 0.28, -0.66)));
  staticGrp.children[staticGrp.children.length - 1].rotation.z = Math.PI / 2;
  staticGrp.add(pipeBetween(
    new THREE.Vector3(1.42, acY + 0.14, -0.22),
    new THREE.Vector3(1.42, acY - 0.02, -0.22),
    0.022, mats.darkSteel, 'acPipe'
  ));

  // Kusen pintu servis belakang (+X)
  staticGrp.add(nm('doorFrame', at(rbox(0.11, doorH, 0.05, mats.frameDark, BEVEL_PRESET.plate), W / 2 - 0.05, baseY + doorH / 2, doorZ0 - 0.02)));
  staticGrp.add(nm('doorFrame', at(rbox(0.11, doorH, 0.05, mats.frameDark, BEVEL_PRESET.plate), W / 2 - 0.05, baseY + doorH / 2, doorZ0 + doorW + 0.02)));

  mergeStaticByMaterial(staticGrp, 'boothShell', { recursive: true });
  boothGrp.add(staticGrp);

  // Kaca jendela transparan (tidak digabung agar transparansi & pantulan terjaga)
  for (const sz of [-1, 1]) {
    const gSide = new THREE.Mesh(new THREE.BoxGeometry(W - 0.24, winH - 0.08, 0.022), mats.glass);
    gSide.position.set(0, baseY + sillH + winH / 2, sz * (D / 2 - wallT / 2));
    boothGrp.add(nm('boothWindow', gSide));
  }
  const gFront = new THREE.Mesh(new THREE.BoxGeometry(0.022, winH - 0.08, D - 0.24), mats.glass);
  gFront.position.set(-W / 2 + wallT / 2, baseY + sillH + winH / 2, 0);
  boothGrp.add(nm('boothWindow', gFront));

  // Pintu servis belakang berengsel (joint boothDoor: rot Y 0..100° membuka keluar ke +X)
  const doorPivot = new THREE.Group();
  doorPivot.name = 'boothDoor';
  doorPivot.position.set(W / 2 - 0.02, baseY + 0.02, doorZ0);

  const leafH = doorH - 0.04;
  const leafW = doorW - 0.03;
  // Panel pintu bawah + kusen pintu atas
  doorPivot.add(nm('doorLeaf', at(rbox(0.055, leafH * 0.50, leafW, mats.boothWhite, BEVEL_PRESET.plate), 0, leafH * 0.25, leafW / 2)));
  doorPivot.add(nm('doorFrameLeaf', at(rbox(0.055, 0.08, leafW, mats.frameDark, BEVEL_PRESET.plate), 0, leafH - 0.04, leafW / 2)));
  doorPivot.add(nm('doorFrameLeaf', at(rbox(0.055, leafH * 0.50, 0.07, mats.frameDark, BEVEL_PRESET.plate), 0, leafH * 0.75, 0.035)));
  doorPivot.add(nm('doorFrameLeaf', at(rbox(0.055, leafH * 0.50, 0.07, mats.frameDark, BEVEL_PRESET.plate), 0, leafH * 0.75, leafW - 0.035)));
  // Gagang pintu luar & dalam
  doorPivot.add(nm('doorHandle', at(rbox(0.11, 0.035, 0.14, mats.steel, BEVEL_PRESET.plate), 0, 1.02, leafW - 0.12)));
  // Kaca jendela kecil di separuh atas pintu
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, leafH * 0.42, leafW - 0.16), mats.glass);
  doorGlass.position.set(0, leafH * 0.72, leafW / 2);
  doorPivot.add(nm('doorGlass', doorGlass));

  boothGrp.add(doorPivot);
  return { boothGrp, doorPivot };
}
