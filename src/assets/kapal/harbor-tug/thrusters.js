// Twin Azimuth Stern Drive (ASD) Thruster — ciri khas mekanis kapal tunda pelabuhan modern (HT).
// 2 unit pod vertikal + Kort nozzle berprofil sayap berputar penuh ±180° (azimuthAngle) + propeler 4 daun (propSpin).
// Geometri dijaga agar Box3 cepat propeler tetap di dalam rentang Y Kort nozzle (maxBox3Gap <= 0.02 m).
import * as THREE from 'three';
import { cyl, lathe, extrude, rbox, at, nm, pivot, mergeStaticByMaterial, smoothCreased } from '../../../core/helpers.js';

// Cincin Kort nozzle berprofil foil (lathe di sumbu Y, lalu diputar agar sumbu lubang sejajar X)
function buildKortNozzle(outerR, innerR, len, mat) {
  const half = len / 2;
  const midR = (outerR + innerR) / 2;
  const prof = [
    [innerR + 0.04, -half],
    [midR, -half],
    [outerR, -half * 0.45],
    [outerR, half * 0.72],
    [midR + 0.02, half],
    [innerR + 0.08, half * 0.92],
    [innerR, half * 0.45],
    [innerR, -half * 0.55],
    [innerR + 0.04, -half],
  ];
  const m = lathe(prof, mat, 36);
  m.geometry = smoothCreased(m.geometry, 35);
  m.rotation.z = Math.PI / 2;
  return nm('kortNozzle', m);
}

// Propeler perunggu 4 daun di dalam Kort nozzle (sumbu putar lokal X)
function buildPropeller(R, dir, mat, name) {
  const g = pivot(name, 0, 0, 0);
  const hubR = R * 0.24;
  const hubL = R * 0.44;
  const hub = cyl(hubR * 0.85, hubR, hubL, mat, 20);
  hub.rotation.z = Math.PI / 2;
  g.add(nm('propellerHub', hub));

  // Kerucut ujung belakang hub
  const cone = cyl(hubR * 0.18, hubR * 0.85, hubL * 0.55, mat, 16);
  cone.rotation.z = Math.PI / 2;
  g.add(at(nm('propellerHub', cone), -hubL * 0.72, 0, 0));

  // 4 daun propeler miring (pitch ~28°)
  const bladeH = R - hubR * 0.72;
  const bladeW = R * 0.58;
  const sh = new THREE.Shape();
  sh.moveTo(-bladeW * 0.22, 0);
  sh.quadraticCurveTo(-bladeW * 0.55, bladeH * 0.52, -bladeW * 0.12, bladeH);
  sh.quadraticCurveTo(bladeW * 0.28, bladeH * 0.98, bladeW * 0.42, bladeH * 0.45);
  sh.quadraticCurveTo(bladeW * 0.35, bladeH * 0.12, bladeW * 0.18, 0);
  sh.closePath();

  for (let i = 0; i < 4; i++) {
    const holder = new THREE.Group();
    holder.rotation.x = (i * Math.PI) / 2;
    const b = extrude(sh, 0.036, mat, { bevel: 0.008, curveSegments: 8, bevelSegments: 1 });
    b.geometry.translate(0, 0, -0.018);
    b.position.y = hubR * 0.68;
    b.rotation.y = dir * 0.48;
    holder.add(nm('propellerBlade', b));
    g.add(holder);
  }
  return g;
}

