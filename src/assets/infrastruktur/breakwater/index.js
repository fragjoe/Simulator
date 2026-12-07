// Pemecah ombak tipe tumpukan batu (rubble mound breakwater).
// Badan memanjang di sumbu X (pangkal menempel daratan di -X, kepala bulat di +X).
// Sisi laut (datang ombak) menghadap +Z, sisi kolam pelabuhan -Z. Muka air rata-rata y = 0.
//
// Susunan (dari dalam ke luar):
//   inti       → sweep profil trapesium (badan) + lathe setengah putaran (kepala)
//   lapisan bawah → batu kecil, low-poly, hanya terlihat dari celah
//   armour     → batu besar atau tetrapod, instancing, posisi/rotasi/ukuran diacak dengan seed
//   puncak     → jalan inspeksi beton + dinding gelombang (crown wall) di sisi laut
// Armour hanya dipasang sampai beberapa meter di bawah air (yang terlihat kamera);
// di bawahnya inti melebar sampai dasar laut.
//
// Joint : pasang (tinggi muka air, m).
// Socket: lampuNavigasi (di kepala), pangkal (sambungan ke daratan).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Asset } from '../../../core/asset.js';
import { M } from '../../../core/materials.js';
import { rbox, at, nm, shadowAll } from '../../../core/helpers.js';
import { pingpong } from '../../../core/anim.js';

// Angka acak dengan seed: hasil selalu sama untuk seed yang sama (penting untuk render ulang).
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Bentuk batu: bola ikosahedron yang permukaannya diacak lalu dipipihkan.
// Acakan dihitung dari posisi titik, jadi titik yang berimpit bergeser sama (tidak retak).
function rockGeometry(variant, detail) {
  const g = new THREE.IcosahedronGeometry(0.5, detail);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const k = variant * 12.9898 + 1.7;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const h = Math.sin(v.x * 7.1 * k + v.y * 3.3 + v.z * 5.7 * k) * 43758.5453;
    const n = h - Math.floor(h); // 0..1
    v.multiplyScalar(1 + (n - 0.5) * 0.38);
    pos.setXYZ(i, v.x, v.y * 0.72, v.z * 0.9);
  }
  g.computeVertexNormals();
  return g;
}

// Tetrapod: empat kaki kerucut terpancung dari satu pusat, arah kaki = sudut tetrahedron.
function tetrapodGeometry() {
  const dirs = [
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0.9428, -0.3333, 0),
    new THREE.Vector3(-0.4714, -0.3333, 0.8165),
    new THREE.Vector3(-0.4714, -0.3333, -0.8165),
  ];
  const legLen = 0.5;
  const parts = dirs.map((d) => {
    const leg = new THREE.CylinderGeometry(0.11, 0.2, legLen, 7, 1);
    leg.translate(0, legLen / 2, 0);
    leg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
    return leg;
  });
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}

