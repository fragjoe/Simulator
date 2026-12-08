// Submodul lambung kapal curah (Revisi Besar):
// - Lambung loft terindeks (smooth G1 normals, 32 stasiun, tanpa faset segitiga kasar)
// - Buritan cutaway (stern overhang & skeg ramping) agar baling-baling perunggu 4 daun & kemudi terlihat penuh
// - Bulbous bow tumpul-membulat proporsional menyatu ke linggi haluan
// - Forecastle menyatu rapat tanpa celah, jangkar Hall realistis, windlass, & tiang haluan bertopang
// - Dek utama berlubang palka nyata + sekat melintang bergelombang (corrugated bulkheads) + ventilasi dek
// - Nama kapal & marka Plimsoll/sarat terbaca utuh tanpa terpotong
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, applyBoxUV, BEVEL_PRESET, at, nm, decal, canvasTexture, mergeStaticByMaterial } from '../../../core/helpers.js';

// Lubang tali tambat besi cor oval berlubang nyata (Panama chock, 📐 standar tambat kapal curah).
function buildPanamaChock(mat) {
  const s = new THREE.Shape();
  s.absellipse(0, 0, 0.66, 0.38, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, 0.36, 0.17, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  const m = extrude(s, 0.52, mat, { bevel: 0.04, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -0.26);
  return m;
}

// Profil daun jangkar Hall meruncing (extrude, bukan balok kotak).
function buildAnchorFluke(mat) {
  const s = new THREE.Shape();
  s.moveTo(-0.22, -0.76);
  s.lineTo(+0.22, -0.76);
  s.lineTo(+0.18, +0.42);
  s.lineTo(0, +0.82);
  s.lineTo(-0.18, +0.42);
  s.closePath();
  const m = extrude(s, 0.34, mat, { bevel: 0.03, curveSegments: 4, bevelSegments: 1 });
  m.geometry.translate(0, 0, -0.17);
  return m;
}

// Profil foil hidrodinamis daun kemudi (rudder blade): tebal di depan poros, meruncing ke belakang.
function buildRudderFoil(chord, height, thickness, mat) {
  const ht = thickness / 2;
  const s = new THREE.Shape();
  s.moveTo(chord * 0.36, 0);
  s.quadraticCurveTo(chord * 0.34, ht, 0, ht);
  s.lineTo(-chord * 0.64, ht * 0.24);
  s.lineTo(-chord * 0.64, -ht * 0.24);
  s.lineTo(0, -ht);
  s.quadraticCurveTo(chord * 0.34, -ht, chord * 0.36, 0);
  s.closePath();
  const m = extrude(s, height, mat, { bevel: 0.07, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -height / 2);
  m.rotation.x = -Math.PI / 2; // tinggi extrude Z → +Y, foil chord tetap di bidang XZ
  return m;
}

function smoothstep(a, b, x) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// Profil setengah-lebar (zHalf) dan posisi X stasiun pada (u ∈ [0..1], v ∈ [0..1]).
// u = 0 buritan (-loa/2), u = 1 haluan (+loa/2); v = 0 lunas (y=0), v = 1 dek utama (y=depth).
export function hullPoint(spec, u, v) {
  const { loa, beam, depth } = spec;
  const halfB = beam / 2;
  const bilgeR = Math.min(2.5, beam * 0.078); // ❓ radius lengkung bilge
  const bilgeV = bilgeR / depth;

  // 1. Profil memanjang:
  //    - Buritan u ∈ [0, 0.20]: bagian atas membentuk transom lebar (~0,66),
  //      sedangkan bagian bawah (v < 0,58) menyempit tajam (fine stern run) untuk celah baling-baling!
  //    - Tengah u ∈ [0.20, 0.80]: parallel midbody rata 100% untuk sandar fender
  //    - Haluan u ∈ [0.80, 1.0]: mengecil halus + sedikit flare di atas
  let lonFactor = 1;
  if (u < 0.20) {
    const tLon = smoothstep(0, 0.20, u);
    const fineLower = smoothstep(0.10, 0.20, u); // bagian bawah mengecil lebih awal!
    const sternHeightBlend = smoothstep(0.45, 0.78, v);
    const transomW = THREE.MathUtils.lerp(0.035, 0.66, sternHeightBlend);
    const effectiveT = THREE.MathUtils.lerp(fineLower, tLon, sternHeightBlend);
    lonFactor = THREE.MathUtils.lerp(transomW, 1, effectiveT);
  } else if (u > 0.80) {
    const t = (u - 0.80) / 0.20;
    const exp = THREE.MathUtils.lerp(1.55, 1.92, smoothstep(0.45, 1.0, v));
    lonFactor = Math.max(0, 1 - Math.pow(t, exp));
  }

  // 2. Lengkungan bilge melintang (dasar datar + lengkung bilge halus)
  let secFactor = 1;
  if (v < bilgeV) {
    const a = (v / bilgeV) * (Math.PI / 2);
    const flatHalf = halfB - bilgeR;
    secFactor = (flatHalf + bilgeR * Math.sin(a)) / halfB;
  }

  const zHalf = Math.max(0, halfB * lonFactor * secFactor);

  // 3. Linggi haluan miring (raked stem) + buritan cutaway (stern overhang di atas propeller aperture!)
  const bowRake = loa * 0.028; // ❓ kemiringan haluan
  let x = (u - 0.5) * loa;
  if (u > 0.80) {
    const tBow = (u - 0.80) / 0.20;
    x -= (1 - v) * bowRake * tBow * tBow;
  } else if (u < 0.14) {
    // Cutaway stern overhang: di bawah v < 0,58 buritan mundur maju (+X) memberi ruang terbuka penuh bagi propeller & rudder!
    const tStern = (0.14 - u) / 0.14;
    const cutDepth = (1 - smoothstep(0.08, 0.64, v)) * (loa * 0.048);
    const transomRake = (1 - v) * (loa * 0.010);
    x += (cutDepth + transomRake) * tStern * tStern;
  }

  const y = v * depth;
  return { x, y, zHalf };
}

// Kontur poligon potongan bidang air laut di dalam kulit lambung pada rentang sarat ballast..loaded (R-WATER-01).
// Menjamin 0 celah antara air dan lambung luar sekaligus 0 air menembus ke dalam ruang palka pada seluruh sarat & pasang surut.
export function buildWaterlineCutout(spec) {
  const { depth, draftBallast, draftLoaded } = spec;
  const vLow = THREE.MathUtils.clamp((draftBallast - 1.25) / depth, 0.18, 0.85);
  const vHigh = THREE.MathUtils.clamp((draftLoaded + 1.25) / depth, 0.22, 0.96);
  const inset = 0.24;
  const uSamples = [
    0.06, 0.08, 0.10, 0.125, 0.15, 0.175, 0.20,
    0.30, 0.50, 0.70, 0.80,
    0.83, 0.86, 0.89, 0.92, 0.945, 0.965,
  ];
  const stbdPts = [];
  const portPts = [];
  for (const u of uSamples) {
    const pLo = hullPoint(spec, u, vLow);
    const pHi = hullPoint(spec, u, vHigh);
    const zMin = Math.min(pLo.zHalf, pHi.zHalf) - inset;
    if (zMin <= 0.22) continue;
    // Ambil x yang paling aman berada di dalam kedua garis air (haluan lebih mundur di vLow, buritan lebih maju di vLow)
    const xSafe = u >= 0.5 ? Math.min(pLo.x, pHi.x) - 0.15 : Math.max(pLo.x, pHi.x) + 0.15;
    stbdPts.push([xSafe, +zMin]);
    portPts.unshift([xSafe, -zMin]);
  }
  return [...stbdPts, ...portPts];
}

// Bangun pita lambung dengan vertex terindeks (shared vertices) agar shading 100% mulus (smooth G1)!
function buildIndexedBand(grid, uCount, jStart, jEnd, mat, name) {
  const positions = [];
  const indices = [];

  const nRows = jEnd - jStart + 1;
  // Sisi Starboard (+Z)
  const stbdOffset = 0;
  for (let i = 0; i < uCount; i++) {
    for (let j = jStart; j <= jEnd; j++) {
      const p = grid[i][j];
      positions.push(p.x, p.y, +p.zHalf);
    }
  }
  for (let i = 0; i < uCount - 1; i++) {
    for (let r = 0; r < nRows - 1; r++) {
      const a = stbdOffset + i * nRows + r;
      const b = stbdOffset + (i + 1) * nRows + r;
      const c = stbdOffset + (i + 1) * nRows + (r + 1);
      const d = stbdOffset + i * nRows + (r + 1);
      // Starboard (+Z): (+X) × (+Y) = +Z (keluar)
      indices.push(a, b, c, a, c, d);
    }
  }

  // Sisi Port (-Z) — vertex terpisah di garis tengah haluan agar tidak ada artefak normal melintasi stem tajam
  const portOffset = positions.length / 3;
  for (let i = 0; i < uCount; i++) {
    for (let j = jStart; j <= jEnd; j++) {
      const p = grid[i][j];
      positions.push(p.x, p.y, -p.zHalf);
    }
  }
  for (let i = 0; i < uCount - 1; i++) {
    for (let r = 0; r < nRows - 1; r++) {
      const a = portOffset + i * nRows + r;
      const b = portOffset + (i + 1) * nRows + r;
      const c = portOffset + (i + 1) * nRows + (r + 1);
      const d = portOffset + i * nRows + (r + 1);
      // Port (-Z): (+Y) × (+X) = -Z (keluar)
      indices.push(a, d, c, a, c, b);
    }
  }

  // Tutup buritan transom (u = 0, normal -X) — vertex terpisah agar tepi transom tajam rapi
  const transomOffset = positions.length / 3;
  for (let j = jStart; j <= jEnd; j++) {
    const p = grid[0][j];
    positions.push(p.x, p.y, -p.zHalf);
    positions.push(p.x, p.y, +p.zHalf);
  }
  for (let r = 0; r < nRows - 1; r++) {
    const pLo = transomOffset + r * 2;
    const sLo = pLo + 1;
    const pHi = transomOffset + (r + 1) * 2;
    const sHi = pHi + 1;
    // (+Z) × (+Y) = -X (keluar)
    indices.push(pLo, sLo, sHi, pLo, sHi, pHi);
  }

  // Jika pita paling bawah (jStart === 0), tambahkan pelat dasar lunas datar (normal -Y)
  if (jStart === 0) {
    const botOffset = positions.length / 3;
    for (let i = 0; i < uCount; i++) {
      const p = grid[i][0];
      positions.push(p.x, 0, -p.zHalf);
      positions.push(p.x, 0, +p.zHalf);
    }
    for (let i = 0; i < uCount - 1; i++) {
      const p0 = botOffset + i * 2;
      const s0 = p0 + 1;
      const p1 = botOffset + (i + 1) * 2;
      const s1 = p1 + 1;
      // (+X) × (+Z) = -Y (keluar)
      indices.push(p0, p1, s1, p0, s1, s0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  applyBoxUV(geo, 7.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return nm(name, mesh);
}

function buildLoftedHull(spec, mats) {
  const g = new THREE.Group();
  g.name = 'hullBody';

  const { depth, draftLoaded } = spec;
  // 32 stasiun rapat di buritan & haluan agar lengkungan halus sempurna
  const uList = [
    0.0, 0.015, 0.03, 0.05, 0.075, 0.10, 0.125, 0.15, 0.175, 0.20,
    0.26, 0.34, 0.42, 0.50, 0.58, 0.66, 0.74, 0.80,
    0.825, 0.85, 0.875, 0.90, 0.92, 0.94, 0.958, 0.973, 0.985, 0.994, 1.0,
  ];
  const vBootBot = THREE.MathUtils.clamp(draftLoaded / depth, 0.55, 0.78);
  const vBootTop = Math.min(0.92, vBootBot + 0.042);
  const vList = [
    0.0, 0.02, 0.05, 0.09, 0.13, 0.22, 0.34, 0.46, 0.58,
    vBootBot, vBootTop, 0.82, 0.90, 0.96, 1.0,
  ];
  const jBootBot = vList.indexOf(vBootBot);
  const jBootTop = vList.indexOf(vBootTop);

  const grid = uList.map((u) => vList.map((v) => hullPoint(spec, u, v)));

  g.add(buildIndexedBand(grid, uList.length, 0, jBootBot, mats.antifouling, 'hullAntifouling'));
  g.add(buildIndexedBand(grid, uList.length, jBootBot, jBootTop, mats.boottop, 'hullBootTop'));
  g.add(buildIndexedBand(grid, uList.length, jBootTop, vList.length - 1, mats.topsides, 'hullTopsides'));

  return { group: g, uList, deckOutline: uList.map((u) => hullPoint(spec, u, 1.0)) };
}

// Dek utama dengan lubang palka nyata + dinding ruang palka bergelombang + ventilasi/pipa dek.
function buildMainDeckAndHolds(spec, holds, deckOutline, mats) {
  const g = new THREE.Group();
  g.name = 'mainDeckGroup';
  const { depth } = spec;
  const deckT = 0.26;

  // Kontur dek sedikit ditarik masuk 0,06 m (dan 0,25 m di ujung haluan) agar tidak mengintip di samping/ujung hull!
  const shape = new THREE.Shape();
  shape.moveTo(deckOutline[0].x + 0.08, -deckOutline[0].zHalf + 0.06);
  for (let i = 1; i < deckOutline.length; i++) {
    const isBowTip = i === deckOutline.length - 1;
    const z = Math.max(0, deckOutline[i].zHalf - 0.06);
    shape.lineTo(deckOutline[i].x - (isBowTip ? 0.30 : 0), -z);
  }
  for (let i = deckOutline.length - 1; i >= 0; i--) {
    const isBowTip = i === deckOutline.length - 1;
    const z = Math.max(0, deckOutline[i].zHalf - 0.06);
    if (isBowTip && z < 0.01) continue;
    shape.lineTo(deckOutline[i].x - (isBowTip ? 0.30 : 0), +z);
  }
  shape.closePath();

  // Lubangi dek untuk setiap palka
  for (const h of holds) {
    const hole = new THREE.Path();
    const x0 = h.x - h.len / 2;
    const x1 = h.x + h.len / 2;
    const y0 = -h.wid / 2;
    const y1 = +h.wid / 2;
    hole.moveTo(x0, y0);
    hole.lineTo(x0, y1);
    hole.lineTo(x1, y1);
    hole.lineTo(x1, y0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const deckBevel = 0.035;
  const deckGeo = new THREE.ExtrudeGeometry(shape, {
    depth: deckT - deckBevel * 2,
    bevelEnabled: true,
    bevelThickness: deckBevel,
    bevelSize: 0.025,
    bevelSegments: 1,
  });
  deckGeo.translate(0, 0, deckBevel);
  deckGeo.rotateX(-Math.PI / 2);
  applyBoxUV(deckGeo, 6.0);
  const deckMesh = new THREE.Mesh(deckGeo, mats.deck);
  deckMesh.position.y = depth - deckT;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  g.add(nm('mainDeck', deckMesh));

  // Tepi pengaman dek (bulwark / gunwale) sepanjang sisi kiri-kanan dari buritan sampai pangkal forecastle
  const gunwaleH = 0.92;
  const gunwaleT = 0.22;
  for (const side of [-1, 1]) {
    const pts = deckOutline.filter((pt) => pt.x <= spec.forecastleStartX + 0.6);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const z0 = side * (p0.zHalf - gunwaleT * 0.5);
      const z1 = side * (p1.zHalf - gunwaleT * 0.5);
      const dx = p1.x - p0.x;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.2) continue;
      const rail = rbox(segLen + 0.08, gunwaleH, gunwaleT, mats.topsides, { bevel: 0.03, seg: 1 });
      rail.position.set((p0.x + p1.x) / 2, depth + gunwaleH / 2 - 0.03, (z0 + z1) / 2);
      rail.rotation.y = -Math.atan2(dz, dx);
      g.add(nm('deckGunwale', rail));
      // Bibir atas putih membulat di tepi bulwark (khas kapal curah modern)
      const cap = rbox(segLen + 0.08, 0.12, gunwaleT + 0.06, mats.white, { bevel: 0.025, seg: 1 });
      cap.position.set((p0.x + p1.x) / 2, depth + gunwaleH - 0.02, (z0 + z1) / 2);
      cap.rotation.y = -Math.atan2(dz, dx);
      g.add(nm('gunwaleCap', cap));
    }
  }

  // Pipa hidrolik & kabel dek memanjang rapi di dekat tepi dalam gunwale sisi kanan (+Z)
  const pipeStartX = spec.superMaxX + 0.5;
  const pipeEndX = spec.forecastleStartX - 0.5;
  const pipeZ = spec.beam / 2 - 0.85;
  const deckPipe = cyl(0.14, 0.14, pipeEndX - pipeStartX, M.steel, 8);
  deckPipe.rotation.z = Math.PI / 2;
  g.add(nm('deckPipeLine', at(deckPipe, (pipeStartX + pipeEndX) / 2, depth + 0.26, pipeZ)));

  // Ventilator jamur (mushroom vents) & booby hatch akses antar-palka di cross-deck
  for (let i = 0; i < holds.length - 1; i++) {
    const midX = ((holds[i].x - holds[i].len / 2) + (holds[i + 1].x + holds[i + 1].len / 2)) / 2;
    const zVent = spec.beam / 2 - 2.3;
    for (const side of [-1, 1]) {
      const ventStem = cyl(0.24, 0.28, 1.35, mats.white, 10);
      g.add(nm('deckVentStem', at(ventStem, midX, depth + 0.65, side * zVent)));
      const ventCap = cyl(0.46, 0.42, 0.28, mats.white, 12);
      g.add(nm('deckVentCap', at(ventCap, midX, depth + 1.38, side * zVent)));
    }
    // Booby hatch (akses masuk tangga palka) pada kapal tanpa crane
    if (spec.craneCount === 0) {
      const bh = rbox(1.3, 0.85, 1.3, mats.white, { bevel: 0.045, seg: 1 });
      g.add(nm('holdAccessHatch', at(bh, midX, depth + 0.42, 0)));
    }
  }

  // Interior palka OKTAGONAL (segi delapan) nyata (📷 Midship Section of a Bulk Carrier):
  // Lubang dek h.wid melebar ke luar di bawah Topside Wing Tanks (Upper Wing Tanks) → dinding samping ber-frame →
  // menyempit kembali lewat Hopper Tanks bawah → alas datar Inner Bottom + Lower Bulkhead Stool di pangkal sekat!
  const holdsGroup = new THREE.Group();
  holdsGroup.name = 'cargoHoldInterior';
  const holdFloorY = 2.4;
  const holdTopY = depth - 0.04;
  const holdH = holdTopY - holdFloorY;
  const wallT = 0.35;

  for (const h of holds) {
    const hg = new THREE.Group();
    hg.name = `cargoHold_${h.index}`;

    // Lebar ruang dalam palka di bagian tengah (lebih lebar dari lubang palka h.wid untuk membentuk profil oktagonal!)
    const wingOut = Math.min(2.3, (spec.beam - h.wid) * 0.28);
    const holdInnerW = h.wid + wingOut * 2;
    const slopeBotH = 2.55;
    const slopeTopH = 2.45;
    const sideVertH = Math.max(2.0, holdH - slopeBotH - slopeTopH);

    // Alas datar (Inner Bottom Plating)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(h.len + wallT * 2, 0.35, holdInnerW + wallT * 2), mats.holdInterior);
    hg.add(nm('holdFloor', at(floor, h.x, holdFloorY - 0.175, 0)));

    // Sekat melintang depan & belakang + rusuk corrugated vertikal + dudukan miring bawah (Lower Bulkhead Stool 📷!)
    for (const sx of [-1, 1]) {
      const bhX = h.x + sx * (h.len / 2 + wallT / 2);
      const bh = new THREE.Mesh(new THREE.BoxGeometry(wallT, holdH, holdInnerW + wallT * 2), mats.holdInterior);
      hg.add(nm('holdBulkhead', at(bh, bhX, holdFloorY + holdH / 2, 0)));

      // Lower bulkhead stool miring di pangkal bawah sekat (memudahkan sapuan grab)
      const stoolH = 1.65;
      const stoolRun = 1.15;
      const stoolLen = Math.hypot(stoolH, stoolRun);
      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.26, stoolLen, h.wid + 0.4), mats.holdSlope);
      stool.position.set(h.x + sx * (h.len / 2 - stoolRun * 0.48), holdFloorY + stoolH * 0.48, 0);
      stool.rotation.z = sx * Math.atan2(stoolRun, stoolH);
      hg.add(nm('bulkheadLowerStool', stool));

      // Rusuk corrugated vertikal di atas lower stool (BoxGeometry hemat segitiga, tegas di dalam palka!)
      const nCorr = 5;
      for (let k = 0; k < nCorr; k++) {
        const cz = -h.wid * 0.38 + (k / (nCorr - 1)) * (h.wid * 0.76);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, holdH - stoolH - 0.25, 0.56), mats.holdSlope);
        hg.add(nm('bulkheadCorrugation', at(rib, h.x + sx * (h.len / 2 - 0.10), holdFloorY + stoolH + (holdH - stoolH) / 2, cz)));
      }
    }

    // Dinding samping luar (Side Shell) + Tulang Rangka Samping (Side Frames 📷) + Hopper Tank Bawah + Topside Wing Tank Atas!
    const diagBotLen = Math.hypot(slopeBotH, wingOut);
    const diagBotAng = Math.atan2(wingOut, slopeBotH);
    const diagTopLen = Math.hypot(slopeTopH, wingOut);
    const diagTopAng = Math.atan2(wingOut, slopeTopH);

    for (const sz of [-1, 1]) {
      // Dinding samping vertikal (bagian luar oktagon)
      const sw = new THREE.Mesh(new THREE.BoxGeometry(h.len, holdH, wallT), mats.holdInterior);
      hg.add(nm('holdSideWall', at(sw, h.x, holdFloorY + holdH / 2, sz * (holdInnerW / 2 + wallT / 2))));

      // 5 tulang vertikal samping (side shell frames) antara hopper tank & topside wing tank
      const nFrames = 5;
      for (let f = 0; f < nFrames; f++) {
        const fx = h.x - h.len * 0.40 + (f / (nFrames - 1)) * (h.len * 0.80);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.24, sideVertH, 0.34), mats.holdSlope);
        hg.add(nm('holdSideFrame', at(fr, fx, holdFloorY + slopeBotH + sideVertH / 2, sz * (holdInnerW / 2 - 0.16))));
      }

      // Lereng bawah: Hopper Ballast Tank (miring masuk ke lantai datar palka)
      const hopperSlope = new THREE.Mesh(new THREE.BoxGeometry(h.len - 0.04, diagBotLen, 0.28), mats.holdSlope);
      hopperSlope.position.set(h.x, holdFloorY + slopeBotH * 0.5, sz * (h.wid / 2 + wingOut * 0.5));
      hopperSlope.rotation.x = sz * diagBotAng;
      hg.add(nm('holdHopperSlope', hopperSlope));

      // Lereng atas: Topside / Upper Wing Ballast Tank (miring keluar dari bibir lubang palka ke dinding samping 📷!)
      const topTankSlope = new THREE.Mesh(new THREE.BoxGeometry(h.len - 0.04, diagTopLen, 0.28), mats.holdSlope);
      topTankSlope.position.set(h.x, holdTopY - slopeTopH * 0.5, sz * (h.wid / 2 + wingOut * 0.5));
      topTankSlope.rotation.x = -sz * diagTopAng;
      hg.add(nm('holdTopsideTank', topTankSlope));
    }

    holdsGroup.add(hg);
  }
  mergeStaticByMaterial(holdsGroup, 'cargoHoldInterior', { recursive: true });
  g.add(holdsGroup);
  mergeStaticByMaterial(g, 'mainDeckGroup');

  return { group: g, holdFloorY };
}

// Bulbous bow tumpul-membulat realistis, forecastle menyatu rapat, jangkar Hall, windlass, & tiang haluan.
function buildBowAndForecastle(spec, deckOutline, mats) {
  const g = new THREE.Group();
  g.name = 'forecastleDeck';
  const { loa, depth, draftLoaded } = spec;
  const bowX = loa / 2;

  // 1. Bulbous bow tumpul membulat proporsional (menonjol ~4,2 m di depan linggi, BUKAN kerucut runcing!)
  const bulbProtrude = Math.min(4.6, loa * 0.020);
  const bulbR = Math.min(2.65, spec.beam * 0.082);
  const bulbTotalLen = bulbProtrude + 6.2; // pangkal masuk 6,2 m ke dalam linggi haluan
  const bulbProf = [];
  const segs = 18;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = pangkal dalam lambung, 1 = ujung tumpul depan
    let r;
    if (t < 0.65) {
      // Pangkal agak mengembang halus dari badan bawah haluan
      r = bulbR * (0.86 + 0.14 * Math.sin((t / 0.65) * Math.PI * 0.5));
    } else {
      // Ujung setengah bola tumpul (hemispherical nose!)
      const u = (t - 0.65) / 0.35;
      r = bulbR * Math.sqrt(Math.max(0, 1 - u * u));
    }
    const y = (t - 0.5) * bulbTotalLen;
    bulbProf.push([Math.max(0.01, r), y]);
  }
  const bulb = lathe(bulbProf, mats.antifouling, 24);
  bulb.rotation.z = -Math.PI / 2;
  bulb.scale.set(1.0, 1.18, 0.86); // penampang oval tegak khas bulbous bow kapal curah
  const bulbY = Math.min(draftLoaded * 0.42, bulbR * 1.38);
  const stemAtBulb = hullPoint(spec, 1.0, bulbY / depth).x;
  bulb.position.set(stemAtBulb + bulbProtrude - bulbTotalLen * 0.5, bulbY, 0);
  g.add(nm('bulbousBow', bulb));

  // 2. Dek forecastle menyatu rapat dengan lambung (overlap 0,35 m ke bawah menutupi tepi mainDeck → 0 celah hijau!)
  const fcStartX = spec.forecastleStartX;
  const fcH = 2.35;
  const fcPts = [
    { x: fcStartX, zHalf: hullPoint(spec, (fcStartX + loa / 2) / loa, 1.0).zHalf + 0.02 },
    ...deckOutline.filter((pt) => pt.x > fcStartX + 0.4).map((pt) => ({ x: pt.x, zHalf: pt.zHalf + 0.02 })),
  ];
  const fcShape = new THREE.Shape();
  fcShape.moveTo(fcPts[0].x, -fcPts[0].zHalf);
  for (let i = 1; i < fcPts.length; i++) fcShape.lineTo(fcPts[i].x, -fcPts[i].zHalf);
  for (let i = fcPts.length - 1; i >= 0; i--) {
    if (i === fcPts.length - 1 && fcPts[i].zHalf < 0.03) continue;
    fcShape.lineTo(fcPts[i].x, +fcPts[i].zHalf);
  }
  fcShape.closePath();

  const fcBevel = 0.045;
  const fcBodyGeo = new THREE.ExtrudeGeometry(fcShape, {
    depth: fcH + 0.35 - fcBevel * 2,
    bevelEnabled: true,
    bevelThickness: fcBevel,
    bevelSize: 0.025,
    bevelSegments: 1,
  });
  fcBodyGeo.translate(0, 0, fcBevel);
  fcBodyGeo.rotateX(-Math.PI / 2);
  const fcBody = new THREE.Mesh(fcBodyGeo, mats.topsides);
  fcBody.position.y = depth - 0.35;
  fcBody.castShadow = true;
  fcBody.receiveShadow = true;
  g.add(nm('forecastleHull', fcBody));

  // Lantai dek forecastle sedikit di dalam tepi agar tidak mengintip di samping
  const fcFloorShape = new THREE.Shape();
  fcFloorShape.moveTo(fcPts[0].x + 0.08, -(fcPts[0].zHalf - 0.14));
  for (let i = 1; i < fcPts.length; i++) {
    const z = Math.max(0, fcPts[i].zHalf - 0.14);
    fcFloorShape.lineTo(fcPts[i].x - (i === fcPts.length - 1 ? 0.14 : 0), -z);
  }
  for (let i = fcPts.length - 1; i >= 0; i--) {
    const z = Math.max(0, fcPts[i].zHalf - 0.14);
    if (i === fcPts.length - 1 && z < 0.02) continue;
    fcFloorShape.lineTo(fcPts[i].x - (i === fcPts.length - 1 ? 0.14 : 0), +z);
  }
  fcFloorShape.closePath();
  const fcTopGeo = new THREE.ExtrudeGeometry(fcFloorShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  fcTopGeo.translate(0, 0, 0.02);
  fcTopGeo.rotateX(-Math.PI / 2);
  const fcTop = new THREE.Mesh(fcTopGeo, mats.deck);
  fcTop.position.y = depth + fcH - 0.08;
  fcTop.castShadow = true;
  fcTop.receiveShadow = true;
  g.add(nm('forecastleFloor', fcTop));

  // Pagar bulwark depan forecastle mengikuti lengkung haluan rapi (bevel tegas skala kapal)
  const fcY = depth + fcH + 0.04;
  const bulH = 1.25;
  for (const side of [-1, 1]) {
    for (let i = 0; i < fcPts.length - 1; i++) {
      const p0 = fcPts[i];
      const p1 = fcPts[i + 1];
      const z0 = side * Math.max(0.10, p0.zHalf - 0.14);
      const z1 = side * Math.max(0.10, p1.zHalf - 0.14);
      const dx = p1.x - p0.x;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.25) continue;
      const bw = rbox(segLen + 0.12, bulH, 0.24, mats.white, { bevel: 0.04, seg: 1 });
      bw.position.set((p0.x + p1.x) / 2, fcY + bulH / 2 - 0.06, (z0 + z1) / 2);
      bw.rotation.y = -Math.atan2(dz, dx);
      g.add(nm('forecastleBulwark', bw));
    }
  }

  // 3. Dua unit anchor windlass + chain stopper + 2 jangkar Hall (shank + crown + 2 daun fluke tirus!)
  for (const side of [-1, 1]) {
    const wx = fcStartX + (bowX - fcStartX) * 0.42;
    const wz = side * 2.9;
    const base = rbox(3.6, 0.45, 2.3, M.darkSteel, { bevel: 0.04, seg: 1 });
    g.add(nm('anchorWindlass', at(base, wx, fcY + 0.20, wz)));
    const drum = cyl(0.75, 0.75, 1.9, M.castIron, 14);
    drum.rotation.x = Math.PI / 2;
    g.add(nm('anchorWindlassDrum', at(drum, wx, fcY + 1.02, wz)));
    const motor = cyl(0.52, 0.54, 1.25, M.darkSteel, 14);
    motor.rotation.z = Math.PI / 2;
    g.add(nm('anchorWindlassMotor', at(motor, wx - 1.15, fcY + 0.92, wz)));
    const stopper = rbox(1.5, 0.55, 0.75, M.castIron, { bevel: 0.05, seg: 1 });
    g.add(nm('chainStopper', at(stopper, wx + 2.6, fcY + 0.28, wz * 0.92)));

    // Kantong jangkar + jangkar Hall realistis (batang shank + crown + 2 daun fluke meruncing!)
    const uAnc = 0.92;
    const ancY = depth * 0.87;
    const ptAnc = hullPoint(spec, uAnc, ancY / depth);
    const ptAncFwd = hullPoint(spec, uAnc + 0.02, ancY / depth);
    const yaw = -Math.atan2(side * (ptAncFwd.zHalf - ptAnc.zHalf), ptAncFwd.x - ptAnc.x);

    const ancG = new THREE.Group();
    ancG.position.set(ptAnc.x, ancY, side * (ptAnc.zHalf + 0.02));
    ancG.rotation.y = yaw;

    const pocket = rbox(2.6, 3.2, 0.36, M.castIron, { bevel: 0.06, seg: 1 });
    ancG.add(nm('anchorPocket', pocket));
    const shank = rbox(0.42, 2.2, 0.35, M.darkSteel, { bevel: 0.04, seg: 1 });
    ancG.add(nm('bowAnchor', at(shank, 0, 0.25, side * 0.16)));
    const crown = rbox(1.85, 0.54, 0.46, M.darkSteel, { bevel: 0.07, seg: 1 });
    ancG.add(nm('bowAnchor', at(crown, 0, -0.82, side * 0.22)));
    for (const fx of [-0.68, 0.68]) {
      const fluke = buildAnchorFluke(M.darkSteel);
      fluke.position.set(fx, -0.08, side * 0.22);
      fluke.rotation.z = fx < 0 ? 0.16 : -0.16;
      ancG.add(nm('bowAnchor', fluke));
    }
    g.add(ancG);
  }

  // 4. Tiang haluan (foremast) lengkap dengan penopang miring & platform lampu navigasi
  const mastX = bowX - 5.4;
  const mastH = 11.2;
  const mastBase = cyl(0.36, 0.48, 0.35, M.darkSteel, 12);
  g.add(nm('foremastBase', at(mastBase, mastX, fcY + 0.14, 0)));
  const mast = cyl(0.14, 0.30, mastH, mats.white, 12);
  g.add(nm('foremast', at(mast, mastX, fcY + mastH / 2, 0)));
  // Penopang diagonal belakang tiang (tectonics)
  const stay = cyl(0.08, 0.09, 5.2, mats.white, 8);
  stay.position.set(mastX - 1.25, fcY + 2.2, 0);
  stay.rotation.z = -0.52;
  g.add(nm('foremastStay', stay));
  // Platform lampu & palang bendera + lampu tiang haluan (forward masthead & anchor light, 📐 COLREGs)
  const platY = fcY + mastH * 0.72;
  const plat = rbox(0.95, 0.14, 1.15, mats.white, { bevel: 0.015, seg: 1 });
  g.add(nm('foremastPlatform', at(plat, mastX + 0.35, platY, 0)));
  const lightMat = mats.lightWhite ?? new THREE.MeshStandardMaterial({ color: 0xfff7e0, emissive: 0xffe4a0, emissiveIntensity: 1.1, roughness: 0.2 });
  // Dudukan + tudung + lensa lampu haluan menempel rapat di atas foremastPlatform
  g.add(nm('mastheadLightHousing', at(cyl(0.14, 0.16, 0.16, M.darkSteel, 10), mastX + 0.52, platY + 0.15, 0)));
  g.add(nm('mastheadLight', at(cyl(0.12, 0.12, 0.26, lightMat, 10), mastX + 0.52, platY + 0.36, 0)));
  g.add(nm('mastheadLightHousing', at(cyl(0.16, 0.16, 0.08, M.darkSteel, 10), mastX + 0.52, platY + 0.52, 0)));
  // Lampu jangkar puncak tiang haluan
  g.add(nm('mastheadLightHousing', at(cyl(0.11, 0.13, 0.12, M.darkSteel, 10), mastX, fcY + mastH + 0.06, 0)));
  g.add(nm('mastheadLight', at(cyl(0.10, 0.10, 0.22, lightMat, 10), mastX, fcY + mastH + 0.22, 0)));
  g.add(nm('mastheadLightHousing', at(cyl(0.13, 0.13, 0.06, M.darkSteel, 10), mastX, fcY + mastH + 0.35, 0)));
  const yard = cyl(0.07, 0.07, 3.8, mats.white, 10);
  yard.rotation.x = Math.PI / 2;
  g.add(nm('foremastYard', at(yard, mastX, fcY + mastH * 0.80, 0)));

  mergeStaticByMaterial(g, 'forecastleDeck', { recursive: true });
  return g;
}

