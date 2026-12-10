// Rumah putar (meja putar, pemberat, rumah hidrolik, kabin) + boom rangka berisi conveyor tertutup
// + ujung boom geser (shuttle, kelas Panamax) + kotak kepala tempat chute digantung.
// Koordinat "slew-lokal": titik nol di pusat cincin putar pada elevasi atas balok portal; boom menghadap +Z.
// Koordinat "boom-lokal": titik nol di pin pivot boom, boom memanjang ke +Z, luff = putar sumbu X.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { cyl, lathe, extrude, pipeBetween, nm, at, arcSeg, BEVEL_PRESET, rbox } from '../../../core/helpers.js';
import { V3, DEG, box, boxTruss, railRun, stretchCyl, glassMaterial, lampMaterial } from './kit.js';

// Atap lengkung galeri conveyor (setengah silinder terbuka, 2 sisi) sepanjang +Z.
function hood(name, r, z0, z1, y, mat) {
  const len = z1 - z0;
  const g = new THREE.CylinderGeometry(r, r, len, Math.max(8, arcSeg(r) / 2), 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(0, y, (z0 + z1) / 2);
  m.castShadow = true;
  m.receiveShadow = true;
  return nm(name, m);
}

// Sabuk berpalung 3 bagian (tengah datar + 2 sayap 35°) sepanjang +Z, + rol idler (InstancedMesh).
function troughBelt(group, { name, z0, z1, y, beltW, idlerStep = 1.4, frameMat }) {
  const len = z1 - z0;
  const zc = (z0 + z1) / 2;
  const wc = beltW * 0.4;
  const ww = beltW * 0.32;
  const wing = 35 * DEG;
  group.add(box(`${name}Belt`, wc, 0.025, len, M.rubber, 0, y, zc, 'plate'));
  for (const s of [-1, 1]) {
    const w = rbox(ww, 0.025, len, M.rubber, BEVEL_PRESET.plate);
    w.position.set(s * (wc / 2 + Math.cos(wing) * ww / 2), y + Math.sin(wing) * ww / 2, zc);
    w.rotation.z = s * wing;
    group.add(nm(`${name}Belt`, w));
  }
  const n = Math.max(2, Math.floor(len / idlerStep));
  const rollG = new THREE.CylinderGeometry(0.065, 0.065, wc * 0.95, 12);
  rollG.rotateZ(Math.PI / 2);
  const inst = new THREE.InstancedMesh(rollG, M.steel, n * 3);
  inst.name = `${name}Idler`;
  const mtx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = V3(1, 1, 1);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * (len / n);
    mtx.compose(V3(0, y - 0.08, z), q.identity(), one);
    inst.setMatrixAt(k++, mtx);
    for (const s of [-1, 1]) {
      q.setFromAxisAngle(V3(0, 0, 1), s * wing);
      const off = V3(s * (wc / 2 + Math.cos(wing) * ww / 2) + s * Math.sin(wing) * 0.08, y + Math.sin(wing) * ww / 2 - Math.cos(wing) * 0.08, z);
      mtx.compose(off, q, V3(ww / wc, 1, 1));
      inst.setMatrixAt(k++, mtx);
    }
    group.add(box(`${name}IdlerFrame`, beltW + 0.3, 0.08, 0.1, frameMat, 0, y - 0.2, z, 'plate'));
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  group.add(inst);
}

export function buildSuperstructure(S, mats) {
  const slew = new THREE.Group();
  slew.name = 'slewing';
  const st = new THREE.Group(); // bagian statis rumah putar (digabung)
  st.name = 'slewStatic';
  slew.add(st);

  // 1. Cincin putar + meja putar
  st.add(nm('slewRing', lathe([[2.3, 0], [2.95, 0], [2.95, 0.28], [2.85, 0.32], [2.85, 0.6], [2.3, 0.6]], M.steel)));
  st.add(box('turntable', 5.6, 0.8, 5.6, mats.body, 0, 1.0, 0.3, 'structural'));
  for (const sx of [-1, 1]) {
    const m = cyl(0.26, 0.26, 0.9, M.darkSteel);
    st.add(nm('slewDriveMotor', at(m, sx * 2.25, 1.85, 1.9)));
    st.add(nm('slewDriveGearbox', at(cyl(0.36, 0.36, 0.3, M.castIron), sx * 2.25, 1.55, 1.9)));
  }

  // 2. Pelat kaki boom (A-frame samping) + pin pivot (📐 sendi luffing)
  const P = S.pivot;
  const footShape = new THREE.Shape();
  footShape.moveTo(-0.7, 1.4);
  footShape.lineTo(2.7, 1.4);
  footShape.lineTo(P.z + 0.65, P.y - 0.2);
  footShape.quadraticCurveTo(P.z, P.y + 0.75, P.z - 0.65, P.y - 0.2);
  footShape.closePath();
  for (const sx of [-1, 1]) {
    const f = extrude(footShape, 0.12, mats.body, { bevel: 0.01 });
    f.rotation.y = -Math.PI / 2;
    f.position.x = sx * 1.69 + (sx > 0 ? 0.12 : 0);
    st.add(nm('boomFootPlate', f));
    const boss = cyl(0.42, 0.42, 0.2, M.steel);
    boss.rotation.z = Math.PI / 2;
    st.add(nm('pivotBoss', at(boss, sx * 1.86, P.y, P.z)));
  }
  const pin = cyl(0.2, 0.2, 4.0, M.steel);
  pin.rotation.z = Math.PI / 2;
  st.add(nm('boomPivotPin', at(pin, 0, P.y, P.z)));

  // 3. Lengan pemberat + blok pemberat + rumah pompa hidrolik (❓ ukuran)
  for (const sx of [-1, 1]) st.add(box('counterArm', 0.5, 0.9, 4.6, mats.body, sx * 1.0, 1.85, -2.9, 'structural'));
  st.add(box('counterweight', 3.0, 1.8, 1.8, mats.accent, 0, 3.2, -4.1, 'castIron'));
  for (let i = 0; i < 3; i++) st.add(box('counterweightPlateSeam', 3.02, 0.03, 1.82, M.darkSteel, 0, 2.6 + i * 0.6, -4.1, 'plate'));
  st.add(box('hydraulicPowerPack', 2.4, 2.0, 1.6, mats.accent, 0, 3.3, -2.2, 'steel'));
  for (let i = 0; i < 5; i++) st.add(box('powerPackLouver', 1.5, 0.05, 0.05, M.darkSteel, 0, 2.8 + i * 0.18, -1.38, 'plate'));
  st.add(box('powerPackDoor', 0.8, 1.6, 0.05, M.darkSteel, 1.21, 3.2, -2.2, 'plate'));

  // 4. Kabin operator di sisi +X, ikut slew, menghadap ujung boom (📐 Siwertell/Neuero)
  const C = S.cab;
  st.add(box('operatorCab', C.w, C.h, C.d, mats.cab, C.x, C.y, C.z, 'steel'));
  st.add(box('operatorCabRoof', C.w + 0.2, 0.12, C.d + 0.35, mats.accent, C.x, C.y + C.h / 2 + 0.06, C.z + 0.08, 'plate'));
  st.add(box('operatorCabVisor', C.w + 0.1, 0.06, 0.45, mats.accent, C.x, C.y + C.h / 2 - 0.1, C.z + C.d / 2 + 0.22, 'plate'));
  st.add(box('operatorCabFloor', C.w + 0.4, 0.14, C.d + 0.6, M.darkSteel, C.x, C.y - C.h / 2 - 0.07, C.z, 'steel'));
  st.add(pipeBetween(V3(C.x - 0.6, 1.4, C.z - 0.6), V3(C.x - 0.6, C.y - C.h / 2 - 0.14, C.z - 0.6), 0.14, mats.body, 'cabSupportPost'));
  st.add(pipeBetween(V3(C.x - 0.6, 1.4, C.z - 1.6), V3(C.x - 0.4, C.y - C.h / 2 - 0.14, C.z + 0.8), 0.09, mats.body, 'cabSupportBrace'));
  st.add(box('cabAirCon', 0.8, 0.45, 0.6, M.uhmw, C.x, C.y + C.h / 2 + 0.34, C.z - 0.6, 'plate'));
  st.add(pipeBetween(V3(C.x + 0.5, C.y + C.h / 2 + 0.12, C.z - 0.9), V3(C.x + 0.5, C.y + C.h / 2 + 1.3, C.z - 0.9), 0.03, M.steel, 'anemometerMast'));
  st.add(nm('anemometerCups', at(cyl(0.18, 0.18, 0.06, M.darkSteel), C.x + 0.5, C.y + C.h / 2 + 1.33, C.z - 0.9)));
  // kaca kabin (terpisah, transparan) — sedikit masuk dari bingkai (penanda nyata)
  const glass = glassMaterial();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(C.w - 0.3, C.h - 0.5), glass);
  front.position.set(C.x, C.y + 0.1, C.z + C.d / 2 + 0.005);
  slew.add(nm('operatorCabGlass', front));
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(C.d - 0.7, C.h - 0.9), glass);
    side.rotation.y = Math.PI / 2;
    side.position.set(C.x + sx * (C.w / 2 + 0.005), C.y + 0.25, C.z + 0.2);
    slew.add(nm('operatorCabGlass', side));
  }
  // bingkai jendela depan (tonjolan bingkai agar kaca tampak masuk)
  for (const sy of [-1, 1]) st.add(box('cabWindowFrame', C.w - 0.2, 0.08, 0.08, M.darkSteel, C.x, C.y + 0.1 + sy * (C.h - 0.5) / 2, C.z + C.d / 2 + 0.03, 'plate'));
  for (const sx of [-1, 0, 1]) st.add(box('cabWindowFrame', 0.07, C.h - 0.5, 0.08, M.darkSteel, C.x + sx * (C.w - 0.3) / 2, C.y + 0.1, C.z + C.d / 2 + 0.03, 'plate'));
  st.add(box('wiperArm', 0.03, 0.8, 0.03, M.darkSteel, C.x - 0.2, C.y + 0.0, C.z + C.d / 2 + 0.08, 'plate'));
  // lampu suar putar oranye di atap kabin
  slew.add(nm('cabBeacon', at(cyl(0.12, 0.12, 0.2, mats.beacon), C.x - 0.5, C.y + C.h / 2 + 0.22, C.z + 0.6)));
  // tangga vertikal ke kabin (pegangan + anak tangga) di sisi belakang kabin
  for (const dx of [-0.25, 0.25]) st.add(pipeBetween(V3(C.x + 0.4 + dx, 1.4, C.z - C.d / 2 - 0.35), V3(C.x + 0.4 + dx, C.y - C.h / 2 + 1.0, C.z - C.d / 2 - 0.35), 0.025, M.safetyYel, 'cabLadderRail'));
  for (let y = 1.7; y < C.y - C.h / 2; y += 0.3) st.add(pipeBetween(V3(C.x + 0.15, y, C.z - C.d / 2 - 0.35), V3(C.x + 0.65, y, C.z - C.d / 2 - 0.35), 0.018, M.safetyYel, 'cabLadderRung'));

  // 5. Dudukan silinder luffing di depan meja putar
  for (const sx of [-1, 1]) {
    st.add(box('luffCylinderBracket', 0.5, 0.7, 0.8, mats.body, sx * S.cyl.x, 1.65, S.cyl.baseZ, 'steel'));
  }

  // 6. Boom (pivot ber-luffing)
  const boomPivot = new THREE.Group();
  boomPivot.name = 'boomPivot';
  boomPivot.position.set(0, P.y, P.z);
  slew.add(boomPivot);
  const bs = new THREE.Group();
  bs.name = 'boomStatic';
  boomPivot.add(bs);
  const B = S.boom;
  boxTruss(bs, { name: 'boomTruss', z0: B.z0, z1: B.L, halfW: B.halfW, yTop: B.yTop, yBot: B.yBot, rChord: 0.13, rBrace: 0.065, panel: 2.6, mat: mats.body });
  // conveyor boom + atap lengkung + klem
  troughBelt(bs, { name: 'boomConveyor', z0: B.z0 + 0.4, z1: B.beltEnd, y: B.beltY, beltW: S.beltW, frameMat: M.darkSteel });
  const hoodEnd = S.hasShuttle ? B.L - 11.2 : B.L - 0.4;
  bs.add(hood('boomConveyorHood', 0.85, B.z0 + 0.3, hoodEnd, B.beltY, mats.galvHood));
  for (let z = B.z0 + 1.0; z < hoodEnd; z += 2.0) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.865, 0.022, 6, Math.max(8, arcSeg(0.865) / 2), Math.PI), M.darkSteel);
    band.position.set(0, B.beltY, z);
    bs.add(nm('hoodClampBand', band));
  }
  // corong terima di ekor boom (tepat di sumbu putar)
  const hop = lathe([[0.42, 0], [0.9, 0.85], [0.95, 0.85], [0.95, 0.95], [0.86, 0.95], [0.38, 0.06]], mats.galv);
  bs.add(nm('boomTailHopper', at(hop, 0, B.beltY + 0.35, -P.z)));
  // jalan servis sisi -X + pagar
  const wx = -(B.halfW + 0.13 + 0.42);
  bs.add(box('boomWalkway', 0.8, 0.05, B.L - 3.2, M.grating, wx, B.yBot - 0.02, (2.6 + B.L - 0.6) / 2, 'plate'));
  for (let z = 2.8; z < B.L - 0.6; z += 2.6) bs.add(box('boomWalkwayBracket', 0.95, 0.12, 0.08, M.darkSteel, wx + 0.05, B.yBot - 0.1, z, 'plate'));
  railRun(bs, V3(wx - 0.38, B.yBot, 2.6), V3(wx - 0.38, B.yBot, B.L - 0.6), M.safetyYel, { name: 'boomHandrail', toe: M.safetyYel });
  // lug silinder luffing di bawah chord bawah
  for (const sx of [-1, 1]) bs.add(box('luffCylinderLug', 0.4, 0.55, 0.7, mats.body, sx * S.cyl.x, B.yBot - 0.3, S.cyl.lugD, 'steel'));
  // lampu sorot di tengah boom (2) menghadap bawah
  for (const sx of [-1, 1]) {
    bs.add(box('boomFloodlightHousing', 0.45, 0.25, 0.35, M.darkSteel, sx * (B.halfW - 0.1), B.yBot - 0.28, B.L * 0.55, 'plate'));
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), mats.flood);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx * (B.halfW - 0.1), B.yBot - 0.41, B.L * 0.55);
    boomPivot.add(nm('boomFloodlightLens', lens));
  }

  // 7. Rel shuttle + ujung boom geser (kelas Panamax) atau kepala tetap (Supramax)
  let shuttle = null;
  let tipParent = boomPivot;
  let tipD = B.L;
  if (S.hasShuttle) {
    for (const sx of [-1, 1]) bs.add(box('shuttleRail', 0.14, 0.12, 12.2, M.steel, sx * 1.0, B.yBot - 0.02, B.L - 6.0, 'steel'));
    shuttle = new THREE.Group();
    shuttle.name = 'boomShuttle';
    boomPivot.add(shuttle);
    const sh = new THREE.Group();
    sh.name = 'shuttleStatic';
    shuttle.add(sh);
    const s0 = B.L - 11;
    const s1 = B.L + 1;
    boxTruss(sh, { name: 'shuttleTruss', z0: s0, z1: s1, halfW: 1.0, yTop: 0.4, yBot: -0.9, rChord: 0.09, rBrace: 0.05, panel: 2.4, mat: mats.body });
    troughBelt(sh, { name: 'shuttleConveyor', z0: B.L - 17.4, z1: s1 - 0.5, y: B.beltY, beltW: S.beltW, frameMat: M.darkSteel });
    sh.add(hood('shuttleConveyorHood', 0.7, B.L - 17.5, s1 - 0.3, B.beltY, mats.galvHood));
    for (const sz of [s0 + 0.3, s0 + 2.2]) for (const sx of [-1, 1]) {
      const roller = cyl(0.11, 0.11, 0.16, M.darkSteel);
      roller.rotation.z = Math.PI / 2;
      sh.add(nm('shuttleRoller', at(roller, sx * 1.0, B.yBot + 0.14, sz)));
    }
    tipParent = shuttle;
    tipD = s1;
  }

  // 8. Kotak kepala + puli kepala + winch chute 3 drum + lampu sorot
  const head = new THREE.Group();
  head.name = 'headChuteStatic';
  tipParent.add(head);
  const hz = tipD + 0.35;
  head.add(box('headChute', 1.9, 1.9, 1.7, mats.galv, 0, -0.75, hz, 'steel'));
  head.add(box('headChuteNosePlate', 1.92, 0.5, 0.04, M.safetyYel, 0, -0.2, hz + 0.86, 'plate'));
  const hp = cyl(0.42, 0.42, 2.06, M.darkSteel);
  hp.rotation.z = Math.PI / 2;
  head.add(nm('headPulleyShaft', at(hp, 0, B.beltY - 0.42, tipD - 0.25)));
  for (const sx of [-1, 1]) head.add(box('headPulleyBearing', 0.18, 0.36, 0.5, M.castIron, sx * 1.08, B.beltY - 0.42, tipD - 0.25, 'castIron'));
  head.add(box('chuteWinchFrame', 1.6, 0.18, 1.1, M.darkSteel, 0, (S.hasShuttle ? 0.4 : B.yTop) + 0.22, tipD - 1.0, 'steel'));
  for (let i = -1; i <= 1; i++) {
    const d = cyl(0.2, 0.2, 0.36, M.steel);
    d.rotation.z = Math.PI / 2;
    head.add(nm('chuteWinchDrum', at(d, i * 0.48, (S.hasShuttle ? 0.4 : B.yTop) + 0.52, tipD - 1.0)));
  }
  head.add(box('chuteWinchMotor', 0.5, 0.42, 0.42, M.darkSteel, 0.95, (S.hasShuttle ? 0.4 : B.yTop) + 0.52, tipD - 1.0, 'castIron'));
  for (const sx of [-1, 1]) {
    head.add(box('headFloodlightHousing', 0.35, 0.3, 0.3, M.darkSteel, sx * 1.12, -1.2, hz + 0.5, 'plate'));
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.24), mats.flood);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx * 1.12, -1.36, hz + 0.5);
    tipParent.add(nm('headFloodlightLens', lens));
  }
  // titik gantung chute (selalu tegak lewat sendi gantung)
  const hang = new THREE.Group();
  hang.name = 'chuteHang';
  hang.position.set(0, -1.7, hz);
  tipParent.add(hang);

  // 9. Silinder hidrolik luffing (barel + batang), diperbarui setiap luff
  const cyls = [];
  for (const sx of [-1, 1]) {
    const barrel = stretchCyl('luffCylinderBarrel', 0.22, mats.accent);
    const rod = stretchCyl('luffCylinderRod', 0.11, M.steel);
    slew.add(barrel, rod);
    cyls.push({ sx, barrel, rod });
  }
  const lugLocal = (sx) => V3(sx * S.cyl.x, B.yBot - 0.5, S.cyl.lugD);
  const tmpA = V3();
  const tmpB = V3();
  const updateLuff = (luffDeg) => {
    const a = luffDeg * DEG;
    boomPivot.rotation.x = -a;
    hang.rotation.x = a - (hang.userData.kick ?? 0);
    for (const c of cyls) {
      const l = lugLocal(c.sx);
      tmpB.set(l.x, P.y + l.z * Math.sin(a) + l.y * Math.cos(a), P.z + l.z * Math.cos(a) - l.y * Math.sin(a));
      tmpA.set(c.sx * S.cyl.x, 2.0, S.cyl.baseZ);
      const dir = tmpB.clone().sub(tmpA).normalize();
      c.barrel.userData.setEnds(tmpA, tmpA.clone().addScaledVector(dir, S.cyl.barrel));
      c.rod.userData.setEnds(tmpA.clone().addScaledVector(dir, S.cyl.barrel - 0.4), tmpB);
    }
  };
  return { slew, slewStatic: st, boomPivot, boomStatic: bs, shuttle, hang, updateLuff };
}
