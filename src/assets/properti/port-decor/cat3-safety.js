// Kategori 3: Keselamatan Kerja (K3) & Darurat — versi detail realistis industri bersih.
import * as THREE from 'three';
import { BEVEL_PRESET, arcSeg, facets, rbox, cyl, lathe, tube, pipeBetween, gussetPlate, at, nm } from '../../../core/helpers.js';
import { CatenaryCurve } from '../../../komponen/catenary.js';
import {
  makeSignDecal, drawBoardHeader, addBoltedBasePlate, addSignBackClamp, addPerimeterGuard, placeRow,
} from './shared.js';

function buildHydrantPillar(mats) {
  const h = new THREE.Group();
  h.name = 'fireHydrantPillar';
  // Flens bawah + 8 baut angkur melingkar + badan pilar hidran berprofil asli (lathe)
  h.add(nm('hydrantBase', at(cyl(0.19, 0.20, 0.045, mats.red), 0, 0.0225, 0)));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    h.add(nm('flangeBolt', at(cyl(0.012, 0.012, 0.036, mats.steel, facets(6)), Math.cos(a) * 0.165, 0.055, Math.sin(a) * 0.165)));
  }
  const prof = [
    [0.148, 0.04], [0.136, 0.14], [0.132, 0.42], [0.145, 0.44], [0.130, 0.46],
    [0.125, 0.72], [0.160, 0.76], [0.160, 0.82], [0.120, 0.90], [0.062, 0.95], [0.001, 0.96],
  ];
  h.add(nm('hydrantBody', lathe(prof, mats.red)));
  // 8 baut flens kepala hidran + mur operasi puncak segi-5/6 + cincin leher
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    h.add(nm('bonnetBolt', at(cyl(0.009, 0.009, 0.024, mats.steel, facets(6)), Math.cos(a) * 0.145, 0.83, Math.sin(a) * 0.145)));
  }
  h.add(nm('hydrantNut', at(cyl(0.034, 0.038, 0.062, mats.brass, facets(6)), 0, 0.985, 0)));

  // 2 nozel samping + 1 nozel besar depan (+Z) lengkap tutup ber-lug & rantai pengaman catenary
  for (const sx of [-1, 1]) {
    const noz = nm('hydrantNozzle', at(cyl(0.052, 0.056, 0.16, mats.red), sx * 0.15, 0.58, 0));
    noz.rotation.z = Math.PI * 0.5;
    h.add(noz);
    const cap = nm('nozzleCap', at(cyl(0.058, 0.058, 0.042, mats.brass), sx * 0.23, 0.58, 0));
    cap.rotation.z = Math.PI * 0.5;
    h.add(cap);
    h.add(nm('capLug', at(rbox(0.022, 0.028, 0.028, mats.brass, { bevel: 0.004, seg: 1 }), sx * 0.256, 0.58, 0)));
    // Rantai pengaman tutup nozel
    const ch = new CatenaryCurve(
      new THREE.Vector3(sx * 0.24, 0.56, 0.02),
      new THREE.Vector3(sx * 0.135, 0.44, 0.03),
      0.19,
    );
    h.add(nm('capChain', tube(ch, 0.006, mats.steel, 10, 8)));
  }
  const frontNoz = nm('hydrantMainOutlet', at(cyl(0.068, 0.072, 0.16, mats.red), 0, 0.50, 0.14));
  frontNoz.rotation.x = Math.PI * 0.5;
  h.add(frontNoz);
  const frontCap = nm('nozzleCap', at(cyl(0.074, 0.074, 0.044, mats.brass), 0, 0.50, 0.22));
  frontCap.rotation.x = Math.PI * 0.5;
  h.add(frontCap);
  h.add(nm('capLug', at(rbox(0.032, 0.032, 0.024, mats.brass, { bevel: 0.004, seg: 1 }), 0, 0.50, 0.248)));
  const frontCh = new CatenaryCurve(new THREE.Vector3(0.03, 0.47, 0.23), new THREE.Vector3(0.06, 0.34, 0.135), 0.18);
  h.add(nm('capChain', tube(frontCh, 0.006, mats.steel, 10, 8)));
  return h;
}

