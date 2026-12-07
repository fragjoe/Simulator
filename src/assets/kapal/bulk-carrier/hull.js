// Submodul lambung kapal curah (hull, bulbous bow, forecastle, main deck berlubang palka,
// ruang palka interior, rudder & propeller, mooring gear, serta marka lambung datar).
// Koordinat lokal shipBody: +X haluan, -X buritan, -Z port (dermaga), +Z starboard (laut),
// y = 0 lunas (keel), y = depth dek utama.
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import { rbox, cyl, lathe, at, nm, decal, canvasTexture, mergeStaticByMaterial } from '../../../core/helpers.js';

function smoothstep(a, b, x) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// Profil setengah-lebar lambung (half-beam) dan posisi X stasiun pada (u ∈ [0..1], v ∈ [0..1]).
// u = 0 buritan (-loa/2), u = 1 haluan (+loa/2); v = 0 lunas (y=0), v = 1 dek utama (y=depth).
export function hullPoint(spec, u, v) {
  const { loa, beam, depth } = spec;
  const halfB = beam / 2;
  const bilgeR = Math.min(2.4, beam * 0.075); // ❓ radius lengkung bilge
  const bilgeV = bilgeR / depth;

  // 1. Profil memanjang (longitudinal): parallel midbody u ∈ [0.16, 0.80] agar dinding fender 100% rata!
  let lonFactor = 1;
  if (u < 0.16) {
    // Buritan (transom stern): bagian atas tetap cukup lebar (~0.66), bagian bawah menyempit ke skeg (~0.08)
    const t = smoothstep(0, 0.16, u);
    const transomW = THREE.MathUtils.lerp(0.08, 0.68, smoothstep(0.05, 0.72, v));
    lonFactor = THREE.MathUtils.lerp(transomW, 1, t);
  } else if (u > 0.80) {
    // Haluan: mengecil mulus ke linggi haluan (sedikit flare di bagian atas dek untuk forecastle)
    const t = (u - 0.80) / 0.20;
    const exp = THREE.MathUtils.lerp(1.55, 1.85, smoothstep(0.5, 1.0, v));
    lonFactor = Math.max(0, 1 - Math.pow(t, exp));
  }

  // 2. Profil melintang bilge bawah (flat bottom + quarter-circle bilge turn)
  let secFactor = 1;
  if (v < bilgeV) {
    const a = (v / bilgeV) * (Math.PI / 2);
    const flatHalf = halfB - bilgeR;
    secFactor = (flatHalf + bilgeR * Math.sin(a)) / halfB;
  }

  const zHalf = Math.max(0, halfB * lonFactor * secFactor);

  // 3. Linggi haluan miring (raked stem) & buritan transom miring sedikit ke belakang
  const bowRake = loa * 0.030; // ❓ kemiringan haluan
  const sternRake = loa * 0.012; // ❓ kemiringan buritan
  let x = (u - 0.5) * loa;
  if (u > 0.80) {
    const tBow = (u - 0.80) / 0.20;
    x -= (1 - v) * bowRake * tBow * tBow;
  } else if (u < 0.12) {
    const tStern = (0.12 - u) / 0.12;
    x += (1 - v) * sternRake * tStern * tStern;
  }

  const y = v * depth;
  return { x, y, zHalf };
}

