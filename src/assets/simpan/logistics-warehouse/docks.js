// Submodul area Loading Dock: pintu sektional 3D nyata berbeda per tipe gudang (hub / crossDock / coldStore /
// transitShed), dock shelter, bumper karet, dock leveler, lampu high-bay, papan nomor & nama bebas halangan,
// serta unit pendingin atap Cold Store berdetail lengkap (louver, wire-guard kipas, pipa refrigeran, panel kontrol).
import * as THREE from 'three';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import {
  rbox, cyl, pipeBetween, BEVEL_PRESET, at, nm, decal, canvasTexture, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { roofTopAt } from './structure.js';

const dockPlateCache = new Map();
function getDockPlateTex(num) {
  const key = `D${num}`;
  if (dockPlateCache.has(key)) return dockPlateCache.get(key);
  const tex = canvasTexture(256, 176, (ctx, w, h) => {
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1f4470';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#182433';
    ctx.font = '800 98px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(key, w / 2, h / 2 + 4);
  });
  dockPlateCache.set(key, tex);
  return tex;
}

const signCache = new Map();
function getSignTex(title, subtitle, accentHex) {
  const key = `${title}|${subtitle}|${accentHex}`;
  if (signCache.has(key)) return signCache.get(key);
  const tex = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 28, h);
    ctx.strokeStyle = '#253549';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#172332';
    ctx.font = '800 80px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 60, 100);
    ctx.fillStyle = accentHex;
    ctx.font = '700 42px Inter, system-ui, sans-serif';
    ctx.fillText(subtitle, 62, 184);
  });
  signCache.set(key, tex);
  return tex;
}

// Palet material 3D pintu roll-up/sektional per tipe gudang (dibangun dari geometri 3D nyata, bukan tempelan gambar).
function getDoorStyleMats() {
  return {
    hubPanel: paintedPlate('#d7dde4', 0.42),
    crossPanel: paintedPlate('#526982', 0.46),
    coldPanel: paintedPlate('#e8eef4', 0.36),
    coldBand: paint('#1e4f82', 0.44),
    transitPanel: paintedPlate('#69737f', 0.48),
    winFrame: paint('#26303c', 0.45),
    winGlass: new THREE.MeshStandardMaterial({ color: 0x203448, roughness: 0.14, metalness: 0.35 }),
  };
}