export default {
  id: 'breakwater',
  code: 'P', // kode singkat untuk QC di chat (Pemecah ombak)
  icon: 'ripple',
  label: 'Pemecah ombak',
  params: {
    panjang: { value: 60, min: 20, max: 150, step: 5 },
    kedalaman: { value: 8, min: 4, max: 15, step: 0.5 },
    tinggiPuncak: { value: 4, min: 2, max: 8, step: 0.5 },
    lebarPuncak: { value: 5, min: 2, max: 10, step: 0.5 },
    kemiringan: { value: 1.5, min: 1.25, max: 3, step: 0.25 },
    armour: { value: 'batu', options: ['batu', 'tetrapod'] },
    ukuranArmour: { value: 1.6, min: 0.8, max: 3, step: 0.1 },
    armourSampai: { value: 3, min: 1, max: 8, step: 0.5 },
    dindingPuncak: { value: true },
    kepalaBulat: { value: true },
    seed: { value: 7, min: 1, max: 99, step: 1 },
  },

  create(p) {
    const a = new Asset('Pemecah ombak');
    const R = a.root;
    const rand = rng(p.seed);
    const L = p.panjang;
    const m = p.kemiringan; // lereng 1 : m (tegak : datar)
    const seabed = -p.kedalaman;
    const crest = p.tinggiPuncak;
    const D = p.ukuranArmour;
    const tetra = p.armour === 'tetrapod';
    const T = (tetra ? 1.25 : 1.7) * D; // tebal lapisan armour (tegak lurus lereng)
    const slabT = 0.6;
    const wallH = 1.5;
    const w = p.lebarPuncak / 2; // setengah lebar puncak inti
    const yCoreTop = p.dindingPuncak ? crest - slabT : crest - T;
    const yArm = Math.max(seabed + 0.5, -p.armourSampai); // batas bawah armour
    const sq = Math.sqrt(1 + m * m);

    // Jarak horizontal dari sumbu ke muka lereng pada ketinggian y
    const zCore = (y) => w + (yCoreTop - y) * m;
    const zOut = (y) => zCore(y) + T * sq; // selubung luar armour

    // ---------- Inti: profil (z, y) separuh sisi laut, dicerminkan ke sisi kolam ----------
    const half = [
      [zOut(seabed), seabed], // kaki (toe) di dasar laut
      [zOut(yArm), yArm], // naik di selubung luar sampai batas bawah armour
      [zCore(yArm), yArm], // teras kecil: tempat duduk batu armour terbawah
      [zCore(yCoreTop), yCoreTop], // lereng inti
      [0, yCoreTop],
    ];
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x6d675e, roughness: 1, flatShading: true });

    const shape = new THREE.Shape();
    const ring = [...half.slice(0, -1), ...half.slice(0, -1).reverse().map(([z, y]) => [-z, y])];
    ring.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
    shape.closePath();
    // Sweep lurus sepanjang X: extrude ke +Z lalu diputar supaya arah tarik = sumbu X.
    const coreGeo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false });
    // Putar -90° di sumbu Y: profil x → z (sisi laut tetap +Z), tarikan → -X.
    // Hanya rotasi, tanpa cermin (scale -1), supaya arah muka segitiga tidak terbalik.
    coreGeo.rotateY(-Math.PI / 2);
    coreGeo.translate(L / 2, 0, 0);
    coreGeo.computeVertexNormals();
    R.add(nm('inti', new THREE.Mesh(coreGeo, coreMat)));

    if (p.kepalaBulat) {
      // Kepala: profil yang sama diputar setengah lingkaran (lathe) menghadap +X
      // urutan titik dari kaki (bawah) ke pusat puncak: muka segitiga menghadap keluar
      const prof = half.map(([z, y]) => new THREE.Vector2(Math.max(z, 0.001), y));
      const head = new THREE.Mesh(new THREE.LatheGeometry(prof, 40, 0, Math.PI), coreMat);
      head.position.x = L / 2;
      R.add(nm('kepalaInti', head));
    }

    // ---------- Penempatan armour sepanjang selubung luar ----------
    // Jalur profil (sisi laut → puncak → sisi kolam), tiap ruas membawa normal luarnya.
    const segs = [];
    const nSea = new THREE.Vector2(1, m).normalize(); // (z, y)
    segs.push({ a: [zOut(yArm), yArm], b: [zOut(crest), crest], n: nSea });
    if (!p.dindingPuncak) segs.push({ a: [zOut(crest), crest], b: [-zOut(crest), crest], n: new THREE.Vector2(0, 1) });
    segs.push({ a: [-zOut(crest), crest], b: [-zOut(yArm), yArm], n: new THREE.Vector2(-1, m).normalize() });

    const step = D * (tetra ? 0.95 : 0.88);
    const outer = []; // { pos, size } lapisan luar
    const inner = []; // lapisan bawah (batu kecil)

    function placeAlong(seg, cb) {
      const [az, ay] = seg.a;
      const [bz, by] = seg.b;
      const len = Math.hypot(bz - az, by - ay);
      const n = Math.max(1, Math.round(len / step));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        cb(az + (bz - az) * t, ay + (by - ay) * t, seg.n, i);
      }
    }

    // Badan lurus
    const cols = Math.max(1, Math.round(L / step));
    for (const seg of segs) {
      placeAlong(seg, (z, y, n, row) => {
        for (let c = 0; c < cols; c++) {
          const x = -L / 2 + (c + 0.5 + (row % 2) * 0.5) * (L / cols);
          if (x > L / 2) continue;
          const j = () => (rand() - 0.5) * step * 0.35;
          // pusat batu sedikit tenggelam ke selubung supaya bertumpu, tidak melayang
          const d1 = D * 0.42;
          outer.push({ x: x + j(), y: y - n.y * d1 + j() * 0.4, z: z - n.x * d1 + j() * 0.5 });
          const d2 = T * 0.78;
          inner.push({ x: x + step * 0.5 + j(), y: y - n.y * d2, z: z - n.x * d2 });
        }
      });
    }

    // Kepala bulat: lereng yang sama diputar mengelilingi ujung (+X), setengah lingkaran
    if (p.kepalaBulat) {
      const headSegs = [{ a: [zOut(yArm), yArm], b: [zOut(crest), crest], n: nSea }];
      if (!p.dindingPuncak) headSegs.push({ a: [zOut(crest), crest], b: [0.01, crest], n: new THREE.Vector2(0, 1) });
      for (const seg of headSegs) {
        placeAlong(seg, (r, y, n, row) => {
          const arc = Math.PI * Math.max(r, 0.5);
          const k = Math.max(1, Math.round(arc / step));
          for (let i = 0; i < k; i++) {
            const phi = ((i + 0.5 + (row % 2) * 0.5) / k) * Math.PI + (rand() - 0.5) * 0.05;
            if (phi > Math.PI) continue;
            const d1 = D * 0.42;
            const rr = r - n.x * d1;
            outer.push({ x: L / 2 + rr * Math.sin(phi), y: y - n.y * d1, z: rr * Math.cos(phi) });
            const rr2 = r - n.x * T * 0.78;
            inner.push({ x: L / 2 + rr2 * Math.sin(phi + 0.5 / k), y: y - n.y * T * 0.78, z: rr2 * Math.cos(phi + 0.5 / k) });
          }
        });
      }
    }

    // ---------- Instancing ----------
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const hiTide = 1.2; // batas pasang tertinggi: di bawahnya batu lebih gelap & kehijauan
    const tint = (y, base, gTint) => {
      const wet = THREE.MathUtils.smoothstep(hiTide + 0.4 - y, 0, 1.2); // 0 kering → 1 basah
      const v = 1 - 0.18 * (rand() - 0.5);
      col.copy(base).multiplyScalar(v * (1 - 0.38 * wet));
      if (gTint) col.lerp(new THREE.Color(0x4d5a3e), 0.28 * wet);
      return col;
    };

    function scatter(name, list, geos, mat, sizeOf, base, gTint) {
      const buckets = geos.map(() => []);
      list.forEach((it) => buckets[Math.floor(rand() * geos.length)].push(it));
      buckets.forEach((items, gi) => {
        if (!items.length) return;
        const im = new THREE.InstancedMesh(geos[gi], mat, items.length);
        items.forEach((it, i) => {
          const s = sizeOf();
          dummy.position.set(it.x, it.y, it.z);
          dummy.rotation.set(rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2);
          dummy.scale.set(s * (0.9 + rand() * 0.25), s * (0.85 + rand() * 0.3), s * (0.9 + rand() * 0.25));
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
          im.setColorAt(i, tint(it.y, base, gTint));
        });
        im.instanceMatrix.needsUpdate = true;
        im.name = name;
        R.add(im);
      });
    }

    const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true });
    const rockBase = new THREE.Color(0x9a958b);
    // Lapisan bawah: batu lebih kecil, detail rendah (hanya terlihat dari celah) → hemat segitiga
    scatter('lapisanBawah', inner, [0, 1, 2].map((v) => rockGeometry(v + 10, 0)), rockMat, () => D * 0.85, new THREE.Color(0x7d786f), true);
    if (tetra) {
      const tetraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
      scatter('tetrapod', outer, [tetrapodGeometry()], tetraMat, () => D * 1.45, new THREE.Color(0xc9c4b8), true);
    } else {
      scatter('batuArmour', outer, [0, 1, 2, 3].map((v) => rockGeometry(v, 1)), rockMat, () => D * (0.85 + rand() * 0.35), rockBase, true);
    }

    // ---------- Puncak: jalan inspeksi + dinding gelombang ----------
    if (p.dindingPuncak) {
      const slabW = 2 * zCore(yCoreTop);
      R.add(nm('jalanPuncak', at(rbox(L, slabT, slabW, M.concrete, { bevel: 0.04 }), 0, crest - slabT / 2, 0)));
      if (p.kepalaBulat) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(slabW / 2, slabW / 2, slabT, 40, 1, false, 0, Math.PI), M.concrete);
        disc.position.set(L / 2, crest - slabT / 2, 0);
        R.add(nm('jalanKepala', disc));
      }
      const wallT = 1.0;
      R.add(nm('dindingGelombang', at(rbox(L, wallH, wallT, M.concreteDk, { bevel: 0.05 }), 0, crest + wallH / 2, slabW / 2 - wallT / 2)));
    }

    // Socket
    const headX = L / 2 + (p.kepalaBulat ? 0 : -1);
    a.addSocket('lampuNavigasi', R, headX, crest, 0);
    a.addSocket('pangkal', R, -L / 2, crest, 0);

    // Daratan di pangkal (konteks): pemecah ombak menempel ke pantai, tidak melayang
    const landW = 30;
    const landD = 2 * zOut(seabed) + 20;
    R.add(nm('daratan (konteks)', at(rbox(landW, crest - 0.5 - seabed, landD, M.concreteDk, { bevel: 0.05 }), -L / 2 - landW / 2, (crest - 0.5 + seabed) / 2, 0)));

    shadowAll(R);
    a.focus = new THREE.Box3().setFromObject(R);
    a.focus.min.x = -L / 2 - 2; // bingkai: badan pemecah ombak, bukan daratan
    a.focus.min.y = -2;
    a.hideGround = true;

    // Laut + dasar laut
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
    a.onUpdate((time) => {
      water.position.y = a.get('pasang') + Math.sin(time * 1.1) * 0.06;
    });

    // Demo: pasang naik-turun, terlihat zona batu basah tertutup dan terbuka
    a.demoDuration = 10;
    a.demo = (t) => a.set('pasang', -1.1 + 2.2 * pingpong(t));
    return a;
  },
};
