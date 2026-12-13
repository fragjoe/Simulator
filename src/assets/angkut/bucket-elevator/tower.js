/* ============================================================================
 * SUBMODUL — Menara Penopang, Pondasi, Platform Servis & Tangga Berkurung
 * Bucket Elevator (`E`)
 * ----------------------------------------------------------------------------
 * Sumber: 📐 REF-017 (Bühler RGEL/AHEL, AGI Sweet/Chief Agri support tower,
 *            OSHA/ISO tangga vertikal berkurung + platform servis puncak)
 *         ❓ Tapak menara 3,2–3,6 m, jarak bordes istirahat ~7 m
 * ============================================================================ */
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  ibeam,
  pipeBetween,
  gussetPlate,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';
import { createLadder } from '../../../komponen/ladder.js';

/**
 * Bangun pagar pengaman dengan bukaan gerbang resmi (tiang di kedua tepi bukaan).
 */
function addGuardrailSegment(group, x0, z0, x1, z1, yBase, matRail, matPost, namePrefix) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.08) return;
  const nSpans = Math.max(1, Math.round(len / 1.25));
  const postH = 1.10;
  const railYs = [yBase + 0.56, yBase + 1.08];

  for (let i = 0; i <= nSpans; i++) {
    const f = i / nSpans;
    const px = x0 + dx * f;
    const pz = z0 + dz * f;
    const post = cyl(0.022, 0.022, postH, matPost, 10);
    post.position.set(px, yBase + postH / 2, pz);
    post.name = `${namePrefix}Post`;
    group.add(post);
  }
  for (const ry of railYs) {
    const rail = pipeBetween(
      new THREE.Vector3(x0, ry, z0),
      new THREE.Vector3(x1, ry, z1),
      0.022,
      matRail,
      `${namePrefix}Rail`,
      10
    );
    group.add(rail);
  }
  // Toe board (pelat penahan kaki 12 cm)
  const angle = Math.atan2(dx, dz);
  const toe = rbox(0.022, 0.12, len, matRail, 0.004);
  toe.position.set((x0 + x1) / 2, yBase + 0.065, (z0 + z1) / 2);
  toe.rotation.y = angle;
  toe.name = `${namePrefix}ToeBoard`;
  group.add(toe);
}

/**
 * Bangun pondasi beton, menara penopang H-beam (opsional), bordes istirahat,
 * platform servis kepala berlubang fisik, dan tangga vertikal berkurung.
 */
