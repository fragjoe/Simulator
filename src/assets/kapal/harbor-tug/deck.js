// Perlengkapan dek Kapal Tunda Pelabuhan ASD (HT):
// - Winch tarik/escort haluan berat (bowTowWinch) + drum berputar (bowWinchDrum)
// - Pengarah tali haluan masif (towingStaple) di depan winch
// - Kait tunda & H-bitt buritan (aftTowHook)
// - 6 bollard ganda (bollardPair), palka akses, dan ventilasi dek.
import * as THREE from 'three';
import { cyl, extrude, rbox, tube, at, nm, pivot, pipeBetween, mergeStaticByMaterial } from '../../../core/helpers.js';

export function deckYAt(F, x) {
  const u = F.uAtX(x);
  return F.sheer(u) + 0.04;
}

export function buildDeckGear(spec, hull, mats) {
  const g = new THREE.Group();
  g.name = 'deckGear';
  const F = hull.form;
  const L = spec.loa;
  const B = spec.beam;

  // -------------------------------------------------------------------------
  // 1. WINCH TARIK HALUAN BERAT (bowTowWinch) — ciri utama operasi ASD escort 📐
  // -------------------------------------------------------------------------
  const xWinch = L * 0.245;
  const yWinchDeck = deckYAt(F, xWinch);
  const winchW = Math.min(3.4, B * 0.31); // lebar total melintang Z
  const drumR = 0.56 * spec.kScale;
  const drumL = winchW * 0.62;
  const axleY = yWinchDeck + drumR + 0.34;

  // Pelat dasar menopang rangka, kotak gir dan rem sampai ke dek
  const bed = rbox(2.15 * spec.kScale, 0.24, winchW + 1.23, mats.darkSteel, { bevel: 0.015, seg: 1 });
  g.add(at(nm('bowTowWinch', bed), xWinch, yWinchDeck + 0.08, 0.065));

  // Rangka samping kiri-tengah-kanan: pelat meruncing ke rumah bantalan poros (R-FORM-01, bukan balok)
  const footY = yWinchDeck + 0.18;
  for (const zf of [-winchW * 0.48, 0, winchW * 0.48]) {
    const w = 0.86 * spec.kScale;
    const ay = axleY - footY;
    const sh = new THREE.Shape();
    sh.moveTo(-w, 0);
    sh.lineTo(w, 0);
    sh.lineTo(w, 0.16);
    sh.lineTo(0.33, ay);
    sh.absarc(0, ay, 0.33, 0, Math.PI, false);
    sh.lineTo(-w, 0.16);
    sh.closePath();
    const t = zf === 0 ? 0.10 : 0.14;
    const frame = extrude(sh, t, mats.machinery, { bevel: 0.012, bevelSegments: 1 });
    frame.geometry.translate(0, 0, -t / 2);
    g.add(at(nm('bowTowWinch', frame), xWinch, footY, zf));
    const bearing = cyl(0.23, 0.23, t + 0.10, mats.darkSteel);
    bearing.rotation.x = Math.PI / 2;
    g.add(at(nm('bowTowWinch', bearing), xWinch, axleY, zf));
    const flange = rbox(2 * w, 0.05, t + 0.16, mats.machinery, { bevel: 0.010, seg: 1 });
    g.add(at(nm('bowTowWinch', flange), xWinch, footY + 0.03, zf));
  }

  // Kotak gir duduk di pelat dasar + motor hidrolik ber-flens di muka luarnya
  const gearBox = rbox(1.12 * spec.kScale, 0.96, 0.58, mats.machinery, { bevel: 0.02, seg: 1 });
  g.add(at(nm('bowTowWinch', gearBox), xWinch - 0.15, yWinchDeck + 0.64, winchW * 0.5 + 0.34));
  for (const [r, len, z] of [[0.31, 0.06, 0.65], [0.23, 0.46, 0.88]]) {
    const part = cyl(r, r, len, mats.darkSteel);
    part.rotation.x = Math.PI / 2;
    g.add(at(nm('bowTowWinch', part), xWinch - 0.15, yWinchDeck + 0.66, winchW * 0.5 + z));
  }

  // Rem pita (band brake) + silinder aktuator rem di sisi kiri
  const brakeBox = rbox(0.88 * spec.kScale, 0.85, 0.44, mats.darkSteel, { bevel: 0.015, seg: 1 });
  g.add(at(nm('bowTowWinch', brakeBox), xWinch + 0.1, yWinchDeck + 0.58, -winchW * 0.5 - 0.28));

  // Warping head (kepala gulung tali) di ujung kiri poros
  const warp = cyl(0.22, 0.28, 0.46, mats.steel, 20);
  warp.rotation.x = Math.PI / 2;
  g.add(at(nm('bowTowWinch', warp), xWinch, axleY, -winchW * 0.5 - 0.62));

  // Pelindung pengarah tali atas winch
  const guardTop = rbox(0.22, 0.12, winchW + 0.08, mats.safetyYel, { bevel: 0.01, seg: 1 });
  g.add(at(nm('bowTowWinch', guardTop), xWinch + 0.76 * spec.kScale, axleY + drumR * 1.32, 0));
  for (const s of [-1, 1]) {
    const x = xWinch + 0.76 * spec.kScale;
    const z = s * winchW * 0.48;
    g.add(pipeBetween(new THREE.Vector3(x, footY, z), new THREE.Vector3(x, axleY + drumR * 1.32, z), 0.045, mats.safetyYel, 'bowTowWinch'));
  }

  // Drum winch berputar (joint bowWinchDrum, sumbu putar lokal Z)
  const winchDrum = pivot('bowWinchDrum', xWinch, axleY, 0);
  const axle = cyl(0.14, 0.14, winchW + 0.9, mats.steel, 18);
  axle.rotation.x = Math.PI / 2;
  winchDrum.add(nm('bowTowWinch', axle));

  // ❓ asumsi: tali Ø 80 mm, lapisan luar berbentuk heliks rapat di dua drum.
  const windingR = drumR * 0.86;
  const ropeR = 0.04;
  // 2 gulungan tali sintetis HMPE kuning-putih (split drum) + flens besar
  for (const s of [-1, 1]) {
    const zCenter = s * (winchW * 0.24);
    const segLen = drumL * 0.45;
    const core = cyl(windingR - ropeR * 0.65, windingR - ropeR * 0.65, segLen, mats.hawser, 32);
    core.rotation.x = Math.PI / 2;
    winchDrum.add(at(nm('bowTowWinch', core), 0, 0, zCenter));
    const turns = Math.floor((segLen - 0.05) / (2 * ropeR));
    const helix = [];
    for (let i = 0; i <= turns * 32; i++) {
      const angle = i * Math.PI / 16;
      helix.push(new THREE.Vector3(Math.sin(angle) * windingR, Math.cos(angle) * windingR,
        zCenter + (i / 32 - turns / 2) * ropeR * 2));
    }
    winchDrum.add(nm('bowTowWinch', tube(new THREE.CatmullRomCurve3(helix), ropeR, mats.hawser, turns * 32, 8)));
    // Penanda putaran di muka flens.
    winchDrum.add(at(nm('bowTowWinch', rbox(0.07,0.10,0.012,mats.ropeAccent,{bevel:0.003,seg:1})),
      0, drumR * 0.84, zCenter + s * (segLen * 0.52 + 0.04)));

    // Flens drum baja
    for (const fz of [-segLen * 0.52, segLen * 0.52]) {
      const fl = cyl(drumR * 1.06, drumR * 1.06, 0.07, mats.machinery, 28);
      fl.rotation.x = Math.PI / 2;
      winchDrum.add(at(nm('bowTowWinch', fl), 0, 0, zCenter + fz));
    }
  }
  mergeStaticByMaterial(winchDrum, 'bowWinchDrum', { recursive: true });

  // -------------------------------------------------------------------------
  // 2. PENGARAH TALI HALUAN (towingStaple) — lengkungan pipa baja berat di depan winch 📐
  // -------------------------------------------------------------------------
  const xStaple = L * 0.405;
  const yStapleDeck = deckYAt(F, xStaple);
  const stapleW = 1.45 * spec.kScale;
  const stapleH = 1.32;
  // ❓ asumsi: ruang bebas di bawah pipa pengarah, sambungan sedikit di depan bukaan.
  const leadY = yStapleDeck + stapleH - 0.24;
  const leadX = xStaple + 0.34;
  {
    const basePlate = rbox(0.75, 0.10, stapleW + 0.55, mats.darkSteel, { bevel: 0.012, seg: 1 });
    g.add(at(nm('towingStaple', basePlate), xStaple, yStapleDeck + 0.03, 0));

    // Lengkungan pipa tebal berbentuk U terbalik
    const pts = [
      new THREE.Vector3(xStaple, yStapleDeck + 0.05, -stapleW / 2),
      new THREE.Vector3(xStaple, yStapleDeck + stapleH * 0.72, -stapleW * 0.48),
      new THREE.Vector3(xStaple + 0.08, yStapleDeck + stapleH, -stapleW * 0.24),
      new THREE.Vector3(xStaple + 0.10, yStapleDeck + stapleH + 0.06, 0),
      new THREE.Vector3(xStaple + 0.08, yStapleDeck + stapleH, stapleW * 0.24),
      new THREE.Vector3(xStaple, yStapleDeck + stapleH * 0.72, stapleW * 0.48),
      new THREE.Vector3(xStaple, yStapleDeck + 0.05, stapleW / 2),
    ];
    g.add(nm('towingStaple', tube(new THREE.CatmullRomCurve3(pts), 0.145, mats.darkSteel, 28, 16)));

    // Pengaku miring di kiri-kanan kaki staple
    for (const s of [-1, 1]) {
      const brace = pipeBetween(
        new THREE.Vector3(xStaple - 0.55, yStapleDeck + 0.05, s * (stapleW * 0.56)),
        new THREE.Vector3(xStaple, yStapleDeck + stapleH * 0.65, s * (stapleW * 0.48)),
        0.08,
        mats.darkSteel,
        'towingStaple'
      );
      g.add(brace);
    }

    const z = winchW * 0.24;
    const y = axleY + windingR;
    const guide = new THREE.CubicBezierCurve3(
      new THREE.Vector3(xWinch,y,z), new THREE.Vector3(xWinch+1.45,y,z),
      new THREE.Vector3(xStaple-1.1,leadY,0), new THREE.Vector3(leadX,leadY,0));
    g.add(nm('towingStaple', tube(guide,ropeR,mats.hawser,28,10)));
    // Mata sambungan di ujung tali, tempat tali tunda disambung
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.13, ropeR, 10, 24), mats.hawser);
    eye.rotation.y = 0.5;
    g.add(at(nm('towingStaple', eye), leadX, leadY - 0.13, 0));
    // Rol melintang di bukaan pengarah: tali bertumpu di sini, matanya menggantung di depannya ❓
    const roller = cyl(0.07, 0.07, stapleW * 0.96, mats.steel);
    roller.rotation.x = Math.PI / 2;
    g.add(at(nm('towingStaple', roller), xStaple + 0.02, leadY - ropeR - 0.075, 0));
  }

  // -------------------------------------------------------------------------
  // 3. KAIT TUNDA & H-BITT BURITAN (aftTowHook) — untuk operasi tarik opsional
  // -------------------------------------------------------------------------
  const xAftHook = -L * 0.28;
  const yAftDeck = deckYAt(F, xAftHook);
  {
    const base = rbox(1.15, 0.10, 1.85, mats.darkSteel, { bevel: 0.012, seg: 1 });
    g.add(at(nm('aftTowHook', base), xAftHook, yAftDeck + 0.03, 0));

    // H-Bitt buritan kokoh
    for (const s of [-1, 1]) {
      const post = cyl(0.16, 0.18, 1.05, mats.darkSteel, 18);
      g.add(at(nm('aftTowHook', post), xAftHook + 0.28, yAftDeck + 0.55, s * 0.56));
    }
    const cross = cyl(0.13, 0.13, 1.52, mats.darkSteel, 16);
    cross.rotation.x = Math.PI / 2;
    g.add(at(nm('aftTowHook', cross), xAftHook + 0.28, yAftDeck + 0.82, 0));

    // Tiang & badan kait lepas cepat (quick-release hook)
    const hookPost = cyl(0.18, 0.22, 0.88, mats.darkSteel, 18);
    g.add(at(nm('aftTowHook', hookPost), xAftHook - 0.22, yAftDeck + 0.46, 0));
    const hookBody = rbox(0.56, 0.26, 0.24, mats.safetyYel, { bevel: 0.03, seg: 1 });
    g.add(at(nm('aftTowHook', hookBody), xAftHook - 0.29, yAftDeck + 0.94, 0));
    const pin = cyl(0.11, 0.11, 0.36, mats.steel); // poros ayun kait di atas tiang
    g.add(at(nm('aftTowHook', pin), xAftHook - 0.22, yAftDeck + 0.95, 0));
    // Rahang kait: cincin terbuka ke atas, mata tali duduk di tengahnya
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 12, 28, 1.5 * Math.PI), mats.darkSteel);
    jaw.rotation.z = 0.6 * Math.PI;
    g.add(at(nm('aftTowHook', jaw), xAftHook - 0.72, yAftDeck + 0.94, 0));
    g.add(pipeBetween(new THREE.Vector3(xAftHook - 0.46, yAftDeck + 1.02, 0.15), new THREE.Vector3(xAftHook - 0.02, yAftDeck + 1.24, 0.15), 0.022, mats.safetyYel, 'aftTowHook')); // tuas lepas cepat
    g.add(at(nm('aftTowHook', cyl(0.035, 0.035, 0.16, mats.steel).rotateX(Math.PI / 2)), xAftHook - 0.46, yAftDeck + 1.02, 0.09));
  }

  // Gob eye: cincin baja di dek buritan yang menahan tali tunda tetap rendah di garis tengah ❓
  {
    const xStern = -L * 0.42;
    const ySD = deckYAt(F, xStern);
    g.add(at(nm('aftTowHook', rbox(0.62, 0.06, 0.46, mats.darkSteel, { bevel: 0.012, seg: 1 })), xStern, ySD + 0.01, 0));
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 12, 28), mats.darkSteel);
    eye.rotation.y = Math.PI / 2;
    g.add(at(nm('aftTowHook', eye), xStern, ySD + 0.21, 0));
  }

  // -------------------------------------------------------------------------
  // 4. 6 BOLLARD GANDA (bollardPair) — haluan, tengah, buritan kiri & kanan
  // -------------------------------------------------------------------------
  const bollardUs = [0.13, 0.50, 0.84];
  for (const u of bollardUs) {
    const xB = -L / 2 + u * L;
    const yD = F.sheer(u) + 0.03;
    const halfW = F.bd(u) - 0.78;
    for (const side of [-1, 1]) {
      const zB = side * Math.max(1.2, halfW);
      const bp = rbox(1.05, 0.08, 0.46, mats.darkSteel, { bevel: 0.01, seg: 1 });
      g.add(at(nm('bollardPair', bp), xB, yD + 0.03, zB));
      for (const dx of [-0.28, 0.28]) {
        const post = cyl(0.115, 0.125, 0.56, mats.darkSteel, 16);
        g.add(at(nm('bollardPair', post), xB + dx, yD + 0.30, zB));
        const cap = cyl(0.145, 0.145, 0.06, mats.darkSteel, 16);
        g.add(at(nm('bollardPair', cap), xB + dx, yD + 0.58, zB));
      }
      const bar = cyl(0.055, 0.055, 0.86, mats.darkSteel, 12);
      bar.rotation.z = Math.PI / 2;
      g.add(at(nm('bollardPair', bar), xB, yD + 0.42, zB));
    }
  }

  // -------------------------------------------------------------------------
  // 5. Palka akses ruang mesin buritan & ventilasi dek
  // -------------------------------------------------------------------------
  {
    const xH = -L * 0.35;
    const yHD = deckYAt(F, xH);
    for (const side of [-1, 1]) {
      const coam = rbox(0.92, 0.28, 0.92, mats.hull, { bevel: 0.012, seg: 1 });
      g.add(at(nm('mainDeck', coam), xH, yHD + 0.14, side * 1.9));
      const lid = rbox(0.98, 0.08, 0.98, mats.darkSteel, { bevel: 0.01, seg: 1 });
      g.add(at(nm('mainDeck', lid), xH, yHD + 0.30, side * 1.9));
      // engsel di sisi depan, roda pengunci di tengah
      for (const dz of [-0.28, 0.28]) g.add(at(nm('mainDeck', rbox(0.14, 0.05, 0.12, mats.steel, { bevel: 0.008, seg: 1 })), xH + 0.45, yHD + 0.355, side * 1.9 + dz));
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 24), mats.steel);
      wheel.rotation.x = Math.PI / 2;
      g.add(at(nm('mainDeck', wheel), xH, yHD + 0.42, side * 1.9));
      g.add(at(nm('mainDeck', cyl(0.025, 0.025, 0.10, mats.steel)), xH, yHD + 0.38, side * 1.9));
      for (const r of [0, 1]) g.add(at(nm('mainDeck', rbox(r ? 0.28 : 0.022, 0.018, r ? 0.022 : 0.28, mats.steel, { bevel: 0.004, seg: 1 })), xH, yHD + 0.42, side * 1.9));
    }
  }

  return {
    group: g,
    moving: { winchDrum },
    positions: {
      xStaple,
      yStapleTop: yStapleDeck + stapleH,
      leadX, leadY, windingR,
      // 📐 Puncak bulwark di haluan, mengikuti hull.js.
      bowClearance: F.sheer(1) + spec.bulwarkH * 1.12 - leadY,
      bowRun: L / 2 - leadX,
      halfBeam: B / 2,
      xAftHook: xAftHook - 0.72,
      yAftHook: yAftDeck + 0.94,
    },
  };
}
