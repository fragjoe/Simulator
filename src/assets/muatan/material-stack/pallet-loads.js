// Submodul muatan berbasis palet kayu Euro/ISO (1,20 × 1,00 × 0,15 m, 📐 selaras FL & FT).
// Varian: blocks (batako beton), palletBoxes (kardus), palletTotes (kotak plastik),
// palletWrap (stretch wrap), emptyPallets (tumpukan palet kosong).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, at, nm, decal, mergeStaticByMaterial } from '../../../core/helpers.js';

export const PALLET = {
  lenX: 1.20, // 📐 standar palet industri Euro/ISO 1,20 × 1,00 m
  widZ: 1.00,
  h: 0.15,
  boardH: 0.022,
};

// Bangun 1 palet kayu standar duduk di y = baseY, berpusat di (cx, cz).
export function addWoodenPallet(parent, mats, cx = 0, baseY = 0, cz = 0, yaw = 0) {
  const { lenX, widZ, h, boardH } = PALLET;
  const stringerH = h - boardH * 2; // 0,106 m rongga masuk garpu forklift
  const g = new THREE.Group();
  g.position.set(cx, baseY, cz);
  g.rotation.y = yaw;

  // 3 balok pemikul (stringer) sejajar Z agar garpu bisa masuk dari sisi ±Z (depan/belakang)
  for (const sx of [-lenX * 0.44, 0, lenX * 0.44]) {
    g.add(at(nm('palletStringer', rbox(0.085, stringerH, widZ, mats.palletWood, { bevel: 0.004, seg: 1 })),
      sx, boardH + stringerH * 0.5, 0));
  }
  // 5 papan dek atas melintang X
  for (let i = 0; i < 5; i++) {
    const bz = THREE.MathUtils.lerp(-widZ * 0.42, widZ * 0.42, i / 4);
    g.add(at(nm('palletTopBoard', rbox(lenX, boardH, 0.14, mats.palletWood, { bevel: 0.004, seg: 1 })),
      0, h - boardH * 0.5, bz));
  }
  // 3 papan alas bawah melintang X
  for (const bz of [-widZ * 0.42, 0, widZ * 0.42]) {
    g.add(at(nm('palletBotBoard', rbox(lenX, boardH, 0.125, mats.palletWood, { bevel: 0.004, seg: 1 })),
      0, boardH * 0.5, bz));
  }
  parent.add(g);
  return baseY + h;
}

// Bangun 1 kotak kardus bergelombang dengan lakban atas & label pengiriman halus.
function addCarton(parent, mats, x, baseY, z, w, h, d, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.rotation.y = yaw;
  g.add(at(nm('cardboardBox', rbox(w, h, d, mats.cardboard, { bevel: 0.008, seg: 1 })), 0, h * 0.5, 0));
  // Lakban penutup lipatan atas & tepi samping atas
  g.add(at(nm('boxTape', rbox(w + 0.004, 0.004, 0.055, mats.tape, { bevel: 0.001, seg: 1 })), 0, h + 0.001, 0));
  for (const sx of [-1, 1]) {
    g.add(at(nm('boxTape', rbox(0.004, 0.07, 0.055, mats.tape, { bevel: 0.001, seg: 1 })), sx * (w * 0.5 + 0.001), h - 0.032, 0));
  }
  parent.add(g);
}

// Bangun 1 kotak plastik industri (tote) dengan bibir penguat atas & pegangan samping.
function addTote(parent, mats, x, baseY, z, w, h, d, bodyMat) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.add(at(nm('plasticTote', rbox(w - 0.02, h - 0.035, d - 0.02, bodyMat, { bevel: 0.01, seg: 1 })), 0, (h - 0.035) * 0.5, 0));
  // Bibir keliling atas penguat susun (stacking rim)
  g.add(at(nm('toteRim', rbox(w, 0.04, d, mats.toteTrim, { bevel: 0.007, seg: 1 })), 0, h - 0.02, 0));
  // Pegangan timbul kecil di sisi depan-belakang
  for (const sz of [-1, 1]) {
    g.add(at(nm('toteHandle', rbox(0.11, 0.028, 0.016, M.darkSteel, { bevel: 0.004, seg: 1 })), 0, h - 0.068, sz * (d * 0.5 - 0.004)));
  }
  parent.add(g);
}

