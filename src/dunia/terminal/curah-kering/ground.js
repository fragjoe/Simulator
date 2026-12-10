// Lingkungan daratan Zona 2–4: pelat beton, jalan aspal 2 lajur, marka jalur truk,
// kanstin pemisah zona, dan pagar batas terminal belakang (prosedural murni).
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import { rbox, at, nm, shadowAll, mergeStaticByMaterial, BEVEL_PRESET } from '../../../core/helpers.js';
import { DATUM, ZONES } from './layout.js';

export function buildTerminalGround({ worldPreset = 'penuh' } = {}) {
  const group = new THREE.Group();
  group.name = 'bulkTerminalGround';

  const isFull = worldPreset === 'penuh';
  const westX = isFull ? ZONES.bargeQuayX[0] : ZONES.mainQuayX[0];
  const eastX = ZONES.mainQuayX[1] + 20; // +170 m
  const totalW = eastX - westX;
  const centerX = (westX + eastX) / 2;

  const yApron = DATUM.APRON_Y; // +3.50 m

  // Kloning material aspal & beton lokal agar hook hujan (wet roughness) hanya memengaruhi dunia
  const concreteYardMat = M.concrete.clone();
  const concreteDkMat = M.concreteDk.clone();
  const asphaltMat = M.asphalt.clone();
  const lineYellow = paint('#dfa60c', 0.55);
  const lineWhite = paint('#e8e8e3', 0.58);
  const fenceSteel = M.darkSteel;

  // 1. Hamparan pelat beton Zona 3 & 4 (z = -40 s.d. -155 m, menempel tepat di belakang D)
  // Tebal 4,0 m ke bawah agar tidak melayang dari tepi tanah/air
  const landDepth = 115; // z = -40 .. -155
  const landCenterZ = -40 - landDepth / 2; // -97.5 m
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(totalW, 4.0, landDepth),
    concreteYardMat
  );
  slab.position.set(centerX, yApron - 2.0, landCenterZ);
  slab.receiveShadow = true;
  slab.name = 'terminalLandSlab';
  group.add(slab);

  // Dinding penahan tanah sisi timur & barat daratan
  const curbGroup = new THREE.Group();
  curbGroup.name = 'curbAndMarkings';

  // 2. Jalan Aspal 2 Lajur Utama Zona 3 (z = -48 .. -64 m, lebar 16 m, y = +3.508 m)
  const roadMainW = eastX - westX - 8;
  const roadMainZ = -56.0;
  const roadMain = new THREE.Mesh(
    new THREE.BoxGeometry(roadMainW, 0.016, 16.0),
    asphaltMat
  );
  roadMain.position.set(centerX, yApron + 0.008, roadMainZ);
  roadMain.receiveShadow = true;
  roadMain.name = 'zone3MainAsphaltRoad';
  group.add(roadMain);

  // Cabang jalan aspal & simpang lengkung halus dari kolong Eco-Hopper H (x = 82, z = -18)
  // melalui jalur belok R = 12 m di x = 66 (z = -30..-44) menuju jalan utama Zona 3 (z = -56) ke arah timur W_main
  const branchH = new THREE.Mesh(
    new THREE.BoxGeometry(28.0, 0.016, 36.0),
    asphaltMat
  );
  branchH.position.set(74.0, yApron + 0.008, -30.0);
  branchH.receiveShadow = true;
  branchH.name = 'ecoHopperAccessRoad';
  group.add(branchH);

  // Lajur pendekatan lengkung R = 12 m (pusat (78, -30) & (78, -44)) sebagai apron putar truk curah mulus
  const addTurnFillet = (cx, cz, innerR, outerR, startAng, endAng, name) => {
    const shape = new THREE.Shape();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = startAng + (endAng - startAng) * (i / steps);
      const px = Math.cos(a) * outerR;
      const py = Math.sin(a) * outerR;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    for (let i = steps; i >= 0; i--) {
      const a = startAng + (endAng - startAng) * (i / steps);
      shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, asphaltMat);
    mesh.position.set(cx, yApron, cz);
    mesh.receiveShadow = true;
    mesh.name = name;
    group.add(mesh);
  };
  // Busur kiri atas: (78,-18) -> (66,-30) pada pusat (78,-30), sudut shape +90°..+180° (rotX -90° memetakan +Y shape ke -Z dunia)
  // Catatan: dengan geo.rotateX(-Math.PI/2), (x, y) di Shape -> (x, 0, -y) di dunia!
  // Maka z = -18 (rel +12 dari -30) adalah y = -12 (sudut -90°), dan x = 66 (rel -12 dari 78) adalah sudut -180°.
  addTurnFillet(78.0, -30.0, 6.5, 17.5, -Math.PI, -Math.PI / 2, 'hopperTurnNorthArc');
  // Busur kiri bawah: (66,-44) -> (78,-56) pada pusat (78,-44), x = 66 (sudut π) ke z = -56 (rel -12 -> y = +12, sudut +π/2)
  addTurnFillet(78.0, -44.0, 6.5, 17.5, Math.PI / 2, Math.PI, 'hopperTurnSouthArc');

  // Cabang jalan aspal menuju Silo Hopper Drive-Through S_hop_1..2 (x = +48/+60, z = -64 .. -112 m)
  const branchHop = new THREE.Mesh(
    new THREE.BoxGeometry(26.0, 0.016, 48.0),
    asphaltMat
  );
  branchHop.position.set(54.0, yApron + 0.008, -88.0);
  branchHop.receiveShadow = true;
  branchHop.name = 'hopperSiloDriveThroughRoad';
  group.add(branchHop);

  // Cabang jalan servis ke depan Gudang Datar S_wh_1 (x = -72, z = -64 .. -92 m)
  const branchWh = new THREE.Mesh(
    new THREE.BoxGeometry(14.0, 0.016, 28.0),
    asphaltMat
  );
  branchWh.position.set(-72.0, yApron + 0.008, -78.0);
  branchWh.receiveShadow = true;
  branchWh.name = 'warehouseAccessRoad';
  group.add(branchWh);

  // 3. Marka Jalan Datar (y = yApron + 0.019 m, sesuai prinsip articulation)
  const yMark = yApron + 0.019;
  const markMatGeo = (w, l, mat, x, z, name) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.004, l), mat);
    m.position.set(x, yMark, z);
    m.name = name;
    curbGroup.add(m);
  };

  // Garis tepi kuning jalan utama Zona 3
  markMatGeo(roadMainW - 2, 0.16, lineYellow, centerX, roadMainZ + 7.6, 'roadEdgeLineNorth');
  markMatGeo(roadMainW - 2, 0.16, lineYellow, centerX, roadMainZ - 7.6, 'roadEdgeLineSouth');

  // Garis putus-putus putih pembagi lajur tengah (kecuali di segmen Jembatan Timbang timur x = 96..152)
  for (let x = westX + 10; x < eastX - 10; x += 8) {
    if (x > 96 && x < 152) continue;
    markMatGeo(3.6, 0.14, lineWhite, x, roadMainZ, 'roadCenterDash');
  }

  // Marka kurva pemandu belok halus dari kolong Eco-Hopper H (82,-18) -> (66,-30..-44) -> (78,-56)
  const addCurvedDashLine = (cx, cz, radius, angStart, angEnd, segs, name) => {
    for (let i = 0; i < segs; i += 2) {
      const a0 = angStart + (angEnd - angStart) * (i / segs);
      const a1 = angStart + (angEnd - angStart) * (Math.min(segs, i + 1) / segs);
      const am = (a0 + a1) / 2;
      const len = Math.abs(a1 - a0) * radius;
      const px = cx + Math.cos(am) * radius;
      const pz = cz + Math.sin(am) * radius;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(len, 0.004, 0.14), lineWhite);
      dash.position.set(px, yMark, pz);
      dash.rotation.y = -(am + Math.PI / 2);
      dash.name = name;
      curbGroup.add(dash);
    }
  };
  // Busur atas di bidang XZ: pusat (78, -30), (78,-18) adalah +π/2, (66,-30) adalah π
  addCurvedDashLine(78.0, -30.0, 12.0, Math.PI / 2, Math.PI, 10, 'hopperTurnCenterDash');
  // Segmen lurus selatan di x = 66 (z = -30..-44)
  for (let z = -32; z >= -42; z -= 4.5) {
    markMatGeo(0.14, 2.2, lineWhite, 66.0, z, 'hopperTurnCenterDash');
  }
  // Busur bawah di bidang XZ: pusat (78, -44), (66,-44) adalah π, (78,-56) adalah 3π/2
  addCurvedDashLine(78.0, -44.0, 12.0, Math.PI, Math.PI * 1.5, 10, 'hopperTurnCenterDash');

  // Marka kotak berhenti truk di kolong Eco-Hopper H (x = +82, z = -18)
  markMatGeo(12.0, 0.16, lineYellow, 82.0, -15.4, 'hopperBayLineSea');
  markMatGeo(12.0, 0.16, lineYellow, 82.0, -20.6, 'hopperBayLineLand');

  // Kanstin beton pemisah apron Zona 2 dan jalan Zona 3 (di z = -47.7 m, bukaan lebar x = 58..90 untuk jalur belok truk)
  const addCurbRun = (x0, x1, z) => {
    const len = x1 - x0;
    if (len < 1) return;
    curbGroup.add(
      nm('zoneCurb', at(rbox(len, 0.18, 0.28, concreteDkMat, BEVEL_PRESET.concrete), (x0 + x1) / 2, yApron + 0.09, z))
    );
  };
  addCurbRun(westX + 4, -82, -47.7);
  addCurbRun(-62, 58, -47.7);
  addCurbRun(90, eastX - 4, -47.7);

  // 4. Pagar Pembatas Keliling Belakang Terminal (z = -140 m)
  const fenceZ = ZONES.backFenceZ;
  const postStep = 6.0;
  for (let x = westX + 4; x <= eastX - 4; x += postStep) {
    curbGroup.add(
      nm('perimeterFencePost', at(rbox(0.10, 2.4, 0.10, fenceSteel, BEVEL_PRESET.steel), x, yApron + 1.2, fenceZ))
    );
  }
  const fenceLen = eastX - westX - 8;
  for (const ry of [0.55, 1.35, 2.20]) {
    curbGroup.add(
      nm('perimeterFenceRail', at(rbox(fenceLen, 0.06, 0.05, fenceSteel, BEVEL_PRESET.plate), centerX, yApron + ry, fenceZ))
    );
  }
  // Pondasi beton rendah di bawah pagar
  curbGroup.add(
    nm('perimeterFencePlinth', at(rbox(fenceLen, 0.25, 0.24, concreteDkMat, BEVEL_PRESET.concrete), centerX, yApron + 0.125, fenceZ))
  );

  group.add(curbGroup);
  mergeStaticByMaterial(curbGroup);
  shadowAll(group);

  return {
    group,
    wetMaterials: [concreteYardMat, concreteDkMat, asphaltMat],
  };
}
