// Submodul rumah anjungan & area cerobong (Revisi Penuh Per Kelas, Akses Tiap Dek, Pagar Lengkap & Pencahayaan):
// - Panamax/Kamsarmax (82k, Gearless): 6 tingkat ramping (5 akomodasi + anjungan), sudut depan terpotong (chamfered corners),
//   bridge wings sejajar batas 32,26 m dilengkapi jendela pandang ke bawah, 2 provision crane dalam batas lebar,
//   engine casing 2 lapis ber-swedged ribs + boks scrubber/silencer
// - Supramax (63k, Geared): 5 tingkat kompak (4 akomodasi + anjungan), badan inset, penegar ombak depan lantai 1 masif, 1 provision crane
// - Handysize (38k, Geared): 4 tingkat (3 akomodasi + anjungan), dinding depan flush + badan inset, 1 provision crane
// - Revisi QC visual:
//   * accommodationDeckCap#5 (dan seluruh cap) rapi dengan bevel tipis, duduk flush di bawah anjungan & sayap (0 tembus)
//   * Pagar keliling lengkap (depan, chamfer, samping, belakang, bridge deck, compass deck, funnel deck) dengan bukaan gerbang resmi di setiap tangga
//   * Tangga luar ditempatkan di luar tepi cap atas (0 tembus lantai/pagar) + bordes pendaratan + akses penuh di SETIAP dek (Main → Boat → semua tier → Bridge → Compass → Funnel)
//   * Lampu lengkap & tertambat fisik: 4 lampu sorot dek + braket + lensa menyala, lampu navigasi sisi berumah & visor rapat, searchlight sayap, lampu dinding teras, lampu tiang radar, lampu buritan, & lampu sorot cerobong
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import { rbox, cyl, extrude, ibeam, pipeBetween, gussetPlate, applyBoxUV, BEVEL_PRESET, at, nm, decal, canvasTexture, mergeStaticByMaterial } from '../../../core/helpers.js';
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

// Baris jendela berlapis (bingkai + ambang sill + kaca, R-ART-01).
function addWindowRow(parent, { count, span, y, faceCoord, centerCoord = 0, axis, w = 1.02, h = 0.80 }, mats) {
  if (count <= 0 || span < 0.2) return;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const pos = centerCoord + t * span;
    if (axis === '+x' || axis === '-x') {
      const s = axis === '+x' ? 1 : -1;
      parent.add(nm('cabinWindowFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.14, w + 0.14), M.darkSteel), faceCoord + s * 0.03, y, pos)));
      parent.add(nm('cabinWindowSill', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, w + 0.22), mats.white), faceCoord + s * 0.05, y - h / 2 - 0.08, pos)));
      parent.add(nm('cabinWindowGlass', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, h, w), mats.glass), faceCoord + s * 0.07, y, pos)));
    } else {
      const s = axis === '+z' ? 1 : -1;
      parent.add(nm('cabinWindowFrame', at(new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.12), M.darkSteel), pos, y, faceCoord + s * 0.03)));
      parent.add(nm('cabinWindowSill', at(new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.06, 0.18), mats.white), pos, y - h / 2 - 0.08, faceCoord + s * 0.05)));
      parent.add(nm('cabinWindowGlass', at(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mats.glass), pos, y, faceCoord + s * 0.07)));
    }
  }
}

