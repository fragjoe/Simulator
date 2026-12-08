/* ============================================================================
 * KARTU ASET — Fender Kerucut (Cone Fender)
 * ----------------------------------------------------------------------------
 * Kode QC   : F
 * Kategori  : tambat/fender
 * Sumber    : ❓ ukuran kerucut (H = 1,0 m pada skala 1) & panel depan masih
 *             perkiraan umum sebelum kartu REF masuk
 * Orientasi : dipasang di muka dinding dermaga (z = 0), menghadap +Z (sisi laut)
 * Parameter : scale (0,6..1,6), panelColor (warna panel depan)
 * Joint     : compression (0 = bebas, 1 = tertekan penuh ~55%)
 * Socket    : panelFace (muka bantalan UHMW sentuhan lambung kapal)
 * Pakai ulang: ekspor buildFender() untuk dermaga (D)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, M } from '../../../core/materials.js';
import { rbox, cyl, lathe, at, nm, shadowAll } from '../../../core/helpers.js';
import { seg, spring } from '../../../core/anim.js';
import { createBolt } from '../../../komponen/fasteners.js';
import { layChainCatenary } from '../../../komponen/catenary.js';

const PANEL_COLORS = { 'Kuning': '#f2b705', 'Biru tua': '#24456e', 'Oranye': '#e0661f', 'Hitam': '#2a2a2c' };

function chain(n, linkR = 0.05) {
  const g = new THREE.Group();
  g.name = 'chain';
  const geo = new THREE.TorusGeometry(linkR, linkR * 0.28, 8, 16);
  geo.scale(1.5, 1, 1);
  for (let i = 0; i < n; i++) {
    const l = new THREE.Mesh(geo, M.steel);
    l.name = 'chainLink';
    l.castShadow = true;
    g.add(l);
  }
  return g;
}

// Shackle kecil penghubung ujung rantai ke angkur dinding & telinga panel (📐 terminasi rantai §28)
function makeShackle(s) {
  const sh = new THREE.Mesh(new THREE.TorusGeometry(0.055 * s, 0.015 * s, 8, 16), M.steel);
  sh.name = 'chainShackle';
  sh.castShadow = true;
  return sh;
}

// Kembalikan { group, setCompression(c), depth, height }. Titik asal = pusat flens di muka dinding (z=0).
export function buildFender({ scale = 1, panelColor = 'Kuning' } = {}) {
  const s = scale;
  const g = new THREE.Group();
  g.name = 'fender';
  const H = 1.0 * s; // ❓ tinggi kerucut bebas

  // Flens dasar + 8 baut melingkar
  const base = cyl(0.78 * s, 0.78 * s, 0.06, M.rubber, 40);
  base.rotation.x = Math.PI / 2;
  g.add(nm('baseFlange', at(base, 0, 0, 0.03)));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = createBolt(0.03, 0.05, M.steel, 'flangeBolt');
    b.rotation.x = Math.PI / 2;
    g.add(at(b, Math.cos(a) * 0.68 * s, Math.sin(a) * 0.68 * s, 0.055));
  }

  // Kerucut karet (lathe sepanjang Y lalu diputar ke Z)
  const cone = new THREE.Group();
  const prof = [
    [0.7, 0], [0.72, 0.04], [0.7, 0.1], [0.62, 0.35], [0.54, 0.65], [0.5, 0.88], [0.52, 0.95], [0.54, 1.0], [0, 1.0],
  ].map(([r, y]) => [r * s, y * H]);
  const coneMesh = lathe(prof, M.rubber, 48);
  coneMesh.rotation.x = Math.PI / 2;
  coneMesh.name = 'rubberCone';
  cone.add(coneMesh);
  cone.position.z = 0.06;
  g.add(cone);

  // Panel depan (frontal frame) + bantalan UHMW
  const panel = new THREE.Group();
  panel.name = 'frontPanel';
  const pw = 1.8 * s, ph = 2.2 * s;
  const pm = paint(PANEL_COLORS[panelColor] ?? PANEL_COLORS.Kuning, 0.5);
  panel.add(nm('panelFrame', at(rbox(pw, ph, 0.22 * s, pm, { bevel: 0.02 }), 0, 0, 0.11 * s)));
  for (const x of [-0.5, 0.5]) {
    panel.add(nm('panelBackRib', at(rbox(0.1, ph - 0.1, 0.18 * s, pm), x * pw, 0, -0.02)));
  }
  const cols = 3, rows = 4, gap = 0.04;
  const padW = (pw - 0.12 - gap * (cols - 1)) / cols;
  const padH = (ph - 0.12 - gap * (rows - 1)) / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = -pw / 2 + 0.06 + padW / 2 + i * (padW + gap);
      const y = -ph / 2 + 0.06 + padH / 2 + j * (padH + gap);
      panel.add(nm('uhmwPad', at(rbox(padW, padH, 0.05, M.uhmw, { bevel: 0.012 }), x, y, 0.245 * s)));
      for (const bx of [-0.3, 0.3]) {
        for (const by of [-0.3, 0.3]) {
          const bolt = createBolt(0.018, 0.012, M.darkSteel, 'padBolt');
          bolt.rotation.x = Math.PI / 2;
          panel.add(at(bolt, x + bx * padW, y + by * padH, 0.266 * s));
        }
      }
    }
  }
  const lugs = [[-0.42, 0.5], [0.42, 0.5], [-0.5, -0.1], [0.5, -0.1]].map(([fx, fy]) => {
    const lug = rbox(0.06, 0.14, 0.14, M.darkSteel, { bevel: 0.01 });
    lug.position.set(fx * pw, fy * ph, 0.06);
    lug.name = 'chainLug';
    panel.add(lug);
    const sh = makeShackle(s);
    sh.position.set(fx * pw, fy * ph, 0.015);
    sh.rotation.y = Math.PI / 2;
    panel.add(sh);
    return new THREE.Vector3(fx * pw, fy * ph, 0.015);
  });
  g.add(panel);

  // Rantai: 2 rantai berat (atas) + 2 rantai geser (samping) memakai kurva catenary berpanjang tetap (§21)
  const panelZ0 = 0.06 + H;
  const linkR = 0.05 * s;
  const anchors = [
    [-0.42 * pw, 0.5 * ph + 0.45 * s], [0.42 * pw, 0.5 * ph + 0.45 * s],
    [-0.5 * pw - 0.7 * s, -0.1 * ph], [0.5 * pw + 0.7 * s, -0.1 * ph],
  ];
  const chains = anchors.map(([x, y], i) => {
    g.add(nm('chainAnchor', at(rbox(0.18, 0.18, 0.06, M.darkSteel, { bevel: 0.01 }), x, y, 0.03)));
    const sh = makeShackle(s);
    sh.position.set(x, y, 0.075);
    sh.rotation.y = Math.PI / 2;
    g.add(sh);
    const anchor = new THREE.Vector3(x, y, 0.085);
    const lugAtZero = lugs[i].clone().add(new THREE.Vector3(0, 0, panelZ0));
    // ❓ asumsi panjang rantai tetap = jarak bebas (compression=0) × 1,035 agar kendur alami
    const length = anchor.distanceTo(lugAtZero) * 1.035;
    const count = Math.max(8, Math.round(length / (2.1 * linkR)));
    const c = chain(count, linkR);
    g.add(c);
    return { c, anchor, length };
  });

  function setCompression(c) {
    const k = 1 - 0.55 * c;
    coneMesh.scale.set(1 + 0.1 * c, k, 1 + 0.1 * c);
    panel.position.z = 0.06 + H * k;
    chains.forEach(({ c: ch, anchor, length }, i) => {
      const lug = lugs[i].clone().add(panel.position);
      layChainCatenary(ch, anchor, lug, length);
    });
  }
  setCompression(0);
  return { group: shadowAll(g), setCompression, depth: panelZ0 + 0.27 * s, height: ph, chainLengths: chains.map((c) => c.length) };
}

export default {
  id: 'fender',
  code: 'F',
  icon: 'shield-half',
  label: 'Fender kerucut',
  presets: {
    'Standar 1.0x Kuning': { scale: 1.0, panelColor: 'Kuning' },
    'Besar 1.4x Biru tua': { scale: 1.4, panelColor: 'Biru tua' },
    'Kecil 0.8x Hitam': { scale: 0.8, panelColor: 'Hitam' },
  },
  params: {
    scale: { label: 'Skala ukuran', value: 1, min: 0.6, max: 1.6, step: 0.1 },
    panelColor: { label: 'Warna panel', value: 'Kuning', options: Object.keys(PANEL_COLORS) },
  },
  labels: {
    fender: 'Fender',
    baseFlange: 'Flens dasar',
    flangeBolt: 'Baut flens',
    rubberCone: 'Kerucut karet',
    frontPanel: 'Panel depan',
    panelFrame: 'Rangka panel',
    panelBackRib: 'Rusuk belakang panel',
    uhmwPad: 'Bantalan UHMW',
    padBolt: 'Baut bantalan',
    chainLug: 'Telinga rantai',
    chainAnchor: 'Angkur rantai',
    chainShackle: 'Shackle rantai',
    chain: 'Rantai',
    chainLink: 'Mata rantai',
    quayWallContext: 'Dinding dermaga (konteks)',
    safetyStripeContext: 'Pita kuning (konteks)',
  },

  create(p) {
    const a = new Asset('fender');
    const R = a.root;
    const s = p.scale;
    const cy = 2.0 * s;

    const wallH = cy + 1.8 * s;
    R.add(nm('quayWallContext', at(rbox(4.6 * s, wallH, 0.8, M.concrete, { bevel: 0.03 }), 0, wallH / 2, -0.4)));
    R.add(nm('safetyStripeContext', at(rbox(4.6 * s + 0.02, 0.25, 0.82, M.safetyYel, { bevel: 0.02 }), 0, wallH - 0.12, -0.4)));

    const f = buildFender({ scale: s, panelColor: p.panelColor });
    f.group.position.y = cy;
    R.add(f.group);

    a.addJoint('compression', { label: 'Tekanan fender', type: 'fn', min: 0, max: 1, unit: '', apply: f.setCompression });
    a.addSocket('panelFace', f.group, 0, 0, f.depth, { type: 'hull_fender' });

    a.demoDuration = 5;
    a.demo = (t) => {
      let c;
      if (t < 0.45) c = seg(t, 0.05, 0.4);
      else c = 1 - spring(seg(t, 0.5, 0.95), 2, 5);
      a.set('compression', c);
    };
    return a;
  },
};
