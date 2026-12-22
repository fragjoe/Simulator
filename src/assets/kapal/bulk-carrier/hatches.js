// Submodul palka muatan (Revisi Detail Tersier R-DETAIL-01, Pemisahan Part R-PART-01, & Volume Curah Terklip R-BULK-01):
// - Hatch coaming 4 sisi + stiffener gusset + bibir rel + baut/klem tepi keliling 4 sisi (InstancedMesh) + hidrolik folding
// - Rel trackway + kaki penyangga vertikal menancap kokoh ke mainDeck (Panamax side-rolling)
// - Tutup palka bergerak terpisah per palka & per panel (side-rolling Port/Stbd & folding 2+2 berengsel ganda):
//   dilengkapi lug klem tepi, klem sambungan tengah, seal karet, engsel silinder, padeye angkat, & rumah roda
// - Volume muatan biji curah mengikuti kontur rongga palka oktagonal (src/komponen/bulk-cargo.js, angle of repose 27°),
//   bisa diatur per palka (0..1) dan dapat dimatikan penuh lewat parameter showCargo
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, ibeam, gussetPlate, canvasTexture, BEVEL_PRESET, at, nm, mergeStaticByMaterial } from '../../../core/helpers.js';
import { createBulkCargoVolume } from '../../../komponen/bulk-cargo.js';

function makeInstanced(geo, mat, matrices, name) {
  const im = new THREE.InstancedMesh(geo, mat, matrices.length);
  for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  im.castShadow = true;
  im.receiveShadow = true;
  return nm(name, im);
}

// Profil rongga dalam palka oktagonal untuk komponen bulk-cargo.js (satu sumber kebenaran dari holdCavitySpec, R-BULK-01 & R-SCALE-01).
function buildHoldCavityProfile(spec, h, holdCavitySpec) {
  const { holdFloorY, holdTopY, slopeBotH, slopeTopH, stoolH, stoolRun } = holdCavitySpec;
  const height = holdTopY - holdFloorY;
  const wingOut = Math.min(2.3, (spec.beam - h.wid) * 0.28);
  const eps = 0.03; // celah anti-z-fighting 3 cm dari pelat baja palka

  return {
    height,
    // Batas sumbu X: memotong tepat di permukaan miring Lower Bulkhead Stool pada y < stoolH!
    xHalf(y) {
      const yc = THREE.MathUtils.clamp(y, 0, height);
      const stoolInset = yc < stoolH ? stoolRun * (1 - yc / stoolH) : 0;
      return Math.max(0.5, h.len / 2 - stoolInset - eps);
    },
    // Batas sumbu Z: melebar di Hopper Tank bawah → lurus di Side Wall → menyempit di Topside Wing Tank atas!
    zHalf(y) {
      const yc = THREE.MathUtils.clamp(y, 0, height);
      if (yc < slopeBotH) {
        return h.wid / 2 + wingOut * (yc / slopeBotH) - eps;
      }
      if (yc > height - slopeTopH) {
        const tTop = (yc - (height - slopeTopH)) / slopeTopH;
        return h.wid / 2 + wingOut * (1 - tTop) - eps;
      }
      return h.wid / 2 + wingOut - eps;
    },
    // Langit-langit miring di bawah Topside Wing Tank agar saat penuh (100%) material meniru bentuk oktagon atas!
    yCeiling(_x, z) {
      const az = Math.abs(z);
      const openHalfW = h.wid / 2 - eps;
      if (az <= openHalfW) return height - 0.14;
      const tWing = THREE.MathUtils.clamp((az - openHalfW) / Math.max(0.05, wingOut), 0, 1);
      return height - slopeTopH * tWing - 0.08;
    },
    // Lantai efektif (memperhitungkan lereng hopper & lower stool bila titik berada di zona tepi bawah)
    yFloor(x, z) {
      const ax = Math.abs(x);
      const az = Math.abs(z);
      let yf = 0;
      const stoolStart = h.len / 2 - stoolRun;
      if (ax > stoolStart) {
        yf = Math.max(yf, stoolH * THREE.MathUtils.clamp((ax - stoolStart) / Math.max(0.05, stoolRun), 0, 1));
      }
      if (az > h.wid / 2) {
        yf = Math.max(yf, slopeBotH * THREE.MathUtils.clamp((az - h.wid / 2) / Math.max(0.05, wingOut), 0, 1));
      }
      return yf;
    },
  };
}

