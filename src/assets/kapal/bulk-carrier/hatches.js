// Submodul palka muatan (Revisi Besar):
// - Hatch coaming + stiffener + bibir rel + kunci pengaman (cleat) & hidrolik ujung folding
// - Rel trackway + kaki penyangga vertikal menancap kokoh ke mainDeck (Panamax side-rolling)
// - Tutup palka bergerak (side-rolling & folding 2+2 berengsel ganda)
// - Tumpukan biji curah (angle of repose 27°) dengan isi dinamis di atas holdFloorY
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, ibeam, gussetPlate, applyBoxUV, BEVEL_PRESET, at, nm, mergeStaticByMaterial } from '../../../core/helpers.js';

// Gundukan biji piramida tumpul sudut lereng ~27° (angle of repose gandum/jagung 📐 curah-kering.md).
function buildGrainPileGeometry(len, wid, ridgeH) {
  const hx = len * 0.48;
  const hz = wid * 0.48;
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
  pushQuad(b0, b1, t1, t0);
  pushQuad(b1, b2, t2, t1);
  pushQuad(b2, b3, t3, t2);
  pushQuad(b3, b0, t0, t3);
  pushQuad(t0, t1, t2, t3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  applyBoxUV(geo, 3.0);
  return geo;
}

export function buildHatchesAndCargo(spec, holds, holdFloorY, mats) {
  const root = new THREE.Group();
  root.name = 'hatchSystem';

  const { depth, coamingH, hatchType } = spec;
  const yDeck = depth;
  const yCoamingTop = yDeck + coamingH;
  const wallT = 0.34;
  const panelT = 0.56;

  const staticCoamings = new THREE.Group();
  staticCoamings.name = 'hatchCoamingGroup';

  const staticTracks = new THREE.Group();
  staticTracks.name = 'hatchTrackwayGroup';

  const sideRollControllers = [];
  const foldingControllers = [];
  const grainPiles = [];
  const pivotsForQc = [];

  for (const h of holds) {
    // --- 1. Hatch Coaming (4 sisi + bibir rel + stiffener + braket hidrolik folding) ---
    const cg = new THREE.Group();
    cg.name = `hatchCoaming_${h.index}`;
    const outerL = h.len + wallT * 2;
    const outerW = h.wid + wallT * 2;

    for (const sx of [-1, 1]) {
      const endWall = rbox(wallT, coamingH, outerW, mats.coaming, { bevel: 0.045, seg: 1 });
      cg.add(nm('hatchCoaming', at(endWall, h.x + sx * (h.len / 2 + wallT / 2), yDeck + coamingH / 2, 0)));
      // Bibir penguat ujung depan/belakang
      const endCap = rbox(wallT + 0.18, 0.14, outerW + 0.12, M.darkSteel, { bevel: 0.025, seg: 1 });
      cg.add(nm('coamingTopRail', at(endCap, h.x + sx * (h.len / 2 + wallT / 2), yCoamingTop - 0.06, 0)));

      // Untuk tipe folding: tambahkan pasangan rumah engsel & silinder hidrolik ujung (MacGregor 📐 REF-004)
      if (hatchType === 'folding') {
        for (const sz of [-1, 1]) {
          const zCyl = sz * (h.wid / 2 + wallT + 0.22);
          const hydBase = rbox(0.55, coamingH * 0.72, 0.34, M.darkSteel, { bevel: 0.03, seg: 1 });
          cg.add(nm('foldingHydraulicBox', at(hydBase, h.x + sx * (h.len / 2 + 0.12), yDeck + coamingH * 0.36, zCyl)));
          const hydCyl = cyl(0.11, 0.11, 0.95, M.steel, 8);
          hydCyl.position.set(h.x + sx * (h.len / 2 + 0.20), yDeck + coamingH * 0.72, zCyl);
          hydCyl.rotation.z = sx * -0.35;
          cg.add(nm('foldingHydraulicCylinder', hydCyl));
        }
      }
    }
    for (const sz of [-1, 1]) {
      const sideWall = rbox(h.len, coamingH, wallT, mats.coaming, { bevel: 0.045, seg: 1 });
      cg.add(nm('hatchCoaming', at(sideWall, h.x, yDeck + coamingH / 2, sz * (h.wid / 2 + wallT / 2))));
      const topBar = rbox(outerL + 0.16, 0.14, wallT + 0.24, M.darkSteel, { bevel: 0.025, seg: 1 });
      cg.add(nm('coamingTopRail', at(topBar, h.x, yCoamingTop - 0.06, sz * (h.wid / 2 + wallT / 2))));

      // Stiffener luar berbentuk pelat siku miring (gusset bracket, 📐 REF-004) menancap ke dek utama
      const nStiff = 6;
      for (let k = 0; k < nStiff; k++) {
        const sx = h.x - h.len * 0.43 + (k / (nStiff - 1)) * (h.len * 0.86);
        const st = gussetPlate(0.52, coamingH - 0.14, 0.14, mats.coaming, { bevel: 0.012, tip: 0.08 });
        st.rotation.y = sz > 0 ? -Math.PI / 2 : Math.PI / 2;
        cg.add(nm('coamingStiffener', at(st, sx, yDeck, sz * (h.wid / 2 + wallT))));
        // Quick-acting cleat pengunci tutup palka di samping rel atas
        const cleat = rbox(0.14, 0.26, 0.18, M.steel, BEVEL_PRESET.plate);
        cg.add(nm('coamingCleat', at(cleat, sx, yCoamingTop - 0.16, sz * (h.wid / 2 + wallT + 0.16))));
      }
    }
    staticCoamings.add(cg);

    // --- 2. Tumpukan biji curah di dalam palka ---
    const ridgeH = Math.min(2.4, h.wid * 0.14);
    const pileGeo = buildGrainPileGeometry(h.len - 0.12, h.wid - 0.12, ridgeH);
    const pileGroup = new THREE.Group();
    pileGroup.name = `grainPile_${h.index}`;
    const pileTop = new THREE.Mesh(pileGeo, mats.grain);
    pileTop.castShadow = true;
    pileTop.receiveShadow = true;
    pileGroup.add(nm('grainCargoPile', pileTop));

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
      const panelW = h.wid / 2 + wallT * 0.6;
      const panelL = h.len + wallT * 1.4;
      const slideDist = h.wid / 2 + 0.42;
      const trackOuterZ = h.wid / 2 + slideDist + 0.35;

      // Rel trackway melintang + 2 kaki vertikal menancap kokoh ke mainDeck (celah = 0!)
      for (const sx of [-1, 1]) {
        const rx = h.x + sx * (h.len / 2 + wallT * 0.55);
        for (const sz of [-1, 1]) {
          const zInner = sz * (h.wid / 2 + wallT * 0.8);
          const zOuter = sz * trackOuterZ;
          const tLen = Math.abs(zOuter - zInner);
          const zMid = (zInner + zOuter) / 2;

          const rail = ibeam(0.32, 0.24, tLen, M.darkSteel, { axis: 'z', flangeT: 0.04, webT: 0.06, bevel: 0.012 });
          staticTracks.add(nm('hatchTrackway', at(rail, rx, yCoamingTop - 0.12, zMid)));

          const legH = coamingH - 0.22;
          for (const f of [0.42, 0.94]) {
            const zLeg = THREE.MathUtils.lerp(zInner, zOuter, f);
            const leg = ibeam(0.28, 0.28, legH + 0.06, M.darkSteel, { axis: 'y', flangeT: 0.04, webT: 0.06, bevel: 0.012 });
            staticTracks.add(nm('trackwayLeg', at(leg, rx, yDeck + legH / 2 - 0.02, zLeg)));
          }
        }
      }

      const makeSidePanel = (side) => {
        const pg = new THREE.Group();
        pg.name = side < 0 ? `hatchCoverPort_${h.index}` : `hatchCoverStbd_${h.index}`;
        const baseZ = side * (panelW / 2 + 0.02);
        pg.position.set(h.x, yCoamingTop + 0.02, baseZ);

        const slab = rbox(panelL, panelT, panelW - 0.04, mats.hatchCover, { bevel: 0.07, seg: 2 });
        pg.add(nm('hatchCoverPanel', at(slab, 0, panelT / 2, 0)));
        // Garis sambungan baja tengah & rusuk pengaku atas
        for (const ox of [-0.36, -0.12, 0.12, 0.36]) {
          const rib = rbox(0.22, 0.12, panelW - 0.32, mats.hatchCover, BEVEL_PRESET.steel);
          pg.add(nm('hatchCoverRib', at(rib, ox * panelL, panelT + 0.05, 0)));
        }
        // Roda geser baja silinder di bawah tepi depan & belakang panel
        for (const sx of [-1, 1]) {
          for (const sz of [-0.36, 0.36]) {
            const wh = cyl(0.14, 0.14, 0.20, M.castIron, 10);
            wh.rotation.z = Math.PI / 2;
            pg.add(nm('hatchCoverWheel', at(wh, sx * (h.len / 2 + wallT * 0.55), 0.10, sz * panelW)));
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
      // Folding 2+2 panel (Supramax & Handysize)
      const pL = h.len / 4;
      const pW = h.wid + wallT * 1.2;
      const yHinge = yCoamingTop + 0.03;

      const buildFoldPair = (dir) => {
        const xEnd = h.x + dir * (h.len / 2);
        const h1 = new THREE.Group();
        h1.name = dir < 0 ? `foldHingeAft_${h.index}` : `foldHingeFwd_${h.index}`;
        h1.position.set(xEnd, yHinge, 0);

        const p1SpanDir = -dir;
        const panel1 = rbox(pL - 0.05, panelT, pW, mats.hatchCover, { bevel: 0.065, seg: 1 });
        h1.add(nm('hatchCoverPanel', at(panel1, p1SpanDir * (pL / 2), panelT / 2, 0)));
        for (const rz of [-0.30, 0, 0.30]) {
          const rib1 = rbox(pL - 0.42, 0.10, 0.22, mats.hatchCover, BEVEL_PRESET.steel);
          h1.add(nm('hatchCoverRib', at(rib1, p1SpanDir * (pL / 2), panelT + 0.04, rz * pW)));
        }

        const h2 = new THREE.Group();
        h2.name = dir < 0 ? `foldInnerAft_${h.index}` : `foldInnerFwd_${h.index}`;
        h2.position.set(p1SpanDir * pL, 0, 0);

        const panel2 = rbox(pL - 0.06, panelT, pW, mats.hatchCover, { bevel: 0.065, seg: 1 });
        h2.add(nm('hatchCoverPanel', at(panel2, p1SpanDir * (pL / 2), panelT / 2, 0)));
        for (const rz of [-0.30, 0, 0.30]) {
          const rib2 = rbox(pL - 0.42, 0.10, 0.22, mats.hatchCover, BEVEL_PRESET.steel);
          h2.add(nm('hatchCoverRib', at(rib2, p1SpanDir * (pL / 2), panelT + 0.04, rz * pW)));
        }
        // Roda penuntun baja silinder di ujung panel dalam yang meluncur di atas rel coaming
        for (const sz of [-1, 1]) {
          const wh = cyl(0.14, 0.14, 0.20, M.castIron, 10);
          wh.rotation.x = Math.PI / 2;
          h2.add(nm('hatchCoverWheel', at(wh, p1SpanDir * (pL - 0.22), 0.10, sz * (pW / 2 - 0.18))));
        }

        mergeStaticByMaterial(h1, h1.name);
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

  const applyHatchOpen = (u) => {
    const t = THREE.MathUtils.clamp(u, 0, 1);
    if (hatchType === 'side-rolling') {
      const lift = Math.min(1, t / 0.12) * 0.09;
      const slide = t <= 0.12 ? 0 : (t - 0.12) / 0.88;
      for (const c of sideRollControllers) {
        c.portP.group.position.y = c.baseY + lift;
        c.stbdP.group.position.y = c.baseY + lift;
        c.portP.group.position.z = c.portP.baseZ - slide * c.slideDist;
        c.stbdP.group.position.z = c.stbdP.baseZ + slide * c.slideDist;
      }
    } else {
      const theta = t * ((83 * Math.PI) / 180);
      for (const c of foldingControllers) {
        c.aftPair.h1.rotation.z = +theta;
        c.aftPair.h2.rotation.z = -2 * theta;
        c.fwdPair.h1.rotation.z = -theta;
        c.fwdPair.h2.rotation.z = +2 * theta;
      }
    }
  };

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
