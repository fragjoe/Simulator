import * as THREE from 'three';
import { createSplitShadow } from '../dunia/bayangan.js';
import { createCasters } from './bayangan-gabung.js';

// ❓ asumsi: pantulan langit dan garis horizon cukup disiapkan sekali.
// Warna mengikuti lingkungan pelabuhan Studio, tanpa render cermin tiap frame.
export function lightTerminal(scene, renderer, world, compact) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const sky = document.createElement('canvas');
  sky.width = 512;
  sky.height = 256;
  const ctx = sky.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, sky.height);
  for (const [at, color] of [[0, '#4f88c2'], [0.36, '#9fc7e4'], [0.49, '#e7eff5'],
    [0.52, '#7d8a92'], [0.75, '#596168'], [1, '#3e4449']]) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, sky.width, sky.height);
  const texture = new THREE.CanvasTexture(sky);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  scene.environment = texture;
  scene.environmentIntensity = 0.65;
  scene.background = new THREE.Color(0xcfe1ec);
  scene.fog = new THREE.Fog(scene.background, 420, 1850);
  const sun = new THREE.DirectionalLight(0xffdeae, 3.4);
  const hemi = new THREE.HemisphereLight(0xd6e8fb, 0x7d766b, 0.78);
  const fill = new THREE.DirectionalLight(0xb8d5f0, 0.45);
  fill.position.set(-18, 12, -20);
  scene.add(sun, sun.target, hemi, fill);
  world.lighting.applyToScene(scene, sun, hemi);

  // Bangunan memakai peta yang dibekukan, benda bergerak memakai peta sendiri (bayangan.js).
  const size = compact ? 1024 : 2048;
  sun.castShadow = true;
  sun.shadow.mapSize.set(size, size);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 1.5;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return createSplitShadow(world, sun, { sharp: !compact, createCasters });
}