function buildHoseCabinet(mats) {
  const c = new THREE.Group();
  c.name = 'fireHoseCabinet';
  // 2 kaki pipa berbaut + palang bawah
  for (const sx of [-1, 1]) {
    addBoltedBasePlate(c, sx * 0.30, 0, 0, 0.14, 0.26, 0.020, mats.darkMetal, mats.steel);
    c.add(nm('cabinetLeg', at(rbox(0.052, 0.56, 0.052, mats.darkMetal, BEVEL_PRESET.plate), sx * 0.30, 0.30, 0)));
  }
  c.add(nm('legCrossBar', pipeBetween(new THREE.Vector3(-0.30, 0.24, 0), new THREE.Vector3(0.30, 0.24, 0), 0.018, mats.darkMetal)));

  // Badan lemari berongga di bagian kaca + atap miring pelindung hujan
  c.add(nm('hoseBoxBack', at(rbox(0.76, 0.90, 0.14, mats.red, BEVEL_PRESET.steel), 0, 1.02, -0.08)));
  c.add(nm('hoseBoxLower', at(rbox(0.76, 0.28, 0.30, mats.red, BEVEL_PRESET.steel), 0, 0.71, 0)));
  c.add(nm('hoseBoxTop', at(rbox(0.76, 0.14, 0.30, mats.red, BEVEL_PRESET.steel), 0, 1.40, 0)));
  for (const sx of [-1, 1]) {
    c.add(nm('hoseBoxSide', at(rbox(0.13, 0.52, 0.30, mats.red, BEVEL_PRESET.steel), sx * 0.315, 1.08, 0)));
  }
  const roof = nm('hoseBoxRoof', at(rbox(0.82, 0.042, 0.36, mats.red, BEVEL_PRESET.plate), 0, 1.485, 0.015));
  roof.rotation.x = 0.07;
  c.add(roof);

  // Isi nyata di balik kaca: gulungan selang pemadam (hose reel) + nozel kuningan!
  const reel = nm('hoseReel', at(cyl(0.17, 0.17, 0.11, mats.hoseFabric), -0.04, 1.08, 0.04));
  reel.rotation.x = Math.PI * 0.5;
  c.add(reel);
  const reelHub = nm('hoseReelHub', at(cyl(0.065, 0.065, 0.125, mats.red), -0.04, 1.08, 0.04));
  reelHub.rotation.x = Math.PI * 0.5;
  c.add(reelHub);
  c.add(nm('brassNozzle', at(cyl(0.018, 0.028, 0.24, mats.brass), 0.16, 1.08, 0.04)));

  // Bingkai pintu, 2 engsel kiri, kaca, gagang T-handle krom, & label
  c.add(nm('doorFrameTrim', at(rbox(0.54, 0.50, 0.016, mats.darkMetal, { bevel: 0.003, seg: 1 }), 0, 1.08, 0.148)));
  c.add(nm('cabinetWindow', at(rbox(0.49, 0.45, 0.012, mats.glass, { bevel: 0.002, seg: 1 }), 0, 1.08, 0.154)));
  for (const hy of [0.80, 1.32]) {
    c.add(nm('doorHinge', at(cyl(0.012, 0.012, 0.065, mats.steel), -0.375, hy, 0.145)));
  }
  c.add(nm('cabinetHandle', at(rbox(0.028, 0.12, 0.032, mats.steel, BEVEL_PRESET.plate), 0.32, 1.02, 0.166)));
  const dec = makeSignDecal('fireHoseLabel', 0.62, 0.18, 320, 96, (ctx, w, h) => {
    drawBoardHeader(ctx, w, h, '#c72c23', '#eef1f4', 'FIRE HYDRANT', ['SELANG PEMADAM'], {
      border: '#ffffff', headerText: '#c72c23', textColor: '#ffffff',
    });
  });
  c.add(at(dec, 0, 0.72, 0.154));
  return c;
}

