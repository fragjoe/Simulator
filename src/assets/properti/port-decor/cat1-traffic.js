// Kategori 1: Cone, Patok & Barikade Jalur — versi detail realistis industri bersih.
import * as THREE from 'three';
import { BEVEL_PRESET, facets, rbox, cyl, lathe, pipeBetween, smoothCreased, at, nm } from '../../../core/helpers.js';
import { CatenaryCurve } from '../../../komponen/catenary.js';
import { makeSignDecal, drawBoardHeader, buildLinkedChain, placeRow } from './shared.js';

// 1. Traffic Cone (alas karet beralur & rusuk sudut, pegangan ujung, pita reflektif ganda)
export function buildTrafficCone({ subStyle, count, spacing, scheme }, mats) {
  const g = new THREE.Group();
  g.name = 'trafficConeGroup';
  const bodyMat = scheme === 'Standar Lapangan' ? mats.orange : mats.accent;

  const makeOneCone = () => {
    const u = new THREE.Group();
    u.name = 'trafficCone';
    // 4 bantalan kaki karet anti-selip + pelat alas berat ber-bevel
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        u.add(nm('coneFootPad', at(rbox(0.09, 0.014, 0.09, mats.rubber, { bevel: 0.004, seg: 1 }), sx * 0.145, 0.007, sz * 0.145)));
      }
    }
    u.add(nm('coneBase', at(rbox(0.38, 0.036, 0.38, mats.rubber, BEVEL_PRESET.rubber), 0, 0.030, 0)));
    // 4 rusuk penguat pangkal (diagonal sudut alas ke leher kerucut)
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2 + Math.PI / 4;
      const rib = nm('coneBaseRib', at(rbox(0.11, 0.030, 0.028, bodyMat, { bevel: 0.006, seg: 1 }), Math.cos(ang) * 0.145, 0.060, Math.sin(ang) * 0.145));
      rib.rotation.y = -ang;
      u.add(rib);
    }
    // Kerah pangkal + badan kerucut tirus (tinggi total 0,76 m)
    u.add(nm('coneCollar', at(cyl(0.136, 0.158, 0.048, bodyMat), 0, 0.070, 0)));
    u.add(nm('coneBody', at(cyl(0.036, 0.136, 0.64, bodyMat), 0, 0.412, 0)));
    // Dua pita reflektif putih menempel rapi mengikuti sudut tirus kerucut
    u.add(nm('reflectiveBand', at(cyl(0.072, 0.092, 0.13, mats.reflectiveWhite), 0, 0.445, 0)));
    u.add(nm('reflectiveBand', at(cyl(0.050, 0.064, 0.09, mats.reflectiveWhite), 0, 0.605, 0)));
    // Bibir pegangan ujung tumpul + cekungan jinjing atas
    u.add(nm('coneTipRim', at(cyl(0.041, 0.038, 0.026, bodyMat), 0, 0.742, 0)));
    u.add(nm('coneTipHole', at(cyl(0.024, 0.024, 0.012, mats.darkMetal), 0, 0.752, 0)));
    return u;
  };

  if (subStyle === 'Varian B (Alternatif)') {
    const n = Math.max(2, Math.min(6, Math.round(count) + (count === 1 ? 3 : 0)));
    for (let i = 0; i < n; i++) {
      const c = makeOneCone();
      c.position.y = i * 0.070;
      c.rotation.y = i * 0.05;
      g.add(c);
    }
    return { group: g, lamps: [] };
  }

  const sp = Math.max(0.65, spacing);
  placeRow(g, count, sp, (i) => {
    const c = makeOneCone();
    if (subStyle === 'Varian C (Khusus)') c.position.z = (i % 2 === 0 ? 1 : -1) * 0.28;
    return c;
  });
  return { group: g, lamps: [] };
}

