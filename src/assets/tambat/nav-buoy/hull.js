// Badan ponton terapung, fender karet garis air, tabung pemberat bawah air & dek servis (NB).
// Satuan: meter. y = 0 = muka air laut rata-rata (MSL).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  lathe,
  pipeBetween,
  gussetPlate,
  at,
  nm,
  arcSeg,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

// Kontur lubang bidang air laut di y = 0 agar air tidak menembus badan ponton (R-WATER-01).
export function buoyWaterCutout(spec) {
  const r = Math.max(0.4, spec.hullRadius - 0.04);
  const segs = 36;
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([+(Math.cos(a) * r).toFixed(4), +(Math.sin(a) * r).toFixed(4)]);
  }
  return pts;
}

// Profil radial ponton (r, y) dari dasar skirt atas air hingga tepi dek.
function hullOuterProfile(spec) {
  const R = spec.hullRadius;
  const F = spec.freeboard;
  return [
    [spec.skirtRadius, -0.42],
    [R * 0.72, -0.34],
    [R * 0.94, -0.14],
    [R, 0.0],
    [R, 0.44],
    [R * 0.96, 0.56],
    [R * 0.84, F - 0.06],
    [R * 0.81, F],
  ];
}

// Bangun badan ponton utama (warna solid atau belang vertikal merah-putih untuk Safe Water).
function buildPontoonBody(spec, mats) {
  const g = new THREE.Group();
  g.name = 'pontoonHull';
  const prof = hullOuterProfile(spec);
  const R = spec.hullRadius;
  const F = spec.freeboard;

  if (spec.striped) {
    // 8 sektor belang vertikal merah-putih (45° per sektor, segmen 6 → step 7.5°, 0 faceting).
    const sectors = 8;
    const dPhi = (Math.PI * 2) / sectors;
    const pts = prof.map(([r, y]) => new THREE.Vector2(r, y));
    for (let i = 0; i < sectors; i++) {
      const geo = new THREE.LatheGeometry(pts, 6, i * dPhi, dPhi);
      geo.computeVertexNormals();
      const mat = i % 2 === 0 ? mats.ialaPrimary : mats.ialaSecondary;
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(nm('pontoonHull', m));
    }
    // Tutup datar bawah & atas agar lambung kedap air penuh.
    const topCap = cyl(R * 0.81, R * 0.81, 0.04, mats.ialaSecondary, 48);
    g.add(nm('pontoonHull', at(topCap, 0, F - 0.02, 0)));
    const botCap = cyl(spec.skirtRadius + 0.02, spec.skirtRadius, 0.06, mats.antifouling, 36);
    g.add(nm('pontoonHull', at(botCap, 0, -0.43, 0)));
  } else {
    const fullProf = [[0.002, -0.42], ...prof, [0.002, F]];
    g.add(nm('pontoonHull', lathe(fullProf, mats.ialaPrimary, 48)));
  }

  // Pita garis air tipis (boot-top) di sekitar y = 0.
  const bootProf = [
    [R - 0.01, -0.08],
    [R + 0.012, -0.06],
    [R + 0.012, 0.06],
    [R - 0.01, 0.08],
  ];
  g.add(nm('pontoonHull', lathe(bootProf, M.darkSteel, 48)));

  // Cincin fender karet keliling di atas garis air (y = 0.14 .. 0.38 m) dengan sabuk penahan baja.
  const fR = R + 0.085;
  const fenderProf = [
    [R - 0.01, 0.13],
    [fR - 0.03, 0.14],
    [fR, 0.18],
    [fR, 0.34],
    [fR - 0.03, 0.38],
    [R - 0.01, 0.39],
  ];
  g.add(nm('fenderRing', lathe(fenderProf, M.rubber, 48)));

  // Sabuk pengikat atas & bawah fender karet + baut penahan keliling.
  for (const sy of [0.125, 0.395]) {
    const band = lathe(
      [
        [R - 0.005, sy - 0.015],
        [R + 0.032, sy - 0.012],
        [R + 0.032, sy + 0.012],
        [R - 0.005, sy + 0.015],
      ],
      M.darkSteel,
      48
    );
    g.add(nm('fenderRing', band));
  }

  // 12 blok bantalan penguat vertikal fender keliling.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = rbox(0.055, 0.25, 0.04, M.darkSteel, { bevel: 0.01, seg: 1 });
    rib.position.set(Math.cos(a) * (R + 0.072), 0.26, Math.sin(a) * (R + 0.072));
    rib.rotation.y = -a + Math.PI / 2;
    g.add(nm('fenderRing', rib));
  }

  return g;
}

