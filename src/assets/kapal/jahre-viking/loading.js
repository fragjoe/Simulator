import * as THREE from 'three';
import { addSea } from '../../../komponen/sea.js';
import { depth, draft, beam, half } from './structure.js';

// ❓ asumsi: kapal tanpa minyak tetap membawa ballast, tanpa trim.
// 📐 12,529 m di REF-042 adalah sarat buritan untuk merendam baling-baling.
export const ballastDraft = 12.8;

// Potong kedua segitiga setiap panel lambung pada ketinggian air.
function waterSection(rings, immersion) {
  const y = immersion - depth;
  const upper = rings.findIndex((row) => row[0][1] >= y);
  const bottom = rings[upper - 1];
  const top = rings[upper];
  const ratio = (y - bottom[0][1]) / (top[0][1] - bottom[0][1]);
  const points = [];
  for (let i = 0; i < top.length; i++) {
    const interpolate = (a) => [
      THREE.MathUtils.lerp(a[0], top[i][0], ratio),
      THREE.MathUtils.lerp(a[2], top[i][2], ratio),
    ];
    points.push(interpolate(bottom[i]));
    if (ratio > 0 && ratio < 1) points.push(interpolate(bottom[(i + 1) % top.length]));
  }
  return points;
}

// ❓ asumsi: perpindahan air bersih bertambah proporsional dengan persentase isi.
// Integrasikan luas irisan model, lalu cari sarat yang memenuhi volume target.
function displacementCurve(rings) {
  const curve = [];
  let previousArea = 0;
  let volume = 0;
  for (let i = 0; i <= 100; i++) {
    const immersion = THREE.MathUtils.lerp(ballastDraft, draft, i / 100);
    const section = waterSection(rings, immersion);
    const area = Math.abs(THREE.ShapeUtils.area(section.map(([x, z]) => new THREE.Vector2(x, z))));
    if (i) volume += ((area + previousArea) * (draft - ballastDraft)) / 200;
    curve.push({ immersion, volume });
    previousArea = area;
  }
  return (percent) => {
    if (percent <= 0) return ballastDraft;
    if (percent >= 100) return draft;
    const target = (volume * percent) / 100;
    const i = curve.findIndex((p) => p.volume >= target);
    const a = curve[i - 1],
      b = curve[i];
    return THREE.MathUtils.lerp(a.immersion, b.immersion, (target - a.volume) / (b.volume - a.volume));
  };
}

export function setupLoading(asset, body, rings, p) {
  const getDraft = displacementCurve(rings);
  const sea = p.showSea && addSea(asset, { radius: 1100, seabed: -48, waveAmp: 0 });
  asset.focus = new THREE.Box3();
  let currentDraft;
  function positionShip() {
    const tide = asset.get('tide') ?? 0;
    body.position.y = tide + depth - currentDraft;
    asset.focus.min.set(-half, tide - currentDraft, -beam / 2);
    asset.focus.max.set(half, tide + 75 - currentDraft, beam / 2);
  }
  if (sea) {
    const tide = asset.joints.tide;
    const setWater = tide.apply;
    tide.apply = (value) => {
      setWater(value);
      positionShip();
    };
  }
  asset.onReset = () => asset.set('cargoLevel', p.initialLoad ?? 100);
  asset.addJoint('cargoLevel', {
    label: 'Muatan minyak',
    type: 'fn',
    min: 0,
    max: 100,
    unit: '%',
    value: p.initialLoad ?? 100,
    apply(percent) {
      const next = getDraft(percent);
      if (next === currentDraft) return;
      currentDraft = next;
      if (sea) {
        // Bentuk bidang luar tetap, lubang mengikuti perpotongan kulit aktual.
        const outline = new THREE.Shape();
        outline.absarc(0, 0, 1100, 0, 2 * Math.PI, false);
        const hole = waterSection(rings, next).map(([x, z]) => new THREE.Vector2(x, -z));
        outline.holes.push(new THREE.Path(hole));
        const geometry = new THREE.ShapeGeometry(outline, 48);
        sea.water.geometry.dispose();
        sea.water.geometry = geometry;
      }
      positionShip();
    },
  });
}
