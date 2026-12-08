// Submodul rangka bawah & sistem kaki Eco-Hopper (ban karet kembar, roda rel, atau statis).
// Semua dimensi diturunkan dari dim (R-SCALE-01); alas tepat menyentuh y = 0; 0 tembus roda (R-COLL-01).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, gussetPlate, BEVEL_PRESET, at, nm, pivot } from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';

// Profil pelat garpu / rumah roda meruncing ke bawah dengan ujung setengah lingkaran di sekitar poros (0, 0).
function buildRoundedFork(topW, botR, topY, thickness, mat) {
  const s = new THREE.Shape();
  const hTop = topW / 2;
  // Mulai dari bahu kiri atas → kanan atas → lengkung bawah mengitari poros (0, 0)
  s.moveTo(-hTop, topY);
  s.lineTo(+hTop, topY);
  s.lineTo(+botR, 0);
  s.absarc(0, 0, botR, 0, Math.PI, true);
  s.lineTo(-hTop, topY);
  s.closePath();

  const m = extrude(s, thickness, mat, { bevel: 0.008, curveSegments: 6, bevelSegments: 1 });
  m.geometry.translate(0, 0, -thickness / 2);
  return m;
}

// Satu rakitan roda ban pneumatik realistis (lathe bahu membulat + cekungan velg + baut roda).
// Sumbu putar Z; jari-jari tepat r sehingga menyentuh y = 0 saat pusat di y = r.
function buildTyreWheel(r, width, idx) {
  const g = pivot(`tyreWheel_${idx}`, 0, 0, 0);
  const hw = width / 2;
  const rimR = r * 0.54;

  // Profil ban karet membulat (📐 karet cetak / ban industri heavy-duty, 12 titik halus)
  const tyreProfile = [
    [rimR - 0.005, -hw * 0.80],
    [rimR + (r - rimR) * 0.35, -hw * 0.96],
    [r - 0.055, -hw * 0.98],
    [r - 0.016, -hw * 0.85],
    [r, -hw * 0.65],
    [r, -hw * 0.14],
    [r - 0.012, 0.0], // alur tapak keliling tengah
    [r, +hw * 0.14],
    [r, +hw * 0.65],
    [r - 0.016, +hw * 0.85],
    [r - 0.055, +hw * 0.98],
    [rimR + (r - rimR) * 0.35, +hw * 0.96],
    [rimR - 0.005, +hw * 0.80],
  ];
  const tyre = lathe(tyreProfile, M.rubber, 18);
  tyre.rotation.x = Math.PI / 2;
  g.add(nm('tyreTread', tyre));

  // Velg baja cekung (dish rim)
  const rimProfile = [
    [0.05, -hw * 0.52],
    [rimR * 0.72, -hw * 0.52],
    [rimR + 0.008, -hw * 0.84],
    [rimR * 0.95, -hw * 0.68],
    [rimR * 0.95, +hw * 0.68],
    [rimR + 0.008, +hw * 0.84],
    [rimR * 0.72, +hw * 0.52],
    [0.05, +hw * 0.52],
  ];
  const rim = lathe(rimProfile, M.steel, 14);
  rim.rotation.x = Math.PI / 2;
  g.add(nm('wheelRim', rim));

  // Hub poros roda berbibir + 6 mur roda melingkar (menjadi penanda rotasi alami saat travel)
  const hub = cyl(r * 0.21, r * 0.23, width * 0.96, M.darkSteel, 10);
  hub.rotation.x = Math.PI / 2;
  g.add(nm('wheelHub', hub));

  const boltRingR = r * 0.34;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lug = cyl(0.018, 0.018, width * 0.72, M.darkSteel, 6);
    lug.rotation.x = Math.PI / 2;
    lug.position.set(Math.cos(a) * boltRingR, Math.sin(a) * boltRingR, 0);
    g.add(nm('wheelLug', lug));
  }
  return g;
}

