// Submodul rumah anjungan & area cerobong (Revisi Arsitektur Menyeluruh — R-FORM-01, R-BEVEL-01, R-ART-01, R-MAT-01):
// - Bagian atas: anjungan kaca depan miring anti-silau (±13°) + kaca samping melingkar + catwalk depan berpagar,
//   sayap anjungan dengan konsol manuver + visor lampu navigasi, compass deck berpagar + binnacle kompas +
//   tiang radar rangka tripod ber-2 scanner (S-band & X-band) + 2 kubah VSAT + antena
// - Bagian tengah & bawah: 4 tingkat akomodasi realistis dengan koridor samping berkolom penyangga,
//   dinding ber-stiffener depan, pintu kedap cuaca (weathertight doors) berkaca bundar, pagar pipa bulat keliling penuh,
//   tangga luar 2-stringer ber-anak tangga kisi baja (InstancedMesh), rakit penolong (liferaft), & unit AHU
// - Area dekat cerobong: engine casing bertingkat 2 lapis menyatu ke akomodasi + jembatan penghubung +
//   saluran ventilasi & kisi louver berlapis + platform servis cerobong + 4 pipa knalpot bertingkat +
//   2 unit derek perbekalan kapal (provision cranes) + 2 opsi sekoci (free-fall buritan / davit sisi)
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import { rbox, cyl, extrude, ibeam, pipeBetween, gussetPlate, applyBoxUV, BEVEL_PRESET, at, nm, mergeStaticByMaterial } from '../../../core/helpers.js';

function strutBetween(a, b, thickness, mat, name) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = rbox(thickness, len, thickness, mat, { bevel: 0.02, seg: 1 });
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return nm(name, mesh);
}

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

// Baris jendela berlapis (bingkai + ambang sill + kaca, R-ART-01) tepat pada pusat dinding (centerCoord).
function addWindowRow(parent, { count, span, y, faceCoord, centerCoord = 0, axis, w = 1.05, h = 0.82 }, mats) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const pos = centerCoord + t * span;
    if (axis === '+x' || axis === '-x') {
      const s = axis === '+x' ? 1 : -1;
      const frame = rbox(0.12, h + 0.14, w + 0.14, M.darkSteel, BEVEL_PRESET.plate);
      parent.add(nm('cabinWindowFrame', at(frame, faceCoord + s * 0.03, y, pos)));
      const sill = rbox(0.18, 0.06, w + 0.22, mats.white, BEVEL_PRESET.plate);
      parent.add(nm('cabinWindowSill', at(sill, faceCoord + s * 0.05, y - h / 2 - 0.08, pos)));
      const glass = rbox(0.08, h, w, mats.glass, { bevel: 0, seg: 1 });
      parent.add(nm('cabinWindowGlass', at(glass, faceCoord + s * 0.07, y, pos)));
    } else {
      const s = axis === '+z' ? 1 : -1;
      const frame = rbox(w + 0.14, h + 0.14, 0.12, M.darkSteel, BEVEL_PRESET.plate);
      parent.add(nm('cabinWindowFrame', at(frame, pos, y, faceCoord + s * 0.03)));
      const sill = rbox(w + 0.22, 0.06, 0.18, mats.white, BEVEL_PRESET.plate);
      parent.add(nm('cabinWindowSill', at(sill, pos, y - h / 2 - 0.08, faceCoord + s * 0.05)));
      const glass = rbox(w, h, 0.08, mats.glass, { bevel: 0, seg: 1 });
      parent.add(nm('cabinWindowGlass', at(glass, pos, y, faceCoord + s * 0.07)));
    }
  }
}

// Pintu kedap cuaca maritim (weathertight door: kusen gelap + daun pintu + ambang + porthole bundar, R-ART-01).
function addWeathertightDoor(parent, { x, yBot, z, axis }, mats) {
  const dw = 0.92;
  const dh = 1.98;
  const yMid = yBot + dh / 2 + 0.12; // coaming ambang pintu 12 cm khas pintu kapal kedap air
  if (axis === '+x' || axis === '-x') {
    const s = axis === '+x' ? 1 : -1;
    parent.add(nm('weathertightDoorFrame', at(rbox(0.12, dh + 0.14, dw + 0.14, M.darkSteel, BEVEL_PRESET.plate), x + s * 0.03, yMid, z)));
    parent.add(nm('weathertightDoor', at(rbox(0.08, dh, dw, mats.white, BEVEL_PRESET.plate), x + s * 0.06, yMid, z)));
    const ph = cyl(0.14, 0.14, 0.06, mats.glass, 10);
    ph.rotation.z = Math.PI / 2;
    parent.add(nm('doorPorthole', at(ph, x + s * 0.09, yMid + 0.42, z)));
  } else {
    const s = axis === '+z' ? 1 : -1;
    parent.add(nm('weathertightDoorFrame', at(rbox(dw + 0.14, dh + 0.14, 0.12, M.darkSteel, BEVEL_PRESET.plate), x, yMid, z + s * 0.03)));
    parent.add(nm('weathertightDoor', at(rbox(dw, dh, 0.08, mats.white, BEVEL_PRESET.plate), x, yMid, z + s * 0.06)));
    const ph = cyl(0.14, 0.14, 0.06, mats.glass, 10);
    ph.rotation.x = Math.PI / 2;
    parent.add(nm('doorPorthole', at(ph, x, yMid + 0.42, z + s * 0.09)));
  }
}

// Kisi ventilasi kamar mesin berlapis (bingkai gelap + bilah horizontal, R-ART-01).
function addLouverPanel(parent, { x, y, z, w, h, axis, slats = 4 }) {
  const isX = axis === '+x' || axis === '-x';
  const s = axis === '+x' || axis === '+z' ? 1 : -1;
  if (isX) {
    parent.add(nm('engineRoomLouver', at(rbox(0.16, h, w, M.darkSteel, BEVEL_PRESET.steel), x, y, z)));
    for (let i = 0; i < slats; i++) {
      const f = slats === 1 ? 0 : i / (slats - 1) - 0.5;
      parent.add(nm('engineRoomLouver', at(rbox(0.10, 0.08, w - 0.24, M.steel, BEVEL_PRESET.plate), x + s * 0.07, y + f * (h - 0.34), z)));
    }
  } else {
    parent.add(nm('engineRoomLouver', at(rbox(w, h, 0.16, M.darkSteel, BEVEL_PRESET.steel), x, y, z)));
    for (let i = 0; i < slats; i++) {
      const f = slats === 1 ? 0 : i / (slats - 1) - 0.5;
      parent.add(nm('engineRoomLouver', at(rbox(w - 0.24, 0.08, 0.10, M.steel, BEVEL_PRESET.plate), x, y + f * (h - 0.34), z + s * 0.07)));
    }
  }
}

