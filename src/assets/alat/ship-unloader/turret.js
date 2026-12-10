// Turret berputar Ship Unloader (U): cincin putar, lantai turret, rumah mesin/listrik (+ rumah blower pneumatis),
// pemberat, menara engsel boom, silinder luffing, kabin operator (tipe pneumatis & rantai),
// modul tengah: tabung filter + airlock (pneumatis) atau rumah transfer (rantai / sekrup).
import * as THREE from 'three';
import { rbox, cyl, lathe, tube, pipeBetween, at, nm, decal, arcSeg, BEVEL_PRESET, mergeStaticByMaterial } from '../../../core/helpers.js';
import { createBolt } from '../../../komponen/fasteners.js';
import { createLadder } from '../../../komponen/ladder.js';
import { boxBetween, railing, buildCab, nameplateTexture, poleFix } from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;

export function buildTurret(S, mats, type) {
  const root = new THREE.Group();
  root.name = 'turret';
  const stat = new THREE.Group();
  stat.name = 'turretStatic';
  root.add(stat);
  const T = S.turret; // ukuran lokal turret (y = 0 di permukaan lantai portal)

  // ---------- Cincin putar + baut ----------
  stat.add(nm('slewingRing', lathe([[2.3, 0], [3.0, 0], [3.0, 0.22], [3.08, 0.24], [3.08, 0.5], [2.3, 0.5]], mats.dark)));
  stat.add(nm('slewingRingGear', lathe([[3.08, 0.05], [3.16, 0.05], [3.16, 0.2], [3.08, 0.2]], mats.steel)));
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    stat.add(at(createBolt(0.028, 0.05, mats.steel, 'slewingRingBolt'), Math.cos(a) * 2.65, 0.5, Math.sin(a) * 2.65));
  }
  // motor putar (pinion) ×2
  for (const s of [-1, 1]) {
    stat.add(nm('slewDrive', at(cyl(0.24, 0.24, 0.9, mats.motor), s * 2.2, T.deckTop + 0.45, -2.0 * s)));
  }

  // ---------- Lantai turret ----------
  stat.add(nm('turretDeck', at(rbox(T.deckW, T.deckTop - 0.5, T.deckZ1 - T.deckZ0, mats.body, BEVEL_PRESET.structural), 0, (T.deckTop + 0.5) / 2, (T.deckZ0 + T.deckZ1) / 2)));

  // ---------- Rumah mesin & listrik (belakang) ----------
  const hz0 = T.houseZ0, hz1 = T.houseZ1, hh = T.houseH, hw = T.houseW;
  const hy = T.deckTop;
  stat.add(nm('machineryHouse', at(rbox(hw, hh, hz1 - hz0, mats.plate, BEVEL_PRESET.steel), 0, hy + hh / 2, (hz0 + hz1) / 2)));
  stat.add(nm('machineryHouseRoof', at(rbox(hw + 0.2, 0.12, hz1 - hz0 + 0.2, mats.body, BEVEL_PRESET.steel), 0, hy + hh + 0.06, (hz0 + hz1) / 2)));
  for (const s of [-1, 1]) {
    // pintu servis + bingkai + gagang
    stat.add(nm('houseDoorFrame', at(rbox(0.04, 2.15, 1.05, mats.dark, BEVEL_PRESET.plate), s * (hw / 2 + 0.02), hy + 1.1, hz0 + 1.0)));
    stat.add(nm('houseDoor', at(rbox(0.04, 2.0, 0.92, mats.body, BEVEL_PRESET.plate), s * (hw / 2 + 0.045), hy + 1.08, hz0 + 1.0)));
    stat.add(nm('houseDoorHandle', at(rbox(0.04, 0.03, 0.14, mats.steel, BEVEL_PRESET.plate), s * (hw / 2 + 0.08), hy + 1.05, hz0 + 0.7)));
    // kisi ventilasi
    for (let k = 0; k < 6; k++) {
      stat.add(nm('houseLouvre', at(rbox(0.05, 0.05, 1.1, mats.dark, BEVEL_PRESET.plate), s * (hw / 2 + 0.03), hy + 1.4 + k * 0.14, hz1 - 0.9)));
    }
    // unit AC rumah listrik (📐 rumah listrik ber-AC)
    stat.add(nm('houseAirCon', at(rbox(0.5, 0.8, 0.9, mats.steel, BEVEL_PRESET.steel), s * (hw / 2 + 0.25), hy + 2.3, hz0 + 2.2)));
  }
  const plate = decal(2.4, 0.6, nameplateTexture(S.nameplate));
  plate.rotation.y = Math.PI / 2;
  plate.position.set(hw / 2 + 0.01, hy + hh - 0.6, (hz0 + hz1) / 2 + 0.2);
  stat.add(nm('typeNameplate', plate));

  // ---------- Pemberat belakang ----------
  stat.add(nm('counterweight', at(rbox(5.6, 2.4, T.cwtZ1 - T.cwtZ0, mats.cwt, BEVEL_PRESET.castIron), 0, hy + 1.2, (T.cwtZ0 + T.cwtZ1) / 2)));
  for (const s of [-1, 1]) stat.add(nm('counterweightLug', at(rbox(0.3, 0.5, 0.5, mats.dark, BEVEL_PRESET.steel), s * 2.2, hy + 2.6, T.cwtZ0 + 0.1)));

  // ---------- Menara engsel boom (A-frame) ----------
  const P = S.pivotLocal; // engsel boom di koordinat turret
  for (const s of [-1, 1]) {
    stat.add(boxBetween(V(s * 1.8, hy, T.towerFrontZ), V(s * 1.05, P.y - 0.35, P.z + 0.2), 0.5, mats.body, 'boomTower', BEVEL_PRESET.structural));
    stat.add(boxBetween(V(s * 1.8, hy, T.towerRearZ), V(s * 1.05, P.y - 0.35, P.z - 0.2), 0.5, mats.body, 'boomTower', BEVEL_PRESET.structural));
    stat.add(boxBetween(V(s * 1.8, hy + 3.2, T.towerFrontZ - 0.25), V(s * 1.8, hy + 3.2, T.towerRearZ + 0.25), 0.3, mats.body, 'boomTowerTie', BEVEL_PRESET.steel));
    // telinga engsel (lug) + pelat pipi
    stat.add(nm('boomPivotLug', at(rbox(0.12, 1.1, 1.1, mats.body, BEVEL_PRESET.steel), s * 0.86, P.y - 0.15, P.z)));
    stat.add(nm('towerBasePlate', at(rbox(0.8, 0.05, 0.8, mats.dark, BEVEL_PRESET.plate), s * 1.8, hy + 0.025, T.towerFrontZ)));
    stat.add(nm('towerBasePlate', at(rbox(0.8, 0.05, 0.8, mats.dark, BEVEL_PRESET.plate), s * 1.8, hy + 0.025, T.towerRearZ)));
  }
  // balok silang depan menara (di bawah lintasan boom & silinder)
  {
    const t = 3.2 / (P.y - 0.35 - hy);
    const fx = 1.8 + (1.05 - 1.8) * t;
    const fz = T.towerFrontZ + (P.z + 0.2 - T.towerFrontZ) * t;
    stat.add(boxBetween(V(-fx, hy + 3.2, fz), V(fx, hy + 3.2, fz), 0.3, mats.body, 'boomTowerCross', BEVEL_PRESET.steel));
  }
  const pin = cyl(0.13, 0.13, 1.95, mats.steel);
  pin.rotation.z = Math.PI / 2;
  stat.add(nm('boomPivotPin', at(pin, 0, P.y, P.z)));
  // tangga monyet di kaki menara belakang (akses ke kepala menara) + bordes kecil
  const lad = createLadder(0.45, P.y - 1.15 - hy, mats.yellow);
  lad.position.set(0, hy, T.towerRearZ - 0.35);
  lad.rotation.y = Math.PI;
  stat.add(nm('towerLadder', lad));
  stat.add(boxBetween(V(-0.25, hy + 1.0, T.towerRearZ - 0.35), V(-1.6, hy + 1.0, T.towerRearZ), 0.08, mats.dark, 'towerLadderBracket'));
  stat.add(boxBetween(V(0.25, P.y - 2.0, T.towerRearZ - 0.35), V(1.25, P.y - 2.0, T.towerRearZ - 0.1), 0.08, mats.dark, 'towerLadderBracket'));

  // ---------- Silinder luffing ×2 (barrel tetap berpivot di lantai, rod ke boom) ----------
  const cyls = [];
  for (const s of [-1, 1]) {
    const base = V(s * S.luffCylX, hy + 0.45, T.cylBaseZ);
    stat.add(nm('luffCylinderLug', at(rbox(0.5, 0.5, 0.6, mats.dark, BEVEL_PRESET.steel), s * S.luffCylX, hy + 0.25, T.cylBaseZ)));
    const barrelG = new THREE.Group();
    barrelG.name = 'luffCylinder';
    barrelG.position.copy(base);
    const barrel = cyl(0.21, 0.21, S.cylBarrel, mats.body);
    barrel.position.y = S.cylBarrel / 2;
    barrelG.add(nm('luffCylinderBarrel', barrel));
    barrelG.add(nm('luffCylinderGland', at(cyl(0.25, 0.25, 0.22, mats.dark), 0, S.cylBarrel - 0.11, 0)));
    barrelG.add(nm('luffCylinderEye', at(cyl(0.25, 0.25, 0.3, mats.dark), 0, 0.1, 0)));
    const rod = cyl(0.12, 0.12, S.cylRod, mats.chrome);
    rod.geometry.translate(0, S.cylRod / 2, 0);
    barrelG.add(nm('luffCylinderRod', rod));
    root.add(barrelG);
    cyls.push({ g: barrelG, rod, base });
  }

  // ---------- Kabin operator (pneumatis & rantai: di menara, sisi +X) ----------
  if (type !== 'screw') {
    const cab = buildCab(mats);
    cab.position.set(T.cabX, T.cabY, T.cabZ);
    stat.add(cab);
    // dudukan kabin: 2 balok kantilever dari kaki menara + tiang ke lantai
    stat.add(boxBetween(V(1.6, T.cabY - 0.12, T.cabZ - 1.1), V(T.cabX + 1.0, T.cabY - 0.12, T.cabZ - 1.1), 0.24, mats.dark, 'cabSupport'));
    stat.add(boxBetween(V(1.6, T.cabY - 0.12, T.cabZ + 1.1), V(T.cabX + 1.0, T.cabY - 0.12, T.cabZ + 1.1), 0.24, mats.dark, 'cabSupport'));
    stat.add(boxBetween(V(T.cabX + 0.6, hy, T.cabZ - 1.1), V(T.cabX + 0.6, T.cabY - 0.24, T.cabZ - 1.1), 0.26, mats.dark, 'cabSupportPost'));
    stat.add(boxBetween(V(1.85, hy + 0.6, T.cabZ + 1.1), V(T.cabX + 0.6, T.cabY - 0.24, T.cabZ + 1.1), 0.18, mats.dark, 'cabSupportStrut'));
    // bordes belakang kabin + tangga
    stat.add(nm('cabPlatform', at(rbox(2.4, 0.05, 1.0, mats.grating, BEVEL_PRESET.plate), T.cabX, T.cabY - 0.025, T.cabZ - 1.9)));
    stat.add(railing([V(T.cabX - 1.15, T.cabY, T.cabZ - 1.45), V(T.cabX - 1.15, T.cabY, T.cabZ - 2.35), V(T.cabX + 0.55, T.cabY, T.cabZ - 2.35)], mats.yellow, { name: 'cabRailing' }));
    const cl = createLadder(0.45, T.cabY - hy, mats.yellow);
    cl.position.set(T.cabX + 0.4, hy, T.cabZ - 2.42);
    cl.rotation.y = Math.PI;
    stat.add(nm('cabLadder', cl));
    stat.add(boxBetween(V(T.cabX + 0.4, T.cabY - 0.6, T.cabZ - 2.42), V(T.cabX + 0.4, T.cabY - 0.6, T.cabZ - 1.45), 0.08, mats.dark, 'cabLadderBracket'));
  }

  // ---------- Modul tengah ----------
  let hose = null;
  if (type === 'pneumatic') {
    const R = 1.5;
    const y0 = T.recvBotY, y1 = T.recvTopY;
    const rz = T.recvZ;
    // tabung penerima-filter: kerucut bawah + silinder + kubah (📐 Vigan filter udara)
    const b0 = hy + 0.5;
    stat.add(nm('filterReceiver', at(poleFix(lathe([[0.32, 0], [0.35, 0.05], [R, y0 - b0], [R, y1 - b0], [R - 0.05, y1 - b0 + 0.06], [R * 0.75, y1 - b0 + 0.45], [0.3, y1 - b0 + 0.62], [0, y1 - b0 + 0.64]], mats.body)), 0, b0, rz)));
    for (let y = y0 + 0.6; y < y1 - 0.3; y += 1.6) stat.add(nm('filterReceiverBand', at(cyl(R + 0.03, R + 0.03, 0.08, mats.body), 0, y, rz)));
    // airlock (katup putar) di bawah kerucut, masuk ke chute tengah lewat cincin putar
    stat.add(nm('airlock', at(cyl(0.5, 0.5, 0.42, mats.dark), 0, hy + 0.29, rz)));
    const alm = cyl(0.17, 0.17, 0.5, mats.motor);
    alm.rotation.z = Math.PI / 2;
    stat.add(nm('airlockMotor', at(alm, 0.75, hy + 0.29, rz)));
    // kaki penopang tabung
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      stat.add(pipeBetween(V(Math.cos(a) * (R + 0.05), y0 + 0.4, rz + Math.sin(a) * (R + 0.05)), V(Math.cos(a) * (R + 0.35), hy, rz + Math.sin(a) * (R + 0.35)), 0.11, mats.body, 'filterReceiverLeg'));
    }
    // pintu servis filter + tangga & bordes atas
    stat.add(nm('filterServiceDoor', at(rbox(0.06, 1.0, 0.7, mats.dark, BEVEL_PRESET.plate), -R - 0.01, y1 - 1.4, rz)));
    // rumah blower di atap rumah mesin: cerobong peredam ×2 (📐 turbo blower)
    for (const s of [-1, 1]) {
      stat.add(nm('blowerSilencer', at(poleFix(lathe([[0, 0], [0.42, 0], [0.42, 2.1], [0.36, 2.2], [0.3, 2.35], [0, 2.35]], mats.steel)), s * 1.6, hy + hh + 0.12, (hz0 + hz1) / 2)));
    }
    stat.add(nm('blowerHouseVent', at(rbox(1.6, 0.6, 1.2, mats.plate, BEVEL_PRESET.steel), 0, hy + hh + 0.42, (hz0 + hz1) / 2)));
    // pipa udara: atas tabung filter → rumah blower
    const ap = new THREE.CatmullRomCurve3([V(0, y1 + 0.55, rz), V(0, y1 + 1.0, rz - 0.8), V(0, y1 + 0.6, hz1 - 0.4), V(0, hy + hh + 0.72, (hz0 + hz1) / 2 + 0.5)]);
    stat.add(nm('airPipe', tube(ap, 0.28, mats.galv, 40)));
    // selang fleksibel boom → tabung filter (dibangun ulang saat luffing)
    hose = new THREE.Mesh(new THREE.BufferGeometry(), mats.hose);
    hose.name = 'flexHose';
    root.add(hose);
  } else {
    // rumah transfer tengah (menerima dari conveyor boom, turun ke chute portal lewat tengah cincin)
    const round = type === 'screw';
    const hTop = T.hoodY - 0.3;
    if (round) {
      stat.add(nm('transferHousing', at(cyl(0.6, 0.6, hTop - hy, mats.body), 0, (hTop + hy) / 2, 0)));
      for (let y = hy + 0.8; y < hTop - 0.2; y += 1.5) stat.add(nm('transferHousingFlange', at(cyl(0.68, 0.68, 0.07, mats.body), 0, y, 0)));
    } else {
      stat.add(nm('transferHousing', at(rbox(1.3, hTop - hy, 1.3, mats.body, BEVEL_PRESET.steel), 0, (hTop + hy) / 2, 0)));
      for (let y = hy + 0.8; y < hTop - 0.2; y += 1.5) stat.add(nm('transferHousingFlange', at(rbox(1.42, 0.07, 1.42, mats.body, BEVEL_PRESET.plate), 0, y, 0)));
    }
    // corong terima di bawah engsel boom + saluran miring tertutup ke rumah transfer
    stat.add(nm('pivotTransferHood', at(rbox(1.2, 0.8, 1.5, mats.body, BEVEL_PRESET.steel), 0, T.hoodY + 0.1, P.z)));
    stat.add(boxBetween(V(0, T.hoodY - 0.1, P.z - 0.4), V(0, hTop - 0.2, 0.3), 0.8, mats.body, 'transferDuct', BEVEL_PRESET.steel));
    if (type === 'screw') {
      // motor penggerak sekrup vertikal di rumah transfer
      stat.add(nm('screwDriveMotor', at(cyl(0.35, 0.35, 1.0, mats.motor), 0.95, hy + 1.0, 0)));
    } else {
      stat.add(nm('chainDriveMotor', at(rbox(0.7, 0.7, 1.0, mats.motor, BEVEL_PRESET.castIron), 0.95, hy + 1.0, 0)));
    }
  }

  // lampu putar peringatan di atap rumah mesin + anemometer di kepala menara
  stat.add(nm('beaconBase', at(cyl(0.12, 0.12, 0.1, mats.dark), hw / 2 - 0.4, hy + hh + 0.17, hz1 - 0.4)));
  const beacon = nm('beaconLamp', at(cyl(0.1, 0.1, 0.2, mats.beacon), hw / 2 - 0.4, hy + hh + 0.32, hz1 - 0.4));
  root.add(beacon);
  stat.add(pipeBetween(V(-1.2, P.y - 0.65, P.z), V(-1.2, P.y + 1.4, P.z), 0.03, mats.dark, 'anemometerMast'));
  stat.add(nm('anemometerCup', at(cyl(0.16, 0.16, 0.06, mats.dark), -1.2, P.y + 1.45, P.z)));

  mergeStaticByMaterial(stat, 'turretStatic', { recursive: true });

  // Arahkan silinder ke pin boom (titik dalam koordinat turret)
  const up = new THREE.Vector3(0, 1, 0);
  function updateCylinders(pins) {
    for (let i = 0; i < cyls.length; i++) {
      const c = cyls[i];
      const d = new THREE.Vector3().subVectors(pins[i], c.base);
      const len = d.length();
      c.g.quaternion.setFromUnitVectors(up, d.normalize());
      c.rod.position.y = len - S.cylRod;
      c.len = len;
    }
  }
  function updateHose(a, b, dirA) {
    if (!hose) return;
    const c = new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(dirA, 1.4), b.clone().add(V(0, 1.4, 0)), b);
    hose.geometry.dispose();
    hose.geometry = new THREE.TubeGeometry(c, 32, 0.27, arcSeg(0.27), false);
  }

  return { root, cyls, beacon, updateCylinders, updateHose };
}
