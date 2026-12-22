// Akses luar Kapal Tunda Pelabuhan ASD (HT):
// - bridgeDeck (pagar): pagar 1,1 m keliling dek anjungan dengan 2 celah masuk di kepala tangga
// - bridgeStair: 2 tangga miring di antara kedua cerobong, pegangan bertiang & tersambung ke pagar
// - deckHouse: pintu kedap & kisi udara yang duduk rata di dinding miring 10°
import * as THREE from 'three';
import { at, cyl, rbox, nm, pipeBetween, tubeAdaptive } from '../../../core/helpers.js';
import { deckYAt } from './deck.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RAIL_H = 1.10; // 📐 spek
const STAIR_Z = 1.55; // ❓ di antara cerobong (|z| > 2,2) dan kait tunda (|z| < 0,93)
const STAIR_W = 0.70; // ❓
const STAIR_DEG = 60; // ❓ tangga kapal curam

// Batang persegi dari a ke b; sisi `d` tegak pada bidang tangga (XY)
function channel(a, b, w, d, mat, name) {
  const m = rbox(a.distanceTo(b), d, w, mat, { bevel: 0.008, seg: 1 });
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  return nm(name, m);
}

export function buildBridgeAccess({ F, mats, railPts, xDeckEdge, yBridge }) {
  const g = new THREE.Group();
  g.name = 'bridgeAccess';
  const yTop = yBridge + 0.14;
  const pipe = (a, b, r, name) => g.add(pipeBetween(a, b, r, mats.houseTrim, name));

  const run = (a, b) => { // satu ruas pagar [x, z] → [x, z], bertiang di kedua ujung
    for (const h of [RAIL_H * 0.52, RAIL_H]) pipe(V(a[0], yTop + h, a[1]), V(b[0], yTop + h, b[1]), 0.024, 'bridgeDeck');
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.35));
    for (let k = 0; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n;
      const z = a[1] + ((b[1] - a[1]) * k) / n;
      pipe(V(x, yTop - 0.02, z), V(x, yTop + RAIL_H, z), 0.022, 'bridgeDeck');
    }
  };
  const halfGap = STAIR_W / 2;
  const xRail = Math.min(...railPts.map(([x]) => x));
  railPts.forEach((a, i) => {
    const b = railPts[(i + 1) % railPts.length];
    const isAft = Math.abs(a[0] - xRail) < 1e-6 && Math.abs(b[0] - xRail) < 1e-6;
    if (!isAft) return run(a, b);
    const z1 = Math.max(a[1], b[1]);
    run([xRail, z1], [xRail, STAIR_Z + halfGap]);
    run([xRail, STAIR_Z - halfGap], [xRail, -STAIR_Z + halfGap]);
    run([xRail, -STAIR_Z - halfGap], [xRail, -z1]);
  });

  const rise0 = yTop - deckYAt(F, xDeckEdge);
  const xFoot = xDeckEdge - rise0 / Math.tan((STAIR_DEG * Math.PI) / 180);
  const yFoot = deckYAt(F, xFoot) - 0.02;
  const steps = Math.round((yTop - yFoot) / 0.25);
  for (const side of [-1, 1]) {
    const z0 = side * STAIR_Z;
    for (const s of [-1, 1]) {
      const z = z0 + s * halfGap;
      const foot = V(xFoot, yFoot + 0.02, z);
      const head = V(xDeckEdge, yTop - 0.06, z);
      g.add(channel(foot, head, 0.056, 0.18, mats.darkSteel, 'bridgeStair'));
      // Pegangan: rel atas & tengah berakhir tepat di tiang celah pagar
      for (const [h, r] of [[RAIL_H, 0.024], [RAIL_H * 0.52, 0.020]]) {
        const a = V(xFoot, yFoot + h, z);
        const m = V(xDeckEdge, yTop + h, z);
        pipe(a, m, r, 'bridgeStair');
        pipe(m, V(xRail, yTop + h, z), r, 'bridgeStair');
      }
      for (const f of [0, 0.5]) {
        const p = foot.clone().lerp(V(xDeckEdge, yTop, z), f);
        pipe(p, p.clone().setY(p.y + RAIL_H - 0.02), 0.022, 'bridgeStair');
      }
      const shoe = rbox(0.30, 0.03, 0.14, mats.darkSteel, { bevel: 0.006, seg: 1 });
      shoe.position.set(xFoot + 0.02, yFoot + 0.02, z);
      g.add(nm('bridgeStair', shoe));
    }
    for (let k = 1; k < steps; k++) {
      const tread = rbox(0.24, 0.035, STAIR_W - 0.04, mats.grating, { bevel: 0.006, seg: 1 });
      tread.position.set(xFoot + ((xDeckEdge - xFoot) * k) / steps, yFoot + ((yTop - yFoot) * k) / steps, z0);
      g.add(nm('bridgeStair', tread));
    }
  }
  return g;
}

