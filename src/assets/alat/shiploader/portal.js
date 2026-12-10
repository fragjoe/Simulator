// Portal kaki empat + bogie roda rel + dek atas + tangga + rumah listrik + gulungan kabel + menara umpan.
// Koordinat lokal mesin: rel laut z = 0, rel darat z = -gauge, y = 0 kepala rel, X = arah jalan.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { cyl, lathe, facets, pipeBetween, gussetPlate, ibeam, nm, at, smoothCreased, BEVEL_PRESET } from '../../../core/helpers.js';
import { V3, box, railRun, stairX } from './kit.js';

// Bogie 2 roda rel ber-flens (📐 roda crane Ø630 mm umum; ❓ jumlah roda per kaki).
function buildBogie(S, mats, x, z, isSea) {
  const g = new THREE.Group();
  g.name = 'travelBogie';
  const r = S.wheelR;
  const wheelProfile = [
    [0.001, -0.07], [0.16, -0.07], [0.30, -0.07], [r, -0.05], [r, 0.04], // tapak
    [r + 0.016, 0.045], [r + 0.02, 0.06], [r + 0.012, 0.08], [0.16, 0.08], [0.001, 0.08], // flens sisi dalam
  ];
  const inward = z > -S.gauge / 2 ? -1 : 1; // flens menghadap ke dalam portal
  for (const dx of [-S.wheelSpacing / 2, S.wheelSpacing / 2]) {
    const w = lathe(wheelProfile, M.steel);
    const wg = smoothCreased(w.geometry);
    wg.userData.arc = { r: r + 0.02, seg: w.geometry.parameters.segments };
    w.geometry = wg;
    w.rotation.x = inward * Math.PI / 2;
    g.add(nm('travelWheel', at(w, x + dx, r, z)));
    // hub/poros
    const hub = cyl(0.11, 0.11, 0.62, M.darkSteel);
    hub.rotation.x = Math.PI / 2;
    g.add(nm('wheelAxle', at(hub, x + dx, r, z)));
  }
  // dua pelat sisi bogie + balok penyeimbang atas
  for (const sz of [-1, 1]) g.add(box('bogieSidePlate', S.wheelSpacing + 0.9, 0.62, 0.05, mats.accent, x, r + 0.12, z + sz * 0.26, 'plate'));
  g.add(box('bogieEqualizer', S.wheelSpacing + 0.5, 0.36, 0.62, mats.accent, x, r + 0.6, z, 'steel'));
  g.add(box('bogiePinBox', 0.8, 0.34, 0.7, mats.accent, x, 1.43, z, 'steel'));
  // motor + gearbox di sisi luar (📐 penggerak jalan per bogie)
  const out = z > -S.gauge / 2 ? 1 : -1;
  const motor = cyl(0.17, 0.17, 0.5, M.darkSteel);
  motor.rotation.x = Math.PI / 2;
  g.add(nm('travelMotor', at(motor, x + S.wheelSpacing / 2, r, z + out * 0.62)));
  g.add(box('travelGearbox', 0.42, 0.42, 0.24, M.darkSteel, x + S.wheelSpacing / 2, r, z + out * 0.38, 'castIron'));
  // bumper karet & penyapu rel di ujung luar
  const endX = x + Math.sign(x || 1) * (S.wheelSpacing / 2 + 0.55);
  g.add(box('bogieBumper', 0.3, 0.32, 0.36, M.rubber, endX + Math.sign(x || 1) * 0.12, r + 0.35, z, 'rubber'));
  g.add(box('railSweeper', 0.05, 0.22, 0.32, M.safetyYel, endX - Math.sign(x || 1) * 0.05, 0.13, z, 'plate'));
  if (isSea) {
    // penjepit rel badai (📐 rail clamp)
    g.add(box('railClamp', 0.7, 0.55, 0.5, M.darkSteel, x - Math.sign(x || 1) * 0.1, 1.05, z + out * 0.62, 'steel'));
    g.add(box('railClampJaw', 0.5, 0.65, 0.12, M.safetyYel, x - Math.sign(x || 1) * 0.1, 0.42, z + out * 0.32, 'plate'));
  }
  return g;
}