// 10. Hidran Air & Lemari Selang Pemadam
export function buildFireHydrant({ subStyle, count, spacing, crashGuard }, mats) {
  const g = new THREE.Group();
  g.name = 'fireHydrantGroup';

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'fireHydrantSet';
    if (subStyle === 'Varian B (Alternatif)') {
      u.add(nm('hydrantPad', at(rbox(0.68, 0.06, 0.68, mats.concrete, BEVEL_PRESET.concrete), 0, 0.03, 0)));
      const p = buildHydrantPillar(mats);
      p.position.y = 0.06;
      u.add(p);
      if (crashGuard) addPerimeterGuard(u, 0.46, 0.46, mats);
      return u;
    }
    if (subStyle === 'Varian C (Khusus)') {
      u.add(buildHoseCabinet(mats));
      if (crashGuard) addPerimeterGuard(u, 0.55, 0.35, mats);
      return u;
    }
    u.add(nm('hydrantPad', at(rbox(1.58, 0.06, 0.68, mats.concrete, BEVEL_PRESET.concrete), 0, 0.03, 0)));
    const p = buildHydrantPillar(mats);
    p.position.set(-0.42, 0.06, 0);
    u.add(p);
    const c = buildHoseCabinet(mats);
    c.position.set(0.30, 0.06, 0);
    u.add(c);
    if (crashGuard) addPerimeterGuard(u, 0.88, 0.46, mats);
    return u;
  };

  placeRow(g, count, Math.max(2.2, spacing), () => makeOne());
  return { group: g, lamps: [] };
}

// 11. Pos Pelampung Dermaga (pelampung cincin + 4 busur tali pegangan keliling + lemari ber-klip & engsel)
export function buildLifebuoyPost({ subStyle, count, spacing, crashGuard }, mats) {
  const g = new THREE.Group();
  g.name = 'lifebuoyGroup';
  const lamps = [];

  const makeRing = () => {
    const r = new THREE.Group();
    r.name = 'lifebuoyRing';
    const torusGeo = new THREE.TorusGeometry(0.30, 0.066, arcSeg(0.066), arcSeg(0.30));
    const ring = nm('buoyBody', new THREE.Mesh(torusGeo, mats.orange));
    ring.castShadow = true;
    ring.receiveShadow = true;
    r.add(ring);
    // 4 pita reflektif putih + 4 busur tali pegangan keliling (grab line)
    for (let k = 0; k < 4; k++) {
      const a0 = (k * Math.PI) / 2;
      const a1 = ((k + 1) * Math.PI) / 2;
      const band = nm('reflectiveBand', at(cyl(0.071, 0.071, 0.105, mats.reflectiveWhite), Math.cos(a0) * 0.30, Math.sin(a0) * 0.30, 0));
      band.rotation.z = a0;
      r.add(band);

      const midA = (a0 + a1) * 0.5;
      const ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a0 + 0.14) * 0.355, Math.sin(a0 + 0.14) * 0.355, 0.015),
        new THREE.Vector3(Math.cos(midA) * 0.395, Math.sin(midA) * 0.395, 0.025),
        new THREE.Vector3(Math.cos(a1 - 0.14) * 0.355, Math.sin(a1 - 0.14) * 0.355, 0.015),
      ]);
      r.add(nm('buoyGrabLine', tube(ropeCurve, 0.008, mats.white, 10, 8)));
    }
    return r;
  };

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'lifebuoyStation';
    addBoltedBasePlate(u, 0, 0, 0, 0.36, 0.36, 0.032, mats.darkMetal, mats.steel, {
      gussets: true, postR: 0.046, gussetMat: mats.galv,
    });
    u.add(nm('stationPost', at(cyl(0.044, 0.048, 1.66, mats.galv), 0, 0.032 + 0.83, 0)));

    if (subStyle === 'Varian A (Utama)') {
      // Lemari kotak oranye bertutup berbingkai + 2 engsel + 2 klip pengunci hitam + atap miring + pelampung + tali lempar
      addSignBackClamp(u, 0, 1.15, 0.046, 0.02, 0.44, mats);
      addSignBackClamp(u, 0, 1.60, 0.046, 0.02, 0.44, mats);
      u.add(nm('lifebuoyBox', at(rbox(0.90, 0.96, 0.24, mats.orange, BEVEL_PRESET.rubber), 0, 1.38, 0.11)));
      const topSlope = nm('lifebuoyRoof', at(rbox(0.94, 0.04, 0.28, mats.orange, BEVEL_PRESET.plate), 0, 1.87, 0.12));
      topSlope.rotation.x = 0.08;
      u.add(topSlope);
      u.add(nm('lifebuoyDoorFrame', at(rbox(0.80, 0.84, 0.03, mats.white, BEVEL_PRESET.plate), 0, 1.38, 0.225)));
      // 2 engsel kiri & 2 klip pengunci (toggle latch) kanan
      for (const ly of [1.14, 1.62]) {
        u.add(nm('boxHinge', at(cyl(0.012, 0.012, 0.06, mats.darkMetal), -0.445, ly, 0.22)));
        u.add(nm('toggleLatch', at(rbox(0.032, 0.065, 0.036, mats.darkMetal, BEVEL_PRESET.plate), 0.445, ly, 0.22)));
      }
      u.add(nm('buoyHook', at(rbox(0.06, 0.09, 0.12, mats.darkMetal, BEVEL_PRESET.plate), 0, 1.68, 0.23)));
      const ring = makeRing();
      ring.position.set(0, 1.42, 0.26);
      u.add(ring);
      // Kumparan tali lempar oranye-kuning di pusat cincin
      const coil = nm('throwLineCoil', at(cyl(0.095, 0.095, 0.055, mats.yellow), 0, 1.42, 0.25));
      coil.rotation.x = Math.PI * 0.5;
      u.add(coil);
      const dec = makeSignDecal('lifebuoySign', 0.72, 0.16, 320, 80, (ctx, w, h) => {
        drawBoardHeader(ctx, w, h, '#e55d1a', '#ffffff', 'LIFEBUOY', ['PELAMPUNG DARURAT'], {
          border: '#ffffff', headerText: '#c72c23', textColor: '#ffffff',
        });
      });
      u.add(at(dec, 0, 0.99, 0.244));
    } else {
      addSignBackClamp(u, 0, 1.15, 0.046, 0.045, 0.54, mats);
      addSignBackClamp(u, 0, 1.56, 0.046, 0.045, 0.54, mats);
      u.add(nm('buoyBackplate', at(rbox(0.82, 0.86, 0.035, mats.white, BEVEL_PRESET.plate), 0, 1.36, 0.065)));
      u.add(nm('buoyHook', at(rbox(0.08, 0.09, 0.14, mats.darkMetal, BEVEL_PRESET.plate), 0, 1.64, 0.12)));
      const ring = makeRing();
      ring.position.set(0, 1.36, 0.15);
      u.add(ring);
      u.add(nm('throwLineBox', at(rbox(0.28, 0.22, 0.16, mats.orange, BEVEL_PRESET.plate), 0, 0.76, 0.10)));
      u.add(nm('throwLineCap', at(cyl(0.045, 0.045, 0.03, mats.yellow), 0, 0.76, 0.19)));
      if (subStyle === 'Varian C (Khusus)') {
        u.add(nm('beaconPost', at(cyl(0.025, 0.028, 0.34, mats.galv), 0, 1.84, 0)));
        u.add(nm('strobeBase', at(cyl(0.062, 0.066, 0.04, mats.darkMetal), 0, 1.99, 0)));
        u.add(nm('strobeLens', at(cyl(0.052, 0.058, 0.10, mats.amberEmissive), 0, 2.05, 0)));
        lamps.push(mats.amberEmissive);
      }
    }

    if (crashGuard) addPerimeterGuard(u, 0.58, 0.38, mats);
    return u;
  };

  placeRow(g, count, Math.max(1.8, spacing), () => makeOne());
  return { group: g, lamps };
}

