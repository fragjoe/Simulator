// Submodul tumpukan material baja kelas pelabuhan Pier C Open Storage (adaptasi Portacaba pier-c-yard.js).
// Varian: steelPlates (pelat baja lembaran), hBeamRack (rak balok H-beam), pipeRack (rak pipa bertingkat).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, ibeam, arcSeg, smoothCreased, BEVEL_PRESET, at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';

// Silinder berongga halus untuk pipa baja (normal keluar, R-MESH-02 & R-SMOOTH-01).
function hollowPipe(rOut, rIn, len, mat) {
  const s = arcSeg(rOut);
  const h = len * 0.5;
  const b = Math.min(0.01, (rOut - rIn) * 0.25, len * 0.05);
  const pts = [
    new THREE.Vector2(rIn + b, -h),
    new THREE.Vector2(rOut - b, -h),
    new THREE.Vector2(rOut, -h + b),
    new THREE.Vector2(rOut, h - b),
    new THREE.Vector2(rOut - b, h),
    new THREE.Vector2(rIn + b, h),
    new THREE.Vector2(rIn, h - b),
    new THREE.Vector2(rIn, -h + b),
    new THREE.Vector2(rIn + b, -h),
  ];
  const g = smoothCreased(new THREE.LatheGeometry(pts, s), 35);
  g.userData.arc = { r: rOut, seg: s };
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// 1. Tumpukan Pelat Baja Lembaran (Steel Plate Stack — 4 pak × 4 pelat 10,5 × 3,2 m di atas dunnage).
export function buildSteelPlatesStack(parent, mats, layers = 4) {
  const staticG = new THREE.Group();
  staticG.name = 'steelPlatesStatic';
  const nPacks = THREE.MathUtils.clamp(Math.round(layers), 2, 4);
  const pLen = 10.5; // 📐 pelat baja kapal/konstruksi 10,5 × 3,2 m
  const pWid = 3.2;
  const sheetH = 0.095;
  const sheetGap = 0.016;
  const sheetsPerPack = 4;
  const packDun = 0.18;
  const packH = sheetsPerPack * sheetH + (sheetsPerPack - 1) * sheetGap;

  for (let pack = 0; pack < nPacks; pack++) {
    const yPack = pack * (packDun + packH);
    // 3 balok kayu dunnage per pak
    for (const dx of [-3.6, 0, 3.6]) {
      staticG.add(at(nm('dunnageTimber', rbox(0.24, packDun, pWid + 0.24, mats.dunnageWood, BEVEL_PRESET.concrete)),
        dx, yPack + packDun * 0.5, 0));
    }
    // 4 lembar pelat baja bertumpuk dengan variasi offset & warna mill-scale / charcoal / oxide
    const ySheets = yPack + packDun;
    for (let s = 0; s < sheetsPerPack; s++) {
      const sy = ySheets + s * (sheetH + sheetGap) + sheetH * 0.5;
      const xOff = (((s + pack) % 3) - 1) * 0.035;
      const mat = (pack + s) % 5 === 0 ? mats.plateOxide : (s % 2 === 0 ? mats.plateMill : mats.plateDark);
      staticG.add(at(nm('steelPlateSheet', rbox(pLen, sheetH, pWid, mat, BEVEL_PRESET.steel)),
        xOff, sy, 0));
    }
    // 2 sabuk pengikat baja (strapping band) melingkari tiap pak + label pengiriman putih
    for (const dx of [-3.6, 3.6]) {
      staticG.add(at(nm('plateStrap', rbox(0.06, 0.014, pWid + 0.06, M.darkSteel, { bevel: 0.002, seg: 1 })),
        dx, ySheets + packH + 0.005, 0));
      for (const sz of [-1, 1]) {
        staticG.add(at(nm('plateStrap', rbox(0.06, packH + 0.02, 0.014, M.darkSteel, { bevel: 0.002, seg: 1 })),
          dx, ySheets + packH * 0.5, sz * (pWid * 0.5 + 0.025)));
      }
    }
    staticG.add(at(nm('shippingTag', rbox(0.018, 0.14, 0.40, mats.tagWhite, { bevel: 0.003, seg: 1 })),
      pLen * 0.5 + 0.015, ySheets + packH * 0.62, 0));
  }

  mergeStaticByMaterial(staticG, 'steelPlatesStack', { recursive: true });
  parent.add(staticG);
  const totalH = nPacks * (packDun + packH) + 0.02;
  return { totalH, widthX: pLen, depthZ: pWid + 0.24 };
}

// 2. Rak Balok Baja H-Beam Bertingkat (4 tingkat balok H-beam 11,4 m dalam rak tiang stanchion kuning).
export function buildHBeamRack(parent, mats, layers = 4) {
  const staticG = new THREE.Group();
  staticG.name = 'hBeamRackStatic';
  const nPacks = THREE.MathUtils.clamp(Math.round(layers), 2, 4);
  const bLen = 11.4; // 📐 balok profil H-beam 11,4 m (standar 12 m potong)
  const bh = 0.36;
  const bw = 0.28;
  const dunH = 0.16;
  const layerPitch = dunH + bh + 0.03;
  const packH = layerPitch * 2;
  const totalRackH = nPacks * packH + 0.36;

  // 4 tiang baja stanchion vertikal + pelat dasar + tutup keselamatan kuning
  for (const dx of [-3.8, 3.8]) {
    for (const dz of [-1.28, 1.28]) {
      staticG.add(at(nm('stanchionBase', rbox(0.38, 0.07, 0.38, M.darkSteel, BEVEL_PRESET.steel)),
        dx, 0.035, dz));
      staticG.add(at(nm('stanchionPost', rbox(0.18, totalRackH, 0.18, mats.stanchion, BEVEL_PRESET.steel)),
        dx, totalRackH * 0.5, dz));
      staticG.add(at(nm('stanchionCap', rbox(0.21, 0.14, 0.21, M.safetyYel, BEVEL_PRESET.steel)),
        dx, totalRackH + 0.05, dz));
    }
    // Palang dasar pengikat antar tiang stanchion kiri-kanan (duduk di y = 0)
    staticG.add(at(nm('stanchionTie', rbox(0.14, 0.07, 2.56, M.darkSteel, { bevel: 0.005, seg: 1 })),
      dx, 0.035, 0));
  }

  for (let pack = 0; pack < nPacks; pack++) {
    const yPack = pack * packH;
    for (let sub = 0; sub < 2; sub++) {
      const ySub = yPack + sub * layerPitch;
      for (const dx of [-3.8, 0, 3.8]) {
        staticG.add(at(nm('dunnageTimber', rbox(0.22, dunH, 2.34, mats.dunnageWood, BEVEL_PRESET.concrete)),
          dx, ySub + dunH * 0.5, 0));
      }
      // 5 profil H-beam sejajar per sub-lapis (memakai helper ibeam asli, axis 'x')
      for (let i = 0; i < 5; i++) {
        const bz = (i - 2) * (bw + 0.10);
        const beam = nm('hBeamSteel', ibeam(bw, bh, bLen, mats.beamSteel, { axis: 'x', flangeT: 0.036, webT: 0.028, bevel: 0.006 }));
        beam.position.set(0, ySub + dunH + bh * 0.5, bz);
        staticG.add(beam);
      }
    }
    // Sabuk baja pengikat pak di kiri & kanan
    for (const dx of [-3.1, 3.1]) {
      for (const sz of [-1, 1]) {
        staticG.add(at(nm('beamStrap', rbox(0.05, packH - 0.06, 0.014, M.darkSteel, { bevel: 0.002, seg: 1 })),
          dx, yPack + packH * 0.5, sz * 1.04));
      }
      staticG.add(at(nm('beamStrap', rbox(0.05, 0.014, 2.10, M.darkSteel, { bevel: 0.002, seg: 1 })),
        dx, yPack + packH - 0.025, 0));
    }
  }

  mergeStaticByMaterial(staticG, 'hBeamRack', { recursive: true });
  parent.add(staticG);
  return { totalH: totalRackH + 0.12, widthX: bLen, depthZ: 2.94 };
}

// 3. Rak Pipa Baja Bertingkat (4 tingkat pipa 11,4 m dalam rak stanchion + tutup pelindung biru).
export function buildPipeRack(parent, mats, layers = 4) {
  const staticG = new THREE.Group();
  staticG.name = 'pipeRackStatic';
  const nTiers = THREE.MathUtils.clamp(Math.round(layers), 2, 4);
  const pLen = 11.4;
  const rOut = 0.22; // 📐 pipa baja industri Ø 440 mm
  const rIn = 0.185;
  const dunH = 0.16;
  const rowStepY = rOut * 1.76;
  const tierPipesH = rOut * 2 + rowStepY;
  const tierPitch = dunH + tierPipesH + 0.06;
  const totalRackH = nTiers * tierPitch + 0.36;

  // 4 tiang baja stanchion + pelat dasar + palang bawah + tutup kuning
  for (const dx of [-3.8, 3.8]) {
    for (const dz of [-1.25, 1.25]) {
      staticG.add(at(nm('stanchionBase', rbox(0.38, 0.07, 0.38, M.darkSteel, BEVEL_PRESET.steel)),
        dx, 0.035, dz));
      staticG.add(at(nm('stanchionPost', rbox(0.18, totalRackH, 0.18, mats.stanchion, BEVEL_PRESET.steel)),
        dx, totalRackH * 0.5, dz));
      staticG.add(at(nm('stanchionCap', rbox(0.21, 0.14, 0.21, M.safetyYel, BEVEL_PRESET.steel)),
        dx, totalRackH + 0.05, dz));
    }
    staticG.add(at(nm('stanchionTie', rbox(0.14, 0.07, 2.50, M.darkSteel, { bevel: 0.005, seg: 1 })),
      dx, 0.035, 0));
  }

  for (let tier = 0; tier < nTiers; tier++) {
    const yBase = tier * tierPitch;
    for (const dx of [-3.8, 0, 3.8]) {
      staticG.add(at(nm('dunnageTimber', rbox(0.22, dunH, 2.30, mats.dunnageWood, BEVEL_PRESET.concrete)),
        dx, yBase + dunH * 0.5, 0));
    }
    const blueCaps = tier % 2 === 1;
    // 2 baris bersarang (4 pipa bawah + 3 pipa atas) agar kuat, rapi, dan hemat segitiga
    for (let row = 0; row < 2; row++) {
      const cnt = row === 0 ? 4 : 3;
      const cy = yBase + dunH + rOut + row * rowStepY;
      for (let i = 0; i < cnt; i++) {
        const cz = (i - (cnt - 1) * 0.5) * (rOut * 2.08);
        if (blueCaps) {
          const pipe = nm('rackSteelPipe', cyl(rOut, rOut, pLen, mats.rackPipe));
          pipe.rotation.z = Math.PI / 2;
          pipe.position.set(0, cy, cz);
          staticG.add(pipe);
          // Tutup pelindung ujung pipa biru di kedua ujung ±X
          for (const sx of [-1, 1]) {
            const cap = nm('pipeEndCapBlue', cyl(rOut + 0.012, rOut + 0.012, 0.14, mats.pipeCapBlue));
            cap.rotation.z = Math.PI / 2;
            cap.position.set(sx * (pLen * 0.5 + 0.04), cy, cz);
            staticG.add(cap);
          }
        } else {
          const pipe = nm('rackSteelPipe', hollowPipe(rOut, rIn, pLen, mats.rackPipe));
          pipe.rotation.z = Math.PI / 2;
          pipe.position.set(0, cy, cz);
          staticG.add(pipe);
          for (const sx of [-1, 1]) {
            const rim = nm('pipeWeldBevel', hollowPipe(rOut + 0.002, rIn - 0.001, 0.04, M.steel));
            rim.rotation.z = Math.PI / 2;
            rim.position.set(sx * (pLen * 0.5 - 0.02), cy, cz);
            staticG.add(rim);
          }
        }
      }
    }
    // Sabuk baja pengikat tingkat pipa
    for (const dx of [-3.1, 3.1]) {
      for (const sz of [-1, 1]) {
        staticG.add(at(nm('pipeStrap', rbox(0.05, tierPipesH + 0.02, 0.014, M.darkSteel, { bevel: 0.002, seg: 1 })),
          dx, yBase + dunH + tierPipesH * 0.5, sz * 1.02));
      }
      staticG.add(at(nm('pipeStrap', rbox(0.05, 0.014, 2.06, M.darkSteel, { bevel: 0.002, seg: 1 })),
        dx, yBase + dunH + tierPipesH + 0.008, 0));
    }
  }

  mergeStaticByMaterial(staticG, 'pipeRack', { recursive: true });
  parent.add(staticG);
  return { totalH: totalRackH + 0.12, widthX: pLen + 0.22, depthZ: 2.88 };
}
