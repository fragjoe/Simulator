// Submodul kap mesin berbahu miring (loft terindeks), ceruk radiator, filter udara, knalpot & counterweight.
// Sumber: 📐 spek/wheel-loader.md (CAT 950 / Komatsu WA380-8, R-FORM-01, R-FORM-02, R-ART-01, R-MESH-02).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  extrude,
  pipeBetween,
  smoothCreased,
  BEVEL_PRESET,
  at,
  nm,
} from '../../../core/helpers.js';

const PI = Math.PI;

// Bangun kap mesin berbahu miring (tapered/chamfered shoulders) lewat loft terindeks bervolume positif (R-MESH-02).
function buildSlopedHoodLoft(xBack, xFront, yBot, yFrontTop, yBackTop, botW, topW, mat) {
  const halfBot = botW * 0.5;
  const halfTop = topW * 0.5;
  const xStep = [xBack, xBack + 0.08, xBack + 0.24, (xBack + xFront) * 0.5, xFront - 0.10, xFront];
  const rings = [];

  for (const x of xStep) {
    const u = THREE.MathUtils.clamp((x - xBack) / (xFront - xBack), 0, 1);
    let yTop = THREE.MathUtils.lerp(yBackTop, yFrontTop, u);
    if (x === xBack) yTop -= 0.14;
    else if (x === xBack + 0.08) yTop -= 0.035;
    const wScale = x === xBack ? 0.94 : 1.0;
    const hB = halfBot * wScale;
    const hT = halfTop * wScale;
    const yMid = THREE.MathUtils.lerp(yBot, yTop, 0.56);
    const yBevel = yTop - 0.08;
    // Urutan searah jarum jam dilihat dari +X
    rings.push([
      [x, yBot, -hB],
      [x, yMid, -hB],
      [x, yBevel, -hT - 0.04],
      [x, yTop, -hT + 0.06],
      [x, yTop, +hT - 0.06],
      [x, yBevel, +hT + 0.04],
      [x, yMid, +hB],
      [x, yBot, +hB],
    ]);
  }

  const M_PTS = rings[0].length;
  const positions = [];
  const indices = [];
  for (const ring of rings) {
    for (const p of ring) positions.push(p[0], p[1], p[2]);
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const rA = i * M_PTS;
    const rB = (i + 1) * M_PTS;
    for (let j = 0; j < M_PTS; j++) {
      const jn = (j + 1) % M_PTS;
      const a0 = rA + j, a1 = rA + jn, b0 = rB + j, b1 = rB + jn;
      indices.push(a0, a1, b1, a0, b1, b0);
    }
  }
  const addCap = (ringIdx, outwardPlusX) => {
    const ring = rings[ringIdx];
    const cx = ring[0][0];
    let cy = 0, cz = 0;
    for (const p of ring) { cy += p[1]; cz += p[2]; }
    cy /= M_PTS; cz /= M_PTS;
    const cIdx = positions.length / 3;
    positions.push(cx, cy, cz);
    const base = ringIdx * M_PTS;
    for (let j = 0; j < M_PTS; j++) {
      const jn = (j + 1) % M_PTS;
      if (outwardPlusX) indices.push(cIdx, base + j, base + jn);
      else indices.push(cIdx, base + jn, base + j);
    }
  };
  addCap(0, false);
  addCap(rings.length - 1, true);

  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo = smoothCreased(geo, 32);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.isClosedLoft = true;
  return mesh;
}

