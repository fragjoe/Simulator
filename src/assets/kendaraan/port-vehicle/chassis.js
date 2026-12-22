// Sasis tangga I-beam, gardan, & roda InstancedMesh (profil ban lathe pejal 100% rapat velg
// seperti T bulk-truck, outward-wound, kemudi ±35°, Box3 beku R-SCALE-01, 📐 REF-046).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, lathe, ibeam, BEVEL_PRESET, at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';

const PI = Math.PI;
const DUAL_GAP = 0.045;

// Geometri 1 ban tunggal atau 1 pasang ban ganda (profil lathe pejal rapat velg, 0 celah tembus!).
function buildWheelGeometries(wheelR, tireW, { dual = false, lugs = 6 } = {}) {
  const r = wheelR;
  const hw = tireW * 0.5;
  const rimR = r * (lugs === 6 ? 0.61 : 0.55); // ❓ proporsi velg armada modern
  const offsets = dual ? [-(tireW + DUAL_GAP) * 0.5, +(tireW + DUAL_GAP) * 0.5] : [0];

  // Profil ban standar bulk-truck (R-MESH-02 outward-wound: y naik -hw -> +hw, menempel rapat ke rimR)
  const tyreProf = [
    [rimR - 0.012, -hw * 0.76],
    [rimR + (r - rimR) * 0.34, -hw * 0.95],
    [r - 0.038, -hw * 0.98],
    [r - 0.012, -hw * 0.85],
    [r, -hw * 0.60],
    [r, -hw * 0.18],
    [r - 0.005, 0.0],
    [r, +hw * 0.18],
    [r, +hw * 0.60],
    [r - 0.012, +hw * 0.85],
    [r - 0.038, +hw * 0.98],
    [rimR + (r - rimR) * 0.34, +hw * 0.95],
    [rimR - 0.012, +hw * 0.76],
  ];

  const rimProf = [
    [0.045, -hw * 0.44],
    [rimR * 0.72, -hw * 0.44],
    [rimR + 0.008, -hw * 0.78],
    [rimR * 0.94, -hw * 0.60],
    [rimR * 0.94, +hw * 0.60],
    [rimR + 0.008, +hw * 0.78],
    [rimR * 0.72, +hw * 0.44],
    [0.045, +hw * 0.44],
  ];

  const tyreG = new THREE.Group();
  const rimG = new THREE.Group();
  const hubG = new THREE.Group();
  for (const dz of offsets) {
    const t = lathe(tyreProf, M.rubber);
    t.rotation.x = PI / 2;
    tyreG.add(at(t, 0, 0, dz));

    const rm = lathe(rimProf, M.steel);
    rm.rotation.x = PI / 2;
    rimG.add(at(rm, 0, 0, dz));

    // ❓ Enam palang per sisi, memakai instans velg yang sama.
    if (lugs === 6) {
      for (const side of [-1,1]) {
        for (let j = 0; j < 6; j++) {
          const angle = j * PI / 3;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(rimR*0.63,0.042,0.035), M.steel);
          spoke.rotation.z = angle + 0.15;
          rimG.add(at(spoke, rimR*0.62*Math.cos(angle), rimR*0.62*Math.sin(angle), dz+side*hw*0.69));
        }
      }
    }
    const hb = cyl(r * 0.22, r * 0.24, tireW * 0.84, M.darkSteel);
    hb.rotation.x = PI / 2;
    hubG.add(at(hb, 0, 0, dz));

    const lugR = r * 0.36;
    for (let k = 0; k < lugs; k++) {
      const a = (k / lugs) * PI * 2;
      const lug = cyl(0.011, 0.011, tireW * 0.72, M.darkSteel);
      lug.rotation.x = PI / 2;
      hubG.add(at(lug, Math.cos(a) * lugR, Math.sin(a) * lugR, dz));
    }
  }
  if (dual) {
    const sp = cyl(0.11, 0.11, tireW + DUAL_GAP + 0.04, M.darkSteel);
    sp.rotation.x = PI / 2;
    hubG.add(sp);
  }
  mergeStaticByMaterial(tyreG, dual ? 'dualTyre' : 'singleTyre');
  mergeStaticByMaterial(rimG, dual ? 'dualRim' : 'singleRim');
  mergeStaticByMaterial(hubG, dual ? 'dualHub' : 'singleHub');
  return {
    tyreGeo: tyreG.children[0].geometry,
    rimGeo: rimG.children[0].geometry,
    hubGeo: hubG.children[0].geometry,
  };
}

