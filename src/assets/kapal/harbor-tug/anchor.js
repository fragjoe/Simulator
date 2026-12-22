// Jangkar Kapal Tunda Pelabuhan ASD (HT), kiri & kanan di belakang ujung fender silinder haluan:
// - anchorPocket: rumah baja di sisi dalam bulwark dengan ceruk miring, jangkar tidak menonjol melewati fender
// - anchor: jangkar Hall rebah di ceruk, batangnya masuk ke pipa jangkar
// - anchorChain: rantai dari pipa, lewat atas roda rantai, turun ke pipa bak rantai di dek
// - anchorWindlass: mesin jangkar kecil di dek (roda rantai, rem, motor)
// ❓ asumsi: REF-037 tidak menunjukkan jangkar; letak, bobot ±270 kg dan mesin terpisah dari winch tarik adalah perkiraan.
import * as THREE from 'three';
import { cyl, lathe, nm, pipeBetween, rbox } from '../../../core/helpers.js';
import { hallAnchor } from '../tugboat/deck.js';
import { ringLathe } from '../tugboat/hull.js';
import { ANCHOR_BAY, bulwarkOuter, edgeNormal } from './bulwark.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

export function buildAnchors(spec, F, mats) {
  const g = new THREE.Group();
  g.name = 'anchorGear';
  const { u, w, y0, y1 } = ANCHOR_BAY;
  const p = bulwarkOuter(spec, F)(u, 0);
  const n = edgeNormal(F, u);
  const slope = Math.atan((F.sheer(u + 0.01) - F.sheer(u - 0.01)) / (0.02 * F.L)); // dek naik ke haluan
  const k = Math.cbrt(270 / 420) * spec.kScale;

  for (const side of [-1, 1]) {
    // Bingkai lokal: Z = keluar kapal, Y = atas, X = sepanjang kapal; titik nol di tepi dek
    const b = new THREE.Group();
    const Z = V(n.x, 0, side * n.z);
    b.position.set(p.x, p.y, side * p.z);
    b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(UP, Z), UP, Z));
    const rise = (x) => x * slope * side; // tepi bukaan ikut miring dek, sisi tegaknya tidak
    const add = (name, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); b.add(nm(name, m)); return m; };
    const plate = (sx, sy, sz, mat) => rbox(sx, sy, sz, mat, { bevel: 0.01, seg: 1 });
    const bar = (name, a, c, r, mat) => b.add(pipeBetween(a, c, r, mat, name));

    // Rumah ceruk: dua sisi, atap, punggung (putih di dek) + pelapis warna lambung di dalam ceruk
    const zIn = -0.92;
    const top = y1 + 0.06;
    const dz = -0.12 - zIn;
    for (const s of [-1, 1]) {
      add('anchorPocket', plate(0.05, top + 0.08, dz, mats.bulwarkIn), s * (w / 2 + 0.035), top / 2 - 0.04, -0.12 - dz / 2);
      add('anchorPocket', plate(0.012, top - y0 + 0.02, dz, mats.hull), s * (w / 2 + 0.004), (y0 + top) / 2 - 0.01, -0.12 - dz / 2);
    }
    add('anchorPocket', plate(w + 0.12, 0.05, dz + 0.02, mats.bulwarkIn), 0, top, -0.12 - dz / 2);
    add('anchorPocket', plate(w + 0.12, top + 0.08, 0.05, mats.bulwarkIn), 0, top / 2 - 0.04, zIn);

    // Alas miring tempat jangkar rebah, dari ambang bukaan sampai sudut atas belakang
    const r0 = V(0, y0 - 0.025, -0.13);
    const r1 = V(0, y1 + 0.02, -0.86);
    const axis = r1.clone().sub(r0).normalize();
    const nrm = V(0, -axis.z, axis.y); // tegak lurus alas, ke luar-atas
    const tilt = Math.atan2(axis.z, axis.y); // putaran sumbu X yang membawa +Y ke arah alas
    const ramp = add('anchorPocket', plate(w + 0.03, r0.distanceTo(r1), 0.03, mats.hull));
    ramp.position.copy(r0).add(r1).multiplyScalar(0.5);
    ramp.rotation.x = tilt;
    // Batang gesek di ambang: rantai dan jangkar meluncur di atasnya
    bar('anchorPocket', V(-w / 2, y0 + 0.02 + rise(-w / 2), -0.05), V(w / 2, y0 + 0.02 + rise(w / 2), -0.05), 0.04, mats.darkSteel);

    // Jangkar rebah; mahkota di bawah, batang masuk pipa
    const a0 = r0.clone().addScaledVector(axis, 0.06).addScaledVector(nrm, 0.13 * k + 0.03);
    const an = hallAnchor({ anchor: mats.black }, k);
    an.traverse((o) => { o.name = 'anchor'; });
    an.position.copy(a0);
    an.rotation.x = tilt;
    b.add(an);
    const on = (d) => a0.clone().addScaledVector(axis, d);
    const zOut = (zIn - 0.10 - a0.z) / axis.z; // pipa keluar 10 cm di belakang punggung rumah
    const pipe = lathe([[0.085, 0], [0.125, 0], [0.125, 0.42], [0.145, 0.44], [0.145, 0.50], [0.085, 0.50]], mats.darkSteel);
    pipe.position.copy(on(zOut - 0.50));
    pipe.quaternion.setFromUnitVectors(UP, axis);
    b.add(nm('anchorPocket', pipe));

    // Mesin jangkar: pelat dasar, dua dudukan, roda rantai, tromol rem, motor
    const yD = 0.02; // dek sedikit naik ke tengah
    const zW = -1.95;
    const yW = yD + 0.52;
    const R = 0.20;
    add('anchorWindlass', plate(1.02, 0.14, 0.62, mats.machinery), 0, yD, zW);
    for (const x of [-0.17, 0.33]) add('anchorWindlass', plate(0.08, 0.60, 0.26, mats.machinery), x, yD + 0.34, zW);
    const lay = (m) => { m.rotation.z = Math.PI / 2; return m; };
    add('anchorWindlass', lay(cyl(0.045, 0.045, 0.62, mats.steel)), 0.09, yW, zW);
    add('anchorWindlass', lay(lathe([[0.04, -0.09], [0.26, -0.09], [R, -0.035], [R, 0.035], [0.26, 0.09], [0.04, 0.09]], mats.darkSteel)), 0, yW, zW);
    add('anchorWindlass', lay(cyl(0.23, 0.23, 0.08, mats.steel)), 0.19, yW, zW);
    add('anchorWindlass', plate(0.24, 0.40, 0.36, mats.machinery), -0.31, yD + 0.27, zW);
    add('anchorWindlass', lay(cyl(0.12, 0.12, 0.12, mats.darkSteel)), -0.47, yD + 0.32, zW);
    bar('anchorWindlass', V(0.19, yD + 0.06, zW - 0.26), V(0.19, yW + 0.30, zW - 0.26), 0.02, mats.darkSteel); // tuas rem
    bar('anchorWindlass', V(0.19, yW, zW - 0.27), V(0.19, yW, zW - 0.20), 0.02, mats.darkSteel);
    const spurl = lathe([[0.08, 0], [0.12, 0], [0.12, 0.16], [0.08, 0.16]], mats.darkSteel); // pipa ke bak rantai
    add('anchorWindlass', spurl, 0, yD + 0.05, zW - R - 0.03);

    // Rantai: pipa → garis singgung atas roda → melingkar ke sisi dalam → turun ke pipa bak rantai
    const Rc = R + 0.035;
    const start = on(1.1 * k);
    const lip = on(zOut + 0.02);
    const dy = lip.y - yW, dL = lip.z - zW;
    const th = Math.atan2(dy, dL) + Math.acos(Rc / Math.hypot(dy, dL)); // sudut titik singgung di roda
    const path = new THREE.CurvePath();
    const rim = (a) => V(0, yW + Rc * Math.sin(a), zW + Rc * Math.cos(a));
    path.add(new THREE.LineCurve3(start, lip));
    path.add(new THREE.LineCurve3(lip, rim(th)));
    const arc = Array.from({ length: 9 }, (_, i) => rim(th + ((Math.PI - th) * i) / 8));
    path.add(new THREE.CatmullRomCurve3(arc));
    path.add(new THREE.LineCurve3(rim(Math.PI), V(0, yD + 0.12, zW - Rc)));
    const [lr, lt] = [0.045, 0.013];
    const link = ringLathe(lr, lt, mats.black, 6);
    link.geometry.scale(1, 1, 1.5);
    const count = Math.floor(path.getLength() / (3 * (lr - lt) + 0.01));
    const flat = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
    for (let i = 0; i <= count; i++) {
      const m = new THREE.Mesh(link.geometry, mats.black);
      m.position.copy(path.getPointAt(i / count));
      m.quaternion.setFromUnitVectors(UP, path.getTangentAt(i / count))
        .multiply(new THREE.Quaternion().setFromAxisAngle(UP, (i % 2) * Math.PI / 2)).multiply(flat);
      b.add(nm('anchorChain', m));
    }
    g.add(b);
  }
  return g;
}
