/* ============================================================================
 * SUBMODUL — Kotak Boot, Kaki Saluran Kembar Berlubang Fisik, Panel NFPA 61,
 *            Tudung Kepala & Unit Penggerak (Motor + Gearbox + Belt Guard)
 * Bucket Elevator (`E`)
 * ----------------------------------------------------------------------------
 * Sumber: 📐 REF-017 (Bühler RGEL/AHEL, AGI Sweet/Chief Agri, NFPA 61)
 *         👤 Kaca intip & pintu inspeksi berlubang fisik di sisi +Z (R-MESH-01)
 * ============================================================================ */
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  extrude,
  pipeBetween,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

/**
 * Bangun 1 dinding depan (+Z) berlubang fisik mengelilingi daftar bukaan
 * `openings` ({ yMin, yMax, halfW }) agar kaca intip & pintu inspeksi tembus nyata.
 */
function addPerforatedFrontWall(group, legCx, yStart, yEnd, legW, zFace, wallT, openings, mat) {
  const halfLegW = legW / 2;
  const sorted = [...openings]
    .filter((o) => o.yMax > yStart && o.yMin < yEnd)
    .sort((a, b) => a.yMin - b.yMin);

  let cursorY = yStart;
  for (const op of sorted) {
    const oy0 = Math.max(yStart, op.yMin);
    const oy1 = Math.min(yEnd, op.yMax);
    if (oy0 > cursorY + 0.005) {
      const h = oy0 - cursorY;
      const solid = rbox(legW, h, wallT, mat, 0.005);
      solid.position.set(legCx, cursorY + h / 2, zFace - wallT / 2);
      group.add(solid);
    }
    const opH = oy1 - oy0;
    if (opH > 0.005) {
      const sideW = halfLegW - op.halfW;
      if (sideW > 0.005) {
        for (const s of [-1, 1]) {
          const strip = rbox(sideW, opH, wallT, mat, 0.004);
          strip.position.set(
            legCx + s * (op.halfW + sideW / 2),
            oy0 + opH / 2,
            zFace - wallT / 2
          );
          group.add(strip);
        }
      }
    }
    cursorY = Math.max(cursorY, oy1);
  }
  if (cursorY < yEnd - 0.005) {
    const h = yEnd - cursorY;
    const solid = rbox(legW, h, wallT, mat, 0.005);
    solid.position.set(legCx, cursorY + h / 2, zFace - wallT / 2);
    group.add(solid);
  }
}

/**
 * Bangun bingkai kaca intip + gasket karet + kaca transparan di sisi +Z.
 */
function addSightWindow(frameGroup, glassGroup, cx, cy, zFace, w, h, matGlass) {
  const frameT = 0.036;
  const frameD = 0.032;
  // Bingkai 4 sisi + gasket karet
  for (const sy of [-1, 1]) {
    const bar = rbox(w + frameT * 2, frameT, frameD, M.darkSteel, 0.006);
    bar.position.set(cx, cy + sy * (h / 2 + frameT / 2), zFace + frameD / 2 - 0.004);
    frameGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = rbox(frameT, h, frameD, M.darkSteel, 0.006);
    bar.position.set(cx + sx * (w / 2 + frameT / 2), cy, zFace + frameD / 2 - 0.004);
    frameGroup.add(bar);
  }
  // 4 baut sudut bingkai
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const bolt = cyl(0.009, 0.009, 0.02, M.steel, 6);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(cx + sx * (w / 2 + frameT * 0.5), cy + sy * (h / 2 + frameT * 0.5), zFace + frameD);
      frameGroup.add(bolt);
    }
  }
  // Kaca intip tipis transparan tepat di bidang lubang
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w + 0.008, h + 0.008, 0.008), matGlass);
  pane.position.set(cx, cy, zFace + 0.008);
  pane.name = 'sightWindowGlass';
  glassGroup.add(pane);
}

/**
 * Bangun panel pelepas ledakan NFPA 61 ber-tudung pengarah di sisi -Z.
 */
