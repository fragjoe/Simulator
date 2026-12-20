// Helper bersama & komponen berulang untuk SP Pos Jaga & Pemeriksaan Pelabuhan.
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, lathe, pipeBetween,
  at, nm, canvasTexture, decal, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';

export const ACCENT_COLORS = {
  'Biru Maritim': '#1e4d7b', // ❓ default spek §5, selaras GH
  'Abu Industri': '#4b5563',
  'Kuning K3': '#d49e15',
};

export function buildMaterials(accentHex) {
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x9ec4d8,
    roughness: 0.10,
    metalness: 0.08,
    transmission: 0.0,
    transparent: true,
    opacity: 0.38,
  });
  glass.userData.noMerge = true;

  const ledWhite = new THREE.MeshStandardMaterial({
    color: 0xf7fbff,
    emissive: 0xfff4dd,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.05,
  });
  ledWhite.userData.noMerge = true;

  const stainless = new THREE.MeshStandardMaterial({
    color: 0xb8c0c8,
    roughness: 0.30,
    metalness: 0.80,
  });

  const deskWood = paint('#b8966b', 0.68);
  const floorMat = paint('#495058', 0.82);

  return {
    concrete: M.concrete,
    darkSteel: M.darkSteel,
    steel: M.steel,
    rubber: M.rubber,
    safetyYel: M.safetyYel,
    panelWhite: paintedPlate('#e4e7eb', 0.52),
    roofLight: paintedPlate('#d6dce2', 0.50),
    frameDark: paint('#2d333a', 0.50),
    accent: paintedPlate(accentHex, 0.46),
    barrierOrange: paint('#d96b1c', 0.44),
    stripeRed: paint('#d62828', 0.45),
    markWhite: paint('#f2f4f7', 0.62),
    lifebuoyOrange: paint('#e85d1a', 0.42),
    fireRed: paint('#c92a2a', 0.40),
    stainless,
    deskWood,
    floorMat,
    glass,
    ledWhite,
  };
}

// Buat tekstur papan nomor pos / label ISPS via canvas prosedural (tanpa gambar luar).
export function makeSignPlate(w, h, { accentHex = '#1e4d7b', topText = 'POS KEAMANAN', mainText = 'POS 01', mats }) {
  const grp = new THREE.Group();
  grp.name = 'postSign';

  // Pelat belakang tebal 2,2 cm agar tidak koplanar dengan fasia/dinding (R-SURF-02)
  const back = rbox(w, h, 0.022, mats.frameDark, BEVEL_PRESET.plate);
  grp.add(nm('signBacking', back));

  if (typeof document !== 'undefined') {
    const tex = canvasTexture(512, Math.max(128, Math.round(512 * (h / w))), (ctx, cw, ch) => {
      ctx.fillStyle = '#f2f5f8';
      ctx.fillRect(0, 0, cw, ch);
      // Pita atas warna aksen
      const bandH = Math.round(ch * 0.36);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, cw, bandH);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(bandH * 0.56)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(topText, cw / 2, bandH * 0.52);
      // Teks utama tebal gelap
      ctx.fillStyle = '#1b222a';
      ctx.font = `800 ${Math.round((ch - bandH) * 0.60)}px Inter, sans-serif`;
      ctx.fillText(mainText, cw / 2, bandH + (ch - bandH) * 0.54);
      // Garis bingkai tipis
      ctx.strokeStyle = '#2d333a';
      ctx.lineWidth = Math.max(4, Math.round(ch * 0.03));
      ctx.strokeRect(2, 2, cw - 4, ch - 4);
    });
    const face = decal(w - 0.024, h - 0.024, tex, { transparent: false });
    face.material.userData.noMerge = true;
    face.position.z = 0.014; // offset +3 mm di depan muka backing (R-SURF-02)
    grp.add(nm('signFace', face));
  }
  return grp;
}

