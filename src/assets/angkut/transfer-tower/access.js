// Submodul akses inspeksi: platform berkisi, tiang penopang tangga dari tanah y = 0,
// tangga panjat menapak y = 0, kurungan pengaman huruf C (K3/OSHA), & pintu inspeksi berengsel
// untuk aset X Menara Transfer Conveyor.
// Sumber: 📐 standar K3 tangga industri & spek menara transfer (R-MATE-01, R-MATE-02, R-FORM-01).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  BEVEL_PRESET,
  rbox,
  cyl,
  tube,
  pipeBetween,
  at,
  nm,
  pivot,
  decal,
  canvasTexture,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createLadder } from '../../../komponen/ladder.js';

const PI = Math.PI;
const DEG = PI / 180;

function makeWarningTex() {
  if (typeof document === 'undefined') return null;
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#dfa60c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b1d20';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#1b1d20';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRANSFER', w / 2, 54);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('PERIKSA KATUP', w / 2, 92);
  });
}

// Tambah pagar pengaman standar tinggi 1,05 m (rel atas, tengah, dan toeboard) sepanjang titik 2D [x, z]
function addRailingLoop(parent, pts, yBase, mat) {
  const railH = 1.05;
  const midH = 0.54;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    parent.add(nm('railPost', at(cyl(0.022, 0.022, railH, mat), x, yBase + railH / 2, z)));
    if (i < pts.length - 1) {
      const [nx, nz] = pts[i + 1];
      parent.add(pipeBetween(new THREE.Vector3(x, yBase + railH, z), new THREE.Vector3(nx, yBase + railH, nz), 0.022, mat, 'topRail'));
      parent.add(pipeBetween(new THREE.Vector3(x, yBase + midH, z), new THREE.Vector3(nx, yBase + midH, nz), 0.018, mat, 'midRail'));
      const segLen = Math.hypot(nx - x, nz - z);
      if (segLen > 0.05) {
        const toe = rbox(segLen, 0.12, 0.018, mat, BEVEL_PRESET.plate);
        toe.position.set((x + nx) / 2, yBase + 0.06, (z + nz) / 2);
        toe.rotation.y = -Math.atan2(nz - z, nx - x);
        parent.add(nm('toeBoard', toe));
      }
    }
  }
}

