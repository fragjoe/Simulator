// Helper rangka dinding samping 1-bagian berlubang jendela, celah pintu bebas tabrak list/roda,
// kabin berongga dalam ber-wheelhouse (0 tabrak ban), & proporsi kursi manusiawi (📐 REF-046).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, extrude, tube, pipeBetween,
  BEVEL_PRESET, at, nm, arcSeg,
} from '../../../core/helpers.js';

const PI = Math.PI;

export function roundedPolyPath(pts, r, asHole = false) {
  const n = pts.length;
  const p = asHole ? new THREE.Path() : new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n], curr = pts[i], next = pts[(i + 1) % n];
    const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0], v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1, l2 = Math.hypot(v2x, v2y) || 1;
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

export function insetConvexCCW(pts, dist) {
  const n = pts.length;
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    lines.push({ x: a[0] - (dy / len) * dist, y: a[1] + (dx / len) * dist, dx, dy });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const l1 = lines[(i - 1 + n) % n], l2 = lines[i];
    const det = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(det) < 1e-6) out.push([l2.x, l2.y]);
    else {
      const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / det;
      out.push([l1.x + t * l1.dx, l1.y + t * l1.dy]);
    }
  }
  return out;
}

export function roundedRectPath(w, h, r, asHole = false) {
  const hw = w * 0.5, hh = h * 0.5;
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

export function buildWindowFrame(outerW, outerH, frameT, depth, outerR, mat) {
  const s = roundedRectPath(outerW, outerH, outerR, false);
  const innerR = Math.max(0.012, outerR - frameT * 0.65);
  s.holes.push(roundedRectPath(Math.max(0.08, outerW - frameT * 2), Math.max(0.08, outerH - frameT * 2), innerR, true));
  const m = extrude(s, depth, mat, { bevel: 0.006, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -depth * 0.5);
  return m;
}

export function buildSlopedSideWindow(outerPts, frameT, depth, outerR, { matFrame, matGlass }) {
  const innerPts = insetConvexCCW(outerPts, frameT);
  const innerR = Math.max(0.012, outerR - frameT * 0.65);
  const frameShape = roundedPolyPath(outerPts, outerR, false);
  frameShape.holes.push(roundedPolyPath(innerPts, innerR, true));
  const frameMesh = extrude(frameShape, depth, matFrame, { bevel: 0.005, curveSegments: 8, bevelSegments: 1 });
  frameMesh.geometry.translate(0, 0, -depth * 0.5);

  const glassMesh = extrude(
    roundedPolyPath(insetConvexCCW(outerPts, frameT * 0.85), innerR, false),
    0.014,
    matGlass,
    { bevel: 0, curveSegments: 8, bevelSegments: 1 },
  );
  glassMesh.geometry.translate(0, 0, -0.007);
  return { frameMesh, glassMesh };
}

export function addSeamlessSideShell(staticG, glassG, {
  makeOuterShape, windows, hw, wallT = 0.11, bevel = 0.022,
  sides = [-1, +1], matBody, matGlass, name = 'cabSideShell', winPrefix = 'sideWin',
}) {
  for (const sz of sides) {
    const s = makeOuterShape(sz);
    const sideWins = typeof windows === 'function' ? windows(sz) : windows;
    for (const w of sideWins) {
      if (w.asHole !== false) {
        s.holes.push(roundedPolyPath([...w.pts].reverse(), w.r ?? 0.032, true));
      }
    }
    const mesh = extrude(s, wallT, matBody, { bevel, curveSegments: 8, bevelSegments: 2 });
    mesh.geometry.translate(0, 0, sz > 0 ? hw - wallT : -hw);
    staticG.add(nm(name, mesh));

    const winZ = sz * (hw - wallT * 0.45);
    for (const w of sideWins) {
      if (w.noGlass) continue;
      const built = buildSlopedSideWindow(w.pts, w.frameT ?? 0.034, wallT * 0.72, w.r ?? 0.032, {
        matFrame: M.rubber,
        matGlass: w.solidMat ?? matGlass,
      });
      staticG.add(nm(`${winPrefix}Frame`, at(built.frameMesh, 0, 0, winZ)));
      (w.solidMat ? staticG : glassG).add(nm(`${winPrefix}Glass`, at(built.glassMesh, 0, 0, winZ)));
    }
  }
}

// Garis celah pintu halus menempel rata di permukaan samping (bebas lengkung roda & bebas list).
export function addDoorOutline(staticG, { x0, x1, y0, y1, hw, sides = [-1, +1], wheelArch = null, name = 'doorSeam' }) {
  const t = 0.010, d = 0.008;
  const archTopAt = (x) => {
    if (!wheelArch) return y0;
    const dx = x - wheelArch.ax;
    const r = wheelArch.r + 0.025;
    if (Math.abs(dx) >= r) return y0;
    return Math.max(y0, wheelArch.cy + Math.sqrt(r * r - dx * dx));
  };
  for (const sz of sides) {
    const z = sz * (hw + 0.005); // duduk rapat di kulit luar bodi (tidak menabrak list yang terpotong di x0/x1!)
    const y0Back = archTopAt(x0);
    if (y1 - y0Back > 0.06) {
      staticG.add(nm(name, at(rbox(t, y1 - y0Back, d, M.darkSteel, { bevel: 0 }), x0, (y0Back + y1) * 0.5, z)));
    }
    const y0Front = archTopAt(x1);
    if (y1 - y0Front > 0.06) {
      staticG.add(nm(name, at(rbox(t, y1 - y0Front, d, M.darkSteel, { bevel: 0 }), x1, (y0Front + y1) * 0.5, z)));
    }
    if (!wheelArch) {
      staticG.add(nm(name, at(rbox(x1 - x0 - 0.012, t, d, M.darkSteel, { bevel: 0 }), (x0 + x1) * 0.5, y0, z)));
    }
  }
}

// Strip/list samping OTOMATIS terpotong bersih di setiap garis celah pintu (cutXs) sehingga 0 tabrakan & 0 z-fighting!
export function addSideStripe(staticG, { x0, x1, y, h, hw, mat, name = 'safetyStripe', sides = [-1, +1], cutXs = [], cutGap = 0.028 }) {
  const half = cutGap * 0.5;
  const cuts = [...cutXs].filter((c) => c >= x0 - half && c <= x1 + half).sort((a, b) => a - b);
  const segs = [];
  let cur = x0;
  for (const c of cuts) {
    const end = Math.min(x1, c - half);
    if (end - cur > 0.04) segs.push([cur, end]);
    cur = Math.max(cur, c + half);
  }
  if (x1 - cur > 0.04) segs.push([cur, x1]);
  for (const [sx0, sx1] of segs) {
    const len = sx1 - sx0, midX = (sx0 + sx1) * 0.5;
    for (const sz of sides) {
      staticG.add(nm(name, at(rbox(len, h, 0.015, mat, { bevel: 0 }), midX, y, sz * (hw + 0.009))));
    }
  }
}

// Interior kabin BERONGGA DALAM seperti WL:
// - Mendukung zona wheelhouse (floorFullX0..floorFullX1 lebar penuh; di atas gandar menyempit di antara roda -> 0 tabrak ban!)
// - Tata letak kursi proporsional terhadap setir, jendela, ambang kaca & ruang kepala (R-DETAIL-01).
export function buildDeepCabinInterior(staticG, cfg, mats) {
  const {
    x0, x1, floorY, beltY, roofBotY, cabW, wallT = 0.11,
    narrowW = 0.72, floorFullX0 = x0, floorFullX1 = x1,
    firewallNarrow = false, seats = [],
  } = cfg;
  const intW = cabW - wallT * 2 + 0.02;
  const len = Math.max(0.65, x1 - x0);
  const midX = (x0 + x1) * 0.5;

  // 1. Lantai kabin dalam: lebar penuh di antara gandar, menyempit di lorong tengah bila melewati ruang roda!
  const fx0 = Math.max(x0, floorFullX0);
  const fx1 = Math.min(x1, floorFullX1);
  if (fx1 - fx0 > 0.10) {
    staticG.add(nm('cabFloorPan', at(rbox(fx1 - fx0, 0.055, intW, mats.cabInterior, { bevel: 0.004, seg: 1 }), (fx0 + fx1) * 0.5, floorY, 0)));
  }
  if (fx0 - x0 > 0.08) {
    staticG.add(nm('cabFloorRearAisle', at(rbox(fx0 - x0 + 0.04, 0.055, narrowW, mats.cabInterior, { bevel: 0.004, seg: 1 }), (x0 + fx0) * 0.5, floorY, 0)));
  }
  if (x1 - fx1 > 0.08) {
    staticG.add(nm('cabFloorFrontAisle', at(rbox(x1 - fx1 + 0.04, 0.055, narrowW, mats.cabInterior, { bevel: 0.004, seg: 1 }), (fx1 + x1) * 0.5, floorY, 0)));
  }

  // Firewall depan (menyempit di bawah bila ban depan ada di bawah dasbor agar 0 tabrak ban belok ±35°!)
  const fwW = firewallNarrow ? narrowW : intW;
  staticG.add(nm('cabFirewall', at(rbox(0.08, beltY - floorY + 0.02, fwW, mats.cabInterior, BEVEL_PRESET.plate), x1 - 0.04, (floorY + beltY) * 0.5, 0)));
  if (firewallNarrow) {
    staticG.add(nm('cabFirewallUpper', at(rbox(0.08, Math.max(0.24, beltY - 0.84), intW, mats.cabInterior, BEVEL_PRESET.plate), x1 - 0.04, (0.84 + beltY) * 0.5, 0)));
  }
  if (roofBotY) {
    staticG.add(nm('cabHeadliner', at(rbox(Math.max(0.5, len - 0.24), 0.032, intW - 0.04, mats.cabInterior, { bevel: 0.003, seg: 1 }), midX - 0.08, roofBotY - 0.01, 0)));
  }

  // 2. Dasbor menggantung + konsol tengah + kolom setir RHD turun ke lantai
  const dashX = x1 - 0.22;
  const dashTopY = beltY + 0.02;
  const dashH = 0.20;
  staticG.add(nm('cabDashboard', at(rbox(0.34, dashH, intW - 0.02, mats.cabInterior, BEVEL_PRESET.plate), dashX, dashTopY - dashH * 0.5, 0)));
  const consH = Math.max(0.20, beltY - floorY - 0.22);
  staticG.add(nm('cabCenterConsole', at(rbox(0.42, consH, 0.22, M.darkSteel, BEVEL_PRESET.plate), dashX - 0.22, floorY + consH * 0.5 + 0.02, 0)));

  const driverZ = (intW * 0.5) * 0.52; // 📐 setir kanan Indonesia (RHD)
  const steerBaseZ = firewallNarrow ? Math.min(driverZ, narrowW * 0.42) : driverZ;
  staticG.add(nm('cabGaugeHood', at(rbox(0.20, 0.085, 0.36, M.darkSteel, BEVEL_PRESET.plate), dashX + 0.01, dashTopY + 0.04, driverZ)));
  staticG.add(pipeBetween(
    new THREE.Vector3(x1 - 0.14, Math.max(floorY + 0.06, firewallNarrow ? 0.84 : floorY + 0.06), steerBaseZ),
    new THREE.Vector3(dashX - 0.24, dashTopY + 0.06, driverZ),
    0.024, M.darkSteel, 'cabSteeringColumn',
  ));
  const stWheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 10, arcSeg(0.15)), M.rubber);
  stWheel.position.set(dashX - 0.25, dashTopY + 0.06, driverZ);
  stWheel.rotation.y = PI * 0.5;
  stWheel.rotation.z = -0.44;
  staticG.add(nm('cabSteeringWheel', stWheel));
  staticG.add(pipeBetween(
    new THREE.Vector3(dashX - 0.28, floorY + 0.22, 0),
    new THREE.Vector3(dashX - 0.34, beltY - 0.08, 0),
    0.011, M.steel, 'cabGearShifter',
  ));
  staticG.add(nm('cabGearKnob', at(new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), M.rubber), dashX - 0.34, beltY - 0.07, 0)));

  if (roofBotY) {
    staticG.add(pipeBetween(new THREE.Vector3(x1 - 0.34, roofBotY - 0.01, 0), new THREE.Vector3(x1 - 0.34, roofBotY - 0.095, 0), 0.008, M.darkSteel, 'interiorMirrorStalk'));
    staticG.add(nm('interiorMirror', at(rbox(0.03, 0.048, 0.17, M.darkSteel, BEVEL_PRESET.plate), x1 - 0.35, roofBotY - 0.11, 0)));
  }

  // 3. Kursi proporsional per baris (bisa atur x, baseY, floorBaseY, & bench/bucket secara presisi!)
  const maxHeadY = (roofBotY ?? (beltY + 0.72)) - 0.16;
  for (const s of seats) {
    const sx = s.x;
    const fY = s.floorY ?? floorY;
    const seatBaseY = s.baseY ?? Math.min(beltY - 0.16, fY + 0.34);
    const pedH = Math.max(0.14, seatBaseY - fY);
    const seatBackH = Math.min(0.54, Math.max(0.36, maxHeadY - seatBaseY - 0.17));

    if (s.bench) {
      const bw = s.width ?? (intW - 0.16);
      const legZ = Math.min(bw * 0.34, narrowW * 0.44);
      for (const lz of [-legZ, +legZ]) {
        staticG.add(nm('cabSeatPedestal', at(rbox(0.28, pedH, 0.075, M.darkSteel, BEVEL_PRESET.plate), sx + 0.04, fY + pedH * 0.5, lz)));
      }
      staticG.add(nm('cabSeatBench', at(rbox(0.42, 0.095, bw, M.rubber, BEVEL_PRESET.plate), sx + 0.06, seatBaseY, 0)));
      const back = rbox(0.095, seatBackH, bw - 0.02, M.rubber, BEVEL_PRESET.plate);
      back.position.set(sx - 0.11, seatBaseY + 0.04 + seatBackH * 0.5, 0);
      back.rotation.z = 0.14;
      staticG.add(nm('cabSeatBenchBack', back));
      const hzs = bw > 1.15 ? [-driverZ, 0, +driverZ] : [-bw * 0.28, +bw * 0.28];
      for (const hz of hzs) {
        staticG.add(nm('cabSeatHeadrest', at(rbox(0.075, 0.12, 0.21, M.darkSteel, BEVEL_PRESET.plate), sx - 0.15, seatBaseY + 0.05 + seatBackH + 0.065, hz)));
      }
    } else {
      const zList = s.zs ?? [-driverZ, +driverZ];
      for (const seatZ of zList) {
        staticG.add(nm('cabSeatPedestal', at(cyl(0.13, 0.16, pedH, M.darkSteel), sx + 0.04, fY + pedH * 0.5, seatZ)));
        staticG.add(nm('cabSeatBase', at(rbox(0.44, 0.10, 0.44, M.rubber, BEVEL_PRESET.plate), sx + 0.06, seatBaseY, seatZ)));
        const back = rbox(0.10, seatBackH, 0.42, M.rubber, BEVEL_PRESET.plate);
        back.position.set(sx - 0.11, seatBaseY + 0.04 + seatBackH * 0.5, seatZ);
        back.rotation.z = 0.14;
        staticG.add(nm('cabSeatBack', back));
        staticG.add(nm('cabSeatHeadrest', at(rbox(0.075, 0.125, 0.22, M.darkSteel, BEVEL_PRESET.plate), sx - 0.15, seatBaseY + 0.05 + seatBackH + 0.07, seatZ)));
        for (const az of [-0.23, +0.23]) {
          staticG.add(nm('cabSeatArmrest', at(rbox(0.30, 0.05, 0.055, M.darkSteel, BEVEL_PRESET.plate), sx + 0.03, seatBaseY + 0.20, seatZ + az)));
        }
      }
    }
  }
}