export function buildVehicleChassis(parent, spec) {
  const {
    bodyW, wheelR, tireW, frontAxleX, rearAxleX,
    chassisX0, chassisX1, railYBot, railYTop, railZ, dualRear = false,
  } = spec;
  const hw = bodyW * 0.5;
  const wheelZFront = hw - tireW * 0.5 - 0.045;
  const wheelZRear = dualRear ? hw - tireW - DUAL_GAP * 0.5 - 0.045 : wheelZFront;

  const wheelSpecs = [
    { x: frontAxleX, z: -wheelZFront, steerable: true, dual: false },
    { x: frontAxleX, z: +wheelZFront, steerable: true, dual: false },
    { x: rearAxleX, z: -wheelZRear, steerable: false, dual: dualRear },
    { x: rearAxleX, z: +wheelZRear, steerable: false, dual: dualRear },
  ];

  const bundles = [];
  const makeBundle = (list, dual, tag) => {
    if (!list.length) return;
    const { tyreGeo, rimGeo, hubGeo } = buildWheelGeometries(wheelR, tireW, { dual, lugs: dualRear ? 8 : 6 });
    const n = list.length;
    const tyreIM = nm(`pvWheel${tag}Tyre`, new THREE.InstancedMesh(tyreGeo, M.rubber, n));
    const rimIM = nm(`pvWheel${tag}Rim`, new THREE.InstancedMesh(rimGeo, M.steel, n));
    const hubIM = nm(`pvWheel${tag}Hub`, new THREE.InstancedMesh(hubGeo, M.darkSteel, n));
    for (const im of [tyreIM, rimIM, hubIM]) {
      im.castShadow = true;
      im.receiveShadow = true;
      im.frustumCulled = false;
      parent.add(im);
    }
    bundles.push({ list, tyreIM, rimIM, hubIM });
  };
  makeBundle(wheelSpecs.filter((w) => !w.dual), false, 'Single');
  makeBundle(wheelSpecs.filter((w) => w.dual), true, 'Dual');

  const _pos = new THREE.Vector3();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3(1, 1, 1);
  const _mat = new THREE.Matrix4();

  const syncWheels = (steerRad = 0, spinRad = 0) => {
    for (const b of bundles) {
      for (let i = 0; i < b.list.length; i++) {
        const w = b.list[i];
        _pos.set(w.x, wheelR, w.z);
        _euler.set(0, w.steerable ? steerRad : 0, spinRad, 'YXZ');
        _quat.setFromEuler(_euler);
        _mat.compose(_pos, _quat, _scale);
        b.tyreIM.setMatrixAt(i, _mat);
        b.rimIM.setMatrixAt(i, _mat);
        b.hubIM.setMatrixAt(i, _mat);
      }
      b.tyreIM.instanceMatrix.needsUpdate = true;
      b.rimIM.instanceMatrix.needsUpdate = true;
      b.hubIM.instanceMatrix.needsUpdate = true;
    }
  };
  syncWheels(0, 0);
  for (const b of bundles) {
    b.tyreIM.computeBoundingBox();
    b.rimIM.computeBoundingBox();
    b.hubIM.computeBoundingBox();
  }

  // Sasis tangga I-beam + gardan + dudukan suspensi + poros kopel + knalpot bawah
  const staticG = new THREE.Group();
  staticG.name = 'vehicleChassis';
  const railLen = chassisX1 - chassisX0;
  const railMidX = (chassisX0 + chassisX1) * 0.5;
  const railH = railYTop - railYBot;
  const railMidY = (railYBot + railYTop) * 0.5;

  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('chassisMainRail', at(ibeam(0.09, railH, railLen, M.darkSteel, { axis: 'x' }), railMidX, railMidY, sz)));
  }
  for (const cx of [chassisX0 + 0.16, rearAxleX, (rearAxleX + frontAxleX) * 0.5, frontAxleX, chassisX1 - 0.16]) {
    staticG.add(nm('chassisCrossMember', at(rbox(0.09, railH * 0.78, railZ * 2 - 0.04, M.darkSteel, BEVEL_PRESET.steel), cx, railMidY, 0)));
  }
  for (const [ax, tag, wz] of [[frontAxleX, 'front', wheelZFront], [rearAxleX, 'rear', wheelZRear]]) {
    const axLen = wz * 2 - (dualRear && tag === 'rear' ? tireW * 1.4 : tireW * 0.7);
    const tubeAx = cyl(0.048, 0.048, axLen, M.castIron);
    tubeAx.rotation.x = PI / 2;
    staticG.add(nm(`${tag}AxleTube`, at(tubeAx, ax, wheelR, 0)));
    const diff = cyl(0.115, 0.115, 0.18, M.castIron);
    diff.rotation.z = PI / 2;
    staticG.add(nm(`${tag}Differential`, at(diff, ax, wheelR, 0)));

    const suspH = Math.max(0.08, railYBot - wheelR + 0.06);
    for (const sz of [-railZ, +railZ]) {
      staticG.add(nm(`${tag}SuspensionMount`, at(rbox(0.14, suspH, 0.08, M.castIron, BEVEL_PRESET.plate), ax, wheelR + suspH * 0.5 - 0.02, sz)));
    }
  }
  const driveShaft = cyl(0.036, 0.036, Math.max(0.4, frontAxleX - rearAxleX - 0.22), M.darkSteel);
  driveShaft.rotation.z = PI / 2;
  staticG.add(nm('driveShaft', at(driveShaft, (frontAxleX + rearAxleX) * 0.5, wheelR + 0.04, 0)));

  const mufX = (rearAxleX + frontAxleX) * 0.5 - 0.15;
  const muf = cyl(0.075, 0.075, 0.56, M.steel);
  muf.rotation.z = PI / 2;
  staticG.add(nm('exhaustMuffler', at(muf, mufX, railYBot + 0.03, -railZ * 0.45)));
  const tailPipe = cyl(0.024, 0.024, Math.max(0.4, mufX - chassisX0 - 0.12), M.steel);
  tailPipe.rotation.z = PI / 2;
  staticG.add(nm('exhaustTailPipe', at(tailPipe, (mufX + chassisX0 + 0.12) * 0.5 - 0.12, railYBot + 0.03, -railZ * 0.45)));

  mergeStaticByMaterial(staticG, 'chassis');
  parent.add(staticG);

  return { syncWheels, wheelSpecs, wheelZFront, wheelZRear };
}
