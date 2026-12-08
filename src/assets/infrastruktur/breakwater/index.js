/* ============================================================================
 * KARTU ASET — Pemecah Ombak Tumpukan Batu (Rubble Mound Breakwater)
 * ----------------------------------------------------------------------------
 * Kode QC   : P
 * Kategori  : infrastruktur/breakwater
 * Sumber    : ❓ ukuran puncak, lereng, jalan inspeksi, & dinding gelombang
 *             masih perkiraan; 👤 di lapangan puncak sering tanpa dinding beton
 * Orientasi : badan memanjang di sumbu X (pangkal di -X, kepala bulat di +X),
 *             sisi laut +Z, sisi kolam -Z, muka air rata-rata y = 0
 * Parameter : length, depth, crestHeight, crestWidth, slope, armourType,
 *             armourSize, armourDepth, crownWall, roundHead, seed
 * Joint     : tide (pasang surut -1,2..+1,2 m)
 * Socket    : navLight (di kepala), root (sambungan ke daratan)
 * Pakai ulang: createRng, addSea
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M } from '../../../core/materials.js';
import { rbox, extrude, applyBoxUV, at, nm, shadowAll } from '../../../core/helpers.js';
import { createRng } from '../../../core/rng.js';
import { pingpong } from '../../../core/anim.js';
import { addSea } from '../../../komponen/sea.js';
import { buildArmour } from './armour.js';

export default {
  id: 'breakwater',
  code: 'P',
  icon: 'ripple',
  label: 'Pemecah ombak',
  presets: {
    'Batu 60m Tanpa Dinding': {
      length: 60, depth: 8, crestHeight: 4, crestWidth: 5, slope: 1.5,
      armourType: 'batu', armourSize: 1.6, armourDepth: 3, crownWall: false, roundHead: true, seed: 7,
    },
    'Batu 60m + Dinding': {
      length: 60, depth: 8, crestHeight: 4, crestWidth: 5, slope: 1.5,
      armourType: 'batu', armourSize: 1.6, armourDepth: 3, crownWall: true, roundHead: true, seed: 7,
    },
    'Tetrapod 80m': {
      length: 80, depth: 10, crestHeight: 5, crestWidth: 6, slope: 1.5,
      armourType: 'tetrapod', armourSize: 2.0, armourDepth: 4, crownWall: true, roundHead: true, seed: 12,
    },
  },
  params: {
    length: { label: 'Panjang (m)', value: 60, min: 20, max: 150, step: 5 },
    depth: { label: 'Kedalaman (m)', value: 8, min: 4, max: 15, step: 0.5 },
    crestHeight: { label: 'Tinggi puncak (m)', value: 4, min: 2, max: 8, step: 0.5 },
    crestWidth: { label: 'Lebar puncak (m)', value: 5, min: 2, max: 10, step: 0.5 },
    slope: { label: 'Kemiringan (1:m)', value: 1.5, min: 1.25, max: 3, step: 0.25 },
    armourType: { label: 'Jenis armour', value: 'batu', options: ['batu', 'tetrapod'] },
    armourSize: { label: 'Ukuran armour (m)', value: 1.6, min: 0.8, max: 3, step: 0.1 },
    armourDepth: { label: 'Batas bawah armour (m)', value: 3, min: 1, max: 8, step: 0.5 },
    crownWall: { label: 'Dinding puncak', value: false }, // 👤 pengalaman user (§43): banyak breakwater batu tanpa jalan/dinding beton
    roundHead: { label: 'Kepala bulat', value: true },
    seed: { label: 'Seed acak', value: 7, min: 1, max: 99, step: 1 },
  },
  labels: {
    core: 'Inti pemecah ombak',
    coreHead: 'Kepala inti',
    underlayer: 'Lapisan bawah',
    armourRock: 'Batu armour',
    tetrapod: 'Tetrapod',
    crestRoad: 'Jalan puncak',
    headRoad: 'Jalan kepala',
    crownWall: 'Dinding gelombang',
    landContext: 'Daratan (konteks)',
    seaWater: 'Air laut',
    seaBed: 'Dasar laut',
  },

  create(p) {
    const a = new Asset('breakwater');
    const R = a.root;
    const rand = createRng(p.seed);
    const L = p.length;
    const m = p.slope;
    const seabed = -p.depth;
    const crest = p.crestHeight;
    const D = p.armourSize;
    const tetra = p.armourType === 'tetrapod';
    const T = (tetra ? 1.25 : 1.7) * D; // ❓ asumsi tebal lapisan armour
    const slabT = 0.6; // ❓ asumsi tebal jalan puncak
    const wallH = 1.5; // ❓ asumsi tinggi dinding gelombang
    const w = p.crestWidth / 2;
    const yCoreTop = p.crownWall ? crest - slabT : crest - T;
    const yArm = Math.max(seabed + 0.5, -p.armourDepth);
    const sq = Math.sqrt(1 + m * m);

    const zCore = (y) => w + (yCoreTop - y) * m;
    const zOut = (y) => zCore(y) + T * sq;

    // ---------- Inti: profil (z, y) separuh sisi laut, dicerminkan ke sisi kolam ----------
    const half = [
      [zOut(seabed), seabed],
      [zOut(yArm), yArm],
      [zCore(yArm), yArm],
      [zCore(yCoreTop), yCoreTop],
      [0, yCoreTop],
    ];
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x6d675e, roughness: 1, flatShading: true });

    const shape = new THREE.Shape();
    const ring = [...half.slice(0, -1), ...half.slice(0, -1).reverse().map(([z, y]) => [-z, y])];
    ring.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
    shape.closePath();
    const coreGeo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false });
    coreGeo.rotateY(-Math.PI / 2);
    coreGeo.translate(L / 2, 0, 0);
    coreGeo.computeVertexNormals();
    R.add(nm('core', new THREE.Mesh(coreGeo, coreMat)));

    if (p.roundHead) {
      const prof = half.map(([z, y]) => new THREE.Vector2(Math.max(z, 0.001), y));
      const head = new THREE.Mesh(new THREE.LatheGeometry(prof, 40, 0, Math.PI), coreMat);
      head.position.x = L / 2;
      R.add(nm('coreHead', head));
    }

    // ---------- Lapisan bawah & armour (instancing) ----------
    buildArmour(R, { L, m, crest, yArm, D, T, tetra, crownWall: p.crownWall, roundHead: p.roundHead, zOut, rand });

    // ---------- Puncak: jalan inspeksi cor menyatu + dinding gelombang ----------
    // ❓ asumsi (§43): profil jalan inspeksi (tebal 0,6 m, lebar mengikuti puncak inti), bentuk kepala
    // setengah lingkaran cor menyatu, dan dinding gelombang kotak tegak (tinggi 1,5 m, tebal 1,0 m)
    // disimpulkan dari pengetahuan umum sebelum ada foto referensi 1:1.
    if (p.crownWall) {
      const slabW = 2 * zCore(yCoreTop);
      const slabR = slabW / 2;
      // Satu bentuk pelat cor utuh ("stadion" jika kepala bulat) lewat extrude terkompensasi bevel
      // → 0 celah, 0 sisi silinder terbuka, bevel 4 cm seragam di semua tepi luar (§44).
      const roadShape = new THREE.Shape();
      roadShape.moveTo(-L / 2, -slabR);
      roadShape.lineTo(L / 2, -slabR);
      if (p.roundHead) {
        roadShape.absarc(L / 2, 0, slabR, -Math.PI / 2, Math.PI / 2, false);
      } else {
        roadShape.lineTo(L / 2, slabR);
      }
      roadShape.lineTo(-L / 2, slabR);
      roadShape.closePath();

      const road = extrude(roadShape, slabT, M.concrete, { bevel: 0.04, curveSegments: 32, bevelSegments: 2 });
      road.geometry.rotateX(-Math.PI / 2);
      applyBoxUV(road.geometry, 2.0);
      road.position.y = crest - slabT;
      R.add(nm('crestRoad', road));

      const wallT = 1.0; // ❓ asumsi tebal dinding gelombang
      R.add(nm('crownWall', at(rbox(L, wallH, wallT, M.concreteDk, { bevel: 0.05 }), 0, crest + wallH / 2, slabW / 2 - wallT / 2)));
    }

    // Socket
    const headX = L / 2 + (p.roundHead ? 0 : -1);
    a.addSocket('navLight', R, headX, crest, 0, { type: 'nav_aid' });
    a.addSocket('root', R, -L / 2, crest, 0, { type: 'shore_tie' });

    // Daratan di pangkal (konteks)
    const landW = 30;
    const landD = 2 * zOut(seabed) + 20;
    R.add(nm('landContext', at(rbox(landW, crest - 0.5 - seabed, landD, M.concreteDk, { bevel: 0.05 }), -L / 2 - landW / 2, (crest - 0.5 + seabed) / 2, 0)));

    shadowAll(R);
    a.focus = new THREE.Box3().setFromObject(R);
    a.focus.min.x = -L / 2 - 2;
    a.focus.min.y = -2;
    a.hideGround = true;

    // Laut + dasar laut + joint pasang surut (komponen bersama)
    addSea(a, { seabed, waveSpeed: 1.1, waveAmp: 0.06 });

    a.demoDuration = 10;
    a.demo = (t) => a.set('tide', -1.1 + 2.2 * pingpong(t));
    return a;
  },
};