// Pintu kedap cuaca maritim (weathertight door) + catat kotak ruang bukaan bebas untuk audit QC.
function addWeathertightDoor(parent, { x, yBot, z, axis, tag = 'door' }, mats, doorChecks) {
  const dw = 0.92;
  const dh = 1.94;
  const yMid = yBot + dh / 2 + 0.12;
  if (axis === '+x' || axis === '-x') {
    const s = axis === '+x' ? 1 : -1;
    parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(0.12, dh + 0.14, dw + 0.14), M.darkSteel), x + s * 0.03, yMid, z)));
    parent.add(nm('weathertightDoor', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, dh, dw), mats.white), x + s * 0.06, yMid, z)));
    const ph = cyl(0.14, 0.14, 0.06, mats.glass, 10);
    ph.rotation.z = Math.PI / 2;
    parent.add(nm('doorPorthole', at(ph, x + s * 0.09, yMid + 0.40, z)));
    doorChecks.push({
      tag,
      min: [s > 0 ? x + 0.15 : x - 1.15, yBot + 0.15, z - 0.50],
      max: [s > 0 ? x + 1.15 : x - 0.15, yBot + 2.02, z + 0.50],
    });
  } else {
    const s = axis === '+z' ? 1 : -1;
    parent.add(nm('weathertightDoorFrame', at(new THREE.Mesh(new THREE.BoxGeometry(dw + 0.14, dh + 0.14, 0.12), M.darkSteel), x, yMid, z + s * 0.03)));
    parent.add(nm('weathertightDoor', at(new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.08), mats.white), x, yMid, z + s * 0.06)));
    const ph = cyl(0.14, 0.14, 0.06, mats.glass, 10);
    ph.rotation.x = Math.PI / 2;
    parent.add(nm('doorPorthole', at(ph, x, yMid + 0.40, z + s * 0.09)));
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
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, w * 0.56), glassMat);
  bg.add(nm('lifeboatWindow', at(win, -len * 0.25, h * 0.44, 0)));
  return bg;
}

