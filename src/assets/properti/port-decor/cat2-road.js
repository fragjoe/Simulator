// Kategori 2: Jalan, Rambu & Pelindung Tabrak — versi detail realistis industri bersih.
import * as THREE from 'three';
import { BEVEL_PRESET, arcSeg, rbox, cyl, lathe, tube, pipeBetween, smoothCreased, at, nm } from '../../../core/helpers.js';
import {
  makeSignDecal, drawBoardHeader, addBoltedBasePlate, addSignBackClamp,
  buildUGuard, addPerimeterGuard, placeRow,
} from './shared.js';

// 6. Lampu Jalan LED (pondasi, pelat dasar berbaut + 4 gusset, pintu servis berbingkai, lengan ber-brace, heatsink 6 bilah & fotosel)
export function buildStreetlight({ subStyle, count, spacing, scheme, crashGuard }, mats) {
  const g = new THREE.Group();
  g.name = 'streetlightGroup';
  const isDouble = subStyle === 'Varian B (Alternatif)';
  const hasTag = subStyle === 'Varian C (Khusus)';
  const poleMat = scheme === 'Biru Pelabuhan' ? mats.blue : mats.galv;
  const lamps = [];

  const makeOne = (idx) => {
    const u = new THREE.Group();
    u.name = 'streetlight';
    const H = 8.4;

    // Pondasi beton chamfer + pelat dasar berbaut 4 angkur + 4 sirip gusset segitiga
    const plinthProf = [[0.29, 0], [0.29, 0.20], [0.25, 0.24], [0.001, 0.24]];
    u.add(nm('polePlinth', lathe(plinthProf, mats.concrete)));
    addBoltedBasePlate(u, 0, 0.24, 0, 0.38, 0.38, 0.032, mats.darkMetal, mats.steel, {
      gussets: true, postR: 0.125, gussetMat: poleMat,
    });

    // Tiang tirus halus + sambungan slip collar tengah + pintu servis berbingkai & kunci
    u.add(nm('lightPole', at(cyl(0.068, 0.125, H - 0.26, poleMat), 0, 0.26 + (H - 0.26) * 0.5, 0)));
    u.add(nm('poleCollar', at(cyl(0.100, 0.104, 0.12, mats.darkMetal), 0, 4.2, 0)));
    u.add(nm('poleTopCap', at(cyl(0.072, 0.070, 0.05, mats.darkMetal), 0, H + 0.02, 0)));
    u.add(nm('accessFrame', at(rbox(0.135, 0.38, 0.032, mats.darkMetal, BEVEL_PRESET.plate), 0, 1.25, 0.108)));
    u.add(nm('accessDoor', at(rbox(0.105, 0.33, 0.022, poleMat, BEVEL_PRESET.plate), 0, 1.25, 0.120)));
    u.add(nm('accessLock', at(cyl(0.011, 0.011, 0.016, mats.steel), 0.03, 1.25, 0.134)));

    if (hasTag) {
      addSignBackClamp(u, 0, 2.55, 0.105, 0.115, 0.22, mats);
      u.add(nm('poleTagPlate', at(rbox(0.24, 0.30, 0.018, mats.yellow, BEVEL_PRESET.plate), 0, 2.55, 0.124)));
      const dec = makeSignDecal(`poleTag_${idx}`, 0.20, 0.26, 160, 200, (ctx, w, h) => {
        drawBoardHeader(ctx, w, h, '#f2c12e', '#1c2026', 'PJU', [`L-0${idx + 1}`]);
      });
      u.add(at(dec, 0, 2.55, 0.136));
    }

    // Klem puncak lengan + lengan lengkung + batang penopang (brace strut) + rumah lampu LED ber-heatsink & fotosel
    u.add(nm('armMountCollar', at(cyl(0.082, 0.084, 0.30, mats.darkMetal), 0, H - 0.34, 0)));
    const dirs = isDouble ? [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)] : [new THREE.Vector3(0, 0, 1)];
    for (const d of dirs) {
      const reach = 1.68;
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, H - 0.30, 0),
        new THREE.Vector3(d.x * reach * 0.38, H + 0.16, d.z * reach * 0.38),
        new THREE.Vector3(d.x * reach, H + 0.32, d.z * reach),
      ]);
      u.add(nm('lightArm', tube(armCurve, 0.036, poleMat, 16, 10)));
      // Batang penguat siku di bawah pangkal lengan
      u.add(pipeBetween(
        new THREE.Vector3(d.x * 0.06, H - 0.65, d.z * 0.06),
        new THREE.Vector3(d.x * 0.62, H + 0.08, d.z * 0.62),
        0.018,
        poleMat,
        'armBrace',
      ));

      const head = new THREE.Group();
      head.name = 'ledFixture';
      head.position.set(d.x * (reach + 0.18), H + 0.32, d.z * (reach + 0.18));
      if (isDouble) head.rotation.y = d.x > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      // Leher sambungan + bodi aerodinamis + 6 sirip pendingin heatsink + sensor fotosel puncak + lensa 2-modul
      head.add(nm('fixtureNeck', at(cyl(0.044, 0.046, 0.14, mats.darkMetal), 0, 0, -0.28)));
      head.add(nm('lampHousing', at(rbox(0.34, 0.088, 0.66, mats.darkMetal, BEVEL_PRESET.steel), 0, 0, 0)));
      head.add(nm('lampHood', at(rbox(0.30, 0.035, 0.52, mats.galv, BEVEL_PRESET.plate), 0, 0.052, -0.02)));
      for (let f = -2.5; f <= 2.5; f += 1) {
        head.add(nm('lampHeatsink', at(rbox(0.014, 0.026, 0.44, mats.galv, { bevel: 0.003, seg: 1 }), f * 0.048, 0.072, -0.03)));
      }
      // Sensor fotosel (photocell dome) di atas rumah lampu
      head.add(nm('photocellBase', at(cyl(0.032, 0.034, 0.024, mats.darkMetal), 0, 0.080, -0.18)));
      head.add(nm('photocellDome', at(cyl(0.026, 0.030, 0.036, mats.blue), 0, 0.105, -0.18)));
      // Bingkai lensa & 2 modul LED emisif terpisah
      head.add(nm('lensBezel', at(rbox(0.29, 0.016, 0.54, mats.steel, { bevel: 0.004, seg: 1 }), 0, -0.046, 0.02)));
      for (const lz of [-0.11, 0.15]) {
        head.add(nm('lampLens', at(rbox(0.24, 0.016, 0.21, mats.ledEmissive, { bevel: 0.003, seg: 1 }), 0, -0.052, lz)));
      }
      u.add(head);
    }

    if (crashGuard) addPerimeterGuard(u, 0.38, 0.38, mats);
    lamps.push(mats.ledEmissive);
    return u;
  };

  placeRow(g, count, Math.max(3.6, spacing), (i) => makeOne(i));
  return { group: g, lamps };
}