export function buildPortal(S, mats) {
  const g = new THREE.Group();
  g.name = 'portal';
  const xs = [-S.halfBase, S.halfBase];
  const zs = [0, -S.gauge];
  const legBot = 1.6;
  const legTop = S.girderBot;

  // 1. Bogie roda di 4 kaki
  for (const x of xs) for (const z of zs) g.add(buildBogie(S, mats, x, z, z === 0));

  // 2. Kaki portal kotak meruncing (frustum persegi, sengaja 4 sisi)
  for (const x of xs) for (const z of zs) {
    const h = legTop - legBot;
    const leg = cyl(0.66 * Math.SQRT2, 0.46 * Math.SQRT2, h, mats.body, facets(4));
    leg.rotation.y = Math.PI / 4;
    g.add(nm('portalLeg', at(leg, x, legBot + h / 2, z)));
    g.add(box('legFootPlate', 1.2, 0.08, 1.2, mats.body, x, legBot + 0.04, z, 'plate'));
    // lutut pengaku ke balok atas (sumbu X & Z)
    const inX = -Math.sign(x);
    const inZ = z === 0 ? -1 : 1;
    g.add(pipeBetween(V3(x + inX * 0.45, legTop - 1.8, z), V3(x + inX * 2.4, legTop - 0.02, z), 0.15, mats.body, 'portalKneeBrace'));
    g.add(pipeBetween(V3(x, legTop - 1.8, z + inZ * 0.45), V3(x, legTop - 0.02, z + inZ * 2.4), 0.15, mats.body, 'portalKneeBrace'));
  }
  // balok ambang bawah di tiap jalur rel (📐 sill beam)
  for (const z of zs) g.add(box('portalSillBeam', 2 * S.halfBase - 0.9, 0.72, 0.62, mats.body, 0, 1.96, z, 'structural'));

  // 3. Balok atas portal (box girder)
  const gh = S.girderTop - S.girderBot;
  const gy = (S.girderTop + S.girderBot) / 2;
  for (const z of zs) g.add(box('portalGirder', 2 * S.halfBase + 1.4, gh, 1.1, mats.body, 0, gy, z, 'structural'));
  for (const x of xs) g.add(box('portalGirder', 1.1, gh, S.gauge - 1.1, mats.body, x, gy, -S.gauge / 2, 'structural'));
  // balok lintang penopang cincin putar & rumah listrik
  for (const z of [S.slewZ, S.slewZ - 2.7, -S.gauge + 2.9]) {
    g.add(box('portalCrossGirder', 2 * S.halfBase - 1.1, gh - 0.2, 0.9, mats.body, 0, gy + 0.1, z, 'structural'));
  }
  // pelat las sambungan sudut atas (di muka dalam & luar balok sepanjang X)
  for (const x of xs) for (const z of zs) {
    for (const fz of [-0.57, 0.57]) {
      const gp = gussetPlate(1.3, 1.3, 0.04, mats.body);
      gp.scale.set(-Math.sign(x), -1, 1);
      g.add(nm('portalGusset', at(gp, x - Math.sign(x) * 0.5, S.girderBot, z + fz)));
    }
  }

  // 4. Dek jalan atas (grating) di 3 sisi + pagar (sisi laut dibiarkan bebas untuk ruang putar)
  const deckY = S.girderTop + 0.03;
  g.add(box('portalWalkway', 2 * S.halfBase + 2.2, 0.05, 1.1, M.grating, 0, deckY, -S.gauge - 1.05, 'plate'));
  for (const x of xs) g.add(box('portalWalkway', 1.1, 0.05, S.gauge + 1.1, M.grating, x + Math.sign(x) * 1.05, deckY, -S.gauge / 2 - 0.55, 'plate'));
  const rz = -S.gauge - 1.55;
  const rxE = S.halfBase + 1.55;
  railRun(g, V3(-rxE, deckY, rz), V3(rxE - 2.2, deckY, rz), M.safetyYel, { name: 'portalHandrail', toe: M.safetyYel });
  for (const sx of [-1, 1]) railRun(g, V3(sx * rxE, deckY, rz), V3(sx * rxE, deckY, 0.4), M.safetyYel, { name: 'portalHandrail', toe: M.safetyYel });
  // konsol penopang dek
  for (let i = -3; i <= 3; i++) {
    g.add(box('walkwayBracket', 0.08, 0.3, 1.0, M.darkSteel, i * 2.2, S.girderTop - 0.18, -S.gauge - 1.05, 'plate'));
  }

  // 5. Tangga miring dari lantai dermaga ke dek portal, sisi darat (📐 akses operator)
  const sz = -S.gauge - 1.55;
  const sb = V3(-S.halfBase + 1.6, 0.06, sz);
  const st = V3(S.halfBase - 1.0, deckY, sz);
  stairX(g, sb, st, 0.9, { stringer: M.darkSteel, tread: M.grating, rail: M.safetyYel, name: 'accessStairs' });
  // penggantung tangga ke balok ambang darat
  for (const f of [0.35, 0.65]) {
    const p = sb.clone().lerp(st, f);
    g.add(pipeBetween(V3(p.x, p.y - 0.15, sz + 0.45), V3(p.x, 1.96, -S.gauge - 0.3), 0.06, M.darkSteel, 'stairBracket'));
  }

  // 6. Rumah listrik di atas portal sisi darat (❓ ukuran)
  const eh = { x: 0, z: -S.gauge + 2.9 - 1.2, w: 6.2, d: 2.8, h: 2.7 };
  const ehY = S.girderTop + eh.h / 2;
  g.add(box('electricHouse', eh.w, eh.h, eh.d, mats.accent, eh.x, ehY, eh.z, 'steel'));
  g.add(box('electricHouseRoof', eh.w + 0.3, 0.12, eh.d + 0.3, mats.body, eh.x, S.girderTop + eh.h + 0.06, eh.z, 'plate'));
  g.add(box('electricHouseDoor', 0.95, 2.05, 0.06, M.darkSteel, 1.6, S.girderTop + 1.06, eh.z + eh.d / 2 + 0.01, 'plate'));
  for (let i = 0; i < 4; i++) {
    g.add(box('electricHouseLouver', 0.8, 0.05, 0.05, M.darkSteel, -2.0, S.girderTop + 1.4 + i * 0.16, eh.z + eh.d / 2 + 0.02, 'plate'));
    g.add(box('electricHouseLouver', 0.8, 0.05, 0.05, M.darkSteel, -0.6, S.girderTop + 1.4 + i * 0.16, eh.z + eh.d / 2 + 0.02, 'plate'));
  }
  g.add(box('acUnit', 0.9, 0.6, 0.5, M.uhmw, -eh.w / 2 - 0.25, S.girderTop + 1.6, eh.z, 'plate'));

  // 7. Gulungan kabel listrik bermotor di kaki darat sisi -X (📐 umum alat rel)
  const reelX = -S.halfBase - 1.75;
  const reelZ = -S.gauge - 0.9;
  const reelY = 2.6;
  const drum = lathe([[0.001, -0.42], [1.35, -0.42], [1.35, -0.36], [0.8, -0.34], [0.8, 0.34], [1.35, 0.36], [1.35, 0.42], [0.001, 0.42]], M.darkSteel);
  drum.rotation.x = Math.PI / 2;
  g.add(nm('cableReel', at(drum, reelX, reelY, reelZ)));
  const coil = cyl(0.98, 0.98, 0.62, M.rubber);
  coil.rotation.x = Math.PI / 2;
  g.add(nm('cableReelCoil', at(coil, reelX, reelY, reelZ)));
  g.add(box('cableReelMotor', 0.5, 0.5, 0.6, M.darkSteel, reelX, reelY, reelZ + 0.75, 'castIron'));
  g.add(pipeBetween(V3(reelX + 0.4, reelY, reelZ - 0.1), V3(-S.halfBase - 0.3, reelY, -S.gauge), 0.12, mats.accent, 'cableReelBracket'));
  g.add(pipeBetween(V3(reelX + 0.4, reelY - 1.0, reelZ - 0.1), V3(-S.halfBase - 0.3, 2.0, -S.gauge), 0.09, mats.accent, 'cableReelBracket'));
  // kabel turun ke parit kabel lantai
  g.add(pipeBetween(V3(reelX, reelY - 0.98, reelZ), V3(reelX - 0.2, 0.08, reelZ), 0.045, M.rubber, 'powerCable'));

  // 8. Menara umpan (penopang kepala conveyor penghubung) di atas balok portal -X
  const ft = S.feedTower;
  for (const dz of [-ft.halfZ, ft.halfZ]) {
    const h = ft.topY - S.girderTop;
    g.add(nm('feedTowerColumn', at(ibeam(0.42, 0.42, h, mats.body, { axis: 'y' }), ft.x, S.girderTop + h / 2, S.slewZ + dz)));
  }
  g.add(nm('feedTowerHead', at(ibeam(0.45, 0.5, 2 * ft.halfZ + 0.5, mats.body, { axis: 'z' }), ft.x, ft.topY - 0.25, S.slewZ)));
  g.add(pipeBetween(V3(ft.x, S.girderTop + 0.3, S.slewZ - ft.halfZ), V3(ft.x, ft.topY - 0.5, S.slewZ + ft.halfZ), 0.08, mats.body, 'feedTowerBrace'));
  g.add(pipeBetween(V3(ft.x, S.girderTop + 0.3, S.slewZ + ft.halfZ), V3(ft.x, ft.topY - 0.5, S.slewZ - ft.halfZ), 0.08, mats.body, 'feedTowerBrace'));
  // tangga vertikal kecil ke kepala menara umpan dihilangkan: akses lewat jalan servis conveyor

  // 9. Lampu peringatan jalan (oranye) di 2 kaki laut & lampu sorot portal
  for (const x of xs) {
    g.add(nm('travelWarningLamp', at(cyl(0.11, 0.11, 0.22, mats.beacon), x + Math.sign(x) * 0.72, 3.0, 0.0)));
    g.add(box('travelWarningLampBase', 0.3, 0.06, 0.3, M.darkSteel, x + Math.sign(x) * 0.72, 2.86, 0, 'plate'));
  }
  return g;
}