// Bangun mesh permukaan lambung tersegmentasi secara vertikal (antifouling, boot-top, topsides)
// dengan arah muka (winding) 100% keluar & watertight.
function buildLoftedHull(spec, mats) {
  const g = new THREE.Group();
  g.name = 'hullBody';

  const { depth, draftLoaded } = spec;
  const uList = [
    0.0, 0.02, 0.05, 0.085, 0.12, 0.16,
    0.26, 0.38, 0.50, 0.62, 0.72, 0.80,
    0.84, 0.88, 0.915, 0.945, 0.97, 0.99, 1.0,
  ];
  const vBootBot = THREE.MathUtils.clamp(draftLoaded / depth, 0.55, 0.78);
  const vBootTop = Math.min(0.92, vBootBot + 0.042);
  const vList = [
    0.0, 0.03, 0.07, 0.12, 0.25, 0.42,
    vBootBot, vBootTop, 0.84, 0.94, 1.0,
  ];

  const nu = uList.length;
  const nv = vList.length;
  const grid = Array.from({ length: nu }, (_, i) =>
    Array.from({ length: nv }, (_, j) => hullPoint(spec, uList[i], vList[j]))
  );

  const buckets = {
    antifouling: [],
    boottop: [],
    topsides: [],
  };

  const pushTri = (arr, a, b, c) => {
    arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const pushQuad = (arr, p0, p1, p2, p3) => {
    pushTri(arr, p0, p1, p2);
    pushTri(arr, p0, p2, p3);
  };

  for (let i = 0; i < nu - 1; i++) {
    for (let j = 0; j < nv - 1; j++) {
      const vMid = (vList[j] + vList[j + 1]) * 0.5;
      const target =
        vMid < vBootBot ? buckets.antifouling : vMid < vBootTop ? buckets.boottop : buckets.topsides;

      const a = grid[i][j];
      const b = grid[i + 1][j];
      const c = grid[i + 1][j + 1];
      const d = grid[i][j + 1];

      // Starboard (+Z): (+X) × (+Y) = +Z (keluar)
      pushQuad(
        target,
        [a.x, a.y, +a.zHalf],
        [b.x, b.y, +b.zHalf],
        [c.x, c.y, +c.zHalf],
        [d.x, d.y, +d.zHalf]
      );
      // Port (-Z): (+Y) × (+X) = -Z (keluar)
      pushQuad(
        target,
        [a.x, a.y, -a.zHalf],
        [d.x, d.y, -d.zHalf],
        [c.x, c.y, -c.zHalf],
        [b.x, b.y, -b.zHalf]
      );
    }

    // Dasar datar lunas (y = 0, normal -Y): (+X) × (+Z) = -Y
    const a0 = grid[i][0];
    const b0 = grid[i + 1][0];
    pushQuad(
      buckets.antifouling,
      [a0.x, 0, -a0.zHalf],
      [b0.x, 0, -b0.zHalf],
      [b0.x, 0, +b0.zHalf],
      [a0.x, 0, +a0.zHalf]
    );
  }

  // Tutup buritan transom (u = 0, normal -X): (+Z) × (+Y) = -X
  for (let j = 0; j < nv - 1; j++) {
    const vMid = (vList[j] + vList[j + 1]) * 0.5;
    const target =
      vMid < vBootBot ? buckets.antifouling : vMid < vBootTop ? buckets.boottop : buckets.topsides;
    const lo = grid[0][j];
    const hi = grid[0][j + 1];
    pushQuad(
      target,
      [lo.x, lo.y, -lo.zHalf],
      [lo.x, lo.y, +lo.zHalf],
      [hi.x, hi.y, +hi.zHalf],
      [hi.x, hi.y, -hi.zHalf]
    );
  }

  const makeHullBand = (arr, mat, name) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return nm(name, m);
  };

  g.add(makeHullBand(buckets.antifouling, mats.antifouling, 'hullAntifouling'));
  g.add(makeHullBand(buckets.boottop, mats.boottop, 'hullBootTop'));
  g.add(makeHullBand(buckets.topsides, mats.topsides, 'hullTopsides'));

  return { group: g, uList, deckOutline: uList.map((u) => hullPoint(spec, u, 1.0)) };
}