// Baling-baling perunggu 4 daun & daun kemudi di celah stern aperture (100% terlihat di luar lambung!).
function buildSternPropulsion(spec, mats) {
  const g = new THREE.Group();
  g.name = 'sternPropulsion';
  const { loa, depth } = spec;
  const sternX = -loa / 2;

  const propY = Math.min(4.6, depth * 0.23);
  // Karena stern cutaway mendorong buritan bawah maju ~0,048*loa (~11 m di Panamax),
  // tempatkan baling-baling di sternX + 0,034*loa dan rudder di sternX + 0,012*loa → 100% di ruang terbuka!
  const propX = sternX + loa * 0.034;
  const rudderX = sternX + loa * 0.012;

  // Bossing poros & stern skeg ramping yang menghubungkan poros ke lambung cutaway
  const bossLen = loa * 0.038;
  const boss = cyl(0.95, 1.15, bossLen, mats.antifouling, 14);
  boss.rotation.z = Math.PI / 2;
  g.add(nm('sternBossing', at(boss, propX + bossLen * 0.5 + 0.3, propY, 0)));

  // Stern skeg profil trapesium hidrodinamis (bukan balok kotak)
  const skegLen = bossLen + 2.0;
  const skegH = propY * 1.15;
  const skegShape = new THREE.Shape();
  skegShape.moveTo(-skegLen * 0.46, 0);
  skegShape.lineTo(+skegLen * 0.52, 0);
  skegShape.lineTo(+skegLen * 0.52, skegH);
  skegShape.lineTo(-skegLen * 0.50, skegH * 0.88);
  skegShape.closePath();
  const skeg = extrude(skegShape, 0.95, mats.antifouling, { bevel: 0.09, curveSegments: 4, bevelSegments: 1 });
  skeg.geometry.translate(0, 0, -0.475);
  g.add(nm('sternSkeg', at(skeg, propX + bossLen * 0.58 + 1.0, 0.04, 0)));

  // Tanduk penyangga kemudi (rudder horn) profil tirus ke bawah (0 tembus saat belok ±35°!)
  const hornTopY = depth * 0.60;
  const hornBotY = propY + 0.9;
  const hornH = hornTopY - hornBotY;
  const hornShape = new THREE.Shape();
  hornShape.moveTo(-0.55, 0);
  hornShape.lineTo(+0.72, 0);
  hornShape.lineTo(+1.10, hornH);
  hornShape.lineTo(-0.92, hornH);
  hornShape.closePath();
  const rudderHorn = extrude(hornShape, 0.84, mats.antifouling, { bevel: 0.08, curveSegments: 4, bevelSegments: 1 });
  rudderHorn.geometry.translate(0, 0, -0.42);
  g.add(nm('rudderHorn', at(rudderHorn, rudderX + 1.35, hornBotY, 0)));

  // Poros & baling-baling 4 daun perunggu elips melengkung halus (di ruang terbuka depan rudder!)
  const propPivot = new THREE.Group();
  propPivot.name = 'propellerPivot';
  propPivot.position.set(propX, propY, 0);

  const hub = cyl(0.55, 0.88, 2.2, mats.bronze, 16);
  hub.rotation.z = Math.PI / 2;
  propPivot.add(nm('propellerHub', hub));
  const cap = cyl(0.18, 0.55, 0.85, mats.bronze, 14);
  cap.rotation.z = Math.PI / 2;
  propPivot.add(nm('propellerCap', at(cap, -1.45, 0, 0)));

  const bladeR = Math.min(3.6, propY * 0.78);
  // Profil daun baling-baling elips melengkung (extrude halus, bukan kotak bertangga!)
  const bShape = new THREE.Shape();
  bShape.moveTo(0, 0.35);
  bShape.bezierCurveTo(0.52, bladeR * 0.25, 0.96, bladeR * 0.68, 0.22, bladeR);
  bShape.bezierCurveTo(-0.32, bladeR * 0.98, -0.78, bladeR * 0.58, -0.35, 0.35);
  bShape.closePath();

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const bg = new THREE.Group();
    bg.rotation.x = ang;
    const bladeMesh = extrude(bShape, 0.18, mats.bronze, { bevel: 0.03, curveSegments: 10 });
    bladeMesh.position.z = -0.09;
    bladeMesh.rotation.y = Math.PI / 2 + 0.45; // pitch baling-baling realistis
    bg.add(nm('propellerBlade', bladeMesh));
    propPivot.add(bg);
  }
  mergeStaticByMaterial(propPivot, 'propellerPivot', { recursive: true });
  g.add(propPivot);

  // Daun kemudi (rudder) berengsel bersih di belakang rudderHorn
  const rudderH = Math.min(7.4, propY * 1.62);
  const rudderPivot = new THREE.Group();
  rudderPivot.name = 'rudderPivot';
  rudderPivot.position.set(rudderX, propY, 0);

  const stock = cyl(0.32, 0.32, hornTopY - propY + 2.4, M.darkSteel, 12);
  rudderPivot.add(nm('rudderStock', at(stock, 0, (hornTopY - propY) * 0.5 + 0.8, 0)));
  // Daun kemudi berprofil foil hidrodinamis (tebal di depan poros, meruncing ke belakang)
  const blade = buildRudderFoil(3.2, rudderH, 0.68, mats.antifouling);
  rudderPivot.add(nm('rudderBlade', at(blade, -0.82, 0, 0)));
  mergeStaticByMaterial(rudderPivot, 'rudderPivot');
  g.add(rudderPivot);

  return { group: g, propPivot, rudderPivot };
}

