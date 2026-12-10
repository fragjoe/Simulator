// Pengaturan langit, kabut cakrawala, jangkauan bayangan dunia luas, dan hook cuaca hujan.
// Selaras dengan palet outdoor src/viewer/viewer.js & src/adegan/weather.js.
import * as THREE from 'three';

const CLEAR_SKY = new THREE.Color(0xcfe1ec);
const RAIN_SKY = new THREE.Color(0x7d8a96);
const CLEAR_SUN = new THREE.Color(0xfff4e4);
const RAIN_SUN = new THREE.Color(0xcdd9e5);

/**
 * Buat pengendali lingkungan/cuaca untuk dunia pelabuhan.
 * Dapat dipasang ke scene & lampu milik Viewer secara non-destruktif (simpan nilai awal agar bisa dipulihkan).
 */
export function createWorldLighting({
  fogNear = 360,
  fogFar = 1150,
  shadowExtent = 190,
} = {}) {
  let bound = null;
  let saved = null;
  let rainIntensity = 0;
  const wetMaterials = new Set();

  function registerWetMaterial(mat, dryRoughness = null) {
    if (!mat || typeof mat.roughness !== 'number') return;
    const base = dryRoughness ?? mat.roughness;
    wetMaterials.add({ mat, base });
  }

  function applyToScene(scene, sunLight, hemiLight) {
    if (!scene) return;
    if (!saved) {
      saved = {
        background: scene.background ? scene.background.clone() : null,
        fog: scene.fog || null,
        sunIntensity: sunLight ? sunLight.intensity : null,
        sunColor: sunLight ? sunLight.color.clone() : null,
        sunCam: sunLight?.shadow?.camera
          ? {
              left: sunLight.shadow.camera.left,
              right: sunLight.shadow.camera.right,
              top: sunLight.shadow.camera.top,
              bottom: sunLight.shadow.camera.bottom,
              far: sunLight.shadow.camera.far,
            }
          : null,
        hemiIntensity: hemiLight ? hemiLight.intensity : null,
      };
    }
    bound = { scene, sunLight, hemiLight };

    if (sunLight?.shadow?.camera) {
      const cam = sunLight.shadow.camera;
      cam.left = -shadowExtent;
      cam.right = shadowExtent;
      cam.top = shadowExtent;
      cam.bottom = -shadowExtent;
      cam.far = Math.max(cam.far, 700);
      cam.updateProjectionMatrix();
    }

    setWeather({ rainIntensity });
  }

  function setWeather(state = 0) {
    const nextRain = typeof state === 'number' ? state : (state?.rainIntensity ?? 0);
    rainIntensity = THREE.MathUtils.clamp(nextRain, 0, 1);

    // Efek permukaan basah pada aspal/beton dunia
    for (const entry of wetMaterials) {
      entry.mat.roughness = THREE.MathUtils.lerp(entry.base, Math.min(0.45, entry.base), rainIntensity);
    }

    if (!bound) return;
    const { scene, sunLight, hemiLight } = bound;
    const sky = CLEAR_SKY.clone().lerp(RAIN_SKY, rainIntensity);
    scene.background = sky;
    const near = THREE.MathUtils.lerp(fogNear, 120, rainIntensity);
    const far = THREE.MathUtils.lerp(fogFar, 520, rainIntensity);
    if (!scene.fog || !scene.fog.isFog) {
      scene.fog = new THREE.Fog(sky, near, far);
    } else {
      scene.fog.color.copy(sky);
      scene.fog.near = near;
      scene.fog.far = far;
    }

    if (sunLight) {
      const baseInt = saved?.sunIntensity ?? 2.75;
      sunLight.intensity = THREE.MathUtils.lerp(baseInt, 0.95, rainIntensity);
      sunLight.color.copy(CLEAR_SUN).lerp(RAIN_SUN, rainIntensity);
    }
    if (hemiLight) {
      const baseHemi = saved?.hemiIntensity ?? 1.0;
      hemiLight.intensity = THREE.MathUtils.lerp(baseHemi, 0.65, rainIntensity);
    }
  }

  function restoreScene() {
    for (const entry of wetMaterials) entry.mat.roughness = entry.base;
    if (!bound || !saved) return;
    const { scene, sunLight, hemiLight } = bound;
    if (saved.background) scene.background = saved.background.clone();
    scene.fog = saved.fog;
    if (sunLight) {
      if (saved.sunIntensity !== null) sunLight.intensity = saved.sunIntensity;
      if (saved.sunColor) sunLight.color.copy(saved.sunColor);
      if (saved.sunCam && sunLight.shadow?.camera) {
        Object.assign(sunLight.shadow.camera, saved.sunCam);
        sunLight.shadow.camera.updateProjectionMatrix();
      }
    }
    if (hemiLight && saved.hemiIntensity !== null) {
      hemiLight.intensity = saved.hemiIntensity;
    }
    bound = null;
    saved = null;
  }

  return {
    get rainIntensity() { return rainIntensity; },
    registerWetMaterial,
    applyToScene,
    setWeather,
    restoreScene,
  };
}