export function buildSideMirrors(staticG, { x, y, hw, tall = false }) {
  for (const sz of [-1, +1]) {
    const baseZ = sz * (hw - 0.02);
    const outZ = sz * (hw + (tall ? 0.19 : 0.15));
    staticG.add(nm('mirrorMount', at(rbox(0.075, 0.075, 0.06, M.darkSteel, BEVEL_PRESET.plate), x, y, baseZ)));
    staticG.add(pipeBetween(new THREE.Vector3(x, y, baseZ), new THREE.Vector3(x, y + (tall ? 0.04 : 0.03), outZ), 0.012, M.darkSteel, 'mirrorArm'));
    if (tall) {
      staticG.add(nm('mirrorUpperMount', at(rbox(0.07, 0.07, 0.06, M.darkSteel, BEVEL_PRESET.plate), x, y + 0.28, baseZ)));
      staticG.add(pipeBetween(new THREE.Vector3(x, y + 0.28, baseZ), new THREE.Vector3(x, y + 0.24, outZ), 0.011, M.darkSteel, 'mirrorArm'));
      staticG.add(nm('mirrorHousing', at(rbox(0.055, 0.29, 0.14, M.darkSteel, BEVEL_PRESET.plate), x - 0.01, y + 0.14, outZ)));
      staticG.add(nm('mirrorGlass', at(rbox(0.012, 0.24, 0.11, M.steel, { bevel: 0.002, seg: 1 }), x - 0.04, y + 0.14, outZ)));
    } else {
      staticG.add(nm('mirrorHousing', at(rbox(0.075, 0.125, 0.165, M.darkSteel, BEVEL_PRESET.plate), x - 0.01, y + 0.04, outZ + sz * 0.025)));
      staticG.add(nm('mirrorGlass', at(rbox(0.012, 0.095, 0.13, M.steel, { bevel: 0.002, seg: 1 }), x - 0.05, y + 0.04, outZ + sz * 0.025)));
    }
  }
}

