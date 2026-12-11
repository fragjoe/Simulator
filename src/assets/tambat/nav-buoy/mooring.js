// Rantai jangkar baja berat (catenary stud-link) & blok pemberat beton dasar laut (NB).
// Semua mesh berada dalam koordinat tegak (a.root) sehingga Box3 cepat = presisi (selisih <= 0.02 m).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  lathe,
  at,
  nm,
  arcSeg,
  facets,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

const MAX_LINKS = 110;
const LINK_PITCH = 0.21; // jarak pusat-ke-pusat antar mata rantai (m) 📐 stud-link chain ~Ø28-32mm

// Geometri satu mata rantai stud-link (oval + palang tengah) dengan sumbu panjang di +Y.
function createChainLinkGeo() {
  const wireR = 0.026;
  const halfLen = 0.072; // panjang lurus sisi samping
  const bendR = 0.048;   // jari-jari lengkung ujung
  const geos = [];

  const toNonIndexedClean = (g) => {
    const out = g.index ? g.toNonIndexed() : g;
    if (!out.attributes.normal) out.computeVertexNormals();
    for (const k of Object.keys(out.attributes)) {
      if (k !== 'position' && k !== 'normal') out.deleteAttribute(k);
    }
    return out;
  };

  // 2 sisi lurus vertikal
  for (const sx of [-1, 1]) {
    const side = new THREE.CylinderGeometry(wireR, wireR, halfLen * 2, 8);
    side.translate(sx * bendR, 0, 0);
    geos.push(toNonIndexedClean(side));
  }
  // 2 lengkung setengah lingkaran atas & bawah
  const topArc = new THREE.TorusGeometry(bendR, wireR, 6, 10, Math.PI);
  topArc.translate(0, halfLen, 0);
  geos.push(toNonIndexedClean(topArc));

  const botArc = new THREE.TorusGeometry(bendR, wireR, 6, 10, Math.PI);
  botArc.rotateZ(Math.PI);
  botArc.translate(0, -halfLen, 0);
  geos.push(toNonIndexedClean(botArc));

  // Palang stud tengah penguat mata rantai
  const stud = new THREE.CylinderGeometry(wireR * 0.72, wireR * 0.72, bendR * 1.9, 6);
  stud.rotateZ(Math.PI / 2);
  geos.push(toNonIndexedClean(stud));

  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

// Bangun blok pemberat beton trapesium (concrete sinker) dengan alas datar di y = 0 (lokal).
function buildSinkerBlock() {
  const g = new THREE.Group();
  g.name = 'sinkerBlock';
  const sinkerH = 0.65;

  // Tubuh beton piramida terpancung segi-4 (alas 1.60 m, puncak 1.15 m).
  const body = lathe(
    [
      [0.002, 0],
      [1.12, 0],
      [1.13, 0.03],
      [1.12, 0.08],
      [0.82, sinkerH - 0.03],
      [0.80, sinkerH],
      [0.002, sinkerH],
    ],
    M.concrete,
    facets(4)
  );
  body.rotation.y = Math.PI / 4;
  g.add(nm('sinkerBlock', body));

  // Pelat baja dudukan & ring tambat (mooring bail) di puncak blok beton.
  const plate = rbox(0.46, 0.05, 0.46, M.darkSteel, { bevel: 0.01, seg: 1 });
  g.add(nm('sinkerBlock', at(plate, 0, sinkerH + 0.025, 0)));

  const bail = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.026, arcSeg(0.026, 12), arcSeg(0.12, 24), Math.PI),
    M.darkSteel
  );
  bail.castShadow = true;
  bail.receiveShadow = true;
  g.add(nm('sinkerBlock', at(bail, 0, sinkerH + 0.04, 0)));

  // 4 baut angkur baja di sudut pelat puncak.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bolt = cyl(0.022, 0.022, 0.04, M.steel, 8);
      g.add(nm('sinkerBlock', at(bolt, sx * 0.16, sinkerH + 0.06, sz * 0.16)));
    }
  }

  mergeStaticByMaterial(g, 'sinkerBlock', { recursive: true });
  return { group: g, bailY: sinkerH + 0.16 };
}