// 2. Stick Cone / Patok T-Top + Rantai Bermata Rantai Asli (CatenaryCurve)
export function buildStickCone({ subStyle, count, spacing, scheme }, mats) {
  const g = new THREE.Group();
  g.name = 'stickConeGroup';
  const postMat = scheme === 'Standar Lapangan' ? mats.orange : mats.accent;
  const n = subStyle === 'Varian A (Utama)' ? Math.max(2, count) : count;
  const sp = Math.max(0.95, Math.min(3.5, spacing));

  const makePost = () => {
    const u = new THREE.Group();
    u.name = 'stickCone';
    // Pemberat karet segi-8 asli dengan rusuk permukaan & pegangan samping
    const baseProf = [
      [0.22, 0], [0.22, 0.034], [0.19, 0.068], [0.082, 0.088], [0.001, 0.088],
    ];
    u.add(nm('delineatorBase', lathe(baseProf, mats.rubber, facets(8))));
    u.add(nm('baseCollar', at(cyl(0.062, 0.072, 0.055, mats.darkMetal), 0, 0.105, 0)));
    // Tiang plastik ramping (tinggi 1,10 m) dengan 3 pita reflektif + gelang penahan
    u.add(nm('delineatorPost', at(cyl(0.044, 0.052, 0.90, postMat), 0, 0.56, 0)));
    for (const py of [0.36, 0.58, 0.80]) {
      u.add(nm('reflectiveBand', at(cyl(0.049, 0.050, 0.095, mats.reflectiveWhite), 0, py, 0)));
    }
    // Kepala T-Top berlubang jinjing (2 lengan samping + palang puncak + telinga kait rantai)
    u.add(nm('tTopNeck', at(cyl(0.056, 0.048, 0.045, postMat), 0, 1.02, 0)));
    for (const sx of [-1, 1]) {
      u.add(nm('tTopSide', at(rbox(0.032, 0.095, 0.044, postMat, BEVEL_PRESET.plate), sx * 0.068, 1.08, 0)));
      u.add(nm('chainEye', at(cyl(0.016, 0.016, 0.030, mats.darkMetal), sx * 0.092, 1.02, 0)));
    }
    u.add(nm('tTopBar', at(rbox(0.175, 0.034, 0.048, postMat, BEVEL_PRESET.rubber), 0, 1.125, 0)));

    if (subStyle === 'Varian C (Khusus)') {
      u.add(nm('miniSignMount', at(cyl(0.022, 0.024, 0.07, mats.darkMetal), 0, 1.16, 0)));
      u.add(nm('miniSignBoard', at(rbox(0.34, 0.24, 0.024, mats.yellow, BEVEL_PRESET.plate), 0, 1.29, 0)));
      const dec = makeSignDecal('stickMini', 0.30, 0.20, 256, 168, (ctx, w, h) => {
        drawBoardHeader(ctx, w, h, '#f2c12e', '#1c2026', 'AWAS', ['LAJUR TRUK']);
      });
      u.add(at(dec, 0, 1.29, 0.014));
    }
    return u;
  };

  const xs = placeRow(g, n, sp, () => makePost());

  // Rantai bermata rantai oval kuning-hitam antar-patok (Varian A)
  if (subStyle === 'Varian A (Utama)' && xs.length >= 2) {
    for (let i = 0; i < xs.length - 1; i++) {
      const A = new THREE.Vector3(xs[i] + 0.085, 1.02, 0);
      const B = new THREE.Vector3(xs[i + 1] - 0.085, 1.02, 0);
      const dist = Math.max(0.2, Math.abs(B.x - A.x));
      const curve = new CatenaryCurve(A, B, dist * 1.10, { minY: 0.30 });
      g.add(buildLinkedChain(curve, 0.056, 0.0085, mats.yellow, mats.darkMetal, 'barrierChain'));
    }
  }
  return { group: g, lamps: [] };
}

