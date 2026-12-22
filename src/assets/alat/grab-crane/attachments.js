// Submodul 4 alat ujung cepat-ganti (attachments) + Master Headblock & Rotator
// untuk G Grab Crane Pelabuhan (REF-013 📐/👤 + R-BULK-01 muatan biji curah & aliran tuang).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  extrude,
  tube,
  pipeBetween,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  decal,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createChevronTexture } from './undercarriage.js';
import { createGrainStream } from '../../../komponen/aliran-biji.js';

const PI = Math.PI;
const _up = new THREE.Vector3(0, 1, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _dir = new THREE.Vector3();

// Kotak terpancung mulus (hexahedron 8 sudut, winding 100% keluar) untuk gundukan biji curah di dalam capit.
function buildTaperedHex(x0Min, x0Max, z0, y0, x1Min, x1Max, z1, y1, mat) {
  const b0 = [x0Min, y0, -z0], b1 = [x0Max, y0, -z0], b2 = [x0Max, y0, +z0], b3 = [x0Min, y0, +z0];
  const t0 = [x1Min, y1, -z1], t1 = [x1Max, y1, -z1], t2 = [x1Max, y1, +z1], t3 = [x1Min, y1, +z1];
  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad(b0, b1, b2, b3);
  quad(t0, t3, t2, t1);
  quad(b1, t1, t2, b2);
  quad(b0, b3, t3, t0);
  quad(b3, b2, t2, t3);
  quad(b0, t0, t1, b1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// Pelat kopel cepat ISO standar di y = -0.18 .. 0.00 (R-MATE-01).
function addQuickAdapterPlate(parent) {
  parent.add(nm('attAdapterPlate', at(rbox(1.80, 0.18, 1.80, M.darkSteel, BEVEL_PRESET.steel), 0, -0.09, 0)));
  for (const sx of [-0.65, +0.65]) {
    for (const sz of [-0.65, +0.65]) {
      parent.add(nm('attAdapterPin', at(cyl(0.12, 0.16, 0.14, M.steel, 10), sx, 0.04, sz)));
    }
  }
}

// 1. Capit Curah 4-Tali Clamshell Grab (38 m³) dengan kinematika slider-crank panjang tie-rod KONSTAN + muatan biji curah (R-BULK-01).
function buildClamshellAttachment(mats, { showCargo = true, grain = 'Gandum' } = {}) {
  const group = new THREE.Group();
  group.name = 'attClamshellGrab';

  // Kepala atas penahan (holding headframe) + kolom pemandu vertikal
  const headG = new THREE.Group();
  addQuickAdapterPlate(headG);
  headG.add(nm('grabUpperHead', at(rbox(1.48, 0.56, 1.52, M.darkSteel, BEVEL_PRESET.steel), 0, -0.46, 0)));
  // 4 kupingan atas tempat engsel 4 batang tarik (tie rods) di (±0.74, -0.52, ±0.64)
  for (const sx of [-0.74, +0.74]) {
    for (const sz of [-0.64, +0.64]) {
      const ear = rbox(0.18, 0.24, 0.24, M.darkSteel, BEVEL_PRESET.plate);
      headG.add(nm('grabUpperLug', at(ear, sx, -0.52, sz)));
    }
  }
  // Selongsong pemandu vertikal atas (teleskopik: tiang geser naik dari balok bawah bersarang di dalamnya!)
  headG.add(nm('grabGuideSleeve', at(rbox(0.44, 1.46, 0.44, M.darkSteel, BEVEL_PRESET.steel), 0, -1.23, 0)));
  mergeStaticByMaterial(headG, 'grabUpperHead');
  group.add(headG);

  // Konstanta kinematika slider-crank (bidang YZ, rahang terbuka sepanjang ±Z, lebar along X):
  // - Kupingan kepala atas di (x = ±0.74, y = -0.52, z = ±0.64)
  // - Engsel rahang pada balok bawah di (z = ±0.18, y = lowerBeamY)
  // - Kupingan bahu luar rahang dalam koordinat lokal rahang: (x = ±1.18, y = +0.10, z = ±1.32)
  // - Jarak proyeksi YZ tie-rod KONSTAN: L_YZ = 1.62 m → jarak 3D = hypot(1.62, 1.18 - 0.74) = 1.6787 m KONSTAN 100%!
  const HEAD_X = 0.74;
  const HEAD_Y = -0.52;
  const HEAD_Z = 0.64;
  const JAW_PIVOT_Z = 0.18;
  const JAW_LUG_X = 1.18;
  const JAW_LUG_Y = 0.12;
  const JAW_LUG_Z = 1.32;
  const TIE_LEN_YZ = 1.68;

  // Balok engsel bawah geser (lower sheave beam) + tiang pemandu teleskopik ke atas (selalu bersarang >= 0.53 m di grabGuideSleeve!)
  const lowerBeam = pivot('grabLowerBeam', 0, -1.65, 0);
  const lbStatic = new THREE.Group();
  lbStatic.add(nm('grabLowerHousing', at(rbox(2.36, 0.42, 0.76, M.darkSteel, BEVEL_PRESET.steel), 0, 0, 0)));
  lbStatic.add(nm('grabGuidePost', at(rbox(0.30, 1.62, 0.30, M.steel, BEVEL_PRESET.steel), 0, 0.91, 0)));
  for (const sz of [-JAW_PIVOT_Z, +JAW_PIVOT_Z]) {
    const pin = cyl(0.08, 0.08, 2.74, M.steel, 10);
    pin.rotation.z = PI / 2;
    lbStatic.add(nm('grabJawPin', at(pin, 0, 0, sz)));
  }
  const innerSheave = cyl(0.24, 0.24, 0.44, M.steel, 12);
  innerSheave.rotation.z = PI / 2;
  lbStatic.add(nm('grabClosingSheave', at(innerSheave, 0, 0.30, 0)));
  mergeStaticByMaterial(lbStatic, 'grabLowerBeam');
  lowerBeam.add(lbStatic);
  group.add(lowerBeam);

  // Profil daun rahang lengkung (bidang YZ, diekstrusi sepanjang X lebar 2,68 m, dust-tight untuk biji curah!)
  const jawW = 2.68;
  const buildJaw = (side) => {
    const jPivot = pivot(side > 0 ? 'grabJawPosZ' : 'grabJawNegZ', 0, -1.65, side * JAW_PIVOT_Z);
    const s = new THREE.Shape();
    // Di 2D shape: x2d = +z lokal rahang, y2d = +y lokal rahang; setelah rotateY(-PI/2) atau (+PI/2) → sumbu ekstrusi = X!
    // Perhatikan rotateY(+PI/2): (x2d, y2d, z2d) -> (+z2d, y2d, -x2d).
    // Agar x2d memetakan ke +Z, gunakan rotateY(-PI/2): (x2d, y2d, z2d) -> (-z2d, y2d, +x2d)!
    const pts = [
      [side * -JAW_PIVOT_Z, -1.62], // ujung bibir potong bawah: rapat tepat di z = 0 saat grabOpen = 0!
      [side * +0.96, -1.56],        // dasar lengkung
      [side * +1.48, -0.96],        // lengkung luar bawah
      [side * +1.42, +0.14],        // bahu luar tempat tie rod
      [side * +0.96, +0.24],        // pelindung tumpahan atas (grain spill-guard)
      [side * +0.90, +0.08],        // balik dalam pelindung
      [side * +1.18, +0.02],        // dinding dalam atas
      [side * +1.16, -0.84],        // dinding dalam lengkung
      [side * +0.76, -1.32],        // dasar dalam
      [side * (-JAW_PIVOT_Z + 0.06), -1.38], // balik bibir dalam
    ];
    if (side > 0) {
      s.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    } else {
      s.moveTo(pts[0][0], pts[0][1]);
      for (let i = pts.length - 1; i >= 1; i--) s.lineTo(pts[i][0], pts[i][1]);
    }
    s.closePath();

    const jawG = new THREE.Group();
    const shell = extrude(s, jawW, mats.body, { bevel: 0.03, curveSegments: 6, bevelSegments: 1 });
    shell.geometry.translate(0, 0, -jawW * 0.5);
    shell.geometry.rotateY(-PI / 2); // sekarang profil di YZ, lebar sepanjang X ∈ [-jawW/2, +jawW/2]
    jawG.add(nm('grabJawShell', shell));

    // Bibir potong baja keras di ujung bawah rahang
    jawG.add(
      nm('grabCuttingLip', at(rbox(jawW + 0.04, 0.14, 0.22, M.darkSteel, BEVEL_PRESET.plate), 0, -1.55, side * (-JAW_PIVOT_Z + 0.09)))
    );
    // 2 pelat pengaku punggung & kupingan tie-rod di luar rahang
    for (const rx of [-JAW_LUG_X, +JAW_LUG_X]) {
      jawG.add(
        nm('grabJawLug', at(rbox(0.14, 0.34, 0.34, M.darkSteel, BEVEL_PRESET.plate), rx, JAW_LUG_Y, side * JAW_LUG_Z))
      );
    }

    mergeStaticByMaterial(jawG, jPivot.name);
    jPivot.add(jawG);
    group.add(jPivot);
    return jPivot;
  };

  const jawPosZ = buildJaw(+1);
  const jawNegZ = buildJaw(-1);

  // 4 batang tarik (tie rods) berpanjang konstan
  const tieGeo = new THREE.CylinderGeometry(0.062, 0.062, 1.0, 8);
  const tieRods = [];
  for (const sx of [-1, +1]) {
    for (const sz of [-1, +1]) {
      const rod = nm('grabTieRod', new THREE.Mesh(tieGeo, M.steel));
      rod.castShadow = true;
      rod.receiveShadow = true;
      group.add(rod);
      tieRods.push({ mesh: rod, sx, sz });
    }
  }

  // Muatan biji curah di dalam capit (R-BULK-01) + aliran tuang biji saat dibuka
  const moundG = new THREE.Group();
  const baseM = buildTaperedHex(-1.18, 1.18, 1.12, -1.32, -1.24, 1.24, 1.18, -0.58, mats.grain);
  const crownM = buildTaperedHex(-1.24, 1.24, 1.18, -0.58, -0.62, 0.62, 0.62, -0.02, mats.grain);
  moundG.add(baseM, crownM);
  mergeStaticByMaterial(moundG, 'grabCargo');
  const cargoMesh = nm('grabCargo', moundG.children[0]);
  cargoMesh.castShadow = true;
  cargoMesh.receiveShadow = true;
  lowerBeam.add(cargoMesh);

  // Aliran tuang (§202): keluar dari celah antar-bibir rahang, jadi lebarnya ikut bukaan capit.
  // Lebar X = ruang dalam rahang (2 × 1,18 m), lebar Z = celah bibir yang sedang terbuka.
  const stream = createGrainStream({ name: 'grabPour', grain, shape: { x: 2.36, z: 0.1 }, v0: 1, dust: 0.7, seed: 5 }); // ❓ 1 m/s: biji mulai jatuh dari diam
  lowerBeam.add(stream.group);
  const DRIP_TIME = 5; // ❓ asumsi: sisa biji menetes ±5 detik setelah capit menutup
  let drip = 0; // sisa waktu menetes
  let digY = null; // tinggi dunia bibir capit saat menutup = permukaan biji yang dikeruk; null lagi saat mulai menuang
  let widest = 0; // bukaan terlebar sejak menutup terakhir: hanya kerukan sungguhan yang menetes
  let closing = true; // rahang diam atau menutup (mengeruk) → bukan menuang; menuang hanya setelah rahang bergerak membuka

  let openFrac = 0.25;
  let payloadFrac = 0.85;
  let cargoEnabled = Boolean(showCargo);
  let lastTieLen = 0;

  const isPouring = () => cargoEnabled && !closing && openFrac > 0.14 && payloadFrac > 0.04;

  const updateKinematics = () => {
    const t = THREE.MathUtils.clamp(openFrac, 0, 1);
    const maxAng = THREE.MathUtils.degToRad(44);
    const ang = t * maxAng;

    // Jaw +Z membuka dengan memutar sekitar sumbu X sebesar -ang:
    // (0, ly, +lz) → y' = ly*cos(-ang) - lz*sin(-ang) = ly*cos(ang) + lz*sin(ang)
    //              → z' = ly*sin(-ang) + lz*cos(-ang) = -ly*sin(ang) + lz*cos(ang)
    // Cek: untuk ly = +0.12, lz = +1.32, saat ang = 44°:
    // z_world = JAW_PIVOT_Z + (-0.12*sin44° + 1.32*cos44°) = 0.18 + 0.866 = 1.046
    // y_local_rel_pivot = +0.12*cos44° + 1.32*sin44° = +1.003
    // Tunggu! Untuk membuka ke LUAR (+Z), bibir bawah (0, -1.62, -0.18) harus mengayun ke +Z!
    // Cek rotasi X sebesar +ang pada (0, -1.62, -0.18):
    // y' = -1.62*cos(ang) - (-0.18)*sin(ang)
    // z' = -1.62*sin(ang) + (-0.18)*cos(ang) → NEGATIF (-Z), SALAH arah!
    // Cek rotasi X sebesar -ang pada (0, -1.62, -0.18):
    // z' = -1.62*sin(-ang) + (-0.18)*cos(-ang) = +1.62*sin(ang) - 0.18*cos(ang) → POSITIF (+Z, MEMBUKA KELUAR)! ✅
    // Dan pada kupingan bahu atas (0, +0.12, +1.32) dengan rotasi X = -ang:
    // y_rel = +0.12*cos(ang) + 1.32*sin(ang)
    // z_rel = -0.12*sin(ang) + 1.32*cos(ang)
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const lugZPos = JAW_PIVOT_Z + (-JAW_LUG_Y * sinA + JAW_LUG_Z * cosA);
    const lugYRel = JAW_LUG_Y * cosA + JAW_LUG_Z * sinA;

    // Pecahkan exact slider-crank: (lugZPos - HEAD_Z)^2 + (lowerBeamY + lugYRel - HEAD_Y)^2 = TIE_LEN_YZ^2
    const dzTie = lugZPos - HEAD_Z;
    const dyTie = Math.sqrt(Math.max(0.04, TIE_LEN_YZ * TIE_LEN_YZ - dzTie * dzTie));
    const lowerBeamY = HEAD_Y - dyTie - lugYRel;

    lowerBeam.position.y = lowerBeamY;
    jawPosZ.position.y = lowerBeamY;
    jawNegZ.position.y = lowerBeamY;
    jawPosZ.rotation.x = -ang;
    jawNegZ.rotation.x = +ang;

    // Posisikan 4 batang tarik tepat dari kupingan atas ke kupingan rahang (panjang 100% konstan!)
    for (const tr of tieRods) {
      _pA.set(tr.sx * HEAD_X, HEAD_Y, tr.sz * HEAD_Z);
      _pB.set(tr.sx * JAW_LUG_X, lowerBeamY + lugYRel, tr.sz * lugZPos);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      lastTieLen = len;
      tr.mesh.position.copy(_pA).addScaledVector(_dir, 0.5);
      tr.mesh.quaternion.setFromUnitVectors(_up, _dir.normalize());
      tr.mesh.scale.set(1, len, 1);
    }

    // Muatan biji di dalam capit & aliran tuang
    const p = THREE.MathUtils.clamp(payloadFrac, 0, 1);
    const showMound = cargoEnabled && p > 0.03;
    cargoMesh.visible = showMound;
    if (showMound) {
      const sy = THREE.MathUtils.lerp(0.28, 1.0, p) * THREE.MathUtils.lerp(1.0, 0.52, t);
      const sz = THREE.MathUtils.lerp(0.86, 1.0, p) * THREE.MathUtils.lerp(1.0, 0.85, t);
      cargoMesh.scale.set(1.0, sy, sz);
      cargoMesh.position.set(0, -0.04 - (1 - sy) * 0.45, 0);
    }

    const lipHalf = JAW_PIVOT_Z + 1.62 * sinA - JAW_PIVOT_Z * cosA - 0.05; // setengah celah antar-bibir, dikurangi tebal bibir potong
    stream.group.position.y = -1.62 * cosA - JAW_PIVOT_Z * sinA;
    if (isPouring()) digY = null;
    if (isPouring()) stream.set({ flow: Math.min(1, 0.35 + p), shape: { x: 2.36, z: Math.max(0.08, lipHalf * 2) } });
    else stream.set({ flow: drip > 0 ? 0.22 * (drip / DRIP_TIME) : 0, ...(drip > 0 && { shape: { x: 2.36, z: 0.08 } }) });
  };
  updateKinematics();

  return {
    group,
    kind: 'clamshell',
    ropeMode: 4,
    height: 3.65,
    jawPivots: [
      { obj: jawPosZ, axis: 'x', sign: -1 },
      { obj: jawNegZ, axis: 'x', sign: +1 },
    ],
    setOpen: (v) => {
      const next = THREE.MathUtils.clamp(v, 0, 1);
      if (Math.abs(next - openFrac) > 1e-5) closing = next < openFrac;
      const shut = widest > 0.6 && next < 0.03;
      widest = shut ? 0 : Math.max(widest, next);
      openFrac = next;
      updateKinematics();
      if (shut && cargoEnabled && payloadFrac > 0.3) {
        drip = DRIP_TIME;
        digY = stream.group.getWorldPosition(_pA).y;
      }
    },
    setPayload: (v) => {
      payloadFrac = THREE.MathUtils.clamp(v, 0, 1);
      updateKinematics();
    },
    setCargoVisible: (vis) => {
      cargoEnabled = Boolean(vis);
      updateKinematics();
    },
    /** floorOf(digY): tinggi dunia tempat biji jatuh; digY = permukaan yang baru dikeruk, null saat menuang. */
    setGrainFloor: (floorOf) => stream.set({ floor: () => floorOf(digY) }),
    grainStream: {
      group: stream.group,
      column: stream.column,
      get state() { return stream.state; },
      step: (dt, dtView) => {
        if (drip > 0) { drip = Math.max(0, drip - dt); updateKinematics(); }
        return stream.step(dt, dtView);
      },
    },
    getState: () => ({
      open: openFrac,
      payload: payloadFrac,
      pouring: isPouring(),
      tieLen: lastTieLen,
      lowerBeamY: lowerBeam.position.y,
      guidePostTopY: lowerBeam.position.y + 1.72,
      guideSleeveRange: [-1.96, -0.50],
    }),
  };
}

// 2. Blok Kait Ganda Ramshorn 144 t (R-FORM-01)
function buildHookAttachment(mats) {
  const group = new THREE.Group();
  group.name = 'attHookBlock';

  const topG = new THREE.Group();
  addQuickAdapterPlate(topG);
  topG.add(nm('hookHousing', at(rbox(1.56, 1.34, 1.36, M.darkSteel, BEVEL_PRESET.structural), 0, -0.85, 0)));
  topG.add(nm('hookCollar', at(cyl(0.38, 0.38, 0.42, M.steel, 16), 0, -1.72, 0)));
  mergeStaticByMaterial(topG, 'attHookHousing');
  group.add(topG);

  const chevTex = createChevronTexture();
  for (const sz of [-0.695, +0.695]) {
    const ch = decal(1.36, 0.52, chevTex, { transparent: false });
    ch.position.set(0, -0.85, sz);
    ch.rotation.y = sz > 0 ? 0 : PI;
    group.add(nm('hookChevron', ch));
  }

  const swivelG = pivot('hookSwivel', 0, -1.92, 0);
  const hookStatic = new THREE.Group();
  hookStatic.add(nm('hookShank', at(cyl(0.22, 0.28, 0.72, M.steel, 14), 0, -0.34, 0)));
  for (const sz of [-1, +1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.58, 0),
      new THREE.Vector3(0, -1.06, sz * 0.24),
      new THREE.Vector3(0, -1.36, sz * 0.70),
      new THREE.Vector3(0, -1.16, sz * 1.12),
      new THREE.Vector3(0, -0.72, sz * 1.02),
    ]);
    hookStatic.add(nm('ramshornHook', tube(curve, 0.145, M.steel, 16, 10)));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), M.steel);
    hookStatic.add(nm('ramshornHookTip', at(tip, 0, -0.72, sz * 1.02)));
    hookStatic.add(
      pipeBetween(
        new THREE.Vector3(0, -0.45, sz * 0.22),
        new THREE.Vector3(0, -0.72, sz * 0.98),
        0.032,
        mats.signalRed,
        'hookSafetyLatch',
        6
      )
    );
  }
  mergeStaticByMaterial(hookStatic, 'ramshornHook');
  swivelG.add(hookStatic);
  group.add(swivelG);

  return {
    group,
    kind: 'hook',
    ropeMode: 2,
    height: 3.45,
    jawPivots: [],
    setOpen: () => {},
    setPayload: () => {},
    setCargoVisible: () => {},
    getState: () => ({ open: 0, payload: 0, pouring: false }),
  };
}