// Bangun pelat ventilasi yang menempel persis mengikuti permukaan miring 3D bahu kap mesin (0 mencuat/menggantung!)
function buildFlushShoulderQuad(x0, x1, frac0, frac1, zOffset, side, yTopAt, yBot, halfBot, halfTop, mat, name) {
  const samplePt = (x, frac, off) => {
    const yTop = yTopAt(x);
    const yMid = THREE.MathUtils.lerp(yBot, yTop, 0.56);
    const yBev = yTop - 0.08;
    const zBot = halfBot;
    const zTop = halfTop + 0.04;
    const y = THREE.MathUtils.lerp(yMid, yBev, frac);
    const z = THREE.MathUtils.lerp(zBot, zTop, frac);
    // Normal keluar bahu di bidang YZ: (0, zBot - zTop, yBev - yMid)
    const ny = zBot - zTop;
    const nz = yBev - yMid;
    const len = Math.hypot(ny, nz) || 1;
    return new THREE.Vector3(x, y + (ny / len) * off, side * (z + (nz / len) * off));
  };

  // Buat prisma tipis konformal (ketebalan `thick` sepanjang normal bahu) dari 4 sudut bahu eksak
  const thick = 0.018;
  const p00i = samplePt(x0, frac0, zOffset - thick * 0.5);
  const p10i = samplePt(x1, frac0, zOffset - thick * 0.5);
  const p11i = samplePt(x1, frac1, zOffset - thick * 0.5);
  const p01i = samplePt(x0, frac1, zOffset - thick * 0.5);
  const p00o = samplePt(x0, frac0, zOffset + thick * 0.5);
  const p10o = samplePt(x1, frac0, zOffset + thick * 0.5);
  const p11o = samplePt(x1, frac1, zOffset + thick * 0.5);
  const p01o = samplePt(x0, frac1, zOffset + thick * 0.5);

  const verts = [p00i, p10i, p11i, p01i, p00o, p10o, p11o, p01o];
  const pos = [];
  for (const v of verts) pos.push(v.x, v.y, v.z);
  // Winding outward (tergantung sisi +Z atau -Z agar signedVolume > 0)
  const rawIdx = [
    4, 5, 6, 4, 6, 7, // muka luar
    0, 2, 1, 0, 3, 2, // muka dalam
    0, 1, 5, 0, 5, 4, // bawah
    3, 7, 6, 3, 6, 2, // atas
    1, 2, 6, 1, 6, 5, // depan (+X)
    0, 4, 7, 0, 7, 3, // belakang (-X)
  ];
  const indices = side > 0
    ? rawIdx
    : rawIdx.reduce((acc, _, i) => (i % 3 === 0 ? (acc.push(rawIdx[i], rawIdx[i + 2], rawIdx[i + 1]), acc) : acc), []);
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo = smoothCreased(geo, 20);
  return nm(name, new THREE.Mesh(geo, mat));
}