// Dek utama dengan lubang palka nyata (Shape + rectangular holes) + dinding dalam palka & hopper tank miring.
function buildMainDeckAndHolds(spec, holds, deckOutline, mats) {
  const g = new THREE.Group();
  g.name = 'mainDeckGroup';
  const { depth } = spec;
  const deckT = 0.28; // ❓ tebal pelat dek utama

  // Kontur dek di bidang XY Shape (sebelum rotateX(-PI/2): y_shape = -z_world)
  // Orientasi CCW di XY Shape agar permukaan atas (+Z_local → +Y_world) menghadap ke atas!
  const shape = new THREE.Shape();
  // Sisi port (z = -zHalf → y_shape = +zHalf) dari buritan ke haluan: wait cek arah CCW!
  // Di bidang XY: buritan (-X) ke haluan (+X) di bawah (y_shape < 0 = starboard +Z), lalu balik dari haluan ke buritan di atas (y_shape > 0 = port -Z) adalah CCW!
  shape.moveTo(deckOutline[0].x, -deckOutline[0].zHalf);
  for (let i = 1; i < deckOutline.length; i++) {
    shape.lineTo(deckOutline[i].x, -deckOutline[i].zHalf);
  }
  for (let i = deckOutline.length - 1; i >= 0; i--) {
    if (i === deckOutline.length - 1 && deckOutline[i].zHalf < 0.01) continue;
    shape.lineTo(deckOutline[i].x, +deckOutline[i].zHalf);
  }
  shape.closePath();

  // Lubangi dek untuk setiap palka (CW untuk lubang di Shape)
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

  const deckGeo = new THREE.ExtrudeGeometry(shape, { depth: deckT, bevelEnabled: false });
  deckGeo.rotateX(-Math.PI / 2);
  const deckMesh = new THREE.Mesh(deckGeo, mats.deck);
  deckMesh.position.y = depth - deckT + 0.01; // rata dengan bibir atas lambung
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  g.add(nm('mainDeck', deckMesh));

  // Tepi pengaman dek (bulwark / gunwale) rendah di sepanjang tepi kiri-kanan zona tengah
  const gunwaleH = 0.95; // ❓ tinggi tepi pelindung samping
  const gunwaleT = 0.24;
  for (const side of [-1, 1]) {
    const pts = deckOutline.filter((pt) => pt.x >= spec.cargoZoneMinX - 8 && pt.x <= spec.cargoZoneMaxX + 4);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const z0 = side * (p0.zHalf - gunwaleT * 0.5);
      const z1 = side * (p1.zHalf - gunwaleT * 0.5);
      const dx = p1.x - p0.x;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.2) continue;
      const rail = rbox(segLen + 0.05, gunwaleH, gunwaleT, mats.topsides, { bevel: 0.015, seg: 1 });
      rail.position.set((p0.x + p1.x) / 2, depth + gunwaleH / 2 - 0.02, (z0 + z1) / 2);
      rail.rotation.y = -Math.atan2(dz, dx);
      g.add(nm('deckGunwale', rail));
    }
  }

  // Interior palka berongga nyata (dinding vertikal + hopper side tanks miring di bawah + dasar tangki)
  const holdsGroup = new THREE.Group();
  holdsGroup.name = 'cargoHoldInterior';
  const holdFloorY = 2.4; // ❓ tinggi double-bottom di atas lunas
  const holdTopY = depth - 0.04;
  const holdH = holdTopY - holdFloorY;
  const wallT = 0.35;

  for (const h of holds) {
    const hg = new THREE.Group();
    hg.name = `cargoHold_${h.index}`;

    // Lantai palka (tank top)
    const floor = rbox(h.len + wallT * 2, 0.35, h.wid + wallT * 2, mats.holdInterior, { bevel: 0, seg: 1 });
    hg.add(nm('holdFloor', at(floor, h.x, holdFloorY - 0.175, 0)));

    // Sekat melintang depan & belakang (corrugated transverse bulkheads)
    for (const sx of [-1, 1]) {
      const bh = rbox(wallT, holdH, h.wid + wallT * 2, mats.holdInterior, { bevel: 0, seg: 1 });
      hg.add(nm('holdBulkhead', at(bh, h.x + sx * (h.len / 2 + wallT / 2), holdFloorY + holdH / 2, 0)));
    }
    // Dinding samping kiri & kanan + hopper slope bawah khas kapal curah (sudut 45°)
    const slopeH = 2.6;
    for (const sz of [-1, 1]) {
      const sw = rbox(h.len, holdH, wallT, mats.holdInterior, { bevel: 0, seg: 1 });
      hg.add(nm('holdSideWall', at(sw, h.x, holdFloorY + holdH / 2, sz * (h.wid / 2 + wallT / 2))));

      const hopperSlope = rbox(h.len - 0.04, slopeH * 1.42, 0.32, mats.holdSlope, { bevel: 0.01, seg: 1 });
      hopperSlope.position.set(h.x, holdFloorY + slopeH * 0.45, sz * (h.wid / 2 - slopeH * 0.45));
      hopperSlope.rotation.x = sz * (Math.PI / 4);
      hg.add(nm('holdHopperSlope', hopperSlope));
    }

    holdsGroup.add(hg);
  }
  mergeStaticByMaterial(holdsGroup, 'cargoHoldInterior', { recursive: true });
  g.add(holdsGroup);
  mergeStaticByMaterial(g, 'mainDeckGroup');

  return { group: g, holdFloorY };
}

