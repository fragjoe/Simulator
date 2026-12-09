// Submodul 4 unit Crane Dek Kapal mandiri (acuan MacGregor GLB 30t SWL 📐 REF-004):
// - Tiap crane berdiri sendiri (deckCrane_1..4): pedestal + pintu akses + platform servis bebas bentrok rumah putar + tangga luar ber-sangkar U terbuka + boom crutch
// - Rumah mesin beratap miring MacGregor GLB + kisi ventilasi + kabin operator miring + cable reel grab + lampu penghalang puncak + engsel pangkal boom ber-pin nyata
// - Lengan boom berpangkal bulat (bebas tembus rumah crane 10°–75°) + tangga perawatan boom + kepala puli ganda (luffing + hoist berputar aktif) + lampu sorot berbraket & lensa nyala
// - Kabel luffing + kabel hoist (lintas boom & turun) + 4 tie rods panjang konstan dalam 1 InstancedMesh hemat draw call
// - 2 opsi ujung angkat: Blok Kait (Hook) & Capit Curah Clamshell Grab (kinematika slider-crank nyata: kepala atas + balok engsel bawah naik-turun + 2 tali holding + 2 tali closing + clearance guard anti-benturan palka!)
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, pipeBetween, BEVEL_PRESET, at, nm, arcSeg, mergeStaticByMaterial } from '../../../core/helpers.js';

// Geometri roda puli kabel beralur V + palang spoke (radius unit = 1, sumbu Z) agar putaran roda terlihat jelas.
function buildUnitGroovedSheaveGeo() {
  const r = 1.0;
  const hw = 0.22;
  const prof = [
    [0.18, -hw],
    [r, -hw],
    [r * 0.76, 0],
    [r, +hw],
    [0.18, +hw],
  ];
  const g = new THREE.Group();
  const wheel = lathe(prof, M.darkSteel, 6);
  wheel.rotation.x = Math.PI / 2;
  g.add(wheel);
  // 1 palang spoke halus di dalam alur hub agar rotasi puli mudah diamati saat kabel bergerak
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.46, r * 0.16, hw * 1.15), M.darkSteel);
  g.add(spoke);
  mergeStaticByMaterial(g, 'sheaveUnit');
  const mesh = g.children[0];
  return mesh.geometry;
}

// Bentuk kait angkat crane melengkung asli (J-hook, R-FORM-01).
function buildCraneHook(mat) {
  const s = new THREE.Shape();
  s.moveTo(-0.11, +0.34);
  s.lineTo(+0.11, +0.34);
  s.lineTo(+0.11, +0.04);
  s.quadraticCurveTo(+0.12, -0.14, +0.30, -0.14);
  s.quadraticCurveTo(+0.42, -0.14, +0.44, -0.02);
  s.lineTo(+0.56, -0.04);
  s.quadraticCurveTo(+0.54, -0.38, +0.16, -0.40);
  s.quadraticCurveTo(-0.22, -0.40, -0.22, -0.06);
  s.lineTo(-0.11, +0.34);
  s.closePath();
  const m = extrude(s, 0.22, mat, { bevel: 0.025, curveSegments: 6, bevelSegments: 1 });
  m.geometry.translate(0, 0, -0.11);
  return m;
}

// Geometri piramida terpancung (hexahedron 8 sudut, 12 segitiga, winding 100% keluar & tepi tajam) untuk menara crane meruncing MacGregor GLB / Tsuji (📷 & 📐 REF-004).
function buildTaperedBox(x0Min, x0Max, z0, y0, x1Min, x1Max, z1, y1, mat) {
  const b0 = [x0Min, y0, -z0], b1 = [x0Max, y0, -z0], b2 = [x0Max, y0, +z0], b3 = [x0Min, y0, +z0];
  const t0 = [x1Min, y1, -z1], t1 = [x1Max, y1, -z1], t2 = [x1Max, y1, +z1], t3 = [x1Min, y1, +z1];
  const pos = [];
  const quad = (a, b, c, d) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  quad(b0, b1, b2, b3); // bawah (-Y)
  quad(t0, t3, t2, t1); // atas (+Y)
  quad(b1, t1, t2, b2); // depan (+X)
  quad(b0, b3, t3, t0); // belakang (-X)
  quad(b3, b2, t2, t3); // starboard (+Z)
  quad(b0, t0, t1, b1); // port (-Z)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// Geometri gundukan curah biji di dalam capit clamshell (angle of repose ~27° 📐 curah-kering.md, 1 InstancedMesh untuk 4 crane!).
function buildGrabGrainMoundGeo() {
  // Kotak gundukan melengkung: bagian bawah mengikuti rongga rahang, puncak membulat 27°
  const g = new THREE.Group();
  const base = buildTaperedBox(-0.76, 0.76, 0.88, -1.04, -0.94, 0.94, 0.92, -0.46, M.darkSteel);
  const crown = buildTaperedBox(-0.94, 0.94, 0.92, -0.46, -0.42, 0.42, 0.56, -0.06, M.darkSteel);
  g.add(base, crown);
  mergeStaticByMaterial(g, 'craneGrabCargo');
  return g.children[0].geometry;
}

// Profil daun rahang clamshell grab lengkung curah biji (dust-tight grain grab: bibir potong rapat di x = 0 + pelindung debu atas, R-FORM-01).
// Pivot engsel berada di (0, 0); bibir potong menutup rapat tepat di x = 0 saat grab = 0 agar butiran halus tidak bocor!
function buildGrabJawMesh(side, mat) {
  const s = new THREE.Shape();
  const p = (x, y) => [side * x, y];
  const pts = [
    p(-0.16, -1.26), // ujung bibir potong bawah (menutup rapat tepat di x = 0 untuk benda butiran!)
    p(+0.78, -1.22), // dasar lengkung bawah
    p(+1.22, -0.78), // sudut lengkung luar
    p(+1.18, +0.10), // kupingan atas luar tempat tie rod
    p(+0.78, +0.18), // bibir pelindung tumpahan atas (grain spill-guard)
    p(+0.74, +0.06), // balik ke dalam pelindung
    p(+0.98, +0.02), // dinding dalam atas
    p(+0.96, -0.68), // dinding dalam lengkung
    p(+0.62, -1.04), // dinding dalam dasar
    p(-0.12, -1.08), // balik ke bibir dalam
  ];
  if (side > 0) {
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  } else {
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = pts.length - 1; i >= 1; i--) s.lineTo(pts[i][0], pts[i][1]);
  }
  s.closePath();
  const jawW = 2.02;
  const m = extrude(s, jawW, mat, { bevel: 0.03, curveSegments: 4, bevelSegments: 1 });
  m.geometry.translate(0, 0, -jawW / 2);
  return m;
}

// Geometri balok engsel bawah clamshell (dipakai bersama oleh 4 crane via InstancedMesh → hanya +1 mesh!).
function buildGrabLowerBeamGeo() {
  const g = new THREE.Group();
  // Balok engsel utama + rumah puli penutup internal + 2 poros pin engsel rahang (x = ±0,16)
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 1.92), M.darkSteel), 0, 0, 0));
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.56), M.darkSteel), 0, 0.24, 0));
  for (const sx of [-0.16, 0.16]) {
    const pin = cyl(0.065, 0.065, 2.24, M.darkSteel, 6);
    pin.rotation.x = Math.PI / 2;
    g.add(at(pin, sx, 0, 0));
  }
  const innerSheave = cyl(0.17, 0.17, 0.34, M.darkSteel, 6);
  innerSheave.rotation.x = Math.PI / 2;
  g.add(at(innerSheave, 0, 0.28, 0));
  mergeStaticByMaterial(g, 'craneGrabLowerBeam');
  return g.children[0].geometry;
}

// Hitung titik singgung atas luar eksak antara dua roda puli (bidang XY) agar kabel selalu menempel tepat di alur puli!
function outerUpperTangent(ax, ay, ra, bx, by, rb) {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist <= Math.abs(ra - rb) + 0.01) {
    return { ax, ay: ay + ra, bx, by: by + rb, len: Math.max(0.1, dist) };
  }
  const baseAng = Math.atan2(dy, dx);
  const sinAlpha = THREE.MathUtils.clamp((ra - rb) / dist, -0.98, 0.98);
  const nAng = baseAng + Math.PI / 2 - Math.asin(sinAlpha);
  const nx = Math.cos(nAng);
  const ny = Math.sin(nAng);
  const tax = ax + nx * ra;
  const tay = ay + ny * ra;
  const tbx = bx + nx * rb;
  const tby = by + ny * rb;
  return { ax: tax, ay: tay, bx: tbx, by: tby, len: Math.hypot(tbx - tax, tby - tay) };
}