// Bollard pelindung kuning-hitam dengan tutup kubah lathe (R-FORM-01), duduk tepat di baseY.
export function buildSafetyBollard(mats, x, baseY, z, height = 0.88) {
  const grp = new THREE.Group();
  grp.name = 'safetyBollard';
  grp.position.set(x, baseY, z);

  const r = 0.075;
  const baseH = 0.024;
  const shaftH = height - baseH - 0.045;
  grp.add(nm('bollardBase', at(cyl(0.12, 0.125, baseH, mats.darkSteel), 0, baseH / 2, 0)));
  grp.add(nm('bollardShaft', at(cyl(r, r + 0.004, shaftH, mats.safetyYel), 0, baseH + shaftH / 2, 0)));
  grp.add(nm('bollardStripe', at(cyl(r + 0.004, r + 0.004, 0.13, mats.darkSteel), 0, baseH + shaftH * 0.72, 0)));

  // Kubah tutup atas via lathe (r >= 0.001 m per R-MESH-02)
  const capProf = [
    [0.001, 0.045],
    [r * 0.55, 0.039],
    [r * 0.88, 0.022],
    [r, 0.0],
  ];
  const cap = lathe(capProf, mats.darkSteel);
  cap.position.y = baseH + shaftH;
  grp.add(nm('bollardDome', cap));
  return grp;
}

// Kotak lampu status merah/hijau terkalibrasi WebGPU (emissiveIntensity <= 0.85, R-LOOK-01).
export function buildSignalBox(mats, name = 'statusLight', { scale = 1.0 } = {}) {
  const node = new THREE.Group();
  node.name = name;

  const w = 0.20 * scale;
  const h = 0.44 * scale;
  const d = 0.16 * scale;
  const body = new THREE.Group();
  body.add(nm('signalHousing', rbox(w, h, d, mats.darkSteel, BEVEL_PRESET.steel)));
  body.add(nm('signalMount', at(rbox(0.06 * scale, 0.08 * scale, 0.10 * scale, mats.frameDark, BEVEL_PRESET.plate), 0, 0, -d / 2 - 0.04 * scale)));
  for (const ly of [0.105 * scale, -0.105 * scale]) {
    body.add(nm('signalVisor', at(rbox(w * 0.84, 0.022 * scale, 0.11 * scale, mats.darkSteel, BEVEL_PRESET.plate), 0, ly + 0.072 * scale, d / 2 + 0.048 * scale)));
  }
  mergeStaticByMaterial(body, `${name}Body`, { recursive: true });
  node.add(body);

  // Kalibrasi WebGPU ACESFilmic (R-LOOK-01): emissiveIntensity 0.80 agar merah/hijau tetap pekat
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xc92626,
    emissive: 0xe63946,
    emissiveIntensity: 0.80,
    roughness: 0.22,
    metalness: 0.08,
  });
  redMat.userData.noMerge = true;

  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x16803c,
    emissive: 0x22c55e,
    emissiveIntensity: 0.08,
    roughness: 0.22,
    metalness: 0.08,
  });
  greenMat.userData.noMerge = true;

  const lensR = 0.062 * scale;
  const rLens = new THREE.Mesh(new THREE.CircleGeometry(lensR, 20), redMat);
  rLens.position.set(0, 0.105 * scale, d / 2 + 0.006);
  node.add(nm('signalRedLens', rLens));

  const gLens = new THREE.Mesh(new THREE.CircleGeometry(lensR, 20), greenMat);
  gLens.position.set(0, -0.105 * scale, d / 2 + 0.006);
  node.add(nm('signalGreenLens', gLens));

  const setSignal = (v) => {
    const isGreen = v >= 0.5;
    redMat.emissiveIntensity = isGreen ? 0.08 : 0.80;
    greenMat.emissiveIntensity = isGreen ? 0.80 : 0.08;
  };
  return { node, setSignal };
}