// 7. Rambu Jalan, Penunjuk Zona & Cermin Tikungan Cembung (dengan rel belakang Unistrut, klem baut, & swivel cermin)
export function buildRoadSign({ subStyle, count, spacing, crashGuard }, mats) {
  const g = new THREE.Group();
  g.name = 'roadSignGroup';

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'roadSign';

    if (subStyle === 'Varian C (Khusus)') {
      // Cermin Tikungan Cembung (pondasi, pelat baut, tiang belang, swivel clamp, cangkang berusuk & lis karet)
      const H = 2.68;
      u.add(nm('signBase', at(cyl(0.18, 0.22, 0.14, mats.concrete), 0, 0.07, 0)));
      addBoltedBasePlate(u, 0, 0.14, 0, 0.24, 0.24, 0.020, mats.darkMetal, mats.steel);
      u.add(nm('signPost', at(cyl(0.042, 0.046, H, mats.stripeYB), 0, 0.16 + H * 0.5, 0)));
      u.add(nm('postCap', at(cyl(0.048, 0.046, 0.036, mats.darkMetal), 0, 0.16 + H + 0.015, 0)));
      const headY = H - 0.08;

      // Klem putar belakang (swivel bracket + baut pengunci sudut)
      u.add(nm('postClampCollar', at(cyl(0.056, 0.056, 0.12, mats.darkMetal), 0, headY, 0)));
      u.add(nm('mirrorArm', at(rbox(0.08, 0.09, 0.16, mats.darkMetal, BEVEL_PRESET.plate), 0, headY, 0.09)));
      u.add(nm('mirrorBackHub', at(cyl(0.11, 0.12, 0.05, mats.darkMetal), 0, headY, 0.16)));
      // Cangkang oranye + lis karet keliling + tudung hujan lengkung atas
      const rim = nm('mirrorHood', at(cyl(0.46, 0.44, 0.09, mats.orange), 0, headY, 0.20));
      rim.rotation.x = Math.PI * 0.5;
      u.add(rim);
      const rubberLip = nm('mirrorGasket', new THREE.Mesh(
        new THREE.TorusGeometry(0.43, 0.022, arcSeg(0.022), arcSeg(0.43)),
        mats.rubber,
      ));
      rubberLip.position.set(0, headY, 0.245);
      rubberLip.castShadow = true;
      u.add(rubberLip);
      // Tudung hujan melengkung mengikuti kontur atas cermin
      const visorGeo = new THREE.CylinderGeometry(0.465, 0.465, 0.22, arcSeg(0.465), 1, true, -Math.PI * 0.36, Math.PI * 0.72);
      visorGeo.rotateZ(Math.PI * 0.5);
      visorGeo.rotateY(Math.PI * 0.5);
      const visor = nm('mirrorVisor', at(new THREE.Mesh(visorGeo, mats.orange), 0, headY, 0.29));
      visor.material = mats.orange.clone();
      visor.material.side = THREE.DoubleSide;
      visor.castShadow = true;
      u.add(visor);

      const seg = arcSeg(0.42);
      const domeGeo = new THREE.SphereGeometry(0.41, seg, Math.max(16, Math.round(seg * 0.5)), 0, Math.PI * 2, 0, Math.PI * 0.34);
      domeGeo.rotateX(Math.PI * 0.5);
      const mirror = nm('convexMirrorGlass', at(new THREE.Mesh(domeGeo, mats.mirror), 0, headY, -0.10));
      mirror.castShadow = true;
      mirror.receiveShadow = true;
      u.add(mirror);
      if (crashGuard) addPerimeterGuard(u, 0.36, 0.36, mats);
      return u;
    }

    if (subStyle === 'Varian B (Alternatif)') {
      // Rambu Batas Kecepatan 20 KM/JAM + papan tambahan (lengkap klem belakang & baut)
      const H = 2.85;
      u.add(nm('signBase', at(cyl(0.16, 0.20, 0.14, mats.concrete), 0, 0.07, 0)));
      addBoltedBasePlate(u, 0, 0.14, 0, 0.22, 0.22, 0.020, mats.darkMetal, mats.steel);
      u.add(nm('signPost', at(cyl(0.038, 0.042, H, mats.galv), 0, 0.16 + H * 0.5, 0)));
      u.add(nm('postCap', at(cyl(0.044, 0.042, 0.03, mats.darkMetal), 0, 0.16 + H + 0.015, 0)));

      addSignBackClamp(u, 0, 2.66, 0.040, 0.052, 0.44, mats);
      addSignBackClamp(u, 0, 2.38, 0.040, 0.052, 0.44, mats);
      const plate = nm('speedSignPlate', at(cyl(0.36, 0.36, 0.026, mats.white), 0, 2.52, 0.064));
      plate.rotation.x = Math.PI * 0.5;
      u.add(plate);
      const dec = makeSignDecal('speed20', 0.64, 0.64, 256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f4f6f8';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#cc2922';
        ctx.lineWidth = 28;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#181c22';
        ctx.font = 'bold 104px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('20', w / 2, h * 0.48);
        ctx.font = 'bold 28px Inter, system-ui, sans-serif';
        ctx.fillText('KM/JAM', w / 2, h * 0.72);
      });
      u.add(at(dec, 0, 2.52, 0.080));

      addSignBackClamp(u, 0, 1.94, 0.040, 0.052, 0.56, mats);
      u.add(nm('subSignPlate', at(rbox(0.68, 0.28, 0.024, mats.yellow, BEVEL_PRESET.plate), 0, 1.94, 0.064)));
      const subDec = makeSignDecal('subAreaPort', 0.64, 0.24, 320, 128, (ctx, w, h) => {
        drawBoardHeader(ctx, w, h, '#f2c12e', '#1c2026', 'KAWASAN PELABUHAN', ['UTAMAKAN TRUK MUATAN']);
      });
      u.add(at(subDec, 0, 1.94, 0.080));
      if (crashGuard) addPerimeterGuard(u, 0.36, 0.36, mats);
      return u;
    }

    // Varian A (Utama): Plang Petunjuk Arah Zona (2 tiang berbaut, 2 rel Unistrut belakang + 4 klem baut, bingkai aluminium)
    const boardW = 2.18;
    const boardH = 1.12;
    const postH = 3.08;
    for (const sx of [-1, 1]) {
      const px = sx * 0.68;
      u.add(nm('signBase', at(rbox(0.34, 0.14, 0.34, mats.concrete, BEVEL_PRESET.concrete), px, 0.07, 0)));
      addBoltedBasePlate(u, px, 0.14, 0, 0.24, 0.24, 0.022, mats.darkMetal, mats.steel);
      u.add(nm('signPost', at(cyl(0.044, 0.048, postH, mats.galv), px, 0.16 + postH * 0.5, 0)));
      u.add(nm('postCap', at(cyl(0.050, 0.048, 0.032, mats.darkMetal), px, 0.16 + postH + 0.015, 0)));
      for (const ry of [2.30, 2.94]) {
        addSignBackClamp(u, px, ry, 0.046, 0.056, 0.26, mats);
      }
    }
    // 2 rel pengikat belakang memanjang penuh antar-tiang
    for (const ry of [2.30, 2.94]) {
      u.add(nm('wayfindingBackRail', at(rbox(boardW * 0.90, 0.046, 0.032, mats.galv, BEVEL_PRESET.plate), 0, ry, 0.040)));
    }
    // Bingkai luar + panel papan hijau
    u.add(nm('wayfindingFrame', at(rbox(boardW + 0.05, boardH + 0.05, 0.038, mats.galv, BEVEL_PRESET.plate), 0, 2.62, 0.068)));
    u.add(nm('wayfindingBoard', at(rbox(boardW, boardH, 0.044, mats.green, BEVEL_PRESET.plate), 0, 2.62, 0.072)));
    const dec = makeSignDecal('wayfindingZone', boardW - 0.08, boardH - 0.08, 640, 320, (ctx, w, h) => {
      ctx.fillStyle = '#1f6a3c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 44px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('←  DERMAGA BARAT · SILO', 44, 86);
      ctx.fillText('↑  JEMBATAN TIMBANG', 44, 162);
      ctx.fillText('→  KANTOR & PARKIR STAF', 44, 238);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(36, 124); ctx.lineTo(w - 36, 124);
      ctx.moveTo(36, 200); ctx.lineTo(w - 36, 200);
      ctx.stroke();
    });
    u.add(at(dec, 0, 2.62, 0.098));

    if (crashGuard) addPerimeterGuard(u, 0.98, 0.38, mats);
    return u;
  };

  placeRow(g, count, Math.max(2.6, spacing), () => makeOne());
  return { group: g, lamps: [] };
}