export function buildHatchesAndCargo(spec, holds, holdCavitySpec, mats, { showCargo = true } = {}) {
  const root = new THREE.Group();
  root.name = 'hatchSystem';

  const { depth, coamingH, hatchType } = spec;
  const { holdFloorY } = holdCavitySpec;
  const yDeck = depth;
  const yCoamingTop = yDeck + coamingH;
  const wallT = 0.34;
  const panelT = 0.56;

  const staticCoamings = new THREE.Group();
  staticCoamings.name = 'hatchCoamingGroup';

  const staticTracks = new THREE.Group();
  staticTracks.name = 'hatchTrackwayGroup';

  // Atlas kanvas prosedural nomor palka putih ("1".."7") untuk Panamax (1 material → hanya +1 mesh untuk seluruh palka, 📷 REF-008!)
  let hatchNumMat = null;
  let helipadMat = null;
  if (hatchType === 'side-rolling') {
    const numTex = canvasTexture(512, 64, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f2f4f6';
      ctx.font = 'bold 46px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let n = 1; n <= 8; n++) {
        ctx.fillText(String(n), (n - 0.5) * (w / 8), h * 0.54);
      }
    });
    hatchNumMat = new THREE.MeshStandardMaterial({ map: numTex, transparent: true, alphaTest: 0.2, roughness: 0.5, depthWrite: false });

    // Tekstur prosedural marka bundar area winching helikopter (hijau-putih-kuning + "H", 📷 REF-008 foto 1 & 2) di Palka #4!
    const heliTex = canvasTexture(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      // Lingkaran luar putih
      ctx.fillStyle = '#e8ecef';
      ctx.beginPath(); ctx.arc(cx, cy, 120, 0, Math.PI * 2); ctx.fill();
      // Cincin hijau keselamatan
      ctx.fillStyle = '#2d8b4e';
      ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.fill();
      // Cincin kuning terang
      ctx.strokeStyle = '#ebc628';
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.stroke();
      // Huruf "H" putih tegas di tengah
      ctx.fillStyle = '#f2f5f7';
      ctx.fillRect(cx - 34, cy - 44, 15, 88);
      ctx.fillRect(cx + 19, cy - 44, 15, 88);
      ctx.fillRect(cx - 34, cy - 8, 68, 16);
    });
    helipadMat = new THREE.MeshStandardMaterial({ map: heliTex, transparent: true, alphaTest: 0.15, roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -1 });
  }

  // Kolektor InstancedMesh untuk baut/klem quick-acting keliling 4 sisi coaming (R-DETAIL-01, hemat draw call!)
  const cleatBracketMats = [];
  const cleatBoltMats = [];
  const dummy = new THREE.Object3D();
  const pushPerimeterCleat = (x, y, z, rotY = 0) => {
    dummy.position.set(x, y - 0.14, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cleatBracketMats.push(dummy.matrix.clone());

    dummy.position.set(x, y + 0.04, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cleatBoltMats.push(dummy.matrix.clone());
  };

  const numPositions = [];
  const numNormals = [];
  const numUvs = [];
  const numIndices = [];
  const pushHatchNumQuad = (x, y, z, sx, u0, u1) => {
    const hs = 0.31;
    const base = numPositions.length / 3;
    const nx = sx > 0 ? 1 : -1;
    // Quad menghadap +X (sx > 0) atau -X (sx < 0)
    const zL = sx > 0 ? z + hs : z - hs;
    const zR = sx > 0 ? z - hs : z + hs;
    numPositions.push(
      x, y + hs, zL,
      x, y + hs, zR,
      x, y - hs, zL,
      x, y - hs, zR
    );
    numNormals.push(nx, 0, 0, nx, 0, 0, nx, 0, 0, nx, 0, 0);
    numUvs.push(u0, 1, u1, 1, u0, 0, u1, 0);
    numIndices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  };

  const holdControllers = [];
  const grainPiles = [];
  const pivotsForQc = [];
  const panelNames = [];

  for (const h of holds) {
    // --- 1. Hatch Coaming (4 sisi + bibir rel + stiffener + baut/klem keliling 4 sisi + engsel/hidrolik) ---
    const cg = new THREE.Group();
    cg.name = `hatchCoaming_${h.index}`;
    const outerL = h.len + wallT * 2;
    const outerW = h.wid + wallT * 2;

    // Jumlah baut/klem per sisi mengikuti panjang & lebar palka (~setiap 2,2–2,5 m, 📐 REF-004 MacGregor)
    const nSideCleats = Math.max(6, Math.round(h.len / 2.4));
    const nEndCleats = Math.max(5, Math.round(h.wid / 2.6));

    for (const sx of [-1, 1]) {
      const endX = h.x + sx * (h.len / 2 + wallT / 2);
      const endWall = rbox(wallT, coamingH, outerW, mats.coaming, { bevel: 0.045, seg: 1 });
      cg.add(nm('hatchCoaming', at(endWall, endX, yDeck + coamingH / 2, 0)));
      const endCap = rbox(wallT + 0.18, 0.14, outerW + 0.12, M.darkSteel, { bevel: 0.025, seg: 1 });
      cg.add(nm('coamingTopRail', at(endCap, endX, yCoamingTop - 0.06, 0)));

      // Baut/klem quick-acting tepi depan & belakang (ujung ±X)
      for (let k = 0; k < nEndCleats; k++) {
        const cz = -h.wid * 0.40 + (k / (nEndCleats - 1)) * (h.wid * 0.80);
        pushPerimeterCleat(h.x + sx * (h.len / 2 + wallT + 0.15), yCoamingTop - 0.04, cz, Math.PI / 2);
      }

      if (hatchType === 'folding') {
        // Rumah engsel & silinder hidrolik ujung + engsel silinder di bibir coaming (MacGregor 📐 REF-004)
        for (const sz of [-1, 1]) {
          const zCyl = sz * (h.wid / 2 + wallT + 0.22);
          const hydBase = rbox(0.55, coamingH * 0.72, 0.34, M.darkSteel, { bevel: 0.03, seg: 1 });
          cg.add(nm('foldingHydraulicBox', at(hydBase, h.x + sx * (h.len / 2 + 0.12), yDeck + coamingH * 0.36, zCyl)));
          const hydCyl = cyl(0.11, 0.11, 0.95, M.steel, 8);
          hydCyl.position.set(h.x + sx * (h.len / 2 + 0.20), yDeck + coamingH * 0.72, zCyl);
          hydCyl.rotation.z = sx * -0.35;
          cg.add(nm('foldingHydraulicCylinder', hydCyl));
        }
        for (const hzFrac of [-0.36, 0, 0.36]) {
          const hinge = cyl(0.09, 0.09, 0.50, M.darkSteel, 6);
          hinge.rotation.x = Math.PI / 2;
          cg.add(nm('hatchHinge', at(hinge, h.x + sx * (h.len / 2), yCoamingTop + 0.03, hzFrac * h.wid)));
        }
      } else {
        // Motor/kotak penggerak rantai side-rolling di sudut ujung coaming
        const drv = rbox(0.46, 0.42, 0.56, M.darkSteel, BEVEL_PRESET.steel);
        cg.add(nm('hatchDriveBox', at(drv, h.x + sx * (h.len / 2 + wallT + 0.22), yCoamingTop - 0.32, 0)));

        // Nomor palka putih (1..7) dikumpulkan ke 1 mesh tunggal (📷 REF-008 foto 2, hanya +1 draw call!)
        if (hatchNumMat && h.index <= 8) {
          const u0 = (h.index - 1) / 8;
          const u1 = h.index / 8;
          for (const nz of [-h.wid * 0.28, h.wid * 0.28]) {
            pushHatchNumQuad(h.x + sx * (h.len / 2 + wallT + 0.025), yDeck + coamingH * 0.52, nz, sx, u0, u1);
          }
        }
      }
    }

    for (const sz of [-1, 1]) {
      const sideWall = rbox(h.len, coamingH, wallT, mats.coaming, { bevel: 0.045, seg: 1 });
      cg.add(nm('hatchCoaming', at(sideWall, h.x, yDeck + coamingH / 2, sz * (h.wid / 2 + wallT / 2))));
      const topBar = rbox(outerL + 0.16, 0.14, wallT + 0.24, M.darkSteel, { bevel: 0.025, seg: 1 });
      cg.add(nm('coamingTopRail', at(topBar, h.x, yCoamingTop - 0.06, sz * (h.wid / 2 + wallT / 2))));

      // Stiffener gusset luar + baut/klem quick-acting tepi kiri & kanan (±Z)
      const nStiff = 6;
      for (let k = 0; k < nStiff; k++) {
        const sx = h.x - h.len * 0.43 + (k / (nStiff - 1)) * (h.len * 0.86);
        const st = gussetPlate(0.52, coamingH - 0.14, 0.14, mats.coaming, { bevel: 0, tip: 0.08 });
        st.rotation.y = sz > 0 ? -Math.PI / 2 : Math.PI / 2;
        cg.add(nm('coamingStiffener', at(st, sx, yDeck, sz * (h.wid / 2 + wallT))));
      }
      for (let k = 0; k < nSideCleats; k++) {
        const sx = h.x - h.len * 0.44 + (k / (nSideCleats - 1)) * (h.len * 0.88);
        pushPerimeterCleat(sx, yCoamingTop - 0.04, sz * (h.wid / 2 + wallT + 0.17), 0);
      }
    }
    staticCoamings.add(cg);

    // --- 2. Volume muatan biji curah mengikuti rongga palka oktagonal (R-BULK-01, angle of repose 27° 📐) ---
    const cavity = buildHoldCavityProfile(spec, h, holdCavitySpec);
    const bulkVol = createBulkCargoVolume({
      cavity,
      material: mats.grain,
      name: 'grainCargoPile',
      angleOfReposeDeg: 27,
      nx: 10,
      nz: 10,
      uvScale: 3.0,
    });
    const pileGroup = new THREE.Group();
    pileGroup.name = `grainPile_${h.index}`;
    pileGroup.position.set(h.x, holdFloorY, 0);
    pileGroup.add(bulkVol.mesh);
    pileGroup.visible = showCargo;
    root.add(pileGroup);
    grainPiles.push({ index: h.index, group: pileGroup, volume: bulkVol, level: 0.85, cavity });

    // --- 3. Mekanisme Tutup Palka (Terpisah per palka & per panel, R-PART-01 & R-DETAIL-01) ---
    if (hatchType === 'side-rolling') {
      const panelW = h.wid / 2 + wallT * 0.6;
      const panelL = h.len + wallT * 1.4;
      const slideDist = h.wid / 2 + 0.42;
      const trackOuterZ = h.wid / 2 + slideDist + 0.35;

      // Rel trackway melintang serasi coaming + 1 kolom penyangga utama di ujung luar & braket segitiga gusset (📷 REF-008 foto 1 & 2)!
      // Koridor bawah rel kini 100% lega tanpa tiang tengah untuk jalur pejalan kaki hijau-kuning & rak pipa!
      for (const sx of [-1, 1]) {
        const rx = h.x + sx * (h.len / 2 + wallT * 0.55);
        for (const sz of [-1, 1]) {
          const zInner = sz * (h.wid / 2 + wallT * 0.8);
          const zOuter = sz * trackOuterZ;
          const tLen = Math.abs(zOuter - zInner);
          const zMid = (zInner + zOuter) / 2;

          const rail = ibeam(0.32, 0.24, tLen, mats.coaming, { axis: 'z', flangeT: 0.04, webT: 0.06, bevel: 0.012 });
          staticTracks.add(nm('hatchTrackway', at(rail, rx, yCoamingTop - 0.12, zMid)));

          const legH = coamingH - 0.22;
          const zLeg = THREE.MathUtils.lerp(zInner, zOuter, 0.92);
          const leg = ibeam(0.30, 0.30, legH + 0.06, mats.coaming, { axis: 'y', flangeT: 0.04, webT: 0.06, bevel: 0.012 });
          staticTracks.add(nm('trackwayLeg', at(leg, rx, yDeck + legH / 2 - 0.02, zLeg)));

          // Braket segitiga gusset di sisi dalam kolom ujung luar & pangkal coaming (📷 REF-008)
          const gusOut = gussetPlate(0.68, 0.56, 0.12, mats.coaming, { bevel: 0, tip: 0.06 });
          gusOut.scale.y = -1;
          gusOut.rotation.y = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
          staticTracks.add(nm('trackwayGusset', at(gusOut, rx, yCoamingTop - 0.24, zLeg - sz * 0.14)));

          const gusIn = gussetPlate(0.62, 0.54, 0.12, mats.coaming, { bevel: 0, tip: 0.06 });
          gusIn.scale.y = -1;
          gusIn.rotation.y = sz > 0 ? -Math.PI / 2 : Math.PI / 2;
          staticTracks.add(nm('trackwayGusset', at(gusIn, rx, yCoamingTop - 0.24, zInner + sz * 0.06)));
        }
      }

      const makeSidePanel = (side) => {
        const pg = new THREE.Group();
        pg.name = side < 0 ? `hatchCoverPort_${h.index}` : `hatchCoverStbd_${h.index}`;
        panelNames.push(pg.name);
        const baseZ = side * (panelW / 2 + 0.03);
        pg.position.set(h.x, yCoamingTop + 0.02, baseZ);

        const slabW = panelW - 0.06;
        const slab = rbox(panelL, panelT, slabW, mats.hatchCover, { bevel: 0.065, seg: 1 });
        pg.add(nm('hatchCoverPanel', at(slab, 0, panelT / 2, 0)));

        // Rusuk pengaku melintang atas panel
        for (const ox of [-0.36, -0.12, 0.12, 0.36]) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, slabW - 0.34), mats.hatchCover);
          pg.add(nm('hatchCoverRib', at(rib, ox * panelL, panelT + 0.05, 0)));
        }

        // Lug klem tepi luar (outer edge cleat lugs, R-DETAIL-01) di sisi luar panel & kedua ujung ±X
        const zOuterEdge = side * (slabW / 2 + 0.05);
        for (let k = 0; k < nSideCleats; k++) {
          const cx = -h.len * 0.44 + (k / (nSideCleats - 1)) * (h.len * 0.88);
          pg.add(nm('hatchEdgeCleat', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.16), mats.hatchCover), cx, 0.12, zOuterEdge)));
        }
        for (const sx of [-1, 1]) {
          for (const czFrac of [-0.28, 0.28]) {
            pg.add(nm('hatchEdgeCleat', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 0.18), mats.hatchCover), sx * (panelL / 2 + 0.05), 0.12, czFrac * slabW)));
          }
        }

        // Strip karet seal gelap & 5 klem sambungan tengah (cross-joint wedges) di tepi pertemuan Port ↔ Stbd!
        const zInnerEdge = -side * (slabW / 2 + 0.01);
        pg.add(nm('hatchRubberSeal', at(new THREE.Mesh(new THREE.BoxGeometry(panelL - 0.08, panelT * 0.62, 0.04), M.darkSteel), 0, panelT * 0.46, zInnerEdge)));
        for (let k = 0; k < 5; k++) {
          const cx = -panelL * 0.40 + (k / 4) * (panelL * 0.80);
          pg.add(nm('hatchCrossJointClamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.22), M.darkSteel), cx, panelT + 0.04, -side * (slabW / 2 - 0.10))));
        }

        // 4 padeye angkat di sudut atas panel
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            pg.add(nm('hatchLiftingPadeye', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), M.darkSteel), sx * (panelL * 0.44), panelT + 0.07, sz * (slabW * 0.42))));
          }
        }

        // Marka kuning atas tutup palka Panamax (📷 REF-008 foto 2: garis putus kuning sambungan tengah + 4 lingkaran marka kuning sudut!)
        if (mats.safetyYellow) {
          const zDash = -side * (slabW / 2 - 0.14);
          for (let d = 0; d < 7; d++) {
            const dx = -panelL * 0.42 + (d / 6) * (panelL * 0.84);
            pg.add(nm('hatchCoverPanel', at(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.016, 0.14), mats.safetyYellow), dx, panelT + 0.009, zDash)));
          }
          for (const sx of [-1, 1]) {
            pg.add(nm('hatchCoverPanel', at(cyl(0.42, 0.42, 0.016, mats.safetyYellow, 10), sx * (panelL * 0.41), panelT + 0.009, side * (slabW * 0.34))));
          }
        }

        // Marka bundar area winching helikopter ("H" hijau-putih-kuning, 📷 REF-008) di atas Palka #4 (terbelah rata Port & Stbd agar ikut bergerak!)
        if (helipadMat && h.index === 4) {
          const rHeli = Math.min(3.5, slabW * 0.72);
          const halfGeo = new THREE.PlaneGeometry(rHeli * 2, rHeli);
          const uv = halfGeo.attributes.uv;
          if (side < 0) {
            // Belahan Port (-Z): sisi dalam di +Z (tengah palka, v = 0.5), sisi luar di -Z (v = 0)
            uv.setXY(0, 0, 0); uv.setXY(1, 1, 0);
            uv.setXY(2, 0, 0.5); uv.setXY(3, 1, 0.5);
          } else {
            // Belahan Stbd (+Z): sisi dalam di -Z (tengah palka, v = 0.5), sisi luar di +Z (v = 1)
            uv.setXY(0, 0, 0.5); uv.setXY(1, 1, 0.5);
            uv.setXY(2, 0, 1); uv.setXY(3, 1, 1);
          }
          halfGeo.rotateX(-Math.PI / 2);
          const heliMesh = new THREE.Mesh(halfGeo, helipadMat);
          heliMesh.position.set(0, panelT + 0.018, -side * (slabW / 2 - rHeli / 2));
          pg.add(nm('helipadMarking', heliMesh));
        }

        // Rumah roda jack-up & roda geser baja silinder di bawah tepi depan & belakang panel
        for (const sx of [-1, 1]) {
          for (const sz of [-0.36, 0.36]) {
            const wx = sx * (h.len / 2 + wallT * 0.55);
            const wz = sz * panelW;
            pg.add(nm('hatchWheelHousing', at(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.36), M.darkSteel), wx, 0.14, wz)));
            const wh = cyl(0.14, 0.14, 0.20, M.darkSteel, 10);
            wh.rotation.z = Math.PI / 2;
            pg.add(nm('hatchCoverWheel', at(wh, wx, 0.08, wz)));
          }
        }

        mergeStaticByMaterial(pg, pg.name);
        root.add(pg);
        return { group: pg, baseZ, side };
      };

      const portP = makeSidePanel(-1);
      const stbdP = makeSidePanel(+1);
      holdControllers.push({
        index: h.index,
        type: 'side-rolling',
        portP,
        stbdP,
        baseY: yCoamingTop + 0.02,
        slideDist,
        apply(u) {
          const t = THREE.MathUtils.clamp(u, 0, 1);
          const lift = Math.min(1, t / 0.12) * 0.09;
          const slide = t <= 0.12 ? 0 : (t - 0.12) / 0.88;
          this.portP.group.position.y = this.baseY + lift;
          this.stbdP.group.position.y = this.baseY + lift;
          this.portP.group.position.z = this.portP.baseZ - slide * this.slideDist;
          this.stbdP.group.position.z = this.stbdP.baseZ + slide * this.slideDist;
        },
      });
    } else {
      // Folding 2+2 panel (Supramax & Handysize): 4 panel berengsel terpisah per palka!
      const pL = h.len / 4;
      const pW = h.wid + wallT * 1.2;
      const yHinge = yCoamingTop + 0.03;

      const buildFoldPair = (dir) => {
        const xEnd = h.x + dir * (h.len / 2);
        const h1 = new THREE.Group();
        h1.name = dir < 0 ? `foldHingeAft_${h.index}` : `foldHingeFwd_${h.index}`;
        panelNames.push(h1.name);
        h1.position.set(xEnd, yHinge, 0);

        const p1SpanDir = -dir;
        const panel1 = rbox(pL - 0.07, panelT, pW, mats.hatchCover, { bevel: 0.06, seg: 1 });
        h1.add(nm('hatchCoverPanel', at(panel1, p1SpanDir * (pL / 2), panelT / 2, 0)));
        for (const rz of [-0.30, 0, 0.30]) {
          const rib1 = rbox(pL - 0.42, 0.10, 0.22, mats.hatchCover, BEVEL_PRESET.steel);
          h1.add(nm('hatchCoverRib', at(rib1, p1SpanDir * (pL / 2), panelT + 0.04, rz * pW)));
        }
        // Lug klem tepi luar panel 1 (kiri-kanan & ujung)
        for (const sz of [-1, 1]) {
          for (const fx of [0.25, 0.72]) {
            h1.add(nm('hatchEdgeCleat', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.16), mats.hatchCover), p1SpanDir * (pL * fx), 0.12, sz * (pW / 2 + 0.05))));
          }
        }

        // Kupingan engsel panel 1 tepat di sumbu pivot lipat (x = p1SpanDir * pL, y = 0) agar berselang-seling kokoh dengan panel 2! (📐 REF-004)
        for (const hzFrac of [-0.36, 0, 0.36]) {
          const hz = hzFrac * pW;
          for (const dz of [-0.16, 0.16]) {
            h1.add(nm('hatchHinge', at(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), mats.hatchCover), p1SpanDir * (pL - 0.07), 0, hz + dz)));
          }
        }

        const h2 = new THREE.Group();
        h2.name = dir < 0 ? `foldInnerAft_${h.index}` : `foldInnerFwd_${h.index}`;
        panelNames.push(h2.name);
        h2.position.set(p1SpanDir * pL, 0, 0);

        const panel2 = rbox(pL - 0.08, panelT, pW, mats.hatchCover, { bevel: 0.06, seg: 1 });
        h2.add(nm('hatchCoverPanel', at(panel2, p1SpanDir * (pL / 2), panelT / 2, 0)));
        for (const rz of [-0.30, 0, 0.30]) {
          const rib2 = rbox(pL - 0.42, 0.10, 0.22, mats.hatchCover, BEVEL_PRESET.steel);
          h2.add(nm('hatchCoverRib', at(rib2, p1SpanDir * (pL / 2), panelT + 0.04, rz * pW)));
        }
        for (const sz of [-1, 1]) {
          for (const fx of [0.28, 0.75]) {
            h2.add(nm('hatchEdgeCleat', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.16), mats.hatchCover), p1SpanDir * (pL * fx), 0.12, sz * (pW / 2 + 0.05))));
          }
        }

        // Engsel lipat konsentris (kupingan tengah panel 2 + poros pin tepat di sumbu pivot (0, 0)) + seal karet + klem tengah + padeye + roda penuntun!
        for (const hzFrac of [-0.36, 0, 0.36]) {
          const hz = hzFrac * pW;
          h2.add(nm('hatchHinge', at(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.18), M.darkSteel), p1SpanDir * 0.07, 0, hz)));
          const pin = cyl(0.055, 0.055, 0.48, M.darkSteel, 6);
          pin.rotation.x = Math.PI / 2;
          h2.add(nm('hatchHinge', at(pin, 0, 0, hz)));
        }
        h2.add(nm('hatchRubberSeal', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, panelT * 0.60, pW - 0.08), M.darkSteel), p1SpanDir * 0.035, panelT * 0.46, 0)));
        h2.add(nm('hatchRubberSeal', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, panelT * 0.60, pW - 0.08), M.darkSteel), p1SpanDir * (pL - 0.03), panelT * 0.46, 0)));
        for (const czFrac of [-0.34, -0.11, 0.11, 0.34]) {
          h2.add(nm('hatchCrossJointClamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.24), M.darkSteel), p1SpanDir * (pL - 0.12), panelT + 0.04, czFrac * pW)));
        }
        for (const sz of [-1, 1]) {
          const wx = p1SpanDir * (pL - 0.22);
          const wz = sz * (pW / 2 - 0.18);
          h2.add(nm('hatchWheelHousing', at(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.26), M.darkSteel), wx, 0.14, wz)));
          const wh = cyl(0.14, 0.14, 0.20, M.darkSteel, 10);
          wh.rotation.x = Math.PI / 2;
          h2.add(nm('hatchCoverWheel', at(wh, wx, 0.08, wz)));
          h2.add(nm('hatchLiftingPadeye', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.08), M.darkSteel), p1SpanDir * (pL * 0.5), panelT + 0.07, sz * (pW * 0.44))));
        }

        mergeStaticByMaterial(h1, h1.name);
        mergeStaticByMaterial(h2, h2.name);
        h1.add(h2);
        root.add(h1);
        return { h1, h2, dir };
      };

      const aftPair = buildFoldPair(-1);
      const fwdPair = buildFoldPair(+1);
      holdControllers.push({
        index: h.index,
        type: 'folding',
        aftPair,
        fwdPair,
        apply(u) {
          const t = THREE.MathUtils.clamp(u, 0, 1);
          const theta = t * ((83 * Math.PI) / 180);
          this.aftPair.h1.rotation.z = +theta;
          this.aftPair.h2.rotation.z = -2 * theta;
          this.fwdPair.h1.rotation.z = -theta;
          this.fwdPair.h2.rotation.z = +2 * theta;
        },
      });
      if (h.index === 1) {
        pivotsForQc.push({ obj: aftPair.h1, axis: 'z', sign: 1 });
        pivotsForQc.push({ obj: fwdPair.h1, axis: 'z', sign: -1 });
      }
    }
  }

  mergeStaticByMaterial(staticCoamings, 'hatchCoamingGroup', { recursive: true });
  if (hatchNumMat && numPositions.length > 0) {
    const nGeo = new THREE.BufferGeometry();
    nGeo.setAttribute('position', new THREE.Float32BufferAttribute(numPositions, 3));
    nGeo.setAttribute('normal', new THREE.Float32BufferAttribute(numNormals, 3));
    nGeo.setAttribute('uv', new THREE.Float32BufferAttribute(numUvs, 2));
    nGeo.setIndex(numIndices);
    staticCoamings.add(nm('hatchNumber', new THREE.Mesh(nGeo, hatchNumMat)));
  }
  root.add(staticCoamings);
  if (staticTracks.children.length > 0) {
    mergeStaticByMaterial(staticTracks, 'hatchTrackwayGroup');
    root.add(staticTracks);
  }

  // InstancedMesh baut & klem pengaman keliling 4 sisi seluruh palka (2 draw call untuk ratusan baut/klem!)
  if (cleatBracketMats.length > 0) {
    root.add(makeInstanced(new THREE.BoxGeometry(0.14, 0.18, 0.16), M.darkSteel, cleatBracketMats, 'coamingCleatBracket'));
    root.add(makeInstanced(new THREE.CylinderGeometry(0.042, 0.048, 0.34, 5, 1, true), M.steel, cleatBoltMats, 'coamingCleat'));
  }

  const applyHoldOpen = (holdIndex, u) => {
    const ctrl = holdControllers.find((c) => c.index === holdIndex);
    if (ctrl) ctrl.apply(u);
  };

  const applyHatchOpen = (u) => {
    for (const c of holdControllers) c.apply(u);
  };

  let cargoEnabled = Boolean(showCargo);

  const applyHoldCargoLevel = (holdIndex, lvl) => {
    const gp = grainPiles.find((g) => g.index === holdIndex);
    if (!gp) return;
    const v = THREE.MathUtils.clamp(lvl, 0, 1);
    gp.level = v;
    gp.group.visible = cargoEnabled && v > 0.012;
    gp.volume.setLevel(v);
  };

  const applyCargoLevel = (lvl) => {
    const v = THREE.MathUtils.clamp(lvl, 0, 1);
    for (const gp of grainPiles) {
      gp.level = v;
      gp.group.visible = cargoEnabled && v > 0.012;
      gp.volume.setLevel(v);
    }
  };

  const setCargoVisible = (show) => {
    cargoEnabled = Boolean(show);
    for (const gp of grainPiles) {
      gp.group.visible = cargoEnabled && gp.level > 0.012;
    }
  };

  const getAverageCargoLevel = () => {
    if (!cargoEnabled || grainPiles.length === 0) return 0;
    let sum = 0;
    for (const gp of grainPiles) sum += gp.level;
    return sum / grainPiles.length;
  };

  root.userData.qcMeta = {
    hatchType,
    holdCount: holds.length,
    cleatCount: cleatBoltMats.length,
    panelNames,
    cargoEnabled,
  };

  return {
    group: root,
    applyHatchOpen,
    applyHoldOpen,
    applyCargoLevel,
    applyHoldCargoLevel,
    setCargoVisible,
    getAverageCargoLevel,
    cargoVolume: (holdIndex) => grainPiles.find((g) => g.index === holdIndex)?.volume,
    pivotsForQc,
  };
}