// 12. Plang Titik Kumpul & Papan Info K3 (rel belakang, kanopi miring ber-gusset, & lampu strip papan)
export function buildSafetyBoard({ subStyle, count, spacing, crashGuard }, mats) {
  const g = new THREE.Group();
  g.name = 'safetyBoardGroup';
  const lamps = [];

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'safetyBoard';

    if (subStyle === 'Varian A (Utama)') {
      u.add(nm('signBase', at(rbox(0.38, 0.12, 0.38, mats.concrete, BEVEL_PRESET.concrete), 0, 0.06, 0)));
      addBoltedBasePlate(u, 0, 0.12, 0, 0.24, 0.24, 0.020, mats.darkMetal, mats.steel);
      u.add(nm('signPost', at(cyl(0.042, 0.046, 2.58, mats.galv), 0, 0.14 + 1.29, 0)));
      u.add(nm('postCap', at(cyl(0.048, 0.046, 0.032, mats.darkMetal), 0, 2.74, 0)));
      addSignBackClamp(u, 0, 2.02, 0.044, 0.056, 0.72, mats);
      addSignBackClamp(u, 0, 2.54, 0.044, 0.056, 0.72, mats);
      u.add(nm('assemblyFrame', at(rbox(0.96, 0.96, 0.036, mats.galv, BEVEL_PRESET.plate), 0, 2.28, 0.066)));
      u.add(nm('assemblyBoard', at(rbox(0.92, 0.92, 0.042, mats.green, BEVEL_PRESET.plate), 0, 2.28, 0.072)));
      const dec = makeSignDecal('assemblyPoint', 0.86, 0.86, 384, 384, (ctx, w, h) => {
        ctx.fillStyle = '#1f7a3f';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 14;
        ctx.strokeRect(18, 18, w - 36, h - 36);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 54px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('↘    ↙', w / 2, 92);
        ctx.font = 'bold 42px Inter, system-ui, sans-serif';
        ctx.fillText('TITIK', w / 2, 168);
        ctx.fillText('KUMPUL', w / 2, 218);
        ctx.font = 'bold 26px Inter, system-ui, sans-serif';
        ctx.fillText('ASSEMBLY POINT', w / 2, 266);
        ctx.font = 'bold 54px Inter, system-ui, sans-serif';
        ctx.fillText('↗    ↖', w / 2, 322);
      });
      u.add(at(dec, 0, 2.28, 0.096));
      if (crashGuard) addPerimeterGuard(u, 0.56, 0.38, mats);
      return u;
    }

    const isScore = subStyle === 'Varian C (Khusus)';
    const bw = 2.14;
    const bh = 1.28;
    for (const sx of [-1, 1]) {
      const px = sx * 0.98;
      u.add(nm('boardFoot', at(rbox(0.34, 0.10, 0.34, mats.concrete, BEVEL_PRESET.concrete), px, 0.05, 0)));
      addBoltedBasePlate(u, px, 0.10, 0, 0.22, 0.22, 0.020, mats.darkMetal, mats.steel);
      u.add(nm('boardPost', at(cyl(0.044, 0.048, 2.38, mats.darkMetal), px, 0.12 + 1.19, 0)));
      // Braket siku penguat kanopi di tiap tiang
      const gp = nm('canopyGusset', gussetPlate(0.24, 0.24, 0.018, mats.darkMetal));
      gp.rotation.y = Math.PI * 0.5;
      gp.position.set(px, 2.16, 0.02);
      u.add(gp);
    }
    // Palang rangka atas/bawah + papan K3 + kanopi miring + lampu sorot LED
    u.add(nm('boardBottomRail', pipeBetween(new THREE.Vector3(-0.98, 1.06, 0), new THREE.Vector3(0.98, 1.06, 0), 0.024, mats.darkMetal)));
    u.add(nm('boardFrame', at(rbox(bw, bh, 0.075, isScore ? mats.green : mats.blue, BEVEL_PRESET.steel), 0, 1.72, 0)));
    const canopy = nm('boardCanopy', at(rbox(bw + 0.26, 0.05, 0.44, mats.darkMetal, BEVEL_PRESET.plate), 0, 2.45, 0.09));
    canopy.rotation.x = -0.10;
    u.add(canopy);
    u.add(nm('boardLightStrip', at(rbox(bw * 0.62, 0.026, 0.06, mats.ledEmissive, { bevel: 0.004, seg: 1 }), 0, 2.41, 0.20)));
    lamps.push(mats.ledEmissive);

    const dec = makeSignDecal(isScore ? 'safetyScore' : 'mandatoryPpe', bw - 0.10, bh - 0.10, 640, 384, (ctx, w, h) => {
      if (isScore) {
        drawBoardHeader(ctx, w, h, '#f4f6f8', '#1f7a3f', 'PAPAN KESELAMATAN K3', [
          '0 KECELAKAAN KERJA',
          '365 HARI AMAN OPERASI',
          'UTAMAKAN KESELAMATAN',
        ]);
      } else {
        drawBoardHeader(ctx, w, h, '#f4f6f8', '#1f5594', 'WAJIB APD PELABUHAN', [
          '● HELM KESELAMATAN',
          '● ROMPI REFLEKTIF',
          '● SEPATU SAFETY',
        ]);
      }
    });
    u.add(at(dec, 0, 1.72, 0.042));
    if (crashGuard) addPerimeterGuard(u, 1.14, 0.44, mats);
    return u;
  };

  placeRow(g, count, Math.max(2.6, spacing), () => makeOne());
  return { group: g, lamps };
}