function addExplosionVent(group, cx, cy, zFace) {
  const w = 0.42;
  const h = 0.52;
  // Bingkai baut baja
  const frame = rbox(w + 0.07, h + 0.07, 0.035, M.darkSteel, 0.006);
  frame.position.set(cx, cy, zFace - 0.018);
  group.add(frame);

  // Membran kuning keselamatan
  const membrane = rbox(w, h, 0.022, M.safetyYel, 0.005);
  membrane.position.set(cx, cy, zFace - 0.034);
  group.add(membrane);

  // Tudung pengarah miring (vent deflector hood) mengarah ke luar -Z & sedikit ke atas
  const hoodTop = rbox(w + 0.08, 0.025, 0.22, M.darkSteel, 0.005);
  hoodTop.position.set(cx, cy + h / 2 + 0.01, zFace - 0.12);
  hoodTop.rotation.x = 0.22;
  group.add(hoodTop);
  for (const sx of [-1, 1]) {
    const side = rbox(0.022, h + 0.02, 0.18, M.darkSteel, 0.004);
    side.position.set(cx + sx * (w / 2 + 0.03), cy, zFace - 0.10);
    group.add(side);
  }
}

/**
 * Bangun kotak boot, corong masuk bootIn, kaki saluran kembar berlubang fisik,
 * panel NFPA 61, tudung kepala lengkung, dan unit penggerak motor + gearbox.
 */
