// Submodul Varian 1: Silo Dasar Datar Komersial (GSI 40-Series / Z-Tek Flat-Bottom Silo, 📐 REF-016).
// Urutan bangun (R-ORDER-01): pondasi cincin beton → dinding galvanis bergelombang + stiffener & wind rings →
// atap kerucut 30° berusuk + cincin puncak + ventilator → kipas aerasi, pintu servis, terowongan buang →
// tangga berkurung + tangga miring atap 30° + pagar atap berbukaan gerbang → tumpukan biji & sweep auger.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, lathe, extrude, pipeBetween, arcSeg,
  BEVEL_PRESET, at, nm, pivot, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createLadder } from '../../../komponen/ladder.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';
import { createGrainStream } from '../../../komponen/aliran-biji.js';

const DEG = Math.PI / 180;

// Helper buat dinding silinder berketebalan nyata (outer + inner + cut-edge caps saat cutaway, R-MESH-01)
export function addThickCylinderWall(group, { rOut, wallT, yBot, h, thetaStart, thetaLen, mat, innerMat, name }) {
  const seg = arcSeg(rOut, 48);
  const gOut = new THREE.CylinderGeometry(rOut, rOut, h, seg, 1, true, thetaStart, thetaLen);
  const mOut = new THREE.Mesh(gOut, mat);
  mOut.position.y = yBot + h / 2;
  group.add(nm(name, mOut));

  const rIn = rOut - wallT;
  const gIn = new THREE.CylinderGeometry(rIn, rIn, h, seg, 1, true, thetaStart, thetaLen);
  // Balik winding untuk dinding dalam agar normal menghadap ke pusat silo
  const idx = gIn.index;
  for (let i = 0; i < idx.count; i += 3) {
    const tmp = idx.getX(i + 1);
    idx.setX(i + 1, idx.getX(i + 2));
    idx.setX(i + 2, tmp);
  }
  gIn.computeVertexNormals();
  const mIn = new THREE.Mesh(gIn, innerMat);
  mIn.position.y = yBot + h / 2;
  group.add(nm(`${name}Inner`, mIn));

  if (thetaLen < Math.PI * 1.99) {
    for (const ang of [thetaStart, thetaStart + thetaLen]) {
      const midR = (rOut + rIn) / 2;
      const cap = rbox(wallT + 0.01, h, 0.04, M.steel, { bevel: 0 });
      cap.position.set(Math.sin(ang) * midR, yBot + h / 2, Math.cos(ang) * midR);
      cap.rotation.y = ang + Math.PI / 2;
      group.add(nm(`${name}CutEdge`, cap));
    }
  }
}

