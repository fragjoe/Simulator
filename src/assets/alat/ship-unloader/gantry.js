// Gantry portal Ship Unloader (U): bogie rel, kaki portal, balok portal, lantai turret, gulungan kabel,
// chute buang tengah, tangga akses. Urutan R-ORDER-01: rel/bogie → rangka bawah → (sendi di turret.js).
import * as THREE from 'three';
import { rbox, cyl, lathe, pipeBetween, at, nm, gussetPlate, smoothCreased, BEVEL_PRESET, mergeStaticByMaterial } from '../../../core/helpers.js';
import { createBolt } from '../../../komponen/fasteners.js';
import { taperBoxY, railing, stair, boxBetween, poleFix } from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Roda baja ber-flens (profil lathe), sumbu putar Z. 📐 roda crane rel ber-flens ganda.
function railWheel(r, mats) {
  const prof = [
    [0.0, -0.11], [r - 0.02, -0.11], [r + 0.06, -0.1], [r + 0.065, -0.075], [r, -0.06],
    [r, 0.06], [r + 0.065, 0.075], [r + 0.06, 0.1], [r - 0.02, 0.11], [0.0, 0.11],
  ];
  const g = new THREE.Group();
  const w = lathe(prof, mats.steel);
  w.geometry = smoothCreased(w.geometry);
  poleFix(w);
  w.rotation.x = Math.PI / 2;
  g.add(nm('wheelRim', w));
  const hub = cyl(0.12, 0.12, 0.3, mats.dark);
  hub.rotation.x = Math.PI / 2;
  g.add(nm('wheelHub', hub));
  // jari-jari pelat (penanda gerak putar) di grup tersendiri: hanya bagian ini yang diputar saat jalan,
  // sehingga kotak batas pelek bundar tidak melar ke bawah rel saat berotasi (cek-box3)
  const spin = new THREE.Group();
  spin.name = 'wheelSpin';
  for (let k = 0; k < 4; k++) {
    const s = rbox(r * 1.3, 0.06, 0.04, mats.dark, BEVEL_PRESET.plate);
    s.rotation.z = (k * Math.PI) / 4;
    for (const sz of [-1, 1]) {
      const c = s.clone();
      c.position.z = sz * 0.105;
      spin.add(nm('wheelWeb', c));
    }
  }
  g.add(spin);
  g.userData.spin = spin;
  return g;
}