// 1. Batako / Blok Beton di atas 2 palet berdampingan + pita strapping baja (📐 adaptasi Portacaba blocks).
export function buildBlocksStack(parent, mats, rng, layers = 4) {
  const staticG = new THREE.Group();
  staticG.name = 'blocksStackStatic';
  const nLayers = THREE.MathUtils.clamp(Math.round(layers), 2, 5);
  const bw = 0.36; // 📐 blok beton industri 36×19×19 cm
  const bh = 0.19;
  const bd = 0.19;
  const gap = 0.012;

  for (const px of [-0.66, 0.66]) {
    const topY = addWoodenPallet(staticG, mats, px, 0, 0, 0);
    const localLayers = Math.max(2, nLayers - (px > 0 && rng() < 0.35 ? 1 : 0));
    for (let c = 0; c < localLayers; c++) {
      const y = topY + c * bh;
      // Susun 3 kolom X × 4 baris Z (pola bergeser selang-seling)
      for (let ix = 0; ix < 3; ix++) {
        for (let iz = 0; iz < 4; iz++) {
          const bx = px + (ix - 1) * (bw + gap);
          const bz = (iz - 1.5) * (bd + gap + 0.02);
          const jx = (rng() - 0.5) * 0.006;
          const jz = (rng() - 0.5) * 0.006;
          const bMat = (ix + iz + c) % 3 === 0 ? M.concreteDk : M.concrete;
          staticG.add(at(nm('concreteBlock', rbox(bw, bh - 0.004, bd, bMat, { bevel: 0.008, seg: 1 })),
            bx + jx, y + (bh - 0.004) * 0.5, bz + jz));
        }
      }
    }
    // 2 pita strapping pengikat vertikal + pelindung sudut atas
    const stackH = localLayers * bh;
    const strapW = 3 * (bw + gap);
    const strapD = 4 * (bd + gap + 0.02) - 0.01;
    for (const sx of [-0.30, 0.30]) {
      const xPos = px + sx;
      // Pita atas + 2 sisi depan-belakang (tidak memotong blok)
      staticG.add(at(nm('strappingBand', rbox(0.022, 0.008, strapD + 0.016, mats.strap, { bevel: 0.001, seg: 1 })),
        xPos, topY + stackH + 0.003, 0));
      for (const sz of [-1, 1]) {
        staticG.add(at(nm('strappingBand', rbox(0.022, stackH + 0.02, 0.008, mats.strap, { bevel: 0.001, seg: 1 })),
          xPos, topY + stackH * 0.5, sz * (strapD * 0.5 + 0.005)));
      }
    }
    // Pelindung sudut kardus/plastik di 4 tepi atas tumpukan
    for (const sz of [-1, 1]) {
      staticG.add(at(nm('edgeProtector', rbox(strapW * 0.96, 0.045, 0.045, mats.safetyBlue, { bevel: 0.005, seg: 1 })),
        px, topY + stackH - 0.012, sz * (strapD * 0.5 - 0.01)));
    }
  }

  mergeStaticByMaterial(staticG, 'blocksStack', { recursive: true });
  parent.add(staticG);
  return { totalH: PALLET.h + nLayers * bh + 0.02, widthX: 2.52, depthZ: PALLET.widZ };
}

// 2. Palet Kardus Ekspor (📐 adaptasi Portacaba pallet-boxes, skala 1:1 m).
export function buildPalletBoxes(parent, mats, rng, layers = 3) {
  const staticG = new THREE.Group();
  staticG.name = 'palletBoxesStatic';
  const nLayers = THREE.MathUtils.clamp(Math.round(layers), 2, 4);
  const topY = addWoodenPallet(staticG, mats, 0, 0, 0, 0);
  const bw = 0.54;
  const bh = 0.36;
  const bd = 0.45;

  for (let c = 0; c < nLayers; c++) {
    const y = topY + c * bh;
    for (let ix = 0; ix < 2; ix++) {
      for (let iz = 0; iz < 2; iz++) {
        // Sisakan 1 kotak kadang hilang di lapis paling atas agar tampak natural
        if (c === nLayers - 1 && ix === 1 && iz === 1 && rng() < 0.45) continue;
        const x = (ix - 0.5) * (bw + 0.02) + (rng() - 0.5) * 0.01;
        const z = (iz - 0.5) * (bd + 0.02) + (rng() - 0.5) * 0.01;
        const yaw = (rng() - 0.5) * 0.035;
        addCarton(staticG, mats, x, y, z, bw, bh - 0.003, bd, yaw);
      }
    }
  }

  mergeStaticByMaterial(staticG, 'palletBoxes', { recursive: true });
  parent.add(staticG);
  return { totalH: topY + nLayers * bh, widthX: PALLET.lenX, depthZ: PALLET.widZ };
}