export function buildAccessAndDoor(R, ctx, mats) {
  const { W, hw, hd, platformY, dLeft, dRight, dBot, dTop } = ctx;
  const { wallMat, frameMat, accentMat } = mats;

  const accessGrp = new THREE.Group();
  accessGrp.name = 'accessSystem';
  const platDepth = 1.05;
  const platW = W + 0.20;
  const platZ = hd + platDepth / 2;

  // 1. Lantai kisi platform + balok & penyangga siku ke dinding menara
  accessGrp.add(nm('platformDeck', at(rbox(platW, 0.06, platDepth, M.grating, BEVEL_PRESET.plate), 0, platformY - 0.03, platZ)));
  for (const sx of [-1, 1]) {
    const bx = sx * (hw - 0.16);
    accessGrp.add(nm('girtBeam', at(rbox(0.10, 0.12, platDepth, frameMat, BEVEL_PRESET.steel), bx, platformY - 0.12, platZ)));
    accessGrp.add(pipeBetween(
      new THREE.Vector3(bx, platformY - 0.88, hd),
      new THREE.Vector3(bx, platformY - 0.10, hd + platDepth - 0.08),
      0.04, frameMat, 'diagBrace'
    ));
  }

  // 2. Pagar pengaman di 3 sisi luar platform (sisakan celah masuk tangga di sisi kanan +X)
  const ladderX = hw - 0.36;
  const ladderGapL = ladderX - 0.32;
  const outerZ = hd + platDepth - 0.04;
  addRailingLoop(accessGrp, [
    [-platW / 2 + 0.04, hd + 0.04],
    [-platW / 2 + 0.04, outerZ],
    [ladderGapL, outerZ],
  ], platformY, accentMat);
  addRailingLoop(accessGrp, [
    [platW / 2 - 0.04, outerZ],
    [platW / 2 - 0.04, hd + 0.04],
  ], platformY, accentMat);

  // 3. Rangka tiang penopang tangga dari pondasi tanah y = 0 sampai bawah platform (menggantikan batang 1,13 m melayang!)
  const ladW = 0.46;
  const postZ = hd + platDepth - 0.06;
  const ladZ = hd + platDepth + 0.04;
  const postH = platformY - 0.06;
  for (const dx of [-ladW / 2, ladW / 2]) {
    const px = ladderX + dx;
    accessGrp.add(nm('ladderPad', at(rbox(0.22, 0.08, 0.22, M.concrete, BEVEL_PRESET.concrete), px, 0.04, postZ)));
    accessGrp.add(nm('ladderSupportPost', at(rbox(0.065, postH - 0.08, 0.065, frameMat, BEVEL_PRESET.steel), px, 0.08 + (postH - 0.08) / 2, postZ)));
  }
  // Pengikat melintang antar-tiang & pengaku ke dinding menara tiap ~2,2 m
  for (let y = 1.4; y < platformY - 0.5; y += 2.1) {
    accessGrp.add(pipeBetween(new THREE.Vector3(ladderX - ladW / 2, y, postZ), new THREE.Vector3(ladderX + ladW / 2, y, postZ), 0.022, frameMat, 'ladderCrossTie'));
    for (const dx of [-ladW / 2, ladW / 2]) {
      accessGrp.add(pipeBetween(new THREE.Vector3(ladderX + dx, y, hd), new THREE.Vector3(ladderX + dx, y, postZ), 0.022, frameMat, 'ladderWallBrace'));
      accessGrp.add(pipeBetween(new THREE.Vector3(ladderX + dx, y, postZ), new THREE.Vector3(ladderX + dx, y, ladZ), 0.018, frameMat, 'ladderBracket'));
    }
  }

  // 4. Tangga panjat vertikal menapak langsung ke y = 0 + plat kaki (0 melayang!)
  const ladH = platformY + 1.05;
  const ladder = createLadder(ladW, ladH, accentMat, 0.30);
  ladder.position.set(ladderX, 0, ladZ);
  accessGrp.add(ladder);
  for (const dx of [-ladW / 2, ladW / 2]) {
    accessGrp.add(nm('ladderFoot', at(rbox(0.10, 0.03, 0.14, M.darkSteel, BEVEL_PRESET.plate), ladderX + dx, 0.015, ladZ)));
  }

  // 5. Kurungan pengaman tangga berbentuk huruf C (terbuka di sisi anak tangga, menambat pas ke rel tangga!)
  if (platformY > 2.6) {
    const cageR = 0.38;
    const halfRail = ladW / 2; // 0,23 m
    const offsetZ = Math.sqrt(cageR * cageR - halfRail * halfRail); // ~0,302 m -> busur tepat berakhir di rel tangga!
    const cageCz = ladZ + offsetZ;
    const alpha = Math.asin(offsetZ / cageR);
    const hoopStart = 2.40;
    const hoopEnd = platformY + 1.05;
    const makeCHoop = (y) => {
      const pts = [];
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const a = THREE.MathUtils.lerp(-alpha, PI + alpha, i / steps);
        pts.push(new THREE.Vector3(ladderX + Math.cos(a) * cageR, y, cageCz + Math.sin(a) * cageR));
      }
      return nm('cageHoop', tube(new THREE.CatmullRomCurve3(pts), 0.016, accentMat, 22));
    };
    for (let y = hoopStart; y < hoopEnd - 0.35; y += 1.00) {
      accessGrp.add(makeCHoop(y));
    }
    accessGrp.add(makeCHoop(hoopEnd)); // cincin puncak sejajar rel atas pagar platform
    const strapH = hoopEnd - hoopStart;
    for (const ang of [35 * DEG, 90 * DEG, 145 * DEG]) {
      const sx = ladderX + Math.cos(ang) * cageR;
      const sz = cageCz + Math.sin(ang) * cageR;
      accessGrp.add(nm('cageStrap', at(cyl(0.014, 0.014, strapH, accentMat), sx, hoopStart + strapH / 2, sz)));
    }
  }

  mergeStaticByMaterial(accessGrp, 'accessSystem', { recursive: true });
  R.add(accessGrp);

  // 6. Joint Pintu Inspeksi berengsel (membuka ke LUAR kiri di atas platform, bebas katup & corong!)
  const doorW = dRight - dLeft;
  const doorPivot = pivot('serviceDoorPivot', dLeft + 0.02, dBot, hd + 0.02);
  const actualDoorH = Math.max(1.2, dTop - dBot - 0.04);
  const doorPanel = rbox(doorW - 0.04, actualDoorH, 0.045, wallMat, BEVEL_PRESET.plate);
  doorPanel.position.set(doorW / 2 - 0.02, actualDoorH / 2 + 0.02, 0);
  doorPivot.add(nm('serviceDoorPanel', doorPanel));
  for (const hf of [0.18, 0.50, 0.82]) {
    doorPivot.add(nm('doorHinge', at(cyl(0.014, 0.014, 0.09, M.darkSteel), 0, actualDoorH * hf, 0.022)));
  }
  doorPivot.add(nm('doorHandle', at(rbox(0.036, 0.20, 0.065, M.darkSteel, BEVEL_PRESET.plate), doorW - 0.13, actualDoorH * 0.48, 0.045)));
  const warnTex = makeWarningTex();
  if (warnTex) {
    const sign = decal(0.44, 0.22, warnTex, { transparent: false });
    sign.position.set(doorW / 2 - 0.02, actualDoorH * 0.68, 0.028);
    doorPivot.add(nm('warningSign', sign));
  }
  R.add(doorPivot);

  return { doorPivot };
}
