// Fender kerucut (cone fender) dengan panel depan + rantai.
// Dipasang di muka dinding dermaga, menghadap +Z.
// buildFender() dipakai ulang oleh aset dermaga.
// Joint: tekanan (0 = bebas, 1 = tertekan penuh ~55%).
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, M } from '../../../core/materials.js';
import { rbox, cyl, lathe, at, nm, shadowAll } from '../../../core/helpers.js';
import { seg, spring } from '../../../core/anim.js';

const PANEL_COLORS = { 'Kuning': '#f2b705', 'Biru tua': '#24456e', 'Oranye': '#e0661f', 'Hitam': '#2a2a2c' };

function chain(n, linkR = 0.05) {
  const g = new THREE.Group();
  g.name = 'rantai';
  const geo = new THREE.TorusGeometry(linkR, linkR * 0.28, 8, 16);
  geo.scale(1.5, 1, 1);
  for (let i = 0; i < n; i++) {
    const l = new THREE.Mesh(geo, M.steel);
    l.name = 'mataRantai';
    l.castShadow = true;
    g.add(l);
  }
  return g;
}

// Letakkan mata rantai dari A ke B dengan sedikit lengkungan ke bawah.
function layChain(links, A, B, sag = 0.08) {
  const n = links.children.length;
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const pt = A.clone().lerp(B, t);
    pt.y -= Math.sin(Math.PI * t) * sag;
    const t2 = Math.min(1, t + 0.01);
    const pt2 = A.clone().lerp(B, t2);
    pt2.y -= Math.sin(Math.PI * t2) * sag;
    dir.subVectors(pt2, pt).normalize();
    q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    const l = links.children[i];
    l.position.copy(pt);
    l.quaternion.copy(q);
    if (i % 2) l.rotateX(Math.PI / 2);
  }
  void up;
}

