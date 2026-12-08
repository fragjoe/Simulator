// Submodul 4 unit Crane Dek Kapal (Revisi Besar — acuan MacGregor GLB 30t SWL, boom 26 m):
// - Pedestal silinder + flens dasar + pintu akses + platform servis atas
// - Rumah mesin beratap miring khas MacGregor GLB + kisi ventilasi + kabin operator berkaca di sisi -Z
// - Gantry A-frame terintegrasi + puli puncak kembar + boom meruncing berbingkai + lampu sorot ujung
// - Sandaran boom (boom crutch) tertanam kokoh di dek + kabel luffing/hoist & blok kait kuning-hitam dinamis
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, BEVEL_PRESET, at, nm, mergeStaticByMaterial } from '../../../core/helpers.js';

// Roda puli kabel beralur V (lathe, bukan silinder polos).
function buildGroovedSheave(r, width, mat) {
  const hw = width / 2;
  const prof = [
    [0.08, -hw],
    [r, -hw],
    [r, -hw * 0.62],
    [r * 0.78, 0],
    [r, +hw * 0.62],
    [r, +hw],
    [0.08, +hw],
  ];
  const m = lathe(prof, mat, 14);
  m.rotation.x = Math.PI / 2;
  return m;
}

// Bentuk kait angkat crane melengkung asli (J-hook, R-FORM-01).
function buildCraneHook(mat) {
  const s = new THREE.Shape();
  // Batang atas turun melengkung ke ujung kait (+X)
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

function alignCylBetween(mesh, a, b) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.05, dir.length());
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

