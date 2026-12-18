// Dudukan alas & planter beton jalan/kantor (alas tepat di y = 0, R-SCALE-01).
import * as THREE from 'three';
import { BEVEL_PRESET, rbox, lathe, cyl, at, nm } from '../../../core/helpers.js';

export function buildPlanterBase(baseType, { isShrub, trunkRadius, spread }, mats) {
  const g = new THREE.Group();
  g.name = 'planterBase';

  const bConc = BEVEL_PRESET.concrete;

  if (baseType === 'Pot Beton Kotak') {
    const w = isShrub ? Math.max(0.76, 0.82 * Math.sqrt(spread)) : Math.max(1.18, trunkRadius * 6.0);
    const h = isShrub ? 0.54 : 0.72;
    const footH = 0.035;
    const rimH = 0.07;
    const wallT = 0.075;
    const bodyH = h - footH - rimH;

    // 4 kaki alas kecil agar ada celah bayangan arsitektural rapi di atas ubin/beton
    const fx = w * 0.36;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        g.add(nm('planterFoot', at(rbox(0.14, footH, 0.14, mats.planterTrim, { bevel: 0.008, seg: 1 }), sx * fx, footH * 0.5, sz * fx)));
      }
    }

    // Badan pot beton ber-chamfer
    g.add(nm('planterBody', at(rbox(w * 0.94, bodyH, w * 0.94, mats.planter, bConc), 0, footH + bodyH * 0.5, 0)));

    // 4 dinding bibir atas pot (berongga di tengah tempat media tanah)
    const rimY = footH + bodyH + rimH * 0.5;
    g.add(nm('planterRim', at(rbox(w, rimH, wallT, mats.planterTrim, { bevel: 0.014, seg: 1 }), 0, rimY, (w - wallT) * 0.5)));
    g.add(nm('planterRim', at(rbox(w, rimH, wallT, mats.planterTrim, { bevel: 0.014, seg: 1 }), 0, rimY, -(w - wallT) * 0.5)));
    g.add(nm('planterRim', at(rbox(wallT, rimH, w - wallT * 2, mats.planterTrim, { bevel: 0.014, seg: 1 }), (w - wallT) * 0.5, rimY, 0)));
    g.add(nm('planterRim', at(rbox(wallT, rimH, w - wallT * 2, mats.planterTrim, { bevel: 0.014, seg: 1 }), -(w - wallT) * 0.5, rimY, 0)));

    // Media tanah gelap di dalam bibir pot
    const soilW = w - wallT * 1.9;
    const soilY = footH + bodyH + rimH * 0.32;
    g.add(nm('soilBed', at(rbox(soilW, 0.08, soilW, mats.soil, { bevel: 0.015, seg: 1 }), 0, soilY, 0)));

    return {
      group: g,
      rootY: soilY + 0.025,
      soilRadius: soilW * 0.45,
      boxLen: soilW,
      isLongBox: false,
    };
  }

  if (baseType === 'Ring Beton Trotoar') {
    const outerR = isShrub ? Math.max(0.56, 0.62 * Math.sqrt(spread)) : Math.max(0.88, trunkRadius * 4.4);
    const innerR = outerR - 0.12;
    const kerbH = isShrub ? 0.24 : 0.28;

    // Profil cincin kerb beton ber-chamfer lewat lathe (halus otomatis via arcSeg)
    const profile = [
      [innerR, 0],
      [outerR, 0],
      [outerR, kerbH - 0.03],
      [outerR - 0.025, kerbH],
      [innerR + 0.025, kerbH],
      [innerR, kerbH - 0.025],
      [innerR, 0.04],
    ];
    g.add(nm('concreteKerbRing', lathe(profile, mats.planter)));

    // Alas tanah sedikit menggunung di tengah ring beton
    const soilH = kerbH - 0.04;
    g.add(nm('soilBed', at(cyl(innerR * 1.01, innerR * 1.02, soilH, mats.soil), 0, soilH * 0.5, 0)));

    return {
      group: g,
      rootY: soilH - 0.01,
      soilRadius: innerR * 0.92,
      boxLen: innerR * 1.8,
      isLongBox: false,
    };
  }

  if (baseType === 'Bak Taman') {
    const len = isShrub ? Math.max(2.4, 2.55 * spread) : Math.max(2.6, trunkRadius * 11.0);
    const wid = isShrub ? 0.82 : Math.max(1.12, trunkRadius * 5.2);
    const h = isShrub ? 0.46 : 0.56;
    const plinthH = 0.05;
    const rimH = 0.07;
    const wallT = 0.08;
    const bodyH = h - plinthH - rimH;

    // Kaki plinth sedikit menjorok masuk (detail arsitektur taman kantor)
    g.add(nm('planterPlinth', at(rbox(len - 0.12, plinthH, wid - 0.12, mats.planterTrim, { bevel: 0.01, seg: 1 }), 0, plinthH * 0.5, 0)));
    g.add(nm('planterBody', at(rbox(len - 0.04, bodyH, wid - 0.04, mats.planter, bConc), 0, plinthH + bodyH * 0.5, 0)));

    const rimY = plinthH + bodyH + rimH * 0.5;
    g.add(nm('planterRim', at(rbox(len, rimH, wallT, mats.planterTrim, { bevel: 0.014, seg: 1 }), 0, rimY, (wid - wallT) * 0.5)));
    g.add(nm('planterRim', at(rbox(len, rimH, wallT, mats.planterTrim, { bevel: 0.014, seg: 1 }), 0, rimY, -(wid - wallT) * 0.5)));
    g.add(nm('planterRim', at(rbox(wallT, rimH, wid - wallT * 2, mats.planterTrim, { bevel: 0.014, seg: 1 }), (len - wallT) * 0.5, rimY, 0)));
    g.add(nm('planterRim', at(rbox(wallT, rimH, wid - wallT * 2, mats.planterTrim, { bevel: 0.014, seg: 1 }), -(len - wallT) * 0.5, rimY, 0)));

    const soilL = len - wallT * 1.9;
    const soilW = wid - wallT * 1.9;
    const soilY = plinthH + bodyH + rimH * 0.30;
    g.add(nm('soilBed', at(rbox(soilL, 0.08, soilW, mats.soil, { bevel: 0.015, seg: 1 }), 0, soilY, 0)));

    return {
      group: g,
      rootY: soilY + 0.025,
      soilRadius: soilW * 0.45,
      boxLen: soilL,
      isLongBox: true,
    };
  }

  // Bawaan: 'Tanah / Bebas' — gundukan tanah & mulsa alami rendah menapak tepat di y = 0
  const moundR = isShrub ? Math.max(0.45, 0.55 * spread) : Math.max(0.62, trunkRadius * 3.4);
  const moundH = isShrub ? 0.07 : 0.11;
  const profile = [
    [moundR, 0],
    [moundR * 0.86, moundH * 0.38],
    [moundR * 0.52, moundH * 0.82],
    [moundR * 0.18, moundH],
    [0.001, moundH],
  ];
  g.add(nm('soilMound', lathe(profile, mats.soil)));

  return {
    group: g,
    rootY: moundH * 0.55,
    soilRadius: moundR * 0.78,
    boxLen: moundR * 1.4,
    isLongBox: false,
  };
}
