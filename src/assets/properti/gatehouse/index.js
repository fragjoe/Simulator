/* ============================================================================
 * KARTU ASET — Gerbang, Pos & Pagar Terminal (ISPS Security Gatehouse)
 * ----------------------------------------------------------------------------
 * Kode QC   : GH
 * Kategori  : properti/gatehouse
 * Sumber    : 📐 Standar gerbang truk pelabuhan ISPS Code (REF-029): 2 lajur
 *                truk @ 4,20 m, pulau tengah 9,0 × 2,6 × 0,18 m, kanopi portal
 *                baja 12,4 × 5,6 m tinggi bebas 5,20 m, 2 palang otomatis
 *                4,00 m + lampu lajur + terminal kartu 2,20 m, pagar perimeter
 *                modular 3,00 m tinggi 2,40 m + lengan Y kawat duri 2,90 m
 *             👤 Konvensi arah proyek (+X arah masuk gerbang, y = 0 permukaan
 *                jalan, origin di pusat pulau tengah)
 *             ❓ Kabin pos sekuriti 4,8 × 2,2 × 2,65 m, aksen biru maritim
 * Parameter : mode (gerbangLengkap / gerbangSaja / pagarModular),
 *             fenceSegments (0..6 per sisi; 1..8 pada pagarModular),
 *             accentColor (Biru Maritim / Abu Industri / Kuning)
 * Joint     : inBarrier (0..88°), outBarrier (0..88°), inLight (0..1),
 *             outLight (0..1), boothDoor (0..100°)
 * Socket    : laneIn (truck_lane), laneOut (truck_lane),
 *             fenceLeft (perimeter_link), fenceRight (perimeter_link)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { buildRoadAndIsland, buildSecurityBooth } from './booth.js';
import { buildCanopy } from './canopy.js';
import { buildBarriersAndControls } from './barrier.js';
import { buildPerimeterFence, FENCE_MODULE_LEN } from './fence.js';

const ACCENT_COLORS = {
  'Biru Maritim': '#1e4d7b', // ❓ default spek §5
  'Abu Industri': '#4b5563',
  'Kuning': '#d49e15',
};

const CANOPY_HALF_Z = 6.20; // 📐 setengah bentang kanopi 12,40 m

function buildMaterials(accentHex) {
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x9ec4d8,
    roughness: 0.10,
    metalness: 0.08,
    transmission: 0.0,
    transparent: true,
    opacity: 0.42,
  });
  glass.userData.noMerge = true;

  const ledWhite = new THREE.MeshStandardMaterial({
    color: 0xf7fbff,
    emissive: 0xfff4dd,
    emissiveIntensity: 2.2,
    roughness: 0.25,
    metalness: 0.05,
  });
  ledWhite.userData.noMerge = true;

  const galvSteel = new THREE.MeshStandardMaterial({
    color: 0x78828c,
    roughness: 0.48,
    metalness: 0.55,
  });

  return {
    asphalt: M.asphalt,
    concrete: M.concrete,
    darkSteel: M.darkSteel,
    steel: M.steel,
    rubber: M.rubber,
    wood: M.wood,
    safetyYel: M.safetyYel,
    boothWhite: paintedPlate('#e6e8eb', 0.52),
    frameDark: paint('#2f353b', 0.55),
    accent: paintedPlate(accentHex, 0.46),
    barrierOrange: paint('#d96b1c', 0.44),
    stripeRed: paint('#d62828', 0.45),
    markWhite: paint('#f2f4f7', 0.65),
    galvSteel,
    glass,
    ledWhite,
  };
}

export default {
  id: 'gatehouse',
  code: 'GH',
  icon: 'shield',
  label: 'Gerbang, Pos & Pagar Terminal',
  presets: {
    gerbangLengkap: { mode: 'gerbangLengkap', fenceSegments: 2, accentColor: 'Biru Maritim' },
    gerbangSaja: { mode: 'gerbangSaja', fenceSegments: 0, accentColor: 'Biru Maritim' },
    gerbang6Lajur: { mode: 'gerbang6Lajur', fenceSegments: 0, accentColor: 'Biru Maritim' },
    pagarModular: { mode: 'pagarModular', fenceSegments: 4, accentColor: 'Biru Maritim' },
  },
  params: {
    mode: { label: 'Mode gerbang', value: 'gerbangLengkap', options: ['gerbangLengkap', 'gerbangSaja', 'gerbang6Lajur', 'pagarModular'] },
    fenceSegments: { label: 'Segmen pagar (@ 3 m)', value: 2, min: 0, max: 6, step: 1 },
    accentColor: { label: 'Warna aksen fasia', value: 'Biru Maritim', options: Object.keys(ACCENT_COLORS) },
  },
  labels: {
    gatehouse: 'Gerbang, Pos & Pagar Terminal',
    roadAndIsland: 'Landasan Jalan & Pulau Tengah',
    roadPad: 'Landasan Aspal Jalan',
    centerIsland: 'Pulau Tengah Beton',
    islandBollard: 'Bollard Pelindung Pulau',
    securityBooth: 'Pos Sekuriti',
    boothWindow: 'Kaca Jendela Loket',
    boothDoor: 'Pintu Servis Pos',
    gateCanopy: 'Kanopi Portal Baja',
    canopyPillar: 'Tiang Baja Kanopi',
    canopyFascia: 'Atap Fasia Kanopi',
    canopySign: 'Papan Nama Terminal',
    clearanceSign: 'Rambu Tinggi Bebas 5,0 m',
    canopyLedLens: 'Lampu Plafon LED',
    cctvCamera: 'Kamera ANPR/CCTV',
    barriersAndControls: 'Palang Otomatis & Kendali',
    inBarrier: 'Palang Lajur Masuk',
    outBarrier: 'Palang Lajur Keluar',
    laneLightIn: 'Lampu Lajur Masuk',
    laneLightOut: 'Lampu Lajur Keluar',
    accessTerminal: 'Terminal Kartu Sopir',
    fencePlinth: 'Tanggul Beton Pagar',
    fencePost: 'Tiang Pagar Galvanis',
    fencePanel: 'Panel Kisi Pagar ISPS',
    barbWireY: 'Lengan Y Kawat Duri',
    barbWireStrand: 'Kawat Duri Perimeter',
  },

  create(p) {
    const a = new Asset('gatehouse');
    const R = a.root;

    const mode = p.mode ?? 'gerbangLengkap';
    const accentHex = ACCENT_COLORS[p.accentColor] ?? ACCENT_COLORS['Biru Maritim'];
    const mats = buildMaterials(accentHex);

    if (mode === 'pagarModular') {
      const segCount = Math.max(1, Math.min(8, Number(p.fenceSegments) || 4));
      const halfZ = (segCount * FENCE_MODULE_LEN) / 2;
      R.add(buildPerimeterFence(mats, { zMin: -halfZ, zMax: halfZ, name: 'modularFence' }));

      a.addSocket('fenceLeft', R, 0, 0, -halfZ, { type: 'perimeter_link' });
      a.addSocket('fenceRight', R, 0, 0, halfZ, { type: 'perimeter_link' });
      a.demoDuration = 8;
      a.demo = () => {};
    } else {
      // Mode gerbangLengkap, gerbangSaja, atau gerbang6Lajur (3 Masuk + 3 Keluar)
      const isSixLane = mode === 'gerbang6Lajur';
      const layout = isSixLane
        ? {
            lanesPerSide: 3,
            inSign: 1, // +Z lokal = kanan saat rotY = -90° di Dunia (3 Lajur Masuk)
            laneOffsets: [3.10, 7.40, 11.70],
            splitterZs: [-9.55, -5.25, 5.25, 9.55],
            roadSpanZ: 28.0,
            outerLineZ: 13.45,
            canopySpanZ: 29.0,
            outerPillarZ: 14.0,
          }
        : null;
      const canopyHalfZ = layout ? layout.canopySpanZ / 2 : CANOPY_HALF_Z;

      R.add(buildRoadAndIsland(mats, layout));

      const { boothGrp, doorPivot } = buildSecurityBooth(mats);
      R.add(boothGrp);

      R.add(buildCanopy(mats, accentHex, layout));

      const { grp: barrierGrp, inPivot, outPivot, inPivots, outPivots, setInLight, setOutLight } = buildBarriersAndControls(mats, layout);
      R.add(barrierGrp);

      const segPerSide = (mode === 'gerbangSaja' || isSixLane) ? 0 : Math.max(0, Math.min(6, Number(p.fenceSegments) ?? 2));
      const fenceLen = segPerSide * FENCE_MODULE_LEN;
      if (segPerSide > 0) {
        R.add(buildPerimeterFence(mats, {
          zMin: -(canopyHalfZ + fenceLen),
          zMax: -canopyHalfZ,
          name: 'fenceLeftWing',
        }));
        R.add(buildPerimeterFence(mats, {
          zMin: canopyHalfZ,
          zMax: canopyHalfZ + fenceLen,
          name: 'fenceRightWing',
        }));
      }

      const totalHalfZ = canopyHalfZ + fenceLen;

      // Sockets (📐 spek §8)
      const sockInZ = isSixLane ? 7.40 : -3.40;
      const sockOutZ = isSixLane ? -7.40 : 3.40;
      a.addSocket('laneIn', R, 0, 0, sockInZ, { type: 'truck_lane' });
      a.addSocket('laneOut', R, 0, 0, sockOutZ, { type: 'truck_lane' });
      a.addSocket('fenceLeft', R, 0, 0, -totalHalfZ, { type: 'perimeter_link' });
      a.addSocket('fenceRight', R, 0, 0, totalHalfZ, { type: 'perimeter_link' });

      // Joints (📐 spek §7)
      const DEG = Math.PI / 180;
      a.addJoint('inBarrier', {
        label: isSixLane ? '3 Palang lajur masuk' : 'Palang lajur masuk (-Z)',
        group: 'Palang & Lampu',
        obj: inPivot,
        type: isSixLane ? 'fn' : 'rot',
        axis: 'x',
        min: 0,
        max: 88,
        value: 0,
        unit: '°',
        pivots: inPivots.map((piv) => ({ obj: piv, axis: 'x', sign: 1 })),
        apply: isSixLane ? (deg) => { for (const piv of inPivots) piv.rotation.x = deg * DEG; } : undefined,
      });
      a.addJoint('outBarrier', {
        label: isSixLane ? '3 Palang lajur keluar' : 'Palang lajur keluar (+Z)',
        group: 'Palang & Lampu',
        obj: outPivot,
        type: isSixLane ? 'fn' : 'rot',
        axis: 'x',
        min: 0,
        max: 88,
        value: 0,
        unit: '°',
        pivots: outPivots.map((piv) => ({ obj: piv, axis: 'x', sign: 1 })),
        apply: isSixLane ? (deg) => { for (const piv of outPivots) piv.rotation.x = deg * DEG; } : undefined,
      });
      // Palang per lajur (R-PART-01): simulasi hanya membuka lajur yang sedang dilewati kendaraan (👤 §160)
      if (isSixLane) {
        for (const [side, list] of [['in', inPivots], ['out', outPivots]]) {
          list.forEach((piv, i) => a.addJoint(`${side}BarrierLane${i + 1}`, {
            label: `Palang ${side === 'in' ? 'masuk' : 'keluar'} lajur ${i + 1}`,
            group: 'Palang & Lampu',
            obj: piv,
            type: 'rot',
            axis: 'x',
            min: 0,
            max: 88,
            value: 0,
            unit: '°',
          }));
        }
      }
      a.addJoint('inLight', {
        label: 'Lampu lajur masuk (0 merah, 1 hijau)',
        group: 'Palang & Lampu',
        type: 'fn',
        min: 0,
        max: 1,
        value: 0,
        unit: '',
        apply: setInLight,
      });
      a.addJoint('outLight', {
        label: 'Lampu lajur keluar (0 merah, 1 hijau)',
        group: 'Palang & Lampu',
        type: 'fn',
        min: 0,
        max: 1,
        value: 0,
        unit: '',
        apply: setOutLight,
      });
      a.addJoint('boothDoor', {
        label: 'Pintu pos sekuriti',
        group: 'Pos Sekuriti',
        obj: doorPivot,
        type: 'rot',
        axis: 'y',
        min: 0,
        max: 100,
        value: 0,
      });

      // Siklus demo 8 detik (📐 spek §7)
      a.demoDuration = 8;
      a.demo = (t) => {
        const inOpen = hold(t, 0.05, 0.25, 0.42, 0.55);
        const outOpen = hold(t, 0.55, 0.75, 0.82, 0.96);
        const doorOpen = hold(t, 0.44, 0.50, 0.54, 0.60);
        a.set('inBarrier', inOpen * 88);
        a.set('inLight', t >= 0.04 && t <= 0.44 ? 1 : 0);
        a.set('outBarrier', outOpen * 88);
        a.set('outLight', t >= 0.54 && t <= 0.84 ? 1 : 0);
        a.set('boothDoor', doorOpen * 75);
      };
    }

    shadowAll(R);
    a.focus = R;
    return a;
  },
};
