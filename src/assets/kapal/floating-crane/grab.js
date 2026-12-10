// Clamshell grab 2-rahang simetris (clamshellGrab) dengan 4 push-rod dinamis & muatan biji.
import * as THREE from 'three';
import {
  rbox,
  cyl,
  extrude,
  at,
  nm,
  pivot,
  BEVEL_PRESET,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { M } from '../../../core/materials.js';

const PI = Math.PI;
const DEG = PI / 180;
const _up = new THREE.Vector3(0, 1, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();

function orientRod(mesh, a, b) {
  _dir.subVectors(b, a);
  const len = Math.max(1e-3, _dir.length());
  _mid.addVectors(a, b).multiplyScalar(0.5);
  mesh.position.copy(_mid);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(_up, _dir.normalize());
}

export function buildClamshellGrab(spec, mats) {
  const grabGroup = pivot('clamshellGrab', 0, 0, 0);
  const s = Math.cbrt(spec.grabM3 / 14); // skala proporsional 10 / 14 / 18 m³

  // Kepala puli atas (holding head) di y = 0 .. -0.55*s
  const headG = new THREE.Group();
  headG.add(nm('grabUpperHead', at(rbox(1.35 * s, 0.52 * s, 1.38 * s, M.darkSteel, BEVEL_PRESET.steel), 0, -0.26 * s, 0)));
  for (const rz of [-0.52, -0.18, +0.18, +0.52]) {
    headG.add(nm('grabRopeClevis', at(cyl(0.07, 0.07, 0.24, M.steel), 0, 0.06, rz)));
  }
  headG.add(nm('grabGuideTube', at(rbox(0.36 * s, 1.20 * s, 0.36 * s, M.darkSteel, BEVEL_PRESET.steel), 0, -1.0 * s, 0)));
  mergeStaticByMaterial(headG, 'grabUpperHead', { recursive: true });
  grabGroup.add(headG);

  // Balok engsel bawah (lower beam)
  const lowerY = -1.60 * s;
  const jawPivotZ = 0.16 * s;
  const lbG = new THREE.Group();
  lbG.add(nm('grabLowerBeam', at(rbox(2.1 * s, 0.36 * s, 0.68 * s, M.darkSteel, BEVEL_PRESET.steel), 0, lowerY, 0)));
  for (const sz of [-jawPivotZ, +jawPivotZ]) {
    const pin = cyl(0.065 * s, 0.065 * s, 2.35 * s, M.steel);
    pin.rotation.z = PI / 2;
    lbG.add(nm('grabHingePin', at(pin, 0, lowerY, sz)));
  }
  mergeStaticByMaterial(lbG, 'grabLowerBeam', { recursive: true });
  grabGroup.add(lbG);

  // 2 Rahang sendok lengkung simetris (lebar along X, membuka along ±Z)
  const jawW = 2.35 * s;
  const makeJaw = (side) => {
    const jp = pivot(side > 0 ? 'grabJawPosZ' : 'grabJawNegZ', 0, lowerY, side * jawPivotZ);
    const sh = new THREE.Shape();
    const pts = [
      [side * -jawPivotZ, -1.42 * s],
      [side * 0.85 * s, -1.36 * s],
      [side * 1.32 * s, -0.82 * s],
      [side * 1.26 * s, 0.14 * s],
      [side * 0.92 * s, 0.18 * s],
      [side * 1.04 * s, -0.72 * s],
      [side * 0.68 * s, -1.14 * s],
      [side * (-jawPivotZ + 0.06 * s), -1.18 * s],
    ];
    sh.moveTo(pts[0][0], pts[0][1]);
    if (side > 0) for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    else for (let i = pts.length - 1; i >= 1; i--) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();

    const jg = new THREE.Group();
    const shell = extrude(sh, jawW, mats.grab, { bevel: 0.015, curveSegments: 4, bevelSegments: 1 });
    shell.geometry.translate(0, 0, -jawW / 2);
    shell.geometry.rotateY(-PI / 2);
    jg.add(nm('grabJawShell', shell));
    jg.add(nm('grabCuttingLip', at(rbox(jawW + 0.04, 0.12 * s, 0.18 * s, M.darkSteel, BEVEL_PRESET.plate), 0, -1.36 * s, side * (-jawPivotZ + 0.08 * s))));
    mergeStaticByMaterial(jg, side > 0 ? 'grabJawPosZ' : 'grabJawNegZ', { recursive: true });
    jp.add(jg);
    return jp;
  };
  const jawPos = makeJaw(+1);
  const jawNeg = makeJaw(-1);
  grabGroup.add(jawPos, jawNeg);

  // Muatan biji curah opsional di dalam rahang (menyusut saat rahang terbuka)
  const cargoMesh = nm('grabCargoFill', at(rbox(jawW * 0.86, 0.85 * s, 1.55 * s, mats.cargo, BEVEL_PRESET.steel), 0, lowerY - 0.68 * s, 0));
  grabGroup.add(cargoMesh);

  // 4 Batang tekan (push rods) dinamis dari kepala atas ke bahu luar rahang
  const headLugX = 0.62 * s;
  const headLugY = -0.34 * s;
  const headLugZ = 0.56 * s;
  const jawLugX = 1.05 * s;
  const jawLugY = 0.10 * s;
  const jawLugZ = 1.18 * s;
  const rods = [];
  for (const sx of [-1, +1]) {
    for (const sz of [-1, +1]) {
      const rod = cyl(0.055 * s, 0.055 * s, 1.0, M.darkSteel, 20);
      rod.name = 'grabPushRod';
      grabGroup.add(rod);
      rods.push({ rod, sx, sz });
    }
  }

  // Anchor socket grabMouth di bawah rahang
  const grabMouthAnchor = new THREE.Object3D();
  grabMouthAnchor.name = 'grabMouthAnchor';
  grabMouthAnchor.position.set(0, lowerY - 1.48 * s, 0);
  grabGroup.add(grabMouthAnchor);

  const applyGrabOpen = (deg) => {
    const rad = deg * DEG;
    jawPos.rotation.x = -rad;
    jawNeg.rotation.x = +rad;
    for (const { rod, sx, sz } of rods) {
      _pA.set(sx * headLugX, headLugY, sz * headLugZ);
      const ly = jawLugY;
      const lz = sz * jawLugZ;
      const ang = -sz * rad;
      const ry = ly * Math.cos(ang) - lz * Math.sin(ang);
      const rz = ly * Math.sin(ang) + lz * Math.cos(ang);
      _pB.set(sx * jawLugX, lowerY + ry, sz * jawPivotZ + rz);
      orientRod(rod, _pA, _pB);
    }
    const fillScale = Math.max(0.01, 1 - THREE.MathUtils.clamp((deg - 15) / 35, 0, 1));
    cargoMesh.visible = deg < 48;
    cargoMesh.scale.set(1, fillScale, fillScale);
  };

  return {
    grabGroup,
    grabMouthAnchor,
    jawPivots: [
      { obj: jawPos, axis: 'x', sign: -1 },
      { obj: jawNeg, axis: 'x', sign: +1 },
    ],
    applyGrabOpen,
  };
}