// Bangun tabung pemberat bawah air, sirip stabilisator, cincin ballast & mata tambat.
function buildSubmergedSkirt(spec, mats) {
  const g = new THREE.Group();
  g.name = 'submergedSkirt';
  const sR = spec.skirtRadius;
  const draft = spec.draft;

  // Tabung pemberat bawah air (cat antifouling) dari y = -0.38 hingga -draft + 0.16.
  const skirtProf = [
    [0.002, -draft + 0.12],
    [sR * 0.92, -draft + 0.12],
    [sR, -draft + 0.18],
    [sR, -0.38],
    [0.002, -0.38],
  ];
  g.add(nm('submergedSkirt', lathe(skirtProf, mats.antifouling, 36)));

  // Cincin pemberat ballast baja cor berat di ujung bawah tabung.
  const balR = sR + 0.14;
  const ballastProf = [
    [sR - 0.02, -draft + 0.14],
    [balR - 0.02, -draft + 0.14],
    [balR, -draft + 0.18],
    [balR, -draft + 0.40],
    [balR - 0.02, -draft + 0.44],
    [sR - 0.02, -draft + 0.44],
  ];
  g.add(nm('submergedSkirt', lathe(ballastProf, M.darkSteel, 36)));

  // 4 sirip stabilisator vertikal antara dasar ponton dan tabung pemberat.
  const finW = spec.hullRadius * 0.62 - sR;
  const finH = Math.max(0.55, draft - 0.85);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = gussetPlate(finW, finH, 0.04, mats.antifouling, { bevel: 0.008, tip: 0.06 });
    const holder = new THREE.Group();
    holder.rotation.y = a;
    fin.position.set(sR - 0.02, -0.36, 0);
    fin.rotation.x = Math.PI; // menghadap ke bawah dari dasar ponton (tanpa scale negatif agar normal tetap keluar)
    holder.add(nm('submergedSkirt', fin));
    g.add(holder);
  }

  // Mata tambat berat (mooring padeye) di pusat bawah tabung pemberat: pusat lubang di y = -draft.
  const basePlate = cyl(0.24, 0.24, 0.05, M.darkSteel, 24);
  g.add(nm('mooringPadeye', at(basePlate, 0, -draft + 0.12, 0)));

  const cheekH = 0.14;
  for (const dz of [-0.045, 0.045]) {
    const cheek = rbox(0.18, cheekH, 0.032, M.darkSteel, { bevel: 0.008, seg: 1 });
    g.add(nm('mooringPadeye', at(cheek, 0, -draft + 0.055, dz)));
  }
  const pin = cyl(0.028, 0.028, 0.15, M.steel, 16);
  pin.rotation.x = Math.PI / 2;
  g.add(nm('mooringPadeye', at(pin, 0, -draft, 0)));

  // Cincin shackle tambat melingkari pin.
  const shackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.02, arcSeg(0.02, 12), arcSeg(0.065, 24)),
    M.darkSteel
  );
  shackle.castShadow = true;
  shackle.receiveShadow = true;
  g.add(nm('mooringPadeye', at(shackle, 0, -draft - 0.03, 0)));

  return g;
}

