// Visual aliran muatan biji-bijian deterministik (curahan jatuh, butiran InstancedMesh, & kepulan debu).
// Tanpa physics engine, tanpa Math.random() / Date.now(): seluruh posisi dihitung dari (tSec, seed).
import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { clamp01, lerp } from './timeline.js';

const GRAIN_HEX = {
  Gandum: 0xd4a84f, // 📐 pengetahuan/domain/curah-kering.md
  Jagung: 0xe2b63b, // 📐 pengetahuan/domain/curah-kering.md
};

const PARTICLES_PER_STREAM = 96; // ❓ ringan & cukup padat untuk video edukasi
const DUST_PER_STREAM = 18;

class GrainStream {
  constructor(id, { grainMat, dustMat, seed = 101 } = {}) {
    this.id = id;
    this.group = new THREE.Group();
    this.group.name = `grainStream:${id}`;
    this.group.visible = false;

    // Inti curahan berbentuk kerucut tipis (lebar atas lebih sempit daripada bawah)
    const coreGeo = new THREE.CylinderGeometry(0.18, 0.34, 1.0, 10, 1, false);
    this._core = new THREE.Mesh(coreGeo, grainMat);
    this._core.name = `grainCore:${id}`;
    this._core.castShadow = false;
    this.group.add(this._core);

    // Butiran biji jatuh di sekitar inti curahan (InstancedMesh)
    const rng = createRng(seed);
    this._particles = [];
    for (let i = 0; i < PARTICLES_PER_STREAM; i++) {
      this._particles.push({
        phase: rng(),
        ang: rng() * Math.PI * 2,
        rad: 0.12 + rng() * 0.42,
        scale: 0.06 + rng() * 0.09,
        speedMul: 0.8 + rng() * 0.45,
      });
    }
    const pGeo = new THREE.IcosahedronGeometry(1, 0);
    this._pMesh = new THREE.InstancedMesh(pGeo, grainMat, PARTICLES_PER_STREAM);
    this._pMesh.name = `grainDrops:${id}`;
    this._pMesh.frustumCulled = false;
    this.group.add(this._pMesh);

    // Kepulan debu halus di titik jatuh (opsional untuk penuangan grab → eco-hopper)
    this._dust = [];
    for (let i = 0; i < DUST_PER_STREAM; i++) {
      this._dust.push({
        phase: rng(),
        ang: rng() * Math.PI * 2,
        spread: 0.5 + rng() * 1.4,
        rise: 0.6 + rng() * 1.4,
        size: 0.45 + rng() * 0.65,
      });
    }
    const dGeo = new THREE.IcosahedronGeometry(1, 1);
    this._dMesh = new THREE.InstancedMesh(dGeo, dustMat, DUST_PER_STREAM);
    this._dMesh.name = `grainDust:${id}`;
    this._dMesh.frustumCulled = false;
    this._dMesh.visible = false;
    this.group.add(this._dMesh);

    this._dummy = new THREE.Object3D();
    this._dir = new THREE.Vector3();
    this._mid = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
  }

