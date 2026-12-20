/* ============================================================================
 * KARTU ASET — Pos Jaga & Pemeriksaan Pelabuhan (5 Variasi Pos Kecil)
 * ----------------------------------------------------------------------------
 * Kode QC   : SP
 * Kategori  : properti/guard-post
 * Sumber    : 📐 Standar pos jaga & pemeriksaan pelabuhan ISPS Code (REF-047):
 *                5 tipologi pos kompak berongga nyata berinterior (meja, kursi,
 *                monitor, lampu plafon):
 *                1. checkpointBooth — Pos Pemeriksaan & Palang 1 Lajur (3,40 m)
 *                2. trafficPost     — Pos Lalu Lintas 360° (oktagonal miring 4°)
 *                3. dockGuardPost   — Pos Jaga Dermaga ISPS (skid baja, AC, APAR, pelampung)
 *                4. tallyBooth      — Pos Loket Muatan / Timbang (kanopi lebar, loket luar)
 *                5. pedestrianPost  — Pos Pejalan Kaki & Parkir (+ tripod turnstile)
 *             👤 Konvensi arah proyek (+Z arah depan/loket, +Y atas, y = 0 alas)
 *             ❓ Warna aksen (Biru Maritim / Abu Industri / Kuning K3), Nomor pos 01..09
 * Parameter : variant, accentColor, postNumber
 * Joint     : doorAngle (0..95°), windowSlide (0..max m),
 *             barrierAngle (V1: 0..86° / V5: 0..120°), signalState (0..1)
 * Socket    : groundOrigin (ground_anchor), serviceFront (access_front)
 * ============================================================================ */
import { Asset } from '../../../core/asset.js';
import { shadowAll } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { ACCENT_COLORS, buildMaterials } from './shared.js';
import { buildCheckpointBooth, buildTallyBooth } from './booth-checkpoint.js';
import { buildTrafficPost } from './booth-traffic.js';
import { buildDockGuardPost, buildPedestrianPost } from './booth-dock.js';

const DEG = Math.PI / 180;