export function buildWindshieldWipers(wsGroup, wsW, wsH, frontX = 0.028) {
  for (const wz of [-wsW * 0.28, +wsW * 0.08]) {
    const pShaft = cyl(0.013, 0.015, 0.036, M.darkSteel);
    pShaft.rotation.z = PI / 2;
    wsGroup.add(nm('wiperPivot', at(pShaft, frontX, -wsH * 0.5 - 0.016, wz)));
    wsGroup.add(pipeBetween(new THREE.Vector3(frontX + 0.014, -wsH * 0.5 - 0.016, wz), new THREE.Vector3(frontX + 0.014, -wsH * 0.37, wz + 0.24), 0.0065, M.darkSteel, 'wiperArm'));
    wsGroup.add(pipeBetween(new THREE.Vector3(frontX + 0.011, -wsH * 0.39, wz + 0.09), new THREE.Vector3(frontX + 0.011, -wsH * 0.35, wz + 0.42), 0.0085, M.rubber, 'wiperBlade'));
  }
}

export function buildRoofLightbar(staticG, lightParent, { x, yBase, width = 1.05, mode = 'amber', singleBeacon = false }, mats) {
  if (singleBeacon) {
    staticG.add(nm('roofBeaconBase', at(cyl(0.08, 0.092, 0.055, M.darkSteel), x, yBase + 0.02, 0)));
    const domeMat = mode === 'redBlue' ? mats.redStrobe : mats.amberStrobe;
    lightParent.add(nm('roofBeaconDome', at(cyl(0.066, 0.072, 0.11, domeMat), x, yBase + 0.09, 0)));
    return;
  }
  for (const sz of [-1, +1]) {
    staticG.add(nm('lightbarFoot', at(rbox(0.14, 0.065, 0.08, M.darkSteel, BEVEL_PRESET.plate), x, yBase + 0.02, sz * (width * 0.42))));
  }
  staticG.add(nm('lightbarBase', at(rbox(0.22, 0.036, width + 0.02, M.darkSteel, BEVEL_PRESET.plate), x, yBase + 0.058, 0)));
  staticG.add(nm('lightbarCenter', at(rbox(0.20, 0.072, width * 0.22, M.steel, BEVEL_PRESET.plate), x, yBase + 0.105, 0)));
  const leftMat = mode === 'redBlue' ? mats.redStrobe : mode === 'blueAmber' ? mats.blueStrobe : mats.amberStrobe;
  const rightMat = mode === 'redBlue' ? mats.blueStrobe : mats.amberStrobe;
  const lensW = width * 0.36;
  lightParent.add(nm('lightbarLensLeft', at(rbox(0.20, 0.072, lensW, leftMat, BEVEL_PRESET.plate), x, yBase + 0.105, -width * 0.305)));
  lightParent.add(nm('lightbarLensRight', at(rbox(0.20, 0.072, lensW, rightMat, BEVEL_PRESET.plate), x, yBase + 0.105, +width * 0.305)));
}