export function buildElevatorCasing(spec, mats) {
  const { bodyMat, glassMat, beaconMat } = mats;
  const root = new THREE.Group();
  root.name = 'elevatorCasingRoot';

  const bootBottomY = spec.bootBottomY; // 0.29 m (duduk rapat di atas bootPedestal)
  const bootTopY = spec.bootTopY;       // 2.20 m
  const headBaseY = spec.headBaseY;
  const headShaftY = spec.headShaftY;
  const legCx = spec.legCenterX;        // 0.45 m
  const legW = spec.legW;               // 0.54 m
  const legD = spec.legD;               // 0.68 m
  const wallT = spec.wallT;             // 0.025 m
  const halfD = legD / 2;               // 0.34 m

  // =========================================================================
  // 1. KOTAK BOOT BAWAH & CORONG MASUK (`bootSection` & `bootInlet`)
  // =========================================================================
  const bootGroup = new THREE.Group();
  bootGroup.name = 'bootSection';

  const bootW = spec.legOuterX * 2 + 0.16; // ~1.60 m
  const bootD = legD + 0.08;               // 0.76 m
  const bootH = bootTopY - bootBottomY;
  const bootMidY = bootBottomY + bootH / 2;
  const bootHalfW = bootW / 2;
  const bootHalfD = bootD / 2;

  // Pelat dasar & penutup atas boot (dengan bukaan di atas untuk kedua kaki)
  const bootFloor = rbox(bootW + 0.14, 0.05, bootD + 0.14, M.darkSteel, 0.01);
  bootFloor.position.set(0, bootBottomY + 0.025, 0);
  bootGroup.add(bootFloor);

  // Dinding samping +X dan -X (sisi -X punya lubang sambungan corong bootInlet)
  const wallRight = rbox(0.036, bootH, bootD, M.darkSteel, 0.008);
  wallRight.position.set(bootHalfW - 0.018, bootMidY, 0);
  bootGroup.add(wallRight);

  const wallLeft = rbox(0.036, bootH, bootD, M.darkSteel, 0.008);
  wallLeft.position.set(-bootHalfW + 0.018, bootMidY, 0);
  bootGroup.add(wallLeft);

  // Dinding depan (+Z) & belakang (-Z) boot dengan slot vertikal untuk poros take-up
  for (const sz of [-1, 1]) {
    const zPos = sz * (bootHalfD - 0.018);
    // Panel atas & bawah slot take-up
    const panelTop = rbox(bootW, bootTopY - 1.24, 0.036, M.darkSteel, 0.008);
    panelTop.position.set(0, 1.24 + (bootTopY - 1.24) / 2, zPos);
    bootGroup.add(panelTop);

    const panelBot = rbox(bootW, 0.50 - bootBottomY, 0.036, M.darkSteel, 0.008);
    panelBot.position.set(0, bootBottomY + (0.50 - bootBottomY) / 2, zPos);
    bootGroup.add(panelBot);

    // Panel kiri & kanan slot take-up (slot tengah x = -0.14..+0.14, y = 0.50..1.24)
    const sideW = bootHalfW - 0.14;
    for (const sx of [-1, 1]) {
      const pSide = rbox(sideW, 0.74, 0.036, M.darkSteel, 0.008);
      pSide.position.set(sx * (0.14 + sideW / 2), 0.87, zPos);
      bootGroup.add(pSide);
    }

    // Rel pemandu vertikal take-up & batang ulir pengencang (statis pada casing boot)
    for (const gx of [-0.17, 0.17]) {
      const guide = rbox(0.04, 0.92, 0.055, M.steel, 0.006);
      guide.position.set(gx, 0.88, sz * (bootHalfD + 0.025));
      bootGroup.add(guide);
    }
    const bridge = rbox(0.42, 0.05, 0.08, M.steel, 0.006);
    bridge.position.set(0, 1.36, sz * (bootHalfD + 0.035));
    bootGroup.add(bridge);

    const screw = cyl(0.018, 0.018, 0.72, M.steel, 10);
    screw.position.set(0, 1.18, sz * (bootHalfD + 0.045));
    bootGroup.add(screw);

    const wheel = cyl(0.065, 0.065, 0.025, M.safetyYel, 12);
    wheel.position.set(0, 1.54, sz * (bootHalfD + 0.045));
    bootGroup.add(wheel);
  }

  // Flens atas kotak boot tempat kaki saluran duduk
  const bootTopFlange = rbox(bootW + 0.10, 0.05, bootD + 0.10, M.darkSteel, 0.008);
  bootTopFlange.position.set(0, bootTopY - 0.025, 0);
  bootGroup.add(bootTopFlange);

  // Pintu pembersih (clean-out slide) di sisi +X bawah boot
  const cleanDoor = rbox(0.04, 0.42, 0.48, M.steel, 0.008);
  cleanDoor.position.set(bootHalfW + 0.02, bootBottomY + 0.30, 0);
  bootGroup.add(cleanDoor);

  // Corong terima `bootInlet` di sisi -X pada y = 1.20 m (pas dengan V Conveyor & S Silo)
  const inletX = spec.bootInPos.x; // -1.35
  const inletY = spec.bootInPos.y; // 1.20
  const chuteLen = Math.hypot(bootHalfW - Math.abs(inletX), inletY - 0.96);
  const chuteSlope = Math.atan2(inletY - 0.96, Math.abs(inletX) - bootHalfW);

  const chuteBody = rbox(chuteLen + 0.18, 0.42, 0.54, M.darkSteel, 0.008);
  chuteBody.position.set((inletX - bootHalfW) / 2, (inletY + 0.96) / 2, 0);
  chuteBody.rotation.z = -chuteSlope;
  bootGroup.add(chuteBody);

  // Flens & rok karet mulut masuk `bootIn` di (-1.35, 1.20, 0)
  const inFlange = rbox(0.05, 0.52, 0.64, M.steel, 0.008);
  inFlange.position.set(inletX, inletY, 0);
  bootGroup.add(inFlange);

  const inSkirt = rbox(0.09, 0.46, 0.58, M.rubber, 0.006);
  inSkirt.position.set(inletX - 0.04, inletY, 0);
  bootGroup.add(inSkirt);

  root.add(mergeStaticByMaterial(bootGroup, 'bootSection'));

  // =========================================================================
  // 2. KAKI SALURAN KEMBAR BERLUBANG FISIK (`elevatorLegs`) & KACA INTIP
  // =========================================================================
  const legsGroup = new THREE.Group();
  legsGroup.name = 'elevatorLegs';
  const glassGroup = new THREE.Group();
  glassGroup.name = 'sightWindowGlassGroup';

  const legH = headBaseY - bootTopY;
  const legMidY = bootTopY + legH / 2;

  for (const side of ['up', 'down']) {
    const cx = side === 'up' ? legCx : -legCx;
    // Dinding belakang (-Z) utuh
    const backW = rbox(legW, legH, wallT, bodyMat, 0.006);
    backW.position.set(cx, legMidY, -halfD + wallT / 2);
    legsGroup.add(backW);

    // Dinding kiri & kanan (X) utuh
    for (const sx of [-1, 1]) {
      const sideWall = rbox(wallT, legH, legD - wallT * 2, bodyMat, 0.005);
      sideWall.position.set(cx + sx * (legW / 2 - wallT / 2), legMidY, 0);
      legsGroup.add(sideWall);
    }

    // Kumpulkan bukaan fisik pada dinding depan (+Z) untuk kaki ini
    const openings = [];
    for (const sw of spec.sightWindows) {
      if (sw.leg === side) {
        openings.push({ yMin: sw.y - sw.h / 2, yMax: sw.y + sw.h / 2, halfW: sw.w / 2 });
        addSightWindow(legsGroup, glassGroup, cx, sw.y, halfD, sw.w, sw.h, glassMat);
      }
    }
    for (const ih of spec.inspectionHatches) {
      if (ih.leg === side) {
        openings.push({ yMin: ih.y - ih.h / 2, yMax: ih.y + ih.h / 2, halfW: ih.w / 2 });
        // Bingkai lubang pintu inspeksi di dinding +Z
        const ft = 0.032;
        for (const sy of [-1, 1]) {
          const fb = rbox(ih.w + ft * 2, ft, 0.035, M.darkSteel, 0.006);
          fb.position.set(cx, ih.y + sy * (ih.h / 2 + ft / 2), halfD + 0.014);
          legsGroup.add(fb);
        }
        for (const sx of [-1, 1]) {
          const fb = rbox(ft, ih.h, 0.035, M.darkSteel, 0.006);
          fb.position.set(cx + sx * (ih.w / 2 + ft / 2), ih.y, halfD + 0.014);
          legsGroup.add(fb);
        }
      }
    }

    // Dinding depan (+Z) berlubang fisik (`R-MESH-01`)
    addPerforatedFrontWall(legsGroup, cx, bootTopY, headBaseY, legW, halfD, wallT, openings, bodyMat);

    // Flens sambungan baut tiap 2.50 m sepanjang kaki saluran
    for (let fy = bootTopY + 2.50; fy < headBaseY - 0.50; fy += 2.50) {
      // Hindari menabrak bukaan kaca intip / pintu inspeksi
      const hitsOpening = openings.some((o) => fy > o.yMin - 0.14 && fy < o.yMax + 0.14);
      if (hitsOpening) continue;
      const flange = rbox(legW + 0.09, 0.045, legD + 0.09, M.steel, 0.006);
      flange.position.set(cx, fy, 0);
      legsGroup.add(flange);
    }
  }

  // Batang pengikat (cross-brace) antar-kaki saluran kembar tiap 3.0 m
  for (let cy = bootTopY + 1.8; cy < headBaseY - 1.0; cy += 3.0) {
    const bridge = rbox(spec.legCenterX * 2 - legW + 0.04, 0.07, 0.06, M.darkSteel, 0.006);
    bridge.position.set(0, cy, 0);
    legsGroup.add(bridge);
  }

  // Panel pelepas ledakan NFPA 61 di sisi -Z (belakang) upLeg tiap ~6.0 m
  for (let vy = bootTopY + 4.0; vy < headBaseY - 2.2; vy += 6.0) {
    addExplosionVent(legsGroup, legCx, vy, -halfD);
  }

  root.add(mergeStaticByMaterial(legsGroup, 'elevatorLegs'));

  // =========================================================================
  // 3. TUDUNG KEPALA LENGKUNG (`headHood`) & UNIT PENGGERAK (`driveAssembly`)
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.name = 'headHood';

  const hoodR = spec.headHoodR; // 0.80 m
  const hoodD = legD + 0.10;    // 0.78 m
  const hoodHalfD = hoodD / 2;
  const hoodLegH = headShaftY - headBaseY; // 0.55 m

  // Profil lengkung tudung kepala (extrude arah Z, ketebalan tipis di belakang + rim lengkung)
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-hoodR, -hoodLegH);
  hoodShape.lineTo(hoodR, -hoodLegH);
  hoodShape.lineTo(hoodR, 0);
  hoodShape.absarc(0, 0, hoodR, 0, Math.PI, false);
  hoodShape.closePath();

  // Dinding belakang tudung (-Z)
  const hoodBack = extrude(hoodShape, 0.032, bodyMat, 0.006);
  hoodBack.position.set(0, headShaftY, -hoodHalfD);
  headGroup.add(hoodBack);

  // Cincin lengkung keliling tudung (terbuka di bawah ke kaki saluran & sedikit di +X untuk corong buang)
  const ringShape = new THREE.Shape();
  ringShape.moveTo(-hoodR, -hoodLegH);
  ringShape.lineTo(-hoodR, 0);
  ringShape.absarc(0, 0, hoodR, Math.PI, 0, true);
  ringShape.lineTo(hoodR, -hoodLegH);
  ringShape.lineTo(hoodR - 0.036, -hoodLegH);
  ringShape.lineTo(hoodR - 0.036, 0);
  ringShape.absarc(0, 0, hoodR - 0.036, 0, Math.PI, false);
  ringShape.lineTo(-hoodR + 0.036, -hoodLegH);
  ringShape.closePath();

  const hoodShell = extrude(ringShape, hoodD, bodyMat, 0.008);
  hoodShell.position.set(0, headShaftY, -hoodHalfD);
  headGroup.add(hoodShell);

  // Dinding depan (+Z) tudung dengan lubang intip bundar fisik (radius 0.20 m di sudut +X/+Y)
  const frontShape = new THREE.Shape();
  frontShape.moveTo(-hoodR, -hoodLegH);
  frontShape.lineTo(hoodR, -hoodLegH);
  frontShape.lineTo(hoodR, 0);
  frontShape.absarc(0, 0, hoodR, 0, Math.PI, false);
  frontShape.closePath();

  const winCx = 0.28;
  const winCy = 0.26;
  const winR = 0.18;
  const winHole = new THREE.Path();
  winHole.absarc(winCx, winCy, winR, 0, Math.PI * 2, true);
  frontShape.holes.push(winHole);

  const hoodFront = extrude(frontShape, 0.032, bodyMat, 0.006);
  hoodFront.position.set(0, headShaftY, hoodHalfD - 0.032);
  headGroup.add(hoodFront);

  // Bingkai & kaca intip bundar pipi depan tudung kepala
  const winFrame = new THREE.Mesh(
    new THREE.TorusGeometry(winR + 0.015, 0.018, 10, 24),
    M.darkSteel
  );
  winFrame.position.set(winCx, headShaftY + winCy, hoodHalfD + 0.008);
  headGroup.add(winFrame);

  const headGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(winR, winR, 0.008, 20),
    glassMat
  );
  headGlass.rotation.x = Math.PI / 2;
  headGlass.position.set(winCx, headShaftY + winCy, hoodHalfD + 0.006);
  headGlass.name = 'headSightWindowGlass';
  glassGroup.add(headGlass);

  // Flens belah tengah (split-hood flange) & flens dasar tudung
  const splitFlange = rbox(hoodR * 2 + 0.14, 0.045, hoodD + 0.10, M.steel, 0.006);
  splitFlange.position.set(0, headShaftY, 0);
  headGroup.add(splitFlange);

  const baseFlange = rbox(hoodR * 2 + 0.12, 0.05, hoodD + 0.10, M.darkSteel, 0.008);
  baseFlange.position.set(0, headBaseY + 0.025, 0);
  headGroup.add(baseFlange);

  // Panel pelepas ledakan puncak di punggung tudung (-X/+Y)
  addExplosionVent(headGroup, -0.35, headShaftY + 0.10, -hoodHalfD);

  // Bantalan luar pillow block poros kepala di +Z dan -Z
  for (const sz of [-1, 1]) {
    const pbBase = rbox(0.32, 0.06, 0.18, M.darkSteel, 0.008);
    pbBase.position.set(0, headShaftY - 0.13, sz * (hoodHalfD + 0.10));
    headGroup.add(pbBase);

    const pbHousing = cyl(0.11, 0.12, 0.16, M.darkSteel, 14);
    pbHousing.rotation.x = Math.PI / 2;
    pbHousing.position.set(0, headShaftY, sz * (hoodHalfD + 0.10));
    headGroup.add(pbHousing);

    const pbCap = cyl(0.065, 0.065, 0.04, M.steel, 12);
    pbCap.rotation.x = Math.PI / 2;
    pbCap.position.set(0, headShaftY, sz * (hoodHalfD + 0.19));
    headGroup.add(pbCap);
  }

  root.add(mergeStaticByMaterial(headGroup, 'headHood'));
  root.add(glassGroup);

  // =========================================================================
  // 4. UNIT PENGGERAK KEPALA (`driveAssembly`: motor + gearbox + pelindung sabuk kuning)
  // =========================================================================
  const driveGroup = new THREE.Group();
  driveGroup.name = 'driveAssembly';

  const driveZ = hoodHalfD + 0.34;
  // Konsol baja penopang motor & gearbox (menempel ke rangka platform kepala)
  const motorDeckY = spec.headPlatY + 0.36;
  const motorBase = rbox(1.12, 0.06, 0.68, M.darkSteel, 0.008);
  motorBase.position.set(-0.42, motorDeckY, driveZ + 0.14);
  driveGroup.add(motorBase);

  for (const lx of [-0.90, 0.06]) {
    for (const lz of [driveZ - 0.14, driveZ + 0.42]) {
      const legH2 = motorDeckY - spec.headPlatY;
      const leg = rbox(0.07, legH2, 0.07, M.darkSteel, 0.006);
      leg.position.set(lx, spec.headPlatY + legH2 / 2, lz);
      driveGroup.add(leg);
    }
  }

  // Gearbox helikal di depan poros kepala (x = 0, y = headShaftY, z = driveZ)
  const gearbox = rbox(0.46, 0.48, 0.36, M.darkSteel, 0.015);
  gearbox.position.set(0, headShaftY - 0.04, driveZ);
  driveGroup.add(gearbox);

  // Motor listrik bersirip (TEFC) di samping kiri gearbox
  const motorX = -0.68;
  const motorY = motorDeckY + 0.24;
  const motorZ = driveZ + 0.14;
  const motorBody = cyl(0.20, 0.20, 0.62, M.darkSteel, 18);
  motorBody.rotation.z = Math.PI / 2;
  motorBody.position.set(motorX, motorY, motorZ);
  driveGroup.add(motorBody);

  // Sirip pendingin motor
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fin = rbox(0.46, 0.018, 0.032, M.darkSteel, 0.003);
    fin.position.set(motorX, motorY + Math.cos(a) * 0.205, motorZ + Math.sin(a) * 0.205);
    fin.rotation.x = a;
    driveGroup.add(fin);
  }
  // Kotak terminal listrik di atas motor
  const termBox = rbox(0.16, 0.12, 0.16, M.darkSteel, 0.008);
  termBox.position.set(motorX, motorY + 0.24, motorZ);
  driveGroup.add(termBox);

  // Pelindung sabuk V kuning keselamatan (`M.safetyYel`) menghubungkan motor ke gearbox
  const guardLen = Math.hypot(motorX - 0, motorY - (headShaftY - 0.04));
  const guardAngle = Math.atan2(headShaftY - 0.04 - motorY, 0 - motorX);
  const beltGuard = rbox(guardLen + 0.28, 0.28, 0.16, M.safetyYel, 0.015);
  beltGuard.position.set(motorX / 2, (motorY + headShaftY - 0.04) / 2, driveZ + 0.24);
  beltGuard.rotation.z = guardAngle;
  driveGroup.add(beltGuard);

  // Panel kontrol lokal di kaki menara (dekat lantai y = 1.45 m, sisi +X/+Z)
  const panelX = spec.legOuterX + 0.36;
  const panelPost = rbox(0.08, 1.35, 0.08, M.darkSteel, 0.006);
  panelPost.position.set(panelX, spec.foundH + 0.675, 0.24);
  driveGroup.add(panelPost);

  const panelBox = rbox(0.42, 0.56, 0.24, M.steel, 0.012);
  panelBox.position.set(panelX, spec.foundH + 1.32, 0.24);
  driveGroup.add(panelBox);

  // Tiang lampu status puncak di atas tudung kepala
  const beaconPole = cyl(0.018, 0.022, 0.42, M.darkSteel, 10);
  beaconPole.position.set(-0.32, headShaftY + hoodR + 0.16, hoodHalfD - 0.10);
  driveGroup.add(beaconPole);

  root.add(mergeStaticByMaterial(driveGroup, 'driveAssembly'));

  // Lampu beacon terpisah (tidak di-merge agar material emisif bisa diubah oleh joint `statusBeacon`)
  const beaconLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.062, 0.14, 14),
    beaconMat
  );
  beaconLamp.position.set(-0.32, headShaftY + hoodR + 0.44, hoodHalfD - 0.10);
  beaconLamp.name = 'statusBeaconLamp';
  root.add(beaconLamp);

  return { root, beaconLamp };
}
