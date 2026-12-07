// Petikemas ISO 20' / 40' (standar & high cube).
// Orientasi: panjang di sumbu X, pintu di ujung +X, alas di y=0.
// Joint: kunci (batang pengunci berputar), pintuKiri, pintuKanan.
// Socket: sudut atas/bawah (corner casting) + titik tengah atas untuk spreader.
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, M, CONTAINER_COLORS } from '../../../core/materials.js';
import { rbox, cyl, at, nm, pivot, canvasTexture, decal, shadowAll } from '../../../core/helpers.js';
import { seg, hold } from '../../../core/anim.js';

const SIZES = {
  "20' standar": { L: 6.058, H: 2.591, iso: '22G1' },
  "20' high cube": { L: 6.058, H: 2.896, iso: '25G1' },
  "40' standar": { L: 12.192, H: 2.591, iso: '42G1' },
  "40' high cube": { L: 12.192, H: 2.896, iso: '45G1' },
};
const W = 2.438;

// Dinding bergelombang (corrugated). Profil trapesium di bidang datar, lalu ditarik setinggi h.
// Hasil: panel selebar len (sumbu X), tinggi h (sumbu Y), gelombang menonjol ke +Z sedalam depth.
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
  g.rotateX(-Math.PI / 2); // tarikan (Z) jadi tinggi (Y); gelombang jadi -Z
  g.scale(1, 1, -1); // gelombang menonjol ke +Z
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

function markingTexture(code, iso, light) {
  return canvasTexture(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = light ? '#1d1d1f' : '#f4f4f0';
    c.font = 'bold 64px Helvetica, Arial, sans-serif';
    c.textBaseline = 'top';
    c.fillText(code.owner, 18, 20);
    c.font = 'bold 64px Helvetica, Arial, sans-serif';
    c.fillText(code.serial, 18, 92);
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 5;
    c.strokeRect(296, 92, 52, 64);
    c.fillText(code.check, 306, 92);
    c.font = 'bold 48px Helvetica, Arial, sans-serif';
    c.fillText(iso, 18, 176);
  });
}

function sideLogoTexture(text, light) {
  return canvasTexture(1024, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = light ? '#1d1d1f' : '#f4f4f0';
    c.font = 'bold 150px Helvetica, Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 8);
  });
}