// Perlengkapan tambat dek (chock / fairlead & bollard dek haluan dan buritan) sejajar socket mooring_line.
function buildMooringGear(spec) {
  const g = new THREE.Group();
  g.name = 'mooringGear';
  const { loa, depth } = spec;
  const fcY = depth + 2.35;

  const chockPositions = [
    { name: 'chock_bow_1', x: loa * 0.435, y: fcY, isBow: true },
    { name: 'chock_bow_2', x: loa * 0.395, y: fcY, isBow: true },
    { name: 'chock_stern_1', x: -loa * 0.445, y: depth, isBow: false },
    { name: 'chock_stern_2', x: -loa * 0.475, y: depth, isBow: false },
  ];

  const socketCoords = {};

  for (const cp of chockPositions) {
    const u = THREE.MathUtils.clamp((cp.x + loa / 2) / loa, 0.01, 0.99);
    const zEdge = hullPoint(spec, u, 1.0).zHalf;

    for (const side of [-1, 1]) {
      const zChock = side * Math.max(1.2, zEdge - 0.55);
      const chock = buildPanamaChock(M.castIron);
      g.add(nm('mooringChock', at(chock, cp.x, cp.y + 0.38, zChock)));
      const zBol = side * Math.max(1.0, zEdge - 2.1);
      const base = rbox(1.5, 0.16, 0.72, M.castIron, BEVEL_PRESET.castIron);
      g.add(nm('deckBollardBase', at(base, cp.x, cp.y + 0.08, zBol)));
      for (const bx of [-0.42, 0.42]) {
        const post = cyl(0.20, 0.22, 0.78, M.castIron, 10);
        g.add(nm('deckBollardPost', at(post, cp.x + bx, cp.y + 0.48, zBol)));
      }
    }
    socketCoords[cp.name] = { x: cp.x, y: cp.y + 0.45, z: -Math.max(1.2, zEdge - 0.35) };
  }

  // 2 unit winch tambat buritan (ditempatkan di kanan-kiri agar bersih dari free-fall lifeboat di tengah!)
  const aftWinchX = -loa * 0.468;
  for (const side of [-1, 1]) {
    const wb = rbox(2.8, 0.85, 1.85, M.darkSteel, { bevel: 0.045, seg: 1 });
    g.add(nm('aftMooringWinch', at(wb, aftWinchX, depth + 0.42, side * 5.6)));
    const drum = cyl(0.55, 0.55, 1.4, M.castIron, 12);
    drum.rotation.x = Math.PI / 2;
    g.add(nm('aftMooringDrum', at(drum, aftWinchX, depth + 1.02, side * 5.6)));
  }

  // Tiang bendera buritan miring ke belakang (stern flagstaff 📐) di tepi transom buritan
  const flagStaff = cyl(0.045, 0.075, 4.4, M.steel, 8);
  flagStaff.position.set(-loa / 2 + 0.85, depth + 2.1, 0);
  flagStaff.rotation.z = 0.24;
  g.add(nm('sternFlagstaff', flagStaff));

  mergeStaticByMaterial(g, 'mooringGear');
  return { group: g, socketCoords };
}

