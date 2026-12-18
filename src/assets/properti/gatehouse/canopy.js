// Modul kanopi portal baja 12,40 x 5,60 m (tinggi bebas 5,20 m, puncak 6,40 m) + CCTV (GH Gatehouse).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BEVEL_PRESET, rbox, cyl, ibeam, gussetPlate,
  at, nm, canvasTexture, decal, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';

// Tekstur papan nama terminal pada fasia kanopi (tanpa file gambar luar).
function makeSignBannerTex(accentHex) {
  if (typeof document === 'undefined') return null;
  return canvasTexture(1024, 192, (ctx, w, h) => {
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#edf0f2';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#f5f7fa';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TERMINAL CURAH KERING', w / 2, h * 0.46);
    ctx.fillStyle = '#dce4ee';
    ctx.font = '600 28px sans-serif';
    ctx.fillText('GERBANG UTAMA  •  ISPS SECURITY GATE', w / 2, h * 0.78);
  });
}

// Tekstur rambu batas tinggi bebas "MAKS 5,0 m" di atas tiap lajur.
function makeClearanceSignTex() {
  if (typeof document === 'undefined') return null;
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c92a2a';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1b1e23';
    ctx.font = 'bold 62px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('5,0 m', w / 2, h * 0.52);
    // Segitiga atas-bawah tanda tinggi bebas
    ctx.beginPath();
    ctx.moveTo(w / 2, 34);
    ctx.lineTo(w / 2 - 22, 62);
    ctx.lineTo(w / 2 + 22, 62);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w / 2, h - 34);
    ctx.lineTo(w / 2 - 22, h - 62);
    ctx.lineTo(w / 2 + 22, h - 62);
    ctx.closePath();
    ctx.fill();
  });
}

