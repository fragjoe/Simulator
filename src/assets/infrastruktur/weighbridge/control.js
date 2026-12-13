// Kelengkapan kendali jembatan timbang: pos operator, layar angka berat, lampu lalu lintas,
// palang pintu, terminal sopir & rambu kapasitas. Semua di sisi +Z (sisi sopir truk setir kanan) [❓].
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, extrude, pipeBetween, at, nm, canvasTexture, BEVEL_PRESET } from '../../../core/helpers.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Layar 7-segmen (digambar ke canvas, tanpa font luar) ----------
const SEG_MAP = {
  0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g',
};
function drawSeg(c, x, y, w, h, on, t) {
  // segmen: a atas, b kanan-atas, c kanan-bawah, d bawah, e kiri-bawah, f kiri-atas, g tengah
  const segs = {
    a: [x + t, y, w - 2 * t, t],
    b: [x + w - t, y + t, t, h / 2 - 1.5 * t],
    c: [x + w - t, y + h / 2 + 0.5 * t, t, h / 2 - 1.5 * t],
    d: [x + t, y + h - t, w - 2 * t, t],
    e: [x, y + h / 2 + 0.5 * t, t, h / 2 - 1.5 * t],
    f: [x, y + t, t, h / 2 - 1.5 * t],
    g: [x + t, y + h / 2 - t / 2, w - 2 * t, t],
  };
  for (const [k, r] of Object.entries(segs)) {
    c.fillStyle = on.includes(k) ? '#ff3b2f' : '#3a1210';
    c.fillRect(r[0] + 2, r[1] + 2, r[2] - 4, r[3] - 4);
  }
}

function createDisplayTexture() {
  if (typeof document === 'undefined') {
    const tex = new THREE.Texture();
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, draw: () => {} };
  }
  const W = 512;
  const H = 160;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  let last = null;
  const draw = (tons) => {
    // 📐 resolusi tampilan 20 kg → 2 desimal ton (dibulatkan ke 0,02 t)
    const v = Math.round(Math.max(0, Math.min(999.98, tons)) * 50) / 50;
    const key = v.toFixed(2);
    if (key === last) return;
    last = key;
    ctx.fillStyle = '#0b0c0e';
    ctx.fillRect(0, 0, W, H);
    const [ip, dp] = key.split('.');
    const digits = ip.padStart(3, ' ') + dp; // 3 digit bulat + 2 desimal
    const dw = 74;
    const dh = 118;
    const gap = 14;
    let x = 22;
    const y = 21;
    for (let i = 0; i < 5; i++) {
      const ch = digits[i];
      drawSeg(ctx, x, y, dw, dh, ch === ' ' ? '' : SEG_MAP[ch], 16);
      x += dw + gap;
      if (i === 2) {
        ctx.fillStyle = '#ff3b2f';
        ctx.fillRect(x - gap + 1, y + dh - 16, 12, 14); // titik desimal
        x += 8;
      }
    }
    // satuan "t"
    ctx.fillStyle = '#ff6b5f';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('t', x + 4, y + dh - 6);
    tex.needsUpdate = true;
  };
  draw(0);
  return { tex, draw };
}

