// Komponen pakai ulang: permukaan laut + dasar laut + joint pasang surut.
// Dipakai oleh aset lingkungan perairan (dermaga, pemecah ombak, dll.).
import * as THREE from 'three';
import { M } from '../core/materials.js';

export function addSea(
  asset,
  {
    seabed = -14,
    radius = 600,
    waveSpeed = 1.3,
    waveAmp = 0.04,
    tideMin = -1.2,
    tideMax = 1.2,
  } = {}
) {
  const water = new THREE.Mesh(new THREE.CircleGeometry(radius, 96), M.water);
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  water.name = 'seaWater';
  asset.root.add(water);

  const bed = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 64),
    new THREE.MeshStandardMaterial({ color: 0x4f6f6a, roughness: 1 })
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = seabed;
  bed.name = 'seaBed';
  asset.root.add(bed);

  asset.addJoint('tide', {
    label: 'Pasang surut',
    type: 'fn',
    min: tideMin,
    max: tideMax,
    unit: 'm',
    apply: (v) => {
      water.position.y = v;
    },
  });

  asset.onUpdate((time) => {
    water.position.y = asset.get('tide') + Math.sin(time * waveSpeed) * waveAmp;
  });

  return { water, bed };
}
