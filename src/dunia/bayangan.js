import * as THREE from 'three';
import { float, Fn, If, mix, positionWorld, shadow, smoothstep, uniform } from 'three/tsl';

// Bayangan dua peta (📐 diukur di Mac M3, 22 Desember 2026):
// - peta diam: bangunan, dermaga, pohon. Digambar sekali lalu dibekukan.
// - peta bergerak: kapal, alat dermaga, palang, pintu gudang, kendaraan. Diperbarui tiap frame.
// - peta dekat (opsional): kotak kecil yang mengikuti kamera, agar tepi bayangan tajam saat didekati.
// Layer 0 dan 1 dipakai kamera dan pemilih detail jauh (optimasi.js), jadi bayangan memakai layer sendiri.
const STATIC_LAYER = 2;
const MOVING_LAYER = 3;
// ❓ asumsi: bagian kendaraan berjari-jari di bawah ini (meter) tidak perlu melempar bayangan.
const MIN_RADIUS = 0.65;
// ❓ asumsi: setengah lebar peta dekat (meter). Pada 2048 titik: 4, 8 dan 13 cm per titik (peta luas 36 cm).
const NEAR_HALF = [40, 80, 130];
const NEAR_DISTANCE = 220; // di atas jarak kamera ini peta luas sudah cukup

function createNearShadow(sun, base) {
  const light = new THREE.DirectionalLight();
  light.castShadow = true;
  const near = light.shadow = base.clone();
  near.mapSize.set(2048, 2048);
  near.bias = -0.0002;
  near.normalBias = 0.02;
  near.camera.near = 1;
  near.camera.far = 420;
  near.camera.layers.set(STATIC_LAYER);
  near.camera.layers.enable(MOVING_LAYER);
  near.autoUpdate = false;
  const toSun = sun.position.clone().sub(sun.target.position).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(toSun).normalize();
  const up = toSun.clone().cross(right);
  const center = uniform(new THREE.Vector3()), half = uniform(NEAR_HALF[0]), amount = uniform(0);
  const offset = positionWorld.sub(center);
  const edge = offset.dot(uniform(right)).abs().max(offset.dot(uniform(up)).abs()).div(half);
  const mask = smoothstep(0.82, 0.96, edge).oneMinus().mul(amount);
  let step = 0;
  return {
    shadow: near,
    mask,
    read: shadow(light, near),
    // target = titik yang dilihat kamera, distance = jarak kamera ke titik itu.
    update(target, distance, active) {
      amount.value = active ? THREE.MathUtils.smoothstep(distance, NEAR_DISTANCE * 0.8, NEAR_DISTANCE) * -1 + 1 : 0;
      if (!amount.value) return false;
      const fit = NEAR_HALF.findIndex(h => distance * 0.62 <= h);
      const want = fit < 0 ? NEAR_HALF.length - 1 : fit;
      // Baru mengecil bila jaraknya jelas lebih dekat, agar ukuran tidak bolak-balik.
      if (want > step || distance * 0.72 <= NEAR_HALF[want]) step = want;
      const size = NEAR_HALF[step], texel = size * 2 / near.mapSize.x;
      // Geser per titik peta agar tepi bayangan tidak merayap saat kamera bergerak.
      const snap = axis => Math.round(target.dot(axis) / texel) * texel;
      center.value.copy(right).multiplyScalar(snap(right)).addScaledVector(up, snap(up))
        .addScaledVector(toSun, Math.round(target.dot(toSun)));
      half.value = size;
      light.target.position.copy(center.value);
      light.position.copy(center.value).addScaledVector(toSun, 260);
      light.updateMatrixWorld();
      light.target.updateMatrixWorld();
      if (near.camera.right !== size) {
        Object.assign(near.camera, { left: -size, right: size, top: size, bottom: -size });
        near.camera.updateProjectionMatrix();
      }
      near.needsUpdate = true;
      return true;
    },
    setMoving(on) { near.camera.layers[on ? 'enable' : 'disable'](MOVING_LAYER); },
  };
}