function signTexture(lines, { bg = '#f4f4f0', fg = '#1d1d1f', ring = null, w = 256, h = 256 } = {}) {
  return canvasTexture(w, h, (c, W, H) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    if (ring) {
      c.strokeStyle = ring;
      c.lineWidth = W * 0.07;
      c.beginPath();
      c.arc(W / 2, H / 2, W * 0.4, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((ln, i) => {
      c.font = `bold ${ln.size ?? 48}px sans-serif`;
      c.fillText(ln.text, W / 2, H * ((i + 1) / (n + 1)));
    });
  });
}

function texturedPlane(w, h, tex, { emissive = false } = {}) {
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: emissive ? 0.4 : 0.55,
    ...(emissive ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.1 } : {}),
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

function stripeTexture() {
  const t = canvasTexture(256, 32, (c, w, h) => {
    c.fillStyle = '#f2f2ee';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c8261c';
    for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 32, h);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// ---------- Pos operator ----------
function buildOperatorHouse(spec, mats) {
  const h = new THREE.Group();
  h.name = 'operatorHouse';
  // ❓ asumsi: kabin prefab 3,6 × 2,4 × 2,6 m di atas pelat beton 0,15 m
  const HL = 3.6; // panjang (X)
  const HD = 2.4; // dalam (Z)
  const HH = 2.6; // tinggi dinding
  const t = 0.08; // tebal dinding panel sandwich
  const padH = 0.15;
  h.add(nm('operatorHousePad', at(rbox(HL + 0.8, padH, HD + 0.8, M.concrete, BEVEL_PRESET.concrete), 0, padH / 2, 0)));
  const y0 = padH;
  h.add(nm('operatorHouseFloor', at(rbox(HL, 0.1, HD, mats.houseTrim, BEVEL_PRESET.plate), 0, y0 + 0.05, 0)));
  const fy = y0 + 0.1; // lantai dalam

  // Dinding depan (-Z, menghadap dek) dengan lubang jendela lebar nyata (R-MESH-01)
  const winW = 2.4;
  const winH = 1.1;
  const sill = 0.95;
  const front = new THREE.Shape();
  front.moveTo(-HL / 2, 0);
  front.lineTo(HL / 2, 0);
  front.lineTo(HL / 2, HH);
  front.lineTo(-HL / 2, HH);
  front.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-winW / 2, sill);
  hole.lineTo(-winW / 2, sill + winH);
  hole.lineTo(winW / 2, sill + winH);
  hole.lineTo(winW / 2, sill);
  hole.closePath();
  front.holes.push(hole);
  const fw = extrude(front, t, mats.housePanel, { bevel: 0.006 });
  fw.name = 'operatorHouseFrontWall';
  fw.position.set(0, fy, -HD / 2);
  h.add(fw);
  // Dinding belakang & samping
  h.add(nm('operatorHouseBackWall', at(rbox(HL, HH, t, mats.housePanel, BEVEL_PRESET.plate), 0, fy + HH / 2, HD / 2 - t / 2)));
  h.add(nm('operatorHouseSideWall', at(rbox(t, HH, HD - 2 * t, mats.housePanel, BEVEL_PRESET.plate), -HL / 2 + t / 2, fy + HH / 2, 0)));
  // dinding samping +X dengan pintu (lubang pintu nyata)
  const doorW = 0.9;
  const doorH = 2.05;
  const side = new THREE.Shape();
  side.moveTo(-(HD / 2 - t), 0);
  side.lineTo(HD / 2 - t, 0);
  side.lineTo(HD / 2 - t, HH);
  side.lineTo(-(HD / 2 - t), HH);
  side.closePath();
  const dh = new THREE.Path();
  const dz = 0.25; // pusat pintu bergeser ke belakang
  dh.moveTo(dz - doorW / 2, 0.02);
  dh.lineTo(dz + doorW / 2, 0.02);
  dh.lineTo(dz + doorW / 2, doorH);
  dh.lineTo(dz - doorW / 2, doorH);
  dh.closePath();
  side.holes.push(dh);
  const sw = extrude(side, t, mats.housePanel, { bevel: 0.006 });
  sw.name = 'operatorHouseDoorWall';
  sw.rotation.y = Math.PI / 2; // x lokal → -Z dunia, ekstrusi ke +X (pusat pintu dunia = -dz)
  sw.position.set(HL / 2 - t, fy, 0);
  h.add(sw);
  const doorZ = -dz;
  // daun pintu masuk dari kusen + kusen + pegangan
  h.add(nm('operatorHouseDoor', at(rbox(0.04, doorH - 0.04, doorW - 0.06, mats.houseTrim, BEVEL_PRESET.plate), HL / 2 - t / 2 - 0.01, fy + doorH / 2, doorZ)));
  for (const s of [-1, 1]) {
    h.add(nm('operatorHouseDoorFrame', at(rbox(t + 0.03, doorH, 0.05, mats.houseTrim, BEVEL_PRESET.plate), HL / 2 - t / 2, fy + doorH / 2, doorZ + s * (doorW / 2 + 0.01))));
  }
  h.add(nm('operatorHouseDoorFrame', at(rbox(t + 0.03, 0.05, doorW + 0.07, mats.houseTrim, BEVEL_PRESET.plate), HL / 2 - t / 2, fy + doorH + 0.02, doorZ)));
  const handle = cyl(0.012, 0.012, 0.14, M.steel, 8);
  h.add(nm('operatorHouseDoorHandle', at(handle, HL / 2 + 0.02, fy + 1.0, doorZ - doorW / 2 + 0.12)));
  // anak tangga beton di depan pintu
  h.add(nm('operatorHouseStep', at(rbox(0.5, 0.12, 1.1, M.concrete, BEVEL_PRESET.concrete), HL / 2 + 0.65, 0.06, doorZ)));

  // Kusen jendela depan + kaca masuk + ambang luar + tiang pembagi
  const wz = -HD / 2;
  const fz = wz + 0.02;
  const frameT = 0.06;
  h.add(nm('operatorWindowFrame', at(rbox(winW + 0.1, frameT, t + 0.04, mats.houseTrim, BEVEL_PRESET.plate), 0, fy + sill + winH + frameT / 2 - 0.02, fz + t / 2 - 0.02)));
  h.add(nm('operatorWindowSill', at(rbox(winW + 0.2, 0.04, t + 0.12, mats.houseTrim, BEVEL_PRESET.plate), 0, fy + sill - 0.02, fz + t / 2 - 0.06)));
  for (const s of [-1, 0, 1]) {
    h.add(nm('operatorWindowMullion', at(rbox(s === 0 ? 0.05 : frameT, winH, t + 0.02, mats.houseTrim, BEVEL_PRESET.plate), s * (winW / 2 - (s === 0 ? 0 : frameT / 2)), fy + sill + winH / 2, fz + t / 2 - 0.02)));
  }
  const glass = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.1, winH - 0.04, 0.012), mats.glass);
  h.add(nm('operatorWindowGlass', at(glass, 0, fy + sill + winH / 2, wz + t * 0.6)));
  // lis/talang di atas jendela
  h.add(nm('operatorWindowHood', at(rbox(winW + 0.3, 0.03, 0.22, mats.houseTrim, BEVEL_PRESET.plate), 0, fy + sill + winH + 0.12, wz - 0.1)));

  // Isi ruangan (terlihat dari jendela): meja, monitor, kursi, rak
  h.add(nm('operatorDesk', at(rbox(2.6, 0.05, 0.6, mats.houseTrim, BEVEL_PRESET.plate), 0, fy + 0.76, -HD / 2 + t + 0.32)));
  h.add(nm('operatorDeskBody', at(rbox(2.6, 0.7, 0.04, mats.dark, BEVEL_PRESET.plate), 0, fy + 0.38, -HD / 2 + t + 0.6)));
  for (const mx of [-0.5, 0.35]) {
    h.add(nm('operatorMonitor', at(rbox(0.52, 0.32, 0.03, mats.dark, BEVEL_PRESET.plate), mx, fy + 1.03, -HD / 2 + t + 0.42)));
    h.add(nm('operatorMonitorStand', at(rbox(0.04, 0.12, 0.04, mats.dark, BEVEL_PRESET.plate), mx, fy + 0.84, -HD / 2 + t + 0.44)));
  }
  h.add(nm('operatorChair', at(rbox(0.45, 0.08, 0.45, mats.dark, BEVEL_PRESET.plate), -0.1, fy + 0.48, -HD / 2 + t + 0.95)));
  h.add(nm('operatorChair', at(rbox(0.45, 0.5, 0.06, mats.dark, BEVEL_PRESET.plate), -0.1, fy + 0.78, -HD / 2 + t + 1.17)));
  h.add(nm('operatorChair', at(cyl(0.03, 0.03, 0.42, M.steel, 8), -0.1, fy + 0.22, -HD / 2 + t + 0.95)));
  h.add(nm('operatorShelf', at(rbox(0.8, 1.8, 0.35, mats.houseTrim, BEVEL_PRESET.plate), -HL / 2 + t + 0.45, fy + 0.9, HD / 2 - t - 0.2)));
  h.add(nm('operatorCeiling', at(rbox(HL - 2 * t, 0.03, HD - 2 * t, mats.houseInterior, { bevel: 0 }), 0, fy + HH - 0.05, 0)));

  // Atap datar berkanopi + talang
  h.add(nm('operatorHouseRoof', at(rbox(HL + 0.5, 0.14, HD + 0.7, mats.houseTrim, BEVEL_PRESET.steel), 0, fy + HH + 0.07, -0.1)));
  h.add(nm('operatorHouseGutter', at(rbox(HL + 0.5, 0.08, 0.1, M.darkSteel, BEVEL_PRESET.plate), 0, fy + HH + 0.04, HD / 2 + 0.3)));
  h.add(pipeBetween(V(HL / 2 + 0.15, fy + HH, HD / 2 + 0.3), V(HL / 2 + 0.15, y0 + 0.05, HD / 2 + 0.3), 0.035, M.darkSteel, 'operatorHouseDownpipe'));

  // Unit AC luar di dinding belakang (+Z) + kipas
  const acZ = HD / 2 + 0.2;
  h.add(nm('acOutdoorUnit', at(rbox(0.8, 0.55, 0.3, mats.housePanel, BEVEL_PRESET.steel), -0.9, fy + 0.9, acZ)));
  const fan = cyl(0.19, 0.19, 0.02, mats.dark);
  fan.rotation.x = Math.PI / 2;
  h.add(nm('acFanGrille', at(fan, -1.05, fy + 0.9, acZ + 0.15)));
  for (const s of [-1, 1]) h.add(nm('acBracket', at(rbox(0.04, 0.04, 0.34, M.darkSteel, BEVEL_PRESET.plate), -0.9 + s * 0.3, fy + 0.6, acZ - 0.02)));
  h.add(pipeBetween(V(-0.5, fy + 1.0, acZ - 0.05), V(-0.5, fy + 2.2, HD / 2 + 0.03), 0.02, mats.conduit, 'acRefrigerantPipe'));

  // Papan nama di atas jendela
  const signTex = signTexture([{ text: 'JEMBATAN TIMBANG', size: 30 }], { bg: '#1f4e8c', fg: '#ffffff', w: 512, h: 96 });
  const sign = texturedPlane(2.2, 0.38, signTex);
  sign.rotation.y = Math.PI;
  h.add(nm('operatorHouseNameSign', at(sign, 0, fy + HH - 0.2, -HD / 2 - 0.012)));
  return h;
}

