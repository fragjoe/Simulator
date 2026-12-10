// Pintu masuk utama sistem adegan (src/adegan/index.js).
// Mengekspor daftar skenario (SCENARIOS), sudut cepat (QUICK_VIEWS), dan pemutar deterministik (ScenarioRunner).
import * as THREE from 'three';
import { clamp01, findChapter } from './timeline.js';
import { CargoFlowController } from './cargo-flow.js';
import { CameraDirector, QUICK_VIEWS } from './camera.js';
import { WeatherController } from './weather.js';

import unloading from './skenario/unloading.js';
import loading from './skenario/loading.js';
import rainStop from './skenario/rain-stop.js';

export const SCENARIOS = [unloading, loading, rainStop];
export { QUICK_VIEWS };

export function getScenario(id) {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

export class ScenarioRunner {
  /**
   * @param {object} opts
   * @param {object} opts.world - Objek World dari src/dunia/ (memiliki root, assets, set, getSocketWorldPos, getGroundY, update, setWeather)
   * @param {THREE.Camera} [opts.camera]
   * @param {object} [opts.controls] - OrbitControls
   * @param {THREE.Scene} [opts.scene]
   * @param {string} [opts.cargoType='Gandum']
   * @param {boolean} [opts.autoCamera=true]
   * @param {number} [opts.fixedDt=1/30]
   */
  constructor({
    world,
    camera = null,
    controls = null,
    scene = null,
    cargoType = 'Gandum',
    autoCamera = true,
    fixedDt = 1 / 30,
  } = {}) {
    this.world = world;
    this.camera = camera;
    this.controls = controls;
    this.scene = scene;
    this.autoCamera = autoCamera;
    this.fixedDt = fixedDt;

    this.scenario = null;
    this.time = 0;
    this.rainIntensity = 0;
    this.manualWeather = null; // null = ikuti skenario; angka 0..1 = override manual
    this._currentChapter = null;

    this.root = new THREE.Group();
    this.root.name = 'scenarioEffectsRoot';

    this.cargoFlow = new CargoFlowController({ cargoType, seed: 202 });
    this.weather = new WeatherController({ seed: 404 });
    this.cameraDirector = new CameraDirector();

    this.root.add(this.cargoFlow.root);
    this.root.add(this.weather.root);

    // Tempelkan langsung ke world.root agar otomatis ikut terpasang di scene Viewer
    if (this.world?.root) {
      this.world.root.add(this.root);
    } else if (this.scene) {
      this.scene.add(this.root);
    }
  }

  /**
   * Muat skenario berdasarkan ID ('unloading' | 'loading' | 'rainStop') dan evaluasi di t = 0.
   */
  load(scenarioId, { time = 0, autoCamera } = {}) {
    this.scenario = getScenario(scenarioId);
    if (typeof autoCamera === 'boolean') this.autoCamera = autoCamera;
    this.time = Math.max(0, Math.min(this.scenario.duration, time));
    this.setTime(this.time);
    return this.scenario;
  }

  /**
   * Tempatkan truk (T_1 / T_2) pada posisi (x, z, yaw) di dunia dan sesuaikan suspensi ramp lewat groundFit.place().
   */
  _placeTruck(assetKey, x, z, yaw) {
    const truck = this.world?.assets?.[assetKey];
    if (!truck?.root) return;

    const getY = typeof this.world.getGroundY === 'function'
      ? (gx, gz) => this.world.getGroundY(gx, gz)
      : () => 3.5;

    let y = getY(x, z);
    let pitch = 0;

    if (truck.groundFit && typeof truck.groundFit.place === 'function') {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const fit = truck.groundFit.place(0, (ds) => getY(x + cosY * ds, z - sinY * ds));
      if (fit && Number.isFinite(fit.y) && Number.isFinite(fit.pitch)) {
        y = fit.y;
        pitch = fit.pitch;
      }
    }

    truck.root.position.set(x, y, z);
    truck.root.rotation.set(0, yaw, pitch);
  }

  /**
   * Evaluasi seluruh skenario tepat pada detik tSec secara deterministik.
   */
  setTime(tSec, { applyCamera = this.autoCamera } = {}) {
    if (!this.scenario) return this.getState();

    const dur = Math.max(1e-3, this.scenario.duration);
    const clamped = Math.max(0, Math.min(dur, Number.isFinite(tSec) ? tSec : 0));
    this.time = clamped;

    this.cargoFlow.resetFrame();

    let requestedRain = 0;
    const ctx = {
      world: this.world,
      cargoFlow: this.cargoFlow,
      set: (assetKey, jointName, value) => {
        if (this.world && typeof this.world.set === 'function') {
          this.world.set(assetKey, jointName, value);
        } else {
          this.world?.assets?.[assetKey]?.set?.(jointName, value);
        }
      },
      placeTruck: (assetKey, x, z, yaw) => this._placeTruck(assetKey, x, z, yaw),
      setWeather: (rainVal) => {
        requestedRain = clamp01(rainVal);
      },
    };

    // 1. Evaluasi seluruh joint, posisi truk, dan curahan biji skenario
    this.scenario.evaluate(clamped, ctx);

    // 2. Perbarui dunia secara deterministik (ombak laut, radar kapal, tali tambat catenary)
    if (this.world && typeof this.world.update === 'function') {
      this.world.update(clamped, this.fixedDt);
    }
    this.world?.root?.updateMatrixWorld(true);

    // 3. Terapkan sutradara kamera (sebelum tetes hujan agar kotak hujan mengikuti posisi kamera baru)
    if (applyCamera && this.camera) {
      this.cameraDirector.apply(this.scenario.shots, clamped, {
        camera: this.camera,
        controls: this.controls,
        world: this.world,
      });
    }

    // 4. Terapkan cuaca hujan deterministik
    const finalRain = this.manualWeather !== null ? clamp01(this.manualWeather) : requestedRain;
    this.rainIntensity = finalRain;
    this.weather.apply(finalRain, clamped, {
      world: this.world,
      camera: this.camera,
      scene: this.scene,
    });

    this._currentChapter = findChapter(this.scenario.chapters, clamped);
    return this.getState();
  }

  /**
   * Maju satu langkah waktu pada loop animasi Viewer.
   */
  step(dt, { play = true, speed = 1, loop = true } = {}) {
    if (!this.scenario) return this.getState();
    if (play && Number.isFinite(dt) && dt > 0) {
      const next = this.time + dt * speed;
      this.time = loop ? next % this.scenario.duration : Math.min(this.scenario.duration, next);
      return this.setTime(this.time);
    }
    return this.getState();
  }

  reset() {
    return this.setTime(0);
  }

  jumpToChapter(idOrIndex) {
    if (!this.scenario?.chapters?.length) return this.getState();
    const ch = typeof idOrIndex === 'number'
      ? this.scenario.chapters[idOrIndex]
      : this.scenario.chapters.find((c) => c.id === idOrIndex);
    if (!ch) return this.getState();
    return this.setTime(ch.start);
  }

  setAutoCamera(enabled) {
    this.autoCamera = Boolean(enabled);
    if (this.autoCamera && this.scenario && this.camera) {
      this.cameraDirector.apply(this.scenario.shots, this.time, {
        camera: this.camera,
        controls: this.controls,
        world: this.world,
      });
    }
  }

  applyQuickView(viewId) {
    this.autoCamera = false;
    return this.cameraDirector.applyQuickView(viewId, {
      camera: this.camera,
      controls: this.controls,
    });
  }

  setManualWeather(intensityOrNull) {
    this.manualWeather = intensityOrNull === null || intensityOrNull === undefined
      ? null
      : clamp01(intensityOrNull);
    if (this.scenario) this.setTime(this.time, { applyCamera: false });
  }

  setCargoType(cargoType) {
    this.cargoFlow.setCargoType(cargoType);
  }

  getChapters() {
    return this.scenario?.chapters ?? [];
  }

  getQuickViews() {
    return QUICK_VIEWS;
  }

  getState() {
    return {
      scenarioId: this.scenario?.id ?? null,
      label: this.scenario?.label ?? '',
      time: this.time,
      duration: this.scenario?.duration ?? 0,
      chapter: this._currentChapter,
      rainIntensity: this.rainIntensity,
      autoCamera: this.autoCamera,
    };
  }

  dispose() {
    this.cargoFlow.dispose();
    this.weather.dispose();
    this.root.removeFromParent();
  }
}