// 8. Polisi Tidur Karet (alur anti-selip, lubang baut tanam, & mata kucing reflektif 2 sisi)
export function buildSpeedBump({ subStyle, count }, mats) {
  const g = new THREE.Group();
  g.name = 'speedBumpGroup';
  const isHeavy = subStyle === 'Varian B (Alternatif)';
  const isDouble = subStyle === 'Varian C (Khusus)';
  const segCount = Math.max(4, Math.min(14, Math.round(count) * 2 + 2));
  const segLen = 0.50;
  const depth = isHeavy ? 0.44 : 0.36;
  const bumpH = isHeavy ? 0.072 : 0.056;

  const makeBumpStrip = (zOff) => {
    const strip = new THREE.Group();
    strip.name = 'speedBumpStrip';
    strip.position.z = zOff;

    const s = new THREE.Shape();
    const hd = depth * 0.5;
    s.moveTo(-hd, 0);
    s.lineTo(hd, 0);
    s.quadraticCurveTo(hd * 0.55, bumpH, 0, bumpH);
    s.quadraticCurveTo(-hd * 0.55, bumpH, -hd, 0);
    s.closePath();

    const totalLen = segCount * segLen;
    for (let i = 0; i < segCount; i++) {
      const geo = smoothCreased(new THREE.ExtrudeGeometry(s, {
        depth: segLen - 0.008,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 1,
        curveSegments: 10,
      }));
      geo.translate(0, 0, -(segLen - 0.008) * 0.5);
      geo.rotateY(Math.PI * 0.5);
      geo.computeBoundingBox();
      if (geo.boundingBox) geo.translate(0, -geo.boundingBox.min.y, 0);
      const cx = -totalLen * 0.5 + (i + 0.5) * segLen;
      const m = new THREE.Mesh(geo, i % 2 === 0 ? mats.yellow : mats.rubber);
      m.name = 'speedBumpModule';
      m.position.x = cx;
      m.castShadow = true;
      m.receiveShadow = true;
      strip.add(m);

      // 3 alur grip anti-selip + 2 kepala baut tanam + 2 mata kucing reflektif putih depan-belakang
      for (const gz of [-0.04, 0, 0.04]) {
        strip.add(nm('gripRib', at(rbox(segLen * 0.78, 0.006, 0.014, mats.darkMetal, { bevel: 0.002, seg: 1 }), cx, bumpH + 0.001, gz)));
      }
      for (const bx of [-0.14, 0.14]) {
        strip.add(nm('anchorBolt', at(cyl(0.011, 0.011, 0.010, mats.steel), cx + bx, bumpH * 0.70, 0.095)));
        strip.add(nm('anchorBolt', at(cyl(0.011, 0.011, 0.010, mats.steel), cx + bx, bumpH * 0.70, -0.095)));
      }
      for (const sz of [-1, 1]) {
        strip.add(nm('catsEyeReflector', at(rbox(0.08, 0.012, 0.022, mats.reflectiveWhite, { bevel: 0.002, seg: 1 }), cx, bumpH * 0.44, sz * (hd * 0.68))));
      }
    }

    for (const sx of [-1, 1]) {
      const capProf = [
        [hd, 0], [hd * 0.85, bumpH * 0.55], [hd * 0.45, bumpH * 0.92], [0.001, bumpH],
      ];
      const cap = nm('speedBumpEndCap', lathe(capProf, mats.rubber));
      cap.position.x = sx * (totalLen * 0.5 + 0.01);
      strip.add(cap);
    }
    return strip;
  };

  if (isDouble) {
    g.add(makeBumpStrip(-0.62));
    g.add(makeBumpStrip(0.62));
  } else {
    g.add(makeBumpStrip(0));
  }
  return { group: g, lamps: [] };
}

