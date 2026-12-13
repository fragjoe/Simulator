// Modul pit: pelat apron beton berlubang fisik, pemandu roda, bunker miring 48°,
// bingkai/balok I/kisi baja (InstancedMesh), serta sirip penutup anti-debu (pitGate).
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, ibeam, at, nm, pivot,
} from '../../../core/helpers.js';

const DEG = Math.PI / 180;

// Buat dinding miring hopper 4 sisi (frustum) dari bukaan atas ke palung dasar pitFloor.
function addHopperWalls(parent, spec, mats) {
  const { grateLength, grateWidth, pitDepth, troughW, troughH, apronT } = spec;
  const g = nm('pitBunker', new THREE.Group());
  parent.add(g);

  const halfL = grateLength / 2;
  const halfW = grateWidth / 2;
  const topY = -apronT;
  const troughTopY = -pitDepth + troughH;
  const wallT = 0.22; // 📐 tebal dinding beton bunker bawah tanah

  // Kemiringan dinding 48° dari horizontal (📐 di atas sudut gelincir gandum ±30–35°)
  const slopeAngle = 48 * DEG;
  const tanSlope = Math.tan(slopeAngle);
  const runZ = halfW - troughW / 2; // 1,50 - 0,325 = 1,175 m
  const riseZ = runZ * tanSlope;    // ≈ 1,305 m
  const slopeTopY = Math.min(topY, troughTopY + riseZ);

  // 1. Dinding kerah vertikal atas (antara bawah pelat apron dan bibir atas kemiringan 48°)
  const collarH = Math.max(0, topY - slopeTopY);
  if (collarH > 0.01) {
    const cy = topY - collarH / 2;
    g.add(nm('pitCollarWall', at(rbox(grateLength + wallT * 2, collarH, wallT, mats.bunker, BEVEL_PRESET.concrete), 0, cy, halfW + wallT / 2)));
    g.add(nm('pitCollarWall', at(rbox(grateLength + wallT * 2, collarH, wallT, mats.bunker, BEVEL_PRESET.concrete), 0, cy, -(halfW + wallT / 2))));
    g.add(nm('pitCollarWall', at(rbox(wallT, collarH, grateWidth, mats.bunker, BEVEL_PRESET.concrete), halfL + wallT / 2, cy, 0)));
    g.add(nm('pitCollarWall', at(rbox(wallT, collarH, grateWidth, mats.bunker, BEVEL_PRESET.concrete), -(halfL + wallT / 2), cy, 0)));
  }

  // 2. Empat dinding miring hopper (dibangun sebagai geometri prisma miring agar kedap & tepat di -pitDepth)
  const dropY = Math.max(0.25, slopeTopY - troughTopY);
  const runX = Math.min(halfL - 0.55, dropY / tanSlope);
  const botHalfL = halfL - runX;
  const botHalfW = troughW / 2;

  // Geometri kulit dalam & luar corong bunker (tanpa Box3 melar karena titik langsung di koordinat tegak)
  const addSlopedPanel = (name, p0, p1, p2, p3, thick, mat) => {
    // 4 titik bidang dalam (CCW dari atas), diekstrusi tipis ke arah normal luar
    const e1 = new THREE.Vector3().subVectors(p1, p0);
    const e2 = new THREE.Vector3().subVectors(p3, p0);
    const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
    const off = n.clone().multiplyScalar(thick);
    const q0 = p0.clone().add(off);
    const q1 = p1.clone().add(off);
    const q2 = p2.clone().add(off);
    const q3 = p3.clone().add(off);
    const verts = [
      // Muka dalam (menghadap -n, ke dalam ruang bunker -> outward winding!)
      p0, p2, p1, p0, p3, p2,
      // Muka luar (menghadap +n, ke luar dinding beton -> outward winding!)
      q0, q1, q2, q0, q2, q3,
      // Sisi-sisi tepi (outward winding, signedVolume > 0 sesuai R-MESH-02)
      p0, q1, q0, p0, p1, q1,
      p1, q2, q1, p1, p2, q2,
      p2, q3, q2, p2, p3, q3,
      p3, q0, q3, p3, p0, q0,
    ];
    const pos = new Float32Array(verts.length * 3);
    for (let i = 0; i < verts.length; i++) {
      pos[i * 3] = verts[i].x;
      pos[i * 3 + 1] = Math.max(-pitDepth, verts[i].y);
      pos[i * 3 + 2] = verts[i].z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(nm(name, mesh));
  };

  const tY = slopeTopY;
  const bY = troughTopY;
  const T = {
    fl: new THREE.Vector3(-halfL, tY, halfW),
    fr: new THREE.Vector3(halfL, tY, halfW),
    br: new THREE.Vector3(halfL, tY, -halfW),
    bl: new THREE.Vector3(-halfL, tY, -halfW),
  };
  const B = {
    fl: new THREE.Vector3(-botHalfL, bY, botHalfW),
    fr: new THREE.Vector3(botHalfL, bY, botHalfW),
    br: new THREE.Vector3(botHalfL, bY, -botHalfW),
    bl: new THREE.Vector3(-botHalfL, bY, -botHalfW),
  };

  // Dinding +Z, -Z, +X, -X (normal mengarah ke luar bunker)
  addSlopedPanel('pitHopperWall', T.fl, B.fl, B.fr, T.fr, 0.14, mats.bunker);
  addSlopedPanel('pitHopperWall', T.br, B.br, B.bl, T.bl, 0.14, mats.bunker);
  addSlopedPanel('pitHopperWall', T.fr, B.fr, B.br, T.br, 0.14, mats.bunker);
  addSlopedPanel('pitHopperWall', T.bl, B.bl, B.fl, T.fl, 0.14, mats.bunker);

  // 3. Palung dasar (pitFloor) di y = -pitDepth
  const floorT = 0.12;
  const troughLen = botHalfL * 2 + 0.24;
  const floorY = -pitDepth + floorT / 2;
  g.add(nm('pitFloor', at(rbox(troughLen, floorT, troughW + 0.24, mats.pitFloor, BEVEL_PRESET.steel), 0, floorY, 0)));

  // Dinding samping palung bawah dari troughTopY sampai dasar
  const sideH = Math.max(0.1, troughH - floorT);
  const sideY = -pitDepth + floorT + sideH / 2;
  g.add(nm('pitTroughWall', at(rbox(troughLen, sideH, 0.10, mats.pitFloor, BEVEL_PRESET.steel), 0, sideY, botHalfW + 0.05)));
  // Sisi -Z berlubang di tengah untuk pintu masuk konveyor penarik
  const sideSegL = Math.max(0.1, (troughLen - 0.72) / 2);
  if (sideSegL > 0.08) {
    const sx = 0.36 + sideSegL / 2;
    g.add(nm('pitTroughWall', at(rbox(sideSegL, sideH, 0.10, mats.pitFloor, BEVEL_PRESET.steel), sx, sideY, -(botHalfW + 0.05))));
    g.add(nm('pitTroughWall', at(rbox(sideSegL, sideH, 0.10, mats.pitFloor, BEVEL_PRESET.steel), -sx, sideY, -(botHalfW + 0.05))));
  }
  g.add(nm('pitTroughWall', at(rbox(0.10, sideH, troughW + 0.20, mats.pitFloor, BEVEL_PRESET.steel), botHalfL + 0.07, sideY, 0)));
  g.add(nm('pitTroughWall', at(rbox(0.10, sideH, troughW + 0.20, mats.pitFloor, BEVEL_PRESET.steel), -(botHalfL + 0.07), sideY, 0)));
}

// Bangun apron beton, tanggul pemandu roda, bingkai & kisi baja, serta sirip pitGate.
export function buildPit(root, spec, mats) {
  const staticGroup = nm('pitStructure', new THREE.Group());
  root.add(staticGroup);

  const {
    apronLength, apronWidth, apronT, grateLength, grateWidth, laneWidth,
  } = spec;
  const halfAL = apronLength / 2;
  const halfAW = apronWidth / 2;
  const halfGL = grateLength / 2;
  const halfGW = grateWidth / 2;

  // 1. Pelat apron beton berlubang fisik menyisakan ruang tepat untuk grateFrame (0 koplanar R-SURF-02)
  const frameT = 0.075;
  const apron = nm('apronSlab', new THREE.Group());
  staticGroup.add(apron);
  const slabY = -apronT / 2;
  const outerGL = halfGL + frameT;
  const outerGW = halfGW + frameT;
  const endL = halfAL - outerGL;
  const sideW = halfAW - outerGW;

  // Segmen -X dan +X (penuh lebar apron)
  apron.add(nm('apronSlab', at(rbox(endL, apronT, apronWidth, mats.concrete, BEVEL_PRESET.concrete), -(outerGL + endL / 2), slabY, 0)));
  apron.add(nm('apronSlab', at(rbox(endL, apronT, apronWidth, mats.concrete, BEVEL_PRESET.concrete), outerGL + endL / 2, slabY, 0)));
  // Segmen samping +Z dan -Z di kiri-kanan bukaan kisi + bingkai
  apron.add(nm('apronSlab', at(rbox(outerGL * 2, apronT, sideW, mats.concrete, BEVEL_PRESET.concrete), 0, slabY, outerGW + sideW / 2)));
  apron.add(nm('apronSlab', at(rbox(outerGL * 2, apronT, sideW, mats.concrete, BEVEL_PRESET.concrete), 0, slabY, -(outerGW + sideW / 2))));

  // Parit keliling anti-limpasan hujan di ujung masuk & keluar apron (strip kisi drainase rata y = 0)
  const drainW = 0.22;
  for (const sx of [-1, 1]) {
    const dx = sx * (halfAL - 0.55);
    apron.add(nm('drainTrench', at(rbox(drainW, 0.016, laneWidth + 0.6, mats.grateSteel, BEVEL_PRESET.plate), dx, 0.002, 0)));
  }

  // 2. Trotoar pemandu roda (wheelCurb) tinggi 0,15 m di tepi luar jalur bersih (|z| >= laneWidth/2 = 2,20 m)
  const curbH = 0.15;
  const curbW = 0.26;
  const curbZ = laneWidth / 2 + curbW / 2; // muka dalam tepat di ±2,20 m
  const curbLen = apronLength - 1.4;
  for (const sz of [-1, 1]) {
    staticGroup.add(nm('wheelCurb', at(rbox(curbLen, curbH, curbW, mats.concrete, BEVEL_PRESET.concrete), 0, curbH / 2, sz * curbZ)));
    // Lis cat kuning keselamatan di sisi dalam & atas curb
    staticGroup.add(nm('wheelCurbStripe', at(rbox(curbLen - 0.08, 0.02, 0.09, mats.safetyYel, BEVEL_PRESET.plate), 0, curbH + 0.002, sz * (laneWidth / 2 + 0.055))));
  }

  // 3. Corong bunker bawah tanah 48° & lantai dasar di -pitDepth
  addHopperWalls(staticGroup, spec, mats);

  // 4. Bingkai siku baja kisi (grateFrame) duduk tepat di celah bukaan apronSlab (0 koplanar, bibir atas +4 mm)
  const frameH = 0.104;
  const frameY = -frameH / 2 + 0.004;
  const frameGrp = nm('grateFrame', new THREE.Group());
  staticGroup.add(frameGrp);
  frameGrp.add(nm('grateFrame', at(rbox(grateLength + frameT * 2, frameH, frameT, mats.grateSteel, BEVEL_PRESET.steel), 0, frameY, halfGW + frameT / 2)));
  frameGrp.add(nm('grateFrame', at(rbox(grateLength + frameT * 2, frameH, frameT, mats.grateSteel, BEVEL_PRESET.steel), 0, frameY, -(halfGW + frameT / 2))));
  frameGrp.add(nm('grateFrame', at(rbox(frameT, frameH, grateWidth, mats.grateSteel, BEVEL_PRESET.steel), halfGL + frameT / 2, frameY, 0)));
  frameGrp.add(nm('grateFrame', at(rbox(frameT, frameH, grateWidth, mats.grateSteel, BEVEL_PRESET.steel), -(halfGL + frameT / 2), frameY, 0)));

  // 5. Balok I melintang setiap 1,20 m (grateBeam) menopang kisi dari bawah (puncak di y = -0,076 m)
  const beamSpan = grateWidth - 0.04;
  const beamH = 0.16;
  const beamY = -0.076 - beamH / 2; // bawah balok di y = -0,236 m
  const beamCount = Math.max(2, Math.floor(grateLength / 1.2) - 1);
  const beamStep = grateLength / (beamCount + 1);
  for (let i = 1; i <= beamCount; i++) {
    const bx = -halfGL + i * beamStep;
    staticGroup.add(nm('grateBeam', at(ibeam(0.11, beamH, beamSpan, mats.grateSteel, { axis: 'z', bevel: 0.006 }), bx, beamY, 0)));
  }

  // 6. Kisi bilah baja berat (grateBar, InstancedMesh) — puncak rata di y = 0,00 m, celah 0,09 m
  const barPitch = 0.09; // 📐 celah kisi standar truk curah
  const barW = 0.018;
  const barH = 0.074;
  const barLen = grateLength - 0.04;
  const nBars = Math.floor((grateWidth - 0.08) / barPitch);
  const barGeo = new THREE.BoxGeometry(barLen, barH, barW);
  const barInst = new THREE.InstancedMesh(barGeo, mats.grateBar, nBars);
  barInst.name = 'grateBar';
  barInst.castShadow = true;
  barInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const zStart = -((nBars - 1) * barPitch) / 2;
  for (let i = 0; i < nBars; i++) {
    dummy.position.set(0, -barH / 2, zStart + i * barPitch);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    barInst.setMatrixAt(i, dummy.matrix);
  }
  barInst.instanceMatrix.needsUpdate = true;
  root.add(barInst);

  // Batang pengikat melintang (grateTieBar, InstancedMesh) tiap 0,30 m sepanjang X
  const tieStep = 0.30;
  const nTies = Math.max(4, Math.floor(barLen / tieStep));
  const tieGeo = new THREE.BoxGeometry(0.012, 0.022, grateWidth - 0.06);
  const tieInst = new THREE.InstancedMesh(tieGeo, mats.grateSteel, nTies);
  tieInst.name = 'grateTieBar';
  tieInst.castShadow = true;
  tieInst.receiveShadow = true;
  const xTieStart = -((nTies - 1) * tieStep) / 2;
  for (let i = 0; i < nTies; i++) {
    dummy.position.set(xTieStart + i * tieStep, -0.026, 0);
    dummy.updateMatrix();
    tieInst.setMatrixAt(i, dummy.matrix);
  }
  tieInst.instanceMatrix.needsUpdate = true;
  root.add(tieInst);

  // 7. Sirip penutup / anti-debu kisi (pitBaffle) di bawah balok I (y = -0,30 m, bebas benturan grateBar)
  const baffleGroup = nm('pitBaffle', new THREE.Group());
  root.add(baffleGroup);
  const nBaffles = 10;
  const bPitch = (grateWidth - 0.16) / nBaffles;
  const bChord = bPitch - 0.014;
  const bLen = grateLength - 0.14;
  const baffleHingeY = -0.30; // di bawah grateBeam (-0,236 m) agar putaran 0..75° selalu bersih
  const bafflePivots = [];
  for (let i = 0; i < nBaffles; i++) {
    const hz = -((grateWidth - 0.16) / 2) + i * bPitch;
    const piv = pivot(`pitBafflePivot_${i}`, 0, baffleHingeY, hz);
    baffleGroup.add(piv);
    // Bilah menggantung dari engsel ke +Z; saat diputar +75° sumbu X, ujungnya ayun ke bawah (-Y)
    const blade = rbox(bLen, 0.014, bChord, mats.baffleRubber, BEVEL_PRESET.plate);
    blade.position.set(0, -0.007, bChord / 2);
    piv.add(nm('pitBaffleBlade', blade));
    // Poros engsel baja tipis di garis sumbu X
    const shaft = rbox(bLen + 0.04, 0.02, 0.02, mats.grateSteel, BEVEL_PRESET.plate);
    piv.add(nm('pitBaffleShaft', shaft));
    bafflePivots.push(piv);
  }

  return {
    staticGroup,
    bafflePivots,
    setPitGate(v) {
      const ang = THREE.MathUtils.clamp(v, 0, 1) * 75 * DEG;
      for (const piv of bafflePivots) piv.rotation.x = ang;
    },
  };
}
