// Submodul rumah anjungan & area cerobong (Revisi Penuh Per Kelas, Muka Depan Rata REF-007, Jendela Maritim Kompak, Akses Tiap Dek, Pagar Lengkap & Pencahayaan):
// - Muka depan rumah akomodasi rata mulus (flush front bulkhead 📷 REF-007 MV MEDI SYDNEY) di seluruh kelas kapal:
//   tanpa tonjolan accommodationDeckCap/deckDripEdge di depan tingkat 1..N-1; hanya Bridge Deck teratas yang menonjol menopang catwalk & anjungan.
// - Jendela kabin kompak (0,62 × 0,72 m 📷 REF-007 / 📐 ISO 3903), bingkai & sill tipis rapi; lantai 1 depan polos ber-stiffener anti-ombak,
//   lantai 2..N tersusun dalam kolom vertikal sejajar antar-tingkat.
// - Perbedaan per kelas tetap jelas:
//   * Panamax/Kamsarmax (82k, Gearless): 6 tingkat (5 akomodasi + anjungan), bridge wings sejajar 32,26 m berjendela pandang bawah, 2 provision crane, silencer box
//   * Supramax (63k, Geared): 5 tingkat (4 akomodasi + anjungan), badan kompak inset, penegar ombak depan lantai 1 masif, 1 provision crane
//   * Handysize (38k, Geared): 4 tingkat (3 akomodasi + anjungan), badan ringkas inset, 1 provision crane
// - Revisi QC visual:
//   * accommodationDeckCap#5 (dan seluruh cap) rapi dengan bevel tipis, duduk flush di bawah anjungan & sayap (0 tembus)
//   * Pagar keliling lengkap (depan, chamfer, samping, belakang, bridge deck, compass deck, funnel deck) dengan bukaan gerbang resmi di setiap tangga
//   * Tangga luar ditempatkan di luar tepi cap atas (0 tembus lantai/pagar) + bordes pendaratan + akses penuh di SETIAP dek (Main → Boat → semua tier → Bridge → Compass → Funnel)
//   * Lampu lengkap & tertambat fisik: 4 lampu sorot dek + braket + lensa menyala, lampu navigasi sisi berumah & visor rapat, searchlight sayap, lampu dinding teras, lampu tiang radar, lampu buritan, & lampu sorot cerobong
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, ibeam, pipeBetween, gussetPlate, applyBoxUV, BEVEL_PRESET, at, nm, decal, canvasTexture, arcSeg, mergeStaticByMaterial } from '../../../core/helpers.js';
import { hullPoint } from './hull.js';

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

// Blok akomodasi/pelat dek dengan sudut muka depan (+X) terpotong miring 45° (chamfered corners 📐 khas Panamax/Kamsarmax).
function buildChamferedBlock(len, h, wid, cut, mat, bevel = 0.08) {
  const hx = len / 2;
  const hz = wid / 2;
  const c = Math.min(cut, hx * 0.35, hz * 0.35);
  const s = new THREE.Shape();
  s.moveTo(-hx, -hz);
  s.lineTo(+hx - c, -hz);
  s.lineTo(+hx, -hz + c);
  s.lineTo(+hx, +hz - c);
  s.lineTo(+hx - c, +hz);
  s.lineTo(-hx, +hz);
  s.closePath();

  const b = Math.min(bevel, h * 0.25);
  const m = extrude(s, h, mat, { bevel: b, curveSegments: 2, bevelSegments: 1 });
  m.geometry.translate(0, 0, -h / 2);
  m.geometry.rotateX(-Math.PI / 2);
  return m;
}

// Baris jendela maritim kompak & rapi (bingkai tipis + ambang sill rata + kaca gelap, 📷 REF-007 MV MEDI SYDNEY / 📐 ISO 3903).
// Mendukung posisi eksplisit (`positions`) untuk grid kolom vertikal sejajar antar-tingkat, atau sebaran seragam (`count` + `span`).
function addWindowRow(parent, { count = 0, span = 0, positions = null, y, faceCoord, centerCoord = 0, axis, w = 0.62, h = 0.72 }, mats) {
  let coords = positions;
  if (!coords) {
    if (count <= 0 || span < 0.2) return;
    coords = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : i / (count - 1) - 0.5;
      coords.push(centerCoord + t * span);
    }
  }
  for (const pos of coords) {
    if (axis === '+x' || axis === '-x') {
      const s = axis === '+x' ? 1 : -1;
      parent.add(nm('cabinWindowFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, h + 0.08, w + 0.08), M.darkSteel), faceCoord + s * 0.015, y, pos)));
      parent.add(nm('cabinWindowSill', at(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, w + 0.11), mats.white), faceCoord + s * 0.025, y - h / 2 - 0.045, pos)));
      parent.add(nm('cabinWindowGlass', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, h, w), mats.glass), faceCoord + s * 0.032, y, pos)));
    } else {
      const s = axis === '+z' ? 1 : -1;
      parent.add(nm('cabinWindowFrame', at(new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05), M.darkSteel), pos, y, faceCoord + s * 0.015)));
      parent.add(nm('cabinWindowSill', at(new THREE.Mesh(new THREE.BoxGeometry(w + 0.11, 0.035, 0.06), mats.white), pos, y - h / 2 - 0.045, faceCoord + s * 0.025)));
      parent.add(nm('cabinWindowGlass', at(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), mats.glass), pos, y, faceCoord + s * 0.032)));
    }
  }
}

// Pintu kedap cuaca maritim berlapis (weathertight door, R-ART-01 & R-MATE-01):
// Ambang bawah (coaming sill) menancap ke dek (0 celah melayang!), kusen mengapit daun pintu (daun tidak menonjol lepas),
// dilengkapi kaca intip bundar (porthole), gagang pengunci (dog handle), & 2 engsel sisi!
function addWeathertightDoor(parent, { x, yBot, z, axis, tag = 'door' }, mats, doorChecks) {
  const dw = 0.92;
  const dh = 1.92;
  const sillH = 0.14;
  const yMid = yBot + sillH + dh / 2;
  if (axis === '+x' || axis === '-x') {
    const s = axis === '+x' ? 1 : -1;
    // Ambang sill menancap rata di lantai yBot (0 celah!)
    parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, sillH + 0.02, dw + 0.18), M.darkSteel), x + s * 0.03, yBot + sillH / 2, z)));
    // Bingkai kusen tebal tertanam 3 cm ke dinding & mengapit daun pintu di dalamnya
    parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, dh + 0.12, dw + 0.16), M.darkSteel), x + s * 0.04, yMid + 0.02, z)));
    // Daun pintu duduk rapi di dalam bingkai kusen (menempel rapat, tidak melayang di luar!)
    parent.add(nm('weathertightDoor', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, dh - 0.02, dw - 0.02), mats.white), x + s * 0.065, yMid, z)));
    // Gagang pengunci & 2 engsel kecil di sisi daun pintu
    parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.05), M.darkSteel), x + s * 0.11, yMid - 0.08, z + s * (dw * 0.36))));
    for (const hy of [-0.55, 0.55]) {
      parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), M.darkSteel), x + s * 0.10, yMid + hy, z - s * (dw * 0.45))));
    }
    const ph = cyl(0.14, 0.14, 0.05, mats.glass, 10);
    ph.rotation.z = Math.PI / 2;
    parent.add(nm('doorPorthole', at(ph, x + s * 0.10, yMid + 0.40, z)));
    doorChecks.push({
      tag,
      min: [s > 0 ? x + 0.15 : x - 1.15, yBot + 0.15, z - 0.50],
      max: [s > 0 ? x + 1.15 : x - 0.15, yBot + 2.02, z + 0.50],
    });
  } else {
    const s = axis === '+z' ? 1 : -1;
    parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(dw + 0.18, sillH + 0.02, 0.16), M.darkSteel), x, yBot + sillH / 2, z + s * 0.03)));
    parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(dw + 0.16, dh + 0.12, 0.14), M.darkSteel), x, yMid + 0.02, z + s * 0.04)));
    parent.add(nm('weathertightDoor', at(new THREE.Mesh(new THREE.BoxGeometry(dw - 0.02, dh - 0.02, 0.08), mats.white), x, yMid, z + s * 0.065)));
    parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.06), M.darkSteel), x + dw * 0.36, yMid - 0.08, z + s * 0.11)));
    for (const hy of [-0.55, 0.55]) {
      parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), M.darkSteel), x - dw * 0.45, yMid + hy, z + s * 0.10)));
    }
    const ph = cyl(0.14, 0.14, 0.05, mats.glass, 10);
    ph.rotation.x = Math.PI / 2;
    parent.add(nm('doorPorthole', at(ph, x, yMid + 0.40, z + s * 0.10)));
    doorChecks.push({
      tag,
      min: [x - 0.50, yBot + 0.15, s > 0 ? z + 0.15 : z - 1.15],
      max: [x + 0.50, yBot + 2.02, s > 0 ? z + 1.15 : z - 0.15],
    });
  }
}

// Kisi ventilasi kamar mesin berlapis (bingkai gelap + bilah horizontal, R-ART-01).
function addLouverPanel(parent, { x, y, z, w, h, axis, slats = 4 }) {
  const isX = axis === '+x' || axis === '-x';
  const s = axis === '+x' || axis === '+z' ? 1 : -1;
  if (isX) {
    parent.add(nm('engineRoomLouver', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, h, w), M.darkSteel), x, y, z)));
    for (let i = 0; i < slats; i++) {
      const f = slats === 1 ? 0 : i / (slats - 1) - 0.5;
      parent.add(nm('engineRoomLouver', at(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, w - 0.24), M.steel), x + s * 0.07, y + f * (h - 0.34), z)));
    }
  } else {
    parent.add(nm('engineRoomLouver', at(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), M.darkSteel), x, y, z)));
    for (let i = 0; i < slats; i++) {
      const f = slats === 1 ? 0 : i / (slats - 1) - 0.5;
      parent.add(nm('engineRoomLouver', at(new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.08, 0.10), M.steel), x, y + f * (h - 0.34), z + s * 0.07)));
    }
  }
}

// Alur tekan vertikal (swedged bulkhead ribs 📐) untuk dinding belakang & casing terpapar cuaca.
function addSwedgedWallRibs(parent, { xFace, yBot, h, wid, count = 5, mat }) {
  for (let i = 0; i < count; i++) {
    const f = count === 1 ? 0 : i / (count - 1) - 0.5;
    parent.add(nm('swedgedBulkheadRib', at(new THREE.Mesh(new THREE.BoxGeometry(0.10, h - 0.28, 0.22), mat), xFace - 0.04, yBot + h / 2, f * (wid * 0.78))));
  }
}

