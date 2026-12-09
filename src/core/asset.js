// Kerangka aset "rig-ready".
// Setiap aset punya:
//   root     → THREE.Group utama (alas di y=0, depan mengikuti konvensi aset: +X atau +Z sesuai profil/spek)
//   joints   → bagian yang bisa digerakkan, dengan batas min/max
//   sockets  → titik sambung untuk aset lain (spreader, tali, chassis, dll.)
//   demo(t)  → gerak looping untuk preview, t = 0..1 satu siklus
import * as THREE from 'three';

const DEG = Math.PI / 180;

export class Asset {
  constructor(name) {
    this.name = name;
    this.root = new THREE.Group();
    this.root.name = name;
    this.joints = {};
    this.sockets = {};
    this.demo = null;
    this.demoDuration = 6; // detik per siklus
    this._updaters = [];
  }

  /**
   * Daftarkan joint.
   * type 'rot'  : obj.rotation[axis] = value (derajat)
   * type 'pos'  : obj.position[axis] = base + value (meter)
   * type 'fn'   : apply(value) dipanggil langsung (untuk gerak khusus, mis. tali)
   *
   * pivots: daftar titik engsel untuk penanda QC, [{ obj, axis, sign }].
   *   obj  = Object3D yang diputar (titik asalnya = titik engsel)
   *   axis = sumbu putar lokal ('x' | 'y' | 'z'), sign = arah putar saat nilai joint naik (+1 / -1)
   *   Joint 'rot' otomatis punya satu pivot. Joint 'fn' yang memutar bagian wajib mengisinya;
   *   joint 'fn' tanpa titik engsel (air pasang, tegangan tali) dibiarkan kosong.
   */
  addJoint(name, { label, group = null, obj = null, type = 'rot', axis = 'y', min = 0, max = 1, value = 0, unit, apply, pivots } = {}) {
    const base = obj ? obj.position[axis] : 0;
    const piv = pivots ?? (type === 'rot' && obj ? [{ obj, axis, sign: 1 }] : []);
    const j = {
      name,
      label: label ?? name,
      group,
      obj,
      type,
      axis,
      min,
      max,
      value,
      base,
      apply,
      pivots: piv,
      unit: unit ?? (type === 'rot' ? '°' : type === 'pos' ? 'm' : ''),
    };
    this.joints[name] = j;
    this.set(name, value);
    return j;
  }

  set(name, v) {
    const j = this.joints[name];
    if (!j) return;
    j.value = THREE.MathUtils.clamp(v, j.min, j.max);
    if (j.type === 'rot') j.obj.rotation[j.axis] = j.value * DEG;
    else if (j.type === 'pos') j.obj.position[j.axis] = j.base + j.value;
    else if (j.apply) j.apply(j.value);
  }

  get(name) {
    return this.joints[name]?.value;
  }

  // Socket = Object3D kosong yang ditempel di bagian aset (opsional: type untuk relasi domain).
  addSocket(name, parent, x = 0, y = 0, z = 0, { type = null } = {}) {
    const s = new THREE.Object3D();
    s.name = `socket:${name}`;
    s.userData.socketType = type;
    s.position.set(x, y, z);
    parent.add(s);
    this.sockets[name] = s;
    return s;
  }

  // Fungsi yang dipanggil tiap frame (mis. propeller berputar terus, air bergerak).
  onUpdate(fn) {
    this._updaters.push(fn);
  }

  update(time, dt) {
    for (const fn of this._updaters) fn(time, dt);
  }

  resetPose() {
    for (const j of Object.values(this.joints)) this.set(j.name, j.min > 0 || j.max < 0 ? j.min : 0);
  }

  dispose() {
    this.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  }
}