// Bangun kanopi portal baja (standar 12,40 m atau 6-lajur 29,00 m) x 5,60 m, tinggi bebas 5,20 m, puncak 6,40 m.
export function buildCanopy(mats, accentHex, layout = null) {
  const canopyGrp = new THREE.Group();
  canopyGrp.name = 'gateCanopy';

  const spanZ = layout?.canopySpanZ ?? 12.40;
  const outerZ = layout?.outerPillarZ ?? 5.90;
  const splitterZs = layout?.splitterZs ?? [];
  const laneOffsets = layout?.laneOffsets ?? [3.40];
  const allLaneZs = [...laneOffsets.map((z) => -z), ...laneOffsets];
  const lenX = 5.60;
  const clearY = 5.20;
  const topY = 6.40;
  const fasciaH = topY - clearY; // 1,20 m
  const colX = 2.10;

  const staticGrp = new THREE.Group();
  staticGrp.name = 'canopyStructure';

  // 1. 4 Tiang utama tepi luar (z = ±5,90 m, x = ±2,10 m) menapak tepat di y = 0
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * colX;
      const pz = sz * outerZ;
      // Pelat dasar + pondasi pendek duduk di y = 0 (inner edge z = 5,58 > 5,50 lajur bersih)
      staticGrp.add(nm('pillarPlinth', at(rbox(0.68, 0.20, 0.64, mats.concrete, BEVEL_PRESET.concrete), px, 0.10, pz)));
      staticGrp.add(nm('pillarBasePlate', at(rbox(0.56, 0.04, 0.54, mats.darkSteel, BEVEL_PRESET.steel), px, 0.22, pz)));
      // 4 Baut angkur di sudut pelat dasar
      for (const ax of [-0.21, 0.21]) {
        for (const az of [-0.20, 0.20]) {
          staticGrp.add(at(createAnchorBolt(0.018, 0.045, mats.steel), px + ax, 0.24, pz + az));
        }
      }
      // Batang tiang baja H-beam 0,34 x 0,34 m dari y = 0,24 sampai 5,20 m
      const shaftH = clearY - 0.24;
      staticGrp.add(nm('canopyPillar', at(
        ibeam(0.34, 0.34, shaftH, mats.frameDark, { axis: 'y' }),
        px, 0.24 + shaftH / 2, pz
      )));
      // Panel cladding pelindung bawah tiang (0,24..1,50 m) dengan strip kuning keselamatan
      staticGrp.add(nm('pillarGuard', at(rbox(0.42, 0.90, 0.42, mats.safetyYel, BEVEL_PRESET.steel), px, 0.69, pz)));
      staticGrp.add(nm('pillarGuardBand', at(rbox(0.43, 0.14, 0.43, mats.darkSteel, BEVEL_PRESET.plate), px, 0.69, pz)));
      // Pelat siku penguat puncak (gusset) menghadap ke tengah lajur
      const gus = gussetPlate(0.34, 0.42, 0.025, mats.frameDark);
      gus.position.set(px, clearY - 0.42, pz - sz * 0.17);
      gus.rotation.y = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
      staticGrp.add(nm('pillarGusset', gus));
    }
  }

  // Balok pengikat memanjang X antara pasang tiang luar di tiap sisi
  for (const sz of [-1, 1]) {
    staticGrp.add(nm('outerTieBeam', at(
      ibeam(0.24, 0.34, lenX - 0.60, mats.frameDark, { axis: 'x' }),
      0, clearY + 0.17, sz * outerZ
    )));
  }

  // 2. Tiang penopang pulau tengah (+ pulau pemisah pada mode 6-lajur, duduk di y = 0,18 m)
  const innerColZs = [-1.15, 1.15, ...splitterZs];
  for (const sx of [-1, 1]) {
    for (const iz of innerColZs) {
      const ix = sx * 2.10;
      const hInner = clearY - 0.18;
      staticGrp.add(nm('islandSupportCol', at(
        rbox(0.18, hInner, 0.18, mats.frameDark, BEVEL_PRESET.steel),
        ix, 0.18 + hInner / 2, iz
      )));
      staticGrp.add(nm('islandColBase', at(
        rbox(0.28, 0.04, 0.28, mats.darkSteel, BEVEL_PRESET.plate),
        ix, 0.20, iz
      )));
    }
  }

  // 3. Balok portal melintang Z & kotak fasia kanopi 12,40 x 5,60 x 1,20 m (y = 5,20..6,40 m)
  for (const sx of [-1, 1]) {
    staticGrp.add(nm('canopyMainBeam', at(
      ibeam(0.26, 0.42, spanZ - 0.20, mats.frameDark, { axis: 'z' }),
      sx * colX, clearY + 0.21, 0
    )));
  }

  // Plafon bawah (soffit) pada y = 5,20 m (rata bawah = 5,20 m tepat)
  staticGrp.add(nm('canopySoffit', at(
    rbox(lenX - 0.16, 0.08, spanZ - 0.16, mats.boothWhite, BEVEL_PRESET.plate),
    0, clearY + 0.04, 0
  )));

  // Badan utama fasia kanopi (putih industri) + lis aksen atas & bawah
  staticGrp.add(nm('canopyFascia', at(
    rbox(lenX, fasciaH - 0.34, spanZ, mats.boothWhite, BEVEL_PRESET.structural),
    0, clearY + fasciaH / 2, 0
  )));
  staticGrp.add(nm('canopyAccentTop', at(
    rbox(lenX + 0.06, 0.20, spanZ + 0.06, mats.accent, BEVEL_PRESET.steel),
    0, topY - 0.10, 0
  )));
  staticGrp.add(nm('canopyAccentBot', at(
    rbox(lenX + 0.06, 0.16, spanZ + 0.06, mats.accent, BEVEL_PRESET.steel),
    0, clearY + 0.08, 0
  )));

  // Bingkai lampu plafon LED (3 per lajur)
  const ledPos = [];
  for (const lz of allLaneZs) {
    for (const lx of [-1.70, 0, 1.70]) {
      ledPos.push([lx, lz]);
      staticGrp.add(nm('canopyLedFrame', at(
        rbox(0.96, 0.04, 0.40, mats.darkSteel, BEVEL_PRESET.plate),
        lx, clearY + 0.01, lz
      )));
    }
  }

  // 4. 2 Kamera ANPR/CCTV pada tiang kanopi luar menghadap arus kendaraan
  const cams = [
    { x: -colX - 0.28, y: 3.85, z: -outerZ + 0.24, yaw: -0.35 }, // pantau lajur masuk (-Z dari -X)
    { x: colX + 0.28, y: 3.85, z: outerZ - 0.24, yaw: Math.PI - 0.35 }, // pantau lajur keluar (+Z dari +X)
  ];
  for (const c of cams) {
    const camNode = new THREE.Group();
    camNode.position.set(c.x, c.y, c.z);
    camNode.rotation.y = c.yaw;
    camNode.add(nm('cctvBracket', at(rbox(0.06, 0.06, 0.32, mats.darkSteel, BEVEL_PRESET.plate), 0, 0, -0.14)));
    camNode.add(nm('cctvCamera', at(rbox(0.14, 0.12, 0.34, mats.boothWhite, BEVEL_PRESET.plate), 0, -0.04, 0.06)));
    camNode.add(nm('cctvVisor', at(rbox(0.16, 0.025, 0.40, mats.darkSteel, BEVEL_PRESET.plate), 0, 0.03, 0.08)));
    const lens = cyl(0.038, 0.042, 0.05, mats.darkSteel);
    lens.rotation.x = Math.PI / 2;
    camNode.add(nm('cctvLens', at(lens, 0, -0.04, 0.24)));
    staticGrp.add(camNode);
  }

  mergeStaticByMaterial(staticGrp, 'canopyStructure', { recursive: true });
  canopyGrp.add(staticGrp);

  // Panel lensa LED plafon emisif (digabung ke 1 mesh agar hemat draw call pada 6-lajur)
  const ledGeos = ledPos.map(([lx, lz]) => {
    const g = new THREE.PlaneGeometry(0.86, 0.30);
    g.rotateX(Math.PI / 2);
    g.translate(lx, clearY - 0.012, lz);
    return g;
  });
  const ledMerged = mergeGeometries(ledGeos, false);
  for (const g of ledGeos) g.dispose();
  if (ledMerged) canopyGrp.add(nm('canopyLedLens', new THREE.Mesh(ledMerged, mats.ledWhite)));

  // Papan nama terminal & rambu MAKS 5,0 m di kedua muka fasia (-X & +X)
  const bannerTex = makeSignBannerTex(accentHex);
  const clearTex = makeClearanceSignTex();
  for (const sx of [-1, 1]) {
    const faceX = sx * (lenX / 2 + 0.025);
    const rotY = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (bannerTex) {
      const sign = decal(4.60, 0.78, bannerTex, { transparent: false });
      sign.position.set(faceX, clearY + fasciaH / 2, 0);
      sign.rotation.y = rotY;
      canopyGrp.add(nm('canopySign', sign));
    }
    if (clearTex) {
      for (const lz of allLaneZs) {
        const cs = decal(0.68, 0.68, clearTex, { transparent: false });
        cs.position.set(faceX, clearY + fasciaH / 2, lz);
        cs.rotation.y = rotY;
        canopyGrp.add(nm('clearanceSign', cs));
      }
    }
  }

  return canopyGrp;
}
