// Kategori 4 (pilihan user #5): Halaman Kantor, Staf & Utilitas — versi detail realistis industri bersih.
import * as THREE from 'three';
import {
  BEVEL_PRESET, arcSeg, rbox, cyl, lathe, tube, pipeBetween, gussetPlate, smoothCreased, at, nm, canvasTexture,
} from '../../../core/helpers.js';
import {
  makeSignDecal, drawBoardHeader, addBoltedBasePlate, addPerimeterGuard, placeRow,
} from './shared.js';

const flagTexCache = new Map();

function getFlagMat(kind) {
  if (!flagTexCache.has(kind)) {
    const tex = canvasTexture(256, 160, (ctx, w, h) => {
      if (kind === 'indonesia') {
        ctx.fillStyle = '#c82424';
        ctx.fillRect(0, 0, w, h * 0.5);
        ctx.fillStyle = '#f2f4f7';
        ctx.fillRect(0, h * 0.5, w, h * 0.5);
      } else if (kind === 'company') {
        // Bendera perusahaan maritim simetris (tanpa teks agar tidak terbalik cermin di sisi belakang, R-MESH-02)
        ctx.fillStyle = '#1f548c';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#e5a91a';
        ctx.fillRect(0, h * 0.72, w, h * 0.12);
        // Emblem bintang kompas maritim 4-penjuru di tengah
        const cx = w * 0.5;
        const cy = h * 0.39;
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 34);
        ctx.lineTo(cx + 8, cy - 8);
        ctx.lineTo(cx + 34, cy);
        ctx.lineTo(cx + 8, cy + 8);
        ctx.lineTo(cx, cy + 34);
        ctx.lineTo(cx - 8, cy + 8);
        ctx.lineTo(cx - 34, cy);
        ctx.lineTo(cx - 8, cy - 8);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#f2f4f7';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#1f7a3f';
        ctx.lineWidth = 14;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = '#1f7a3f';
        ctx.fillRect(w * 0.44, h * 0.22, w * 0.12, h * 0.56);
        ctx.fillRect(w * 0.33, h * 0.42, w * 0.34, h * 0.16);
      }
      // Serat tenun kain halus (deterministik) + pita penguat sisi tiang (hoist sleeve)
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, 0, 10, h);
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    });
    flagTexCache.set(kind, new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide,
    }));
  }
  return flagTexCache.get(kind);
}

