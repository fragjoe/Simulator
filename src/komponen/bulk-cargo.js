// Komponen pakai ulang: Volume Material Curah Kering Terklip Wadah (Container-Clipped Bulk Volume, R-BULK-01).
// Prinsip (HISTORI §23-24 & curah-kering.md 📐):
// - Tidak memakai physics engine benda kaku; menggunakan grid heightfield deterministik + angle of repose (default 27° gandum/jagung).
// - Wadah mendefinisikan profil rongga dalamnya: { height, xHalf(y), zHalf(y), yCeiling(x, z), yFloor?(x, z) }.
// - Setiap vertex permukaan atas otomatis di-klip ke batas dinding samping/ujung (xHalf(y), zHalf(y)) dan langit-langit miring (yCeiling),
//   sehingga 0 celah ke dinding oktagonal/corong dan 0 tembus ke lower bulkhead stool dari kosong (0) sampai penuh (1).
// - Mendukung kawah kerukan opsional (dimples: [{ x, z, radius, depth }]) untuk skenario bongkar grab / ship unloader nanti.
import * as THREE from 'three';

const DEG2RAD = Math.PI / 180;
const _point = new THREE.Vector3();

/**
 * Buat mesh volume curah kering dinamis yang mengikuti bentuk rongga wadahnya.
 * Koordinat lokal mesh: x ∈ [-xHalf, +xHalf], z ∈ [-zHalf, +zHalf], y = 0 di dasar lantai wadah.
 *
 * @param {object} opts
 * @param {object} opts.cavity - { height, xHalf(y), zHalf(y), yCeiling(x, z), yFloor?(x, z) }
 * @param {THREE.Material} opts.material
 * @param {string} [opts.name='grainCargoPile']
 * @param {number} [opts.angleOfReposeDeg=27] - sudut lereng curah (📐 27° gandum/jagung)
 * @param {number} [opts.nx=12] - resolusi grid sumbu X
 * @param {number} [opts.nz=12] - resolusi grid sumbu Z
 * @param {number} [opts.uvScale=3.0] - skala UV meter untuk tekstur prosedural
 */