// 3. Tong Pembatas Jalan / Traffic Drum (ban pemberat, badan 5-undak, pegangan berlubang, lampu strobo bervisor)
export function buildTrafficDrum({ subStyle, count, spacing, scheme }, mats) {
  const g = new THREE.Group();
  g.name = 'trafficDrumGroup';
  const bodyMat = scheme === 'Standar Lapangan' ? mats.orange : mats.accent;
  const lamps = [];

  const makeDrum = () => {
    const u = new THREE.Group();
    u.name = 'trafficDrum';
    // Ban pemberat karet tebal dengan tepi berprofil & 2 pegangan sisi
    const baseProf = [
      [0.34, 0], [0.355, 0.025], [0.355, 0.065], [0.32, 0.095], [0.245, 0.098], [0.001, 0.098],
    ];
    u.add(nm('drumTireBase', lathe(baseProf, mats.rubber)));
    for (const sx of [-1, 1]) {
      u.add(nm('baseLug', at(rbox(0.06, 0.045, 0.14, mats.rubber, BEVEL_PRESET.plate), sx * 0.35, 0.045, 0)));
    }
    // Badan drum bertingkat 4 dengan bahu cekung
    const bodyProf = [
      [0.248, 0.085], [0.248, 0.28], [0.238, 0.30],
      [0.238, 0.49], [0.228, 0.51],
      [0.228, 0.70], [0.218, 0.72],
      [0.218, 0.91], [0.190, 0.955], [0.001, 0.955],
    ];
    u.add(nm('drumBody', lathe(bodyProf, bodyMat)));
    // 3 pita reflektif putih tajam di setiap tingkat
    u.add(nm('reflectiveBand', at(cyl(0.241, 0.241, 0.115, mats.reflectiveWhite), 0, 0.395, 0)));
    u.add(nm('reflectiveBand', at(cyl(0.231, 0.231, 0.115, mats.reflectiveWhite), 0, 0.605, 0)));
    u.add(nm('reflectiveBand', at(cyl(0.221, 0.221, 0.115, mats.reflectiveWhite), 0, 0.815, 0)));
    // Pegangan angkat terbuka (2 tiang + palang atas)
    for (const sx of [-1, 1]) {
      u.add(nm('drumHandlePost', at(rbox(0.036, 0.085, 0.042, bodyMat, BEVEL_PRESET.plate), sx * 0.085, 0.985, 0)));
    }
    u.add(nm('drumHandleBar', at(rbox(0.21, 0.032, 0.048, bodyMat, BEVEL_PRESET.rubber), 0, 1.025, 0)));

    if (subStyle !== 'Varian B (Alternatif)') {
      // Lampu kedip kuning lengkap: dudukan baterai, braket baut, bingkai bundar, visor & lensa
      u.add(nm('strobeBatteryBox', at(rbox(0.12, 0.095, 0.088, mats.yellow, BEVEL_PRESET.plate), 0, 1.075, 0)));
      u.add(nm('strobeClamp', at(rbox(0.05, 0.04, 0.096, mats.darkMetal, BEVEL_PRESET.plate), 0, 1.03, 0)));
      const rim = nm('strobeBezel', at(cyl(0.082, 0.082, 0.058, mats.darkMetal), 0, 1.185, 0));
      rim.rotation.x = Math.PI * 0.5;
      u.add(rim);
      const lens = nm('strobeLens', at(cyl(0.068, 0.068, 0.068, mats.amberEmissive), 0, 1.185, 0));
      lens.rotation.x = Math.PI * 0.5;
      u.add(lens);
      lamps.push(mats.amberEmissive);
    }
    return u;
  };

  const sp = Math.max(0.95, spacing);
  const xs = placeRow(g, count, sp, () => makeDrum());

  if (subStyle === 'Varian C (Khusus)' && xs.length >= 2) {
    for (let i = 0; i < xs.length - 1; i++) {
      const A = new THREE.Vector3(xs[i] + 0.09, 1.01, 0);
      const B = new THREE.Vector3(xs[i + 1] - 0.09, 1.01, 0);
      const curve = new CatenaryCurve(A, B, Math.abs(B.x - A.x) * 1.08, { minY: 0.40 });
      g.add(buildLinkedChain(curve, 0.058, 0.009, mats.red, mats.white, 'barrierChain'));
    }
  }
  return { group: g, lamps };
}