export function buildWheelArchFlares(staticG, axles, archCy, archR, hw, bodyBotY, dualRear = false) {
  const aStart = PI - Math.asin(THREE.MathUtils.clamp((bodyBotY - archCy) / archR, -0.92, 0.92)) - 0.08;
  const aEnd = Math.asin(THREE.MathUtils.clamp((bodyBotY - archCy) / archR, -0.92, 0.92)) + 0.08;
  for (const ax of axles) {
    // ❓ Pelapis gelap di belakang roda, masuk ke arah sasis agar ban bebas berbelok.
    const liner = new THREE.Shape();
    liner.absarc(ax, archCy, archR + 0.012, 0, PI, false);
    liner.closePath();
    for (const sz of [-1, +1]) {
      const shell = extrude(liner, 0.022, M.rubber, { bevel: 0, curveSegments: 18 });
      staticG.add(nm('archLiner', at(shell, 0, 0, sz * (hw - (dualRear && ax < 0 ? 0.62 : 0.51)) - 0.011)));
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const a = THREE.MathUtils.lerp(aStart, aEnd, i / 10);
        const yPt = Math.max(bodyBotY + 0.03, archCy + Math.sin(a) * (archR + 0.008));
        pts.push(new THREE.Vector3(ax + Math.cos(a) * (archR + 0.008), yPt, sz * (hw + 0.004)));
      }
      staticG.add(nm('wheelArchFlare', tube(new THREE.CatmullRomCurve3(pts), 0.025, M.rubber, 12)));
    }
  }
}