// Helper atap kerucut 30° berketebalan nyata + 24–32 rusuk Z-Tek + cincin puncak + ventilator + pagar berbukaan gerbang
export function buildConicalRoofAndAccess(staticGroup, instGroup, opts) {
  const {
    R, eaveTopY, peakR, roofRise, nRibs, cutaway,
    ladderAngle, ladderStartY, matRoof, wallStartY = 0.5, roofAccessOnly = false,
    hasRingFoundation = false,
  } = opts;
  const thetaStart = cutaway ? Math.PI * 0.5 : 0;
  const thetaLen = cutaway ? Math.PI * 1.5 : Math.PI * 2;
  const seg = arcSeg(R, 48);
  const peakY = eaveTopY + roofRise;

  // Satu sumber kebenaran permukaan atap kerucut: dari (rEave, yEave) naik lurus ke (peakR, peakY)
  const rEave = R + 0.16;
  const yEave = eaveTopY + 0.03;
  const roofY = (r) => yEave + ((rEave - r) / (rEave - peakR)) * (peakY - yEave);

  // Kerucut atap luar + lapisan bawah gelap agar tidak tembus pandang saat cutaway
  const profOut = [
    [rEave, eaveTopY - 0.05],
    [rEave, yEave],
    [peakR, peakY],
    [peakR, peakY - 0.06],
  ];
  const gRoof = new THREE.LatheGeometry(profOut.map(([r, y]) => new THREE.Vector2(r, y)), seg, thetaStart, thetaLen);
  gRoof.computeVertexNormals();
  staticGroup.add(nm('siloRoofCone', new THREE.Mesh(gRoof, matRoof)));

  // Lapisan dalam atap: profIn sudah dari atas ke bawah sehingga normal LatheGeometry menghadap ke dalam/bawah (0 tembus pandang!)
  const profIn = [
    [peakR, peakY - 0.08],
    [R - 0.05, eaveTopY - 0.04],
  ];
  const gRoofIn = new THREE.LatheGeometry(profIn.map(([r, y]) => new THREE.Vector2(r, y)), seg, thetaStart, thetaLen);
  gRoofIn.computeVertexNormals();
  staticGroup.add(nm('siloRoofInner', new THREE.Mesh(gRoofIn, M.darkSteel)));

  // Rusuk atap Z-Tek (InstancedMesh, dihitung langsung dari roofY(r) sehingga +4,2 cm rapi di seluruh panjang!)
  const rRibOut = rEave - 0.04;
  const rRibIn = peakR + 0.04;
  const yRibOut = roofY(rRibOut) + 0.042;
  const yRibIn = roofY(rRibIn) + 0.042;
  const slopeLen = Math.hypot(rRibOut - rRibIn, yRibIn - yRibOut);
  const ribPitch = Math.atan2(yRibIn - yRibOut, rRibOut - rRibIn);
  const ribGeo = new THREE.BoxGeometry(0.055, 0.075, slopeLen);
  const ribMat = M.steel;
  const ribAngles = [];
  for (let i = 0; i < nRibs; i++) {
    const a = (i / nRibs) * Math.PI * 2;
    if (cutaway && a > 0.04 && a < Math.PI * 0.5 - 0.04) continue;
    ribAngles.push(a);
  }
  const ribIM = new THREE.InstancedMesh(ribGeo, ribMat, ribAngles.length);
  ribIM.name = 'siloRoofRibs';
  ribIM.castShadow = true;
  ribIM.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const midR = (rRibOut + rRibIn) / 2;
  const midY = (yRibOut + yRibIn) / 2;
  ribAngles.forEach((a, i) => {
    dummy.position.set(Math.sin(a) * midR, midY, Math.cos(a) * midR);
    dummy.rotation.set(0, a, 0);
    dummy.rotateX(ribPitch); // +ribPitch memiringkan +Z (ujung luar) turun mengikuti lereng atap 30°
    dummy.updateMatrix();
    ribIM.setMatrixAt(i, dummy.matrix);
  });
  ribIM.instanceMatrix.needsUpdate = true;
  instGroup.add(ribIM);

  // Cincin puncak datar BERLUBANG TEMBUS NYATA (R-MESH-01: isi grainCargoPile langsung terlihat saat roofHatchLid dibuka!)
  const peakS = new THREE.Shape();
  peakS.absarc(0, 0, peakR + 0.10, 0, Math.PI * 2, false);
  const peakHole = new THREE.Path();
  peakHole.absarc(0, 0, 0.40, 0, Math.PI * 2, true);
  peakS.holes.push(peakHole);
  const peakRingMesh = extrude(peakS, 0.24, M.steel, { bevel: 0.008 });
  peakRingMesh.rotation.x = -Math.PI / 2;
  peakRingMesh.position.y = peakY;
  staticGroup.add(nm('siloPeakRing', peakRingMesh));

  const collarS = new THREE.Shape();
  collarS.absarc(0, 0, 0.48, 0, Math.PI * 2, false);
  const collarHole = new THREE.Path();
  collarHole.absarc(0, 0, 0.40, 0, Math.PI * 2, true);
  collarS.holes.push(collarHole);
  const collarRing = extrude(collarS, 0.30, M.darkSteel, { bevel: 0.008 });
  collarRing.rotation.x = -Math.PI / 2;
  collarRing.position.y = peakY + 0.22;
  staticGroup.add(nm('siloInletCollar', collarRing));
  // Flens bibir atas lubang masuk duduk di atas collarRing (peakY + 0,52..0,56 m, 0 koplanar R-SURF-02)
  const flS = new THREE.Shape();
  flS.absarc(0, 0, 0.56, 0, Math.PI * 2, false);
  const flH = new THREE.Path();
  flH.absarc(0, 0, 0.40, 0, Math.PI * 2, true);
  flS.holes.push(flH);
  const flMesh = extrude(flS, 0.04, M.steel, { bevel: 0.006 });
  flMesh.rotation.x = -Math.PI / 2;
  flMesh.position.y = peakY + 0.52;
  staticGroup.add(nm('siloInletFlange', flMesh));
  // Dudukan engsel fisik palka puncak di sisi -X flens (R-MATE-01)
  staticGroup.add(nm('roofHatchHinge', at(rbox(0.10, 0.055, 0.18, M.darkSteel, BEVEL_PRESET.plate), -0.50, peakY + 0.565, 0)));
  const hPin = cyl(0.016, 0.016, 0.22, M.steel);
  hPin.rotation.x = Math.PI / 2;
  staticGroup.add(nm('roofHatchHinge', at(hPin, -0.49, peakY + 0.585, 0)));

  // 6 ventilator atap jamur (lathe) mengelilingi lereng tengah atap
  const nVents = R >= 8 ? 8 : 6;
  const ventR = peakR + (R - peakR) * 0.42;
  const ventY = eaveTopY + roofRise * 0.58;
  for (let i = 0; i < nVents; i++) {
    const a = ((i + 0.5) / nVents) * Math.PI * 2;
    if (cutaway && a > 0.02 && a < Math.PI * 0.5 - 0.02) continue;
    const vx = Math.sin(a) * ventR;
    const vz = Math.cos(a) * ventR;
    staticGroup.add(nm('siloRoofVent', at(cyl(0.18, 0.20, 0.34, M.darkSteel), vx, ventY + 0.12, vz)));
    staticGroup.add(nm('siloRoofVentCap', at(cyl(0.06, 0.30, 0.16, M.steel), vx, ventY + 0.34, vz)));
  }

  // Pagar pengaman tepi atap (1,10 m) duduk tepat di permukaan luar atap roofY(railR) (0 tembus siloRoofInner!)
  // dengan bukaan gerbang presisi ±0,44 m tepat di kiri-kanan tangga atap
  const railR = R - 0.18;
  const railH = 1.10;
  const yRailBase = roofY(railR);
  const gateHalf = 0.44 / railR;
  const tau = Math.PI * 2;
  const normA = (a) => ((a % tau) + tau) % tau;
  const ladA = normA(ladderAngle);
  // Pecah busur [thetaStart, thetaStart + thetaLen] terhadap bukaan gerbang [ladA - gateHalf, ladA + gateHalf]
  const arcRuns = [];
  const t0 = thetaStart;
  const t1 = thetaStart + thetaLen;
  // Geser ladA ke dalam rentang [t0 - tau, t1 + tau] untuk memotong busur secara eksak
  const cuts = [];
  for (let k = -1; k <= 1; k++) {
    const g0 = ladA + k * tau - gateHalf;
    const g1 = ladA + k * tau + gateHalf;
    if (g1 > t0 + 1e-4 && g0 < t1 - 1e-4) cuts.push([Math.max(t0, g0), Math.min(t1, g1)]);
  }
  cuts.sort((a, b) => a[0] - b[0]);
  let cur = t0;
  for (const [c0, c1] of cuts) {
    if (c0 - cur > 0.03) arcRuns.push([cur, c0]);
    cur = Math.max(cur, c1);
  }
  if (t1 - cur > 0.03) arcRuns.push([cur, t1]);

  for (const [aStart, aEnd] of arcRuns) {
    const runLen = (aEnd - aStart) * railR;
    const steps = Math.max(2, Math.round(runLen / 1.55));
    for (let i = 0; i <= steps; i++) {
      const a = aStart + (i / steps) * (aEnd - aStart);
      const px = Math.sin(a) * railR, pz = Math.cos(a) * railR;
      staticGroup.add(nm('roofGuardPost', at(
        rbox(0.048, railH + 0.02, 0.048, M.safetyYel, BEVEL_PRESET.plate),
        px, yRailBase - 0.015 + (railH + 0.02) / 2, pz
      )));
      if (i < steps) {
        const aNext = aStart + ((i + 1) / steps) * (aEnd - aStart);
        const nx = Math.sin(aNext) * railR, nz = Math.cos(aNext) * railR;
        for (const ry of [yRailBase + railH - 0.02, yRailBase + railH * 0.52]) {
          staticGroup.add(nm('roofGuardRail', pipeBetween(
            new THREE.Vector3(px, ry, pz),
            new THREE.Vector3(nx, ry, nz),
            0.022, M.safetyYel
          )));
        }
      }
    }
  }

  // Tangga miring atap 30° dihitung langsung dari roofY(sr) + stairLift = 0,15 m agar 0 anak tangga tenggelam!
  const stairR0 = R - 0.10;
  const stairR1 = peakR + 0.06;
  const sxDir = Math.sin(ladderAngle), szDir = Math.cos(ladderAngle);
  const txDir = Math.cos(ladderAngle), tzDir = -Math.sin(ladderAngle);
  const stairLift = 0.15;
  const nSteps = Math.max(8, Math.round(slopeLen / 0.42));
  for (let i = 0; i <= nSteps; i++) {
    const u = i / nSteps;
    const sr = THREE.MathUtils.lerp(stairR0, stairR1, u);
    const sy = roofY(sr) + stairLift;
    const step = rbox(0.56, 0.032, 0.24, M.grating, BEVEL_PRESET.plate);
    step.position.set(sxDir * sr, sy, szDir * sr);
    step.rotation.y = ladderAngle;
    staticGroup.add(nm('roofStairStep', step));
  }
  const yStairBot = roofY(stairR0);
  const yStairTop = roofY(stairR1);
  for (const side of [-0.30, 0.30]) {
    const sBot = new THREE.Vector3(sxDir * stairR0 + txDir * side, yStairBot + stairLift - 0.03, szDir * stairR0 + tzDir * side);
    const sTop = new THREE.Vector3(sxDir * stairR1 + txDir * side, yStairTop + stairLift - 0.03, szDir * stairR1 + tzDir * side);
    staticGroup.add(nm('roofStairStringer', pipeBetween(sBot, sTop, 0.028, M.darkSteel)));
    for (const hOff of [0.95, 0.50]) {
      const pBot = new THREE.Vector3(sxDir * stairR0 + txDir * side, yStairBot + stairLift + hOff, szDir * stairR0 + tzDir * side);
      const pTop = new THREE.Vector3(sxDir * stairR1 + txDir * side, yStairTop + stairLift + hOff, szDir * stairR1 + tzDir * side);
      staticGroup.add(nm('roofStairHandrail', pipeBetween(pBot, pTop, 0.018, M.safetyYel)));
    }
    for (const u of [0, 0.33, 0.66, 1]) {
      const sr = THREE.MathUtils.lerp(stairR0, stairR1, u);
      const syRoof = roofY(sr);
      const px = sxDir * sr + txDir * side;
      const pz = szDir * sr + tzDir * side;
      staticGroup.add(nm('roofStairSupport', pipeBetween(
        new THREE.Vector3(px, syRoof - 0.015, pz),
        new THREE.Vector3(px, syRoof + stairLift - 0.02, pz),
        0.022, M.darkSteel
      )));
      staticGroup.add(nm('roofStairPost', pipeBetween(
        new THREE.Vector3(px, syRoof + stairLift - 0.02, pz),
        new THREE.Vector3(px, syRoof + stairLift + 0.95, pz),
        0.02, M.safetyYel
      )));
    }
  }

  // Tangga vertikal berkurung pengaman di sisi luar dinding (R + 0,28 m agar lega dari windRing)
  if (!roofAccessOnly) {
    const ladR = R + 0.28;
    const lx = sxDir * ladR;
    const lz = szDir * ladR;
    const ladTopY = eaveTopY + 1.05;
    const ladH = ladTopY - ladderStartY;
    if (hasRingFoundation) {
      // Pada silo berpondasi cincin: pelat dudukan baja di atas bibir pondasi + anak tangga beton di luar cincin (0 tertanam!)
      const footPlate = rbox(0.62, 0.03, 0.24, M.steel, BEVEL_PRESET.plate);
      footPlate.position.set(lx, ladderStartY + 0.015, lz);
      footPlate.rotation.y = ladderAngle;
      staticGroup.add(nm('ladderFooting', footPlate));
      const stepPad = rbox(0.84, 0.22, 0.44, M.concrete, BEVEL_PRESET.concrete);
      stepPad.position.set(sxDir * (R + 0.60), 0.11, szDir * (R + 0.60));
      stepPad.rotation.y = ladderAngle;
      staticGroup.add(nm('ladderFooting', stepPad));
    } else {
      // Tapak beton mandiri di bawah kaki tangga (y = 0)
      const footPad = rbox(0.66, 0.14, 0.56, M.concrete, BEVEL_PRESET.concrete);
      footPad.position.set(lx, 0.07, lz);
      footPad.rotation.y = ladderAngle;
      staticGroup.add(nm('ladderFooting', footPad));
    }
    const lad = createLadder(0.46, ladH, M.safetyYel, 0.30);
    lad.position.set(lx, ladderStartY, lz);
    lad.rotation.y = ladderAngle;
    staticGroup.add(lad);

    // Braket pengikat tangga ke dinding silo (hanya pada elevasi dinding padat >= wallStartY, R-MATE-02)
    for (let by = Math.max(wallStartY + 0.4, 2.0); by <= eaveTopY; by += 3.0) {
      for (const side of [-0.23, 0.23]) {
        const pWall = new THREE.Vector3(sxDir * (R - 0.02) + txDir * side, by, szDir * (R - 0.02) + tzDir * side);
        const pLad = new THREE.Vector3(lx + txDir * side, by, lz + tzDir * side);
        staticGroup.add(nm('ladderWallBracket', pipeBetween(pWall, pLad, 0.018, M.darkSteel)));
      }
    }

    // Jembatan kecil di puncak tangga menyambung ke tepi atap
    const bridge = rbox(0.68, 0.04, 0.42, M.grating, BEVEL_PRESET.plate);
    bridge.position.set(sxDir * (R + 0.06), eaveTopY + 0.02, szDir * (R + 0.06));
    bridge.rotation.y = ladderAngle;
    staticGroup.add(nm('ladderTopLanding', bridge));

    // Sangkar pengaman melingkar (ujung cincin menempel tepat ke kedua tiang tangga + 3 batang pengikat vertikal!)
    const cageStartY = Math.max(ladderStartY + 2.4, 2.5);
    const cageR = 0.36;
    const cageOff = 0.28; // hypot(0.23, 0.28) = 0.362 m = cageR → kedua ujung cincin tepat bertemu ladderRail!
    const cx = sxDir * (ladR + cageOff);
    const cz = szDir * (ladR + cageOff);
    const tSeg = arcSeg(0.016);
    const rSeg = arcSeg(cageR);
    // Busur 232° dari kiri-dalam ke kanan-dalam melewati sisi luar (+Z lokal)
    const cageArc = Math.PI * 1.29;
    const hoopTopY = ladTopY - 0.15;
    for (let cy = cageStartY; cy <= hoopTopY; cy += 1.15) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(cageR, 0.016, tSeg, rSeg, cageArc), M.darkSteel);
      hoop.position.set(cx, cy, cz);
      hoop.rotation.order = 'YXZ';
      hoop.rotation.y = ladderAngle;
      hoop.rotation.x = Math.PI / 2;
      hoop.rotation.z = -Math.PI * 0.145;
      staticGroup.add(nm('ladderSafetyCage', hoop));
    }
    // 3 batang vertikal pengikat seluruh cincin sangkar keselamatan
    for (const aDeg of [40, 90, 140]) {
      const rad = aDeg * DEG;
      const locX = Math.cos(rad) * cageR;
      const locZ = Math.sin(rad) * cageR;
      const bx = cx + txDir * locX + sxDir * locZ;
      const bz = cz + tzDir * locX + szDir * locZ;
      staticGroup.add(nm('ladderSafetyCageBar', pipeBetween(
        new THREE.Vector3(bx, cageStartY, bz),
        new THREE.Vector3(bx, hoopTopY, bz),
        0.014, M.darkSteel
      )));
    }
  }

  return { peakY };
}