// 9. Patok Besi Pelindung Tabrak (Crash Bollard ber-gusset & cincin kait / U-Guard berbaut / Corner L-Guard)
export function buildCrashBollard({ subStyle, count, spacing, scheme }, mats) {
  const g = new THREE.Group();
  g.name = 'crashBollardGroup';
  const mainMat = scheme === 'Standar Lapangan' ? mats.yellow : mats.accent;

  const makeOne = () => {
    if (subStyle === 'Varian B (Alternatif)') {
      return buildUGuard(1.15, 0.92, 0.052, mainMat, mats.darkMetal, {
        boltMat: mats.steel,
        stripeM: mats.stripeYB,
      });
    }
    if (subStyle === 'Varian C (Khusus)') {
      const c = new THREE.Group();
      c.name = 'cornerGuard';
      const u1 = buildUGuard(0.95, 0.92, 0.048, mainMat, mats.darkMetal, { boltMat: mats.steel, stripeM: mats.stripeYB });
      u1.position.set(0.475, 0, 0);
      const u2 = buildUGuard(0.95, 0.92, 0.048, mainMat, mats.darkMetal, { boltMat: mats.steel, stripeM: mats.stripeYB });
      u2.rotation.y = Math.PI * 0.5;
      u2.position.set(0, 0, 0.475);
      c.add(u1, u2);
      return c;
    }

    // Varian A: Crash Bollard berbaut 4 angkur + 4 sirip gusset + pita reflektif + cincin kait rantai
    const u = new THREE.Group();
    u.name = 'crashBollard';
    addBoltedBasePlate(u, 0, 0, 0, 0.34, 0.34, 0.026, mats.darkMetal, mats.steel, {
      gussets: true, postR: 0.088, gussetMat: mainMat,
    });
    u.add(nm('bollardPipe', at(cyl(0.088, 0.088, 0.96, mainMat), 0, 0.50, 0)));
    u.add(nm('hazardBand', at(cyl(0.091, 0.091, 0.16, mats.darkMetal), 0, 0.72, 0)));
    u.add(nm('reflectiveBand', at(cyl(0.092, 0.092, 0.06, mats.reflectiveWhite), 0, 0.84, 0)));
    u.add(nm('hazardBand', at(cyl(0.091, 0.091, 0.12, mats.darkMetal), 0, 0.44, 0)));
    // 2 kuping cincin pengait rantai di kiri-kanan leher atas
    for (const sx of [-1, 1]) {
      const eye = nm('chainRingLug', new THREE.Mesh(
        new THREE.TorusGeometry(0.026, 0.007, arcSeg(0.007), arcSeg(0.026)),
        mats.steel,
      ));
      eye.position.set(sx * 0.104, 0.90, 0);
      eye.castShadow = true;
      u.add(eye);
    }
    const capProf = [
      [0.088, 0.98], [0.082, 1.02], [0.056, 1.055], [0.001, 1.068],
    ];
    u.add(nm('bollardDomeCap', lathe(capProf, mainMat)));
    return u;
  };

  placeRow(g, count, Math.max(1.35, spacing), () => makeOne());
  return { group: g, lamps: [] };
}
