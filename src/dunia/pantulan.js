import * as THREE from 'three';
import { positionWorld, uniform } from 'three/tsl';

// ❓ asumsi: pantulkan bentuk utama saja, memakai ulang geometri asli.
// Salinan mengikuti transformasi kapal, tanpa tekstur, lampu atau peta bayangan tambahan.
export function createReflection(tide) {
  const scene = new THREE.Scene();
  const target = new THREE.RenderTarget(2, 2);
  const projection = uniform(new THREE.Matrix4());
  const amount = uniform(0);
  const materials = new Map(), parts = [];
  const mirror = new THREE.Matrix4().makeScale(1, -1, 1);
  const clear = new THREE.Color();
  let frame = 0, previous = -1;

  function select(world) {
    const { armada, dermaga } = world.modules;
    for (const root of [armada.group, dermaga.group]) root.traverse(source => {
      if (!source.isMesh || source.isInstancedMesh || !source.material.color || source.material.transparent) return;
      const g = source.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const radius = g.boundingSphere.radius;
      if (radius < 2 || !Number.isFinite(radius)) return;
      const painted = source.material.vertexColors; // mesh gabungan Client menyimpan warna di titik mesh
      const key = painted ? 'titik' : source.material.color.getHex();
      if (!materials.has(key)) {
        const mat = new THREE.MeshBasicNodeMaterial(painted ? { vertexColors: true } : { color: key });
        mat.maskNode = positionWorld.y.lessThanEqual(tide);
        materials.set(key, mat);
      }
      const copy = new THREE.Mesh(g, materials.get(key));
      copy.matrixAutoUpdate = false;
      scene.add(copy);
      parts.push({ source, copy, radius });
    });
  }

  function render(renderer, camera, world, level) {
    if (!level || camera.position.y <= tide.value) {
      amount.value = 0;
      previous = 0;
      return;
    }
    if (!parts.length) select(world);
    // Koordinat proyeksi disimpan bersama gambar, agar pantulan tak meluncur saat kamera bergerak.
    if (level === previous && ++frame % (level === 1 ? 4 : 2)) return;
    previous = level;
    const width = level === 1 ? 384 : 768;
    target.setSize(width, Math.max(128, Math.min(1024, Math.round(width / camera.aspect))));
    mirror.elements[13] = 2 * tide.value;
    camera.updateMatrixWorld();
    projection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    for (const { source, copy, radius } of parts) {
      copy.visible = radius >= (level === 1 ? 6 : 2);
      for (let p = source; copy.visible && p; p = p.parent) if (!p.visible) copy.visible = false;
      if (!copy.visible) continue;
      source.updateWorldMatrix(true, false);
      copy.matrix.multiplyMatrices(mirror, source.matrixWorld);
      copy.matrixWorldNeedsUpdate = true;
    }
    const old = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    try {
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.render(scene, camera);
      amount.value = level === 1 ? 0.54 : 0.68;
    } finally {
      renderer.setRenderTarget(old);
      renderer.setClearColor(clear, alpha);
    }
  }
  return { target, projection, amount, render, dispose() {
    target.dispose();
    for (const mat of materials.values()) mat.dispose();
    scene.clear();
    parts.length = 0;
  } };
}
