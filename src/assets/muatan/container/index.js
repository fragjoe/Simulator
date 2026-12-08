/* ============================================================================
 * KARTU ASET — Petikemas ISO (Container)
 * ----------------------------------------------------------------------------
 * Kode QC   : C
 * Kategori  : muatan/container
 * Sumber    : 📐 ISO 668 (20' = 6,058 m; 40' = 12,192 m; lebar = 2,438 m;
 *             tinggi standar = 2,591 m; high cube = 2,896 m)
 *             ❓ ukuran detail rusuk, engsel, & cam keeper masih perkiraan
 * Orientasi : panjang di sumbu X, pintu di ujung +X, alas di y = 0
 * Parameter : size (ukuran ISO), color (warna), ownerCode (kode), logoText
 * Joint     : lockBars (0..90°), rightDoor (0..265°), leftDoor (0..265°)
 * Socket    : top/bottom corner casting (8 titik) + spreader (tengah atas)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, M, CONTAINER_COLORS } from '../../../core/materials.js';
import { rbox, at, nm, shadowAll } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { buildDoors } from './doors.js';

const SIZES = {
  "20' standar": { L: 6.058, H: 2.591, iso: '22G1' }, // 📐 ISO 668
  "20' high cube": { L: 6.058, H: 2.896, iso: '25G1' }, // 📐 ISO 668
  "40' standar": { L: 12.192, H: 2.591, iso: '42G1' }, // 📐 ISO 668
  "40' high cube": { L: 12.192, H: 2.896, iso: '45G1' }, // 📐 ISO 668
};
const W = 2.438; // 📐 ISO 668

// Dinding bergelombang (corrugated). Profil trapesium di bidang datar, lalu ditarik setinggi h.
// 📐 R-BEVEL-01: pengecualian resmi pelat tipis/corrugated tanpa bevel agar tepi baja tipis tetap akurat.
function corrugated(len, h, mat, { pitch = 0.278, depth = 0.036, thick = 0.004 } = {}) {
  const n = Math.max(1, Math.round(len / pitch));
  const p = len / n;
  const flat = p * 0.32;
  const slope = (p - 2 * flat) / 2;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  for (let i = 0; i < n; i++) {
    const x = i * p;
    s.lineTo(x + flat, 0);
    s.lineTo(x + flat + slope, depth);
    s.lineTo(x + 2 * flat + slope, depth);
    s.lineTo(x + p, 0);
  }
  s.lineTo(len, -thick);
  s.lineTo(0, -thick);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.scale(1, 1, -1);
  // scale negatif membalik urutan segitiga → perbaiki arah muka
  const idx = g.index;
  if (idx) {
    const a = idx.array;
    for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]];
  } else {
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const t = pos.getComponent(i + 1, k);
        pos.setComponent(i + 1, k, pos.getComponent(i + 2, k));
        pos.setComponent(i + 2, k, t);
      }
    }
  }
  g.translate(-len / 2, 0, 0);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export default {
  id: 'container',
  code: 'C',
  icon: 'box',
  label: 'Petikemas',
  presets: {
    "ISO 20' Standar": { size: "20' standar", color: 'Merah', ownerCode: 'PRTU', logoText: 'PORTSIM' },
    "ISO 20' High Cube": { size: "20' high cube", color: 'Biru', ownerCode: 'PRTU', logoText: 'PORTSIM' },
    "ISO 40' Standar": { size: "40' standar", color: 'Hijau', ownerCode: 'PRTU', logoText: 'PORTSIM' },
    "ISO 40' High Cube": { size: "40' high cube", color: 'Kuning', ownerCode: 'PRTU', logoText: 'PORTSIM' },
  },
  params: {
    size: { label: 'Ukuran ISO', value: "20' standar", options: Object.keys(SIZES) },
    color: { label: 'Warna', value: 'Merah', options: Object.keys(CONTAINER_COLORS) },
    ownerCode: { label: 'Kode pemilik', value: 'PRTU' },
    logoText: { label: 'Teks logo', value: 'PORTSIM' },
  },
  labels: {
    cornerPost: 'Tiang sudut',
    bottomSideRail: 'Rel bawah samping',
    topSideRail: 'Rel atas samping',
    bottomSill: 'Ambang bawah',
    topHeader: 'Balok atas ujung',
    cornerCasting: 'Corner casting',
    castingHole: 'Lubang casting',
    sideWall: 'Dinding samping',
    frontWall: 'Dinding depan',
    roofPlate: 'Pelat atap',
    roofRib: 'Rusuk atap',
    interior: 'Interior',
    woodFloor: 'Lantai kayu',
    crossMember: 'Cross member',
    gooseneckTunnel: 'Terowongan gooseneck',
    forkliftPocket: 'Kantong forklift',
    rightDoor: 'Pintu kanan',
    leftDoor: 'Pintu kiri',
    doorPanel: 'Panel pintu',
    doorRib: 'Rusuk pintu',
    doorHinge: 'Engsel pintu',
    lockBar: 'Batang pengunci',
    lockRod: 'Batang',
    lockCam: 'Cam pengunci',
    lockHandle: 'Pegangan',
    rodBracket: 'Braket batang',
    camKeeper: 'Cam keeper',
    codeMarking: 'Marka kode',
    sideLogo: 'Logo samping',
  },

  create(p) {
    const { L, H, iso } = SIZES[p.size];
    const color = CONTAINER_COLORS[p.color];
    const light = ['Putih', 'Kuning'].includes(p.color);
    const body = paint(color);
    const frame = paint(new THREE.Color(color).multiplyScalar(0.82).getStyle());
    const a = new Asset('container');
    const R = a.root;

    const post = 0.16; // ❓ asumsi: lebar tiang sudut
    const rail = 0.15;
    const topRail = 0.1;

    // --- Rangka ---
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        R.add(nm('cornerPost', at(rbox(post, H, post, frame), sx * (L / 2 - post / 2), H / 2, sz * (W / 2 - post / 2))));
      }
    }
    for (const sz of [-1, 1]) {
      R.add(nm('bottomSideRail', at(rbox(L - 2 * post, rail, 0.12, frame), 0, rail / 2, sz * (W / 2 - 0.06))));
      R.add(nm('topSideRail', at(rbox(L - 2 * post, topRail, 0.08, frame), 0, H - topRail / 2, sz * (W / 2 - 0.04))));
    }
    for (const sx of [-1, 1]) {
      // Di ujung pintu (+X), ambang bawah & balok atas mundur 6 cm membentuk ceruk rangka (📐 ISO 1496-1)
      // agar daun pintu, cam keeper, dan batang pengunci terlindungi dalam panjang L.
      const endDepth = sx > 0 ? 0.10 : 0.14;
      const endX = sx > 0 ? L / 2 - 0.06 - endDepth / 2 : -L / 2 + endDepth / 2;
      R.add(nm('bottomSill', at(rbox(endDepth, 0.2, W - 2 * post, frame), endX, 0.1, 0)));
      R.add(nm('topHeader', at(rbox(endDepth, 0.22, W - 2 * post, frame), endX, H - 0.11, 0)));
    }

    // Corner casting (8 titik) + lubang oval gelap
    const holeMat = M.castIron;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        for (const top of [0, 1]) {
          const y = top ? H - 0.059 : 0.059;
          R.add(nm('cornerCasting', at(rbox(0.178, 0.118, 0.162, frame), sx * (L / 2 - 0.089), y, sz * (W / 2 - 0.081))));
          R.add(nm('castingHole', at(rbox(0.07, 0.05, 0.004, holeMat, { bevel: 0.002 }), sx * (L / 2 - 0.089), y, sz * (W / 2 + 0.001))));
          R.add(nm('castingHole', at(rbox(0.004, 0.05, 0.06, holeMat, { bevel: 0.002 }), sx * (L / 2 + 0.001), y, sz * (W / 2 - 0.081))));
          R.add(nm('castingHole', at(rbox(0.11, 0.004, 0.06, holeMat, { bevel: 0.002 }), sx * (L / 2 - 0.089), top ? H + 0.001 : -0.001, sz * (W / 2 - 0.081))));
        }
      }
    }

    // --- Dinding samping & depan bergelombang ---
    const wallH = H - rail - topRail;
    for (const sz of [-1, 1]) {
      const w = corrugated(L - 2 * post, wallH, body);
      w.position.set(0, rail, sz * (W / 2 - 0.045));
      if (sz < 0) w.rotation.y = Math.PI;
      w.name = 'sideWall';
      R.add(w);
    }
    const fw = corrugated(W - 2 * post, wallH, body, { pitch: 0.26 });
    fw.rotation.y = -Math.PI / 2;
    fw.position.set(-L / 2 + 0.05, rail, 0);
    fw.name = 'frontWall';
    R.add(fw);

    // Atap + interior + lantai kayu + kolong
    R.add(nm('roofPlate', at(rbox(L - 2 * post, 0.02, W - 0.12, body), 0, H - 0.03, 0)));
    for (let x = -L / 2 + post + 0.3; x < L / 2 - post - 0.1; x += 0.42) {
      R.add(nm('roofRib', at(rbox(0.16, 0.018, W - 0.2, body), x, H - 0.012, 0)));
    }
    const inner = new THREE.Mesh(new THREE.BoxGeometry(L - 0.2, H - 0.3, W - 0.14), M.interior);
    inner.position.set(-0.02, H / 2, 0);
    inner.receiveShadow = true;
    inner.name = 'interior';
    R.add(inner);
    R.add(nm('woodFloor', at(rbox(L - 0.24, 0.02, W - 0.18, M.wood, { bevel: 0.002 }), 0, rail + 0.01, 0)));

    for (let x = -L / 2 + 0.4; x < L / 2 - 0.3; x += 0.6) {
      R.add(nm('crossMember', at(rbox(0.08, 0.12, W - 0.2, M.darkSteel), x, 0.07, 0)));
    }
    if (L > 10) {
      R.add(nm('gooseneckTunnel', at(rbox(3.1, 0.06, 1.03, M.darkSteel), -L / 2 + 1.6, 0.13, 0)));
    } else {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          R.add(nm('forkliftPocket', at(rbox(0.36, 0.1, 0.02, M.castIron), sx * 1.03, 0.07, sz * (W / 2 + 0.002))));
        }
      }
    }

    // --- Pintu & marka ---
    const { doorR, doorL, bars } = buildDoors(R, {
      L, W, H, post, body, frame, iso, light, ownerCode: p.ownerCode, logoText: p.logoText,
    });

    // --- Joint ---
    a.addJoint('lockBars', {
      label: 'Kunci pintu',
      type: 'fn', min: 0, max: 90, unit: '°',
      // Arah putar berlawanan tanda `side` agar pegangan & cam mengayun ke +X keluar menjauhi panel (§17)
      apply: (v) => bars.forEach(({ bar, side }) => (bar.rotation.y = -side * v * (Math.PI / 180))),
      pivots: bars.map(({ bar, side }) => ({ obj: bar, axis: 'y', sign: -side })),
    });
    a.addJoint('rightDoor', {
      label: 'Pintu kanan',
      type: 'fn', min: 0, max: 270, unit: '°',
      apply: (v) => (doorR.rotation.y = v * (Math.PI / 180)),
      pivots: [{ obj: doorR, axis: 'y', sign: 1 }],
    });
    a.addJoint('leftDoor', {
      label: 'Pintu kiri',
      type: 'fn', min: 0, max: 270, unit: '°',
      apply: (v) => (doorL.rotation.y = -v * (Math.PI / 180)),
      pivots: [{ obj: doorL, axis: 'y', sign: -1 }],
    });

    // --- Socket ---
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const n = `${sx > 0 ? 'door' : 'front'}${sz > 0 ? 'Left' : 'Right'}`;
        a.addSocket(`top_${n}`, R, sx * (L / 2 - 0.089), H, sz * (W / 2 - 0.081), { type: 'twistlock' });
        a.addSocket(`bottom_${n}`, R, sx * (L / 2 - 0.089), 0, sz * (W / 2 - 0.081), { type: 'twistlock' });
      }
    }
    a.addSocket('spreader', R, 0, H, 0, { type: 'spreader' });

    a.demoDuration = 9;
    a.demo = (t) => {
      // Urutan realistis: buka kunci (0°→90°) → pintu mulai terbuka lepas camKeeper → pegangan dilipat sejajar
      // saat pintu melipat 270° ke dinding samping → saat menutup pegangan buka lagi sebelum mengunci.
      const unlockOpen = hold(t, 0.02, 0.09, 0.16, 0.24);
      const unlockClose = hold(t, 0.74, 0.81, 0.88, 0.96);
      a.set('lockBars', 90 * Math.max(unlockOpen, unlockClose));
      a.set('rightDoor', 270 * hold(t, 0.10, 0.38, 0.60, 0.85));
      a.set('leftDoor', 270 * hold(t, 0.14, 0.42, 0.58, 0.83));
    };

    a.info = { length: L, width: W, height: H };
    a.views = {
      'Close-up pintu': { cam: [L / 2 + 3.4, 1.5, 1.4], target: [L / 2, H * 0.5, 0] },
      'Close-up sudut atas': { cam: [L / 2 + 1.1, H + 0.9, W / 2 + 1.1], target: [L / 2 - 0.1, H - 0.15, W / 2 - 0.1] },
      'Close-up sudut bawah': { cam: [L / 2 + 1.2, 0.35, W / 2 + 1.2], target: [L / 2 - 0.1, 0.12, W / 2 - 0.1] },
      'Kolong': { cam: [0.5, -2.2, 1.2], target: [0, 0.1, 0] },
    };
    return shadowAll(a.root) && a;
  },
};