// ---------- Lampu lalu lintas 2 warna ----------
function buildTrafficLight(name, mats) {
  const g = new THREE.Group();
  g.name = name;
  const poleH = 2.7; // ❓ asumsi: lampu setinggi mata sopir truk (±2,5 m)
  g.add(nm('trafficLightBase', at(rbox(0.3, 0.02, 0.3, M.darkSteel, BEVEL_PRESET.plate), 0, 0.01, 0)));
  g.add(nm('trafficLightPole', at(cyl(0.055, 0.055, poleH, mats.pole), 0, poleH / 2, 0)));
  const head = new THREE.Group();
  head.position.set(0, poleH + 0.4, 0);
  g.add(head);
  head.add(nm('trafficLightHousing', rbox(0.24, 0.72, 0.34, mats.dark, BEVEL_PRESET.steel)));
  head.add(nm('trafficLightBackplate', at(rbox(0.02, 0.86, 0.48, mats.dark, BEVEL_PRESET.plate), 0.13, 0, 0)));
  const red = new THREE.MeshStandardMaterial({ color: 0x5a0e0a, emissive: 0xff2a1a, emissiveIntensity: 0, roughness: 0.25 });
  const green = new THREE.MeshStandardMaterial({ color: 0x0b3d1a, emissive: 0x22e060, emissiveIntensity: 0, roughness: 0.25 });
  red.userData.noMerge = true;
  green.userData.noMerge = true;
  [[0.17, red, 'trafficLightRed'], [-0.17, green, 'trafficLightGreen']].forEach(([y, mat, nmn]) => {
    const lens = cyl(0.11, 0.11, 0.02, mat);
    lens.rotation.z = Math.PI / 2;
    head.add(nm(nmn, at(lens, -0.125, y, 0)));
    // tudung pelindung silau: pelat atas + 2 pipi samping
    head.add(nm('trafficLightVisor', at(rbox(0.16, 0.015, 0.25, mats.dark, BEVEL_PRESET.plate), -0.2, y + 0.12, 0)));
    for (const sz of [-1, 1]) head.add(nm('trafficLightVisor', at(rbox(0.16, 0.12, 0.012, mats.dark, BEVEL_PRESET.plate), -0.2, y + 0.06, sz * 0.12)));
  });
  const set = (v) => {
    red.emissiveIntensity = v < 0.5 ? 2.2 : 0;
    green.emissiveIntensity = v >= 0.5 ? 2.2 : 0;
  };
  set(0);
  return { group: g, set };
}