export function createBulkCargoVolume({
  cavity,
  material,
  name = 'grainCargoPile',
  angleOfReposeDeg = 27,
  nx = 10,
  nz = 10,
  uvScale = 3.0,
}) {
  const tanRepose = Math.tan(angleOfReposeDeg * DEG2RAD);
  const cols = nx + 1;
  const rows = nz + 1;
  const topVertCount = cols * rows;

  // Perimeter untuk skirt penutup sisi (menghubungkan tepi permukaan atas ke lantai agar selalu padat bila dilihat miring)
  const perimCount = 2 * (nx + nz);
  const totalVerts = topVertCount + perimCount * 2;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = [];

  // Indeks permukaan atas (+Y normal: (i, j) -> (i, j+1) -> (i+1, j+1) -> (i+1, j))
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = (j + 1) * cols + i + 1;
      const d = (j + 1) * cols + i;
      indices.push(a, d, c, a, c, b);
    }
  }

  // Indeks urutan keliling (counter-clockwise dilihat dari atas: -Z -> +X -> +Z -> -X)
  const perimIdx = [];
  for (let i = 0; i < nx; i++) perimIdx.push(i); // tepi j = 0 (z = -zHalf)
  for (let j = 0; j < nz; j++) perimIdx.push(j * cols + nx); // tepi i = nx (x = +xHalf)
  for (let i = nx; i > 0; i--) perimIdx.push(nz * cols + i); // tepi j = nz (z = +zHalf)
  for (let j = nz; j > 0; j--) perimIdx.push(j * cols); // tepi i = 0 (x = -xHalf)

  const skirtTopStart = topVertCount;
  const skirtBotStart = topVertCount + perimCount;
  for (let k = 0; k < perimCount; k++) {
    const kNext = (k + 1) % perimCount;
    const t0 = skirtTopStart + k;
    const t1 = skirtTopStart + kNext;
    const b0 = skirtBotStart + k;
    const b1 = skirtBotStart + kNext;
    // Normal menghadap keluar wadah
    indices.push(t0, b0, b1, t0, b1, t1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const yFloorFn = cavity.yFloor ?? (() => 0);
  const H = cavity.height;
  // Estimasi tinggi punuk alami pada sudut repose di tengah rongga (maks ~2,2 m agar proporsional di palka lebar)
  const midHalfSpan = Math.min(cavity.xHalf(H * 0.5), cavity.zHalf(H * 0.5));
  const maxNaturalRidge = Math.min(2.35, midHalfSpan * tanRepose * 0.58);

  const setLevel = (level, dimples = null) => {
    const v = THREE.MathUtils.clamp(level, 0, 1);
    const show = v > 0.012;
    mesh.visible = show;
    if (!show) return;

    // Kurva tinggi dasar tepi & tinggi punuk:
    // - v kecil (0..0.18): gundukan mulai tumbuh di tengah lalu cepat menyebar ke dinding wadah
    // - v menengah (0.18..0.85): permukaan naik merata dengan punuk alami sudut repose
    // - v penuh (0.85..1.0): punuk naik hingga menyentuh langit-langit miring topside wing tank & sedikit di bawah coaming
    const baseHeight = THREE.MathUtils.lerp(0.06, H - 0.12, Math.pow(v, 0.94));
    const ridgeH = maxNaturalRidge * Math.sin(Math.min(1, v / 0.25) * Math.PI * 0.5) * THREE.MathUtils.lerp(1.0, 0.72, Math.max(0, (v - 0.78) / 0.22));
    // Tepi luar sedikit turun di bawah puncak sesuai angle of repose, tetapi tidak boleh turun di bawah lantai!
    const yEdgeTarget = Math.max(0.03, baseHeight - ridgeH * 0.62);
    const yPeakTarget = Math.min(H - 0.08, yEdgeTarget + ridgeH);

    const posAttr = geo.attributes.position;
    const uvAttr = geo.attributes.uv;

    // 1. Evaluasi setiap titik grid permukaan atas dengan 2 iterasi fixed-point agar tepi 100% menempel ke dinding miring wadah!
    for (let j = 0; j < rows; j++) {
      const sv = (j / nz) * 2 - 1; // -1 .. +1
      for (let i = 0; i < cols; i++) {
        const su = (i / nx) * 2 - 1; // -1 .. +1
        const idx = j * cols + i;

        // Estimasi awal tinggi di (su, sv)
        const rNorm = Math.hypot(su * 0.88, sv); // sedikit memanjang mengikuti palka
        const coneDrop = Math.min(1, rNorm) * ridgeH;
        // Haluskan puncak punuk (puncak tumpukan biji agak membulat, bukan jarum tajam!)
        const smoothCone = ridgeH * (1 - Math.pow(Math.min(1, rNorm), 1.35));
        let y = Math.max(0.03, yEdgeTarget + smoothCone * 0.92 + (ridgeH - coneDrop) * 0.08);
        let x = 0;
        let z = 0;

        for (let iter = 0; iter < 2; iter++) {
          const xh = Math.max(0.1, cavity.xHalf(y));
          const zh = Math.max(0.1, cavity.zHalf(y));
          x = su * xh;
          z = sv * zh;

          // Evaluasi ulang punuk terhadap jarak nyata ke pusat (angle of repose 27° 📐)
          const dX = Math.max(0, Math.abs(x) - xh * 0.22);
          const dZ = Math.max(0, Math.abs(z) - zh * 0.14);
          const dEff = Math.hypot(dX * 0.78, dZ);
          let ySurf = yPeakTarget - dEff * tanRepose * 0.56;
          // Sedikit undulasi deterministik super halus (tanpa Math.random) agar tidak terasa seperti piramida kaku
          ySurf += Math.cos(su * Math.PI * 1.5) * Math.cos(sv * Math.PI * 1.5) * 0.06 * Math.min(1, v * 3);

          // Kawah kerukan grab / ship unloader (opsional untuk adegan bongkar nanti)
          if (dimples && dimples.length) {
            for (const dm of dimples) {
              const dist = Math.hypot(x - dm.x, z - dm.z);
              if (dist < dm.radius) {
                const k = 1 - dist / dm.radius;
                ySurf -= dm.depth * k * k * (3 - 2 * k);
              }
            }
          }

          const yMin = yFloorFn(x, z) + 0.02;
          const yMax = cavity.yCeiling(x, z);
          y = THREE.MathUtils.clamp(ySurf, yMin, yMax);
        }

        // Hitung ulang (x, z) final pada y ter-klip agar vertex tepi (|su|=1 atau |sv|=1) 0 celah ke dinding wadah!
        const xhFinal = Math.max(0.1, cavity.xHalf(y));
        const zhFinal = Math.max(0.1, cavity.zHalf(y));
        x = su * xhFinal;
        z = sv * zhFinal;

        posAttr.setXYZ(idx, x, y, z);
        uvAttr.setXY(idx, x / uvScale, z / uvScale);
      }
    }

    // 2. Perbarui skirt sisi luar (menutup ruang dari tepi permukaan atas turun ke alas wadah)
    for (let k = 0; k < perimCount; k++) {
      const src = perimIdx[k];
      const tx = posAttr.getX(src);
      const ty = posAttr.getY(src);
      const tz = posAttr.getZ(src);

      const tIdx = skirtTopStart + k;
      const bIdx = skirtBotStart + k;
      posAttr.setXYZ(tIdx, tx, ty, tz);
      uvAttr.setXY(tIdx, (tx + tz) / uvScale, ty / uvScale);

      // Titik bawah skirt diproyeksikan ke batas alas pada y = 0.02 agar tidak keluar dari lereng hopper/stool!
      const xh0 = Math.max(0.1, cavity.xHalf(0.02));
      const zh0 = Math.max(0.1, cavity.zHalf(0.02));
      const bx = THREE.MathUtils.clamp(tx, -xh0, xh0);
      const bz = THREE.MathUtils.clamp(tz, -zh0, zh0);
      posAttr.setXYZ(bIdx, bx, 0.02, bz);
      uvAttr.setXY(bIdx, (bx + bz) / uvScale, 0.02 / uvScale);
    }

    posAttr.needsUpdate = true;
    uvAttr.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  };

  // Inisialisasi awal di level 0.85 agar bounding box langsung valid
  setLevel(0.85);

  /** Tinggi permukaan biji (lokal mesh) di titik (x, z); kosong = lantai wadah. Dipakai ujung aliran biji (§202). */
  const heightAt = (x, z) => {
    if (!mesh.visible) return yFloorFn(x, z);
    const pos = geo.attributes.position;
    let y = pos.getY((nz >> 1) * cols + (nx >> 1));
    for (let iter = 0; iter < 2; iter++) {
      const gx = THREE.MathUtils.clamp((x / Math.max(0.1, cavity.xHalf(y)) + 1) / 2, 0, 1) * nx;
      const gz = THREE.MathUtils.clamp((z / Math.max(0.1, cavity.zHalf(y)) + 1) / 2, 0, 1) * nz;
      const i = Math.min(nx - 1, Math.floor(gx)); const j = Math.min(nz - 1, Math.floor(gz));
      const at = (a, b) => pos.getY(b * cols + a);
      y = THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(i, j), at(i + 1, j), gx - i), THREE.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), gx - i), gz - j);
    }
    return y;
  };

  /** Tinggi dunia permukaan biji tepat di bawah/atas titik dunia p. */
  const surfaceAt = (p) => {
    mesh.updateWorldMatrix(true, false);
    mesh.worldToLocal(_point.copy(p));
    _point.y = heightAt(_point.x, _point.z);
    return mesh.localToWorld(_point).y;
  };

  return { mesh, setLevel, heightAt, surfaceAt };
}