// Sekoci penyelamat tertutup oranye lofting 3D asli (acuan SOLAS / Norsafe GES 📐):
// - Konvensi lokal: x < 0 haluan lancip V-bow (menukik ke laut saat free-fall), x > 0 buritan berpintu naik awak, y = 0 tepat dasar rel luncur (0 melayang!)
// - Lambung + kanopi dibentuk lewat lofting 3D stasiun-per-stasiun (haluan runcing → lambung V-flare → bahu rub-rail lebar → kanopi melengkung → transom miring),
//   dilengkapi rub-rail karet keliling, pita putih SOLAS mengikuti lengkung lambung, menara kemudi (cupola) berkaca 3 sisi, jendela miring sejajar kanopi,
//   pintu naik belakang, 2 rel luncur bawah, baling-baling ber-Kort nozzle + kemudi mini, & kupingan angkat!
function buildLoftedLifeboatHull(len, h, w, orangeMat) {
  const halfL = len / 2;
  const maxHalfW = w / 2;
  const uList = [0.0, 0.05, 0.12, 0.22, 0.34, 0.48, 0.62, 0.74, 0.84, 0.92, 0.98, 1.0];

  const sectionAt = (u) => {
    const x = -halfL + u * len;
    // Lebar melintang meruncing halus ke 0 di ujung haluan (u = 0), penuh di tengah, sedikit menyempit di buritan
    let wf;
    if (u < 0.56) {
      wf = Math.pow(Math.sin((u / 0.56) * (Math.PI / 2)), 0.70);
    } else {
      wf = 1.0 - 0.16 * Math.pow((u - 0.56) / 0.44, 1.75);
    }
    const hw = maxHalfW * wf;

    // Garis lunas bawah (datar di y = 0,08 sepanjang area rel luncur, menyapu naik tajam di haluan)
    const yBow = h * 0.42;
    let yKeel = 0.08;
    if (u < 0.32) {
      yKeel = 0.08 + (yBow - 0.08) * Math.pow(1 - u / 0.32, 1.85);
    } else if (u > 0.90) {
      yKeel = 0.08 + 0.12 * Math.pow((u - 0.90) / 0.10, 1.5);
    }

    // Garis bahu lambung (sheer / rub-rail) & puncak atap kanopi tertutup
    const yGun = h * (0.43 + 0.03 * Math.cos(u * Math.PI * 1.4));
    let yTop;
    if (u < 0.46) {
      yTop = yBow + (h * 0.89 - yBow) * Math.pow(Math.sin((u / 0.46) * (Math.PI / 2)), 0.68);
    } else if (u <= 0.82) {
      yTop = h * 0.89;
    } else {
      // Dinding buritan miring tempat pintu naik awak (aft boarding bulkhead)
      const tAft = (u - 0.82) / 0.18;
      yTop = THREE.MathUtils.lerp(h * 0.89, h * 0.52, tAft);
    }
    if (yTop < yKeel + 0.02) yTop = yKeel + 0.02;
    const yG = THREE.MathUtils.clamp(yGun, yKeel + 0.01, yTop - 0.01);

    // 12 titik profil tertutup simetris (berurutan CCW dilihat dari +X agar normal selalu menghadap keluar!)
    // Urutan: lunas bawah → bilge +Z → flare +Z → bahu gunwale +Z → dinding kanopi +Z → bahu atap +Z → puncak atap → cermin sisi -Z
    const flatBilge = u < 0.30 ? 0.48 : 0.66;
    const ring = [
      [x, yKeel, 0],
      [x, yKeel + (yG - yKeel) * 0.10, +hw * flatBilge],
      [x, yKeel + (yG - yKeel) * 0.58, +hw * 0.95],
      [x, yG, +hw * 1.00],
      [x, yG + (yTop - yG) * 0.48, +hw * 0.82],
      [x, yG + (yTop - yG) * 0.86, +hw * 0.52],
      [x, yTop, 0],
      [x, yG + (yTop - yG) * 0.86, -hw * 0.52],
      [x, yG + (yTop - yG) * 0.48, -hw * 0.82],
      [x, yG, -hw * 1.00],
      [x, yKeel + (yG - yKeel) * 0.58, -hw * 0.95],
      [x, yKeel + (yG - yKeel) * 0.10, -hw * flatBilge],
    ];
    return { x, hw, yKeel, yG, yTop, ring };
  };

  const sections = uList.map(sectionAt);
  const nRing = 12;
  // Geometri berindeks untuk permukaan lambung & kanopi mulus halus (smooth fiberglass shading!),
  // sedangkan pelat buritan rata (transom) dibuat terpisah agar tepi buritan tetap tajam!
  const positions = [];
  const indices = [];

  // Vertex 0: titik ujung haluan (s = 0)
  const bowPt = sections[0].ring[0];
  positions.push(bowPt[0], bowPt[1], bowPt[2]);

  // Vertex 1 .. (sections.length - 1) * nRing: cincin stasiun s = 1 .. last
  for (let s = 1; s < sections.length; s++) {
    const r = sections[s].ring;
    for (let k = 0; k < nRing; k++) {
      positions.push(r[k][0], r[k][1], r[k][2]);
    }
  }
  const ringIdx = (s, k) => 1 + (s - 1) * nRing + (k % nRing);

  // Jahit ujung haluan (s = 0 → s = 1, winding keluar 100%!)
  for (let k = 0; k < nRing; k++) {
    const kn = (k + 1) % nRing;
    indices.push(0, ringIdx(1, k), ringIdx(1, kn));
  }
  // Jahit strip antar-stasiun (s = 1 .. last - 1, winding keluar 100%!)
  for (let s = 1; s < sections.length - 1; s++) {
    for (let k = 0; k < nRing; k++) {
      const kn = (k + 1) % nRing;
      const a = ringIdx(s, k);
      const b = ringIdx(s, kn);
      const c = ringIdx(s + 1, kn);
      const d = ringIdx(s + 1, k);
      indices.push(a, c, b);
      indices.push(a, d, c);
    }
  }
  // Tutup pelat buritan rata (transom u = 1, vertex terpisah agar tepi tajam & normal lurus +X)
  const aft = sections[sections.length - 1];
  const aftCenterIdx = positions.length / 3;
  positions.push(aft.x, (aft.yKeel + aft.yTop) * 0.5, 0);
  const aftRingStart = positions.length / 3;
  for (let k = 0; k < nRing; k++) {
    positions.push(aft.ring[k][0], aft.ring[k][1], aft.ring[k][2]);
  }
  for (let k = 0; k < nRing; k++) {
    const kn = (k + 1) % nRing;
    indices.push(aftCenterIdx, aftRingStart + kn, aftRingStart + k);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { mesh: new THREE.Mesh(geo, orangeMat), sectionAt };
}

function buildLifeboatCapsule(len, h, w, orangeMat, mats, { mode = 'freefall' } = {}) {
  const bg = new THREE.Group();
  const halfL = len / 2;

  // 1. Lambung + kanopi lofting 3D hidrodinamis asli
  const { mesh: hullMesh, sectionAt } = buildLoftedLifeboatHull(len, h, w, orangeMat);
  bg.add(nm('lifeboatHull', hullMesh));

  // 2. Rub-rail karet pelindung keliling mengikuti lengkung bahu lambung (u = 0,06..0,98) + pita putih reflektif SOLAS!
  const rubUs = [0.06, 0.16, 0.30, 0.48, 0.68, 0.86, 0.98];
  for (const sz of [-1, 1]) {
    for (let i = 0; i < rubUs.length - 1; i++) {
      const s0 = sectionAt(rubUs[i]);
      const s1 = sectionAt(rubUs[i + 1]);
      bg.add(pipeBetween(
        new THREE.Vector3(s0.x, s0.yG, sz * (s0.hw + 0.02)),
        new THREE.Vector3(s1.x, s1.yG, sz * (s1.hw + 0.02)),
        0.045,
        M.darkSteel,
        'lifeboatHull',
        5
      ));
    }
    // Pita keselamatan putih SOLAS mengikuti sisi bawah rub-rail (u = 0,24..0,86)
    const strUs = [0.24, 0.44, 0.66, 0.86];
    for (let i = 0; i < strUs.length - 1; i++) {
      const s0 = sectionAt(strUs[i]);
      const s1 = sectionAt(strUs[i + 1]);
      bg.add(pipeBetween(
        new THREE.Vector3(s0.x, s0.yG - 0.11, sz * (s0.hw * 0.97 + 0.015)),
        new THREE.Vector3(s1.x, s1.yG - 0.11, sz * (s1.hw * 0.97 + 0.015)),
        0.028,
        mats.white,
        'lifeboatHull',
        4
      ));
    }
    // Pegangan tangan luar (grab rail) & jendela samping miring menempel tepat di dinding kanopi (u = 0,40..0,74)
    const wS0 = sectionAt(0.42);
    const wS1 = sectionAt(0.74);
    bg.add(pipeBetween(
      new THREE.Vector3(wS0.x, wS0.yTop - 0.07, sz * (wS0.hw * 0.56 + 0.04)),
      new THREE.Vector3(wS1.x, wS1.yTop - 0.07, sz * (wS1.hw * 0.56 + 0.04)),
      0.022,
      M.darkSteel,
      'lifeboatCanopy',
      4
    ));
    const wMid = sectionAt(0.56);
    const wallY = wMid.yG + (wMid.yTop - wMid.yG) * 0.48;
    const wallZ = sz * (wMid.hw * 0.82 + 0.01);
    const wallSlope = Math.atan2(wMid.hw * 0.48, wMid.yTop - wMid.yG); // kemiringan dinding kanopi terhadap vertikal
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(len * 0.28, 0.18, 0.04), mats.glass);
    sideWin.position.set(wMid.x, wallY, wallZ);
    sideWin.rotation.x = sz * wallSlope;
    bg.add(nm('lifeboatWindow', sideWin));
  }

  // 3. Menara kemudi (helmsman cupola) aerodinamis di atap belakang + kaca pandang depan & samping
  const cupS = sectionAt(0.66);
  const cupL = len * 0.20;
  const cupW = Math.min(w * 0.44, cupS.hw * 0.92);
  const cupH = 0.36;
  const cupY = cupS.yTop + cupH * 0.36;
  const cupShape = new THREE.Shape();
  cupShape.moveTo(-cupL * 0.52, -cupH * 0.5);
  cupShape.lineTo(+cupL * 0.50, -cupH * 0.5);
  cupShape.lineTo(+cupL * 0.44, +cupH * 0.5);
  cupShape.lineTo(-cupL * 0.28, +cupH * 0.5);
  cupShape.closePath();
  const cupMesh = extrude(cupShape, cupW, orangeMat, { bevel: 0.045, curveSegments: 3, bevelSegments: 1 });
  cupMesh.geometry.translate(0, 0, -cupW / 2);
  bg.add(nm('lifeboatCanopy', at(cupMesh, cupS.x, cupY, 0)));
  // Kaca depan miring cupola menghadap haluan (-X) + kaca samping kiri-kanan
  const frontCupWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, cupH * 0.64, cupW * 0.80), mats.glass);
  frontCupWin.position.set(cupS.x - cupL * 0.41, cupY + 0.02, 0);
  frontCupWin.rotation.z = -0.34;
  bg.add(nm('lifeboatWindow', frontCupWin));
  for (const sz of [-1, 1]) {
    bg.add(nm('lifeboatWindow', at(new THREE.Mesh(new THREE.BoxGeometry(cupL * 0.62, cupH * 0.58, 0.04), mats.glass), cupS.x + 0.04, cupY + 0.02, sz * (cupW / 2 + 0.03))));
  }

  // 4. Pintu masuk belakang kedap air (aft boarding hatch) menempel rata di kemiringan buritan (u = 0,84..0,98)
  const hTop = sectionAt(0.84);
  const hBot = sectionAt(0.98);
  const hatchAng = Math.atan2(hTop.yTop - hBot.yTop, hBot.x - hTop.x);
  const hatchPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, w * 0.38), M.darkSteel);
  hatchPanel.position.set((hTop.x + hBot.x) * 0.5 + 0.02, (hTop.yTop + hBot.yTop) * 0.5, 0);
  hatchPanel.rotation.z = Math.PI / 2 - hatchAng;
  bg.add(nm('lifeboatCanopy', hatchPanel));

  // 5. Sepasang rel luncur bawah (skid runners) tepat di y = 0..0,09 sejajar rel peluncur (z = ±0,76 m)
  const runnerZ = Math.min(w * 0.33, 0.76);
  for (const sz of [-1, 1]) {
    bg.add(nm('lifeboatHull', at(new THREE.Mesh(new THREE.BoxGeometry(len * 0.58, 0.09, 0.15), M.darkSteel), halfL * 0.24, 0.045, sz * runnerZ)));
  }

  // 6. Sirip skeg bawah + pelindung baling-baling (Kort nozzle) + hub + kemudi mini di buritan (+X)
  bg.add(nm('lifeboatHull', at(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.08), orangeMat), halfL * 0.80, 0.18, 0)));
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.24, arcSeg(0.20), 1, true), M.darkSteel);
  noz.rotation.z = Math.PI / 2;
  bg.add(nm('lifeboatHull', at(noz, halfL * 0.94, 0.24, 0)));
  bg.add(nm('lifeboatHull', at(cyl(0.06, 0.06, 0.22, M.darkSteel, 6), halfL * 0.94, 0.24, 0)));
  bg.add(nm('lifeboatHull', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.05), M.darkSteel), halfL * 1.02, 0.24, 0)));

  // 7. Kupingan kait angkat / pelepas (lifting padeyes & release hook)
  if (mode === 'freefall') {
    bg.add(nm('lifeboatHull', at(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.18), M.darkSteel), halfL * 0.96, 0.30, 0)));
    for (const uPad of [0.38, 0.74]) {
      const sp = sectionAt(uPad);
      bg.add(nm('lifeboatCanopy', at(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.10), M.darkSteel), sp.x, sp.yTop + 0.05, 0)));
    }
  } else {
    for (const uPad of [0.15, 0.85]) {
      const sp = sectionAt(uPad);
      bg.add(nm('lifeboatCanopy', at(new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.12), M.darkSteel), sp.x, sp.yTop + 0.06, 0)));
    }
  }
  return bg;
}

// Derek perbekalan kapal detail (provision crane 2–4t khas dek belakang dekat cerobong 📐):
// flens dasar ber-gusset, pintu inspeksi pedestal, tangga akses pendek, cincin slew bearing,
// boks hidrolik + tuas kontrol, boom ber-lug pangkal & puli ujung, silinder hidrolik 2 tingkat, & blok kait!
function buildProvisionCrane(side, isPanamax, mats) {
  const cg = new THREE.Group();
  cg.name = side < 0 ? 'provisionCranePort' : 'provisionCraneStbd';

  // Flens dasar + 4 gusset segitiga penguat kaki pedestal menancap kokoh ke dek
  cg.add(nm('provisionCraneBase', at(cyl(0.46, 0.54, 0.16, M.darkSteel, 12), 0, 0.08, 0)));
  for (let k = 0; k < 4; k++) {
    const ang = (k * Math.PI) / 2 + Math.PI / 4;
    const gs = gussetPlate(0.24, 0.34, 0.06, M.darkSteel, { bevel: 0.008, tip: 0.04 });
    gs.rotation.y = ang;
    cg.add(nm('provisionCraneBase', at(gs, Math.cos(ang) * 0.30, 0.14, -Math.sin(ang) * 0.30)));
  }

  // Pedestal utama + pintu inspeksi gelap + tangga vertikal pendek di sisi dalam + cincin slew bearing
  cg.add(nm('provisionCranePedestal', at(cyl(0.30, 0.35, 2.75, mats.white, 12), 0, 1.46, 0)));
  cg.add(nm('provisionCranePedestal', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.30), M.darkSteel), 0.31, 0.96, 0)));
  // Tangga akses vertikal di sisi -side pedestal (2 rel + 6 anak tangga)
  const ladZ = -side * 0.38;
  for (const lx of [-0.14, 0.14]) {
    cg.add(nm('provisionCranePedestal', at(new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.35, 0.035), M.darkSteel), lx, 1.32, ladZ)));
  }
  for (let r = 0; r < 6; r++) {
    cg.add(nm('provisionCranePedestal', at(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.03), M.darkSteel), 0, 0.42 + r * 0.38, ladZ)));
  }
  // Cincin platform kecil & slew bearing gelap di puncak pedestal
  cg.add(nm('provisionCranePedestal', at(cyl(0.42, 0.42, 0.10, M.darkSteel, 12), 0, 2.72, 0)));
  cg.add(nm('provisionCranePedestal', at(cyl(0.36, 0.36, 0.16, M.castIron, 12), 0, 2.86, 0)));

  // Rumah putar kepala crane + boks hidrolik samping + tuas kontrol operator
  cg.add(nm('provisionCraneHead', at(rbox(0.86, 0.92, 0.78, mats.crane, { bevel: 0.04, seg: 1 }), 0, 3.32, 0)));
  cg.add(nm('provisionCraneHead', at(rbox(0.46, 0.44, 0.30, M.darkSteel, { bevel: 0.02, seg: 1 }), 0.24, 3.16, -side * 0.48)));
  for (const lx of [0.16, 0.28]) {
    cg.add(nm('provisionCraneHead', at(cyl(0.015, 0.015, 0.28, M.steel, 5), lx, 3.48, -side * 0.48)));
  }
  // Pelat engsel pangkal boom
  for (const dz of [-0.24, 0.24]) {
    cg.add(nm('provisionCraneHead', at(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.08), M.darkSteel), -0.32, 3.40, dz)));
  }

  const aPt = new THREE.Vector3(-0.24, 3.42, 0);
  const bPt = isPanamax
    ? new THREE.Vector3(-3.45, 5.10, side * 1.15)
    : new THREE.Vector3(-1.85, 5.10, side * 2.40);
  cg.add(strutBetween(aPt, bPt, 0.23, mats.crane, 'provisionCraneBoom'));
  // Kepala puli ujung boom (sheave + pelat pengapit)
  cg.add(nm('provisionCraneBoom', at(rbox(0.34, 0.32, 0.30, M.darkSteel, { bevel: 0.02, seg: 1 }), bPt.x, bPt.y, bPt.z)));
  const tipSheave = cyl(0.14, 0.14, 0.12, M.castIron, 10);
  tipSheave.rotation.x = Math.PI / 2;
  cg.add(nm('provisionCraneBoom', at(tipSheave, bPt.x - 0.06, bPt.y - 0.05, bPt.z)));

  // Silinder hidrolik 2 tingkat: tabung luar gelap + batang piston baja mengilap
  const cylBase = new THREE.Vector3(-0.10, 2.98, side * 0.24);
  const cylTip = new THREE.Vector3(
    THREE.MathUtils.lerp(aPt.x, bPt.x, 0.44),
    THREE.MathUtils.lerp(aPt.y, bPt.y, 0.44) - 0.14,
    THREE.MathUtils.lerp(aPt.z, bPt.z, 0.44)
  );
  const cylMid = new THREE.Vector3().lerpVectors(cylBase, cylTip, 0.56);
  cg.add(pipeBetween(cylBase, cylMid, 0.085, M.darkSteel, 'provisionCraneCylinder', 7));
  cg.add(pipeBetween(cylMid, cylTip, 0.048, M.steel, 'provisionCraneCylinder', 7));

  // Kabel angkat + blok kait kuning-hitam + kait bawah
  cg.add(pipeBetween(bPt, new THREE.Vector3(bPt.x, bPt.y - 2.15, bPt.z), 0.028, M.castIron, 'provisionCraneWire', 5));
  cg.add(nm('provisionCraneHook', at(rbox(0.24, 0.34, 0.20, M.safetyYel, BEVEL_PRESET.steel), bPt.x, bPt.y - 2.28, bPt.z)));
  cg.add(nm('provisionCraneHook', at(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.22), M.darkSteel), bPt.x, bPt.y - 2.12, bPt.z)));
  cg.add(nm('provisionCraneHook', at(cyl(0.035, 0.035, 0.22, M.darkSteel, 6), bPt.x, bPt.y - 2.52, bPt.z)));
  return cg;
}

