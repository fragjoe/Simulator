// Approach datar + ramp beton di kedua ujung dek (tipe above-ground / pitless).
// 📐 Panduan Mettler Toledo: approach = 2 × lebar dek; kemiringan ramp nyaman ≤ 5 %.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, extrude, at, nm, BEVEL_PRESET } from '../../../core/helpers.js';

// Tinggi permukaan jalan (approach/ramp/dek) pada posisi x — dipakai truk contoh & QC.
export const RAMP_TIP_H = 0.03; // ❓ bibir ujung ramp 3 cm agar beton tidak setipis kertas

export function surfaceHeightAt(spec, x) {
  const ax = Math.abs(x);
  const edge = spec.deckLen / 2 + spec.approachGap + spec.approachLen;
  if (ax <= edge) return spec.deckTop;
  const u = (ax - edge) / spec.rampLen;
  if (u > 1) return 0;
  return spec.deckTop + (RAMP_TIP_H - spec.deckTop) * u;
}

export function buildApproaches(root, spec, mats, addRailRun) {
  const g = new THREE.Group();
  g.name = 'approachSet';
  root.add(g);
  const top = spec.deckTop;
  const aW = spec.approachWidth;
  const tipH = RAMP_TIP_H;

  for (const s of [-1, 1]) {
    const end = new THREE.Group();
    end.name = s < 0 ? 'approachEntry' : 'approachExit';
    g.add(end);
    const x0 = spec.deckLen / 2 + spec.approachGap; // mulai approach (sisi dek)

    // Profil samping (bidang XY), x keluar dari dek searah tanda s, diekstrusi sepanjang lebar (Z).
    // ExtrudeGeometry menormalkan arah putar bentuk sendiri, jadi profil cermin (s < 0) tetap bernormal keluar.
    const sh = new THREE.Shape();
    const P = (x, y) => [s * (x0 + x), y];
    sh.moveTo(...P(0, 0));
    sh.lineTo(...P(0, top));
    sh.lineTo(...P(spec.approachLen, top));
    sh.lineTo(...P(spec.approachLen + spec.rampLen, tipH));
    sh.lineTo(...P(spec.approachLen + spec.rampLen, 0));
    sh.closePath();
    const ramp = extrude(sh, aW, M.concrete, { bevel: 0.01 });
    ramp.name = 'approachRamp';
    ramp.position.set(0, 0, -aW / 2);
    end.add(ramp);

    // Siku baja (approach coping) di tepi pertemuan dengan dek
    // 📐 Rice Lake: approach coping hingga 14 ft
    end.add(nm('approachCoping', at(rbox(0.08, 0.08, aW, M.darkSteel, BEVEL_PRESET.plate), s * (x0 + 0.04), top - 0.04 + 0.001, 0)));
    // Pelat ujung lepasan (end cleanout tread plate) di bibir approach
    end.add(nm('endCleanoutPlate', at(rbox(0.5, 0.006, spec.deckWidth - 0.1, mats.tread, { bevel: 0.002, seg: 1 }), s * (x0 + 0.35), top + 0.003, 0)));

    // Garis tepi kuning di approach & ramp (marka cat, rata permukaan)
    const lineW = 0.12;
    for (const sz of [-1, 1]) {
      const z = sz * (aW / 2 - lineW / 2 - 0.05);
      end.add(nm('approachEdgeLine', at(rbox(spec.approachLen - 0.1, 0.004, lineW, mats.lineYellow, { bevel: 0 }), s * (x0 + spec.approachLen / 2), top + 0.002, z)));
      const rl = Math.hypot(spec.rampLen, top - tipH);
      const rline = rbox(rl, 0.004, lineW, mats.lineYellow, { bevel: 0 });
      rline.rotation.z = -s * Math.atan2(top - tipH, spec.rampLen);
      end.add(nm('rampEdgeLine', at(rline, s * (x0 + spec.approachLen + spec.rampLen / 2), (top + tipH) / 2 + 0.002, z)));
    }
    // Garis henti putih melintang di awal ramp naik (marka antre)
    end.add(nm('rampStopLine', at(rbox(0.3, 0.004, aW - 0.3, mats.lineWhite, { bevel: 0 }), s * (x0 + spec.approachLen + spec.rampLen + 1.5), 0.004, 0)));

    // Pagar pemandu di approach (opsi pabrikan "approach guiderails")
    const ra = x0 + 0.25;
    const rb = x0 + spec.approachLen - spec.railApproachStop;
    addRailRun(s < 0 ? -rb : ra, s < 0 ? -ra : rb, top, end, 'approachGuideRail');
  }
  return g;
}
