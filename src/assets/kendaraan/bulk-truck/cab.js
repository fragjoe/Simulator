// Submodul bersama untuk T Truk Curah Biji-Bijian (REF-014 📐/👤 + Revisi QC Visual Putaran 2):
// - Kabin cab-over aerodinamis membulat (tanpa sudut kaku): bingkai kaca 1-bagian ber-ceruk interior gelap,
//   wiper 3-bagian (poros + lengan + bilah karet), sun visor lengkung ber-4 braket + lampu marker terintegrasi,
//   garis pintu rata (bukan batang timbul), 2 tangga naik tepat di bawah pintu + pegangan pilar B, spion ganda,
//   bumper ber-pijakan cuci kaca & gril radiator trapesium berbilah
// - Sasis I-beam + per daun + poros penggerak (driveshaft) + tangki BBM/aki/udara/knalpot ber-braket 0 celah
// - Spakbor tandem lengkung (bukan papan datar kaku) + palang khusus lampu belakang (0 lampu menggantung!)
// - Komponen InstancedMesh roda ban lathe & terpal gulung ber-kurva eksak (+8 mm di atas busur, 0 tembus!)
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  lathe,
  extrude,
  ibeam,
  tube,
  pipeBetween,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  decal,
  canvasTexture,
  arcSeg,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

const PI = Math.PI;

export const WHEEL_R = 0.54;    // 📐 ban truk jalan raya 11.00R20 (diameter 1,08 m)
// Poros angguk fifth wheel 6 cm di bawah titik kingpin (❓ asumsi: tinggi pin trunnion di braket fifth wheel).
export const FIFTH_PITCH_DY = -0.06;
export const TIRE_W = 0.28;     // 📐 lebar 1 ban
export const DUAL_GAP = 0.07;   // 📐 celah antar-ban ganda

// Helper 2D: buat poligon konveks bersudut membulat (mendukung trapesium miring sejajar pilar A kabin!).
function roundedPolyPath(pts, r, asHole = false) {
  const n = pts.length;
  const p = asHole ? new THREE.Path() : new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0], v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const rr = Math.min(r, l1 * 0.4, l2 * 0.4);
    const p1x = curr[0] + (v1x / l1) * rr, p1y = curr[1] + (v1y / l1) * rr;
    const p2x = curr[0] + (v2x / l2) * rr, p2y = curr[1] + (v2y / l2) * rr;
    if (i === 0) p.moveTo(p1x, p1y);
    else p.lineTo(p1x, p1y);
    p.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  p.closePath();
  return p;
}

// Geser poligon 2D (CCW) ke dalam sejauh dist untuk lubang bingkai & kaca poligon miring!
function insetConvexCCW(pts, dist) {
  const n = pts.length;
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    // Normal ke dalam untuk poligon CCW: (-dy/len, dx/len)
    const nx = -dy / len, ny = dx / len;
    lines.push({ x: a[0] + nx * dist, y: a[1] + ny * dist, dx, dy });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const l1 = lines[(i - 1 + n) % n];
    const l2 = lines[i];
    const det = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(det) < 1e-6) {
      out.push([l2.x, l2.y]);
    } else {
      const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / det;
      out.push([l1.x + t * l1.dx, l1.y + t * l1.dy]);
    }
  }
  return out;
}