// Grup yang duduk rata di dinding miring: lokal +Z = keluar, titik nol di permukaan dinding
function onWall(x, yLocal, side, { hw0, yBase, tilt }) {
  const mount = new THREE.Group();
  mount.position.set(x, yBase + yLocal, side * (hw0 - yLocal * Math.tan(tilt)));
  mount.rotation.set(-side * tilt, side < 0 ? Math.PI : 0, 0);
  return mount;
}

export function buildWallFittings(side, { xDoor, xVent, wall, mats }) {
  const g = new THREE.Group();
  const add = (parent, mesh, x, y, z) => {
    mesh.position.set(x, y, z);
    parent.add(nm('deckHouse', mesh));
    return mesh;
  };

  // Pintu kedap cuaca: kusen, daun, jendela bulat, engsel, tuas, ambang
  const door = onWall(xDoor, 1.18, side, wall);
  for (const s of [-1, 1]) add(door, rbox(0.09, 2.00, 0.12, mats.houseTrim, { bevel: 0.012, seg: 1 }), s * 0.425, 0, 0.02);
  for (const s of [-1, 1]) add(door, rbox(0.94, 0.09, 0.12, mats.houseTrim, { bevel: 0.012, seg: 1 }), 0, s * 0.955, 0.02);
  add(door, rbox(0.75, 1.80, 0.06, mats.house, { bevel: 0.012, seg: 1 }), 0, 0, 0.025);
  const rim = add(door, cyl(0.17, 0.17, 0.05, mats.darkSteel), 0, 0.46, 0.05);
  const glass = add(door, cyl(0.125, 0.125, 0.06, mats.glassOpaque), 0, 0.46, 0.055);
  rim.rotation.x = glass.rotation.x = Math.PI / 2;
  for (const y of [-0.65, 0, 0.65]) add(door, cyl(0.028, 0.028, 0.18, mats.darkSteel), -0.385, y, 0.085);
  for (const y of [-0.55, 0.12, 0.72]) add(door, rbox(0.17, 0.035, 0.035, mats.darkSteel, { bevel: 0.006, seg: 1 }), 0.325, y, 0.085).rotation.z = 0.45;
  add(door, rbox(0.94, 0.04, 0.22, mats.darkSteel, { bevel: 0.008, seg: 1 }), 0, -1.02, 0.09);
  g.add(door);

  // Kisi udara ruang mesin: bingkai + sirip miring di depan rongga gelap
  const vent = onWall(xVent, 1.68, side, wall);
  add(vent, rbox(0.80, 0.68, 0.04, mats.black, { bevel: 0.006, seg: 1 }), 0, 0, 0.005);
  for (const s of [-1, 1]) add(vent, rbox(0.06, 0.78, 0.12, mats.houseTrim, { bevel: 0.010, seg: 1 }), s * 0.41, 0, 0.03);
  for (const s of [-1, 1]) add(vent, rbox(0.88, 0.06, 0.12, mats.houseTrim, { bevel: 0.010, seg: 1 }), 0, s * 0.36, 0.03);
  for (let k = 0; k < 7; k++) add(vent, rbox(0.78, 0.014, 0.085, mats.houseTrim, { bevel: 0.004, seg: 1 }), 0, -0.27 + k * 0.09, 0.05).rotation.x = 0.7;
  g.add(vent);
  return g;
}