// createCasters (opsional) menggabungkan bagian yang bergerak bersama khusus untuk bayangan.
export function createSplitShadow(world, sun, { sharp = false, createCasters = null } = {}) {
  const { armada, dermaga } = world.modules;
  const movers = new Set([armada.group, ...Object.values(dermaga.equipment).map(a => a.root)]);
  for (const asset of Object.values(world.assets)) {
    for (const [name, joint] of Object.entries(asset?.joints ?? {})) {
      if (/barrier/i.test(name) && joint.obj?.isObject3D) movers.add(joint.obj);
    }
  }
  const tag = (node, moving) => {
    if (movers.has(node) || /^dockDoor/.test(node.name)) moving = true; // pintu gudang ikut membuka
    if (node.name === 'sim:kendaraan') return; // didaftarkan saat kendaraan muncul
    if (node.isMesh) node.layers.enable(moving ? MOVING_LAYER : STATIC_LAYER);
    for (const child of node.children) tag(child, moving);
  };
  tag(world.root, false);
  const casters = createCasters?.(MOVING_LAYER), pivots = new Set(movers);
  const addPivots = asset => {
    if (asset?.root) pivots.add(asset.root);
    for (const joint of Object.values(asset?.joints ?? {})) for (const o of [joint.obj, joint.pivots].flat(3)) if (o?.isObject3D) pivots.add(o);
  };
  if (casters) {
    for (const asset of Object.values(world.assets)) addPivots(asset);
    for (const mover of movers) casters.add(mover, pivots);
  }

  const still = sun.shadow;
  const moving = still.clone();
  still.camera.layers.set(STATIC_LAYER);
  moving.camera.layers.set(MOVING_LAYER);
  still.autoUpdate = false;
  still.needsUpdate = true;
  moving.autoUpdate = true;
  const near = sharp ? createNearShadow(sun, still) : null;
  const readStill = shadow(sun, still), readMoving = shadow(sun, moving);
  // Baca hanya peta yang diperlukan: peta luas di luar kotak dekat, peta dekat di dalamnya.
  still.shadowNode = Fn(() => {
    const light = float(1).toVar(), inside = (near ? near.mask : float(0)).toVar();
    If(inside.lessThan(1), () => {
      light.assign(readStill);
      // Ambil yang tergelap, agar bayangan yang bertumpuk tidak menjadi dua kali lebih gelap.
      If(light.greaterThan(0), () => { light.assign(light.min(readMoving)); });
    });
    if (near) If(inside.greaterThan(0), () => { light.assign(mix(light, near.read, inside)); });
    return light;
  })();
  sun.userData.moveShadow = moving;
  sun.userData.nearShadow = near;

  const seen = new WeakSet();
  let enabled = true, frame = 0;
  return {
    casters,
    // Kendaraan baru dibuat saat dibutuhkan, jadi ditandai ketika pertama kali muncul.
    update(agents, { paused = false, target, distance = Infinity, detail = true } = {}) {
      for (const agent of agents) {
        const holder = agent.veh.holder;
        if (seen.has(holder)) continue;
        seen.add(holder);
        holder.traverse(o => {
          if (!o.isMesh || !o.geometry?.attributes?.position) return;
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          o.castShadow = o.geometry.boundingSphere.radius >= MIN_RADIUS;
          o.layers.enable(MOVING_LAYER);
        });
        if (casters) {
          addPivots(agent.veh.asset);
          casters.add(holder, pivots);
        }
      }
      casters?.check();
      const close = !!near?.update(target, distance, detail);
      // Saat peta dekat aktif, benda bergerak di kejauhan cukup diperbarui selang satu frame.
      moving.autoUpdate = enabled && !paused && (!close || ++frame % 2 === 0);
    },
    setMoving(on) {
      enabled = on;
      near?.setMoving(on);
      moving.intensity = on ? 1 : 0;
      moving.needsUpdate = on;
    },
  };
}
