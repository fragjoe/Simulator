// Bollard (tiang tambat) + tali tambat.
// buildBollard() bisa dipakai ulang oleh aset lain (mis. dermaga).
// Joint: tegangan (0 = kendur, 1 = tegang).
// Socket: leher (titik ikat tali).
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, M } from '../../../core/materials.js';
import { rbox, cyl, lathe, at, nm, shadowAll } from '../../../core/helpers.js';
import { spring, seg } from '../../../core/anim.js';

const SWL = { '30 t': 0.75, '50 t': 0.85, '100 t': 1.0, '150 t': 1.15 };
const COLORS = {
  'Kuning': [paint('#f2b705', 0.5), paint('#f2b705', 0.5)],
  'Hitam + kepala kuning': [M.castIron, paint('#f2b705', 0.5)],
  'Hitam': [M.castIron, M.castIron],
};

// Bollard dengan tinggi ~0.75 m pada skala 1. Kembalikan { group, neckY, neckR }.
export function buildBollard({ tipe = 'Tee', kapasitas = '100 t', warna = 'Hitam + kepala kuning' } = {}) {
  const s = SWL[kapasitas] ?? 1;
  const [bodyMat, headMat] = COLORS[warna] ?? COLORS['Hitam + kepala kuning'];
  const g = new THREE.Group();
  g.name = 'bollard';

  // Pelat dasar + baut angkur
  g.add(nm('pelatDasar', at(rbox(0.8 * s, 0.06, 0.8 * s, M.darkSteel, { bevel: 0.012 }), 0, 0.03, 0)));
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const b = cyl(0.035 * s, 0.035 * s, 0.05, M.steel, 6);
      g.add(nm('bautAngkur', at(b, x * 0.31 * s, 0.08, z * 0.31 * s)));
      g.add(nm('ringBaut', at(cyl(0.05 * s, 0.05 * s, 0.012, M.steel, 16), x * 0.31 * s, 0.062, z * 0.31 * s)));
    }

  // Badan: profil diputar (lathe). [radius, tinggi]
  const body = lathe(
    [
      [0, 0.06], [0.3 * s, 0.06], [0.31 * s, 0.07], [0.3 * s, 0.09],
      [0.22 * s, 0.14], [0.19 * s, 0.24], [0.18 * s, 0.4], [0.19 * s, 0.5],
      [0.2 * s, 0.56],
    ].map(([r, y]) => [r, y * s]),
    bodyMat,
    40
  );
  body.name = 'badan';
  g.add(body);

  const neckY = 0.32 * s;
  const neckR = 0.185 * s;

  if (tipe === 'Tee') {
    // Kepala T: tanduk mendatar dengan ujung membulat, sedikit mendongak
    const head = new THREE.Group();
    head.position.y = 0.6 * s;
    head.name = 'kepalaTee';
    head.add(nm('tutupKepala', lathe([[0, 0], [0.22 * s, 0], [0.24 * s, 0.03 * s], [0.23 * s, 0.09 * s], [0.18 * s, 0.12 * s], [0, 0.13 * s]], headMat, 40)));
    for (const sx of [-1, 1]) {
      const horn = new THREE.Group();
      horn.rotation.z = sx * -0.18;
      const arm = cyl(0.085 * s, 0.1 * s, 0.32 * s, headMat, 24);
      arm.rotation.z = (sx * Math.PI) / 2;
      arm.position.x = sx * 0.2 * s;
      arm.name = 'tanduk';
      horn.add(arm);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s, 24, 16), headMat);
      tip.scale.set(0.7, 1, 1);
      tip.position.x = sx * 0.36 * s;
      tip.name = 'ujungTanduk';
      horn.add(tip);
      horn.position.y = 0.05 * s;
      head.add(horn);
    }
    g.add(head);
  } else {
    // Kepala jamur
    g.add(nm('kepalaJamur', lathe(
      [[0.2, 0.56], [0.3, 0.6], [0.33, 0.64], [0.32, 0.68], [0.24, 0.72], [0.1, 0.74], [0, 0.745]].map(([r, y]) => [r * s, y * s]),
      headMat,
      40
    )));
  }

  return { group: shadowAll(g), neckY, neckR, scale: s };
}