export default {
  id: 'guardPost',
  code: 'SP',
  icon: 'shield',
  label: 'Pos Jaga & Pemeriksaan',
  presets: {
    checkpointBooth: { variant: 'checkpointBooth', accentColor: 'Biru Maritim', postNumber: 1 },
    trafficPost:     { variant: 'trafficPost',     accentColor: 'Kuning K3',    postNumber: 2 },
    dockGuardPost:   { variant: 'dockGuardPost',   accentColor: 'Biru Maritim', postNumber: 3 },
    tallyBooth:      { variant: 'tallyBooth',      accentColor: 'Abu Industri', postNumber: 4 },
    pedestrianPost:  { variant: 'pedestrianPost',  accentColor: 'Biru Maritim', postNumber: 5 },
  },
  params: {
    variant: {
      label: 'Tipe pos',
      value: 'checkpointBooth',
      options: ['checkpointBooth', 'trafficPost', 'dockGuardPost', 'tallyBooth', 'pedestrianPost'],
    },
    accentColor: {
      label: 'Warna aksen',
      value: 'Biru Maritim',
      options: Object.keys(ACCENT_COLORS),
    },
    postNumber: {
      label: 'Nomor pos (POS 01..09)',
      value: 1,
      min: 1,
      max: 9,
      step: 1,
    },
  },
  labels: {
    guardPost: 'Pos Jaga & Pemeriksaan',
    checkpointBooth: 'Pos Pemeriksaan & Palang 1 Lajur',
    trafficPost: 'Pos Lalu Lintas 360°',
    dockGuardPost: 'Pos Jaga Dermaga (ISPS)',
    tallyBooth: 'Pos Loket Muatan / Timbang',
    pedestrianPost: 'Pos Pejalan Kaki & Parkir',
    basePlatform: 'Alas / Pulau / Podium Beton',
    skidFrame: 'Rangka Skid Baja Dermaga',
    cabinShell: 'Badan Kabin Berongga',
    cabinStatic: 'Dinding, Pilar & Kusen Kabin',
    boothInterior: 'Interior Pos (Meja, Kursi, Monitor)',
    boothDoor: 'Pintu Ayun Pos',
    slidingWindow: 'Jendela Loket Geser',
    windowGlass: 'Kaca Jendela Tetap',
    fixedFrontGlass: 'Kaca Depan Tetap',
    roofCanopy: 'Atap & Kanopi Fasia',
    postSign: 'Papan Nomor Pos',
    safetyBollard: 'Bollard Pelindung',
    barrierGate: 'Palang Otomatis 1 Lajur',
    barrierArm: 'Lengan Palang Merah-Putih',
    statusLight: 'Lampu Status Merah-Hijau',
    roofBeacon: 'Lampu Rotator Atap',
    beaconReflector: 'Reflektor Rotator',
    hornSpeaker: 'Pengeras Suara Corong',
    dockEquipment: 'Perlengkapan ISPS (AC, APAR, Pelampung)',
    outerCounter: 'Meja Loket Luar Stainless',
    turnstileStatic: 'Bodi Turnstile & Pagar Pengarah',
    turnstileUnit: 'Rotor Pintu Putar Tripod',
    turnstileLed: 'Lampu LED Akses Turnstile',
  },

  create(p) {
    const a = new Asset('guardPost');
    const R = a.root;

    const variant = p.variant ?? 'checkpointBooth';
    const accentHex = ACCENT_COLORS[p.accentColor] ?? ACCENT_COLORS['Biru Maritim'];
    const postNumber = Math.max(1, Math.min(9, Math.round(Number(p.postNumber) || 1)));
    const mats = buildMaterials(accentHex);

    let built;
    if (variant === 'trafficPost') {
      built = buildTrafficPost(mats, accentHex, postNumber);
    } else if (variant === 'dockGuardPost') {
      built = buildDockGuardPost(mats, accentHex, postNumber);
    } else if (variant === 'tallyBooth') {
      built = buildTallyBooth(mats, accentHex, postNumber);
    } else if (variant === 'pedestrianPost') {
      built = buildPedestrianPost(mats, accentHex, postNumber);
    } else {
      built = buildCheckpointBooth(mats, accentHex, postNumber);
    }

    R.add(built.root);

    // Sockets (📐 spek §8)
    a.addSocket('groundOrigin', R, 0, 0, 0, { type: 'ground_anchor' });
    a.addSocket('serviceFront', R, 0, 0, built.serviceFrontZ, { type: 'access_front' });

    // Joints (📐 spek §7)
    a.addJoint('doorAngle', {
      label: 'Bukaan pintu pos',
      group: 'Kabin & Loket',
      obj: built.doorPivot,
      type: 'fn',
      min: 0,
      max: 95,
      value: 0,
      unit: '°',
      pivots: [{ obj: built.doorPivot, axis: 'y', sign: -1 }],
      apply: (deg) => { built.doorPivot.rotation.y = -deg * DEG; },
    });

    a.addJoint('windowSlide', {
      label: 'Bukaan jendela loket',
      group: 'Kabin & Loket',
      obj: built.slidingGroup,
      type: 'fn',
      min: 0,
      max: Number(built.slideMax.toFixed(2)),
      value: 0,
      unit: 'm',
      apply: (dist) => { built.slidingGroup.position.x = built.slideBaseX - dist; },
    });

    if (built.barrierMode === 'arm' && built.barrierPivot) {
      a.addJoint('barrierAngle', {
        label: 'Palang otomatis 1 lajur',
        group: 'Akses & Lampu',
        obj: built.barrierPivot,
        type: 'fn',
        min: 0,
        max: 86,
        value: 0,
        unit: '°',
        pivots: [{ obj: built.barrierPivot, axis: 'x', sign: -1 }],
        apply: (deg) => { built.barrierPivot.rotation.x = -deg * DEG; },
      });
    } else if (built.barrierMode === 'turnstile' && built.barrierPivot) {
      a.addJoint('barrierAngle', {
        label: 'Putaran pintu tripod',
        group: 'Akses & Lampu',
        obj: built.barrierPivot,
        type: 'fn',
        min: 0,
        max: 120,
        value: 0,
        unit: '°',
        pivots: [{ obj: built.barrierPivot, axis: 'x', sign: 1 }],
        apply: (deg) => { built.barrierPivot.rotation.x = deg * DEG; },
      });
    }

    a.addJoint('signalState', {
      label: variant === 'trafficPost' ? 'Putaran rotator atap' : 'Lampu status (0 merah, 1 hijau)',
      group: 'Akses & Lampu',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: built.setSignal,
    });

    // Siklus demo deterministik 8 detik (📐 spek §7)
    a.demoDuration = 8;
    a.demo = (t) => {
      if (variant === 'checkpointBooth') {
        const win = hold(t, 0.04, 0.16, 0.72, 0.86);
        const bar = hold(t, 0.18, 0.36, 0.56, 0.72);
        const door = hold(t, 0.84, 0.90, 0.93, 0.98);
        a.set('windowSlide', win * built.slideMax);
        a.set('signalState', t >= 0.16 && t <= 0.60 ? 1 : 0);
        a.set('barrierAngle', bar * 86);
        a.set('doorAngle', door * 65);
      } else if (variant === 'trafficPost') {
        const win = hold(t, 0.10, 0.25, 0.60, 0.75);
        const door = hold(t, 0.65, 0.74, 0.82, 0.92);
        a.set('signalState', (t * 2) % 1);
        a.set('windowSlide', win * built.slideMax);
        a.set('doorAngle', door * 70);
      } else if (variant === 'dockGuardPost') {
        const win = hold(t, 0.08, 0.22, 0.54, 0.68);
        const door = hold(t, 0.62, 0.72, 0.82, 0.94);
        a.set('windowSlide', win * built.slideMax);
        a.set('signalState', t >= 0.14 && t <= 0.58 ? 1 : 0);
        a.set('doorAngle', door * 75);
      } else if (variant === 'tallyBooth') {
        const win = hold(t, 0.06, 0.20, 0.72, 0.86);
        const door = hold(t, 0.84, 0.90, 0.93, 0.98);
        a.set('windowSlide', win * built.slideMax);
        a.set('signalState', t >= 0.22 && t <= 0.68 ? 1 : 0);
        a.set('doorAngle', door * 65);
      } else {
        // pedestrianPost
        const win = hold(t, 0.06, 0.18, 0.72, 0.84);
        const turn = hold(t, 0.22, 0.48, 0.56, 0.64);
        const door = hold(t, 0.80, 0.88, 0.92, 0.98);
        a.set('windowSlide', win * built.slideMax);
        a.set('signalState', t >= 0.18 && t <= 0.64 ? 1 : 0);
        a.set('barrierAngle', turn * 120);
        a.set('doorAngle', door * 70);
      }
    };

    shadowAll(R);
    a.focus = R;
    return a;
  },
};