// ❓ Asumsi desain orisinal. Koordinat panel di muka mobil berupa [z, y].
// Ujung lampu ikut lekukan kap sewaktu shapeBody membentuk seluruh kabin.
export function buildFrontFascia(staticG, lightParent, { xFront, yBot, yTop, bodyW, bumperH, style }, mats) {
  const hw = bodyW / 2;
  const suv = style === 'suv', pickup = style === 'pickup';
  const truck = style === 'fireRescue' || style === 'sweeper';
  function panel(name, points, front, depth, mat, group = staticG) {
    const shape = roundedPolyPath(points.map(([z,y]) => [-z,y]), 0.036);
    const m = extrude(shape, depth, mat, { bevel: 0, curveSegments: 2 });
    m.rotation.y = PI / 2;
    group.add(nm(name, at(m, xFront + front - depth, 0, 0)));
  }
  const bottom = yBot + bumperH * 0.9;
  const top = yTop - 0.055;
  const h = top - bottom;
  const w = hw * (suv ? 0.49 : pickup ? 0.52 : truck ? 0.46 : 0.42);
  const foot = w * (suv ? 0.72 : pickup ? 0.94 : truck ? 0.86 : 1.13);
  const bumperY = yBot + bumperH * 0.44;
  staticG.add(nm('frontBumper', at(rbox(0.15, bumperH, bodyW + 0.03, mats.body, { bevel: 0.055 }), xFront + 0.02, bumperY, 0)));
  panel('frontLowerIntake', [[-0.57,yBot+0.02],[0.57,yBot+0.02],[0.44,bottom-0.025],[-0.44,bottom-0.025]], 0.099, 0.034, M.rubber);
  staticG.add(nm('frontLicensePlate', at(rbox(0.018, 0.095, 0.38, M.steel, BEVEL_PRESET.plate), xFront + 0.105, bumperY, 0)));
  function grille(pad) {
    return [[-foot-pad,bottom-pad],[foot+pad,bottom-pad],[w+pad,top-h*0.24],[w-0.045+pad,top+pad],[-w+0.045-pad,top+pad],[-w-pad,top-h*0.24]];
  }
  panel('frontGrilleFrame', grille(0.025), 0.033, 0.052, pickup ? M.castIron : M.steel);
  panel('frontGrilleRecess', grille(0), 0.041, 0.016, mats.cabInterior);
  const rows = pickup ? 2 : truck ? 4 : 3;
  for (let i = 1; i <= rows; i++) {
    const t = i/(rows+1);
    const span = THREE.MathUtils.lerp(foot,w,t) - 0.04;
    staticG.add(nm('frontGrilleSlat', at(rbox(0.026, pickup ? 0.048 : 0.018, span*2, pickup ? M.steel : M.castIron, BEVEL_PRESET.plate), xFront + 0.045, bottom+t*h, 0)));
  }
  staticG.add(nm('frontEmblem', at(rbox(0.024, 0.07, 0.115, M.steel, BEVEL_PRESET.plate), xFront+0.063, bottom+h*0.55, 0)));
  for (const side of [-1,1]) {
    const z0 = w+0.015, z1 = hw-0.045;
    const y = truck ? bottom+0.23 : top-0.045;
    const rise = suv ? 0.061 : truck ? 0.012 : 0.038;
    const drop = pickup || truck ? 0.18 : 0.105;
    const lens = (name, points, front, mat, group) => panel(name,
      points.map(([u,v]) => [side*(z0+u*(z1-z0)), y+rise*u+v]), front + 0.016, group ? 0.022 : 0.05, mat, group);
    lens('headlampHousing', [[0,0.04],[1,0.04],[0.92,-drop],[0.24,-drop],[0,-0.045]], 0.032, M.rubber);
    lens('headlampLens', [[0.04,0.02],[0.93,0.02],[0.86,-0.025],[0.31,-0.035],[0.21,-drop+0.035]], 0.048, mats.headlamp, lightParent);
    lens('frontTurnSignal', [[0.73,-0.047],[0.9,-0.047],[0.86,-drop+0.016],[0.72,-drop+0.016]], 0.049, mats.amberLight, lightParent);
    const z = side*(hw-0.205);
    staticG.add(nm('fogLampTrim', at(rbox(0.048,0.127,0.216,M.rubber,{bevel:0.02}),xFront+0.077,bumperY,z)));
    lightParent.add(nm('frontFogLamp', at(rbox(0.025,0.038,0.125,mats.headlamp,BEVEL_PRESET.plate),xFront+0.101,bumperY,z)));
  }
}

