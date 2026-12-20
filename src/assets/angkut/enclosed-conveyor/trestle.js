// Submodul struktur penopang, rangka galeri under-slung truss, catwalk, & tangga akses Conveyor Tertutup (V).
// Desain under-slung truss (📐 Bruks / Hi Roller): rangka galeri berada TEPAT DI BAWAH selubung konveyor
// sehingga kedua sisi selubung bebas halangan untuk pintu inspeksi, kaca intip multi-titik, & unit penggerak.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, ibeam, gussetPlate, pipeBetween, arcSeg,
  BEVEL_PRESET, at, nm, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';
import { createLadder } from '../../../komponen/ladder.js';

function addFooting(group, x, z, isTall, customPadH = null) {
  const padW = isTall ? 0.56 : 0.44;
  const padH = customPadH ?? (isTall ? 0.22 : 0.14);
  group.add(nm('concreteFooting', at(rbox(padW, padH, padW, M.concrete, BEVEL_PRESET.concrete), x, padH / 2, z)));
  const bpW = isTall ? 0.36 : 0.28;
  const bpH = 0.025;
  group.add(nm('trestleBasePlate', at(rbox(bpW, bpH, bpW, M.steel, BEVEL_PRESET.plate), x, padH + bpH / 2, z)));
  const off = bpW * 0.34;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bolt = createAnchorBolt(0.016, 0.04, M.steel, { washerMat: M.darkSteel, name: 'footingAnchorBolt' });
      bolt.position.set(x + sx * off, padH + bpH, z + sz * off);
      group.add(bolt);
    }
  }
  return padH + bpH;
}

export function computeSupportXs(spec) {
  const { spanLength, configuration, tailX, headX, tailEnclosed, headEnclosed } = spec;
  if (configuration === 'roof') return []; // ditopang pelana atap silo, tanpa kaki menembus silo
  if (spec.supportXs) return spec.supportXs.slice();
  const firstX = tailEnclosed ? tailX + 3.33 : tailX + 1.15;
  const lastX = headEnclosed ? headX - 2.65 : headX - 1.15;
  if (lastX <= firstX + 0.8) return [(firstX + lastX) / 2];
  if (configuration === 'gallery') {
    // Ruang bebas tengah ≥ 6,0 m agar truk curah T (lebar 2,5 m) leluasa lewat di kolong
    if (spanLength <= 18) return [firstX, lastX];
    if (spanLength === 24) return [firstX, -4.2, 4.2, lastX];
    if (spanLength <= 30) return [firstX, -5.2, 5.2, lastX];
    // Bentang galeri panjang (32..260 m): bagi otomatis per ~15,5 m (kolong lebar 14–16 m bebas jalan truk!)
    const span = lastX - firstX;
    const count = Math.max(2, Math.round(span / 15.5));
    const xs = [firstX];
    for (let i = 1; i < count; i++) xs.push(firstX + (span * i) / count);
    xs.push(lastX);
    return xs;
  }
  const step = configuration === 'apron' ? (spanLength > 36 ? 7.5 : 4.5) : 5.8;
  const xs = [firstX];
  const span = lastX - firstX;
  const count = Math.max(1, Math.round(span / step));
  for (let i = 1; i < count; i++) {
    xs.push(firstX + (span * i) / count);
  }
  xs.push(lastX);
  return xs;
}