// 4. Water / Jersey Barrier (rusuk vertikal, tutup isi/kuras, kuping interlock, reflektor puncak)
export function buildRoadBarrier({ subStyle, count, spacing, scheme }, mats) {
  const g = new THREE.Group();
  g.name = 'roadBarrierGroup';
  const isConcrete = subStyle === 'Varian B (Alternatif)';
  const unitLen = isConcrete ? 2.0 : 1.48;
  const sp = Math.max(unitLen - 0.04, Math.min(unitLen + 0.02, spacing <= 2.2 ? unitLen - 0.02 : spacing));

  const makeUnit = (i) => {
    const u = new THREE.Group();
    u.name = isConcrete ? 'jerseyBarrier' : 'waterBarrier';
    const bMat = isConcrete
      ? mats.concrete
      : (subStyle === 'Varian A (Utama)'
          ? (i % 2 === 0 ? mats.red : mats.white)
          : (scheme === 'Standar Lapangan' ? mats.orange : mats.accent));

    const s = new THREE.Shape();
    s.moveTo(-0.26, 0);
    s.lineTo(0.26, 0);
    s.lineTo(0.26, 0.14);
    s.lineTo(0.14, 0.30);
    s.lineTo(0.08, 0.85);
    s.lineTo(-0.08, 0.85);
    s.lineTo(-0.14, 0.30);
    s.lineTo(-0.26, 0.14);
    s.closePath();

    const bevel = isConcrete ? 0.018 : 0.024;
    const innerL = unitLen - 2 * bevel;
    const geo = smoothCreased(new THREE.ExtrudeGeometry(s, {
      depth: innerL,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 4,
    }));
    geo.translate(0, 0, -innerL * 0.5);
    geo.rotateY(Math.PI * 0.5);
    geo.computeBoundingBox();
    if (geo.boundingBox && Math.abs(geo.boundingBox.min.y) > 1e-5) {
      geo.translate(0, -geo.boundingBox.min.y, 0);
    }
    const body = nm('barrierBody', new THREE.Mesh(geo, bMat));
    body.castShadow = true;
    body.receiveShadow = true;
    u.add(body);

    if (isConcrete) {
      for (const sz of [-1, 1]) {
        u.add(nm('hazardStripe', at(rbox(unitLen * 0.86, 0.14, 0.016, mats.stripeYB, { bevel: 0.004, seg: 1 }), 0, 0.66, sz * 0.115)));
      }
      // Coakan lubang garpu forklift + mata kucing reflektor di puncak beton
      for (const fx of [-0.46, 0.46]) {
        u.add(nm('forkSlot', at(rbox(0.24, 0.10, 0.54, mats.darkMetal, { bevel: 0.005, seg: 1 }), fx, 0.055, 0)));
        u.add(nm('topReflector', at(rbox(0.10, 0.036, 0.06, mats.yellow, BEVEL_PRESET.plate), fx, 0.868, 0)));
      }
      // Pelat sambungan baja ujung
      u.add(nm('jointPlate', at(rbox(0.03, 0.24, 0.16, mats.darkMetal, BEVEL_PRESET.plate), unitLen * 0.50, 0.44, 0)));
    } else {
      // 3 rusuk penguat vertikal di kedua sisi badan plastik
      for (const rx of [-0.42, 0, 0.42]) {
        for (const sz of [-1, 1]) {
          const rib = nm('barrierRib', at(rbox(0.055, 0.42, 0.036, bMat, { bevel: 0.008, seg: 1 }), rx, 0.54, sz * 0.115));
          rib.rotation.x = sz * -0.10;
          u.add(rib);
        }
      }
      // Tutup lubang isi air puncak + tutup kuras bawah + kuping interlock male/female
      u.add(nm('fillCapNeck', at(cyl(0.050, 0.054, 0.028, bMat), -0.22, 0.862, 0)));
      u.add(nm('fillCap', at(cyl(0.044, 0.044, 0.026, mats.darkMetal), -0.22, 0.882, 0)));
      u.add(nm('drainPlug', at(cyl(0.024, 0.024, 0.03, mats.darkMetal), 0.36, 0.09, 0.255)));
      for (const py of [0.28, 0.60]) {
        u.add(nm('interlockEar', at(rbox(0.09, 0.08, 0.09, bMat, BEVEL_PRESET.plate), unitLen * 0.50, py, 0)));
      }
      u.add(nm('interlockPin', at(cyl(0.022, 0.022, 0.52, mats.darkMetal), unitLen * 0.52, 0.44, 0)));
      for (const sz of [-1, 1]) {
        u.add(nm('reflectiveBand', at(rbox(0.34, 0.10, 0.015, mats.reflectiveWhite, { bevel: 0.003, seg: 1 }), 0, 0.64, sz * 0.120)));
      }
    }
    return u;
  };

  placeRow(g, count, sp, (i) => makeUnit(i));
  return { group: g, lamps: [] };
}

