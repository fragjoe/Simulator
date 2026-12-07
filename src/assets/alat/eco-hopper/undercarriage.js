// Submodul rangka bawah & sistem kaki Eco-Hopper (ban karet kembar, roda rel, atau statis).
// Semua dimensi diturunkan dari dim (R-SCALE-01); alas tepat menyentuh y = 0; 0 tembus roda (R-COLL-01).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, at, nm, pivot } from '../../../core/helpers.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';

// Satu rakitan roda ban pneumatik (sumbu putar Z, menyentuh y = 0 saat pusat di y = r).
function buildTyreWheel(r, width, idx) {
  const g = pivot(`tyreWheel_${idx}`, 0, 0, 0);
  const tyre = cyl(r, r, width, M.rubber, 24);
  tyre.rotation.x = Math.PI / 2;
  g.add(nm('tyreTread', tyre));

  const rim = cyl(r * 0.54, r * 0.54, width + 0.018, M.steel, 16);
  rim.rotation.x = Math.PI / 2;
  g.add(nm('wheelRim', rim));

  const hub = cyl(r * 0.22, r * 0.22, width + 0.05, M.darkSteel, 12);
  hub.rotation.x = Math.PI / 2;
  g.add(nm('wheelHub', hub));

  // Penanda putaran di velg agar rotasi roda terlihat jelas saat travel
  const spoke = rbox(r * 0.84, 0.04, width + 0.035, M.darkSteel, { bevel: 0.006, seg: 1 });
  g.add(nm('wheelLug', spoke));
  return g;
}

// Satu rakitan roda rel baja berflens (sumbu putar Z, titik terendah tepat di y = 0).
function buildRailWheel(r, width, idx) {
  const g = pivot(`railWheel_${idx}`, 0, 0, 0);
  const flangeR = r;
  const treadR = r - 0.025;
  const tread = cyl(treadR, treadR, width, M.steel, 24);
  tread.rotation.x = Math.PI / 2;
  g.add(nm('railWheelTread', tread));

  for (const sz of [-1, 1]) {
    const fl = cyl(flangeR, flangeR, 0.032, M.darkSteel, 24);
    fl.rotation.x = Math.PI / 2;
    fl.position.z = sz * (width / 2 - 0.016);
    g.add(nm('railWheelFlange', fl));
  }

  const hub = cyl(r * 0.34, r * 0.34, width + 0.05, M.darkSteel, 12);
  hub.rotation.x = Math.PI / 2;
  g.add(nm('railWheelHub', hub));

  const lug = rbox(r * 1.1, 0.035, width + 0.04, M.steel, { bevel: 0.006, seg: 1 });
  g.add(nm('railWheelSpoke', lug));
  return g;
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
    const forkT = 0.06;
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
      g.add(nm('bogieTieBeam', at(rbox(tieLen, 0.18, 0.30, M.darkSteel, { bevel: 0.012, seg: 1 }), 0, bogieBotY + 0.12, z)));

      for (const sx of [-1, 1]) {
        const cx = sx * halfSpan;

        // Kepala bogie sudut (di atas puncak ban: y = 1,02..1,25 m)
        g.add(nm('bogieBeam', at(rbox(bogieLen, bogieH, 0.56, M.darkSteel, { bevel: 0.015, seg: 1 }), cx, bogieBotY + bogieH / 2, z)));

        // Cincin putar kemudi (steering turntable) + pelat duduk kolom di atas kepala bogie
        g.add(nm('steeringTurntable', at(cyl(0.32, 0.34, 0.06, M.steel, 18), cx, bogieTopY - 0.03, z)));
        g.add(nm('columnSeatPlate', at(rbox(colW + 0.14, 0.04, colW + 0.14, M.steel, { bevel: 0.01, seg: 1 }), cx, bogieTopY - 0.02, z)));

        // 2 ban kembar per sudut + garpu samping terbuka di ±Z (ruang tengah ban 100% kosong!)
        for (const dx of wheelLocalXs) {
          const wx = cx + dx;
          const forkH = bogieBotY - (wheelRadius - 0.08);
          for (const fz of [-1, 1]) {
            g.add(
              nm(
                'axleBracket',
                at(
                  rbox(0.24, forkH, forkT, bodyMat, { bevel: 0.008, seg: 1 }),
                  wx,
                  wheelRadius - 0.08 + forkH / 2,
                  z + fz * forkOffsetZ
                )
              )
            );
          }
          // Batang poros melewati lubang hub ban menghubungkan kedua garpu samping
          const axle = cyl(0.055, 0.055, forkOffsetZ * 2 + forkT, M.steel, 10);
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

      // Balok bogie rel atas (sepenuhnya di atas y = 0,80 m → 0 tembus roda!)
      g.add(nm('railBogieBeam', at(rbox(beamLen, beamH, 0.52, bodyMat, { bevel: 0.015, seg: 1 }), 0, beamBotY + beamH / 2, z)));

      // Pelat duduk kolom di puncak balok bogie
      for (const sx of [-1, 1]) {
        g.add(nm('columnSeatPlate', at(rbox(colW + 0.16, 0.05, colW + 0.16, M.steel, { bevel: 0.01, seg: 1 }), sx * halfSpan, beamTopY - 0.025, z)));
      }

      // 4 blok roda rel: 2 pelat pipi samping terbuka bawah + poros + roda berflens
      for (const wx of wheelOffsets) {
        const cheekH = beamBotY - (wheelRadius - 0.08);
        for (const cz of [-1, 1]) {
          g.add(
            nm(
              'railWheelHousing',
              at(
                rbox(0.56, cheekH, cheekT, M.darkSteel, { bevel: 0.01, seg: 1 }),
                wx,
                wheelRadius - 0.08 + cheekH / 2,
                z + cz * cheekOffsetZ
              )
            )
          );
        }
        const axle = cyl(0.05, 0.05, cheekOffsetZ * 2 + cheekT, M.steel, 10);
        axle.rotation.x = Math.PI / 2;
        g.add(nm('wheelAxle', at(axle, wx, wheelRadius, z)));

        const w = buildRailWheel(wheelRadius, railWheelW, ++idx);
        w.position.set(wx, wheelRadius, z);
        g.add(w);
        wheels.push(w);
      }

      // Bumper karet ujung + kait tambat badai (storm anchor)
      for (const sx of [-1, 1]) {
        const endX = sx * (beamLen / 2 + 0.09);
        g.add(nm('railBuffer', at(rbox(0.18, 0.24, 0.28, M.rubber, { bevel: 0.02, seg: 1 }), endX, beamBotY + beamH * 0.45, z)));
        g.add(
          nm(
            'stormAnchorLug',
            at(rbox(0.16, 0.22, 0.08, M.safetyYel, { bevel: 0.01, seg: 1 }), sx * (halfSpan - 0.1), beamBotY + 0.08, z + sz * 0.30)
          )
        );
      }
    }
  } else {
    // Mode statis: 4 pelat kaki baja + 4 baut angkur + pedestal naik tepat ke y = undercarriageH (1,25 m)
    const plateW = colW + 0.44;
    const plateH = 0.07;
    const pedH = undercarriageH - plateH;

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = sx * halfSpan;
        const cz = sz * halfSpan;
        g.add(nm('staticBasePlate', at(rbox(plateW, plateH, plateW, M.darkSteel, { bevel: 0.012, seg: 1 }), cx, plateH / 2, cz)));
        g.add(nm('staticPedestal', at(rbox(colW + 0.12, pedH, colW + 0.12, bodyMat, { bevel: 0.015, seg: 1 }), cx, plateH + pedH / 2, cz)));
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