// 13. Kotak Spill Kit (profil wheelie bin tirus ber-rusuk, pelek roda, engsel) & Lemari APAR (tabung berselang, nozel & gauge)
export function buildSpillKit({ subStyle, count, spacing, crashGuard }, mats) {
  const g = new THREE.Group();
  g.name = 'spillKitGroup';

  const makeBin = () => {
    const b = new THREE.Group();
    b.name = 'spillKitBin';
    // 2 roda belakang berpelek + as baja + 2 kaki depan
    for (const sx of [-1, 1]) {
      const wh = nm('binWheel', at(cyl(0.098, 0.098, 0.052, mats.rubber), sx * 0.27, 0.098, -0.22));
      wh.rotation.z = Math.PI * 0.5;
      b.add(wh);
      const hub = nm('wheelHub', at(cyl(0.048, 0.048, 0.058, mats.steel), sx * 0.27, 0.098, -0.22));
      hub.rotation.z = Math.PI * 0.5;
      b.add(hub);
      b.add(nm('binFrontFoot', at(rbox(0.075, 0.085, 0.075, mats.rubber, BEVEL_PRESET.plate), sx * 0.20, 0.0425, 0.20)));
    }
    b.add(nm('binAxle', pipeBetween(new THREE.Vector3(-0.30, 0.098, -0.22), new THREE.Vector3(0.30, 0.098, -0.22), 0.016, mats.steel)));

    // Badan wheelie bin tirus realistis (bawah lebih ramping dari bibir atas) + rusuk penguat vertikal
    b.add(nm('binBodyLower', at(rbox(0.49, 0.44, 0.49, mats.yellow, BEVEL_PRESET.rubber), 0, 0.30, 0)));
    b.add(nm('binBodyUpper', at(rbox(0.56, 0.48, 0.56, mats.yellow, BEVEL_PRESET.rubber), 0, 0.72, 0)));
    b.add(nm('binCollarRim', at(rbox(0.61, 0.055, 0.61, mats.yellow, BEVEL_PRESET.plate), 0, 0.945, 0)));
    for (const sx of [-1, 1]) {
      for (const rz of [-0.14, 0.14]) {
        b.add(nm('binRib', at(rbox(0.024, 0.52, 0.036, mats.yellow, { bevel: 0.005, seg: 1 }), sx * 0.285, 0.66, rz)));
      }
    }
    // Tutup berkontur + 2 engsel belakang + pegangan dorong berbraket
    b.add(nm('binLid', at(rbox(0.62, 0.065, 0.62, mats.yellow, BEVEL_PRESET.rubber), 0, 1.00, 0)));
    b.add(nm('binLidCrown', at(rbox(0.50, 0.038, 0.48, mats.yellow, BEVEL_PRESET.plate), 0, 1.04, 0.02)));
    for (const sx of [-1, 1]) {
      b.add(nm('handleArm', at(rbox(0.032, 0.038, 0.10, mats.darkMetal, BEVEL_PRESET.plate), sx * 0.22, 0.99, -0.31)));
    }
    b.add(nm('binHandle', pipeBetween(new THREE.Vector3(-0.24, 0.99, -0.35), new THREE.Vector3(0.24, 0.99, -0.35), 0.017, mats.darkMetal)));
    const dec = makeSignDecal('spillKitLbl', 0.46, 0.30, 320, 210, (ctx, w, h) => {
      drawBoardHeader(ctx, w, h, '#f2c12e', '#1c2026', 'SPILL KIT', ['TUMPAHAN OLI', '& BAHAN BAKAR']);
    });
    b.add(at(dec, 0, 0.68, 0.285));
    return b;
  };

  const makeAparCabinet = () => {
    const a = new THREE.Group();
    a.name = 'aparStation';
    addBoltedBasePlate(a, 0, 0, 0, 0.48, 0.36, 0.035, mats.darkMetal, mats.steel);
    // Lemari APAR berongga agar tabung APAR lengkap di dalamnya tampak jelas di balik kaca
    a.add(nm('aparBack', at(rbox(0.42, 0.88, 0.09, mats.red, BEVEL_PRESET.steel), 0, 0.475, -0.095)));
    a.add(nm('aparBottom', at(rbox(0.42, 0.12, 0.28, mats.red, BEVEL_PRESET.steel), 0, 0.095, 0)));
    a.add(nm('aparTop', at(rbox(0.42, 0.12, 0.28, mats.red, BEVEL_PRESET.steel), 0, 0.855, 0)));
    for (const sx of [-1, 1]) {
      a.add(nm('aparSide', at(rbox(0.085, 0.66, 0.28, mats.red, BEVEL_PRESET.steel), sx * 0.168, 0.475, 0)));
    }
    a.add(nm('aparWindow', at(rbox(0.25, 0.60, 0.012, mats.glass, { bevel: 0.002, seg: 1 }), 0, 0.475, 0.138)));
    for (const hy of [0.24, 0.72]) {
      a.add(nm('doorHinge', at(cyl(0.010, 0.010, 0.05, mats.steel), -0.21, hy, 0.135)));
    }
    a.add(nm('aparLatch', at(rbox(0.022, 0.08, 0.025, mats.steel, BEVEL_PRESET.plate), 0.18, 0.48, 0.148)));

    // Tabung APAR detail: bodi merah, bahu kubah, valve, tuas tekan, selang hitam + corong nozel!
    a.add(nm('aparCylinder', at(cyl(0.072, 0.072, 0.46, mats.red), -0.01, 0.39, 0.02)));
    const domeProf = [[0.072, 0.62], [0.062, 0.66], [0.032, 0.69], [0.001, 0.70]];
    a.add(nm('aparShoulder', at(lathe(domeProf, mats.red), -0.01, 0, 0.02)));
    a.add(nm('aparValve', at(cyl(0.022, 0.026, 0.075, mats.darkMetal), -0.01, 0.72, 0.02)));
    a.add(nm('aparLever', at(rbox(0.09, 0.016, 0.022, mats.darkMetal, { bevel: 0.003, seg: 1 }), -0.055, 0.755, 0.02)));
    a.add(nm('aparGauge', at(cyl(0.016, 0.016, 0.014, mats.white), -0.01, 0.725, 0.048)));
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.015, 0.71, 0.02),
      new THREE.Vector3(0.095, 0.62, 0.03),
      new THREE.Vector3(0.095, 0.36, 0.03),
      new THREE.Vector3(0.082, 0.25, 0.04),
    ]);
    a.add(nm('aparHose', tube(hoseCurve, 0.011, mats.rubber, 12, 8)));
    a.add(nm('aparNozzle', at(cyl(0.012, 0.026, 0.08, mats.darkMetal), 0.082, 0.21, 0.04)));

    // Rambu APAR di atas lemari
    a.add(nm('aparSignPost', at(cyl(0.018, 0.018, 0.46, mats.red), 0, 1.14, -0.06)));
    a.add(nm('aparSignPlate', at(rbox(0.38, 0.26, 0.022, mats.red, BEVEL_PRESET.plate), 0, 1.34, -0.04)));
    const dec = makeSignDecal('aparSignLbl', 0.34, 0.23, 256, 180, (ctx, w, h) => {
      drawBoardHeader(ctx, w, h, '#c72c23', '#ffffff', 'APAR', ['PEMADAM API'], {
        border: '#ffffff', headerText: '#c72c23', textColor: '#ffffff',
      });
    });
    a.add(at(dec, 0, 1.34, -0.027));
    return a;
  };

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'spillKitSet';
    if (subStyle === 'Varian B (Alternatif)') {
      u.add(makeBin());
      if (crashGuard) addPerimeterGuard(u, 0.46, 0.46, mats);
      return u;
    }
    if (subStyle === 'Varian C (Khusus)') {
      u.add(makeAparCabinet());
      if (crashGuard) addPerimeterGuard(u, 0.38, 0.32, mats);
      return u;
    }
    const bin = makeBin();
    bin.position.x = -0.35;
    const apar = makeAparCabinet();
    apar.position.x = 0.37;
    u.add(bin, apar);
    if (crashGuard) addPerimeterGuard(u, 0.80, 0.46, mats);
    return u;
  };

  placeRow(g, count, Math.max(1.8, spacing), () => makeOne());
  return { group: g, lamps: [] };
}
