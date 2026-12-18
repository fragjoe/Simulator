// Material bersama, tekstur grafis prosedural deterministik (R-MAT-01), & helper detail aset PD.
import * as THREE from 'three';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { BEVEL_PRESET, arcSeg, rbox, cyl, pipeBetween, gussetPlate, at, nm, canvasTexture, decal } from '../../../core/helpers.js';

const texCache = new Map();
const matCache = new Map();

function cachedTex(key, w, h, draw, { repeat = false } = {}) {
  if (texCache.has(key)) return texCache.get(key);
  const t = canvasTexture(w, h, draw);
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  texCache.set(key, t);
  return t;
}

function cachedMat(key, factory) {
  if (!matCache.has(key)) matCache.set(key, factory());
  return matCache.get(key);
}

// Pola belang diagonal kuning-hitam atau merah-putih tileable
export function stripeMat(kind = 'yellowBlack') {
  return cachedMat(`pdStripe:${kind}`, () => {
    const isRed = kind === 'redWhite';
    const c1 = isRed ? '#cc2d24' : '#e0a914';
    const c2 = isRed ? '#eef1f4' : '#23272d';
    const t = cachedTex(`pdStripeTex:${kind}`, 256, 256, (ctx, w, h) => {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = c2;
      const step = 64;
      for (let x = -h; x < w + h; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + step * 0.5, 0);
        ctx.lineTo(x + step * 0.5 - h, h);
        ctx.lineTo(x - h, h);
        ctx.closePath();
        ctx.fill();
      }
    }, { repeat: true });
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.46, metalness: 0.04 });
    m.userData = { proceduralTile: true, uvScale: 0.65 };
    return m;
  });
}

// Palet utama mengikuti pilihan colorScheme
export function getDecorMaterials(scheme = 'Standar Lapangan') {
  const accentHex =
    scheme === 'Kuning-Hitam K3' ? '#dfaa16' :
    scheme === 'Merah-Putih' ? '#c93026' :
    scheme === 'Biru Pelabuhan' ? '#24588e' : '#e5651d';

  const secondaryHex =
    scheme === 'Kuning-Hitam K3' ? '#232830' :
    scheme === 'Merah-Putih' ? '#eef1f4' :
    scheme === 'Biru Pelabuhan' ? '#d8dfe6' : '#f0f2f5';

  return {
    accent: paint(accentHex, 0.36),
    secondary: paint(secondaryHex, 0.42),
    orange: paint('#e55d1a', 0.34),
    red: paint('#c72c23', 0.36),
    yellow: paint('#dfa916', 0.38),
    green: paint('#267642', 0.42),
    blue: paint('#22578f', 0.40),
    white: paint('#eef1f4', 0.44),
    galv: paint('#9aa3ac', 0.36),
    brass: cachedMat('pdBrass', () => new THREE.MeshStandardMaterial({
      color: 0xc99c3c, roughness: 0.32, metalness: 0.84,
    })),
    ceramic: cachedMat('pdCeramic', () => new THREE.MeshStandardMaterial({
      color: 0x6b4534, roughness: 0.24, metalness: 0.06,
    })),
    hoseFabric: cachedMat('pdHoseFabric', () => new THREE.MeshStandardMaterial({
      color: 0xd9cfc0, roughness: 0.82, metalness: 0.0,
    })),
    darkMetal: M.darkSteel,
    steel: M.steel,
    rubber: M.rubber,
    concrete: M.concrete,
    cabinetGray: paintedPlate('#7c8691', 0.46),
    cabinetGreen: paintedPlate('#4e6656', 0.48),
    reflectiveWhite: cachedMat('pdRefWhite', () => new THREE.MeshStandardMaterial({
      color: 0xf4f7fa, roughness: 0.22, metalness: 0.16,
    })),
    glass: cachedMat('pdGlass', () => new THREE.MeshStandardMaterial({
      color: 0xaad0e6, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.34,
    })),
    mirror: cachedMat('pdConvexMirror', () => new THREE.MeshStandardMaterial({
      color: 0xdce4ea, roughness: 0.08, metalness: 0.92,
    })),
    woodBench: cachedMat('pdWoodBench', () => new THREE.MeshStandardMaterial({
      color: 0x8b623c, roughness: 0.78, metalness: 0.0,
    })),
    stripeYB: stripeMat('yellowBlack'),
    stripeRW: stripeMat('redWhite'),
    amberEmissive: new THREE.MeshStandardMaterial({
      color: 0xffb31c, emissive: 0xff9800, emissiveIntensity: 1.4, roughness: 0.22,
    }),
    ledEmissive: new THREE.MeshStandardMaterial({
      color: 0xfff5dc, emissive: 0xffe8b5, emissiveIntensity: 1.8, roughness: 0.18,
    }),
    statusGreenEmissive: new THREE.MeshStandardMaterial({
      color: 0x38d46a, emissive: 0x22b855, emissiveIntensity: 1.2, roughness: 0.25,
    }),
  };
}

