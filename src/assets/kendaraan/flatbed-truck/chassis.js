// Rangka sasis tangga, roda (InstancedMesh), gardan, tangki, fifth wheel, & rangka semi-trailer
// untuk aset FT Truk Flatbed & Palet Karung (📐 spek/flatbed-truck.md).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, ibeam, pipeBetween, BEVEL_PRESET, at, nm, arcSeg, mergeStaticByMaterial } from '../../../core/helpers.js';

const PI = Math.PI;
const DUAL_GAP = 0.06;

// Spakbor lengkung melingkari 1, 2, atau 3 gandar belakang (extrude kurva asli).
function buildCurvedRearFender(xMinAx, xMaxAx, wheelR, width, mat) {
  const r = wheelR + 0.055;
  const th = 0.032;
  const cy = wheelR;
  const aBack = THREE.MathUtils.degToRad(152);
  const aFront = THREE.MathUtils.degToRad(28);
  const ptsOuter = [];
  const ptsInner = [];
  for (let i = 0; i <= 7; i++) {
    const a = THREE.MathUtils.lerp(aBack, PI * 0.5, i / 7);
    ptsOuter.push([xMinAx + Math.cos(a) * (r + th), cy + Math.sin(a) * (r + th)]);
    ptsInner.push([xMinAx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  for (let i = 0; i <= 7; i++) {
    const a = THREE.MathUtils.lerp(PI * 0.5, aFront, i / 7);
    ptsOuter.push([xMaxAx + Math.cos(a) * (r + th), cy + Math.sin(a) * (r + th)]);
    ptsInner.push([xMaxAx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  const s = new THREE.Shape();
  s.moveTo(ptsOuter[0][0], ptsOuter[0][1]);
  for (let i = 1; i < ptsOuter.length; i++) s.lineTo(ptsOuter[i][0], ptsOuter[i][1]);
  for (let i = ptsInner.length - 1; i >= 0; i--) s.lineTo(ptsInner[i][0], ptsInner[i][1]);
  s.closePath();
  const m = extrude(s, width, mat, { bevel: 0.008, curveSegments: 6, bevelSegments: 1 });
  m.geometry.translate(0, 0, -width * 0.5);
  return m;
}

// Geometri 1 ban tunggal atau 1 pasang ban ganda (profil lathe + velg cekung + hub 8 baut).
function buildWheelGeometries(wheelR, tireW, { dual = false } = {}) {
  const r = wheelR;
  const hw = tireW * 0.5;
  const rimR = r * 0.54;
  const offsets = dual ? [-(tireW + DUAL_GAP) * 0.5, +(tireW + DUAL_GAP) * 0.5] : [0];

  const tyreProf = [
    [rimR - 0.008, -hw * 0.78],
    [rimR + (r - rimR) * 0.36, -hw * 0.96],
    [r - 0.042, -hw * 0.98],
    [r - 0.013, -hw * 0.84],
    [r, -hw * 0.62],
    [r, -hw * 0.14],
    [r - 0.011, 0.0],
    [r, +hw * 0.14],
    [r, +hw * 0.62],
    [r - 0.013, +hw * 0.84],
    [r - 0.042, +hw * 0.98],
    [rimR + (r - rimR) * 0.36, +hw * 0.96],
    [rimR - 0.008, +hw * 0.78],
  ];
  const rimProf = [
    [0.06, -hw * 0.44],
    [rimR * 0.72, -hw * 0.44],
    [rimR + 0.008, -hw * 0.78],
    [rimR * 0.94, -hw * 0.60],
    [rimR * 0.94, +hw * 0.60],
    [rimR + 0.008, +hw * 0.78],
    [rimR * 0.72, +hw * 0.44],
    [0.06, +hw * 0.44],
  ];

  const tyreG = new THREE.Group();
  const rimG = new THREE.Group();
  const hubG = new THREE.Group();
  for (const dz of offsets) {
    const t = lathe(tyreProf, M.rubber);
    // Sambungkan normal pada pertemuan 0° dan 360° tanpa menyatukan UV.
    const normal = t.geometry.attributes.normal;
    const last = normal.count - tyreProf.length;
    const axis = new THREE.Vector3();
    for (let j = 0; j < tyreProf.length; j++) {
      axis.fromBufferAttribute(normal,j).add(new THREE.Vector3().fromBufferAttribute(normal,last+j)).normalize();
      for (const k of [j,last+j]) normal.setXYZ(k,axis.x,axis.y,axis.z);
    }
    t.rotation.x = PI / 2;
    tyreG.add(at(t, 0, 0, dz));

    const rm = lathe(rimProf, M.steel);
    rm.rotation.x = PI / 2;
    rimG.add(at(rm, 0, 0, dz));

    const hb = cyl(r * 0.22, r * 0.24, tireW * 0.90, M.darkSteel);
    hb.rotation.x = PI / 2;
    hubG.add(at(hb, 0, 0, dz));

    const lugR = r * 0.35;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * PI * 2;
      const lug = cyl(0.014, 0.014, tireW * 0.76, M.darkSteel);
      lug.rotation.x = PI / 2;
      hubG.add(at(lug, Math.cos(a) * lugR, Math.sin(a) * lugR, dz));
    }
  }
  if (dual) {
    const spacer = cyl(0.13, 0.13, tireW + DUAL_GAP + 0.06, M.darkSteel);
    spacer.rotation.x = PI / 2;
    hubG.add(spacer);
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

// Kumpulan InstancedMesh roda untuk sasis traktor/rigid atau semi-trailer.
export function createWheelSet(parent, wheelSpecs, wheelR, tireW, namePrefix = 'truckWheel') {
  const singles = wheelSpecs.filter((w) => !w.dual);
  const duals = wheelSpecs.filter((w) => w.dual);
  const bundles = [];

  const makeBundle = (list, dual, tag) => {
    if (!list.length) return;
    const { tyreGeo, rimGeo, hubGeo } = buildWheelGeometries(wheelR, tireW, { dual });
    const n = list.length;
    const tyreIM = nm(`${namePrefix}${tag}Tyre`, new THREE.InstancedMesh(tyreGeo, M.rubber, n));
    const rimIM = nm(`${namePrefix}${tag}Rim`, new THREE.InstancedMesh(rimGeo, M.steel, n));
    const hubIM = nm(`${namePrefix}${tag}Hub`, new THREE.InstancedMesh(hubGeo, M.darkSteel, n));
    for (const im of [tyreIM, rimIM, hubIM]) {
      im.castShadow = true;
      im.receiveShadow = true;
      im.frustumCulled = false;
      parent.add(im);
    }
    bundles.push({ list, tyreIM, rimIM, hubIM });
  };

  makeBundle(singles, false, 'Front');
  makeBundle(duals, true, 'Rear');

  const _pos = new THREE.Vector3();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3(1, 1, 1);
  const _mat = new THREE.Matrix4();

  const sync = (steerRad = 0, spinRad = 0) => {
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
  sync(0, 0);
  // Bekukan boundingBox awal (posisi tegak y=0) agar Box3 fast-vs-exact selalu 0.000 m saat wheelRoll berputar
  for (const b of bundles) {
    b.tyreIM.computeBoundingBox();
    b.rimIM.computeBoundingBox();
    b.hubIM.computeBoundingBox();
  }
  return { bundles, sync };
}

// Bangun lampu belakang + palang pelindung underrun di ujung belakang xBar.
export function addRearBumperAndLights(staticG, lightParent, { xBar, bodyW, railZ, railYBot, mats, prefix = 'rear' }) {
  const hw = bodyW * 0.5;
  staticG.add(nm(`${prefix}UnderrideBar`, at(rbox(0.13, 0.14, bodyW - 0.16, M.darkSteel, BEVEL_PRESET.steel), xBar, 0.56, 0)));
  staticG.add(nm(`${prefix}LampCarrierBeam`, at(rbox(0.13, 0.20, bodyW - 0.12, M.darkSteel, BEVEL_PRESET.steel), xBar + 0.04, Math.max(0.84, railYBot + 0.08), 0)));
  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm(`${prefix}BarBracket`, at(rbox(0.14, 0.42, 0.11, M.darkSteel, BEVEL_PRESET.plate), xBar + 0.08, 0.74, sz)));
  }
  const lampY = Math.max(0.84, railYBot + 0.08);
  for (const sz of [-1, +1]) {
    const lz = sz * (hw - 0.28);
    staticG.add(nm(`${prefix}LampBox`, at(rbox(0.08, 0.17, 0.44, M.castIron, BEVEL_PRESET.plate), xBar - 0.04, lampY, lz)));
    lightParent.add(nm(`${prefix}Taillamp`, at(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.22), mats.taillamp), xBar - 0.082, lampY, lz - sz * 0.06)));
    lightParent.add(nm(`${prefix}TurnLamp`, at(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.11), mats.amberLight), xBar - 0.082, lampY, lz + sz * 0.12)));
    // Pelat reflektor keselamatan merah-kuning di palang bawah
    lightParent.add(nm(`${prefix}Reflector`, at(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.28), mats.amberLight), xBar - 0.068, 0.56, lz)));
  }
  staticG.add(nm(`${prefix}LicensePlate`, at(rbox(0.02, 0.11, 0.42, M.steel, { bevel: 0.003, seg: 1 }), xBar - 0.035, lampY, 0)));
}

