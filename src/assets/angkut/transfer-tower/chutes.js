// Submodul corong masuk/keluar berflens berongga berbaut + penyangga gusset,
// serta katup pengarah (diverter) & aktuator berbraket yang terhubung secara mekanis untuk X Menara Transfer.
// Sumber: 📐 spek menara transfer curah kering (R-FORM-01, R-MATE-01, R-MESH-01, R-MESH-02).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  BEVEL_PRESET,
  rbox,
  cyl,
  gussetPlate,
  roundedEar,
  facets,
  at,
  nm,
  pivot,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

const PI = Math.PI;
const DEG = PI / 180;

// Bangun flens sambungan berongga 4 sisi (bukan blok buntu!) + rongga gelap + 8 baut keliling.
function addHollowFlange(parent, w, h, thick, { axis = 'x', x = 0, y = 0, z = 0, rim = 0.085, mat = M.darkSteel, throatMat }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const iw = Math.max(0.12, w - rim * 2);
  const ih = Math.max(0.12, h - rim * 2);
  // 4 batang tepi flens di bidang XY lokal (normal +Z lokal)
  g.add(nm('chuteFlange', at(rbox(w, rim, thick, mat, BEVEL_PRESET.plate), 0, (h - rim) / 2, 0)));
  g.add(nm('chuteFlange', at(rbox(w, rim, thick, mat, BEVEL_PRESET.plate), 0, -(h - rim) / 2, 0)));
  g.add(nm('chuteFlange', at(rbox(rim, ih, thick, mat, BEVEL_PRESET.plate), -(w - rim) / 2, 0, 0)));
  g.add(nm('chuteFlange', at(rbox(rim, ih, thick, mat, BEVEL_PRESET.plate), +(w - rim) / 2, 0, 0)));
  // Rongga gelap mundur 0,8 cm di balik muka flens (di depan ujung saluran) agar mulut corong terlihat nyata berlubang
  g.add(nm('chuteThroat', at(rbox(iw, ih, 0.016, throatMat, { bevel: 0.002, seg: 1 }), 0, 0, thick * 0.18)));
  // 8 baut flens segi-6 di sekeliling bingkai
  const bx = w / 2 - rim * 0.45;
  const by = h / 2 - rim * 0.45;
  for (const [px, py] of [[-bx, -by], [0, -by], [bx, -by], [bx, 0], [bx, by], [0, by], [-bx, by], [-bx, 0]]) {
    const b = cyl(0.013, 0.013, thick + 0.022, M.steel, facets(6));
    b.rotation.x = PI / 2;
    g.add(nm('chuteBolt', at(b, px, py, 0)));
  }
  if (axis === '+x') g.rotation.y = PI / 2;
  else if (axis === '-x') g.rotation.y = -PI / 2;
  else if (axis === '+y') g.rotation.x = -PI / 2;
  else if (axis === '-y') g.rotation.x = PI / 2;
  else if (axis === '-z') g.rotation.y = PI;
  parent.add(g);
}

