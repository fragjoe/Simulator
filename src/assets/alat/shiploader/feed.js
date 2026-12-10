// Umpan biji: tripper car di conveyor dermaga + conveyor penghubung miring (gantry conveyor) naik ke corong pusat putar.
// 📐 Bühler Portaload / Bruks Siwertell: tripper berjalan di rel dan ditarik shiploader. ❓ sudut 18°, panjang, tinggi.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { cyl, pipeBetween, nm, at, rbox, arcSeg, BEVEL_PRESET } from '../../../core/helpers.js';
import { V3, DEG, box, boxTruss, railRun } from './kit.js';

function hoodZ(name, r, z0, z1, y, mat) {
  const g = new THREE.CylinderGeometry(r, r, z1 - z0, Math.max(8, arcSeg(r) / 2), 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(0, y, (z0 + z1) / 2);
  m.castShadow = true;
  m.receiveShadow = true;
  return nm(name, m);
}

export function buildFeed(S, mats, grainMat) {
  const F = S.feed;
  const feed = new THREE.Group();
  feed.name = 'feedSystem';
  const st = new THREE.Group();
  st.name = 'feedStatic';
  feed.add(st);
  const grain = [];

  // ---- 1. Conveyor penghubung miring (gantry conveyor) ----
  const gantry = new THREE.Group();
  gantry.name = 'gantryConveyor';
  gantry.position.set(F.tailX, F.tailY, S.slewZ);
  gantry.rotation.z = F.slope;
  st.add(gantry);
  const inner = new THREE.Group();
  inner.rotation.y = Math.PI / 2; // panjang di +Z lokal → +X miring
  gantry.add(inner);
  const Lg = F.length;
  boxTruss(inner, { name: 'gantryTruss', z0: -0.6, z1: Lg + 0.6, halfW: 1.1, yTop: 1.25, yBot: -0.95, rChord: 0.11, rBrace: 0.055, panel: 2.75, mat: mats.body });
  // sabuk datar + atap lengkung + pita klem
  inner.add(box('gantryConveyorBelt', S.beltW, 0.025, Lg, M.rubber, 0, 0, Lg / 2, 'plate'));
  inner.add(box('gantryConveyorReturnBelt', S.beltW, 0.02, Lg, M.rubber, 0, -0.55, Lg / 2, 'plate'));
  for (let z = 0.7; z < Lg; z += 1.5) {
    const r = cyl(0.065, 0.065, S.beltW + 0.1, M.steel);
    r.rotation.z = Math.PI / 2;
    inner.add(nm('gantryIdler', at(r, 0, -0.08, z)));
    inner.add(box('gantryIdlerFrame', S.beltW + 0.35, 0.08, 0.1, M.darkSteel, 0, -0.2, z, 'plate'));
  }
  inner.add(hoodZ('gantryConveyorHood', 0.75, -0.4, Lg + 0.2, 0.02, mats.galvHood));
  for (let z = 0.5; z < Lg; z += 2.0) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.765, 0.022, 6, Math.max(8, arcSeg(0.765) / 2), Math.PI), M.darkSteel);
    band.position.set(0, 0.02, z);
    inner.add(nm('hoodClampBand', band));
  }
  // jalan servis di sisi darat (lokal +x = dunia -Z) + pagar
  const wx = 1.1 + 0.13 + 0.42;
  inner.add(box('gantryWalkway', 0.8, 0.05, Lg - 0.6, M.grating, wx, -0.97, Lg / 2, 'plate'));
  for (let z = 1.0; z < Lg; z += 2.75) inner.add(box('gantryWalkwayBracket', 0.95, 0.12, 0.08, M.darkSteel, wx - 0.05, -1.05, z, 'plate'));
  railRun(inner, V3(wx + 0.38, -0.95, 0.4), V3(wx + 0.38, -0.95, Lg - 0.4), M.safetyYel, { name: 'gantryHandrail', toe: M.safetyYel });
  // muatan biji di sabuk penghubung
  const gGrain = rbox(S.beltW * 0.55, 0.1, Lg - 0.8, grainMat, { bevel: 0.03, seg: 1 });
  gGrain.position.set(0, 0.06, Lg / 2);
  gGrain.name = 'gantryGrainLayer';
  inner.add(gGrain);
  grain.push(gGrain);

  // kepala conveyor penghubung (rumah puli tegak) + corong turun tepat di sumbu putar
  const hx = F.headX;
  st.add(box('gantryHeadHousing', 1.9, 2.2, 2.0, mats.galv, hx + 0.35, F.headY - 0.05, S.slewZ, 'steel'));
  st.add(box('gantryHeadHousingRoof', 2.05, 0.1, 2.15, mats.accent, hx + 0.35, F.headY + 1.1, S.slewZ, 'plate'));
  const hp = cyl(0.4, 0.4, 1.6, M.darkSteel);
  hp.rotation.x = Math.PI / 2;
  st.add(nm('gantryHeadPulley', at(hp, hx, F.headY - 0.4, S.slewZ - 0.2)));
  const dropTop = F.headY - 1.15;
  const dropBot = F.dropBottomY;
  st.add(nm('centreFeedChute', at(cyl(0.34, 0.34, dropTop - dropBot, mats.galv), 0, (dropTop + dropBot) / 2, S.slewZ)));
  st.add(nm('centreFeedChuteFlange', at(cyl(0.44, 0.44, 0.08, M.darkSteel), 0, dropBot + 0.04, S.slewZ)));
  st.add(box('centreFeedChuteTransition', 1.0, 0.4, 0.9, mats.galv, hx * 0.35, dropTop + 0.1, S.slewZ, 'plate'));

  // ---- 2. Tripper car ----
  const T = F.tripper;
  const zc = S.slewZ;
  const tr = new THREE.Group();
  tr.name = 'tripperCar';
  st.add(tr);
  const rampLen = Math.hypot(T.headX - T.rampX, T.headY - T.beltY);
  const rampAng = Math.atan2(T.headY - T.beltY, T.headX - T.rampX);
  // rangka sisi: balok bawah + balok atas mengikuti tanjakan + tiang
  for (const sz of [-1, 1]) {
    const z = zc + sz * T.halfZ;
    tr.add(box('tripperSideBeam', T.frontX - T.backX, 0.32, 0.22, mats.body, (T.frontX + T.backX) / 2, 0.82, z, 'structural'));
    const top = rbox(rampLen + 0.6, 0.26, 0.2, mats.body, BEVEL_PRESET.steel);
    top.position.set((T.headX + T.rampX) / 2, (T.headY + T.beltY) / 2 - 0.35, z);
    top.rotation.z = rampAng;
    tr.add(nm('tripperRampBeam', top));
    for (const f of [0.2, 0.45, 0.7, 0.95]) {
      const x = T.rampX + (T.headX - T.rampX) * f;
      const y = T.beltY + (T.headY - T.beltY) * f - 0.45;
      tr.add(pipeBetween(V3(x, 0.98, z), V3(x, y, z), 0.09, mats.body, 'tripperPost'));
    }
    tr.add(pipeBetween(V3(T.headX, 0.98, z), V3(T.headX, T.headY - 0.2, z), 0.12, mats.body, 'tripperHeadPost'));
    tr.add(pipeBetween(V3(F.tailX + 0.2, 0.98, z), V3(F.tailX + 0.2, F.tailY - 1.15, z), 0.12, mats.body, 'tripperFrontPost'));
    tr.add(pipeBetween(V3(T.headX, 0.98, z), V3(F.tailX + 0.2, F.tailY - 1.15, z), 0.07, mats.body, 'tripperFrontBrace'));
    // roda tripper (2 per sisi) di rel conveyor dermaga
    for (const x of [T.backX + 0.7, T.frontX - 0.7]) {
      const w = cyl(0.25, 0.25, 0.12, M.steel);
      w.rotation.x = Math.PI / 2;
      tr.add(nm('tripperWheel', at(w, x, 0.37, z)));
      tr.add(box('tripperWheelBlock', 0.7, 0.36, 0.3, mats.accent, x, 0.69, z, 'steel'));
    }
  }
  // balok lintang hanya di atas sabuk (tripper mengangkangi conveyor dermaga)
  for (const f of [0.45, 0.95]) {
    const x = T.rampX + (T.headX - T.rampX) * f;
    const y = T.beltY + (T.headY - T.beltY) * f - 0.45;
    tr.add(box('tripperCrossBeam', 0.2, 0.22, 2 * T.halfZ, mats.body, x, y, zc, 'steel'));
  }
  // sabuk naik + puli kepala + snub + bend
  const ramp = rbox(rampLen, 0.025, S.beltW, M.rubber, BEVEL_PRESET.plate);
  ramp.position.set((T.headX + T.rampX) / 2, (T.headY + T.beltY) / 2, zc);
  ramp.rotation.z = rampAng;
  tr.add(nm('tripperBelt', ramp));
  const tg = rbox(rampLen - 1.0, 0.1, S.beltW * 0.55, grainMat, { bevel: 0.03, seg: 1 });
  tg.position.set((T.headX + T.rampX) / 2, (T.headY + T.beltY) / 2 + 0.06, zc);
  tg.rotation.z = rampAng;
  tg.name = 'tripperGrainLayer';
  tr.add(tg);
  grain.push(tg);
  for (const [nmx, x, y, r] of [['tripperHeadPulley', T.headX, T.headY - 0.4, 0.4], ['tripperSnubPulley', T.headX - 0.75, T.headY - 1.15, 0.25]]) {
    const p = cyl(r, r, S.beltW + 0.2, M.darkSteel);
    p.rotation.x = Math.PI / 2;
    tr.add(nm(nmx, at(p, x, y, zc)));
  }
  tr.add(box('tripperReturnBelt', 0.025, T.headY - 1.4 - T.beltY, S.beltW, M.rubber, T.headX - 0.98, (T.headY - 1.4 + T.beltY) / 2 + 0.05, zc, 'plate'));
  // corong buang tripper ke ekor conveyor penghubung
  tr.add(box('tripperDischargeChute', 1.8, 1.3, 1.5, mats.galv, (T.headX + F.tailX) / 2 + 0.2, T.headY + 0.05, zc, 'steel'));
  tr.add(box('tripperDischargeSkirt', 1.5, 0.35, 1.3, M.rubber, F.tailX + 0.3, F.tailY + 0.35, zc, 'rubber'));
  // sendi tarik (pin) antara tripper & ekor conveyor penghubung (📐 tripper ditarik shiploader)
  const pin = cyl(0.12, 0.12, 2 * T.halfZ + 0.3, M.steel);
  pin.rotation.x = Math.PI / 2;
  tr.add(nm('towBar', at(pin, F.tailX + 0.2, F.tailY - 1.08, zc)));
  // bumper & lampu tripper
  tr.add(box('tripperBumper', 0.3, 0.4, 0.5, M.rubber, T.backX - 0.1, 0.8, zc - T.halfZ, 'rubber'));
  tr.add(box('tripperBumper', 0.3, 0.4, 0.5, M.rubber, T.backX - 0.1, 0.8, zc + T.halfZ, 'rubber'));

  return { feed, feedStatic: st, grain };
}