export function buildGantry(S, mats) {
  const root = new THREE.Group();
  root.name = 'gantry';
  const stat = new THREE.Group();
  stat.name = 'gantryStatic';
  root.add(stat);

  const { gauge: G, halfX: HX, wheelR, sillY, legBaseY, girderBotY, deckY, turretZ } = S;
  const railZ = [G / 2, -G / 2];
  const wheels = [];

  // ---------- (1) Bogie roda rel ×4 (tiap pojok 1 bogie, 2 roda) ----------
  for (const sx of [-1, 1]) {
    for (const z of railZ) {
      const bx = sx * HX;
      const bog = new THREE.Group();
      bog.name = 'travelBogie';
      for (const sz of [-1, 1]) {
        bog.add(nm('bogieSidePlate', at(rbox(3.0, 0.9, 0.05, mats.dark, BEVEL_PRESET.plate), 0, 0.72, sz * 0.2)));
      }
      bog.add(nm('bogieTopPlate', at(rbox(3.0, 0.14, 0.5, mats.dark, BEVEL_PRESET.steel), 0, 1.24, 0)));
      // pin engsel bogie ↔ balok sill (sumbu Z)
      const pin = cyl(0.16, 0.16, 0.62, mats.steel);
      pin.rotation.x = Math.PI / 2;
      bog.add(nm('bogiePin', at(pin, 0, 1.42, 0)));
      bog.add(nm('bogiePinLug', at(rbox(0.7, 0.34, 0.5, mats.dark, BEVEL_PRESET.steel), 0, 1.42, 0)));
      // motor jalan + gearbox di sisi luar
      const out = z > 0 ? 1 : -1;
      const motor = cyl(0.2, 0.2, 0.55, mats.motor);
      motor.rotation.x = Math.PI / 2;
      bog.add(nm('travelMotor', at(motor, 0.9, 0.62, out * 0.55)));
      bog.add(nm('travelGearbox', at(rbox(0.5, 0.5, 0.26, mats.dark, BEVEL_PRESET.castIron), 0.9, 0.5, out * 0.36)));
      // bumper karet di ujung luar & jepit badai di ujung dalam (📐 rail clamp / buffer)
      const bump = cyl(0.17, 0.17, 0.32, mats.rubber);
      bump.rotation.z = Math.PI / 2;
      bog.add(nm('travelBuffer', at(bump, sx * 1.66, 0.62, 0)));
      bog.add(nm('travelBufferPlate', at(rbox(0.06, 0.5, 0.5, mats.yellow, BEVEL_PRESET.plate), sx * 1.48, 0.62, 0)));
      bog.add(nm('railClamp', at(rbox(0.42, 0.42, 0.56, mats.yellow, BEVEL_PRESET.steel), -sx * 1.72, 0.5, 0)));
      bog.add(nm('railClampJaw', at(rbox(0.3, 0.2, 0.3, mats.dark, BEVEL_PRESET.plate), -sx * 1.72, 0.18, 0)));
      bog.position.set(bx, 0, z);
      stat.add(bog);
      for (const wx of [-0.9, 0.9]) {
        const w = railWheel(wheelR, mats);
        w.name = 'travelWheel';
        const spin = w.userData.spin;
        w.remove(spin);
        mergeStaticByMaterial(w, 'travelWheel', { recursive: true });
        mergeStaticByMaterial(spin, 'wheelWeb', { recursive: true });
        w.add(spin);
        // y = 0 di bawah flens roda; tapak roda duduk di kepala rel pada y = S.railTopY (📐 flens di sisi kepala rel)
        w.position.set(bx + wx, wheelR + S.railTopY, z);
        root.add(w);
        wheels.push(spin);
      }
    }
  }

  // ---------- (2) Balok sill & kaki portal ----------
  for (const z of railZ) {
    stat.add(nm('sillBeam', at(rbox(2 * HX + 2.6, 0.9, 0.9, mats.body, BEVEL_PRESET.structural), 0, sillY, z)));
  }
  for (const sx of [-1, 1]) {
    for (const z of railZ) {
      const leg = taperBoxY(1.1, 1.1, 1.45, 1.45, girderBotY - legBaseY, mats.body);
      leg.position.set(sx * HX, legBaseY, z);
      stat.add(nm('portalLeg', leg));
      stat.add(nm('legBasePlate', at(rbox(1.7, 0.06, 1.7, mats.dark, BEVEL_PRESET.plate), sx * HX, legBaseY + 0.03, z)));
      // gusset 4 sisi di kaki
      for (let k = 0; k < 4; k++) {
        const gp = gussetPlate(0.5, 0.7, 0.03, mats.body);
        const ang = (k * Math.PI) / 2;
        gp.rotation.y = ang;
        gp.position.set(sx * HX + Math.sin(ang) * 0.55, legBaseY + 0.06, z + Math.cos(ang) * 0.55);
        gp.rotateY(-Math.PI / 2);
        stat.add(nm('legGusset', gp));
      }
      // baut pelat kaki
      for (const [ox, oz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) {
        stat.add(at(createBolt(0.03, 0.05, mats.steel, 'legBaseBolt'), sx * HX + ox, legBaseY + 0.06, z + oz));
      }
    }
  }

  // ---------- (3) Balok portal atas, kursi turret, lantai ----------
  const gH = deckY - 0.06 - girderBotY; // tinggi girder
  const gY = girderBotY + gH / 2;
  for (const sx of [-1, 1]) {
    stat.add(nm('portalBeam', at(rbox(1.0, gH, G + 1.45, mats.body, BEVEL_PRESET.structural), sx * HX, gY, 0)));
  }
  for (const z of railZ) {
    stat.add(nm('portalBeam', at(rbox(2 * HX + 1.45, gH, 1.0, mats.body, BEVEL_PRESET.structural), 0, gY, z)));
  }
  // kursi cincin putar: 2 girder X + 2 girder Z pendek di bawah turret (R-MATE-01)
  for (const s of [-1, 1]) {
    const zz = turretZ + s * 2.7;
    if (Math.abs(Math.abs(zz) - G / 2) > 0.9) stat.add(nm('turretSeatBeam', at(rbox(2 * HX - 1.0, gH, 0.8, mats.body, BEVEL_PRESET.structural), 0, gY, zz)));
    stat.add(nm('turretSeatBeam', at(rbox(0.8, gH, 5.4 - 0.8, mats.body, BEVEL_PRESET.structural), s * 2.7, gY, turretZ)));
  }
  // lantai pelat di sekitar turret (berlubang tengah untuk chute)
  const deckW = 2 * HX + 1.45;
  const deckD = Math.min(G + 1.45, 14.4);
  const deckZ0 = THREE.MathUtils.clamp(turretZ, -G / 2 - 0.725 + deckD / 2, G / 2 + 0.725 - deckD / 2);
  const hole = 1.5;
  const dT = 0.06;
  const dy = deckY - dT / 2;
  const zMin = deckZ0 - deckD / 2;
  const zMax = deckZ0 + deckD / 2;
  stat.add(nm('portalDeck', at(rbox(deckW, dT, turretZ - hole / 2 - zMin, mats.deck, BEVEL_PRESET.plate), 0, dy, (zMin + turretZ - hole / 2) / 2)));
  stat.add(nm('portalDeck', at(rbox(deckW, dT, zMax - turretZ - hole / 2, mats.deck, BEVEL_PRESET.plate), 0, dy, (zMax + turretZ + hole / 2) / 2)));
  for (const s of [-1, 1]) {
    stat.add(nm('portalDeck', at(rbox(deckW / 2 - hole / 2, dT, hole, mats.deck, BEVEL_PRESET.plate), s * (deckW / 4 + hole / 4), dy, turretZ)));
  }
  // Tata letak tangga (dipakai juga untuk gerbang pagar lantai)
  const ST = {};
  ST.sx1 = -HX - 2.3;
  ST.sx2 = -HX - 1.3;
  ST.landY = deckY / 2;
  ST.f1a = V(ST.sx1, 0.45, turretZ - 4.8);
  ST.f1b = V(ST.sx1, ST.landY, ST.f1a.z + (ST.landY - 0.45));
  ST.f2a = V(ST.sx2, ST.landY, ST.f1b.z);
  ST.f2b = V(ST.sx2, deckY, ST.f1b.z - (deckY - ST.landY));
  const stairTopZ = ST.f2b.z - 0.5;
  // pagar keliling lantai (gerbang terbuka di titik masuk tangga -X)
  const ry = deckY;
  const x0 = -deckW / 2 + 0.06, x1 = deckW / 2 - 0.06;
  const z0 = zMin + 0.06, z1 = zMax - 0.06;
  stat.add(railing([V(x0, ry, stairTopZ + 0.55), V(x0, ry, z1), V(x1, ry, z1), V(x1, ry, z0), V(x0, ry, z0), V(x0, ry, stairTopZ - 0.55)], mats.yellow, { name: 'deckRailing' }));

  // ---------- Pengaku: silang X di bidang sisi rel (z = ±G/2), siku lutut di bidang x = ±HX ----------
  for (const z of railZ) {
    const lo = legBaseY + 0.9;
    const hi = girderBotY - 0.4;
    stat.add(pipeBetween(V(-HX + 0.6, lo, z), V(HX - 0.6, hi, z), 0.17, mats.body, 'portalBracing'));
    stat.add(pipeBetween(V(HX - 0.6, lo, z), V(-HX + 0.6, hi, z), 0.17, mats.body, 'portalBracing'));
  }
  for (const sx of [-1, 1]) {
    for (const z of railZ) {
      const dir = z > 0 ? -1 : 1;
      // siku lutut di atas tinggi bebas kolong (≥ clearY) agar jalur conveyor tetap lapang
      stat.add(boxBetween(V(sx * HX, S.clearY + 0.4, z + dir * 0.6), V(sx * HX, girderBotY - 0.02, z + dir * 3.0), 0.45, mats.body, 'kneeBrace', BEVEL_PRESET.steel));
    }
  }

  // ---------- Gulungan kabel listrik (sisi darat, ujung +X) ----------
  const reelX = HX + 2.0;
  const reelZ = -G / 2;
  const reelY = 2.7;
  stat.add(nm('cableReelBracket', at(rbox(1.6, 0.5, 0.5, mats.dark, BEVEL_PRESET.steel), HX + 1.25, sillY + 0.2, reelZ)));
  for (const sz of [-1, 1]) {
    stat.add(boxBetween(V(reelX, sillY + 0.45, reelZ + sz * 0.62), V(reelX, reelY, reelZ + sz * 0.62), 0.2, mats.dark, 'cableReelStand'));
    stat.add(boxBetween(V(HX + 0.75, sillY + 0.45, reelZ + sz * 0.62), V(reelX, reelY - 0.2, reelZ + sz * 0.62), 0.14, mats.dark, 'cableReelStand'));
  }
  const drum = new THREE.Group();
  drum.name = 'cableReel';
  drum.position.set(reelX, reelY, reelZ);
  const drumCore = cyl(0.75, 0.75, 0.8, mats.rubber);
  drumCore.rotation.x = Math.PI / 2;
  drum.add(nm('cableReelCable', drumCore));
  for (const sz of [-1, 1]) {
    const fl = cyl(1.25, 1.25, 0.05, mats.yellow);
    fl.rotation.x = Math.PI / 2;
    drum.add(nm('cableReelFlange', at(fl, 0, 0, sz * 0.43)));
    for (let k = 0; k < 6; k++) {
      const sp = rbox(2.3, 0.1, 0.06, mats.dark, BEVEL_PRESET.plate);
      sp.rotation.z = (k * Math.PI) / 6;
      drum.add(nm('cableReelSpoke', at(sp, 0, 0, sz * 0.48)));
    }
  }
  const axle = cyl(0.1, 0.1, 1.36, mats.steel);
  axle.rotation.x = Math.PI / 2;
  drum.add(nm('cableReelAxle', axle));
  root.add(drum);
  // kabel turun ke corong saluran kabel dermaga
  stat.add(pipeBetween(V(reelX + 0.78, reelY, reelZ), V(reelX + 0.78, 0.35, reelZ), 0.05, mats.rubber, 'powerCable'));
  stat.add(nm('cableGuideFunnel', at(cyl(0.22, 0.14, 0.32, mats.yellow), reelX + 0.78, 0.2, reelZ)));
  stat.add(boxBetween(V(reelX + 0.78, 0.2, reelZ), V(HX + 1.6, 0.6, reelZ), 0.1, mats.dark, 'cableGuideArm'));

  // ---------- Chute buang tengah ke conveyor dermaga ----------
  const chTop = deckY - 0.02;
  const chBot = S.chuteSkirtY + 0.8;
  stat.add(nm('transferChute', at(rbox(0.9, chTop - chBot, 0.9, mats.dark, BEVEL_PRESET.steel), 0, (chTop + chBot) / 2, turretZ)));
  for (let y = chBot + 1.5; y < chTop - 0.5; y += 2.0) {
    stat.add(nm('transferChuteFlange', at(rbox(1.04, 0.06, 1.04, mats.dark, BEVEL_PRESET.plate), 0, y, turretZ)));
  }
  const hood = cyl(0.5, 0.95, 0.8, mats.dark, { facets: 4 });
  hood.rotation.y = Math.PI / 4;
  stat.add(nm('transferChuteHood', at(hood, 0, S.chuteSkirtY + 0.4, turretZ)));
  const skirt = cyl(0.95, 0.98, 0.35, mats.rubber, { facets: 4 });
  skirt.rotation.y = Math.PI / 4;
  stat.add(nm('transferChuteSkirt', at(skirt, 0, S.chuteSkirtY - 0.175, turretZ)));
  // penggantung chute ke girder kursi turret
  for (const s of [-1, 1]) {
    stat.add(pipeBetween(V(0, chBot + 2.2, turretZ + s * 0.45), V(0, girderBotY + 0.02, turretZ + s * 2.4), 0.08, mats.dark, 'chuteHanger'));
    stat.add(pipeBetween(V(s * 0.45, chBot + 2.2, turretZ), V(s * 2.4, girderBotY + 0.02, turretZ), 0.08, mats.dark, 'chuteHanger'));
  }

  // ---------- Tangga akses 2 bentang + bordes (sisi -X luar, digantung ke girder portal) ----------
  // ❓ asumsi: tangga ikut berjalan bersama portal (ujung bawah 0,45 m di atas lantai dermaga).
  stat.add(stair(ST.f1a, ST.f1b, 0.9, mats, 'portalStair'));
  stat.add(stair(ST.f2a, ST.f2b, 0.85, mats, 'portalStair'));
  stat.add(nm('stairLanding', at(rbox(2.0, 0.06, 1.15, mats.grating, BEVEL_PRESET.plate), (ST.sx1 + ST.sx2) / 2, ST.landY - 0.03, ST.f1b.z + 0.5)));
  stat.add(nm('stairTopLanding', at(rbox(1.12, 0.06, 1.1, mats.grating, BEVEL_PRESET.plate), -HX - 0.725 - 0.56, deckY - 0.03, stairTopZ)));
  // penopang (R-MATE-02): batang gantung ke girder Z sisi -X & siku bordes atas
  const gx = -HX - 0.5;
  stat.add(pipeBetween(V(ST.sx1 - 0.45, ST.landY, ST.f1b.z + 1.0), V(gx, girderBotY + 0.02, ST.f1b.z + 1.0), 0.04, mats.dark, 'stairHanger'));
  stat.add(pipeBetween(V(ST.sx1 - 0.45, ST.landY, ST.f1b.z), V(gx, girderBotY + 0.02, ST.f1b.z), 0.04, mats.dark, 'stairHanger'));
  stat.add(pipeBetween(V(ST.sx1, ST.f1a.y + 0.05, ST.f1a.z - 0.25), V(gx, girderBotY + 0.02, ST.f1a.z - 0.25), 0.04, mats.dark, 'stairHanger'));
  stat.add(boxBetween(V(-HX - 0.725 - 1.0, deckY - 0.08, stairTopZ), V(gx, deckY - 0.9, stairTopZ), 0.12, mats.dark, 'stairTopBracket'));
  stat.add(railing([V(ST.sx1 - 0.45, ST.landY, ST.f1b.z - 0.05), V(ST.sx1 - 0.45, ST.landY, ST.f1b.z + 1.05), V(ST.sx2 + 0.45, ST.landY, ST.f1b.z + 1.05)], mats.yellow, { name: 'landingRailing' }));
  stat.add(railing([V(-HX - 1.83, deckY, stairTopZ + 0.53), V(-HX - 1.83, deckY, stairTopZ - 0.53), V(-HX - 0.75, deckY, stairTopZ - 0.53)], mats.yellow, { name: 'landingRailing' }));

  // ---------- Detail: lampu sorot portal & rambu ----------
  for (const sx of [-1, 1]) {
    for (const z of railZ) {
      const lamp = new THREE.Group();
      lamp.name = 'floodLight';
      lamp.add(nm('floodLightBody', at(rbox(0.42, 0.3, 0.2, mats.dark, BEVEL_PRESET.plate), 0, 0, 0)));
      lamp.add(nm('floodLightLens', at(rbox(0.36, 0.24, 0.02, mats.lamp, BEVEL_PRESET.plate), 0, 0, 0.11 * (z > 0 ? 1 : -1))));
      lamp.position.set(sx * HX, girderBotY - 0.3, z + (z > 0 ? 0.75 : -0.75));
      stat.add(lamp);
    }
  }

  // ---------- Aliran biji turun dari chute (cargoFlow) ----------
  const pourH = S.chuteSkirtY - S.outY;
  const pour = cyl(0.32, 0.42, 1, mats.grain);
  pour.geometry.translate(0, -0.5, 0);
  pour.name = 'dischargePour';
  pour.position.set(0, S.chuteSkirtY - 0.35, turretZ);
  pour.userData.fullH = pourH - 0.35;
  root.add(pour);

  mergeStaticByMaterial(stat, 'gantryStatic', { recursive: true });

  return {
    root,
    update: { wheels, drum, pour },
  };
}