// Bangun 1 corong samping menonjol horizontal keluar dinding + flens berongga + kerah dinding + 2 gusset penopang.
function addSideChuteStub(parent, { dir, wallCoord, outCoord, y, name, chuteMat, frameMat, throatMat }) {
  const stubLen = Math.abs(outCoord - wallCoord);
  const w = 0.66;
  const h = 0.64;
  const flangeT = 0.055;
  const mid = (wallCoord + outCoord) / 2;

  if (dir === '+x' || dir === '-x') {
    const s = dir === '+x' ? 1 : -1;
    const ductLen = stubLen + 0.08;
    parent.add(nm(name, at(rbox(ductLen, h, w, chuteMat, BEVEL_PRESET.steel), outCoord - s * (flangeT + ductLen / 2 - 0.015), y, 0)));
    parent.add(nm('chuteWallCollar', at(rbox(0.07, h + 0.12, w + 0.12, M.darkSteel, BEVEL_PRESET.plate), wallCoord + s * 0.02, y, 0)));
    addHollowFlange(parent, w + 0.16, h + 0.16, flangeT, { axis: dir, x: outCoord - s * (flangeT / 2), y, z: 0, throatMat });
    // 2 pelat gusset segitiga penopang di bawah corong (rotasi murni, 0 skala negatif R-MESH-02)
    for (const sz of [-0.24, 0.24]) {
      const gs = gussetPlate(stubLen * 0.78, 0.40, 0.020, frameMat);
      gs.position.set(wallCoord, y - h / 2, sz);
      if (s > 0) gs.rotation.x = PI; // +X, -Y
      else gs.rotation.z = PI;       // -X, -Y
      parent.add(nm('chuteSupport', gs));
    }
  } else {
    // Cabang belakang (-Z)
    const ductLen = stubLen + 0.08;
    parent.add(nm(name, at(rbox(w, h, ductLen, chuteMat, BEVEL_PRESET.steel), 0, y, outCoord + (flangeT + ductLen / 2 - 0.015))));
    parent.add(nm('chuteWallCollar', at(rbox(w + 0.12, h + 0.12, 0.07, M.darkSteel, BEVEL_PRESET.plate), 0, y, wallCoord - 0.02)));
    addHollowFlange(parent, w + 0.16, h + 0.16, flangeT, { axis: '-z', x: 0, y, z: outCoord + flangeT / 2, throatMat });
    for (const sx of [-0.24, 0.24]) {
      const gs = gussetPlate(stubLen * 0.78, 0.40, 0.020, frameMat);
      gs.position.set(sx, y - h / 2, wallCoord);
      gs.rotation.order = 'YXZ';
      gs.rotation.set(PI, PI / 2, 0); // -Z, -Y (det = +1)
      parent.add(nm('chuteSupport', gs));
    }
  }
}