export function buildHoodAndCounterweight(rearStatic, rearGroup, spec, mats, info) {
  const { frameY, rearEndX, halfWB, wheelR } = info;
  const hoodXFront = -1.06;
  const hoodXBack = rearEndX + 0.10;
  const hoodYBot = frameY + 0.14;
  const hoodYFrontTop = spec.cabTopY - 0.72;
  const hoodSlopeTan = Math.tan(THREE.MathUtils.degToRad(8));
  const hoodYBackTop = hoodYFrontTop - Math.abs(hoodXFront - hoodXBack) * hoodSlopeTan;
  const hoodW = Math.min(1.56, spec.overTires - spec.tireW * 2 + 0.16);
  const hoodTopW = hoodW * 0.74;
  const yTopAt = (x) => {
    const u = THREE.MathUtils.clamp((x - hoodXBack) / (hoodXFront - hoodXBack), 0, 1);
    return THREE.MathUtils.lerp(hoodYBackTop, hoodYFrontTop, u);
  };

  // 1. Kap mesin berbahu miring (loft terindeks, R-FORM-02)
  const hoodMesh = buildSlopedHoodLoft(hoodXBack, hoodXFront, hoodYBot, hoodYFrontTop, hoodYBackTop, hoodW, hoodTopW, mats.body);
  rearStatic.add(nm('engineHood', hoodMesh));

  // 2. Ceruk kisi radiator belakang berlapis (frame + rongga gelap + 7 bilah louver, R-ART-01, R-SURF-02)
  const grilleH = (hoodYBackTop - 0.14 - hoodYBot) * 0.72;
  const grilleW = hoodTopW * 0.88;
  const grilleY = hoodYBot + grilleH * 0.5 + 0.12;
  rearStatic.add(at(nm('radiatorFrame', rbox(0.05, grilleH + 0.08, grilleW + 0.08, M.darkSteel, BEVEL_PRESET.steel)),
    hoodXBack - 0.02, grilleY, 0));
  rearStatic.add(at(nm('radiatorGrille', rbox(0.02, grilleH - 0.02, grilleW - 0.02, M.rubber, { bevel: 0.002, seg: 1 })),
    hoodXBack - 0.038, grilleY, 0));
  for (let i = 0; i < 7; i++) {
    const ly = grilleY - grilleH * 0.42 + (i / 6) * grilleH * 0.84;
    rearStatic.add(at(nm('grilleLouver', rbox(0.036, 0.026, grilleW - 0.06, M.castIron, { bevel: 0.004, seg: 1 })),
      hoodXBack - 0.052, ly, 0));
  }

  // 3. Ventilasi samping konformal menempel rapat bahu miring (0 mencuat!) + pintu servis + pegangan U di atas kap
  const vx0 = hoodXBack + 0.34;
  const vx1 = hoodXFront - 0.24;
  const hoodMidX = (vx0 + vx1) * 0.5;
  for (const s of [-1, 1]) {
    // Pelat bingkai ventilasi menempel rata tepat di permukaan miring bahu (offset +1,2 cm keluar sepanjang normal)
    rearStatic.add(buildFlushShoulderQuad(vx0, vx1, 0.14, 0.86, 0.012, s, yTopAt, hoodYBot, hoodW * 0.5, hoodTopW * 0.5, M.darkSteel, 'hoodSideVent'));
    // 3 bilah kisi sejajar bahu miring (offset +2,6 cm keluar)
    for (const [f0, f1] of [[0.24, 0.34], [0.45, 0.55], [0.66, 0.76]]) {
      rearStatic.add(buildFlushShoulderQuad(vx0 + 0.05, vx1 - 0.05, f0, f1, 0.026, s, yTopAt, hoodYBot, hoodW * 0.5, hoodTopW * 0.5, M.castIron, 'hoodSideLouver'));
    }
    // Panel pintu servis & pengunci di dinding tegak bawah kap
    rearStatic.add(at(nm('hoodServiceDoor', rbox(vx1 - vx0, 0.34, 0.026, mats.body, BEVEL_PRESET.plate)),
      hoodMidX, hoodYBot + 0.30, s * (hoodW * 0.5 + 0.012)));
    rearStatic.add(at(nm('hoodLatch', rbox(0.12, 0.045, 0.036, M.darkSteel, { bevel: 0.004, seg: 1 })),
      vx1 - 0.14, hoodYBot + 0.32, s * (hoodW * 0.5 + 0.030)));

    // Pegangan tangan servis berbentuk U berdiri 8 cm di atas permukaan atap kap mesin (tidak tenggelam!)
    const hx0 = hoodXBack + 0.32;
    const hx1 = hoodXBack + 0.84;
    const hz = s * (hoodTopW * 0.34);
    const y0 = yTopAt(hx0);
    const y1 = yTopAt(hx1);
    const rise = 0.085;
    rearStatic.add(pipeBetween(new THREE.Vector3(hx0, y0 - 0.01, hz), new THREE.Vector3(hx0, y0 + rise, hz), 0.014, M.darkSteel, 'hoodGrabPost'));
    rearStatic.add(pipeBetween(new THREE.Vector3(hx1, y1 - 0.01, hz), new THREE.Vector3(hx1, y1 + rise, hz), 0.014, M.darkSteel, 'hoodGrabPost'));
    rearStatic.add(pipeBetween(new THREE.Vector3(hx0, y0 + rise, hz), new THREE.Vector3(hx1, y1 + rise, hz), 0.015, M.darkSteel, 'hoodGrabHandle'));
  }

  // 4. Knalpot tegak (kiri, -Z) + filter udara pre-cleaner (kanan, +Z) di atas kap mesin
  const exX = hoodXFront - 0.44;
  const exZ = -hoodTopW * 0.24;
  const exBaseY = yTopAt(exX);
  rearStatic.add(at(nm('exhaustMuffler', cyl(0.105, 0.105, 0.44, M.darkSteel)), exX, exBaseY - 0.02, exZ));
  rearStatic.add(at(nm('exhaustHeatShield', cyl(0.122, 0.122, 0.34, M.castIron)), exX, exBaseY + 0.02, exZ));
  rearStatic.add(at(nm('exhaustPipe', cyl(0.050, 0.054, 0.62, M.castIron)), exX, exBaseY + 0.46, exZ));
  rearStatic.add(pipeBetween(
    new THREE.Vector3(exX, exBaseY + 0.76, exZ),
    new THREE.Vector3(exX - 0.14, exBaseY + 0.88, exZ),
    0.048,
    M.castIron,
    'exhaustTip'
  ));
  const acX = hoodXFront - 0.38;
  const acZ = +hoodTopW * 0.24;
  const acBaseY = yTopAt(acX);
  rearStatic.add(at(nm('airCleanerBase', cyl(0.055, 0.065, 0.24, M.darkSteel)), acX, acBaseY + 0.08, acZ));
  rearStatic.add(at(nm('airPreCleaner', cyl(0.115, 0.115, 0.12, M.darkSteel)), acX, acBaseY + 0.24, acZ));
  rearStatic.add(at(nm('airPreCleanerCap', cyl(0.13, 0.13, 0.032, M.castIron)), acX, acBaseY + 0.31, acZ));

  // 5. Pemberat belakang melengkung (counterweight) — sayap samping mundur aman >= 13 cm dari ban belakang!
  const cwW = Math.min(2.26, spec.overTires * 0.84);
  const cwH = 0.72;
  const cwY = frameY + 0.06;
  const cwX = rearEndX - 0.06;
  const rearTireBackX = -(halfWB + wheelR); // tepi terbelakang ban belakang
  const cwWingFrontX = rearTireBackX - 0.14; // celah >= 14 cm bebas dari tapak ban belakang!
  const cwInnerFrontX = Math.min(cwX + 0.44, rearTireBackX + 0.06); // bagian dalam di sasis aman di dalam track ban

  const cwShape = new THREE.Shape();
  cwShape.moveTo(cwWingFrontX, -cwW * 0.5);
  cwShape.lineTo(cwX + 0.06, -cwW * 0.5);
  cwShape.quadraticCurveTo(cwX - 0.18, -cwW * 0.45, cwX - 0.20, 0);
  cwShape.quadraticCurveTo(cwX - 0.18, +cwW * 0.45, cwX + 0.06, +cwW * 0.5);
  cwShape.lineTo(cwWingFrontX, +cwW * 0.5);
  cwShape.lineTo(cwWingFrontX, +cwW * 0.32);
  cwShape.lineTo(cwInnerFrontX, +cwW * 0.30);
  cwShape.lineTo(cwInnerFrontX, -cwW * 0.30);
  cwShape.lineTo(cwWingFrontX, -cwW * 0.32);
  cwShape.closePath();

  const cwMesh = extrude(cwShape, cwH, mats.body, { bevel: 0.025, curveSegments: 12, bevelSegments: 2 });
  cwMesh.geometry.rotateX(PI / 2);
  cwMesh.geometry.translate(0, cwY + cwH * 0.5, 0);
  rearStatic.add(nm('counterweight', cwMesh));

  // Pin derek belakang + lampu belakang duduk rapi di permukaan luar lengkung counterweight
  rearStatic.add(at(nm('rearTowPin', cyl(0.035, 0.035, 0.28, M.steel)), cwX - 0.12, cwY, 0));
  for (const s of [-1, 1]) {
    const lz = s * (cwW * 0.32);
    const lx = cwX - 0.16;
    rearStatic.add(at(nm('rearLampHousing', rbox(0.09, 0.15, 0.26, M.darkSteel, BEVEL_PRESET.steel)),
      lx, cwY + 0.18, lz));
    rearGroup.add(at(nm('rearTailLamp', rbox(0.025, 0.09, 0.19, mats.taillamp, { bevel: 0.004, seg: 1 })),
      lx - 0.048, cwY + 0.18, lz));
  }

  return { hoodXFront, hoodXBack, hoodYBot, hoodYFrontTop, hoodYBackTop, hoodW, hoodTopW, yTopAt };
}
