// Submodul rumah anjungan & area cerobong (Revisi Diferensiasi Kelas & Anti-Bentrok Pintu/Tangga — 📐 REF-003, REF-005):
// - Perbedaan arsitektur per kelas kapal:
//   * Handysize (38k, Geared): 4 tingkat (3 akomodasi + anjungan), dinding depan tegak lurus (flush vertical),
//     engine casing ramping menyatu, 1 provision crane kanan belakang
//   * Supramax (63k, Geared): 5 tingkat kompak, lantai 1 maju + lantai 2-4 tegak lurus (minimal step),
//     engine casing kompak menyatu, 1 provision crane kanan belakang
//   * Panamax/Kamsarmax (82k, Gearless): 5 tingkat berundak sedang (moderately stepped), engine casing 2 tingkat
//     ber-swedged ribs + boks scrubber/silencer + 2 provision crane kiri-kanan
// - Tata letak zona bebas bentrok (diverifikasi doorClearanceOk & rearClearanceOk di qc-bulk-carrier.mjs):
//   * Pintu kedap cuaca di zona DEPAN dinding samping (ruang bukaan bebas >= 1,2 m dari tangga & jendela)
//   * Tangga luar nyata (2 stringer + anak tangga kisi + pagar ganda) khusus di zona BELAKANG koridor samping
//   * Saluran ventilasi kamar mesin di bagian depan casing; pintu ruang mesin & tangga servis belakang terpisah bersih
//   * Unit AHU di dek belakang casing (0 menutupi jendela); ramp sekoci free-fall diturunkan dari aftDeckBack (0 overlap!)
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

// Baris jendela berlapis (bingkai + ambang sill + kaca, R-ART-01) tepat pada pusat rentang (centerCoord).
function addWindowRow(parent, { count, span, y, faceCoord, centerCoord = 0, axis, w = 1.02, h = 0.80 }, mats) {
  if (count <= 0 || span < 0.2) return;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const pos = centerCoord + t * span;
    if (axis === '+x' || axis === '-x') {
      const s = axis === '+x' ? 1 : -1;
      parent.add(nm('cabinWindowFrame', at(rbox(0.12, h + 0.14, w + 0.14, M.darkSteel, BEVEL_PRESET.plate), faceCoord + s * 0.03, y, pos)));
      parent.add(nm('cabinWindowSill', at(rbox(0.18, 0.06, w + 0.22, mats.white, BEVEL_PRESET.plate), faceCoord + s * 0.05, y - h / 2 - 0.08, pos)));
      parent.add(nm('cabinWindowGlass', at(rbox(0.08, h, w, mats.glass, { bevel: 0, seg: 1 }), faceCoord + s * 0.07, y, pos)));
    } else {
      const s = axis === '+z' ? 1 : -1;
      parent.add(nm('cabinWindowFrame', at(rbox(w + 0.14, h + 0.14, 0.12, M.darkSteel, BEVEL_PRESET.plate), pos, y, faceCoord + s * 0.03)));
      parent.add(nm('cabinWindowSill', at(rbox(w + 0.22, 0.06, 0.18, mats.white, BEVEL_PRESET.plate), pos, y - h / 2 - 0.08, faceCoord + s * 0.05)));
      parent.add(nm('cabinWindowGlass', at(rbox(w, h, 0.08, mats.glass, { bevel: 0, seg: 1 }), pos, y, faceCoord + s * 0.07)));
    }
  }
}