// Sekoci penyelamat tertutup oranye berujung tirus aerodinamis.
function buildLifeboatCapsule(len, h, w, orangeMat, glassMat) {
  const bg = new THREE.Group();
  const body = rbox(len * 0.68, h * 0.72, w, orangeMat, { bevel: 0.28, seg: 2 });
  bg.add(nm('lifeboatHull', body));
  for (const sx of [-1, 1]) {
    const nose = cyl(w * 0.16, w * 0.48, len * 0.24, orangeMat, 12);
    nose.rotation.z = sx * -Math.PI / 2;
    nose.scale.set(1, 1, 0.72);
    bg.add(nm('lifeboatHull', at(nose, sx * (len * 0.42), 0.04, 0)));
  }
  const canopy = rbox(len * 0.52, h * 0.45, w * 0.78, orangeMat, { bevel: 0.18, seg: 2 });
  bg.add(nm('lifeboatCanopy', at(canopy, 0.1, h * 0.42, 0)));
  const win = rbox(0.12, 0.34, w * 0.56, glassMat, { bevel: 0, seg: 1 });
  bg.add(nm('lifeboatWindow', at(win, -len * 0.25, h * 0.44, 0)));
  return bg;
}

// Derek perbekalan kapal (provision crane / stores crane 2–4t khas dek belakang dekat cerobong kapal curah 📐).
function buildProvisionCrane(side, mats) {
  const cg = new THREE.Group();
  cg.name = side < 0 ? 'provisionCranePort' : 'provisionCraneStbd';

  // Pedestal silinder + flens dasar menancap ke dek + rumah putar atas
  cg.add(nm('provisionCraneBase', at(cyl(0.42, 0.50, 0.24, M.darkSteel, 12), 0, 0.12, 0)));
  cg.add(nm('provisionCranePedestal', at(cyl(0.32, 0.36, 2.9, mats.white, 12), 0, 1.55, 0)));
  cg.add(nm('provisionCraneHead', at(rbox(0.85, 0.92, 0.78, mats.crane, { bevel: 0.04, seg: 1 }), 0, 3.25, 0)));

  // Boom ramping miring ke luar-belakang (menghadap buritan & sisi luar dermaga/laut)
  const aPt = new THREE.Vector3(0, 3.35, 0);
  const bPt = new THREE.Vector3(-1.4, 5.15, side * 3.8);
  cg.add(strutBetween(aPt, bPt, 0.24, mats.crane, 'provisionCraneBoom'));
  // Silinder hidrolik pengangkat di bawah boom
  cg.add(pipeBetween(new THREE.Vector3(0, 2.35, side * 0.28), new THREE.Vector3(-0.62, 4.05, side * 1.65), 0.085, M.steel, 'provisionCraneCylinder', 8));
  // Kabel & kait perbekalan menggantung vertikal
  cg.add(pipeBetween(bPt, new THREE.Vector3(bPt.x, bPt.y - 2.2, bPt.z), 0.032, M.castIron, 'provisionCraneWire', 6));
  cg.add(nm('provisionCraneHook', at(rbox(0.24, 0.34, 0.20, M.safetyYel, BEVEL_PRESET.steel), bPt.x, bPt.y - 2.35, bPt.z)));
  return cg;
}