// Tangga lambung (accommodation ladder / gangway terlipat di sisi kiri-kanan dek utama mengikuti kontur tepi dek 📐).
// Dilengkapi 2 tiang davit ber-flens + lengan cradle penyangga nyata (R-MATE-01), turntable ujung depan, stringer bevel, & anak tangga!
function buildStowedGangway(len, side, mats) {
  const lg = new THREE.Group();
  lg.name = side < 0 ? 'accommodationLadderPort' : 'accommodationLadderStbd';
  const yRail = 1.18;
  // 2 balok stringer atas & bawah tangga terlipat (posisi tegak-miring di sisi dalam bulwark)
  for (const dy of [-0.26, 0.26]) {
    lg.add(nm('accommodationLadder', at(new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.12), M.steel), 0, yRail + dy, 0)));
  }
  // Lantai kisi tangga terlipat + rangka anak tangga
  lg.add(nm('accommodationLadder', at(new THREE.Mesh(new THREE.BoxGeometry(len - 0.30, 0.44, 0.06), M.grating), 0, yRail, -side * 0.03)));
  const nRungs = Math.max(6, Math.round(len / 0.85));
  for (let i = 0; i < nRungs; i++) {
    const rx = -len * 0.42 + (i / (nRungs - 1)) * (len * 0.84);
    lg.add(nm('accommodationLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.14), M.steel), rx, yRail, 0)));
  }
  // Turntable & platform pangkal di ujung depan (+X) duduk kokoh di dek
  lg.add(nm('accommodationLadderDavit', at(cyl(0.28, 0.34, 0.14, M.darkSteel, 8), len * 0.44, 0.07, -side * 0.22)));
  lg.add(nm('accommodationLadderDavit', at(cyl(0.10, 0.12, yRail - 0.10, mats.white, 8), len * 0.44, (yRail - 0.10) * 0.5 + 0.06, -side * 0.22)));
  // 2 tiang davit penyangga ber-flens + lengan cradle horizontal menopang langsung bawah & belakang stringer tangga (0 celah!)
  for (const ox of [-len * 0.35, len * 0.22]) {
    const zPost = -side * 0.34;
    lg.add(nm('accommodationLadderDavit', at(cyl(0.18, 0.20, 0.08, M.darkSteel, 8), ox, 0.04, zPost)));
    lg.add(nm('accommodationLadderDavit', at(cyl(0.085, 0.10, 1.62, mats.white, 8), ox, 0.81, zPost)));
    // Lengan cradle bawah menopang tepat di bawah stringer bawah tangga (y = yRail - 0.32)
    lg.add(nm('accommodationLadderDavit', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.44), M.darkSteel), ox, yRail - 0.32, -side * 0.17)));
    // Lengan kait atas menyambung puncak tiang davit ke stringer atas
    lg.add(nm('accommodationLadderDavit', at(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.42), mats.white), ox, 1.56, -side * 0.17)));
    lg.add(nm('accommodationLadderDavit', at(cyl(0.032, 0.032, 0.26, M.steel, 6), ox, 1.44, 0)));
  }
  return lg;
}

// Papan keselamatan depan anjungan ("SAFETY FIRST — NO SMOKING" 📐 khas kapal curah modern).
function buildBridgeSignboard(width, height, classLabel) {
  const tex = canvasTexture(512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#1b3556';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e5e8eb';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#f2f5f7';
    ctx.font = '700 32px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SAFETY FIRST  ·  NO SMOKING', w / 2, h * 0.38);
    ctx.fillStyle = '#f2b705';
    ctx.font = '600 20px Inter, Arial, sans-serif';
    ctx.fillText(`BULK CARRIER · ${classLabel.toUpperCase()}`, w / 2, h * 0.74);
  });
  return decal(width, height, tex, { transparent: false });
}

// Rakitan lampu sorot dek lengkap (braket yoke menempel + rumah lampu + lensa menyala + tudung anti-silau, R-MATE-01 & R-DETAIL-01).
function buildFloodlightUnit(x, yMount, z, { tiltZ = -0.38, rotY = 0, mountDir = -1, lightMat }) {
  const fg = new THREE.Group();
  fg.position.set(x, yMount, z);
  fg.rotation.y = rotY;
  // Braket penyangga menempel ke alas/langit-langit (mountDir = -1 gantung di bawah, +1 berdiri di atas)
  const armH = 0.20;
  fg.add(nm('deckFloodlightBracket', at(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.24), M.darkSteel), 0, mountDir * 0.03, 0)));
  fg.add(nm('deckFloodlightBracket', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, armH, 0.34), M.darkSteel), 0, mountDir * (armH * 0.5 + 0.02), 0)));
  // Kepala lampu miring
  const head = new THREE.Group();
  head.position.set(0.04, mountDir * (armH + 0.06), 0);
  head.rotation.z = tiltZ;
  head.add(nm('deckFloodlight', rbox(0.28, 0.22, 0.44, M.darkSteel, BEVEL_PRESET.plate)));
  // Lensa reflektor menyala di muka +X
  head.add(nm('deckFloodlightLens', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.36), lightMat), 0.135, 0, 0)));
  // Tudung atas anti-silau
  head.add(nm('deckFloodlight', at(new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.03, 0.44), M.darkSteel), 0.12, 0.115, 0)));
  fg.add(head);
  return fg;
}

