// Submodul palka muatan: hatch coaming + stiffener, rel trackway (Panamax side-rolling),
// tutup palka bergerak (side-rolling & folding 2+2), serta tumpukan biji curah (angle of repose 27°).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, at, nm, mergeStaticByMaterial } from '../../../core/helpers.js';

// Gundukan biji piramida tumpul sudut lereng ~27° (angle of repose gandum/jagung 📐 curah-kering.md).
function buildGrainPileGeometry(len, wid, ridgeH) {
  const hx = len * 0.48;
  const hz = wid * 0.48;
  // Lereng 27°: run = ridgeH / tan(27°)
  const run = ridgeH / Math.tan((27 * Math.PI) / 180);
  const rx = Math.max(0.4, hx - run);
  const rz = Math.max(0.4, hz - run);

  const b0 = [-hx, 0, +hz];
  const b1 = [+hx, 0, +hz];
  const b2 = [+hx, 0, -hz];
  const b3 = [-hx, 0, -hz];
  const t0 = [-rx, ridgeH, +rz];
  const t1 = [+rx, ridgeH, +rz];
  const t2 = [+rx, ridgeH, -rz];
  const t3 = [-rx, ridgeH, -rz];

  const pos = [];
  const pushQuad = (p0, p1, p2, p3) => {
    pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
  };
  // 4 lereng samping + puncak datar kecil (semua normal keluar/ke atas!)
  pushQuad(b0, b1, t1, t0); // +Z
  pushQuad(b1, b2, t2, t1); // +X
  pushQuad(b2, b3, t3, t2); // -Z
  pushQuad(b3, b0, t0, t3); // -X
  pushQuad(t0, t1, t2, t3); // +Y top

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildHatchesAndCargo(spec, holds, holdFloorY, mats) {
  const root = new THREE.Group();
  root.name = 'hatchSystem';

  const { depth, coamingH, hatchType } = spec;
  const yDeck = depth;
  const yCoamingTop = yDeck + coamingH;
  const wallT = 0.34; // ❓ tebal dinding coaming
  const panelT = 0.56; // ❓ tebal panel baja tutup palka

  const staticCoamings = new THREE.Group();
  staticCoamings.name = 'hatchCoamingGroup';

  const staticTracks = new THREE.Group();
  staticTracks.name = 'hatchTrackwayGroup';

  const sideRollControllers = [];
  const foldingControllers = [];
  const grainPiles = [];
  const pivotsForQc = [];

  for (const h of holds) {
    // --- 1. Hatch Coaming (4 sisi mengelilingi lubang palka + stiffener miring luar) ---
    const cg = new THREE.Group();
    cg.name = `hatchCoaming_${h.index}`;
    const outerL = h.len + wallT * 2;
    const outerW = h.wid + wallT * 2;

    for (const sx of [-1, 1]) {
      const endWall = rbox(wallT, coamingH, outerW, mats.coaming, { bevel: 0.015, seg: 1 });
      cg.add(nm('hatchCoaming', at(endWall, h.x + sx * (h.len / 2 + wallT / 2), yDeck + coamingH / 2, 0)));
    }
    for (const sz of [-1, 1]) {
      const sideWall = rbox(h.len, coamingH, wallT, mats.coaming, { bevel: 0.015, seg: 1 });
      cg.add(nm('hatchCoaming', at(sideWall, h.x, yDeck + coamingH / 2, sz * (h.wid / 2 + wallT / 2))));
      // Bibir penguat atas (coaming top bar / rail)
      const topBar = rbox(outerL + 0.16, 0.14, wallT + 0.24, M.darkSteel, { bevel: 0.01, seg: 1 });
      cg.add(nm('coamingTopRail', at(topBar, h.x, yCoamingTop - 0.06, sz * (h.wid / 2 + wallT / 2))));
      // Stiffener luar vertikal menancap ke dek utama (tectonics R-MATE-01)
      const nStiff = 5;
      for (let k = 0; k < nStiff; k++) {
        const sx = h.x - h.len * 0.42 + (k / (nStiff - 1)) * (h.len * 0.84);
        const st = rbox(0.18, coamingH - 0.12, 0.42, mats.coaming, { bevel: 0.01, seg: 1 });
        cg.add(nm('coamingStiffener', at(st, sx, yDeck + (coamingH - 0.12) / 2, sz * (h.wid / 2 + wallT + 0.18))));
      }
    }
    staticCoamings.add(cg);

    // --- 2. Tumpukan biji curah di dalam palka (naik-turun sesuai cargoLevel) ---
    const ridgeH = Math.min(2.4, h.wid * 0.14);
    const pileGeo = buildGrainPileGeometry(h.len - 0.12, h.wid - 0.12, ridgeH);
    const pileGroup = new THREE.Group();
    pileGroup.name = `grainPile_${h.index}`;
    const pileTop = new THREE.Mesh(pileGeo, mats.grain);
    pileTop.castShadow = true;
    pileTop.receiveShadow = true;
    pileGroup.add(nm('grainCargoPile', pileTop));

    // Badan blok biji di bawah gundukan (skala vertikal dinamis dari holdFloorY → yPile agar tidak pernah menembus lunas!)
    const fillBody = rbox(h.len - 0.14, 1.0, h.wid - 0.14, mats.grain, { bevel: 0, seg: 1 });
    fillBody.position.set(h.x, holdFloorY + 0.5, 0);
    root.add(nm('grainCargoBody', fillBody));

    const yMinPile = holdFloorY + 0.35;
    const yMaxPile = yDeck - ridgeH - 0.45;
    pileGroup.position.set(h.x, yMinPile, 0);
    root.add(pileGroup);
    grainPiles.push({ group: pileGroup, fillBody, yMin: yMinPile, yMax: yMaxPile });

    // --- 3. Mekanisme Tutup Palka ---
    if (hatchType === 'side-rolling') {
      // Panamax / Kamsarmax: 2 panel (kiri -Z & kanan +Z) meluncur di atas rel trackway
      const panelW = h.wid / 2 + wallT * 0.6;
      const panelL = h.len + wallT * 1.4;
      const slideDist = h.wid / 2 + 0.42; // membuka 100% bukaan palka, tetap di dalam ±beam/2!
      const trackOuterZ = h.wid / 2 + slideDist + 0.35;

      // Rel trackway melintang + kaki penyangga vertikal menancap kokoh ke mainDeck (R-MATE-02!)
      for (const sx of [-1, 1]) {
        const rx = h.x + sx * (h.len / 2 + wallT * 0.55);
        for (const sz of [-1, 1]) {
          const zInner = sz * (h.wid / 2 + wallT * 0.8);
          const zOuter = sz * trackOuterZ;
          const tLen = Math.abs(zOuter - zInner);
          const zMid = (zInner + zOuter) / 2;

          // Balok rel horizontal tepat di elevasi bibir coaming
          const rail = rbox(0.32, 0.24, tLen, M.darkSteel, { bevel: 0.01, seg: 1 });
          staticTracks.add(nm('hatchTrackway', at(rail, rx, yCoamingTop - 0.12, zMid)));

          // 2 kaki penyangga vertikal menancap dari bawah rel tepat ke dek utama (celah = 0!)
          const legH = coamingH - 0.22;
          for (const f of [0.42, 0.94]) {
            const zLeg = THREE.MathUtils.lerp(zInner, zOuter, f);
            const leg = rbox(0.28, legH + 0.06, 0.28, M.darkSteel, { bevel: 0.01, seg: 1 });
            staticTracks.add(nm('trackwayLeg', at(leg, rx, yDeck + legH / 2 - 0.02, zLeg)));
          }
        }
      }

      const makeSidePanel = (side) => {
        const pg = new THREE.Group();
        pg.name = side < 0 ? `hatchCoverPort_${h.index}` : `hatchCoverStbd_${h.index}`;
        const baseZ = side * (panelW / 2 + 0.02);
        pg.position.set(h.x, yCoamingTop + 0.02, baseZ);

        // Pelat utama tutup palka + rangka rusuk pengaku atas
        const slab = rbox(panelL, panelT, panelW - 0.04, mats.hatchCover, { bevel: 0.02, seg: 1 });
        pg.add(nm('hatchCoverPanel', at(slab, 0, panelT / 2, 0)));
        // Rusuk melintang pengaku (visual detail anti-kotak polos)
        for (const ox of [-0.36, -0.12, 0.12, 0.36]) {
          const rib = rbox(0.22, 0.12, panelW - 0.35, mats.hatchCover, { bevel: 0.01, seg: 1 });
          pg.add(nm('hatchCoverRib', at(rib, ox * panelL, panelT + 0.05, 0)));
        }
        // Roda geser di bawah tepi depan & belakang panel
        for (const sx of [-1, 1]) {
          for (const sz of [-0.36, 0.36]) {
            const wh = rbox(0.26, 0.18, 0.42, M.castIron, { bevel: 0.01, seg: 1 });
            pg.add(nm('hatchCoverWheel', at(wh, sx * (h.len / 2 + wallT * 0.55), 0.08, sz * panelW)));
          }
        }
        mergeStaticByMaterial(pg, pg.name);
        root.add(pg);
        return { group: pg, baseZ, side };
      };

      const portP = makeSidePanel(-1);
      const stbdP = makeSidePanel(+1);
      sideRollControllers.push({ portP, stbdP, baseY: yCoamingTop + 0.02, slideDist });
    } else {
      // Supramax / Handysize: Folding 2+2 panel (melipat depan +X dan belakang -X)
      // Kinematika engsel ganda: panel luar rotasi ±θ, panel dalam rotasi ∓2θ di engsel bawah y=0
      // → ujung panel dalam meluncur presisi di sepanjang bibir atas coaming tanpa tembus!
      const pL = h.len / 4;
      const pW = h.wid + wallT * 1.2;
      const yHinge = yCoamingTop + 0.03;

      const buildFoldPair = (dir) => {
        // dir = -1 (lipat ke buritan -X, engsel di x = h.x - h.len/2)
        // dir = +1 (lipat ke haluan +X, engsel di x = h.x + h.len/2)
        const xEnd = h.x + dir * (h.len / 2);
        const h1 = new THREE.Group();
        h1.name = dir < 0 ? `foldHingeAft_${h.index}` : `foldHingeFwd_${h.index}`;
        h1.position.set(xEnd, yHinge, 0);

        const p1SpanDir = -dir; // ke arah tengah palka
        const panel1 = rbox(pL - 0.05, panelT, pW, mats.hatchCover, { bevel: 0.02, seg: 1 });
        h1.add(nm('hatchCoverPanel', at(panel1, p1SpanDir * (pL / 2), panelT / 2, 0)));
        // Rusuk pengaku atas panel 1
        const rib1 = rbox(pL - 0.45, 0.10, 0.24, mats.hatchCover, { bevel: 0.01, seg: 1 });
        h1.add(nm('hatchCoverRib', at(rib1, p1SpanDir * (pL / 2), panelT + 0.04, -pW * 0.28)));
        const rib1b = rbox(pL - 0.45, 0.10, 0.24, mats.hatchCover, { bevel: 0.01, seg: 1 });
        h1.add(nm('hatchCoverRib', at(rib1b, p1SpanDir * (pL / 2), panelT + 0.04, pW * 0.28)));

        // Engsel ke-2 di sambungan bawah antara panel 1 & panel 2
        const h2 = new THREE.Group();
        h2.name = dir < 0 ? `foldInnerAft_${h.index}` : `foldInnerFwd_${h.index}`;
        h2.position.set(p1SpanDir * pL, 0, 0);

        const panel2 = rbox(pL - 0.06, panelT, pW, mats.hatchCover, { bevel: 0.02, seg: 1 });
        h2.add(nm('hatchCoverPanel', at(panel2, p1SpanDir * (pL / 2), panelT / 2, 0)));
        const rib2 = rbox(pL - 0.45, 0.10, 0.24, mats.hatchCover, { bevel: 0.01, seg: 1 });
        h2.add(nm('hatchCoverRib', at(rib2, p1SpanDir * (pL / 2), panelT + 0.04, -pW * 0.28)));
        const rib2b = rbox(pL - 0.45, 0.10, 0.24, mats.hatchCover, { bevel: 0.01, seg: 1 });
        h2.add(nm('hatchCoverRib', at(rib2b, p1SpanDir * (pL / 2), panelT + 0.04, pW * 0.28)));

        mergeStaticByMaterial(h2, h2.name);
        h1.add(h2);
        root.add(h1);
        return { h1, h2, dir };
      };

      const aftPair = buildFoldPair(-1);
      const fwdPair = buildFoldPair(+1);
      foldingControllers.push({ aftPair, fwdPair });
      if (h.index === 1) {
        pivotsForQc.push({ obj: aftPair.h1, axis: 'z', sign: 1 });
        pivotsForQc.push({ obj: fwdPair.h1, axis: 'z', sign: -1 });
      }
    }
  }

  mergeStaticByMaterial(staticCoamings, 'hatchCoamingGroup', { recursive: true });
  root.add(staticCoamings);
  if (staticTracks.children.length > 0) {
    mergeStaticByMaterial(staticTracks, 'hatchTrackwayGroup');
    root.add(staticTracks);
  }

  // Terapkan buka-tutup palka (u = 0 tertutup rapat, u = 1 terbuka penuh)
  const applyHatchOpen = (u) => {
    const t = THREE.MathUtils.clamp(u, 0, 1);
    if (hatchType === 'side-rolling') {
      // Fase 0..0.12: wheel-lift +0,09 m; Fase 0.12..1.0: geser melintang ke kiri-kanan
      const lift = Math.min(1, t / 0.12) * 0.09;
      const slide = t <= 0.12 ? 0 : (t - 0.12) / 0.88;
      for (const c of sideRollControllers) {
        c.portP.group.position.y = c.baseY + lift;
        c.stbdP.group.position.y = c.baseY + lift;
        c.portP.group.position.z = c.portP.baseZ - slide * c.slideDist;
        c.stbdP.group.position.z = c.stbdP.baseZ + slide * c.slideDist;
      }
    } else {
      // Sudut lipat maks 83° agar kedua panel tetap bersih berjarak tanpa menyentuh/z-fighting!
      const theta = t * ((83 * Math.PI) / 180);
      for (const c of foldingControllers) {
        c.aftPair.h1.rotation.z = +theta;
        c.aftPair.h2.rotation.z = -2 * theta;
        c.fwdPair.h1.rotation.z = -theta;
        c.fwdPair.h2.rotation.z = +2 * theta;
      }
    }
  };

  // Terapkan elevasi tumpukan biji di dalam palka (lvl = 0 kosong/tersembunyi tipis di lantai, 1 penuh)
  const applyCargoLevel = (lvl) => {
    const v = THREE.MathUtils.clamp(lvl, 0, 1);
    for (const gp of grainPiles) {
      const show = v > 0.015;
      gp.group.visible = show;
      gp.fillBody.visible = show;
      const yPile = THREE.MathUtils.lerp(gp.yMin, gp.yMax, v);
      gp.group.position.y = yPile;
      const bodyH = Math.max(0.1, yPile - holdFloorY + 0.06);
      gp.fillBody.scale.y = bodyH;
      gp.fillBody.position.y = holdFloorY + bodyH / 2;
    }
  };

  return { group: root, applyHatchOpen, applyCargoLevel, pivotsForQc };
}