export function buildSuperstructure(spec, lifeboatType, mats) {
  const g = new THREE.Group();
  g.name = 'superstructure';

  const { loa, beam, depth, superMaxX } = spec;
  const y0 = depth;
  const tierH = 2.85;
  const scaleW = beam / 32.26;
  const scaleL = loa / 229.0;

  // Kolektor InstancedMesh (hemat draw call & segitiga R-PERF-01!)
  const railPostMats = [];
  const stairTreadMats = [];
  const liferaftMats = [];
  const dummy = new THREE.Object3D();

  const pushPost = (x, yBot, z, h = 1.08) => {
    dummy.position.set(x, yBot + h / 2, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    railPostMats.push(dummy.matrix.clone());
  };

  // Helper segmen pagar pipa bulat (top + mid rail + tiang otomatis per ~2,6 m, 0 ujung melayang!).
  const addRail = (x0, z0, x1, z1, yBase, h = 1.06, name = 'terraceHandrail') => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.25) return;
    g.add(pipeBetween(new THREE.Vector3(x0, yBase + h, z0), new THREE.Vector3(x1, yBase + h, z1), 0.036, mats.white, name, 8));
    g.add(pipeBetween(new THREE.Vector3(x0, yBase + h * 0.52, z0), new THREE.Vector3(x1, yBase + h * 0.52, z1), 0.025, mats.white, name, 6));
    const n = Math.max(2, Math.round(len / 2.6) + 1);
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      pushPost(THREE.MathUtils.lerp(x0, x1, f), yBase, THREE.MathUtils.lerp(z0, z1, f), h);
    }
  };

  // Helper tangga miring nyata (2 stringer kiri-kanan + anak tangga kisi baja + pagar pipa ganda).
  const addRealStair = (x0, y0s, z0, x1, y1s, z1, stairW = 0.84) => {
    const dx = x1 - x0;
    const dy = y1s - y0s;
    const dz = z1 - z0;
    const hLen = Math.hypot(dx, dz) || 1;
    // Vektor samping tegak lurus arah horizontal tangga
    const px = (-dz / hLen) * (stairW / 2);
    const pz = (dx / hLen) * (stairW / 2);
    const yaw = Math.atan2(dz, dx);

    for (const s of [-1, 1]) {
      const a = new THREE.Vector3(x0 + s * px, y0s, z0 + s * pz);
      const b = new THREE.Vector3(x1 + s * px, y1s, z1 + s * pz);
      g.add(strutBetween(a, b, 0.11, M.darkSteel, 'exteriorStair'));
      g.add(pipeBetween(
        a.clone().add(new THREE.Vector3(0, 1.0, 0)),
        b.clone().add(new THREE.Vector3(0, 1.0, 0)),
        0.028,
        mats.white,
        'exteriorStairRail',
        6
      ));
      pushPost(a.x, a.y, a.z, 1.0);
      pushPost(b.x, b.y, b.z, 1.0);
    }

    const nSteps = Math.max(6, Math.round(Math.abs(dy) / 0.34));
    for (let k = 1; k < nSteps; k++) {
      const f = k / nSteps;
      dummy.position.set(x0 + dx * f, y0s + dy * f, z0 + dz * f);
      dummy.rotation.set(0, -yaw, 0);
      dummy.scale.set(1, 1, stairW / 0.84);
      dummy.updateMatrix();
      stairTreadMats.push(dummy.matrix.clone());
    }
  };

  // --- 1. Empat Tingkat Akomodasi (Poop/Main, Boat, Officer, Captain Deck) ---
  const tiers = [
    { name: 'accommodationTier1', len: 18.6 * scaleL, wid: beam * 0.64, capWid: beam * 0.72, dxFront: 0.0 },
    { name: 'accommodationTier2', len: 15.8 * scaleL, wid: beam * 0.56, capWid: beam * 0.60, dxFront: -1.4 * scaleL },
    { name: 'accommodationTier3', len: 13.4 * scaleL, wid: beam * 0.50, capWid: beam * 0.54, dxFront: -2.6 * scaleL },
    { name: 'accommodationTier4', len: 11.2 * scaleL, wid: beam * 0.46, capWid: beam * 0.50, dxFront: -3.6 * scaleL },
  ];

  const tierInfo = [];
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const xFront = superMaxX + t.dxFront;
    const xBack = xFront - t.len;
    const xCenter = (xFront + xBack) / 2;
    const yBot = y0 + i * tierH;
    const yTop = yBot + tierH;
    const yMid = yBot + tierH / 2;

    const block = rbox(t.len, tierH + 0.04, t.wid, mats.white, { bevel: 0.11, seg: 2 });
    g.add(nm(t.name, at(block, xCenter, yMid, 0)));

    // Lapisan lantai dek teras atas tiap tingkat (Tier 1 melebar membentuk overhang koridor samping!)
    const capLen = t.len + (i === 0 ? 1.2 : 0.40);
    const capX = xCenter + (i === 0 ? 0.35 : 0.10);
    const cap = rbox(capLen, 0.18, t.capWid, mats.deck, { bevel: 0.045, seg: 1 });
    g.add(nm('accommodationDeckCap', at(cap, capX, yTop + 0.05, 0)));

    // Lis bibir dek putih keliling tipis (drip coaming)
    const dripFront = rbox(0.10, 0.20, t.capWid + 0.04, mats.white, BEVEL_PRESET.steel);
    g.add(nm('deckDripEdge', at(dripFront, capX + capLen / 2, yTop + 0.05, 0)));

    // Khusus Tier 1 (Main Deck House): kolom penyangga overhang koridor samping + rusuk penahan ombak depan!
    if (i === 0) {
      for (const side of [-1, 1]) {
        const zCol = side * (t.capWid / 2 - 0.24);
        for (const f of [-0.44, -0.14, 0.16, 0.46]) {
          const cx = capX + f * capLen;
          const col = ibeam(0.24, 0.24, tierH + 0.04, mats.white, { axis: 'y', flangeT: 0.035, webT: 0.045 });
          g.add(nm('tierSupportColumn', at(col, cx, y0 + tierH / 2, zCol)));
        }
      }
      // 4 rusuk vertikal pengaku dinding depan Tier 1 (breakwater stiffeners penahan hempasan ombak)
      for (const f of [-0.42, -0.14, 0.14, 0.42]) {
        g.add(nm('frontBulkheadStiffener', at(rbox(0.20, tierH - 0.14, 0.16, mats.white, BEVEL_PRESET.steel), xFront + 0.08, yMid, f * t.wid)));
      }
      // Pintu kedap cuaca utama kiri & kanan di sisi depan-samping Tier 1
      for (const side of [-1, 1]) {
        addWeathertightDoor(g, { x: xFront - 2.4 * scaleL, yBot: y0, z: side * (t.wid / 2), axis: side > 0 ? '+z' : '-z' }, mats);
      }
    }

    // Jendela depan (+X) dan samping (-Z / +Z) dengan ambang sill — 100% berpusat di xCenter!
    addWindowRow(g, {
      count: Math.max(4, Math.round(t.wid / 2.7)),
      span: t.wid * 0.74,
      y: yMid + 0.26,
      faceCoord: xFront,
      centerCoord: 0,
      axis: '+x',
    }, mats);

    const sideWinCount = Math.max(3, Math.round(t.len / 3.4));
    for (const ax of ['-z', '+z']) {
      addWindowRow(g, {
        count: sideWinCount,
        span: t.len * 0.62,
        y: yMid + 0.26,
        faceCoord: (ax === '+z' ? 1 : -1) * (t.wid / 2),
        centerCoord: xCenter + (i === 0 ? -0.6 : 0.5) * scaleL,
        axis: ax,
      }, mats);
    }

    // Pintu kedap cuaca di tiap lantai 2–4 (sisi kiri-kanan belakang & muka depan teras)
    if (i >= 1) {
      for (const side of [-1, 1]) {
        addWeathertightDoor(g, { x: xBack + 1.45 * scaleL, yBot, z: side * (t.wid / 2), axis: side > 0 ? '+z' : '-z' }, mats);
      }
      // Jendela belakang kanan-kiri engine casing (di luar lebar casing atas!)
      for (const side of [-1, 1]) {
        addWindowRow(g, {
          count: 2,
          span: 2.0,
          y: yMid + 0.26,
          faceCoord: xBack,
          centerCoord: side * (t.wid * 0.36),
          axis: '-x',
          w: 0.88,
        }, mats);
      }
    }

    // Pagar pipa bulat KELILING PENUH (depan, kiri, kanan) di atas dek lantai sebelumnya + tangga nyata antar-dek!
    if (i > 0) {
      const prev = tierInfo[i - 1];
      const railY = yBot + 0.12;
      const rFront = prev.capFront - 0.14;
      const rBack = prev.capBack + 0.14;
      const rHalfW = prev.capWid / 2 - 0.14;

      // Sisi depan penuh
      addRail(rFront, -rHalfW, rFront, +rHalfW, railY);
      // Sisi kiri & kanan penuh dari depan ke belakang teras!
      for (const side of [-1, 1]) {
        const rz = side * rHalfW;
        addRail(rFront, rz, rBack, rz, railY);
      }

      // Tangga luar nyata 2-stringer + anak tangga kisi baja + pagar ganda di sisi samping belakang
      for (const side of [-1, 1]) {
        const sz = side * (t.wid / 2 + 0.65);
        addRealStair(xBack + 0.4, yBot + 0.12, sz, xBack + 3.2 * scaleL, yTop + 0.12, sz, 0.82);
      }
    }

    // Detail perlengkapan dek di Boat Deck (di atas atap Tier 1, y = y0 + tierH)
    if (i === 1) {
      const boatDeckY = yBot + 0.14;
      const prev = tierInfo[0];
      // 3 rakit penolong (liferaft tabung putih) + rangka dudukan per sisi di koridor depan Boat Deck
      for (const side of [-1, 1]) {
        const rz = side * (prev.capWid / 2 - 0.68);
        for (let k = 0; k < 3; k++) {
          const lx = prev.capFront - 1.6 - k * 1.45;
          g.add(nm('liferaftCradle', at(rbox(0.85, 0.52, 0.68, M.darkSteel, BEVEL_PRESET.plate), lx, boatDeckY + 0.26, rz)));
          dummy.position.set(lx, boatDeckY + 0.78, rz);
          dummy.rotation.set(0, 0, Math.PI / 2);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          liferaftMats.push(dummy.matrix.clone());
        }
        // Kotak AHU/AC dek + kotak hidran pemadam merah di koridor samping
        g.add(nm('deckAhuUnit', at(rbox(1.9, 1.35, 1.15, M.steel, BEVEL_PRESET.steel), xCenter + 1.8 * scaleL, boatDeckY + 0.68, side * (t.wid / 2 + 0.62))));
      }
    }

    tierInfo.push({
      ...t,
      xFront,
      xBack,
      xCenter,
      yBot,
      yTop,
      capFront: capX + capLen / 2,
      capBack: capX - capLen / 2,
    });
  }

  // --- 2. Area Gedung Dekat Cerobong: Engine Casing Bertingkat Menyatu + Jembatan Dek + Provision Crane ---
  const t1 = tierInfo[0];
  const t2 = tierInfo[1];
  const t3 = tierInfo[2];

  // Casing Bawah (setinggi Tier 1..2, menempel rapat ke belakang Tier 1 & Tier 2 tanpa celah!)
  const casLoLen = 7.4 * scaleL;
  const casLoWid = beam * 0.28;
  const casLoFront = t2.xBack + 0.8; // overlap 0,8 m ke dalam Tier 2 → 100% menyatu!
  const casLoBack = casLoFront - casLoLen;
  const casLoX = (casLoFront + casLoBack) / 2;
  const casLoH = tierH * 2 + 0.08;

  g.add(nm('engineCasingLower', at(rbox(casLoLen, casLoH, casLoWid, mats.white, { bevel: 0.09, seg: 2 }), casLoX, y0 + casLoH / 2, 0)));

  // Dek pelat & pagar keliling di puncak Casing Bawah (= dek belakang Tier 2 / Boat Deck belakang)
  const aftDeckW = t1.capWid * 0.90;
  const aftDeckLen = casLoLen + 1.0;
  const aftDeckX = casLoX - 0.15;
  const aftDeckY = y0 + tierH;
  // Sambungkan pelat dek belakang di elevasi Boat Deck (y = y0 + tierH) mengitari sisi kiri-kanan Casing Bawah!
  const aftSideW = (aftDeckW - casLoWid) / 2;
  for (const side of [-1, 1]) {
    const zSide = side * (casLoWid / 2 + aftSideW / 2);
    g.add(nm('aftCasingDeck', at(rbox(aftDeckLen, 0.18, aftSideW, mats.deck, { bevel: 0.035, seg: 1 }), aftDeckX, aftDeckY + 0.05, zSide)));
    // 2 kolom penyangga sudut belakang dek menginjak langsung ke mainDeck (y0, celah = 0!)
    const zCol = side * (aftDeckW / 2 - 0.30);
    for (const cx of [casLoBack + 0.25, casLoX + 0.8]) {
      const col = ibeam(0.24, 0.24, tierH + 0.04, mats.white, { axis: 'y', flangeT: 0.035, webT: 0.045 });
      g.add(nm('aftDeckColumn', at(col, cx, y0 + tierH / 2, zCol)));
    }
    // Pagar pipa bulat di tepi luar & tepi belakang aftCasingDeck
    const rOuterZ = side * (aftDeckW / 2 - 0.14);
    addRail(t1.capBack + 0.14, rOuterZ, aftDeckX - aftDeckLen / 2 + 0.14, rOuterZ, aftDeckY + 0.12);
    addRail(aftDeckX - aftDeckLen / 2 + 0.14, rOuterZ, aftDeckX - aftDeckLen / 2 + 0.14, side * (casLoWid / 2 + 0.12), aftDeckY + 0.12);

    // Pintu ruang mesin / CO2 room di sisi kiri-kanan Casing Bawah + kotak saluran ventilasi udara!
    addWeathertightDoor(g, { x: casLoX - 0.6 * scaleL, yBot: y0, z: side * (casLoWid / 2), axis: side > 0 ? '+z' : '-z' }, mats);
    g.add(nm('engineVentTrunk', at(rbox(1.65, tierH * 1.45, 0.92, mats.white, { bevel: 0.05, seg: 1 }), casLoX + 1.1 * scaleL, y0 + tierH * 0.95, side * (casLoWid / 2 + 0.44))));
    addLouverPanel(g, { x: casLoX + 1.1 * scaleL, y: y0 + tierH * 1.32, z: side * (casLoWid / 2 + 0.92), w: 1.32, h: 1.05, axis: side > 0 ? '+z' : '-z', slats: 4 });

    // Derek Perbekalan Kapal (Provision Crane) di kanan-kiri dek belakang dekat cerobong (khas kapal curah!)
    const pCrane = buildProvisionCrane(side, mats);
    pCrane.position.set(casLoX - 0.6 * scaleL, aftDeckY + 0.14, side * (casLoWid / 2 + aftSideW * 0.56));
    g.add(pCrane);
  }

  // Casing Atas (naik dari y0 + tierH*2 sampai Funnel Deck = y0 + tierH*3.45, menyambung rapi ke Tier 3!)
  const casUpLen = 6.2 * scaleL;
  const casUpWid = beam * 0.21;
  const casUpFront = t3.xBack + 0.9; // menyambung langsung ke dinding belakang Tier 3 (0 celah!)
  const casUpBack = casUpFront - casUpLen;
  const casUpX = (casUpFront + casUpBack) / 2;
  const casUpBotY = y0 + tierH * 2;
  const casUpTopY = y0 + tierH * 3.45;
  const casUpH = casUpTopY - casUpBotY;

  g.add(nm('funnelCasing', at(rbox(casUpLen, casUpH, casUpWid, mats.white, { bevel: 0.09, seg: 2 }), casUpX, casUpBotY + casUpH / 2, 0)));

  // Kisi ventilasi kamar mesin atas berlapis bilah + kipas hisap silinder samping di kiri & kanan Casing Atas
  for (const side of [-1, 1]) {
    addLouverPanel(g, { x: casUpX - 0.2, y: casUpBotY + casUpH * 0.54, z: side * (casUpWid / 2 + 0.04), w: 3.3 * scaleL, h: 1.48, axis: side > 0 ? '+z' : '-z', slats: 5 });
    const exhaustFan = cyl(0.46, 0.52, 0.72, M.darkSteel, 12);
    exhaustFan.rotation.x = Math.PI / 2;
    g.add(nm('engineRoomFan', at(exhaustFan, casUpX - 1.9 * scaleL, casUpBotY + casUpH * 0.28, side * (casUpWid / 2 + 0.34))));
  }

  // Jembatan dek penghubung (casing bridge deck) di puncak Casing Bawah (y = y0 + tierH*2) mengitari Casing Atas!
  const midCasDeckY = casUpBotY;
  const midCasW = casLoWid + 0.6;
  const midCasL = casLoLen + 0.4;
  g.add(nm('funnelBridgeDeck', at(rbox(midCasL, 0.16, midCasW, mats.deck, { bevel: 0.035, seg: 1 }), casLoX, midCasDeckY + 0.04, 0)));
  // Pagar keliling di jembatan dek tengah sekitar Casing Atas
  const mcBack = casLoX - midCasL / 2 + 0.14;
  const mcFront = casLoX + midCasL / 2 - 0.14;
  const mcHalfW = midCasW / 2 - 0.14;
  addRail(mcBack, -mcHalfW, mcBack, +mcHalfW, midCasDeckY + 0.12);
  for (const side of [-1, 1]) {
    addRail(mcFront, side * mcHalfW, mcBack, side * mcHalfW, midCasDeckY + 0.12);
  }
  // Tangga servis dari Boat Deck (y0 + tierH) naik ke Casing Bridge Deck (y0 + tierH*2) di sisi kanan
  addRealStair(casLoBack + 0.4, aftDeckY + 0.12, casLoWid / 2 + 0.65, casLoFront - 1.2, midCasDeckY + 0.12, casLoWid / 2 + 0.65, 0.76);

  // Platform servis puncak cerobong (Funnel Deck, y = casUpTopY) ber-kisi baja (M.grating) & berpagar pipa keliling!
  const fnPlatL = casUpLen + 0.55;
  const fnPlatW = casUpWid + 0.55;
  g.add(nm('funnelServiceDeck', at(rbox(fnPlatL, 0.16, fnPlatW, M.grating, BEVEL_PRESET.steel), casUpX, casUpTopY + 0.06, 0)));
  const fpBack = casUpX - fnPlatL / 2 + 0.14;
  const fpFront = casUpX + fnPlatL / 2 - 0.14;
  const fpHalfW = fnPlatW / 2 - 0.14;
  addRail(fpBack, -fpHalfW, fpBack, +fpHalfW, casUpTopY + 0.14, 1.02, 'funnelDeckRail');
  addRail(fpFront, -fpHalfW, fpFront, +fpHalfW, casUpTopY + 0.14, 1.02, 'funnelDeckRail');
  for (const side of [-1, 1]) {
    addRail(fpFront, side * fpHalfW, fpBack, side * fpHalfW, casUpTopY + 0.14, 1.02, 'funnelDeckRail');
  }

  // --- 3. Cerobong Asap Aerodinamis + Silencer Belakang + 4 Pipa Knalpot Bertingkat ---
  const fnH = 8.4;
  const fnShape = new THREE.Shape();
  fnShape.moveTo(-2.35, 0);
  fnShape.lineTo(+2.35, 0);
  fnShape.lineTo(+1.25, fnH * 0.74);
  fnShape.lineTo(-2.75, fnH * 0.74);
  fnShape.closePath();

  const funnelG = new THREE.Group();
  funnelG.name = 'funnel';
  funnelG.position.set(casUpX - 0.1, casUpTopY + 0.06, 0);

  const fnMain = extrude(fnShape, 3.6, mats.topsides, { bevel: 0.14, bevelSegments: 2 });
  fnMain.position.z = -1.8;
  funnelG.add(nm('funnelBody', fnMain));

  // Pita identitas putih miring di badan cerobong
  const stripeShape = new THREE.Shape();
  stripeShape.moveTo(-2.50, fnH * 0.34);
  stripeShape.lineTo(+1.84, fnH * 0.34);
  stripeShape.lineTo(+1.62, fnH * 0.50);
  stripeShape.lineTo(-2.58, fnH * 0.50);
  stripeShape.closePath();
  const fnBand = extrude(stripeShape, 3.72, mats.white, { bevel: 0.03, bevelSegments: 1 });
  fnBand.position.z = -1.86;
  funnelG.add(nm('funnelStripe', fnBand));

  // Puncak cerobong baja gelap meruncing + boks silencer/scrubber belakang
  const capShape = new THREE.Shape();
  capShape.moveTo(-2.70, fnH * 0.72);
  capShape.lineTo(+1.20, fnH * 0.72);
  capShape.lineTo(+0.88, fnH * 0.94);
  capShape.lineTo(-2.82, fnH * 0.94);
  capShape.closePath();
  const fnTop = extrude(capShape, 3.2, M.darkSteel, { bevel: 0.10, bevelSegments: 2 });
  fnTop.position.z = -1.6;
  funnelG.add(nm('funnelCap', fnTop));

  // Boks belakang cerobong (exhaust scrubber/silencer trunk) + tangga inspeksi cerobong
  funnelG.add(nm('funnelSilencerBox', at(rbox(1.15, fnH * 0.66, 2.2, mats.white, { bevel: 0.06, seg: 1 }), -2.65, fnH * 0.33, 0)));
  // 2 pipa knalpot mesin induk besar + 2 pipa buang generator/boiler lebih ramping
  for (const ez of [-0.62, 0.62]) {
    funnelG.add(nm('exhaustPipe', at(cyl(0.36, 0.40, 1.55, M.castIron, 12), -0.95, fnH * 0.98, ez)));
  }
  for (const ez of [-0.42, 0.42]) {
    funnelG.add(nm('auxExhaustPipe', at(cyl(0.18, 0.20, 1.25, M.darkSteel, 10), -1.85, fnH * 0.96, ez)));
  }
  g.add(funnelG);

  // --- 4. Tingkat 5: Anjungan Navigasi Miring (±13°) + Catwalk Depan + Sayap Anjungan + Compass Deck ---
  const t4 = tierInfo[3];
  const brLen = 7.6 * scaleL;
  const brWid = beam * 0.46;
  const brH = 3.10;
  const brSlope = 0.68; // muka depan miring ke depan ±12,5° (anti-silau kaca kemudi 📐!)
  const brFrontBot = t4.xFront + 0.55;
  const brBack = brFrontBot - brLen;
  const brCenter = (brFrontBot + brBack) / 2;
  const yBrBot = t4.yTop + 0.08;
  const yBrTop = yBrBot + brH;

  // Profil samping badan anjungan dengan muka depan miring ke depan (extrude, bukan kotak tegak!)
  const brShape = new THREE.Shape();
  brShape.moveTo(brBack, yBrBot);
  brShape.lineTo(brFrontBot, yBrBot);
  brShape.lineTo(brFrontBot + brSlope, yBrTop);
  brShape.lineTo(brBack, yBrTop);
  brShape.closePath();
  const bridgeBox = extrude(brShape, brWid, mats.white, { bevel: 0.09, curveSegments: 4, bevelSegments: 2 });
  bridgeBox.geometry.translate(0, 0, -brWid / 2);
  g.add(nm('navigationBridge', bridgeBox));

  // Atap anjungan (compass deck) menjorok maju sebagai visor anti-silau di atas kaca miring
  const roofFront = brFrontBot + brSlope + 0.85;
  const roofBack = brBack - 0.35;
  const roofLen = roofFront - roofBack;
  const roofCenter = (roofFront + roofBack) / 2;
  const roofWid = brWid + 1.2;
  const brRoof = rbox(roofLen, 0.26, roofWid, mats.white, { bevel: 0.06, seg: 1 });
  g.add(nm('bridgeRoof', at(brRoof, roofCenter, yBrTop + 0.12, 0)));

  // Kaca pandang anjungan miring persis mengikuti sudut muka depan + kaca sudut samping (wrap-around R-ART-01)
  const brTilt = Math.atan2(brSlope, brH);
  const winBandW = brWid * 0.90;
  const winY = yBrBot + 1.82;
  const winX = brFrontBot + ((winY - yBrBot) / brH) * brSlope;
  const winFrame = rbox(0.20, 1.36, winBandW + 0.28, M.darkSteel, { bevel: 0.03, seg: 1 });
  winFrame.position.set(winX + 0.02, winY, 0);
  winFrame.rotation.z = -brTilt;
  g.add(nm('bridgeWindowFrame', winFrame));

  const winGlass = rbox(0.12, 1.14, winBandW, mats.glass, { bevel: 0, seg: 1 });
  winGlass.position.set(winX + 0.09, winY, 0);
  winGlass.rotation.z = -brTilt;
  g.add(nm('bridgeWindowGlass', winGlass));

  for (const f of [-0.36, -0.18, 0, 0.18, 0.36]) {
    const mull = rbox(0.14, 1.18, 0.11, M.darkSteel, BEVEL_PRESET.plate);
    mull.position.set(winX + 0.10, winY, f * winBandW);
    mull.rotation.z = -brTilt;
    g.add(nm('bridgeWindowFrame', mull));
  }
  // Kaca samping kiri & kanan anjungan (menerus dari kaca depan)
  for (const side of [-1, 1]) {
    g.add(nm('bridgeWindowFrame', at(rbox(2.8, 1.32, 0.16, M.darkSteel, BEVEL_PRESET.plate), brFrontBot - 1.1, winY, side * (brWid / 2 + 0.02))));
    g.add(nm('bridgeWindowGlass', at(rbox(2.55, 1.10, 0.10, mats.glass, { bevel: 0, seg: 1 }), brFrontBot - 1.1, winY, side * (brWid / 2 + 0.08))));
  }

  // Catwalk pembersih kaca depan anjungan (window-washing catwalk) ber-kisi baja & pagar pipa + siku konsol!
  const cwW = brWid + 0.2;
  const cwDepth = 0.85;
  const cwX = brFrontBot + cwDepth / 2 + 0.02;
  g.add(nm('bridgeFrontCatwalk', at(rbox(cwDepth, 0.10, cwW, M.grating, BEVEL_PRESET.plate), cwX, yBrBot + 0.06, 0)));
  addRail(brFrontBot + cwDepth - 0.06, -cwW / 2 + 0.1, brFrontBot + cwDepth - 0.06, +cwW / 2 - 0.1, yBrBot + 0.11, 0.98, 'bridgeCatwalkRail');
  for (const f of [-0.42, -0.14, 0.14, 0.42]) {
    const gz = f * cwW;
    const gus = gussetPlate(0.76, 0.72, 0.08, mats.white);
    gus.scale.y = -1;
    g.add(nm('bridgeCatwalkBracket', at(gus, brFrontBot - 0.04, yBrBot + 0.04, gz)));
  }

  // Sayap Anjungan (Bridge Wings) melebar ~92% beam + konsol manuver ujung + visor lampu navigasi + konsol gusset
  const wingSpanHalf = beam * 0.46;
  const wingLenX = 3.1;
  const wingCenterX = brFrontBot - 1.35;
  const wingInnerZ = brWid / 2;
  const wingExt = wingSpanHalf - wingInnerZ;
  const portLightMat = new THREE.MeshStandardMaterial({ color: 0xd92626, emissive: 0x881111, roughness: 0.25 });
  const stbdLightMat = new THREE.MeshStandardMaterial({ color: 0x1e9c4a, emissive: 0x0e662b, roughness: 0.25 });

  for (const side of [-1, 1]) {
    const zMid = side * (wingInnerZ + wingExt / 2);
    const wingFloor = rbox(wingLenX, 0.28, wingExt + 0.25, mats.white, { bevel: 0.05, seg: 1 });
    g.add(nm('bridgeWingFloor', at(wingFloor, wingCenterX, yBrBot + 0.14, zMid)));

    const dodgerFront = rbox(0.22, 1.25, wingExt + 0.12, mats.white, { bevel: 0.045, seg: 1 });
    g.add(nm('bridgeWingWall', at(dodgerFront, wingCenterX + wingLenX / 2 - 0.11, yBrBot + 0.72, zMid)));
    const dodgerEnd = rbox(wingLenX, 1.25, 0.22, mats.white, { bevel: 0.045, seg: 1 });
    g.add(nm('bridgeWingWall', at(dodgerEnd, wingCenterX, yBrBot + 0.72, side * (wingSpanHalf - 0.11))));

    // Konsol kontrol manuver kapal di ujung sayap anjungan (bridge wing control stand 📐!)
    const standZ = side * (wingSpanHalf - 0.78);
    g.add(nm('bridgeWingConsole', at(rbox(0.72, 1.12, 0.62, mats.white, BEVEL_PRESET.steel), wingCenterX + 0.55, yBrBot + 0.78, standZ)));
    g.add(nm('bridgeWingConsolePanel', at(rbox(0.54, 0.14, 0.50, M.darkSteel, BEVEL_PRESET.plate), wingCenterX + 0.58, yBrBot + 1.36, standZ)));

    // Lampu navigasi sisi (port = merah -Z, starboard = hijau +Z) + tudung pelindung (visor)
    const navX = wingCenterX + wingLenX / 2 + 0.15;
    const navZ = side * (wingSpanHalf - 0.32);
    g.add(nm('navSideLight', at(rbox(0.55, 0.36, 0.32, side < 0 ? portLightMat : stbdLightMat, { bevel: 0.035, seg: 1 }), navX, yBrBot + 1.15, navZ)));
    g.add(nm('navLightVisor', at(rbox(0.68, 0.08, 0.42, M.darkSteel, BEVEL_PRESET.plate), navX + 0.04, yBrBot + 1.38, navZ)));

    // Pagar pipa bulat belakang sayap
    const rxBack = wingCenterX - wingLenX / 2 + 0.08;
    addRail(rxBack, side * wingInnerZ, rxBack, side * wingSpanHalf, yBrBot + 0.12, 1.04, 'bridgeWingRail');

    // 2 konsol siku miring menancap kokoh ke dinding Tier 4 (R-MATE-02!)
    for (const ox of [-wingLenX * 0.34, wingLenX * 0.34]) {
      const topAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot + 0.06, side * (wingSpanHalf - 0.85));
      const wallAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot - 2.35, side * (wingInnerZ - 0.08));
      g.add(strutBetween(topAnchor, wallAnchor, 0.34, mats.white, 'bridgeWingBracket'));
    }
  }

  // --- 5. Compass Deck (Atap Anjungan): Pagar Keliling, Binnacle Kompas, Tiang Radar Tripod 2-Scanner, VSAT ---
  const mastBaseY = yBrTop + 0.25;
  // Pagar pipa bulat keliling penuh di atap anjungan
  const crFront = roofFront - 0.18;
  const crBack = roofBack + 0.18;
  const crHalfW = roofWid / 2 - 0.18;
  addRail(crFront, -crHalfW, crFront, +crHalfW, mastBaseY, 1.05, 'compassDeckRail');
  addRail(crBack, -crHalfW, crBack, +crHalfW, mastBaseY, 1.05, 'compassDeckRail');
  for (const side of [-1, 1]) {
    addRail(crFront, side * crHalfW, crBack, side * crHalfW, mastBaseY, 1.05, 'compassDeckRail');
  }

  // Kompas magnetik standar (magnetic compass binnacle) di tengah depan atap anjungan
  g.add(nm('compassBinnacle', at(cyl(0.24, 0.30, 1.18, mats.white, 12), roofFront - 1.25, mastBaseY + 0.59, 0)));
  g.add(nm('compassBinnacleDome', at(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), mats.bronze), roofFront - 1.25, mastBaseY + 1.22, 0)));

  // Tiang Radar Struktur Tripod + 2 Platform Scanner + 2 Scanner Berputar (S-Band & X-Band!)
  const mastX = brCenter - 0.25;
  const mastH = 10.6;
  g.add(nm('radarMastBase', at(rbox(1.8, 0.48, 1.8, mats.white, { bevel: 0.05, seg: 1 }), mastX, mastBaseY + 0.22, 0)));

  const mastPost = cyl(0.18, 0.36, mastH, mats.white, 12);
  mastPost.position.set(mastX - 0.35, mastBaseY + mastH / 2, 0);
  mastPost.rotation.z = 0.06;
  g.add(nm('radarMast', mastPost));

  // 3 kaki tripod penyangga tiang radar (2 samping + 1 belakang) + 2 platform servis scanner
  for (const sz of [-1, 1]) {
    g.add(strutBetween(
      new THREE.Vector3(mastX - 0.15, mastBaseY + 0.18, sz * 1.55),
      new THREE.Vector3(mastX - 0.28, mastBaseY + 5.2, sz * 0.18),
      0.13,
      mats.white,
      'radarMastBrace'
    ));
  }
  g.add(strutBetween(
    new THREE.Vector3(mastX - 1.85, mastBaseY + 0.18, 0),
    new THREE.Vector3(mastX - 0.42, mastBaseY + 5.2, 0),
    0.13,
    mats.white,
    'radarMastBrace'
  ));
  // 2 platform dudukan scanner & lampu tiang
  g.add(nm('radarMastPlatform', at(cyl(0.85, 0.85, 0.12, mats.white, 12), mastX - 0.35, mastBaseY + mastH * 0.54, 0)));
  g.add(nm('radarMastPlatform', at(cyl(0.55, 0.55, 0.10, mats.white, 12), mastX - 0.46, mastBaseY + mastH * 0.74, 0)));

  const yard1 = cyl(0.075, 0.075, 6.6, mats.white, 10);
  yard1.rotation.x = Math.PI / 2;
  g.add(nm('radarYard', at(yard1, mastX - 0.48, mastBaseY + mastH * 0.62, 0)));

  // 2 Kubah satelit VSAT putih + 2 antena cambuk komunikasi di compass deck
  const domeGeo = new THREE.SphereGeometry(0.68, 14, 10);
  for (const sz of [-1, 1]) {
    const dz = sz * (brWid * 0.32);
    g.add(nm('vsatPedestal', at(cyl(0.32, 0.40, 0.72, mats.white, 10), brCenter + 1.15, mastBaseY + 0.36, dz)));
    const dome = new THREE.Mesh(domeGeo, mats.white);
    dome.castShadow = true;
    dome.receiveShadow = true;
    g.add(nm('vsatDome', at(dome, brCenter + 1.15, mastBaseY + 1.05, dz)));
    // Antena komunikasi cambuk vertikal di sudut belakang atap
    g.add(nm('commAntenna', at(cyl(0.03, 0.055, 4.6, mats.white, 6), roofBack + 0.65, mastBaseY + 2.3, sz * (roofWid * 0.38))));
  }

  // Pivot scanner berputar (S-Band besar bawah + X-Band sedang atas ikut berputar bersama)
  const radarPivot = new THREE.Group();
  radarPivot.name = 'radarScannerPivot';
  radarPivot.position.set(mastX - 0.35, mastBaseY + mastH * 0.54, 0);
  radarPivot.add(nm('radarPedestal', at(cyl(0.18, 0.22, 0.55, mats.white, 10), 0, 0.28, 0)));
  radarPivot.add(nm('radarScanner', at(rbox(0.24, 0.16, 3.0, mats.white, { bevel: 0.03, seg: 1 }), 0, 0.60, 0)));
  // Scanner kedua (X-Band atas)
  radarPivot.add(nm('radarPedestal', at(cyl(0.14, 0.17, 0.44, mats.white, 10), -0.11, mastH * 0.20 + 0.22, 0)));
  radarPivot.add(nm('radarScanner', at(rbox(0.20, 0.13, 2.0, mats.white, { bevel: 0.025, seg: 1 }), -0.11, mastH * 0.20 + 0.48, 0)));
  mergeStaticByMaterial(radarPivot, 'radarScannerPivot');

  // --- 6. Sekoci Penyelamat (2 Opsi: 'freefall' di buritan atau 'davit' di sisi kiri-kanan) ---
  const orangeMat = paint('#d9521b', 0.42);
  if (lifeboatType === 'freefall') {
    const ffX = casLoBack - 3.9 * scaleL;
    const rampBaseY = y0;
    const rampH = 3.2;

    for (const ox of [-2.1, 2.1]) {
      for (const oz of [-1.28, 1.28]) {
        const hCol = ox < 0 ? rampH * 0.56 : rampH * 1.18;
        const col = rbox(0.32, hCol + 0.08, 0.32, M.darkSteel, { bevel: 0.035, seg: 1 });
        g.add(nm('lifeboatSkidPost', at(col, ffX + ox, rampBaseY + hCol / 2 - 0.02, oz)));
      }
    }
    const ramp = rbox(6.6, 0.28, 2.95, M.darkSteel, { bevel: 0.045, seg: 1 });
    ramp.position.set(ffX, rampBaseY + rampH * 0.88, 0);
    ramp.rotation.z = 0.54;
    g.add(nm('lifeboatLaunchRamp', ramp));

    for (const oz of [-1.25, 1.25]) {
      g.add(strutBetween(
        new THREE.Vector3(ffX + 2.6, rampBaseY, oz),
        new THREE.Vector3(ffX + 0.8, rampBaseY + 6.4, oz * 0.72),
        0.24,
        mats.white,
        'lifeboatRecoveryDavit'
      ));
    }
    g.add(pipeBetween(
      new THREE.Vector3(ffX + 0.8, rampBaseY + 6.4, -1.0),
      new THREE.Vector3(ffX + 0.8, rampBaseY + 6.4, +1.0),
      0.13,
      mats.white,
      'lifeboatRecoveryDavit',
      10
    ));

    const boatG = buildLifeboatCapsule(6.2, 1.85, 2.35, orangeMat, mats.glass);
    boatG.position.set(ffX + 0.15, rampBaseY + rampH * 0.88 + 1.02, 0);
    boatG.rotation.z = 0.54;
    g.add(boatG);
  } else {
    // 2 sekoci sisi di rangka gravity davit kokoh (di luar overhang koridor Tier 1, bebas dari provision crane belakang!)
    const lbX = t1.xCenter + 1.4 * scaleL;
    const lbBaseY = y0;
    const wallZ = t1.capWid / 2;
    const lbZOff = wallZ + 1.65;

    for (const side of [-1, 1]) {
      const zBoat = side * lbZOff;
      for (const ox of [-2.45, 2.45]) {
        const post = rbox(0.36, 4.5, 0.36, mats.white, { bevel: 0.035, seg: 1 });
        g.add(nm('lifeboatDavit', at(post, lbX + ox, lbBaseY + 2.22, side * (wallZ - 0.10))));
        const outerFoot = rbox(0.32, 2.2, 0.32, mats.white, { bevel: 0.035, seg: 1 });
        g.add(nm('lifeboatDavit', at(outerFoot, lbX + ox, lbBaseY + 1.08, zBoat)));
        g.add(strutBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 4.45, side * (wallZ - 0.10)),
          new THREE.Vector3(lbX + ox, lbBaseY + 5.25, zBoat),
          0.26,
          mats.white,
          'lifeboatDavitArm'
        ));
        g.add(strutBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 2.1, side * (wallZ - 0.10)),
          new THREE.Vector3(lbX + ox, lbBaseY + 2.2, zBoat),
          0.24,
          mats.white,
          'lifeboatCradle'
        ));
      }
      const boat = buildLifeboatCapsule(6.6, 1.9, 2.30, orangeMat, mats.glass);
      boat.position.set(lbX, lbBaseY + 3.25, zBoat);
      g.add(boat);
    }
  }

  mergeStaticByMaterial(g, 'superstructure', { recursive: true });

  // Tambahkan InstancedMesh untuk komponen berulang (tiang pagar, anak tangga kisi baja, tabung liferaft)
  if (railPostMats.length > 0) {
    g.add(makeInstanced(new THREE.CylinderGeometry(0.032, 0.032, 1.0, 6), mats.white, railPostMats, 'terraceRailPost'));
  }
  if (stairTreadMats.length > 0) {
    const treadGeo = applyBoxUV(new THREE.BoxGeometry(0.30, 0.05, 0.84), 0.55);
    g.add(makeInstanced(treadGeo, M.grating, stairTreadMats, 'exteriorStairTread'));
  }
  if (liferaftMats.length > 0) {
    g.add(makeInstanced(new THREE.CylinderGeometry(0.34, 0.34, 1.32, 10), mats.white, liferaftMats, 'liferaftCanister'));
  }

  g.add(radarPivot);

  return { group: g, radarPivot };
}