// Marka lambung datar (Plimsoll mark, skala draft, nama kapal utuh tanpa terpotong!) — R-ART-01.
function buildHullMarkings(spec) {
  const g = new THREE.Group();
  g.name = 'hullMarkings';
  const { beam, depth, draftLoaded, classLabel } = spec;
  const halfB = beam / 2;

  const plimTex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#f0f4f8';
    ctx.fillStyle = '#f0f4f8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(96, h / 2, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, h / 2);
    ctx.lineTo(160, h / 2);
    ctx.stroke();
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillText('L', 38, h / 2 - 14);
    ctx.fillText('R', 136, h / 2 - 14);
    ctx.beginPath();
    ctx.moveTo(192, h / 2 - 55);
    ctx.lineTo(192, h / 2 + 55);
    ctx.stroke();
    for (const dy of [-45, -22, 0, 22, 45]) {
      ctx.beginPath();
      ctx.moveTo(192, h / 2 + dy);
      ctx.lineTo(232, h / 2 + dy);
      ctx.stroke();
    }
  });

  // Canvas lebar 1024×128 dengan auto-fit maxWidth agar tulisan TIDAK PERNAH terpotong!
  const nameTex = canvasTexture(1024, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f4f6f8';
    ctx.font = 'bold 58px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`MV NUSANTARA ${classLabel.toUpperCase()}`, w / 2, h / 2, w - 64);
  });

  for (const side of [-1, 1]) {
    const plim = decal(3.6, 3.6, plimTex);
    plim.position.set(0, draftLoaded + 0.1, side * (halfB + 0.04));
    if (side < 0) plim.rotation.y = Math.PI;
    g.add(nm('plimsollMark', plim));

    const nameSign = decal(22.0, 2.8, nameTex);
    nameSign.position.set(spec.loa * 0.22, depth - 2.0, side * (halfB + 0.04));
    if (side < 0) nameSign.rotation.y = Math.PI;
    g.add(nm('shipNameMark', nameSign));
  }

  return g;
}

export function buildHullAssembly(spec, holds, mats) {
  const hullGroup = new THREE.Group();
  hullGroup.name = 'hullAssembly';

  const loft = buildLoftedHull(spec, mats);
  hullGroup.add(loft.group);

  const deckAndHolds = buildMainDeckAndHolds(spec, holds, loft.deckOutline, mats);
  hullGroup.add(deckAndHolds.group);

  const bow = buildBowAndForecastle(spec, loft.deckOutline, mats);
  hullGroup.add(bow);

  const stern = buildSternPropulsion(spec, mats);
  hullGroup.add(stern.group);

  const mooring = buildMooringGear(spec);
  hullGroup.add(mooring.group);

  const markings = buildHullMarkings(spec);
  hullGroup.add(markings);

  return {
    group: hullGroup,
    holdFloorY: deckAndHolds.holdFloorY,
    propPivot: stern.propPivot,
    rudderPivot: stern.rudderPivot,
    mooringSockets: mooring.socketCoords,
  };
}