const _upAxis = new THREE.Vector3(0, 1, 0);
const _tmpDir = new THREE.Vector3();
const _tmpMid = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpLocalMat = new THREE.Matrix4();
const _tmpSlewMat = new THREE.Matrix4();
const _tmpBoomWorldMat = new THREE.Matrix4();
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpEuler = new THREE.Euler();

function setInstanceSegment(instMesh, idx, a, b, radiusScale = 1) {
  _tmpDir.subVectors(b, a);
  const len = Math.max(0.05, _tmpDir.length());
  _tmpMid.copy(a).addScaledVector(_tmpDir, 0.5);
  _tmpQuat.setFromUnitVectors(_upAxis, _tmpDir.normalize());
  _tmpScale.set(radiusScale, len, radiusScale);
  _tmpMat.compose(_tmpMid, _tmpQuat, _tmpScale);
  instMesh.setMatrixAt(idx, _tmpMat);
}

export function buildDeckCranes(
  spec,
  craneXs,
  mats,
  { attachment = 'grab', holds = [], holdCavitySpec = null, getHoldOpen = null, getHoldCargo = null, showCargo = true } = {}
) {
  const root = new THREE.Group();
  root.name = 'deckCranes';

  if (!craneXs || craneXs.length === 0) {
    return {
      group: root,
      count: 0,
      cranesMeta: [],
      applySlew: () => {},
      applyLuff: () => {},
      applyHoist: () => {},
      applyGrab: () => {},
      applyPayload: () => {},
      applyCranePose: () => {},
      setCargoVisible: () => {},
      getGrabDropState: () => null,
      refreshAll: () => {},
      pivotsSlew: [],
      pivotsLuff: [],
    };
  }

  let cargoVisible = Boolean(showCargo);

  const { depth, beam, coamingH = 1.25, craneBoomLen } = spec;
  const yDeck = depth;
  const pedH = 7.8; // bersih 2+ m di atas puncak tutup palka folding vertikal!
  const pedR = 1.44;
  const slewY = yDeck + pedH + 0.24; // yDeck + 8.04 m (dasar rumah putar)
  const boomLen = craneBoomLen || 26.0;

  // Engsel pangkal boom dimajukan +0,58 m di depan muka rumah crane (x = 2,10) agar pangkal bulat r = 0,50 m bebas tembus 0°..90°!
  const hingeX = 2.68;
  const hingeY = 1.55;

  // Koordinat puli atas (slewPivot) & puli ujung boom (luffPivot) — 2 jalur terpisah: Luffing & Hoist! (📐 MacGregor GLB)
  const topLuffPos = { x: -0.75, y: 7.72, z: 0.56, r: 0.40, rg: 0.31, w: 0.18 };
  const topHoistPos = { x: -0.12, y: 7.06, z: 0.30, r: 0.34, rg: 0.26, w: 0.16 };
  const tipLuffLocal = { x: boomLen + 0.24, y: 0.46, z: 0.38, r: 0.38, rg: 0.30, w: 0.16 };
  const tipHoistLocal = { x: boomLen + 0.62, y: -0.06, z: 0.32, r: 0.42, rg: 0.33, w: 0.16 };
  const useGrab = attachment !== 'hook';

  // Konstanta kinematika slider-crank clamshell grab (panjang 4 tie rod 100% konstan = 1,429 m di semua bukaan 0..1!)
  const GRAB_HEAD_X = 0.36;
  const GRAB_HEAD_Y = -0.34;
  const GRAB_HEAD_Z = 0.56;
  const GRAB_JAW_PIVOT_X = 0.16;
  const GRAB_LUG_LOCAL_X = 1.06;
  const GRAB_LUG_LOCAL_Y = 0.08;
  const GRAB_LUG_Z = 0.72;
  const GRAB_TIE_LEN_XY = 1.42; // 3D len = hypot(1.42, 0.16) = 1.4290 m (konstan mutlak!)

  const holdFloorRelDeck = holdCavitySpec ? holdCavitySpec.holdFloorY - yDeck : -(depth - 2.2);

  const controllers = [];
  const cranesMeta = [];
  const pivotsSlew = [];
  const pivotsLuff = [];

  // InstancedMesh bersama seluruh crane untuk hemat draw call (≤ 150 mesh!):
  // 1) Semua kabel luffing, kabel hoist (lintas boom & turun), & 4 tie rod grab (openEnded = hemat 50% segitiga!)
  const segsPerCrane = useGrab ? 12 : 6;
  const wireBaseGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.0, 5, 1, true);
  const wiresIM = new THREE.InstancedMesh(wireBaseGeo, M.castIron, craneXs.length * segsPerCrane);
  wiresIM.name = 'craneWires';
  wiresIM.castShadow = true;
  wiresIM.frustumCulled = false;

  // 2) Roda puli berputar aktif (atas gantry & ujung boom) — semua crane dalam 2 InstancedMesh (+2 mesh total!)
  const unitSheaveGeo = buildUnitGroovedSheaveGeo();
  const topSheavesIM = new THREE.InstancedMesh(unitSheaveGeo, M.darkSteel, craneXs.length * 4);
  topSheavesIM.name = 'craneTopSheave';
  topSheavesIM.castShadow = true;
  topSheavesIM.frustumCulled = false;

  const tipSheavesIM = new THREE.InstancedMesh(unitSheaveGeo, M.darkSteel, craneXs.length * 4);
  tipSheavesIM.name = 'craneTipSheave';
  tipSheavesIM.castShadow = true;
  tipSheavesIM.frustumCulled = false;

  // 3) Lensa lampu sorot boom menyala (semua crane dalam 1 InstancedMesh, +1 mesh total!)
  const floodLensGeo = new THREE.BoxGeometry(0.10, 0.24, 0.50);
  const floodLensIM = new THREE.InstancedMesh(floodLensGeo, mats.lightWhite || M.white, craneXs.length);
  floodLensIM.name = 'craneFloodlightLens';
  floodLensIM.frustumCulled = false;

  // 4) Balok engsel bawah clamshell bergerak naik-turun + isi curah biji di dalam capit + aliran tuang biji saat dibuka (masing-masing 1 InstancedMesh!)
  let grabLowerBeamIM = null;
  let grabCargoIM = null;
  let grabPourIM = null;
  if (useGrab) {
    grabLowerBeamIM = new THREE.InstancedMesh(buildGrabLowerBeamGeo(), M.darkSteel, craneXs.length);
    grabLowerBeamIM.name = 'craneGrabLowerBeam';
    grabLowerBeamIM.castShadow = true;
    grabLowerBeamIM.frustumCulled = false;

    grabCargoIM = new THREE.InstancedMesh(buildGrabGrainMoundGeo(), mats.grain || M.safetyYel, craneXs.length);
    grabCargoIM.name = 'craneGrabCargo';
    grabCargoIM.castShadow = true;
    grabCargoIM.frustumCulled = false;

    const pourGeo = new THREE.CylinderGeometry(0.24, 0.56, 1.0, arcSeg(0.56), 1, true);
    grabPourIM = new THREE.InstancedMesh(pourGeo, mats.grain || M.safetyYel, craneXs.length);
    grabPourIM.name = 'craneGrabPour';
    grabPourIM.frustumCulled = false;
  }

  // Susunan parkir berpasangan saling menyilang khas kapal curah 4-crane (1↔2 di atas Palka #2, 3↔4 di atas Palka #4 📷 & 📐):
  // - Boom parkir HORIZONTAL (luffStowedDeg = 0° 📷 referensi 3D bulk carrier & MacGregor GLB!) sehingga tinggi sandaran crutch hanya ~9,0 m di atas dek
  //   → semua boom yang sedang bekerja (luff ≥ 32°) lewat +2,5 m DI ATAS seluruh crutch (0 tabrakan di semua sudut slew 360°!)
  // - Crane #1 & #3 menghadap buritan (-X) bersandar di sisi Port (-4,10 m) cross-deck pasangannya (#2 & #4)
  // - Crane #2 & #4 menghadap haluan (+X) bersandar di sisi Starboard (+4,10 m) cross-deck pasangannya (#1 & #3)
  const zCrutchAbs = 4.10;
  const luffStowedDeg = 0;
  const luffStowedRad = 0;

  // Posisi lokal lampu sorot di bawah boom (dipakai konsisten untuk rumah lampu & lensanya)
  const floodX = boomLen * 0.72;
  const floodBoomHalfH = THREE.MathUtils.lerp(0.76, 0.34, 0.72);
  const floodMountY = -floodBoomHalfH;
  const floodHousingY = floodMountY - 0.28;
  const floodTiltZ = -0.56; // miring -32° menyorot maju-bawah ke area palka & capit!

  for (let i = 0; i < craneXs.length; i++) {
    const cx = craneXs[i];
    const idx = i + 1;

    const craneRoot = new THREE.Group();
    craneRoot.name = `deckCrane_${idx}`;

    // Hitung posisi sandaran boom (boom crutch) berpasangan (1↔2 dan 3↔4):
    // Crane ganjil (i = 0, 2 → #1, #3) berpasangan dengan i+1 (#2, #4) ke arah buritan (-X, sisi Port -Z);
    // Crane genap (i = 1, 3 → #2, #4) berpasangan dengan i-1 (#1, #3) ke arah haluan (+X, sisi Starboard +Z)!
    const isPairedAft = i % 2 === 0 && i + 1 < craneXs.length;
    const xCrutch = isPairedAft
      ? craneXs[i + 1] + 2.6
      : (i > 0 ? craneXs[i - 1] - 2.6 : spec.forecastleStartX - 2.2);
    const zCrutch = isPairedAft ? -zCrutchAbs : +zCrutchAbs;
    const dxC = xCrutch - cx;
    const dzC = zCrutch;
    const slewStowedRad = -Math.atan2(dzC, dxC); // Three.js rotation.y: +X → (cos, -sin)
    const slewStowedDeg = +(slewStowedRad * (180 / Math.PI)).toFixed(2);
    const distHoriz = Math.hypot(dxC, dzC) - hingeX;
    const sBoomAtCrutch = distHoriz / Math.cos(luffStowedRad);
    const fBoom = THREE.MathUtils.clamp(sBoomAtCrutch / boomLen, 0.1, 0.96);
    const boomHalfH = THREE.MathUtils.lerp(0.76, 0.34, fBoom);
    const yBoomCenterAtCrutch = pedH + 0.24 + hingeY + distHoriz * Math.tan(luffStowedRad);
    const crutchSeatH = yBoomCenterAtCrutch - boomHalfH / Math.cos(luffStowedRad);

    // 1. Pedestal + platform servis (diturunkan ke yDeck+5,65 m → bersih +1,34 m di bawah rumah putar 8,04 m!) + tangga luar ber-sangkar U terbuka + boom crutch
    const pedG = new THREE.Group();
    pedG.name = `deckCranePedestal_${idx}`;

    const baseFlange = cyl(pedR + 0.42, pedR + 0.56, 0.48, M.darkSteel, 12);
    pedG.add(nm('cranePedestalBase', at(baseFlange, cx, yDeck + 0.22, 0)));
    const ped = cyl(pedR, pedR * 1.07, pedH, mats.crane, 12);
    pedG.add(nm('cranePedestal', at(ped, cx, yDeck + pedH / 2, 0)));
    // Pintu akses tangga dalam pedestal di sisi port (-Z)
    const door = rbox(0.82, 1.85, 0.16, M.darkSteel, { bevel: 0.015, seg: 1 });
    pedG.add(nm('cranePedestalDoor', at(door, cx, yDeck + 1.25, -(pedR + 0.04))));

    // Platform servis melingkar di yDeck + 5,65 m + 4 konsol penyangga + pagar 1,05 m (puncak 6,70 m < dasar rumah putar 8,04 m → 0 bentrok 360°!)
    const platY = yDeck + 5.65;
    const platR = pedR + 0.58; // 2,02 m
    const railH = 1.05;
    const ringPlat = cyl(platR, platR, 0.14, M.darkSteel, 12);
    pedG.add(nm('craneServicePlatform', at(ringPlat, cx, platY, 0)));
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const pIn = new THREE.Vector3(cx + Math.cos(ang) * (pedR - 0.02), platY - 0.68, Math.sin(ang) * (pedR - 0.02));
      const pOut = new THREE.Vector3(cx + Math.cos(ang) * (platR - 0.10), platY - 0.06, Math.sin(ang) * (platR - 0.10));
      pedG.add(pipeBetween(pIn, pOut, 0.055, M.darkSteel, 'craneServicePlatform', 5));
    }

    const nRailSeg = 8;
    for (let s = 0; s < nRailSeg; s++) {
      // Sisakan bukaan lebar akses tangga di sisi belakang (-X, sudut ≈ π)
      const a0 = (s / nRailSeg) * Math.PI * 2;
      const a1 = ((s + 1) / nRailSeg) * Math.PI * 2;
      const aMid = (a0 + a1) * 0.5;
      if (Math.abs(Math.atan2(Math.sin(aMid - Math.PI), Math.cos(aMid - Math.PI))) < 0.45) continue;
      const p0x = cx + Math.cos(a0) * (platR - 0.06);
      const p0z = Math.sin(a0) * (platR - 0.06);
      const p1x = cx + Math.cos(a1) * (platR - 0.06);
      const p1z = Math.sin(a1) * (platR - 0.06);
      pedG.add(pipeBetween(new THREE.Vector3(p0x, platY + railH, p0z), new THREE.Vector3(p1x, platY + railH, p1z), 0.026, M.darkSteel, 'cranePlatformRail', 5));
      pedG.add(pipeBetween(new THREE.Vector3(p0x, platY + railH * 0.52, p0z), new THREE.Vector3(p1x, platY + railH * 0.52, p1z), 0.020, M.darkSteel, 'cranePlatformRail', 5));
      pedG.add(nm('cranePlatformRail', at(new THREE.Mesh(new THREE.BoxGeometry(0.045, railH, 0.045), M.darkSteel), p0x, platY + railH / 2, p0z)));
    }
    const slewRing = cyl(pedR + 0.14, pedR + 0.14, 0.34, M.darkSteel, 12);
    pedG.add(nm('craneSlewRing', at(slewRing, cx, yDeck + pedH + 0.08, 0)));

    // Tangga akses luar di TEPI LUAR platform (-X: ladX = cx - platR - 0,14) menembus bukaan pagar tanpa terhalang pelat! (📐 ISO 14122-4)
    const ladX = cx - (platR + 0.14); // 14 cm di luar bibir platform (0 terhalang pelat!)
    const ladBotY = yDeck + 0.04;
    const ladTopY = platY + railH; // tiang samping naik setinggi pagar sebagai pegangan masuk (step-through)
    const ladStileH = ladTopY - ladBotY;
    for (const lz of [-0.22, 0.22]) {
      pedG.add(nm('craneAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, ladStileH, 0.05), M.darkSteel), ladX, ladBotY + ladStileH / 2, lz)));
    }
    // 10 anak tangga berjarak merata sampai tepat setinggi lantai platform (platY - 0,12)
    const nRungs = 10;
    for (let r = 0; r < nRungs; r++) {
      const ry = yDeck + 0.42 + (r / (nRungs - 1)) * (platY - 0.14 - (yDeck + 0.42));
      pedG.add(nm('craneAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, 0.44), M.darkSteel), ladX, ry, 0)));
    }
    // Braket penopang ke dinding pedestal (bawah) & ke tepi pelat platform (atas) — 0 melayang & 0 menghalangi badan pemanjat!
    const pedWallX = cx - pedR;
    for (const by of [1.4, 3.5]) {
      const span = pedWallX - ladX;
      for (const lz of [-0.22, 0.22]) {
        pedG.add(nm('craneAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(span + 0.08, 0.06, 0.05), M.darkSteel), ladX + span / 2, yDeck + by, lz)));
      }
    }
    for (const lz of [-0.22, 0.22]) {
      // Sambungan langsung tepi tangga ke tepi pelat platform (di ketinggian platY)
      pedG.add(nm('craneAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), M.darkSteel), ladX + 0.11, platY, lz)));
    }
    // Sangkar pengaman tangga BERONGGA (3 cincin rangka U terbuka + 3 bilah vertikal, 0 pelat penutup lubang panjat!)
    const cageDepth = 0.64;
    const cageHalfW = 0.34;
    const cageBackX = ladX - cageDepth;
    const hoopYs = [yDeck + 2.4, yDeck + 4.0, platY];
    for (const hy of hoopYs) {
      // 2 lengan samping + 1 palang belakang → tengah 0,64 × 0,68 m 100% berongga untuk badan pemanjat!
      pedG.add(nm('craneAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(cageDepth, 0.045, 0.04), M.darkSteel), ladX - cageDepth / 2, hy, -cageHalfW)));
      pedG.add(nm('craneAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(cageDepth, 0.045, 0.04), M.darkSteel), ladX - cageDepth / 2, hy, +cageHalfW)));
      pedG.add(nm('craneAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, cageHalfW * 2 + 0.04), M.darkSteel), cageBackX, hy, 0)));
    }
    const cageH = hoopYs[2] - hoopYs[0];
    const cageMidY = (hoopYs[0] + hoopYs[2]) * 0.5;
    for (const [bx, bz] of [[cageBackX, 0], [cageBackX, -cageHalfW], [cageBackX, +cageHalfW]]) {
      pedG.add(nm('craneAccessLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.036, cageH, 0.036), M.darkSteel), bx, cageMidY, bz)));
    }

    // Sandaran boom (boom rest / crutch 📐) berdiri kokoh di cross-deck depan pada (xCrutch, yDeck, zCrutch)
    const crG = new THREE.Group();
    crG.position.set(xCrutch, yDeck, zCrutch);
    crG.rotation.y = slewStowedRad;
    crG.add(nm('craneBoomCrutch', at(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 1.56), M.darkSteel), 0, 0.06, 0)));
    const topY = crutchSeatH - 0.08;
    for (const sz of [-1, 1]) {
      crG.add(pipeBetween(
        new THREE.Vector3(0, 0.08, sz * 0.58),
        new THREE.Vector3(0, topY, sz * 0.44),
        0.13,
        mats.crane,
        'craneBoomCrutch',
        6
      ));
    }
    for (const f of [0.34, 0.68, 0.96]) {
      const wBrace = THREE.MathUtils.lerp(1.12, 0.88, f);
      crG.add(nm('craneBoomCrutch', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, wBrace), mats.crane), 0, topY * f, 0)));
    }
    // Sadel U berbantalan gelap tepat di bawah posisi parkir horizontal boom (tinggi pipi samping ringkas 0,36 m agar mudah terangkat keluar!)
    crG.add(nm('craneBoomCrutch', at(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 1.38), M.darkSteel), 0, topY + 0.01, 0)));
    for (const sz of [-0.66, 0.66]) {
      crG.add(nm('craneBoomCrutch', at(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.12), M.darkSteel), 0, topY + 0.24, sz)));
    }
    pedG.add(crG);

    mergeStaticByMaterial(pedG, pedG.name, { recursive: true });
    craneRoot.add(pedG);

    // 2. Rumah Crane Berputar (slewPivot di puncak pedestal y = yDeck + 8,04 m)
    const slewPivot = new THREE.Group();
    slewPivot.name = `deckCraneSlew_${idx}`;
    slewPivot.position.set(cx, slewY, 0);

    const houseG = new THREE.Group();
    houseG.name = `deckCraneHouse_${idx}`;

    // Rumah mesin bawah ber-chamfer belakang + menara atas meruncing 3D khas MacGregor GLB / Tsuji (📷 referensi bulk carrier & 📐 REF-004!)
    houseG.add(nm('craneHouseBody', buildTaperedBox(-2.12, 2.10, 1.44, 0.0, -2.48, 2.10, 1.52, 0.55, mats.crane)));
    houseG.add(nm('craneHouseBody', buildTaperedBox(-2.48, 2.10, 1.52, 0.55, -2.44, 2.06, 1.48, 3.45, mats.crane)));
    houseG.add(nm('craneHouseBody', buildTaperedBox(-2.40, 1.55, 1.42, 3.45, -2.12, -0.35, 0.86, 7.56, mats.crane)));
    // Lis pinggang pemisah rumah mesin & menara atas + rusuk pengaku samping menara + corong keluar kabel winch depan
    houseG.add(nm('craneHouseBody', at(new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.14, 3.04), mats.crane), -0.22, 3.45, 0)));
    houseG.add(nm('craneHouseBody', at(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 1.44), M.darkSteel), 0.72, 5.15, 0)));
    // Pintu akses servis rumah mesin di sisi starboard belakang (+Z) + pijakan kecil
    houseG.add(nm('craneHouseBody', at(new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.72, 0.08), M.darkSteel), -1.35, 1.45, 1.52)));
    houseG.add(nm('craneHouseBody', at(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.34), M.darkSteel), -1.35, 0.52, 1.66)));

    // Kisi ventilasi pendingin mesin berlapis bilah louver nyata di sisi kiri & kanan
    for (const sz of [-1, 1]) {
      houseG.add(nm('craneVentLouver', at(new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.18, 0.08), M.darkSteel), -0.75, 2.38, sz * 1.52)));
      for (let lv = 0; lv < 4; lv++) {
        const ly = 1.96 + lv * 0.28;
        houseG.add(nm('craneVentLouver', at(new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.07, 0.12), mats.crane), -0.75, ly, sz * 1.55)));
      }
    }

    // Platform perawatan puncak gantry berpagar (khas crane dek bulk carrier di foto referensi!) + tangga vertikal naik di punggung belakang menara
    houseG.add(nm('craneGantryHead', at(new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.16, 2.28), M.darkSteel), -1.32, 7.62, 0)));
    houseG.add(nm('craneGantryHead', at(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.62, 1.68), M.darkSteel), -1.42, 7.98, 0)));
    houseG.add(nm('craneGantryHead', at(new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.44, 1.48), M.darkSteel), -0.45, 7.22, 0)));
    // Pagar pengaman platform puncak gantry (belakang & kiri-kanan; depan terbuka untuk jalur puli & kabel!)
    const gTopY = 7.70;
    const gRailH = 0.88;
    const gRails = [
      [[-2.38, -1.10], [-2.38, +1.10]],
      [[-2.38, -1.10], [-0.30, -1.10]],
      [[-2.38, +1.10], [-0.30, +1.10]],
    ];
    for (const [[x0, z0], [x1, z1]] of gRails) {
      houseG.add(pipeBetween(new THREE.Vector3(x0, gTopY + gRailH, z0), new THREE.Vector3(x1, gTopY + gRailH, z1), 0.024, M.darkSteel, 'craneGantryHead', 4));
      houseG.add(pipeBetween(new THREE.Vector3(x0, gTopY + gRailH * 0.5, z0), new THREE.Vector3(x1, gTopY + gRailH * 0.5, z1), 0.018, M.darkSteel, 'craneGantryHead', 4));
    }
    for (const [px, pz] of [[-2.38, -1.10], [-2.38, +1.10], [-0.30, -1.10], [-0.30, +1.10]]) {
      houseG.add(nm('craneGantryHead', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, gRailH, 0.04), M.darkSteel), px, gTopY + gRailH / 2, pz)));
    }
    // Tangga akses perawatan menempel di dinding belakang menara naik ke platform puncak gantry
    for (const lz of [-0.20, 0.20]) {
      houseG.add(pipeBetween(new THREE.Vector3(-2.52, 3.48, lz), new THREE.Vector3(-2.26, 7.62, lz), 0.022, M.darkSteel, 'craneGantryHead', 4));
    }
    for (let r = 0; r < 8; r++) {
      const f = (r + 0.5) / 8;
      houseG.add(nm('craneGantryHead', at(new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.40), M.darkSteel), THREE.MathUtils.lerp(-2.52, -2.26, f), THREE.MathUtils.lerp(3.48, 7.62, f), 0)));
    }
    // Lampu penghalang puncak gantry (obstruction light 📐) di sudut belakang platform
    houseG.add(nm('craneObstructionLight', at(cyl(0.045, 0.055, 0.50, M.darkSteel, 6), -2.22, gTopY + gRailH + 0.24, 0.96)));
    houseG.add(nm('craneObstructionLight', at(cyl(0.10, 0.10, 0.18, mats.crane, 6), -2.22, gTopY + gRailH + 0.54, 0.96)));

    // Gulungan kabel daya grab (motorized cable reel 📐 khas MacGregor GLB curah) di sisi starboard (+Z)
    const reelZ = 1.88;
    houseG.add(nm('craneCableReel', at(new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.42), M.darkSteel), 0.85, 2.25, 1.62)));
    const reelDrum = cyl(0.54, 0.54, 0.34, M.darkSteel, 8);
    reelDrum.rotation.x = Math.PI / 2;
    houseG.add(nm('craneCableReel', at(reelDrum, 0.85, 2.25, reelZ)));
    for (const dz of [-0.18, 0.18]) {
      const fl = cyl(0.76, 0.76, 0.045, mats.crane, 8);
      fl.rotation.x = Math.PI / 2;
      houseG.add(nm('craneCableReel', at(fl, 0.85, 2.25, reelZ + dz)));
    }

    // Kabin operator berkaca miring MacGregor GLB di sisi port (-Z) + kaca pandang bawah (floor window) + tudung visor!
    const cabZ = -2.05;
    const cabShape = new THREE.Shape();
    cabShape.moveTo(-1.18, -1.15);
    cabShape.lineTo(+0.78, -1.15);
    cabShape.lineTo(+1.08, -0.35);
    cabShape.lineTo(+1.26, +1.15);
    cabShape.lineTo(-1.18, +1.15);
    cabShape.closePath();
    const cab = extrude(cabShape, 1.25, mats.crane, { bevel: 0.05, curveSegments: 3, bevelSegments: 1 });
    cab.geometry.translate(0, 0, -0.625);
    houseG.add(nm('craneCabin', at(cab, 0.72, 2.35, cabZ)));
    // Tudung anti-silau atap kabin (sun visor) + kusen tengah kaca depan
    houseG.add(nm('craneCabin', at(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 1.24), M.darkSteel), 2.12, 3.48, cabZ)));
    houseG.add(nm('craneCabin', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.06), M.darkSteel), 1.90, 2.72, cabZ)));

    // Kaca depan atas miring + kaca pandang bawah (untuk memantau capit masuk ke dalam palka!) + kaca samping
    const cabFrontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.36, 1.02), mats.glass);
    cabFrontGlass.position.set(1.88, 2.72, cabZ);
    cabFrontGlass.rotation.z = -Math.atan2(0.18, 1.50);
    houseG.add(nm('craneCabinGlass', cabFrontGlass));
    const cabLowerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.96), mats.glass);
    cabLowerGlass.position.set(1.66, 1.62, cabZ);
    cabLowerGlass.rotation.z = -Math.atan2(0.30, 0.80);
    houseG.add(nm('craneCabinGlass', cabLowerGlass));
    const cabSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.26, 0.08), mats.glass);
    houseG.add(nm('craneCabinGlass', at(cabSideGlass, 0.92, 2.52, cabZ - 0.63)));
    const cabSup = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 1.38), M.darkSteel);
    houseG.add(nm('craneCabinSupport', at(cabSup, 0.68, 1.08, cabZ + 0.12)));

    // Kupingan engsel pangkal boom kokoh menjorok keluar dari dinding depan rumah crane (x = 1,95..3,08) + poros pin engsel silinder nyata!
    for (const sz of [-0.70, 0.70]) {
      const lug = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.08, 0.24), M.darkSteel);
      houseG.add(nm('craneBoomLug', at(lug, 2.48, hingeY, sz)));
    }
    const boomPin = cyl(0.20, 0.20, 1.82, M.darkSteel, 8);
    boomPin.rotation.x = Math.PI / 2;
    houseG.add(nm('craneBoomPin', at(boomPin, hingeX, hingeY, 0)));
    for (const sz of [-0.92, 0.92]) {
      const cap = cyl(0.26, 0.26, 0.06, M.darkSteel, 6);
      cap.rotation.x = Math.PI / 2;
      houseG.add(nm('craneBoomPin', at(cap, hingeX, hingeY, sz)));
    }

    mergeStaticByMaterial(houseG, houseG.name);
    slewPivot.add(houseG);

    // 3. Lengan Boom Meruncing berpangkal membulat (r = 0,46 m di (0, 0) → 0 tembus dinding rumah x = 2,10 di 0°..90°!)
    const luffPivot = new THREE.Group();
    luffPivot.name = `deckCraneLuff_${idx}`;
    luffPivot.position.set(hingeX, hingeY, 0);

    const boomG = new THREE.Group();
    boomG.name = `deckCraneBoom_${idx}`;

    const bShape = new THREE.Shape();
    bShape.absarc(0, 0, 0.46, Math.PI * 0.5, Math.PI * 1.5, false);
    bShape.lineTo(1.25, -0.72);
    bShape.lineTo(boomLen, -0.34);
    bShape.lineTo(boomLen, +0.34);
    bShape.lineTo(1.25, +0.72);
    bShape.closePath();
    const boomCore = extrude(bShape, 1.02, mats.crane, { bevel: 0.05, curveSegments: 4, bevelSegments: 1 });
    boomCore.position.z = -0.51;
    boomG.add(nm('craneBoomBody', boomCore));

    for (const f of [0.35, 0.68]) {
      const wRing = THREE.MathUtils.lerp(1.52, 0.76, f);
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.24, wRing, 1.14), M.darkSteel);
      boomG.add(nm('craneBoomCollar', at(ring, boomLen * f, 0, 0)));
    }
    // Tangga perawatan ringan sepanjang punggung atas boom (jib access ladder 📐)
    const ladStart = 1.6;
    const ladEnd = boomLen - 1.4;
    const pTopA = new THREE.Vector3(ladStart, THREE.MathUtils.lerp(0.76, 0.34, ladStart / boomLen) + 0.09, -0.22);
    const pTopB = new THREE.Vector3(ladEnd, THREE.MathUtils.lerp(0.76, 0.34, ladEnd / boomLen) + 0.09, -0.22);
    const pTopA2 = pTopA.clone().setZ(+0.22);
    const pTopB2 = pTopB.clone().setZ(+0.22);
    boomG.add(pipeBetween(pTopA, pTopB, 0.025, M.darkSteel, 'craneBoomLadder', 5));
    boomG.add(pipeBetween(pTopA2, pTopB2, 0.025, M.darkSteel, 'craneBoomLadder', 5));
    for (let r = 0; r < 10; r++) {
      const f = r / 9;
      const rx = THREE.MathUtils.lerp(ladStart, ladEnd, f);
      const ry = THREE.MathUtils.lerp(pTopA.y, pTopB.y, f);
      boomG.add(nm('craneBoomLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.44), M.darkSteel), rx, ry, 0)));
    }

    // Kepala ujung boom + pelat pipi penopang puli luffing (atas) & puli hoist (ujung depan) + poros pin puli!
    const tipHead = rbox(1.18, 1.06, 1.08, M.darkSteel, { bevel: 0.04, seg: 1 });
    boomG.add(nm('craneBoomHead', at(tipHead, boomLen + 0.12, 0.08, 0)));
    for (const sz of [-0.52, 0, 0.52]) {
      boomG.add(nm('craneBoomHead', at(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.54, 0.08), M.darkSteel), boomLen + 0.50, -0.04, sz)));
    }
    const tipLuffAxle = cyl(0.08, 0.08, 1.12, M.darkSteel, 6);
    tipLuffAxle.rotation.x = Math.PI / 2;
    boomG.add(nm('craneBoomHead', at(tipLuffAxle, tipLuffLocal.x, tipLuffLocal.y, 0)));
    const tipHoistAxle = cyl(0.09, 0.09, 1.14, M.darkSteel, 6);
    tipHoistAxle.rotation.x = Math.PI / 2;
    boomG.add(nm('craneBoomHead', at(tipHoistAxle, tipHoistLocal.x, tipHoistLocal.y, 0)));

    // Detail lampu sorot boom (craneFloodlight): pelat dudukan + braket U + rumah lampu miring -32° + tudung anti-silau (visor)!
    const flG = new THREE.Group();
    flG.position.set(floodX, floodMountY, 0);
    // Pelat dasar & 2 lengan braket U menempel kokoh ke bawah boom
    flG.add(nm('craneFloodlight', at(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.72), M.darkSteel), 0, -0.02, 0)));
    for (const sz of [-0.33, 0.33]) {
      flG.add(nm('craneFloodlight', at(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30, 0.05), M.darkSteel), 0, -0.16, sz)));
    }
    // Rumah lampu + tudung visor miring -32° mengarah ke area palka/capit
    const flHead = new THREE.Group();
    flHead.position.set(0, -0.28, 0);
    flHead.rotation.z = floodTiltZ;
    flHead.add(nm('craneFloodlight', at(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.34, 0.60), M.darkSteel), -0.05, 0, 0)));
    // Tudung atas & samping (visor anti-silau)
    flHead.add(nm('craneFloodlight', at(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.60), M.darkSteel), 0.16, 0.17, 0)));
    for (const sz of [-0.29, 0.29]) {
      flHead.add(nm('craneFloodlight', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.30, 0.03), M.darkSteel), 0.13, 0.02, sz)));
    }
    flG.add(flHead);
    boomG.add(flG);

    mergeStaticByMaterial(boomG, boomG.name, { recursive: true });
    luffPivot.add(boomG);
    slewPivot.add(luffPivot);

    // 4. Ujung Angkat: Mode 'hook' (Blok Kait) ATAU Mode 'grab' (Clamshell Grab 2 Rahang Slider-Crank Nyata!)
    let hookG = null;
    let grabG = null;
    let grabJawL = null;
    let grabJawR = null;

    if (!useGrab) {
      hookG = new THREE.Group();
      hookG.name = `craneHookBlock_${idx}`;
      const hBody = rbox(0.85, 1.15, 0.62, M.safetyYel, { bevel: 0.06, seg: 1 });
      hookG.add(nm('craneHookBlock', hBody));
      const hCap = rbox(0.88, 0.24, 0.65, M.darkSteel, { bevel: 0.03, seg: 1 });
      hookG.add(nm('craneHookBlock', at(hCap, 0, 0.45, 0)));
      const hHook = buildCraneHook(M.darkSteel);
      hookG.add(nm('craneHook', at(hHook, 0, -0.85, 0)));
      mergeStaticByMaterial(hookG, hookG.name);
      slewPivot.add(hookG);
    } else {
      grabG = new THREE.Group();
      grabG.name = `craneGrab_${idx}`;

      // Kepala atas grab (upper head block + 2 shackle tambatan kabel holding + collar pemandu kabel closing + 4 bos pin tie rod!)
      const headG = new THREE.Group();
      headG.name = `craneGrabHead_${idx}`;
      headG.add(nm('craneGrabHead', at(rbox(0.84, 0.56, 1.18, M.darkSteel, { bevel: 0.04, seg: 1 }), 0, -0.32, 0)));
      // Twin shackle lugs tambatan tali holding (z = ±0,32) + collar lubang pemandu tali closing (tengah)
      for (const sz of [-0.32, 0.32]) {
        headG.add(nm('craneGrabHead', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.14), M.darkSteel), 0, 0.03, sz)));
      }
      headG.add(nm('craneGrabHead', at(cyl(0.20, 0.24, 0.22, M.darkSteel, 8), 0, -0.66, 0)));
      // Bos pin tambatan 4 tie rod pada sisi kepala atas (x = ±GRAB_HEAD_X, y = GRAB_HEAD_Y, z = ±GRAB_HEAD_Z)
      for (const sx of [-GRAB_HEAD_X, GRAB_HEAD_X]) {
        const tiePin = cyl(0.055, 0.055, 1.32, M.darkSteel, 6);
        tiePin.rotation.x = Math.PI / 2;
        headG.add(nm('craneGrabHead', at(tiePin, sx, GRAB_HEAD_Y, 0)));
      }
      mergeStaticByMaterial(headG, headG.name);
      grabG.add(headG);

      // 2 rahang lengkung berengsel nyata (posisi Y digerakkan dinamis mengikuti balok engsel bawah yBeam!)
      grabJawL = new THREE.Group();
      grabJawL.name = `craneGrabJawL_${idx}`;
      grabJawL.position.set(-GRAB_JAW_PIVOT_X, -1.55, 0);
      grabJawL.add(nm('craneGrabJaw', buildGrabJawMesh(-1, mats.crane)));

      grabJawR = new THREE.Group();
      grabJawR.name = `craneGrabJawR_${idx}`;
      grabJawR.position.set(+GRAB_JAW_PIVOT_X, -1.55, 0);
      grabJawR.add(nm('craneGrabJaw', buildGrabJawMesh(+1, mats.crane)));

      grabG.add(grabJawL, grabJawR);
      slewPivot.add(grabG);
    }

    craneRoot.add(slewPivot);
    root.add(craneRoot);

    const ctrl = {
      slot: i,
      idx,
      cx,
      xCrutch,
      zCrutch,
      crutchTopRelDeck: crutchSeatH,
      slewStowedDeg,
      luffStowedDeg,
      slewPivot,
      luffPivot,
      hookG,
      grabG,
      grabJawL,
      grabJawR,
      state: { slew: slewStowedDeg, luff: luffStowedDeg, hoist: 2.2, grab: 0, payload: 0 },
      effectiveHoist: 2.2,
      dropInfo: { wx: cx, wy: slewY, wz: 0, isPouring: false, payload: 0, openU: 0, rateTph: 0 },
    };
    controllers.push(ctrl);
    cranesMeta.push({
      idx,
      cx,
      xCrutch,
      zCrutch,
      slewStowedDeg,
      luffStowedDeg,
      boomLen,
    });

    if (idx === 1) {
      pivotsSlew.push({ obj: slewPivot, axis: 'y', sign: 1 });
      pivotsLuff.push({ obj: luffPivot, axis: 'z', sign: 1 });
    }
  }

  root.add(wiresIM, topSheavesIM, tipSheavesIM, floodLensIM);
  if (grabLowerBeamIM) root.add(grabLowerBeamIM);
  if (grabCargoIM) root.add(grabCargoIM);
  if (grabPourIM) root.add(grabPourIM);

  // Hitung batas bawah aman (relatif terhadap yDeck) agar capitan/kait tidak menabrak dek, coaming, tutup palka lipat, maupun boom crutch!
  const computeSafeFloorRelDeck = (wx, wz, grabHalfRadius, c) => {
    // 1. Sisi dermaga / luar kapal (|wz| > beam/2 + 1,4): boleh turun sampai area hopper dermaga, tetapi jangan menyentuh air!
    if (Math.abs(wz) > beam / 2 + 1.4) {
      return Math.max(-(depth - 4.0), -6.5);
    }

    // 2. Cek apakah berada di atas area salah satu palka / coaming / panel lipat
    for (const h of holds) {
      const openU = typeof getHoldOpen === 'function' ? THREE.MathUtils.clamp(getHoldOpen(h.index), 0, 1) : 1;
      const dx = Math.abs(wx - h.x);
      const dz = Math.abs(wz);
      const halfL = h.len / 2;
      const halfW = h.wid / 2;

      // Zona mulut palka bagian dalam: aman turun mengeruk SAMPAI DASAR PALKA (holdFloor + 8 cm) bila tutup palka sudah terbuka ≥ 70%!
      const foldStowMargin = openU > 0.15 ? 1.45 : 0;
      const clearInsideL = halfL - foldStowMargin - grabHalfRadius;
      const clearInsideW = halfW - 0.55 - grabHalfRadius;
      if (openU >= 0.70 && dx <= clearInsideL && dz <= clearInsideW) {
        return holdFloorRelDeck + 0.08;
      }

      // Zona perimeter coaming + tutup palka (termasuk panel lipat tegak di kedua ujung palka!)
      if (dx <= halfL + 1.6 + grabHalfRadius && dz <= halfW + 1.2 + grabHalfRadius) {
        const foldPeakH = openU > 0.05 ? (h.len / 4) * Math.sin(openU * (83 * Math.PI) / 180) + 0.65 : 0.65;
        // Jika berada dekat ujung palka tempat panel lipat berdiri, jaga di atas puncak panel lipat; di sisi tengah cukup di atas coaming + panel!
        const nearFoldEnd = dx >= halfL - 2.6 - grabHalfRadius;
        const obstacleTop = nearFoldEnd ? coamingH + foldPeakH : coamingH + (openU < 0.75 ? foldPeakH : 0.65);
        return obstacleTop + 0.75;
      }
    }

    // 3. Cek kedekatan dengan rangka sandaran boom (craneBoomCrutch) miliknya sendiri
    if (Math.hypot(wx - c.xCrutch, wz - c.zCrutch) < 1.85 + grabHalfRadius) {
      return c.crutchTopRelDeck + 0.65;
    }

    // 4. Area dek utama lain di atas badan kapal: jaga minimal +1,25 m di atas dek!
    return 1.25;
  };

  // Referensi panjang kabel pada luff 45° untuk putaran puli relatif yang mulus & deterministik
  const refLuffRad = (45 * Math.PI) / 180;
  const refTipLuffX = hingeX + Math.cos(refLuffRad) * tipLuffLocal.x - Math.sin(refLuffRad) * tipLuffLocal.y;
  const refTipLuffY = hingeY + Math.sin(refLuffRad) * tipLuffLocal.x + Math.cos(refLuffRad) * tipLuffLocal.y;
  const refLuffLen = outerUpperTangent(topLuffPos.x, topLuffPos.y, topLuffPos.rg, refTipLuffX, refTipLuffY, tipLuffLocal.rg).len;
  const refTipHoistX = hingeX + Math.cos(refLuffRad) * tipHoistLocal.x - Math.sin(refLuffRad) * tipHoistLocal.y;
  const refTipHoistY = hingeY + Math.sin(refLuffRad) * tipHoistLocal.x + Math.cos(refLuffRad) * tipHoistLocal.y;
  const refHoistLeadLen = outerUpperTangent(topHoistPos.x, topHoistPos.y, topHoistPos.rg, refTipHoistX, refTipHoistY, tipHoistLocal.rg).len;

  // Update seluruh geometri dinamis untuk 1 crane (slew, luff, hoist, grab + puli berputar + kabel singgung eksak + clearance guard!)
  const updateCrane = (c) => {
    const slewRad = (c.state.slew * Math.PI) / 180;
    const luffRad = (c.state.luff * Math.PI) / 180;
    c.slewPivot.rotation.y = slewRad;
    c.luffPivot.rotation.z = luffRad;
    c.slewPivot.updateMatrix();
    c.luffPivot.updateMatrix();
    _tmpSlewMat.copy(c.slewPivot.matrix);
    _tmpBoomWorldMat.multiplyMatrices(_tmpSlewMat, c.luffPivot.matrix);

    const cosL = Math.cos(luffRad);
    const sinL = Math.sin(luffRad);

    // Posisi pusat puli ujung boom dalam koordinat slewPivot (EXACT transformasi rotasi luff!)
    const tipLuffX = hingeX + tipLuffLocal.x * cosL - tipLuffLocal.y * sinL;
    const tipLuffY = hingeY + tipLuffLocal.x * sinL + tipLuffLocal.y * cosL;
    const tipHoistX = hingeX + tipHoistLocal.x * cosL - tipHoistLocal.y * sinL;
    const tipHoistY = hingeY + tipHoistLocal.x * sinL + tipHoistLocal.y * cosL;

    // Garis singgung eksak alur roda puli untuk kabel luffing & kabel hoist lintas boom!
    const luffTan = outerUpperTangent(topLuffPos.x, topLuffPos.y, topLuffPos.rg, tipLuffX, tipLuffY, tipLuffLocal.rg);
    const hoistLeadTan = outerUpperTangent(topHoistPos.x, topHoistPos.y, topHoistPos.rg, tipHoistX, tipHoistY, tipHoistLocal.rg);

    // Titik turun vertikal eksak dari alur terdepan puli hoist ujung boom (0,000 m selip!)
    const dropX = tipHoistX + tipHoistLocal.rg;
    const dropStartY = tipHoistY;

    // Hitung kinematika slider-crank clamshell terlebih dahulu agar tahu tinggi total grab untuk clearance guard
    const openU = useGrab ? THREE.MathUtils.clamp(c.state.grab, 0, 1) : 0;
    const openRad = openU * ((44 * Math.PI) / 180);
    const cosO = Math.cos(openRad);
    const sinO = Math.sin(openRad);
    const rLugX = GRAB_JAW_PIVOT_X + (GRAB_LUG_LOCAL_X * cosO - GRAB_LUG_LOCAL_Y * sinO);
    const dyLug = GRAB_LUG_LOCAL_X * sinO + GRAB_LUG_LOCAL_Y * cosO;
    const dxTie = rLugX - GRAB_HEAD_X;
    const dyTie = Math.sqrt(Math.max(0.04, GRAB_TIE_LEN_XY * GRAB_TIE_LEN_XY - dxTie * dxTie));
    const yBeam = GRAB_HEAD_Y - dyTie - dyLug; // balok engsel bawah turun mulus saat grab terbuka!
    const grabTotalDepth = useGrab ? -(yBeam - 1.26 * cosO) : 1.85;
    const grabHalfR = useGrab ? Math.max(1.12, rLugX + 0.16) : 0.65;

    // Koordinat dunia titik jatuhan hoist (wx, wz) untuk pagar anti-benturan palka/dek/crutch!
    const wx = c.cx + dropX * Math.cos(slewRad);
    const wz = -dropX * Math.sin(slewRad);
    const safeFloorRelDeck = computeSafeFloorRelDeck(wx, wz, grabHalfR, c);
    const dropStartRelDeck = (slewY - yDeck) + dropStartY;
    const maxSafeDrop = Math.max(1.6, dropStartRelDeck - grabTotalDepth - safeFloorRelDeck);
    const dropLen = THREE.MathUtils.clamp(c.state.hoist, 1.6, Math.min(54.0, maxSafeDrop));
    c.effectiveHoist = dropLen;
    const attachTopY = dropStartY - dropLen;

    // Putar roda puli sebanding panjang tarikan kabel nyata (luffing & hoist!)
    const spinLuff = -(luffTan.len - refLuffLen) / topLuffPos.rg;
    const spinTipLuff = -(luffTan.len - refLuffLen) / tipLuffLocal.rg;
    const hoistTravel = (hoistLeadTan.len - refHoistLeadLen) + dropLen;
    const spinTopHoist = -hoistTravel / topHoistPos.rg;
    const spinTipHoist = -hoistTravel / tipHoistLocal.rg;

    const placeSheave = (im, instIdx, parentMat, lx, ly, lz, r, w, spin) => {
      _tmpEuler.set(0, 0, spin);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpMid.set(lx, ly, lz);
      _tmpScale.set(r, r, w / 0.44);
      _tmpLocalMat.compose(_tmpMid, _tmpQuat, _tmpScale);
      _tmpMat.multiplyMatrices(parentMat, _tmpLocalMat);
      im.setMatrixAt(instIdx, _tmpMat);
    };

    const shBase = c.slot * 4;
    placeSheave(topSheavesIM, shBase + 0, _tmpSlewMat, topLuffPos.x, topLuffPos.y, -topLuffPos.z, topLuffPos.r, topLuffPos.w, spinLuff);
    placeSheave(topSheavesIM, shBase + 1, _tmpSlewMat, topLuffPos.x, topLuffPos.y, +topLuffPos.z, topLuffPos.r, topLuffPos.w, spinLuff);
    placeSheave(topSheavesIM, shBase + 2, _tmpSlewMat, topHoistPos.x, topHoistPos.y, -topHoistPos.z, topHoistPos.r, topHoistPos.w, spinTopHoist);
    placeSheave(topSheavesIM, shBase + 3, _tmpSlewMat, topHoistPos.x, topHoistPos.y, +topHoistPos.z, topHoistPos.r, topHoistPos.w, spinTopHoist);
    topSheavesIM.instanceMatrix.needsUpdate = true;

    placeSheave(tipSheavesIM, shBase + 0, _tmpBoomWorldMat, tipLuffLocal.x, tipLuffLocal.y, -tipLuffLocal.z, tipLuffLocal.r, tipLuffLocal.w, spinTipLuff);
    placeSheave(tipSheavesIM, shBase + 1, _tmpBoomWorldMat, tipLuffLocal.x, tipLuffLocal.y, +tipLuffLocal.z, tipLuffLocal.r, tipLuffLocal.w, spinTipLuff);
    placeSheave(tipSheavesIM, shBase + 2, _tmpBoomWorldMat, tipHoistLocal.x, tipHoistLocal.y, -tipHoistLocal.z, tipHoistLocal.r, tipHoistLocal.w, spinTipHoist);
    placeSheave(tipSheavesIM, shBase + 3, _tmpBoomWorldMat, tipHoistLocal.x, tipHoistLocal.y, +tipHoistLocal.z, tipHoistLocal.r, tipHoistLocal.w, spinTipHoist);
    tipSheavesIM.instanceMatrix.needsUpdate = true;

    // Posisikan lensa lampu sorot boom mengikuti boom
    _tmpEuler.set(0, 0, floodTiltZ);
    _tmpQuat.setFromEuler(_tmpEuler);
    _tmpMid.set(floodX + 0.08 * Math.cos(floodTiltZ), floodHousingY + 0.08 * Math.sin(floodTiltZ), 0);
    _tmpScale.set(1, 1, 1);
    _tmpLocalMat.compose(_tmpMid, _tmpQuat, _tmpScale);
    _tmpMat.multiplyMatrices(_tmpBoomWorldMat, _tmpLocalMat);
    floodLensIM.setMatrixAt(c.slot, _tmpMat);
    floodLensIM.instanceMatrix.needsUpdate = true;

    // Helper menempatkan 1 segmen kabel dari koordinat slewPivot → deckCranes root
    let wIdx = c.slot * segsPerCrane;
    const pushWire = (ax, ay, az, bx, by, bz, rScale = 1) => {
      _tmpA.set(ax, ay, az).applyMatrix4(_tmpSlewMat);
      _tmpB.set(bx, by, bz).applyMatrix4(_tmpSlewMat);
      setInstanceSegment(wiresIM, wIdx++, _tmpA, _tmpB, rScale);
    };

    // 2 kabel luffing (singgung eksak puli atas ↔ puli ujung boom)
    pushWire(luffTan.ax, luffTan.ay, -topLuffPos.z, luffTan.bx, luffTan.by, -tipLuffLocal.z, 1.0);
    pushWire(luffTan.ax, luffTan.ay, +topLuffPos.z, luffTan.bx, luffTan.by, +tipLuffLocal.z, 1.0);
    // 2 kabel hoist lintas boom (singgung eksak puli hoist gantry ↔ puli hoist ujung boom)
    pushWire(hoistLeadTan.ax, hoistLeadTan.ay, -topHoistPos.z, hoistLeadTan.bx, hoistLeadTan.by, -tipHoistLocal.z, 0.95);
    pushWire(hoistLeadTan.ax, hoistLeadTan.ay, +topHoistPos.z, hoistLeadTan.bx, hoistLeadTan.by, +tipHoistLocal.z, 0.95);

    if (!useGrab) {
      // 2 kabel hoist turun lurus ke blok kait
      pushWire(dropX, dropStartY, -0.22, dropX, attachTopY, -0.22, 0.95);
      pushWire(dropX, dropStartY, +0.22, dropX, attachTopY, +0.22, 0.95);
      if (c.hookG) {
        c.hookG.position.set(dropX, attachTopY - 0.55, 0);
      }
    } else {
      // 2 tali penahan (holding wires, luar z = ±0,32) → shackle kepala atas grab
      pushWire(dropX, dropStartY, -0.32, dropX, attachTopY + 0.04, -0.32, 0.95);
      pushWire(dropX, dropStartY, +0.32, dropX, attachTopY + 0.04, +0.32, 0.95);
      // 2 tali penutup (closing wires, dalam z = ±0,14) → menembus fairlead kepala atas turun sampai puli balok engsel bawah (yBeam)!
      pushWire(dropX, dropStartY, -0.14, dropX, attachTopY + yBeam + 0.28, -0.14, 0.88);
      pushWire(dropX, dropStartY, +0.14, dropX, attachTopY + yBeam + 0.28, +0.14, 0.88);

      // Update posisi kepala atas, balok engsel bawah, & 2 rahang berengsel nyata!
      c.grabG.position.set(dropX, attachTopY, 0);
      c.grabJawL.position.set(-GRAB_JAW_PIVOT_X, yBeam, 0);
      c.grabJawR.position.set(+GRAB_JAW_PIVOT_X, yBeam, 0);
      c.grabJawL.rotation.z = -openRad;
      c.grabJawR.rotation.z = +openRad;

      if (grabLowerBeamIM) {
        _tmpQuat.identity();
        _tmpMid.set(dropX, attachTopY + yBeam, 0);
        _tmpScale.set(1, 1, 1);
        _tmpLocalMat.compose(_tmpMid, _tmpQuat, _tmpScale);
        _tmpMat.multiplyMatrices(_tmpSlewMat, _tmpLocalMat);
        grabLowerBeamIM.setMatrixAt(c.slot, _tmpMat);
        grabLowerBeamIM.instanceMatrix.needsUpdate = true;
      }

      // Logika mengangkut & menuang benda butiran curah (biji gandum/jagung) pada capit clamshell!
      // - Muatan hanya tampil bila showCargo aktif & payload > 0,01 (saat grab dibuka lebar, butiran otomatis menyusut & mengalir turun!)
      const rawPayload = cargoVisible ? THREE.MathUtils.clamp(c.state.payload, 0, 1) : 0;
      const effPayload = openU > 0.15 ? rawPayload * THREE.MathUtils.clamp(1 - (openU - 0.15) * 0.85, 0, 1) : rawPayload;
      const isPouring = cargoVisible && rawPayload > 0.04 && openU > 0.14;
      const dropWorldY = slewY + attachTopY + yBeam - 1.24 * cosO;
      c.dropInfo = {
        wx,
        wy: dropWorldY,
        wz,
        isPouring,
        payload: effPayload,
        openU,
        rateTph: isPouring ? +(420 * openU * rawPayload).toFixed(1) : 0, // 📐 laju curah grab 30t ~350–450 TPH
      };

      if (grabCargoIM) {
        if (effPayload > 0.015) {
          _tmpQuat.identity();
          const sY = 0.25 + 0.75 * effPayload;
          const sXZ = 0.65 + 0.35 * Math.sqrt(effPayload);
          _tmpMid.set(dropX, attachTopY + yBeam - (1 - sY) * 0.78, 0);
          _tmpScale.set(sXZ, sY, sXZ);
          _tmpLocalMat.compose(_tmpMid, _tmpQuat, _tmpScale);
          _tmpMat.multiplyMatrices(_tmpSlewMat, _tmpLocalMat);
        } else {
          _tmpMat.makeScale(0, 0, 0);
        }
        grabCargoIM.setMatrixAt(c.slot, _tmpMat);
        grabCargoIM.instanceMatrix.needsUpdate = true;
      }

      if (grabPourIM) {
        if (isPouring) {
          const pourH = Math.min(5.2, Math.max(1.4, (dropWorldY - yDeck) + 3.2));
          const pourR = 0.45 + 0.55 * openU;
          _tmpQuat.identity();
          _tmpMid.set(dropX, attachTopY + yBeam - 1.12 - pourH * 0.5, 0);
          _tmpScale.set(pourR, pourH, pourR);
          _tmpLocalMat.compose(_tmpMid, _tmpQuat, _tmpScale);
          _tmpMat.multiplyMatrices(_tmpSlewMat, _tmpLocalMat);
        } else {
          _tmpMat.makeScale(0, 0, 0);
        }
        grabPourIM.setMatrixAt(c.slot, _tmpMat);
        grabPourIM.instanceMatrix.needsUpdate = true;
      }

      // 4 batang tarik baja (tie rods) panjang 100% KONSTAN menghubungkan pin kepala atas ↔ kupingan luar kedua rahang!
      const rLugY = yBeam + dyLug;
      const lLugX = -rLugX;
      for (const sz of [-1, 1]) {
        pushWire(
          dropX - GRAB_HEAD_X,
          attachTopY + GRAB_HEAD_Y,
          sz * GRAB_HEAD_Z,
          dropX + lLugX,
          attachTopY + rLugY,
          sz * GRAB_LUG_Z,
          1.3
        );
        pushWire(
          dropX + GRAB_HEAD_X,
          attachTopY + GRAB_HEAD_Y,
          sz * GRAB_HEAD_Z,
          dropX + rLugX,
          attachTopY + rLugY,
          sz * GRAB_LUG_Z,
          1.3
        );
      }
    }
    wiresIM.instanceMatrix.needsUpdate = true;
  };

  // Inisialisasi posisi awal semua crane
  for (const c of controllers) updateCrane(c);

  const applyCranePose = (idx1, patch) => {
    const c = controllers[idx1 - 1];
    if (!c) return;
    if (patch.slew !== undefined) c.state.slew = patch.slew;
    if (patch.luff !== undefined) c.state.luff = patch.luff;
    if (patch.hoist !== undefined) c.state.hoist = patch.hoist;
    if (patch.grab !== undefined) c.state.grab = patch.grab;
    if (patch.payload !== undefined) c.state.payload = patch.payload;
    // Logika otomatis mode manual: jika grab ditutup saat berada di dalam palka yang masih berisi biji, otomatis menyendok curah!
    if (useGrab && patch.grab !== undefined && patch.payload === undefined && c.state.grab < 0.15 && cargoVisible) {
      const hTarget = holds[idx1 - 1];
      const holdLvl = hTarget && typeof getHoldCargo === 'function' ? getHoldCargo(hTarget.index) : 0.85;
      if (holdLvl > 0.02 && c.dropInfo.wy < yDeck + coamingH + 0.5 && Math.abs(c.dropInfo.wz) < beam / 2) {
        c.state.payload = 1.0;
      }
    }
    updateCrane(c);
  };

  const applySlew = (deg) => {
    for (const c of controllers) { c.state.slew = deg; updateCrane(c); }
  };
  const applyLuff = (deg) => {
    for (const c of controllers) { c.state.luff = deg; updateCrane(c); }
  };
  const applyHoist = (m) => {
    for (const c of controllers) { c.state.hoist = m; updateCrane(c); }
  };
  const applyGrab = (u) => {
    for (const c of controllers) { c.state.grab = u; updateCrane(c); }
  };
  const applyPayload = (u) => {
    for (const c of controllers) { c.state.payload = u; updateCrane(c); }
  };
  const setCargoVisible = (show) => {
    cargoVisible = Boolean(show);
    for (const c of controllers) updateCrane(c);
  };
  const getGrabDropState = (idx1) => {
    const c = controllers[idx1 - 1];
    return c ? { ...c.dropInfo } : null;
  };
  const refreshAll = () => {
    for (const c of controllers) updateCrane(c);
  };

  return {
    group: root,
    count: controllers.length,
    cranesMeta,
    applySlew,
    applyLuff,
    applyHoist,
    applyGrab,
    applyPayload,
    applyCranePose,
    setCargoVisible,
    getGrabDropState,
    refreshAll,
    pivotsSlew,
    pivotsLuff,
  };
}
