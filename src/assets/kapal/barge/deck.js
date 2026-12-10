// Dek & kurungan muatan tongkang (N): pelat dek, siku tepi, manhole, dinding muatan 4 sisi (pelat + pita atas,
// penguat horizontal, tiang H-beam luar + doubling plate, tiang miring penopang, gerbang buang air), tangga dinding,
// bollard ganda, braket tunda Smit + fairlead, tali kekang rantai + pelat segitiga, jangkar + winch tangan,
// tiang lampu navigasi surya, pagar lepas pasang, papan tanda.
// Koordinat lokal bargeBody (y = 0 lunas, dek y = depth).
import * as THREE from 'three';
import { rbox, cyl, lathe, extrude, ibeam, at, nm, pipeBetween, canvasTexture, decal, facets } from '../../../core/helpers.js';
import { createLadder } from '../../../komponen/ladder.js';
import { ringLathe } from './hull.js';

const UP = new THREE.Vector3(0, 1, 0);

// I-beam di antara dua titik (tiang miring penopang).
function ibeamBetween(a, b, size, mat, name) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = ibeam(size, size, len, mat, { axis: 'y', bevel: 0.006 });
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  return nm(name, m);
}

// Bollard ganda (📐 pipa 12" = Ø0,32 m) di atas pelat dasar, sumbu dua tiang sepanjang `axis`.
function doubleBollard(mats, along = 'x') {
  const g = new THREE.Group();
  g.name = 'mooringBollard';
  const base = along === 'x' ? rbox(1.15, 0.03, 0.5, mats.darkSteel, { bevel: 0.008, seg: 1 }) : rbox(0.5, 0.03, 1.15, mats.darkSteel, { bevel: 0.008, seg: 1 });
  g.add(nm('bollardBasePlate', at(base, 0, 0.015, 0)));
  const prof = [[0.16, 0.0], [0.16, 0.42], [0.2, 0.45], [0.2, 0.52], [0.17, 0.535], [0.001, 0.54]];
  for (const s of [-1, 1]) {
    const p = lathe(prof, mats.darkSteel);
    p.position.set(along === 'x' ? s * 0.32 : 0, 0.03, along === 'x' ? 0 : s * 0.32);
    g.add(nm('bollardPost', p));
  }
  return g;
}

// Braket tunda Smit: 2 pelat tegak bermata + pin melintang + pelat dasar (📐 WLL 102 t).
function smitBracket(mats) {
  const g = new THREE.Group();
  g.name = 'towBracket';
  g.add(nm('towBracketBase', at(rbox(0.7, 0.03, 0.55, mats.darkSteel, { bevel: 0.008, seg: 1 }), 0, 0.015, 0)));
  const shp = new THREE.Shape();
  shp.moveTo(-0.3, 0);
  shp.lineTo(0.3, 0);
  shp.lineTo(0.18, 0.42);
  shp.absarc(0, 0.42, 0.18, 0, Math.PI, false);
  shp.lineTo(-0.3, 0);
  const hole = new THREE.Path();
  hole.absarc(0, 0.42, 0.07, 0, Math.PI * 2, true);
  shp.holes.push(hole);
  for (const s of [-1, 1]) {
    const pl = extrude(shp, 0.05, mats.darkSteel, { bevel: 0 });
    pl.position.set(0, 0.03, s * 0.11 - 0.025);
    g.add(nm('towBracketPlate', pl));
  }
  const pin = cyl(0.065, 0.065, 0.34, mats.steel);
  pin.rotation.x = Math.PI / 2;
  g.add(nm('towBracketPin', at(pin, 0, 0.45, 0)));
  return g;
}