// Interior standar pos jaga: meja loket, kursi pedestal, monitor & keyboard, kotak sakelar, lampu plafon.
export function buildBoothInterior(w, d, floorY, ceilingY, mats, { dualMonitor = false, offsetX = 0 } = {}) {
  const grp = new THREE.Group();
  grp.name = 'boothInterior';
  grp.position.x = offsetX;

  const innerW = w - 0.22;
  const innerD = d - 0.22;
  const deskD = Math.min(0.50, innerD * 0.36);
  const deskW = innerW - 0.06;
  const deskY = floorY + 0.74;
  const deskZ = innerD / 2 - deskD / 2 - 0.02;

  // Meja loket depan (+Z) + 2 kaki penyangga baja yang menapak tepat di floorY
  grp.add(nm('deskTop', at(rbox(deskW, 0.04, deskD, mats.deskWood, BEVEL_PRESET.plate), 0, deskY, deskZ)));
  for (const sx of [-1, 1]) {
    const lx = sx * (deskW / 2 - 0.06);
    grp.add(nm('deskLeg', at(rbox(0.04, deskY - floorY - 0.02, deskD - 0.08, mats.frameDark, BEVEL_PRESET.plate), lx, floorY + (deskY - floorY - 0.02) / 2, deskZ)));
  }

  // Monitor + dudukan + keyboard di atas meja
  const monXs = dualMonitor ? [-0.42, 0.42] : [0];
  for (const mx of monXs) {
    grp.add(nm('monitorBase', at(rbox(0.18, 0.016, 0.14, mats.darkSteel, BEVEL_PRESET.plate), mx, deskY + 0.028, deskZ + 0.06)));
    grp.add(nm('monitorNeck', at(rbox(0.04, 0.13, 0.03, mats.darkSteel, BEVEL_PRESET.plate), mx, deskY + 0.095, deskZ + 0.08)));
    grp.add(nm('monitorScreen', at(rbox(0.42, 0.26, 0.028, mats.frameDark, BEVEL_PRESET.plate), mx, deskY + 0.24, deskZ + 0.06)));
    grp.add(nm('keyboardUnit', at(rbox(0.32, 0.015, 0.11, mats.darkSteel, BEVEL_PRESET.plate), mx, deskY + 0.028, deskZ - 0.10)));
  }

  // Kursi petugas berpedestal + sandaran duduk di floorY
  const chairZ = deskZ - deskD / 2 - 0.34;
  const chairGrp = new THREE.Group();
  chairGrp.name = 'guardChair';
  chairGrp.position.set(0, floorY, Math.max(-innerD / 2 + 0.32, chairZ));
  // 5 kaki bintang menyentuh floorY
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const foot = pipeBetween(
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(Math.cos(a) * 0.24, 0.025, Math.sin(a) * 0.24),
      0.018, mats.darkSteel, 'chairLeg'
    );
    chairGrp.add(foot);
    chairGrp.add(nm('chairCaster', at(cyl(0.022, 0.022, 0.026, mats.rubber), Math.cos(a) * 0.24, 0.013, Math.sin(a) * 0.24)));
  }
  chairGrp.add(nm('chairPost', at(cyl(0.026, 0.032, 0.38, mats.darkSteel), 0, 0.25, 0)));
  chairGrp.add(nm('chairSeat', at(rbox(0.42, 0.06, 0.40, mats.frameDark, BEVEL_PRESET.rubber), 0, 0.45, 0)));
  chairGrp.add(nm('chairBackPost', at(rbox(0.045, 0.34, 0.035, mats.darkSteel, BEVEL_PRESET.plate), 0, 0.62, -0.20)));
  chairGrp.add(nm('chairBack', at(rbox(0.38, 0.32, 0.05, mats.frameDark, BEVEL_PRESET.rubber), 0, 0.76, -0.18)));
  grp.add(chairGrp);

  // Lampu plafon LED menempel di bawah langit-langit
  const lampW = Math.min(0.80, innerW * 0.55);
  grp.add(nm('ceilingLampFrame', at(rbox(lampW + 0.04, 0.035, 0.16, mats.frameDark, BEVEL_PRESET.plate), 0, ceilingY - 0.018, 0)));
  grp.add(nm('ceilingLampLed', at(rbox(lampW, 0.014, 0.11, mats.ledWhite, { bevel: 0 }), 0, ceilingY - 0.040, 0)));

  mergeStaticByMaterial(grp, 'boothInterior', { recursive: true });
  return grp;
}

