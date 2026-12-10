// Pengendali cuaca hujan deterministik untuk sistem adegan (src/adegan/weather.js).
// - Menggerakkan langit/kabut/cahaya/efek basah lewat world.setWeather(rainIntensity) (atau fallback langsung ke scene).
// - Menampilkan 1.800 garis hujan miring 3D berbasis InstancedMesh yang posisinya dihitung murni dari (tSec, seed).
import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { clamp01, lerp } from './timeline.js';

const RAIN_COUNT = 1800; // ❓ cukup padat secara visual namun ringan (1 draw call)
const BOX_W = 140;       // area hujan mengelilingi fokus kamera (meter)
const BOX_H = 65;
const FALL_SPEED = 24;   // kecepatan jatuh tetes hujan (m/s)
const WIND_X = -3.8;     // tiupan angin ringan sepanjang dermaga
const WIND_Z = -2.2;

export class WeatherController {
  constructor({ seed = 404 } = {}) {
    this.root = new THREE.Group();
    this.root.name = 'scenarioWeather';
    this.rainIntensity = 0;
    this._rng = createRng(seed);

    // Data statis deterministik per tetes hujan (offset awal & panjang relatif)
    this._drops = [];
    for (let i = 0; i < RAIN_COUNT; i++) {
      this._drops.push({
        ox: (this._rng() - 0.5) * BOX_W,
        oy: this._rng() * BOX_H,
        oz: (this._rng() - 0.5) * BOX_W,
        speedMul: 0.85 + this._rng() * 0.35,
        lenMul: 0.75 + this._rng() * 0.55,
      });
    }

    const geo = new THREE.CylinderGeometry(0.012, 0.012, 1.35, 4);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd9e8f5,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this._rainMesh = new THREE.InstancedMesh(geo, mat, RAIN_COUNT);
    this._rainMesh.name = 'rainStreaks';
    this._rainMesh.frustumCulled = false;
    this._rainMesh.visible = false;
    this.root.add(this._rainMesh);

    this._dummy = new THREE.Object3D();
    this._tiltQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(WIND_X, -FALL_SPEED, WIND_Z).normalize()
    );
    this._center = new THREE.Vector3();
    this._clearColor = new THREE.Color(0xcfe1ec);
    this._rainColor = new THREE.Color(0x788794);
    this._tmpColor = new THREE.Color();
  }

  /**
   * Terapkan intensitas hujan (0..1) secara deterministik pada waktu tSec.
   */
  apply(rainIntensity, tSec, { world = null, camera = null, scene = null } = {}) {
    const r = clamp01(rainIntensity ?? 0);
    this.rainIntensity = r;

    // 1. Teruskan ke dunia terminal bila mendukung setWeather() (langit, kabut, matahari, lantai basah)
    if (world && typeof world.setWeather === 'function') {
      world.setWeather(r);
    } else if (scene) {
      this._tmpColor.copy(this._clearColor).lerp(this._rainColor, r);
      if (scene.background?.isColor) scene.background.copy(this._tmpColor);
      if (scene.fog?.color) scene.fog.color.copy(this._tmpColor);
    }

    // 2. Perbarui tetes hujan 3D deterministik di sekitar area pandang kamera
    if (r <= 0.015) {
      this._rainMesh.visible = false;
      return;
    }

    this._rainMesh.visible = true;
    this._rainMesh.material.opacity = lerp(0.05, 0.46, r);

    if (camera) {
      // Pusatkan kotak hujan sedikit di depan kamera agar selalu mengisi layar
      camera.getWorldDirection(this._center).multiplyScalar(32).add(camera.position);
      this._center.y = Math.max(12, Math.min(36, camera.position.y * 0.6 + 8));
    } else {
      this._center.set(0, 18, -20);
    }

    const activeCount = Math.max(1, Math.round(RAIN_COUNT * clamp01(r * 1.15)));
    this._rainMesh.count = activeCount;

    const wrap = (v, span) => ((((v % span) + span) % span) - span * 0.5);
    const halfH = BOX_H * 0.5;

    for (let i = 0; i < activeCount; i++) {
      const d = this._drops[i];
      const travel = tSec * FALL_SPEED * d.speedMul;
      const lx = wrap(d.ox + (WIND_X / FALL_SPEED) * travel, BOX_W);
      const lz = wrap(d.oz + (WIND_Z / FALL_SPEED) * travel, BOX_W);
      const ly = (((d.oy - travel) % BOX_H) + BOX_H) % BOX_H - halfH;

      this._dummy.position.set(this._center.x + lx, this._center.y + ly, this._center.z + lz);
      this._dummy.quaternion.copy(this._tiltQuat);
      this._dummy.scale.set(1, d.lenMul * lerp(0.65, 1.15, r), 1);
      this._dummy.updateMatrix();
      this._rainMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this._rainMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this._rainMesh.geometry.dispose();
    this._rainMesh.material.dispose();
  }
}
