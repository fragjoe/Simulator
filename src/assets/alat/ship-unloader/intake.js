// Lengan vertikal + kepala ambil Ship Unloader (U), per tipe:
//  - pneumatic : pipa luar + pipa teleskopik + nosel hisap (📐 Vigan NIV "telescopic pipes")
//  - chainLeg  : casing rantai tertutup + intake boot dengan rantai-dayung terlihat (📐 Bühler HL-SKT)
//  - screw     : tabung sekrup ber-flens + bantalan antara + inlet feeder berputar berlawanan (📐 Siwertell)
// Koordinat lokal: engsel lengan di (0, 0, 0), lengan menggantung ke -Y. Ujung bawah kepala ambil di y = -armLen.
import * as THREE from 'three';
import { rbox, cyl, lathe, tube, pipeBetween, at, nm, BEVEL_PRESET, mergeStaticByMaterial } from '../../../core/helpers.js';
import { boxBetween, poleFix } from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildArm(S, mats, type) {
  const L = S.armLen;
  const root = new THREE.Group();
  root.name = 'verticalArm';
  const stat = new THREE.Group();
  stat.name = 'armStatic';
  root.add(stat);
  const out = { root, tele: null, rotorA: null, rotorB: null, paddles: null, paddleLoop: null };

  // leher engsel: kotak pelat di dalam kepala swivel boom
  stat.add(nm('armNeck', at(rbox(0.9, 1.0, 0.9, mats.body, BEVEL_PRESET.steel), 0, -0.7, 0)));

  if (type === 'pneumatic') {
    const r0 = 0.32, r1 = 0.27;
    const outerBot = -S.pneuOuterLen;
    stat.add(nm('armOuterPipe', at(cyl(r0, r0, S.pneuOuterLen - 1.2, mats.galv), 0, (outerBot - 1.2) / 2, 0)));
    for (let y = -2.5; y > outerBot + 0.5; y -= 3) stat.add(nm('armPipeFlange', at(cyl(r0 + 0.07, r0 + 0.07, 0.07, mats.galv), 0, y, 0)));
    // rangka pengaku pipa luar (2 batang samping + klem) & kotak pemandu teleskopik
    for (const sx of [-1, 1]) {
      stat.add(boxBetween(V(sx * 0.42, -1.2, 0), V(sx * 0.48, outerBot + 0.3, 0), 0.14, mats.body, 'armStrut'));
    }
    for (let y = -3.5; y > outerBot + 0.5; y -= 3) stat.add(nm('armClamp', at(rbox(1.08, 0.14, 0.3, mats.body, BEVEL_PRESET.plate), 0, y, 0)));
    stat.add(nm('telescopeGuide', at(rbox(1.1, 0.6, 0.8, mats.body, BEVEL_PRESET.steel), 0, outerBot + 0.1, 0)));
    // silinder dorong teleskopik ×2 (📐 pipa teleskopik digerakkan hidrolik ❓)
    for (const sx of [-1, 1]) stat.add(nm('telescopeCylinder', at(cyl(0.08, 0.08, 4.0, mats.body), sx * 0.42, outerBot + 2.4, 0.3)));
    // pipa dalam (bergerak) + nosel
    const tele = new THREE.Group();
    tele.name = 'telescopePipe';
    const innerLen = S.pneuInnerLen;
    const innerTop = outerBot + S.teleMax + S.teleOverlap; // sisa pipa bersembunyi di dalam pipa luar saat memendek
    tele.add(nm('armInnerPipe', at(cyl(r1, r1, innerLen, mats.steel), 0, innerTop - innerLen / 2, 0)));
    const nzTop = innerTop - innerLen;
    tele.add(nm('suctionNozzle', at(lathe([[r1, 0], [r1 + 0.02, -0.05], [0.42, -0.45], [0.46, -0.55], [0.44, -0.6], [0.38, -0.6], [r1 - 0.02, -0.12], [r1 - 0.02, 0]], mats.dark), 0, nzTop, 0)));
    // cincin udara sekunder + pelindung jeruji
    tele.add(nm('nozzleAirRing', at(lathe([[r1 + 0.005, 0], [r1 + 0.12, 0.02], [r1 + 0.12, 0.25], [r1 + 0.005, 0.27]], mats.dark), 0, nzTop + 0.35, 0)));
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      tele.add(pipeBetween(V(Math.cos(a) * 0.32, nzTop + 0.4, Math.sin(a) * 0.32), V(Math.cos(a) * 0.47, nzTop - 0.55, Math.sin(a) * 0.47), 0.02, mats.dark, 'nozzleGuard'));
    }
    root.add(tele);
    out.tele = tele;
  } else if (type === 'chainLeg') {
    const cBot = -(L - S.bootH);
    stat.add(nm('armChainCasing', at(rbox(1.0, -cBot - 1.2, 0.8, mats.body, BEVEL_PRESET.steel), 0, (cBot - 1.2) / 2, 0)));
    for (let y = -2.5; y > cBot + 0.3; y -= 2.5) stat.add(nm('armCasingFlange', at(rbox(1.1, 0.06, 0.9, mats.body, BEVEL_PRESET.plate), 0, y, 0)));
    for (const y of [-6, -13]) {
      stat.add(nm('armInspectionDoor', at(rbox(0.6, 0.8, 0.03, mats.dark, BEVEL_PRESET.plate), 0, y, 0.415)));
      stat.add(nm('armInspectionDoorHandle', at(rbox(0.12, 0.03, 0.04, mats.steel, BEVEL_PRESET.plate), 0.2, y, 0.44)));
    }
    stat.add(nm('armChainDrive', at(rbox(0.6, 0.8, 0.9, mats.motor, BEVEL_PRESET.castIron), 0.75, -2.0, 0)));
    // intake boot: pelat sisi + pelat belakang + sayap pengumpan miring, bawah & depan terbuka (📐 HL-SKT)
    const bTop = cBot, bBot = -L;
    const bh = bTop - bBot;
    for (const sx of [-1, 1]) {
      stat.add(nm('intakeBootSide', at(rbox(0.05, bh, 1.2, mats.dark, BEVEL_PRESET.plate), sx * 0.58, (bTop + bBot) / 2, 0)));
      const wing = rbox(0.05, bh * 0.7, 0.7, mats.dark, BEVEL_PRESET.plate);
      wing.position.set(sx * 0.85, bBot + bh * 0.4, 0.35);
      wing.rotation.y = sx * 0.6;
      stat.add(nm('intakeBootWing', wing));
    }
    stat.add(nm('intakeBootBack', at(rbox(1.16, bh, 0.05, mats.dark, BEVEL_PRESET.plate), 0, (bTop + bBot) / 2, -0.6)));
    stat.add(nm('intakeBootTop', at(rbox(1.2, 0.1, 1.12, mats.dark, BEVEL_PRESET.steel), 0, bTop - 0.05, 0)));
    stat.add(nm('intakeBootSkid', at(rbox(1.22, 0.08, 0.12, mats.steel, BEVEL_PRESET.plate), 0, bBot + 0.04, -0.66)));
    // sproket (berputar) & loop rantai-dayung (InstancedMesh)
    const spR = 0.36;
    const spY = bBot + 0.5;
    const rotor = new THREE.Group();
    rotor.name = 'intakeSprocket';
    rotor.position.set(0, spY, 0);
    const disc = cyl(spR, spR, 0.12, mats.steel, 24);
    disc.rotation.z = Math.PI / 2;
    rotor.add(nm('intakeSprocketDisc', disc));
    for (let k = 0; k < 10; k++) {
      const tooth = rbox(0.14, 0.08, 0.14, mats.steel, BEVEL_PRESET.plate);
      const a = (k / 10) * Math.PI * 2;
      tooth.position.set(0, Math.sin(a) * (spR + 0.04), Math.cos(a) * (spR + 0.04));
      tooth.rotation.x = -a;
      rotor.add(nm('intakeSprocketTooth', tooth));
    }
    root.add(rotor);
    out.rotorA = rotor;
    // loop rantai: dua lurus vertikal di z = ±spR dari spY ke bTop, melingkar di bawah sproket
    const nP = 14;
    const pg = new THREE.BoxGeometry(0.9, 0.05, 0.16);
    const paddles = new THREE.InstancedMesh(pg, mats.steel, nP);
    paddles.name = 'chainPaddles';
    root.add(paddles);
    out.paddles = paddles;
    out.paddleLoop = { spY, spR: spR + 0.08, topY: bTop - 0.15, n: nP };
  } else {
    const r = 0.42;
    const tBot = -(L - S.feederH);
    stat.add(nm('armScrewTube', at(cyl(r, r, -tBot - 1.2, mats.plate), 0, (tBot - 1.2) / 2, 0)));
    for (let y = -2.2; y > tBot + 0.4; y -= 3) {
      stat.add(nm('armScrewFlange', at(cyl(r + 0.08, r + 0.08, 0.07, mats.body), 0, y, 0)));
      stat.add(nm('armIntermediateBearing', at(cyl(r + 0.05, r + 0.05, 0.32, mats.body), 0, y - 0.22, 0)));
    }
    stat.add(nm('armScrewDriveMotor', at(cyl(0.4, 0.4, 1.1, mats.motor), 0.85, -2.0, 0)));
    stat.add(nm('armScrewGearbox', at(rbox(0.7, 0.7, 0.7, mats.dark, BEVEL_PRESET.castIron), 0.55, -2.8, 0)));
    // inlet feeder: selongsong luar berputar berlawanan + ujung sekrup dalam (📐 counter-rotating)
    const fTop = tBot, fBot = -L;
    stat.add(nm('feederGearRing', at(cyl(0.56, 0.56, 0.22, mats.dark), 0, fTop - 0.11, 0)));
    const sleeve = new THREE.Group();
    sleeve.name = 'inletFeederSleeve';
    sleeve.position.y = fTop - 0.22;
    sleeve.add(nm('feederSleeve', at(lathe([[0.5, 0], [0.58, -0.08], [0.6, -0.7], [0.52, -0.78], [0.47, -0.78], [0.47, 0]], mats.steel), 0, 0, 0)));
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const bl = rbox(0.05, 0.62, 0.22, mats.steel, BEVEL_PRESET.plate);
      bl.position.set(Math.cos(a) * 0.66, -0.4, Math.sin(a) * 0.66);
      bl.rotation.y = -a;
      sleeve.add(nm('feederBlade', bl));
    }
    root.add(sleeve);
    out.rotorA = sleeve;
    const tip = new THREE.Group();
    tip.name = 'inletFeederScrew';
    tip.position.y = fTop - 0.22;
    const fh = fTop - 0.22 - fBot;
    tip.add(nm('feederScrewShaft', at(cyl(0.12, 0.12, fh, mats.dark), 0, -fh / 2, 0)));
    tip.add(nm('feederScrewNose', at(poleFix(lathe([[0.12, 0], [0.12, -0.05], [0, -0.22]], mats.dark)), 0, -fh, 0)));
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      const a = u * Math.PI * 2 * 2.2;
      pts.push(V(Math.cos(a) * 0.3, -0.1 - u * (fh - 0.25), Math.sin(a) * 0.3));
    }
    tip.add(nm('feederScrewFlight', tube(new THREE.CatmullRomCurve3(pts), 0.05, mats.steel, 120)));
    root.add(tip);
    out.rotorB = tip;
  }

  mergeStaticByMaterial(stat, 'armStatic', { recursive: true });

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  out.update = (run, tele) => {
    if (out.tele) out.tele.position.y = -tele;
    if (type === 'screw') {
      out.rotorA.rotation.y = -run * Math.PI * 2 * 6;
      out.rotorB.rotation.y = run * Math.PI * 2 * 10;
    }
    if (type === 'chainLeg') {
      const { spY, spR, topY, n } = out.paddleLoop;
      const straight = topY - spY;
      const arc = Math.PI * spR;
      const per = 2 * straight + arc;
      out.rotorA.rotation.x = -(run * per * 4) / (spR - 0.08);
      for (let i = 0; i < n; i++) {
        let d = ((i / n) * per + run * per * 4) % per;
        let ang;
        if (d < straight) { p.set(0, topY - d, spR); ang = 0; }
        else if (d < straight + arc) {
          const a = (d - straight) / spR;
          p.set(0, spY - Math.sin(a) * spR, Math.cos(a) * spR);
          ang = a;
        } else { p.set(0, spY + (d - straight - arc), -spR); ang = Math.PI; }
        q.setFromAxisAngle(V(1, 0, 0), -ang);
        m4.compose(p, q, sc);
        out.paddles.setMatrixAt(i, m4);
      }
      out.paddles.instanceMatrix.needsUpdate = true;
      out.paddles.computeBoundingBox?.();
      out.paddles.computeBoundingSphere?.();
    }
  };
  return out;
}