// Bangun kabin persegi berongga nyata (R-MESH-01) lengkap bukaan fisik jendela, loket geser, & pintu ayun.
export function buildHollowBoxCabin({
  w, d, h, floorY, mats,
  doorSide = 'back', // 'back' (-Z) atau 'right' (-X)
  sillH = 0.98,
  winTopH = 2.08,
  wallRibs = false,
  offsetX = 0,
}) {
  const root = new THREE.Group();
  root.name = 'cabinShell';
  root.position.x = offsetX;

  const staticGrp = new THREE.Group();
  staticGrp.name = 'cabinStatic';

  const wallT = 0.08;
  const postW = 0.105;
  const doorW = Math.min(0.78, (doorSide === 'back' ? w : d) - 0.46);
  const doorH = Math.min(1.98, h - 0.24);
  const innerFloorY = floorY + 0.04;
  const ceilingY = floorY + h - 0.05;

  // 1. Lantai dalam & langit-langit dalam
  staticGrp.add(nm('cabinFloor', at(rbox(w - 0.02, 0.04, d - 0.02, mats.floorMat, { bevel: 0 }), 0, floorY + 0.02, 0)));
  staticGrp.add(nm('cabinCeiling', at(rbox(w - 0.02, 0.05, d - 0.02, mats.panelWhite, { bevel: 0 }), 0, floorY + h - 0.025, 0)));

  // 2. 4 pilar sudut struktural
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      staticGrp.add(nm('cornerPost', at(
        rbox(postW, h, postW, mats.frameDark, BEVEL_PRESET.steel),
        sx * (w / 2 - postW / 2), floorY + h / 2, sz * (d / 2 - postW / 2)
      )));
    }
  }

  // Helper membangun 1 dinding berbukaan jendela (sisi depan +Z punya jendela loket geser!)
  const addWindowWall = (axis, sign, spanLen, isFrontSliding) => {
    const clearLen = spanLen - postW * 2;
    const offset = sign * ((axis === 'z' ? d : w) / 2 - wallT / 2);
    const makeWallBox = (lenAlong, bh, cy, alongPos = 0, mat = mats.panelWhite, thick = wallT, name = 'lowerWall') => {
      const mesh = axis === 'z'
        ? at(rbox(lenAlong, bh, thick, mat, BEVEL_PRESET.plate), alongPos, cy, offset)
        : at(rbox(thick, bh, lenAlong, mat, BEVEL_PRESET.plate), offset, cy, alongPos);
      staticGrp.add(nm(name, mesh));
    };

    // Dinding bawah & ambang atas
    makeWallBox(clearLen, sillH, floorY + sillH / 2, 0, mats.panelWhite, wallT, 'lowerWall');
    // Plint aksen gelap di kaki dinding bawah
    makeWallBox(clearLen, 0.10, floorY + 0.05, 0, mats.frameDark, wallT + 0.012, 'wallSkirting');
    // Rusuk vertikal bergelombang ringan bila wallRibs aktif (V3 dermaga)
    if (wallRibs) {
      const ribCount = Math.max(3, Math.floor(clearLen / 0.28));
      for (let i = 1; i < ribCount; i++) {
        const u = -clearLen / 2 + (i / ribCount) * clearLen;
        const ribOff = sign * ((axis === 'z' ? d : w) / 2 + 0.008);
        const rib = axis === 'z'
          ? at(rbox(0.036, sillH - 0.16, 0.018, mats.panelWhite, { bevel: 0.004 }), u, floorY + 0.10 + (sillH - 0.16) / 2, ribOff)
          : at(rbox(0.018, sillH - 0.16, 0.036, mats.panelWhite, { bevel: 0.004 }), ribOff, floorY + 0.10 + (sillH - 0.16) / 2, u);
        staticGrp.add(nm('wallRib', rib));
      }
    }

    const headH = h - winTopH;
    if (headH > 0.04) {
      makeWallBox(clearLen, headH, floorY + winTopH + headH / 2, 0, mats.panelWhite, wallT, 'upperHeader');
    }

    // Kusen jendela berlapis (R-ART-01): ambang bawah (sill), ambang atas, 2 kusen tepi
    const winH = winTopH - sillH;
    const winMidY = floorY + sillH + winH / 2;
    const fT = 0.045;
    makeWallBox(clearLen, fT, floorY + sillH + fT / 2, 0, mats.frameDark, wallT + 0.022, 'windowSill');
    makeWallBox(clearLen, fT, floorY + winTopH - fT / 2, 0, mats.frameDark, wallT + 0.016, 'windowHeaderFrame');
    for (const sideS of [-1, 1]) {
      makeWallBox(fT, winH - fT * 2, winMidY, sideS * (clearLen / 2 - fT / 2), mats.frameDark, wallT + 0.012, 'windowJamb');
    }

    const glassH = winH - fT * 2 - 0.01;
    const glassSpan = clearLen - fT * 2;
    if (!isFrontSliding) {
      // Kaca tetap + tiang tengah (mullion) bila bentang > 1,35 m
      if (glassSpan > 1.35) {
        makeWallBox(0.036, glassH, winMidY, 0, mats.frameDark, wallT * 0.65, 'windowMullion');
      }
      const gMesh = axis === 'z'
        ? at(rbox(glassSpan - 0.01, glassH, 0.014, mats.glass, { bevel: 0 }), 0, winMidY, offset)
        : at(rbox(0.014, glassH, glassSpan - 0.01, mats.glass, { bevel: 0 }), offset, winMidY, 0);
      root.add(nm('windowGlass', gMesh));
      return null;
    }

    // Sisi depan (+Z): panel kiri tetap + panel kanan jendela loket geser!
    const halfSpan = glassSpan / 2;
    // Tiang pemisah tengah kusen tetap
    makeWallBox(0.034, glassH, winMidY, 0, mats.frameDark, 0.032, 'windowMullion');
    // Panel kaca tetap di kiri (-X)
    const fixedGlass = at(
      rbox(halfSpan - 0.016, glassH - 0.01, 0.014, mats.glass, { bevel: 0 }),
      -halfSpan / 2, winMidY, offset - 0.012
    );
    root.add(nm('fixedFrontGlass', fixedGlass));

    // Daun jendela loket geser di kanan (+X) — bergeser ke kiri (-X) sejauh slideMax
    const slideW = halfSpan + 0.01;
    const slideMax = Math.max(0.24, Math.min(0.48, halfSpan - 0.06));
    const slidingGroup = new THREE.Group();
    slidingGroup.name = 'slidingWindow';
    slidingGroup.position.set(halfSpan / 2, winMidY, offset + 0.012);

    const sfT = 0.028;
    const sfGrp = new THREE.Group();
    sfGrp.add(nm('slideFrameTop', at(rbox(slideW, sfT, 0.026, mats.frameDark, { bevel: 0.004 }), 0, glassH / 2 - sfT / 2, 0)));
    sfGrp.add(nm('slideFrameBot', at(rbox(slideW, sfT, 0.026, mats.frameDark, { bevel: 0.004 }), 0, -glassH / 2 + sfT / 2, 0)));
    sfGrp.add(nm('slideFrameL', at(rbox(sfT, glassH - sfT * 2, 0.026, mats.frameDark, { bevel: 0.004 }), -slideW / 2 + sfT / 2, 0, 0)));
    sfGrp.add(nm('slideFrameR', at(rbox(sfT, glassH - sfT * 2, 0.026, mats.frameDark, { bevel: 0.004 }), slideW / 2 - sfT / 2, 0, 0)));
    // Pegangan geser kecil di sisi kanan daun loket
    sfGrp.add(nm('slideHandle', at(rbox(0.018, 0.14, 0.036, mats.stainless, { bevel: 0.004 }), slideW / 2 - 0.045, -0.05, 0.012)));
    mergeStaticByMaterial(sfGrp, 'slidingFrame', { recursive: true });
    slidingGroup.add(sfGrp);
    slidingGroup.add(nm('slidingGlass', rbox(slideW - sfT * 2, glassH - sfT * 2, 0.012, mats.glass, { bevel: 0 })));
    root.add(slidingGroup);

    return { slidingGroup, slideBaseX: halfSpan / 2, slideMax };
  };

  // Helper membangun 1 dinding berbukaan pintu ayun
  const addDoorWall = (axis, sign, spanLen) => {
    const clearLen = spanLen - postW * 2;
    const offset = sign * ((axis === 'z' ? d : w) / 2 - wallT / 2);
    const sideW = Math.max(0.04, (clearLen - doorW) / 2);
    const headH = Math.max(0.06, h - (doorH + 0.04));

    const placeBox = (lenAlong, bh, cy, alongPos, mat, thick = wallT, name = 'doorSideWall') => {
      const m = axis === 'z'
        ? at(rbox(lenAlong, bh, thick, mat, BEVEL_PRESET.plate), alongPos, cy, offset)
        : at(rbox(thick, bh, lenAlong, mat, BEVEL_PRESET.plate), offset, cy, alongPos);
      staticGrp.add(nm(name, m));
    };

    // Panel dinding kiri-kanan pintu & ambang atas pintu
    for (const s of [-1, 1]) {
      const along = s * (doorW / 2 + sideW / 2);
      placeBox(sideW, h, floorY + h / 2, along, mats.panelWhite, wallT, 'doorSideWall');
      placeBox(sideW, 0.10, floorY + 0.05, along, mats.frameDark, wallT + 0.012, 'wallSkirting');
    }
    placeBox(doorW, headH, floorY + 0.04 + doorH + headH / 2, 0, mats.panelWhite, wallT, 'doorHeader');
    // Kusen 3 sisi pintu
    for (const s of [-1, 1]) {
      placeBox(0.045, doorH, innerFloorY + doorH / 2, s * (doorW / 2 - 0.022), mats.frameDark, wallT + 0.016, 'doorFrame');
    }
    placeBox(doorW, 0.045, innerFloorY + doorH - 0.022, 0, mats.frameDark, wallT + 0.016, 'doorFrameTop');

    // Pivot engsel pintu (membuka ke LUAR via rotasi Y negatif, lihat analisis tangan kanan!)
    const leafW = doorW - 0.095;
    const leafH = doorH - 0.05;
    const leafT = 0.046;
    const doorPivot = new THREE.Group();
    doorPivot.name = 'boothDoor';

    if (axis === 'z') {
      // Pintu di -Z: engsel di (+leafW/2, innerFloorY, -d/2 - 0.005), daun memanjang ke -X
      doorPivot.position.set(leafW / 2, innerFloorY, -d / 2 - 0.004);
      const leafGrp = new THREE.Group();
      // Daun bawah solid + bingkai jendela pintu + ambang atas
      const lowH = leafH * 0.50;
      const winH = leafH * 0.36;
      const topH = leafH - lowH - winH;
      leafGrp.add(nm('doorPanelBot', at(rbox(leafW, lowH, leafT, mats.panelWhite, BEVEL_PRESET.plate), -leafW / 2, lowH / 2, leafT / 2)));
      leafGrp.add(nm('doorPanelTop', at(rbox(leafW, topH, leafT, mats.panelWhite, BEVEL_PRESET.plate), -leafW / 2, lowH + winH + topH / 2, leafT / 2)));
      const stileW = 0.11;
      leafGrp.add(nm('doorStileL', at(rbox(stileW, winH, leafT, mats.panelWhite, BEVEL_PRESET.plate), -leafW + stileW / 2, lowH + winH / 2, leafT / 2)));
      leafGrp.add(nm('doorStileR', at(rbox(stileW, winH, leafT, mats.panelWhite, BEVEL_PRESET.plate), -stileW / 2, lowH + winH / 2, leafT / 2)));
      // Gagang lever luar-dalam + engsel
      leafGrp.add(nm('doorHandleOut', at(rbox(0.11, 0.024, 0.045, mats.stainless, { bevel: 0.004 }), -leafW + 0.11, 0.96, -0.022)));
      leafGrp.add(nm('doorHandleIn', at(rbox(0.11, 0.024, 0.045, mats.stainless, { bevel: 0.004 }), -leafW + 0.11, 0.96, leafT + 0.022)));
      mergeStaticByMaterial(leafGrp, 'boothDoorLeaf', { recursive: true });
      doorPivot.add(leafGrp);
      doorPivot.add(nm('doorGlass', at(rbox(leafW - stileW * 2, winH - 0.01, 0.012, mats.glass, { bevel: 0 }), -leafW / 2, lowH + winH / 2, leafT / 2)));
    } else {
      // Pintu di -X: engsel di (-w/2 - 0.004, innerFloorY, -leafW/2), daun memanjang ke +Z
      doorPivot.position.set(-w / 2 - 0.004, innerFloorY, -leafW / 2);
      const leafGrp = new THREE.Group();
      const lowH = leafH * 0.50;
      const winH = leafH * 0.36;
      const topH = leafH - lowH - winH;
      leafGrp.add(nm('doorPanelBot', at(rbox(leafT, lowH, leafW, mats.panelWhite, BEVEL_PRESET.plate), leafT / 2, lowH / 2, leafW / 2)));
      leafGrp.add(nm('doorPanelTop', at(rbox(leafT, topH, leafW, mats.panelWhite, BEVEL_PRESET.plate), leafT / 2, lowH + winH + topH / 2, leafW / 2)));
      const stileW = 0.11;
      leafGrp.add(nm('doorStileF', at(rbox(leafT, winH, stileW, mats.panelWhite, BEVEL_PRESET.plate), leafT / 2, lowH + winH / 2, leafW - stileW / 2)));
      leafGrp.add(nm('doorStileB', at(rbox(leafT, winH, stileW, mats.panelWhite, BEVEL_PRESET.plate), leafT / 2, lowH + winH / 2, stileW / 2)));
      leafGrp.add(nm('doorHandleOut', at(rbox(0.045, 0.024, 0.11, mats.stainless, { bevel: 0.004 }), -0.022, 0.96, leafW - 0.11)));
      leafGrp.add(nm('doorHandleIn', at(rbox(0.045, 0.024, 0.11, mats.stainless, { bevel: 0.004 }), leafT + 0.022, 0.96, leafW - 0.11)));
      mergeStaticByMaterial(leafGrp, 'boothDoorLeaf', { recursive: true });
      doorPivot.add(leafGrp);
      doorPivot.add(nm('doorGlass', at(rbox(0.012, winH - 0.01, leafW - stileW * 2, mats.glass, { bevel: 0 }), leafT / 2, lowH + winH / 2, leafW / 2)));
    }
    root.add(doorPivot);
    return doorPivot;
  };

  // Bangun keempat dinding sesuai letak pintu
  const slider = addWindowWall('z', 1, w, true); // depan +Z selalu jendela loket geser
  let doorPivot;
  if (doorSide === 'back') {
    doorPivot = addDoorWall('z', -1, w);
    addWindowWall('x', 1, d, false);
    addWindowWall('x', -1, d, false);
  } else {
    addWindowWall('z', -1, w, false);
    addWindowWall('x', 1, d, false);
    doorPivot = addDoorWall('x', -1, d);
  }

  mergeStaticByMaterial(staticGrp, 'cabinStatic', { recursive: true });
  root.add(staticGrp);

  return {
    cabinGroup: root,
    doorPivot,
    slidingGroup: slider.slidingGroup,
    slideBaseX: slider.slideBaseX,
    slideMax: slider.slideMax,
    innerFloorY,
    ceilingY,
  };
}
