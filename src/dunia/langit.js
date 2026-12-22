import * as THREE from 'three';
import { cameraPosition, color, float, mix, positionLocal, positionWorld, smoothstep, texture, vec2, vec3 } from 'three/tsl';
import { createRng } from '../core/rng.js';

// ❓ asumsi visual: matahari sore di atas alur laut, awan cumulus tersapu angin.
export const sunDirection = new THREE.Vector3(0.46, 0.205, 1).normalize();

// Derau periodik bertingkat. Bahan awan dan 32 pola riak cukup dihitung sekali.
export function makeWeatherMap() {
  const n = 512, rng = createRng(31415);
  const noise = new Float32Array(n * n);
  const bytes = new Uint8Array(n * n * 4);
  for (let cells = 4, gain = 0.52; cells <= n; cells *= 2, gain *= 0.56) {
    const field = Float32Array.from({ length: cells * cells }, rng);
    const at = (x, y) => field[(y % cells) * cells + (x % cells)];
    const fade = t => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) {
      const v = y * cells / n, j = Math.floor(v), b = fade(v - j);
      for (let x = 0; x < n; x++) {
        const u = x * cells / n, i = Math.floor(u), a = fade(u - i);
        const top = at(i, j) * (1 - a) + at(i + 1, j) * a;
        const bottom = at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a;
        noise[y * n + x] += gain * (top * (1 - b) + bottom * b - 0.5);
      }
    }
  }
  const sine = Float32Array.from({ length: n }, (_, i) => Math.sin(i * Math.PI * 2 / n));
  const dx = new Float32Array(n * n), dz = new Float32Array(n * n);
  for (let i = 0; i < 32; i++) {
    const angle = rng() * Math.PI, freq = 3 + i * 1.65;
    const u = Math.cos(angle), v = Math.sin(angle), phase = Math.floor(rng() * n);
    const kx = Math.round(freq * u), kz = Math.round(freq * v);
    for (let k = 0; k < dx.length; k++) {
      const s = sine[(phase + (k % n) * kx + (k >> 9) * kz) & (n - 1)];
      dx[k] += s * u;
      dz[k] += s * v;
    }
  }
  const byte = x => Math.min(255, Math.max(0, Math.round(x)));
  for (let i = 0; i < noise.length; i++) {
    bytes[4*i] = byte(128 + noise[i] * 350);
    bytes[4*i+1] = byte(128 + dx[i] * 15);
    bytes[4*i+2] = byte(128 + dz[i] * 15);
    bytes[4*i+3] = 255;
  }
  const map = new THREE.DataTexture(bytes, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function skyColor(dir, map, time, detailed) {
  const altitude = dir.y.max(0);
  const alignment = dir.dot(vec3(sunDirection)).clamp();
  const haze = mix(color(0x9cbfd6), color(0xffad60), alignment.pow(10));
  const blue = mix(haze, color(0x164b8b), altitude.pow(0.39));
  const uv = dir.xz.div(altitude.add(0.065)).mul(0.079).add(vec2(0.0014, -0.00055).mul(time));
  const low = texture(map, uv).r;
  const wisps = texture(map, uv.mul(3.7).add(time.mul(0.0006))).r;
  const density = low.mul(0.79).add(wisps.mul(0.21));
  const cover = smoothstep(0.48, 0.65, density).mul(smoothstep(0.006, 0.085, altitude));
  const rim = detailed ? density.sub(texture(map, uv.add(vec2(0.0045, 0.009))).r).mul(2.1) : float(0);
  const light = density.oneMinus().mul(1.45).add(rim).clamp();
  const cloud = mix(color(0x566884), color(0xffecd8).mul(1.14), light)
    .add(color(0xff943c).mul(alignment.pow(10)).mul(0.85));
  const glow = alignment.pow(64).mul(0.55).add(alignment.pow(800).mul(2.8))
    .add(smoothstep(0.999929, 0.999957, alignment).mul(9));
  return mix(blue, cloud, cover).add(color(0xffb95c).mul(glow).mul(cover.mul(0.84).oneMinus()));
}

export function createSky(map, time) {
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  mat.positionNode = positionLocal.add(cameraPosition);
  const dir = positionWorld.sub(cameraPosition).normalize();
  mat.colorNode = mix(color(0xcfe1ec), skyColor(dir, map, time, true), smoothstep(-0.008, 0.115, dir.y).pow(0.52));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3900, 48, 24), mat);
  dome.name = 'harborSky';
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  dome.raycast = () => {};
  return dome;
}