// Fairlead tertutup (closed chock) berlubang oval nyata, tegak di tepi dek; arah lubang sepanjang X.
function closedChock(mats) {
  const shp = new THREE.Shape();
  const w = 0.9, h = 0.55, r = 0.12;
  shp.moveTo(-w / 2 + r, 0);
  shp.lineTo(w / 2 - r, 0);
  shp.quadraticCurveTo(w / 2, 0, w / 2, r);
  shp.lineTo(w / 2, h - r);
  shp.quadraticCurveTo(w / 2, h, w / 2 - r, h);
  shp.lineTo(-w / 2 + r, h);
  shp.quadraticCurveTo(-w / 2, h, -w / 2, h - r);
  shp.lineTo(-w / 2, r);
  shp.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, h * 0.52, 0.28, 0.15, 0, Math.PI * 2, true);
  shp.holes.push(hole);
  const m = extrude(shp, 0.28, mats.darkSteel, { bevel: 0.006 });
  // bentuk di bidang XY (lebar X) → putar agar lebar sepanjang Z, tebal sepanjang X
  m.rotation.y = Math.PI / 2;
  m.position.x = -0.14; // tebal 0,28 m terpusat di x = 0
  const g = new THREE.Group();
  g.name = 'towFairlead';
  g.add(nm('towFairlead', m));
  return g;
}

// Jangkar stockless (📐 ±0,7 t): batang, mahkota, 2 lengan cakar, segel.
function stocklessAnchor(mats) {
  const g = new THREE.Group();
  g.name = 'bowAnchor';
  g.add(nm('anchorShank', at(rbox(0.16, 1.3, 0.12, mats.anchor, { bevel: 0.02, seg: 1 }), 0, 0.65, 0)));
  g.add(nm('anchorCrown', at(rbox(0.5, 0.18, 0.22, mats.anchor, { bevel: 0.03, seg: 1 }), 0, 0.09, 0)));
  for (const s of [-1, 1]) {
    const shp = new THREE.Shape([
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.26, 0.0),
      new THREE.Vector2(0.44, 0.62),
      new THREE.Vector2(0.3, 0.66),
      new THREE.Vector2(0.06, 0.2),
    ]);
    const f = extrude(shp, 0.1, mats.anchor, { bevel: 0.015 });
    f.scale.x = s;
    f.position.set(0, 0.02, -0.05);
    g.add(nm('anchorFluke', f));
  }
  const ring = ringLathe(0.09, 0.025, mats.anchor, 10);
  ring.rotation.x = Math.PI / 2;
  g.add(nm('anchorShackle', at(ring, 0, 1.38, 0)));
  return g;
}

// Winch tangan 5 t (📐 KY35): rangka, drum, roda gigi, engkol.
function handWinch(mats) {
  const g = new THREE.Group();
  g.name = 'anchorWinch';
  g.add(nm('winchBase', at(rbox(1.1, 0.06, 0.9, mats.darkSteel, { bevel: 0.01, seg: 1 }), 0, 0.03, 0)));
  for (const s of [-1, 1]) {
    g.add(nm('winchSidePlate', at(rbox(0.7, 0.62, 0.04, mats.winch, { bevel: 0.008, seg: 1 }), 0, 0.37, s * 0.38)));
  }
  const drum = cyl(0.17, 0.17, 0.72, mats.winch);
  drum.rotation.x = Math.PI / 2;
  g.add(nm('winchDrum', at(drum, 0, 0.42, 0)));
  const gear = cyl(0.28, 0.28, 0.05, mats.darkSteel);
  gear.rotation.x = Math.PI / 2;
  g.add(nm('winchGear', at(gear, 0.05, 0.42, 0.44)));
  const shaft = cyl(0.03, 0.03, 0.4, mats.steel);
  shaft.rotation.x = Math.PI / 2;
  g.add(nm('winchCrankShaft', at(shaft, -0.22, 0.55, 0.55)));
  g.add(nm('winchCrankArm', at(rbox(0.04, 0.36, 0.04, mats.steel, { bevel: 0.006, seg: 1 }), -0.22, 0.4, 0.74)));
  g.add(nm('winchCrankHandle', at(pipeBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0.18), 0.02, mats.rubber), -0.22, 0.24, 0.74)));
  return g;
}

