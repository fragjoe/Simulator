// Submodul Varian 2: Silo Corong Drive-Through Truk (GSI / CESCO Commercial Hopper Loadout, 📐 REF-016).
// Lorong truk sumbu ±X bersih tinggi 4,50 m × lebar >= 4,60 m (lega untuk T Truk Curah 3,45 × 2,50 m).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, lathe, ibeam, gussetPlate, pipeBetween, arcSeg,
  BEVEL_PRESET, at, nm, pivot, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';
import { buildConicalRoofAndAccess, addThickCylinderWall } from './flat-silo.js';

const DEG = Math.PI / 180;

export function buildHopperSilo(spec, mats, root) {
  const { R, cylH, nStiff, cutaway, showCargo } = spec;
  const staticG = new THREE.Group();
  staticG.name = 'hopperSiloStatic';
  const instG = new THREE.Group();
  instG.name = 'hopperSiloInstances';

  const truckClearY = 4.50; // 📐 standar drive-through loadout (lega untuk truk T 3,45 m)
  const neckR = 0.44;
  const coneH = (R - neckR) * Math.tan(45 * DEG); // 📐 sudut corong standar gandum/jagung kering 45°
  const ringY = truckClearY + 0.36 + coneH;
  const eaveTopY = ringY + cylH;
  const peakR = Math.min(1.15, R * 0.22);
  const roofRise = (R - peakR) * Math.tan(30 * DEG);

  // Tapak menara tangen tepat di luar silinder R (sesuai spek 7,6×7,6 m untuk Ø 7,3 m: 0 balok memotong corong!)
  const colZ = R + 0.04;
  const colX = R + 0.04;
  const colSize = 0.26;
  const padH = 0.26;
  const bpH = 0.03;

  // --- 1. Pondasi beton & menara kaki H-beam (lorong ±X 100% bebas palang!) ---
  const beamY = ringY - 0.16;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * colX;
      const pz = sz * colZ;
      staticG.add(nm('siloFoundation', at(rbox(0.76, padH, 0.76, M.concrete, BEVEL_PRESET.concrete), px, padH / 2, pz)));
      staticG.add(nm('towerBasePlate', at(rbox(0.48, bpH, 0.48, M.steel, BEVEL_PRESET.plate), px, padH + bpH / 2, pz)));
      for (const bx of [-0.16, 0.16]) {
        for (const bz of [-0.16, 0.16]) {
          const ab = createAnchorBolt(0.018, 0.045, M.steel, { name: 'towerAnchorBolt' });
          ab.position.set(px + bx, padH + bpH, pz + bz);
          staticG.add(ab);
        }
      }
      const colH = beamY - (padH + bpH);
      staticG.add(nm('loadoutTowerColumn', at(
        ibeam(colSize, colSize, colH, M.darkSteel, { axis: 'y', bevel: BEVEL_PRESET.structural.bevel }),
        px, padH + bpH + colH / 2, pz
      )));
      // Gusset siku sudut dalam antara tiang & balok ring (rotasi murni R-MESH-02, rapat sudut dalam)
      const gs = 0.36;
      const gp = gussetPlate(gs, gs, 0.024, M.darkSteel);
      if (sx < 0) gp.rotation.x = Math.PI; // +X masuk dalam, -Y turun sepanjang tiang
      else gp.rotation.z = Math.PI;        // -X masuk dalam, -Y turun sepanjang tiang
      gp.position.set(px - sx * (colSize * 0.48), beamY - 0.145, pz);
      staticG.add(nm('loadoutTowerGusset', gp));
    }
  }

  // Balok ring kotak atas (di y = beamY) & pengaku silang X HANYA pada sisi samping z = ±colZ (lorong ±X terbuka!)
  const spanX = colX * 2 + colSize;
  const spanZ = colZ * 2 + colSize;
  for (const sz of [-1, 1]) {
    const pz = sz * colZ;
    staticG.add(nm('loadoutRingBeam', at(ibeam(0.24, 0.30, spanX, M.darkSteel, { axis: 'x', bevel: BEVEL_PRESET.structural.bevel }), 0, beamY, pz)));
    // Pengaku horizontal & silang X di dinding samping ±Z (di luar lorong truk!)
    const yMid = (padH + beamY) / 2;
    staticG.add(nm('loadoutSideTie', pipeBetween(
      new THREE.Vector3(-colX, yMid, pz), new THREE.Vector3(colX, yMid, pz), 0.055, M.darkSteel
    )));
    for (const [y0, y1] of [[padH + 0.25, yMid], [yMid, beamY - 0.2]]) {
      staticG.add(nm('loadoutSideBrace', pipeBetween(
        new THREE.Vector3(-colX, y0, pz), new THREE.Vector3(colX, y1, pz), 0.042, M.darkSteel
      )));
      staticG.add(nm('loadoutSideBrace', pipeBetween(
        new THREE.Vector3(colX, y0, pz), new THREE.Vector3(-colX, y1, pz), 0.042, M.darkSteel
      )));
    }
  }
  for (const sx of [-1, 1]) {
    staticG.add(nm('loadoutRingBeam', at(ibeam(0.24, 0.30, spanZ, M.darkSteel, { axis: 'z', bevel: BEVEL_PRESET.structural.bevel }), sx * colX, beamY, 0)));
  }
  // 4 balok diagonal sudut 45° tangen ke lingkaran R menopang cincin bundar hopperSupportRing (8 titik tumpu, 0 potong corong!)
  const chordOff = Math.SQRT2 * (R + 0.01) - colX;
  const diagLen = Math.hypot(colX - chordOff, colZ - chordOff);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = sx * (colX + chordOff) / 2;
      const mz = sz * (colZ + chordOff) / 2;
      const cb = ibeam(0.20, 0.26, diagLen, M.darkSteel, { axis: 'x', bevel: BEVEL_PRESET.structural.bevel });
      cb.position.set(mx, beamY, mz);
      cb.rotation.y = (sx * sz > 0 ? 1 : -1) * Math.PI / 4;
      staticG.add(nm('loadoutCornerBeam', cb));
    }
  }

  // Cincin baja BERONGGA penopang dasar silinder di atas balok ring (ikut terpotong saat cutaway!)
  const thetaStart = cutaway ? Math.PI * 0.5 : 0;
  const thetaLen = cutaway ? Math.PI * 1.5 : Math.PI * 2;
  const seg = arcSeg(R, 44);
  const supProf = [
    [R - 0.09, ringY - 0.16],
    [R + 0.16, ringY - 0.16],
    [R + 0.16, ringY + 0.06],
    [R - 0.09, ringY + 0.06],
    [R - 0.09, ringY - 0.16],
  ];
  const gSupRing = new THREE.LatheGeometry(supProf.map(([r, y]) => new THREE.Vector2(r, y)), seg, thetaStart, thetaLen);
  gSupRing.computeVertexNormals();
  staticG.add(nm('hopperSupportRing', new THREE.Mesh(gSupRing, M.darkSteel)));

  // --- 2. Corong kerucut bawah 45° (lathe R-SMOOTH-01) + penutup tepi potongan cutaway ---
  const coneBotY = truckClearY + 0.36;
  const coneProf = [
    [neckR, coneBotY],
    [R, ringY],
    [R - 0.08, ringY],
    [neckR - 0.05, coneBotY],
  ];
  const gCone = new THREE.LatheGeometry(coneProf.map(([r, y]) => new THREE.Vector2(r, y)), seg, thetaStart, thetaLen);
  gCone.computeVertexNormals();
  staticG.add(nm('hopperCone', new THREE.Mesh(gCone, mats.galvanized)));
  if (cutaway) {
    const cMidR = (neckR + R) / 2 - 0.035;
    const cMidY = (coneBotY + ringY) / 2;
    const cSlopeLen = Math.hypot(R - neckR, ringY - coneBotY);
    for (const ang of [thetaStart, thetaStart + thetaLen]) {
      const strip = rbox(0.08, cSlopeLen, 0.04, M.steel, { bevel: 0 });
      strip.position.set(Math.sin(ang) * cMidR, cMidY, Math.cos(ang) * cMidR);
      strip.rotation.order = 'YXZ';
      strip.rotation.y = ang + Math.PI / 2;
      strip.rotation.z = Math.PI / 4; // +45° memiringkan +Y ke luar (+R) mengikuti lereng corong 45°
      staticG.add(nm('hopperConeCutEdge', strip));
    }
  }

  // Kerah buang bawah & rok karet tepat di y = 4,50 m
  staticG.add(nm('hopperDischargeCollar', at(cyl(neckR + 0.06, neckR + 0.06, 0.22, M.darkSteel), 0, truckClearY + 0.25, 0)));
  staticG.add(nm('hopperDischargeSkirt', at(cyl(neckR + 0.04, neckR + 0.08, 0.14, M.rubber), 0, truckClearY + 0.07, 0)));

  // --- 3. Dinding silinder bergelombang atas + cincin sambungan + tulang pengaku + atap kerucut 30° ---
  const wallT = 0.09;
  addThickCylinderWall(staticG, {
    rOut: R, wallT, yBot: ringY, h: cylH, thetaStart, thetaLen,
    mat: mats.galvanized, innerMat: mats.interiorDark, name: 'siloWall',
  });
  const seamTubeSeg = arcSeg(0.014);
  for (let ry = ringY + 1.12; ry < eaveTopY - 0.3; ry += 1.12) {
    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(R + 0.015, 0.014, seamTubeSeg, seg, thetaLen),
      M.steel
    );
    seam.rotation.order = 'YXZ';
    seam.rotation.x = Math.PI / 2;
    seam.rotation.y = cutaway ? -Math.PI / 2 : 0;
    seam.position.y = ry;
    staticG.add(nm('siloWallRingSeam', seam));
  }

  const stiffAngles = [];
  for (let i = 0; i < nStiff; i++) {
    const a = (i / nStiff) * Math.PI * 2;
    if (cutaway && a > 0.04 && a < Math.PI * 0.5 - 0.04) continue;
    stiffAngles.push(a);
  }
  const stiffGeo = new THREE.BoxGeometry(0.09, cylH - 0.06, 0.10);
  const stiffIM = new THREE.InstancedMesh(stiffGeo, M.steel, stiffAngles.length);
  stiffIM.name = 'siloVerticalStiffeners';
  stiffIM.castShadow = true;
  stiffIM.receiveShadow = true;
  const dummy = new THREE.Object3D();
  stiffAngles.forEach((a, i) => {
    dummy.position.set(Math.sin(a) * (R + 0.04), ringY + cylH / 2, Math.cos(a) * (R + 0.04));
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    stiffIM.setMatrixAt(i, dummy.matrix);
  });
  stiffIM.instanceMatrix.needsUpdate = true;
  instG.add(stiffIM);

  // Tangga vertikal berkurung di sisi -Z luar menara (100% di luar lorong truk ±X!)
  const ladderAngle = Math.PI; // -Z tepat
  const { peakY } = buildConicalRoofAndAccess(staticG, instG, {
    R, eaveTopY, peakR, roofRise, nRibs: nStiff, cutaway,
    ladderAngle, ladderStartY: 0.14, wallStartY: ringY, matRoof: mats.galvanized,
  });
  // Braket pengikat tangga bawah ke balok sisi -Z menara loadout (R-MATE-02)
  const yMidTower = (padH + beamY) / 2;
  for (const by of [yMidTower, beamY]) {
    for (const side of [-0.23, 0.23]) {
      staticG.add(nm('ladderTowerBracket', pipeBetween(
        new THREE.Vector3(side, by, -colZ),
        new THREE.Vector3(side, by, -(R + 0.28)),
        0.02, M.darkSteel
      )));
    }
  }

  // --- 4. Gerbang geser buang bawah BERONGGA (2 rel samping + palang ujung + aktuator, 0 tumpang tindih R-SURF-02) ---
  const gateBlade = nm('dischargeGateBlade', at(rbox(0.92, 0.028, 0.92, M.steel, BEVEL_PRESET.plate), 0, truckClearY + 0.18, 0));
  for (const sz of [-0.50, 0.50]) {
    staticG.add(nm('dischargeGateFrame', at(rbox(1.80, 0.07, 0.07, M.darkSteel, BEVEL_PRESET.plate), 0.42, truckClearY + 0.18, sz)));
  }
  staticG.add(nm('dischargeGateFrame', at(rbox(0.08, 0.07, 1.07, M.darkSteel, BEVEL_PRESET.plate), 1.30, truckClearY + 0.18, 0)));
  const hAct = cyl(0.042, 0.042, 0.46, M.steel);
  hAct.rotation.z = Math.PI / 2;
  staticG.add(nm('reclaimGateActuator', at(hAct, 1.55, truckClearY + 0.18, 0)));

  const hatchPivot = pivot('roofHatchPivot', -0.49, peakY + 0.585, 0);
  hatchPivot.add(nm('roofHatchLid', at(cyl(0.50, 0.50, 0.05, M.steel), 0.49, 0.01, 0)));
  hatchPivot.add(nm('roofHatchHinge', at(rbox(0.18, 0.03, 0.12, M.darkSteel, BEVEL_PRESET.plate), 0.07, 0.015, 0)));
  hatchPivot.add(nm('roofHatchHandle', at(rbox(0.14, 0.04, 0.05, M.darkSteel, BEVEL_PRESET.plate), 0.85, 0.055, 0)));

  const pourDrop = 1.35;
  const pourMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, pourDrop, arcSeg(0.32, 36)), mats.grain);
  pourMesh.name = 'dischargeGrainPour';

  // Volume biji di dalam corong + silinder: bentuknya dihitung ulang per level agar TIDAK PERNAH menembus kerucut 45° (R-BULK-01)!
  const gR = R - wallT - 0.12;
  const conePeakMax = Math.min(roofRise * 0.78, gR * Math.tan(27 * DEG));
  const grainSeg = arcSeg(gR, 36);
  const grainMesh = new THREE.Mesh(new THREE.BufferGeometry(), mats.grain);
  grainMesh.name = 'grainCargoPile';
  grainMesh.castShadow = true;
  grainMesh.receiveShadow = true;

  function buildHopperGrainGeo(level) {
    const fillH = (coneH + cylH * 0.84) * (0.14 + 0.86 * level);
    const yTopEdge = coneBotY + 0.10 + fillH;
    const pts = [[0.02, coneBotY + 0.10], [Math.max(0.06, neckR - 0.10), coneBotY + 0.10]];
    if (yTopEdge <= ringY) {
      // Isi masih di dalam kerucut 45°: jari-jari dibatasi ketat di dalam kulit dalam kerucut!
      const frac = Math.max(0.05, (yTopEdge - coneBotY) / coneH);
      const rEdge = Math.max(0.12, (neckR - 0.10) + (gR - (neckR - 0.10)) * frac - 0.04);
      const pk = Math.min(conePeakMax, rEdge * Math.tan(27 * DEG));
      pts.push([rEdge, yTopEdge], [0.02, yTopEdge + pk]);
    } else {
      // Isi sudah naik ke dinding silinder di atas ringY
      pts.push([gR, ringY], [gR, yTopEdge], [0.02, yTopEdge + conePeakMax]);
    }
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), grainSeg);
    g.computeVertexNormals();
    return g;
  }

  mergeStaticByMaterial(staticG, 'hopperSiloStructure', { recursive: true });
  root.add(staticG, instG, gateBlade, hatchPivot, pourMesh, grainMesh);

  const st = { cargoLevel: 0.78, dischargeGate: 0 };
  const syncCargo = () => {
    const vis = showCargo && st.cargoLevel > 0.02;
    grainMesh.visible = vis;
    if (vis) {
      grainMesh.geometry.dispose();
      grainMesh.geometry = buildHopperGrainGeo(st.cargoLevel);
      grainMesh.scale.set(1, 1, 1);
      grainMesh.position.set(0, 0, 0);
    } else {
      grainMesh.scale.setScalar(0.01);
      grainMesh.position.set(0, ringY, 0);
    }
    const pouring = vis && st.dischargeGate > 0.05;
    pourMesh.visible = pouring;
    if (pouring) {
      const sr = 0.4 + 0.6 * st.dischargeGate;
      pourMesh.position.set(0, truckClearY - pourDrop * 0.48, 0);
      pourMesh.scale.set(sr, 1, sr);
    } else {
      pourMesh.position.set(0, truckClearY + 0.35, 0);
      pourMesh.scale.setScalar(0.01);
    }
  };
  syncCargo();

  return {
    roofInletPos: new THREE.Vector3(0, peakY + 0.55, 0),
    bottomOutletPos: new THREE.Vector3(0, truckClearY, 0),
    truckLoadBayPos: new THREE.Vector3(0, 0, 0),
    applyCargoLevel(v) { st.cargoLevel = v; syncCargo(); },
    applyDischargeGate(v) {
      st.dischargeGate = v;
      gateBlade.position.x = v * 0.84;
      syncCargo();
    },
    applyServiceDoor() {},
    applyRoofHatch(deg) { hatchPivot.rotation.z = deg * DEG; },
    applySweepAuger() {},
    peakY,
  };
}