// ---------- Palang pintu ----------
function buildBarrier(name, spec, mats) {
  const g = new THREE.Group();
  g.name = name;
  const armY = spec.barrierArmY; // tinggi poros lengan dari jalan
  const armL = spec.barrierArmLen;
  g.add(nm('barrierPlinth', at(rbox(0.6, 0.12, 0.6, M.concrete, BEVEL_PRESET.concrete), 0, 0.06, 0)));
  g.add(nm('barrierCabinet', at(rbox(0.36, armY - 0.12 - 0.05, 0.36, mats.barrierBody, BEVEL_PRESET.steel), 0, 0.12 + (armY - 0.17) / 2, 0)));
  g.add(nm('barrierCabinetCap', at(rbox(0.42, 0.05, 0.42, mats.barrierBody, BEVEL_PRESET.steel), 0, armY - 0.025 - 0.12, 0)));
  g.add(nm('barrierCabinetDoor', at(rbox(0.012, armY * 0.55, 0.26, mats.barrierBody, BEVEL_PRESET.plate), 0.186, 0.2 + armY * 0.3, 0)));
  // poros & lengan (berputar di sumbu X: 0° mendatar menutup ke -Z, 90° tegak)
  const pivotG = new THREE.Group();
  pivotG.name = `${name}Pivot`;
  pivotG.position.set(0, armY, -0.05);
  g.add(pivotG);
  const hub = cyl(0.07, 0.07, 0.42, M.darkSteel);
  hub.rotation.z = Math.PI / 2;
  pivotG.add(nm('barrierHub', hub));
  hub.material = mats.barrierMoving;
  pivotG.add(nm('barrierCounterweight', at(rbox(0.12, 0.14, 0.36, mats.barrierMoving, BEVEL_PRESET.steel), 0, 0, 0.3)));
  const stripe = stripeTexture();
  stripe.repeat.set(armL / 0.5, 1);
  const armMat = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.45 });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, armL), armMat);
  arm.castShadow = true;
  pivotG.add(nm('barrierArm', at(arm, 0, 0, -armL / 2 - 0.08)));
  // Tiang penyangga ujung lengan (fork rest) di sisi seberang
  const rest = new THREE.Group();
  rest.name = 'barrierRest';
  rest.position.set(0, 0, -spec.barrierRestZ);
  g.add(rest);
  rest.add(nm('barrierRestBase', at(rbox(0.25, 0.02, 0.25, M.darkSteel, BEVEL_PRESET.plate), 0, 0.01, 0)));
  rest.add(nm('barrierRestPost', at(rbox(0.08, armY - 0.08, 0.08, mats.barrierBody, BEVEL_PRESET.steel), 0, (armY - 0.08) / 2, 0)));
  for (const s of [-1, 1]) rest.add(nm('barrierRestFork', at(rbox(0.015, 0.14, 0.06, M.darkSteel, BEVEL_PRESET.plate), s * 0.045, armY - 0.02, 0)));
  return { group: g, pivot: pivotG };
}