// 3. Spreader Petikemas Teleskopik 20/40/45 ft (adaptasi Portacaba)
function buildSpreaderAttachment(mats, initialSize = 40) {
  const group = new THREE.Group();
  group.name = 'attSpreader';

  const teleZ = { 20: 0.0, 40: 3.066, 45: 3.828 };
  const mainG = new THREE.Group();
  addQuickAdapterPlate(mainG);
  mainG.add(nm('spreaderMainBeam', at(rbox(2.44, 0.96, 5.40, mats.body, BEVEL_PRESET.structural), 0, -0.66, 0)));
  mergeStaticByMaterial(mainG, 'spreaderMainBeam');
  group.add(mainG);

  const buildEnd = (sign) => {
    const endG = pivot(sign > 0 ? 'spreaderEndPosZ' : 'spreaderEndNegZ', 0, 0, 0);
    const st = new THREE.Group();
    const xOff = sign * 0.52;
    const armLen = 4.10;
    const armMidZ = sign > 0 ? 0.65 : -0.65;
    st.add(nm('spreaderTeleArm', at(rbox(0.68, 0.70, armLen, mats.body, BEVEL_PRESET.steel), xOff, -0.67, armMidZ)));
    st.add(nm('spreaderEndBeam', at(rbox(2.56, 1.00, 0.36, M.safetyYel, BEVEL_PRESET.steel), 0, -0.65, sign * 2.88)));
    for (const sx of [-1.13, +1.13]) {
      st.add(nm('spreaderTwistlock', at(cyl(0.085, 0.085, 0.24, M.darkSteel, 10), sx, -1.24, sign * 2.92)));
      st.add(nm('spreaderFlipper', at(rbox(0.16, 0.48, 0.14, M.darkSteel, BEVEL_PRESET.plate), sx * 1.12, -1.20, sign * 3.12)));
    }
    mergeStaticByMaterial(st, endG.name);
    endG.add(st);
    group.add(endG);
    return endG;
  };

  const endPos = buildEnd(+1);
  const endNeg = buildEnd(-1);

  const setSize = (ft) => {
    const dz = teleZ[Number(ft)] ?? teleZ[40];
    endPos.position.z = +dz;
    endNeg.position.z = -dz;
  };
  setSize(initialSize);

  return {
    group,
    kind: 'spreader',
    ropeMode: 2,
    height: 1.48,
    jawPivots: [],
    setSize,
    setOpen: () => {},
    setPayload: () => {},
    setCargoVisible: () => {},
    getState: () => ({ open: 0, payload: 0, pouring: false }),
  };
}