export function buildMooring(spec, { showSinker = true } = {}) {
  const group = new THREE.Group();
  group.name = 'mooringAssembly';

  const linkGeo = createChainLinkGeo();
  const chainInst = new THREE.InstancedMesh(linkGeo, M.darkSteel, MAX_LINKS);
  chainInst.name = 'mooringChain';
  chainInst.castShadow = true;
  chainInst.receiveShadow = true;
  group.add(chainInst);

  const sinker = buildSinkerBlock();
  sinker.group.visible = showSinker;
  group.add(sinker.group);

  // Offset horizontal kecil blok pemberat agar rantai membentuk lengkungan catenary alami ❓
  const sinkerOffX = 1.15;
  const sinkerOffZ = 0.35;

  const upVec = new THREE.Vector3(0, 1, 0);
  const dummy = new THREE.Object3D();
  const ptA = new THREE.Vector3();
  const ptB = new THREE.Vector3();
  const tang = new THREE.Vector3();
  const qAlign = new THREE.Quaternion();
  const qTwist = new THREE.Quaternion();

  function updateChain(eyePos, depth) {
    const d = Math.max(4, Math.min(18, depth));
    sinker.group.position.set(sinkerOffX, -d, sinkerOffZ);

    const topP = eyePos.clone();
    const botY = showSinker ? -d + sinker.bailY : -d + 0.08;
    const botP = new THREE.Vector3(sinkerOffX, botY, sinkerOffZ);

    // Kurva catenary 5 titik kontrol dari mata tambat atas hingga blok pemberat dasar.
    const drop = Math.max(0.8, topP.y - botP.y);
    const pts = [];
    const ctrlN = 6;
    for (let i = 0; i <= ctrlN; i++) {
      const s = i / ctrlN;
      // Bagian atas cenderung turun curam, lalu melengkung halus mendekati dasar laut.
      const sx = THREE.MathUtils.lerp(topP.x, botP.x, Math.pow(s, 1.55));
      const sz = THREE.MathUtils.lerp(topP.z, botP.z, Math.pow(s, 1.55));
      // Kenduran catenary ke bawah (tidak pernah menembus bawah dasar laut)
      const sag = Math.sin(s * Math.PI) * Math.min(0.65, drop * 0.085);
      const sy = Math.max(botY, THREE.MathUtils.lerp(topP.y, botP.y, Math.pow(s, 0.85)) - sag);
      pts.push(new THREE.Vector3(sx, sy, sz));
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const totalLen = curve.getLength();
    const count = Math.max(4, Math.min(MAX_LINKS, Math.round(totalLen / LINK_PITCH)));
    chainInst.count = count;

    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const u0 = Math.max(0, u - 0.01);
      const u1 = Math.min(1, u + 0.01);
      curve.getPoint(u, dummy.position);
      curve.getPoint(u0, ptA);
      curve.getPoint(u1, ptB);
      tang.subVectors(ptB, ptA);
      if (tang.lengthSq() < 1e-8) tang.set(0, -1, 0);
      else tang.normalize();

      qAlign.setFromUnitVectors(upVec, tang);
      // Setiap mata rantai diputar 90° berselang-seling seperti rantai baja asli.
      qTwist.setFromAxisAngle(upVec, (i % 2) * (Math.PI / 2));
      dummy.quaternion.copy(qAlign).multiply(qTwist);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chainInst.setMatrixAt(i, dummy.matrix);
    }

    chainInst.instanceMatrix.needsUpdate = true;
    chainInst.computeBoundingBox();
    chainInst.computeBoundingSphere();
  }

  return {
    group,
    sinkerGroup: sinker.group,
    updateChain,
  };
}