// Haluan gembung (bulbous bow), geladak haluan (forecastle), jangkar, windlass, dan tiang haluan.
function buildBowAndForecastle(spec, deckOutline, mats) {
  const g = new THREE.Group();
  g.name = 'forecastleDeck';
  const { loa, depth, draftLoaded } = spec;
  const bowX = loa / 2;

  // 1. Bulbous bow di bawah garis air (tertanam mulus ke linggi haluan)
  const bulbLen = loa * 0.036; // ❓ panjang tonjolan bulbous bow (~8,2 m di Panamax)
  const bulbR = Math.min(3.1, spec.beam * 0.095);
  const bulbProf = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const r = Math.sin(t * Math.PI) * bulbR * (0.78 + 0.22 * Math.sin(t * Math.PI * 0.5));
    const y = (t - 0.5) * bulbLen * 2.1;
    bulbProf.push([Math.max(0.02, r), y]);
  }
  const bulb = lathe(bulbProf, mats.antifouling, 20);
  bulb.rotation.z = -Math.PI / 2;
  bulb.scale.set(1.18, 1.0, 0.84); // sedikit lonjong vertikal khas bulbous bow
  const bulbY = Math.min(draftLoaded * 0.46, bulbR * 1.25);
  const stemAtBulb = hullPoint(spec, 1.0, bulbY / depth).x;
  bulb.position.set(stemAtBulb + bulbLen * 0.28, bulbY, 0);
  g.add(nm('bulbousBow', bulb));

  // 2. Dek forecastle yang naik +2,3 m di atas dek utama, mengikuti kontur haluan tepat
  const fcStartX = spec.forecastleStartX;
  const fcH = 2.3; // ❓ tinggi geladak haluan
  const fcPts = [
    { x: fcStartX, zHalf: hullPoint(spec, (fcStartX + loa / 2) / loa, 1.0).zHalf - 0.08 },
    ...deckOutline.filter((pt) => pt.x > fcStartX + 0.5).map((pt) => ({ x: pt.x, zHalf: Math.max(0, pt.zHalf - 0.06) })),
  ];
  const fcShape = new THREE.Shape();
  fcShape.moveTo(fcPts[0].x, -fcPts[0].zHalf);
  for (let i = 1; i < fcPts.length; i++) fcShape.lineTo(fcPts[i].x, -fcPts[i].zHalf);
  for (let i = fcPts.length - 1; i >= 0; i--) {
    if (i === fcPts.length - 1 && fcPts[i].zHalf < 0.01) continue;
    fcShape.lineTo(fcPts[i].x, +fcPts[i].zHalf);
  }
  fcShape.closePath();

  const fcBodyGeo = new THREE.ExtrudeGeometry(fcShape, { depth: fcH, bevelEnabled: false });
  fcBodyGeo.rotateX(-Math.PI / 2);
  const fcBody = new THREE.Mesh(fcBodyGeo, mats.topsides);
  fcBody.position.y = depth - 0.05;
  fcBody.castShadow = true;
  fcBody.receiveShadow = true;
  g.add(nm('forecastleHull', fcBody));

  // Lapisan lantai dek forecastle
  const fcTopGeo = new THREE.ExtrudeGeometry(fcShape, { depth: 0.14, bevelEnabled: false });
  fcTopGeo.rotateX(-Math.PI / 2);
  const fcTop = new THREE.Mesh(fcTopGeo, mats.deck);
  fcTop.position.y = depth + fcH - 0.06;
  fcTop.castShadow = true;
  fcTop.receiveShadow = true;
  g.add(nm('forecastleFloor', fcTop));

  // Pagar bulwark tepi depan forecastle
  const fcY = depth + fcH + 0.08;
  const bulH = 1.25;
  for (const side of [-1, 1]) {
    for (let i = 0; i < fcPts.length - 1; i++) {
      const p0 = fcPts[i];
      const p1 = fcPts[i + 1];
      const z0 = side * Math.max(0.15, p0.zHalf - 0.16);
      const z1 = side * Math.max(0.15, p1.zHalf - 0.16);
      const dx = p1.x - p0.x;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.25) continue;
      const bw = rbox(segLen + 0.08, bulH, 0.22, mats.white, { bevel: 0.015, seg: 1 });
      bw.position.set((p0.x + p1.x) / 2, fcY + bulH / 2 - 0.04, (z0 + z1) / 2);
      bw.rotation.y = -Math.atan2(dz, dx);
      g.add(nm('forecastleBulwark', bw));
    }
  }

  // 3. Dua unit anchor windlass (mesin jangkar) + rantai + 2 jangkar di kantong lambung
  for (const side of [-1, 1]) {
    const wx = fcStartX + (bowX - fcStartX) * 0.42;
    const wz = side * 2.85;
    const base = rbox(3.4, 0.5, 2.2, M.darkSteel, { bevel: 0.015, seg: 1 });
    g.add(nm('anchorWindlass', at(base, wx, fcY + 0.2, wz)));
    const drum = cyl(0.72, 0.72, 1.8, M.castIron, 14);
    drum.rotation.x = Math.PI / 2;
    g.add(nm('anchorWindlassDrum', at(drum, wx, fcY + 1.0, wz)));
    const motor = rbox(1.3, 1.0, 1.1, M.darkSteel, { bevel: 0.015, seg: 1 });
    g.add(nm('anchorWindlassMotor', at(motor, wx - 1.1, fcY + 0.9, wz)));

    // Kantong jangkar & jangkar baja di sisi luar haluan
    const uAnc = 0.925;
    const ancY = depth * 0.86;
    const ptAnc = hullPoint(spec, uAnc, ancY / depth);
    const pocket = rbox(2.2, 2.6, 0.45, M.castIron, { bevel: 0.02, seg: 1 });
    pocket.position.set(ptAnc.x, ancY, side * (ptAnc.zHalf - 0.02));
    pocket.rotation.y = side * -0.44;
    g.add(nm('anchorPocket', pocket));
    const fluke = rbox(1.1, 1.9, 0.55, M.darkSteel, { bevel: 0.02, seg: 1 });
    fluke.position.set(ptAnc.x, ancY - 0.35, side * (ptAnc.zHalf + 0.14));
    fluke.rotation.y = side * -0.44;
    g.add(nm('bowAnchor', fluke));
  }

  // 4. Tiang haluan (foremast) + lampu navigasi haluan
  const mastX = bowX - 5.2;
  const mastH = 11.5; // ❓ tinggi tiang lampu haluan
  const mastBase = cyl(0.32, 0.42, 0.3, M.darkSteel, 12);
  g.add(nm('foremastBase', at(mastBase, mastX, fcY + 0.1, 0)));
  const mast = cyl(0.14, 0.28, mastH, mats.white, 12);
  g.add(nm('foremast', at(mast, mastX, fcY + mastH / 2, 0)));
  const yard = cyl(0.07, 0.07, 3.6, mats.white, 10);
  yard.rotation.x = Math.PI / 2;
  g.add(nm('foremastYard', at(yard, mastX, fcY + mastH * 0.78, 0)));

  mergeStaticByMaterial(g, 'forecastleDeck');
  return g;
}