export function buildTrestleAndTruss(spec, worldRoot, runRoot) {
  const {
    conveyorType, configuration, walkway,
    slopeRad, tailX, tailY, runLen,
    halfW, troughBotY, trussH, trussStartS,
    trussHalfW, walkwayW, catwalkZ, runToWorld,
  } = spec;

  const cos = Math.cos(slopeRad);
  const sin = Math.sin(slopeRad);
  const useUnderTruss = configuration === 'gallery' || configuration === 'roof' || (configuration === 'inclined' && runLen > trussStartS + 1.5);
  const bedBeamTopY = troughBotY;
  const bedBeamH = 0.14;
  const bedBeamBotY = bedBeamTopY - bedBeamH;
  const fullTrussBotY = bedBeamBotY - trussH;

  const staticWorld = new THREE.Group();
  staticWorld.name = 'trestleStatic';
  const staticRun = new THREE.Group();
  staticRun.name = 'trussStatic';

  // --- 1 & 2. Tapak pondasi + menara penopang H-beam (worldRoot, tegak y = 0) ---
  const supportXs = computeSupportXs(spec);
  const colHalfZ = trussHalfW;
  const colSize = configuration === 'apron' ? 0.14 : 0.22;

  for (const bx of supportXs) {
    const sAt = Math.max(0.2, Math.min(runLen - 0.2, (bx - tailX) / cos));
    const hasTrussAt = useUnderTruss && sAt >= trussStartS - 0.15;
    const localBotY = hasTrussAt ? fullTrussBotY : bedBeamBotY;
    const yCapTop = tailY + (bx - tailX) * Math.tan(slopeRad) + localBotY / cos;
    const isTall = yCapTop > 1.75;
    const capH = isTall ? 0.22 : 0.14;
    const yCapCenter = yCapTop - capH / 2;

    const capBotY = yCapTop - capH;
    const rawColH = capBotY - (isTall ? 0.245 : 0.165);
    const usePedestalOnly = !isTall && rawColH < 0.24;

    for (const sz of [-1, 1]) {
      const cz = sz * colHalfZ;
      if (usePedestalOnly) {
        // Dudukan pedestal beton-baja rendah langsung menopang balok kepala tanpa kolom H-beam bantet (< 24 cm)
        const pedH = Math.max(0.12, capBotY - 0.025);
        addFooting(staticWorld, bx, cz, false, pedH);
      } else {
        const baseTopY = addFooting(staticWorld, bx, cz, isTall);
        const colH = Math.max(0.24, capBotY - baseTopY);
        const col = ibeam(colSize, colSize, colH, M.darkSteel, { axis: 'y', bevel: BEVEL_PRESET.structural.bevel });
        staticWorld.add(nm('trestleColumn', at(col, bx, baseTopY + colH / 2, cz)));
        if (colH > 0.35) {
          const gs = isTall ? 0.24 : 0.14;
          const gPlate = gussetPlate(gs, gs, 0.024, M.darkSteel);
          gPlate.rotation.x = Math.PI;
          gPlate.rotation.y = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
          gPlate.position.set(bx, capBotY, cz - sz * (colSize * 0.42));
          staticWorld.add(nm('trestleGusset', gPlate));
        }
      }
    }

    const capLen = colHalfZ * 2 + colSize + 0.08;
    staticWorld.add(nm('trestleCapBeam', at(rbox(colSize + 0.06, capH, capLen, M.darkSteel, BEVEL_PRESET.structural), bx, yCapCenter, 0)));
    staticWorld.add(nm('trestleCapBeam', at(rbox(colSize + 0.12, 0.032, capLen + 0.04, M.darkSteel, BEVEL_PRESET.plate), bx, yCapTop - 0.016, 0)));

    if (isTall) {
      const tiers = yCapTop > 4.2 ? 2 : 1;
      const yStart = 0.28;
      const yEnd = yCapTop - capH - 0.18;
      for (let ti = 0; ti < tiers; ti++) {
        const y0 = yStart + ((yEnd - yStart) * ti) / tiers;
        const y1 = yStart + ((yEnd - yStart) * (ti + 1)) / tiers;
        staticWorld.add(nm('trestleTieBeam', pipeBetween(
          new THREE.Vector3(bx, y0, -colHalfZ),
          new THREE.Vector3(bx, y0, colHalfZ),
          0.048, M.darkSteel
        )));
        staticWorld.add(nm('trestleXBrace', pipeBetween(
          new THREE.Vector3(bx, y0, -colHalfZ),
          new THREE.Vector3(bx, y1, colHalfZ),
          0.036, M.darkSteel
        )));
        staticWorld.add(nm('trestleXBrace', pipeBetween(
          new THREE.Vector3(bx, y0, colHalfZ),
          new THREE.Vector3(bx, y1, -colHalfZ),
          0.036, M.darkSteel
        )));
      }
    } else if (yCapTop > 0.55) {
      staticWorld.add(nm('trestleTieBeam', pipeBetween(
        new THREE.Vector3(bx, 0.24, -colHalfZ),
        new THREE.Vector3(bx, 0.24, colHalfZ),
        0.034, M.darkSteel
      )));
    }
  }

  // --- 3. Gelagar duduk & rangka galeri under-slung Warren Truss (runRoot) ---
  const modStep = runLen > 120 ? 5.0 : runLen > 40 ? 3.5 : 2.0;
  const nMod = Math.max(4, Math.round(runLen / modStep));
  const actualStep = runLen / nMod;

  // Balok memanjang atas penyangga langsung selubung konveyor (seluruh bentang)
  for (const sz of [-1, 1]) {
    staticRun.add(nm('conveyorBedBeam', at(
      ibeam(0.11, bedBeamH, runLen + 0.16, M.darkSteel, { axis: 'x', bevel: BEVEL_PRESET.steel.bevel }),
      runLen / 2, bedBeamBotY + bedBeamH / 2, sz * trussHalfW
    )));
  }
  // Balok melintang bawah (transom) setiap 2 m, berhenti sebelum zona corong buang kepala (runLen - 0.65)
  for (let i = 0; i <= nMod; i++) {
    const sx = i * actualStep;
    if (sx > runLen - 0.65) continue;
    staticRun.add(nm('trussTransom', at(
      ibeam(0.10, 0.11, halfW * 2 + 0.18, M.darkSteel, { axis: 'z', bevel: BEVEL_PRESET.steel.bevel }),
      sx, bedBeamBotY + 0.06, 0
    )));
  }
  // Transom penutup tepat di belakang corong buang kepala
  staticRun.add(nm('trussTransom', at(
    ibeam(0.10, 0.11, halfW * 2 + 0.18, M.darkSteel, { axis: 'z', bevel: BEVEL_PRESET.steel.bevel }),
    runLen - 0.72, bedBeamBotY + 0.06, 0
  )));

  // Rangka under-slung Warren Truss di bawah conveyorBedBeam (hanya di zona elevasi cukup tinggi)
  if (useUnderTruss) {
    const tStart = (configuration === 'gallery' || configuration === 'roof') ? 0 : trussStartS;
    const tLen = runLen - tStart;
    const trussBay = tLen > 120 ? 5.0 : tLen > 40 ? 3.5 : 2.0;
    const nTruss = Math.max(2, Math.round(tLen / trussBay));
    const tStep = tLen / nTruss;

    for (const sz of [-1, 1]) {
      const tz = sz * trussHalfW;
      staticRun.add(nm('trussBottomChord', at(
        ibeam(0.11, 0.12, tLen, M.darkSteel, { axis: 'x', bevel: BEVEL_PRESET.steel.bevel }),
        tStart + tLen / 2, fullTrussBotY + 0.06, tz
      )));
      for (let i = 0; i <= nTruss; i++) {
        const sx = tStart + i * tStep;
        staticRun.add(nm('trussPost', at(
          rbox(0.08, trussH - 0.08, 0.08, M.darkSteel, BEVEL_PRESET.steel),
          sx, fullTrussBotY + trussH / 2, tz
        )));
        if (i < nTruss) {
          const sxNext = tStart + (i + 1) * tStep;
          const up = i % 2 === 0;
          staticRun.add(nm('trussDiagonal', pipeBetween(
            new THREE.Vector3(sx, up ? fullTrussBotY + 0.08 : bedBeamBotY - 0.04, tz),
            new THREE.Vector3(sxNext, up ? bedBeamBotY - 0.04 : fullTrussBotY + 0.08, tz),
            0.036, M.darkSteel
          )));
        }
      }
    }
    // Pengaku melintang bawah rangka truss (tetap menyisakan ruang bebas untuk headDischargeChute)
    for (let i = 0; i <= nTruss; i++) {
      const sx = tStart + i * tStep;
      if (sx > runLen - 0.65) continue;
      staticRun.add(nm('trussLowerTie', at(
        rbox(0.08, 0.08, trussHalfW * 2, M.darkSteel, BEVEL_PRESET.steel),
        sx, fullTrussBotY + 0.05, 0
      )));
    }
    staticRun.add(nm('trussLowerTie', at(
      rbox(0.08, 0.08, trussHalfW * 2, M.darkSteel, BEVEL_PRESET.steel),
      runLen - 0.72, fullTrussBotY + 0.05, 0
    )));
  }

  // --- 4. Jalur inspeksi catwalk kisi baja & pagar pengaman 1,1 m (-Z darat) ---
  if (walkway) {
    const deckY = bedBeamBotY + 0.09;
    const innerEdgeZ = -halfW - 0.10;
    const outerEdgeZ = catwalkZ - walkwayW / 2;
    const catStart = spec.tailEnclosed ? Math.min(runLen * 0.4, 2.55) : 0;
    const catEnd = spec.headEnclosed ? Math.max(catStart + 1.5, runLen - 2.00) : runLen;
    const catLen = catEnd - catStart;
    const catMid = (catStart + catEnd) / 2;

    staticRun.add(nm('catwalkStringer', at(
      rbox(catLen, 0.09, 0.06, M.darkSteel, BEVEL_PRESET.steel),
      catMid, deckY - 0.03, outerEdgeZ
    )));
    staticRun.add(nm('catwalkStringer', at(
      rbox(catLen, 0.09, 0.06, M.darkSteel, BEVEL_PRESET.steel),
      catMid, deckY - 0.03, innerEdgeZ
    )));

    for (let i = 0; i < nMod; i++) {
      const g0 = Math.max(catStart, i * actualStep);
      const g1 = Math.min(catEnd, (i + 1) * actualStep);
      const gLen = g1 - g0;
      if (gLen < 0.06) continue;
      staticRun.add(nm('catwalkGrating', at(
        rbox(gLen - 0.02, 0.035, walkwayW - 0.04, M.grating, BEVEL_PRESET.plate),
        (g0 + g1) / 2, deckY, catwalkZ
      )));
    }
    // Titik bukaan gerbang resmi di pagar & papan tepi catwalk untuk pintu masuk tangga (0 halangan, kompensasi miring 15°!)
    const hasGroundLadder = configuration !== 'roof';
    const headCatS = spec.headEnclosed ? Math.max(catStart + 1.2, catEnd - 1.0) : runLen - 1.0;
    const gateCenterS = (configuration === 'inclined' || configuration === 'gallery') ? headCatS : catStart + 2.2;
    const slopeShift = configuration === 'inclined' ? 0.34 : 0;
    const gateS0 = hasGroundLadder ? Math.max(catStart + 0.25, gateCenterS - 0.40) : -1;
    const gateS1 = hasGroundLadder ? Math.min(catEnd - 0.25, gateCenterS + 0.40 + slopeShift) : -1;
    const railSpans = hasGroundLadder ? [[catStart, gateS0], [gateS1, catEnd]] : [[catStart, catEnd]];

    for (const [seg0, seg1] of railSpans) {
      const segL = seg1 - seg0;
      if (segL < 0.08) continue;
      staticRun.add(nm('catwalkToeBoard', at(
        rbox(segL, 0.12, 0.028, M.safetyYel, BEVEL_PRESET.plate),
        (seg0 + seg1) / 2, deckY + 0.07, outerEdgeZ - 0.015
      )));
    }

    const railH = 1.10;
    const armLen = Math.abs(outerEdgeZ - (-trussHalfW));
    const tMin = (configuration === 'gallery' || configuration === 'roof') ? 0 : trussStartS;
    const addCatSupportAt = (sx, withPost = true) => {
      staticRun.add(nm('catwalkBracket', at(
        rbox(0.07, 0.08, armLen + 0.08, M.darkSteel, BEVEL_PRESET.steel),
        sx, bedBeamBotY + 0.04, -trussHalfW - armLen / 2
      )));
      if (useUnderTruss && sx >= tMin) {
        staticRun.add(nm('catwalkBrace', pipeBetween(
          new THREE.Vector3(sx, bedBeamBotY + 0.02, outerEdgeZ + 0.10),
          new THREE.Vector3(sx, bedBeamBotY - 0.36, -trussHalfW),
          0.024, M.darkSteel
        )));
      }
      if (withPost && !(hasGroundLadder && sx > gateS0 + 0.06 && sx < gateS1 - 0.06)) {
        staticRun.add(nm('catwalkPost', at(
          rbox(0.048, railH, 0.048, M.safetyYel, BEVEL_PRESET.plate),
          sx, deckY + railH / 2, outerEdgeZ
        )));
      }
    };
    for (let i = 0; i <= nMod; i++) {
      const sx = i * actualStep;
      if (sx < catStart - 0.05 || sx > catEnd + 0.05) continue;
      addCatSupportAt(sx);
    }
    if (spec.tailEnclosed) addCatSupportAt(catStart);
    if (spec.headEnclosed) addCatSupportAt(catEnd);
    // 2 tiang kusen gerbang di tepi bukaan tangga + 2 tiang ujung dalam di kedua ujung catwalk (0 rel ujung melayang!)
    if (hasGroundLadder) {
      for (const gx of [gateS0, gateS1]) {
        staticRun.add(nm('catwalkPost', at(rbox(0.048, railH, 0.048, M.safetyYel, BEVEL_PRESET.plate), gx, deckY + railH / 2, outerEdgeZ)));
      }
    }
    for (const endX of [catStart, catEnd]) {
      staticRun.add(nm('catwalkEndPost', at(rbox(0.048, railH, 0.048, M.safetyYel, BEVEL_PRESET.plate), endX, deckY + railH / 2, innerEdgeZ)));
    }

    for (const ry of [deckY + railH - 0.02, deckY + railH * 0.52]) {
      for (const [seg0, seg1] of railSpans) {
        if (seg1 - seg0 < 0.08) continue;
        staticRun.add(nm('catwalkHandrail', pipeBetween(
          new THREE.Vector3(seg0, ry, outerEdgeZ),
          new THREE.Vector3(seg1, ry, outerEdgeZ),
          0.022, M.safetyYel
        )));
      }
      staticRun.add(nm('catwalkEndRail', pipeBetween(
        new THREE.Vector3(catStart, ry, outerEdgeZ),
        new THREE.Vector3(catStart, ry, innerEdgeZ),
        0.022, M.safetyYel
      )));
      staticRun.add(nm('catwalkEndRail', pipeBetween(
        new THREE.Vector3(catEnd, ry, outerEdgeZ),
        new THREE.Vector3(catEnd, ry, innerEdgeZ),
        0.022, M.safetyYel
      )));
    }

    // Tangga akses ke catwalk (worldRoot, menapak y = 0 & tersambung rapat ke bukaan gerbang catwalk)
    const headCatPt = runToWorld(headCatS, deckY, 0);
    const headCatX = headCatPt.x;
    const headCatY = headCatPt.y;
    if (!hasGroundLadder) {
      // Mode atap silo: akses lewat tangga atap silo & menara Bucket Elevator, tanpa tangga turun ke tanah
    } else if (configuration === 'inclined' || configuration === 'gallery') {
      const ladZ = outerEdgeZ - 0.22;
      const footPadY = addFooting(staticWorld, headCatX, ladZ, false);
      const ladTopY = headCatY + 1.05;
      const ladH = ladTopY - footPadY;
      const lad = createLadder(0.46, ladH, M.safetyYel, 0.30);
      lad.position.set(headCatX, footPadY, ladZ);
      staticWorld.add(lad);

      staticWorld.add(nm('ladderLandingBridge', at(
        rbox(0.68, 0.04, 0.34, M.grating, BEVEL_PRESET.plate),
        headCatX, headCatY, outerEdgeZ - 0.12
      )));
      for (const sx of [-0.30, 0.30]) {
        staticWorld.add(nm('ladderBridgeRail', pipeBetween(
          new THREE.Vector3(headCatX + sx, headCatY + 0.02, ladZ),
          new THREE.Vector3(headCatX + sx, headCatY + 1.05, outerEdgeZ),
          0.02, M.safetyYel
        )));
        staticWorld.add(nm('ladderBridgeRail', pipeBetween(
          new THREE.Vector3(headCatX + sx, headCatY + 1.05, ladZ),
          new THREE.Vector3(headCatX + sx, headCatY + 1.05, outerEdgeZ),
          0.02, M.safetyYel
        )));
      }
      if (ladH > 2.6) {
        const cageR = 0.38;
        const cageStartY = Math.max(footPadY + 2.2, headCatY - 2.4);
        const cageZ = ladZ - 0.18;
        const tubeSeg = arcSeg(0.016);
        const ringSeg = arcSeg(cageR);
        for (let cy = cageStartY; cy <= ladTopY - 0.1; cy += 1.05) {
          const hoop = new THREE.Mesh(
            new THREE.TorusGeometry(cageR, 0.016, tubeSeg, ringSeg, Math.PI * 1.45),
            M.darkSteel
          );
          hoop.rotation.x = Math.PI / 2;
          hoop.rotation.z = Math.PI * 0.78;
          hoop.position.set(headCatX, cy, cageZ);
          staticWorld.add(nm('ladderSafetyCage', hoop));
        }
        for (const aDeg of [-145, -90, -35]) {
          const rad = (aDeg * Math.PI) / 180;
          const bx = headCatX + cageR * Math.cos(rad);
          const bz = cageZ + cageR * Math.sin(rad);
          staticWorld.add(nm('ladderSafetyCageBar', pipeBetween(
            new THREE.Vector3(bx, cageStartY, bz),
            new THREE.Vector3(bx, ladTopY - 0.1, bz),
            0.014, M.darkSteel
          )));
        }
      }
    } else {
      const lowX = tailX + catStart + 2.2;
      const lowY = tailY + deckY;
      const steps = 3;
      const stepD = 0.24;
      for (let i = 0; i < steps; i++) {
        const sy = ((i + 1) / (steps + 1)) * lowY;
        const sz = outerEdgeZ - (steps - i) * stepD + 0.08;
        staticWorld.add(nm('catwalkEntryStep', at(
          rbox(0.66, 0.035, stepD, M.grating, BEVEL_PRESET.plate),
          lowX, sy, sz
        )));
      }
      for (const sx of [-0.33, 0.33]) {
        const zBot = outerEdgeZ - steps * stepD - 0.04;
        staticWorld.add(nm('catwalkEntryStringer', pipeBetween(
          new THREE.Vector3(lowX + sx, 0.03, zBot),
          new THREE.Vector3(lowX + sx, lowY, outerEdgeZ),
          0.025, M.darkSteel
        )));
        staticWorld.add(nm('catwalkEntryRail', pipeBetween(
          new THREE.Vector3(lowX + sx, 0.85, zBot),
          new THREE.Vector3(lowX + sx, lowY + railH - 0.02, outerEdgeZ),
          0.02, M.safetyYel
        )));
        staticWorld.add(nm('catwalkEntryPost', pipeBetween(
          new THREE.Vector3(lowX + sx, 0.02, zBot),
          new THREE.Vector3(lowX + sx, 0.85, zBot),
          0.02, M.safetyYel
        )));
      }
    }
  }

  // Struktur statis miring digabung di grup tegak worldRoot agar Box3 & lantai Viewer akurat (R-SCALE-01)
  runRoot.add(staticRun);
  mergeStaticByMaterial(staticWorld, 'trestleStructure', { recursive: true });
  mergeStaticUpright(staticRun, worldRoot, 'trussStructure');
  worldRoot.add(staticWorld);
}