// Bangun pintu sektional/roll-up 3D multi-panel yang dibedakan jelas per tipe gudang:
// - 'hub'        : panel insulasi perak-terang berusuk 3D + 3 jendela berbingkai 3D + gagang angkat bawah
// - 'crossDock'  : panel abu-biru + panel bawah kuning keselamatan + 4 jendela lebar berbingkai 3D
// - 'coldStore'  : panel tebal insulasi putih-es tanpa jendela + rusuk penguat biru dingin + handle baja
// - 'transitShed': roller shutter baja galvanis gelap berusuk rapat 3D + balok T-bar kuning bawah
export function createSectionalDoor(root, { x, baseY, z, width, height, nPanels = 4, doorStyle = 'hub', faceSign = 1 }) {
  const dm = getDoorStyleMats();
  const panelH = height / nPanels;
  const isCold = doorStyle === 'coldStore';
  const isCross = doorStyle === 'crossDock';
  const isTransit = doorStyle === 'transitShed';
  const bodyT = isCold ? 0.095 : 0.068;
  const wInner = width - 0.04;
  const panels = [];

  for (let p = 0; p < nPanels; p++) {
    const g = new THREE.Group();
    g.name = p === 0 ? 'dockDoorLeaf' : `dockDoorPanel${p}`;
    const yClosed = baseY + (p + 0.5) * panelH;
    g.position.set(x, yClosed, z);

    // Pilih material badan utama sesuai tipe gudang & posisi panel
    let mainMat = dm.hubPanel;
    if (isCross) mainMat = p === 0 ? M.safetyYel : dm.crossPanel;
    else if (isCold) mainMat = dm.coldPanel;
    else if (isTransit) mainMat = dm.transitPanel;

    const ph = panelH - 0.014;
    g.add(nm('dockDoorPanel', rbox(wInner, ph, bodyT, mainMat, { bevel: 0.006, seg: 1 })));

    // Rusuk horizontal 3D timbul di setiap panel (memberi relief fisik nyata, bukan gambar datar)
    const nRibs = isTransit ? 4 : 2;
    const ribMat = isCold && p === 1 ? dm.coldBand : mainMat;
    for (let r = 0; r < nRibs; r++) {
      const ry = THREE.MathUtils.lerp(-ph * 0.34, ph * 0.34, nRibs === 1 ? 0.5 : r / (nRibs - 1));
      const ribH = isTransit ? ph * 0.14 : 0.045;
      const ribD = isTransit ? 0.022 : 0.016;
      g.add(at(nm('doorSlatRib', rbox(wInner - 0.08, ribH, bodyT + ribD * 2, ribMat, { bevel: 0.004, seg: 1 })),
        0, ry, 0));
    }

    // Aksen khusus panel bawah (p = 0)
    if (p === 0) {
      if (isTransit) {
        // Balok penguat bawah T-bar kuning keselamatan + karet dasar
        g.add(at(nm('doorBottomBar', rbox(wInner, 0.12, bodyT + 0.028, M.safetyYel, { bevel: 0.005, seg: 1 })),
          0, -ph * 0.5 + 0.09, 0));
      } else {
        // Karet penyegel cuaca bawah + gagang angkat baja di muka luar
        g.add(at(nm('doorBottomSeal', rbox(wInner, 0.055, bodyT + 0.014, isCold ? dm.coldBand : M.rubber, { bevel: 0.004, seg: 1 })),
          0, -ph * 0.5 + 0.028, 0));
        g.add(at(nm('doorLiftHandle', rbox(0.28, 0.042, 0.045, M.steel, { bevel: 0.004, seg: 1 })),
          0, -ph * 0.16, faceSign * (bodyT * 0.5 + 0.022)));
      }
    }

    // Aksen jendela 3D berbingkai untuk Hub (3 jendela) & Cross-Dock (4 jendela lebar); Cold Store memakai pita termal biru
    if (p === nPanels - 2) {
      if (doorStyle === 'hub' || isCross) {
        const winCount = isCross ? 4 : 3;
        const winW = isCross ? wInner * 0.19 : wInner * 0.22;
        const winH = ph * 0.54;
        for (let wi = 0; wi < winCount; wi++) {
          const wx = THREE.MathUtils.lerp(-wInner * 0.34, wInner * 0.34, wi / (winCount - 1));
          // Bingkai 3D menonjol +12 mm, kaca menonjol +16 mm (0 z-fighting!)
          g.add(at(nm('doorWindowFrame', rbox(winW, winH, bodyT + 0.024, dm.winFrame, { bevel: 0.004, seg: 1 })),
            wx, 0, 0));
          g.add(at(nm('doorVisionGlass', rbox(winW - 0.08, winH - 0.08, bodyT + 0.032, dm.winGlass, { bevel: 0.002, seg: 1 })),
            wx, 0, 0));
        }
      } else if (isCold) {
        // Pita identitas termal biru dingin + pelat kunci insulasi baja tahan karat
        g.add(at(nm('coldDoorThermalBand', rbox(wInner - 0.06, ph * 0.24, bodyT + 0.018, dm.coldBand, { bevel: 0.004, seg: 1 })),
          0, 0, 0));
      }
    }

    mergeStaticByMaterial(g, g.name, { recursive: true });
    root.add(g);
    panels.push({ obj: g, yClosed, panelH });
  }

  return {
    setOpen(k) {
      const travel = height * THREE.MathUtils.clamp(k, 0, 1);
      const topLimit = baseY + height;
      for (const pn of panels) {
        const y = pn.yClosed + travel;
        if (y - pn.panelH * 0.45 >= topLimit) {
          pn.obj.visible = false;
          pn.obj.position.y = topLimit;
        } else {
          pn.obj.visible = true;
          pn.obj.position.y = Math.min(y, topLimit - pn.panelH * 0.08);
        }
      }
    },
  };
}