// Bangun sasis tangga utama (rigid atau traktor semi-trailer) + perlengkapan bawah + roda.
export function buildTractorChassis(parent, spec, mats) {
  const { cabX0, bodyW, wheelR, tireW, frontAxleX, rearAxles, chassisX0, chassisX1, railYBot, railYTop, railZ, isSemi, fifthX, fifthY } = spec;

  const staticG = new THREE.Group();
  staticG.name = 'ladderChassis';

  const chassisLen = chassisX1 - chassisX0;
  const chassisMidX = (chassisX0 + chassisX1) * 0.5;
  const railH = railYTop - railYBot;
  const railMidY = (railYBot + railYTop) * 0.5;

  // 1. Rel utama sasis tangga (2 I-beam memanjang + palang silang)
  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('chassisMainRail', at(ibeam(0.13, railH, chassisLen, M.darkSteel, { axis: 'x' }), chassisMidX, railMidY, sz)));
  }
  const crossXs = [chassisX0 + 0.28, ...rearAxles, (rearAxles[0] + cabX0) * 0.5, cabX0 - 0.28, chassisX1 - 0.36];
  for (const cx of crossXs) {
    staticG.add(nm('chassisCrossMember', at(rbox(0.13, railH * 0.76, railZ * 2 - 0.06, M.darkSteel, BEVEL_PRESET.plate), cx, railMidY, 0)));
  }

  // 2. Gardan depan kemudi + pegas daun
  const frontTrackZ = bodyW * 0.5 - tireW * 0.5 - 0.08;
  staticG.add(nm('frontAxleBeam', at(rbox(0.13, 0.11, frontTrackZ * 2 - 0.42, M.darkSteel, BEVEL_PRESET.plate), frontAxleX, wheelR, 0)));
  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('frontLeafSpring', at(rbox(0.92, 0.20, 0.095, M.darkSteel, BEVEL_PRESET.plate), frontAxleX, wheelR + 0.14, sz)));
  }

  // 3. Gardan belakang (tunggal 4×2 atau tandem 6×4) + diferensial + suspensi + driveshaft
  const dualCenterZ = bodyW * 0.5 - tireW - DUAL_GAP * 0.5 - 0.08;
  const diffSeg = arcSeg(0.22);
  for (const rx of rearAxles) {
    staticG.add(nm('rearAxleHousing', at(rbox(0.17, 0.17, dualCenterZ * 2 - 0.34, M.darkSteel, BEVEL_PRESET.plate), rx, wheelR, 0)));
    staticG.add(nm('rearDifferential', at(new THREE.Mesh(new THREE.SphereGeometry(0.22, diffSeg, Math.max(12, Math.ceil(diffSeg / 2))), M.castIron), rx, wheelR, 0)));
  }
  const xRearMin = Math.min(...rearAxles);
  const xRearMax = Math.max(...rearAxles);
  const rearMidX = (xRearMin + xRearMax) * 0.5;
  const suspLen = rearAxles.length > 1 ? xRearMax - xRearMin + 0.32 : 1.05;
  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('rearSuspensionBeam', at(rbox(suspLen, 0.22, 0.11, M.darkSteel, BEVEL_PRESET.plate), rearMidX, wheelR + 0.15, sz)));
  }
  if (rearAxles.length > 1) {
    staticG.add(pipeBetween(new THREE.Vector3(rearAxles[0], wheelR, 0), new THREE.Vector3(rearAxles[1], wheelR, 0), 0.045, M.darkSteel, 'driveShaftTandem'));
  }
  staticG.add(pipeBetween(new THREE.Vector3(cabX0 + 0.35, wheelR + 0.12, 0), new THREE.Vector3(rearAxles[0], wheelR, 0), 0.052, M.darkSteel, 'driveShaftMain'));

  // 4. Perlengkapan bawah sasis (tetap di dalam |z| <= 1.14 m agar 100% bebas saat sideRailFold = 170°!)
  const midGapX = (cabX0 - 0.18 + xRearMax + wheelR + 0.24) * 0.5;
  const availGap = Math.max(0.85, cabX0 - 0.22 - (xRearMax + wheelR + 0.26));
  const tankLen = Math.min(1.45, Math.max(0.72, availGap * 0.68));
  const ancZ = Math.min(0.82, bodyW * 0.5 - 0.40);

  // Tangki solar aluminium kanan (+Z) dengan tutup ujung sedikit cembung (lathe, R-FORM-01)
  const tankR = 0.26, tankBodyH = tankLen * 0.5 - 0.035;
  const fuelCyl = lathe([
    [0.01, -tankLen * 0.5], [tankR * 0.72, -tankLen * 0.5 + 0.01], [tankR * 0.96, -tankBodyH - 0.012], [tankR, -tankBodyH],
    [tankR, +tankBodyH], [tankR * 0.96, +tankBodyH + 0.012], [tankR * 0.72, +tankLen * 0.5 - 0.01], [0.01, +tankLen * 0.5],
  ], M.steel);
  fuelCyl.rotation.z = PI / 2;
  staticG.add(nm('fuelTank', at(fuelCyl, midGapX, railYBot - 0.04, +ancZ)));
  staticG.add(nm('fuelTankCap', at(cyl(0.05, 0.05, 0.045, M.darkSteel), midGapX + tankLen * 0.26, railYBot + 0.23, +ancZ)));
  for (const dx of [-tankLen * 0.32, +tankLen * 0.32]) {
    const strap = cyl(0.275, 0.275, 0.055, M.darkSteel);
    strap.rotation.z = PI / 2;
    staticG.add(nm('fuelTankStrap', at(strap, midGapX + dx, railYBot - 0.04, +ancZ)));
    staticG.add(nm('fuelTankBracket', at(rbox(0.07, 0.22, ancZ - railZ + 0.12, M.darkSteel, BEVEL_PRESET.plate), midGapX + dx, railYBot + 0.12, (ancZ + railZ) * 0.5)));
  }

  // Kotak aki + tabung udara rem + kotak perkakas kiri (-Z)
  const battX = midGapX + tankLen * 0.22;
  staticG.add(nm('batteryBox', at(rbox(tankLen * 0.48, 0.38, 0.40, M.darkSteel, BEVEL_PRESET.plate), battX, railYBot - 0.02, -ancZ)));
  staticG.add(nm('batteryBracket', at(rbox(tankLen * 0.36, 0.18, ancZ - railZ + 0.10, M.darkSteel, BEVEL_PRESET.plate), battX, railYBot + 0.06, -(ancZ + railZ) * 0.5)));
  const airX = midGapX - tankLen * 0.26;
  for (const ay of [railYBot - 0.12, railYBot + 0.08]) {
    const airT = cyl(0.095, 0.095, tankLen * 0.40, M.darkSteel);
    airT.rotation.z = PI / 2;
    staticG.add(nm('airBrakeTank', at(airT, airX, ay, -(ancZ - 0.06))));
  }
  staticG.add(nm('airTankBracket', at(rbox(0.06, 0.32, ancZ - railZ + 0.10, M.darkSteel, BEVEL_PRESET.plate), airX, railYBot - 0.02, -(ancZ + railZ) * 0.5)));

  // Kotak perkakas + ban serep gantung + pelindung samping (side underrun) berbraket penuh ke rel sasis (R-MATE-01)
  if (!isSemi) {
    const sideBarZ = bodyW * 0.5 - 0.15; // <= 1.10 m, jauh di dalam engsel side rail (1.255 m)
    const barLen = Math.max(0.70, availGap - 0.44); // rapi di antara roda belakang & kabin, tidak mencuat saat pagar lipat
    const postTopY = railYBot + 0.06;
    const postH = postTopY - 0.43;
    const armLen = sideBarZ - 0.04 - railZ + 0.08;
    for (const sz of [-1, +1]) {
      for (const by of [0.46, 0.64]) {
        staticG.add(nm('sideUnderrunBar', at(rbox(barLen, 0.065, 0.04, M.steel, BEVEL_PRESET.plate), midGapX, by, sz * sideBarZ)));
      }
      for (const dx of [-barLen * 0.34, +barLen * 0.34]) {
        const px = midGapX + dx;
        staticG.add(nm('sideUnderrunPost', at(rbox(0.055, postH, 0.055, M.darkSteel, BEVEL_PRESET.plate), px, 0.43 + postH * 0.5, sz * (sideBarZ - 0.04))));
        staticG.add(nm('sideUnderrunBracket', at(rbox(0.06, 0.07, armLen, M.darkSteel, BEVEL_PRESET.plate), px, postTopY - 0.035, sz * (railZ + (sideBarZ - 0.04 - railZ) * 0.5))));
        staticG.add(pipeBetween(new THREE.Vector3(px, railYBot + 0.02, sz * (railZ + 0.04)), new THREE.Vector3(px, 0.54, sz * (sideBarZ - 0.06)), 0.02, M.darkSteel, 'sideUnderrunBrace'));
      }
    }
    // Kotak perkakas belakang kanan & ban serep gantung di overhang belakang (jika cukup ruang)
    const rearOverhangX = (chassisX0 + 0.35 + xRearMin - wheelR - 0.22) * 0.5;
    if (xRearMin - wheelR - chassisX0 > 0.95) {
      staticG.add(nm('toolBox', at(rbox(0.68, 0.36, 0.42, M.darkSteel, BEVEL_PRESET.plate), rearOverhangX, railYBot - 0.02, +ancZ)));
      staticG.add(nm('toolBoxBracket', at(rbox(0.52, 0.16, ancZ - railZ + 0.10, M.darkSteel, BEVEL_PRESET.plate), rearOverhangX, railYBot + 0.06, +(ancZ + railZ) * 0.5)));
      const spare = cyl(wheelR * 0.88, wheelR * 0.88, tireW * 0.95, M.rubber);
      staticG.add(nm('spareWheel', at(spare, rearOverhangX, railYBot - 0.18, 0)));
      staticG.add(nm('spareWheelCarrier', at(rbox(0.56, 0.06, railZ * 2, M.darkSteel, BEVEL_PRESET.plate), rearOverhangX, railYBot - 0.02, 0)));
    }
  }

  // 5. Spakbor lengkung roda belakang + mudflap karet + 3 penopang ke sasis (depan, tengah, belakang, R-MATE-01)
  const fenderW = tireW * 2 + DUAL_GAP + 0.04;
  const fenderMidR = wheelR + 0.055 + 0.016;
  const mudflapX = xRearMin - fenderMidR * Math.cos(THREE.MathUtils.degToRad(28));
  const mudflapTopY = wheelR + fenderMidR * Math.sin(THREE.MathUtils.degToRad(28));
  const frontLipX = xRearMax + fenderMidR * Math.cos(THREE.MathUtils.degToRad(34));
  const frontLipY = wheelR + fenderMidR * Math.sin(THREE.MathUtils.degToRad(34));
  for (const sz of [-1, +1]) {
    const fender = buildCurvedRearFender(xRearMin, xRearMax, wheelR, fenderW, M.darkSteel);
    staticG.add(nm('rearMudguard', at(fender, 0, 0, sz * dualCenterZ)));
    staticG.add(nm('rearMudflap', at(rbox(0.028, 0.46, fenderW - 0.04, M.rubber, { bevel: 0.005, seg: 1 }), mudflapX, mudflapTopY - 0.22, sz * dualCenterZ)));
    staticG.add(pipeBetween(new THREE.Vector3(frontLipX - 0.04, railYBot + 0.04, sz * railZ), new THREE.Vector3(frontLipX - 0.03, frontLipY, sz * (dualCenterZ + fenderW * 0.36)), 0.022, M.darkSteel, 'mudguardBracket'));
    staticG.add(pipeBetween(new THREE.Vector3(mudflapX + 0.04, railYBot + 0.04, sz * railZ), new THREE.Vector3(mudflapX + 0.03, mudflapTopY, sz * (dualCenterZ + fenderW * 0.36)), 0.022, M.darkSteel, 'mudguardBracket'));
    staticG.add(pipeBetween(new THREE.Vector3(rearMidX, railYTop - 0.06, sz * railZ), new THREE.Vector3(rearMidX, wheelR * 2 + 0.05, sz * (dualCenterZ + fenderW * 0.32)), 0.024, M.darkSteel, 'mudguardBracket'));
  }

  // 6. Fifth wheel & catwalk khusus traktor Semi-Trailer, atau bumper belakang khusus rigid (recessed di bawah apron dek agar bebas tailgate lipat)
  if (isSemi) {
    staticG.add(nm('fifthWheelBase', at(rbox(1.06, 0.14, 1.00, M.darkSteel, BEVEL_PRESET.steel), fifthX, railYTop + 0.07, 0)));
    staticG.add(nm('fifthWheelPlate', at(cyl(0.50, 0.54, 0.08, M.castIron), fifthX, fifthY - 0.04, 0)));
    const cwLen = Math.max(0.65, cabX0 - (fifthX + 0.65));
    staticG.add(nm('tractorCatwalk', at(rbox(cwLen, 0.045, 1.08, M.grating, { bevel: 0.004, seg: 1 }), cabX0 - cwLen * 0.5 - 0.10, railYTop + 0.03, 0)));
  } else {
    addRearBumperAndLights(staticG, parent, { xBar: chassisX0 + 0.02, bodyW, railZ, railYBot, mats, prefix: 'rear' });
  }

  mergeStaticByMaterial(staticG, 'ladderChassis', { recursive: true });
  parent.add(staticG);

  // 7. InstancedMesh seluruh roda rigid/traktor (menapak eksak y = 0!)
  const wheelSpecs = [
    { x: frontAxleX, z: -frontTrackZ, dual: false, steerable: true },
    { x: frontAxleX, z: +frontTrackZ, dual: false, steerable: true },
  ];
  for (const rx of rearAxles) {
    wheelSpecs.push({ x: rx, z: -dualCenterZ, dual: true, steerable: false });
    wheelSpecs.push({ x: rx, z: +dualCenterZ, dual: true, steerable: false });
  }
  const wheelSet = createWheelSet(parent, wheelSpecs, wheelR, tireW, 'truckWheel');
  return { wheelSet, staticG };
}

