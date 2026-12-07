// Submodul 4 unit Crane Dek Kapal (acuan MacGregor GLB 30t SWL, boom 26 m — Supramax & Handysize).
// Pedestal silinder tinggi (7,6 m) agar aman melintas di atas tutup palka folding vertikal;
// kabel luffing & hoist selalu tersambung dinamis ke puncak gantry dan ujung boom!
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, at, nm, mergeStaticByMaterial } from '../../../core/helpers.js';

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
  const pedH = 7.6; // ❓ tinggi pedestal (2+ m di atas puncak tutup palka folding!)
  const pedR = 1.42;
  const boomLen = craneBoomLen || 26.0; // 📐 MacGregor GLB 24–28 m

  const staticPedestals = new THREE.Group();
  staticPedestals.name = 'cranePedestals';

  const slewPivots = [];
  const luffControllers = [];
  const pivotsSlew = [];
  const pivotsLuff = [];

  for (let i = 0; i < craneXs.length; i++) {
    const cx = craneXs[i];
    const idx = i + 1;

    // 1. Pedestal silinder + flens dasar menancap tepat ke mainDeck (celah = 0!)
    const baseFlange = cyl(pedR + 0.35, pedR + 0.48, 0.45, M.darkSteel, 18);
    staticPedestals.add(nm('cranePedestalBase', at(baseFlange, cx, yDeck + 0.20, 0)));
    const ped = cyl(pedR, pedR * 1.06, pedH, mats.crane, 18);
    staticPedestals.add(nm('cranePedestal', at(ped, cx, yDeck + pedH / 2, 0)));
    const slewRing = cyl(pedR + 0.12, pedR + 0.12, 0.32, M.darkSteel, 18);
    staticPedestals.add(nm('craneSlewRing', at(slewRing, cx, yDeck + pedH + 0.08, 0)));

    // 2. Rumah Crane Berputar (slewPivot di puncak pedestal)
    const slewPivot = new THREE.Group();
    slewPivot.name = `deckCraneSlew_${idx}`;
    slewPivot.position.set(cx, yDeck + pedH + 0.22, 0);

    const houseG = new THREE.Group();
    houseG.name = `deckCraneHouse_${idx}`;

    // Rumah mesin utama + kabin operator berkaca di samping
    const body = rbox(4.4, 4.2, 3.1, mats.crane, { bevel: 0.04, seg: 1 });
    houseG.add(nm('craneHouseBody', at(body, -0.35, 2.1, 0)));

    const cab = rbox(2.1, 2.2, 1.35, mats.crane, { bevel: 0.03, seg: 1 });
    houseG.add(nm('craneCabin', at(cab, 0.85, 2.25, 1.95)));
    const cabWin = rbox(0.10, 1.25, 1.08, mats.glass, { bevel: 0, seg: 1 });
    houseG.add(nm('craneCabinGlass', at(cabWin, 1.92, 2.38, 1.95)));
    // Konsol penopang bawah kabin menempel ke rumah crane (R-MATE-02!)
    const cabSup = rbox(1.9, 0.28, 1.35, M.darkSteel, { bevel: 0.01, seg: 1 });
    houseG.add(nm('craneCabinSupport', at(cabSup, 0.85, 1.08, 1.88)));

    // Menara A-frame / gantry puncak crane tempat puli kabel luffing
    const gantryY = 7.4;
    const gantryX = -1.1;
    for (const sz of [-0.95, 0.95]) {
      const leg = rbox(0.45, 3.6, 0.35, mats.crane, { bevel: 0.02, seg: 1 });
      leg.position.set(gantryX, 5.75, sz);
      leg.rotation.z = 0.14;
      houseG.add(nm('craneGantryLeg', leg));
    }
    const gantryHead = rbox(0.85, 0.72, 2.3, M.darkSteel, { bevel: 0.02, seg: 1 });
    houseG.add(nm('craneGantryHead', at(gantryHead, gantryX - 0.18, gantryY, 0)));

    // Braket engsel pangkal boom di wajah depan rumah crane
    const hingeX = 1.85;
    const hingeY = 1.55;
    for (const sz of [-0.72, 0.72]) {
      const lug = rbox(0.85, 0.95, 0.26, M.darkSteel, { bevel: 0.02, seg: 1 });
      houseG.add(nm('craneBoomLug', at(lug, hingeX - 0.15, hingeY, sz)));
    }
    mergeStaticByMaterial(houseG, houseG.name);
    slewPivot.add(houseG);

    // 3. Lengan Boom (luffPivot di engsel pangkal)
    const luffPivot = new THREE.Group();
    luffPivot.name = `deckCraneLuff_${idx}`;
    luffPivot.position.set(hingeX, hingeY, 0);

    const boomG = new THREE.Group();
    boomG.name = `deckCraneBoom_${idx}`;
    // Boom kotak meruncing dalam 3 segmen agar proporsi realistis & hemat segitiga
    const seg1 = rbox(boomLen * 0.40, 1.35, 1.15, mats.crane, { bevel: 0.03, seg: 1 });
    boomG.add(nm('craneBoomBase', at(seg1, boomLen * 0.20, 0, 0)));
    const seg2 = rbox(boomLen * 0.35, 1.05, 0.95, mats.crane, { bevel: 0.025, seg: 1 });
    boomG.add(nm('craneBoomMid', at(seg2, boomLen * 0.56, 0, 0)));
    const seg3 = rbox(boomLen * 0.27, 0.78, 0.76, mats.crane, { bevel: 0.02, seg: 1 });
    boomG.add(nm('craneBoomTip', at(seg3, boomLen * 0.86, 0, 0)));
    // Kepala puli ujung boom
    const tipHead = rbox(0.95, 0.95, 1.05, M.darkSteel, { bevel: 0.02, seg: 1 });
    boomG.add(nm('craneBoomHead', at(tipHead, boomLen, 0.10, 0)));
    mergeStaticByMaterial(boomG, boomG.name);
    luffPivot.add(boomG);
    slewPivot.add(luffPivot);

    // 4. Kabel luffing (2 utas dari gantryHead ke ujung boom) + kabel hoist & blok kait vertikal
    const ropeGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.0, 6);
    const luffWireL = nm('craneLuffWire', new THREE.Mesh(ropeGeo, M.castIron));
    const luffWireR = nm('craneLuffWire', new THREE.Mesh(ropeGeo, M.castIron));
    const hoistWire = nm('craneHoistWire', new THREE.Mesh(ropeGeo, M.castIron));
    const hookBlock = nm('craneHookBlock', rbox(0.75, 1.1, 0.55, M.safetyYel, { bevel: 0.02, seg: 1 }));
    slewPivot.add(luffWireL, luffWireR, hoistWire, hookBlock);

    root.add(slewPivot);
    slewPivots.push(slewPivot);
    luffControllers.push({
      luffPivot,
      luffWireL,
      luffWireR,
      hoistWire,
      hookBlock,
      hingeX,
      hingeY,
      gantryX: gantryX - 0.18,
      gantryY,
      boomLen,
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
    const dropLen = 6.8; // selalu bersih di atas tutup palka folding bahkan di 15°!
    for (const c of luffControllers) {
      c.luffPivot.rotation.z = rad;
      const tipX = c.hingeX + Math.cos(rad) * c.boomLen;
      const tipY = c.hingeY + Math.sin(rad) * c.boomLen + 0.10;
      alignCylBetween(
        c.luffWireL,
        new THREE.Vector3(c.gantryX, c.gantryY, -0.52),
        new THREE.Vector3(tipX, tipY + 0.25, -0.35)
      );
      alignCylBetween(
        c.luffWireR,
        new THREE.Vector3(c.gantryX, c.gantryY, +0.52),
        new THREE.Vector3(tipX, tipY + 0.25, +0.35)
      );
      const hookTopY = tipY - dropLen;
      alignCylBetween(
        c.hoistWire,
        new THREE.Vector3(tipX, tipY - 0.15, 0),
        new THREE.Vector3(tipX, hookTopY, 0)
      );
      c.hookBlock.position.set(tipX, hookTopY - 0.52, 0);
    }
  };

  return { group: root, applySlew, applyLuff, pivotsSlew, pivotsLuff };
}