// ---------- Terminal sopir ----------
function buildDriverTerminal(name, mats, headY = 2.25) {
  const g = new THREE.Group();
  g.name = name;
  g.add(nm('driverTerminalIsland', at(rbox(0.7, 0.15, 0.7, M.concrete, BEVEL_PRESET.concrete), 0, 0.075, 0)));
  // bollard pelindung kuning di depan pulau
  g.add(nm('driverTerminalBollard', at(cyl(0.08, 0.08, 1.0, mats.rail), 0.45, 0.5, 0)));
  g.add(nm('driverTerminalPost', at(rbox(0.12, headY - 0.15, 0.12, mats.pole, BEVEL_PRESET.steel), 0, 0.15 + (headY - 0.15) / 2, 0.05)));
  g.add(nm('driverTerminalBody', at(rbox(0.36, 0.5, 0.24, mats.terminal, BEVEL_PRESET.steel), 0, headY, -0.05)));
  g.add(nm('driverTerminalHood', at(rbox(0.42, 0.03, 0.34, mats.terminal, BEVEL_PRESET.plate), 0, headY + 0.27, -0.09)));
  g.add(nm('driverTerminalScreen', at(rbox(0.2, 0.14, 0.01, mats.screen, BEVEL_PRESET.plate), 0, headY + 0.1, -0.175)));
  g.add(nm('driverTerminalCardSlot', at(rbox(0.12, 0.02, 0.012, mats.dark, BEVEL_PRESET.plate), 0, headY - 0.06, -0.175)));
  const btn = cyl(0.025, 0.025, 0.015, mats.buttonGreen, 12);
  btn.rotation.x = Math.PI / 2;
  g.add(nm('driverTerminalIntercom', at(btn, 0.09, headY - 0.15, -0.175)));
  return g;
}