// Bangun sasis semi-trailer (koordinat lokal relatif terhadap kingpin fifthX): 2 I-beam gooseneck,
// landing gear teleskopik, tridem 3 gandar (12 ban), spakbor lengkung, & bumper belakang.
export function buildSemiTrailerChassis(trailerPivot, spec, mats) {
  const { bodyW, wheelR, tireW, fifthX, fifthY, deckX0, deckX1, deckHeight, trailerAxles, railZ } = spec;
  const staticG = new THREE.Group();
  staticG.name = 'trailerChassis';

  const lx0 = deckX0 - fifthX;
  const lx1 = deckX1 - fifthX;
  const mainBeamYTop = deckHeight - 0.14;
  const mainBeamH = 0.28;
  const mainBeamMidY = mainBeamYTop - mainBeamH * 0.5;
  const len = lx1 - lx0 - 0.24;
  const midX = (lx0 + lx1) * 0.5;

  // 2 balok I-beam utama trailer + pelat kingpin depan
  for (const sz of [-railZ, +railZ]) {
    // ❓ Dek rendah di antara kaki dan tridem, sumbu X relatif ke kingpin.
    if (spec.workBody === 'dolly') {
      for (const x of [lx0+2.16,lx1-2.16]) staticG.add(nm('dollyBeam',at(ibeam(.14,mainBeamH,4.24,M.darkSteel,{axis:'x'}),x,mainBeamMidY,sz)));
    } else if (spec.workBody === 'lowbed') {
      for (const [start,end,drop] of [[lx0,-7.21,0],[-7.21,-2.65,.49],[-2.65,lx1,0]]) {
        staticG.add(nm('lowFrame', at(ibeam(.14,mainBeamH,end-start,M.darkSteel,{axis:'x'}),(start+end)/2,mainBeamMidY-drop,sz)));
      }
    } else staticG.add(nm('trailerMainBeam', at(ibeam(0.14, mainBeamH, len, M.darkSteel, { axis: 'x' }), midX, mainBeamMidY, sz)));
  }
  staticG.add(nm('kingpinPlate', at(rbox(1.10, 0.08, railZ * 2 + 0.30, M.darkSteel, BEVEL_PRESET.plate), 0, fifthY + 0.04, 0)));
  staticG.add(nm('kingpinPin', at(cyl(0.055, 0.055, 0.12, M.castIron), 0, fifthY - 0.02, 0)));

  // ❓ Dudukan leher sasis peti kemas mengikuti tinggi pelana masing-masing.
  if(spec.workBody?.startsWith('iso')){
    const neck=mainBeamYTop-fifthY-.08;
    if(neck>0)staticG.add(nm('neckBlock',at(rbox(.72,neck,1.04,M.darkSteel),0,fifthY+.08+neck/2,0)));
  }
  // Kaki penyangga teleskopik (landing gear, terangkat rapi di y = 0.42 m saat digandeng)
  const lgX = spec.workBody==='dolly'?-1.89:-2.35; // bebas ban belakang traktor saat articulateYaw = ±45°!
  for (const sz of [-0.78, +0.78]) {
    staticG.add(nm('landingGearLeg', at(rbox(0.13, 0.62, 0.13, M.darkSteel, BEVEL_PRESET.plate), lgX, mainBeamYTop - 0.34, sz)));
    const extra=Math.max(0,deckHeight-1.35);
    staticG.add(nm('landingGearInner', at(rbox(0.095, 0.26+extra, 0.095, M.steel, BEVEL_PRESET.plate), lgX, 0.52+extra/2, sz)));
    staticG.add(nm('landingGearShoe', at(rbox(0.28, 0.055, 0.22, M.darkSteel, BEVEL_PRESET.plate), lgX, 0.41, sz)));
    staticG.add(pipeBetween(new THREE.Vector3(lgX, 0.66, sz), new THREE.Vector3(lgX - 0.45, mainBeamYTop - 0.08, sz), 0.028, M.darkSteel, 'landingGearBrace'));
  }
  staticG.add(pipeBetween(new THREE.Vector3(lgX, 0.72, -0.78), new THREE.Vector3(lgX, 0.72, +0.78), 0.032, M.darkSteel, 'landingGearCross'));

  // Tridem 3 gandar belakang (12 ban ganda)
  const localAxles = trailerAxles.map((ax) => ax - fifthX);
  const dualCenterZ = bodyW * 0.5 - tireW - DUAL_GAP * 0.5 - 0.08;
  const xMin = Math.min(...localAxles);
  const xMax = Math.max(...localAxles);
  const midAx = (xMin + xMax) * 0.5;
  for (const lx of localAxles) {
    staticG.add(nm('trailerAxleBeam', at(rbox(0.15, 0.15, dualCenterZ * 2 - 0.34, M.darkSteel, BEVEL_PRESET.plate), lx, wheelR, 0)));
  }
  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('trailerSuspensionBeam', at(rbox(xMax - xMin + 0.40, 0.22, 0.11, M.darkSteel, BEVEL_PRESET.plate), midAx, wheelR + 0.16, sz)));
  }

  // Spakbor lengkung tridem + mudflap menempel ujung spakbor + side underrun bar
  const fenderW = tireW * 2 + DUAL_GAP + 0.04;
  const fenderMidR = wheelR + 0.055 + 0.016;
  const trMudflapX = xMin - fenderMidR * Math.cos(THREE.MathUtils.degToRad(28));
  const trMudflapTopY = wheelR + fenderMidR * Math.sin(THREE.MathUtils.degToRad(28));
  for (const sz of [-1, +1]) {
    const fender = buildCurvedRearFender(xMin, xMax, wheelR, fenderW, M.darkSteel);
    staticG.add(nm('trailerMudguard', at(fender, 0, 0, sz * dualCenterZ)));
    staticG.add(nm('trailerMudflap', at(rbox(0.028, 0.46, fenderW - 0.04, M.rubber, { bevel: 0.005, seg: 1 }), trMudflapX, trMudflapTopY - 0.22, sz * dualCenterZ)));
    // Pelindung samping trailer berbraket penuh ke balok I-beam utama (R-MATE-01)
    if(spec.workBody==='dolly')continue;
    const barX0 = xMax + wheelR + 0.35;
    const barX1 = lgX - 0.35;
    const barLen = Math.max(1.0, barX1 - barX0);
    const barMid = (barX0 + barX1) * 0.5;
    const sideBarZ = bodyW * 0.5 - 0.15;
    const trPostTop = mainBeamYTop - (spec.workBody === 'lowbed' ? .57 : .08);
    const trPostH = trPostTop - 0.44;
    const trArmLen = sideBarZ - 0.05 - railZ + 0.08;
    for (const by of [0.48, 0.68]) {
      staticG.add(nm('trailerSideUnderrun', at(rbox(barLen, 0.07, 0.04, M.steel, BEVEL_PRESET.plate), barMid, by, sz * sideBarZ)));
    }
    for (let k = 0; k < 3; k++) {
      const px = THREE.MathUtils.lerp(barX0 + 0.4, barX1 - 0.4, k / 2);
      staticG.add(nm('trailerSidePost', at(rbox(0.055, trPostH, 0.055, M.darkSteel, BEVEL_PRESET.plate), px, 0.44 + trPostH * 0.5, sz * (sideBarZ - 0.05))));
      staticG.add(nm('trailerSideBracket', at(rbox(0.06, 0.075, trArmLen, M.darkSteel, BEVEL_PRESET.plate), px, trPostTop - 0.04, sz * (railZ + (sideBarZ - 0.05 - railZ) * 0.5))));
    }
  }

  // Bumper & lampu belakang trailer (recessed di bawah apron dek agar bebas tailgate lipat)
  if(spec.workBody!=='extend')addRearBumperAndLights(staticG, trailerPivot, { xBar: lx0 + 0.12, bodyW, railZ, railYBot: 0.78, mats, prefix: 'trailerRear' });

  mergeStaticByMaterial(staticG, 'trailerChassis', { recursive: true });
  trailerPivot.add(staticG);

  const wheelSpecs = [];
  for (const lx of localAxles) {
    wheelSpecs.push({ x: lx, z: -dualCenterZ, dual: true, steerable: false });
    wheelSpecs.push({ x: lx, z: +dualCenterZ, dual: true, steerable: false });
  }
  const wheelSet = createWheelSet(trailerPivot, wheelSpecs, wheelR, tireW, 'trailerWheel');
  return { wheelSet, staticG };
}