// Helper papan grafis tajam berbasis CanvasTexture
export function makeSignDecal(key, w, h, pxW, pxH, draw, name = 'signGraphic') {
  const tex = cachedTex(`pdSign:${key}`, pxW, pxH, draw);
  const m = decal(w, h, tex, { transparent: false });
  m.name = name;
  return m;
}

export function drawBoardHeader(ctx, w, h, bg, headerBg, title, lines, { border = '#1c2026', textColor = '#1c2026', headerText = '#ffffff' } = {}) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = Math.max(6, Math.round(w * 0.02));
  ctx.strokeRect(10, 10, w - 20, h - 20);
  const hh = Math.round(h * 0.28);
  ctx.fillStyle = headerBg;
  ctx.fillRect(16, 16, w - 32, hh);
  ctx.fillStyle = headerText;
  ctx.font = `bold ${Math.round(hh * 0.50)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w / 2, 16 + hh / 2);

  ctx.fillStyle = textColor;
  const bodyTop = 24 + hh;
  const bodyH = h - bodyTop - 22;
  const step = bodyH / Math.max(1, lines.length);
  for (let i = 0; i < lines.length; i++) {
    ctx.font = `bold ${Math.round(Math.min(step * 0.48, w * 0.095))}px Inter, system-ui, sans-serif`;
    ctx.fillText(lines[i], w / 2, bodyTop + step * (i + 0.5));
  }
}

// Pelat dasar baja berbaut 4 angkur + opsional 4 sirip gusset penguat (R-MATE-01 & tectonics)
export function addBoltedBasePlate(parent, x, y, z, w, d, t, baseMat, boltMat, { gussets = false, postR = 0.08, gussetMat = null } = {}) {
  parent.add(nm('basePlate', at(rbox(w, t, d, baseMat, BEVEL_PRESET.steel), x, y + t * 0.5, z)));
  const bx = w * 0.35;
  const bz = d * 0.35;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parent.add(nm('anchorBolt', at(cyl(0.011, 0.011, t + 0.024, boltMat), x + sx * bx, y + (t + 0.024) * 0.5, z + sz * bz)));
      parent.add(nm('anchorNut', at(cyl(0.017, 0.017, 0.014, boltMat, { facets: 6 }), x + sx * bx, y + t + 0.008, z + sz * bz)));
    }
  }
  if (gussets) {
    const gMat = gussetMat || baseMat;
    const gw = Math.max(0.045, w * 0.44 - postR);
    const gh = Math.max(0.09, gw * 1.45);
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2;
      const gp = nm('baseGusset', gussetPlate(gw, gh, 0.014, gMat));
      gp.rotation.y = ang;
      gp.position.set(x + Math.cos(ang) * (postR - 0.006), y + t - 0.002, z - Math.sin(ang) * (postR - 0.006));
      parent.add(gp);
    }
  }
}

// Rel pengikat belakang (Unistrut + klem cincin) agar rambu terpasang nyata pada tiang dari belakang
export function addSignBackClamp(parent, x, y, postR, zPanelBack, width, mats) {
  const railW = Math.max(0.24, width * 0.64);
  const railZ = (zPanelBack + postR * 0.5) * 0.5;
  parent.add(nm('signBackRail', at(rbox(railW, 0.042, 0.028, mats.galv, BEVEL_PRESET.plate), x, y, railZ)));
  parent.add(nm('postClampCollar', at(cyl(postR + 0.010, postR + 0.010, 0.046, mats.darkMetal), x, y, 0)));
  for (const sx of [-1, 1]) {
    const bolt = nm('clampBolt', at(cyl(0.008, 0.008, 0.04, mats.steel), x + sx * (postR + 0.014), y, postR * 0.45));
    bolt.rotation.x = Math.PI * 0.5;
    parent.add(bolt);
  }
}

// Rantai bermata rantai oval selang-seling sepanjang kurva (pengganti selang polos)
export function buildLinkedChain(curve, linkLen, linkRad, matA, matB, name = 'barrierChain') {
  const g = new THREE.Group();
  g.name = name;
  const totalLen = Math.max(0.1, curve.getLength());
  const step = linkLen * 0.72;
  const count = Math.max(4, Math.min(72, Math.round(totalLen / step)));
  const rMajor = linkLen * 0.42;
  const torusGeo = new THREE.TorusGeometry(rMajor, linkRad, arcSeg(linkRad), arcSeg(rMajor));
  torusGeo.scale(1.38, 0.72, 1.0); // bentuk lonjong mata rantai

  const up = new THREE.Vector3(0, 1, 0);
  const pt = new THREE.Vector3();
  const tang = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const xAxis = new THREE.Vector3(1, 0, 0);

  for (let i = 0; i <= count; i++) {
    const u = i / count;
    curve.getPoint(u, pt);
    curve.getTangent(u, tang).normalize();
    const isAlt = Math.floor(i / 3) % 2 === 1;
    const m = new THREE.Mesh(torusGeo, isAlt ? matB : matA);
    m.name = name;
    m.position.copy(pt);
    quat.setFromUnitVectors(xAxis, tang);
    m.quaternion.copy(quat);
    if (i % 2 === 1) m.rotateX(Math.PI * 0.5);
    else if (Math.abs(tang.dot(up)) > 0.98) m.rotateY(0.1);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

// Lengkung pipa baja U-Guard pelindung tabrak truk (dengan pelat baut 4 angkur & sirip gusset)
export function buildUGuard(span = 0.90, height = 0.78, pipeR = 0.042, mat, baseMat, { boltMat = null, stripeM = null } = {}) {
  const g = new THREE.Group();
  g.name = 'crashGuard';
  const half = span * 0.5;
  const arcR = Math.min(0.16, span * 0.24, height * 0.28);
  const straightH = height - arcR;
  const bMat = boltMat || M.steel;

  for (const sx of [-1, 1]) {
    const x = sx * half;
    addBoltedBasePlate(g, x, 0, 0, 0.18, 0.18, 0.020, baseMat, bMat);
    g.add(nm('guardPost', at(cyl(pipeR, pipeR, straightH, mat), x, straightH * 0.5, 0)));
    if (stripeM) {
      g.add(nm('hazardBand', at(cyl(pipeR + 0.002, pipeR + 0.002, 0.16, stripeM), x, straightH * 0.64, 0)));
    }
  }

  const pts = [
    new THREE.Vector3(-half, straightH - 0.02, 0),
    new THREE.Vector3(-half, height - arcR * 0.25, 0),
    new THREE.Vector3(-half + arcR, height, 0),
    new THREE.Vector3(half - arcR, height, 0),
    new THREE.Vector3(half, height - arcR * 0.25, 0),
    new THREE.Vector3(half, straightH - 0.02, 0),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.25);
  const arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, pipeR, arcSeg(pipeR), false), mat);
  arch.name = 'guardRailArch';
  arch.castShadow = true;
  arch.receiveShadow = true;
  g.add(arch);

  g.add(pipeBetween(
    new THREE.Vector3(-half, height * 0.48, 0),
    new THREE.Vector3(half, height * 0.48, 0),
    pipeR * 0.65,
    mat,
    'guardMidBar',
  ));
  return g;
}

// Tambah pelindung tabrak keliling pada tiang/lemari/hidran bila crashGuard = true
export function addPerimeterGuard(parent, halfW, halfD, mats) {
  const g = new THREE.Group();
  g.name = 'crashGuardGroup';
  const padX = Math.max(0.42, halfW + 0.22);
  const padZ = Math.max(0.42, halfD + 0.22);
  for (const sx of [-1, 1]) {
    const u = buildUGuard(Math.max(0.55, padZ * 1.4), 0.76, 0.036, mats.yellow, mats.darkMetal, {
      boltMat: mats.steel,
      stripeM: mats.stripeYB,
    });
    u.rotation.y = Math.PI * 0.5;
    u.position.set(sx * padX, 0, 0);
    g.add(u);
  }
  parent.add(g);
}

// Susun deretan unit sepanjang sumbu X terpusat di x = 0
export function placeRow(parent, count, spacing, buildUnit) {
  const n = Math.max(1, Math.min(6, Math.round(count)));
  const halfSpan = ((n - 1) * spacing) * 0.5;
  const centers = [];
  for (let i = 0; i < n; i++) {
    const x = -halfSpan + i * spacing;
    const u = buildUnit(i, n, x);
    u.position.x += x;
    parent.add(u);
    centers.push(x);
  }
  return centers;
}
