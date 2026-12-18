import * as THREE from 'three';
import { cyl, extrude, mergeStaticByMaterial, pivot } from '../../../core/helpers.js';
import { manifold, mat, put, box, rod, sides } from './structure.js';

const up = new THREE.Vector3(0, 1, 0);
const rad = Math.PI / 180;

// Panjang kabel mengikuti titik ikat. Ubah verteks agar tebal dan skala mesh tetap.
function connect(parent, name, radius) {
  const wire = put(parent, name, cyl(radius, radius, 1, mat.dark), 0, 0, 0);
  const position = wire.geometry.attributes.position;
  const heights = Array.from({ length: position.count }, (_, i) => position.getY(i));
  const direction = new THREE.Vector3();
  return (a, b) => {
    direction.subVectors(b, a);
    const length = direction.length();
    wire.position.lerpVectors(a, b, 0.5);
    wire.quaternion.setFromUnitVectors(up, direction.normalize());
    for (let i = 0; i < position.count; i++) position.setY(i, heights[i] * length);
    position.needsUpdate = true;
    wire.geometry.computeBoundingSphere();
    wire.geometry.computeBoundingBox();
  };
}

// 📐 Dua derek 22 m. ❓ asumsi engsel, rentang dan posisi parkir dari foto Keppel.
export function buildDerrick(asset, body, fixed, side) {
  const base = manifold - 14;
  const z = side * 12;
  const name = side < 0 ? 'port' : 'starboard';
  const label = side < 0 ? 'kiri' : 'kanan';
  const mastHead = new THREE.Vector3(base + 0.52, 20.7, z);
  const length = 22;
  const foot = new THREE.Vector3(base + 0.85, 3, z);
  put(fixed, 'derrickMast', cyl(0.45, 0.8, 21, mat.ivory), base, 10.5, z);
  put(fixed, 'derrickFoot', cyl(1.45, 1.6, 1.1, mat.steel), base, 0.55, z);
  put(fixed, 'mastCollar', cyl(0.92, 0.92, 0.52, mat.steel), base, 20.65, z);
  rod(fixed, 'derrickBackstay', mat.dark, 0.05, [base, 20.7, z], [base - 9, 0, z]);
  rod(fixed, 'derrickPin', mat.steel, 0.44, [foot.x, 3, z - 0.65], [foot.x, 3, z + 0.65]);
  const arm = pivot(name + 'Derrick', foot.x, foot.y, z);
  body.add(arm);
  rod(arm, 'cargoDerricks', mat.ivory, 0.38, [0, 0, 0], [length, 0, 0]);
  for (const x of [1.1, 11, 20.7, 21.8]) rod(arm, 'boomBand', mat.gold, 0.41, [x - 0.09, 0, 0], [x + 0.09, 0, 0]);
  rod(arm, 'tipSheave', mat.steel, 0.52, [22, 0, -0.24], [22, 0, 0.24]);
  mergeStaticByMaterial(arm, 'boomAssembly');
  const stay = connect(body, name + 'DerrickStay', 0.058);
  const liftingLine = connect(body, name + 'HookCable', 0.047);
  const hook = pivot(name + 'Hook');
  body.add(hook);
  box(hook, 'hookBlock', mat.gold, 0, -0.29, 0, 0.54, 0.58, 0.4, 0.07);
  put(
    hook,
    'liftingHook',
    new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.061, 12, 40, Math.PI * 1.65), mat.dark),
    0,
    -0.76,
    0,
  ).rotation.z = Math.PI / 2;
  const minAngle = Math.asin(2 / length);
  const supportX = foot.x + 20 * Math.cos(minAngle);
  const supportH = 3 + 20 * Math.sin(minAngle) - 0.38;
  box(fixed, 'boomCrutch', mat.steel, supportX, supportH / 2, z, 0.51, supportH, 0.7);
  box(fixed, 'boomRest', mat.steel, supportX, supportH - 0.1, z, 0.8, 0.2, 1.3);
  const tip = new THREE.Vector3();
  function update() {
    const angle = minAngle + (asset.get(name + 'Luff') ?? 0) * rad;
    arm.rotation.z = angle;
    tip.set(length * Math.cos(angle), length * Math.sin(angle), 0).add(foot);
    stay(mastHead, tip);
    hook.position.copy(tip);
    // ❓ asumsi: batasi lintasan kait di atas pipa dan alat dek.
    const clear = THREE.MathUtils.smoothstep(Math.abs(tip.x - supportX), 0.95, 1.85);
    const stop = THREE.MathUtils.lerp(supportH + 1.3, 3.8, clear);
    hook.position.y = THREE.MathUtils.lerp(
      tip.y - 1,
      Math.min(tip.y - 1, stop),
      (asset.get(name + 'Hoist') ?? 0) / 100,
    );
    liftingLine(tip, hook.position);
  }
  asset.addJoint(name + 'Luff', {
    label: 'Angkat lengan ' + label,
    group: 'Derek selang',
    type: 'fn',
    max: 54,
    unit: '°',
    apply: update,
    pivots: [{ obj: arm, axis: 'z', sign: 1 }],
  });
  asset.addJoint(name + 'Hoist', {
    label: 'Ulur kait ' + label,
    group: 'Derek selang',
    type: 'fn',
    max: 100,
    unit: '%',
    apply: update,
  });
}