// Baling-baling 4 daun (berputar di propPivot) + daun kemudi berengsel (rudderPivot).
function buildSternPropulsion(spec, mats) {
  const g = new THREE.Group();
  g.name = 'sternPropulsion';
  const { loa, depth } = spec;
  const sternX = -loa / 2;

  const propY = Math.min(4.8, depth * 0.24);
  const propX = sternX + 6.8;

  // Skeg / bossing poros buritan tertanam ke lambung belakang
  const skeg = rbox(9.5, propY * 1.4, 1.35, mats.antifouling, { bevel: 0.03, seg: 1 });
  g.add(nm('sternSkeg', at(skeg, propX + 4.2, propY * 0.8, 0)));

  // Poros & baling-baling 4 daun perunggu
  const propPivot = new THREE.Group();
  propPivot.name = 'propellerPivot';
  propPivot.position.set(propX, propY, 0);

  const hub = cyl(0.62, 0.75, 1.8, mats.bronze, 16);
  hub.rotation.z = Math.PI / 2;
  propPivot.add(nm('propellerHub', hub));

  const bladeR = Math.min(3.5, propY * 0.74);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const bg = new THREE.Group();
    bg.rotation.x = ang;
    const blade = rbox(0.24, bladeR, 1.25, mats.bronze, { bevel: 0.03, seg: 1 });
    blade.position.set(0, bladeR * 0.56, 0);
    blade.rotation.y = 0.42; // pitch baling-baling
    bg.add(nm('propellerBlade', blade));
    propPivot.add(bg);
  }
  mergeStaticByMaterial(propPivot, 'propellerPivot', { recursive: true });
  g.add(propPivot);

  // Daun kemudi (rudder) + poros kemudi vertikal masuk ke lambung buritan
  const rudderX = sternX + 3.0;
  const rudderH = Math.min(7.8, propY * 1.72);
  const rudderPivot = new THREE.Group();
  rudderPivot.name = 'rudderPivot';
  rudderPivot.position.set(rudderX, propY, 0);

  const stock = cyl(0.32, 0.32, rudderH * 0.9 + 3.2, M.darkSteel, 12);
  rudderPivot.add(nm('rudderStock', at(stock, 0, rudderH * 0.35 + 1.4, 0)));
  const blade = rbox(3.4, rudderH, 0.62, mats.antifouling, { bevel: 0.05, seg: 2 });
  rudderPivot.add(nm('rudderBlade', at(blade, -0.8, 0, 0)));
  mergeStaticByMaterial(rudderPivot, 'rudderPivot');
  g.add(rudderPivot);

  return { group: g, propPivot, rudderPivot };
}