// 4. Capit Cakar 6 Orange Peel / Polyp Grab (adaptasi Portacaba)
function buildOrangePeelAttachment(mats) {
  const group = new THREE.Group();
  group.name = 'attOrangePeel';

  const bodyG = new THREE.Group();
  addQuickAdapterPlate(bodyG);
  bodyG.add(nm('polypHead', at(cyl(0.78, 0.94, 1.35, M.darkSteel, 16), 0, -0.85, 0)));
  bodyG.add(nm('polypCollar', at(cyl(0.88, 0.88, 0.32, mats.body, 16), 0, -1.38, 0)));
  mergeStaticByMaterial(bodyG, 'polypHead');
  group.add(bodyG);

  const makeClaw = () => {
    const s = new THREE.Shape();
    s.moveTo(-0.10, 0.08);
    s.quadraticCurveTo(0.68, -0.35, 0.62, -1.05);
    s.quadraticCurveTo(0.35, -1.65, -0.15, -1.85);
    s.quadraticCurveTo(0.15, -1.35, 0.22, -0.85);
    s.quadraticCurveTo(0.25, -0.35, -0.10, 0.08);
    const m = extrude(s, 0.28, mats.body, { bevel: 0.025, curveSegments: 6, bevelSegments: 1 });
    m.geometry.translate(0, 0, -0.14);
    return m;
  };

  const tines = [];
  const jawPivots = [];
  for (let i = 0; i < 6; i++) {
    const yaw = (i * PI) / 3;
    const holder = pivot(`polypTineHolder_${i + 1}`, Math.cos(yaw) * 0.74, -1.42, Math.sin(yaw) * 0.74);
    holder.rotation.y = -yaw;
    group.add(holder);

    const blade = pivot(`polypTine_${i + 1}`, 0, 0, 0);
    const bG = new THREE.Group();
    bG.add(nm('polypClawBlade', makeClaw()));
    bG.add(nm('polypClawTip', at(rbox(0.22, 0.34, 0.22, M.darkSteel, BEVEL_PRESET.plate), -0.04, -1.68, 0)));
    mergeStaticByMaterial(bG, blade.name);
    blade.add(bG);
    holder.add(blade);
    tines.push(blade);
    jawPivots.push({ obj: blade, axis: 'z', sign: +1 });
  }

  let openFrac = 0.25;
  const setOpen = (v) => {
    openFrac = THREE.MathUtils.clamp(v, 0, 1);
    const ang = openFrac * THREE.MathUtils.degToRad(46);
    for (const b of tines) b.rotation.z = ang;
  };
  setOpen(0.25);

  return {
    group,
    kind: 'orangePeel',
    ropeMode: 4,
    height: 3.35,
    jawPivots,
    setOpen,
    setPayload: () => {},
    setCargoVisible: () => {},
    getState: () => ({ open: openFrac, payload: 0, pouring: false }),
  };
}