// 📷 Keppel, 📐 rantai Ø132 mm. ❓ asumsi dimensi mata, letak pipa dan batas turun untuk inspeksi.
export function buildAnchor(asset, body, fixed, side, drum) {
  const id = side < 0 ? 'port' : 'starboard';
  const z = side * 22.8;
  const x = 212;
  const y = -2.5;
  rod(fixed, 'hawsePipe', mat.hull, 1.23, [207, -1.4, side * 15], [x, y, z]);
  put(
    fixed,
    'hawseLip',
    new THREE.Mesh(new THREE.TorusGeometry(0.91, 0.31, 36, 48), mat.steel),
    x,
    y,
    z,
  ).rotation.x = Math.PI / 2;
  rod(fixed, 'chainGuide', mat.steel, 0.8, [207, 0, side * 15], [207, 0.86, side * 15]);
  const anchor = pivot(id + 'Anchor', x, y, z);
  body.add(anchor);
  const shank = new THREE.Shape();
  shank.moveTo(-0.24, -0.32);
  shank.lineTo(-0.5, -5.55);
  shank.lineTo(0.5, -5.55);
  shank.lineTo(0.24, -0.32);
  shank.closePath();
  put(anchor, 'anchorShank', extrude(shank, 0.66, mat.dark, { bevel: 0.045 }), 0, 0, -0.33);
  put(anchor, 'anchorEye', new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.135, 24, 40), mat.dark), 0, -0.28, 0);
  rod(anchor, 'anchorCrown', mat.dark, 0.55, [-1.82, -5.48, 0], [1.82, -5.48, 0]);
  for (const sign of sides) {
    const fluke = new THREE.Shape();
    fluke.moveTo(-0.48, -5.55);
    fluke.lineTo(0.49, -5.55);
    fluke.lineTo(0.8, -4.44);
    fluke.lineTo(0.04, -2.22);
    fluke.lineTo(-0.8, -4.44);
    fluke.closePath();
    put(anchor, 'anchorFluke', extrude(fluke, 0.64, mat.dark, { bevel: 0.06 }), sign * 1.44, 0, -0.32);
  }
  mergeStaticByMaterial(anchor, 'anchorAssembly');
  const linkGeo = new THREE.TorusGeometry(0.243, 0.066, 11, 36);
  linkGeo.scale(1, 1.43, 1);
  const pitch = 0.53;
  const maxDrop = 16;
  const chain = new THREE.InstancedMesh(linkGeo, mat.dark, Math.ceil(maxDrop / pitch) + 1);
  put(body, id + 'AnchorChain', chain, x, y, z);
  const matrix = new THREE.Matrix4();
  const trackStart = new THREE.Vector3(200.52, 2.59, side * 11.4);
  const trackEnd = new THREE.Vector3(207, 0.66, side * 15);
  const travel = trackEnd.clone().sub(trackStart);
  const trackLength = travel.length();
  const axis = new THREE.Quaternion().setFromUnitVectors(up, travel.normalize());
  const track = new THREE.InstancedMesh(linkGeo, mat.dark, Math.ceil(trackLength / pitch) + 1);
  put(body, id + 'DeckChain', track, 0, 0, 0);
  const point = new THREE.Vector3();
  const rotation = new THREE.Matrix4().makeRotationFromQuaternion(axis);
  asset.addJoint(id + 'AnchorDrop', {
    label: side < 0 ? 'Jangkar kiri' : 'Jangkar kanan',
    group: 'Jangkar',
    type: 'fn',
    max: maxDrop,
    unit: 'm',
    pivots: [{ obj: drum, axis: 'z', sign: -1 }],
    apply(drop) {
      anchor.position.y = y - drop;
      drum.rotation.z = -drop;
      chain.count = Math.ceil(drop / pitch);
      for (let i = 0; i < chain.count; i++) {
        matrix.makeRotationY((i * Math.PI) / 2).setPosition(0, -drop + (i + 0.5) * pitch, 0);
        chain.setMatrixAt(i, matrix);
      }
      const phase = drop % pitch;
      track.count = Math.floor((trackLength - phase) / pitch) + 1;
      for (let i = 0; i < track.count; i++) {
        const t = (i * pitch + phase) / trackLength;
        point.lerpVectors(trackStart, trackEnd, t);
        matrix
          .makeRotationY(((i + Math.floor(drop / pitch)) * Math.PI) / 2)
          .premultiply(rotation)
          .setPosition(point);
        track.setMatrixAt(i, matrix);
      }
      for (const mesh of [track, chain]) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingBox();
        mesh.computeBoundingSphere();
      }
    },
  });
}
