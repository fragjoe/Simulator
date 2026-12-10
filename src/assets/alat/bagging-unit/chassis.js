// Sasis beroda (wheelChassis) & 4 kaki outrigger hidrolik (outriggerLegs) untuk Mobile Bagging Unit (BU).
// Alas ban dan telapak outrigger saat terbentang (deploy = 1) menyentuh tepat y = 0.000 (R-MATE-01, R-KIN-02).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, ibeam, BEVEL_PRESET, at, nm, pivot, mergeStaticByMaterial } from '../../../core/helpers.js';

// Bangun 1 rakitan roda ganda (dual tyre): ban luar dimasukkan ke staticGroup (agar tergabung & Box3 fast=exact di y=0),
// sementara velg, hub, palang & mur roda digabung per material di dalam spin hub yang berputar sinkron saat travel.
function buildDualWheelAssembly(ax, wheelR, trackZ, tyreW, sideSign, staticGroup, rotatingHubs) {
  const rimR = wheelR * 0.55; // 0.55 * sqrt(2) = 0.78 < 1.0 → fast AABB tetap aman di atas y = 0!
  const hubR = wheelR * 0.24;
  const offsetsZ = [sideSign * 0.14, sideSign * -0.14];

  for (const oz of offsetsZ) {
    // Ban karet luar (simetris aksial, tegak di sumbu Z)
    const tyre = cyl(wheelR, wheelR, tyreW, M.rubber, 24);
    tyre.rotation.x = Math.PI / 2;
    staticGroup.add(nm('tyreTread', at(tyre, ax, wheelR, trackZ + oz)));

    // Cincin samping ban (sidewall bevel visual)
    const sideRing = cyl(wheelR * 0.86, wheelR * 0.86, tyreW + 0.014, M.castIron, 20);
    sideRing.rotation.x = Math.PI / 2;
    staticGroup.add(nm('tyreSidewall', at(sideRing, ax, wheelR, trackZ + oz)));
  }

  // Grup berputar untuk velg, palang visual, dan mur roda (digabung per material → 3 mesh/roda)
  const spin = pivot('wheelSpinHub', ax, wheelR, trackZ);
  for (const oz of offsetsZ) {
    const rim = cyl(rimR, rimR, tyreW + 0.022, M.steel, 18);
    rim.rotation.x = Math.PI / 2;
    spin.add(nm('wheelRim', at(rim, 0, 0, oz)));

    const hub = cyl(hubR, hubR, tyreW + 0.05, M.darkSteel, 14);
    hub.rotation.x = Math.PI / 2;
    spin.add(nm('wheelHub', at(hub, 0, 0, oz)));
  }

  // 6 mur roda + palang penanda putaran di sisi luar agar putaran roda terbaca jelas
  const outerZ = sideSign * (0.14 + tyreW / 2 + 0.018);
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI * 2) / 6;
    const lr = rimR * 0.68;
    const lug = cyl(0.018, 0.018, 0.028, M.steel, 8);
    lug.rotation.x = Math.PI / 2;
    spin.add(nm('wheelLug', at(lug, Math.cos(ang) * lr, Math.sin(ang) * lr, outerZ)));
  }
  spin.add(nm('wheelSpoke', at(rbox(rimR * 1.35, 0.036, 0.018, M.safetyYel, BEVEL_PRESET.plate), 0, 0, outerZ)));

  mergeStaticByMaterial(spin, 'wheelSpinHub');
  rotatingHubs.push(spin);
  return spin;
}

