/* ============================================================================
 * KARTU ASET — Segmen Dermaga (Deck-on-Pile Quay)
 * ----------------------------------------------------------------------------
 * Kode QC   : D
 * Kategori  : infrastruktur/quay
 * Sumber    : 📐 gauge rel crane STS 30,48 m (100 ft); ❓ tinggi deck 3,5 m,
 *             dasar laut -14 m, jarak tiang pancang 5 m
 * Orientasi : panjang sepanjang X, sisi laut menghadap +Z, darat di -Z,
 *             muka air rata-rata di y = 0
 * Parameter : length (20..120 m), width (20..60 m), bollardSpacing (10..30 m),
 *             craneRail, ladder
 * Joint     : tide (pasang surut -1,2..+1,2 m)
 * Socket    : bollard_N, fender_N, seaRail, landRail
 * Pakai ulang: buildBollard (B), buildFender (F), createLadder, addSea
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M } from '../../../core/materials.js';
import { rbox, cyl, at, nm, canvasTexture, shadowAll } from '../../../core/helpers.js';
import { pingpong } from '../../../core/anim.js';
import { createLadder } from '../../../komponen/ladder.js';
import { addSea } from '../../../komponen/sea.js';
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
  code: 'D',
  icon: 'building-bridge-2',
  label: 'Segmen dermaga',
  presets: {
    'Dermaga 40m + Rel': { length: 40, width: 40, bollardSpacing: 15, craneRail: true, ladder: true },
    'Dermaga 80m + Rel': { length: 80, width: 45, bollardSpacing: 20, craneRail: true, ladder: true },
    'Dermaga Kecil 25m': { length: 25, width: 25, bollardSpacing: 12, craneRail: false, ladder: true },
  },
  params: {
    length: { label: 'Panjang (m)', value: 40, min: 20, max: 120, step: 5 },
    width: { label: 'Lebar (m)', value: 40, min: 20, max: 60, step: 5 },
    bollardSpacing: { label: 'Jarak bollard (m)', value: 15, min: 10, max: 30, step: 1 },
    craneRail: { label: 'Rel crane', value: true },
    ladder: { label: 'Tangga dinding', value: true },
  },
  labels: {
    deckSlab: 'Lantai deck',
    copeBeam: 'Balok tepi',
    safetyStripe: 'Pita keselamatan',
    crossBeam: 'Balok melintang',
    pile: 'Tiang pancang',
    laneMarking: 'Marka jalur',
    railGroove: 'Alur rel',
    railHead: 'Kepala rel',
    railFoot: 'Kaki rel',
    ladder: 'Tangga',
    ladderRail: 'Tiang tangga',
    ladderRung: 'Anak tangga',
    ladderRecess: 'Ceruk tangga',
    landContext: 'Daratan (konteks)',
    asphaltContext: 'Aspal darat (konteks)',
    seaWater: 'Air laut',
    seaBed: 'Dasar laut',
    bollard: 'Bollard',
    fender: 'Fender',
  },

  create(p) {
    const a = new Asset('quay');
    const R = a.root;
    const L = p.length;
    const D = p.width;
    const top = 3.5; // ❓ asumsi: tinggi lantai dermaga di atas muka air rata-rata (y=0)
    const deckT = 1.0;
    const seabed = -14; // ❓ asumsi: kedalaman kolam

    // Lantai (deck) & balok tepi (cope beam) sisi laut
    R.add(nm('deckSlab', at(rbox(L, deckT, D, M.concrete, { bevel: 0.05 }), 0, top - deckT / 2, 0)));
    const copeH = 2.6;
    R.add(nm('copeBeam', at(rbox(L, copeH, 1.4, M.concrete, { bevel: 0.04 }), 0, top - copeH / 2, D / 2 - 0.7)));

    const stripe = stripeTexture();
    stripe.repeat.set(L / 1.2, 1);
    const st = new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, 0.35), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6 }));
    st.position.set(0, top + 0.03, D / 2 - 0.18);
    st.name = 'safetyStripe';
    R.add(st);

    // Balok melintang & tiang pancang
    const pileStep = 5;
    for (let z = -D / 2 + 2; z <= D / 2 - 1; z += pileStep) {
      R.add(nm('crossBeam', at(rbox(L, 1.0, 1.0, M.concreteDk, { bevel: 0.03 }), 0, top - deckT - 0.5, z)));
      for (let x = -L / 2 + 2.5; x <= L / 2 - 2; x += pileStep) {
        const h = top - deckT - 1 - seabed;
        R.add(nm('pile', at(cyl(0.4, 0.4, h, M.concreteDk, 20), x, seabed + h / 2, z)));
      }
    }

    // Marka jalur putih di apron
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const z of [D / 2 - 4, -D / 2 + 6]) {
      const ln = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.15), lineMat);
      ln.rotation.x = -Math.PI / 2;
      ln.position.set(0, top + 0.002, z);
      ln.name = 'laneMarking';
      R.add(ln);
    }

    // Rel crane STS (gauge 30.48 m) tertanam di lantai
    if (p.craneRail) {
      const gauge = Math.min(30.48, D - 6); // 📐 standar 100 ft = 30,48 m
      const zSea = D / 2 - 2.5;
      for (const z of [zSea, zSea - gauge]) {
        R.add(nm('railGroove', at(rbox(L, 0.02, 0.6, M.asphalt, { bevel: 0 }), 0, top + 0.005, z)));
        R.add(nm('railHead', at(rbox(L, 0.09, 0.08, M.steel, { bevel: 0.01 }), 0, top + 0.05, z)));
        R.add(nm('railFoot', at(rbox(L, 0.03, 0.16, M.steel, { bevel: 0.006 }), 0, top + 0.02, z)));
        a.addSocket(z === zSea ? 'seaRail' : 'landRail', R, 0, top + 0.1, z, { type: 'rail_track' });
      }
    }

    // Bollard di bibir dermaga & fender di muka dinding (berselang)
    const fenders = [];
    let bi = 0;
    for (let x = -L / 2 + p.bollardSpacing / 2; x < L / 2; x += p.bollardSpacing) {
      const b = buildBollard({ type: 'Tee', capacity: '100 t' });
      b.group.position.set(x, top, D / 2 - 0.9);
      R.add(b.group);
      a.addSocket(`bollard_${bi}`, R, x, top + b.neckY, D / 2 - 0.9, { type: 'mooring_line' });

      const fx = x + p.bollardSpacing / 2;
      if (fx < L / 2 - 1.5) {
        const f = buildFender({ scale: 1 });
        f.group.position.set(fx, top - 1.5, D / 2);
        R.add(f.group);
        fenders.push(f);
        a.addSocket(`fender_${bi}`, f.group, 0, 0, f.depth, { type: 'hull_fender' });
      }
      bi++;
    }

    // Tangga di muka dinding
    if (p.ladder) {
      for (let x = -L / 2 + 3; x < L / 2 - 2; x += 30) {
        const lad = createLadder(0.45, top + 1.5, M.safetyYel);
        lad.position.set(x, -1.5, D / 2 + 0.12);
        R.add(lad);
        R.add(nm('ladderRecess', at(rbox(0.9, copeH, 0.05, M.concreteDk, { bevel: 0.01 }), x, top - copeH / 2, D / 2 + 0.005)));
      }
    }

    // Daratan di belakang dermaga (konteks)
    R.add(nm('landContext', at(rbox(L, top - seabed, 40, M.concreteDk, { bevel: 0.05 }), 0, (top + seabed) / 2, -D / 2 - 20)));
    R.add(nm('asphaltContext', at(rbox(L, 0.05, 40, M.asphalt, { bevel: 0 }), 0, top + 0.02, -D / 2 - 20)));

    shadowAll(R);
    a.focus = new THREE.Box3().setFromObject(R);
    a.focus.min.y = -2;
    a.hideGround = true;

    // Laut + dasar laut + joint pasang surut (komponen bersama)
    addSea(a, { seabed, waveSpeed: 1.3, waveAmp: 0.04 });

    a.demoDuration = 10;
    a.demo = (t) => {
      a.set('tide', -1 + 2 * pingpong(t));
      fenders.forEach((f, i) => {
        const ph = (t * 2 + i * 0.15) % 1;
        f.setCompression(0.5 * Math.max(0, Math.sin(ph * Math.PI * 2)) ** 2);
      });
    };
    a.onReset = () => fenders.forEach((f) => f.setCompression(0));
    return a;
  },
};