// Rakitan Headblock + Master Rotator + Quick-Coupling + 1 Alat Ujung aktif.
export function buildHoistHeadAndAttachment(mats, { attachmentKind = 'clamshell', spreaderSize = 40, showCargo = true, grain = 'Gandum' } = {}) {
  const headblockGroup = pivot('headblockGroup', 0, -18, 0);

  const is4Rope = attachmentKind === 'clamshell' || attachmentKind === 'orangePeel';
  const ropeZs = is4Rope ? [-0.90, -0.32, +0.32, +0.90] : [-0.72, +0.72];

  // Blok puli atas headblock (posisi puli diselaraskan 100% dengan ropeZs — R-SCALE-01!)
  const hbStatic = new THREE.Group();
  hbStatic.add(nm('headblockBody', at(rbox(1.60, 1.08, 2.08, M.darkSteel, BEVEL_PRESET.steel), 0, -0.54, 0)));
  for (const sz of ropeZs) {
    const sh = cyl(0.42, 0.42, 0.16, M.steel, 14);
    sh.rotation.x = PI / 2;
    hbStatic.add(nm('headblockSheave', at(sh, 0, 0, sz)));
  }
  mergeStaticByMaterial(hbStatic, 'headblockBody');
  headblockGroup.add(hbStatic);

  // LED status terkunci di muka headblock
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x2ee66b,
    emissive: 0x2ee66b,
    emissiveIntensity: 1.3,
    roughness: 0.3,
  });
  headblockGroup.add(nm('couplingStatusLed', at(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), ledMat), 0.83, -0.54, 0)));

  // Master Rotator + Pelat Kopel Cepat (R-PART-01)
  const rotatorGroup = pivot('headblockRotator', 0, -1.08, 0);
  headblockGroup.add(rotatorGroup);

  const rotStatic = new THREE.Group();
  rotStatic.add(nm('rotatorDrum', at(cyl(0.75, 0.75, 0.64, M.darkSteel, 18), 0, -0.32, 0)));
  rotStatic.add(nm('rotatorCouplingPlate', at(rbox(1.90, 0.14, 1.90, M.steel, BEVEL_PRESET.steel), 0, -0.69, 0)));
  for (const sx of [-0.65, +0.65]) {
    for (const sz of [-0.65, +0.65]) {
      rotStatic.add(nm('couplingPin', at(cyl(0.04, 0.04, 0.22, mats.chrome, 8), sx * 1.15, -0.78, sz * 1.15)));
      rotStatic.add(nm('couplingTwistlock', at(rbox(0.14, 0.22, 0.09, M.safetyYel, BEVEL_PRESET.plate), sx, -0.82, sz)));
    }
  }
  mergeStaticByMaterial(rotStatic, 'headblockRotator');
  rotatorGroup.add(rotStatic);

  const slot = pivot('activeAttachmentSlot', 0, -0.76, 0);
  rotatorGroup.add(slot);

  let activeAtt;
  if (attachmentKind === 'hook') activeAtt = buildHookAttachment(mats);
  else if (attachmentKind === 'spreader') activeAtt = buildSpreaderAttachment(mats, spreaderSize);
  else if (attachmentKind === 'orangePeel') activeAtt = buildOrangePeelAttachment(mats);
  else activeAtt = buildClamshellAttachment(mats, { showCargo, grain });

  slot.add(activeAtt.group);

  // Titik bawah pusat alat ujung untuk socket grabMouth
  const mouthAnchor = pivot('grabMouthAnchor', 0, -activeAtt.height, 0);
  slot.add(mouthAnchor);

  return {
    headblockGroup,
    rotatorGroup,
    mouthAnchor,
    attachment: activeAtt,
    ropeZs,
    totalDropFromHeadblock: 1.08 + 0.76 + activeAtt.height,
  };
}