export function buildSuperstructure(spec, lifeboatType, mats) {
  const g = new THREE.Group();
  g.name = 'superstructure';

  const { loa, beam, depth, superMaxX } = spec;
  const isHandy = loa < 190;
  const isSupra = loa >= 190 && loa < 215;
  const isPanamax = loa >= 215;

  const y0 = depth;
  const tierH = isPanamax ? 2.62 : 2.85;
  const scaleL = loa / 229.0;

  // Material lampu maritim menyala (emissive realistis)
  const lightWarmMat = mats.lightWarm ?? new THREE.MeshStandardMaterial({ color: 0xfff5db, emissive: 0xffdf99, emissiveIntensity: 1.15, roughness: 0.18 });
  const lightWhiteMat = mats.lightWhite ?? new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6dc, emissiveIntensity: 1.25, roughness: 0.16 });
  const portLightMat = new THREE.MeshStandardMaterial({ color: 0xe62626, emissive: 0xc41414, emissiveIntensity: 1.1, roughness: 0.22 });
  const stbdLightMat = new THREE.MeshStandardMaterial({ color: 0x1ca84c, emissive: 0x108236, emissiveIntensity: 1.1, roughness: 0.22 });
  const orangeMat = paint('#d9521b', 0.42);

  // Kolektor InstancedMesh & metadata audit QC (pintu, tangga, pagar, lampu, deck cap)
  const railPostMats = [];
  const stairTreadMats = [];
  const liferaftMats = [];
  const lifebuoyMats = [];
  const workLightHousingMats = [];
  const workLightLensMats = [];
  const doorChecks = [];
  const obstacleBoxes = [];
  const stairChecks = [];
  const deckCapBoxes = [];
  const deckAccessList = [];
  const dummy = new THREE.Object3D();

  const recordBox = (tag, min, max) => obstacleBoxes.push({ tag, min, max });

  const pushPost = (x, yBot, z, h = 1.06) => {
    dummy.position.set(x, yBot + h / 2, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    railPostMats.push(dummy.matrix.clone());
  };

  const pushLifebuoy = (x, y, z, rotY = 0) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lifebuoyMats.push(dummy.matrix.clone());
  };

  // Lampu dinding/teras maritim menempel langsung ke dinding akomodasi (InstancedMesh hemat draw call)
  const pushBulkheadLight = (x, y, z, axis) => {
    const isX = axis === '+x' || axis === '-x';
    const s = axis === '+x' || axis === '+z' ? 1 : -1;
    const rotY = axis === '+x' ? 0 : axis === '-x' ? Math.PI : axis === '+z' ? -Math.PI / 2 : Math.PI / 2;
    dummy.position.set(x + (isX ? s * 0.05 : 0), y, z + (!isX ? s * 0.05 : 0));
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    workLightHousingMats.push(dummy.matrix.clone());

    dummy.position.set(x + (isX ? s * 0.11 : 0), y, z + (!isX ? s * 0.11 : 0));
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    workLightLensMats.push(dummy.matrix.clone());
  };

  const addRail = (x0, z0, x1, z1, yBase, h = 1.04, name = 'terraceHandrail') => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.18) return;
    g.add(pipeBetween(new THREE.Vector3(x0, yBase + h, z0), new THREE.Vector3(x1, yBase + h, z1), 0.036, mats.white, name, 6));
    g.add(pipeBetween(new THREE.Vector3(x0, yBase + h * 0.52, z0), new THREE.Vector3(x1, yBase + h * 0.52, z1), 0.025, mats.white, name, 5));
    const n = Math.max(2, Math.round(len / 2.6) + 1);
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      pushPost(THREE.MathUtils.lerp(x0, x1, f), yBase, THREE.MathUtils.lerp(z0, z1, f), h);
    }
  };

  // Pagar dengan bukaan gerbang resmi (gaps = [[tStart, tEnd], ...] dalam parameter 0..1 sepanjang segmen).
  const addRailWithGaps = (x0, z0, x1, z1, yBase, gaps = [], h = 1.04, name = 'terraceHandrail') => {
    const totalLen = Math.hypot(x1 - x0, z1 - z0);
    if (totalLen < 0.18) return;
    const normGaps = gaps
      .map(([a, b]) => [Math.max(0, Math.min(a, b)), Math.min(1, Math.max(a, b))])
      .filter(([a, b]) => b - a > 0.005)
      .sort((u, v) => u[0] - v[0]);
    let cursor = 0;
    for (const [ga, gb] of normGaps) {
      if (ga > cursor + 0.005) {
        addRail(
          THREE.MathUtils.lerp(x0, x1, cursor), THREE.MathUtils.lerp(z0, z1, cursor),
          THREE.MathUtils.lerp(x0, x1, ga), THREE.MathUtils.lerp(z0, z1, ga),
          yBase, h, name
        );
      }
      cursor = Math.max(cursor, gb);
    }
    if (cursor < 1 - 0.005) {
      addRail(
        THREE.MathUtils.lerp(x0, x1, cursor), THREE.MathUtils.lerp(z0, z1, cursor),
        x1, z1,
        yBase, h, name
      );
    }
  };

  // Tangga luar 2-stringer + anak tangga kisi + pegangan ganda + bordes pendaratan atas bebas tembus!
  const addRealStair = (x0, y0s, z0, x1, y1s, z1, stairW = 0.72, tag = 'exteriorStair') => {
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
      g.add(strutBetween(a, b, 0.10, M.darkSteel, 'exteriorStair'));
      g.add(pipeBetween(
        a.clone().add(new THREE.Vector3(0, 0.98, 0)),
        b.clone().add(new THREE.Vector3(0, 0.98, 0)),
        0.028,
        mats.white,
        'exteriorStairRail',
        6
      ));
      pushPost(a.x, a.y, a.z, 0.98);
      pushPost(b.x, b.y, b.z, 0.98);
    }

    const nSteps = Math.max(7, Math.round(Math.abs(dy) / 0.30));
    for (let k = 1; k < nSteps; k++) {
      const f = k / nSteps;
      dummy.position.set(x0 + dx * f, y0s + dy * f, z0 + dz * f);
      dummy.rotation.set(0, -yaw, 0);
      dummy.scale.set(1, 1, stairW / 0.84);
      dummy.updateMatrix();
      stairTreadMats.push(dummy.matrix.clone());
    }

    const boxMin = [Math.min(x0, x1) - Math.abs(px) - 0.04, Math.min(y0s, y1s), Math.min(z0, z1) - Math.abs(pz) - 0.04];
    const boxMax = [Math.max(x0, x1) + Math.abs(px) + 0.04, Math.max(y0s, y1s) + 1.02, Math.max(z0, z1) + Math.abs(pz) + 0.04];
    recordBox(tag, boxMin, boxMax);
    stairChecks.push({ tag, min: boxMin, max: boxMax });
  };

  // Bordes pendaratan di puncak tangga luar (jembatan kisi flush ke tepi dek atas + tiang penyangga + pagar luar).
  const addStairLanding = ({ x0, x1, zInner, zOuter, yTop, ySupport, side, name = 'exteriorStairLanding' }) => {
    const lenX = Math.abs(x1 - x0);
    const widZ = Math.abs(zOuter - zInner);
    const cx = (x0 + x1) / 2;
    const cz = (zInner + zOuter) / 2;
    const slabH = 0.12;
    g.add(nm(name, at(rbox(lenX, slabH, widZ, M.grating, BEVEL_PRESET.plate), cx, yTop - slabH / 2, cz)));
    // Tiang penyangga ujung luar bordes menancap kokoh ke dek bawah (R-MATE-01 & R-MATE-02)
    const postH = Math.max(0.2, yTop - slabH - ySupport);
    const zPost = zOuter - side * 0.08;
    for (const px of [Math.min(x0, x1) + 0.08, Math.max(x0, x1) - 0.08]) {
      g.add(nm('exteriorStair', at(cyl(0.055, 0.06, postH + 0.06, M.darkSteel, 8), px, ySupport + postH / 2, zPost)));
    }
    // Pagar pengaman sisi luar & ujung depan bordes (sisi dalam terbuka menuju gerbang dek atas!)
    const zRailOut = zOuter - side * 0.06;
    const xEnd = Math.max(x0, x1) - 0.05;
    addRail(Math.min(x0, x1) + 0.05, zRailOut, xEnd, zRailOut, yTop, 1.02, 'exteriorStairRail');
    addRail(xEnd, zRailOut, xEnd, zInner + side * 0.04, yTop, 1.02, 'exteriorStairRail');
  };

  // --- 1. Profil Gedung Akomodasi per Kelas Kapal (muka depan flush 📷 REF-007 + koridor samping bertingkat & tangga lurus beraturan!) ---
  const tiers = isHandy
    ? [
        { name: 'accommodationTier1', len: 14.2, wid: 16.4, capWid: 18.6, dxFront: 0.0, chamfer: 0 },
        { name: 'accommodationTier2', len: 13.6, wid: 14.4, capWid: 16.8, dxFront: 0.0, chamfer: 0 },
        { name: 'accommodationTier3', len: 12.6, wid: 12.6, capWid: 15.0, dxFront: 0.0, chamfer: 0 },
      ]
    : isSupra
      ? [
          { name: 'accommodationTier1', len: 16.4, wid: 19.0, capWid: 21.4, dxFront: 0.0, chamfer: 0 },
          { name: 'accommodationTier2', len: 15.5, wid: 17.0, capWid: 19.6, dxFront: 0.0, chamfer: 0 },
          { name: 'accommodationTier3', len: 14.5, wid: 15.0, capWid: 17.8, dxFront: 0.0, chamfer: 0 },
          { name: 'accommodationTier4', len: 13.3, wid: 13.4, capWid: 16.0, dxFront: 0.0, chamfer: 0 },
        ]
      : [
          { name: 'accommodationTier1', len: 18.6, wid: 19.8, capWid: 22.0, dxFront: 0.0, chamfer: 0 },
          { name: 'accommodationTier2', len: 17.4, wid: 18.0, capWid: 20.2, dxFront: 0.0, chamfer: 0 },
          { name: 'accommodationTier3', len: 16.4, wid: 16.2, capWid: 18.4, dxFront: 0.0, chamfer: 0 },
          { name: 'accommodationTier4', len: 15.6, wid: 14.4, capWid: 16.6, dxFront: 0.0, chamfer: 0 },
          { name: 'accommodationTier5', len: 14.6, wid: 12.8, capWid: 14.8, dxFront: 0.0, chamfer: 0 },
        ];

  // Grid kolom vertikal jendela muka depan (lurus sejajar dari lantai 2 hingga bawah anjungan, 📷 REF-007 MV MEDI SYDNEY).
  const frontWinGridZ = isHandy
    ? [-4.50, -2.80, -1.10, 1.10, 2.80, 4.50]
    : [-6.35, -4.65, -2.95, -1.25, 1.25, 2.95, 4.65, 6.35];

  const stairW = 0.72;
  const landingLen = 0.96;
  const tierInfo = [];

  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const isTopAcc = i === tiers.length - 1;
    const xFront = superMaxX + t.dxFront;
    const xBack = xFront - t.len;
    const xCenter = (xFront + xBack) / 2;
    const yBot = y0 + i * tierH;
    const yTop = yBot + tierH;
    const yMid = yBot + tierH / 2;

    // Bevel tipis 3 cm + overlap vertikal 6 cm agar dinding putih depan menyatu mulus tanpa garis celah antar-tingkat!
    const blockH = tierH + 0.06;
    const blockCenterY = i === 0 ? y0 + blockH / 2 : yMid;
    const block = rbox(t.len, blockH, t.wid, mats.white, { bevel: 0.03, seg: 1 });
    g.add(nm(t.name, at(block, xCenter, blockCenterY, 0)));

    // Pelat lantai dek atas tier (accommodationDeckCap):
    // - Lantai 1..N-1 (!isTopAcc): dimulai mundur 55 cm di belakang muka depan (capFront = xFront - 0,55) agar 0 sisa pelat terlihat di muka depan & 0 deckDripEdge!
    //   Koridor samping kiri-kanan & belakang tetap penuh rapi menopang pintu samping, rakit penolong, & tangga luar lurus beraturan!
    // - Lantai teratas (isTopAcc, Bridge Deck): memanjang +0,50 m ke depan untuk menopang catwalk anjungan + deckDripEdge!
    const capFront = isTopAcc ? xFront + 0.50 : xFront - 0.55;
    const capBack = xBack - 0.22;
    const capLen = capFront - capBack;
    const capX = (capFront + capBack) / 2;
    const capCut = 0;
    const capH = 0.18;
    const capCenterY = yTop + 0.05;
    const capTopY = capCenterY + capH / 2;

    const capBlock = rbox(capLen, capH, t.capWid, mats.deck, { bevel: 0.035, seg: 1 });
    g.add(nm('accommodationDeckCap', at(capBlock, capX, capCenterY, 0)));
    deckCapBoxes.push({
      tierIndex: i,
      name: `accommodationDeckCap#${i + 1}`,
      min: [capBack, capCenterY - capH / 2, -t.capWid / 2],
      max: [capFront, capTopY, +t.capWid / 2],
    });

    if (isTopAcc) {
      const dripW = Math.max(1.0, t.capWid - 0.10);
      g.add(nm('deckDripEdge', at(rbox(0.08, 0.18, dripW, mats.white, BEVEL_PRESET.plate), capFront + 0.04, capCenterY - 0.01, 0)));
    }

    // Khusus Tier 1 (Main Deck House): kolom penyangga koridor samping + rusuk penahan ombak depan (polos tanpa jendela depan karena green water 📐)
    if (i === 0) {
      for (const side of [-1, 1]) {
        const zCol = side * (t.capWid / 2 - 0.24);
        for (const f of [-0.44, -0.14, 0.14, 0.38]) {
          const cx = capX + f * capLen;
          const col = ibeam(0.24, 0.24, tierH + 0.04, mats.white, { axis: 'y', flangeT: 0.035, webT: 0.045 });
          g.add(nm('tierSupportColumn', at(col, cx, y0 + tierH / 2, zCol)));
        }
      }
      const stiffFracs = isPanamax ? [-0.36, -0.22, -0.07, 0.07, 0.22, 0.36] : [-0.40, -0.24, -0.08, 0.08, 0.24, 0.40];
      const stiffD = isPanamax ? 0.22 : 0.30;
      const stiffW = isPanamax ? 0.16 : 0.22;
      for (const f of stiffFracs) {
        g.add(nm('frontBulkheadStiffener', at(rbox(stiffD, tierH - 0.14, stiffW, mats.white, BEVEL_PRESET.steel), xFront + stiffD * 0.4, yMid, f * t.wid)));
      }
      for (const sgn of [-1, 1]) {
        pushBulkheadLight(xFront, yBot + tierH - 0.42, sgn * (t.wid * 0.15), '+x');
      }
    } else {
      // Lantai 2..N: jendela muka depan (+X) kecil kompak & lurus sejajar vertikal antar-tingkat (📷 REF-007 MV MEDI SYDNEY)
      const validCols = frontWinGridZ.filter((zPos) => Math.abs(zPos) + 0.31 + 0.95 <= t.wid / 2);
      addWindowRow(g, {
        positions: validCols,
        y: yMid + 0.16,
        faceCoord: xFront,
        axis: '+x',
        w: 0.62,
        h: 0.72,
      }, mats);
    }

    // Zona samping bebas bentrok: pintu di depan-tengah (di atas koridor cap bawah), jendela di tengah, tangga naik lurus rapi di zona belakang!
    const doorX = xFront - 2.05;
    for (const side of [-1, 1]) {
      const zWall = side * (t.wid / 2);
      addWeathertightDoor(
        g,
        { x: doorX, yBot: i === 0 ? y0 : yBot + 0.14, z: zWall, axis: side > 0 ? '+z' : '-z', tag: `${t.name}_${side > 0 ? 'stbd' : 'port'}` },
        mats,
        doorChecks
      );
      pushBulkheadLight(doorX, yBot + tierH - 0.38, zWall, side > 0 ? '+z' : '-z');
      pushBulkheadLight(xBack + 2.2, yBot + tierH - 0.38, zWall, side > 0 ? '+z' : '-z');
    }

    const winSideMaxX = doorX - 1.55;
    const winSideMinX = xBack + (i === 0 ? 1.8 : 3.45);
    const winSideSpan = Math.max(0, winSideMaxX - winSideMinX);
    const sideWinCount = winSideSpan >= 1.5 ? Math.max(2, Math.min(5, Math.round(winSideSpan / 1.95) + 1)) : (winSideSpan >= 0.4 ? 1 : 0);
    for (const ax of ['-z', '+z']) {
      addWindowRow(g, {
        count: sideWinCount,
        span: Math.max(0.25, winSideSpan),
        y: yMid + 0.16,
        faceCoord: (ax === '+z' ? 1 : -1) * (t.wid / 2),
        centerCoord: (winSideMinX + winSideMaxX) / 2,
        axis: ax,
        w: 0.62,
        h: 0.72,
      }, mats);
    }

    if (i >= 1) {
      for (const side of [-1, 1]) {
        addWindowRow(g, {
          count: 2,
          span: 1.75,
          y: yMid + 0.16,
          faceCoord: xBack,
          centerCoord: side * (t.wid * 0.36),
          axis: '-x',
          w: 0.62,
          h: 0.72,
        }, mats);
      }
    }

    // Tangga luar lurus beraturan di LUAR tepi cap[i] (0 tembus pelat/pagar, simetris & mudah dibaca di seluruh kelas!)
    const stLen = i === 0 ? 2.55 : Math.min(2.45, Math.max(2.05, t.len * 0.20));
    const stBotX = xBack + (i === 0 ? (isHandy ? 3.4 : isSupra ? 3.6 : 3.8) : 0.35);
    const stTopX = stBotX + stLen;
    const stFloorY = i === 0 ? y0 : tierInfo[i - 1].capTopY;
    const stZAbs = t.capWid / 2 + stairW / 2 + 0.05;
    const gateMinX = stTopX;
    const gateMaxX = stTopX + landingLen;

    for (const side of [-1, 1]) {
      const sz = side * stZAbs;
      addRealStair(stBotX, stFloorY, sz, stTopX, capTopY, sz, stairW, `stair_to_${t.name}_cap_${side > 0 ? 'stbd' : 'port'}`);
      addStairLanding({
        x0: gateMinX,
        x1: gateMaxX,
        zInner: side * (t.capWid / 2 - 0.02),
        zOuter: side * (t.capWid / 2 + stairW + 0.08),
        yTop: capTopY,
        ySupport: stFloorY,
        side,
      });
    }
    deckAccessList.push({ deck: `cap_${i + 1}`, stairTag: `stair_to_${t.name}_cap`, gate: [gateMinX, gateMaxX] });

    tierInfo.push({ ...t, xFront, xBack, xCenter, yBot, yTop, capFront, capBack, capCut, capTopY, gateMinX, gateMaxX });
  }

  // Helper rakit penolong (liferaft canister SOLAS detail 📐): kapsul berujung kubah lathe + 2 pita pengikat gelap + strip oranye + cradle pelana V + HRU!
  const raftProf = [
    [0.01, -0.66],
    [0.22, -0.60],
    [0.33, -0.46],
    [0.34, -0.02],
    [0.36, 0.00], // sambungan flens tengah kapsul
    [0.34, 0.02],
    [0.33, 0.46],
    [0.22, 0.60],
    [0.01, 0.66],
  ];
  const addDetailedLiferaft = (lx, yBase, rz, side) => {
    // Rangka dudukan cradle baja gelap + 2 pelana V menopang kapsul (0 melayang!)
    g.add(nm('liferaftCradle', at(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.62), M.darkSteel), lx, yBase + 0.03, rz)));
    for (const ox of [-0.36, 0.36]) {
      g.add(nm('liferaftCradle', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.56), M.darkSteel), lx + ox, yBase + 0.25, rz)));
      g.add(nm('liferaftCradle', at(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 0.64), M.darkSteel), lx + ox, yBase + 0.48, rz)));
    }
    // Kapsul kubah putih berprofil lathe horizontal (sumbu sepanjang X)
    const cap = lathe(raftProf, mats.white, 10);
    cap.rotation.z = Math.PI / 2;
    g.add(nm('liferaftCanister', at(cap, lx, yBase + 0.78, rz)));
    // 2 sabuk pengikat hitam melingkari kapsul ke cradle + unit pelepas hidrostatis (HRU) di bawah
    for (const ox of [-0.28, 0.28]) {
      const strap = cyl(0.355, 0.355, 0.06, M.darkSteel, 10);
      strap.rotation.z = Math.PI / 2;
      g.add(nm('liferaftCanister', at(strap, lx + ox, yBase + 0.78, rz)));
    }
    const band = cyl(0.365, 0.365, 0.05, orangeMat, 10);
    band.rotation.z = Math.PI / 2;
    g.add(nm('liferaftCanister', at(band, lx, yBase + 0.78, rz)));
    g.add(nm('liferaftCradle', at(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.10), M.darkSteel), lx, yBase + 0.26, rz + side * 0.24)));
  };

  // --- 1b. Pagar Keliling Lengkap pada Setiap Koridor Samping (Tier 1 Cap .. Tier N-1 Cap) dengan Bukaan Gerbang Tangga! ---
  const t1 = tierInfo[0];
  const aftDeckW = t1.capWid * 0.88;
  for (let i = 1; i < tierInfo.length; i++) {
    const prev = tierInfo[i - 1];
    const curr = tierInfo[i];
    const railY = prev.capTopY;
    const rFront = prev.capFront - 0.14;
    const rBack = prev.capBack + 0.14;
    const rHalfW = prev.capWid / 2 - 0.14;

    // 1. Pagar penutup ujung depan koridor samping (mundur bersih 69 cm di belakang muka depan!)
    for (const side of [-1, 1]) {
      addRail(rFront, side * (curr.wid / 2 + 0.05), rFront, side * rHalfW, railY);
    }

    // 2. Pagar samping kiri & kanan dengan gerbang resmi di bordes tangga
    const sideLen = Math.abs(rFront - rBack);
    const gateT0 = sideLen > 0.2 ? THREE.MathUtils.clamp((rFront - prev.gateMaxX) / sideLen, 0, 1) : 0;
    const gateT1 = sideLen > 0.2 ? THREE.MathUtils.clamp((rFront - prev.gateMinX) / sideLen, 0, 1) : 0;

    for (const side of [-1, 1]) {
      const rz = side * rHalfW;
      addRailWithGaps(rFront, rz, rBack, rz, railY, [[gateT0, gateT1]]);
      if (i === 1) pushLifebuoy((rFront + prev.gateMaxX) * 0.5, railY + 0.72, rz + side * 0.06, 0);

      // 3. Pagar belakang koridor samping
      if (i === 1) {
        const aftOuterZ = side * (aftDeckW / 2 - 0.14);
        addRail(rBack, rz, rBack, aftOuterZ, railY);
      } else {
        const zInnerStop = side * Math.max(0.2, curr.wid / 2 - 0.05);
        addRail(rBack, rz, rBack, zInnerStop, railY);
      }
    }

    // Rakit penolong detail (2 unit/sisi) di koridor luar Boat Deck (di belakang pintu samping, bebas pintu & tangga!)
    if (i === 1) {
      const boatDeckY = prev.capTopY;
      for (const side of [-1, 1]) {
        const rz = side * (prev.capWid / 2 - 0.56);
        for (let k = 0; k < 2; k++) {
          const lx = curr.xFront - 3.65 - k * 1.55;
          addDetailedLiferaft(lx, boatDeckY, rz, side);
        }
      }
    }
  }

  // Tangga lambung (accommodation ladder / gangway terlipat) mengikuti kontur tepi dek di sisi dalam gunwale (0 melayang & 0 tembus!)
  const gangLen = isHandy ? 6.6 : 7.8;
  const gwXMax = t1.xFront + 1.0;
  const gwXMin = gwXMax - gangLen;
  const uMinGw = THREE.MathUtils.clamp((gwXMin + loa / 2) / loa, 0.01, 0.99);
  const uMaxGw = THREE.MathUtils.clamp((gwXMax + loa / 2) / loa, 0.01, 0.99);
  // Inset 0,88 m dari tepi luar lambung → bersih di sisi dalam deckGunwale (tebal 0,22 m) & bersih dari kolom tier 1!
  const zGwBack = hullPoint(spec, uMinGw, 1.0).zHalf - 0.88;
  const zGwFwd = hullPoint(spec, uMaxGw, 1.0).zHalf - 0.88;
  for (const side of [-1, 1]) {
    const gw = buildStowedGangway(gangLen, side, mats);
    const z0 = side * zGwBack;
    const z1 = side * zGwFwd;
    gw.position.set((gwXMin + gwXMax) * 0.5, y0, (z0 + z1) * 0.5);
    gw.rotation.y = -Math.atan2(z1 - z0, gwXMax - gwXMin);
    g.add(gw);
  }

  // --- 2. Area Gedung Dekat Cerobong: Engine Casing, Swedged Ribs, Ventilasi, AHU, & Provision Crane ---
  const t2 = tierInfo[1];
  const tTopAcc = tierInfo[tierInfo.length - 1];

  const casLoLen = isHandy ? 5.2 : isSupra ? 5.8 : 7.0;
  const casLoWid = beam * (isHandy ? 0.24 : isSupra ? 0.25 : 0.27);
  const casLoFront = t2.xBack + 0.65;
  const casLoBack = casLoFront - casLoLen;
  const casLoX = (casLoFront + casLoBack) / 2;
  const casLoH = tierH * 2 + 0.08;

  g.add(nm('engineCasingLower', at(rbox(casLoLen, casLoH, casLoWid, mats.white, { bevel: 0.09, seg: 2 }), casLoX, y0 + casLoH / 2, 0)));
  addSwedgedWallRibs(g, { xFace: casLoBack, yBot: y0, h: casLoH, wid: casLoWid, count: isPanamax ? 5 : 4, mat: mats.white });

  const aftDeckFront = t1.capBack + 0.25;
  const aftDeckBack = casLoBack - 0.35;
  const aftDeckLen = aftDeckFront - aftDeckBack;
  const aftDeckX = (aftDeckFront + aftDeckBack) / 2;
  const aftDeckY = t1.capTopY;
  const aftSideW = (aftDeckW - casLoWid) / 2;

  for (const side of [-1, 1]) {
    const zSide = side * (casLoWid / 2 + aftSideW / 2);
    g.add(nm('aftCasingDeck', at(rbox(aftDeckLen, 0.18, aftSideW, mats.deck, { bevel: 0.035, seg: 1 }), aftDeckX, aftDeckY - 0.09, zSide)));
    const zCol = side * (aftDeckW / 2 - 0.30);
    for (const cx of [aftDeckBack + 0.35, casLoX + 0.6]) {
      const col = ibeam(0.24, 0.24, tierH + 0.04, mats.white, { axis: 'y', flangeT: 0.035, webT: 0.045 });
      g.add(nm('aftDeckColumn', at(col, cx, y0 + tierH / 2, zCol)));
    }
    const rOuterZ = side * (aftDeckW / 2 - 0.14);
    addRail(t1.capBack + 0.14, rOuterZ, aftDeckBack + 0.14, rOuterZ, aftDeckY);
    addRail(aftDeckBack + 0.14, rOuterZ, aftDeckBack + 0.14, side * (casLoWid / 2 + 0.12), aftDeckY);

    const doorErX = casLoBack + 1.25;
    addWeathertightDoor(
      g,
      { x: doorErX, yBot: y0, z: side * (casLoWid / 2), axis: side > 0 ? '+z' : '-z', tag: `engineRoom_${side > 0 ? 'stbd' : 'port'}` },
      mats,
      doorChecks
    );
    pushBulkheadLight(doorErX, y0 + tierH - 0.42, side * (casLoWid / 2), side > 0 ? '+z' : '-z');

    // Trunk ventilasi kamar mesin duduk RAPI di atas aftCasingDeck, bersih di belakang dinding belakang tier 1 & di depan rearServiceStair!
    const vtLen = isHandy ? 1.10 : 1.40;
    const vtDepth = 0.76;
    const vtX = Math.max(casLoBack + 2.85, Math.min(casLoFront - 1.15, t1.xBack - vtLen / 2 - 0.15));
    const vtH = tierH * 0.88;
    g.add(nm('engineVentTrunk', at(rbox(vtLen, vtH, vtDepth, mats.white, { bevel: 0.04, seg: 1 }), vtX, aftDeckY + vtH / 2, side * (casLoWid / 2 + vtDepth / 2))));
    g.add(nm('engineVentTrunk', at(rbox(vtLen + 0.10, 0.10, vtDepth + 0.10, M.darkSteel, BEVEL_PRESET.plate), vtX, aftDeckY + vtH + 0.04, side * (casLoWid / 2 + vtDepth / 2))));
    addLouverPanel(g, { x: vtX, y: aftDeckY + vtH * 0.56, z: side * (casLoWid / 2 + vtDepth + 0.02), w: vtLen - 0.28, h: 0.96, axis: side > 0 ? '+z' : '-z', slats: 4 });
    recordBox(
      `ventTrunk_${side > 0 ? 'stbd' : 'port'}`,
      [vtX - vtLen / 2, aftDeckY, side > 0 ? casLoWid / 2 : -(casLoWid / 2 + vtDepth)],
      [vtX + vtLen / 2, aftDeckY + vtH + 0.10, side > 0 ? casLoWid / 2 + vtDepth : -casLoWid / 2]
    );

    // Unit pendingin / AHU dek belakang detail (skid dasar, kabinet, kisi kipas & louver, ducting siku ke casing, panel kontrol, & pipa kondensat 📐)
    if (side < 0) {
      const ahuX = casLoBack + 1.55;
      const ahuZ = side * (casLoWid / 2 + 1.15);
      // Skid rangka dasar baja menancap ke dek
      g.add(nm('deckAhuUnit', at(new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.10, 1.16), M.darkSteel), ahuX, aftDeckY + 0.05, ahuZ)));
      // Kabinet utama berpanel + atap miring tipis
      g.add(nm('deckAhuUnit', at(rbox(1.76, 1.18, 1.04, M.steel, BEVEL_PRESET.steel), ahuX, aftDeckY + 0.69, ahuZ)));
      g.add(nm('deckAhuUnit', at(new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.06, 1.10), M.darkSteel), ahuX, aftDeckY + 1.31, ahuZ)));
      // Kisi louver intake gelap di sisi luar (-Z) + boks kipas kondensor atas
      addLouverPanel(g, { x: ahuX - 0.30, y: aftDeckY + 0.72, z: ahuZ - 0.53, w: 0.90, h: 0.72, axis: '-z', slats: 4 });
      g.add(nm('deckAhuUnit', at(cyl(0.32, 0.34, 0.18, M.darkSteel, 10), ahuX + 0.38, aftDeckY + 1.40, ahuZ)));
      // Boks panel kontrol listrik di sisi depan kabinet
      g.add(nm('deckAhuUnit', at(rbox(0.14, 0.56, 0.42, mats.white, BEVEL_PRESET.plate), ahuX + 0.93, aftDeckY + 0.76, ahuZ - 0.16)));
      // Saluran udara (supply duct) menghubungkan AHU langsung masuk ke dinding engineCasingLower!
      const ductLenZ = Math.abs(ahuZ) - 0.52 - casLoWid / 2;
      if (ductLenZ > 0.05) {
        g.add(nm('deckAhuUnit', at(rbox(0.62, 0.54, ductLenZ + 0.12, M.steel, BEVEL_PRESET.plate), ahuX - 0.18, aftDeckY + 0.82, -(casLoWid / 2 + ductLenZ / 2))));
        g.add(nm('deckAhuUnit', at(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.64, 0.08), M.darkSteel), ahuX - 0.18, aftDeckY + 0.82, -(casLoWid / 2 + 0.04))));
      }
      recordBox('deckAhuUnit', [ahuX - 0.95, aftDeckY, ahuZ - 0.58], [ahuX + 0.95, aftDeckY + 1.50, ahuZ + 0.58]);
    }

    if (isPanamax || side > 0) {
      const pCrane = buildProvisionCrane(side, isPanamax, mats);
      pCrane.position.set(casLoBack + 1.35, aftDeckY, side * (casLoWid / 2 + aftSideW * 0.62));
      g.add(pCrane);
    }
  }

  // Lampu navigasi buritan putih (stern light 📐 COLREGs) terpasang di dinding belakang engineCasingLower menghadap -X
  g.add(nm('sternLightHousing', at(rbox(0.22, 0.24, 0.30, M.darkSteel, BEVEL_PRESET.plate), casLoBack - 0.11, aftDeckY + 0.85, 0)));
  g.add(nm('sternLight', at(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.22), lightWhiteMat), casLoBack - 0.22, aftDeckY + 0.85, 0)));

  // Casing Atas (dipastikan bersih di belakang seluruh accommodationDeckCap agar 0 tembus!)
  const casUpLen = isHandy ? 4.4 : isSupra ? 5.0 : 5.8;
  const casUpWid = beam * (isHandy ? 0.19 : 0.21);
  const tRefUpper = tierInfo[Math.min(isPanamax ? 3 : 2, tierInfo.length - 1)];
  const casUpFront = Math.min(casLoFront - 0.35, tRefUpper.capBack - 0.42);
  const casUpBack = casUpFront - casUpLen;
  const casUpX = (casUpFront + casUpBack) / 2;
  const casUpBotY = y0 + tierH * 2;
  const casUpTopY = y0 + tierH * (isHandy ? 2.95 : isSupra ? 3.45 : 4.15);
  const casUpH = casUpTopY - casUpBotY;

  g.add(nm('funnelCasing', at(rbox(casUpLen, casUpH, casUpWid, mats.white, { bevel: 0.09, seg: 2 }), casUpX, casUpBotY + casUpH / 2, 0)));
  addSwedgedWallRibs(g, { xFace: casUpBack, yBot: casUpBotY, h: casUpH, wid: casUpWid, count: 4, mat: mats.white });

  for (const side of [-1, 1]) {
    addLouverPanel(g, { x: casUpX - 0.1, y: casUpBotY + casUpH * 0.54, z: side * (casUpWid / 2 + 0.04), w: Math.min(3.1, casUpLen * 0.58), h: 1.48, axis: side > 0 ? '+z' : '-z', slats: 4 });
    const exhaustFan = cyl(0.42, 0.48, 0.68, M.darkSteel, 12);
    exhaustFan.rotation.x = Math.PI / 2;
    g.add(nm('engineRoomFan', at(exhaustFan, casUpX - casUpLen * 0.34, casUpBotY + casUpH * 0.26, side * (casUpWid / 2 + 0.32))));
  }

  // Jembatan dek casing tengah + tangga servis luar bebas tembus + bukaan gerbang pagar!
  const midCasDeckTopY = casUpBotY + 0.12;
  const midCasW = casLoWid + 0.55;
  const midCasL = casLoLen + 0.35;
  g.add(nm('funnelBridgeDeck', at(rbox(midCasL, 0.16, midCasW, mats.deck, { bevel: 0.035, seg: 1 }), casLoX, midCasDeckTopY - 0.08, 0)));
  const mcBack = casLoX - midCasL / 2 + 0.14;
  const mcFront = casLoX + midCasL / 2 - 0.14;
  const mcHalfW = midCasW / 2 - 0.14;
  const rearStStart = casLoBack + 0.25;
  const rearStEnd = Math.min(casLoBack + 2.15, casLoFront - 2.65);
  const rearLandEnd = rearStEnd + 0.88;
  const rearStZ = midCasW / 2 + 0.36 + 0.05; // 5 cm bersih di luar tepi funnelBridgeDeck!

  addRealStair(rearStStart, aftDeckY, rearStZ, rearStEnd, midCasDeckTopY, rearStZ, 0.72, 'rearServiceStair');
  addStairLanding({
    x0: rearStEnd,
    x1: rearLandEnd,
    zInner: midCasW / 2 - 0.02,
    zOuter: midCasW / 2 + 0.72 + 0.08,
    yTop: midCasDeckTopY,
    ySupport: aftDeckY,
    side: 1,
  });
  deckAccessList.push({ deck: 'funnelBridgeDeck', stairTag: 'rearServiceStair', gate: [rearStEnd, rearLandEnd] });

  addRail(mcBack, -mcHalfW, mcBack, +mcHalfW, midCasDeckTopY);
  // Sisi kiri penuh, sisi kanan dengan bukaan gerbang bordes tangga servis
  addRail(mcFront, -mcHalfW, mcBack, -mcHalfW, midCasDeckTopY);
  const mcLen = Math.abs(mcFront - mcBack);
  const mcGateT0 = THREE.MathUtils.clamp((mcFront - rearLandEnd) / mcLen, 0, 1);
  const mcGateT1 = THREE.MathUtils.clamp((mcFront - rearStEnd) / mcLen, 0, 1);
  addRailWithGaps(mcFront, +mcHalfW, mcBack, +mcHalfW, midCasDeckTopY, [[mcGateT0, mcGateT1]]);

  // Platform servis cerobong + tangga vertikal akses dari funnelBridgeDeck + gerbang pagar + 2 lampu sorot cerobong!
  const fnPlatL = casUpLen + 0.55;
  const fnPlatW = casUpWid + 0.55;
  const fnPlatTopY = casUpTopY + 0.14;
  g.add(nm('funnelServiceDeck', at(rbox(fnPlatL, 0.16, fnPlatW, M.grating, BEVEL_PRESET.steel), casUpX, fnPlatTopY - 0.08, 0)));
  const fpBack = casUpX - fnPlatL / 2 + 0.14;
  const fpFront = casUpX + fnPlatL / 2 - 0.14;
  const fpHalfW = fnPlatW / 2 - 0.14;
  // Gerbang tangga servis di sisi belakang tengah platform cerobong
  const fnGateHalf = 0.42;
  const fpSpan = fpHalfW * 2;
  addRailWithGaps(fpBack, -fpHalfW, fpBack, +fpHalfW, fnPlatTopY, [[0.5 - fnGateHalf / fpSpan, 0.5 + fnGateHalf / fpSpan]], 1.02, 'funnelDeckRail');
  addRail(fpFront, -fpHalfW, fpFront, +fpHalfW, fnPlatTopY, 1.02, 'funnelDeckRail');
  for (const side of [-1, 1]) {
    addRail(fpFront, side * fpHalfW, fpBack, side * fpHalfW, fnPlatTopY, 1.02, 'funnelDeckRail');
    // 2 lampu sorot cerobong menghadap ke atas-tengah menyinari pita cerobong
    g.add(buildFloodlightUnit(casUpX + 0.2, fnPlatTopY, side * (fpHalfW - 0.25), { tiltZ: 0.48, rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2, mountDir: 1, lightMat: lightWarmMat }));
  }

  // Tangga vertikal akses ke platform cerobong menempel ke dinding belakang funnelCasing
  const ladX = casUpBack - 0.34;
  const ladH = fnPlatTopY - midCasDeckTopY;
  for (const sz of [-0.24, 0.24]) {
    g.add(nm('funnelAccessLadder', at(cyl(0.028, 0.028, ladH + 1.02, M.steel, 6), ladX, midCasDeckTopY + (ladH + 1.02) / 2, sz)));
    // Braket pengikat tangga ke casing
    for (const fy of [0.25, 0.65, 0.95]) {
      g.add(nm('funnelAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.05), M.darkSteel), casUpBack - 0.17, midCasDeckTopY + ladH * fy, sz)));
    }
  }
  const nRungs = Math.max(6, Math.round(ladH / 0.32));
  for (let r = 1; r <= nRungs; r++) {
    const ry = midCasDeckTopY + (r / (nRungs + 0.3)) * ladH;
    const rung = cyl(0.018, 0.018, 0.48, M.steel, 6);
    rung.rotation.x = Math.PI / 2;
    g.add(nm('funnelAccessLadder', at(rung, ladX, ry, 0)));
  }
  deckAccessList.push({ deck: 'funnelServiceDeck', stairTag: 'funnelAccessLadder', gate: [-fnGateHalf, fnGateHalf] });

  // --- 3. Cerobong Asap Aerodinamis + Scrubber/Silencer + 4 Pipa Knalpot ---
  const fnH = isHandy ? 6.8 : isSupra ? 7.6 : 8.0;
  const fnScale = isHandy ? 0.84 : isSupra ? 0.92 : 1.0;
  const fnShape = new THREE.Shape();
  fnShape.moveTo(-2.30 * fnScale, 0);
  fnShape.lineTo(+2.30 * fnScale, 0);
  fnShape.lineTo(+1.20 * fnScale, fnH * 0.74);
  fnShape.lineTo(-2.70 * fnScale, fnH * 0.74);
  fnShape.closePath();

  const funnelG = new THREE.Group();
  funnelG.name = 'funnel';
  funnelG.position.set(casUpX - 0.05, fnPlatTopY - 0.04, 0);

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

  // --- 4. Anjungan Navigasi Miring (±13°) duduk FLUSH di atas accommodationDeckCap teratas (0 tembus!) ---
  const brLen = (isHandy ? 6.6 : 7.4) * Math.min(1, scaleL + 0.08);
  const brWid = tTopAcc.wid - 0.20;
  const brH = 3.05;
  const brSlope = 0.68;
  // Duduk 100% di dalam tapak accommodationDeckCap teratas (di belakang chamfer depan!)
  const brFrontBot = tTopAcc.xFront - (tTopAcc.chamfer > 0 ? 0.25 : 0.10);
  const brBack = brFrontBot - brLen;
  const brCenter = (brFrontBot + brBack) / 2;
  const yBrBot = tTopAcc.capTopY; // tepat di atas permukaan accommodationDeckCap teratas → 0 tembus!
  const yBrTop = yBrBot + brH;

  const brShape = new THREE.Shape();
  brShape.moveTo(brBack, yBrBot);
  brShape.lineTo(brFrontBot, yBrBot);
  brShape.lineTo(brFrontBot + brSlope, yBrTop);
  brShape.lineTo(brBack, yBrTop);
  brShape.closePath();
  const bridgeBox = extrude(brShape, brWid, mats.white, { bevel: 0.08, curveSegments: 4, bevelSegments: 2 });
  bridgeBox.geometry.translate(0, 0, -brWid / 2);
  g.add(nm('navigationBridge', bridgeBox));

  // Pintu akses belakang anjungan menuju dek belakang Bridge Deck
  addWeathertightDoor(g, { x: brBack, yBot: yBrBot, z: -2.0, axis: '-x', tag: 'bridgeAftDoor' }, mats, doorChecks);
  pushBulkheadLight(brBack, yBrBot + 2.35, -2.0, '-x');

  const roofFront = brFrontBot + brSlope + 0.85;
  const roofBack = brBack - 0.35;
  const roofLen = roofFront - roofBack;
  const roofCenter = (roofFront + roofBack) / 2;
  const roofWid = brWid + 1.2;
  g.add(nm('bridgeRoof', at(rbox(roofLen, 0.26, roofWid, mats.white, { bevel: 0.055, seg: 1 }), roofCenter, yBrTop + 0.13, 0)));

  const brTilt = Math.atan2(brSlope, brH);
  const winBandW = brWid - 0.06; // melebar penuh sampai sudut agar menyatu mulus dengan kaca samping kiri-kanan!
  const winY = yBrBot + 1.80;
  const winH = 1.10;
  const winX = brFrontBot + ((winY - yBrBot) / brH) * brSlope;
  const winFrame = rbox(0.14, winH + 0.14, winBandW + 0.10, M.darkSteel, { bevel: 0.02, seg: 1 });
  winFrame.position.set(winX + 0.02, winY, 0);
  winFrame.rotation.z = -brTilt;
  g.add(nm('bridgeWindowFrame', winFrame));

  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, winH - 0.02, winBandW - 0.04), mats.glass);
  winGlass.position.set(winX + 0.065, winY, 0);
  winGlass.rotation.z = -brTilt;
  g.add(nm('bridgeWindowGlass', winGlass));

  for (const f of [-0.40, -0.24, -0.08, 0.08, 0.24, 0.40]) {
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.10, winH + 0.02, 0.08), M.darkSteel);
    mull.position.set(winX + 0.075, winY, f * winBandW);
    mull.rotation.z = -brTilt;
    g.add(nm('bridgeWindowFrame', mull));
  }
  // Kaca anjungan sisi kiri & kanan trapesium miring 13° MENYATU MENERUS dengan sudut kaca depan (wrap-around bridge windows 📷!)
  const swYBot = winY - winH / 2;
  const swYTop = winY + winH / 2;
  const swXFrontBot = brFrontBot + ((swYBot - yBrBot) / brH) * brSlope + 0.05;
  const swXFrontTop = brFrontBot + ((swYTop - yBrBot) / brH) * brSlope + 0.05;
  const swXBack = brFrontBot - 3.05;
  const makeSideWinShape = (pad) => {
    const sh = new THREE.Shape();
    sh.moveTo(swXBack - pad, swYBot - pad);
    sh.lineTo(swXFrontBot + pad, swYBot - pad);
    sh.lineTo(swXFrontTop + pad, swYTop + pad);
    sh.lineTo(swXBack - pad, swYTop + pad);
    sh.closePath();
    return sh;
  };
  const swFrameShape = makeSideWinShape(0.07);
  const swGlassShape = makeSideWinShape(-0.01);
  for (const side of [-1, 1]) {
    const swFr = new THREE.Mesh(new THREE.ExtrudeGeometry(swFrameShape, { depth: 0.10, bevelEnabled: false }), M.darkSteel);
    swFr.position.z = side > 0 ? brWid / 2 - 0.04 : -(brWid / 2 + 0.06);
    g.add(nm('bridgeWindowFrame', swFr));
    const swGl = new THREE.Mesh(new THREE.ExtrudeGeometry(swGlassShape, { depth: 0.05, bevelEnabled: false }), mats.glass);
    swGl.position.z = side > 0 ? brWid / 2 + 0.035 : -(brWid / 2 + 0.085);
    g.add(nm('bridgeWindowGlass', swGl));
    // 2 tiang mullion tipis di kaca samping
    for (const mx of [brFrontBot - 0.95, brFrontBot - 2.00]) {
      g.add(nm('bridgeWindowFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, winH + 0.02, 0.08), M.darkSteel), mx, winY, side * (brWid / 2 + 0.055))));
    }
  }

  // Catwalk depan kaca duduk rapi di atas accommodationDeckCap teratas + konsol gusset tertambat ke dinding depan tTopAcc + 4 lampu sorot dek ber-braket & lensa menyala!
  const cwW = brWid + 0.2;
  const cwFront = tTopAcc.capFront + 0.18;
  const cwDepth = cwFront - brFrontBot;
  const cwX = (brFrontBot + cwFront) / 2;
  g.add(nm('bridgeFrontCatwalk', at(rbox(cwDepth, 0.08, cwW, M.grating, BEVEL_PRESET.plate), cwX, yBrBot + 0.04, 0)));
  addRail(cwFront - 0.06, -cwW / 2 + 0.08, cwFront - 0.06, +cwW / 2 - 0.08, yBrBot + 0.08, 0.96, 'bridgeCatwalkRail');
  // Pagar pengembali ujung kiri-kanan catwalk depan
  for (const side of [-1, 1]) {
    addRail(cwFront - 0.06, side * (cwW / 2 - 0.08), brFrontBot + 0.04, side * (cwW / 2 - 0.08), yBrBot + 0.08, 0.96, 'bridgeCatwalkRail');
  }
  for (const f of [-0.40, -0.14, 0.14, 0.40]) {
    const gz = f * cwW;
    // Gusset tertambat langsung ke dinding depan tTopAcc (xFront) dan bawah cap teratas (0 melayang!)
    const gusW = Math.max(0.32, tTopAcc.capFront - tTopAcc.xFront - 0.02);
    const gus = gussetPlate(gusW, 0.56, 0.08, mats.white);
    gus.scale.y = -1;
    g.add(nm('bridgeCatwalkBracket', at(gus, tTopAcc.xFront - 0.02, tTopAcc.yTop - 0.04, gz)));
    // Lampu sorot dek lengkap dengan braket yoke menempel ke bawah catwalk & lensa menyala
    g.add(buildFloodlightUnit(cwFront - 0.14, yBrBot, gz, { tiltZ: -0.38, rotY: 0, mountDir: -1, lightMat: lightWarmMat }));
  }

  const signW = Math.min(7.8, brWid * 0.56);
  const signBoard = buildBridgeSignboard(signW, 1.25, spec.classLabel || 'Panamax');
  signBoard.position.set(cwFront + 0.02, yBrBot + 0.58, 0);
  signBoard.rotation.y = Math.PI / 2;
  g.add(nm('bridgeFrontSignboard', signBoard));

  // Sayap Anjungan (Bridge Wings): lantai sejajar FLUSH dengan permukaan atas accommodationDeckCap teratas (0 tembus!)
  const wingSpanHalf = beam * (isPanamax ? 0.496 : 0.49);
  const wingLenX = 3.0;
  const wingCenterX = brFrontBot - 1.45; // wingFrontX = brFrontBot + 0.05 (di belakang chamfer cap teratas!)
  const wingFrontX = wingCenterX + wingLenX / 2;
  const wingBackX = wingCenterX - wingLenX / 2;
  const wingInnerZ = tTopAcc.capWid / 2; // bertemu rata (butt-joint) di tepi luar cap teratas → 0 overlap & 0 z-fighting!
  const wingExt = wingSpanHalf - wingInnerZ;
  const wingFloorT = 0.24;

  for (const side of [-1, 1]) {
    const zMid = side * (wingInnerZ + wingExt / 2);
    // Lantai sayap top = yBrBot (flush sempurna dengan accommodationDeckCap#5!)
    g.add(nm('bridgeWingFloor', at(rbox(wingLenX, wingFloorT, wingExt, mats.white, { bevel: 0.04, seg: 1 }), wingCenterX, yBrBot - wingFloorT / 2, zMid)));
    // Dinding depan sayap mulai dari z = brWid/2 (menyambung rapat ke dinding samping anjungan di atas cap!)
    const wallSpanZ = wingSpanHalf - brWid / 2;
    const wallMidZ = side * (brWid / 2 + wallSpanZ / 2);
    g.add(nm('bridgeWingWall', at(rbox(0.22, 1.18, wallSpanZ + 0.06, mats.white, { bevel: 0.04, seg: 1 }), wingFrontX - 0.11, yBrBot + 0.59, wallMidZ)));
    g.add(nm('bridgeWingWall', at(rbox(wingLenX, 1.18, 0.22, mats.white, { bevel: 0.04, seg: 1 }), wingCenterX, yBrBot + 0.59, side * (wingSpanHalf - 0.11))));

    // Khusus Panamax: jendela intip lantai sayap anjungan (bridge wing floor viewing window 📐 untuk melongok ke bawah ke dinding Terusan Panama!)
    // Duduk RATA HORIZONTAL di lantai ujung sayap (0 menabrak bridgeWingWall!)
    if (isPanamax) {
      const fwZ = side * (wingSpanHalf - 0.72);
      const fwX = wingCenterX - 0.35;
      g.add(nm('bridgeWingFloorWindow', at(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.03, 0.66), M.darkSteel), fwX, yBrBot + 0.012, fwZ)));
      g.add(nm('bridgeWingFloorWindow', at(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.036, 0.52), mats.glass), fwX, yBrBot + 0.014, fwZ)));
      g.add(nm('bridgeWingFloorWindow', at(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.03, 0.66), M.darkSteel), fwX, yBrBot - wingFloorT - 0.01, fwZ)));
    }

    const standZ = side * (wingSpanHalf - 0.78);
    g.add(nm('bridgeWingConsole', at(rbox(0.72, 1.10, 0.62, mats.white, BEVEL_PRESET.steel), wingCenterX + 0.52, yBrBot + 0.55, standZ)));
    g.add(nm('bridgeWingConsolePanel', at(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.50), M.darkSteel), wingCenterX + 0.55, yBrBot + 1.15, standZ)));

    // Searchlight / lampu sorot manuver sayap anjungan berdiri di atas dinding depan sayap
    g.add(buildFloodlightUnit(wingFrontX - 0.11, yBrBot + 1.18, side * (wingSpanHalf - 1.45), { tiltZ: -0.22, rotY: side * -0.18, mountDir: 1, lightMat: lightWarmMat }));

    // Lampu navigasi sisi COLREGs 112,5° detail (merah port / hijau stbd 📐):
    // layar sekat sudut berbentuk L (dinding belakang + sekat dalam panjang), pelindung atas-bawah, braket tempel dinding, lensa Fresnel ber-cincin, & pipa kabel!
    const navX = wingFrontX + 0.16;
    const navZ = side * (wingSpanHalf - 0.28);
    const navY = yBrBot + 0.96;
    // Dinding belakang & sekat sudut dalam panjang (pemotong busur 112,5° COLREGs)
    g.add(nm('navLightHousing', at(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.42), M.darkSteel), navX - 0.24, navY, navZ)));
    g.add(nm('navLightHousing', at(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.48, 0.05), M.darkSteel), navX + 0.10, navY, navZ - side * 0.19)));
    // Pelindung atas (visor) & alas bawah + braket penyangga menempel bridgeWingWall
    g.add(nm('navLightVisor', at(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.44), M.darkSteel), navX + 0.10, navY + 0.25, navZ)));
    g.add(nm('navLightHousing', at(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.42), M.darkSteel), navX + 0.10, navY - 0.24, navZ)));
    g.add(nm('navLightHousing', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.26), M.darkSteel), navX - 0.30, navY - 0.12, navZ)));
    // Dudukan atas-bawah lampu + lensa Fresnel menyala ber-cincin penguat + pipa kabel kecil
    g.add(nm('navLightHousing', at(cyl(0.14, 0.15, 0.07, M.darkSteel, 10), navX + 0.02, navY + 0.18, navZ + side * 0.02)));
    g.add(nm('navLightHousing', at(cyl(0.15, 0.16, 0.08, M.darkSteel, 10), navX + 0.02, navY - 0.17, navZ + side * 0.02)));
    g.add(nm('navSideLight', at(cyl(0.125, 0.125, 0.28, side < 0 ? portLightMat : stbdLightMat, 12), navX + 0.02, navY, navZ + side * 0.02)));
    for (const fy of [-0.07, 0.07]) {
      g.add(nm('navLightHousing', at(cyl(0.135, 0.135, 0.018, M.darkSteel, 10), navX + 0.02, navY + fy, navZ + side * 0.02)));
    }
    g.add(pipeBetween(new THREE.Vector3(navX + 0.02, navY - 0.22, navZ), new THREE.Vector3(navX - 0.24, navY - 0.36, navZ), 0.02, M.darkSteel, 'navLightHousing', 5));

    // Pagar belakang sayap anjungan menyambung dari tepi cap teratas sampai ujung sayap
    const rxBack = wingBackX + 0.08;
    addRail(rxBack, side * (tTopAcc.capWid / 2 - 0.14), rxBack, side * (wingSpanHalf - 0.14), yBrBot, 1.04, 'bridgeWingRail');
    pushLifebuoy(rxBack - 0.08, yBrBot + 0.78, side * (wingSpanHalf - 1.35), Math.PI / 2);

    // Konsol diagonal sayap anjungan: bertumpu di SISI LUAR pelat dek teras di bawahnya (tPrev.capWid/2 + 0,08 m) →
    // 100% di luar ruang koridor, 0 tembus weathertightDoor, & 0 tembus terraceHandrail (📷 MV MEDI SYDNEY)!
    const tPrevAcc = tierInfo[tierInfo.length - 2];
    const brAnchorZ = tPrevAcc.capWid / 2 + 0.08;
    const brAnchorY = tPrevAcc.capTopY - 0.12;
    for (const ox of [-wingLenX * 0.32, wingLenX * 0.32]) {
      const topAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot - wingFloorT + 0.04, side * (wingSpanHalf - 0.75));
      const wallAnchor = new THREE.Vector3(wingCenterX + ox, brAnchorY, side * brAnchorZ);
      g.add(strutBetween(topAnchor, wallAnchor, 0.30, mats.white, 'bridgeWingBracket'));
      g.add(strutBetween(
        new THREE.Vector3(wingCenterX + ox, yBrBot - wingFloorT + 0.04, side * (tTopAcc.capWid / 2 - 0.02)),
        new THREE.Vector3(wingCenterX + ox, yBrBot - wingFloorT + 0.04, side * (wingSpanHalf - 0.70)),
        0.18,
        mats.white,
        'bridgeWingBracket'
      ));
    }
  }

  // --- 4b. Pagar Keliling Lengkap pada Bridge Deck (accommodationDeckCap teratas, #5 di Panamax!) dengan Gerbang Tangga! ---
  const brDeckBack = tTopAcc.capBack + 0.14;
  const brDeckHalfW = tTopAcc.capWid / 2 - 0.14;
  const brSideStart = wingBackX + 0.08;
  const brSideLen = Math.abs(brSideStart - brDeckBack);
  const brGateT0 = brSideLen > 0.2 ? THREE.MathUtils.clamp((brSideStart - tTopAcc.gateMaxX) / brSideLen, 0, 1) : 0;
  const brGateT1 = brSideLen > 0.2 ? THREE.MathUtils.clamp((brSideStart - tTopAcc.gateMinX) / brSideLen, 0, 1) : 0;

  for (const side of [-1, 1]) {
    const rz = side * brDeckHalfW;
    addRailWithGaps(brSideStart, rz, brDeckBack, rz, yBrBot, [[brGateT0, brGateT1]]);
  }
  // Pagar belakang penuh di tepi buritan Bridge Deck!
  addRail(brDeckBack, -brDeckHalfW, brDeckBack, +brDeckHalfW, yBrBot);

  // --- 5. Compass Deck (Atap Anjungan): Tangga Akses dari Bridge Deck + Pagar Keliling Bergerebang + Binnacle + Tiang Radar + Lampu ---
  const mastBaseY = yBrTop + 0.26;
  const crFront = roofFront - 0.18;
  const crBack = roofBack + 0.18;
  const crHalfW = roofWid / 2 - 0.18;

  // Tangga akses Bridge Deck → Compass Deck di belakang atap anjungan (bebas tembus atap!)
  const compStX = roofBack - 0.42;
  const compStZBot = Math.min(brDeckHalfW - 0.65, 3.6);
  const compStZTop = compStZBot - 2.45;
  const compLandZ0 = compStZTop - 0.90;
  const compLandZ1 = compStZTop;
  addRealStair(compStX, yBrBot, compStZBot, compStX, mastBaseY, compStZTop, 0.70, 'bridgeToCompassStair');
  // Bordes pendaratan atap anjungan + tiang penyangga menancap ke Bridge Deck
  const compLandLenZ = compLandZ1 - compLandZ0;
  const compLandW = 0.84;
  g.add(nm('exteriorStairLanding', at(rbox(compLandW, 0.12, compLandLenZ, M.grating, BEVEL_PRESET.plate), roofBack - compLandW / 2 + 0.02, mastBaseY - 0.06, (compLandZ0 + compLandZ1) / 2)));
  const compPostH = mastBaseY - 0.12 - yBrBot;
  for (const pz of [compLandZ0 + 0.08, compLandZ1 - 0.08]) {
    g.add(nm('exteriorStair', at(cyl(0.055, 0.06, compPostH + 0.06, M.darkSteel, 8), roofBack - compLandW + 0.08, yBrBot + compPostH / 2, pz)));
  }
  // Pagar pengaman bordes Compass Deck (sisi luar -X dan ujung -Z)
  addRail(roofBack - compLandW + 0.08, compLandZ0 + 0.06, roofBack - compLandW + 0.08, compLandZ1 - 0.06, mastBaseY, 1.02, 'exteriorStairRail');
  addRail(roofBack - compLandW + 0.08, compLandZ0 + 0.06, crBack, compLandZ0 + 0.06, mastBaseY, 1.02, 'exteriorStairRail');
  deckAccessList.push({ deck: 'compassDeck', stairTag: 'bridgeToCompassStair', gate: [compLandZ0, compLandZ1] });

  addRail(crFront, -crHalfW, crFront, +crHalfW, mastBaseY, 1.05, 'compassDeckRail');
  const crSpan = crHalfW * 2;
  const compGateT0 = THREE.MathUtils.clamp((compLandZ0 + crHalfW) / crSpan, 0, 1);
  const compGateT1 = THREE.MathUtils.clamp((compLandZ1 + crHalfW) / crSpan, 0, 1);
  addRailWithGaps(crBack, -crHalfW, crBack, +crHalfW, mastBaseY, [[compGateT0, compGateT1]], 1.05, 'compassDeckRail');
  for (const side of [-1, 1]) {
    addRail(crFront, side * crHalfW, crBack, side * crHalfW, mastBaseY, 1.05, 'compassDeckRail');
  }

  g.add(nm('compassBinnacle', at(cyl(0.24, 0.30, 1.18, mats.white, 12), roofFront - 1.25, mastBaseY + 0.59, 0)));
  const compSeg = arcSeg(0.24);
  g.add(nm('compassBinnacleDome', at(new THREE.Mesh(new THREE.SphereGeometry(0.24, compSeg, Math.max(12, Math.ceil(compSeg / 2))), mats.bronze), roofFront - 1.25, mastBaseY + 1.22, 0)));

  const mastX = brCenter - 0.25;
  const mastH = isHandy ? 9.6 : isPanamax ? 9.8 : 10.6;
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

  // Lampu navigasi tiang radar (aft masthead light putih + lampu isyarat NUC merah di palang radar, 📐 COLREGs)
  const aftMastLightY = mastBaseY + mastH * 0.88;
  const aftMastLightX = mastX - 0.55;
  g.add(nm('mastheadLightHousing', at(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.22), M.darkSteel), aftMastLightX + 0.22, aftMastLightY, 0)));
  g.add(nm('mastheadLight', at(cyl(0.12, 0.12, 0.28, lightWhiteMat, 10), aftMastLightX + 0.38, aftMastLightY + 0.18, 0)));
  g.add(nm('mastheadLightHousing', at(cyl(0.15, 0.15, 0.07, M.darkSteel, 10), aftMastLightX + 0.38, aftMastLightY + 0.34, 0)));
  // Lampu isyarat di ujung palang radar (merah/putih)
  for (const sz of [-1, 1]) {
    const yz = sz * 2.4;
    const yy = mastBaseY + mastH * 0.62;
    g.add(nm('mastheadLightHousing', at(cyl(0.11, 0.11, 0.08, M.darkSteel, 8), mastX - 0.48, yy + 0.08, yz)));
    g.add(nm('mastheadLight', at(cyl(0.09, 0.09, 0.20, sz < 0 ? portLightMat : lightWhiteMat, 8), mastX - 0.48, yy + 0.20, yz)));
  }

  const vsatSeg = arcSeg(0.66);
  const domeGeo = new THREE.SphereGeometry(0.66, vsatSeg, Math.max(12, Math.ceil(vsatSeg / 2)));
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

  // --- 6. Sekoci Penyelamat (free-fall di bibir buritan transom + platform naik awak + recovery davit bertali; davit sisi duduk rapat di cradle + tali falls!) ---
  let freefallFrontX = null;
  if (lifeboatType === 'freefall') {
    const rampLen = isHandy ? 6.0 : 6.6;
    const rampAng = 0.56; // 32,1° (📐 standar SOLAS / Norsafe 30°–35°)
    const cosA = Math.cos(rampAng);
    const sinA = Math.sin(rampAng);
    const tanA = Math.tan(rampAng);
    const railHalfH = 0.15;
    const railZ = 0.78; // tepat sejajar rel luncur bawah sekoci (±w * 0,34 = ±0,78 m)!
    const transomX = -spec.loa / 2;

    // Ujung luncur bawah ramp menjorok tipis 0,35 m di bibir transom buritan (sejajar celah pagar ±2,35 m → terjun bersih ke laut!)
    const rampAftX = transomX - 0.35;
    const rampAftY = y0 + 1.08;
    const ffX = rampAftX + (rampLen / 2) * cosA;
    const rampMidY = rampAftY + (rampLen / 2) * sinA;
    const rampFwdX = rampAftX + rampLen * cosA;
    const rampFwdY = rampAftY + rampLen * sinA;
    const yRailBottomAt = (x) => rampMidY + (x - ffX) * tanA - railHalfH / cosA;

    // A. Rangka 2 rel luncur baja paralel + palang melintang + pengait pelepas (release hook) + sekoci duduk 0 celah!
    const rampG = new THREE.Group();
    rampG.position.set(ffX, rampMidY, 0);
    rampG.rotation.z = rampAng;
    for (const sz of [-1, 1]) {
      // Balok rel luncur utama + bibir penuntun dalam (guide flange)
      rampG.add(nm('lifeboatLaunchRamp', at(new THREE.Mesh(new THREE.BoxGeometry(rampLen, railHalfH * 2, 0.24), M.darkSteel), 0, 0, sz * railZ)));
      rampG.add(nm('lifeboatLaunchRamp', at(new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.09, 0.06), M.darkSteel), 0, railHalfH + 0.045, sz * (railZ + 0.14))));
    }
    for (let k = 0; k < 6; k++) {
      const rx = THREE.MathUtils.lerp(-rampLen * 0.44, rampLen * 0.44, k / 5);
      rampG.add(nm('lifeboatLaunchRamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, railZ * 2 + 0.24), M.darkSteel), rx, -0.04, 0)));
    }
    // Blok kait pelepas (release hook) di ujung atas ramp mengunci ke buritan sekoci
    rampG.add(nm('lifeboatLaunchRamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.42), M.darkSteel), rampLen * 0.46, railHalfH + 0.18, 0)));

    const boatLen = rampLen - 0.35;
    const boatH = 1.92;
    const boatW = 2.30;
    const boatG = buildLifeboatCapsule(boatLen, boatH, boatW, orangeMat, mats, { mode: 'freefall' });
    // Dasar skid runner sekoci (y = 0) duduk tepat di permukaan atas rel luncur (y = +railHalfH → 0,000 m celah!)
    boatG.position.set(0.05, railHalfH, 0);
    rampG.add(boatG);
    g.add(rampG);

    // B. Rangka penopang kaki baja bersilang (braced A-frame) dihitung eksak ke bidang bawah rel (0 melayang, 0 tembus!)
    const xPostAft = transomX + 0.55; // 55 cm kokoh di dalam tepi dek buritan
    const xPostFwd = rampFwdX - 0.42;
    const yPostAftTop = yRailBottomAt(xPostAft);
    const yPostFwdTop = yRailBottomAt(xPostFwd);
    const footZ = 1.08;
    for (const [px, pyTop] of [[xPostAft, yPostAftTop], [xPostFwd, yPostFwdTop]]) {
      for (const sz of [-1, 1]) {
        g.add(nm('lifeboatSkidPost', at(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), M.darkSteel), px, y0 + 0.04, sz * footZ)));
        g.add(strutBetween(
          new THREE.Vector3(px, y0 + 0.06, sz * footZ),
          new THREE.Vector3(px, pyTop + 0.02, sz * railZ),
          0.22,
          M.darkSteel,
          'lifeboatSkidPost'
        ));
      }
      // Palang melintang penstabil antar-kiri-kanan
      g.add(pipeBetween(
        new THREE.Vector3(px, y0 + (pyTop - y0) * 0.52, -footZ * 0.88),
        new THREE.Vector3(px, y0 + (pyTop - y0) * 0.52, +footZ * 0.88),
        0.075,
        M.darkSteel,
        'lifeboatSkidPost',
        6
      ));
    }
    // Pengaku diagonal samping (X-brace) antara kaki belakang & kaki depan
    for (const sz of [-1, 1]) {
      g.add(pipeBetween(
        new THREE.Vector3(xPostAft, y0 + 0.25, sz * footZ),
        new THREE.Vector3(xPostFwd, yPostFwdTop - 0.25, sz * railZ),
        0.065,
        M.darkSteel,
        'lifeboatSkidPost',
        6
      ));
      g.add(pipeBetween(
        new THREE.Vector3(xPostFwd, y0 + 0.25, sz * footZ),
        new THREE.Vector3(xPostAft, yPostAftTop - 0.15, sz * railZ),
        0.065,
        M.darkSteel,
        'lifeboatSkidPost',
        6
      ));
    }

    // C. Platform & tangga naik awak berpagar (embarkation platform) di ujung atas ramp menuju pintu belakang sekoci!
    const embX0 = rampFwdX - 0.08;
    const embX1 = rampFwdX + 1.32;
    const embMidX = (embX0 + embX1) / 2;
    const embY = Math.min(rampFwdY - 0.45, y0 + 3.65);
    const embHalfW = 1.18;
    g.add(nm('lifeboatLaunchRamp', at(new THREE.Mesh(new THREE.BoxGeometry(embX1 - embX0, 0.14, embHalfW * 2), M.darkSteel), embMidX, embY - 0.07, 0)));
    // 2 kolom penyangga platform ke dek utama + pengaku silang
    for (const sz of [-1, 1]) {
      g.add(nm('lifeboatSkidPost', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, embY - y0, 0.16), M.darkSteel), embX1 - 0.12, y0 + (embY - y0) / 2, sz * (embHalfW - 0.12))));
      g.add(pipeBetween(
        new THREE.Vector3(embX0 + 0.08, embY - 0.10, sz * (embHalfW - 0.12)),
        new THREE.Vector3(xPostFwd, yPostFwdTop - 0.25, sz * railZ),
        0.07,
        M.darkSteel,
        'lifeboatSkidPost',
        6
      ));
    }
    // Pagar pengaman platform naik awak (menyisakan bukaan masuk di sisi tangga depan +X)
    addRail(embX0 + 0.06, -embHalfW + 0.06, embX1 - 0.06, -embHalfW + 0.06, embY, 1.02, 'terraceHandrail');
    addRail(embX0 + 0.06, +embHalfW - 0.06, embX1 - 0.06, +embHalfW - 0.06, embY, 1.02, 'terraceHandrail');
    addRail(embX1 - 0.06, -embHalfW + 0.06, embX1 - 0.06, -0.45, embY, 1.02, 'terraceHandrail');
    addRail(embX1 - 0.06, +0.45, embX1 - 0.06, +embHalfW - 0.06, embY, 1.02, 'terraceHandrail');

    // Tangga naik dari dek buritan (y0) ke platform naik awak (embY), lebar 0,88 m di tengah!
    const stRun = Math.min(2.35, Math.max(1.55, (aftDeckBack - embX1) - 1.0));
    const stBotX = embX1 + stRun;
    freefallFrontX = stBotX;
    for (const sz of [-0.42, 0.42]) {
      g.add(pipeBetween(new THREE.Vector3(stBotX, y0 + 0.05, sz), new THREE.Vector3(embX1, embY - 0.02, sz), 0.065, M.darkSteel, 'exteriorStair', 5));
      g.add(pipeBetween(new THREE.Vector3(stBotX, y0 + 1.02, sz), new THREE.Vector3(embX1, embY + 1.02, sz), 0.028, mats.white, 'exteriorStairRail', 5));
    }
    const nEmbSteps = 9;
    for (let s = 1; s < nEmbSteps; s++) {
      const f = s / nEmbSteps;
      dummy.position.set(THREE.MathUtils.lerp(stBotX, embX1, f), THREE.MathUtils.lerp(y0, embY, f), 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stairTreadMats.push(dummy.matrix.clone());
    }

    // D. Derek penarik ulang (recovery davit A-frame) + winch + puli puncak + tali kawat sling ke kupingan sekoci!
    const davFootX = xPostFwd - 0.35;
    const davFootZ = 1.48;
    const davTopX = ffX + 0.25;
    const davTopY = y0 + 6.75;
    const davTopZ = 0.86;
    for (const sz of [-1, 1]) {
      g.add(nm('lifeboatRecoveryDavit', at(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), M.darkSteel), davFootX, y0 + 0.06, sz * davFootZ)));
      g.add(strutBetween(
        new THREE.Vector3(davFootX, y0 + 0.08, sz * davFootZ),
        new THREE.Vector3(davTopX, davTopY, sz * davTopZ),
        0.24,
        mats.white,
        'lifeboatRecoveryDavit'
      ));
    }
    g.add(pipeBetween(
      new THREE.Vector3(davTopX, davTopY, -(davTopZ + 0.14)),
      new THREE.Vector3(davTopX, davTopY, +(davTopZ + 0.14)),
      0.13,
      mats.white,
      'lifeboatRecoveryDavit',
      8
    ));
    // Puli puncak + winch penarik di kaki starboard davit + tali kawat ke titik angkat sekoci
    const davSheave = cyl(0.22, 0.22, 0.18, M.darkSteel, 8);
    davSheave.rotation.x = Math.PI / 2;
    g.add(nm('lifeboatRecoveryDavit', at(davSheave, davTopX, davTopY - 0.16, 0)));
    // Winch penarik di kaki starboard (+Z)
    const winX = davFootX + 0.35;
    const winZ = davFootZ + 0.18;
    g.add(nm('lifeboatRecoveryDavit', at(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.64), M.darkSteel), winX, y0 + 0.34, winZ)));
    const winDrum = cyl(0.22, 0.22, 0.42, M.castIron, 8);
    winDrum.rotation.x = Math.PI / 2;
    g.add(nm('lifeboatRecoveryDavit', at(winDrum, winX, y0 + 0.42, winZ - 0.22)));
    // Tali kawat dari winch → puli puncak → blok spreader → 2 kupingan angkat sekoci!
    g.add(pipeBetween(new THREE.Vector3(winX, y0 + 0.58, winZ - 0.22), new THREE.Vector3(davTopX, davTopY - 0.16, 0.06), 0.024, M.castIron, 'lifeboatRecoveryDavit', 5));
    const slingY = davTopY - 1.35;
    g.add(pipeBetween(new THREE.Vector3(davTopX, davTopY - 0.16, 0), new THREE.Vector3(davTopX, slingY, 0), 0.028, M.castIron, 'lifeboatRecoveryDavit', 5));
    g.add(nm('lifeboatRecoveryDavit', at(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.18), M.darkSteel), davTopX, slingY, 0)));
    // Titik dunia 2 kupingan angkat sekoci (tepat di uPad = 0,38 & 0,74 dalam koordinat rampG → 0 celah!)
    for (const lx of [-boatLen * 0.12 + 0.05, boatLen * 0.24 + 0.05]) {
      const ly = railHalfH + boatH * 0.90;
      const wx = ffX + lx * cosA - ly * sinA;
      const wy = rampMidY + lx * sinA + ly * cosA;
      g.add(pipeBetween(new THREE.Vector3(davTopX, slingY, 0), new THREE.Vector3(wx, wy, 0), 0.022, M.castIron, 'lifeboatRecoveryDavit', 5));
    }
  } else {
    // Sekoci tipe davit sisi di zona depan-tengah Tier 1 (bersih ≥ 2 m di depan tangga Main→Boat Deck!)
    const lbX = t1.xFront - (isHandy ? 4.4 : 5.2);
    const lbBaseY = y0;
    const wallZ = t1.capWid / 2;
    const lbZOff = Math.min(beam / 2 - 1.35, wallZ + 1.45);
    const boatLen = 6.2;
    const boatH = 1.88;
    const boatW = 2.28;
    const boatSeatY = lbBaseY + 2.30; // duduk rapat 0 celah di atas sadel cradle!

    for (const side of [-1, 1]) {
      const zBoat = side * lbZOff;
      const zIn = side * (wallZ - 0.10);
      for (const ox of [-2.17, 2.17]) {
        g.add(nm('lifeboatDavit', at(rbox(0.34, 4.5, 0.34, mats.white, { bevel: 0.03, seg: 1 }), lbX + ox, lbBaseY + 2.22, zIn)));
        g.add(nm('lifeboatDavit', at(rbox(0.30, 2.25, 0.30, mats.white, { bevel: 0.03, seg: 1 }), lbX + ox, lbBaseY + 1.12, zBoat)));
        g.add(strutBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 4.42, zIn),
          new THREE.Vector3(lbX + ox, lbBaseY + 5.22, zBoat),
          0.25,
          mats.white,
          'lifeboatDavitArm'
        ));
        // Balok cradle + sadel penopang tepat menyentuh dasar rel luncur sekoci (y = boatSeatY → 0 celah!)
        g.add(strutBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 2.14, zIn),
          new THREE.Vector3(lbX + ox, lbBaseY + 2.18, zBoat),
          0.22,
          mats.white,
          'lifeboatCradle'
        ));
        g.add(nm('lifeboatCradle', at(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, boatW * 0.78), M.darkSteel), lbX + ox, boatSeatY - 0.06, zBoat)));
        // Puli ujung lengan davit + tali kawat falls vertikal langsung ke kupingan kait depan-belakang sekoci!
        const sh = cyl(0.16, 0.16, 0.12, M.darkSteel, 6);
        sh.rotation.z = Math.PI / 2;
        g.add(nm('lifeboatDavitArm', at(sh, lbX + ox, lbBaseY + 5.20, zBoat)));
        g.add(pipeBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 5.16, zBoat),
          new THREE.Vector3(lbX + ox, boatSeatY + boatH * 0.70, zBoat),
          0.022,
          M.castIron,
          'lifeboatDavitArm',
          5
        ));
        // Kabel tarik dari puncak lengan ke tiang winch dalam
        g.add(pipeBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 5.22, zBoat),
          new THREE.Vector3(lbX + ox, lbBaseY + 4.46, zIn),
          0.020,
          M.castIron,
          'lifeboatDavitArm',
          5
        ));
      }
      // Kotak winch davit duduk kokoh di dek di antara kedua tiang dalam
      g.add(nm('lifeboatDavit', at(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.56), M.darkSteel), lbX, lbBaseY + 0.34, zIn + side * 0.36)));

      const boat = buildLifeboatCapsule(boatLen, boatH, boatW, orangeMat, mats, { mode: 'davit' });
      // Putar 180° agar haluan tirus sekoci menghadap haluan kapal (+X) & baling-baling ke buritan (-X)
      boat.position.set(lbX, boatSeatY, zBoat);
      boat.rotation.y = Math.PI;
      g.add(boat);
    }
  }

  mergeStaticByMaterial(g, 'superstructure', { recursive: true });

  if (railPostMats.length > 0) {
    g.add(makeInstanced(new THREE.CylinderGeometry(0.032, 0.032, 1.0, 5, 1, true), mats.white, railPostMats, 'terraceRailPost'));
  }
  if (stairTreadMats.length > 0) {
    const treadGeo = applyBoxUV(new THREE.BoxGeometry(0.30, 0.05, 0.84), 0.55);
    g.add(makeInstanced(treadGeo, M.grating, stairTreadMats, 'exteriorStairTread'));
  }
  if (liferaftMats.length > 0) {
    g.add(makeInstanced(new THREE.CylinderGeometry(0.34, 0.34, 1.32, 10), mats.white, liferaftMats, 'liferaftCanister'));
  }
  if (lifebuoyMats.length > 0) {
    g.add(makeInstanced(new THREE.TorusGeometry(0.32, 0.08, 6, 12), orangeMat, lifebuoyMats, 'lifebuoyRing'));
  }
  if (workLightHousingMats.length > 0) {
    g.add(makeInstanced(new THREE.BoxGeometry(0.10, 0.18, 0.34), M.darkSteel, workLightHousingMats, 'deckWorkLightHousing'));
    g.add(makeInstanced(new THREE.BoxGeometry(0.04, 0.12, 0.26), lightWarmMat, workLightLensMats, 'deckWorkLight'));
  }

  g.add(radarPivot);

  g.userData.qcMeta = {
    tierCount: tiers.length + 1,
    frontStyle: isHandy ? 'flush-4T' : isSupra ? 'flush-5T' : 'flush-6T',
    frontWallX: superMaxX,
    provisionCraneCount: isPanamax ? 2 : 1,
    doorChecks,
    obstacleBoxes,
    stairChecks,
    deckCapBoxes,
    deckAccessList,
    bridgeBaseY: yBrBot,
    topCapMaxY: tTopAcc.capTopY,
    topCapFrontX: tTopAcc.capFront,
    bridgeFrontX: brFrontBot,
    aftDeckBack,
    freefallFrontX,
  };

  return { group: g, radarPivot };
}