export function buildWarehouseDocks(spec, mats, root) {
  const { lenX, widZ, hLow, dockFloorH, doorW, doorH, dockXs, variant, signTitle, signSub } = spec;
  const halfZ = widZ * 0.5;
  const headerY = dockFloorH + doorH; // 4,40 m
  const staticG = new THREE.Group();
  staticG.name = 'warehouseDocksStatic';

  const doors = [];
  const highBayMat = new THREE.MeshStandardMaterial({
    color: 0xf7faff, emissive: 0xfff0cc, emissiveIntensity: 1.1, roughness: 0.25,
  });
  const sigMat = new THREE.MeshStandardMaterial({
    color: 0xe03c32, emissive: 0xe03c32, emissiveIntensity: 1.4, roughness: 0.25,
  });

  // 1. Deretan lampu high-bay LED langit-langit ruang dalam gudang (kosong, terang merata!)
  const nLampRows = Math.max(2, Math.round(lenX / 9));
  const lampY = hLow - 0.65;
  for (let r = 0; r < nLampRows; r++) {
    const lx = THREE.MathUtils.lerp(-lenX * 0.38, lenX * 0.38, r / (nLampRows - 1));
    for (const lz of [-widZ * 0.24, widZ * 0.24]) {
      staticG.add(at(nm('highBayHousing', rbox(0.55, 0.16, 0.55, M.darkSteel, { bevel: 0.01, seg: 1 })),
        lx, lampY + 0.08, lz));
      staticG.add(at(nm('interiorHighBayLamp', rbox(0.46, 0.06, 0.46, highBayMat, { bevel: 0.004, seg: 1 })),
        lx, lampY - 0.02, lz));
    }
  }

  dockXs.forEach((dx, i) => {
    // 2. Pelat dock leveler baja + 2 bumper karet tebal di bawah ambang
    staticG.add(at(nm('dockLevelerPlate', rbox(2.20, 0.06, 0.42, M.darkSteel, BEVEL_PRESET.steel)),
      dx, dockFloorH + 0.01, halfZ - 0.14));
    for (const sx of [-1, 1]) {
      const bx = dx + sx * (doorW * 0.5 - 0.22);
      staticG.add(at(nm('dockBumperPlate', rbox(0.32, 0.44, 0.05, M.darkSteel, { bevel: 0.004, seg: 1 })),
        bx, dockFloorH - 0.22, halfZ + 0.025));
      staticG.add(at(nm('dockRubberBumper', rbox(0.24, 0.36, 0.16, M.rubber, BEVEL_PRESET.rubber)),
        bx, dockFloorH - 0.22, halfZ + 0.13));
    }

    // 3. Bantalan dock shelter (seal karet/busa di 3 sisi pintu) + kotak gulung drum atas
    const sealW = 0.28;
    const sealD = variant === 'coldStore' ? 0.42 : 0.30;
    const sealMat = variant === 'coldStore' ? mats.coldSeal : M.rubber;
    for (const sx of [-1, 1]) {
      staticG.add(at(nm('dockShelterSide', rbox(sealW, doorH, sealD, sealMat, BEVEL_PRESET.rubber)),
        dx + sx * (doorW * 0.5 + sealW * 0.5), dockFloorH + doorH * 0.5, halfZ + sealD * 0.5));
      staticG.add(at(nm('dockGuideStripe', rbox(0.08, doorH * 0.65, 0.024, M.safetyYel, { bevel: 0.003, seg: 1 })),
        dx + sx * (doorW * 0.5 + sealW * 0.5), dockFloorH + doorH * 0.45, halfZ + sealD + 0.012));
    }
    staticG.add(at(nm('dockShelterTop', rbox(doorW + sealW * 2, sealW + 0.08, sealD + 0.04, sealMat, BEVEL_PRESET.rubber)),
      dx, headerY + (sealW + 0.08) * 0.5, halfZ + (sealD + 0.04) * 0.5));
    staticG.add(at(nm('dockShutterDrumBox', rbox(doorW + 0.52, 0.44, 0.46, mats.trim, BEVEL_PRESET.steel)),
      dx, headerY + sealW + 0.30, halfZ + 0.23));

    // 4. Pintu sektional 3D nyata sesuai varian gudang (hub / crossDock / coldStore)
    doors.push(createSectionalDoor(root, {
      x: dx, baseY: dockFloorH, z: halfZ - 0.14, width: doorW, height: doorH,
      nPanels: 4, doorStyle: variant, faceSign: 1,
    }));

    if (variant === 'coldStore') {
      root.add(at(nm('coldStripCurtain', rbox(doorW - 0.12, doorH - 0.08, 0.02, mats.coldCurtain, { bevel: 0.002, seg: 1 })),
        dx, dockFloorH + (doorH - 0.08) * 0.5, halfZ - 0.34));
    }

    // 5. Lampu sinyal lalu lintas dock (merah/hijau) + pelat nomor bay D1..Dn
    const lampX = dx + doorW * 0.5 + 0.48;
    staticG.add(at(nm('dockSignalHousing', rbox(0.24, 0.46, 0.20, M.darkSteel, { bevel: 0.01, seg: 1 })),
      lampX, headerY + 0.12, halfZ + 0.10));
    const sigLens = nm('dockSignalLamp', at(cyl(0.065, 0.065, 0.05, sigMat, 16), lampX, headerY + 0.12, halfZ + 0.21));
    sigLens.rotation.x = Math.PI / 2;
    staticG.add(sigLens);

    const plateY = headerY + 1.15;
    staticG.add(at(nm('dockNumberPlate', rbox(0.84, 0.58, 0.05, mats.trim, { bevel: 0.006, seg: 1 })),
      dx, plateY, halfZ + 0.028));
    const plateDecal = nm('dockNumberDecal', decal(0.80, 0.54, getDockPlateTex(i + 1), { transparent: false }));
    plateDecal.position.set(dx, plateY, halfZ + 0.060);
    root.add(plateDecal);
  });

  // 6. Bollard pengaman kuning di ujung kiri & kanan deretan dock (duduk di apron)
  const apronY = 0.06;
  for (const bx of [dockXs[0] - doorW * 0.5 - 0.85, dockXs[dockXs.length - 1] + doorW * 0.5 + 0.85]) {
    staticG.add(at(nm('safetyBollardBase', rbox(0.32, 0.03, 0.32, M.darkSteel, { bevel: 0.004, seg: 1 })),
      bx, apronY + 0.015, halfZ + 0.65));
    staticG.add(at(nm('safetyBollard', cyl(0.085, 0.085, 1.05, M.safetyYel, 16)),
      bx, apronY + 0.03 + 0.525, halfZ + 0.65));
  }

  // 7. Papan nama gudang (bersih antara pelat D1..Dn & hLow, bebas pipa air & takik sawtooth)
  const signH = 1.65;
  const signW = signH * 4.0;
  const signY = Math.min(hLow - signH * 0.5 - 0.55, headerY + 2.65);
  staticG.add(at(nm('warehouseSignFrame', rbox(signW + 0.16, signH + 0.16, 0.12, mats.trim, BEVEL_PRESET.steel)),
    0, signY, halfZ + 0.065));
  const signDecal = nm('warehouseSignDecal', decal(signW, signH, getSignTex(signTitle, signSub, spec.accentHex), { transparent: false }));
  signDecal.position.set(0, signY, halfZ + 0.134);
  root.add(signDecal);

  // 8. Unit Pendingin / Chiller Atap Cold Store berdetail aksen lengkap (louver, kawat pelindung kipas, pipa refrigeran, kontrol)
  const fanPivots = [];
  const chillerLedMat = new THREE.MeshStandardMaterial({
    color: 0x22d166, emissive: 0x22d166, emissiveIntensity: 1.5, roughness: 0.25,
  });
  if (variant === 'coldStore') {
    const unitW = 3.4;
    const unitD = 2.1;
    const unitH = 1.24;
    const modW = lenX / spec.nMod;
    const unitPositions = [];
    for (let k = 0; k < spec.nMod; k++) {
      const cx = -lenX * 0.5 + (k + 0.52) * modW;
      unitPositions.push([cx, -halfZ * 0.44], [cx, halfZ * 0.36]);
    }
    for (const [ux, uz] of unitPositions) {
      const yLeft = roofTopAt(ux - unitW * 0.44, spec);
      const yRight = roofTopAt(ux + unitW * 0.44, spec);
      const skidY = Math.max(yLeft, yRight) + 0.26;
      // 4 kaki baja + peredam getar karet (vibration isolator) di atas panel atap miring
      for (const sx of [-1, 1]) {
        const lx = ux + sx * (unitW * 0.44);
        const roofY = roofTopAt(lx, spec) - 0.05;
        const legH = Math.max(0.14, skidY - roofY);
        for (const sz of [-1, 1]) {
          const lz = uz + sz * (unitD * 0.42);
          staticG.add(at(nm('chillerLeg', rbox(0.14, legH, 0.14, M.darkSteel, { bevel: 0.006, seg: 1 })),
            lx, roofY + legH * 0.5, lz));
          staticG.add(at(nm('chillerIsolatorPad', rbox(0.22, 0.05, 0.22, M.rubber, { bevel: 0.006, seg: 1 })),
            lx, skidY - 0.025, lz));
        }
      }
      // Rangka skid galvanis + badan insulasi putih + bingkai sudut struktural
      staticG.add(at(nm('chillerSkid', rbox(unitW + 0.16, 0.12, unitD + 0.16, M.darkSteel, BEVEL_PRESET.steel)),
        ux, skidY + 0.06, uz));
      const bodyY = skidY + 0.12 + unitH * 0.5;
      staticG.add(at(nm('chillerBody', rbox(unitW, unitH, unitD, mats.chillerWhite, BEVEL_PRESET.steel)),
        ux, bodyY, uz));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          staticG.add(at(nm('chillerCornerTrim', rbox(0.10, unitH + 0.02, 0.10, mats.trim, { bevel: 0.005, seg: 1 })),
            ux + sx * (unitW * 0.5 - 0.01), bodyY, uz + sz * (unitD * 0.5 - 0.01)));
        }
      }
      // Pita aksen biru dingin di sekeliling bawah badan chiller
      staticG.add(at(nm('chillerAccentBand', rbox(unitW + 0.03, 0.14, unitD + 0.03, mats.accent, { bevel: 0.004, seg: 1 })),
        ux, skidY + 0.22, uz));

      // Bank kisi kondensor louver 2-petak berbingkai + mullion tengah di kedua sisi panjang (±Z)
      for (const sz of [-1, 1]) {
        const faceZ = uz + sz * (unitD * 0.5);
        for (const ox of [-0.72, 0.72]) {
          staticG.add(at(nm('chillerLouverFrame', rbox(1.26, 0.76, 0.05, mats.trim, { bevel: 0.005, seg: 1 })),
            ux + ox, bodyY + 0.08, faceZ + sz * 0.025));
          staticG.add(at(nm('chillerLouver', rbox(1.14, 0.66, 0.06, M.darkSteel, { bevel: 0.004, seg: 1 })),
            ux + ox, bodyY + 0.08, faceZ + sz * 0.032));
          // 4 bilah kisi aluminium horizontal per petak
          for (let sl = 0; sl < 4; sl++) {
            const sy = bodyY + 0.08 + THREE.MathUtils.lerp(-0.22, 0.22, sl / 3);
            staticG.add(at(nm('chillerLouverSlat', rbox(1.10, 0.03, 0.03, M.steel, { bevel: 0.002, seg: 1 })),
              ux + ox, sy, faceZ + sz * 0.068));
          }
        }
      }

      // Panel akses servis + kotak kontrol listrik ber-LED di sisi depan (+X) chiller
      const ctrlX = ux + unitW * 0.5;
      staticG.add(at(nm('chillerAccessDoor', rbox(0.04, 0.84, 0.78, mats.wallRib, { bevel: 0.005, seg: 1 })),
        ctrlX + 0.02, bodyY + 0.04, uz - 0.36));
      staticG.add(at(nm('chillerDoorHandle', rbox(0.04, 0.14, 0.03, M.darkSteel, { bevel: 0.003, seg: 1 })),
        ctrlX + 0.05, bodyY + 0.04, uz - 0.04));
      staticG.add(at(nm('chillerControlBox', rbox(0.18, 0.56, 0.52, mats.trim, { bevel: 0.008, seg: 1 })),
        ctrlX + 0.09, bodyY + 0.10, uz + 0.44));
      staticG.add(at(nm('chillerStatusLed', rbox(0.03, 0.07, 0.07, chillerLedMat, { bevel: 0.002, seg: 1 })),
        ctrlX + 0.19, bodyY + 0.24, uz + 0.44));

      // 2 pipa refrigeran berinsulasi logam keluar dari sisi belakang (-X) masuk ke roof curb atap
      const pipeEndX = ux - unitW * 0.5 - 0.46;
      const curbRoofY = roofTopAt(pipeEndX, spec) - 0.06;
      const curbH = Math.max(0.24, (skidY + 0.22) - curbRoofY);
      staticG.add(at(nm('chillerPipeCurb', rbox(0.46, curbH, 0.82, mats.trim, BEVEL_PRESET.steel)),
        pipeEndX, curbRoofY + curbH * 0.5, uz));
      for (const [pz, pr] of [[-0.18, 0.055], [0.18, 0.042]]) {
        const yPipe = skidY + 0.55;
        staticG.add(pipeBetween(
          new THREE.Vector3(ux - unitW * 0.5 + 0.04, yPipe, uz + pz),
          new THREE.Vector3(pipeEndX, yPipe, uz + pz),
          pr, M.steel, 'chillerRefrigerantPipe', 12,
        ));
        staticG.add(pipeBetween(
          new THREE.Vector3(pipeEndX, yPipe, uz + pz),
          new THREE.Vector3(pipeEndX, curbRoofY + curbH - 0.02, uz + pz),
          pr, M.steel, 'chillerRefrigerantPipe', 12,
        ));
      }

      // 2 rumah kipas silinder atas + baling-baling putar + kawat pelindung (fan wire guard)
      const topY = skidY + 0.12 + unitH;
      for (const fx of [-0.82, 0.82]) {
        staticG.add(at(nm('chillerFanShroud', cyl(0.58, 0.62, 0.26, M.darkSteel, 28)),
          ux + fx, topY + 0.13, uz));
        // Pelindung kawat silang atas kipas (4 jari-jari + ring pelindung)
        for (let gAng = 0; gAng < 4; gAng++) {
          const a = (gAng * Math.PI) / 4;
          const bar = nm('chillerFanGuard', rbox(1.12, 0.018, 0.018, M.steel, { bevel: 0.002, seg: 1 }));
          bar.position.set(ux + fx, topY + 0.265, uz);
          bar.rotation.y = a;
          staticG.add(bar);
        }
        const fPiv = new THREE.Group();
        fPiv.name = 'chillerFanPivot';
        fPiv.position.set(ux + fx, topY + 0.15, uz);
        const fParts = new THREE.Group();
        fParts.add(nm('chillerFanHub', cyl(0.11, 0.11, 0.08, M.steel, 14)));
        for (let b = 0; b < 4; b++) {
          const blade = nm('chillerFanBlade', rbox(0.46, 0.02, 0.14, M.steel, { bevel: 0.004, seg: 1 }));
          const ang = (b * Math.PI) / 2;
          blade.position.set(Math.cos(ang) * 0.25, 0, Math.sin(ang) * 0.25);
          blade.rotation.y = -ang;
          fParts.add(blade);
        }
        mergeStaticByMaterial(fParts, 'chillerFanBlade', { recursive: true });
        fPiv.add(fParts);
        root.add(fPiv);
        fanPivots.push({ obj: fPiv, axis: 'y', sign: 1 });
      }
    }
  }

  mergeStaticByMaterial(staticG, 'warehouseDocks', { recursive: true });
  root.add(staticG);

  const applyDoorOpen = (k) => { for (const d of doors) d.setOpen(k); };
  const applyDockSignal = (k) => {
    const ready = k >= 0.5;
    sigMat.color.setHex(ready ? 0x24b85e : 0xe03c32);
    sigMat.emissive.setHex(ready ? 0x24b85e : 0xe03c32);
    highBayMat.emissiveIntensity = 0.65 + k * 1.45;
  };
  const applyChillerFan = (deg) => {
    const rad = (deg * Math.PI) / 180;
    for (const p of fanPivots) p.obj.rotation.y = rad;
  };

  return { applyDoorOpen, applyDockSignal, applyChillerFan, fanPivots };
}