// Bangun kaca samping pintu berbentuk trapesium miring sejajar pilar A (bingkai utuh + kaca transparan ke interior).
function buildSlopedSideWindow(outerPts, frameT, depth, outerR, { matFrame, matGlass }) {
  const innerPts = insetConvexCCW(outerPts, frameT);
  const innerR = Math.max(0.015, outerR - frameT * 0.65);

  const frameShape = roundedPolyPath(outerPts, outerR, false);
  frameShape.holes.push(roundedPolyPath(innerPts, innerR, true));
  const frameMesh = extrude(frameShape, depth, matFrame, { bevel: 0.008, curveSegments: 8, bevelSegments: 1 });
  frameMesh.geometry.translate(0, 0, -depth * 0.5);

  const glassPts = insetConvexCCW(outerPts, frameT * 0.88);
  const glassMesh = extrude(roundedPolyPath(glassPts, innerR, false), 0.016, matGlass, { bevel: 0, curveSegments: 8, bevelSegments: 1 });
  glassMesh.geometry.translate(0, 0, -0.008);

  return { frameMesh, glassMesh };
}
// Helper 2D: buat persegi panjang bersudut membulat sebagai THREE.Shape atau THREE.Path (untuk lubang bingkai kaca utuh!).
function roundedRectPath(w, h, r, asHole = false) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rr = Math.min(r, hw - 0.005, hh - 0.005);
  const p = asHole ? new THREE.Path() : new THREE.Shape();
  p.moveTo(-hw + rr, -hh);
  p.lineTo(hw - rr, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  p.lineTo(hw, hh - rr);
  p.quadraticCurveTo(hw, hh, hw - rr, hh);
  p.lineTo(-hw + rr, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  p.lineTo(-hw, -hh + rr);
  p.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  return p;
}

// Bingkai kaca utuh 1-bagian bersudut membulat rata (extrude berlubang, 0 sambungan sudut patah!).
function buildContinuousWindowFrame(outerW, outerH, frameT, depth, outerR, mat) {
  const s = roundedRectPath(outerW, outerH, outerR, false);
  const innerW = Math.max(0.1, outerW - frameT * 2);
  const innerH = Math.max(0.1, outerH - frameT * 2);
  const innerR = Math.max(0.015, outerR - frameT * 0.65);
  s.holes.push(roundedRectPath(innerW, innerH, innerR, true));
  const m = extrude(s, depth, mat, { bevel: 0.008, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -depth * 0.5);
  return m;
}

// Spakbor lengkung melingkari gandar tandem (extrude melengkung asli, bukan papan datar kaku — R-FORM-01!).
export function buildCurvedTandemFender(xRear, xFront, wheelR, width, mat) {
  const r = wheelR + 0.11; // 0.65 m (+11 cm bersih di atas ban!)
  const th = 0.045;
  const cy = wheelR;
  const s = new THREE.Shape();
  // Mulai dari ujung bawah belakang melengkung ke atas gandar belakang -> lurus atas -> melengkung turun di depan gandar depan
  const aBack = THREE.MathUtils.degToRad(155);
  const aFront = THREE.MathUtils.degToRad(25);
  const ptsOuter = [];
  const ptsInner = [];

  for (let i = 0; i <= 7; i++) {
    const a = THREE.MathUtils.lerp(aBack, PI * 0.5, i / 7);
    ptsOuter.push([xRear + Math.cos(a) * (r + th), cy + Math.sin(a) * (r + th)]);
    ptsInner.push([xRear + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  for (let i = 0; i <= 7; i++) {
    const a = THREE.MathUtils.lerp(PI * 0.5, aFront, i / 7);
    ptsOuter.push([xFront + Math.cos(a) * (r + th), cy + Math.sin(a) * (r + th)]);
    ptsInner.push([xFront + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }

  s.moveTo(ptsOuter[0][0], ptsOuter[0][1]);
  for (let i = 1; i < ptsOuter.length; i++) s.lineTo(ptsOuter[i][0], ptsOuter[i][1]);
  for (let i = ptsInner.length - 1; i >= 0; i--) s.lineTo(ptsInner[i][0], ptsInner[i][1]);
  s.closePath();

  const m = extrude(s, width, mat, { bevel: 0.008, curveSegments: 4, bevelSegments: 1 });
  m.geometry.translate(0, 0, -width * 0.5);
  return m;
}

// Buat geometri 1 ban tunggal atau 1 pasang ban ganda (lathe ber-alur + velg cekung + hub baut).
function buildWheelGeometries({ dual = false } = {}) {
  const r = WHEEL_R;
  const hw = TIRE_W * 0.5;
  const rimR = r * 0.54;
  const offsets = dual ? [-(TIRE_W + DUAL_GAP) * 0.5, +(TIRE_W + DUAL_GAP) * 0.5] : [0];

  const tyreProf = [
    [rimR - 0.008, -hw * 0.78],
    [rimR + (r - rimR) * 0.36, -hw * 0.96],
    [r - 0.045, -hw * 0.98],
    [r - 0.014, -hw * 0.84],
    [r, -hw * 0.62],
    [r, -hw * 0.14],
    [r - 0.012, 0.0],
    [r, +hw * 0.14],
    [r, +hw * 0.62],
    [r - 0.014, +hw * 0.84],
    [r - 0.045, +hw * 0.98],
    [rimR + (r - rimR) * 0.36, +hw * 0.96],
    [rimR - 0.008, +hw * 0.78],
  ];

  const rimProf = [
    [0.06, -hw * 0.45],
    [rimR * 0.72, -hw * 0.45],
    [rimR + 0.008, -hw * 0.80],
    [rimR * 0.94, -hw * 0.62],
    [rimR * 0.94, +hw * 0.62],
    [rimR + 0.008, +hw * 0.80],
    [rimR * 0.72, +hw * 0.45],
    [0.06, +hw * 0.45],
  ];

  const tyreG = new THREE.Group();
  const rimG = new THREE.Group();
  const hubG = new THREE.Group();

  for (const dz of offsets) {
    const t = lathe(tyreProf, M.rubber, 16);
    t.rotation.x = PI / 2;
    tyreG.add(at(t, 0, 0, dz));

    const rm = lathe(rimProf, M.steel, 12);
    rm.rotation.x = PI / 2;
    rimG.add(at(rm, 0, 0, dz));

    const hb = cyl(r * 0.22, r * 0.24, TIRE_W * 0.92, M.darkSteel, 10);
    hb.rotation.x = PI / 2;
    hubG.add(at(hb, 0, 0, dz));

    const lugR = r * 0.35;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * PI * 2;
      const lug = cyl(0.015, 0.015, TIRE_W * 0.78, M.darkSteel, 5);
      lug.rotation.x = PI / 2;
      hubG.add(at(lug, Math.cos(a) * lugR, Math.sin(a) * lugR, dz));
    }
  }
  if (dual) {
    const spacer = cyl(0.14, 0.14, TIRE_W + DUAL_GAP + 0.08, M.darkSteel, 10);
    spacer.rotation.x = PI / 2;
    hubG.add(spacer);
  }

  mergeStaticByMaterial(tyreG, dual ? 'dualTyre' : 'singleTyre');
  mergeStaticByMaterial(rimG, dual ? 'dualRim' : 'singleRim');
  mergeStaticByMaterial(hubG, dual ? 'dualHub' : 'singleHub');

  return {
    tyreGeo: tyreG.children[0].geometry,
    rimGeo: rimG.children[0].geometry,
    hubGeo: hubG.children[0].geometry,
  };
}

// Bogie tandem penyeimbang (walking beam / per daun tandem): 2 gandar berurutan mengayun di trunnion tengah
// sehingga keempat ban ganda tetap menapak di puncak/kaki ramp (📐 suspensi tandem truk & trailer).
// ❓ asumsi: batas ayun ±6° (≈ ±7 cm per gandar pada jarak gandar 1,32 m).
export const BOGIE_MAX = 6;
export function createBogie(name, px, py) {
  const g = pivot(name, px, py, 0);
  return { group: g, px, py, angle: 0, set(deg) { this.angle = THREE.MathUtils.degToRad(deg); g.rotation.z = this.angle; } };
}

export function createWheelSet(parent, wheelSpecs, namePrefix = 'truckWheel') {
  const singles = wheelSpecs.filter((w) => !w.dual);
  const duals = wheelSpecs.filter((w) => w.dual);
  const groups = [];

  const makeBundle = (list, dual, tag) => {
    if (!list.length) return null;
    const { tyreGeo, rimGeo, hubGeo } = buildWheelGeometries({ dual });
    const n = list.length;
    const tyreIM = nm(`${namePrefix}${tag}Tyre`, new THREE.InstancedMesh(tyreGeo, M.rubber, n));
    const rimIM = nm(`${namePrefix}${tag}Rim`, new THREE.InstancedMesh(rimGeo, M.steel, n));
    const hubIM = nm(`${namePrefix}${tag}Hub`, new THREE.InstancedMesh(hubGeo, M.darkSteel, n));
    for (const im of [tyreIM, rimIM, hubIM]) {
      im.castShadow = true;
      im.receiveShadow = true;
      im.frustumCulled = false;
      parent.add(im);
    }
    const bundle = { list, tyreIM, rimIM, hubIM };
    groups.push(bundle);
    return bundle;
  };

  const singleBundle = makeBundle(singles, false, 'Front');
  const dualBundle = makeBundle(duals, true, 'Rear');

  const _pos = new THREE.Vector3();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3(1, 1, 1);
  const _mat = new THREE.Matrix4();

  const sync = (steerRad = 0, spinRad = 0) => {
    for (const b of groups) {
      for (let i = 0; i < b.list.length; i++) {
        const w = b.list[i];
        _pos.set(w.x, WHEEL_R, w.z);
        let rock = 0;
        if (w.bogie) {
          // roda tandem ikut mengayun bersama balok bogie di sekitar trunnion (px, py)
          rock = w.bogie.angle;
          const dx = w.x - w.bogie.px;
          const dy = WHEEL_R - w.bogie.py;
          const c = Math.cos(rock);
          const sn = Math.sin(rock);
          _pos.set(w.bogie.px + c * dx - sn * dy, w.bogie.py + sn * dx + c * dy, w.z);
        }
        _euler.set(0, w.steerable ? steerRad : 0, spinRad + rock, 'YXZ');
        _quat.setFromEuler(_euler);
        _mat.compose(_pos, _quat, _scale);
        b.tyreIM.setMatrixAt(i, _mat);
        b.rimIM.setMatrixAt(i, _mat);
        b.hubIM.setMatrixAt(i, _mat);
      }
      b.tyreIM.instanceMatrix.needsUpdate = true;
      b.rimIM.instanceMatrix.needsUpdate = true;
      b.hubIM.instanceMatrix.needsUpdate = true;
    }
  };

  sync(0, 0);
  return { singleBundle, dualBundle, sync };
}

export function createReflectorTexture() {
  const tex = canvasTexture(256, 32, (g, w, h) => {
    for (let x = 0; x < w; x += 64) {
      g.fillStyle = '#d62828';
      g.fillRect(x, 0, 32, h);
      g.fillStyle = '#f2f4f7';
      g.fillRect(x + 32, 0, 32, h);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Tekstur garis pintu & panel kabin datar yang dihitung EKSAK dari koordinat meter 3D kabin & lengkung roda!
// Menjamin garis pintu 100% simetris & konsentris dengan lengkung spakbor roda depan + pilar A miring (0 meleset!).
function createExactDoorOutlineTexture(geom, flipX = false) {
  const { xMin, xMax, yMin, yMax, doorX0, doorX1, ax, archCy, archR, slopeBotY, slopeTopY, cabX1 } = geom;
  const W = 512;
  const H = 512;
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;

  // Pemetaan eksak koordinat 3D (x, y) ke piksel kanvas (px, py)
  const px = (x) => {
    const u = (x - xMin) / xSpan;
    return (flipX ? 1 - u : u) * W;
  };
  const py = (y) => (1 - (y - yMin) / ySpan) * H;

  // Profil depan garis pintu 100% kontinu & sejajar tepi depan kabin (inset 0,145 m di belakang tepi luar -> 100% di bidang datar,
  // tidak menyentuh bevel 7,5 cm sudut depan maupun area kaca depan, dan sejajar eksak dengan pilar A miring!).
  const kneeBotY = yMin + 1.08;
  const frontDoorAtY = (y) => {
    const inset = 0.145;
    if (y <= kneeBotY) return cabX1 - inset;
    if (y < slopeBotY) {
      const u = THREE.MathUtils.clamp((y - kneeBotY) / (slopeBotY - kneeBotY), 0, 1);
      // Ikuti kelengkungan halus lutut hidung kabin (cabX1 -> cabX1 - 0.04) tanpa patah!
      return cabX1 - 0.04 * (u * u) - inset;
    }
    const t = THREE.MathUtils.clamp((y - slopeBotY) / (slopeTopY - slopeBotY), 0, 1);
    return cabX1 - 0.04 - 0.20 * t - inset;
  };

  return canvasTexture(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(14, 18, 24, 0.85)';
    g.lineWidth = 6;
    g.lineJoin = 'round';
    g.lineCap = 'round';

    const rDoorArch = archR + 0.055; // konsentris +5,5 cm rapi di luar lengkung ban!
    const yTop = Math.min(yMax - 0.16, slopeTopY - 0.01);
    const yStepBot = yMin + 0.04;

    const cosB = THREE.MathUtils.clamp((doorX0 - ax) / rDoorArch, -0.96, 0.96);
    const aB = Math.acos(cosB);
    const sinF = THREE.MathUtils.clamp((yStepBot - archCy) / rDoorArch, -0.95, 0.95);
    const aF = Math.asin(sinF);
    const archFrontDoorX = ax + Math.cos(aF) * rDoorArch;

    g.beginPath();
    // 1. Pilar B vertikal belakang pintu (dari atas ke puncak lengkung roda)
    g.moveTo(px(doorX0), py(yTop));
    // 2. Garis atas pintu sejajar atap menuju tepi pilar A datar (bersih dari bevel dahi!)
    g.lineTo(px(frontDoorAtY(yTop)), py(yTop));
    // 3. Garis depan pintu turun 100% sejajar miring pilar A -> melengkung halus di lutut hidung -> tegak sampai bawah tangga!
    g.lineTo(px(frontDoorAtY(slopeBotY)), py(slopeBotY));
    g.lineTo(px(frontDoorAtY((slopeBotY + kneeBotY) * 0.5)), py((slopeBotY + kneeBotY) * 0.5));
    g.lineTo(px(frontDoorAtY(kneeBotY)), py(kneeBotY));
    g.lineTo(px(frontDoorAtY(yStepBot)), py(yStepBot));
    // 4. Garis bawah tangga depan pintu menuju tepi depan lengkung roda
    g.lineTo(px(archFrontDoorX), py(yStepBot));
    // 5. Lengkung pintu konsentris mengikuti lengkung roda secara matematis eksak dari aF ke aB!
    const steps = 20;
    for (let i = 1; i <= steps; i++) {
      const a = THREE.MathUtils.lerp(aF, aB, i / steps);
      const cx = ax + Math.cos(a) * rDoorArch;
      const cy = archCy + Math.sin(a) * rDoorArch;
      g.lineTo(px(cx), py(cy));
    }
    g.closePath();
    g.stroke();

    // Garis karakter lipatan bodi horizontal halus di bawah jendela (berhenti rapi di garis depan pintu, tidak menabrak bevel depan!)
    const yBelt = slopeBotY - 0.14;
    g.strokeStyle = 'rgba(16, 20, 26, 0.34)';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(px(xMin + 0.10), py(yBelt));
    g.lineTo(px(frontDoorAtY(yBelt)), py(yBelt));
    g.stroke();
  });
}

// Bangun kabin depan cab-over aerodinamis + sasis I-beam + poros penggerak + spakbor lengkung + lampu belakang pada palang!
export function buildCabAndChassis(parent, cfg, mats) {
  const {
    cabX0,
    cabX1,
    cabTopY,
    highRoof,
    bodyW,
    frontAxleX,
    rearAxles,
    chassisX0,
    chassisX1,
    railYBot,
    railYTop,
    railZ,
    isTractor,
    fifthX,
    fifthY,
    skipCrossRange = null,
  } = cfg;

  const staticG = new THREE.Group();
  staticG.name = 'truckCabAndChassis';
  let fifthTilt = null;
  const glassG = new THREE.Group();
  glassG.name = 'cabGlazing';
  const hw = bodyW * 0.5;
  const cabBotY = 0.68;
  const archR = WHEEL_R + 0.14; // 0.68 m

  // --- 1. Profil Bodi Kabin Cab-Over Berongga (bawah + atap + dinding belakang + pilar A/B/C -> interior terlihat, R-DETAIL-01) ---
  const ax = frontAxleX;
  const archBotX0 = ax - archR;
  const archCy = WHEEL_R;

  const aStart = PI - Math.asin(THREE.MathUtils.clamp((cabBotY - archCy) / archR, -0.95, 0.95));
  const aEnd = Math.asin(THREE.MathUtils.clamp((cabBotY - archCy) / archR, -0.95, 0.95));

  const slopeTopY = cabTopY - 0.22;
  const slopeBotY = cabBotY + 1.32;
  const wsSlopeAng = Math.atan2(0.20, slopeTopY - slopeBotY);
  const wsY0 = 1.94;
  const wsY1 = cabTopY - 0.28;
  const wsH = wsY1 - wsY0;
  const wsMidY = (wsY0 + wsY1) * 0.5;
  const wsMidX = cabX1 - 0.04 - (wsMidY - slopeBotY) * Math.tan(wsSlopeAng);
  const wsW = bodyW - 0.30;
  const doorX0 = ax - 0.14; // Pilar B tepat di atas lengkung roda depan

  // 1a. Bagian bawah kabin (di bawah garis kaca depan & samping — ditarik mundur sesuai bevel 5,5 cm agar 0 bibir mencuat di bawah kaca!)
  const lowTopY = wsY0 - 0.02;
  const lowS = new THREE.Shape();
  lowS.moveTo(cabX0 + 0.06, cabBotY);
  if (archBotX0 > cabX0 + 0.08) lowS.lineTo(archBotX0, cabBotY);
  lowS.absarc(ax, archCy, archR, aStart, aEnd, true);
  lowS.lineTo(cabX1 - 0.10, cabBotY);
  lowS.quadraticCurveTo(cabX1, cabBotY, cabX1, cabBotY + 0.16);
  lowS.lineTo(cabX1, cabBotY + 1.00);
  lowS.quadraticCurveTo(cabX1, cabBotY + 1.16, cabX1 - 0.085, lowTopY);
  lowS.lineTo(cabX0, lowTopY);
  lowS.lineTo(cabX0, cabBotY + 0.06);
  lowS.quadraticCurveTo(cabX0, cabBotY, cabX0 + 0.06, cabBotY);
  lowS.closePath();

  const cabMesh = extrude(lowS, bodyW, mats.cab, { bevel: 0.055, curveSegments: 10, bevelSegments: 2 });
  cabMesh.geometry.translate(0, 0, -hw);
  staticG.add(nm('truckCab', cabMesh));

  // 1b. Bagian atap kabin (di atas garis kaca depan & samping)
  const roofBotY = wsY1 - 0.02;
  const roofFrontX = cabX1 - 0.04 - (roofBotY - slopeBotY) * Math.tan(wsSlopeAng);
  const roofS = new THREE.Shape();
  roofS.moveTo(cabX0, roofBotY);
  roofS.lineTo(roofFrontX, roofBotY);
  roofS.lineTo(cabX1 - 0.24, slopeTopY);
  roofS.quadraticCurveTo(cabX1 - 0.28, cabTopY, cabX1 - 0.50, cabTopY);
  roofS.lineTo(cabX0 + 0.16, cabTopY);
  roofS.quadraticCurveTo(cabX0, cabTopY, cabX0, cabTopY - 0.16);
  roofS.closePath();
  const cabRoof = extrude(roofS, bodyW, mats.cab, { bevel: 0.055, curveSegments: 10, bevelSegments: 2 });
  cabRoof.geometry.translate(0, 0, -hw);
  staticG.add(nm('truckCabRoof', cabRoof));

  // 1c. Dinding belakang kabin + pilar A miring, pilar B, & pilar C (membingkai rapat kaca tanpa celah & bebas koplanar R-SURF-02)
  staticG.add(nm('cabRearWall', at(rbox(0.14, wsH + 0.14, bodyW - 0.04, mats.cab, BEVEL_PRESET.plate), cabX0 + 0.07, wsMidY, 0)));
  for (const sz of [-1, +1]) {
    const pA = rbox(0.16, wsH + 0.14, 0.15, mats.cab, BEVEL_PRESET.plate);
    pA.position.set(wsMidX - 0.07, wsMidY, sz * (hw - 0.082));
    pA.rotation.z = wsSlopeAng;
    staticG.add(nm('cabPillarA', pA));
    staticG.add(nm('cabPillarB', at(rbox(0.24, wsH + 0.14, 0.12, mats.cab, BEVEL_PRESET.plate), doorX0 - 0.01, wsMidY, sz * (hw - 0.065))));
    staticG.add(nm('cabPillarC', at(rbox(0.18, wsH + 0.14, 0.12, mats.cab, BEVEL_PRESET.plate), cabX0 + 0.09, wsMidY, sz * (hw - 0.065))));
  }

  // 1d. Interior kokpit nyata terlihat lewat kaca transparan: lantai, dasbor, panel instrumen, setir kanan (RHD), tuas gigi, & 2 kursi (R-DETAIL-01)
  const intW = bodyW - 0.28;
  const seatMat = mats.seat ?? M.rubber;
  staticG.add(nm('cabInteriorFloor', at(rbox(cabX1 - cabX0 - 0.34, 0.06, intW, mats.cabInterior, { bevel: 0.004, seg: 1 }), (cabX0 + cabX1) * 0.5 - 0.06, wsY0 - 0.02, 0)));
  staticG.add(nm('cabRoofLiner', at(rbox(cabX1 - cabX0 - 0.42, 0.04, intW, mats.cabInterior, { bevel: 0.004, seg: 1 }), (cabX0 + cabX1) * 0.5 - 0.10, wsY1 + 0.01, 0)));
  staticG.add(nm('cabDashboard', at(rbox(0.38, 0.22, intW, mats.cabInterior, BEVEL_PRESET.plate), wsMidX - 0.24, wsY0 + 0.06, 0)));
  const driverZ = hw * 0.45; // 📐 posisi setir kanan truk Hino Indonesia
  staticG.add(nm('cabGaugeHood', at(rbox(0.24, 0.12, 0.48, M.darkSteel, BEVEL_PRESET.plate), wsMidX - 0.22, wsY0 + 0.20, driverZ)));
  staticG.add(pipeBetween(new THREE.Vector3(wsMidX - 0.26, wsY0 + 0.04, driverZ), new THREE.Vector3(wsMidX - 0.46, wsY0 + 0.25, driverZ), 0.026, M.darkSteel, 'cabSteeringColumn'));
  const stWheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.020, 10, arcSeg(0.17)), M.rubber);
  stWheel.position.set(wsMidX - 0.47, wsY0 + 0.24, driverZ);
  stWheel.rotation.y = PI * 0.5;
  stWheel.rotation.z = -0.45;
  staticG.add(nm('cabSteeringWheel', stWheel));
  staticG.add(pipeBetween(new THREE.Vector3(wsMidX - 0.47, wsY0 + 0.24, driverZ - 0.16), new THREE.Vector3(wsMidX - 0.47, wsY0 + 0.24, driverZ + 0.16), 0.014, M.darkSteel, 'cabSteeringSpoke'));
  // Tuas persneling di tengah kokpit
  staticG.add(pipeBetween(new THREE.Vector3(wsMidX - 0.56, wsY0 + 0.01, driverZ - 0.36), new THREE.Vector3(wsMidX - 0.52, wsY0 + 0.26, driverZ - 0.34), 0.012, M.steel, 'cabGearShifter'));
  staticG.add(nm('cabGearKnob', at(new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), M.rubber), wsMidX - 0.52, wsY0 + 0.27, driverZ - 0.34)));
  // 2 kursi pengemudi & penumpang ber-sandaran kepala
  const seatBackH = Math.min(0.56, wsH * 0.68);
  for (const sz of [-1, +1]) {
    const seatZ = sz * (hw * 0.45);
    const seatX = cabX0 + 0.62;
    staticG.add(nm('cabSeatBase', at(rbox(0.46, 0.10, 0.48, seatMat, BEVEL_PRESET.plate), seatX + 0.12, wsY0 + 0.05, seatZ)));
    const back = rbox(0.11, seatBackH, 0.46, seatMat, BEVEL_PRESET.plate);
    back.position.set(seatX - 0.10, wsY0 + 0.06 + seatBackH * 0.5, seatZ);
    back.rotation.z = 0.16;
    staticG.add(nm('cabSeatBack', back));
    staticG.add(nm('cabSeatHeadrest', at(rbox(0.085, 0.14, 0.26, M.darkSteel, BEVEL_PRESET.plate), seatX - 0.145, wsY0 + 0.06 + seatBackH + 0.075, seatZ)));
  }

  // Bibir lengkung spakbor karet memeluk lengkung roda depan (dipangkas rapi di kedua ujung agar 0 ujung menggantung di bawah bevel kabin!)
  for (const sz of [-1, +1]) {
    const flarePts = [];
    const aFlare0 = aStart - 0.12;
    const aFlare1 = aEnd + 0.12;
    for (let i = 0; i <= 10; i++) {
      const a = THREE.MathUtils.lerp(aFlare0, aFlare1, i / 10);
      const yPt = Math.max(cabBotY + 0.04, archCy + Math.sin(a) * (archR + 0.008));
      flarePts.push(new THREE.Vector3(ax + Math.cos(a) * (archR + 0.008), yPt, sz * (hw + 0.004)));
    }
    staticG.add(nm('cabWheelArchFlare', tube(new THREE.CatmullRomCurve3(flarePts), 0.030, M.rubber, 12, 6)));
  }

  // Roof air deflector aerodinamis khusus traktor hopper
  if (highRoof) {
    const defS = new THREE.Shape();
    defS.moveTo(cabX0 + 0.10, cabTopY - 0.02);
    defS.lineTo(cabX1 - 0.52, cabTopY - 0.02);
    defS.quadraticCurveTo(cabX0 + 0.82, cabTopY + 0.30, cabX0 + 0.10, cabTopY + 0.24);
    defS.closePath();
    const defM = extrude(defS, bodyW - 0.28, mats.cab, { bevel: 0.03, curveSegments: 8, bevelSegments: 1 });
    defM.geometry.translate(0, 0, -(bodyW - 0.28) * 0.5);
    staticG.add(nm('cabRoofDeflector', defM));
  }

  // Bumper depan baja membulat + ceruk pijakan cuci kaca + lampu utama & sein + plat nomor depan
  const bumperX = cabX1 + 0.02;
  staticG.add(nm('cabBumper', at(rbox(0.24, 0.44, bodyW + 0.04, M.darkSteel, BEVEL_PRESET.structural), bumperX, 0.72, 0)));
  // Ceruk pijakan cuci kaca di tengah bumper + pelat kisi bawah
  staticG.add(nm('cabBumperStep', at(rbox(0.08, 0.12, 0.76, M.grating, { bevel: 0.004, seg: 1 }), bumperX + 0.10, 0.76, 0)));
  staticG.add(nm('frontLicensePlate', at(rbox(0.02, 0.12, 0.44, M.steel, { bevel: 0.003, seg: 1 }), bumperX + 0.13, 0.60, 0)));
  for (const sz of [-1, +1]) {
    const lz = sz * (hw - 0.30);
    staticG.add(nm('cabHeadlampBox', at(rbox(0.08, 0.20, 0.42, M.castIron, BEVEL_PRESET.plate), bumperX + 0.10, 0.74, lz)));
    parent.add(nm('cabHeadlamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.24), mats.headlamp), bumperX + 0.145, 0.74, lz - sz * 0.05)));
    parent.add(nm('cabTurnSignal', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.10), mats.amberLight), bumperX + 0.145, 0.74, lz + sz * 0.13)));
  }

  // Gril radiator depan trapesium membulat + rongga gelap + 4 bilah melengkung + emblem tengah (R-ART-01)
  const grilY0 = 1.06;
  const grilY1 = 1.72;
  const grilH = grilY1 - grilY0;
  const grilY = (grilY0 + grilY1) * 0.5;
  const grilFrame = buildContinuousWindowFrame(1.66, grilH + 0.08, 0.065, 0.06, 0.08, M.darkSteel);
  grilFrame.rotation.y = PI / 2;
  staticG.add(nm('cabGrilleFrame', at(grilFrame, cabX1 + 0.015, grilY, 0)));
  staticG.add(nm('cabGrilleRecess', at(rbox(0.05, grilH - 0.04, 1.54, mats.cabInterior, { bevel: 0.004, seg: 1 }), cabX1 - 0.005, grilY, 0)));
  for (let k = 0; k < 4; k++) {
    const sy = THREE.MathUtils.lerp(grilY0 + 0.10, grilY1 - 0.10, k / 3);
    const barW = THREE.MathUtils.lerp(1.40, 1.50, k / 3);
    staticG.add(nm('cabGrilleSlat', at(rbox(0.045, 0.052, barW, M.steel, BEVEL_PRESET.plate), cabX1 + 0.028, sy, 0)));
  }
  staticG.add(nm('cabEmblemPlate', at(rbox(0.04, 0.12, 0.28, M.steel, BEVEL_PRESET.plate), cabX1 + 0.035, grilY1 - 0.12, 0)));

  // --- 2. Kaca Depan Bingkai Utuh 1-Bagian (tembus ke interior!) & 2 Wiper Posisi Parkir Rapi ---
  const wsGroup = pivot('cabWindshield', wsMidX, wsMidY, 0);
  wsGroup.rotation.z = wsSlopeAng;
  // Bingkai karet 1-bagian berlubang (extrude continuous rounded perimeter -> 4 sudut 100% mulus & rata!)
  const wsFrame = buildContinuousWindowFrame(wsW + 0.06, wsH + 0.06, 0.065, 0.075, 0.08, M.rubber);
  wsFrame.rotation.y = PI / 2;
  wsGroup.add(nm('cabWindshieldFrame', at(wsFrame, 0.025, 0, 0)));

  // 2 Wiper 3-bagian realistis posisi parkir rendah hampir mendatar di dasar kaca depan!
  for (const wz of [-wsW * 0.31, +wsW * 0.06]) {
    const pShaft = cyl(0.022, 0.026, 0.06, M.darkSteel, 8);
    pShaft.rotation.z = PI / 2;
    wsGroup.add(nm('cabWiperPivot', at(pShaft, 0.038, -wsH * 0.5 - 0.038, wz)));
    const pPivotTip = new THREE.Vector3(0.062, -wsH * 0.5 - 0.038, wz);
    const pElbow = new THREE.Vector3(0.058, -wsH * 0.37, wz + 0.34);
    wsGroup.add(pipeBetween(pPivotTip, pElbow, 0.010, M.darkSteel, 'cabWiperArm', 6));
    const pBladeA = new THREE.Vector3(0.050, -wsH * 0.40, wz + 0.12);
    const pBladeB = new THREE.Vector3(0.050, -wsH * 0.34, wz + 0.56);
    wsGroup.add(pipeBetween(pBladeA, pBladeB, 0.013, M.rubber, 'cabWiperBlade', 6));
  }
  staticG.add(wsGroup);

  // Kaca transparan duduk rapi di dalam bingkai karet
  const wsGlass = nm('cabWindshieldGlass', new THREE.Mesh(new THREE.BoxGeometry(0.016, wsH - 0.06, wsW - 0.06), mats.glass));
  wsGlass.position.set(wsMidX + 0.032 * Math.cos(wsSlopeAng), wsMidY + 0.032 * Math.sin(wsSlopeAng), 0);
  wsGlass.rotation.z = wsSlopeAng;
  glassG.add(wsGlass);

  // --- 3. Sun Visor Aerodinamis Ber-4 Braket Tersembunyi di Bawah Visor + Lampu Clearance + Lampu Suar Atap! ---
  const visorX = cabX1 - 0.16;
  const visorY = cabTopY - 0.14;
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.06, -0.02);
  vShape.lineTo(0.26, -0.05);
  vShape.lineTo(0.24, -0.105);
  vShape.lineTo(-0.08, -0.06);
  vShape.closePath();
  const visorMesh = extrude(vShape, bodyW - 0.06, M.darkSteel, { bevel: 0.012, curveSegments: 4, bevelSegments: 1 });
  visorMesh.geometry.translate(0, 0, -(bodyW - 0.06) * 0.5);
  staticG.add(nm('cabSunVisor', at(visorMesh, visorX, visorY, 0)));
  // 4 braket baja fisik menempel rapi DI BAWAH/BELAKANG visor masuk ke dahi kabin (0 gigi mencuat di atas visor!)
  for (const vz of [-hw + 0.28, -0.44, +0.44, +hw - 0.28]) {
    staticG.add(nm('cabSunVisorBracket', at(rbox(0.18, 0.045, 0.045, M.darkSteel, BEVEL_PRESET.plate), visorX - 0.08, visorY - 0.065, vz)));
  }
  // 2 lampu clearance slim terintegrasi rapi di bibir depan sun visor
  for (const lz of [-0.72, +0.72]) {
    staticG.add(nm('cabClearanceHousing', at(rbox(0.04, 0.045, 0.18, M.castIron, { bevel: 0.004, seg: 1 }), visorX + 0.25, visorY - 0.075, lz)));
    parent.add(nm('cabClearanceLens', at(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.028, 0.14), mats.amberLight), visorX + 0.27, visorY - 0.075, lz)));
  }
  // 1 lampu suar kerja kuning pelabuhan ber-dudukan karet di tengah atap kabin
  const beaconX = cabX1 - 0.72;
  staticG.add(nm('cabBeaconBase', at(cyl(0.085, 0.10, 0.055, M.darkSteel, 12), beaconX, cabTopY + 0.025, 0)));
  parent.add(nm('cabSafetyBeacon', at(cyl(0.068, 0.078, 0.12, mats.amberLight, 12), beaconX, cabTopY + 0.11, 0)));

  // --- 4. Tata Letak Samping Kabin Nyata (Hino 500 / Volvo FMX):
  //   - Pintu depan proporsional (doorX0 .. doorX1, lebar ~1,35 m) dengan kaca utama pintu
  //   - Kaca samping kedua (rear quarter window) di belakang pilar B (sehingga samping kabin tidak polos!)
  //   - 2 anak tangga naik pintu dipindah ke DEPAN lengkung roda (tepat di bawah pintu depan, bebas ban belok ±35°!) ---
  const archFrontAtBot = ax + Math.sqrt(Math.max(0.01, archR * archR - (cabBotY - archCy) * (cabBotY - archCy)));
  const doorX1 = cabX1 - 0.145;       // Tepi depan pintu bersih di bidang datar (di belakang bevel sudut depan!)
  const stepX = (archFrontAtBot + 0.07 + doorX1 - 0.02) * 0.5; // tangga naik tepat di dalam bawah pintu depan!
  const stepW = Math.min(0.40, Math.max(0.30, (doorX1 - archFrontAtBot) - 0.10));

  // Fungsi profil miring pilar A 100% kontinu (sejajar eksak dengan garis depan pintu & kaca depan!)
  const kneeBotY = cabBotY + 1.08;
  const frontDoorLineX = (y) => {
    const inset = 0.145;
    if (y <= kneeBotY) return cabX1 - inset;
    if (y < slopeBotY) {
      const u = THREE.MathUtils.clamp((y - kneeBotY) / (slopeBotY - kneeBotY), 0, 1);
      return cabX1 - 0.04 * (u * u) - inset;
    }
    const t = THREE.MathUtils.clamp((y - slopeBotY) / (slopeTopY - slopeBotY), 0, 1);
    return cabX1 - 0.04 - 0.20 * t - inset;
  };

  // Kaca utama pintu berbentuk TRAPEZIUM MIRING mengikuti pola kepala truk (tepi depan 100% lurus sejajar pilar A & garis pintu!)
  const winBackX = doorX0 + 0.11;
  const winBotY = wsY0 - 0.02;
  const winTopY = wsY1 + 0.02;
  const winFrontAtY = (y) => cabX1 - 0.04 - (y - slopeBotY) * Math.tan(wsSlopeAng) - 0.145 - 0.095;
  const winFrontBotX = winFrontAtY(winBotY);
  const winFrontTopX = winFrontAtY(winTopY);
  // Urutan CCW di bidang XY: kiri-bawah -> kanan-bawah -> kanan-atas (mundur sejajar pilar A!) -> kiri-atas
  const doorWinOuterPts = [
    [winBackX, winBotY],
    [winFrontBotX, winBotY],
    [winFrontTopX, winTopY],
    [winBackX, winTopY],
  ];

  // Jendela samping kedua (kaca belakang pilar B / sleeper quarter glass)
  const qWinX0 = cabX0 + 0.20;
  const qWinX1 = doorX0 - 0.14;
  const qWinLen = Math.max(0.42, qWinX1 - qWinX0);
  const qWinMidX = (qWinX0 + qWinX1) * 0.5;

  const outlineGeom = {
    xMin: cabX0,
    xMax: cabX1,
    yMin: cabBotY,
    yMax: cabTopY,
    doorX0,
    doorX1,
    ax,
    archCy,
    archR,
    slopeBotY,
    slopeTopY,
    cabX1,
  };
  const doorTexRight = createExactDoorOutlineTexture(outlineGeom, false);
  const doorTexLeft = createExactDoorOutlineTexture(outlineGeom, true);

  for (const sz of [-1, +1]) {
    const zFace = sz * hw;
    // Garis pintu penuh 100% simetris di bidang datar kabin (bersih dari bevel depan & konsentris lengkung roda!)
    const dOutline = decal(cabX1 - cabX0, cabTopY - cabBotY, sz > 0 ? doorTexRight : doorTexLeft, { transparent: true });
    dOutline.position.set((cabX0 + cabX1) * 0.5, (cabBotY + cabTopY) * 0.5, zFace + sz * 0.004);
    dOutline.rotation.y = sz > 0 ? 0 : PI;
    parent.add(nm('cabDoorOutline', dOutline));

    // 1) Kaca utama pintu depan berbentuk TRAPEZIUM MIRING sejajar kepala truk (tembus ke interior!)
    const doorWin = buildSlopedSideWindow(doorWinOuterPts, 0.055, 0.065, 0.065, {
      matFrame: M.rubber,
      matGlass: mats.glass,
    });
    staticG.add(nm('cabSideWinFrame', at(doorWin.frameMesh, 0, 0, zFace + sz * 0.014)));
    glassG.add(nm('cabSideWinGlass', at(doorWin.glassMesh, 0, 0, zFace + sz * 0.022)));

    // 2) Kaca samping kedua (rear quarter window) di belakang pilar B (tembus ke interior!)
    const qFrame = buildContinuousWindowFrame(qWinLen + 0.06, wsH + 0.04, 0.055, 0.065, 0.06, M.rubber);
    staticG.add(nm('cabRearQuarterFrame', at(qFrame, qWinMidX, wsMidY, zFace + sz * 0.014)));
    glassG.add(nm('cabRearQuarterGlass', at(new THREE.Mesh(new THREE.BoxGeometry(qWinLen - 0.06, wsH - 0.08, 0.016), mats.glass), qWinMidX, wsMidY, zFace + sz * 0.022)));

    // Gagang pintu di bagian belakang-bawah pintu (dekat pilar B) + pegangan naik vertikal pilar B!
    staticG.add(nm('cabDoorHandle', at(rbox(0.18, 0.052, 0.045, M.darkSteel, BEVEL_PRESET.plate), doorX0 + 0.16, wsY0 - 0.26, zFace + sz * 0.022)));
    staticG.add(pipeBetween(new THREE.Vector3(doorX0 - 0.06, 1.38, zFace + sz * 0.052), new THREE.Vector3(doorX0 - 0.06, 1.88, zFace + sz * 0.052), 0.016, M.darkSteel, 'cabGrabHandle', 6));
    for (const gy of [1.38, 1.88]) {
      staticG.add(pipeBetween(new THREE.Vector3(doorX0 - 0.06, gy, zFace), new THREE.Vector3(doorX0 - 0.06, gy, zFace + sz * 0.052), 0.016, M.darkSteel, 'cabGrabStand', 6));
    }

    // Spion ganda bertangkai pipa C menempel tepat di pilar A pintu (bukan menusuk kaca!)
    const mTopY = wsY1 - 0.08;
    const mBotY = wsY0 + 0.04;
    const mTopAnchorX = frontDoorLineX(mTopY) - 0.04;
    const mBotAnchorX = frontDoorLineX(mBotY) - 0.04;
    const mOuterX = mBotAnchorX + 0.10;
    const mZ = sz * (hw + 0.25);
    staticG.add(pipeBetween(new THREE.Vector3(mTopAnchorX, mTopY, zFace), new THREE.Vector3(mOuterX, mTopY, mZ), 0.018, M.darkSteel, 'cabMirrorArm', 6));
    staticG.add(pipeBetween(new THREE.Vector3(mBotAnchorX, mBotY, zFace), new THREE.Vector3(mOuterX, mBotY, mZ), 0.018, M.darkSteel, 'cabMirrorArm', 6));
    staticG.add(pipeBetween(new THREE.Vector3(mOuterX, mBotY, mZ), new THREE.Vector3(mOuterX, mTopY, mZ), 0.018, M.darkSteel, 'cabMirrorArm', 6));
    staticG.add(nm('cabMirrorHousing', at(rbox(0.08, 0.44, 0.16, M.darkSteel, BEVEL_PRESET.plate), mOuterX + 0.02, wsMidY + 0.08, mZ)));
    staticG.add(nm('cabMirrorWide', at(rbox(0.08, 0.16, 0.15, M.darkSteel, BEVEL_PRESET.plate), mOuterX + 0.02, wsMidY - 0.24, mZ)));

    // 2 anak tangga naik pintu DI DEPAN lengkung roda — rapi rata bidang samping kabin (tidak menonjol seperti kotak tempelan!)
    const stepZ = zFace - sz * 0.08;
    staticG.add(nm('cabStepRecess', at(rbox(stepW + 0.02, 0.36, 0.14, M.darkSteel, BEVEL_PRESET.plate), stepX, 0.56, stepZ)));
    for (const sy of [0.43, 0.67]) {
      staticG.add(nm('cabEntryStep', at(rbox(stepW - 0.02, 0.032, 0.11, M.grating, { bevel: 0.004, seg: 1 }), stepX, sy, stepZ + sz * 0.035)));
    }
    for (const dx of [-stepW * 0.46, +stepW * 0.46]) {
      staticG.add(nm('cabStepHanger', at(rbox(0.030, 0.34, 0.12, M.darkSteel, BEVEL_PRESET.plate), stepX + dx, 0.56, stepZ + sz * 0.01)));
    }
  }

  // Knalpot tegak ber-ujung lengkung ke belakang + lubang gelap + siku bawah mulus ke muffler & sasis (0 potongan buntu!)
  const exX = cabX0 - 0.13;
  const exZ = hw - 0.24;
  const exTopY = cabTopY + 0.04;
  const exStackH = exTopY - 0.96;
  staticG.add(nm('exhaustStack', at(cyl(0.060, 0.064, exStackH, M.steel, 12), exX, 0.96 + exStackH * 0.5, exZ)));
  // Ujung knalpot melengkung ke belakang 45° + rongga lubang gelap di mulutnya
  const exTipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(exX, exTopY - 0.02, exZ),
    new THREE.Vector3(exX - 0.04, exTopY + 0.11, exZ),
    new THREE.Vector3(exX - 0.15, exTopY + 0.19, exZ),
  ]);
  staticG.add(nm('exhaustTip', tube(exTipCurve, 0.058, M.steel, 10, 10)));
  const exBore = cyl(0.046, 0.046, 0.015, mats.cabInterior, 10);
  exBore.position.set(exX - 0.152, exTopY + 0.192, exZ);
  exBore.rotation.z = 0.85;
  staticG.add(nm('exhaustBore', exBore));
  staticG.add(nm('exhaustShield', at(cyl(0.090, 0.090, 1.12, M.darkSteel, 12), exX, 1.85, exZ)));
  for (const by of [1.55, 2.48]) {
    staticG.add(nm('exhaustCabBracket', at(rbox(0.22, 0.07, 0.18, M.darkSteel, BEVEL_PRESET.plate), exX + 0.08, by, exZ)));
  }
  // Siku lengkung mulus dari dasar pipa tegak (y=0.96) masuk ke muffler & sasis (0 ujung menggantung di bawah siku!)
  const exLowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(exX, 1.00, exZ),
    new THREE.Vector3(exX, 0.90, exZ - 0.08),
    new THREE.Vector3(exX, 0.88, railZ),
  ]);
  staticG.add(nm('exhaustLowerPipe', tube(exLowCurve, 0.055, M.steel, 10, 10)));
  const muff = cyl(0.14, 0.14, 0.42, M.darkSteel, 12);
  muff.rotation.x = PI / 2;
  staticG.add(nm('exhaustMuffler', at(muff, exX, 0.89, (exZ + railZ) * 0.5)));

  // Selang udara rem & kabel listrik (suzie lines) khusus traktor Hopper di belakang kabin
  if (isTractor) {
    staticG.add(nm('tractorAirRack', at(rbox(0.10, 0.12, 0.54, M.darkSteel, BEVEL_PRESET.plate), cabX0 - 0.05, 2.15, -0.18)));
    const hoseSpecs = [
      { z0: -0.32, z1: -0.26, mat: mats.airLineRed ?? M.darkSteel },
      { z0: -0.18, z1: -0.12, mat: mats.airLineBlue ?? M.darkSteel },
      { z0: -0.04, z1: +0.02, mat: M.rubber },
    ];
    for (const hs of hoseSpecs) {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cabX0 - 0.08, 2.12, hs.z0),
        new THREE.Vector3(cabX0 - 0.34, 1.62, (hs.z0 + hs.z1) * 0.5),
        new THREE.Vector3(cabX0 - 0.24, 1.18, hs.z1),
        new THREE.Vector3(cabX0 - 0.08, 1.16, hs.z1),
      ]);
      staticG.add(nm('tractorAirLine', tube(hCurve, 0.014, hs.mat, 14, 6)));
    }
  }

  // --- 5. Rangka Sasis I-Beam, Palang, Gardan, Poros Penggerak (Driveshaft), Tangki & Spakbor Lengkung ---
  const chassisLen = chassisX1 - chassisX0;
  const chassisMidX = (chassisX0 + chassisX1) * 0.5;
  const railH = railYTop - railYBot;
  const railMidY = (railYBot + railYTop) * 0.5;

  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('chassisMainRail', at(ibeam(0.14, railH, chassisLen, M.darkSteel, { axis: 'x' }), chassisMidX, railMidY, sz)));
  }
  const crossXs = [chassisX0 + 0.28, rearAxles[1], rearAxles[0], cabX0 - 0.32, chassisX1 - 0.35];
  for (const cx of crossXs) {
    if (skipCrossRange && cx >= skipCrossRange[0] && cx <= skipCrossRange[1]) continue;
    staticG.add(nm('chassisCrossMember', at(rbox(0.14, railH * 0.78, railZ * 2 - 0.08, M.darkSteel, BEVEL_PRESET.plate), cx, railMidY, 0)));
  }

  // Gardan depan ramping (bebas ban belok ±35°!) + per daun + gardan belakang + poros penggerak (driveshaft)!
  staticG.add(nm('frontAxleBeam', at(rbox(0.14, 0.12, 1.14, M.darkSteel, BEVEL_PRESET.plate), frontAxleX, WHEEL_R, 0)));
  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('frontLeafSpring', at(rbox(0.96, 0.22, 0.10, M.darkSteel, BEVEL_PRESET.plate), frontAxleX, 0.68, sz)));
  }
  // Gardan tandem, poros tandem & balok suspensi ikut bogie penyeimbang (trunnion di tengah balok suspensi, y = 0,68 m)
  const tandemMidX = (rearAxles[0] + rearAxles[1]) * 0.5;
  const rearBogie = createBogie('rearBogie', tandemMidX, 0.68);
  const bogieSt = new THREE.Group();
  const bx = (x) => x - tandemMidX;
  const byW = WHEEL_R - 0.68;
  for (const rx of rearAxles) {
    bogieSt.add(nm('rearAxleHousing', at(rbox(0.18, 0.18, 1.48, M.darkSteel, BEVEL_PRESET.plate), bx(rx), byW, 0)));
    const diffSeg = arcSeg(0.24);
    bogieSt.add(nm('rearDifferential', at(new THREE.Mesh(new THREE.SphereGeometry(0.24, diffSeg, Math.max(12, Math.ceil(diffSeg / 2))), M.castIron), bx(rx), byW, 0)));
  }
  bogieSt.add(pipeBetween(new THREE.Vector3(bx(rearAxles[0]), byW, 0), new THREE.Vector3(bx(rearAxles[1]), byW, 0), 0.048, M.darkSteel, 'driveShaftTandem', 8));
  for (const sz of [-railZ, +railZ]) {
    bogieSt.add(nm('rearSuspensionBeam', at(rbox(1.56, 0.26, 0.12, M.darkSteel, BEVEL_PRESET.plate), 0, 0, sz)));
  }
  mergeStaticByMaterial(bogieSt, 'rearBogie');
  rearBogie.group.add(bogieSt);
  parent.add(rearBogie.group);
  // Poros kopel / driveshaft dari transmisi bawah kabin ke gardan belakang 1 (ujung masuk rumah gardan, aman saat bogie mengayun)
  staticG.add(pipeBetween(new THREE.Vector3(cabX0 + 0.40, 0.66, 0), new THREE.Vector3(rearAxles[0], WHEEL_R, 0), 0.055, M.darkSteel, 'driveShaftMain', 8));

  // Tangki BBM silinder ber-kubah ujung mulus (lathe R-FORM-01) + 2 braket J-bracket + tutup tangki rapi di tengah!
  const midGapX = (cabX0 + rearAxles[0] + WHEEL_R + 0.28) * 0.5;
  const availGap = cabX0 - (rearAxles[0] + WHEEL_R + 0.32);
  const tankLen = Math.min(1.55, Math.max(0.75, availGap * 0.72));
  const tHalf = tankLen * 0.5;
  const tR = 0.29;
  const tankProf = [
    [0.01, -tHalf],
    [tR * 0.62, -tHalf + 0.012],
    [tR * 0.92, -tHalf + 0.042],
    [tR, -tHalf + 0.085],
    [tR, +tHalf - 0.085],
    [tR * 0.92, +tHalf - 0.042],
    [tR * 0.62, +tHalf - 0.012],
    [0.01, +tHalf],
  ];
  const fuelTankMesh = lathe(tankProf, M.steel, 18);
  fuelTankMesh.rotation.z = PI / 2;
  staticG.add(nm('fuelTank', at(fuelTankMesh, midGapX, 0.76, +0.86)));
  staticG.add(nm('fuelTankNeck', at(cyl(0.042, 0.046, 0.04, M.steel, 12), midGapX, 1.055, +0.86)));
  staticG.add(nm('fuelTankCap', at(cyl(0.058, 0.058, 0.032, M.darkSteel, 12), midGapX, 1.085, +0.86)));
  for (const dx of [-tankLen * 0.30, +tankLen * 0.30]) {
    const strap = cyl(0.304, 0.304, 0.055, M.darkSteel, 18);
    strap.rotation.z = PI / 2;
    staticG.add(nm('fuelTankStrap', at(strap, midGapX + dx, 0.76, +0.86)));
    staticG.add(nm('fuelTankBracket', at(rbox(0.08, 0.24, 0.48, M.darkSteel, BEVEL_PRESET.plate), midGapX + dx, 0.94, +0.68)));
  }
  // Kotak aki + 2 tabung udara rem + ganjal roda kuning keselamatan (wheel chock) + braket ke sasis kiri!
  const battX = midGapX + tankLen * 0.22;
  staticG.add(nm('batteryBox', at(rbox(tankLen * 0.56, 0.44, 0.46, M.darkSteel, BEVEL_PRESET.plate), battX, 0.78, -0.82)));
  for (const dx of [-tankLen * 0.18, +tankLen * 0.18]) {
    staticG.add(nm('batteryBracket', at(rbox(0.07, 0.24, 0.44, M.darkSteel, BEVEL_PRESET.plate), battX + dx, 0.86, -0.64)));
  }
  const airX = midGapX - tankLen * 0.28;
  for (const ay of [0.64, 0.88]) {
    const airT = cyl(0.11, 0.11, tankLen * 0.42, M.darkSteel, 10);
    airT.rotation.z = PI / 2;
    staticG.add(nm('airBrakeTank', at(airT, airX, ay, -0.74)));
  }
  for (const dx of [-tankLen * 0.14, +tankLen * 0.14]) {
    staticG.add(nm('airTankBracket', at(rbox(0.06, 0.38, 0.36, M.darkSteel, BEVEL_PRESET.plate), airX + dx, 0.78, -0.60)));
  }

  // Spakbor tandem LENGKUNG asli (buildCurvedTandemFender) + 3 batang braket ke sasis + mudflap karet!
  const xRearAx = Math.min(...rearAxles);
  const xFrontAx = Math.max(...rearAxles);
  const mudMidX = (xRearAx + xFrontAx) * 0.5;
  for (const sz of [-1, +1]) {
    const fender = buildCurvedTandemFender(xRearAx, xFrontAx, WHEEL_R, 0.68, M.darkSteel);
    staticG.add(nm('rearMudguard', at(fender, 0, 0, sz * 0.88)));
    staticG.add(nm('rearMudflap', at(rbox(0.03, 0.56, 0.62, M.rubber, { bevel: 0.005, seg: 1 }), xRearAx - WHEEL_R - 0.11, 0.68, sz * 0.88)));
    for (const [bx, byOut] of [
      [xRearAx - 0.32, 1.07],
      [mudMidX, 1.17],
      [xFrontAx + 0.32, 1.07],
    ]) {
      staticG.add(pipeBetween(new THREE.Vector3(bx, 0.96, sz * railZ), new THREE.Vector3(bx, byOut, sz * 1.04), 0.024, M.darkSteel, 'mudguardBracket', 8));
    }
  }

  // --- 6. Palang Pelindung Belakang & Palang Khusus Dudukan Lampu Belakang (0 lampu menggantung!) ---
  const rearBarX = chassisX0 - 0.06;
  // Palang underride bawah
  staticG.add(nm('rearUnderrideBar', at(rbox(0.14, 0.16, bodyW - 0.16, M.darkSteel, BEVEL_PRESET.steel), rearBarX, 0.58, 0)));
  // Palang dudukan lampu belakang penuh selebar truk (terikat kokoh ke 2 balok sasis utama!)
  staticG.add(nm('rearLampCarrierBeam', at(rbox(0.14, 0.22, bodyW - 0.12, M.darkSteel, BEVEL_PRESET.steel), rearBarX + 0.04, 0.88, 0)));
  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('rearBarBracket', at(rbox(0.22, 0.44, 0.12, M.darkSteel, BEVEL_PRESET.plate), rearBarX + 0.12, 0.78, sz)));
  }
  for (const sz of [-1, +1]) {
    const lz = sz * (hw - 0.30);
    // Rumah lampu duduk MENEMPEL RAPAT di wajah belakang palang rearLampCarrierBeam (0 celah/menggantung!)
    staticG.add(nm('rearLampBox', at(rbox(0.08, 0.18, 0.46, M.castIron, BEVEL_PRESET.plate), rearBarX - 0.04, 0.88, lz)));
    parent.add(nm('rearTaillamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.24), mats.taillamp), rearBarX - 0.085, 0.88, lz - sz * 0.06)));
    parent.add(nm('rearTurnLamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.12), mats.amberLight), rearBarX - 0.085, 0.88, lz + sz * 0.13)));
  }

  // Kopling Fifth Wheel + catwalk kerja khusus Varian 2
  if (isTractor) {
    staticG.add(nm('fifthWheelBase', at(rbox(1.10, 0.18, 1.04, M.darkSteel, BEVEL_PRESET.steel), fifthX, railYTop + 0.09, 0)));
    // Pelat fifth wheel mengangguk maju-mundur di pin trunnion bersama trailer (joint trailerPitch, R-KIN-01):
    // poros angguk = FIFTH_PITCH_DY di bawah titik kingpin (📐 fifth wheel semi-oscillating berayun di braket samping).
    fifthTilt = pivot('fifthWheelTilt', fifthX, fifthY + FIFTH_PITCH_DY, 0);
    fifthTilt.add(nm('fifthWheelPlate', at(cyl(0.52, 0.56, 0.10, M.castIron, 18), 0, -0.04 - FIFTH_PITCH_DY, 0)));
    parent.add(fifthTilt);
    const cwLen = Math.max(0.7, cabX0 - (fifthX + 0.72));
    staticG.add(nm('tractorCatwalk', at(rbox(cwLen, 0.05, 1.12, M.grating, { bevel: 0.004, seg: 1 }), cabX0 - cwLen * 0.5 - 0.12, railYTop + 0.04, 0)));
  }

  mergeStaticByMaterial(staticG, 'truckCabAndChassis', { recursive: true });
  parent.add(staticG);
  parent.add(glassG);

  const wheelSpecs = [
    { x: frontAxleX, z: -1.04, dual: false, steerable: true },
    { x: frontAxleX, z: +1.04, dual: false, steerable: true },
  ];
  for (const rx of rearAxles) {
    wheelSpecs.push({ x: rx, z: -0.875, dual: true, steerable: false, bogie: rearBogie });
    wheelSpecs.push({ x: rx, z: +0.875, dual: true, steerable: false, bogie: rearBogie });
  }
  const wheelSet = createWheelSet(parent, wheelSpecs, 'truckWheel');

  return { wheelSet, staticG, archR, fifthTilt, rearBogie };
}

// Komponen Terpal Gulung Anti-Hujan (Roll-Over Tarp) — busur & terpal memakai 1 persamaan kurva sinus eksak
// sehingga lembaran terpal SELALU +10 mm bersih DI ATAS punggung setiap busur (0 tembus busur-terpal!).
export function buildRollTarp(parent, { xMin, xMax, yBase, halfW, archH = 0.22, bowCount = 5, mats, name = 'rollTarp' }) {
  const g = new THREE.Group();
  g.name = name;
  const len = xMax - xMin;
  const xMid = (xMin + xMax) * 0.5;
  const bowRadius = 0.018;

  // SATU persamaan kurva bersama untuk busur dan terpal (R-SCALE-01!)
  const archZ = (u) => THREE.MathUtils.lerp(-halfW - 0.01, +halfW + 0.01, u);
  const bowCenterY = (u) => yBase + archH * Math.sin(u * PI);
  const sheetY = (u) => bowCenterY(u) + bowRadius + 0.012; // +12 mm bersih di atas puncak busur!

  // Busur penyangga terpal melengkung mengikuti bowCenterY(u) eksak (16 titik)
  const bowsG = new THREE.Group();
  for (let i = 0; i < bowCount; i++) {
    const bx = THREE.MathUtils.lerp(xMin + 0.16, xMax - 0.16, bowCount > 1 ? i / (bowCount - 1) : 0.5);
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      pts.push(new THREE.Vector3(bx, bowCenterY(u), archZ(u)));
    }
    bowsG.add(nm('tarpBow', tube(new THREE.CatmullRomCurve3(pts), bowRadius, M.darkSteel, 16, 6)));
  }
  mergeStaticByMaterial(bowsG, 'tarpBows');
  g.add(bowsG);

  // Lembaran terpal melengkung dinamis (16 segmen mengikuti sheetY(u) eksak -> 0 tembus busur!)
  const segsZ = 16;
  const positions = new Float32Array((segsZ + 1) * 2 * 3);
  const uvs = new Float32Array((segsZ + 1) * 2 * 2);
  const indices = [];
  for (let i = 0; i < segsZ; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = (i + 1) * 2;
    const d = c + 1;
    indices.push(a, b, d, a, d, c);
  }
  const sheetGeo = new THREE.BufferGeometry();
  sheetGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  sheetGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  sheetGeo.setIndex(indices);
  const sheetMesh = nm('tarpSheet', new THREE.Mesh(sheetGeo, mats.tarp));
  sheetMesh.castShadow = true;
  sheetMesh.receiveShadow = true;
  g.add(sheetMesh);

  // Batang pipa penggulung samping + engkol huruf-Z tersambung rapat + rel pengait tepi kanan (+Z)
  const rollTube = nm('tarpRollTube', cyl(0.052, 0.052, len + 0.14, M.steel, 10));
  rollTube.rotation.z = PI / 2;
  g.add(rollTube);

  const crankG = pivot('tarpCrankHandle', 0, 0, 0);
  const cSt = new THREE.Group();
  cSt.add(pipeBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.14, 0, 0), 0.020, M.darkSteel, 'tarpCrankStub', 6));
  cSt.add(pipeBetween(new THREE.Vector3(-0.14, 0, 0), new THREE.Vector3(-0.14, -0.32, 0), 0.020, M.darkSteel, 'tarpCrankArm', 6));
  cSt.add(pipeBetween(new THREE.Vector3(-0.14, -0.32, 0), new THREE.Vector3(-0.28, -0.32, 0), 0.022, M.rubber, 'tarpCrankGrip', 6));
  mergeStaticByMaterial(cSt, 'tarpCrankHandle');
  crankG.add(cSt);
  g.add(crankG);

  g.add(nm('tarpLatchRail', at(rbox(len - 0.12, 0.045, 0.055, M.darkSteel, BEVEL_PRESET.plate), xMid, yBase - 0.01, +halfW + 0.03)));

  const setOpen = (openFrac) => {
    const t = THREE.MathUtils.clamp(openFrac, 0, 1);
    const coverU = 1.0 - t * 0.94;
    const pos = sheetGeo.attributes.position;
    const uv = sheetGeo.attributes.uv;
    for (let i = 0; i <= segsZ; i++) {
      const frac = i / segsZ;
      const u = frac * coverU;
      const y = sheetY(u);
      const z = archZ(u);
      pos.setXYZ(i * 2, xMin + 0.04, y, z);
      pos.setXYZ(i * 2 + 1, xMax - 0.04, y, z);
      uv.setXY(i * 2, 0, frac);
      uv.setXY(i * 2 + 1, len * 0.5, frac);
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    sheetGeo.computeVertexNormals();
    sheetGeo.computeBoundingBox();

    const edgeY = sheetY(coverU);
    const edgeZ = archZ(coverU);
    rollTube.position.set(xMid, edgeY + 0.025, edgeZ);
    const rollRScale = THREE.MathUtils.lerp(0.85, 1.50, t);
    rollTube.scale.set(rollRScale, 1, rollRScale);
    crankG.position.set(xMin - 0.07, edgeY + 0.025, edgeZ);
  };

  setOpen(0.85);
  parent.add(g);
  return { group: g, setOpen, bowCenterY, sheetY, bowRadius };
}