// Tiang lampu navigasi tenaga surya (📐 solar-type lights on stands).
function navLightPost(mats, h, lensMat) {
  const g = new THREE.Group();
  g.name = 'navLightPost';
  g.add(nm('navPostBase', at(rbox(0.36, 0.03, 0.36, mats.darkSteel, { bevel: 0.006, seg: 1 }), 0, 0.015, 0)));
  g.add(nm('navPostPole', at(cyl(0.045, 0.045, h, mats.safety), 0, h / 2 + 0.03, 0)));
  g.add(nm('navPostStay', pipeBetween(new THREE.Vector3(0.0, 0.03, 0.3), new THREE.Vector3(0, h * 0.45, 0.04), 0.02, mats.safety)));
  g.add(nm('navPostStayFoot', at(rbox(0.12, 0.02, 0.12, mats.darkSteel, { bevel: 0.005, seg: 1 }), 0, 0.01, 0.3)));
  const top = h + 0.03;
  g.add(nm('navLanternBase', at(cyl(0.1, 0.1, 0.04, mats.darkSteel), 0, top + 0.02, 0)));
  g.add(nm('navLanternLens', at(cyl(0.075, 0.075, 0.16, lensMat), 0, top + 0.12, 0)));
  g.add(nm('navLanternCap', at(cyl(0.1, 0.08, 0.05, mats.darkSteel), 0, top + 0.225, 0)));
  const panel = rbox(0.42, 0.025, 0.32, mats.solar, { bevel: 0.006, seg: 1 });
  panel.rotation.z = -0.35;
  g.add(nm('navSolarPanel', at(panel, -0.18, top - 0.2, 0)));
  g.add(nm('navSolarBracket', pipeBetween(new THREE.Vector3(0, top - 0.32, 0), new THREE.Vector3(-0.14, top - 0.22, 0), 0.015, mats.darkSteel)));
  return g;
}

// Pagar lepas pasang (📐 removable handrail) di sepanjang Z pada tepi dek x tetap.
function railZ(g, mats, x, z0, z1, y0) {
  const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 1.5));
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    g.add(nm('handrailPost', at(cyl(0.024, 0.024, 1.0, mats.safety), x, y0 + 0.5, z)));
    g.add(nm('handrailSocket', at(cyl(0.04, 0.04, 0.1, mats.darkSteel), x, y0 + 0.05, z)));
  }
  for (const hy of [0.5, 1.0]) g.add(pipeBetween(new THREE.Vector3(x, y0 + hy, z0), new THREE.Vector3(x, y0 + hy, z1), 0.022, mats.safety, 'handrailPipe'));
}

/**
 * Bangun dek & kurungan.
 * @returns {{ group, cavity, chainLinks, sockets }}
 */
