// Dek timbang, pondasi, sel beban, pagar pemandu & kotak sambungan (W Jembatan Timbang).
// Semua ukuran berasal dari satu sumber kebenaran `spec` di index.js (R-SCALE-01).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, ibeam, pipeBetween, at, nm, BEVEL_PRESET } from '../../../core/helpers.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Posisi garis tumpuan sel beban: di kedua ujung dek + di tiap sambungan modul.
// 📐 Rice Lake: 4 sel di modul pertama + 2 per modul tambahan → (moduleCount + 1) baris × 2 sisi.
export function loadCellLines(spec) {
  const xs = [];
  for (let i = 0; i <= spec.moduleCount; i++) {
    let x = -spec.deckLen / 2 + i * spec.moduleLen;
    if (i === 0) x += spec.cellEndInset;
    if (i === spec.moduleCount) x -= spec.cellEndInset;
    xs.push(x);
  }
  return xs;
}

export function buildDeck(root, spec, mats) {
  const g = new THREE.Group();
  g.name = 'weighDeck';
  root.add(g);

  const L = spec.deckLen;
  const W = spec.deckWidth;
  const top = spec.deckTop;
  const fTop = spec.foundationTop;

  // ---------- 1. Pondasi beton (pelat + balok tumpuan melintang) ----------
  // ❓ asumsi: pelat pondasi menonjol 5 cm di atas jalan & 0,40 m di tiap sisi dek agar celah bawah terlihat menapak
  // (bagian pondasi di bawah tanah tidak dimodelkan agar alas aset tetap y = 0)
  const slabW = W + 0.8;
  g.add(nm('foundationSlab', at(rbox(L + 0.04, fTop, slabW, M.concrete, { bevel: 0.015, seg: 1 }), 0, fTop / 2, 0)));
  const cellXs = loadCellLines(spec);
  for (const x of cellXs) {
    // pelat grout tipis di bawah tiap baris sel beban
    g.add(nm('foundationGroutPad', at(rbox(0.6, 0.015, W + 0.1, M.concreteDk, { bevel: 0.005, seg: 1 }), x, fTop + 0.0075, 0)));
  }

  // ---------- 2. Sel beban (double-ended beam) + dudukan ----------
  // 📐 sel beban baja paduan double-ended beam (RL75058-LP), dudukan swa-pusat tanpa batang pengunci
  const padTop = fTop + 0.015;
  const beamBot = top - spec.deckDepth; // dasar balok dek
  const h = beamBot - padTop; // tinggi ruang sel beban (📐 ruang bebas ±0,11 m)
  if (h < 0.1) console.warn(`[weighbridge] ruang sel beban terlalu sempit: ${h.toFixed(3)} m`);
  const cellZ = W / 2 - spec.cellSideInset;
  for (const x of cellXs) {
    for (const s of [-1, 1]) {
      const z = s * cellZ;
      const c = new THREE.Group();
      c.name = 'loadCell';
      c.position.set(x, padTop, z);
      // pelat dasar berbaut
      c.add(nm('loadCellBasePlate', at(rbox(0.42, 0.015, 0.3, M.darkSteel, BEVEL_PRESET.plate), 0, 0.0075, 0)));
      for (const bx of [-0.17, 0.17]) for (const bz of [-0.11, 0.11]) {
        c.add(nm('loadCellAnchorBolt', at(cyl(0.011, 0.011, 0.02, M.steel, 8), bx, 0.022, bz)));
      }
      // 2 blok dudukan ujung (cradle) menopang ujung batang sel
      for (const bx of [-0.15, 0.15]) {
        c.add(nm('loadCellCradle', at(rbox(0.06, 0.03, 0.12, M.darkSteel, BEVEL_PRESET.plate), bx, 0.015 + 0.015, 0)));
      }
      // badan sel beban: batang baja melintang X
      const bodyY = 0.015 + 0.03 + 0.024;
      const body = cyl(0.024, 0.024, 0.36, M.steel);
      body.rotation.z = Math.PI / 2;
      c.add(nm('loadCellBody', at(body, 0, bodyY, 0)));
      // blok pusat + kabel keluar
      c.add(nm('loadCellLink', at(rbox(0.08, 0.05, 0.08, M.steel, BEVEL_PRESET.plate), 0, bodyY, 0)));
      // tiang beban (tapered link) ke pelat atas di bawah balok dek
      const linkBot = bodyY + 0.025;
      const linkTop = h - 0.012;
      c.add(nm('loadCellLink', at(cyl(0.02, 0.024, linkTop - linkBot, M.darkSteel), 0, (linkTop + linkBot) / 2, 0)));
      c.add(nm('loadCellTopPlate', at(rbox(0.22, 0.012, 0.2, M.darkSteel, BEVEL_PRESET.plate), 0, h - 0.006, 0)));
      g.add(c);
    }
  }

  // ---------- 3. Modul dek (baja berusuk atau beton di atas rangka baja) ----------
  const modules = [];
  const beamZs = spec.beamZs;
  for (let i = 0; i < spec.moduleCount; i++) {
    const mx = -L / 2 + spec.moduleLen * (i + 0.5);
    const mLen = spec.moduleLen - spec.seamGap;
    const m = new THREE.Group();
    m.name = 'deckModule';
    m.position.set(mx, 0, 0);
    g.add(m);
    modules.push(m);

    if (spec.deckType === 'steel') {
      // 📐 pelat atas 8 mm di atas balok I memanjang (bawah terbuka)
      m.add(nm('deckTopPlate', at(rbox(mLen, spec.plateT, W, mats.deck, { bevel: 0.003, seg: 1 }), 0, top - spec.plateT / 2, 0)));
      const bh = spec.deckDepth - spec.plateT;
      for (const z of beamZs) {
        m.add(nm('deckLongBeam', at(ibeam(0.16, bh, mLen - 0.02, mats.deckFrame, { axis: 'x' }), 0, beamBot + bh / 2, z)));
      }
      // palang ujung & palang tengah melintang (orthotropic rib)
      for (const ex of [-mLen / 2 + 0.08, 0, mLen / 2 - 0.08]) {
        m.add(nm('deckCrossBeam', at(ibeam(0.12, bh * 0.85, W - 0.04, mats.deckFrame, { axis: 'z' }), ex, top - spec.plateT - (bh * 0.85) / 2, 0)));
      }
      // pelat sisi (side channel) tepi luar
      for (const s of [-1, 1]) {
        m.add(nm('deckSideChannel', at(rbox(mLen, bh * 0.7, 0.012, mats.deckFrame, BEVEL_PRESET.plate), 0, top - spec.plateT - (bh * 0.7) / 2, s * (W / 2 - 0.006))));
      }
    } else {
      // 📐 dek beton 0,15 m di atas rangka baja 0,15 m (deck above neutral axis)
      const ct = spec.concreteT;
      m.add(nm('deckConcreteSlab', at(rbox(mLen - 0.02, ct, W - 0.02, M.concrete, BEVEL_PRESET.concrete), 0, top - ct / 2, 0)));
      // bingkai siku baja keliling (edge angle) melindungi tepi beton
      for (const s of [-1, 1]) {
        m.add(nm('deckEdgeAngle', at(rbox(mLen, ct + 0.01, 0.012, mats.deckFrame, BEVEL_PRESET.plate), 0, top - ct / 2 + 0.002, s * (W / 2 - 0.006))));
        m.add(nm('deckEdgeAngle', at(rbox(0.012, ct + 0.01, W, mats.deckFrame, BEVEL_PRESET.plate), s * (mLen / 2 - 0.006), top - ct / 2 + 0.002, 0)));
      }
      const fh = spec.deckDepth - ct;
      for (const z of beamZs) {
        m.add(nm('deckLongBeam', at(ibeam(0.15, fh, mLen - 0.02, mats.deckFrame, { axis: 'x' }), 0, beamBot + fh / 2, z)));
      }
      for (const ex of [-mLen / 2 + 0.08, mLen / 2 - 0.08]) {
        m.add(nm('deckCrossBeam', at(ibeam(0.12, fh, W - 0.04, mats.deckFrame, { axis: 'z' }), ex, beamBot + fh / 2, 0)));
      }
    }

    // ---------- 4. Tutup akses sel beban (tread plate) di atas tiap sel ----------
    // 📐 akses atas tanpa baut ke sel beban & kotak sambungan
    for (const ex of [-mLen / 2, mLen / 2]) {
      const isEnd = (i === 0 && ex < 0) || (i === spec.moduleCount - 1 && ex > 0);
      const cx = ex + (ex < 0 ? 1 : -1) * (isEnd ? spec.cellEndInset : 0.26);
      for (const s of [-1, 1]) {
        const cv = new THREE.Group();
        cv.name = 'loadCellCover';
        cv.position.set(cx, top + 0.003, s * cellZ);
        cv.add(nm('loadCellCover', rbox(0.46, 0.006, 0.4, mats.tread, { bevel: 0.002, seg: 1 })));
        for (const hx of [-0.15, 0.15]) cv.add(nm('loadCellCoverLiftHole', at(cyl(0.016, 0.016, 0.002, mats.dark, 10), hx, 0.0035, 0)));
        m.add(cv);
      }
    }
  }

  // ---------- 5. Sambungan modul (P-bracket) di bawah garis sambung ----------
  for (let i = 1; i < spec.moduleCount; i++) {
    const x = -L / 2 + i * spec.moduleLen;
    for (const s of [-1, 1]) {
      g.add(nm('deckSeamBracket', at(rbox(0.28, spec.deckDepth * 0.55, 0.02, M.darkSteel, BEVEL_PRESET.plate), x, top - 0.02 - spec.deckDepth * 0.3, s * (W / 2 + 0.012))));
      for (const bx of [-0.08, 0.08]) {
        const b = cyl(0.014, 0.014, 0.02, M.steel, 6);
        b.rotation.x = Math.PI / 2;
        g.add(nm('deckSeamBolt', at(b, x + bx, top - 0.02 - spec.deckDepth * 0.3, s * (W / 2 + 0.026))));
      }
    }
    // garis celah gelap di permukaan dek
    g.add(nm('deckSeam', at(rbox(spec.seamGap * 0.9, 0.004, W - 0.04, mats.dark, { bevel: 0 }), x, top - 0.003, 0)));
  }

  // ---------- 6. Pagar pemandu kuning (dilas di tepi dek, per modul) ----------
  // 📐 pipa 4 in (r 0,057 m) ganda, tinggi keseluruhan 25 in = 0,64 m
  const railZ = W / 2 - spec.railInset;
  const addRailRun = (x0, x1, baseY, parent, name = 'guideRail') => {
    const run = new THREE.Group();
    run.name = name;
    parent.add(run);
    const len = x1 - x0;
    const n = Math.max(2, Math.round(len / spec.railPostStep) + 1);
    for (const s of [-1, 1]) {
      const z = s * railZ;
      for (let k = 0; k < n; k++) {
        const x = x0 + (len * k) / (n - 1);
        run.add(nm('guideRailBasePlate', at(rbox(0.2, 0.016, 0.16, mats.rail, BEVEL_PRESET.plate), x, baseY + 0.008, z)));
        run.add(nm('guideRailPost', at(cyl(spec.railR * 0.85, spec.railR * 0.85, spec.railH - 0.02, mats.rail), x, baseY + spec.railH / 2, z)));
      }
      for (const hy of [spec.railH * 0.48, spec.railH - spec.railR]) {
        run.add(pipeBetween(V(x0, baseY + hy, z), V(x1, baseY + hy, z), spec.railR, mats.rail, 'guideRailPipe'));
      }
      // tutup ujung pipa
      for (const ex of [x0, x1]) {
        for (const hy of [spec.railH * 0.48, spec.railH - spec.railR]) {
          run.add(nm('guideRailEndCap', at(new THREE.Mesh(new THREE.SphereGeometry(spec.railR, 12, 8), mats.rail), ex, baseY + hy, z)));
        }
      }
    }
    return run;
  };
  for (let i = 0; i < spec.moduleCount; i++) {
    const x0 = -L / 2 + i * spec.moduleLen + 0.18;
    const x1 = x0 + spec.moduleLen - 0.36;
    addRailRun(x0, x1, top, modules[i]);
  }

  // ---------- 7. Kotak sambungan kabel + pipa conduit ----------
  // 📐 junction box NEMA 4X, kabel di dalam conduit anti-tikus
  const jbZ = W / 2 + 0.28;
  const jb = new THREE.Group();
  jb.name = 'junctionBox';
  jb.position.set(spec.junctionX, fTop, jbZ);
  jb.add(nm('junctionBoxPost', at(rbox(0.1, 0.55, 0.1, M.darkSteel, BEVEL_PRESET.plate), 0, 0.275, 0.05)));
  jb.add(nm('junctionBoxBody', at(rbox(0.36, 0.3, 0.14, mats.jbox, BEVEL_PRESET.steel), 0, 0.5, -0.02)));
  jb.add(nm('junctionBoxLid', at(rbox(0.38, 0.32, 0.015, mats.jbox, BEVEL_PRESET.plate), 0, 0.5, -0.095)));
  for (const sx of [-0.15, 0.15]) for (const sy of [-0.13, 0.13]) {
    const sc = cyl(0.008, 0.008, 0.008, M.steel, 6);
    sc.rotation.x = Math.PI / 2;
    jb.add(nm('junctionBoxScrew', at(sc, sx, 0.5 + sy, -0.104)));
  }
  g.add(jb);
  // conduit sepanjang sisi +Z & -Z di atas pelat pondasi, cabang ke tiap sel beban
  const cY = fTop + 0.025;
  const cR = 0.018;
  for (const s of [-1, 1]) {
    const z = s * (W / 2 + 0.16);
    g.add(pipeBetween(V(cellXs[0], cY, z), V(cellXs[cellXs.length - 1], cY, z), cR, mats.conduit, 'cableConduit'));
    for (const x of cellXs) {
      g.add(pipeBetween(V(x + 0.24, cY, z), V(x + 0.24, cY, s * (cellZ + 0.05)), cR * 0.8, mats.conduit, 'cableConduitBranch'));
    }
  }
  // naik ke kotak sambungan
  g.add(pipeBetween(V(spec.junctionX, cY, W / 2 + 0.16), V(spec.junctionX, cY, jbZ), cR, mats.conduit, 'cableConduit'));
  g.add(pipeBetween(V(spec.junctionX, cY, jbZ), V(spec.junctionX, fTop + 0.36, jbZ), cR, mats.conduit, 'cableConduit'));

  return { group: g, modules, addRailRun, cellXs };
}
