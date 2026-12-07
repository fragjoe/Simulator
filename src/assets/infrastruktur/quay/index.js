// Segmen dermaga (deck on pile): lantai beton di atas tiang pancang,
// sisi laut menghadap +Z. Dirakit ulang dari bollard & fender.
// Joint: pasang (tinggi muka air, meter).
// Socket: bollard_N, fender_N, rel crane (sisi laut & darat).
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M } from '../../../core/materials.js';
import { rbox, cyl, at, nm, ladder, canvasTexture, shadowAll } from '../../../core/helpers.js';
import { pingpong } from '../../../core/anim.js';
import { buildBollard } from '../../tambat/bollard/index.js';
import { buildFender } from '../../tambat/fender/index.js';

function stripeTexture() {
  const t = canvasTexture(256, 64, (c, w, h) => {
    c.fillStyle = '#f2b705';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d1d1f';
    for (let x = -h; x < w + h; x += 64) {
      c.beginPath();
      c.moveTo(x, h);
      c.lineTo(x + 32, h);
      c.lineTo(x + 32 + h, 0);
      c.lineTo(x + h, 0);
      c.fill();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export default {
  id: 'quay',
  code: 'D', // kode singkat untuk QC di chat
  icon: 'building-bridge-2', // ikon Tabler untuk daftar aset
  label: 'Segmen dermaga',
  params: {
    panjang: { value: 40, min: 20, max: 120, step: 5 },
    lebar: { value: 40, min: 20, max: 60, step: 5 },
    jarakBollard: { value: 15, min: 10, max: 30, step: 1 },
    relCrane: { value: true },
    tangga: { value: true },
  },

  create(p) {
    const a = new Asset('Dermaga');
    const R = a.root;
    const L = p.panjang;
    const D = p.lebar;
    const top = 3.5; // tinggi lantai dermaga di atas muka air rata-rata (y=0)
    const deckT = 1.0;
    const seabed = -14;

    // Lantai (deck) — beton
    R.add(nm('lantaiDeck', at(rbox(L, deckT, D, M.concrete, { bevel: 0.05 }), 0, top - deckT / 2, 0)));

    // Balok tepi (cope beam) sisi laut, lebih tinggi & lebih gelap di bawah
    const copeH = 2.6;
    R.add(nm('balokTepi', at(rbox(L, copeH, 1.4, M.concrete, { bevel: 0.04 }), 0, top - copeH / 2, D / 2 - 0.7)));
    // pita keselamatan kuning-hitam di bibir dermaga
    const stripe = stripeTexture();
    stripe.repeat.set(L / 1.2, 1);
    const st = new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, 0.35), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6 }));
    st.position.set(0, top + 0.03, D / 2 - 0.18);
    st.name = 'pitaKeselamatan';
    R.add(st);

    // Balok melintang & tiang pancang
    const pileStep = 5;
    for (let z = -D / 2 + 2; z <= D / 2 - 1; z += pileStep) {
      R.add(nm('balokMelintang', at(rbox(L, 1.0, 1.0, M.concreteDk, { bevel: 0.03 }), 0, top - deckT - 0.5, z)));
      for (let x = -L / 2 + 2.5; x <= L / 2 - 2; x += pileStep) {
        const h = top - deckT - 1 - seabed;
        R.add(nm('tiangPancang', at(cyl(0.4, 0.4, h, M.concreteDk, 20), x, seabed + h / 2, z)));
      }
    }

    // Marka jalur putih di apron
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const z of [D / 2 - 4, -D / 2 + 6]) {
      const ln = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.15), lineMat);
      ln.rotation.x = -Math.PI / 2;
      ln.position.set(0, top + 0.002, z);
      ln.name = 'markaJalur';
      R.add(ln);
    }

    // Rel crane STS (gauge 30.48 m) tertanam di lantai
    if (p.relCrane) {
      const gauge = Math.min(30.48, D - 6);
      const zSea = D / 2 - 2.5;
      for (const z of [zSea, zSea - gauge]) {
        R.add(nm('alurRel', at(rbox(L, 0.02, 0.6, M.asphalt, { bevel: 0 }), 0, top + 0.005, z)));
        R.add(nm('kepalaRel', at(rbox(L, 0.09, 0.08, M.steel, { bevel: 0.01 }), 0, top + 0.05, z)));
        R.add(nm('kakiRel', at(rbox(L, 0.03, 0.16, M.steel, { bevel: 0.006 }), 0, top + 0.02, z)));
        a.addSocket(z === zSea ? 'relSisiLaut' : 'relSisiDarat', R, 0, top + 0.1, z);
      }
    }

    // Bollard di bibir dermaga & fender di muka dinding (berselang)
    const fenders = [];
    let bi = 0;
    for (let x = -L / 2 + p.jarakBollard / 2; x < L / 2; x += p.jarakBollard) {
      const b = buildBollard({ tipe: 'Tee', kapasitas: '100 t' });
      b.group.position.set(x, top, D / 2 - 0.9);
      R.add(b.group);
      a.addSocket(`bollard_${bi}`, R, x, top + b.neckY, D / 2 - 0.9);

      const fx = x + p.jarakBollard / 2;
      if (fx < L / 2 - 1.5) {
        const f = buildFender({ ukuran: 1 });
        f.group.position.set(fx, top - 1.5, D / 2);
        R.add(f.group);
        fenders.push(f);
        a.addSocket(`fender_${bi}`, f.group, 0, 0, f.depth);
      }
      bi++;
    }

    // Tangga di muka dinding (di antara fender)
    if (p.tangga) {
      for (let x = -L / 2 + 3; x < L / 2 - 2; x += 30) {
        const lad = ladder(0.45, top + 1.5, M.safetyYel);
        lad.position.set(x, -1.5, D / 2 + 0.12);
        lad.name = 'tangga';
        R.add(lad);
        // ceruk tangga
        R.add(nm('cerukTangga', at(rbox(0.9, copeH, 0.05, M.concreteDk, { bevel: 0.01 }), x, top - copeH / 2, D / 2 + 0.005)));
      }
    }

    // Daratan di belakang dermaga (konteks)
    R.add(nm('daratan (konteks)', at(rbox(L, top - seabed, 40, M.concreteDk, { bevel: 0.05 }), 0, (top + seabed) / 2, -D / 2 - 20)));
    R.add(nm('aspalDarat (konteks)', at(rbox(L, 0.05, 40, M.asphalt, { bevel: 0 }), 0, top + 0.02, -D / 2 - 20)));

    shadowAll(R);
    a.focus = new THREE.Box3().setFromObject(R); // kamera membingkai dermaga, bukan laut
    a.focus.min.y = -2;
    a.hideGround = true; // laut menggantikan lantai viewer

    // Laut sampai cakrawala + dasar laut
    const water = new THREE.Mesh(new THREE.CircleGeometry(600, 96), M.water);
    water.rotation.x = -Math.PI / 2;
    water.receiveShadow = true;
    water.name = 'air laut';
    R.add(water);
    const bed = new THREE.Mesh(new THREE.CircleGeometry(600, 64), new THREE.MeshStandardMaterial({ color: 0x4f6f6a, roughness: 1 }));
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = seabed;
    bed.name = 'dasarLaut';
    R.add(bed);

    a.addJoint('pasang', { type: 'fn', min: -1.2, max: 1.2, unit: 'm', apply: (v) => (water.position.y = v) });

    // Gelombang kecil di permukaan air (selalu jalan)
    a.onUpdate((time) => {
      water.position.y = a.get('pasang') + Math.sin(time * 1.3) * 0.04;
    });

    // Demo: pasang naik-turun + fender bergantian tertekan seolah kapal merapat
    a.demoDuration = 10;
    a.demo = (t) => {
      a.set('pasang', -1 + 2 * pingpong(t));
      fenders.forEach((f, i) => {
        const ph = (t * 2 + i * 0.15) % 1;
        f.setCompression(0.5 * Math.max(0, Math.sin(ph * Math.PI * 2)) ** 2);
      });
    };
    a.onReset = () => fenders.forEach((f) => f.setCompression(0));
    return a;
  },
};