export function buildElevatorTower(spec, opts = {}) {
  const { supportTower } = opts;
  const root = new THREE.Group();
  root.name = 'elevatorTowerRoot';

  const foundH = spec.foundH; // 0.24 m, menapak tepat y = 0
  const th = spec.towerHalf;  // 1.60 atau 1.80 m
  const headPlatY = spec.headPlatY;

  // =========================================================================
  // 1. PONDASI BETON (`elevatorFoundation`, menapak tepat y = 0)
  // =========================================================================
  const foundGroup = new THREE.Group();
  foundGroup.name = 'elevatorFoundation';

  const padW = supportTower ? th * 2 + 0.64 : 2.30;
  const padD = supportTower ? th * 2 + 0.64 : 1.56;
  const padSlab = rbox(padW, foundH, padD, M.concrete, 0.02);
  padSlab.position.set(0, foundH / 2, 0);
  padSlab.name = 'foundationSlab';
  foundGroup.add(padSlab);

  // Pedestal dudukan kotak boot di tengah (+0.05 m di atas slab)
  const bootPad = rbox(1.92, 0.05, 1.06, M.concrete, 0.012);
  bootPad.position.set(0, foundH + 0.025, 0);
  bootPad.name = 'bootPedestal';
  foundGroup.add(bootPad);

  // 4 baut angkur di sudut dudukan boot
  for (const sx of [-0.86, 0.86]) {
    for (const sz of [-0.42, 0.42]) {
      const bolt = createAnchorBolt(0.016, 0.09, M.steel);
      bolt.position.set(sx, foundH + 0.05, sz);
      foundGroup.add(bolt);
    }
  }

  if (supportTower) {
    // 4 plinth beton + pelat dasar baja + baut angkur untuk tiang H-beam
    for (const sx of [-th, th]) {
      for (const sz of [-th, th]) {
        const plinth = rbox(0.46, 0.08, 0.46, M.concrete, 0.012);
        plinth.position.set(sx, foundH + 0.04, sz);
        foundGroup.add(plinth);

        const basePlate = rbox(0.36, 0.028, 0.36, M.darkSteel, 0.008);
        basePlate.position.set(sx, foundH + 0.094, sz);
        foundGroup.add(basePlate);

        for (const bx of [-0.12, 0.12]) {
          for (const bz of [-0.12, 0.12]) {
            const ab = createAnchorBolt(0.014, 0.08, M.steel);
            ab.position.set(sx + bx, foundH + 0.108, sz + bz);
            foundGroup.add(ab);
          }
        }
      }
    }
  }
  root.add(mergeStaticByMaterial(foundGroup, 'elevatorFoundation', { recursive: true }));

  // =========================================================================
  // 2. MENARA PENOPANG H-BEAM (`supportTower`, jika aktif)
  // =========================================================================
  const colBaseY = foundH + 0.108;
  const colTopY = headPlatY;
  const colH = colTopY - colBaseY;

  if (supportTower) {
    const towerGroup = new THREE.Group();
    towerGroup.name = 'supportTower';

    // 4 tiang sudut H-beam vertikal
    for (const sx of [-th, th]) {
      for (const sz of [-th, th]) {
        const col = ibeam(0.20, 0.20, colH, M.darkSteel, { axis: 'y', flangeT: 0.018, webT: 0.014 });
        col.position.set(sx, colBaseY + colH / 2, sz);
        col.name = 'towerColumn';
        towerGroup.add(col);
      }
    }

    // Tingkat balok horizontal & pengaku silang X
    const nBays = spec.nTowerBays;
    const bayH = colH / nBays;
    for (let i = 0; i <= nBays; i++) {
      const y = colBaseY + i * bayH;
      // Balok horizontal keliling (di lantai dasar i=0 dilewati agar tidak menghalangi corong bootIn)
      if (i > 0) {
        const beamLen = th * 2 - 0.18;
        for (const sz of [-th, th]) {
          const bx = ibeam(0.14, 0.14, beamLen, M.darkSteel, { axis: 'x', flangeT: 0.014, webT: 0.012 });
          bx.position.set(0, y, sz);
          towerGroup.add(bx);
        }
        for (const sx of [-th, th]) {
          const bz = ibeam(0.14, 0.14, beamLen, M.darkSteel, { axis: 'z', flangeT: 0.014, webT: 0.012 });
          bz.position.set(sx, y, 0);
          towerGroup.add(bz);
        }

        // Batang pengikat (tie-frame) dari menara ke klem kaki saluran kembar
        const tieLen = th * 2 - 0.20;
        for (const tz of [-spec.legD / 2 - 0.04, spec.legD / 2 + 0.04]) {
          const tieX = rbox(tieLen, 0.07, 0.05, M.darkSteel, 0.008);
          tieX.position.set(0, y, tz);
          towerGroup.add(tieX);
        }
        for (const tx of [-spec.legOuterX - 0.04, spec.legOuterX + 0.04]) {
          const tieZ = rbox(0.05, 0.07, tieLen, M.darkSteel, 0.008);
          tieZ.position.set(tx, y, 0);
          towerGroup.add(tieZ);
        }
      }

      // Pengaku silang X pada bay i -> i+1
      if (i < nBays) {
        const y0 = colBaseY + i * bayH + 0.10;
        const y1 = colBaseY + (i + 1) * bayH - 0.10;
        const rBrace = 0.036;

        // Sisi +X selalu pakai X-bracing
        towerGroup.add(
          pipeBetween(new THREE.Vector3(th, y0, -th + 0.10), new THREE.Vector3(th, y1, th - 0.10), rBrace, M.darkSteel, 'towerBrace', 8),
          pipeBetween(new THREE.Vector3(th, y0, th - 0.10), new THREE.Vector3(th, y1, -th + 0.10), rBrace, M.darkSteel, 'towerBrace', 8)
        );
        // Sisi -X pakai X-bracing mulai bay >= 1 (bay 0 dibiarkan terbuka untuk corong bootIn y = 1.20 m)
        if (i >= 1) {
          towerGroup.add(
            pipeBetween(new THREE.Vector3(-th, y0, -th + 0.10), new THREE.Vector3(-th, y1, th - 0.10), rBrace, M.darkSteel, 'towerBrace', 8),
            pipeBetween(new THREE.Vector3(-th, y0, th - 0.10), new THREE.Vector3(-th, y1, -th + 0.10), rBrace, M.darkSteel, 'towerBrace', 8)
          );
        }
        // Sisi -Z (belakang) pakai X-bracing
        towerGroup.add(
          pipeBetween(new THREE.Vector3(-th + 0.10, y0, -th), new THREE.Vector3(th - 0.10, y1, -th), rBrace, M.darkSteel, 'towerBrace', 8),
          pipeBetween(new THREE.Vector3(th - 0.10, y0, -th), new THREE.Vector3(-th + 0.10, y1, -th), rBrace, M.darkSteel, 'towerBrace', 8)
        );
        // Sisi +Z (depan pengamatan kaca intip): gusset sudut bawah rapat ke tiang & balok (rotasi murni R-MESH-02)
        const yBeam = colBaseY + (i + 1) * bayH;
        for (const sx of [-th, th]) {
          const g = gussetPlate(0.32, 0.32, 0.016, M.darkSteel);
          g.position.set(sx - Math.sign(sx) * 0.10, yBeam - 0.07, th);
          if (sx < 0) g.rotation.x = Math.PI; // +X, -Y (det = +1)
          else g.rotation.z = Math.PI;        // -X, -Y (det = +1)
          towerGroup.add(g);
        }
      }
    }

    // Bordes istirahat tangga pada sisi -Z (di sebelah kiri tangga x <= +0,08 agar 0 tembus tangga/sangkar!)
    for (const restY of spec.restPlatformYs) {
      const restW = 1.24;
      const restD = 0.86;
      const restCx = -0.54; // x = -1,16 .. +0,08 (bebas sangkar x >= +0,10 & tangga x >= +0,25!)
      const restCz = -(th + restD / 2);

      const grating = rbox(restW, 0.045, restD, M.grating, 0.006);
      grating.position.set(restCx, restY - 0.022, restCz);
      towerGroup.add(grating);

      for (const bx of [restCx - restW / 2 + 0.08, restCx + restW / 2 - 0.08]) {
        towerGroup.add(pipeBetween(
          new THREE.Vector3(bx, restY - 0.55, -th),
          new THREE.Vector3(bx, restY - 0.04, -(th + restD - 0.06)),
          0.032, M.darkSteel, 'restBracket', 8
        ));
      }

      const xL = restCx - restW / 2 + 0.04;
      const xR = restCx + restW / 2 - 0.04;
      const zOut = -(th + restD - 0.04);
      const zIn = -(th + 0.04);
      // Pagar di sisi kiri (-X) & luar belakang (-Z); sisi kanan (+X) terbuka sebagai akses keluar dari tangga
      addGuardrailSegment(towerGroup, xL, zIn, xL, zOut, restY, M.safetyYel, M.safetyYel, 'restRail');
      addGuardrailSegment(towerGroup, xL, zOut, xR, zOut, restY, M.safetyYel, M.safetyYel, 'restRail');
    }

    root.add(mergeStaticByMaterial(towerGroup, 'supportTower', { recursive: true }));
  }

  // =========================================================================
  // 3. PLATFORM SERVIS KEPALA (`headPlatform`) — BERLUBANG FISIK UNTUK KAKI SALURAN
  // =========================================================================
  const platGroup = new THREE.Group();
  platGroup.name = 'headPlatform';

  const pHalfX = supportTower ? th + 0.22 : 1.38;
  const pHalfZ = supportTower ? th + 0.22 : 1.24;
  const platT = 0.06;

  // Rangka baja tepi platform
  const frameH = 0.14;
  const frameY = headPlatY - frameH / 2 - platT / 2;
  for (const sz of [-pHalfZ + 0.04, pHalfZ - 0.04]) {
    const beam = rbox(pHalfX * 2, frameH, 0.08, M.darkSteel, 0.008);
    beam.position.set(0, frameY, sz);
    platGroup.add(beam);
  }
  for (const sx of [-pHalfX + 0.04, pHalfX - 0.04]) {
    const beam = rbox(0.08, frameH, pHalfZ * 2 - 0.16, M.darkSteel, 0.008);
    beam.position.set(sx, frameY, 0);
    platGroup.add(beam);
  }

  // Jika tanpa menara penopang, beri 4 konsol diagonal baja dari kaki saluran ke platform puncak
  if (!supportTower) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        platGroup.add(
          pipeBetween(
            new THREE.Vector3(sx * (spec.legOuterX + 0.02), headPlatY - 1.35, sz * (spec.legD / 2)),
            new THREE.Vector3(sx * (pHalfX - 0.12), headPlatY - 0.12, sz * (pHalfZ - 0.12)),
            0.04,
            M.darkSteel,
            'headPlatStrut',
            10
          )
        );
      }
    }
  }

  // Lantai kisi baja berlubang fisik mengelilingi kaki saluran (`±holeX, ±holeZ`) & saluran buang Y-diverter (+X)
  const holeX = spec.legOuterX + 0.06;
  const holeZ = spec.legD / 2 + 0.08;

  const frontD = pHalfZ - holeZ;
  if (frontD > 0.05) {
    const pFront = rbox(pHalfX * 2 - 0.08, platT, frontD, M.grating, 0.006);
    pFront.position.set(0, headPlatY - platT / 2, holeZ + frontD / 2);
    platGroup.add(pFront);

    const pBack = rbox(pHalfX * 2 - 0.08, platT, frontD, M.grating, 0.006);
    pBack.position.set(0, headPlatY - platT / 2, -(holeZ + frontD / 2));
    platGroup.add(pBack);
  }
  const sideW = pHalfX - holeX;
  if (sideW > 0.05) {
    // Sisi -X utuh walkable; sisi +X terbuka berbingkai baja untuk jalur turun Y-diverter (0 tembus lantai kisi!)
    const pLeft = rbox(sideW, platT, holeZ * 2, M.grating, 0.006);
    pLeft.position.set(-(holeX + sideW / 2), headPlatY - platT / 2, 0);
    platGroup.add(pLeft);
    for (const sz of [-holeZ, holeZ]) {
      const curb = rbox(sideW, 0.08, 0.05, M.darkSteel, 0.006);
      curb.position.set(holeX + sideW / 2, headPlatY - 0.04, sz);
      platGroup.add(curb);
    }
  }

  // Pagar pengaman keliling platform kepala (bukaan gerbang resmi di titik tangga sisi -Z)
  const rx = pHalfX - 0.05;
  const rz = pHalfZ - 0.05;
  const ladderX = spec.ladderX;
  const gateHalf = 0.36;

  addGuardrailSegment(platGroup, -rx, rz, rx, rz, headPlatY, M.safetyYel, M.safetyYel, 'headPlat');
  addGuardrailSegment(platGroup, -rx, -rz, -rx, rz, headPlatY, M.safetyYel, M.safetyYel, 'headPlat');
  addGuardrailSegment(platGroup, rx, -rz, rx, rz, headPlatY, M.safetyYel, M.safetyYel, 'headPlat');
  if (supportTower) {
    addGuardrailSegment(platGroup, -rx, -rz, ladderX - gateHalf, -rz, headPlatY, M.safetyYel, M.safetyYel, 'headPlat');
    addGuardrailSegment(platGroup, ladderX + gateHalf, -rz, rx, -rz, headPlatY, M.safetyYel, M.safetyYel, 'headPlat');
  } else {
    addGuardrailSegment(platGroup, -rx, -rz, rx, -rz, headPlatY, M.safetyYel, M.safetyYel, 'headPlat');
  }

  root.add(mergeStaticByMaterial(platGroup, 'headPlatform', { recursive: true }));

  // =========================================================================
  // 4. TANGGA VERTIKAL BERKURUNG (`towerLadder`, jika supportTower aktif)
  // =========================================================================
  if (supportTower) {
    const ladderGroup = new THREE.Group();
    ladderGroup.name = 'towerLadder';

    const ladderZ = -(pHalfZ + 0.06);
    const ladderH = headPlatY + 1.05;
    const ladder = createLadder(0.46, ladderH, M.darkSteel, 0.30);
    ladder.position.set(ladderX, 0, ladderZ);
    ladderGroup.add(ladder);

    // Bracket pengikat tangga ke menara tiap 2.4 m
    for (let by = 1.2; by <= headPlatY; by += 2.4) {
      for (const sx of [-0.23, 0.23]) {
        const br = rbox(0.03, 0.04, Math.abs(ladderZ) - th + 0.08, M.darkSteel, 0.005);
        br.position.set(ladderX + sx, by, -(th + (Math.abs(ladderZ) - th) / 2));
        ladderGroup.add(br);
      }
    }

    // Sangkar pengaman tangga (mulai y = 2.40 m sampai headPlatY + 0.90 m)
    const cageStartY = 2.40;
    const cageEndY = headPlatY + 0.90;
    const cageR = 0.38;
    const cageCenterZ = ladderZ - 0.30;

    const hoopGeo = new THREE.TorusGeometry(cageR, 0.016, 8, 20, Math.PI * 1.25);
    for (let hy = cageStartY; hy <= cageEndY + 0.05; hy += 1.20) {
      const hoop = new THREE.Mesh(hoopGeo, M.safetyYel);
      hoop.rotation.order = 'YXZ';
      hoop.rotation.x = Math.PI / 2;
      hoop.rotation.y = Math.PI * 0.875;
      hoop.position.set(ladderX, Math.min(hy, cageEndY), cageCenterZ);
      ladderGroup.add(hoop);
    }

    // 3 batang vertikal pengikat sangkar (kiri, belakang, kanan) menempel tepat pada radius cageR
    const cageH = cageEndY - cageStartY;
    const cageMidY = (cageStartY + cageEndY) / 2;
    for (const a of [-Math.PI * 0.35, 0, Math.PI * 0.35]) {
      const bx = ladderX + Math.sin(a) * cageR;
      const bz = cageCenterZ - Math.cos(a) * cageR;
      const bar = cyl(0.012, 0.012, cageH, M.safetyYel, 8);
      bar.position.set(bx, cageMidY, bz);
      ladderGroup.add(bar);
    }

    root.add(mergeStaticByMaterial(ladderGroup, 'towerLadder', { recursive: true }));
  }

  return root;
}