  /**
   * Perbarui curahan dari titik `from` ke `to` pada detik `tSec`.
   * flow: 0..1 (ketebalan & intensitas curahan), dust: 0..1 (kepulan debu di titik jatuh).
   */
  update(from, to, flow, tSec, { radius = 1.0, dust = 0 } = {}) {
    const f = clamp01(flow);
    if (f <= 0.015 || !from || !to) {
      this.group.visible = false;
      return;
    }

    this._dir.subVectors(to, from);
    const len = this._dir.length();
    if (len < 0.15) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    // 1. Inti curahan menyambungkan from -> to
    this._mid.addVectors(from, to).multiplyScalar(0.5);
    this._core.position.copy(this._mid);
    this._core.quaternion.setFromUnitVectors(this._up, this._dir.clone().normalize());
    const rScale = radius * lerp(0.35, 1.0, f);
    this._core.scale.set(rScale, len, rScale);

    // 2. Butiran jatuh bebas deterministik (s = u^1.6 mensimulasikan percepatan gravitasi)
    const rate = Math.max(0.45, 3.2 / Math.sqrt(Math.max(1, len)));
    const count = Math.max(8, Math.round(PARTICLES_PER_STREAM * f));
    this._pMesh.count = count;

    for (let i = 0; i < count; i++) {
      const pt = this._particles[i];
      const u = (pt.phase + tSec * rate * pt.speedMul) % 1;
      const frac = Math.pow(u, 1.55);
      const spread = pt.rad * radius * (0.4 + frac * 1.15);
      const px = lerp(from.x, to.x, frac) + Math.cos(pt.ang + u * 2.5) * spread;
      const py = lerp(from.y, to.y, frac);
      const pz = lerp(from.z, to.z, frac) + Math.sin(pt.ang + u * 2.5) * spread;

      this._dummy.position.set(px, py, pz);
      this._dummy.rotation.set(u * 4, pt.ang, 0);
      const sc = pt.scale * radius * lerp(0.6, 1.05, f);
      this._dummy.scale.set(sc, sc * 1.4, sc);
      this._dummy.updateMatrix();
      this._pMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this._pMesh.instanceMatrix.needsUpdate = true;

    // 3. Kepulan debu halus di sekitar titik jatuh (to)
    const dVal = clamp01(dust) * f;
    if (dVal <= 0.02) {
      this._dMesh.visible = false;
    } else {
      this._dMesh.visible = true;
      for (let i = 0; i < DUST_PER_STREAM; i++) {
        const dp = this._dust[i];
        const u = (dp.phase + tSec * 0.48) % 1;
        const env = Math.sin(u * Math.PI); // membesar lalu memudar halus
        const rad = dp.spread * u * radius;
        this._dummy.position.set(
          to.x + Math.cos(dp.ang) * rad,
          to.y + dp.rise * u,
          to.z + Math.sin(dp.ang) * rad
        );
        this._dummy.rotation.set(0, dp.ang + u, 0);
        const sc = dp.size * env * dVal * radius;
        this._dummy.scale.set(sc, sc * 0.72, sc);
        this._dummy.updateMatrix();
        this._dMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this._dMesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this._core.geometry.dispose();
    this._pMesh.geometry.dispose();
    this._dMesh.geometry.dispose();
  }
}

export class CargoFlowController {
  constructor({ cargoType = 'Gandum', seed = 202 } = {}) {
    this.root = new THREE.Group();
    this.root.name = 'scenarioCargoFlows';
    this._seed = seed;
    this._streams = new Map();

    this._grainMat = new THREE.MeshStandardMaterial({
      color: GRAIN_HEX[cargoType] ?? GRAIN_HEX.Gandum,
      roughness: 0.9,
      metalness: 0.0,
    });
    this._dustMat = new THREE.MeshStandardMaterial({
      color: 0xe6dcc4,
      roughness: 1.0,
      metalness: 0.0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
  }

  setCargoType(cargoType) {
    this._grainMat.color.setHex(GRAIN_HEX[cargoType] ?? GRAIN_HEX.Gandum);
  }

  _ensure(id) {
    let s = this._streams.get(id);
    if (!s) {
      s = new GrainStream(id, {
        grainMat: this._grainMat,
        dustMat: this._dustMat,
        seed: this._seed + this._streams.size * 37,
      });
      this._streams.set(id, s);
      this.root.add(s.group);
    }
    return s;
  }

  /**
   * Sembunyikan semua curahan terlebih dahulu sebelum evaluasi frame baru.
   */
  resetFrame() {
    for (const s of this._streams.values()) s.group.visible = false;
  }

  /**
   * Aktifkan/perbarui satu curahan biji dari `from` (THREE.Vector3) ke `to` (THREE.Vector3).
   */
  setStream(id, from, to, flow, tSec, opts = {}) {
    const s = this._ensure(id);
    s.update(from, to, flow, tSec, opts);
  }

  dispose() {
    for (const s of this._streams.values()) s.dispose();
    this._streams.clear();
    this._grainMat.dispose();
    this._dustMat.dispose();
  }
}