// Pintu kedap cuaca maritim (weathertight door) + catat kotak ruang bukaan bebas untuk audit QC!
function addWeathertightDoor(parent, { x, yBot, z, axis, tag = 'door' }, mats, doorChecks) {
  const dw = 0.92;
  const dh = 1.98;
  const yMid = yBot + dh / 2 + 0.12; // coaming ambang pintu 12 cm
  if (axis === '+x' || axis === '-x') {
    const s = axis === '+x' ? 1 : -1;
    parent.add(nm('weathertightDoorFrame', at(rbox(0.12, dh + 0.14, dw + 0.14, M.darkSteel, BEVEL_PRESET.plate), x + s * 0.03, yMid, z)));
    parent.add(nm('weathertightDoor', at(rbox(0.08, dh, dw, mats.white, BEVEL_PRESET.plate), x + s * 0.06, yMid, z)));
    const ph = cyl(0.14, 0.14, 0.06, mats.glass, 10);
    ph.rotation.z = Math.PI / 2;
    parent.add(nm('doorPorthole', at(ph, x + s * 0.09, yMid + 0.42, z)));
    doorChecks.push({
      tag,
      min: [s > 0 ? x + 0.15 : x - 1.15, yBot + 0.15, z - 0.50],
      max: [s > 0 ? x + 1.15 : x - 0.15, yBot + 2.05, z + 0.50],
    });
  } else {
    const s = axis === '+z' ? 1 : -1;
    parent.add(nm('weathertightDoorFrame', at(rbox(dw + 0.14, dh + 0.14, 0.12, M.darkSteel, BEVEL_PRESET.plate), x, yMid, z + s * 0.03)));
    parent.add(nm('weathertightDoor', at(rbox(dw, dh, 0.08, mats.white, BEVEL_PRESET.plate), x, yMid, z + s * 0.06)));
    const ph = cyl(0.14, 0.14, 0.06, mats.glass, 10);
    ph.rotation.x = Math.PI / 2;
    parent.add(nm('doorPorthole', at(ph, x, yMid + 0.42, z + s * 0.09)));
    doorChecks.push({
      tag,
      min: [x - 0.50, yBot + 0.15, s > 0 ? z + 0.15 : z - 1.15],
      max: [x + 0.50, yBot + 2.05, s > 0 ? z + 1.15 : z - 0.15],
    });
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

// Alur tekan vertikal (swedged bulkhead ribs 📐) untuk dinding belakang & casing terpapar cuaca.
function addSwedgedWallRibs(parent, { xFace, yBot, h, wid, count = 5, mat }) {
  for (let i = 0; i < count; i++) {
    const f = count === 1 ? 0 : i / (count - 1) - 0.5;
    parent.add(nm('swedgedBulkheadRib', at(rbox(0.10, h - 0.28, 0.22, mat, BEVEL_PRESET.plate), xFace - 0.04, yBot + h / 2, f * (wid * 0.78))));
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

// Derek perbekalan kapal (provision crane 2–4t khas dek belakang dekat cerobong 📐).
function buildProvisionCrane(side, mats) {
  const cg = new THREE.Group();
  cg.name = side < 0 ? 'provisionCranePort' : 'provisionCraneStbd';

  cg.add(nm('provisionCraneBase', at(cyl(0.40, 0.48, 0.24, M.darkSteel, 12), 0, 0.12, 0)));
  cg.add(nm('provisionCranePedestal', at(cyl(0.30, 0.34, 2.8, mats.white, 12), 0, 1.50, 0)));
  cg.add(nm('provisionCraneHead', at(rbox(0.82, 0.88, 0.76, mats.crane, { bevel: 0.04, seg: 1 }), 0, 3.15, 0)));

  const aPt = new THREE.Vector3(0, 3.25, 0);
  const bPt = new THREE.Vector3(-1.3, 4.95, side * 3.6);
  cg.add(strutBetween(aPt, bPt, 0.22, mats.crane, 'provisionCraneBoom'));
  cg.add(pipeBetween(new THREE.Vector3(0, 2.25, side * 0.26), new THREE.Vector3(-0.58, 3.90, side * 1.55), 0.08, M.steel, 'provisionCraneCylinder', 8));
  cg.add(pipeBetween(bPt, new THREE.Vector3(bPt.x, bPt.y - 2.1, bPt.z), 0.030, M.castIron, 'provisionCraneWire', 6));
  cg.add(nm('provisionCraneHook', at(rbox(0.24, 0.34, 0.20, M.safetyYel, BEVEL_PRESET.steel), bPt.x, bPt.y - 2.25, bPt.z)));
  return cg;
}

export function buildSuperstructure(spec, lifeboatType, mats) {
  const g = new THREE.Group();
  g.name = 'superstructure';

  const { loa, beam, depth, superMaxX, craneCount } = spec;
  const isHandy = loa < 190;
  const isSupra = loa >= 190 && loa < 215;
  const isPanamax = loa >= 215;

  const y0 = depth;
  const tierH = 2.85;
  const scaleL = loa / 229.0;

  // Kolektor InstancedMesh & metadata audit QC (anti-pintu-terhalang & anti-tabrakan belakang!)
  const railPostMats = [];
  const stairTreadMats = [];
  const liferaftMats = [];
  const doorChecks = [];
  const obstacleBoxes = []; // kotak penghalang nyata: tangga, saluran ventilasi, AHU
  const dummy = new THREE.Object3D();

  const recordBox = (tag, min, max) => obstacleBoxes.push({ tag, min, max });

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
  const addRealStair = (x0, y0s, z0, x1, y1s, z1, stairW = 0.82, tag = 'exteriorStair') => {
    const dx = x1 - x0;
    const dy = y1s - y0s;
    const dz = z1 - z0;
    const hLen = Math.hypot(dx, dz) || 1;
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

    recordBox(
      tag,
      [Math.min(x0, x1) - Math.abs(px) - 0.08, Math.min(y0s, y1s), Math.min(z0, z1) - Math.abs(pz) - 0.08],
      [Math.max(x0, x1) + Math.abs(px) + 0.08, Math.max(y0s, y1s) + 1.05, Math.max(z0, z1) + Math.abs(pz) + 0.08]
    );
  };

  // --- 1. Konfigurasi Profil Gedung Akomodasi per Kelas Kapal (📐 REF-003 & REF-005) ---
  // * Handysize (38k): 3 lantai akomodasi + anjungan (4 tingkat total), dinding depan FLUSH VERTICAL (dxFront = 0)
  // * Supramax (63k): 4 lantai akomodasi + anjungan (5 tingkat kompak), Tier 2-4 FLUSH VERTICAL (1 undakan di Tier 1)
  // * Panamax (82k): 4 lantai akomodasi + anjungan (5 tingkat), dinding depan MODERATELY STEPPED (berundak sedang)
  const tiers = isHandy
    ? [
        { name: 'accommodationTier1', len: 14.2, wid: beam * 0.62, capWid: beam * 0.70, dxFront: 0.0 },
        { name: 'accommodationTier2', len: 13.6, wid: beam * 0.56, capWid: beam * 0.60, dxFront: 0.0 },
        { name: 'accommodationTier3', len: 12.6, wid: beam * 0.50, capWid: beam * 0.54, dxFront: 0.0 },
      ]
    : isSupra
      ? [
          { name: 'accommodationTier1', len: 16.4, wid: beam * 0.64, capWid: beam * 0.72, dxFront: 0.0 },
          { name: 'accommodationTier2', len: 14.4, wid: beam * 0.56, capWid: beam * 0.60, dxFront: -1.1 },
          { name: 'accommodationTier3', len: 13.4, wid: beam * 0.52, capWid: beam * 0.56, dxFront: -1.1 },
          { name: 'accommodationTier4', len: 12.2, wid: beam * 0.48, capWid: beam * 0.52, dxFront: -1.1 },
        ]
      : [
          { name: 'accommodationTier1', len: 18.6, wid: beam * 0.64, capWid: beam * 0.72, dxFront: 0.0 },
          { name: 'accommodationTier2', len: 15.8, wid: beam * 0.56, capWid: beam * 0.60, dxFront: -1.4 },
          { name: 'accommodationTier3', len: 13.4, wid: beam * 0.50, capWid: beam * 0.54, dxFront: -2.6 },
          { name: 'accommodationTier4', len: 11.2, wid: beam * 0.46, capWid: beam * 0.50, dxFront: -3.6 },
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

    // Pelat dek teras atas tiap tingkat (bila lantai atas flush di muka depan, bibir depan dibuat tipis rapi)
    const nextStepsBack = i + 1 < tiers.length ? (t.dxFront - tiers[i + 1].dxFront) : 1.0;
    const frontOverhang = i === 0 ? (nextStepsBack > 0.4 ? 0.65 : 0.25) : (nextStepsBack > 0.4 ? 0.25 : 0.14);
    const capFront = xFront + frontOverhang;
    const capBack = xBack - 0.22;
    const capLen = capFront - capBack;
    const capX = (capFront + capBack) / 2;

    g.add(nm('accommodationDeckCap', at(rbox(capLen, 0.18, t.capWid, mats.deck, { bevel: 0.045, seg: 1 }), capX, yTop + 0.05, 0)));
    g.add(nm('deckDripEdge', at(rbox(0.10, 0.20, t.capWid + 0.04, mats.white, BEVEL_PRESET.steel), capFront, yTop + 0.05, 0)));

    // Khusus Tier 1 (Main Deck House): kolom penyangga koridor samping + rusuk penahan ombak depan!
    if (i === 0) {
      for (const side of [-1, 1]) {
        const zCol = side * (t.capWid / 2 - 0.24);
        for (const f of [-0.44, -0.14, 0.16, 0.46]) {
          const cx = capX + f * capLen;
          const col = ibeam(0.24, 0.24, tierH + 0.04, mats.white, { axis: 'y', flangeT: 0.035, webT: 0.045 });
          g.add(nm('tierSupportColumn', at(col, cx, y0 + tierH / 2, zCol)));
        }
      }
      for (const f of [-0.42, -0.14, 0.14, 0.42]) {
        g.add(nm('frontBulkheadStiffener', at(rbox(0.20, tierH - 0.14, 0.16, mats.white, BEVEL_PRESET.steel), xFront + 0.08, yMid, f * t.wid)));
      }
    }

    // Jendela depan (+X) dengan ambang sill
    addWindowRow(g, {
      count: Math.max(4, Math.round(t.wid / 2.7)),
      span: t.wid * 0.74,
      y: yMid + 0.26,
      faceCoord: xFront,
      centerCoord: 0,
      axis: '+x',
    }, mats);

    // --- TATA LETAK ZONA SAMPING BEBAS BENTROK (Pintu di depan, Jendela di tengah, Tangga di belakang!) ---
    // Pintu kedap cuaca: ditaruh di zona DEPAN dinding samping (ruang bebas >= 1,2 m dari jendela & jauh dari tangga!)
    const doorX = xFront - 1.85;
    for (const side of [-1, 1]) {
      addWeathertightDoor(
        g,
        { x: doorX, yBot, z: side * (t.wid / 2), axis: side > 0 ? '+z' : '-z', tag: `${t.name}_${side > 0 ? 'stbd' : 'port'}` },
        mats,
        doorChecks
      );
    }

    // Jendela samping: mulai bersih 1,6 m di belakang pintu hingga 3,5 m di depan tepi belakang (bebas pintu & tangga!)
    const winSideMaxX = doorX - 1.65;
    const winSideMinX = xBack + (i === 0 ? 1.8 : 3.55);
    const winSideSpan = Math.max(0, winSideMaxX - winSideMinX);
    const sideWinCount = winSideSpan >= 1.5 ? Math.max(2, Math.min(4, Math.round(winSideSpan / 2.4) + 1)) : (winSideSpan >= 0.4 ? 1 : 0);
    for (const ax of ['-z', '+z']) {
      addWindowRow(g, {
        count: sideWinCount,
        span: Math.max(0.25, winSideSpan),
        y: yMid + 0.26,
        faceCoord: (ax === '+z' ? 1 : -1) * (t.wid / 2),
        centerCoord: (winSideMinX + winSideMaxX) / 2,
        axis: ax,
      }, mats);
    }

    // Jendela belakang kanan-kiri engine casing (di luar lebar casing!)
    if (i >= 1) {
      for (const side of [-1, 1]) {
        addWindowRow(g, {
          count: 2,
          span: 1.9,
          y: yMid + 0.26,
          faceCoord: xBack,
          centerCoord: side * (t.wid * 0.36),
          axis: '-x',
          w: 0.85,
        }, mats);
      }
    }

    // Pagar keliling di atas dek lantai sebelumnya + Tangga Luar di zona BELAKANG (100% terpisah dari pintu depan!)
    if (i > 0) {
      const prev = tierInfo[i - 1];
      const railY = yBot + 0.12;
      const rFront = prev.capFront - 0.14;
      const rBack = prev.capBack + 0.14;
      const rHalfW = prev.capWid / 2 - 0.14;

      // Pagar depan hanya dipasang bila ada teras depan terbuka (bukan dinding flush vertical!)
      if (rFront - xFront > 0.35) {
        addRail(rFront, -rHalfW, rFront, +rHalfW, railY);
      }
      // Pagar kiri & kanan penuh sepanjang teras samping!
      for (const side of [-1, 1]) {
        const rz = side * rHalfW;
        addRail(Math.min(rFront, xFront + 0.20), rz, rBack, rz, railY);
      }

      // Tangga luar nyata 2-stringer di zona BELAKANG [xBack + 0,35 .. xBack + 2,85] — berjarak > 5–9 m dari pintu depan!
      const stLen = Math.min(2.65, Math.max(2.1, t.len * 0.22));
      for (const side of [-1, 1]) {
        const sz = side * (t.wid / 2 + 0.62);
        addRealStair(xBack + 0.35, yBot + 0.12, sz, xBack + 0.35 + stLen, yTop + 0.12, sz, 0.78, `stair_${t.name}_${side > 0 ? 'stbd' : 'port'}`);
      }
    }

    // Rakit penolong (liferaft) di koridor luar Boat Deck (di depan, dekat tepi pagar luar — bebas dari pintu & jendela!)
    if (i === 1) {
      const boatDeckY = yBot + 0.14;
      const prev = tierInfo[0];
      for (const side of [-1, 1]) {
        const rz = side * (prev.capWid / 2 - 0.56);
        for (let k = 0; k < 3; k++) {
          const lx = prev.capFront - 1.4 - k * 1.45;
          g.add(nm('liferaftCradle', at(rbox(0.82, 0.50, 0.64, M.darkSteel, BEVEL_PRESET.plate), lx, boatDeckY + 0.25, rz)));
          dummy.position.set(lx, boatDeckY + 0.74, rz);
          dummy.rotation.set(0, 0, Math.PI / 2);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          liferaftMats.push(dummy.matrix.clone());
        }
      }
    }

    tierInfo.push({ ...t, xFront, xBack, xCenter, yBot, yTop, capFront, capBack });
  }

  // --- 2. Area Gedung Dekat Cerobong: Engine Casing, Swedged Ribs, Ventilasi, AHU, & Provision Crane ---
  const t1 = tierInfo[0];
  const t2 = tierInfo[1];
  const tTopAcc = tierInfo[tierInfo.length - 1];

  // Ukuran engine casing menyesuaikan kelas kapal (ramping di Handysize/Supramax, masif 2 tingkat di Panamax 📐)
  const casLoLen = isHandy ? 5.2 : isSupra ? 5.8 : 7.0;
  const casLoWid = beam * (isHandy ? 0.25 : isSupra ? 0.26 : 0.28);
  const casLoFront = t2.xBack + 0.75; // menyatu rapat ke belakang Tier 2 (0 celah!)
  const casLoBack = casLoFront - casLoLen;
  const casLoX = (casLoFront + casLoBack) / 2;
  const casLoH = tierH * 2 + 0.08;

  g.add(nm('engineCasingLower', at(rbox(casLoLen, casLoH, casLoWid, mats.white, { bevel: 0.09, seg: 2 }), casLoX, y0 + casLoH / 2, 0)));
  // Dinding belakang casing memakai konstruksi swedged/corrugated vertikal (📐 beda dari dinding kabin!)
  addSwedgedWallRibs(g, { xFace: casLoBack, yBot: y0, h: casLoH, wid: casLoWid, count: isPanamax ? 5 : 4, mat: mats.white });

  // Dek belakang (Boat Deck belakang, y = y0 + tierH) mengitari sisi kiri-kanan Engine Casing Bawah
  const aftDeckW = t1.capWid * 0.90;
  const aftDeckFront = t1.capBack + 0.25;
  const aftDeckBack = casLoBack - 0.35;
  const aftDeckLen = aftDeckFront - aftDeckBack;
  const aftDeckX = (aftDeckFront + aftDeckBack) / 2;
  const aftDeckY = y0 + tierH;
  const aftSideW = (aftDeckW - casLoWid) / 2;

  for (const side of [-1, 1]) {
    const zSide = side * (casLoWid / 2 + aftSideW / 2);
    g.add(nm('aftCasingDeck', at(rbox(aftDeckLen, 0.18, aftSideW, mats.deck, { bevel: 0.035, seg: 1 }), aftDeckX, aftDeckY + 0.05, zSide)));
    const zCol = side * (aftDeckW / 2 - 0.30);
    for (const cx of [aftDeckBack + 0.35, casLoX + 0.6]) {
      const col = ibeam(0.24, 0.24, tierH + 0.04, mats.white, { axis: 'y', flangeT: 0.035, webT: 0.045 });
      g.add(nm('aftDeckColumn', at(col, cx, y0 + tierH / 2, zCol)));
    }
    const rOuterZ = side * (aftDeckW / 2 - 0.14);
    addRail(t1.capBack + 0.14, rOuterZ, aftDeckBack + 0.14, rOuterZ, aftDeckY + 0.12);
    addRail(aftDeckBack + 0.14, rOuterZ, aftDeckBack + 0.14, side * (casLoWid / 2 + 0.12), aftDeckY + 0.12);

    // Pintu ruang mesin / CO2 room di zona BELAKANG lantai 1 (y = y0), terpisah bersih >= 1,4 m dari saluran ventilasi depan!
    const doorErX = casLoBack + 1.25;
    addWeathertightDoor(
      g,
      { x: doorErX, yBot: y0, z: side * (casLoWid / 2), axis: side > 0 ? '+z' : '-z', tag: `engineRoom_${side > 0 ? 'stbd' : 'port'}` },
      mats,
      doorChecks
    );

    // Kotak saluran ventilasi (engineVentTrunk) di zona DEPAN casing (di depan pintu ruang mesin & di depan tangga servis!)
    const vtLen = 1.45;
    const vtDepth = 0.84;
    const vtX = casLoFront - 1.15;
    const vtH = tierH * 1.42;
    g.add(nm('engineVentTrunk', at(rbox(vtLen, vtH, vtDepth, mats.white, { bevel: 0.045, seg: 1 }), vtX, y0 + tierH * 0.92, side * (casLoWid / 2 + vtDepth / 2))));
    addLouverPanel(g, { x: vtX, y: y0 + tierH * 1.30, z: side * (casLoWid / 2 + vtDepth + 0.02), w: vtLen - 0.28, h: 1.02, axis: side > 0 ? '+z' : '-z', slats: 4 });
    recordBox(
      `ventTrunk_${side > 0 ? 'stbd' : 'port'}`,
      [vtX - vtLen / 2, y0 + 0.2, side > 0 ? casLoWid / 2 : -(casLoWid / 2 + vtDepth)],
      [vtX + vtLen / 2, y0 + tierH * 0.92 + vtH / 2, side > 0 ? casLoWid / 2 + vtDepth : -casLoWid / 2]
    );

    // Unit AHU/AC dek ditaruh di belakang dek samping casing (0 menutupi jendela kabin!)
    if (side < 0) {
      const ahuX = casLoBack + 1.5;
      const ahuZ = side * (casLoWid / 2 + 1.15);
      g.add(nm('deckAhuUnit', at(rbox(1.75, 1.28, 1.05, M.steel, BEVEL_PRESET.steel), ahuX, aftDeckY + 0.14 + 0.64, ahuZ)));
      recordBox('deckAhuUnit', [ahuX - 0.88, aftDeckY + 0.14, ahuZ - 0.53], [ahuX + 0.88, aftDeckY + 1.42, ahuZ + 0.53]);
    }

    // Derek Perbekalan Kapal (Provision Crane): 2 unit kiri-kanan di Panamax (gearless), 1 unit kanan di Supramax/Handysize (geared 📐)
    if (isPanamax || side > 0) {
      const pCrane = buildProvisionCrane(side, mats);
      pCrane.position.set(casLoBack + 1.35, aftDeckY + 0.14, side * (casLoWid / 2 + aftSideW * 0.64));
      g.add(pCrane);
    }
  }

  // Casing Atas (naik ke Funnel Deck; menyambung ke dinding belakang Tier 3 pada Panamax/Supramax atau Tier 3 pada Handysize)
  const casUpLen = isHandy ? 4.6 : isSupra ? 5.2 : 6.0;
  const casUpWid = beam * (isHandy ? 0.19 : 0.21);
  const tRefUpper = tierInfo[Math.min(2, tierInfo.length - 1)];
  const casUpFront = tRefUpper.xBack + 0.85;
  const casUpBack = casUpFront - casUpLen;
  const casUpX = (casUpFront + casUpBack) / 2;
  const casUpBotY = y0 + tierH * 2;
  const casUpTopY = y0 + tierH * (isHandy ? 2.95 : 3.45);
  const casUpH = casUpTopY - casUpBotY;

  g.add(nm('funnelCasing', at(rbox(casUpLen, casUpH, casUpWid, mats.white, { bevel: 0.09, seg: 2 }), casUpX, casUpBotY + casUpH / 2, 0)));
  addSwedgedWallRibs(g, { xFace: casUpBack, yBot: casUpBotY, h: casUpH, wid: casUpWid, count: 4, mat: mats.white });

  // Kisi ventilasi kamar mesin atas berlapis + kipas hisap silinder samping
  for (const side of [-1, 1]) {
    addLouverPanel(g, { x: casUpX - 0.1, y: casUpBotY + casUpH * 0.54, z: side * (casUpWid / 2 + 0.04), w: Math.min(3.1, casUpLen * 0.58), h: 1.38, axis: side > 0 ? '+z' : '-z', slats: 4 });
    const exhaustFan = cyl(0.42, 0.48, 0.68, M.darkSteel, 12);
    exhaustFan.rotation.x = Math.PI / 2;
    g.add(nm('engineRoomFan', at(exhaustFan, casUpX - casUpLen * 0.34, casUpBotY + casUpH * 0.28, side * (casUpWid / 2 + 0.32))));
  }

  // Jembatan dek penghubung (puncak Casing Bawah, y = y0 + tierH*2) + pagar keliling + tangga servis belakang BERSIH dari ventTrunk!
  const midCasDeckY = casUpBotY;
  const midCasW = casLoWid + 0.55;
  const midCasL = casLoLen + 0.35;
  g.add(nm('funnelBridgeDeck', at(rbox(midCasL, 0.16, midCasW, mats.deck, { bevel: 0.035, seg: 1 }), casLoX, midCasDeckY + 0.04, 0)));
  const mcBack = casLoX - midCasL / 2 + 0.14;
  const mcFront = casLoX + midCasL / 2 - 0.14;
  const mcHalfW = midCasW / 2 - 0.14;
  addRail(mcBack, -mcHalfW, mcBack, +mcHalfW, midCasDeckY + 0.12);
  for (const side of [-1, 1]) {
    addRail(mcFront, side * mcHalfW, mcBack, side * mcHalfW, midCasDeckY + 0.12);
  }
  // Tangga servis naik dari aftCasingDeck (y0+tierH) ke funnelBridgeDeck (y0+tierH*2) di sisi kanan belakang,
  // BERHENTI bersih di belakang engineVentTrunk (casLoFront - 1,15 - 0,725 = casLoFront - 1,88)!
  const rearStStart = casLoBack + 0.30;
  const rearStEnd = Math.min(casLoFront - 2.15, rearStStart + 2.45);
  addRealStair(rearStStart, aftDeckY + 0.12, casLoWid / 2 + 0.62, rearStEnd, midCasDeckY + 0.12, casLoWid / 2 + 0.62, 0.74, 'rearServiceStair');

  // Platform servis puncak cerobong (Funnel Deck, y = casUpTopY) ber-kisi baja (M.grating) & berpagar keliling!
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

  // --- 3. Cerobong Asap Aerodinamis + Scrubber/Silencer (Panamax) + 4 Pipa Knalpot ---
  const fnH = isHandy ? 6.8 : isSupra ? 7.6 : 8.4;
  const fnScale = isHandy ? 0.84 : isSupra ? 0.92 : 1.0;
  const fnShape = new THREE.Shape();
  fnShape.moveTo(-2.30 * fnScale, 0);
  fnShape.lineTo(+2.30 * fnScale, 0);
  fnShape.lineTo(+1.20 * fnScale, fnH * 0.74);
  fnShape.lineTo(-2.70 * fnScale, fnH * 0.74);
  fnShape.closePath();

  const funnelG = new THREE.Group();
  funnelG.name = 'funnel';
  funnelG.position.set(casUpX - 0.05, casUpTopY + 0.06, 0);

  const fnDepth = 3.5 * fnScale;
  const fnMain = extrude(fnShape, fnDepth, mats.topsides, { bevel: 0.13, bevelSegments: 2 });
  fnMain.position.z = -fnDepth / 2;
  funnelG.add(nm('funnelBody', fnMain));

  const stripeShape = new THREE.Shape();
  stripeShape.moveTo(-2.45 * fnScale, fnH * 0.34);
  stripeShape.lineTo(+1.80 * fnScale, fnH * 0.34);
  stripeShape.lineTo(+1.58 * fnScale, fnH * 0.50);
  stripeShape.lineTo(-2.53 * fnScale, fnH * 0.50);
  stripeShape.closePath();
  const fnBand = extrude(stripeShape, fnDepth + 0.12, mats.white, { bevel: 0.03, bevelSegments: 1 });
  fnBand.position.z = -(fnDepth + 0.12) / 2;
  funnelG.add(nm('funnelStripe', fnBand));

  const capShape = new THREE.Shape();
  capShape.moveTo(-2.65 * fnScale, fnH * 0.72);
  capShape.lineTo(+1.15 * fnScale, fnH * 0.72);
  capShape.lineTo(+0.85 * fnScale, fnH * 0.94);
  capShape.lineTo(-2.77 * fnScale, fnH * 0.94);
  capShape.closePath();
  const fnTop = extrude(capShape, fnDepth - 0.35, M.darkSteel, { bevel: 0.09, bevelSegments: 2 });
  fnTop.position.z = -(fnDepth - 0.35) / 2;
  funnelG.add(nm('funnelCap', fnTop));

  // Boks scrubber/silencer belakang cerobong (lebih besar khas Panamax/Kamsarmax modern 📐)
  if (!isHandy) {
    funnelG.add(nm('funnelSilencerBox', at(rbox(1.10 * fnScale, fnH * 0.66, 2.1 * fnScale, mats.white, { bevel: 0.06, seg: 1 }), -2.58 * fnScale, fnH * 0.33, 0)));
  }
  for (const ez of [-0.58 * fnScale, 0.58 * fnScale]) {
    funnelG.add(nm('exhaustPipe', at(cyl(0.34 * fnScale, 0.38 * fnScale, 1.45, M.castIron, 12), -0.92 * fnScale, fnH * 0.98, ez)));
  }
  for (const ez of [-0.38 * fnScale, 0.38 * fnScale]) {
    funnelG.add(nm('auxExhaustPipe', at(cyl(0.16 * fnScale, 0.18 * fnScale, 1.18, M.darkSteel, 10), -1.78 * fnScale, fnH * 0.96, ez)));
  }
  g.add(funnelG);

  // --- 4. Anjungan Navigasi Miring (±13°) + Catwalk Depan + Sayap Anjungan + Compass Deck ---
  const brLen = (isHandy ? 6.8 : 7.5) * Math.min(1, scaleL + 0.08);
  const brWid = tTopAcc.wid;
  const brH = 3.10;
  const brSlope = 0.68;
  const brFrontBot = tTopAcc.xFront + (isPanamax ? 0.55 : 0.25);
  const brBack = brFrontBot - brLen;
  const brCenter = (brFrontBot + brBack) / 2;
  const yBrBot = tTopAcc.yTop + 0.08;
  const yBrTop = yBrBot + brH;

  const brShape = new THREE.Shape();
  brShape.moveTo(brBack, yBrBot);
  brShape.lineTo(brFrontBot, yBrBot);
  brShape.lineTo(brFrontBot + brSlope, yBrTop);
  brShape.lineTo(brBack, yBrTop);
  brShape.closePath();
  const bridgeBox = extrude(brShape, brWid, mats.white, { bevel: 0.09, curveSegments: 4, bevelSegments: 2 });
  bridgeBox.geometry.translate(0, 0, -brWid / 2);
  g.add(nm('navigationBridge', bridgeBox));

  const roofFront = brFrontBot + brSlope + 0.85;
  const roofBack = brBack - 0.35;
  const roofLen = roofFront - roofBack;
  const roofCenter = (roofFront + roofBack) / 2;
  const roofWid = brWid + 1.2;
  g.add(nm('bridgeRoof', at(rbox(roofLen, 0.26, roofWid, mats.white, { bevel: 0.06, seg: 1 }), roofCenter, yBrTop + 0.12, 0)));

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
  for (const side of [-1, 1]) {
    g.add(nm('bridgeWindowFrame', at(rbox(2.8, 1.32, 0.16, M.darkSteel, BEVEL_PRESET.plate), brFrontBot - 1.1, winY, side * (brWid / 2 + 0.02))));
    g.add(nm('bridgeWindowGlass', at(rbox(2.55, 1.10, 0.10, mats.glass, { bevel: 0, seg: 1 }), brFrontBot - 1.1, winY, side * (brWid / 2 + 0.08))));
  }

  // Catwalk pembersih kaca depan anjungan
  const cwW = brWid + 0.2;
  const cwDepth = 0.85;
  const cwX = brFrontBot + cwDepth / 2 + 0.02;
  g.add(nm('bridgeFrontCatwalk', at(rbox(cwDepth, 0.10, cwW, M.grating, BEVEL_PRESET.plate), cwX, yBrBot + 0.06, 0)));
  addRail(brFrontBot + cwDepth - 0.06, -cwW / 2 + 0.1, brFrontBot + cwDepth - 0.06, +cwW / 2 - 0.1, yBrBot + 0.11, 0.98, 'bridgeCatwalkRail');
  for (const f of [-0.42, -0.14, 0.14, 0.42]) {
    const gus = gussetPlate(0.76, 0.72, 0.08, mats.white);
    gus.scale.y = -1;
    g.add(nm('bridgeCatwalkBracket', at(gus, brFrontBot - 0.04, yBrBot + 0.04, f * cwW)));
  }

  // Sayap Anjungan (Bridge Wings): Panamax tepat di dalam batas kunci 32,26 m; Geared (Handy/Supra) lebar memantau crane!
  const wingSpanHalf = beam * (isPanamax ? 0.47 : 0.49);
  const wingLenX = 3.1;
  const wingCenterX = brFrontBot - 1.35;
  const wingInnerZ = brWid / 2;
  const wingExt = wingSpanHalf - wingInnerZ;
  const portLightMat = new THREE.MeshStandardMaterial({ color: 0xd92626, emissive: 0x881111, roughness: 0.25 });
  const stbdLightMat = new THREE.MeshStandardMaterial({ color: 0x1e9c4a, emissive: 0x0e662b, roughness: 0.25 });

  for (const side of [-1, 1]) {
    const zMid = side * (wingInnerZ + wingExt / 2);
    g.add(nm('bridgeWingFloor', at(rbox(wingLenX, 0.28, wingExt + 0.25, mats.white, { bevel: 0.05, seg: 1 }), wingCenterX, yBrBot + 0.14, zMid)));
    g.add(nm('bridgeWingWall', at(rbox(0.22, 1.25, wingExt + 0.12, mats.white, { bevel: 0.045, seg: 1 }), wingCenterX + wingLenX / 2 - 0.11, yBrBot + 0.72, zMid)));
    g.add(nm('bridgeWingWall', at(rbox(wingLenX, 1.25, 0.22, mats.white, { bevel: 0.045, seg: 1 }), wingCenterX, yBrBot + 0.72, side * (wingSpanHalf - 0.11))));

    const standZ = side * (wingSpanHalf - 0.78);
    g.add(nm('bridgeWingConsole', at(rbox(0.72, 1.12, 0.62, mats.white, BEVEL_PRESET.steel), wingCenterX + 0.55, yBrBot + 0.78, standZ)));
    g.add(nm('bridgeWingConsolePanel', at(rbox(0.54, 0.14, 0.50, M.darkSteel, BEVEL_PRESET.plate), wingCenterX + 0.58, yBrBot + 1.36, standZ)));

    const navX = wingCenterX + wingLenX / 2 + 0.15;
    const navZ = side * (wingSpanHalf - 0.32);
    g.add(nm('navSideLight', at(rbox(0.55, 0.36, 0.32, side < 0 ? portLightMat : stbdLightMat, { bevel: 0.035, seg: 1 }), navX, yBrBot + 1.15, navZ)));
    g.add(nm('navLightVisor', at(rbox(0.68, 0.08, 0.42, M.darkSteel, BEVEL_PRESET.plate), navX + 0.04, yBrBot + 1.38, navZ)));

    const rxBack = wingCenterX - wingLenX / 2 + 0.08;
    addRail(rxBack, side * wingInnerZ, rxBack, side * wingSpanHalf, yBrBot + 0.12, 1.04, 'bridgeWingRail');

    for (const ox of [-wingLenX * 0.34, wingLenX * 0.34]) {
      const topAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot + 0.06, side * (wingSpanHalf - 0.85));
      const wallAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot - 2.35, side * (wingInnerZ - 0.08));
      g.add(strutBetween(topAnchor, wallAnchor, 0.34, mats.white, 'bridgeWingBracket'));
    }
  }

  // --- 5. Compass Deck: Pagar Keliling, Binnacle Kompas, Tiang Radar Tripod 2-Scanner, VSAT ---
  const mastBaseY = yBrTop + 0.25;
  const crFront = roofFront - 0.18;
  const crBack = roofBack + 0.18;
  const crHalfW = roofWid / 2 - 0.18;
  addRail(crFront, -crHalfW, crFront, +crHalfW, mastBaseY, 1.05, 'compassDeckRail');
  addRail(crBack, -crHalfW, crBack, +crHalfW, mastBaseY, 1.05, 'compassDeckRail');
  for (const side of [-1, 1]) {
    addRail(crFront, side * crHalfW, crBack, side * crHalfW, mastBaseY, 1.05, 'compassDeckRail');
  }

  g.add(nm('compassBinnacle', at(cyl(0.24, 0.30, 1.18, mats.white, 12), roofFront - 1.25, mastBaseY + 0.59, 0)));
  g.add(nm('compassBinnacleDome', at(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), mats.bronze), roofFront - 1.25, mastBaseY + 1.22, 0)));

  const mastX = brCenter - 0.25;
  const mastH = isHandy ? 9.6 : 10.6;
  g.add(nm('radarMastBase', at(rbox(1.8, 0.48, 1.8, mats.white, { bevel: 0.05, seg: 1 }), mastX, mastBaseY + 0.22, 0)));

  const mastPost = cyl(0.18, 0.36, mastH, mats.white, 12);
  mastPost.position.set(mastX - 0.35, mastBaseY + mastH / 2, 0);
  mastPost.rotation.z = 0.06;
  g.add(nm('radarMast', mastPost));

  for (const sz of [-1, 1]) {
    g.add(strutBetween(
      new THREE.Vector3(mastX - 0.15, mastBaseY + 0.18, sz * 1.55),
      new THREE.Vector3(mastX - 0.28, mastBaseY + 5.0, sz * 0.18),
      0.13,
      mats.white,
      'radarMastBrace'
    ));
  }
  g.add(strutBetween(
    new THREE.Vector3(mastX - 1.85, mastBaseY + 0.18, 0),
    new THREE.Vector3(mastX - 0.42, mastBaseY + 5.0, 0),
    0.13,
    mats.white,
    'radarMastBrace'
  ));
  g.add(nm('radarMastPlatform', at(cyl(0.85, 0.85, 0.12, mats.white, 12), mastX - 0.35, mastBaseY + mastH * 0.54, 0)));
  g.add(nm('radarMastPlatform', at(cyl(0.55, 0.55, 0.10, mats.white, 12), mastX - 0.46, mastBaseY + mastH * 0.74, 0)));

  const yard1 = cyl(0.075, 0.075, 6.4, mats.white, 10);
  yard1.rotation.x = Math.PI / 2;
  g.add(nm('radarYard', at(yard1, mastX - 0.48, mastBaseY + mastH * 0.62, 0)));

  const domeGeo = new THREE.SphereGeometry(0.66, 14, 10);
  for (const sz of [-1, 1]) {
    const dz = sz * (brWid * 0.32);
    g.add(nm('vsatPedestal', at(cyl(0.30, 0.38, 0.70, mats.white, 10), brCenter + 1.10, mastBaseY + 0.35, dz)));
    const dome = new THREE.Mesh(domeGeo, mats.white);
    dome.castShadow = true;
    dome.receiveShadow = true;
    g.add(nm('vsatDome', at(dome, brCenter + 1.10, mastBaseY + 1.02, dz)));
    g.add(nm('commAntenna', at(cyl(0.03, 0.055, 4.4, mats.white, 6), roofBack + 0.65, mastBaseY + 2.2, sz * (roofWid * 0.38))));
  }

  const radarPivot = new THREE.Group();
  radarPivot.name = 'radarScannerPivot';
  radarPivot.position.set(mastX - 0.35, mastBaseY + mastH * 0.54, 0);
  radarPivot.add(nm('radarPedestal', at(cyl(0.18, 0.22, 0.55, mats.white, 10), 0, 0.28, 0)));
  radarPivot.add(nm('radarScanner', at(rbox(0.24, 0.16, 3.0, mats.white, { bevel: 0.03, seg: 1 }), 0, 0.60, 0)));
  radarPivot.add(nm('radarPedestal', at(cyl(0.14, 0.17, 0.44, mats.white, 10), -0.11, mastH * 0.20 + 0.22, 0)));
  radarPivot.add(nm('radarScanner', at(rbox(0.20, 0.13, 2.0, mats.white, { bevel: 0.025, seg: 1 }), -0.11, mastH * 0.20 + 0.48, 0)));
  mergeStaticByMaterial(radarPivot, 'radarScannerPivot');

  // --- 6. Sekoci Penyelamat (posisi free-fall diturunkan langsung dari aftDeckBack → 0 overlap di semua 3 kelas!) ---
  const orangeMat = paint('#d9521b', 0.42);
  let freefallFrontX = null;
  if (lifeboatType === 'freefall') {
    const rampLen = isHandy ? 5.6 : 6.2;
    const rampHalfProj = (rampLen / 2) * Math.cos(0.54); // ≈ 2,4..2,65 m
    // Selalu beri celah bersih >= 0,55 m di belakang aftDeckBack!
    const ffX = aftDeckBack - rampHalfProj - 0.65;
    freefallFrontX = ffX + rampHalfProj;
    const rampBaseY = y0;
    const rampH = 3.1;

    for (const ox of [-rampLen * 0.32, rampLen * 0.32]) {
      for (const oz of [-1.25, 1.25]) {
        const hCol = ox < 0 ? rampH * 0.56 : rampH * 1.18;
        const col = rbox(0.32, hCol + 0.08, 0.32, M.darkSteel, { bevel: 0.035, seg: 1 });
        g.add(nm('lifeboatSkidPost', at(col, ffX + ox, rampBaseY + hCol / 2 - 0.02, oz)));
      }
    }
    const ramp = rbox(rampLen, 0.28, 2.85, M.darkSteel, { bevel: 0.045, seg: 1 });
    ramp.position.set(ffX, rampBaseY + rampH * 0.88, 0);
    ramp.rotation.z = 0.54;
    g.add(nm('lifeboatLaunchRamp', ramp));

    for (const oz of [-1.22, 1.22]) {
      g.add(strutBetween(
        new THREE.Vector3(ffX + rampLen * 0.38, rampBaseY, oz),
        new THREE.Vector3(ffX + rampLen * 0.12, rampBaseY + 6.2, oz * 0.72),
        0.24,
        mats.white,
        'lifeboatRecoveryDavit'
      ));
    }
    g.add(pipeBetween(
      new THREE.Vector3(ffX + rampLen * 0.12, rampBaseY + 6.2, -0.96),
      new THREE.Vector3(ffX + rampLen * 0.12, rampBaseY + 6.2, +0.96),
      0.13,
      mats.white,
      'lifeboatRecoveryDavit',
      10
    ));

    const boatG = buildLifeboatCapsule(rampLen - 0.2, 1.82, 2.30, orangeMat, mats.glass);
    boatG.position.set(ffX + 0.12, rampBaseY + rampH * 0.88 + 1.00, 0);
    boatG.rotation.z = 0.54;
    g.add(boatG);
  } else {
    const lbX = t1.xCenter + 1.2 * scaleL;
    const lbBaseY = y0;
    const wallZ = t1.capWid / 2;
    const lbZOff = wallZ + 1.65;

    for (const side of [-1, 1]) {
      const zBoat = side * lbZOff;
      for (const ox of [-2.35, 2.35]) {
        g.add(nm('lifeboatDavit', at(rbox(0.36, 4.5, 0.36, mats.white, { bevel: 0.035, seg: 1 }), lbX + ox, lbBaseY + 2.22, side * (wallZ - 0.10))));
        g.add(nm('lifeboatDavit', at(rbox(0.32, 2.2, 0.32, mats.white, { bevel: 0.035, seg: 1 }), lbX + ox, lbBaseY + 1.08, zBoat)));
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
      const boat = buildLifeboatCapsule(6.4, 1.88, 2.28, orangeMat, mats.glass);
      boat.position.set(lbX, lbBaseY + 3.25, zBoat);
      g.add(boat);
    }
  }

  mergeStaticByMaterial(g, 'superstructure', { recursive: true });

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

  // Simpan metadata audit untuk cek otomatis doorClearanceOk & rearClearanceOk di qc-bulk-carrier.mjs
  g.userData.qcMeta = {
    tierCount: tiers.length + 1, // akomodasi + anjungan
    frontStyle: isHandy ? 'flush' : isSupra ? 'minimal-step' : 'moderately-stepped',
    provisionCraneCount: isPanamax ? 2 : 1,
    doorChecks,
    obstacleBoxes,
    aftDeckBack,
    freefallFrontX,
  };

  return { group: g, radarPivot };
}