// Derek perbekalan kapal (provision crane 2–4t khas dek belakang dekat cerobong 📐).
function buildProvisionCrane(side, isPanamax, mats) {
  const cg = new THREE.Group();
  cg.name = side < 0 ? 'provisionCranePort' : 'provisionCraneStbd';

  cg.add(nm('provisionCraneBase', at(cyl(0.40, 0.48, 0.24, M.darkSteel, 12), 0, 0.12, 0)));
  cg.add(nm('provisionCranePedestal', at(cyl(0.30, 0.34, 2.8, mats.white, 12), 0, 1.50, 0)));
  cg.add(nm('provisionCraneHead', at(rbox(0.82, 0.88, 0.76, mats.crane, { bevel: 0.04, seg: 1 }), 0, 3.15, 0)));

  const aPt = new THREE.Vector3(0, 3.25, 0);
  const bPt = isPanamax
    ? new THREE.Vector3(-3.4, 4.95, side * 1.15)
    : new THREE.Vector3(-1.8, 4.95, side * 2.4);
  cg.add(strutBetween(aPt, bPt, 0.22, mats.crane, 'provisionCraneBoom'));
  cg.add(pipeBetween(new THREE.Vector3(0, 2.25, side * 0.22), new THREE.Vector3(bPt.x * 0.45, 3.90, bPt.z * 0.45), 0.075, M.steel, 'provisionCraneCylinder', 8));
  cg.add(pipeBetween(bPt, new THREE.Vector3(bPt.x, bPt.y - 2.1, bPt.z), 0.030, M.castIron, 'provisionCraneWire', 6));
  cg.add(nm('provisionCraneHook', at(rbox(0.24, 0.34, 0.20, M.safetyYel, BEVEL_PRESET.steel), bPt.x, bPt.y - 2.25, bPt.z)));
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
    g.add(pipeBetween(new THREE.Vector3(x0, yBase + h, z0), new THREE.Vector3(x1, yBase + h, z1), 0.036, mats.white, name, 8));
    g.add(pipeBetween(new THREE.Vector3(x0, yBase + h * 0.52, z0), new THREE.Vector3(x1, yBase + h * 0.52, z1), 0.025, mats.white, name, 6));
    const n = Math.max(2, Math.round(len / 2.4) + 1);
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

  // --- 1. Profil Gedung Akomodasi per Kelas Kapal (step capWid ≥ 1,10 m per sisi → tangga 100% bebas tembus!) ---
  const tiers = isHandy
    ? [
        { name: 'accommodationTier1', len: 14.2, wid: 16.6, capWid: 20.0, dxFront: 0.0, chamfer: 0 },
        { name: 'accommodationTier2', len: 13.6, wid: 14.6, capWid: 17.6, dxFront: 0.0, chamfer: 0 },
        { name: 'accommodationTier3', len: 12.6, wid: 12.6, capWid: 15.4, dxFront: 0.0, chamfer: 0 },
      ]
    : isSupra
      ? [
          { name: 'accommodationTier1', len: 16.4, wid: 19.6, capWid: 23.0, dxFront: 0.0, chamfer: 0 },
          { name: 'accommodationTier2', len: 14.4, wid: 17.4, capWid: 20.6, dxFront: -1.1, chamfer: 0 },
          { name: 'accommodationTier3', len: 13.4, wid: 15.2, capWid: 18.4, dxFront: -1.1, chamfer: 0 },
          { name: 'accommodationTier4', len: 12.2, wid: 13.4, capWid: 16.2, dxFront: -1.1, chamfer: 0 },
        ]
      : [
          { name: 'accommodationTier1', len: 18.6, wid: 20.6, capWid: 24.2, dxFront: 0.0, chamfer: 1.45 },
          { name: 'accommodationTier2', len: 16.4, wid: 19.2, capWid: 21.8, dxFront: -1.0, chamfer: 1.45 },
          { name: 'accommodationTier3', len: 14.8, wid: 17.2, capWid: 19.6, dxFront: -1.6, chamfer: 1.35 },
          { name: 'accommodationTier4', len: 13.4, wid: 15.2, capWid: 17.4, dxFront: -2.2, chamfer: 1.25 },
          { name: 'accommodationTier5', len: 11.8, wid: 13.4, capWid: 15.2, dxFront: -2.8, chamfer: 1.15 },
        ];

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

    const block = t.chamfer > 0
      ? buildChamferedBlock(t.len, tierH + 0.04, t.wid, t.chamfer, mats.white, 0.08)
      : rbox(t.len, tierH + 0.04, t.wid, mats.white, { bevel: 0.10, seg: 2 });
    g.add(nm(t.name, at(block, xCenter, yMid, 0)));

    // Pelat lantai dek atas tier (accommodationDeckCap): bevel tipis 3,5 cm agar rapi & tidak melengkung berlebihan.
    // Pada lantai paling atas (Bridge Deck, #5 di Panamax), capFront memanjang rapi ke depan untuk menopang catwalk & chamfer pendek 0,70 m agar rata dengan bridgeWingFloor!
    const nextStepsBack = i + 1 < tiers.length ? (t.dxFront - tiers[i + 1].dxFront) : 1.0;
    const frontOverhang = isTopAcc ? 0.50 : (i === 0 ? (nextStepsBack > 0.4 ? 0.65 : 0.28) : (nextStepsBack > 0.4 ? 0.28 : 0.18));
    const capFront = xFront + frontOverhang;
    const capBack = xBack - 0.22;
    const capLen = capFront - capBack;
    const capX = (capFront + capBack) / 2;
    const capCut = t.chamfer > 0 ? (isTopAcc ? 0.70 : t.chamfer * 0.9) : 0;
    const capH = 0.18;
    const capCenterY = yTop + 0.05; // bottom = yTop - 0.04, top = yTop + 0.14
    const capTopY = capCenterY + capH / 2;

    const capBlock = capCut > 0
      ? buildChamferedBlock(capLen, capH, t.capWid, capCut, mats.deck, 0.035)
      : rbox(capLen, capH, t.capWid, mats.deck, { bevel: 0.035, seg: 1 });
    g.add(nm('accommodationDeckCap', at(capBlock, capX, capCenterY, 0)));
    deckCapBoxes.push({
      tierIndex: i,
      name: `accommodationDeckCap#${i + 1}`,
      min: [capBack, capCenterY - capH / 2, -t.capWid / 2],
      max: [capFront, capTopY, +t.capWid / 2],
    });

    // Lis bibir depan menempel rapi tepat di sisi luar muka capFront (0 z-fighting!)
    const dripW = Math.max(1.0, t.capWid - capCut * 2 - 0.10);
    g.add(nm('deckDripEdge', at(rbox(0.08, 0.18, dripW, mats.white, BEVEL_PRESET.plate), capFront + 0.04, capCenterY - 0.01, 0)));

    // Khusus Tier 1 (Main Deck House): kolom penyangga koridor samping + rusuk penahan ombak depan!
    if (i === 0) {
      for (const side of [-1, 1]) {
        const zCol = side * (t.capWid / 2 - 0.24);
        for (const f of [-0.44, -0.14, 0.14, 0.36]) {
          const cx = capX + f * capLen;
          const col = ibeam(0.24, 0.24, tierH + 0.04, mats.white, { axis: 'y', flangeT: 0.035, webT: 0.045 });
          g.add(nm('tierSupportColumn', at(col, cx, y0 + tierH / 2, zCol)));
        }
      }
      const stiffFracs = isPanamax ? [-0.32, -0.11, 0.11, 0.32] : [-0.42, -0.25, -0.08, 0.08, 0.25, 0.42];
      const stiffD = isPanamax ? 0.20 : 0.32;
      const stiffW = isPanamax ? 0.16 : 0.24;
      for (const f of stiffFracs) {
        g.add(nm('frontBulkheadStiffener', at(rbox(stiffD, tierH - 0.14, stiffW, mats.white, BEVEL_PRESET.steel), xFront + stiffD * 0.4, yMid, f * (t.wid - t.chamfer * 2))));
      }
    }

    // Jendela depan (+X) + 2 lampu dinding teras depan
    const frontFlatW = t.wid - t.chamfer * 2 - 1.2;
    addWindowRow(g, {
      count: Math.max(4, Math.round(frontFlatW / 2.6)),
      span: Math.max(2.0, frontFlatW * 0.82),
      y: yMid + 0.22,
      faceCoord: xFront,
      centerCoord: 0,
      axis: '+x',
    }, mats);
    for (const sgn of [-1, 1]) {
      pushBulkheadLight(xFront, yBot + tierH - 0.42, sgn * (frontFlatW * 0.36), '+x');
    }

    // Zona samping bebas bentrok: pintu di depan, jendela di tengah, tangga naik berada di luar cap atas di zona belakang!
    const doorX = xFront - Math.max(1.85, t.chamfer + 0.95);
    for (const side of [-1, 1]) {
      const zWall = side * (t.wid / 2);
      addWeathertightDoor(
        g,
        { x: doorX, yBot: i === 0 ? y0 : yBot + 0.14, z: zWall, axis: side > 0 ? '+z' : '-z', tag: `${t.name}_${side > 0 ? 'stbd' : 'port'}` },
        mats,
        doorChecks
      );
      // Lampu dinding di atas pintu kedap cuaca & di koridor samping dekat tangga
      pushBulkheadLight(doorX, yBot + tierH - 0.38, zWall, side > 0 ? '+z' : '-z');
      pushBulkheadLight(xBack + 2.2, yBot + tierH - 0.38, zWall, side > 0 ? '+z' : '-z');
    }

    const winSideMaxX = doorX - 1.65;
    const winSideMinX = xBack + (i === 0 ? 1.8 : 3.45);
    const winSideSpan = Math.max(0, winSideMaxX - winSideMinX);
    const sideWinCount = winSideSpan >= 1.5 ? Math.max(2, Math.min(4, Math.round(winSideSpan / 2.4) + 1)) : (winSideSpan >= 0.4 ? 1 : 0);
    for (const ax of ['-z', '+z']) {
      addWindowRow(g, {
        count: sideWinCount,
        span: Math.max(0.25, winSideSpan),
        y: yMid + 0.22,
        faceCoord: (ax === '+z' ? 1 : -1) * (t.wid / 2),
        centerCoord: (winSideMinX + winSideMaxX) / 2,
        axis: ax,
      }, mats);
    }

    if (i >= 1) {
      for (const side of [-1, 1]) {
        addWindowRow(g, {
          count: 2,
          span: 1.9,
          y: yMid + 0.22,
          faceCoord: xBack,
          centerCoord: side * (t.wid * 0.36),
          axis: '-x',
          w: 0.85,
        }, mats);
      }
    }

    // Hitung posisi tangga luar dari lantai ini naik ke cap[i] (tepat di LUAR tepi cap[i] agar 0 tembus lantai/pagar!).
    const stLen = i === 0 ? 2.55 : Math.min(2.45, Math.max(2.05, t.len * 0.20));
    const stBotX = xBack + 0.35;
    const stTopX = stBotX + stLen;
    const stFloorY = i === 0 ? y0 : tierInfo[i - 1].capTopY;
    const stZAbs = t.capWid / 2 + stairW / 2 + 0.05; // 5 cm bersih di luar tepi cap atas!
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

  // --- 1b. Pagar Keliling Lengkap pada Setiap Teras (Tier 1 Cap .. Tier N-1 Cap) dengan Bukaan Gerbang Tangga! ---
  const t1 = tierInfo[0];
  const aftDeckW = t1.capWid * 0.88;
  for (let i = 1; i < tierInfo.length; i++) {
    const prev = tierInfo[i - 1];
    const curr = tierInfo[i];
    const railY = prev.capTopY;
    const rFront = prev.capFront - 0.14;
    const rBack = prev.capBack + 0.14;
    const rHalfW = prev.capWid / 2 - 0.14;
    const prevCut = prev.capCut;

    // 1. Pagar depan & sudut chamfer (atau penutup ujung depan koridor samping untuk dinding depan flush)
    if (rFront - curr.xFront > 0.35) {
      addRail(rFront, -(rHalfW - prevCut), rFront, +(rHalfW - prevCut), railY);
      if (prevCut > 0.15) {
        for (const side of [-1, 1]) {
          addRail(rFront, side * (rHalfW - prevCut), rFront - prevCut, side * rHalfW, railY);
        }
      }
    } else {
      for (const side of [-1, 1]) {
        addRail(rFront, side * (curr.wid / 2 + 0.05), rFront, side * rHalfW, railY);
      }
    }

    // 2. Pagar samping kiri & kanan (bersambung tepat dari akhir chamfer ke rBack, dengan gerbang resmi di bordes tangga!)
    const sideStart = (rFront - curr.xFront > 0.35) ? (rFront - prevCut) : rFront;
    const sideLen = Math.abs(sideStart - rBack);
    const gateT0 = sideLen > 0.2 ? THREE.MathUtils.clamp((sideStart - prev.gateMaxX) / sideLen, 0, 1) : 0;
    const gateT1 = sideLen > 0.2 ? THREE.MathUtils.clamp((sideStart - prev.gateMinX) / sideLen, 0, 1) : 0;

    for (const side of [-1, 1]) {
      const rz = side * rHalfW;
      addRailWithGaps(sideStart, rz, rBack, rz, railY, [[gateT0, gateT1]]);
      if (i === 1) pushLifebuoy((sideStart + prev.gateMaxX) * 0.5, railY + 0.72, rz + side * 0.06, 0);

      // 3. Pagar belakang (rBack) agar tidak ada sisi belakang teras yang terbuka tanpa pengaman!
      if (i === 1) {
        // Pada Boat Deck (cap[0]), sambungkan tepi luar ke tepi luar aftCasingDeck yang menerus ke belakang
        const aftOuterZ = side * (aftDeckW / 2 - 0.14);
        addRail(rBack, rz, rBack, aftOuterZ, railY);
      } else {
        // Pada teras tingkat 2..4, tutup penuh tepi belakang dari sisi luar sampai dinding belakang tier / engine casing
        const zInnerStop = side * Math.max(0.2, curr.wid / 2 - 0.05);
        addRail(rBack, rz, rBack, zInnerStop, railY);
      }
    }

    // Rakit penolong (liferaft) di koridor luar Boat Deck (di depan dekat pagar luar, bebas pintu & tangga)
    if (i === 1) {
      const boatDeckY = prev.capTopY;
      for (const side of [-1, 1]) {
        const rz = side * (prev.capWid / 2 - 0.56);
        for (let k = 0; k < 3; k++) {
          const lx = prev.capFront - prev.capCut - 1.4 - k * 1.45;
          g.add(nm('liferaftCradle', at(rbox(0.82, 0.50, 0.64, M.darkSteel, BEVEL_PRESET.plate), lx, boatDeckY + 0.25, rz)));
          dummy.position.set(lx, boatDeckY + 0.74, rz);
          dummy.rotation.set(0, 0, Math.PI / 2);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          liferaftMats.push(dummy.matrix.clone());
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

    if (side < 0) {
      const ahuX = casLoBack + 1.5;
      const ahuZ = side * (casLoWid / 2 + 1.15);
      g.add(nm('deckAhuUnit', at(rbox(1.75, 1.28, 1.05, M.steel, BEVEL_PRESET.steel), ahuX, aftDeckY + 0.64, ahuZ)));
      recordBox('deckAhuUnit', [ahuX - 0.88, aftDeckY, ahuZ - 0.53], [ahuX + 0.88, aftDeckY + 1.28, ahuZ + 0.53]);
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
  const rearStEnd = Math.min(casLoFront - 2.45, rearStStart + 2.25);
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
  const winBandW = brWid * 0.90;
  const winY = yBrBot + 1.80;
  const winX = brFrontBot + ((winY - yBrBot) / brH) * brSlope;
  const winFrame = rbox(0.20, 1.34, winBandW + 0.28, M.darkSteel, { bevel: 0.03, seg: 1 });
  winFrame.position.set(winX + 0.02, winY, 0);
  winFrame.rotation.z = -brTilt;
  g.add(nm('bridgeWindowFrame', winFrame));

  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.12, winBandW), mats.glass);
  winGlass.position.set(winX + 0.09, winY, 0);
  winGlass.rotation.z = -brTilt;
  g.add(nm('bridgeWindowGlass', winGlass));

  for (const f of [-0.36, -0.18, 0, 0.18, 0.36]) {
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.16, 0.11), M.darkSteel);
    mull.position.set(winX + 0.10, winY, f * winBandW);
    mull.rotation.z = -brTilt;
    g.add(nm('bridgeWindowFrame', mull));
  }
  for (const side of [-1, 1]) {
    g.add(nm('bridgeWindowFrame', at(new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.30, 0.16), M.darkSteel), brFrontBot - 1.1, winY, side * (brWid / 2 + 0.02))));
    g.add(nm('bridgeWindowGlass', at(new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.08, 0.10), mats.glass), brFrontBot - 1.1, winY, side * (brWid / 2 + 0.08))));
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

    // Khusus Panamax: jendela pandang bawah miring (floor-level viewing window 📐)
    if (isPanamax) {
      const fWinFrame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 0.16), M.darkSteel);
      fWinFrame.position.set(wingCenterX + 0.35, yBrBot + 0.64, side * (wingSpanHalf - 0.06));
      fWinFrame.rotation.x = side * 0.22;
      g.add(nm('bridgeWingFloorWindow', fWinFrame));
      const fWinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.68, 0.12), mats.glass);
      fWinGlass.position.set(wingCenterX + 0.35, yBrBot + 0.64, side * (wingSpanHalf - 0.02));
      fWinGlass.rotation.x = side * 0.22;
      g.add(nm('bridgeWingFloorWindow', fWinGlass));
    }

    const standZ = side * (wingSpanHalf - 0.78);
    g.add(nm('bridgeWingConsole', at(rbox(0.72, 1.10, 0.62, mats.white, BEVEL_PRESET.steel), wingCenterX + 0.52, yBrBot + 0.55, standZ)));
    g.add(nm('bridgeWingConsolePanel', at(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.50), M.darkSteel), wingCenterX + 0.55, yBrBot + 1.15, standZ)));

    // Searchlight / lampu sorot manuver sayap anjungan berdiri di atas dinding depan sayap
    g.add(buildFloodlightUnit(wingFrontX - 0.11, yBrBot + 1.18, side * (wingSpanHalf - 1.45), { tiltZ: -0.22, rotY: side * -0.18, mountDir: 1, lightMat: lightWarmMat }));

    // Lampu navigasi sisi COLREGs (merah port / hijau stbd): rumah layar gelap menempel rapat ke bridgeWingWall + visor rapat (0 celah) + lensa menyala!
    const navX = wingFrontX + 0.14;
    const navZ = side * (wingSpanHalf - 0.30);
    const navY = yBrBot + 0.96;
    g.add(nm('navLightHousing', at(rbox(0.56, 0.42, 0.38, M.darkSteel, BEVEL_PRESET.plate), navX - 0.06, navY, navZ)));
    g.add(nm('navLightVisor', at(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.44), M.darkSteel), navX, navY + 0.23, navZ)));
    g.add(nm('navSideLight', at(cyl(0.13, 0.13, 0.32, side < 0 ? portLightMat : stbdLightMat, 12), navX + 0.08, navY, navZ + side * 0.06)));

    // Pagar belakang sayap anjungan menyambung dari tepi cap teratas sampai ujung sayap
    const rxBack = wingBackX + 0.08;
    addRail(rxBack, side * (tTopAcc.capWid / 2 - 0.14), rxBack, side * (wingSpanHalf - 0.14), yBrBot, 1.04, 'bridgeWingRail');
    pushLifebuoy(rxBack - 0.08, yBrBot + 0.78, side * (wingSpanHalf - 1.35), Math.PI / 2);

    // Konsol diagonal sayap anjungan: dari bawah lantai sayap ke dinding tier teratas (100% di bawah cap#5, 0 tembus!)
    for (const ox of [-wingLenX * 0.32, wingLenX * 0.32]) {
      const topAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot - wingFloorT + 0.04, side * (wingSpanHalf - 0.85));
      const wallAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot - 2.30, side * (tTopAcc.wid / 2 - 0.05));
      g.add(strutBetween(topAnchor, wallAnchor, 0.32, mats.white, 'bridgeWingBracket'));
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
  g.add(nm('compassBinnacleDome', at(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), mats.bronze), roofFront - 1.25, mastBaseY + 1.22, 0)));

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

  // --- 6. Sekoci Penyelamat (free-fall buritan bersih di belakang aftDeckBack; davit sisi bebas dari tangga Tier 0!) ---
  const orangeMat = paint('#d9521b', 0.42);
  let freefallFrontX = null;
  if (lifeboatType === 'freefall') {
    const rampLen = isHandy ? 5.6 : 6.2;
    const rampHalfProj = (rampLen / 2) * Math.cos(0.54);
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
    // Tempatkan sekoci davit di zona depan-tengah Tier 1 agar bersih ≥ 2 m di depan tangga Main→Boat Deck!
    const lbX = t1.xFront - (isHandy ? 4.4 : 5.2);
    const lbBaseY = y0;
    const wallZ = t1.capWid / 2;
    const lbZOff = Math.min(beam / 2 - 1.35, wallZ + 1.45);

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
      const boat = buildLifeboatCapsule(6.2, 1.88, 2.28, orangeMat, mats.glass);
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
    frontStyle: isHandy ? 'flush-inset' : isSupra ? 'minimal-step-inset' : 'chamfered-6T',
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
