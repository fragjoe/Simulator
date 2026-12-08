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
    cutoutHole = null,
  } = {}
) {
  let waterGeo;
  if (Array.isArray(cutoutHole) && cutoutHole.length >= 3) {
    // Bentuk bidang air lingkaran dengan lubang kontur lambung agar air tidak menembus ruang dalam/palka (R-WATER-01).
    // Karena mesh diputar -90° di sumbu X: (x, y) pada Shape → (x, 0, -y) di ruang dunia.
    const shape = new THREE.Shape();
    const segs = 96;
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const sx = Math.cos(ang) * radius;
      const sy = Math.sin(ang) * radius;
      if (i === 0) shape.moveTo(sx, sy);
      else shape.lineTo(sx, sy);
    }
    shape.closePath();

    // Pastikan orientasi lubang berlawanan arah jarum jam terhadap kontur luar (signed area < 0).
    const pts = cutoutHole.map(([x, z]) => [x, -z]);
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      area += x0 * y1 - x1 * y0;
    }
    if (area > 0) pts.reverse();

    const hole = new THREE.Path();
    hole.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) hole.lineTo(pts[i][0], pts[i][1]);
    hole.closePath();
    shape.holes.push(hole);

    waterGeo = new THREE.ShapeGeometry(shape, 1);
  } else {
    waterGeo = new THREE.CircleGeometry(radius, 96);
  }

  const water = new THREE.Mesh(waterGeo, M.water);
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