export function buildAzimuthThrusters(spec, mats, F) {
  const outerR = spec.nozzleD / 2;
  const innerR = outerR * 0.82;
  const nozzleL = spec.nozzleD * 0.58;
  // Radius propeler dijaga <= 0.66 * outerR agar 0.66 * sqrt(2) = 0.933 < 1.0 (Box3 cepat selalu di dalam nozzle)
  const propR = outerR * 0.65;

  // Posisi di dalam koordinat lokal hullBody (y = 0 di lunas lambung, y = hullDraft di garis air, y = hullDraft - draft di dasar thruster)
  const yBottomLocal = spec.hullDraft - spec.draft; // tepat -draft di koordinat dunia
  const yNozzleCenter = yBottomLocal + outerR;
  const xPos = -spec.loa / 2 + spec.loa * 0.16;
  const zOffset = spec.beam * 0.235; // jarak antar pusat >= 2.35 * nozzleD → bebas benturan saat berputar ±180°

  const pods = [];
  const propellers = [];

  for (const side of [-1, 1]) {
    const isPort = side < 0;
    const z = side * zOffset;
    const hullBot = F.bottomY(xPos, z);
    const stemTopY = hullBot + 0.35; // menembus rapi ke dalam ceruk thruster well lambung
    const stemH = Math.max(0.5, stemTopY - yNozzleCenter);

    const pod = pivot(isPort ? 'azimuthThrusterPort' : 'azimuthThrusterStbd', xPos, yNozzleCenter, z);

    // 1. Selubung luar Kort nozzle (profil sayap)
    pod.add(buildKortNozzle(outerR, innerR, nozzleL, mats.antifouling));

    // 2. Poros tegak / steering stem dari atap nozzle masuk ke lambung
    const stemR = outerR * 0.30;
    const stem = cyl(stemR * 1.15, stemR * 0.92, stemH, mats.antifouling, 24);
    pod.add(at(nm('thrusterPod', stem), 0, stemH / 2, 0));

    // 3. Flens cincin penyambung ke dasar lambung (thruster well collar)
    const collar = cyl(stemR * 1.55, stemR * 1.48, 0.18, mats.darkSteel, 24);
    pod.add(at(nm('thrusterCollar', collar), 0, stemH - 0.25, 0));

    // 4. Rumah roda gigi bawah (lower torpedo gearcase) di pusat nozzle
    const gearR = propR * 0.30;
    const gearL = nozzleL * 0.96;
    const gearBody = cyl(gearR, gearR * 0.92, gearL, mats.antifouling, 20);
    gearBody.rotation.z = Math.PI / 2;
    pod.add(at(nm('thrusterGearcase', gearBody), 0.10, 0, 0));

    // Nose cone depan gearcase
    const nose = cyl(gearR * 0.15, gearR, gearL * 0.32, mats.antifouling, 16);
    nose.rotation.z = -Math.PI / 2;
    pod.add(at(nm('thrusterGearcase', nose), 0.10 + gearL * 0.66, 0, 0));

    // 5. Sirip strut vertikal penyangga gearcase ke dinding atas & bawah nozzle
    const upperStrut = rbox(nozzleL * 0.52, outerR * 0.96, 0.14, mats.antifouling, { bevel: 0.015, seg: 1 });
    pod.add(at(nm('thrusterStrut', upperStrut), 0.08, outerR * 0.46, 0));

    const lowerFin = rbox(nozzleL * 0.44, innerR - gearR + 0.08, 0.11, mats.antifouling, { bevel: 0.012, seg: 1 });
    pod.add(at(nm('thrusterStrut', lowerFin), 0.05, -(innerR + gearR) * 0.5, 0));

    // 6. Anoda seng anti-korosi pada sisi luar nozzle
    for (const s of [-1, 1]) {
      const anode = rbox(0.28, 0.06, 0.05, mats.zinc, { bevel: 0.008, seg: 1 });
      pod.add(at(nm('zincAnode', anode), 0, 0, s * (outerR + 0.01)));
    }

    // Gabung bagian kaku pod & propeler per material agar hemat draw call (R-PERF-01)
    mergeStaticByMaterial(pod, pod.name, { recursive: true });
    // 7. Propeler 4 daun perunggu (berputar pada sumbu X lokal)
    const prop = buildPropeller(propR, side, mats.bronze, isPort ? 'propellerPort' : 'propellerStbd');
    mergeStaticByMaterial(prop, prop.name, { recursive: true });
    prop.position.set(-nozzleL * 0.12, 0, 0);
    pod.add(prop);

    pods.push(pod);
    propellers.push({ obj: prop, dir: side });
  }

  return {
    pods,
    propellers,
    info: { xPos, zOffset, yNozzleCenter, outerR, propR },
  };
}
