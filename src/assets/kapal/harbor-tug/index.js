/* ============================================================================
 * KARTU ASET — Kapal Tunda Pelabuhan (ASD Harbor Tug)
 * ----------------------------------------------------------------------------
 * Kode QC   : HT
 * ID        : harborTug
 * Kategori  : kapal/harbor-tug
 * Sumber    : 📐 REF-037 — Damen ASD Tug 2411 (24,5 × 10,0 m, 50 t BP),
 *                Damen ASD Tug 2810 (28,6 × 10,4 m, 60 t BP, sarat 4,6 m),
 *                Damen ASD Tug 2813 (28,6 × 11,3 m, 80 t BP, sarat 5,2 m).
 *             📐 Ciri khas ASD vs towing tug A: lambung sangat lebar & haluan dorong
 *                tumpul + fender silinder raksasa Ø 0,85 m + 2 baris W-fender,
 *                winch tarik escort di dek haluan + towing staple, rumah tumblehome 10°,
 *                anjungan kaca 360° miring keluar 12°, 2 meriam air FiFi merah,
 *                cerobong kembar ramping, 2 azimuth thruster buritan berputar ±180°.
 * Orientasi : +X haluan dorong, -X buritan (azimuth stern), -Z port, +Z starboard, y = 0 MSL
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate, M } from '../../../core/materials.js';
import { shadowAll, mergeStaticByMaterial } from '../../../core/helpers.js';
import { addSea } from '../../../komponen/sea.js';
import { asdWaterCutout } from './hull-form.js';
import { buildHull } from './hull.js';
import { buildAzimuthThrusters } from './thrusters.js';
import { buildDeckGear } from './deck.js';
import { buildHouse } from './house.js';
import { buildAnchors } from './anchor.js';

const DEG = Math.PI / 180;

// Satu sumber kebenaran ukuran per kelas Damen ASD (📐 REF-037)
const CLASSES = {
  'ASD 2411 (50 t BP)': {
    loa: 24.5, beam: 10.0, depth: 4.2, draft: 4.2, hullDraft: 3.05,
    nozzleD: 2.2, bollardPull: 50, mastTopTarget: 12.2, regNo: '2411',
  },
  'ASD 2810 (60 t BP)': {
    loa: 28.6, beam: 10.4, depth: 4.6, draft: 4.6, hullDraft: 3.35,
    nozzleD: 2.4, bollardPull: 60, mastTopTarget: 13.5, regNo: '2810',
  },
  'ASD 2813 (80 t BP)': {
    loa: 28.6, beam: 11.3, depth: 4.8, draft: 5.2, hullDraft: 3.60,
    nozzleD: 2.6, bollardPull: 80, mastTopTarget: 14.2, regNo: '2813',
  },
};

function deriveSpec(base) {
  const s = { ...base };
  s.kScale = s.loa / 28.6;
  s.freeboard = s.depth - s.hullDraft;
  s.bowRise = 1.30; // 📐 sheer haluan dorong naik 1,3 m
  s.sternRise = 0.24; // ❓
  s.forefootY = 0.42 * s.hullDraft; // ❓
  s.bilgeC = 0.48 * s.hullDraft; // ❓
  s.thrusterWellY = s.hullDraft - s.draft + s.nozzleD + 0.36; // celah atas nozzle ke dasar lambung >= 0.36 m
  s.stemRake = Math.tan(11 * DEG); // haluan dorong ASD tegak agar W-fender rata menekan kapal
  s.transomRake = Math.tan(8 * DEG);
  s.sternCornerR = 1.25 * s.kScale;
  s.bowCornerR = 2.85 * s.kScale;
  s.bootH = 0.34;
  s.bulwarkH = 1.05; // 📐 konstanta spek
  s.bowFenderD = 0.85; // 📐 konstanta spek Ø 0,85 m
  return s;
}

const LIVERY = {
  'Merah Damen': { hull: '#b82924', house: '#eef0ee', funnel: '#1f2328', funnelTop: '#e8b423', boot: '#1d1f22' },
  'Biru Pelabuhan': { hull: '#1d3c63', house: '#eef0ee', funnel: '#e8b423', funnelTop: '#1d2228', boot: '#1d1f22' },
  'Hitam-Kuning': { hull: '#20242a', house: '#edeae0', funnel: '#e04826', funnelTop: '#e8b423', boot: '#17191c' },
};

export default {
  id: 'harborTug',
  code: 'HT',
  label: 'Kapal Tunda Pelabuhan (ASD Harbor Tug)',
  icon: 'ship',
  presets: {
    'ASD 2810 Pelabuhan (Merah)': { tugClass: 'ASD 2810 (60 t BP)', livery: 'Merah Damen', showSea: true },
    'ASD 2411 Kompak (Biru)': { tugClass: 'ASD 2411 (50 t BP)', livery: 'Biru Pelabuhan', showSea: true },
    'ASD 2813 Escort Berat (Hitam-Kuning)': { tugClass: 'ASD 2813 (80 t BP)', livery: 'Hitam-Kuning', showSea: true },
  },
  params: {
    tugClass: { label: 'Kelas ASD', value: 'ASD 2810 (60 t BP)', options: Object.keys(CLASSES) },
    livery: { label: 'Skema warna', value: 'Merah Damen', options: Object.keys(LIVERY) },
    showSea: { label: 'Tampilkan permukaan air', value: true },
  },
  labels: {
    harborTugBody: 'Badan kapal tunda ASD',
    hullAssembly: 'Lambung ASD lebar',
    hullBottom: 'Lambung bawah air (antifouling)',
    hullBootTop: 'Garis air (boot-top)',
    hullTopsides: 'Lambung atas',
    bowSkeg: 'Sirip skeg haluan',
    bowCylinderFender: 'Fender silinder haluan raksasa',
    bowWFender: 'W-fender dorong haluan',
    sideFender: 'Fender sisi & buritan',
    bulwark: 'Dinding pagar lambung (bulwark)',
    mainDeck: 'Dek utama',
    draftMark: 'Skala sarat & pelat nama',
    azimuthThrusterPort: 'Azimuth thruster kiri',
    azimuthThrusterStbd: 'Azimuth thruster kanan',
    kortNozzle: 'Kort nozzle azimuth thruster',
    propellerPort: 'Propeler ASD kiri',
    propellerStbd: 'Propeler ASD kanan',
    deckGear: 'Perlengkapan dek',
    bowTowWinch: 'Winch tarik haluan (escort)',
    bowWinchDrum: 'Drum winch haluan',
    towingStaple: 'Pengarah tali haluan (towing staple)',
    aftTowHook: 'Kait tunda & bollard buritan',
    bollardPair: 'Bollard ganda',
    superstructure: 'Bangunan atas',
    deckHouse: 'Rumah akomodasi (tumblehome)',
    bridgeDeck: 'Dek anjungan & pagar',
    mooringChock: 'Lubang tali tambat',
    anchor: 'Jangkar',
    anchorPocket: 'Ceruk jangkar',
    anchorChain: 'Rantai jangkar',
    anchorWindlass: 'Mesin jangkar (windlass)',
    bridgeStair: 'Tangga luar dek anjungan',
    roofLadder: 'Tangga atap anjungan',
    wheelhouse360: 'Anjungan kaca 360° panoramik',
    bridgeConsole: 'Konsol kemudi ASD interior',
    funnel: 'Cerobong kembar ramping',
    radarMast: 'Tiang radar A-frame',
    radarScanner: 'Antena radar',
    fifiMonitorPort: 'Meriam air FiFi kiri',
    fifiMonitorStbd: 'Meriam air FiFi kanan',
    liferaft: 'Rakit penyelamat',
    lifebuoy: 'Pelampung penyelamat',
    navLights: 'Lampu navigasi & tunda',
    seaWater: 'Permukaan air laut',
    seaBed: 'Dasar perairan',
  },

  create(p) {
    const a = new Asset('harborTug');
    const R = a.root;
    const spec = deriveSpec(CLASSES[p.tugClass] ?? CLASSES['ASD 2810 (60 t BP)']);
    const col = LIVERY[p.livery] ?? LIVERY['Merah Damen'];
    a.spec = spec;

    const mats = {
      hull: paintedPlate(col.hull, 0.48),
      boot: paintedPlate(col.boot, 0.56),
      antifouling: paintedPlate('#70201c', 0.65),
      deck: paintedPlate('#4e6154', 0.85),
      bulwarkIn: paint(col.house, 0.48),
      bulwarkCap: paint('#26292e', 0.5),
      house: paintedPlate(col.house, 0.42),
      houseTrim: paint(col.house, 0.40),
      funnel: paintedPlate(col.funnel, 0.44),
      funnelTop: paint(col.funnelTop, 0.46),
      mast: paint(col.house, 0.42),
      machinery: paint('#2d5678', 0.46),
      darkSteel: M.darkSteel,
      steel: M.steel,
      rubber: M.rubber,
      grating: M.grating,
      safetyYel: M.safetyYel,
      hawser: paint('#e6dcc3', 0.9),
      ropeAccent: paint('#d96b27', 0.86),
      bronze: new THREE.MeshStandardMaterial({ color: 0xb88f4c, roughness: 0.28, metalness: 0.90 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xd4aa42, roughness: 0.26, metalness: 0.88 }),
      zinc: paint('#adb2b6', 0.50),
      fire: paint('#d62828', 0.35),
      liferaft: paint('#f2f2ee', 0.48),
      lifebuoy: paint('#e8611f', 0.58),
      black: paint('#191b1e', 0.62),
      glass: new THREE.MeshStandardMaterial({
        color: 0x192836, roughness: 0.10, metalness: 0.35, transparent: true, opacity: 0.50,
      }),
      glassOpaque: new THREE.MeshStandardMaterial({ color: 0x192836, roughness: 0.10, metalness: 0.42 }),
      screenGlow: new THREE.MeshStandardMaterial({
        color: 0x264b68, emissive: 0x1d6c96, emissiveIntensity: 0.55, roughness: 0.25,
      }),
      lensRed: new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0xc62828, emissiveIntensity: 0.85, roughness: 0.2 }),
      lensGreen: new THREE.MeshStandardMaterial({ color: 0x2e7d32, emissive: 0x1b8f3a, emissiveIntensity: 0.85, roughness: 0.2 }),
      lensWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0.90, roughness: 0.2 }),
    };

    const body = new THREE.Group();
    body.name = 'harborTugBody';
    body.position.y = -spec.hullDraft; // garis air y = hullDraft berada tepat di MSL y = 0
    R.add(body);

    const hull = buildHull(spec, mats, { name: `TB. ASD ${spec.regNo}`, regPort: 'TANJUNG PRIOK' });
    const deck = buildDeckGear(spec, hull, mats);
    deck.group.add(buildAnchors(spec, hull.form, mats));
    const house = buildHouse(spec, hull, mats);
    const thrusters = buildAzimuthThrusters(spec, mats, hull.form);

    body.add(hull.group, deck.group, house.group);
    mergeStaticByMaterial(hull.group, 'hullAssembly', { recursive: true });
    mergeStaticByMaterial(deck.group, 'deckGear', { recursive: true });
    mergeStaticByMaterial(house.group, 'superstructure', { recursive: true });

    // Bagian bergerak ditambahkan setelah merge statis
    for (const pod of thrusters.pods) body.add(pod);
    body.add(deck.moving.winchDrum);
    body.add(house.moving.radar);
    for (const m of house.moving.fifiMonitors) body.add(m.root);

    if (p.showSea !== false) {
      addSea(a, { seabed: -12, radius: 320, waveSpeed: 0.9, waveAmp: 0.04, cutoutHole: asdWaterCutout(spec) });
    }
    a.hideGround = true;

    // --- 6 Joint Wajib (spek/harbor-tug.md §7) ---
    a.addJoint('azimuthAngle', {
      label: 'Arah azimuth thruster',
      type: 'fn',
      min: -180,
      max: 180,
      value: 0,
      unit: '°',
      apply: (v) => {
        for (const pod of thrusters.pods) pod.rotation.y = v * DEG;
      },
      pivots: thrusters.pods.map((obj) => ({ obj, axis: 'y', sign: 1 })),
    });

    a.addJoint('propSpin', {
      label: 'Putaran propeler ASD',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      apply: (v) => {
        for (const pr of thrusters.propellers) pr.obj.rotation.x = pr.dir * v * Math.PI * 2;
      },
      pivots: thrusters.propellers.map((pr) => ({ obj: pr.obj, axis: 'x', sign: pr.dir })),
    });

    a.addJoint('bowWinchDrum', {
      label: 'Putaran winch haluan',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      apply: (v) => {
        deck.moving.winchDrum.rotation.z = -v * Math.PI * 2;
      },
      pivots: [{ obj: deck.moving.winchDrum, axis: 'z', sign: -1 }],
    });

    a.addJoint('fifiPan', {
      label: 'Arah horizontal FiFi',
      type: 'fn',
      min: -110,
      max: 110,
      value: 0,
      unit: '°',
      apply: (v) => {
        for (const fm of house.moving.fifiMonitors) fm.panPivot.rotation.y = v * DEG;
      },
      pivots: house.moving.fifiMonitors.map((fm) => ({ obj: fm.panPivot, axis: 'y', sign: 1 })),
    });

    a.addJoint('fifiTilt', {
      label: 'Elevasi laras FiFi',
      type: 'fn',
      min: -10,
      max: 65,
      value: 15,
      unit: '°',
      apply: (v) => {
        for (const fm of house.moving.fifiMonitors) fm.tiltPivot.rotation.z = v * DEG;
      },
      pivots: house.moving.fifiMonitors.map((fm) => ({ obj: fm.tiltPivot, axis: 'z', sign: 1 })),
    });

    a.addJoint('radarSpin', {
      label: 'Putaran antena radar',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      apply: (v) => {
        house.moving.radar.rotation.y = v * Math.PI * 2;
      },
      pivots: [{ obj: house.moving.radar, axis: 'y', sign: 1 }],
    });

    // --- 4 Socket Wajib (spek/harbor-tug.md §8, di koordinat dunia melalui body) ---
    const yBowPush = spec.freeboard + spec.bowRise + 0.45;
    a.addSocket('bowPush', R, spec.loa / 2 + 0.45, yBowPush, 0, { type: 'push_contact' });
    a.addSocket('bowTowFairlead', body, deck.positions.leadX, deck.positions.leadY, 0, { type: 'tow_line' });
    const { windingR, bowClearance, bowRun, halfBeam } = deck.positions;
    Object.assign(a.sockets.bowTowFairlead.userData, { windingRadius: windingR, bowClearance, bowRun, halfBeam });
    a.addSocket('aftTowHook', body, deck.positions.xAftHook, deck.positions.yAftHook, 0, { type: 'tow_line' });
    a.addSocket('portHullContact', R, 0, spec.freeboard, -spec.beam / 2 - 0.18, { type: 'hull_fender' });

    // --- Demo looping mulus (t = 0..1, demo(0) === demo(1)) ---
    a.demoDuration = 12;
    a.demo = (t) => {
      const u = ((t % 1) + 1) % 1;
      a.set('azimuthAngle', 90 * Math.sin(2 * Math.PI * u));
      a.set('propSpin', (u * 4) % 1);
      a.set('radarSpin', (u * 2) % 1);
      a.set('bowWinchDrum', u);
      a.set('fifiPan', 65 * Math.sin(2 * Math.PI * u));
      a.set('fifiTilt', 22 + 20 * Math.sin(2 * Math.PI * u));
    };

    // --- Kamera, focus & info ---
    const yTopW = house.yTop - spec.hullDraft;
    a.focus = new THREE.Box3(
      new THREE.Vector3(-spec.loa / 2 - 0.5, -spec.draft, -spec.beam / 2 - 0.5),
      new THREE.Vector3(spec.loa / 2 + 0.8, yTopW, spec.beam / 2 + 0.5)
    );
    a.info = { length: +spec.loa.toFixed(2), width: +spec.beam.toFixed(2), height: +(yTopW + spec.draft).toFixed(2) };
    const L = spec.loa;
    a.views = {
      'Serong ¾ Haluan Dorong': { cam: [L * 0.82, spec.freeboard + 8.5, -L * 0.72], target: [L * 0.08, spec.freeboard + 2.5, 0] },
      'Sisi Kiri (Port)': { cam: [0, spec.freeboard + 3.8, -L * 1.18], target: [0, spec.freeboard + 2.6, 0] },
      'Kolong Buritan (Twin ASD)': { cam: [-L * 0.62, -2.6, spec.beam * 1.15], target: [-L * 0.34, -3.2, 0] },
      'Anjungan 360° & FiFi': { cam: [house.xWC + 8.5, yTopW - 1.5, -7.5], target: [house.xWC, house.yWhRoof - spec.hullDraft, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
