// Chute teleskopik kerucut bertumpuk (📐 Cimbria Moduflex: kerucut Ø300–800 mm, 3 tali winch, rok debu,
// sangkar pelindung, sensor level, lubang aspirasi) + aliran biji. Titik nol = sendi gantung di bawah kotak kepala;
// chute menggantung ke -Y dan selalu tegak (luff dikompensasi di boom.js).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { cyl, lathe, nm, at, smoothCreased } from '../../../core/helpers.js';
import { V3, box, stretchCyl } from './kit.js';
import { createGrainStream } from '../../../komponen/aliran-biji.js';

const MOUTH_R = 0.42; // lubang bawah rumah kepala muat (lihat profil dustHeadHousing)

export function buildChute(S, mats, grain) {
  const root = new THREE.Group();
  root.name = 'telescopicChute';
  const C = S.chute;

  // flens atas + sendi gantung (pin melintang)
  root.add(nm('chuteTopFlange', at(cyl(0.62, 0.62, 0.12, M.darkSteel), 0, -0.06, 0)));
  root.add(nm('chuteTopCollar', at(cyl(0.45, 0.45, 0.2, mats.galv), 0, -0.22, 0)));
  const pin = cyl(0.08, 0.08, 1.5, M.steel);
  pin.rotation.z = Math.PI / 2;
  root.add(nm('chuteHangPin', at(pin, 0, 0.02, 0)));

  // kerucut bertumpuk (InstancedMesh): dinding tipis 2 sisi agar ujung berongga (R-MESH-01)
  const h = C.coneH;
  const rt = C.coneRt;
  const rb = C.coneRb;
  const t = 0.008;
  const coneGeo = lathe([[rt, 0], [rb, -h], [rb - t, -h + 0.01], [rt - t, -0.005]], mats.galv).geometry;
  const cones = new THREE.InstancedMesh(coneGeo, mats.galv, C.n);
  cones.name = 'chuteCone';
  cones.castShadow = true;
  cones.receiveShadow = true;
  root.add(cones);

  // selongsong kain dalam (kedap debu) yang terlihat di sela kerucut saat memanjang
  const sleeve = stretchCyl('chuteSleeve', rt - 0.05, M.rubber);
  root.add(sleeve);

  // 3 tali winch (120°) dari kotak kepala ke cincin kepala muat
  const wires = [0, 1, 2].map(() => {
    const w = stretchCyl('chuteHoistWire', 0.014, M.steel);
    root.add(w);
    return w;
  });
  const wireR = rb + 0.08;
  const wireAng = [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3];

  // kepala muat anti-debu (📐 dust loading head)
  const dh = new THREE.Group();
  dh.name = 'dustLoadingHead';
  root.add(dh);
  const housing = lathe([[0.001, 0.0], [0.7, 0.0], [0.72, -0.05], [0.72, -0.38], [0.66, -0.42], [MOUTH_R, -0.42], [MOUTH_R, -0.3], [0.001, -0.3]], mats.accent);
  const hg = smoothCreased(housing.geometry);
  hg.userData.arc = { r: 0.72, seg: housing.geometry.parameters.segments };
  housing.geometry = hg;
  dh.add(nm('dustHeadHousing', housing));
  dh.add(nm('dustSkirt', lathe([[0.62, -0.36], [0.86, -0.95], [0.84, -0.96], [0.6, -0.37]], M.rubber)));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const b = cyl(0.018, 0.018, 0.62, M.darkSteel);
    dh.add(nm('dustHeadCageBar', at(b, Math.cos(a) * 0.92, -0.69, Math.sin(a) * 0.92)));
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.025, 6, 40), M.darkSteel);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -1.0;
  dh.add(nm('dustHeadCageRing', ring));
  const ring2 = ring.clone();
  ring2.position.y = -0.38;
  dh.add(nm('dustHeadCageRing', ring2));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    dh.add(nm('dustHeadCageSpoke', at(box('dustHeadCageSpoke', 0.22, 0.03, 0.03, M.darkSteel, 0, 0, 0, 'plate'), Math.cos(a) * 0.82, -0.38, Math.sin(a) * 0.82)));
    dh.children[dh.children.length - 1].rotation.y = -a;
  }
  dh.add(box('levelSensor', 0.16, 0.24, 0.16, M.safetyYel, 0.0, -0.2, -0.82, 'plate'));
  dh.add(nm('aspirationPort', at(cyl(0.13, 0.13, 0.3, M.darkSteel), 0.68, 0.05, 0.39)));
  for (const a of wireAng) dh.add(nm('wireLug', at(box('wireLug', 0.12, 0.14, 0.06, M.darkSteel, 0, 0, 0, 'plate'), Math.cos(a) * wireR, 0.05, Math.sin(a) * wireR)));

  // selang aspirasi debu dari kepala muat naik ke kotak kepala
  const hose = stretchCyl('aspirationHose', 0.1, M.rubber);
  root.add(hose);

  // aliran biji keluar dari lubang kepala muat, lewat tengah rok, sampai tumpukan (§202)
  const stream = createGrainStream({ name: 'grainPour', grain, shape: { r: MOUTH_R }, v0: 4, dust: 0.8, seed: 3 }); // ❓ 4 m/s: ditahan kerucut chute
  dh.add(stream.group);
  stream.group.position.y = -0.36;

  const mtx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = V3(1, 1, 1);
  const state = { len: C.min };
  const outletLocal = V3(0, -C.min, 0);

  const update = () => {
    const L = state.len;
    const top = -0.3;
    const headY = -(L - 1.0); // atas kepala muat
    const bodyLen = headY - top; // negatif
    const span = Math.abs(bodyLen) - h;
    const sp = span / Math.max(1, C.n - 1);
    for (let i = 0; i < C.n; i++) {
      mtx.compose(V3(0, top - i * sp, 0), q, one);
      cones.setMatrixAt(i, mtx);
    }
    cones.instanceMatrix.needsUpdate = true;
    cones.computeBoundingSphere();
    cones.computeBoundingBox?.();
    sleeve.userData.setEnds(V3(0, headY + 0.05, 0), V3(0, top, 0));
    dh.position.set(0, headY, 0);
    wires.forEach((w, i) => {
      const a = wireAng[i];
      w.userData.setEnds(V3(Math.cos(a) * wireR, headY + 0.12, Math.sin(a) * wireR), V3(Math.cos(a) * wireR, 0.0, Math.sin(a) * wireR));
    });
    hose.userData.setEnds(V3(0.68, headY + 0.2, 0.39), V3(0.68, -0.05, 0.39));
    outletLocal.set(0, headY - 0.96, 0);
  };

  return {
    root,
    outletLocal,
    setLength(v01) { state.len = C.min + v01 * (C.max - C.min); update(); },
    stream,
    get length() { return state.len; },
  };
}