export function buildChutesAndDiverter(R, ctx, mats) {
  const {
    H, D, hw, hd, eaveY, outletBotY, sideInY, sideInHighY, sideOutY, sideInOutX, sideOutX,
    branchOutZ, hasOutPlusX, hasOutMinusZ, isRightTurn, hasBranchIn, boxBotY, boxH, actY,
    throughWall, hasTopInlet, keepBranchStub, topInletX = 0, topInletZ = 0, topInletY = H + 0.45,
    roofYAt, halfSpanZ, roofRise,
  } = ctx;
  const { chuteMat, frameMat, accentMat, throatMat } = mats;

  const chuteGrp = new THREE.Group();
  chuteGrp.name = 'chuteAssembly';

  // 1. Corong masuk atas (puncak tepat di topInletY, default H + 0,45 m) + kerah atap + flens berongga berbaut
  if (hasTopInlet) {
    const isOffset = Math.abs(topInletX) > 0.05 || Math.abs(topInletZ) > 0.05;
    const baseRoofY = isOffset ? roofYAt(Math.abs(topInletZ) + 0.46) - 0.14 : (H + 0.405 - 0.80);
    const topChuteH = Math.max(0.80, (topInletY - 0.045) - baseRoofY);
    chuteGrp.add(nm('inletTopChute', at(rbox(0.90, topChuteH, 0.90, chuteMat, BEVEL_PRESET.steel), topInletX, baseRoofY + topChuteH / 2, topInletZ)));
    const collar = rbox(1.06, 0.14, 1.06, M.darkSteel, BEVEL_PRESET.plate);
    collar.position.set(topInletX, isOffset ? roofYAt(Math.abs(topInletZ)) + 0.02 : H + 0.02, topInletZ);
    if (isOffset && Math.abs(topInletZ) > 0.05) {
      collar.rotation.x = Math.sign(topInletZ) * Math.atan2(roofRise, halfSpanZ);
    }
    chuteGrp.add(nm('chuteRoofCollar', collar));
    addHollowFlange(chuteGrp, 1.10, 1.10, 0.055, { axis: '+y', x: topInletX, y: topInletY - 0.028, z: topInletZ, throatMat });
  }

  // 2. Badan kotak corong pengarah internal & corong samping/bawah (hanya pada mode non-throughWall, atau cabang khusus keepBranchStub)
  if (!throughWall) {
    chuteGrp.add(nm('transferBox', at(rbox(1.16, boxH, 1.16, chuteMat, BEVEL_PRESET.steel), 0, boxBotY + boxH / 2, 0)));

    if (isRightTurn) {
      const inZLen = hd - 0.45;
      chuteGrp.add(nm('inletInternalDuct', at(rbox(0.64, 0.62, inZLen, chuteMat, BEVEL_PRESET.steel), 0, sideInY, -(0.45 + inZLen / 2))));
      addSideChuteStub(chuteGrp, { dir: '-z', wallCoord: -hd, outCoord: branchOutZ, y: sideInY, name: 'inletSideChute', chuteMat, frameMat, throatMat });

      if (hasBranchIn) {
        const brInLen = hw - 0.45;
        chuteGrp.add(nm('inletInternalDuct', at(rbox(brInLen, 0.62, 0.64, chuteMat, BEVEL_PRESET.steel), 0.45 + brInLen / 2, sideInHighY, 0)));
        addSideChuteStub(chuteGrp, { dir: '+x', wallCoord: hw, outCoord: sideOutX, y: sideInHighY, name: 'inletBranchChute', chuteMat, frameMat, throatMat });
      }

      const outXLen = hw - 0.45;
      chuteGrp.add(nm('outletInternalDuct', at(rbox(outXLen, 0.60, 0.64, chuteMat, BEVEL_PRESET.steel), -(0.45 + outXLen / 2), sideOutY, 0)));
      addSideChuteStub(chuteGrp, { dir: '-x', wallCoord: -hw, outCoord: sideInOutX, y: sideOutY, name: 'outletSideChute', chuteMat, frameMat, throatMat });
    } else {
      const inInternalLen = hw - 0.45;
      chuteGrp.add(nm('inletInternalDuct', at(rbox(inInternalLen, 0.62, 0.64, chuteMat, BEVEL_PRESET.steel), -(0.45 + inInternalLen / 2), sideInY, 0)));
      addSideChuteStub(chuteGrp, { dir: '-x', wallCoord: -hw, outCoord: sideInOutX, y: sideInY, name: 'inletSideChute', chuteMat, frameMat, throatMat });

      if (hasOutPlusX) {
        const outIntLen = hw - 0.45;
        chuteGrp.add(nm('outletInternalDuct', at(rbox(outIntLen, 0.60, 0.64, chuteMat, BEVEL_PRESET.steel), 0.45 + outIntLen / 2, sideOutY, 0)));
        addSideChuteStub(chuteGrp, { dir: '+x', wallCoord: hw, outCoord: sideOutX, y: sideOutY, name: 'outletSideChute', chuteMat, frameMat, throatMat });
      }
      if (hasOutMinusZ) {
        const brIntLen = hd - 0.45;
        chuteGrp.add(nm('branchInternalDuct', at(rbox(0.64, 0.60, brIntLen, chuteMat, BEVEL_PRESET.steel), 0, sideOutY, -(0.45 + brIntLen / 2))));
        addSideChuteStub(chuteGrp, { dir: '-z', wallCoord: -hd, outCoord: branchOutZ, y: sideOutY, name: 'branchSideChute', chuteMat, frameMat, throatMat });
      }
    }

    const dropH = Math.max(0.36, boxBotY - outletBotY - 0.04);
    chuteGrp.add(nm('outletBottomChute', at(cyl(0.54, 0.38, dropH, chuteMat), 0, outletBotY + 0.04 + dropH / 2, 0)));
    addHollowFlange(chuteGrp, 0.86, 0.86, 0.055, { axis: '-y', x: 0, y: outletBotY + 0.028, z: 0, throatMat });
  } else if (keepBranchStub) {
    // Cabang corong gravitasi eksternal (contoh: X_west_unload → E_west.bootIn)
    addSideChuteStub(chuteGrp, { dir: '-z', wallCoord: -hd, outCoord: branchOutZ, y: sideOutY, name: 'branchSideChute', chuteMat, frameMat, throatMat });
  }

  // 6. Dudukan bantalan poros katup & braket aktuator menempel penuh ke dinding +Z (0 melayang! R-MATE-01)
  const mechZ = hd + 0.12;
  const actX = 0.30;
  const actBaseY = actY - 0.70;
  const bodyH = 0.36;
  chuteGrp.add(nm('diverterBearing', at(rbox(0.18, 0.18, 0.08, M.darkSteel, BEVEL_PRESET.plate), 0, actY, hd + 0.03)));
  chuteGrp.add(nm('actuatorBracket', at(rbox(0.16, 0.09, 0.19, M.darkSteel, BEVEL_PRESET.plate), actX, actBaseY, hd + 0.085)));
  chuteGrp.add(nm('actuatorClamp', at(rbox(0.15, 0.06, 0.17, M.darkSteel, BEVEL_PRESET.plate), actX, actBaseY + bodyH - 0.06, hd + 0.075)));
  // Kuping clevis ujung bulat (roundedEar dari helpers.js) menopang pangkal silinder aktuator
  for (const dx of [-0.045, 0.045]) {
    const ear = roundedEar(0.06, 0.038, 0.020, M.darkSteel, { name: 'actuatorClevis' });
    ear.rotation.z = PI / 2;
    ear.rotation.y = PI / 2;
    chuteGrp.add(at(ear, actX + dx, actBaseY + 0.02, mechZ));
  }
  chuteGrp.add(nm('actuatorBody', at(cyl(0.052, 0.052, bodyH, M.darkSteel), actX, actBaseY + 0.05 + bodyH / 2, mechZ)));

  mergeStaticByMaterial(chuteGrp, 'chuteAssembly', { recursive: true });
  R.add(chuteGrp);

  // 7. Joint Katup Pengarah Internal + Tuas Indikator Eksternal + Batang & Tautan Aktuator (terhubung mekanis!)
  const leverLen = actX; // 0,30 m — ujung tuas tepat bertemu garis aktuator di x = +0,30 m
  const flapPivot = pivot('diverterPivot', 0, actY, 0);
  if (!throughWall) {
    const shaft = cyl(0.030, 0.030, D + 0.28, M.steel);
    shaft.rotation.x = PI / 2;
    flapPivot.add(nm('diverterShaft', shaft));
    const blade = rbox(0.04, 0.86, 0.92, accentMat, BEVEL_PRESET.plate);
    blade.position.set(0, -0.34, 0);
    flapPivot.add(nm('diverterBlade', blade));
  } else {
    // Pada throughWall hanya poros pendek bagian luar dinding +Z agar tidak menabrak belt di tengah menara
    const shaft = cyl(0.030, 0.030, 0.32, M.steel);
    shaft.rotation.x = PI / 2;
    shaft.position.z = hd + 0.02;
    flapPivot.add(nm('diverterShaft', shaft));
  }
  // Tuas kuning horizontal dari x = 0 ke x = +leverLen di luar dinding +Z + pin ujung
  const lever = rbox(leverLen + 0.06, 0.06, 0.032, accentMat, BEVEL_PRESET.plate);
  lever.position.set(leverLen / 2, 0, mechZ);
  flapPivot.add(nm('diverterLever', lever));
  const leverPin = cyl(0.018, 0.018, 0.075, M.steel);
  leverPin.rotation.x = PI / 2;
  flapPivot.add(nm('diverterLeverPin', at(leverPin, leverLen, 0, mechZ)));
  R.add(flapPivot);

  // Batang piston krom bergerak naik-turun + tautan penghubung (actuatorLink) ke pin ujung tuas
  const rodLen = 0.44;
  const actuatorRod = nm('actuatorRod', at(cyl(0.022, 0.022, rodLen, M.steel), actX, actY - rodLen / 2, mechZ));
  const rodClevis = roundedEar(0.045, 0.028, 0.026, M.darkSteel, { name: 'actuatorRodClevis' });
  rodClevis.rotation.z = PI / 2;
  actuatorRod.add(at(rodClevis, 0, rodLen / 2 - 0.02, 0));
  R.add(actuatorRod);

  const actuatorLink = nm('actuatorLink', rbox(0.08, 0.034, 0.024, M.darkSteel, BEVEL_PRESET.plate));
  R.add(actuatorLink);

  const applyDiverter = (v) => {
    const ang = THREE.MathUtils.lerp(-32, 32, v) * DEG;
    flapPivot.rotation.z = ang;
    const tipX = leverLen * Math.cos(ang);
    const tipY = actY + leverLen * Math.sin(ang);
    // Ujung atas batang aktuator mengikuti tepat elevasi ujung tuas (Δy = +0,318 m)
    actuatorRod.position.y = tipY - rodLen / 2;
    // Tautan horizontal menutup celah kecil cos(ang) antara garis aktuator (actX) & ujung tuas (tipX)
    const linkDx = actX - tipX;
    actuatorLink.position.set((actX + tipX) / 2, tipY, mechZ);
    actuatorLink.scale.x = Math.max(0.5, (Math.abs(linkDx) + 0.05) / 0.08);
  };
  applyDiverter(0);

  return { flapPivot, actuatorRod, applyDiverter };
}
