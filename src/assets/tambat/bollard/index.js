/* ============================================================================
 * KARTU ASET — Bollard (Tiang Tambat) + Tali
 * ----------------------------------------------------------------------------
 * Kode QC   : B
 * Kategori  : tambat/bollard
 * Sumber    : ❓ ukuran tinggi ~0,75 m (skala 100 t) & profil tee/jamur masih
 *             perkiraan umum sebelum kartu REF masuk
 * Orientasi : alas di y = 0, tali mengarah ke +Z (sisi laut)
 * Parameter : type (Tee / Jamur), capacity (30..150 t), color, showRope
 * Joint     : tension (0 = kendur, 1 = tegang)
 * Socket    : neck (titik ikat tali tambat)
 * Pakai ulang: ekspor buildBollard() untuk dermaga (D)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, M } from '../../../core/materials.js';
import { rbox, cyl, lathe, at, nm, shadowAll } from '../../../core/helpers.js';
import { spring, seg } from '../../../core/anim.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';
import { solveCatenary, CatenaryCurve } from '../../../komponen/catenary.js';

const SWL = { '30 t': 0.75, '50 t': 0.85, '100 t': 1.0, '150 t': 1.15 }; // ❓ asumsi skala kapasitas
const COLORS = {
  'Kuning': [paint('#f2b705', 0.5), paint('#f2b705', 0.5)],
  'Hitam + kepala kuning': [M.castIron, paint('#f2b705', 0.5)],
  'Hitam': [M.castIron, M.castIron],
};

// Bollard dengan tinggi ~0.75 m pada skala 1. Kembalikan { group, neckY, neckR, scale }.
export function buildBollard({ type = 'Tee', capacity = '100 t', color = 'Hitam + kepala kuning' } = {}) {
  const s = SWL[capacity] ?? 1;
  const [bodyMat, headMat] = COLORS[color] ?? COLORS['Hitam + kepala kuning'];
  const g = new THREE.Group();
  g.name = 'bollard';

  // Pelat dasar + 4 baut angkur pakai komponen bersama
  g.add(nm('basePlate', at(rbox(0.8 * s, 0.06, 0.8 * s, M.darkSteel, { bevel: 0.012 }), 0, 0.03, 0)));
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      g.add(at(createAnchorBolt(0.035 * s, 0.05, M.steel), x * 0.31 * s, 0.06, z * 0.31 * s));
    }
  }

  // Badan: profil diputar (lathe)
  const body = lathe(
    [
      [0, 0.06], [0.3 * s, 0.06], [0.31 * s, 0.07], [0.3 * s, 0.09],
      [0.22 * s, 0.14], [0.19 * s, 0.24], [0.18 * s, 0.4], [0.19 * s, 0.5],
      [0.2 * s, 0.56],
    ].map(([r, y]) => [r, y * s]),
    bodyMat,
    40
  );
  body.name = 'body';
  g.add(body);

  const neckY = 0.32 * s;
  const neckR = 0.185 * s;

  if (type === 'Tee') {
    const head = new THREE.Group();
    head.position.y = 0.6 * s;
    head.name = 'teeHead';
    head.add(nm('headCap', lathe([[0, 0], [0.22 * s, 0], [0.24 * s, 0.03 * s], [0.23 * s, 0.09 * s], [0.18 * s, 0.12 * s], [0, 0.13 * s]], headMat, 40)));
    for (const sx of [-1, 1]) {
      const horn = new THREE.Group();
      horn.rotation.z = sx * -0.18;
      const arm = cyl(0.085 * s, 0.1 * s, 0.32 * s, headMat, 24);
      arm.rotation.z = (sx * Math.PI) / 2;
      arm.position.x = sx * 0.2 * s;
      arm.name = 'horn';
      horn.add(arm);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s, 24, 16), headMat);
      tip.scale.set(0.7, 1, 1);
      tip.position.x = sx * 0.36 * s;
      tip.name = 'hornTip';
      horn.add(tip);
      horn.position.y = 0.05 * s;
      head.add(horn);
    }
    g.add(head);
  } else {
    g.add(nm('mushroomHead', lathe(
      [[0.2, 0.56], [0.3, 0.6], [0.33, 0.64], [0.32, 0.68], [0.24, 0.72], [0.1, 0.74], [0, 0.745]].map(([r, y]) => [r * s, y * s]),
      headMat,
      40
    )));
  }

  return { group: shadowAll(g), neckY, neckR, scale: s };
}

export default {
  id: 'bollard',
  code: 'B',
  icon: 'anchor',
  label: 'Bollard + tali',
  presets: {
    'Tee 100t Pelabuhan': { type: 'Tee', capacity: '100 t', color: 'Hitam + kepala kuning', showRope: true },
    'Tee 50t Dermaga Kecil': { type: 'Tee', capacity: '50 t', color: 'Kuning', showRope: true },
    'Jamur 50t Tanpa Tali': { type: 'Jamur', capacity: '50 t', color: 'Hitam', showRope: false },
  },
  params: {
    type: { label: 'Tipe kepala', value: 'Tee', options: ['Tee', 'Jamur'] },
    capacity: { label: 'Kapasitas', value: '100 t', options: Object.keys(SWL) },
    color: { label: 'Warna', value: 'Hitam + kepala kuning', options: Object.keys(COLORS) },
    showRope: { label: 'Tampilkan tali', value: true },
  },
  labels: {
    bollard: 'Bollard',
    basePlate: 'Pelat dasar',
    anchorBolt: 'Baut angkur',
    boltWasher: 'Ring baut',
    boltHead: 'Kepala baut',
    body: 'Badan',
    teeHead: 'Kepala T',
    headCap: 'Tutup kepala',
    horn: 'Tanduk',
    hornTip: 'Ujung tanduk',
    mushroomHead: 'Kepala jamur',
    concretePad: 'Pijakan beton',
    quayEdgeContext: 'Bibir dermaga (konteks)',
    safetyStripeContext: 'Pita kuning (konteks)',
    waterContext: 'Air (konteks)',
    shipContext: 'Kapal (konteks)',
    upperHullContext: 'Lambung atas (konteks)',
    lowerHullContext: 'Lambung bawah (konteks)',
    deckContext: 'Geladak (konteks)',
    chock: 'Chock kapal',
    ropeEye: 'Mata tali',
    eyeSplice: 'Anyaman mata tali (eye splice)',
    mooringRope: 'Tali tambat',
  },

  create(p) {
    const a = new Asset('bollard');
    const R = a.root;

    const { group, neckY, neckR } = buildBollard(p);
    R.add(group);
    a.addSocket('neck', R, 0, neckY, 0, { type: 'mooring_line' });
    a.focus = group;

    if (!p.showRope) {
      R.add(nm('concretePad', at(rbox(2.4, 0.2, 2.4, M.concrete, { bevel: 0.03 }), 0, -0.1, 0)));
      a.demo = null;
      return a;
    }

    // Konteks: potongan bibir dermaga, air, dan lambung kapal
    R.add(nm('quayEdgeContext', at(rbox(4, 3.5, 3, M.concrete, { bevel: 0.03 }), 0, -1.75, -0.3)));
    R.add(nm('safetyStripeContext', at(rbox(4, 0.04, 0.3, M.safetyYel, { bevel: 0.01 }), 0, 0.02, 1.05)));
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4, 7), M.water);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -2, 4.7);
    water.name = 'waterContext';
    R.add(water);

    const hull = new THREE.Group();
    hull.name = 'shipContext';
    hull.position.set(0, -3.5, 8);
    hull.add(nm('upperHullContext', at(rbox(4, 4.4, 0.25, paint('#2b3f63'), { bevel: 0.03 }), 0, 4.9, 0)));
    hull.add(nm('lowerHullContext', at(rbox(4, 2.7, 0.26, paint('#9b2c2c'), { bevel: 0.03 }), 0, 1.35, 0)));
    hull.add(nm('deckContext', at(rbox(4, 0.12, 0.6, paint('#2b3f63'), { bevel: 0.02 }), 0, 7.16, 0.18)));
    const chock = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 12, 28), M.castIron);
    chock.position.set(0, 6.5, -0.14);
    chock.name = 'chock';
    hull.add(chock);
    R.add(hull);

    // Mata tali + soft eye splice (📐 terminasi tali §28) melingkari leher bollard.
    // Grup diputar mengikuti arah awal kurva catenary agar tali tersambung mulus tanpa celah.
    const ropeR = 0.04;
    const eyeR = neckR + ropeR + 0.004;
    const spliceLen = 0.34;
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0, neckY, 0);

    const eye = new THREE.Mesh(new THREE.TorusGeometry(eyeR, ropeR, 12, 40), M.rope);
    eye.rotation.x = Math.PI / 2;
    eye.castShadow = true;
    eye.name = 'ropeEye';
    eyeGroup.add(eye);

    // Bagian peralihan eye splice: menebal di pertemuan dua untai lalu meruncing ke radius tali
    const splice = lathe([
      [0.01, 0],
      [ropeR * 1.55, 0.02],
      [ropeR * 1.62, 0.06],
      [ropeR * 1.45, 0.14],
      [ropeR * 1.22, 0.23],
      [ropeR * 1.04, 0.30],
      [ropeR, spliceLen],
    ], M.rope, 20);
    splice.rotation.x = Math.PI / 2;
    splice.position.set(0, 0, eyeR - 0.015);
    splice.name = 'eyeSplice';
    eyeGroup.add(splice);
    R.add(eyeGroup);

    const rope = new THREE.Mesh(new THREE.BufferGeometry(), M.rope);
    rope.castShadow = true;
    rope.name = 'mooringRope';
    R.add(rope);

    // Titik keluar tali di ujung eyeSplice dalam koordinat lokal eyeGroup (masuk 1 cm agar 0 celah)
    const tipLocalZ = eyeR + spliceLen - 0.025;
    const hullZMin = 7.7; // ❓ asumsi jarak kapal saat tali kendur (tidak menyentuh bibir dermaga)
    const hullZMax = 8.6; // ❓ asumsi jarak kapal saat tali tegang penuh
    const chockY = 3.0;   // hull.y (-3.5) + chock.y (6.5)

    // Hitung panjang tali tetap dari kondisi tegang penuh (v = 1) + kelonggaran kecil 1,5 cm
    const roughEndMax = new THREE.Vector3(0, chockY, hullZMax - 0.14);
    const roughDirMax = roughEndMax.clone().sub(new THREE.Vector3(0, neckY, 0)).normalize();
    const roughStartMax = new THREE.Vector3(0, neckY, 0).addScaledVector(roughDirMax, tipLocalZ);
    const ropeLength = roughStartMax.distanceTo(roughEndMax) + 0.015; // ❓ panjang tali tetap (catenary §21)
    a.info = { ropeLength };

    const tipWorld = new THREE.Vector3();
    const endWorld = new THREE.Vector3();
    const tan0 = new THREE.Vector3();

    function eyeTipWorld(rx, target) {
      // Di Three.js, rotasi X sebesar rx memetakan (0, 0, tipLocalZ) → (0, -sin(rx)*tipLocalZ, cos(rx)*tipLocalZ)
      return target.set(0, neckY - Math.sin(rx) * tipLocalZ, Math.cos(rx) * tipLocalZ);
    }

    // Evaluasi apakah kurva catenary bebas turun melewati bibir beton dermaga (z <= 1.22, y <= 0.04 + ropeR).
    // Jika menyentuh bibir dermaga, tali bersandar di tepi bibir lalu menggantung bebas dengan total panjang tetap (§21).
    const edgeZ = 1.20;
    const edgeY = 0.045 + ropeR;
    const edgePt = new THREE.Vector3(0, edgeY, edgeZ);
    const sampleTmp = new THREE.Vector3();

    function buildRopeCurve(start, end, totalLen) {
      const free = solveCatenary(start, end, totalLen);
      let touchesEdge = false;
      for (let i = 1; i <= 16; i++) {
        free.pointAt(i / 64, sampleTmp);
        if (sampleTmp.z <= edgeZ + 0.03 && sampleTmp.y < edgeY) {
          touchesEdge = true;
          break;
        }
      }
      if (!touchesEdge) return new CatenaryCurve(start, end, totalLen);

      const d1 = start.distanceTo(edgePt);
      const L1 = Math.max(d1 * 1.0002, d1);
      const L2 = Math.max(edgePt.distanceTo(end), totalLen - L1);
      const path = new THREE.CurvePath();
      path.add(new CatenaryCurve(start, edgePt, L1));
      path.add(new CatenaryCurve(edgePt, end, L2));
      return path;
    }

    a.addJoint('tension', {
      label: 'Tegangan tali',
      type: 'fn', min: 0, max: 1, value: 0.3, unit: '',
      apply: (v) => {
        hull.position.z = THREE.MathUtils.lerp(hullZMin, hullZMax, v);
        endWorld.set(0, chockY, hull.position.z - 0.14);

        // 3 iterasi menyelaraskan sudut mata tali + eye splice dengan tangen awal tali
        let rx = eyeGroup.rotation.x;
        let curve = null;
        for (let iter = 0; iter < 3; iter++) {
          eyeTipWorld(rx, tipWorld);
          curve = buildRopeCurve(tipWorld, endWorld, ropeLength);
          curve.getTangent(0.002, tan0);
          // Batasi kemiringan agar cincin mata tali tidak menabrak kepala bollard atau pelat dasar
          rx = THREE.MathUtils.clamp(Math.atan2(-tan0.y, Math.max(0.05, tan0.z)), -0.58, 0.32);
        }
        eyeGroup.rotation.x = rx;
        eyeTipWorld(rx, tipWorld);
        curve = buildRopeCurve(tipWorld, endWorld, ropeLength);

        rope.geometry.dispose();
        rope.geometry = new THREE.TubeGeometry(curve, 64, ropeR, 10, false);
      },
    });

    a.demoDuration = 6;
    a.demo = (t) => {
      let v;
      if (t < 0.5) v = 0.15 + 0.85 * spring(seg(t, 0.05, 0.5), 2.5, 4);
      else v = 1 - 0.85 * seg(t, 0.6, 0.95);
      a.set('tension', v);
    };
    return a;
  },
};