export default {
  id: 'container',
  code: 'C', // kode singkat untuk QC di chat
  icon: 'box', // ikon Tabler untuk daftar aset
  label: 'Petikemas',
  params: {
    ukuran: { value: "20' standar", options: Object.keys(SIZES) },
    warna: { value: 'Merah', options: Object.keys(CONTAINER_COLORS) },
    kode: { value: 'PRTU' },
    logo: { value: 'PORTSIM' },
  },

  create(p) {
    const { L, H, iso } = SIZES[p.ukuran];
    const color = CONTAINER_COLORS[p.warna];
    const light = ['Putih', 'Kuning'].includes(p.warna);
    const body = paint(color);
    const frame = paint(new THREE.Color(color).multiplyScalar(0.82).getStyle());
    const a = new Asset('Petikemas');
    const R = a.root;

    const post = 0.16; // lebar tiang sudut
    const rail = 0.15; // tinggi rel bawah
    const topRail = 0.1;

    // --- Rangka ---
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        R.add(nm('tiangSudut', at(rbox(post, H, post, frame), sx * (L / 2 - post / 2), H / 2, sz * (W / 2 - post / 2))));
      }
    for (const sz of [-1, 1]) {
      R.add(nm('relBawahSamping', at(rbox(L - 2 * post, rail, 0.12, frame), 0, rail / 2, sz * (W / 2 - 0.06))));
      R.add(nm('relAtasSamping', at(rbox(L - 2 * post, topRail, 0.08, frame), 0, H - topRail / 2, sz * (W / 2 - 0.04))));
    }
    for (const sx of [-1, 1]) {
      R.add(nm('ambangBawah', at(rbox(0.14, 0.2, W - 2 * post, frame), sx * (L / 2 - 0.07), 0.1, 0))); // sill
      R.add(nm('balokAtasUjung', at(rbox(0.14, 0.22, W - 2 * post, frame), sx * (L / 2 - 0.07), H - 0.11, 0))); // header
    }

    // Corner casting (8 titik) + lubang oval gelap
    const holeMat = M.castIron;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        for (const top of [0, 1]) {
          const y = top ? H - 0.059 : 0.059;
          const cc = rbox(0.178, 0.118, 0.162, frame);
          R.add(nm('cornerCasting', at(cc, sx * (L / 2 - 0.089), y, sz * (W / 2 - 0.081))));
          // lubang di sisi luar (Z), ujung (X), dan atas/bawah
          R.add(nm('lubangCasting', at(rbox(0.07, 0.05, 0.004, holeMat, { bevel: 0.002 }), sx * (L / 2 - 0.089), y, sz * (W / 2 + 0.001))));
          R.add(nm('lubangCasting', at(rbox(0.004, 0.05, 0.06, holeMat, { bevel: 0.002 }), sx * (L / 2 + 0.001), y, sz * (W / 2 - 0.081))));
          R.add(nm('lubangCasting', at(rbox(0.11, 0.004, 0.06, holeMat, { bevel: 0.002 }), sx * (L / 2 - 0.089), top ? H + 0.001 : -0.001, sz * (W / 2 - 0.081))));
        }

    // --- Dinding samping bergelombang ---
    const wallH = H - rail - topRail;
    for (const sz of [-1, 1]) {
      const w = corrugated(L - 2 * post, wallH, body);
      w.position.set(0, rail, sz * (W / 2 - 0.045));
      if (sz < 0) w.rotation.y = Math.PI;
      w.name = 'dindingSamping';
      R.add(w);
    }
    // Dinding depan (ujung -X)
    const fw = corrugated(W - 2 * post, wallH, body, { pitch: 0.26 });
    fw.rotation.y = -Math.PI / 2;
    fw.position.set(-L / 2 + 0.05, rail, 0);
    fw.name = 'dindingDepan';
    R.add(fw);

    // Atap: pelat + gelombang dangkal melintang
    R.add(nm('pelatAtap', at(rbox(L - 2 * post, 0.02, W - 0.12, body), 0, H - 0.03, 0)));
    for (let x = -L / 2 + post + 0.3; x < L / 2 - post - 0.1; x += 0.42) {
      R.add(nm('rusukAtap', at(rbox(0.16, 0.018, W - 0.2, body), x, H - 0.012, 0)));
    }

    // Bagian dalam (terlihat saat pintu terbuka) + lantai kayu
    const inner = new THREE.Mesh(new THREE.BoxGeometry(L - 0.2, H - 0.3, W - 0.14), M.interior);
    inner.position.set(-0.02, H / 2, 0);
    inner.receiveShadow = true;
    inner.name = 'interior';
    R.add(inner);
    R.add(nm('lantaiKayu', at(rbox(L - 0.24, 0.02, W - 0.18, M.wood, { bevel: 0.002 }), 0, rail + 0.01, 0)));

    // Bawah: cross member gelap
    for (let x = -L / 2 + 0.4; x < L / 2 - 0.3; x += 0.6) R.add(nm('crossMember', at(rbox(0.08, 0.12, W - 0.2, M.darkSteel), x, 0.07, 0)));
    if (L > 10) {
      // Gooseneck tunnel & forklift pocket hanya ilustratif untuk 40'
      R.add(nm('terowonganGooseneck', at(rbox(3.1, 0.06, 1.03, M.darkSteel), -L / 2 + 1.6, 0.13, 0)));
    } else {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) R.add(nm('kantongForklift', at(rbox(0.36, 0.1, 0.02, M.castIron), sx * 1.03, 0.07, sz * (W / 2 + 0.002))));
    }

    // --- Pintu (ujung +X) ---
    const ow = W - 2 * post + 0.02; // lebar bukaan
    const lw = ow / 2; // lebar satu daun pintu
    const dh = H - 0.42; // tinggi daun pintu
    const dy = 0.2;
    const xDoor = L / 2 - 0.02;
    const bars = [];

    function makeLeaf(side) {
      // side = -1 → engsel di -Z (pintu kanan dilihat dari belakang), +1 → engsel di +Z
      const hinge = pivot(`pintu${side < 0 ? 'Kanan' : 'Kiri'}`, xDoor, dy, side * (ow / 2));
      const leaf = new THREE.Group();
      const zc = -side * (lw / 2); // pusat daun relatif engsel
      leaf.add(nm('panelPintu', at(rbox(0.05, dh, lw - 0.01, body), 0, dh / 2, zc)));
      // rusuk horizontal timbul
      for (const y of [0.35, 0.95, 1.55]) if (y < dh - 0.2) leaf.add(nm('rusukPintu', at(rbox(0.03, 0.22, lw - 0.12, body), 0.035, y + 0.11, zc)));
      // engsel
      for (const y of [0.25, dh / 2, dh - 0.25]) leaf.add(nm('engselPintu', at(rbox(0.08, 0.12, 0.06, M.darkSteel), 0.03, y, -side * 0.02)));
      // 2 batang pengunci per daun
      for (const f of [0.28, 0.72]) {
        const z = -side * lw * f;
        const bar = new THREE.Group();
        bar.name = 'batangPengunci';
        bar.position.set(0.1, 0, z);
        bar.add(nm('batang', at(cyl(0.022, 0.022, dh + 0.24, M.steel, 12), 0, dh / 2, 0)));
        // cam di ujung atas/bawah
        for (const y of [-0.08, dh + 0.08]) bar.add(nm('cam', at(rbox(0.06, 0.06, 0.09, M.steel, { bevel: 0.006 }), 0.02, y, 0.03)));
        // pegangan
        const handle = new THREE.Group();
        handle.name = 'pegangan';
        handle.position.set(0, dh * 0.42, 0);
        const hb = rbox(0.035, 0.035, 0.32, M.steel, { bevel: 0.008 });
        hb.position.set(0.04, 0, -0.16 * side);
        handle.add(hb);
        bar.add(handle);
        leaf.add(bar);
        bars.push({ bar, side });
        // bracket pemegang batang
        for (const y of [0.4, dh - 0.4]) leaf.add(nm('braketBatang', at(rbox(0.06, 0.05, 0.08, M.darkSteel, { bevel: 0.006 }), 0.07, y, z)));
        // cam keeper di rangka (tidak ikut pintu)
        for (const y of [dy - 0.08, dy + dh + 0.08]) R.add(nm('camKeeper', at(rbox(0.06, 0.05, 0.1, frame, { bevel: 0.006 }), xDoor + 0.11, y, hinge.position.z + z)));
      }
      hinge.add(leaf);
      R.add(hinge);
      return hinge;
    }
    const doorR = makeLeaf(-1);
    const doorL = makeLeaf(1);

    // Marka kode di pintu kanan, logo di sisi
    const code = { owner: `${(p.kode || 'PRTU').toUpperCase().slice(0, 4).padEnd(4, 'U')}`, serial: '123456', check: '7' };
    const mk = decal(0.9, 0.45, markingTexture(code, iso, light));
    mk.rotation.y = Math.PI / 2;
    mk.position.set(0.062, dh - 0.38, lw / 2);
    mk.name = 'markaKode';
    doorR.children[0].add(mk);
    for (const sz of [-1, 1]) {
      const logo = decal(Math.min(L * 0.55, 4.2), Math.min(L * 0.55, 4.2) / 4, sideLogoTexture(p.logo || '', light));
      logo.position.set(0, H * 0.52, sz * (W / 2 + 0.005));
      if (sz < 0) logo.rotation.y = Math.PI;
      logo.name = 'logo';
      R.add(logo);
    }

    // --- Joint ---
    a.addJoint('kunci', {
      type: 'fn', min: 0, max: 90, unit: '°',
      apply: (v) => bars.forEach(({ bar, side }) => (bar.rotation.y = side * v * (Math.PI / 180))),
      pivots: bars.map(({ bar, side }) => ({ obj: bar, axis: 'y', sign: side })),
    });
    a.addJoint('pintuKanan', {
      type: 'fn', min: 0, max: 265, unit: '°',
      apply: (v) => (doorR.rotation.y = v * (Math.PI / 180)),
      pivots: [{ obj: doorR, axis: 'y', sign: 1 }],
    });
    a.addJoint('pintuKiri', {
      type: 'fn', min: 0, max: 265, unit: '°',
      apply: (v) => (doorL.rotation.y = -v * (Math.PI / 180)),
      pivots: [{ obj: doorL, axis: 'y', sign: -1 }],
    });

    // --- Socket ---
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const n = `${sx > 0 ? 'pintu' : 'depan'}${sz > 0 ? 'Kiri' : 'Kanan'}`;
        a.addSocket(`atas_${n}`, R, sx * (L / 2 - 0.089), H, sz * (W / 2 - 0.081));
        a.addSocket(`bawah_${n}`, R, sx * (L / 2 - 0.089), 0, sz * (W / 2 - 0.081));
      }
    a.addSocket('spreader', R, 0, H, 0);

    // --- Demo: buka kunci → pintu terbuka lebar → tahan → tutup → kunci ---
    a.demoDuration = 9;
    a.demo = (t) => {
      const unlock = hold(t, 0.02, 0.1, 0.86, 0.95);
      a.set('kunci', 90 * unlock);
      a.set('pintuKanan', 250 * hold(t, 0.1, 0.38, 0.6, 0.85));
      a.set('pintuKiri', 250 * hold(t, 0.14, 0.42, 0.58, 0.83));
    };

    a.info = { panjang: L, lebar: W, tinggi: H };

    // Sudut kamera khusus untuk QC (koordinat lokal aset)
    a.views = {
      'Close-up pintu': { cam: [L / 2 + 3.4, 1.5, 1.4], target: [L / 2, H * 0.5, 0] },
      'Close-up sudut atas': { cam: [L / 2 + 1.1, H + 0.9, W / 2 + 1.1], target: [L / 2 - 0.1, H - 0.15, W / 2 - 0.1] },
      'Close-up sudut bawah': { cam: [L / 2 + 1.2, 0.35, W / 2 + 1.2], target: [L / 2 - 0.1, 0.12, W / 2 - 0.1] },
      'Kolong': { cam: [0.5, -2.2, 1.2], target: [0, 0.1, 0] },
    };
    return shadowAll(a.root) && a;
  },
};