export function buildWheelChassis(dim) {
  const g = new THREE.Group();
  g.name = 'wheelChassis';

  const { contL, contW, chassisH, wheelR } = dim;
  const tyreW = 0.22; // ❓ lebar ban industri ganda
  const axleXs = [-1.85, 1.85]; // ❓ posisi 2 gardan sasis
  const railZ = 0.72; // ❓ jarak balok memanjang sasis dari pusat
  const deckBotY = chassisH; // 0.85 m
  const beamH = 0.22;
  const beamY = deckBotY - beamH / 2; // 0.74 m

  const staticGroup = new THREE.Group();
  staticGroup.name = 'chassisStatic';

  // 2 balok memanjang utama I-beam sepanjang kontainer
  for (const sz of [-1, 1]) {
    staticGroup.add(nm('chassisMainBeam', at(ibeam(0.16, beamH, contL - 0.12, M.darkSteel, { axis: 'x' }), 0, beamY, sz * railZ)));
  }

  // 5 balok melintang pengikat sasis (cross-members)
  for (const cx of [-2.85, -1.85, 0, 1.85, 2.85]) {
    staticGroup.add(nm('chassisCrossBeam', at(rbox(0.14, 0.18, contW - 0.16, M.darkSteel, BEVEL_PRESET.steel), cx, beamY, 0)));
  }

  // Pelat bemper depan (+X) & belakang (-X) dengan pita pengaman
  for (const sx of [-1, 1]) {
    staticGroup.add(nm('chassisBumper', at(rbox(0.10, 0.18, contW - 0.08, M.darkSteel, BEVEL_PRESET.steel), sx * (contL / 2 - 0.06), beamY, 0)));
  }

  // 2 gardan poros + dudukan suspensi daun (leaf-spring hanger) + spatbor atas roda
  const axleY = wheelR;
  const wheelTrackZ = contW / 2 - 0.34; // 0.88 m (ban luar di z ≈ ±1.13 m, rapi di dalam lebar 2,44 m!)
  for (const ax of axleXs) {
    const axle = cyl(0.065, 0.065, wheelTrackZ * 2 + 0.18, M.castIron, 16);
    axle.rotation.x = Math.PI / 2;
    staticGroup.add(nm('wheelAxle', at(axle, ax, axleY, 0)));

    for (const sz of [-1, 1]) {
      // Dudukan gardan menghubungkan poros ke balok sasis
      const hangerH = beamY - beamH / 2 - axleY;
      staticGroup.add(nm('axleHanger', at(rbox(0.22, hangerH + 0.06, 0.16, M.darkSteel, BEVEL_PRESET.steel), ax, axleY + hangerH / 2, sz * railZ)));
      // Spatbor pelindung di atas ban
      staticGroup.add(nm('wheelMudguard', at(rbox(wheelR * 2.15, 0.04, 0.56, M.darkSteel, BEVEL_PRESET.plate), ax, wheelR * 2 + 0.05, sz * wheelTrackZ)));
    }
  }

  // Lidah tarik (drawbar) di sisi -X untuk ditarik traktor pelabuhan (R-MATE-01: menempel di bemper -X)
  const drawLen = 0.72;
  const drawX0 = -contL / 2 + 0.02;
  for (const sz of [-1, 1]) {
    const arm = rbox(drawLen, 0.075, 0.075, M.darkSteel, BEVEL_PRESET.steel);
    arm.position.set(drawX0 - drawLen * 0.45, 0.56, sz * 0.24);
    arm.rotation.y = sz * 0.28;
    staticGroup.add(nm('drawbarArm', arm));
  }
  const hitchRing = cyl(0.085, 0.085, 0.045, M.safetyYel, 16);
  staticGroup.add(nm('drawbarEye', at(hitchRing, drawX0 - drawLen * 0.86, 0.56, 0)));
  // Penopang vertikal drawbar ke balok sasis
  staticGroup.add(nm('drawbarBracket', at(rbox(0.14, 0.18, 0.64, M.darkSteel, BEVEL_PRESET.steel), drawX0 - 0.05, 0.62, 0)));

  // Pasang 4 rakitan roda ganda (ban statis masuk staticGroup + hub berputar)
  const rotatingHubs = [];
  for (const ax of axleXs) {
    for (const sz of [-1, 1]) {
      const spin = buildDualWheelAssembly(ax, wheelR, sz * wheelTrackZ, tyreW, sz, staticGroup, rotatingHubs);
      g.add(spin);
    }
  }

  mergeStaticByMaterial(staticGroup, 'wheelChassis');
  g.add(staticGroup);

  return { group: g, rotatingHubs };
}

