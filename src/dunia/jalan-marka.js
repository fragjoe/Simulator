// Modul Marka Jalan, Zebra Cross, Panah Arah Realistis, Simbol Aspal, & Petak Parkir/Atret.
// Semua geometri datar diletakkan di Y_MARK (+5 mm di atas aspal + polygonOffset anti z-fighting R-SURF-02)
// dengan normal +Y (counter-clockwise dilihat dari +Y, R-MESH-02).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ATLAS_CELLS = {
  straight:      [0, 0],
  turnRight:     [1, 0],
  turnLeft:      [2, 0],
  straightRight: [3, 0],
  straightLeft:  [0, 1],
  stopText:      [1, 1],
  max20:         [2, 1],
  atretText:     [3, 1],
};

// Bangun atlas tekstur marka jalan 1024×1024 (4×2 sel @ 256×512) secara prosedural via Canvas2D.
function createMarkAtlasTexture() {
  if (typeof document === 'undefined') return null;
  const W = 1024;
  const H = 1024;
  const cw = W / 4; // 256
  const ch = H / 2; // 512
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const drawCell = (col, row, fn) => {
    ctx.save();
    ctx.translate(col * cw, row * ch);
    ctx.fillStyle = '#f2f5f8';
    ctx.strokeStyle = '#f2f5f8';
    fn(ctx, cw, ch);
    ctx.restore();
  };

  // Helper gambar kepala panah realistis memanjang (standar marka jalan raya, 📐 Permenhub PM 34/2014)
  const drawStraightHead = (c, cx, tipY, w, h) => {
    c.beginPath();
    c.moveTo(cx, tipY);
    c.lineTo(cx + w * 0.5, tipY + h);
    c.lineTo(cx + w * 0.22, tipY + h * 0.86);
    c.lineTo(cx - w * 0.22, tipY + h * 0.86);
    c.lineTo(cx - w * 0.5, tipY + h);
    c.closePath();
    c.fill();
  };

  // (0,0) Panah Lurus (↑) — di atas kanvas menunjuk ke atas (-Y canvas = +V = arah maju jalan)
  drawCell(0, 0, (c, w, h) => {
    const cx = w * 0.5;
    drawStraightHead(c, cx, h * 0.06, w * 0.56, h * 0.27);
    c.fillRect(cx - w * 0.085, h * 0.28, w * 0.17, h * 0.65);
  });

  // Helper panah belok kanan/kiri (dir = +1 kanan, -1 kiri)
  const drawTurnArrow = (c, w, h, dir, withStraight) => {
    c.save();
    if (dir < 0) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    const baseX = withStraight ? w * 0.36 : w * 0.30;
    const stemW = w * (withStraight ? 0.14 : 0.16);

    if (withStraight) {
      drawStraightHead(c, baseX, h * 0.06, w * 0.44, h * 0.22);
      c.fillRect(baseX - stemW * 0.5, h * 0.24, stemW, h * 0.69);
    } else {
      // Batang bawah melengkung halus ke kanan
      c.fillRect(baseX - stemW * 0.5, h * 0.56, stemW, h * 0.37);
    }

    // Lengan belok ke kanan (+X)
    c.beginPath();
    if (withStraight) {
      c.moveTo(baseX, h * 0.64);
      c.quadraticCurveTo(baseX + w * 0.04, h * 0.42, w * 0.72, h * 0.40);
    } else {
      c.moveTo(baseX, h * 0.58);
      c.quadraticCurveTo(baseX, h * 0.30, w * 0.72, h * 0.28);
    }
    c.lineWidth = stemW * 0.96;
    c.lineCap = 'butt';
    c.stroke();

    // Kepala panah menghadap kanan (+X)
    const hy = withStraight ? h * 0.40 : h * 0.28;
    const tipX = w * 0.92;
    const hw = w * 0.24;
    const hh = h * 0.18;
    c.beginPath();
    c.moveTo(tipX, hy);
    c.lineTo(tipX - hw, hy - hh * 0.62);
    c.lineTo(tipX - hw * 0.76, hy - hh * 0.22);
    c.lineTo(tipX - hw * 0.76, hy + hh * 0.22);
    c.lineTo(tipX - hw, hy + hh * 0.62);
    c.closePath();
    c.fill();
    c.restore();
  };

  // (1,0) Belok Kanan (↱)
  drawCell(1, 0, (c, w, h) => drawTurnArrow(c, w, h, 1, false));
  // (2,0) Belok Kiri (↰)
  drawCell(2, 0, (c, w, h) => drawTurnArrow(c, w, h, -1, false));
  // (3,0) Lurus + Belok Kanan (↑↱)
  drawCell(3, 0, (c, w, h) => drawTurnArrow(c, w, h, 1, true));
  // (0,1) Lurus + Belok Kiri (↑↰)
  drawCell(0, 1, (c, w, h) => drawTurnArrow(c, w, h, -1, true));

  // (1,1) Stensil teks STOP memanjang di aspal
  drawCell(1, 1, (c, w, h) => {
    c.save();
    c.translate(w * 0.5, h * 0.5);
    c.scale(0.86, 2.15);
    c.font = '900 84px system-ui, -apple-system, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('STOP', 0, 0);
    c.restore();
  });

  // (2,1) Stensil batas kecepatan MAX 20 di aspal
  drawCell(2, 1, (c, w, h) => {
    c.save();
    c.translate(w * 0.5, h * 0.5);
    c.scale(1.0, 1.55);
    c.lineWidth = 14;
    c.beginPath();
    c.arc(0, 0, w * 0.39, 0, Math.PI * 2);
    c.stroke();
    c.font = '900 92px system-ui, -apple-system, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('20', 0, 4);
    c.restore();
  });

  // (3,1) Stensil ATRET untuk petak mundur SH1..SH4
  drawCell(3, 1, (c, w, h) => {
    c.save();
    c.translate(w * 0.5, h * 0.5);
    c.scale(0.76, 2.0);
    c.font = '900 72px system-ui, -apple-system, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ATRET', 0, 0);
    c.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = true;
  return tex;
}

// Buat geometri pita datar untuk garis tepi / tengah / stop line (CCW dilihat dari +Y).
export function buildLineRibbonGeo(pts, width, y, { uScale = 4 } = {}) {
  if (!pts || pts.length < 2) return null;
  const half = width / 2;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let accLen = 0;

  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (i > 0) accLen += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;

    positions.push(x + nx * half, y, z + nz * half);
    positions.push(x - nx * half, y, z - nz * half);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, accLen / uScale, 1, accLen / uScale);

    if (i < pts.length - 1) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1);
      indices.push(b + 1, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo.toNonIndexed();
}