export function buildRearBumper(staticG, lightParent, { xBack, yBot, lampY, bodyW, bumperH = 0.22 }, mats) {
  const hw = bodyW * 0.5;
  const bumperY = yBot + bumperH * 0.44;
  staticG.add(nm('rearBumper', at(rbox(0.15, bumperH, bodyW + 0.03, M.darkSteel, BEVEL_PRESET.rubber), xBack - 0.025, bumperY, 0)));
  staticG.add(nm('rearBumperStep', at(rbox(0.10, 0.024, bodyW * 0.54, M.grating, { bevel: 0.003, seg: 1 }), xBack - 0.03, bumperY + bumperH * 0.5 + 0.008, 0)));
  staticG.add(nm('rearLicensePlate', at(rbox(0.018, 0.095, 0.38, M.steel, { bevel: 0.003, seg: 1 }), xBack - 0.105, bumperY, 0)));
  for (const sz of [-1, +1]) {
    const lz = sz * (hw - 0.20);
    staticG.add(nm('taillampHousing', at(rbox(0.05, 0.24, 0.17, M.castIron, BEVEL_PRESET.plate), xBack - 0.005, lampY, lz)));
    lightParent.add(nm('taillampLens', at(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, 0.12), mats.taillamp), xBack - 0.034, lampY + 0.05, lz)));
    lightParent.add(nm('rearTurnSignal', at(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.05, 0.12), mats.amberLight), xBack - 0.034, lampY - 0.035, lz)));
    lightParent.add(nm('rearReverseLamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.04, 0.12), mats.headlamp), xBack - 0.034, lampY - 0.085, lz)));
  }
}