// Bangun 4 kaki outrigger hidrolik sudut dengan 2 fase gerak:
// - deploy 0..0.5 : lengan geser keluar sepanjang Z (0 -> +0.68 m, bentang 2.44 -> 3.80 m)
// - deploy 0.5..1 : batang piston & telapak kuning turun tepat menyentuh y = 0.000
export function buildOutriggers(dim, bodyMat) {
  const g = new THREE.Group();
  g.name = 'outriggerLegs';

  const { contL, contW, chassisH } = dim;
  const cornerXs = [-contL / 2 + 0.42, contL / 2 - 0.42]; // ±2.61 m
  const sleeveY = chassisH - 0.14; // 0.71 m (menempel di balok sasis)
  const sleeveHalfZ = contW / 2 - 0.08; // 1.14 m
  const slideMax = 0.68; // 📐/❓ geser keluar ±0.68 m → bentang total 3.80 m
  const jackHousingH = 0.50;
  const padH = 0.06;
  const padRetractY = 0.24; // tinggi alas telapak saat terlipat (aman di atas tanah)

  const housings = new THREE.Group();
  housings.name = 'outriggerHousings';
  const legs = [];

  for (const cx of cornerXs) {
    // Rumah selongsong melintang penuh di bawah sasis (menopang pasangan kiri-kanan)
    housings.add(nm('outriggerBeamBox', at(rbox(0.24, 0.20, contW - 0.08, bodyMat, BEVEL_PRESET.steel), cx, sleeveY, 0)));

    for (const sz of [-1, 1]) {
      // Lengan geser keluar sepanjang Z
      const armGroup = pivot('outriggerArm', cx, sleeveY, sz * sleeveHalfZ);

      // Batang baja persegi yang keluar dari selongsong
      const beamLen = slideMax + 0.26;
      armGroup.add(nm('outriggerSlideBeam', at(rbox(0.17, 0.14, beamLen, M.darkSteel, BEVEL_PRESET.steel), 0, 0, -sz * (beamLen / 2 - 0.08))));

      // Rumah silinder hidrolik vertikal di ujung luar lengan
      const jackTopY = 0.18;
      const jackCenterY = jackTopY - jackHousingH / 2;
      armGroup.add(nm('outriggerJackCylinder', at(cyl(0.082, 0.082, jackHousingH, bodyMat, 16), 0, jackCenterY, 0)));
      armGroup.add(nm('outriggerJackCap', at(cyl(0.095, 0.095, 0.04, M.darkSteel, 16), 0, jackTopY + 0.02, 0)));
      // Pelat penguat penghubung lengan ke tabung silinder
      armGroup.add(nm('outriggerJackCollar', at(rbox(0.20, 0.18, 0.18, bodyMat, BEVEL_PRESET.plate), 0, 0, -sz * 0.04)));
      mergeStaticByMaterial(armGroup, 'outriggerArm');

      // Grup batang piston + pelat telapak yang turun vertikal menuju y = 0
      const footGroup = pivot('outriggerFootGroup', 0, -sleeveY + padRetractY, 0);
      const rodH = 0.56;
      footGroup.add(nm('outriggerPistonRod', at(cyl(0.052, 0.052, rodH, M.steel, 14), 0, padH + rodH / 2 - 0.02, 0)));
      // Pelat telapak baja kuning: alasnya tepat di local y = 0.000
      footGroup.add(nm('outriggerPad', at(rbox(0.36, padH, 0.36, M.safetyYel, BEVEL_PRESET.steel), 0, padH / 2, 0)));
      footGroup.add(nm('outriggerPadSocket', at(cyl(0.072, 0.085, 0.05, M.darkSteel, 12), 0, padH + 0.025, 0)));

      armGroup.add(footGroup);
      g.add(armGroup);

      legs.push({ armGroup, footGroup, sz, baseZ: sz * sleeveHalfZ });
    }
  }

  mergeStaticByMaterial(housings, 'outriggerHousings');
  g.add(housings);

  // Terapkan nilai deploy (0..1) tanpa tembus tanah (R-KIN-02)
  const applyDeploy = (v) => {
    const extFrac = Math.min(1, v * 2); // 0..0.5 → geser keluar 0..1
    const dropFrac = Math.max(0, (v - 0.5) * 2); // 0.5..1 → turun ke y = 0
    const padBottomY = padRetractY * (1 - dropFrac); // 0.24 → 0.000 m tepat!
    for (const leg of legs) {
      leg.armGroup.position.z = leg.baseZ + leg.sz * slideMax * extFrac;
      leg.footGroup.position.y = -sleeveY + padBottomY;
    }
  };

  return { group: g, applyDeploy };
}