// 5. Barikade Lipat Kuda-Kuda / A-Frame (engsel pin, braket baut papan, reflektor sudut, & strobo bervisor)
export function buildAFrameBarricade({ subStyle, count, spacing }, mats) {
  const g = new THREE.Group();
  g.name = 'aFrameBarricadeGroup';
  const isClosed = subStyle === 'Varian B (Alternatif)';
  const hasFlasher = subStyle === 'Varian C (Khusus)';
  const lamps = [];

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'aFrameBarricade';
    const w = 1.44;
    const h = 1.06;
    const footZ = 0.34;
    const legMat = mats.darkMetal;

    for (const sx of [-1, 1]) {
      const lx = sx * (w * 0.44);
      u.add(pipeBetween(new THREE.Vector3(lx, 0.02, -footZ), new THREE.Vector3(lx, h, 0), 0.022, legMat, 'frameLeg'));
      u.add(pipeBetween(new THREE.Vector3(lx, 0.02, footZ), new THREE.Vector3(lx, h, 0), 0.022, legMat, 'frameLeg'));
      u.add(nm('rubberFoot', at(rbox(0.068, 0.038, 0.078, mats.rubber, BEVEL_PRESET.plate), lx, 0.019, -footZ)));
      u.add(nm('rubberFoot', at(rbox(0.068, 0.038, 0.078, mats.rubber, BEVEL_PRESET.plate), lx, 0.019, footZ)));
      // Engsel puncak + pin baut + pengunci lipat bawah
      u.add(nm('hingeCap', at(rbox(0.062, 0.056, 0.078, mats.yellow, BEVEL_PRESET.plate), lx, h, 0)));
      const pin = nm('hingePin', at(cyl(0.012, 0.012, 0.088, mats.steel), lx, h, 0));
      pin.rotation.z = Math.PI * 0.5;
      u.add(pin);
      u.add(pipeBetween(new THREE.Vector3(lx, 0.34, -footZ * 0.66), new THREE.Vector3(lx, 0.34, footZ * 0.66), 0.012, mats.galv, 'spreadBrace'));
      u.add(nm('braceJoint', at(cyl(0.018, 0.018, 0.024, mats.steel), lx, 0.34, 0)));
    }

    const stripeM = isClosed ? mats.stripeRW : mats.stripeYB;
    for (const sz of [-1, 1]) {
      const zTop = sz * 0.088;
      const zBot = sz * 0.205;
      const tilt = sz * -0.30;

      const topBoard = nm('barricadeRail', at(rbox(w, 0.24, 0.032, stripeM, BEVEL_PRESET.plate), 0, 0.80, zTop));
      topBoard.rotation.x = tilt;
      u.add(topBoard);

      // Bingkai besi & 4 baut pengikat papan atas + 2 reflektor sudut
      for (const sx of [-1, 1]) {
        const bx = sx * (w * 0.44);
        u.add(nm('boardBolt', at(cyl(0.012, 0.012, 0.044, mats.steel), bx, 0.80, zTop)));
        u.add(nm('boardBolt', at(cyl(0.012, 0.012, 0.044, mats.steel), bx, 0.44, zBot)));
        const ref = nm('cornerReflector', at(rbox(0.055, 0.18, 0.014, isClosed ? mats.red : mats.orange, { bevel: 0.003, seg: 1 }), sx * (w * 0.48), 0.80, zTop + sz * 0.018));
        ref.rotation.x = tilt;
        u.add(ref);
      }

      const botBoard = nm('warningPanel', at(rbox(w * 0.92, 0.24, 0.026, isClosed ? mats.white : mats.yellow, BEVEL_PRESET.plate), 0, 0.44, zBot));
      botBoard.rotation.x = tilt;
      u.add(botBoard);

      const key = isClosed ? 'aframeClosed' : (hasFlasher ? 'aframeCrane' : 'aframeHeavy');
      const dec = makeSignDecal(key, w * 0.86, 0.20, 512, 128, (ctx, cw, ch) => {
        if (isClosed) {
          drawBoardHeader(ctx, cw, ch, '#f4f6f8', '#c82b22', 'JALUR DITUTUP', ['DILARANG MELINTAS']);
        } else if (hasFlasher) {
          drawBoardHeader(ctx, cw, ch, '#efc028', '#1b2026', 'AREA KERJA CRANE', ['JAGA JARAK AMAN']);
        } else {
          drawBoardHeader(ctx, cw, ch, '#efc028', '#1b2026', 'HATI-HATI', ['ALAT BERAT BEROPERASI']);
        }
      });
      dec.position.set(0, 0.44, zBot + sz * 0.016);
      dec.rotation.x = tilt;
      if (sz < 0) dec.rotation.y = Math.PI;
      u.add(dec);
    }

    if (hasFlasher) {
      u.add(pipeBetween(new THREE.Vector3(-w * 0.44, h, 0), new THREE.Vector3(w * 0.44, h, 0), 0.018, legMat, 'topBar'));
      u.add(nm('strobeHousing', at(rbox(0.12, 0.085, 0.084, mats.yellow, BEVEL_PRESET.plate), 0, h + 0.048, 0)));
      const rim = nm('strobeBezel', at(cyl(0.072, 0.072, 0.055, legMat), 0, h + 0.14, 0));
      rim.rotation.x = Math.PI * 0.5;
      u.add(rim);
      const lens = nm('strobeLens', at(cyl(0.058, 0.058, 0.064, mats.amberEmissive), 0, h + 0.14, 0));
      lens.rotation.x = Math.PI * 0.5;
      u.add(lens);
      lamps.push(mats.amberEmissive);
    }
    return u;
  };

  placeRow(g, count, Math.max(1.65, spacing), () => makeOne());
  return { group: g, lamps };
}
