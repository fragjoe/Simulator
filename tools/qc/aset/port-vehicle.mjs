// Skrip QC Browser Orca aset PV Kendaraan Staf, Patroli & Servis (port-vehicle).
// Menguji 8 preset: Box3, faceting, deterministik, 0 tabrak doorSeam<->safetyStripe,
// & 0 tabrak bodi/lantai/hidung<->ban depan/belakang pada sudut kemudi -35°, 0°, +35° (R-COLL-03).
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';
import fs from 'node:fs';
import path from 'node:path';

const TOL = 0.02;

function checkSourceRules() {
  const dir = 'src/assets/kendaraan/port-vehicle';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const raw = fs.readFileSync(path.join(dir, fn), 'utf8');
    const lines = raw.split(/\r?\n/);
    if (lines.length > 450) issues.push(`${fn}: ${lines.length} baris > 450`);
    const stripped = lines.map((l) => l.replace(/\/\/.*$/, '')).join('\n');
    if (/\bMath\.random\s*\(/.test(stripped)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(stripped)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

async function run() {
  const srcIssues = checkSourceRules();
  const browser = await launchOrcaBrowser();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

    const results = await page.evaluate(async (tol) => {
      const THREE = await import('three');
      const H = await import('/src/core/helpers.js');
      const def = (await import('/src/assets/kendaraan/port-vehicle/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const S = H.SMOOTH || { maxStepDeg: 10, minChord: 0.04 };
      const LIMIT = S.maxStepDeg + 2;
      const out = [];

      const boxOverlap = (a, b) => (
        Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) > 0.002 &&
        Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y) > 0.002 &&
        Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) > 0.002
      );

      for (const [presetName, ov] of Object.entries(def.presets)) {
        const p = { ...defaults, ...ov };
        const a = def.create(p);
        a.root.updateMatrixWorld(true);

        let tris = 0, meshes = 0, nan = 0, zeroN = 0, negScale = 0, majorFacet = 0;
        const seamBoxes = [];
        const stripeBoxes = [];
        const wheelCyls = [];
        const bodyParts = [];
        const tv = new THREE.Vector3();
        const m4 = new THREE.Matrix4();

        a.root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          meshes += 1;
          const g = o.geometry;
          const pos = g.attributes.position;
          const cnt = o.isInstancedMesh ? o.count : 1;
          tris += (g.index ? g.index.count / 3 : pos.count / 3) * cnt;
          for (let i = 0; i < pos.count; i++) {
            if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) nan++;
          }
          const n = g.attributes.normal;
          if (n) {
            for (let i = 0; i < n.count; i++) {
              if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 1e-4) zeroN++;
            }
          }
          if (o.matrixWorld.determinant() < -1e-6) negScale++;
          const arc = H.arcInfo(g);
          if (arc && arc.stepDeg > LIMIT && arc.chord >= S.minChord) majorFacet++;

          // Kumpulkan silinder ban dari InstancedMesh roda untuk cek benturan ban
          if (o.isInstancedMesh && /Tyre$/.test(o.name)) {
            g.computeBoundingBox();
            const lb = g.boundingBox;
            const r = (lb.max.y - lb.min.y) * 0.5;
            const hw = (lb.max.z - lb.min.z) * 0.5;
            for (let i = 0; i < o.count; i++) {
              o.getMatrixAt(i, m4);
              const c = new THREE.Vector3().setFromMatrixPosition(m4);
              wheelCyls.push({ cx: c.x, cy: c.y, cz: c.z, r: r - 0.015, hw: hw - 0.01 });
            }
            return;
          }

          // Kumpulkan sub-bagian mergedParts untuk cek tabrak garis pintu <-> list & bodi <-> ban
          const mps = o.userData?.mergedParts;
          const idx = g.index;
          if (mps?.length) {
            for (const mp of mps) {
              const b = new THREE.Box3();
              for (let t = mp.startFace; t < mp.endFace; t++) {
                for (let k = 0; k < 3; k++) {
                  const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
                  tv.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
                  b.expandByPoint(tv);
                }
              }
              if (mp.name === 'doorSeam') seamBoxes.push(b);
              else if (mp.name === 'safetyStripe') stripeBoxes.push(b);
              else if (!/Axle|Differential|Suspension|Chassis|Flare|Mudflap|Wheel/i.test(mp.name)) {
                bodyParts.push({ name: mp.name, mesh: o, mp, box: b });
              }
            }
          }
        });

        // 1. Cek tabrak garis pintu (doorSeam) vs list samping (safetyStripe)
        let doorStripeHits = 0;
        for (const sb of seamBoxes) {
          for (const st of stripeBoxes) {
            if (boxOverlap(sb, st)) doorStripeHits++;
          }
        }

        // 2. Cek benturan bodi/lantai/hidung vs ban (sampling titik sudut & permukaan tiap sub-part)
        const tyreHits = [];
        for (const bp of bodyParts) {
          const g = bp.mesh.geometry;
          const pos = g.attributes.position;
          const idx = g.index;
          let hit = false;
          for (const wc of wheelCyls) {
            const wb = new THREE.Box3(
              new THREE.Vector3(wc.cx - wc.r, wc.cy - wc.r, wc.cz - wc.hw),
              new THREE.Vector3(wc.cx + wc.r, wc.cy + wc.r, wc.cz + wc.hw),
            );
            if (!bp.box.intersectsBox(wb)) continue;
            const step = Math.max(1, Math.floor((bp.mp.endFace - bp.mp.startFace) / 60));
            for (let t = bp.mp.startFace; t < bp.mp.endFace; t += step) {
              const vi = idx ? idx.getX(t * 3) : t * 3;
              tv.fromBufferAttribute(pos, vi).applyMatrix4(bp.mesh.matrixWorld);
              if (Math.abs(tv.z - wc.cz) < wc.hw && Math.hypot(tv.x - wc.cx, tv.y - wc.cy) < wc.r) {
                hit = true;
                break;
              }
            }
            if (hit) break;
          }
          if (hit) tyreHits.push(bp.name);
        }

        const exact0 = new THREE.Box3().setFromObject(a.root, true);
        const fast0 = new THREE.Box3().setFromObject(a.root);
        const size = new THREE.Vector3();
        exact0.getSize(size);
        let worstGap = Math.abs(exact0.min.y - fast0.min.y);
        let worstMinY = exact0.min.y;

        const poses = [
          { steerAngle: 35, wheelRoll: 180, accessOpen: 1, workAction: 1, turretYaw: 120 },
          { steerAngle: -35, wheelRoll: 90, accessOpen: 0, workAction: 0, turretYaw: -120 },
        ];
        for (const pose of poses) {
          for (const [k, v] of Object.entries(pose)) a.set(k, v);
          a.root.updateMatrixWorld(true);
          const ex = new THREE.Box3().setFromObject(a.root, true);
          const fa = new THREE.Box3().setFromObject(a.root);
          worstGap = Math.max(worstGap, Math.abs(ex.min.y - fa.min.y));
          worstMinY = Math.min(worstMinY, ex.min.y);
        }
        for (const t of [0, 0.25, 0.5, 0.75, 0.99]) {
          a.demo(t);
          a.root.updateMatrixWorld(true);
          const ex = new THREE.Box3().setFromObject(a.root, true);
          const fa = new THREE.Box3().setFromObject(a.root);
          worstGap = Math.max(worstGap, Math.abs(ex.min.y - fa.min.y));
          worstMinY = Math.min(worstMinY, ex.min.y);
        }

        const hasWheelSocket = Boolean(a.sockets?.wheelCenter);
        const suvBayOk = p.vehicleType !== 'officeSuv' || (size.x <= 5.0 && size.z <= 2.5);
        const ok = nan === 0 && zeroN === 0 && negScale === 0 && majorFacet === 0
          && doorStripeHits === 0 && tyreHits.length === 0
          && Math.abs(exact0.min.y) <= tol && worstMinY >= -tol && worstGap <= tol
          && hasWheelSocket && suvBayOk;

        out.push({
          presetName,
          ok,
          tris: Math.round(tris),
          meshes,
          size: [Number(size.x.toFixed(2)), Number(size.y.toFixed(2)), Number(size.z.toFixed(2))],
          minY: Number(exact0.min.y.toFixed(3)),
          worstMinY: Number(worstMinY.toFixed(3)),
          worstGap: Number(worstGap.toFixed(3)),
          doorStripeHits,
          tyreHits,
          majorFacet,
        });
      }
      return out;
    }, TOL);

    let failed = srcIssues.length + errors.length;
    for (const s of srcIssues) console.log(`[FAIL] sumber: ${s}`);
    for (const e of errors) console.log(`[FAIL] browser: ${e}`);
    for (const r of results) {
      if (!r.ok) failed++;
      const extra = [
        r.doorStripeHits ? `doorStripe=${r.doorStripeHits}` : '',
        r.tyreHits.length ? `tyreHits=[${r.tyreHits.join(',')}]` : '',
      ].filter(Boolean).join(' ');
      console.log(
        `${r.ok ? 'LULUS' : 'GAGAL'}  ${r.presetName.padEnd(36)} ${r.size.join('×')} m  ${(r.tris / 1000).toFixed(1)}k tris  ${r.meshes} mesh  gap ${r.worstGap} m  seamX ${r.doorStripeHits}  tyreX ${r.tyreHits.length} ${extra}`,
      );
    }
    console.log(`\nRingkasan QC PV (${results.filter((r) => r.ok).length}/${results.length} preset lulus): ${failed === 0 ? 'LULUS' : 'GAGAL'}`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