// Bangun dek servis bundar, 2 palka baterai, 2 mata angkat, flens dudukan menara & pegangan tepi.
function buildPontoonDeck(spec, mats) {
  const g = new THREE.Group();
  g.name = 'pontoonDeck';
  const F = spec.freeboard;
  const deckR = spec.hullRadius * 0.81;

  // Pelat dek anti-licin utama + bibir coaming tepi.
  const deckPlate = cyl(deckR - 0.02, deckR, 0.045, M.darkSteel, 48);
  g.add(nm('pontoonDeck', at(deckPlate, 0, F + 0.022, 0)));

  const coamingProf = [
    [deckR - 0.07, F + 0.02],
    [deckR - 0.01, F + 0.02],
    [deckR - 0.01, F + 0.085],
    [deckR - 0.06, F + 0.085],
    [deckR - 0.07, F + 0.045],
  ];
  g.add(nm('pontoonDeck', lathe(coamingProf, mats.ialaPrimary, 48)));

  // 2 tutup palka baterai kedap air di sisi +Z dan -Z dek.
  const hatchOffset = deckR * 0.44;
  for (const sz of [-1, 1]) {
    const hz = sz * hatchOffset;
    const collar = cyl(0.24, 0.25, 0.07, M.darkSteel, 28);
    g.add(nm('batteryHatch', at(collar, 0, F + 0.075, hz)));
    const lid = cyl(0.26, 0.26, 0.032, mats.ialaPrimary, 28);
    g.add(nm('batteryHatch', at(lid, 0, F + 0.125, hz)));
    // 6 baut pengunci keliling tutup palka.
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = cyl(0.014, 0.014, 0.024, M.steel, 8);
      g.add(nm('batteryHatch', at(bolt, Math.cos(ba) * 0.22, F + 0.145, hz + Math.sin(ba) * 0.22)));
    }
    // Gagang buka tutup palka.
    const handle = rbox(0.14, 0.022, 0.024, M.steel, { bevel: 0.006, seg: 1 });
    g.add(nm('batteryHatch', at(handle, 0, F + 0.155, hz)));
  }

  // 2 mata angkat (lifting lug) berat di sisi ±X bahu dek untuk derek perawatan.
  const lugR = deckR - 0.11;
  for (const sx of [-1, 1]) {
    const lx = sx * lugR;
    const pad = rbox(0.18, 0.035, 0.14, M.darkSteel, { bevel: 0.008, seg: 1 });
    g.add(nm('liftingLug', at(pad, lx, F + 0.055, 0)));
    const ear = rbox(0.12, 0.16, 0.036, M.darkSteel, { bevel: 0.01, seg: 1 });
    g.add(nm('liftingLug', at(ear, lx, F + 0.145, 0)));
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.018, arcSeg(0.018, 12), arcSeg(0.052, 20)),
      M.steel
    );
    ring.castShadow = true;
    ring.receiveShadow = true;
    g.add(nm('liftingLug', at(ring, lx, F + 0.21, 0)));
  }

  // 4 pelat flens dudukan kaki menara kisi (tepat di koordinat kaki menara, R-MATE-01).
  const legR = spec.towerBaseR;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const fx = Math.cos(a) * legR;
    const fz = Math.sin(a) * legR;
    const flange = cyl(0.12, 0.13, 0.035, M.darkSteel, 20);
    g.add(nm('pontoonDeck', at(flange, fx, F + 0.055, fz)));
    for (let b = 0; b < 4; b++) {
      const ba = a + (b * Math.PI) / 2;
      const bolt = cyl(0.014, 0.014, 0.03, M.steel, 8);
      g.add(nm('pontoonDeck', at(bolt, fx + Math.cos(ba) * 0.088, F + 0.08, fz + Math.sin(ba) * 0.088)));
    }
  }

  // 2 pegangan servis melengkung di tepi dek dekat tangga (+Z dan -Z).
  for (const s of [-1, 1]) {
    const gx = s * 0.36;
    const gz = deckR - 0.15;
    const pA = new THREE.Vector3(gx, F + 0.05, gz);
    const pB = new THREE.Vector3(gx, F + 0.28, gz);
    const pC = new THREE.Vector3(gx * 0.55, F + 0.28, gz + 0.04);
    const pD = new THREE.Vector3(gx * 0.55, F + 0.05, gz + 0.04);
    g.add(pipeBetween(pA, pB, 0.018, M.steel, 'pontoonDeck', 12));
    g.add(pipeBetween(pB, pC, 0.018, M.steel, 'pontoonDeck', 12));
    g.add(pipeBetween(pC, pD, 0.018, M.steel, 'pontoonDeck', 12));
  }

  return g;
}

export function buildHull(spec, mats) {
  const group = new THREE.Group();
  group.name = 'buoyHullAssembly';

  const pontoonHull = buildPontoonBody(spec, mats);
  const submergedSkirt = buildSubmergedSkirt(spec, mats);
  const pontoonDeck = buildPontoonDeck(spec, mats);

  mergeStaticByMaterial(pontoonHull, 'pontoonHull', { recursive: true });
  mergeStaticByMaterial(submergedSkirt, 'submergedSkirt', { recursive: true });
  mergeStaticByMaterial(pontoonDeck, 'pontoonDeck', { recursive: true });

  group.add(pontoonHull, submergedSkirt, pontoonDeck);
  return { group };
}