// Pintu belakang anjungan: rumah pintu tegak yang menembus kaca miring, dari lantai dek sampai bawah atap ❓
export function buildWheelhouseDoor({ mats, xAft, xHead, yFloor, yHead }) {
  const g = new THREE.Group();
  const name = 'wheelhouse360';
  const [W, D, H] = [1.0, xAft - xHead + 0.30, yHead - yFloor + 0.02];
  const xBack = xHead - 0.06;
  const add = (m, x, y, z) => g.add(at(nm(name, m), x, y, z));
  add(rbox(D, H, W, mats.house, { bevel: 0.02, seg: 1 }), xBack + D / 2, yFloor + H / 2, 0);
  const yD = yFloor + 0.18; // ambang kedap
  const h = Math.min(1.95, H - 0.32);
  for (const s of [-1, 1]) add(rbox(0.07, h + 0.12, 0.07, mats.houseTrim, { bevel: 0.01, seg: 1 }), xBack - 0.02, yD + h / 2, s * 0.40);
  for (const y of [yD - 0.03, yD + h + 0.03]) add(rbox(0.07, 0.07, 0.87, mats.houseTrim, { bevel: 0.01, seg: 1 }), xBack - 0.02, y, 0);
  add(rbox(0.05, h, 0.73, mats.house, { bevel: 0.01, seg: 1 }), xBack - 0.01, yD + h / 2, 0);
  add(rbox(0.03, 0.62, 0.46, mats.glassOpaque, { bevel: 0.008, seg: 1 }), xBack - 0.03, yD + h - 0.50, 0);
  for (const y of [0.3, h - 0.3]) add(cyl(0.028, 0.028, 0.18, mats.darkSteel), xBack - 0.06, yD + y, 0.37);
  add(rbox(0.05, 0.035, 0.18, mats.darkSteel, { bevel: 0.008, seg: 1 }), xBack - 0.06, yD + 0.95, -0.24);
  return g;
}

// Rakit penyelamat di rak berkaki, duduk di dek anjungan
export function buildLiferaft(x, y, z, mats) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const add = (m, px, py, pz) => g.add(at(nm('liferaft', m), px, py, pz));
  for (const dx of [-0.36, 0.36]) {
    add(rbox(0.06, 0.26, 0.50, mats.darkSteel, { bevel: 0.01, seg: 1 }), dx, 0.12, 0);
    const strap = cyl(0.286, 0.286, 0.04, mats.darkSteel);
    strap.rotation.z = Math.PI / 2;
    add(strap, dx, 0.50, 0);
  }
  add(rbox(0.96, 0.05, 0.50, mats.darkSteel, { bevel: 0.01, seg: 1 }), 0, 0.24, 0);
  const can = cyl(0.28, 0.28, 1.10, mats.liferaft);
  can.rotation.z = Math.PI / 2;
  add(can, 0, 0.50, 0);
  return g;
}

// Tangga tegak dari dek anjungan ke atap: berdiri di luar bibir atap, ibu tangga melengkung menjadi pegangan
// yang mendarat di atap, sehingga orang bisa melangkah masuk di antara keduanya
export function buildRoofLadder({ mats, z, xWall, xEdge, yDeck, yRoof }) {
  const g = new THREE.Group();
  const V3 = (x, y, dz) => new THREE.Vector3(x, y, z + dz);
  const x = xEdge - 0.16;
  const add = (m) => g.add(nm('roofLadder', m));
  for (const s of [-0.25, 0.25]) {
    const top = yRoof + 0.92;
    const path = new THREE.CurvePath();
    const r = 0.22;
    const xIn = xEdge + 0.42;
    path.add(new THREE.LineCurve3(V3(x, yDeck - 0.02, s), V3(x, top - r, s)));
    path.add(new THREE.QuadraticBezierCurve3(V3(x, top - r, s), V3(x, top, s), V3(x + r, top, s)));
    path.add(new THREE.LineCurve3(V3(x + r, top, s), V3(xIn - r, top, s)));
    path.add(new THREE.QuadraticBezierCurve3(V3(xIn - r, top, s), V3(xIn, top, s), V3(xIn, top - r, s)));
    path.add(new THREE.LineCurve3(V3(xIn, top - r, s), V3(xIn, yRoof - 0.02, s)));
    add(tubeAdaptive(path, 0.024, mats.houseTrim, { maxDeg: 15 }));
    for (const [px, py] of [[x, yDeck], [xIn, yRoof]]) {
      const pad = rbox(0.13, 0.02, 0.11, mats.darkSteel, { bevel: 0.004, seg: 1 });
      pad.position.copy(V3(px, py + 0.008, s));
      add(pad);
    }
    add(pipeBetween(V3(x, yRoof - 0.16, s), V3(xEdge + 0.05, yRoof - 0.16, s), 0.018, mats.houseTrim)); // ke bibir atap
    add(pipeBetween(V3(x, yDeck + 0.72, s), V3(xWall + 0.03, yDeck + 0.72, s), 0.018, mats.houseTrim)); // ke dinding bawah jendela
  }
  const n = Math.round((yRoof - yDeck) / 0.29);
  for (let k = 1; k <= n; k++) {
    const y = yDeck + ((yRoof - yDeck) * k) / n;
    add(pipeBetween(V3(x, y, -0.25), V3(x, y, 0.25), 0.014, mats.houseTrim));
  }
  return g;
}