// Deformasi gelombang kain berjalan (traveling waves) + konservasi panjang busur X agar seperti kain asli berkibar
export function updateFlagCloth(mesh, phase = 0) {
  const data = mesh?.userData?.flagClothData;
  if (!data) return;
  const { w, h, segX, segY, phaseOffset } = data;
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const cols = segX + 1;
  const segW = w / segX;
  const tau = phase * Math.PI * 2;

  for (let iy = 0; iy <= segY; iy++) {
    const v = 0.5 - iy / segY; // +0,5 atas .. -0,5 bawah
    const baseY = v * h;
    let prevX = 0;
    let prevY = baseY;
    let prevZ = 0;
    const rowStart = iy * cols;
    pos.setXYZ(rowStart, 0, baseY, 0);

    for (let ix = 1; ix <= segX; ix++) {
      const u = ix / segX;
      const env = Math.pow(u, 1.18); // terkunci rapat di tiang (u=0), melambai bebas ke ujung (u=1)
      const w1 = Math.sin(u * 5.0 - tau + phaseOffset) * 0.125;
      const w2 = Math.sin(u * 9.2 + v * 3.2 - tau * 2.0 + phaseOffset * 1.7) * 0.045;
      const w3 = Math.sin(u * 14.5 - v * 2.4 - tau * 3.0 + phaseOffset * 0.8) * 0.018 * u;
      const pz = (w1 + w2 + w3) * env;

      // Kelenturan gravitasi (drape) + kepakan vertikal ringan di ujung kain
      const sag = -0.065 * u * u * (0.95 + (0.5 - v) * 0.45);
      const flapY = Math.sin(u * 5.0 - tau + phaseOffset + 1.1) * 0.024 * env;
      const py = baseY + sag + flapY;

      // Pertahankan panjang busur kain agar tidak melar seperti karet saat bergelombang besar
      const dy = py - prevY;
      const dz = pz - prevZ;
      const dx = Math.sqrt(Math.max(segW * segW * 0.25, segW * segW - dy * dy - dz * dz));
      const px = prevX + dx;

      pos.setXYZ(rowStart + ix, px, py, pz);
      prevX = px;
      prevY = py;
      prevZ = pz;
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

function makeFlagMesh(w, h, kind, phaseOffset = 0) {
  const segX = 24;
  const segY = 12;
  const geo = new THREE.PlaneGeometry(w, h, segX, segY);
  const m = new THREE.Mesh(geo, getFlagMat(kind));
  m.name = 'flagCloth';
  m.userData.flagClothData = { w, h, segX, segY, phaseOffset };
  updateFlagCloth(m, 0);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// 14. Tiang Bendera Plasa (plasa 2-undak, pelat baut, katrol puncak, tali kerekan, cleat ikat & cincin bendera)
export function buildFlagpole({ subStyle, count, spacing }, mats) {
  const g = new THREE.Group();
  g.name = 'flagpoleGroup';
  const flagPivots = [];

  const configs =
    subStyle === 'Varian B (Alternatif)' ? [{ x: 0, h: 8.6, kind: 'indonesia' }] :
    subStyle === 'Varian C (Khusus)' ? [
      { x: -1.1, h: 8.4, kind: 'indonesia' },
      { x: 1.1, h: 8.0, kind: 'company' },
    ] : [
      { x: -1.65, h: 8.0, kind: 'company' },
      { x: 0, h: 9.2, kind: 'indonesia' },
      { x: 1.65, h: 8.0, kind: 'k3' },
    ];

  const makeSet = () => {
    const u = new THREE.Group();
    u.name = 'flagpoleSet';
    const pedW = configs.length === 1 ? 1.15 : configs.length === 2 ? 3.3 : 4.65;
    // Plasa dudukan beton 2-undak elegan di y = 0
    u.add(nm('flagPlinthStep', at(rbox(pedW + 0.36, 0.12, 1.38, mats.concrete, BEVEL_PRESET.concrete), 0, 0.06, 0)));
    u.add(nm('flagPlinth', at(rbox(pedW, 0.16, 1.02, mats.concrete, BEVEL_PRESET.concrete), 0, 0.20, 0)));

    for (const cfg of configs) {
      addBoltedBasePlate(u, cfg.x, 0.28, 0, 0.30, 0.30, 0.024, mats.darkMetal, mats.steel);
      // Selubung kerucut pangkal + tiang stainless tirus + cincin sambungan tengah
      u.add(nm('poleBaseCollar', at(cyl(0.085, 0.125, 0.22, mats.steel), cfg.x, 0.41, 0)));
      u.add(nm('flagPole', at(cyl(0.036, 0.072, cfg.h, mats.steel), cfg.x, 0.30 + cfg.h * 0.5, 0)));
      u.add(nm('poleJointRing', at(cyl(0.058, 0.060, 0.07, mats.galv), cfg.x, 0.30 + cfg.h * 0.5, 0)));

      // Katrol puncak (truck pulley) + finial bola kuningan
      const topY = 0.30 + cfg.h;
      u.add(nm('pulleyTruck', at(cyl(0.054, 0.044, 0.07, mats.steel), cfg.x, topY + 0.02, 0)));
      u.add(nm('pulleyArm', at(rbox(0.08, 0.04, 0.03, mats.steel, BEVEL_PRESET.plate), cfg.x + 0.04, topY + 0.02, 0)));
      const finialProf = [
        [0.032, topY + 0.05], [0.068, topY + 0.12], [0.068, topY + 0.18], [0.001, topY + 0.24],
      ];
      u.add(nm('poleFinial', at(lathe(finialProf, mats.brass), cfg.x, 0, 0)));

      // Tali kerekan (halyard) & cleat pengikat di tinggi 1,45 m
      u.add(nm('halyardCleat', at(rbox(0.04, 0.14, 0.026, mats.steel, BEVEL_PRESET.plate), cfg.x + 0.075, 1.48, 0)));
      u.add(nm('halyardRope', pipeBetween(
        new THREE.Vector3(cfg.x + 0.075, 1.48, 0),
        new THREE.Vector3(cfg.x + 0.056, topY + 0.01, 0),
        0.0055,
        mats.white,
      )));

      // Pivot bendera + 2 cincin pengait kain ke tali/tiang (ditandai noMerge agar tetap berputar bebas)
      const piv = new THREE.Group();
      piv.name = 'flagPivot';
      piv.position.set(cfg.x + 0.042, topY - 0.54, 0);
      for (const cy of [-0.42, 0.42]) {
        const ring = nm('flagSnapRing', at(cyl(0.014, 0.014, 0.022, mats.brass), 0, cy, 0));
        ring.material = mats.brass.clone();
        ring.material.userData = { noMerge: true };
        piv.add(ring);
      }
      const cloth = makeFlagMesh(1.48, 0.92, cfg.kind, flagPivots.length * 1.35);
      cloth.material = cloth.material.clone();
      cloth.material.userData = { noMerge: true };
      piv.add(cloth);
      u.add(piv);
      flagPivots.push({ pivot: piv, cloth });
    }
    return u;
  };

  placeRow(g, count, Math.max(5.2, spacing), () => makeSet());
  return { group: g, lamps: [], flagPivots };
}

// 15. Shelter / Halte Tunggu Pekerja (pelat baut, purlin atap, fasia nama, kaca 3-panel, bangku ber-armrest & tong sampah)
export function buildWorkerShelter({ subStyle, count, spacing, scheme, crashGuard }, mats) {
  const g = new THREE.Group();
  g.name = 'workerShelterGroup';
  const frameMat = scheme === 'Biru Pelabuhan' ? mats.blue : mats.darkMetal;
  const accentMat = scheme === 'Kuning-Hitam K3' ? mats.yellow : mats.blue;
  const roofMat = scheme === 'Kuning-Hitam K3' ? mats.yellow : mats.cabinetGray;
  const lamps = [];

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'workerShelter';
    const isModern = subStyle === 'Varian A (Utama)';
    const isBenchOnly = subStyle === 'Varian C (Khusus)';
    const w = isBenchOnly ? 2.4 : 4.4;
    const d = isBenchOnly ? 1.25 : 1.80;
    const hFront = isBenchOnly ? 2.35 : 2.68;
    const hBack = isBenchOnly ? 2.15 : 2.40;

    // Lantai beton plat + lis tepi menapak di y = 0
    u.add(nm('shelterPad', at(rbox(w + 0.42, 0.08, d + 0.42, mats.concrete, BEVEL_PRESET.concrete), 0, 0.04, 0)));

    const px = w * 0.46;
    const pz = d * 0.42;
    for (const sx of [-1, 1]) {
      addBoltedBasePlate(u, sx * px, 0.08, -pz, 0.22, 0.22, 0.020, frameMat, mats.steel);
      u.add(nm('shelterPost', at(rbox(0.095, hBack, 0.095, frameMat, BEVEL_PRESET.steel), sx * px, 0.10 + hBack * 0.5, -pz)));
      if (!isBenchOnly) {
        addBoltedBasePlate(u, sx * px, 0.08, pz, 0.22, 0.22, 0.020, frameMat, mats.steel);
        u.add(nm('shelterPost', at(rbox(0.095, hFront, 0.095, frameMat, BEVEL_PRESET.steel), sx * px, 0.10 + hFront * 0.5, pz)));
        // Balok samping penghubung tiang depan-belakang di bawah atap
        u.add(pipeBetween(new THREE.Vector3(sx * px, hBack + 0.04, -pz), new THREE.Vector3(sx * px, hFront + 0.04, pz), 0.042, frameMat, 'roofSideBeam'));
      } else {
        u.add(pipeBetween(new THREE.Vector3(sx * px, hBack - 0.35, -pz), new THREE.Vector3(sx * px, hFront, pz * 0.85), 0.036, frameMat, 'canopyBrace'));
      }
    }

    // 4 balok purlin melintang + atap kanopi miring + talang belakang + papan fasia depan
    const roofAngle = Math.atan2(hFront - hBack, d);
    const roofMidY = 0.10 + (hFront + hBack) * 0.5 + 0.06;
    for (const fz of [-0.38, -0.12, 0.14, 0.40]) {
      const py = roofMidY - 0.045 + fz * (hFront - hBack);
      u.add(nm('roofPurlin', at(rbox(w + 0.20, 0.05, 0.05, frameMat, BEVEL_PRESET.plate), 0, py, fz * d)));
    }
    const roof = nm('shelterRoof', at(rbox(w + 0.44, 0.085, d + 0.48, roofMat, BEVEL_PRESET.steel), 0, roofMidY, 0));
    roof.rotation.x = -roofAngle;
    u.add(roof);
    // Talang hujan belakang (-Z) & lis fasia depan (+Z) bertuliskan HALTE SHUTTLE
    u.add(nm('rainGutter', at(rbox(w + 0.44, 0.07, 0.09, frameMat, BEVEL_PRESET.plate), 0, 0.10 + hBack + 0.01, -d * 0.5 - 0.20)));
    u.add(nm('fasciaSignBox', at(rbox(w + 0.44, 0.18, 0.05, accentMat, BEVEL_PRESET.plate), 0, 0.10 + hFront + 0.08, d * 0.5 + 0.22)));
    const fDec = makeSignDecal('shelterFascia', Math.min(w * 0.72, 2.4), 0.14, 512, 64, (ctx, cw, ch) => {
      ctx.fillStyle = '#1f548c';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HALTE SHUTTLE PELABUHAN', cw / 2, ch / 2);
    });
    u.add(at(fDec, 0, 0.10 + hFront + 0.08, d * 0.5 + 0.25));

    // Lampu plafon LED 2-unit di bawah atap
    for (const lx of isBenchOnly ? [0] : [-1.05, 1.05]) {
      u.add(nm('shelterLightHousing', at(rbox(0.86, 0.036, 0.16, frameMat, BEVEL_PRESET.plate), lx, roofMidY - 0.052, 0.10)));
      u.add(nm('shelterLight', at(rbox(0.76, 0.020, 0.11, mats.ledEmissive, { bevel: 0.003, seg: 1 }), lx, roofMidY - 0.072, 0.10)));
    }
    lamps.push(mats.ledEmissive);

    // Dinding belakang kaca 3-panel ber-mullion + kaca samping kiri pelindung angin (Varian A & B)
    if (!isBenchOnly) {
      u.add(nm('backRail', at(rbox(w * 0.92, 0.06, 0.06, frameMat, BEVEL_PRESET.plate), 0, 0.36, -pz)));
      u.add(nm('backRail', at(rbox(w * 0.92, 0.06, 0.06, frameMat, BEVEL_PRESET.plate), 0, hBack - 0.06, -pz)));
      for (const mx of [-w * 0.16, w * 0.16]) {
        u.add(nm('glassMullion', at(rbox(0.055, hBack - 0.34, 0.055, frameMat, BEVEL_PRESET.plate), mx, 0.36 + (hBack - 0.40) * 0.5, -pz)));
      }
      if (isModern) {
        u.add(nm('shelterGlass', at(rbox(w * 0.90, hBack - 0.46, 0.018, mats.glass, { bevel: 0.003, seg: 1 }), 0, 0.36 + (hBack - 0.42) * 0.5, -pz)));
        // Kaca pelindung angin sisi kiri (-X)
        u.add(nm('sideRail', at(rbox(0.055, 0.055, d * 0.84, frameMat, BEVEL_PRESET.plate), -px, 0.36, 0)));
        u.add(nm('sideGlass', at(rbox(0.018, hBack - 0.46, d * 0.80, mats.glass, { bevel: 0.003, seg: 1 }), -px, 0.36 + (hBack - 0.42) * 0.5, 0)));
        // Kotak jadwal shuttle + tempat sampah silinder di tiang kanan (+X)
        u.add(nm('infoBox', at(rbox(0.10, 1.38, 0.82, frameMat, BEVEL_PRESET.plate), px, 1.36, 0)));
        const dec = makeSignDecal('shelterSchedule', 0.70, 1.20, 256, 420, (ctx, cw, ch) => {
          drawBoardHeader(ctx, cw, ch, '#f4f6f8', '#22578f', 'HALTE STAF', ['SHUTTLE KANTOR', 'TIAP 15 MENIT', 'ZONA AMAN']);
        });
        dec.rotation.y = Math.PI * 0.5;
        u.add(at(dec, px + 0.055, 1.36, 0));
      }
      // Tempat sampah kecil menempel tiang kiri depan
      u.add(nm('shelterBinBracket', at(rbox(0.14, 0.04, 0.06, frameMat, BEVEL_PRESET.plate), -px - 0.08, 0.62, pz)));
      u.add(nm('shelterSideBin', at(cyl(0.14, 0.12, 0.50, mats.green), -px - 0.20, 0.56, pz)));
    }

    // Bangku tunggu kayu 3 bilah duduk + 2 bilah sandaran + sandaran tangan (armrest) & tiang sandaran kuat
    const benchW = w * 0.66;
    const benchZ = -pz + 0.44;
    for (const sx of [-1, 1]) {
      const bx = sx * (benchW * 0.42);
      u.add(nm('benchLeg', at(rbox(0.06, 0.42, 0.44, frameMat, BEVEL_PRESET.plate), bx, 0.08 + 0.21, benchZ)));
      u.add(nm('benchBackPost', at(rbox(0.05, 0.40, 0.05, frameMat, BEVEL_PRESET.plate), bx, 0.68, benchZ - 0.19)));
      u.add(nm('benchArmrest', at(rbox(0.055, 0.04, 0.36, frameMat, BEVEL_PRESET.plate), bx, 0.68, benchZ)));
      u.add(nm('benchArmPost', at(rbox(0.045, 0.18, 0.045, frameMat, BEVEL_PRESET.plate), bx, 0.59, benchZ + 0.14)));
    }
    if (!isBenchOnly) {
      // Penyangga tengah & pembagi armrest
      u.add(nm('benchLeg', at(rbox(0.06, 0.42, 0.44, frameMat, BEVEL_PRESET.plate), 0, 0.08 + 0.21, benchZ)));
      u.add(nm('benchBackPost', at(rbox(0.05, 0.40, 0.05, frameMat, BEVEL_PRESET.plate), 0, 0.68, benchZ - 0.19)));
      u.add(nm('benchArmrest', at(rbox(0.055, 0.04, 0.36, frameMat, BEVEL_PRESET.plate), 0, 0.68, benchZ)));
      u.add(nm('benchArmPost', at(rbox(0.045, 0.18, 0.045, frameMat, BEVEL_PRESET.plate), 0, 0.59, benchZ + 0.14)));
    }
    for (const sz of [-0.14, 0, 0.14]) {
      u.add(nm('benchSlat', at(rbox(benchW, 0.045, 0.11, mats.woodBench, BEVEL_PRESET.plate), 0, 0.52, benchZ + sz)));
    }
    for (const sy of [0.71, 0.85]) {
      u.add(nm('benchBackrest', at(rbox(benchW, 0.105, 0.036, mats.woodBench, BEVEL_PRESET.plate), 0, sy, benchZ - 0.175)));
    }

    if (crashGuard) addPerimeterGuard(u, w * 0.54, d * 0.54, mats);
    return u;
  };

  placeRow(g, count, Math.max(5.0, spacing), () => makeOne());
  return { group: g, lamps };
}

// 16. Tempat Sampah Pilah (tutup kubah berlubang, rangka berpelat baut & atap miring) & Dumpster Baja (profil miring asli)
export function buildWasteBin({ subStyle, count, spacing, scheme }, mats) {
  const g = new THREE.Group();
  g.name = 'wasteBinGroup';

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'wasteBin';

    if (subStyle === 'Varian B (Alternatif)') {
      // Bak Sampah Industri Baja (Skip Bin / Dumpster profil trapesium depan miring asli!)
      const binMat = scheme === 'Standar Lapangan' ? mats.blue : mats.accent;
      // 4 roda kastor baja berat + 2 rel skid bawah di y = 0
      for (const sx of [-0.82, 0.82]) {
        for (const sz of [-0.46, 0.46]) {
          const wh = nm('casterWheel', at(cyl(0.08, 0.08, 0.05, mats.rubber), sx, 0.08, sz));
          wh.rotation.x = Math.PI * 0.5;
          u.add(wh);
          u.add(nm('casterFork', at(rbox(0.12, 0.08, 0.10, mats.darkMetal, BEVEL_PRESET.plate), sx, 0.13, sz)));
        }
      }
      // Badan bak profil miring melintang (depan +Z lebih rendah & landai untuk buang sampah, belakang -Z tegak)
      const s = new THREE.Shape();
      s.moveTo(-0.62, 0.16);
      s.lineTo(0.62, 0.16);
      s.lineTo(0.72, 1.06);
      s.lineTo(-0.62, 1.24);
      s.closePath();
      const geo = smoothCreased(new THREE.ExtrudeGeometry(s, {
        depth: 2.06,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 1,
        curveSegments: 2,
      }));
      geo.translate(0, 0, -1.03);
      geo.rotateY(-Math.PI * 0.5); // memanjang di X, muka miring (+0.72) tepat menghadap +Z
      const body = nm('dumpsterBody', new THREE.Mesh(geo, binMat));
      body.castShadow = true;
      body.receiveShadow = true;
      u.add(body);

      // Rangka bibir atas, 4 rusuk vertikal penguat, & stiker belang sudut
      u.add(nm('dumpsterBackRim', at(rbox(2.14, 0.06, 0.08, mats.darkMetal, BEVEL_PRESET.plate), 0, 1.24, -0.62)));
      for (const rx of [-0.72, -0.24, 0.24, 0.72]) {
        u.add(nm('dumpsterRib', at(rbox(0.055, 0.84, 0.04, binMat, BEVEL_PRESET.plate), rx, 0.62, 0.67)));
        u.add(nm('dumpsterRib', at(rbox(0.055, 0.94, 0.04, binMat, BEVEL_PRESET.plate), rx, 0.70, -0.63)));
      }
      for (const sx of [-1, 1]) {
        u.add(nm('forkPocket', at(rbox(0.14, 0.15, 0.46, mats.darkMetal, BEVEL_PRESET.plate), sx * 1.09, 0.66, 0)));
        const hc = nm('hazardCorner', at(rbox(0.18, 0.14, 0.02, mats.stripeYB, { bevel: 0.003, seg: 1 }), sx * 0.92, 0.92, 0.70));
        hc.rotation.x = -0.11;
        u.add(hc);
      }
      // 2 tutup plastik hitam miring berusuk bergelombang + batang engsel belakang
      const lidSlope = Math.atan2(1.24 - 1.06, 1.34);
      u.add(nm('lidHingeRod', pipeBetween(new THREE.Vector3(-1.06, 1.26, -0.62), new THREE.Vector3(1.06, 1.26, -0.62), 0.016, mats.steel)));
      for (const sx of [-1, 1]) {
        const lid = nm('dumpsterLid', at(rbox(1.00, 0.055, 1.38, mats.rubber, BEVEL_PRESET.rubber), sx * 0.52, 1.18, 0.05));
        lid.rotation.x = lidSlope;
        u.add(lid);
        for (const lx of [-0.28, 0, 0.28]) {
          const rib = nm('lidRib', at(rbox(0.04, 0.022, 1.18, mats.darkMetal, { bevel: 0.004, seg: 1 }), sx * 0.52 + lx, 1.21, 0.05));
          rib.rotation.x = lidSlope;
          u.add(rib);
        }
      }
      return u;
    }

    // Varian A (3 Tong Pilah) & Varian C (2 Tong Pilah) — rangka berbaut, atap pelana miring berbraket, & tutup berbingkai
    const bins = subStyle === 'Varian C (Khusus)'
      ? [{ mat: mats.green, lbl: 'ORGANIK' }, { mat: mats.yellow, lbl: 'ANORGANIK' }]
      : [{ mat: mats.green, lbl: 'ORGANIK' }, { mat: mats.yellow, lbl: 'ANORGANIK' }, { mat: mats.red, lbl: 'B3 / KHUSUS' }];

    const stepX = 0.56;
    const totalW = bins.length * stepX + 0.26;
    for (const sx of [-1, 1]) {
      const fx = sx * (totalW * 0.48);
      addBoltedBasePlate(u, fx, 0, 0, 0.16, 0.48, 0.020, mats.darkMetal, mats.steel);
      u.add(nm('rackPost', at(cyl(0.026, 0.028, 1.22, mats.darkMetal), fx, 0.62, 0)));
      const gp = nm('roofGusset', gussetPlate(0.18, 0.18, 0.014, mats.darkMetal));
      gp.rotation.y = Math.PI * 0.5;
      gp.position.set(fx, 1.04, 0);
      u.add(gp);
    }
    u.add(nm('rackCrossBar', pipeBetween(new THREE.Vector3(-totalW * 0.48, 0.52, 0), new THREE.Vector3(totalW * 0.48, 0.52, 0), 0.020, mats.darkMetal)));
    u.add(nm('rackTopBar', pipeBetween(new THREE.Vector3(-totalW * 0.48, 1.20, 0), new THREE.Vector3(totalW * 0.48, 1.20, 0), 0.022, mats.darkMetal)));
    // Atap pelindung hujan miring 2-sisi kecil (gable canopy)
    for (const sz of [-1, 1]) {
      const rp = nm('rackRoof', at(rbox(totalW + 0.18, 0.032, 0.34, mats.darkMetal, BEVEL_PRESET.plate), 0, 1.255, sz * 0.15));
      rp.rotation.x = sz * 0.20;
      u.add(rp);
    }

    const startX = -((bins.length - 1) * stepX) * 0.5;
    for (let i = 0; i < bins.length; i++) {
      const bx = startX + i * stepX;
      const b = bins[i];
      u.add(nm('binCan', at(rbox(0.42, 0.72, 0.38, b.mat, BEVEL_PRESET.rubber), bx, 0.46, 0)));
      u.add(nm('binPivotAxle', at(cyl(0.014, 0.014, 0.46, mats.steel), bx, 0.52, 0)));
      // Tutup tudung kubah berbingkai + lubang buang cekung
      u.add(nm('binHood', at(rbox(0.44, 0.15, 0.40, b.mat, BEVEL_PRESET.rubber), bx, 0.89, 0)));
      u.add(nm('binOpeningFrame', at(rbox(0.32, 0.11, 0.024, mats.white, { bevel: 0.004, seg: 1 }), bx, 0.89, 0.194)));
      u.add(nm('binOpening', at(rbox(0.26, 0.075, 0.028, mats.darkMetal, { bevel: 0.003, seg: 1 }), bx, 0.89, 0.198)));
      const dec = makeSignDecal(`bin_${b.lbl}`, 0.36, 0.14, 220, 88, (ctx, cw, ch) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = '#1c2026';
        ctx.font = 'bold 28px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.lbl, cw / 2, ch / 2);
      });
      u.add(at(dec, bx, 0.54, 0.194));
    }
    return u;
  };

  placeRow(g, count, Math.max(2.6, spacing), () => makeOne());
  return { group: g, lamps: [] };
}

// 17. Gardu Trafo / Panel Listrik Luar (bushing isolator keramik, 5 bilah louver miring, engsel/cam-lock, konduit kabel & kuping angkat)
export function buildPowerBox({ subStyle, count, spacing, crashGuard }, mats) {
  const g = new THREE.Group();
  g.name = 'powerBoxGroup';
  const lamps = [];

  const addLouverStack = (parent, cx, cy, cz, w, h) => {
    parent.add(nm('ventFrame', at(rbox(w + 0.03, h + 0.03, 0.020, mats.darkMetal, { bevel: 0.004, seg: 1 }), cx, cy, cz)));
    const blades = 5;
    for (let i = 0; i < blades; i++) {
      const ly = cy - h * 0.40 + (i / (blades - 1)) * (h * 0.80);
      const blade = nm('ventBlade', at(rbox(w - 0.02, 0.012, 0.032, mats.galv, { bevel: 0.002, seg: 1 }), cx, ly, cz + 0.008));
      blade.rotation.x = 0.45;
      parent.add(blade);
    }
  };

  const makeOne = () => {
    const u = new THREE.Group();
    u.name = 'powerBox';

    if (subStyle === 'Varian B (Alternatif)') {
      // Panel distribusi slim 2 pintu di atas rangka berbaut + konduit masuk bawah + louver + jendela meteran
      u.add(nm('panelPad', at(rbox(1.30, 0.12, 0.78, mats.concrete, BEVEL_PRESET.concrete), 0, 0.06, 0)));
      for (const sx of [-0.46, 0.46]) {
        addBoltedBasePlate(u, sx, 0.12, 0, 0.16, 0.54, 0.018, mats.darkMetal, mats.steel);
        u.add(nm('panelLeg', at(rbox(0.08, 0.48, 0.48, mats.darkMetal, BEVEL_PRESET.plate), sx, 0.37, 0)));
      }
      // 3 pipa konduit kabel naik dari pondasi ke kolong panel
      for (const cx of [-0.20, 0, 0.20]) {
        u.add(nm('cableConduit', at(cyl(0.026, 0.026, 0.52, mats.galv), cx, 0.38, -0.05)));
      }
      u.add(nm('panelCabinet', at(rbox(1.12, 1.24, 0.50, mats.cabinetGray, BEVEL_PRESET.steel), 0, 1.22, 0)));
      const roof = nm('panelRoof', at(rbox(1.22, 0.06, 0.60, mats.darkMetal, BEVEL_PRESET.plate), 0, 1.86, 0.02));
      roof.rotation.x = 0.05;
      u.add(roof);
      u.add(nm('doorSeam', at(rbox(0.014, 1.14, 0.015, mats.darkMetal, { bevel: 0.002, seg: 1 }), 0, 1.22, 0.252)));
      for (const sx of [-1, 1]) {
        u.add(nm('doorHandle', at(rbox(0.024, 0.12, 0.028, mats.steel, BEVEL_PRESET.plate), sx * 0.08, 1.22, 0.264)));
        for (const hy of [0.82, 1.62]) {
          u.add(nm('doorHinge', at(cyl(0.011, 0.011, 0.055, mats.steel), sx * 0.555, hy, 0.245)));
        }
      }
      addLouverStack(u, -0.28, 0.84, 0.252, 0.36, 0.22);
      addLouverStack(u, 0.28, 0.84, 0.252, 0.36, 0.22);
      // Jendela baca meteran berkaca + 2 lampu pilot indikator
      u.add(nm('meterWindowFrame', at(rbox(0.28, 0.22, 0.018, mats.darkMetal, BEVEL_PRESET.plate), 0.28, 1.46, 0.252)));
      u.add(nm('meterWindow', at(rbox(0.22, 0.16, 0.012, mats.glass, { bevel: 0.002, seg: 1 }), 0.28, 1.46, 0.260)));
      const led = nm('statusLamp', at(cyl(0.022, 0.022, 0.022, mats.statusGreenEmissive), 0.42, 1.68, 0.256));
      led.rotation.x = Math.PI * 0.5;
      u.add(led);
      lamps.push(mats.statusGreenEmissive);
      const dec = makeSignDecal('hvWarnSmall', 0.26, 0.26, 160, 160, (ctx, w, h) => {
        drawBoardHeader(ctx, w, h, '#f2c12e', '#1c2026', 'AWAS!', ['TEGANGAN', 'TINGGI']);
      });
      u.add(at(dec, -0.28, 1.44, 0.255));
      if (crashGuard) addPerimeterGuard(u, 0.76, 0.50, mats);
      return u;
    }

    // Varian A (Gardu Trafo Besar) & Varian C (Lemari Outdoor + Kanopi)
    const isTrafo = subStyle === 'Varian A (Utama)';
    const bw = isTrafo ? 2.18 : 1.58;
    const bh = isTrafo ? 1.68 : 1.50;
    const bd = isTrafo ? 1.38 : 0.88;
    const bodyMat = isTrafo ? mats.cabinetGreen : mats.cabinetGray;

    u.add(nm('trafoPad', at(rbox(bw + 0.38, 0.18, bd + 0.38, mats.concrete, BEVEL_PRESET.concrete), 0, 0.09, 0)));
    u.add(nm('trafoPlinthBase', at(rbox(bw + 0.04, 0.08, bd + 0.04, mats.darkMetal, BEVEL_PRESET.steel), 0, 0.22, 0)));
    u.add(nm('trafoBody', at(rbox(bw, bh, bd, bodyMat, BEVEL_PRESET.steel), 0, 0.26 + bh * 0.5, 0)));
    u.add(nm('trafoRoof', at(rbox(bw + 0.16, 0.08, bd + 0.18, mats.darkMetal, BEVEL_PRESET.steel), 0, 0.26 + bh + 0.04, 0)));

    // 4 kuping angkat crane (lifting lugs) di sudut atap
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lug = nm('liftingLug', new THREE.Mesh(
          new THREE.TorusGeometry(0.045, 0.012, arcSeg(0.012), arcSeg(0.045)),
          mats.steel,
        ));
        lug.position.set(sx * (bw * 0.46), 0.26 + bh + 0.11, sz * (bd * 0.44));
        lug.castShadow = true;
        u.add(lug);
      }
    }

    if (isTrafo) {
      // Sirip radiator pendingin lengkap pipa header atas-bawah di kiri-kanan + 3 bushing isolator keramik puncak!
      for (const sx of [-1, 1]) {
        const fx = sx * (bw * 0.5 + 0.06);
        u.add(nm('radiatorHeader', pipeBetween(new THREE.Vector3(fx, 0.58, -0.44), new THREE.Vector3(fx, 0.58, 0.44), 0.026, bodyMat)));
        u.add(nm('radiatorHeader', pipeBetween(new THREE.Vector3(fx, 1.66, -0.44), new THREE.Vector3(fx, 1.66, 0.44), 0.026, bodyMat)));
        for (let k = -3; k <= 3; k++) {
          u.add(nm('coolingFin', at(rbox(0.11, bh * 0.68, 0.028, bodyMat, { bevel: 0.005, seg: 1 }), fx, 0.26 + bh * 0.52, k * 0.14)));
        }
      }
      // 3 bushing isolator HV keramik bergelang di atas atap gardu
      const bushProf = [
        [0.055, 0], [0.055, 0.05], [0.036, 0.07], [0.062, 0.10], [0.034, 0.13],
        [0.060, 0.16], [0.032, 0.19], [0.056, 0.22], [0.028, 0.25], [0.024, 0.32], [0.001, 0.34],
      ];
      for (const bx of [-0.46, 0, 0.46]) {
        u.add(nm('hvBushing', at(lathe(bushProf, mats.ceramic), bx, 0.26 + bh + 0.07, -0.24)));
        u.add(nm('bushingCap', at(cyl(0.018, 0.022, 0.05, mats.brass), bx, 0.26 + bh + 0.42, -0.24)));
      }
      // Pipa konduit kabel masuk belakang ke pondasi
      for (const cx of [-0.32, 0.32]) {
        const cCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(cx, 0.18, -bd * 0.5 - 0.12),
          new THREE.Vector3(cx, 0.58, -bd * 0.5 - 0.12),
          new THREE.Vector3(cx, 0.72, -bd * 0.5),
        ]);
        u.add(nm('cableConduit', tube(cCurve, 0.032, mats.galv, 10, 8)));
      }
    } else {
      u.add(nm('rainCanopy', at(rbox(bw + 0.40, 0.05, bd + 0.68, mats.darkMetal, BEVEL_PRESET.plate), 0, 0.26 + bh + 0.24, 0.18)));
      for (const sx of [-1, 1]) {
        u.add(nm('canopyPost', at(rbox(0.05, 0.22, 0.05, mats.darkMetal, BEVEL_PRESET.plate), sx * (bw * 0.44), 0.26 + bh + 0.12, 0)));
      }
    }

    // Pintu ganda berbingkai, 4 engsel, gagang 3-point cam lock, louver 5-bilah nyata, jendela meteran & indikator
    u.add(nm('doorSeam', at(rbox(0.016, bh * 0.88, 0.016, mats.darkMetal, { bevel: 0.002, seg: 1 }), 0, 0.26 + bh * 0.5, bd * 0.5 + 0.004)));
    for (const sx of [-1, 1]) {
      u.add(nm('doorHandlePlate', at(rbox(0.06, 0.22, 0.016, mats.darkMetal, BEVEL_PRESET.plate), sx * 0.12, 0.26 + bh * 0.50, bd * 0.5 + 0.008)));
      u.add(nm('doorHandle', at(rbox(0.026, 0.15, 0.036, mats.steel, BEVEL_PRESET.plate), sx * 0.12, 0.26 + bh * 0.50, bd * 0.5 + 0.022)));
      for (const hy of [0.26 + bh * 0.22, 0.26 + bh * 0.78]) {
        u.add(nm('doorHinge', at(cyl(0.013, 0.013, 0.065, mats.steel), sx * (bw * 0.49), hy, bd * 0.5 + 0.004)));
      }
      addLouverStack(u, sx * (bw * 0.24), 0.26 + bh * 0.22, bd * 0.5 + 0.004, bw * 0.34, 0.28);
    }
    u.add(nm('meterWindowFrame', at(rbox(0.32, 0.24, 0.020, mats.darkMetal, BEVEL_PRESET.plate), bw * 0.24, 0.26 + bh * 0.64, bd * 0.5 + 0.005)));
    u.add(nm('meterWindow', at(rbox(0.26, 0.18, 0.014, mats.glass, { bevel: 0.002, seg: 1 }), bw * 0.24, 0.26 + bh * 0.64, bd * 0.5 + 0.012)));

    const ind = nm('statusLamp', at(cyl(0.028, 0.028, 0.024, mats.statusGreenEmissive), bw * 0.38, 0.26 + bh * 0.84, bd * 0.5 + 0.01));
    ind.rotation.x = Math.PI * 0.5;
    u.add(ind);
    lamps.push(mats.statusGreenEmissive);

    const dec = makeSignDecal('hvWarnMain', 0.44, 0.34, 256, 196, (ctx, w, h) => {
      drawBoardHeader(ctx, w, h, '#f2c12e', '#1c2026', '⚡ BAHAYA', ['TEGANGAN TINGGI', 'DILARANG MASUK']);
    });
    u.add(at(dec, -bw * 0.24, 0.26 + bh * 0.66, bd * 0.5 + 0.008));

    if (crashGuard) addPerimeterGuard(u, bw * 0.5 + 0.24, bd * 0.5 + 0.22, mats);
    return u;
  };

  placeRow(g, count, Math.max(3.0, spacing), () => makeOne());
  return { group: g, lamps };
}
