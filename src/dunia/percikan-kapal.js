// 👤 Percikan kecil di haluan dan buritan. Satu kumpulan tetesan untuk seluruh armada.
import * as THREE from 'three';
import { createRng } from '../core/rng.js';

// ❓ Asumsi visual: jumlah, ukuran tetes, laju lontar dan jarak pandang.
const capacity = 620;
const clamp = v => Math.min(1, Math.max(0, v));

export function createSpray(count, waves) {
  const mesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: 0xf1fcff, transparent: true, opacity: 0.79, depthWrite: false }),
    count * capacity
  );
  mesh.name = 'movingSeaSpray';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.visible = false;
  const random = createRng(204);
  const drops = Array.from({length: capacity}, () => ({
    phase: random(), speed: random(), side: random() < 0.5 ? -1 : 1,
    along: random(), spread: random(), radius: random(), limit: random(),
  }));
  const matrix = new THREE.Matrix4();
  function update(fleet, time, tide, power, camera) {
    mesh.count = 0;
    mesh.visible = false;
    if (!camera) return;
    for (const v of fleet) {
      if (!v.root.visible || !v.previous) continue;
      const { L, B, previous: p, forward, speed, spin, barge } = v;
      const drive = clamp((speed + spin * 0.35 - 0.25) / (L < 40 ? 3.6 : 2.65));
      if (!drive) continue;
      const direction = forward < 0 ? -1 : 1;
      const scale = Math.min(1, 0.48 + B / 48);
      const head = v.waterEnd(direction), stern = v.waterEnd(-direction);
      if (direction * (head - stern) <= 0) continue;
      for (let i = 0; i < capacity; i++) {
        const d = drops[i];
        const bow = i % 5 < 3;
        const churn = !bow && !barge && i % 2 === 0;
        const force = drive * (bow ? 1 : barge ? 0.48 : 0.83);
        if (d.limit > force * scale) continue;
        const u = bow ? head - direction * L * (0.016 + 0.09 * d.along)
          : churn ? -direction * L * 0.5 : stern + direction * L * (0.018 + 0.064 * d.along);
        const edge = churn ? B * 0.108 * d.along : v.halfWidth(u);
        if (edge < 0) continue;
        // 📐 Lintasan balistik, gravitasi 9,81 m/detik². Fase setiap tetes tetap saat jeda.
        const launch = (1.5 + 3.55 * d.speed) * Math.sqrt(force * scale);
        const cycle = time * (1.02 + d.speed * 0.65) + d.phase + v.phase;
        const f = cycle - Math.floor(cycle);
        const age = f * 2 * launch / 9.81;
        const along = u - direction * ((churn ? 0.5 + 3 * d.spread : 0) + age * (Math.abs(forward) + d.spread));
        const out = d.side * (edge + 0.09 + age * (1.4 + 2.7 * d.spread) * scale);
        const x = p.x + p.c * along - p.s * out, z = p.z + p.s * along + p.c * out;
        const distance = Math.hypot(camera.x - x, camera.z - z, camera.y - tide);
        if (distance > 190) continue;
        const offshore = clamp((z - 280) / 115);
        let height = 0;
        for (const w of waves) {
          if (w.length < 3) break;
          const a = Math.sin(w.kx*x + w.kz*z - w.speed*time);
          height += w.amp * (w.length < 18 ? a + (a*a - 0.5) * 0.32 : a);
        }
        const surface = tide + height * power * 2.65 * (0.52 + 0.48 * offshore**2 * (3 - 2*offshore));
        const y = surface + (bow ? 0.27 : 0.115) * force * scale + age * (launch - 4.905 * age);
        const r = (0.009 + 0.041 * d.radius**2) * scale * Math.sin(Math.PI * f)**0.5 * clamp((190 - distance)/65);
        matrix.makeScale(r, r * (1 + Math.abs(1 - 2*f)), r).setPosition(x,y,z);
        mesh.setMatrixAt(mesh.count++, matrix);
      }
    }
    mesh.visible = mesh.count > 0;
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
  }
  function dispose() {
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.dispose();
  }
  return { mesh, update, dispose };
}
