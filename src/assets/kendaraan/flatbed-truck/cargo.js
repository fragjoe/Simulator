// Muatan palet karung 50 kg & jumbo bag 1 t (FIBC) + sabuk pengikat ratchet (tie-down straps)
// untuk aset FT Truk Flatbed & Palet Karung (📐 spek/flatbed-truck.md).
// Deterministik 100% (createRng, tanpa Math.random/Date.now).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  tube,
  BEVEL_PRESET,
  at,
  nm,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createRng } from '../../../core/rng.js';

// Bangun 1 palet kayu standar pelabuhan (alas tepat di y = 0, puncak di y = 0.13 m).
function addWoodenPallet(group, cx, yBase, cz, lenX, widZ, matWood) {
  const runnerH = 0.085;
  const boardT = 0.022;
  // 3 balok penopang memanjang (stringers) + papan bawah
  for (const dz of [-widZ * 0.44, 0, +widZ * 0.44]) {
    group.add(nm('palletStringer', at(rbox(lenX, runnerH, 0.075, matWood, { bevel: 0.004, seg: 1 }), cx, yBase + boardT + runnerH * 0.5, cz + dz)));
  }
  for (const dx of [-lenX * 0.42, 0, +lenX * 0.42]) {
    group.add(nm('palletBottomBoard', at(rbox(0.12, boardT, widZ, matWood, { bevel: 0.003, seg: 1 }), cx + dx, yBase + boardT * 0.5, cz)));
  }
  // 5 papan atas palet
  const topY = yBase + boardT + runnerH + boardT * 0.5;
  for (let i = 0; i < 5; i++) {
    const dx = THREE.MathUtils.lerp(-lenX * 0.42, +lenX * 0.42, i / 4);
    group.add(nm('palletTopBoard', at(rbox(0.145, boardT, widZ, matWood, { bevel: 0.003, seg: 1 }), cx + dx, topY, cz)));
  }
  return boardT * 2 + runnerH; // 0.129 m
}

// Bangun tumpukan 4 lapis karung biji PP 50 kg (16 karung/palet, susunan silang rapi & menggelembung).
function addSackStack50kg(group, cx, yPalTop, cz, lenX, widZ, mats, rng) {
  const layers = 4;
  const sackH = 0.205;
  const halfX = lenX * 0.46;
  const halfZ = widZ * 0.46;

  for (let ly = 0; ly < layers; ly++) {
    const yMid = yPalTop + sackH * 0.5 + ly * (sackH - 0.006);
    const alt = ly % 2 === 1;
    // Tiap lapis: 4 karung (2×2 berselang orientasi antar lapis agar saling mengunci seperti palet nyata)
    for (let ix = 0; ix < 2; ix++) {
      for (let iz = 0; iz < 2; iz++) {
        const jx = (rng() - 0.5) * 0.012;
        const jz = (rng() - 0.5) * 0.012;
        const sx = cx + (ix === 0 ? -halfX * 0.5 : +halfX * 0.5) + jx;
        const sz = cz + (iz === 0 ? -halfZ * 0.5 : +halfZ * 0.5) + jz;
        const swX = (alt ? halfX * 0.94 : halfX * 0.96);
        const swZ = (alt ? halfZ * 0.96 : halfZ * 0.94);
        const sack = rbox(swX, sackH, swZ, mats.sack, { bevel: 0.055, seg: 1 });
        sack.rotation.y = (rng() - 0.5) * 0.04;
        group.add(nm('grainSack50kg', at(sack, sx, yMid, sz)));
      }
    }
  }
  return yPalTop + layers * (sackH - 0.006) + 0.006;
}