export default {
  id: 'bollard',
  code: 'B', // kode singkat untuk QC di chat
  icon: 'anchor', // ikon Tabler untuk daftar aset
  label: 'Bollard + tali',
  params: {
    tipe: { value: 'Tee', options: ['Tee', 'Jamur'] },
    kapasitas: { value: '100 t', options: Object.keys(SWL) },
    warna: { value: 'Hitam + kepala kuning', options: Object.keys(COLORS) },
    tali: { value: true },
  },

  create(p) {
    const a = new Asset('Bollard');
    const R = a.root;

    const { group, neckY, neckR } = buildBollard(p);
    R.add(group);
    a.addSocket('leher', R, 0, neckY, 0);
    a.focus = group; // kamera membingkai bollard, bukan konteksnya

    if (!p.tali) {
      R.add(nm('pijakanBeton', at(rbox(2.4, 0.2, 2.4, M.concrete, { bevel: 0.03 }), 0, -0.1, 0)));
      a.demo = null;
      return a;
    }

    // Konteks: potongan bibir dermaga, air, dan lambung kapal (supaya tali terbaca jelas)
    R.add(nm('bibirDermaga (konteks)', at(rbox(4, 3.5, 3, M.concrete, { bevel: 0.03 }), 0, -1.75, -0.3)));
    R.add(nm('pitaKuning (konteks)', at(rbox(4, 0.04, 0.3, M.safetyYel, { bevel: 0.01 }), 0, 0.02, 1.05)));
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4, 7), M.water);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -2, 4.7);
    water.name = 'air (konteks)';
    R.add(water);

    const hull = new THREE.Group();
    hull.name = 'kapal (konteks)';
    hull.position.set(0, -3.5, 8);
    hull.add(nm('lambungAtas (konteks)', at(rbox(4, 4.4, 0.25, paint('#2b3f63'), { bevel: 0.03 }), 0, 4.9, 0)));
    hull.add(nm('lambungBawah (konteks)', at(rbox(4, 2.7, 0.26, paint('#9b2c2c'), { bevel: 0.03 }), 0, 1.35, 0)));
    hull.add(nm('geladak (konteks)', at(rbox(4, 0.12, 0.6, paint('#2b3f63'), { bevel: 0.02 }), 0, 7.16, 0.18))); // geladak
    const chock = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 12, 28), M.castIron);
    chock.position.set(0, 6.5, -0.14);
    chock.name = 'chock';
    hull.add(chock);
    R.add(hull);

    // Mata tali (eye splice) melingkari leher bollard
    const eye = new THREE.Mesh(new THREE.TorusGeometry(neckR + 0.04, 0.04, 10, 40), M.rope);
    eye.rotation.x = Math.PI / 2 - 0.25;
    eye.position.set(0, neckY, 0.02);
    eye.name = 'mataTali';
    R.add(eye);

    // Tali: kurva Bezier dari leher ke chock. Kelengkungan (sag) diatur oleh tegangan.
    const rope = new THREE.Mesh(new THREE.BufferGeometry(), M.rope);
    rope.castShadow = true;
    rope.name = 'taliTambat';
    R.add(rope);
    const p0 = new THREE.Vector3(0, neckY, neckR + 0.06);
    const curve = new THREE.QuadraticBezierCurve3(p0, new THREE.Vector3(), new THREE.Vector3());

    a.addJoint('tegangan', {
      type: 'fn', min: 0, max: 1, value: 0.3, unit: '',
      apply: (v) => {
        hull.position.z = 8 + 0.6 * v; // kapal sedikit menjauh saat tali menarik
        const end = new THREE.Vector3(0, 3.0, hull.position.z - 0.14);
        const mid = p0.clone().lerp(end, 0.5);
        mid.y -= THREE.MathUtils.lerp(2.0, 0.02, v); // kendur → melengkung ke bawah
        curve.v1.copy(mid);
        curve.v2.copy(end);
        rope.geometry.dispose();
        rope.geometry = new THREE.TubeGeometry(curve, 64, 0.04, 8, false);
        eye.rotation.x = Math.PI / 2 - 0.25 - 0.25 * v;
      },
    });

    // Demo: tali kendur → ditarik tegang (pantulan pegas) → kendur lagi
    a.demoDuration = 6;
    a.demo = (t) => {
      let v;
      if (t < 0.5) v = 0.15 + 0.85 * spring(seg(t, 0.05, 0.5), 2.5, 4);
      else v = 1 - 0.85 * seg(t, 0.6, 0.95);
      a.set('tegangan', v);
    };
    return a;
  },
};