// Perlengkapan tambat dek (chock / fairlead & bollard dek haluan dan buritan) sejajar socket mooring_line.
function buildMooringGear(spec, mats) {
  const g = new THREE.Group();
  g.name = 'mooringGear';
  const { loa, depth } = spec;
  const fcY = depth + 2.3;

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
      // Fairlead / Panama chock
      const chock = rbox(1.3, 0.72, 0.55, M.darkSteel, { bevel: 0.02, seg: 1 });
      g.add(nm('mooringChock', at(chock, cp.x, cp.y + 0.36, zChock)));
      // Twin deck bollard di dekat chock
      const zBol = side * Math.max(1.0, zEdge - 2.1);
      const base = rbox(1.5, 0.16, 0.72, M.castIron, { bevel: 0.015, seg: 1 });
      g.add(nm('deckBollardBase', at(base, cp.x, cp.y + 0.08, zBol)));
      for (const bx of [-0.42, 0.42]) {
        const post = cyl(0.20, 0.22, 0.78, M.castIron, 10);
        g.add(nm('deckBollardPost', at(post, cp.x + bx, cp.y + 0.48, zBol)));
      }
    }

    // Simpan koordinat socket sisi kiri (-Z / dermaga)
    socketCoords[cp.name] = { x: cp.x, y: cp.y + 0.45, z: -Math.max(1.2, zEdge - 0.35) };
  }

  // Winch tambat buritan (2 unit di dek belakang anjungan)
  const aftWinchX = -loa * 0.46;
  for (const side of [-1, 1]) {
    const wb = rbox(2.6, 0.9, 1.8, M.darkSteel, { bevel: 0.015, seg: 1 });
    g.add(nm('aftMooringWinch', at(wb, aftWinchX, depth + 0.45, side * 3.4)));
  }

  mergeStaticByMaterial(g, 'mooringGear');
  return { group: g, socketCoords };
}

// Marka lambung datar (Plimsoll mark, nama kapal, skala draft) — R-ART-01.
function buildHullMarkings(spec) {
  const g = new THREE.Group();
  g.name = 'hullMarkings';
  const { beam, depth, draftLoaded, classLabel } = spec;
  const halfB = beam / 2;

  // Marka Plimsoll di tengah kapal (sisi kiri & kanan)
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
    // Tangga garis TF/F/T/S/W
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

  // Nama kapal & kode kelas di sisi atas haluan tengah
  const nameTex = canvasTexture(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f4f6f8';
    ctx.font = 'bold 54px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`MV NUSANTARA ${classLabel.toUpperCase()}`, w / 2, h / 2);
  });

  for (const side of [-1, 1]) {
    const plim = decal(3.6, 3.6, plimTex);
    plim.position.set(0, draftLoaded + 0.1, side * (halfB + 0.03));
    if (side < 0) plim.rotation.y = Math.PI;
    g.add(nm('plimsollMark', plim));

    const nameSign = decal(15.0, 3.4, nameTex);
    nameSign.position.set(spec.loa * 0.24, depth - 2.2, side * (halfB + 0.03));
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

  const mooring = buildMooringGear(spec, mats);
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