// 3. Palet Kotak Plastik Industri / Totes (📐 adaptasi Portacaba pallet-totes).
export function buildPalletTotes(parent, mats, rng, layers = 3) {
  const staticG = new THREE.Group();
  staticG.name = 'palletTotesStatic';
  const nLayers = THREE.MathUtils.clamp(Math.round(layers), 2, 4);
  const topY = addWoodenPallet(staticG, mats, 0, 0, 0, 0);
  const tw = 0.37;
  const th = 0.28;
  const td = 0.46;

  for (let c = 0; c < nLayers; c++) {
    const y = topY + c * th;
    for (let ix = 0; ix < 3; ix++) {
      for (let iz = 0; iz < 2; iz++) {
        const x = (ix - 1) * (tw + 0.014);
        const z = (iz - 0.5) * (td + 0.016);
        const mat = (ix + iz + c) % 4 === 0 ? mats.toteAlt : mats.toteBlue;
        addTote(staticG, mats, x, y, z, tw, th - 0.002, td, mat);
      }
    }
  }

  mergeStaticByMaterial(staticG, 'palletTotes', { recursive: true });
  parent.add(staticG);
  return { totalH: topY + nLayers * th, widthX: PALLET.lenX, depthZ: PALLET.widZ };
}

// 4. Palet Stretch Wrap berlabel pengiriman (📐 adaptasi Portacaba pallet-wrap).
export function buildPalletWrap(parent, mats, _rng, layers = 3) {
  const staticG = new THREE.Group();
  staticG.name = 'palletWrapStatic';
  const nLayers = THREE.MathUtils.clamp(Math.round(layers), 2, 4);
  const topY = addWoodenPallet(staticG, mats, 0, 0, 0, 0);
  const wrapW = 1.12;
  const wrapD = 0.94;
  const wrapH = nLayers * 0.36;

  // Badan bungkusan film stretch wrap membulat halus di sudut
  staticG.add(at(nm('stretchWrapBody', rbox(wrapW, wrapH, wrapD, mats.wrapFilm, { bevel: 0.055, seg: 2 })),
    0, topY + wrapH * 0.5, 0));

  // Pita gulungan plastik melingkar (efek tumpang-tindih lapisan wrap)
  const bands = nLayers * 2;
  for (let k = 1; k < bands; k++) {
    const y = topY + (k / bands) * wrapH;
    staticG.add(at(nm('stretchWrapBand', rbox(wrapW + 0.012, 0.022, wrapD + 0.012, mats.wrapBand, { bevel: 0.008, seg: 1 })),
      0, y, 0));
  }

  // Lembar pelindung atas (top cap sheet)
  staticG.add(at(nm('wrapTopCap', rbox(wrapW + 0.014, 0.018, wrapD + 0.014, mats.wrapCap, { bevel: 0.006, seg: 1 })),
    0, topY + wrapH + 0.006, 0));

  mergeStaticByMaterial(staticG, 'palletWrap', { recursive: true });
  parent.add(staticG);

  // Label pengiriman / FRAGILE di sisi depan (+Z) & belakang (-Z)
  if (mats.wrapLabelTex) {
    const labelW = 0.42;
    const labelH = 0.24;
    const labelY = topY + wrapH * 0.62;
    const fLabel = nm('shippingLabel', decal(labelW, labelH, mats.wrapLabelTex, { transparent: false }));
    fLabel.position.set(0, labelY, wrapD * 0.5 + 0.008);
    parent.add(fLabel);

    const bLabel = nm('shippingLabelBack', decal(labelW, labelH, mats.wrapLabelTex, { transparent: false }));
    bLabel.position.set(0, labelY, -wrapD * 0.5 - 0.008);
    bLabel.rotation.y = Math.PI;
    parent.add(bLabel);
  }

  return { totalH: topY + wrapH + 0.015, widthX: PALLET.lenX, depthZ: PALLET.widZ };
}

// 5. Tumpukan Palet Kayu Kosong (5–8 palet bertumpuk rapi sedikit acak via seed).
export function buildEmptyPallets(parent, mats, rng, layers = 3) {
  const staticG = new THREE.Group();
  staticG.name = 'emptyPalletsStatic';
  const count = THREE.MathUtils.clamp(Math.round(layers) + 3, 4, 8);

  for (let k = 0; k < count; k++) {
    const ox = k === 0 ? 0 : (rng() - 0.5) * 0.045;
    const oz = k === 0 ? 0 : (rng() - 0.5) * 0.035;
    const yaw = k === 0 ? 0 : (rng() - 0.5) * 0.055;
    addWoodenPallet(staticG, mats, ox, k * PALLET.h, oz, yaw);
  }

  mergeStaticByMaterial(staticG, 'emptyPallets', { recursive: true });
  parent.add(staticG);
  return { totalH: count * PALLET.h, widthX: PALLET.lenX + 0.08, depthZ: PALLET.widZ + 0.08 };
}