// Bangun garis putus-putus sepanjang segmen lurus atau poliline.
export function buildDashedLineGeos(pts, width, y, dashLen = 1.2, gapLen = 1.2) {
  const geos = [];
  const cycle = dashLen + gapLen;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    if (segLen < 0.1) continue;
    const ux = (x1 - x0) / segLen;
    const uz = (z1 - z0) / segLen;
    for (let d = 0; d < segLen; d += cycle) {
      const dEnd = Math.min(segLen, d + dashLen);
      if (dEnd - d < 0.08) continue;
      const g = buildLineRibbonGeo(
        [[x0 + ux * d, z0 + uz * d], [x0 + ux * dEnd, z0 + uz * dEnd]],
        width,
        y,
      );
      if (g) geos.push(g);
    }
  }
  return geos;
}

// Bangun satu persegi datar berorientasi arah maju (fx, fz) + lebar W + panjang L + sel UV atlas opsional.
// Sistem tangan kanan: forward = (fx, 0, fz), right = forward × +Y = (-fz, 0, fx).
function buildOrientedQuadGeo(cx, cz, fx, fz, widthW, lengthL, y, uvRect = [0, 0, 1, 1]) {
  const fl = Math.hypot(fx, fz) || 1;
  const dfx = fx / fl;
  const dfz = fz / fl;
  // right = forward × (0,1,0) = (-dfz, 0, dfx)
  const rx = -dfz;
  const rz = dfx;
  const hw = widthW / 2;
  const hl = lengthL / 2;

  // Sudut quad: BL (back-left), BR (back-right), FR (front-right), FL (front-left)
  const bl = [cx - rx * hw - dfx * hl, y, cz - rz * hw - dfz * hl];
  const br = [cx + rx * hw - dfx * hl, y, cz + rz * hw - dfz * hl];
  const fr = [cx + rx * hw + dfx * hl, y, cz + rz * hw + dfz * hl];
  const flp = [cx - rx * hw + dfx * hl, y, cz - rz * hw + dfz * hl];

  const [u0, v0, u1, v1] = uvRect;
  // Pastikan CCW dilihat dari +Y: (BL -> FL -> BR) & (BR -> FL -> FR)
  // Cek cross((FL - BL) × (BR - BL)): df × r = forward × right = -Y! Jadi balik urutan: (BL -> BR -> FL) & (BR -> FR -> FL)!
  // Mari cek: (BR - BL) × (FL - BL) = (+rx) × (+df) = right × forward = +Y!
  const positions = [
    ...bl, ...br, ...flp,
    ...br, ...fr, ...flp,
  ];
  const normals = [
    0, 1, 0, 0, 1, 0, 0, 1, 0,
    0, 1, 0, 0, 1, 0, 0, 1, 0,
  ];
  const uvs = [
    u0, v0, u1, v0, u0, v1,
    u1, v0, u1, v1, u0, v1,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function getAtlasRect(key) {
  const [col, row] = ATLAS_CELLS[key] || [0, 0];
  const u0 = col / 4;
  const u1 = (col + 1) / 4;
  // Di CanvasTexture dengan flipY=true, row=0 (atas kanvas) berada di v = [0.5, 1.0], row=1 di v = [0.0, 0.5]
  const v1 = 1 - row / 2;
  const v0 = 1 - (row + 1) / 2;
  return [u0 + 0.004, v0 + 0.004, u1 - 0.004, v1 - 0.004];
}

// Bangun seluruh marka jalan, zebra cross, stop line, arsir kuning, panah arah, & simbol teks.
export function buildMarkingsGroup({
  yMark,
  whiteLines,
  yellowLines,
  dashedWhiteLines,
  dashedYellowLines,
  zebraCrossings,
  stopLines,
  arrowsAndSymbols,
  atretBays,
  stagingSlots,
  hatchedZones,
}) {
  const group = new THREE.Group();
  group.name = 'roadMarkings';

  // Cat marka termoplastik lembut menyatu dengan tekstur aspal (tidak menyilaukan / terlalu kontras)
  const whiteMarkMat = new THREE.MeshStandardMaterial({
    color: 0xc5c9cd,
    roughness: 0.90,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const yellowMarkMat = new THREE.MeshStandardMaterial({
    color: 0xc8a957,
    roughness: 0.90,
    metalness: 0.0,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const atlasTex = createMarkAtlasTexture();
  const symWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xc5c9cd,
    map: atlasTex,
    transparent: true,
    opacity: 0.72,
    alphaTest: 0.04,
    depthWrite: false,
    roughness: 0.90,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  const symYellowMat = new THREE.MeshStandardMaterial({
    color: 0xc8a957,
    map: atlasTex,
    transparent: true,
    opacity: 0.76,
    alphaTest: 0.04,
    depthWrite: false,
    roughness: 0.90,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  // Kuning keselamatan tegas khusus di atas permukaan beton dermaga terang (agar tidak pucat di beton abu-abu)
  const apronYellowMat = new THREE.MeshStandardMaterial({
    color: 0xd8a31e,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    roughness: 0.86,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const symApronYellowMat = new THREE.MeshStandardMaterial({
    color: 0xd8a31e,
    map: atlasTex,
    transparent: true,
    opacity: 0.90,
    alphaTest: 0.04,
    depthWrite: false,
    roughness: 0.86,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });

  const disposables = [whiteMarkMat, yellowMarkMat, symWhiteMat, symYellowMat, apronYellowMat, symApronYellowMat];
  if (atlasTex) disposables.push(atlasTex);

  const mergeAndAdd = (geos, mat, name) => {
    if (!geos.length) return;
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (geos.length > 1) for (const g of geos) g.dispose();
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    disposables.push(merged);
    group.add(mesh);
  };

  // 1. Garis tepi, garis tengah 2 arah, garis putus-putus simpang, & garis berhenti (STOP line)
  const whiteLineGeos = [];
  for (const line of whiteLines) {
    const g = buildLineRibbonGeo(line.pts, line.w ?? 0.16, yMark);
    if (g) whiteLineGeos.push(g);
  }
  for (const dl of dashedWhiteLines) {
    whiteLineGeos.push(...buildDashedLineGeos(dl.pts, dl.w ?? 0.16, yMark, dl.dash ?? 1.0, dl.gap ?? 0.9));
  }
  for (const sl of stopLines) {
    if (sl.color === 'yellow') continue;
    const g = buildOrientedQuadGeo(sl.x, sl.z, sl.fx, sl.fz, sl.w, sl.thickness ?? 0.36, yMark);
    whiteLineGeos.push(g);
  }
  mergeAndAdd(whiteLineGeos, whiteMarkMat, 'roadMark_linesWhite');

  const yellowLineGeos = [];
  const apronYellowLineGeos = [];
  for (const line of yellowLines) {
    const g = buildLineRibbonGeo(line.pts, line.w ?? 0.16, line.y ?? yMark);
    if (g) (line.onConcrete ? apronYellowLineGeos : yellowLineGeos).push(g);
  }
  for (const dl of dashedYellowLines) {
    const arr = buildDashedLineGeos(dl.pts, dl.w ?? 0.16, dl.y ?? yMark, dl.dash ?? 1.0, dl.gap ?? 0.9);
    (dl.onConcrete ? apronYellowLineGeos : yellowLineGeos).push(...arr);
  }
  for (const sl of stopLines) {
    if (sl.color !== 'yellow') continue;
    const g = buildOrientedQuadGeo(sl.x, sl.z, sl.fx, sl.fz, sl.w, sl.thickness ?? 0.36, sl.y ?? yMark);
    (sl.onConcrete ? apronYellowLineGeos : yellowLineGeos).push(g);
  }
  mergeAndAdd(yellowLineGeos, yellowMarkMat, 'roadMark_linesYellow');
  mergeAndAdd(apronYellowLineGeos, apronYellowMat, 'roadMark_apronLinesYellow');

  // 2. Zebra Cross (bilah putih tebal 0,40 m, celah 0,40 m, panjang 3,0 m) + garis batas
  const zebraGeos = [];
  const zebraYellowGeos = [];
  for (const zc of zebraCrossings) {
    const fl = Math.hypot(zc.fx, zc.fz) || 1;
    const dfx = zc.fx / fl;
    const dfz = zc.fz / fl;
    const rx = -dfz;
    const rz = dfx;
    const barW = zc.barWidth ?? 0.42;
    const pitch = zc.pitch ?? 0.84;
    const barLen = zc.length ?? 3.0;
    const spanW = zc.spanWidth;
    const count = Math.max(3, Math.floor(spanW / pitch));
    const totalSpan = (count - 1) * pitch;
    const zY = zc.y ?? yMark;
    for (let i = 0; i < count; i++) {
      const off = -totalSpan / 2 + i * pitch;
      const q = buildOrientedQuadGeo(
        zc.x + rx * off,
        zc.z + rz * off,
        dfx,
        dfz,
        barW,
        barLen,
        zY,
      );
      (zc.color === 'apronYellow' ? zebraYellowGeos : zebraGeos).push(q);
    }
  }
  mergeAndAdd(zebraGeos, whiteMarkMat, 'roadMark_zebra');
  mergeAndAdd(zebraYellowGeos, apronYellowMat, 'roadMark_zebraYellow');

  // 3. Zona Arsir Kuning (hatched chevron/gore)
  const hatchGeos = [];
  for (const hz of hatchedZones || []) {
    const fl = Math.hypot(hz.fx, hz.fz) || 1;
    const dfx = hz.fx / fl;
    const dfz = hz.fz / fl;
    const rx = -dfz;
    const rz = dfx;
    const stripePitch = hz.pitch ?? 0.9;
    const count = Math.max(2, Math.floor(hz.length / stripePitch));
    // Garis diagonal 45° sepanjang zona arsir
    const diagFx = dfx * 0.7071 + rx * 0.7071;
    const diagFz = dfz * 0.7071 + rz * 0.7071;
    const barLen = hz.width * 1.15;
    for (let i = 0; i < count; i++) {
      const s = -hz.length / 2 + (i + 0.5) * (hz.length / count);
      hatchGeos.push(buildOrientedQuadGeo(
        hz.x + dfx * s,
        hz.z + dfz * s,
        diagFx,
        diagFz,
        0.24,
        barLen,
        yMark,
      ));
    }
  }
  mergeAndAdd(hatchGeos, yellowMarkMat, 'roadMark_hatch');

  // 4. Panah Arah Jalan & Simbol Teks (STOP / MAX 20 / ATRET)
  const symWhiteGeos = [];
  const symYellowGeos = [];
  const symApronYellowGeos = [];
  for (const s of arrowsAndSymbols) {
    const rect = getAtlasRect(s.type);
    const q = buildOrientedQuadGeo(
      s.x,
      s.z,
      s.fx,
      s.fz,
      s.w ?? 2.2,
      s.l ?? 4.8,
      (s.y ?? yMark) + 0.001,
      rect,
    );
    if (s.onConcrete) symApronYellowGeos.push(q);
    else if (s.color === 'yellow') symYellowGeos.push(q);
    else symWhiteGeos.push(q);
  }
  mergeAndAdd(symWhiteGeos, symWhiteMat, 'roadMark_symbolsWhite');
  mergeAndAdd(symYellowGeos, symYellowMat, 'roadMark_symbolsYellow');
  mergeAndAdd(symApronYellowGeos, symApronYellowMat, 'roadMark_symbolsApronYellow');

  // 5. Marka Petak Manuver ATRET SH1..SH4 & 6 Slot Antrian (Staging Yard)
  const bayYellowGeos = [];
  const bayWhiteGeos = [];
  for (const bay of atretBays || []) {
    const x0 = bay.sideRoadX + 4.4;
    const x1 = bay.bayX + 3.6;
    const len = x1 - x0;
    const cx = (x0 + x1) / 2;
    const hw = bay.bayWidth / 2;
    bayYellowGeos.push(
      buildOrientedQuadGeo(cx, bay.z + hw, 1, 0, 0.18, len, yMark),
      buildOrientedQuadGeo(cx, bay.z - hw, 1, 0, 0.18, len, yMark),
      buildOrientedQuadGeo(x1, bay.z, 1, 0, bay.bayWidth, 0.22, yMark),
    );
    // Garis panduan tengah putih putus-putus untuk posisi roda atret
    bayWhiteGeos.push(...buildDashedLineGeos([[x0 + 0.4, bay.z], [x1 - 0.5, bay.z]], 0.14, yMark, 0.9, 0.7));
  }

  for (const sl of stagingSlots || []) {
    const w = 8.6;
    const d = 3.8;
    const t = 0.16;
    bayYellowGeos.push(
      buildOrientedQuadGeo(sl.x, sl.z + d / 2, 1, 0, t, w, yMark),
      buildOrientedQuadGeo(sl.x, sl.z - d / 2, 1, 0, t, w, yMark),
      buildOrientedQuadGeo(sl.x - w / 2, sl.z, 1, 0, d, t, yMark),
      buildOrientedQuadGeo(sl.x + w / 2, sl.z, 1, 0, d, t, yMark),
    );
  }
  mergeAndAdd(bayYellowGeos, yellowMarkMat, 'roadMark_baysYellow');
  mergeAndAdd(bayWhiteGeos, whiteMarkMat, 'roadMark_baysWhite');

  return {
    group,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