// Bangun 1 jumbo bag FIBC 1.000 kg (0,92 × 0,92 × 1,04 m) + corong isi atas + 4 loop angkat sudut.
function addJumboBag1t(group, cx, yPalTop, cz, lenX, widZ, mats, rng) {
  const bw = Math.min(0.92, lenX * 0.88);
  const bd = Math.min(0.92, widZ * 0.92);
  const bh = 1.02;
  const jx = (rng() - 0.5) * 0.014;
  const jz = (rng() - 0.5) * 0.014;
  const x = cx + jx;
  const z = cz + jz;

  // Badan jumbo bag membulat lembut (bevel besar seperti karung curah terisi penuh)
  group.add(nm('jumboBagBody', at(rbox(bw, bh, bd, mats.sack, { bevel: 0.14, seg: 1 }), x, yPalTop + bh * 0.5, z)));
  // Kerah corong pengisi di puncak karung + ikatan tali
  group.add(nm('jumboBagSpout', at(cyl(0.13, 0.16, 0.10, mats.sack), x, yPalTop + bh + 0.04, z)));
  group.add(nm('jumboBagTie', at(cyl(0.14, 0.14, 0.025, mats.strap), x, yPalTop + bh + 0.05, z)));

  // 4 loop angkat (corner lifting loops) kuning/oranye di keempat sudut atas
  const ox = bw * 0.36;
  const oz = bd * 0.36;
  const yTop = yPalTop + bh - 0.03;
  for (const sx of [-1, +1]) {
    for (const sz of [-1, +1]) {
      const p0 = new THREE.Vector3(x + sx * (ox - 0.07), yTop, z + sz * oz);
      const p1 = new THREE.Vector3(x + sx * ox, yTop + 0.15, z + sz * oz);
      const p2 = new THREE.Vector3(x + sx * ox, yTop, z + sz * (oz - 0.07));
      const loopCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
      group.add(nm('jumboBagLoop', tube(loopCurve, 0.016, mats.strap, 12)));
    }
  }
  return yPalTop + bh;
}

// Bangun sabuk pengikat melintang (ratchet tie-down strap) mengait ke D-ring tepi dek atas tanpa tembus baja/pagar.
function addTieDownStrap(group, rowX, deckY, deckW, cargoOuterZ, cargoTopY, mats) {
  const hw = deckW * 0.5;
  const anchorZ = hw - 0.065; // di atas bibir dalam deckSideChannel, 100% di dalam pagar samping & 0 tembus dek!
  const anchorY = deckY + 0.028;
  const sideZ = cargoOuterZ + 0.024; // +2,4 cm bersih di luar permukaan karung (0 tembus!)
  const topY = cargoTopY + 0.024;    // +2,4 cm bersih di atas puncak karung!
  const strapW = 0.055;
  const strapT = 0.012;

  // 1. Bagian atas melintang penuh dari -sideZ ke +sideZ
  group.add(nm('tieDownStrapTop', at(rbox(strapW, strapT, sideZ * 2 + 0.01, mats.strap, { bevel: 0.002, seg: 1 }), rowX, topY, 0)));

  // 2. Pelindung sudut (edge protector) hitam di kedua bahu atas muatan + D-ring kait di tepi dek
  for (const sz of [-1, +1]) {
    group.add(nm('strapCornerGuard', at(rbox(0.085, 0.075, 0.075, M.darkSteel, BEVEL_PRESET.plate), rowX, topY - 0.02, sz * (sideZ - 0.015))));
    group.add(nm('tieDownAnchor', at(rbox(0.075, 0.036, 0.052, M.darkSteel, BEVEL_PRESET.plate), rowX, deckY + 0.016, sz * anchorZ)));
  }

  // 3. Kaki sabuk kiri (-Z) & kanan (+Z) turun halus dari bahu muatan ke D-ring tepi dek (di atas deckY, 0 tembus!)
  for (const sz of [-1, +1]) {
    const zA = sz * sideZ;
    const yA = topY;
    const zB = sz * anchorZ;
    const yB = anchorY;
    const dz = zB - zA;
    const dy = yB - yA;
    const len = Math.hypot(dz, dy);
    const seg = rbox(strapW, len, strapT, mats.strap, { bevel: 0.002, seg: 1 });
    seg.position.set(rowX, (yA + yB) * 0.5, (zA + zB) * 0.5);
    seg.rotation.x = Math.atan2(dz, -dy);
    group.add(nm('tieDownStrapSide', seg));
  }

  // 4. Mekanisme ratchet baja pengencang menempel tepat pada garis sabuk sisi kanan (+Z) di atas dek
  const ratchetY = deckY + 0.28;
  const ratchetU = (topY - ratchetY) / (topY - anchorY);
  const ratchetZ = THREE.MathUtils.lerp(sideZ, anchorZ, ratchetU) + 0.012;
  const ratchetMesh = rbox(0.07, 0.14, 0.048, M.darkSteel, BEVEL_PRESET.plate);
  ratchetMesh.rotation.x = Math.atan2(anchorZ - sideZ, topY - anchorY);
  group.add(nm('tieDownRatchet', at(ratchetMesh, rowX, ratchetY, ratchetZ)));
}