// Kembalikan { group, setCompression(c) }. Titik asal = pusat flens di muka dinding (z=0).
export function buildFender({ ukuran = 1, warnaPanel = 'Kuning' } = {}) {
  const s = ukuran;
  const g = new THREE.Group();
  g.name = 'fender';
  const H = 1.0 * s; // tinggi kerucut bebas

  // Flens dasar + baut melingkar
  const base = cyl(0.78 * s, 0.78 * s, 0.06, M.rubber, 40);
  base.rotation.x = Math.PI / 2;
  g.add(nm('flensDasar', at(base, 0, 0, 0.03)));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = cyl(0.03, 0.03, 0.05, M.steel, 6);
    b.rotation.x = Math.PI / 2;
    g.add(nm('bautFlens', at(b, Math.cos(a) * 0.68 * s, Math.sin(a) * 0.68 * s, 0.08)));
  }

  // Kerucut karet (lathe sepanjang Y lalu diputar ke Z)
  const cone = new THREE.Group();
  const prof = [
    [0.7, 0], [0.72, 0.04], [0.7, 0.1], [0.62, 0.35], [0.54, 0.65], [0.5, 0.88], [0.52, 0.95], [0.54, 1.0], [0, 1.0],
  ].map(([r, y]) => [r * s, y * H]);
  const coneMesh = lathe(prof, M.rubber, 48);
  coneMesh.rotation.x = Math.PI / 2;
  coneMesh.name = 'kerucutKaret';
  cone.add(coneMesh);
  cone.position.z = 0.06;
  g.add(cone);

  // Panel depan (frontal frame) + bantalan UHMW
  const panel = new THREE.Group();
  panel.name = 'panelDepan';
  const pw = 1.8 * s, ph = 2.2 * s;
  const pm = paint(PANEL_COLORS[warnaPanel] ?? PANEL_COLORS.Kuning, 0.5);
  panel.add(nm('rangkaPanel', at(rbox(pw, ph, 0.22 * s, pm, { bevel: 0.02 }), 0, 0, 0.11 * s)));
  // rusuk belakang panel
  for (const x of [-0.5, 0.5]) panel.add(nm('rusukBelakangPanel', at(rbox(0.1, ph - 0.1, 0.18 * s, pm), x * pw, 0, -0.02)));
  const cols = 3, rows = 4, gap = 0.04;
  const padW = (pw - 0.12 - gap * (cols - 1)) / cols;
  const padH = (ph - 0.12 - gap * (rows - 1)) / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = -pw / 2 + 0.06 + padW / 2 + i * (padW + gap);
      const y = -ph / 2 + 0.06 + padH / 2 + j * (padH + gap);
      panel.add(nm('bantalanUHMW', at(rbox(padW, padH, 0.05, M.uhmw, { bevel: 0.012 }), x, y, 0.245 * s)));
      for (const bx of [-0.3, 0.3]) for (const by of [-0.3, 0.3]) {
        const bolt = cyl(0.018, 0.018, 0.012, M.darkSteel, 6);
        bolt.rotation.x = Math.PI / 2;
        panel.add(nm('bautBantalan', at(bolt, x + bx * padW, y + by * padH, 0.272 * s)));
      }
    }
  // telinga rantai
  const lugs = [[-0.42, 0.5], [0.42, 0.5], [-0.5, -0.1], [0.5, -0.1]].map(([fx, fy]) => {
    const lug = rbox(0.06, 0.14, 0.14, M.darkSteel, { bevel: 0.01 });
    lug.position.set(fx * pw, fy * ph, 0.06);
    lug.name = 'telingaRantai';
    panel.add(lug);
    return lug.position;
  });
  g.add(panel);

  // Rantai: 2 rantai berat (atas, ke dinding di atas) + 2 rantai geser (samping)
  const anchors = [
    [-0.42 * pw, 0.5 * ph + 0.45 * s], [0.42 * pw, 0.5 * ph + 0.45 * s],
    [-0.5 * pw - 0.7 * s, -0.1 * ph], [0.5 * pw + 0.7 * s, -0.1 * ph],
  ];
  const chains = anchors.map(([x, y]) => {
    const pad = rbox(0.18, 0.18, 0.06, M.darkSteel, { bevel: 0.01 });
    g.add(nm('angkurRantai', at(pad, x, y, 0.03)));
    const c = chain(9, 0.05 * s);
    g.add(c);
    return { c, anchor: new THREE.Vector3(x, y, 0.08) };
  });

  const panelZ0 = 0.06 + H;
  function setCompression(c) {
    const k = 1 - 0.55 * c;
    coneMesh.scale.set(1 + 0.1 * c, k, 1 + 0.1 * c); // pendek & menggembung (sumbu Y lokal → Z)
    panel.position.z = 0.06 + H * k;
    chains.forEach(({ c: ch, anchor }, i) => {
      const lug = lugs[i].clone().add(panel.position);
      layChain(ch, anchor, lug, 0.05 + 0.25 * c);
    });
  }
  setCompression(0);
  return { group: shadowAll(g), setCompression, depth: panelZ0 + 0.27 * s, height: ph };
}

export default {
  id: 'fender',
  code: 'F', // kode singkat untuk QC di chat
  icon: 'shield-half', // ikon Tabler untuk daftar aset
  label: 'Fender kerucut',
  params: {
    ukuran: { value: 1, min: 0.6, max: 1.6, step: 0.1 },
    warnaPanel: { value: 'Kuning', options: Object.keys(PANEL_COLORS) },
  },

  create(p) {
    const a = new Asset('Fender');
    const R = a.root;
    const s = p.ukuran;
    const cy = 2.0 * s; // tinggi pusat fender

    // Potongan dinding dermaga sebagai konteks
    const wallH = cy + 1.8 * s;
    R.add(nm('dindingDermaga (konteks)', at(rbox(4.6 * s, wallH, 0.8, M.concrete, { bevel: 0.03 }), 0, wallH / 2, -0.4)));
    R.add(nm('pitaKuning (konteks)', at(rbox(4.6 * s + 0.02, 0.25, 0.82, M.safetyYel, { bevel: 0.02 }), 0, wallH - 0.12, -0.4)));

    const f = buildFender({ ukuran: s, warnaPanel: p.warnaPanel });
    f.group.position.y = cy;
    R.add(f.group);

    a.addJoint('tekanan', { type: 'fn', min: 0, max: 1, unit: '', apply: f.setCompression });
    a.addSocket('mukaPanel', f.group, 0, 0, f.depth);

    // Demo: kapal menekan perlahan → tahan → lepas dengan pantulan karet
    a.demoDuration = 5;
    a.demo = (t) => {
      let c;
      if (t < 0.45) c = seg(t, 0.05, 0.4);
      else c = 1 - spring(seg(t, 0.5, 0.95), 2, 5);
      a.set('tekanan', c);
    };
    return a;
  },
};
