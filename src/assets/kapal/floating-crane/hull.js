// Lambung ponton baja (pontoonHull), fender karet keliling (hullFenders), dek utama (mainDeck),
// 4 winch tambat & bollard (mooringWinches), 2 rumah spud (spudWells) & 2 tiang spud (spudLegs).
// Koordinat lokal hullRoot: y = 0 di muka air rata-rata (MSL), lunas di y = -draft, dek di y = +freeboard.
// +X haluan (towPoint), -X buritan, +Z kanan (kapal induk K), -Z kiri (tongkang N).
import * as THREE from 'three';
import {
  rbox,
  cyl,
  lathe,
  extrude,
  at,
  nm,
  pivot,
  BEVEL_PRESET,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { M } from '../../../core/materials.js';

const PI = Math.PI;

// Titik profil samping lambung ponton berujung miring 30° (raked swim ends 📐/❓).
export function pontoonFrame(spec) {
  const { loa, beam, depth, draft, freeboard } = spec;
  const xS = -loa / 2;
  const xB = loa / 2;
  const yKeel = -draft;
  const yDeck = freeboard;
  const headlogH = Math.max(1.1, depth * 0.34); // tinggi dinding ujung tegak ❓
  const yRakeTop = yDeck - headlogH;
  // Sudut rake 30° dari horizontal: run = rise / tan(30°)
  const rakeRise = Math.max(0.5, yRakeTop - yKeel);
  const rakeRun = Math.min(loa * 0.14, rakeRise / Math.tan(PI / 6));
  const xSK = xS + rakeRun;
  const xBK = xB - rakeRun;
  return { xS, xB, xSK, xBK, yKeel, yDeck, yRakeTop, hb: beam / 2, headlogH };
}

// Lubang potong permukaan laut (R-WATER-01): di dalam garis air ponton agar air tidak menembus lambung.
export function pontoonWaterCutout(spec) {
  const F = pontoonFrame(spec);
  const insetX = 0.25;
  const insetZ = 0.25;
  // Lebar garis air di y = 0: interpolasi linear pada bagian rake bila yRakeTop > 0
  const tWater = THREE.MathUtils.clamp((0 - F.yKeel) / Math.max(0.1, F.yRakeTop - F.yKeel), 0, 1);
  const x0 = THREE.MathUtils.lerp(F.xSK, F.xS, tWater) + insetX;
  const x1 = THREE.MathUtils.lerp(F.xBK, F.xB, tWater) - insetX;
  const z = F.hb - insetZ;
  return [
    [x0, -z],
    [x1, -z],
    [x1, z],
    [x0, z],
  ];
}

// Bangun lambung ponton kedap air memakai Shape profil samping diekstrusi sepanjang Z.
function buildHullBody(spec, F, mats) {
  const g = new THREE.Group();
  g.name = 'pontoonHull';
  const { xS, xB, xSK, xBK, yKeel, yDeck, yRakeTop } = F;
  const { beam } = spec;

  // 1. Bagian bawah air (antifouling merah: yKeel .. yBootBot)
  const yBootBot = -0.35;
  const yBootTop = +0.35;
  const interpX = (y, isBow) => {
    const t = THREE.MathUtils.clamp((y - yKeel) / Math.max(0.05, yRakeTop - yKeel), 0, 1);
    return isBow ? THREE.MathUtils.lerp(xBK, xB, t) : THREE.MathUtils.lerp(xSK, xS, t);
  };

  const makeSlice = (y0, y1, mat, name, bevel = 0.02) => {
    const s = new THREE.Shape();
    const xL0 = y0 <= yRakeTop ? interpX(y0, false) : xS;
    const xR0 = y0 <= yRakeTop ? interpX(y0, true) : xB;
    const xL1 = y1 <= yRakeTop ? interpX(y1, false) : xS;
    const xR1 = y1 <= yRakeTop ? interpX(y1, true) : xB;
    s.moveTo(xL0, y0);
    s.lineTo(xR0, y0);
    if (y0 < yRakeTop && y1 > yRakeTop) {
      s.lineTo(xB, yRakeTop);
    }
    s.lineTo(xR1, y1);
    s.lineTo(xL1, y1);
    if (y0 < yRakeTop && y1 > yRakeTop) {
      s.lineTo(xS, yRakeTop);
    }
    s.closePath();
    const m = extrude(s, beam, mat, { bevel, curveSegments: 4, bevelSegments: 1 });
    m.geometry.translate(0, 0, -beam / 2);
    return nm(name, m);
  };

  g.add(makeSlice(yKeel, yBootBot, mats.antifouling, 'pontoonHullLower', 0.02));
  g.add(makeSlice(yBootBot, yBootTop, mats.bootTop, 'pontoonBootTop', 0.015));
  g.add(makeSlice(yBootTop, yDeck, mats.hull, 'pontoonHullUpper', 0.02));

  // Pelat gesek samping (rubbing strake) di kedua sisi lambung
  for (const s of [-1, 1]) {
    const z = s * (F.hb + 0.05);
    g.add(nm('hullRubStrake', at(rbox(spec.loa - 1.2, 0.22, 0.12, M.darkSteel, BEVEL_PRESET.steel), 0, yDeck - 0.35, z)));
    g.add(nm('hullRubStrakeLower', at(rbox(spec.loa - 3.6, 0.16, 0.10, M.darkSteel, BEVEL_PRESET.steel), 0, yBootTop + 0.25, z)));
  }

  return g;
}

// Deretan fender karet silinder berat + rantai gantung di sisi +Z & -Z (hullFenders).
function buildFenders(spec, F, mats) {
  const g = new THREE.Group();
  g.name = 'hullFenders';
  const count = Math.max(7, Math.round(spec.loa / 6.2));
  const xStart = -spec.loa * 0.42;
  const xEnd = spec.loa * 0.42;
  const fR = 0.34;
  const fLen = 2.0;
  const fY = F.yDeck - 0.65;

  for (const side of [-1, 1]) {
    const zF = side * (F.hb + fR * 0.85);
    for (let i = 0; i < count; i++) {
      const fx = THREE.MathUtils.lerp(xStart, xEnd, i / (count - 1));
      const fBody = cyl(fR, fR, fLen, M.rubber);
      fBody.rotation.z = PI / 2;
      g.add(nm('cylindricalFender', at(fBody, fx, fY, zF)));
      // Tutup baja ujung fender & rantai gantung ke tepi dek
      for (const ex of [-fLen * 0.5, +fLen * 0.5]) {
        const cap = cyl(fR * 0.65, fR * 0.65, 0.08, M.darkSteel);
        cap.rotation.z = PI / 2;
        g.add(nm('fenderEndCap', at(cap, fx + ex, fY, zF)));
        // Braket/rantai penahan ke tepi dek
        const chainH = F.yDeck - fY;
        g.add(nm('fenderChain', at(cyl(0.035, 0.035, chainH, M.darkSteel), fx + ex * 0.88, fY + chainH * 0.5, side * (F.hb + 0.08))));
      }
    }
    // Fender sudut haluan & buritan
    for (const ex of [F.xS + 0.25, F.xB - 0.25]) {
      const cf = cyl(0.30, 0.30, F.headlogH * 0.72, M.rubber);
      g.add(nm('cornerFender', at(cf, ex, F.yDeck - F.headlogH * 0.42, side * (F.hb + 0.16))));
    }
  }
  return g;
}

// Dek utama anti-licin + bibir coaming tepi 0,25 m + marka keselamatan (mainDeck).
function buildMainDeck(spec, F, mats) {
  const g = new THREE.Group();
  g.name = 'mainDeck';
  const yD = F.yDeck;
  const coamH = 0.25;
  const coamT = 0.14;

  // Pelat dek anti-licin sedikit di atas atap lambung
  g.add(nm('deckPlate', at(rbox(spec.loa - 0.12, 0.08, spec.beam - 0.12, mats.deck, BEVEL_PRESET.plate), 0, yD + 0.03, 0)));

  // Coaming keliling 4 sisi
  for (const s of [-1, 1]) {
    g.add(nm('deckCoamingSide', at(rbox(spec.loa - 0.2, coamH, coamT, mats.hull, BEVEL_PRESET.plate), 0, yD + coamH / 2, s * (F.hb - coamT / 2))));
    // Garis keselamatan kuning di sisi dalam coaming
    g.add(nm('deckSafetyStripe', at(rbox(spec.loa - 0.8, 0.015, 0.18, M.safetyYel, { bevel: 0 }), 0, yD + 0.075, s * (F.hb - 0.42))));
  }
  for (const sx of [-1, 1]) {
    g.add(nm('deckCoamingEnd', at(rbox(coamT, coamH, spec.beam - 0.2, mats.hull, BEVEL_PRESET.plate), sx * (spec.loa / 2 - coamT / 2), yD + coamH / 2, 0)));
  }

  // Manhole inspeksi tangki ballast di dek (4 pasang)
  for (const mx of [-spec.loa * 0.26, -spec.loa * 0.08, spec.loa * 0.18, spec.loa * 0.34]) {
    for (const mz of [-F.hb * 0.62, F.hb * 0.62]) {
      g.add(nm('deckManhole', at(cyl(0.36, 0.38, 0.08, M.darkSteel), mx, yD + 0.10, mz)));
    }
  }
  return g;
}

// 4 winch tambat hidrolik sudut + 8 bollard ganda + fairlead + towPoint haluan (mooringWinches).
function buildMooring(spec, F, mats) {
  const g = new THREE.Group();
  g.name = 'mooringWinches';
  const yD = F.yDeck + 0.07;

  // 4 Winch tambat hidrolik di 4 sudut
  const winchPos = [
    { name: 'chock_bow_port', x: spec.loa * 0.38, z: -F.hb + 2.2, side: -1 },
    { name: 'chock_bow_stbd', x: spec.loa * 0.38, z: +F.hb - 2.2, side: +1 },
    { name: 'chock_stern_port', x: -spec.loa * 0.38, z: -F.hb + 2.2, side: -1 },
    { name: 'chock_stern_stbd', x: -spec.loa * 0.38, z: +F.hb - 2.2, side: +1 },
  ];
  const mooringSockets = {};

  for (const wp of winchPos) {
    const wg = new THREE.Group();
    wg.position.set(wp.x, yD, wp.z);
    // Rangka dasar & pipi winch
    wg.add(nm('winchBedplate', at(rbox(2.1, 0.14, 1.5, M.darkSteel, BEVEL_PRESET.steel), 0, 0.07, 0)));
    for (const sx of [-0.72, +0.72]) {
      wg.add(nm('winchFrameSide', at(rbox(0.16, 1.15, 1.25, mats.accent, BEVEL_PRESET.steel), sx, 0.68, 0)));
    }
    // Drum kabel baja
    const drum = cyl(0.42, 0.42, 1.24, M.steel);
    drum.rotation.z = PI / 2;
    wg.add(nm('winchDrum', at(drum, 0, 0.72, 0)));
    for (const sx of [-0.58, +0.58]) {
      const fl = cyl(0.56, 0.56, 0.07, M.darkSteel);
      fl.rotation.z = PI / 2;
      wg.add(nm('winchDrumFlange', at(fl, sx, 0.72, 0)));
    }
    // Motor hidrolik samping
    const motor = cyl(0.28, 0.28, 0.52, M.darkSteel);
    motor.rotation.z = PI / 2;
    wg.add(nm('winchMotor', at(motor, 1.02, 0.72, 0)));
    g.add(wg);

    // Fairlead/chock di tepi dek sejajar winch
    const chockZ = wp.side * (F.hb - 0.35);
    g.add(nm('mooringFairlead', at(rbox(0.95, 0.42, 0.34, M.darkSteel, BEVEL_PRESET.castIron), wp.x, yD + 0.21, chockZ)));
    mooringSockets[wp.name] = new THREE.Vector3(wp.x, yD + 0.32, wp.side * F.hb);
  }

  // 8 Bollard ganda di sepanjang sisi +Z dan -Z
  const bollardXs = [-spec.loa * 0.28, -spec.loa * 0.06, spec.loa * 0.14, spec.loa * 0.30];
  for (const side of [-1, 1]) {
    const bz = side * (F.hb - 0.55);
    for (const bx of bollardXs) {
      g.add(nm('bollardBase', at(rbox(1.15, 0.10, 0.48, M.darkSteel, BEVEL_PRESET.steel), bx, yD + 0.05, bz)));
      for (const ox of [-0.30, +0.30]) {
        g.add(nm('bollardPost', at(cyl(0.14, 0.15, 0.52, M.darkSteel), bx + ox, yD + 0.34, bz)));
        g.add(nm('bollardCap', at(cyl(0.18, 0.16, 0.08, M.darkSteel), bx + ox, yD + 0.62, bz)));
      }
    }
  }

  // Braket tarik haluan (Smit tow bracket) di (+loa/2, yD, 0)
  const tx = F.xB - 0.85;
  g.add(nm('towBracketBase', at(rbox(1.2, 0.12, 1.4, M.darkSteel, BEVEL_PRESET.steel), tx, yD + 0.06, 0)));
  for (const sz of [-0.28, +0.28]) {
    g.add(nm('towBracketCheek', at(rbox(0.85, 0.52, 0.12, M.darkSteel, BEVEL_PRESET.steel), tx + 0.1, yD + 0.34, sz)));
  }
  const tPin = cyl(0.08, 0.08, 0.72, M.steel);
  tPin.rotation.x = PI / 2;
  g.add(nm('towBracketPin', at(tPin, tx + 0.25, yD + 0.42, 0)));

  return { group: g, mooringSockets, towPoint: new THREE.Vector3(F.xB, F.yDeck + 0.4, 0) };
}

// 2 rumah pemandu spud + gantry angkat (spudWells) & 2 tiang spud gerak vertikal (spudLegs).
function buildSpuds(spec, F, mats) {
  const wells = new THREE.Group();
  wells.name = 'spudWells';
  const legs = pivot('spudLegs', 0, 0, 0);

  const spudX = -spec.loa * 0.36; // dekat buritan, aman jauh dari radius ayun crane & di luar deckHouse ❓
  const spudZs = [-(F.hb - 1.35), +(F.hb - 1.35)];
  const r = spec.spudR;
  const collarR = r + 0.24;
  const wellH = spec.depth + 1.4;
  const gantryH = 4.2;

  for (const sz of spudZs) {
    // Collar baja spud well menembus tepi lambung dari lunas hingga +1.4 m di atas dek
    wells.add(nm('spudWellCollar', at(cyl(collarR, collarR, wellH, mats.hull), spudX, F.yKeel + wellH / 2, sz)));
    wells.add(nm('spudWellFlange', at(cyl(collarR + 0.18, collarR + 0.18, 0.18, M.darkSteel), spudX, F.yDeck + 1.38, sz)));
    // Rangka portal gantry angkat spud
    for (const ox of [-collarR - 0.15, +collarR + 0.15]) {
      wells.add(nm('spudGantryPost', at(rbox(0.24, gantryH, 0.26, M.darkSteel, BEVEL_PRESET.steel), spudX + ox, F.yDeck + gantryH / 2, sz)));
    }
    wells.add(nm('spudGantryBeam', at(rbox(collarR * 2 + 0.65, 0.32, 0.42, M.darkSteel, BEVEL_PRESET.steel), spudX, F.yDeck + gantryH + 0.14, sz)));
    const shv = cyl(0.32, 0.32, 0.18, M.steel);
    shv.rotation.x = PI / 2;
    wells.add(nm('spudGantrySheave', at(shv, spudX, F.yDeck + gantryH + 0.45, sz)));

    // Tiang spud baja berat berujung kerucut + pita keselamatan kuning (pada posisi spudDrop = 0, ujung bawah sejajar lunas!)
    const coneH = 1.6;
    const shaftH = spec.spudH - coneH;
    const legBaseY = F.yKeel; // ujung kerucut di yKeel saat spudDrop = 0, turun -v saat spudDrop = v
    const profile = [
      [0.02, 0],
      [r, coneH],
      [r, spec.spudH],
      [r * 0.85, spec.spudH + 0.12],
      [0.02, spec.spudH + 0.12],
    ];
    legs.add(nm('spudLegShaft', at(lathe(profile, M.darkSteel), spudX, legBaseY, sz)));
    // Pita kuning penanda kedalaman spud
    for (const bandY of [coneH + shaftH * 0.35, coneH + shaftH * 0.68, spec.spudH - 0.65]) {
      legs.add(nm('spudLegBand', at(cyl(r + 0.015, r + 0.015, 0.32, M.safetyYel), spudX, legBaseY + bandY, sz)));
    }
    // Lubang pin pengunci (visual boss) di sisi luar
    for (let k = 0; k < 5; k++) {
      const py = coneH + 2.5 + k * 2.2;
      if (py < spec.spudH - 1.2) {
        const pinBoss = cyl(0.10, 0.10, r * 2 + 0.06, M.steel);
        pinBoss.rotation.z = PI / 2;
        legs.add(nm('spudPinHole', at(pinBoss, spudX, legBaseY + py, sz)));
      }
    }
  }

  mergeStaticByMaterial(legs, 'spudLegs', { recursive: true });
  return { wells, legs, spudX, spudZs };
}

export function buildPontoon(spec, mats) {
  const group = new THREE.Group();
  group.name = 'pontoonAssembly';
  const F = pontoonFrame(spec);

  const hullG = buildHullBody(spec, F, mats);
  const fendersG = buildFenders(spec, F, mats);
  const deckG = buildMainDeck(spec, F, mats);
  const mooring = buildMooring(spec, F, mats);
  const spuds = buildSpuds(spec, F, mats);

  group.add(hullG, fendersG, deckG, mooring.group, spuds.wells);
  mergeStaticByMaterial(group, 'pontoonAssembly', { recursive: true });

  // spudLegs tetap terpisah karena bergerak vertikal lewat joint spudDrop
  group.add(spuds.legs);

  return {
    group,
    frame: F,
    spudLegs: spuds.legs,
    mooringSockets: mooring.mooringSockets,
    towPoint: mooring.towPoint,
  };
}