// Bangun seluruh baris palet karung / jumbo bag + tie-down strap, diurutkan dari depan (+X) ke belakang (-X).
export function buildPalletCargo(parent, spec, deckBounds, mats, { cargoKind = 'karung50kg' } = {}) {
  const { lx0, lx1, deckW, deckHeight } = deckBounds;
  const isJumbo = cargoKind === 'jumboBag1t';
  const rowCount = isJumbo ? spec.jumboRows : spec.palletRows;
  const rng = createRng(isJumbo ? 3402 : 3401);

  const usableX0 = lx0 + 0.24;
  const usableX1 = lx1 - 0.26; // bersih di belakang headboard & gusset
  const spanX = usableX1 - usableX0;
  const pitchX = spanX / rowCount;
  const palLenX = Math.min(1.12, pitchX - 0.06);
  const palWidZ = Math.min(1.00, (deckW - 0.36) * 0.5);
  const colZ = palWidZ * 0.5 + 0.05; // 2 kolom palet simetris kiri (-Z) & kanan (+Z)
  const cargoOuterZ = colZ + palWidZ * 0.5;

  const cargoRoot = new THREE.Group();
  cargoRoot.name = 'palletCargo';
  const rowGroups = [];

  for (let r = 0; r < rowCount; r++) {
    // Baris 0 di paling depan (dekat headboard, +X), bertambah mundur ke belakang (-X) saat cargoLoad naik!
    const rowX = usableX1 - pitchX * (r + 0.5);
    const rowG = new THREE.Group();
    rowG.name = `cargoRow_${r + 1}`;
    let maxTopY = deckHeight + 0.95;

    for (const sz of [-1, +1]) {
      const cz = sz * colZ;
      const palH = addWoodenPallet(rowG, rowX, deckHeight, cz, palLenX, palWidZ, mats.palletWood);
      const topY = isJumbo
        ? addJumboBag1t(rowG, rowX, deckHeight + palH, cz, palLenX, palWidZ, mats, rng)
        : addSackStack50kg(rowG, rowX, deckHeight + palH, cz, palLenX, palWidZ, mats, rng);
      if (topY > maxTopY) maxTopY = topY;
    }

    // Sabuk tie-down strap melintang mengikat setiap baris palet (memeluk sisi luar tanpa tembus)
    addTieDownStrap(rowG, rowX, deckHeight, deckW, cargoOuterZ, maxTopY, mats);

    mergeStaticByMaterial(rowG, `palletCargoRow_${r + 1}`);
    cargoRoot.add(rowG);
    rowGroups.push(rowG);
  }

  parent.add(cargoRoot);

  const applyCargoLoad = (frac) => {
    const t = THREE.MathUtils.clamp(frac, 0, 1);
    const visibleCount = Math.round(t * rowGroups.length);
    for (let i = 0; i < rowGroups.length; i++) {
      rowGroups[i].visible = i < visibleCount;
    }
  };
  applyCargoLoad(1);

  return { cargoRoot, rowGroups, applyCargoLoad, rowCount };
}