// Potongan conveyor dermaga & rel tripper (diam di dermaga, tidak ikut berjalan) — konteks QC, bukan bagian aset V.
export function buildQuayStub(S, mats) {
  const F = S.feed;
  const g = new THREE.Group();
  g.name = 'quayConveyorStub';
  const zc = S.slewZ;
  const x0 = F.stubX0;
  const x1 = F.stubX1;
  const len = x1 - x0;
  const xm = (x0 + x1) / 2;
  for (const sz of [-1, 1]) g.add(box('tripperRail', len, 0.12, 0.08, M.steel, xm, 0.06, zc + sz * F.tripper.halfZ, 'steel'));
  g.add(box('quayConveyorBelt', len, 0.025, S.beltW, M.rubber, xm, F.tripper.beltY, zc, 'plate'));
  for (let x = x0 + 1.5; x < x1; x += 3) {
    for (const sz of [-1, 1]) g.add(box('quayConveyorStand', 0.08, F.tripper.beltY - 0.12, 0.08, M.darkSteel, x, (F.tripper.beltY - 0.12) / 2, zc + sz * 0.78, 'plate'));
    g.add(box('quayConveyorStandBeam', 0.1, 0.08, 1.7, M.darkSteel, x, F.tripper.beltY - 0.14, zc, 'plate'));
  }
  return g;
}
