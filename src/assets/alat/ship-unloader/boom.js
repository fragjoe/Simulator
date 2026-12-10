// Boom Ship Unloader (U): girder kotak meruncing, jalur muatan di atas (pipa pneumatis / casing rantai / tabung sekrup),
// kepala ujung (swivel) tempat lengan vertikal berengsel, walkway berpagar, hoist bantu, lampu sorot.
// Koordinat lokal: engsel boom di (0, 0, 0), boom menjulur +Z.
import * as THREE from 'three';
import { rbox, cyl, tube, pipeBetween, at, nm, BEVEL_PRESET, mergeStaticByMaterial } from '../../../core/helpers.js';
import { taperBoxZ, boxBetween, railing, buildCab } from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;

export function buildBoom(S, mats, type) {
  const B = S.boom;
  const root = new THREE.Group();
  root.name = 'boom';
  const stat = new THREE.Group();
  stat.name = 'boomStatic';
  root.add(stat);

  // tinggi & lebar girder pada posisi s (m dari engsel)
  const gLen = B.girderEnd - B.girderStart;
  const tAt = (s) => (s - B.girderStart) / gLen;
  const hAt = (s) => lerp(B.h0, B.h1, tAt(s));
  const wAt = (s) => lerp(B.w0, B.w1, tAt(s));
  const botAt = (s) => B.top - hAt(s);

  // ---------- Girder kotak meruncing ----------
  const gird = taperBoxZ(B.w0, B.h0, B.w1, B.h1, gLen, mats.plate);
  gird.position.set(0, B.top, B.girderStart);
  stat.add(nm('boomGirder', gird));
  // rusuk pengaku sisi (penanda sambungan pelat)
  for (let s = B.girderStart + 1.6; s < B.girderEnd - 0.5; s += 2.4) {
    for (const sx of [-1, 1]) {
      stat.add(nm('boomStiffener', at(rbox(0.03, hAt(s) - 0.08, 0.14, mats.body, BEVEL_PRESET.plate), sx * (wAt(s) / 2 + 0.014), B.top - hAt(s) / 2, s)));
    }
  }
  // telinga pin silinder luffing di bawah girder
  for (const sx of [-1, 1]) {
    const s = B.cylPinS;
    stat.add(nm('luffCylinderBoomLug', at(rbox(0.5, 0.55, 0.7, mats.body, BEVEL_PRESET.steel), sx * (wAt(s) / 2 + 0.2), botAt(s) + 0.05, s)));
  }
  const pinC = cyl(0.11, 0.11, 2 * S.luffCylX + 0.4, mats.steel);
  pinC.rotation.z = Math.PI / 2;
  stat.add(nm('luffCylinderPin', at(pinC, 0, botAt(B.cylPinS) - 0.05, B.cylPinS)));
  // pelat pipi engsel di pangkal boom
  for (const sx of [-1, 1]) stat.add(nm('boomRootCheek', at(rbox(0.06, 1.2, 1.4, mats.dark, BEVEL_PRESET.plate), sx * (B.w0 / 2 + 0.03), -0.1, 0)));

  // ---------- Hidung ujung boom + kepala swivel (engsel lengan) ----------
  const tipZ = B.armPivot.z;
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(B.girderEnd - 0.3, B.top);
    sh.lineTo(tipZ + 0.2, B.top - 0.2);
    sh.lineTo(tipZ + 0.75, B.armPivot.y);
    sh.lineTo(tipZ + 0.2, B.armPivot.y - 0.7);
    sh.lineTo(B.girderEnd - 0.3, botAt(B.girderEnd));
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false });
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats.body);
    m.rotation.y = -Math.PI / 2;
    // rotasi -90° Y: shape-X → +Z, extrude-Z → +X; geser agar pelat berada di ±noseHalf
    m.position.x = sx > 0 ? B.noseHalf + 0.05 : -B.noseHalf;
    stat.add(nm('boomNosePlate', m));
  }
  const head = cyl(B.headR, B.headR, 2 * B.noseHalf - 0.04, mats.body);
  head.rotation.z = Math.PI / 2;
  stat.add(nm('boomTipHead', at(head, 0, B.armPivot.y, tipZ)));
  const tpin = cyl(0.12, 0.12, 2 * B.noseHalf + 0.3, mats.steel);
  tpin.rotation.z = Math.PI / 2;
  stat.add(nm('armPivotPin', at(tpin, 0, B.armPivot.y, tipZ)));

  // ---------- Jalur muatan di atas girder (per tipe) ----------
  const cy = B.top + B.carrierH / 2;
  let rootPort = null; // titik pangkal jalur (untuk selang pneumatis)
  if (type === 'pneumatic') {
    const r = 0.3;
    stat.add(pipeBetween(V(0, cy, B.carrierS0), V(0, cy, B.girderEnd - 0.2), r, mats.galv, 'boomPipe'));
    for (let s = B.carrierS0 + 3; s < B.girderEnd - 0.5; s += 6) stat.add(nm('boomPipeFlange', at(rotX(cyl(r + 0.07, r + 0.07, 0.06, mats.galv)), 0, cy, s)));
    const elbow = new THREE.QuadraticBezierCurve3(V(0, cy, B.girderEnd - 0.25), V(0, cy, tipZ), V(0, B.armPivot.y + B.headR - 0.05, tipZ));
    stat.add(nm('boomPipeElbow', tube(elbow, r, mats.galv, 24)));
    // pangkal: siku turun ke selang fleksibel
    const rootBend = new THREE.QuadraticBezierCurve3(V(0, cy, B.carrierS0 + 0.02), V(0, cy, B.carrierS0 - 0.7), V(0, cy - 0.6, B.carrierS0 - 0.9));
    stat.add(nm('boomPipeRootBend', tube(rootBend, r, mats.galv, 16)));
    rootPort = { pos: V(0, cy - 0.6, B.carrierS0 - 0.9), dir: V(0, -0.7, -0.7).normalize() };
  } else if (type === 'chainLeg') {
    stat.add(nm('boomChainCasing', at(rbox(1.0, B.carrierH, B.girderEnd - B.carrierS0, mats.body, BEVEL_PRESET.steel), 0, cy, (B.carrierS0 + B.girderEnd) / 2)));
    for (let s = B.carrierS0 + 1.25; s < B.girderEnd - 0.3; s += 2.5) stat.add(nm('boomChainCasingFlange', at(rbox(1.1, B.carrierH + 0.08, 0.06, mats.body, BEVEL_PRESET.plate), 0, cy, s)));
    stat.add(boxBetween(V(0, cy, B.girderEnd - 0.4), V(0, B.armPivot.y + B.headR - 0.1, tipZ), 0.8, mats.body, 'boomChainTransfer'));
    stat.add(nm('boomChainDriveBox', at(rbox(1.3, 1.0, 1.4, mats.body, BEVEL_PRESET.steel), 0, cy + 0.1, B.carrierS0 + 0.5)));
    stat.add(nm('boomChainDriveMotor', at(rotZ(cyl(0.3, 0.3, 0.9, mats.motor)), 1.1, cy + 0.1, B.carrierS0 + 0.5)));
  } else {
    const r = 0.5;
    stat.add(pipeBetween(V(0, cy, B.carrierS0), V(0, cy, B.girderEnd - 0.3), r, mats.plate, 'boomScrewTube'));
    for (let s = B.carrierS0 + 1.5; s < B.girderEnd - 0.5; s += 3) {
      stat.add(nm('boomScrewFlange', at(rotX(cyl(r + 0.08, r + 0.08, 0.07, mats.body)), 0, cy, s)));
      stat.add(nm('boomScrewBearing', at(rotX(cyl(r + 0.05, r + 0.05, 0.3, mats.body)), 0, cy, s + 0.25)));
    }
    stat.add(boxBetween(V(0, cy, B.girderEnd - 0.5), V(0, B.armPivot.y + B.headR - 0.1, tipZ), 0.85, mats.plate, 'boomScrewTransfer'));
    stat.add(nm('boomScrewDrive', at(rotX(cyl(0.45, 0.45, 1.0, mats.motor)), 0, cy, B.carrierS0 - 0.5)));
    stat.add(nm('boomScrewGearbox', at(rbox(1.1, 1.1, 0.5, mats.dark, BEVEL_PRESET.castIron), 0, cy, B.carrierS0 + 0.1)));
  }
  // sadel penopang jalur muatan
  for (let s = B.carrierS0 + 1.5; s < B.girderEnd - 0.5; s += 3) {
    stat.add(nm('carrierSaddle', at(rbox(Math.min(1.1, wAt(s) - 0.1), 0.16, 0.25, mats.dark, BEVEL_PRESET.plate), 0, B.top + 0.08, s)));
  }

  // ---------- Walkway sisi +X berpagar ----------
  const wy = B.walkY;
  const wx0 = B.w0 / 2 + 0.03;
  const wx1 = wx0 + 0.8;
  const ws0 = B.walkS0, ws1 = B.girderEnd - 0.4;
  stat.add(nm('boomWalkway', at(rbox(0.8, 0.05, ws1 - ws0, mats.grating, BEVEL_PRESET.plate), (wx0 + wx1) / 2, wy - 0.025, (ws0 + ws1) / 2)));
  for (let s = ws0 + 0.5; s < ws1; s += 3) {
    stat.add(boxBetween(V(wAt(s) / 2, Math.max(botAt(s) + 0.1, wy - 0.9), s), V(wx1 - 0.05, wy - 0.06, s), 0.1, mats.dark, 'walkwayBracket'));
    stat.add(boxBetween(V(wAt(s) / 2 + 0.01, wy - 0.06, s), V(wx1 - 0.05, wy - 0.06, s), 0.1, mats.dark, 'walkwayBracket'));
  }
  stat.add(railing([V(wx1 - 0.03, wy, ws0), V(wx1 - 0.03, wy, ws1), V(wx0 + 0.05, wy, ws1)], mats.yellow, { name: 'walkwayRailing' }));

  // ---------- Lampu sorot ke palka di bawah boom ----------
  for (const s of [10, 18, 25]) {
    stat.add(nm('boomFloodLightBody', at(rbox(0.45, 0.22, 0.35, mats.dark, BEVEL_PRESET.plate), -wAt(s) / 4, botAt(s) - 0.13, s)));
    stat.add(nm('boomFloodLightLens', at(rbox(0.38, 0.02, 0.28, mats.lamp, BEVEL_PRESET.plate), -wAt(s) / 4, botAt(s) - 0.25, s)));
  }

  // ---------- Troli hoist bantu (📐 winch 10 t untuk bulldozer palka) ----------
  const hs = B.hoistS;
  stat.add(nm('auxHoistTrolley', at(rbox(1.0, 0.5, 1.4, mats.yellow, BEVEL_PRESET.steel), 0, botAt(hs) - 0.25, hs)));
  stat.add(nm('auxHoistMotor', at(rotZ(cyl(0.2, 0.2, 0.6, mats.motor)), 0.75, botAt(hs) - 0.25, hs - 0.3)));
  const hoistPivot = new THREE.Group();
  hoistPivot.name = 'auxHoistHang';
  hoistPivot.position.set(0, botAt(hs) - 0.5, hs);
  root.add(hoistPivot);
  const rope = cyl(0.022, 0.022, 1, mats.rope);
  rope.geometry.translate(0, -0.5, 0);
  for (const sx of [-0.12, 0.12]) {
    const rr = rope.clone();
    rr.position.x = sx;
    rr.name = 'auxHoistRope';
    hoistPivot.add(rr);
  }
  const block = new THREE.Group();
  block.name = 'auxHoistBlock';
  block.add(nm('auxHoistBlockBody', at(rbox(0.5, 0.6, 0.32, mats.yellow, BEVEL_PRESET.steel), 0, -0.3, 0)));
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 12, 32, Math.PI * 1.5), mats.dark);
  hook.position.set(0, -0.85, 0);
  hook.rotation.z = Math.PI * 0.75;
  block.add(nm('auxHoistHook', hook));
  block.add(nm('auxHoistShank', at(cyl(0.05, 0.05, 0.3, mats.dark), 0, -0.65, 0)));
  hoistPivot.add(block);

  // ---------- Kabin operator khusus sekrup: menempel di boom, selalu datar (📐 Siwertell) ----------
  let cabPivot = null;
  if (type === 'screw') {
    cabPivot = new THREE.Group();
    cabPivot.name = 'boomCabMount';
    // titik putar = bantalan gantung di sisi girder → kabin berputar di titik ikatnya sendiri (tetap datar)
    cabPivot.position.set(B.cabX - 1.28, B.cabY + 0.6, B.cabS);
    const cab = buildCab(mats);
    cab.position.set(1.28, -0.6, 0);
    mergeStaticByMaterial(cab, 'operatorCab', { recursive: true });
    cabPivot.add(cab);
    root.add(cabPivot);
    stat.add(boxBetween(V(wAt(B.cabS) / 2, B.cabY + 0.6, B.cabS - 0.9), V(B.cabX - 1.28, B.cabY + 0.6, B.cabS - 0.9), 0.22, mats.dark, 'cabHanger'));
    stat.add(boxBetween(V(wAt(B.cabS) / 2, B.cabY + 0.6, B.cabS + 0.9), V(B.cabX - 1.28, B.cabY + 0.6, B.cabS + 0.9), 0.22, mats.dark, 'cabHanger'));
    stat.add(boxBetween(V(B.cabX - 1.28, B.cabY + 0.6, B.cabS - 0.9), V(B.cabX - 1.28, B.cabY + 0.6, B.cabS + 0.9), 0.22, mats.dark, 'cabHanger'));
    cabPivot.add(nm('cabSlewBearing', at(rotZ(cyl(0.35, 0.35, 0.3, mats.dark)), 0.05, 0, 0)));
  }

  mergeStaticByMaterial(stat, 'boomStatic', { recursive: true });

  return {
    root, rootPort, hoistPivot, block, ropes: hoistPivot.children.filter((c) => c.name === 'auxHoistRope'), cabPivot,
    pinAt: (sx) => V(sx * S.luffCylX, botAt(B.cylPinS) - 0.05, B.cylPinS),
  };
}

function rotX(m) { m.rotation.x = Math.PI / 2; return m; }
function rotZ(m) { m.rotation.z = Math.PI / 2; return m; }