export function buildDeck(spec, F, mats) {
  const g = new THREE.Group();
  g.name = 'deckAssembly';
  const { xS, xB, hb, depth } = F;
  const yD = depth;

  // --- (2) Pelat dek & siku tepi ---
  g.add(nm('mainDeck', at(rbox(spec.loa - 0.02, 0.04, spec.beam - 0.02, mats.deck, { bevel: 0.01, seg: 1 }), 0, yD - 0.02, 0)));
  for (const s of [-1, 1]) {
    g.add(nm('deckEdgeGuard', at(rbox(spec.loa - 0.1, 0.09, 0.15, mats.hullTop, { bevel: 0.008, seg: 1 }), 0, yD + 0.045, s * (hb - 0.075))));
  }
  for (const x of [xS, xB]) {
    g.add(nm('deckEdgeGuard', at(rbox(0.15, 0.09, spec.beam - 0.3, mats.hullTop, { bevel: 0.008, seg: 1 }), x - Math.sign(x) * 0.075, yD + 0.045, 0)));
  }

  // --- Kurungan muatan ---
  const tP = 0.02; // pelat dinding (📐 9 mm, dipertebal visual 20 mm ❓)
  const H = spec.sideBoardH;
  const capH = 0.1;
  const bandH = spec.bandH;
  const zOut = hb - spec.walkway; // muka luar dinding samping
  const zIn = zOut - tP;
  const bx0 = xS + spec.sternWork; // muka luar dinding ujung buritan
  const bx1 = xB - spec.bowWork; // muka luar dinding ujung haluan
  const cavity = {
    x0: bx0 + tP,
    x1: bx1 - tP,
    zHalf: zIn,
    floorY: yD,
    wallTop: yD + H,
  };

  const stanW = 0.25; // H250 (📐 H250×250×9/14)
  const stanH = H - capH;
  const bay = spec.stanchionSpacing;
  const lowerH = H - bandH - capH;

  // Satu dinding sepanjang sumbu lokal u (0..len), muka luar menghadap +n. Dipasang lewat grup (rotasi/posisi).
  const buildWall = (len, wallName, { braceEvery = 2, skipBraceU = [] } = {}) => {
    const w = new THREE.Group();
    w.name = wallName;
    // pelat bawah dengan gerbang buang air (lubang nyata, R-MESH-01)
    const nb = Math.max(1, Math.round(len / bay));
    const bayLen = len / nb;
    const shp = new THREE.Shape([
      new THREE.Vector2(0, 0),
      new THREE.Vector2(len, 0),
      new THREE.Vector2(len, lowerH),
      new THREE.Vector2(0, lowerH),
    ]);
    const gates = [];
    for (let i = 1; i < nb - 1; i += 4) {
      const uc = (i + 0.5) * bayLen;
      gates.push(uc);
      const hp = new THREE.Path();
      hp.moveTo(uc - 0.2, 0.05);
      hp.lineTo(uc - 0.2, 0.27);
      hp.lineTo(uc + 0.2, 0.27);
      hp.lineTo(uc + 0.2, 0.05);
      hp.closePath();
      shp.holes.push(hp);
    }
    const lowerPlate = extrude(shp, tP, mats.wallLower, { bevel: 0.004 });
    lowerPlate.position.z = -tP; // muka luar di z = 0, dalam di z = -tP
    w.add(nm('sideBoardPlate', lowerPlate));
    w.add(nm('sideBoardBand', at(rbox(len, bandH, tP, mats.wallBand, { bevel: 0.004, seg: 1 }), len / 2, lowerH + bandH / 2, -tP / 2)));
    w.add(nm('sideBoardCap', at(rbox(len, capH, 0.16, mats.wallBand, { bevel: 0.01, seg: 1 }), len / 2, H - capH / 2, -tP / 2 + 0.03)));
    // daun penutup gerbang buang air (engsel atas, sisi luar)
    for (const uc of gates) {
      w.add(nm('drainGateFlap', at(rbox(0.5, 0.32, 0.014, mats.wallLower, { bevel: 0 }), uc, 0.18, 0.012)));
      const hinge = cyl(0.02, 0.02, 0.44, mats.darkSteel);
      hinge.rotation.z = Math.PI / 2;
      w.add(nm('drainGateHinge', at(hinge, uc, 0.345, 0.03)));
    }
    // tiang H-beam di sisi luar + doubling plate (📷 no. 30, 33)
    for (let i = 0; i <= nb; i++) {
      const u = i * bayLen;
      const uu = Math.min(len - stanW / 2, Math.max(stanW / 2, u));
      w.add(nm('sideBoardStanchion', at(ibeam(stanW, stanW, stanH, mats.wallLower, { axis: 'y' }), uu, stanH / 2, stanW / 2)));
      w.add(nm('stanchionDoublingPlate', at(rbox(0.42, 0.014, 0.42, mats.darkSteel, { bevel: 0 }), uu, 0.007, stanW / 2)));
      // tiang miring penopang tiap `braceEvery` tiang (📷 no. 31, foto-8)
      const skip = skipBraceU.some((s) => Math.abs(s - uu) < 1.6);
      if (i % braceEvery === 1 && i < nb && !skip) {
        const top = new THREE.Vector3(uu, stanH * 0.58, stanW);
        const foot = new THREE.Vector3(uu, 0.0, spec.braceFoot);
        w.add(ibeamBetween(top, foot, 0.15, mats.wallLower, 'sideBoardSupportStanchion'));
        w.add(nm('stanchionDoublingPlate', at(rbox(0.32, 0.014, 0.32, mats.darkSteel, { bevel: 0 }), uu, 0.007, spec.braceFoot)));
      }
    }
    // penguat horizontal sisi luar di antara tiang (📷 no. 27)
    const rows = [0.6, lowerH * 0.5 + 0.35, lowerH - 0.12, lowerH + bandH * 0.5].filter((y, i, a) => y < H - capH - 0.1 && (i === 0 || y - a[i - 1] > 0.35));
    for (let i = 0; i < nb; i++) {
      const u0 = i * bayLen + stanW / 2 + 0.005;
      const u1 = (i + 1) * bayLen - stanW / 2 - 0.005;
      for (const y of rows) {
        w.add(nm('sideBoardStiffener', at(rbox(u1 - u0, 0.08, 0.08, mats.wallLower, { bevel: 0 }), (u0 + u1) / 2, y, 0.04)));
      }
    }
    return { group: w, gates };
  };

  const walls = new THREE.Group();
  walls.name = 'cargoBoards';
  g.add(walls);
  const lenSide = bx1 - bx0;
  const bollardXs = spec.midBollardXs;
  // dinding samping kanan (+Z): u sepanjang +X, muka luar +Z
  {
    const { group } = buildWall(lenSide, 'sideBoardStbd', { skipBraceU: bollardXs.map((x) => x - bx0) });
    group.position.set(bx0, yD, zOut);
    walls.add(group);
  }
  // dinding samping kiri (-Z): putar 180° (u sepanjang -X, muka luar -Z)
  {
    const { group } = buildWall(lenSide, 'sideBoardPort', { skipBraceU: bollardXs.map((x) => bx1 - x) });
    group.rotation.y = Math.PI;
    group.position.set(bx1, yD, -zOut);
    walls.add(group);
  }
  // dinding ujung haluan (+X): u sepanjang -Z (rotasi +90°: u→-Z, n→+X), di antara muka dalam dinding samping
  const lenEnd = 2 * zIn;
  {
    const { group } = buildWall(lenEnd, 'endBoardBow', { braceEvery: 3 });
    group.rotation.y = Math.PI / 2;
    group.position.set(bx1, yD, zIn);
    walls.add(group);
  }
  {
    const { group } = buildWall(lenEnd, 'endBoardStern', { braceEvery: 3 });
    group.rotation.y = -Math.PI / 2;
    group.position.set(bx0, yD, -zIn);
    walls.add(group);
  }
  // tiang sudut kurungan (menutup pertemuan dinding samping & ujung)
  for (const x of [bx0, bx1]) {
    for (const s of [-1, 1]) {
      g.add(nm('cornerPost', at(rbox(0.3, H - capH, 0.3, mats.wallLower, { bevel: 0.01, seg: 1 }), x + Math.sign(x) * 0.13, yD + (H - capH) / 2, s * (zOut + 0.13))));
      g.add(nm('cornerPostCap', at(rbox(0.34, capH, 0.34, mats.wallBand, { bevel: 0.01, seg: 1 }), x + Math.sign(x) * 0.13, yD + H - capH / 2, s * (zOut + 0.13))));
    }
  }

  // --- Tangga dinding (📐 4 set) dari dek ke bibir dinding, di sisi luar ---
  for (const s of [-1, 1]) {
    for (const x of [bx0 + bay * 2.5, bx1 - bay * 2.5]) {
      const lad = createLadder(0.42, H - 0.02, mats.safety, 0.3);
      lad.name = 'boardAccessLadder';
      lad.position.set(x, yD, s * (zOut + 0.1));
      g.add(lad);
    }
  }

  // --- Manhole rata dek (📐 600×400 mm per tangki; 3 sekat membujur → 4 lajur, 6 sekat melintang → 7 baris) ---
  const mhGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.03, 36);
  mhGeo.scale(1.25, 1, 0.85);
  const mhPos = [];
  const rowsX = 7;
  for (let i = 0; i < rowsX; i++) {
    const x = cavity.x0 + ((cavity.x1 - cavity.x0) * (i + 0.5)) / rowsX;
    for (const zf of [-0.375, -0.125, 0.125, 0.375]) mhPos.push([x, zf * spec.beam * 0.9]);
  }
  for (const x of [xB - 1.6, xS + 1.6]) for (const zf of [-0.2, 0.2]) mhPos.push([x, zf * spec.beam]);
  const manholes = new THREE.InstancedMesh(mhGeo, mats.darkSteel, mhPos.length);
  manholes.name = 'deckManhole';
  const tmp = new THREE.Object3D();
  mhPos.forEach(([x, z], i) => {
    tmp.position.set(x, yD + 0.015, z);
    tmp.updateMatrix();
    manholes.setMatrixAt(i, tmp.matrix);
  });
  g.add(manholes);

  // --- (5) Bollard ganda ×8: 2 haluan, 2 buritan, 4 di lorong tengah ---
  const mooringSockets = {};
  const bowBX = xB - spec.bowWork * 0.55;
  const sternBX = xS + spec.sternWork * 0.55;
  for (const s of [-1, 1]) {
    for (const x of [bowBX, sternBX]) g.add(at(doubleBollard(mats, 'z'), x, yD, s * (hb - 1.1)));
    for (const x of bollardXs) g.add(at(doubleBollard(mats, 'x'), x, yD, s * (hb - 0.45)));
  }
  mooringSockets.chock_bow_1 = { x: bowBX, y: yD + 0.4, z: -(hb - 1.1) };
  mooringSockets.chock_bow_2 = { x: bollardXs[bollardXs.length - 1], y: yD + 0.4, z: -(hb - 0.45) };
  mooringSockets.chock_stern_1 = { x: sternBX, y: yD + 0.4, z: -(hb - 1.1) };
  mooringSockets.chock_stern_2 = { x: bollardXs[0], y: yD + 0.4, z: -(hb - 0.45) };

  // --- Braket tunda Smit ×4 + fairlead (📐 fwd & aft, P&S) ---
  const smitZ = hb - spec.smitInset;
  const bowBrackets = [];
  for (const [x, sx] of [[xB - 1.15, 1], [xS + 1.15, -1]]) {
    for (const s of [-1, 1]) {
      const br = smitBracket(mats);
      br.rotation.y = sx > 0 ? 0 : Math.PI;
      g.add(at(br, x, yD, s * smitZ));
      const ch = closedChock(mats);
      ch.rotation.y = sx > 0 ? 0 : Math.PI;
      g.add(at(ch, x + sx * 0.7, yD, s * smitZ));
      if (sx > 0) bowBrackets.push(new THREE.Vector3(x, yD + 0.45, s * smitZ));
    }
  }

  // --- Tali kekang tunda: 2 kaki rantai dari braket haluan ke pelat segitiga (flounder plate) di tengah, tergeletak di dek ❓ ---
  const flounderX = xB - 0.75;
  // pelat segitiga di bidang XZ, ujung runcing ke +X (arah tarik tug)
  const flounder = new THREE.Shape([new THREE.Vector2(-0.45, -0.35), new THREE.Vector2(-0.45, 0.35), new THREE.Vector2(0.35, 0)]);
  const fp = extrude(flounder, 0.05, mats.darkSteel, { bevel: 0.01 });
  fp.rotation.x = -Math.PI / 2;
  fp.position.set(flounderX, yD + 0.01, 0);
  g.add(nm('towFlounderPlate', fp));
  const linkPts = [];
  for (const b of bowBrackets) {
    const a = new THREE.Vector3(b.x, yD + 0.07, b.z);
    const e = new THREE.Vector3(flounderX + 0.1, yD + 0.07, Math.sign(b.z) * 0.25);
    const len = a.distanceTo(e);
    const n = Math.floor(len / 0.24);
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(e, i / n);
      // kaki rantai naik ke pin braket di ujung awal
      if (i < 3) p.y = yD + 0.07 + (0.38 * (3 - i)) / 3;
      linkPts.push({ p, dir: e.clone().sub(a).normalize(), twist: i % 2 });
    }
  }
  const linkGeo = ringLathe(0.09, 0.022, mats.darkSteel, 6, facets(8)).geometry.clone(); // mata rantai kecil: sengaja bersegi
  linkGeo.scale(1, 1, 1.6); // mata rantai lonjong
  const links = new THREE.InstancedMesh(linkGeo, mats.darkSteel, linkPts.length);
  links.name = 'towBridleChain';
  linkPts.forEach(({ p, dir, twist }, i) => {
    tmp.position.copy(p);
    tmp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    if (twist) tmp.rotateZ(Math.PI / 2);
    else tmp.rotateZ(0);
    tmp.updateMatrix();
    links.setMatrixAt(i, tmp.matrix);
  });
  g.add(links);
  const towPoint = { x: flounderX + 0.35, y: yD + 0.05, z: 0 };

  // --- Jangkar & winch tangan di haluan kanan (📐 1 jangkar stockless + winch 5 t) ---
  const anchorZ = spec.anchorZ;
  g.add(at(handWinch(mats), xB - 2.6, yD, anchorZ));
  // rol rantai di bibir haluan
  const roller = cyl(0.12, 0.12, 0.42, mats.steel);
  roller.rotation.x = Math.PI / 2;
  g.add(nm('anchorChainRoller', at(roller, xB - 0.12, yD + 0.12, anchorZ)));
  g.add(nm('anchorRollerCheek', at(rbox(0.36, 0.3, 0.04, mats.darkSteel, { bevel: 0.006, seg: 1 }), xB - 0.15, yD + 0.15, anchorZ - 0.23)));
  g.add(nm('anchorRollerCheek', at(rbox(0.36, 0.3, 0.04, mats.darkSteel, { bevel: 0.006, seg: 1 }), xB - 0.15, yD + 0.15, anchorZ + 0.23)));
  const anchor = stocklessAnchor(mats);
  anchor.position.set(xB + 0.14, yD - 1.72, anchorZ);
  anchor.rotation.y = Math.PI / 2;
  g.add(anchor);
  // rak jangkar (bantalan) di muka headlog
  g.add(nm('anchorRack', at(rbox(0.1, 0.25, 0.7, mats.darkSteel, { bevel: 0.008, seg: 1 }), xB + 0.05, yD - 1.6, anchorZ)));
  // rantai jangkar: drum winch → rol → segel jangkar
  const cA = new THREE.Vector3(xB - 2.6, yD + 0.42, anchorZ);
  const cB = new THREE.Vector3(xB - 0.12, yD + 0.24, anchorZ);
  const cC = new THREE.Vector3(xB + 0.06, yD + 0.1, anchorZ);
  const cD = new THREE.Vector3(xB + 0.14, yD - 1.72 + 1.4, anchorZ);
  g.add(pipeBetween(cA, cB, 0.03, mats.darkSteel, 'anchorChain'));
  g.add(pipeBetween(cB, cC, 0.03, mats.darkSteel, 'anchorChain'));
  g.add(pipeBetween(cC, cD, 0.03, mats.darkSteel, 'anchorChain'));

  // --- Tiang lampu navigasi: haluan kiri (merah) & kanan (hijau), buritan (putih) ---
  const postH = H + 1.3;
  g.add(at(navLightPost(mats, postH, mats.lensRed), xB - 0.55, yD, -(hb - 0.5)));
  g.add(at(navLightPost(mats, postH, mats.lensGreen), xB - 0.55, yD, hb - 0.5));
  g.add(at(navLightPost(mats, postH, mats.lensWhite), xS + 0.55, yD, 0));

  // --- Pagar lepas pasang di tepi ujung (📐 removable handrail), celah di fairlead, jangkar & pelat segitiga ---
  railZ(g, mats, xB - 0.3, -(smitZ - 0.9), -1.1, yD);
  railZ(g, mats, xB - 0.3, 1.1, anchorZ - 0.8, yD);
  railZ(g, mats, xS + 0.3, -(smitZ - 0.9), -1.1, yD);
  railZ(g, mats, xS + 0.3, 1.1, smitZ - 0.9, yD);

  // --- Papan tanda di dinding ujung haluan (📷 foto-8) ---
  const signTex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4f4f0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c62828';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#333';
    ctx.fillRect(70, 118, 110, 22);
    ctx.fillStyle = '#c62828';
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 4);
    ctx.fillRect(-90, -11, 180, 22);
    ctx.restore();
  });
  const sign = decal(0.7, 0.7, signTex, { transparent: false });
  const nbEnd = Math.max(1, Math.round(lenEnd / bay));
  sign.position.set(bx1 + 0.09, yD + H * 0.62, zIn - 1.5 * (lenEnd / nbEnd));
  sign.rotation.y = Math.PI / 2;
  g.add(nm('boardSignPlate', sign));

  return { group: g, cavity, mooringSockets, towPoint };
}