export function buildFlatSilo(spec, mats, root) {
  const { R, eaveH, nStiff, cutaway, showCargo, grain } = spec;
  const staticG = new THREE.Group();
  staticG.name = 'flatSiloStatic';
  const instG = new THREE.Group();
  instG.name = 'flatSiloInstances';

  const foundH = 0.45;
  const eaveTopY = foundH + eaveH;
  const peakR = Math.min(1.5, R * 0.16);
  const roofRise = (R - peakR) * Math.tan(30 * DEG); // 📐 standar kemiringan atap GSI 30°
  const wallT = 0.12;
  const thetaStart = cutaway ? Math.PI * 0.5 : 0;
  const thetaLen = cutaway ? Math.PI * 1.5 : Math.PI * 2;
  const ladderAngle = -Math.PI * 0.28; // sisi depan-kiri (-X/+Z), bebas cutaway & jelas di Viewer
  const doorAngle = -Math.PI * 0.12;   // pintu servis bawah menghadap depan (+Z)

  // --- 1. Pondasi cincin beton tepat di y = 0 ---
  staticG.add(nm('siloFoundation', at(cyl(R + 0.36, R + 0.44, foundH, M.concrete, arcSeg(R + 0.4, 48)), 0, foundH / 2, 0)));
  staticG.add(nm('siloBaseRing', at(cyl(R + 0.06, R + 0.08, 0.08, M.steel, arcSeg(R, 48)), 0, foundH + 0.04, 0)));

  // --- 2. Dinding silinder baja galvanis bergelombang + stiffener vertikal + wind rings ---
  addThickCylinderWall(staticG, {
    rOut: R, wallT, yBot: foundH, h: eaveH, thetaStart, thetaLen,
    mat: mats.galvanized, innerMat: mats.interiorDark, name: 'siloWall',
  });

  // Cincin sambungan horizontal pelat bergelombang (44" ≈ 1,12 m GSI ring pitch) + 2 wind rings
  const ringSeg = arcSeg(R, 48);
  const seamTubeSeg = arcSeg(0.014);
  for (let ry = foundH + 1.12; ry < eaveTopY - 0.3; ry += 1.12) {
    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(R + 0.015, 0.014, seamTubeSeg, ringSeg, thetaLen),
      M.steel
    );
    seam.rotation.order = 'YXZ';
    seam.rotation.x = Math.PI / 2;
    seam.rotation.y = cutaway ? -Math.PI / 2 : 0;
    seam.position.y = ry;
    staticG.add(nm('siloWallRingSeam', seam));
  }
  for (const frac of [0.38, 0.72]) {
    const wr = new THREE.Mesh(
      new THREE.TorusGeometry(R + 0.10, 0.055, arcSeg(0.055), ringSeg, thetaLen),
      M.darkSteel
    );
    wr.rotation.order = 'YXZ';
    wr.rotation.x = Math.PI / 2;
    wr.rotation.y = cutaway ? -Math.PI / 2 : 0;
    wr.position.y = foundH + eaveH * frac;
    staticG.add(nm('siloWindRing', wr));
  }

  // Tulang pengaku vertikal luar (external stiffeners, InstancedMesh)
  const stiffAngles = [];
  for (let i = 0; i < nStiff; i++) {
    const a = (i / nStiff) * Math.PI * 2;
    if (cutaway && a > 0.03 && a < Math.PI * 0.5 - 0.03) continue;
    if (Math.abs(Math.atan2(Math.sin(a - doorAngle), Math.cos(a - doorAngle))) < 0.09) continue;
    stiffAngles.push(a);
  }
  const stiffGeo = new THREE.BoxGeometry(0.11, eaveH - 0.08, 0.12);
  const stiffIM = new THREE.InstancedMesh(stiffGeo, M.steel, stiffAngles.length);
  stiffIM.name = 'siloVerticalStiffeners';
  stiffIM.castShadow = true;
  stiffIM.receiveShadow = true;
  const dummy = new THREE.Object3D();
  stiffAngles.forEach((a, i) => {
    dummy.position.set(Math.sin(a) * (R + 0.05), foundH + eaveH / 2, Math.cos(a) * (R + 0.05));
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    stiffIM.setMatrixAt(i, dummy.matrix);
  });
  stiffIM.instanceMatrix.needsUpdate = true;
  instG.add(stiffIM);

  // --- 3. Atap kerucut 30° + rusuk Z-Tek + cincin puncak + ventilator + tangga berkurung + tangga atap ---
  const { peakY } = buildConicalRoofAndAccess(staticG, instG, {
    R, eaveTopY, peakR, roofRise, nRibs: nStiff, cutaway,
    ladderAngle, ladderStartY: foundH, matRoof: mats.galvanized, hasRingFoundation: true,
  });

  // --- 4. 2 Kipas aerasi sentrifugal + saluran transisi plenum (sisi -Z) ---
  for (const fanAng of [Math.PI * 0.85, Math.PI * 1.15]) {
    const fx = Math.sin(fanAng), fz = Math.cos(fanAng);
    const padDist = R + 1.16;
    const px = fx * padDist, pz = fz * padDist;
    const pad = rbox(1.48, 0.22, 1.56, M.concrete, BEVEL_PRESET.concrete);
    pad.position.set(px, 0.11, pz);
    pad.rotation.y = fanAng;
    staticG.add(nm('aerationFanPad', pad));

    // Saluran transisi baja masuk rapat ke pondasi/dinding bawah silo + flens sambung ke kipas
    const duct = rbox(0.56, 0.48, 0.72, M.darkSteel, BEVEL_PRESET.steel);
    duct.position.set(fx * (R + 0.30), 0.50, fz * (R + 0.30));
    duct.rotation.y = fanAng;
    staticG.add(nm('aerationPlenumDuct', duct));
    const ductFlange = rbox(0.64, 0.56, 0.06, M.steel, BEVEL_PRESET.plate);
    ductFlange.position.set(fx * (R + 0.62), 0.50, fz * (R + 0.62));
    ductFlange.rotation.y = fanAng;
    staticG.add(nm('aerationPlenumDuct', ductFlange));

    // Rumah keong kipas sentrifugal (profil CCW bersih 0 potong-diri R-FORM-01: buang bawah horizontal ke +X = arah silo)
    const volR = 0.44;
    const outTop = -0.02;
    const outXVol = 0.54;
    const arcStart = Math.asin(outTop / volR);
    const volS = new THREE.Shape();
    volS.moveTo(0, -volR);
    volS.lineTo(outXVol, -volR);
    volS.lineTo(outXVol, outTop);
    volS.lineTo(Math.cos(arcStart) * volR, outTop);
    volS.absarc(0, 0, volR, arcStart, Math.PI * 1.5, false);
    volS.closePath();
    const vol = extrude(volS, 0.42, mats.fanBlue, { bevel: 0.012 });
    vol.geometry.translate(0, 0, -0.21);
    const fg = new THREE.Group();
    fg.position.set(fx * (R + 1.14), 0.70, fz * (R + 1.14));
    fg.rotation.y = fanAng + Math.PI / 2;
    fg.add(nm('aerationFanVolute', vol));
    // Cincin hisap udara sisi luar (-Z lokal)
    const inRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, arcSeg(0.022), arcSeg(0.24)), M.steel);
    inRing.position.set(0, 0, -0.22);
    fg.add(nm('aerationFanInlet', inRing));
    const inCavity = cyl(0.22, 0.22, 0.03, mats.interiorDark);
    inCavity.rotation.x = Math.PI / 2;
    fg.add(nm('aerationFanInlet', at(inCavity, 0, 0, -0.215)));
    // Motor penggerak bersirip di sisi +Z lokal + dudukan baja rapat ke pad beton (y = 0,22 m → lokal y = -0,48)
    const motFlange = cyl(0.25, 0.25, 0.05, M.steel);
    motFlange.rotation.x = Math.PI / 2;
    fg.add(nm('aerationFanMotor', at(motFlange, 0, 0, 0.23)));
    const mot = cyl(0.21, 0.21, 0.50, M.darkSteel);
    mot.rotation.x = Math.PI / 2;
    fg.add(nm('aerationFanMotor', at(mot, 0, 0, 0.49)));
    const motCap = cyl(0.18, 0.21, 0.08, mats.fanBlue);
    motCap.rotation.x = Math.PI / 2;
    fg.add(nm('aerationFanMotor', at(motCap, 0, 0, 0.77)));
    // Kaki dudukan bawah keong & motor menapak tepat di atas pad beton (y = 0,22 m)
    fg.add(nm('aerationFanMount', at(rbox(0.56, 0.08, 0.96, M.darkSteel, BEVEL_PRESET.steel), 0.02, -0.44, 0.22)));
    fg.add(nm('aerationFanMount', at(rbox(0.32, 0.24, 0.34, M.darkSteel, BEVEL_PRESET.steel), 0, -0.30, 0.49)));
    staticG.add(fg);
  }

  // --- 5. Saluran reclaim auger/conveyor keluar dari dasar lantai silo ke sisi -X (bottomOutlet tepat y = 1,20 m → V Conveyor!) ---
  const outX = -(R + 2.60);
  const outY = 1.20;
  // Pondasi & portal kaki penopang berdiri di koridor bersih antara pondasi silo (R+0,38) & ekor V Conveyor (R+1,03+)
  const legX = -(R + 0.70);
  const legTopY = 1.46;
  const capTopY = 1.54;
  const armTopY = 1.62;
  staticG.add(nm('reclaimTunnelPad', at(rbox(0.64, 0.18, 1.40, M.concrete, BEVEL_PRESET.concrete), legX, 0.09, 0)));
  // Kotak keluar di dinding bawah silo (y = 0,58..1,14 m) → pipa/saluran miring naik melampaui ekor V Conveyor ke kepala buang (y = 1,90 m)
  staticG.add(nm('reclaimTunnelFlange', at(rbox(0.45, 0.56, 0.72, M.steel, BEVEL_PRESET.plate), -(R + 0.06), 0.86, 0)));
  staticG.add(nm('reclaimTunnelBody', pipeBetween(
    new THREE.Vector3(-(R - 0.15), 0.85, 0),
    new THREE.Vector3(outX + 0.06, 1.90, 0),
    0.22, M.darkSteel
  )));
  // Kepala kotak buang + gearbox + motor penggerak reclaim berflens di ujung luar (-X)
  staticG.add(nm('reclaimHeadBox', at(rbox(0.76, 0.52, 0.76, M.darkSteel, BEVEL_PRESET.steel), outX, 1.88, 0)));
  staticG.add(nm('reclaimGearbox', at(rbox(0.18, 0.36, 0.36, M.steel, BEVEL_PRESET.steel), outX - 0.46, 1.92, 0)));
  const recMot = cyl(0.155, 0.155, 0.38, mats.fanBlue);
  recMot.rotation.z = Math.PI / 2;
  staticG.add(nm('reclaimDriveMotor', at(recMot, outX - 0.73, 1.92, 0)));
  const recCap = cyl(0.13, 0.155, 0.08, M.darkSteel);
  recCap.rotation.z = Math.PI / 2;
  staticG.add(nm('reclaimDriveMotor', at(recCap, outX - 0.95, 1.92, 0)));
  // Portal kaki baja berpelat dasar + baut angkur → balok melintang → lengan kantilever berbraket dinding menopang reclaimHeadBox
  for (const sz of [-0.46, 0.46]) {
    staticG.add(nm('reclaimBasePlate', at(rbox(0.28, 0.025, 0.28, M.steel, BEVEL_PRESET.plate), legX, 0.1925, sz)));
    staticG.add(nm('reclaimSupportLeg', at(rbox(0.14, legTopY - 0.205, 0.14, M.darkSteel, BEVEL_PRESET.steel), legX, 0.205 + (legTopY - 0.205) / 2, sz)));
    for (const bx of [-0.09, 0.09]) {
      for (const bz of [-0.09, 0.09]) {
        const ab = createAnchorBolt(0.014, 0.036, M.steel, { name: 'reclaimAnchorBolt' });
        ab.position.set(legX + bx, 0.205, sz + bz);
        staticG.add(ab);
      }
    }
  }
  staticG.add(nm('reclaimSupportCap', at(rbox(0.18, capTopY - legTopY, 1.08, M.darkSteel, BEVEL_PRESET.steel), legX, (legTopY + capTopY) / 2, 0)));
  const armWallX = -Math.sqrt(R * R - 0.34 * 0.34);
  const armEndX = outX - 0.34;
  const armLen = armWallX - armEndX;
  for (const sz of [-0.34, 0.34]) {
    // Pelat braket dinding untuk lengan bawah & batang tarik atas (R-MATE-01)
    staticG.add(nm('reclaimWallBracket', at(rbox(0.06, 0.24, 0.22, M.steel, BEVEL_PRESET.plate), armWallX - 0.01, (capTopY + armTopY) / 2, sz)));
    staticG.add(nm('reclaimWallBracket', at(rbox(0.06, 0.26, 0.22, M.steel, BEVEL_PRESET.plate), armWallX - 0.01, 3.05, sz)));
    staticG.add(nm('reclaimWallBracket', at(rbox(0.14, 0.09, 0.08, M.steel, BEVEL_PRESET.plate), outX + 0.18, 2.16, sz)));
    staticG.add(nm('reclaimSupportArm', at(
      rbox(armLen, armTopY - capTopY, 0.10, M.darkSteel, BEVEL_PRESET.steel),
      (armWallX + armEndX) / 2, (capTopY + armTopY) / 2, sz
    )));
    staticG.add(nm('reclaimSupportBrace', pipeBetween(
      new THREE.Vector3(armWallX - 0.02, 3.05, sz),
      new THREE.Vector3(outX + 0.18, 2.16, sz),
      0.030, M.steel
    )));
  }
  // Corong buang persegi berflens tepat di bawah reclaimHeadBox (y = 1,20 .. 1,62 m)
  staticG.add(nm('reclaimDischargeChute', at(rbox(0.62, 0.40, 0.62, M.darkSteel, BEVEL_PRESET.plate), outX, outY + 0.28, 0)));
  staticG.add(nm('reclaimDischargeFlange', at(rbox(0.74, 0.05, 0.74, M.steel, BEVEL_PRESET.plate), outX, outY + 0.14, 0)));
  staticG.add(nm('reclaimDischargeSkirt', at(rbox(0.66, 0.14, 0.66, M.rubber, BEVEL_PRESET.rubber), outX, outY + 0.07, 0)));
  // Rangka gerbang geser BERONGGA (2 rel samping + palang ujung + aktuator, 0 tumpang tindih dengan dischargeGateBlade R-SURF-02!)
  for (const sz of [-0.38, 0.38]) {
    staticG.add(nm('reclaimGateFrame', at(rbox(1.42, 0.07, 0.07, M.darkSteel, BEVEL_PRESET.plate), outX - 0.30, outY + 0.16, sz)));
  }
  staticG.add(nm('reclaimGateFrame', at(rbox(0.08, 0.07, 0.83, M.darkSteel, BEVEL_PRESET.plate), outX - 0.99, outY + 0.16, 0)));
  const actCyl = cyl(0.042, 0.042, 0.46, M.steel);
  actCyl.rotation.z = Math.PI / 2;
  staticG.add(nm('reclaimGateActuator', at(actCyl, outX - 1.24, outY + 0.16, 0)));

  // --- 6. Pintu akses servis bawah berengsel (joint serviceDoor, sisi depan-kiri) ---
  const doorW = 0.96, doorH = 1.92;
  const dx = Math.sin(doorAngle) * (R + 0.04);
  const dz = Math.cos(doorAngle) * (R + 0.04);
  const doorFrameG = new THREE.Group();
  doorFrameG.position.set(dx, foundH + doorH / 2, dz);
  doorFrameG.rotation.y = doorAngle;
  doorFrameG.add(nm('serviceDoorFrame', at(rbox(doorW + 0.14, 0.07, 0.16, M.darkSteel, BEVEL_PRESET.steel), 0, doorH / 2 + 0.03, 0)));
  doorFrameG.add(nm('serviceDoorFrame', at(rbox(doorW + 0.14, 0.07, 0.16, M.darkSteel, BEVEL_PRESET.steel), 0, -doorH / 2 + 0.03, 0)));
  for (const sx of [-1, 1]) {
    doorFrameG.add(nm('serviceDoorFrame', at(rbox(0.07, doorH, 0.16, M.darkSteel, BEVEL_PRESET.steel), sx * (doorW / 2 + 0.035), 0, 0)));
  }
  doorFrameG.add(nm('serviceDoorRecess', at(rbox(doorW - 0.02, doorH - 0.02, 0.04, mats.interiorDark, { bevel: 0 }), 0, 0, -0.04)));
  staticG.add(doorFrameG);

  const doorPivot = pivot('serviceDoorPivot', -doorW / 2, 0, 0.05);
  const doorAnchor = new THREE.Group();
  doorAnchor.position.set(dx, foundH + doorH / 2, dz);
  doorAnchor.rotation.y = doorAngle;
  doorPivot.add(nm('serviceDoorLeaf', at(rbox(doorW, doorH - 0.04, 0.055, M.steel, BEVEL_PRESET.plate), doorW / 2, 0, 0)));
  doorPivot.add(nm('serviceDoorHandle', at(rbox(0.04, 0.18, 0.07, M.darkSteel, BEVEL_PRESET.plate), doorW - 0.10, 0, 0.045)));
  doorAnchor.add(doorPivot);

  // --- 7. Tutup palka puncak (joint roofHatch) & gerbang buang (joint dischargeGate) + aliran tuang ---
  const hatchPivot = pivot('roofHatchPivot', -0.49, peakY + 0.585, 0);
  hatchPivot.add(nm('roofHatchLid', at(cyl(0.50, 0.50, 0.05, M.steel), 0.49, 0.01, 0)));
  hatchPivot.add(nm('roofHatchHinge', at(rbox(0.18, 0.03, 0.12, M.darkSteel, BEVEL_PRESET.plate), 0.07, 0.015, 0)));
  hatchPivot.add(nm('roofHatchHandle', at(rbox(0.14, 0.04, 0.05, M.darkSteel, BEVEL_PRESET.plate), 0.85, 0.055, 0)));

  const gateBlade = nm('dischargeGateBlade', at(rbox(0.68, 0.028, 0.68, M.steel, BEVEL_PRESET.plate), outX, outY + 0.16, 0));
  // Aliran buang (§202) selebar rongga reclaimDischargeChute 0,62 m dikurangi tebal pelat ±2 cm
  const stream = createGrainStream({ name: 'dischargeGrainPour', grain, shape: { x: 0.58, z: 0.58 }, v0: 1.8, dust: 0.3, seed: 19 }); // ❓ 1,8 m/s
  stream.group.position.set(outX, outY + 0.02, 0);

  // --- 8. Tumpukan biji curah (R-BULK-01, lereng 27°) & Sweep Auger berputar di dasar ---
  const grainR = R - wallT - 0.06;
  const maxWallFillH = eaveH * 0.88;
  const conePeakH = Math.min(roofRise * 0.85, grainR * Math.tan(27 * DEG));
  const grainProf = [
    [0.01, 0],
    [grainR, 0],
    [grainR, maxWallFillH],
    [0.01, maxWallFillH + conePeakH],
  ];
  const grainMesh = nm('grainCargoPile', lathe(grainProf, mats.grain, arcSeg(grainR, 40)));
  grainMesh.position.y = foundH + 0.04;

  const augerPivot = pivot('sweepAugerPivot', 0, foundH + 0.24, 0);
  const augerLen = grainR - 0.35;
  const augerShaft = cyl(0.08, 0.08, augerLen, M.steel);
  augerShaft.rotation.z = Math.PI / 2;
  augerPivot.add(nm('sweepAugerShaft', at(augerShaft, augerLen / 2, 0, 0)));
  augerPivot.add(nm('sweepAugerHub', at(cyl(0.28, 0.32, 0.36, M.darkSteel), 0, 0, 0)));
  for (let fx = 0.45; fx < augerLen - 0.2; fx += 0.42) {
    const fl = cyl(0.18, 0.18, 0.035, M.safetyYel);
    fl.rotation.z = Math.PI / 2;
    augerPivot.add(nm('sweepAugerFlight', at(fl, fx, 0, 0)));
  }
  const wheel = cyl(0.16, 0.16, 0.08, M.rubber);
  wheel.rotation.x = Math.PI / 2;
  augerPivot.add(nm('sweepAugerWheel', at(wheel, augerLen, -0.06, 0)));

  mergeStaticByMaterial(staticG, 'flatSiloStructure', { recursive: true });
  root.add(staticG, instG, doorAnchor, hatchPivot, gateBlade, stream.group, grainMesh, augerPivot);

  const st = { cargoLevel: 0.78, dischargeGate: 0 };
  const syncCargo = () => {
    const vis = showCargo && st.cargoLevel > 0.02;
    grainMesh.visible = vis;
    if (vis) {
      grainMesh.scale.set(1, 0.08 + 0.92 * st.cargoLevel, 1);
    } else {
      grainMesh.scale.setScalar(0.01);
    }
    stream.set({ flow: vis && st.dischargeGate > 0.05 ? st.dischargeGate : 0 });
  };
  syncCargo();

  return {
    stream,
    streamFloor: outY - 0.85, // ❓ permukaan sabuk conveyor penerima ±0,35 m
    roofInletPos: new THREE.Vector3(0, peakY + 0.55, 0),
    bottomOutletPos: new THREE.Vector3(outX, outY, 0),
    truckLoadBayPos: new THREE.Vector3(0, 0, R + 3.5),
    applyCargoLevel(v) { st.cargoLevel = v; syncCargo(); },
    applyDischargeGate(v) {
      st.dischargeGate = v;
      gateBlade.position.x = outX - v * 0.62;
      syncCargo();
    },
    applyServiceDoor(v) { doorPivot.rotation.y = -v * 105 * DEG; },
    applyRoofHatch(deg) { hatchPivot.rotation.z = deg * DEG; },
    applySweepAuger(deg) { augerPivot.rotation.y = deg * DEG; },
    peakY,
  };
}