// Satu rakitan roda rel baja berflens ganda (1 profil lathe bercekungan web, titik terendah tepat y = 0).
function buildRailWheel(r, width, idx) {
  const g = pivot(`railWheel_${idx}`, 0, 0, 0);
  const hw = width / 2;
  const treadR = r - 0.025;
  const webR = r * 0.74;
  const hubR = r * 0.34;

  // Profil roda rel industri berflens ganda (📐 baja tempa/cor)
  const wheelProfile = [
    [0.04, -hw * 1.15],
    [hubR, -hw * 1.15],
    [hubR, -hw * 0.58],
    [webR, -hw * 0.58],
    [webR, -hw * 0.96],
    [r - 0.006, -hw * 0.98],
    [r, -hw * 0.90],
    [r, -hw * 0.76],
    [treadR, -hw * 0.66],
    [treadR, +hw * 0.66],
    [r, +hw * 0.76],
    [r, +hw * 0.90],
    [r - 0.006, +hw * 0.98],
    [webR, +hw * 0.96],
    [webR, +hw * 0.58],
    [hubR, +hw * 0.58],
    [hubR, +hw * 1.15],
    [0.04, +hw * 1.15],
  ];
  const wheel = lathe(wheelProfile, M.steel, 18);
  wheel.rotation.x = Math.PI / 2;
  g.add(nm('railWheelTread', wheel));

  const hubCap = cyl(hubR * 0.68, hubR * 0.72, width * 1.24, M.darkSteel, 12);
  hubCap.rotation.x = Math.PI / 2;
  g.add(nm('railWheelHub', hubCap));

  // 4 lubang/baut keseimbangan di web roda agar putaran terlihat saat travel
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const boss = cyl(0.024, 0.024, width * 0.72, M.darkSteel, 8);
    boss.rotation.x = Math.PI / 2;
    boss.position.set(Math.cos(a) * (r * 0.54), Math.sin(a) * (r * 0.54), 0);
    g.add(nm('railWheelSpoke', boss));
  }
  return g;
}

// Bumper karet kerucut membulat di ujung balok bogie rel (📐 karet cetak fillet besar).
function buildRubberBuffer(dirX) {
  const prof = [
    [0.001, 0.0],
    [0.125, 0.0],
    [0.125, 0.03],
    [0.115, 0.06],
    [0.095, 0.14],
    [0.075, 0.175],
    [0.045, 0.19],
    [0.001, 0.195],
  ];
  const m = lathe(prof, M.rubber, 16);
  m.rotation.z = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
  return m;
}

