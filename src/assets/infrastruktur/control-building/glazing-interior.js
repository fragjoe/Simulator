// Kaca panoramik Lt.2 miring keluar 8° (sisi +Z dermaga & -Z silo),
// tirai anti-silau (joint windowBlinds), meja konsol SCADA interior + monitor + kursi,
// serta lampu plafon ruang kontrol (joint interiorLight).
import * as THREE from 'three';
import {
  rbox, cyl, at, nm, BEVEL_PRESET, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';

const B_PLATE = BEVEL_PRESET.plate;
const TILT_RAD = (8 * Math.PI) / 180; // 📐 spek §3: kaca miring keluar 8° reduksi silau

// Buat pelat kaca miring dengan rotasi sudah di-bake ke geometri agar AABB lokal presisi.
function tiltedGlassMesh(w, len, thick, tiltX, mat) {
  const g = new THREE.BoxGeometry(w, len, thick);
  g.rotateX(tiltX);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

export function buildPanoramicGlazing(cfg, mats) {
  const { depth, floor2Y, sillH, winW, winH } = cfg;
  const halfD = depth / 2;
  const yBot = floor2Y + sillH;
  const yMid = yBot + winH / 2;
  const lean = winH * Math.tan(TILT_RAD);
  const winLen = winH / Math.cos(TILT_RAD);

  const glazingGrp = new THREE.Group();
  glazingGrp.name = 'panoramicGlazing';

  // Jumlah panel mullion diturunkan dari lebar kaca (~1,5–1,8 m per segmen)
  const bayCount = Math.max(4, Math.round(winW / 1.65));
  const bayW = winW / bayCount;

  // Tirai anti-silau (joint windowBlinds: 0 = tergulung, 1 = turun 65%)
  const blindsGrp = new THREE.Group();
  blindsGrp.name = 'windowBlinds';
  const blindStrips = [];

  for (const sz of [1, -1]) {
    const tag = sz > 0 ? 'Front' : 'Back';
    const zBot = sz * (halfD - 0.04);
    const zTop = sz * (halfD - 0.04 + lean);
    const zMid = (zBot + zTop) * 0.5;
    // sz = +1 (+Z): bagian atas maju ke +Z → rotasi X positif (+TILT_RAD)
    // sz = -1 (-Z): bagian atas maju ke -Z → rotasi X negatif (-TILT_RAD)
    const tiltX = sz * TILT_RAD;

    const frameSub = new THREE.Group();
    frameSub.name = `glazingFrame${tag}`;

    // Kusen bawah & atas (horizontal di posisinya masing-masing)
    const botSill = rbox(winW + 0.12, 0.09, 0.16, mats.darkSteel, B_PLATE);
    frameSub.add(nm(`sillBar${tag}`, at(botSill, 0, yBot + 0.04, zBot)));
    const topHead = rbox(winW + 0.12, 0.09, 0.20, mats.darkSteel, B_PLATE);
    frameSub.add(nm(`headBar${tag}`, at(topHead, 0, yBot + winH - 0.03, zTop)));

    // Pelat penutup pipi samping (menutup celah segitiga kemiringan 8° di ujung kiri/kanan)
    for (const sx of [-1, 1]) {
      const cheek = rbox(0.08, winH, lean + 0.14, mats.darkSteel, B_PLATE);
      frameSub.add(nm(`glazingCheek${tag}${sx > 0 ? 'R' : 'L'}`, at(
        cheek,
        sx * (winW / 2 + 0.02),
        yMid,
        sz * (halfD - 0.04 + lean * 0.5),
      )));
    }

    // Mullion vertikal miring 8° (di-bake ke frameSub lalu mergeStaticUpright)
    const mullionHolder = new THREE.Group();
    mullionHolder.position.set(0, yMid, zMid);
    mullionHolder.rotation.x = tiltX;
    for (let i = 0; i <= bayCount; i++) {
      const mx = -winW / 2 + i * bayW;
      const isEdge = i === 0 || i === bayCount;
      const mw = isEdge ? 0.08 : 0.055;
      const mul = rbox(mw, winLen, 0.10, mats.darkSteel, { bevel: 0.006, seg: 1 });
      mullionHolder.add(nm(`mullion${tag}_${i}`, at(mul, mx, 0, 0)));
    }
    // Transom horizontal tipis di 72% tinggi kaca untuk kesan arsitektur maritim
    const transom = rbox(winW, 0.045, 0.07, mats.darkSteel, { bevel: 0.005, seg: 1 });
    mullionHolder.add(nm(`transom${tag}`, at(transom, 0, winLen * 0.22, 0)));
    frameSub.add(mullionHolder);

    mergeStaticUpright(frameSub, glazingGrp, `glazingFrame${tag}`);

    // Panel kaca reflektif semi-transparan miring 8° (geometri sudah di-rotateX)
    const pane = tiltedGlassMesh(winW - 0.06, winLen - 0.06, 0.02, tiltX, mats.glass);
    glazingGrp.add(nm(`panoramicGlass${tag}`, at(pane, 0, yMid, zMid)));

    // Kotak roller tirai & daun tirai di sisi dalam ambang atas kaca
    const zRoller = sz * (halfD - 0.18 + lean * 0.72);
    const yRoller = yBot + winH - 0.08;
    const rollerBox = rbox(winW - 0.12, 0.07, 0.07, mats.darkSteel, { bevel: 0.006, seg: 1 });
    blindsGrp.add(nm(`blindRoller${tag}`, at(rollerBox, 0, yRoller, zRoller)));

    // Panel tirai yang memanjang ke bawah sesuai nilai joint windowBlinds (0..1 -> 0..65% tinggi kaca)
    const maxDrop = winH * 0.65;
    const blindPivot = new THREE.Group();
    blindPivot.name = `blindDrop${tag}`;
    blindPivot.position.set(0, yRoller - 0.03, zRoller - sz * 0.02);

    const clothGeo = new THREE.BoxGeometry(winW - 0.16, 1.0, 0.012);
    clothGeo.translate(0, -0.5, 0); // pangkal di y = 0, turun ke -Y saat scale.y naik
    const clothMesh = new THREE.Mesh(clothGeo, mats.blindCloth);
    clothMesh.castShadow = false;
    clothMesh.receiveShadow = true;
    blindPivot.add(nm(`blindCloth${tag}`, clothMesh));

    const bottomBar = rbox(winW - 0.14, 0.03, 0.024, mats.steel, { bevel: 0.004, seg: 1 });
    blindPivot.add(nm(`blindBar${tag}`, bottomBar));

    blindsGrp.add(blindPivot);
    blindStrips.push({ clothMesh, bottomBar, maxDrop });
  }

  const setWindowBlinds = (v) => {
    const drop = Math.max(0.03, v * blindStrips[0].maxDrop);
    for (const b of blindStrips) {
      b.clothMesh.scale.y = drop;
      b.bottomBar.position.y = -drop - 0.015;
    }
  };
  setWindowBlinds(0.15);

  return { glazingGrp, blindsGrp, setWindowBlinds };
}

// Meja konsol SCADA interior, monitor layar, kursi operator, dan lampu plafon Lt.2.
export function buildControlConsole(cfg, mats) {
  const { width, depth, floor2Y, floor2H } = cfg;
  const halfD = depth / 2;

  const consoleGrp = new THREE.Group();
  consoleGrp.name = 'controlConsole';

  const deskW = Math.min(width * 0.68, width - 2.6); // ❓ turunan dari lebar gedung
  const deskD = 0.92;
  const deskH = 0.82;
  const deskZ = halfD - 1.55; // menghadap langsung ke kaca panoramik +Z (dermaga)

  // Badan meja konsol utama + kaki samping
  const baseBody = rbox(deskW - 0.20, deskH - 0.08, deskD - 0.18, mats.darkSteel, B_PLATE);
  consoleGrp.add(nm('consoleCabinet', at(baseBody, 0, floor2Y + (deskH - 0.08) / 2 + 0.04, deskZ)));

  const deskTop = rbox(deskW, 0.06, deskD, mats.consoleTop, B_PLATE);
  consoleGrp.add(nm('consoleWorktop', at(deskTop, 0, floor2Y + deskH, deskZ)));

  // Sayap sudut konsol kiri & kanan (memberi siluet konsol SCADA melengkung)
  for (const sx of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(sx * (deskW / 2 + 0.36), floor2Y, deskZ - 0.24);
    wing.rotation.y = -sx * 0.42;
    wing.add(nm(`consoleWingBase${sx > 0 ? 'R' : 'L'}`, at(rbox(0.86, deskH - 0.08, 0.72, mats.darkSteel, B_PLATE), 0, (deskH - 0.08) / 2 + 0.04, 0)));
    wing.add(nm(`consoleWingTop${sx > 0 ? 'R' : 'L'}`, at(rbox(0.94, 0.06, 0.84, mats.consoleTop, B_PLATE), 0, deskH, 0)));
    mergeStaticUpright(wing, consoleGrp, `consoleWing${sx > 0 ? 'R' : 'L'}`);
  }

  // Jumlah monitor SCADA diturunkan dari lebar meja (3 untuk Kompak, 4–5 untuk Standar/Besar)
  const monCount = width >= 15 ? 5 : width >= 11 ? 4 : 3;
  const monSpan = deskW - 1.1;
  const screenMeshes = [];

  for (let i = 0; i < monCount; i++) {
    const mx = monCount === 1 ? 0 : -monSpan / 2 + (monSpan * i) / (monCount - 1);
    const mz = deskZ + 0.20;
    const standPost = cyl(0.025, 0.032, 0.26, mats.steel);
    consoleGrp.add(nm(`monitorStand${i}`, at(standPost, mx, floor2Y + deskH + 0.14, mz)));
    const bezel = rbox(0.68, 0.40, 0.045, mats.darkSteel, { bevel: 0.006, seg: 1 });
    consoleGrp.add(nm(`monitorBezel${i}`, at(bezel, mx, floor2Y + deskH + 0.36, mz)));

    // Layar monitor emisif redup (dikontrol joint interiorLight)
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.012), mats.screenEmissive);
    consoleGrp.add(nm(`monitorScreen${i}`, at(screen, mx, floor2Y + deskH + 0.36, mz - 0.022)));
    screenMeshes.push(screen);

    // Keyboard & joystick kecil
    const kb = rbox(0.42, 0.025, 0.16, mats.darkSteel, { bevel: 0.004, seg: 1 });
    consoleGrp.add(nm(`consoleKeyboard${i}`, at(kb, mx, floor2Y + deskH + 0.04, deskZ - 0.16)));
  }

  // Kursi operator sederhana (2–3 kursi di belakang meja konsol)
  const chairCount = width >= 15 ? 3 : 2;
  const chairSpan = deskW * 0.52;
  for (let i = 0; i < chairCount; i++) {
    const cx = -chairSpan / 2 + (chairSpan * i) / Math.max(1, chairCount - 1);
    const cz = deskZ - 0.85;
    const base = cyl(0.28, 0.30, 0.05, mats.darkSteel);
    consoleGrp.add(nm(`chairBase${i}`, at(base, cx, floor2Y + 0.06, cz)));
    const stem = cyl(0.03, 0.03, 0.42, mats.steel);
    consoleGrp.add(nm(`chairStem${i}`, at(stem, cx, floor2Y + 0.28, cz)));
    const seat = rbox(0.48, 0.08, 0.46, mats.chairMat, B_PLATE);
    consoleGrp.add(nm(`chairSeat${i}`, at(seat, cx, floor2Y + 0.50, cz)));
    const back = rbox(0.46, 0.54, 0.07, mats.chairMat, B_PLATE);
    consoleGrp.add(nm(`chairBack${i}`, at(back, cx, floor2Y + 0.78, cz - 0.21)));
  }

  // Rak server / panel status di tengah-belakang ruang kontrol
  const rackCount = width >= 15 ? 3 : 2;
  for (let i = 0; i < rackCount; i++) {
    const rx = (i - (rackCount - 1) / 2) * 1.15;
    const rack = rbox(0.76, 1.55, 0.58, mats.darkSteel, B_PLATE);
    consoleGrp.add(nm(`scadaRack${i}`, at(rack, rx, floor2Y + 0.82, -halfD + 1.55)));
  }

  // Lampu plafon LED strip ruang kontrol (emisif dikontrol interiorLight)
  const ceilY = floor2Y + floor2H - 0.10;
  const lightCount = width >= 15 ? 4 : 3;
  const lightSpan = width * 0.62;
  for (let i = 0; i < lightCount; i++) {
    const lx = -lightSpan / 2 + (lightSpan * i) / (lightCount - 1);
    const housing = rbox(1.30, 0.05, 0.26, mats.steel, { bevel: 0.005, seg: 1 });
    consoleGrp.add(nm(`ceilingLightHousing${i}`, at(housing, lx, ceilY, 0.35)));
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.02, 0.20), mats.interiorLightEmissive);
    consoleGrp.add(nm(`ceilingLightLens${i}`, at(diffuser, lx, ceilY - 0.03, 0.35)));
  }

  mergeStaticByMaterial(consoleGrp, 'controlConsole', { recursive: true });

  return { consoleGrp, screenMeshes };
}