export function buildDeckCranes(spec, craneXs, mats) {
  const root = new THREE.Group();
  root.name = 'deckCranes';

  if (!craneXs || craneXs.length === 0) {
    return {
      group: root,
      applySlew: () => {},
      applyLuff: () => {},
      pivotsSlew: [],
      pivotsLuff: [],
    };
  }

  const { depth, craneBoomLen } = spec;
  const yDeck = depth;
  const pedH = 7.8; // bersih 2+ m di atas puncak tutup palka folding vertikal!
  const pedR = 1.44;
  const boomLen = craneBoomLen || 26.0;

  const staticPedestals = new THREE.Group();
  staticPedestals.name = 'cranePedestals';

  const slewPivots = [];
  const luffControllers = [];
  const pivotsSlew = [];
  const pivotsLuff = [];

  // Profil samping rumah mesin beratap miring + gantry belakang terintegrasi (khas MacGregor GLB!)
  const houseShape = new THREE.Shape();
  houseShape.moveTo(-2.5, 0);
  houseShape.lineTo(+2.1, 0);
  houseShape.lineTo(+2.1, 3.8);
  houseShape.lineTo(-0.4, 7.6); // puncak gantry miring menyatu dengan bodi mesin!
  houseShape.lineTo(-2.3, 7.6);
  houseShape.lineTo(-2.5, 4.4);
  houseShape.closePath();

  for (let i = 0; i < craneXs.length; i++) {
    const cx = craneXs[i];
    const idx = i + 1;

    // 1. Pedestal silinder + flens dasar + pintu akses + platform servis atas (menancap ke mainDeck, celah = 0!)
    const baseFlange = cyl(pedR + 0.42, pedR + 0.56, 0.48, M.darkSteel, 20);
    staticPedestals.add(nm('cranePedestalBase', at(baseFlange, cx, yDeck + 0.22, 0)));
    const ped = cyl(pedR, pedR * 1.07, pedH, mats.crane, 20);
    staticPedestals.add(nm('cranePedestal', at(ped, cx, yDeck + pedH / 2, 0)));
    // Pintu akses tangga dalam pedestal di sisi port (-Z)
    const door = rbox(0.82, 1.85, 0.16, M.darkSteel, { bevel: 0.015, seg: 1 });
    staticPedestals.add(nm('cranePedestalDoor', at(door, cx, yDeck + 1.25, -(pedR + 0.04))));
    // Cincin platform servis & cincin putar (slew ring)
    const ringPlat = cyl(pedR + 0.48, pedR + 0.48, 0.16, M.darkSteel, 20);
    staticPedestals.add(nm('craneSlewRing', at(ringPlat, cx, yDeck + pedH - 0.18, 0)));
    const slewRing = cyl(pedR + 0.14, pedR + 0.14, 0.34, M.castIron, 20);
    staticPedestals.add(nm('craneSlewRing', at(slewRing, cx, yDeck + pedH + 0.08, 0)));

    // 2. Rumah Crane Berputar (slewPivot di puncak pedestal)
    const slewPivot = new THREE.Group();
    slewPivot.name = `deckCraneSlew_${idx}`;
    slewPivot.position.set(cx, yDeck + pedH + 0.24, 0);

    const houseG = new THREE.Group();
    houseG.name = `deckCraneHouse_${idx}`;

    // Bodi rumah mesin profil miring MacGregor GLB ber-bevel tegas skala kapal
    const houseBody = extrude(houseShape, 3.1, mats.crane, { bevel: 0.09, bevelSegments: 2 });
    houseBody.position.z = -1.55;
    houseG.add(nm('craneHouseBody', houseBody));

    // Kisi ventilasi gelap di samping bodi & kepala puli puncak gantry
    for (const sz of [-1, 1]) {
      const vent = rbox(2.1, 1.35, 0.14, M.darkSteel, BEVEL_PRESET.steel);
      houseG.add(nm('craneVentLouver', at(vent, -0.8, 2.35, sz * 1.56)));
    }
    const gantryHead = rbox(1.5, 0.85, 2.4, M.darkSteel, { bevel: 0.05, seg: 1 });
    houseG.add(nm('craneGantryHead', at(gantryHead, -1.35, 7.65, 0)));
    // 2 puli kabel luffing beralur V di kepala gantry
    for (const sz of [-0.62, 0.62]) {
      houseG.add(nm('craneTopSheave', at(buildGroovedSheave(0.42, 0.18, M.darkSteel), -0.75, 7.72, sz)));
    }

    // Kabin operator berkaca miring MacGregor GLB (extrude depan miring, bukan kotak kaku!)
    const cabZ = -2.05;
    const cabShape = new THREE.Shape();
    cabShape.moveTo(-1.18, -1.15);
    cabShape.lineTo(+0.98, -1.15);
    cabShape.lineTo(+1.26, +1.15);
    cabShape.lineTo(-1.18, +1.15);
    cabShape.closePath();
    const cab = extrude(cabShape, 1.25, mats.crane, { bevel: 0.055, curveSegments: 4, bevelSegments: 1 });
    cab.geometry.translate(0, 0, -0.625);
    houseG.add(nm('craneCabin', at(cab, 0.72, 2.35, cabZ)));

    const cabFrontGlass = rbox(0.10, 1.52, 1.02, mats.glass, { bevel: 0, seg: 1 });
    cabFrontGlass.position.set(1.86, 2.48, cabZ);
    cabFrontGlass.rotation.z = -Math.atan2(0.28, 2.30);
    houseG.add(nm('craneCabinGlass', cabFrontGlass));
    const cabSideGlass = rbox(1.55, 1.32, 0.10, mats.glass, { bevel: 0, seg: 1 });
    houseG.add(nm('craneCabinGlass', at(cabSideGlass, 0.95, 2.48, cabZ - 0.63)));
    const cabSup = rbox(2.2, 0.30, 1.38, M.darkSteel, { bevel: 0.035, seg: 1 });
    houseG.add(nm('craneCabinSupport', at(cabSup, 0.72, 1.08, cabZ + 0.12)));

    // Braket engsel pangkal boom kokoh
    const hingeX = 2.05;
    const hingeY = 1.55;
    for (const sz of [-0.74, 0.74]) {
      const lug = rbox(0.95, 1.05, 0.28, M.darkSteel, { bevel: 0.045, seg: 1 });
      houseG.add(nm('craneBoomLug', at(lug, hingeX - 0.12, hingeY, sz)));
    }
    mergeStaticByMaterial(houseG, houseG.name);
    slewPivot.add(houseG);

    // 3. Lengan Boom Meruncing (luffPivot di engsel pangkal)
    const luffPivot = new THREE.Group();
    luffPivot.name = `deckCraneLuff_${idx}`;
    luffPivot.position.set(hingeX, hingeY, 0);

    const boomG = new THREE.Group();
    boomG.name = `deckCraneBoom_${idx}`;

    // Boom meruncing halus (trapesium ekstrusi) + cincin sambungan + kepala puli + lampu sorot
    const bShape = new THREE.Shape();
    bShape.moveTo(0, -0.78);
    bShape.lineTo(boomLen, -0.34);
    bShape.lineTo(boomLen, +0.34);
    bShape.lineTo(0, +0.78);
    bShape.closePath();
    const boomCore = extrude(bShape, 1.04, mats.crane, { bevel: 0.06, bevelSegments: 2 });
    boomCore.position.z = -0.52;
    boomG.add(nm('craneBoomBody', boomCore));

    // Cincin flens penguat boom (2 titik tengah)
    for (const f of [0.35, 0.68]) {
      const wRing = THREE.MathUtils.lerp(1.62, 0.76, f);
      const ring = rbox(0.24, wRing, 1.16, M.darkSteel, { bevel: 0.03, seg: 1 });
      boomG.add(nm('craneBoomCollar', at(ring, boomLen * f, 0, 0)));
    }
    // Kepala puli ujung boom (twin sheaves beralur V + pelat samping)
    const tipHead = rbox(1.15, 1.05, 1.12, M.darkSteel, { bevel: 0.045, seg: 1 });
    boomG.add(nm('craneBoomHead', at(tipHead, boomLen + 0.15, 0.08, 0)));
    for (const sz of [-0.36, 0.36]) {
      boomG.add(nm('craneTipSheave', at(buildGroovedSheave(0.42, 0.16, M.darkSteel), boomLen + 0.45, 0.18, sz)));
    }
    // Lampu sorot bawah boom untuk bongkar malam
    const flood = rbox(0.45, 0.26, 0.62, M.darkSteel, { bevel: 0.03, seg: 1 });
    boomG.add(nm('craneFloodlight', at(flood, boomLen * 0.72, -0.56, 0)));

    mergeStaticByMaterial(boomG, boomG.name);
    luffPivot.add(boomG);
    slewPivot.add(luffPivot);

    // 4. Kabel luffing (2 utas dari puli gantry ke ujung boom) + kabel hoist kembar & blok kait + kait J lengkung
    const ropeGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6);
    const luffWireL = nm('craneLuffWire', new THREE.Mesh(ropeGeo, M.castIron));
    const luffWireR = nm('craneLuffWire', new THREE.Mesh(ropeGeo, M.castIron));
    const hoistWireL = nm('craneHoistWire', new THREE.Mesh(ropeGeo, M.castIron));
    const hoistWireR = nm('craneHoistWire', new THREE.Mesh(ropeGeo, M.castIron));

    const hookG = new THREE.Group();
    hookG.name = `craneHookBlock_${idx}`;
    const hBody = rbox(0.85, 1.15, 0.62, M.safetyYel, { bevel: 0.06, seg: 2 });
    hookG.add(nm('craneHookBlock', hBody));
    const hCap = rbox(0.88, 0.24, 0.65, M.darkSteel, { bevel: 0.03, seg: 1 });
    hookG.add(nm('craneHookBlock', at(hCap, 0, 0.45, 0)));
    const hHook = buildCraneHook(M.darkSteel);
    hookG.add(nm('craneHook', at(hHook, 0, -0.85, 0)));
    mergeStaticByMaterial(hookG, hookG.name);

    slewPivot.add(luffWireL, luffWireR, hoistWireL, hoistWireR, hookG);

    root.add(slewPivot);
    slewPivots.push(slewPivot);
    luffControllers.push({
      luffPivot,
      luffWireL,
      luffWireR,
      hoistWireL,
      hoistWireR,
      hookG,
      hingeX,
      hingeY,
      gantryX: -0.75,
      gantryY: 7.72,
      boomLen: boomLen + 0.42,
    });

    if (idx === 1) {
      pivotsSlew.push({ obj: slewPivot, axis: 'y', sign: 1 });
      pivotsLuff.push({ obj: luffPivot, axis: 'z', sign: 1 });
    }
  }

  mergeStaticByMaterial(staticPedestals, 'cranePedestals');
  root.add(staticPedestals);

  const applySlew = (deg) => {
    const rad = (deg * Math.PI) / 180;
    for (const sp of slewPivots) sp.rotation.y = rad;
  };

  const applyLuff = (deg) => {
    const rad = (deg * Math.PI) / 180;
    const dropLen = 6.8;
    for (const c of luffControllers) {
      c.luffPivot.rotation.z = rad;
      const tipX = c.hingeX + Math.cos(rad) * c.boomLen;
      const tipY = c.hingeY + Math.sin(rad) * c.boomLen + 0.14;
      alignCylBetween(
        c.luffWireL,
        new THREE.Vector3(c.gantryX, c.gantryY, -0.62),
        new THREE.Vector3(tipX, tipY + 0.22, -0.36)
      );
      alignCylBetween(
        c.luffWireR,
        new THREE.Vector3(c.gantryX, c.gantryY, +0.62),
        new THREE.Vector3(tipX, tipY + 0.22, +0.36)
      );
      const hookTopY = tipY - dropLen;
      alignCylBetween(
        c.hoistWireL,
        new THREE.Vector3(tipX, tipY - 0.12, -0.18),
        new THREE.Vector3(tipX, hookTopY, -0.18)
      );
      alignCylBetween(
        c.hoistWireR,
        new THREE.Vector3(tipX, tipY - 0.12, +0.18),
        new THREE.Vector3(tipX, hookTopY, +0.18)
      );
      c.hookG.position.set(tipX, hookTopY - 0.55, 0);
    }
  };

  return { group: root, applySlew, applyLuff, pivotsSlew, pivotsLuff };
}