export function buildUndercarriage(dim, mobility, bodyMat) {
  const g = new THREE.Group();
  g.name = 'undercarriage';

  const { halfSpan, undercarriageH, colW } = dim; // undercarriageH = 1,25 m (bersih di atas puncak ban & roda rel)
  const wheels = [];
  let wheelRadius = 0.46;

  if (mobility === 'tyre') {
    // 📐 REF-001 SAMSON Eco Hopper: 4 unit bogie ban kembar di tiap sudut kaki (steerable wheel bogies)
    // Puncak ban di y = 0,92 m; kepala bogie di y = 1,02..1,25 m (+10 cm bebas di atas ban, 0 tembus!)
    wheelRadius = 0.46;
    const tyreW = 0.32;
    const forkOffsetZ = tyreW / 2 + 0.065; // sisi luar ban ±0,225 m (celah aman 3,5 cm dari sisi ban ±0,16 m)
    const forkT = 0.055;
    const bogieBotY = 1.02;
    const bogieTopY = undercarriageH; // 1,25 m
    const bogieH = bogieTopY - bogieBotY;
    const bogieLen = 1.90;
    const wheelLocalXs = [-0.54, 0.54]; // jarak antar-pusat ban 1,08 m > diameter 0,92 m (celah bersih 16 cm)
    let idx = 0;

    for (const sz of [-1, 1]) {
      const z = sz * halfSpan;

      // Balok pengikat bawah longitudinal antar-bogie depan & belakang di y = 1,06..1,22 (di atas puncak ban!)
      const tieLen = dim.portalSpan - bogieLen + 0.10;
      g.add(nm('bogieTieBeam', at(rbox(tieLen, 0.18, 0.30, M.darkSteel, BEVEL_PRESET.steel), 0, bogieBotY + 0.12, z)));

      for (const sx of [-1, 1]) {
        const cx = sx * halfSpan;

        // Kepala bogie sudut ber-bevel struktural + pelat pengaku sisi
        g.add(nm('bogieBeam', at(rbox(bogieLen, bogieH, 0.56, M.darkSteel, BEVEL_PRESET.structural), cx, bogieBotY + bogieH / 2, z)));
        for (const bx of [-0.54, 0, 0.54]) {
          g.add(nm('bogieStiffener', at(rbox(0.04, bogieH - 0.04, 0.58, M.darkSteel, BEVEL_PRESET.plate), cx + bx, bogieBotY + bogieH / 2, z)));
        }

        // Cincin putar kemudi (steering turntable) + pelat duduk kolom di atas kepala bogie
        g.add(nm('steeringTurntable', at(cyl(0.32, 0.35, 0.06, M.steel, 22), cx, bogieTopY - 0.03, z)));
        g.add(nm('columnSeatPlate', at(rbox(colW + 0.16, 0.045, colW + 0.16, M.steel, BEVEL_PRESET.steel), cx, bogieTopY - 0.022, z)));

        // 2 ban kembar per sudut + garpu meruncing berujung bulat di ±Z (ruang tengah ban 100% kosong!)
        for (const dx of wheelLocalXs) {
          const wx = cx + dx;
          const forkTopY = bogieBotY - wheelRadius + 0.02;
          for (const fz of [-1, 1]) {
            const fork = buildRoundedFork(0.32, 0.115, forkTopY, forkT, bodyMat);
            g.add(nm('axleBracket', at(fork, wx, wheelRadius, z + fz * forkOffsetZ)));

            // Bos rumah bantalan poros di sisi luar garpu
            const boss = cyl(0.082, 0.088, 0.045, M.castIron, 14);
            boss.rotation.x = Math.PI / 2;
            g.add(nm('axleBearingBoss', at(boss, wx, wheelRadius, z + fz * (forkOffsetZ + forkT / 2 + 0.018))));
          }
          // Batang poros melewati lubang hub ban menghubungkan kedua garpu samping
          const axle = cyl(0.052, 0.052, forkOffsetZ * 2 + forkT + 0.06, M.steel, 12);
          axle.rotation.x = Math.PI / 2;
          g.add(nm('wheelAxle', at(axle, wx, wheelRadius, z)));

          const w = buildTyreWheel(wheelRadius, tyreW, ++idx);
          w.position.set(wx, wheelRadius, z);
          g.add(w);
          wheels.push(w);
        }
      }
    }
  } else if (mobility === 'rail') {
    // 📐 REF-001 SAMSON Eco Hopper: balok bogie rel (end carriage) dengan rumah roda terbuka bawah (inverted-U)
    // Puncak roda rel di y = 0,68 m; balok bogie di y = 0,80..1,25 m (+12 cm bersih di atas roda, 0 tembus!)
    wheelRadius = 0.34;
    const railWheelW = 0.22;
    const cheekOffsetZ = railWheelW / 2 + 0.065; // ±0,175 m (celah aman 4 cm dari sisi roda ±0,11 m)
    const cheekT = 0.055;
    const beamBotY = 0.80;
    const beamTopY = undercarriageH; // 1,25 m
    const beamH = beamTopY - beamBotY;
    const beamLen = dim.portalSpan + 1.5;
    const wheelOffsets = [-halfSpan - 0.25, -halfSpan + 0.72, halfSpan - 0.72, halfSpan + 0.25];
    let idx = 0;

    for (const sz of [-1, 1]) {
      const z = sz * halfSpan;

      // Balok bogie rel atas ber-bevel struktural + pelat pengaku sisi
      g.add(nm('railBogieBeam', at(rbox(beamLen, beamH, 0.52, bodyMat, BEVEL_PRESET.structural), 0, beamBotY + beamH / 2, z)));
      for (const sx of [-1, 1]) {
        g.add(nm('columnSeatPlate', at(rbox(colW + 0.16, 0.05, colW + 0.16, M.steel, BEVEL_PRESET.steel), sx * halfSpan, beamTopY - 0.025, z)));
        // Pelat tutup ujung balok bogie sebagai dudukan bumper karet
        g.add(nm('railBufferPlate', at(rbox(0.04, beamH - 0.06, 0.36, M.darkSteel, BEVEL_PRESET.plate), sx * (beamLen / 2 + 0.02), beamBotY + beamH / 2, z)));
      }

      // 4 blok roda rel: 2 pelat pipi meruncing berujung bulat + bos bantalan + poros + roda berflens ganda
      for (const wx of wheelOffsets) {
        const cheekTopY = beamBotY - wheelRadius + 0.02;
        for (const cz of [-1, 1]) {
          const cheek = buildRoundedFork(0.56, 0.125, cheekTopY, cheekT, M.darkSteel);
          g.add(nm('railWheelHousing', at(cheek, wx, wheelRadius, z + cz * cheekOffsetZ)));

          const boss = cyl(0.085, 0.09, 0.04, M.castIron, 14);
          boss.rotation.x = Math.PI / 2;
          g.add(nm('axleBearingBoss', at(boss, wx, wheelRadius, z + cz * (cheekOffsetZ + cheekT / 2 + 0.015))));
        }
        const axle = cyl(0.048, 0.048, cheekOffsetZ * 2 + cheekT + 0.05, M.steel, 12);
        axle.rotation.x = Math.PI / 2;
        g.add(nm('wheelAxle', at(axle, wx, wheelRadius, z)));

        const w = buildRailWheel(wheelRadius, railWheelW, ++idx);
        w.position.set(wx, wheelRadius, z);
        g.add(w);
        wheels.push(w);
      }

      // Bumper karet kerucut membulat + kait tambat badai (storm anchor)
      for (const sx of [-1, 1]) {
        const bufBaseX = sx * (beamLen / 2 + 0.03);
        g.add(nm('railBuffer', at(buildRubberBuffer(sx), bufBaseX, beamBotY + beamH * 0.45, z)));
        g.add(
          nm(
            'stormAnchorLug',
            at(rbox(0.16, 0.22, 0.08, M.safetyYel, BEVEL_PRESET.steel), sx * (halfSpan - 0.1), beamBotY + 0.08, z + sz * 0.30)
          )
        );
      }
    }
  } else {
    // Mode statis: 4 pelat kaki baja + baut angkur + pedestal + 4 siku penguat (gusset) naik tepat ke y = undercarriageH
    const plateW = colW + 0.48;
    const plateH = 0.07;
    const pedH = undercarriageH - plateH;

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = sx * halfSpan;
        const cz = sz * halfSpan;
        g.add(nm('staticBasePlate', at(rbox(plateW, plateH, plateW, M.darkSteel, BEVEL_PRESET.steel), cx, plateH / 2, cz)));
        g.add(nm('staticPedestal', at(rbox(colW + 0.12, pedH, colW + 0.12, bodyMat, BEVEL_PRESET.structural), cx, plateH + pedH / 2, cz)));

        // 4 siku penguat segitiga (gusset plate) mengikat pedestal ke base plate
        const pedHalf = (colW + 0.12) / 2;
        for (const dir of [-1, 1]) {
          const gx = gussetPlate(0.16, 0.32, 0.03, M.darkSteel);
          if (dir < 0) gx.rotation.y = Math.PI;
          g.add(nm('pedestalGusset', at(gx, cx + dir * pedHalf, plateH, cz)));

          const gz = gussetPlate(0.16, 0.32, 0.03, M.darkSteel);
          gz.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
          g.add(nm('pedestalGusset', at(gz, cx, plateH, cz + dir * pedHalf)));
        }

        const bo = plateW / 2 - 0.1;
        for (const bx of [-1, 1]) {
          for (const bz of [-1, 1]) {
            g.add(at(createAnchorBolt(0.028, 0.07, M.steel, { name: 'anchorBolt' }), cx + bx * bo, plateH, cz + bz * bo));
          }
        }
      }
    }
  }

  return { group: g, wheels, wheelRadius };
}