export function buildControls(root, spec, mats) {
  const g = new THREE.Group();
  g.name = 'controlSet';
  root.add(g);
  const sideZ = spec.approachWidth / 2;

  // 1. Pos operator (sisi +Z dekat ujung keluar)
  const house = buildOperatorHouse(spec, mats);
  house.position.set(spec.houseX, 0, spec.houseZ);
  g.add(house);

  // 2. Layar angka berat (menghadap -X: terbaca sopir saat truk di atas dek)
  const disp = new THREE.Group();
  disp.name = 'weightDisplay';
  disp.position.set(spec.displayX, 0, spec.displayZ);
  g.add(disp);
  const dispY = 3.1; // ❓ pusat layar di atas atap kabin truk agar tidak tertutup
  disp.add(nm('weightDisplayBase', at(rbox(0.4, 0.02, 0.4, M.darkSteel, BEVEL_PRESET.plate), 0, 0.01, 0)));
  disp.add(nm('weightDisplayPost', at(rbox(0.14, dispY - 0.3, 0.14, mats.pole, BEVEL_PRESET.steel), 0.05, (dispY - 0.3) / 2, 0)));
  disp.add(nm('weightDisplayHousing', at(rbox(0.2, 0.62, 1.8, mats.dark, BEVEL_PRESET.steel), 0, dispY, 0)));
  disp.add(nm('weightDisplayHood', at(rbox(0.36, 0.03, 1.9, mats.dark, BEVEL_PRESET.plate), -0.08, dispY + 0.33, 0)));
  const { tex, draw } = createDisplayTexture();
  const screen = texturedPlane(1.62, 0.5, tex, { emissive: true });
  screen.rotation.y = -Math.PI / 2;
  disp.add(nm('weightDisplayScreen', at(screen, -0.102, dispY, 0)));
  const lblTex = signTexture([{ text: 'BERAT KOTOR', size: 40 }], { bg: '#1d2024', fg: '#e6e6e6', w: 512, h: 64 });
  const lbl = texturedPlane(0.9, 0.11, lblTex);
  lbl.rotation.y = -Math.PI / 2;
  disp.add(nm('weightDisplayLabel', at(lbl, -0.102, dispY - 0.37, 0)));
  disp.add(nm('weightDisplayLabelPlate', at(rbox(0.04, 0.14, 0.96, mats.dark, BEVEL_PRESET.plate), -0.08, dispY - 0.37, 0)));

  // 3. Lampu lalu lintas (masuk & keluar), keduanya menghadap -X (arah truk datang)
  const entryLight = buildTrafficLight('entryTrafficLight', mats);
  entryLight.group.position.set(spec.entryLightX, 0, spec.lightZ);
  g.add(entryLight.group);
  const exitLight = buildTrafficLight('exitTrafficLight', mats);
  exitLight.group.position.set(spec.exitLightX, 0, spec.lightZ);
  g.add(exitLight.group);

  // 4. Palang pintu masuk & keluar
  const entryBarrier = buildBarrier('entryBarrier', spec, mats);
  entryBarrier.group.position.set(spec.entryBarrierX, 0, spec.barrierZ);
  g.add(entryBarrier.group);
  const exitBarrier = buildBarrier('exitBarrier', spec, mats);
  exitBarrier.group.position.set(spec.exitBarrierX, 0, spec.barrierZ);
  g.add(exitBarrier.group);

  // 5. Terminal sopir: di depan palang masuk & di samping kabin truk saat berhenti di tengah dek
  const t1 = buildDriverTerminal('entryDriverTerminal', mats, 2.25 + spec.entryTerminalGround);
  t1.position.set(spec.entryTerminalX, 0, spec.terminalZEntry);
  g.add(t1);
  const t2 = buildDriverTerminal('deckDriverTerminal', mats, 2.25 + spec.deckTop);
  t2.position.set(spec.deckTerminalX, 0, spec.terminalZDeck);
  g.add(t2);

  // 6. Rambu kapasitas & batas kecepatan di kaki ramp masuk
  const sign = new THREE.Group();
  sign.name = 'capacitySign';
  sign.position.set(spec.signX, 0, sideZ + 1.0);
  g.add(sign);
  sign.add(nm('capacitySignPost', at(cyl(0.04, 0.04, 2.6, mats.pole), 0, 1.3, 0)));
  const capTex = signTexture([{ text: 'MAKS', size: 44 }, { text: `${spec.capacityT} t`, size: 66 }], { ring: '#c8261c' });
  const capPlate = texturedPlane(0.6, 0.6, capTex);
  capPlate.rotation.y = -Math.PI / 2;
  sign.add(nm('capacitySignFace', at(capPlate, -0.026, 2.25, 0)));
  sign.add(nm('capacitySignPlate', at(rbox(0.04, 0.62, 0.62, mats.signBack, BEVEL_PRESET.plate), 0, 2.25, 0)));
  const spdTex = signTexture([{ text: '5', size: 110 }, { text: 'km/jam', size: 34 }], { ring: '#c8261c' });
  const spdPlate = texturedPlane(0.5, 0.5, spdTex);
  spdPlate.rotation.y = -Math.PI / 2;
  sign.add(nm('speedSignFace', at(spdPlate, -0.026, 1.6, 0)));
  sign.add(nm('speedSignPlate', at(rbox(0.04, 0.52, 0.52, mats.signBack, BEVEL_PRESET.plate), 0, 1.6, 0)));
  for (const y of [2.25, 1.6]) sign.add(nm('signClamp', at(rbox(0.06, 0.05, 0.1, M.steel, BEVEL_PRESET.plate), 0.04, y, 0)));

  // 7. Kabel conduit dari kotak sambungan ke pos operator (di atas tanah, dengan penutup)
  g.add(pipeBetween(V(spec.junctionX, 0.03, spec.deckWidth / 2 + 0.28), V(spec.junctionX, 0.03, spec.houseZ - 1.6), 0.025, mats.conduit, 'houseCableConduit'));
  g.add(pipeBetween(V(spec.junctionX, 0.03, spec.houseZ - 1.6), V(spec.houseX - 1.4, 0.03, spec.houseZ - 1.6), 0.025, mats.conduit, 'houseCableConduit'));

  return {
    group: g,
    setReading: draw,
    setEntryLight: entryLight.set,
    setExitLight: exitLight.set,
    entryBarrierPivot: entryBarrier.pivot,
    exitBarrierPivot: exitBarrier.pivot,
  };
}

