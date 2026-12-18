// Skrip QC mendalam Browser Orca aset WH Gudang Logistik, Cross-Dock & Cold Store (logisticsWarehouse).
// Pemakaian: node tools/qc/aset/logistics-warehouse.mjs [port]
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;
const TOL = 0.02;

async function isReachable(url) {
  try { return (await fetch(url)).ok; } catch { return false; }
}
async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await isReachable(url)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

function checkDeterminismSource() {
  const dir = 'src/assets/simpan/logistics-warehouse';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8').split(/\r?\n/).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
    if (/\bMath\.random\s*\(/.test(text)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(text)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

async function run() {
  const srcIssues = checkDeterminismSource();
  let srv = null;
  if (!(await isReachable(URL))) {
    srv = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
    await waitForUrl(URL);
  }
  let browser;
  try {
    browser = await launchOrcaBrowser({ port: PORT });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    await page.goto(URL, { waitUntil: 'networkidle' });

    const results = await page.evaluate(async (tol) => {
      const THREE = await import('three');
      const def = (await import('/src/assets/simpan/logistics-warehouse/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const hashGeo = (root) => {
        let h = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i += 11) {
            h = (h * 31 + Math.round(p.getX(i) * 1000) + Math.round(p.getY(i) * 1000) * 3 + Math.round(p.getZ(i) * 1000) * 7) % 1000000007;
          }
        });
        return h;
      };

      for (const [label, pr] of Object.entries(def.presets)) {
        const params = { ...defaults, ...pr };
        const a = def.create(params);
        const fails = [];

        let tris = 0, meshes = 0, nan = 0, negScale = 0;
        a.root.updateMatrixWorld(true);
        a.root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          meshes++;
          const g = o.geometry;
          const pos = g.attributes.position;
          tris += g.index ? g.index.count / 3 : pos.count / 3;
          for (let i = 0; i < pos.count; i++) {
            if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) { nan++; break; }
          }
          if (o.matrixWorld.determinant() < -1e-6) negScale++;
        });
        if (nan) fails.push(`NaN=${nan}`);
        if (negScale) fails.push(`negScale=${negScale}`);
        if (meshes > 110) fails.push(`mesh ${meshes} > 110`);

        const a2 = def.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('tidak deterministik');

        const fast = new THREE.Box3().setFromObject(a.root);
        const exact = new THREE.Box3().setFromObject(a.root, true);
        const size = exact.getSize(new THREE.Vector3());
        const gap = exact.min.y - fast.min.y;
        if (Math.abs(exact.min.y) > tol) fails.push(`minY=${exact.min.y.toFixed(3)} ≠ 0`);
        if (gap > tol) fails.push(`boxGap=${gap.toFixed(3)} > ${tol}`);

        for (const sn of ['groundBase', 'dockBay1', 'dockBayCenter', 'powerIn']) {
          if (!a.sockets[sn]) fails.push(`socket ${sn} hilang`);
        }

        // Uji joint buka pintu kargo (sectional multi-panel), pintu personel, sinyal & kipas/turbin
        const leaf = a.root.getObjectByName('dockDoorLeaf');
        const y0 = leaf?.position.y ?? 0;
        a.set('doorOpen', 1);
        if (!leaf || leaf.position.y < y0 + 2.0) {
          fails.push(`doorOpen=1 tidak menaikkan pintu (y0=${y0.toFixed(2)}, y1=${leaf?.position.y?.toFixed(2)})`);
        }
        a.set('serviceDoor', 85);
        const pPiv = a.joints.serviceDoor?.pivots?.[0]?.obj;
        if (!pPiv || Math.abs(Math.abs(pPiv.rotation.y) - (85 * Math.PI) / 180) > 1e-3) {
          fails.push(`serviceDoor=85 tidak memutar pintu personel (rotY=${pPiv?.rotation.y})`);
        }
        a.set('dockSignal', 1);
        if (params.variant === 'coldStore') {
          a.set('chillerFan', 90);
          const pivs = a.joints.chillerFan?.pivots ?? [];
          if (pivs.length < 4) fails.push(`chillerFan pivots=${pivs.length} < 4`);
        } else if (params.variant === 'transitShed' || params.variant === 'transitShedMed') {
          a.set('turbineSpin', 90);
          const pivs = a.joints.turbineSpin?.pivots ?? [];
          if (pivs.length < 3) fails.push(`turbineSpin pivots=${pivs.length} < 3`);
        }
        // Cek anti-halang: tidak ada rainDownpipe di depan papan nama utama (warehouseSignDecal)
        const signDec = a.root.getObjectByName('warehouseSignDecal');
        if (signDec) {
          a.root.updateMatrixWorld(true);
          const sBox = new THREE.Box3().setFromObject(signDec, true);
          a.root.traverse((o) => {
            if (!o.isMesh || !o.userData?.mergedParts) return;
            for (const mp of o.userData.mergedParts) {
              if (mp.name !== 'rainDownpipe') continue;
              const pBox = mp.box.clone().applyMatrix4(o.matrixWorld);
              const overlapX = pBox.max.x > sBox.min.x - 0.1 && pBox.min.x < sBox.max.x + 0.1;
              const overlapZ = Math.abs((pBox.min.z + pBox.max.z) * 0.5 - (sBox.min.z + sBox.max.z) * 0.5) < 0.6;
              if (overlapX && overlapZ) fails.push(`rainDownpipe menghalangi papan nama di x=${((pBox.min.x + pBox.max.x) * 0.5).toFixed(2)}`);
            }
          });
        }
        // Cek anti-halang: tidak ada interiorSteelColumn di depan bukaan pintu roll-up (uji semua dock count!)
        const doorLeafBoxes = [];
        a.root.updateMatrixWorld(true);
        a.root.traverse((o) => {
          if (o.name === 'dockDoorLeaf') doorLeafBoxes.push(new THREE.Box3().setFromObject(o, true));
        });
        a.root.traverse((o) => {
          if (!o.isMesh || !o.userData?.mergedParts) return;
          for (const mp of o.userData.mergedParts) {
            if (mp.name !== 'interiorSteelColumn') continue;
            const cBox = mp.box.clone().applyMatrix4(o.matrixWorld);
            for (const dBox of doorLeafBoxes) {
              const overlapX = cBox.max.x > dBox.min.x - 0.05 && cBox.min.x < dBox.max.x + 0.05;
              const overlapZ = Math.abs((cBox.min.z + cBox.max.z) * 0.5 - (dBox.min.z + dBox.max.z) * 0.5) < 1.0;
              if (overlapX && overlapZ) fails.push(`interiorSteelColumn menghalangi pintu di x=${((cBox.min.x + cBox.max.x) * 0.5).toFixed(2)}`);
            }
          }
        });
        a.resetPose();

        // Uji demo(t)
        let worstGap = gap;
        for (let i = 0; i <= 10; i++) {
          a.demo(i / 10);
          a.root.updateMatrixWorld(true);
          const f = new THREE.Box3().setFromObject(a.root);
          const e = new THREE.Box3().setFromObject(a.root, true);
          worstGap = Math.max(worstGap, e.min.y - f.min.y);
          if (Math.abs(e.min.y) > tol) fails.push(`demo t=${i / 10} minY=${e.min.y.toFixed(3)} ≠ 0`);
        }
        if (worstGap > tol) fails.push(`demo boxGap=${worstGap.toFixed(3)} > ${tol}`);

        out.push({
          label,
          tris: Math.round(tris),
          meshes,
          size: `${size.x.toFixed(1)}×${size.y.toFixed(1)}×${size.z.toFixed(1)} m`,
          minY: +exact.min.y.toFixed(3),
          gap: +worstGap.toFixed(3),
          fails,
        });
      }

      // Sweep jumlah dock 2..8 (hub/crossDock/coldStore) & 2..6 (transitShed) untuk pastikan 0 kolom menghalangi pintu
      const sweepFails = [];
      for (const [vName, maxD] of [['hub', 8], ['crossDock', 8], ['coldStore', 8], ['transitShed', 6]]) {
        for (let d = 2; d <= maxD; d++) {
          const a = def.create({ ...defaults, variant: vName, docks: d });
          a.root.updateMatrixWorld(true);
          const dBoxes = [];
          a.root.traverse((o) => { if (o.name === 'dockDoorLeaf') dBoxes.push(new THREE.Box3().setFromObject(o, true)); });
          a.root.traverse((o) => {
            if (!o.isMesh || !o.userData?.mergedParts) return;
            for (const mp of o.userData.mergedParts) {
              if (mp.name !== 'interiorSteelColumn') continue;
              const cBox = mp.box.clone().applyMatrix4(o.matrixWorld);
              for (const db of dBoxes) {
                const ox = cBox.max.x > db.min.x - 0.05 && cBox.min.x < db.max.x + 0.05;
                const oz = Math.abs((cBox.min.z + cBox.max.z) * 0.5 - (db.min.z + db.max.z) * 0.5) < 1.0;
                if (ox && oz) sweepFails.push(`${vName} docks=${d}: kolom menghalangi pintu di x=${((cBox.min.x + cBox.max.x) * 0.5).toFixed(2)}`);
              }
            }
          });
        }
      }
      if (sweepFails.length) out[0].fails.push(...sweepFails);
      return out;
    }, TOL);

    let failCount = srcIssues.length + errors.length;
    console.log('=== QC WH Gudang Logistik, Cross-Dock & Cold Store ===');
    for (const r of results) {
      console.log(`• ${r.label} | tris ${r.tris}, mesh ${r.meshes} | ${r.size} | minY ${r.minY} | gap ${r.gap} m`);
      if (r.fails.length) {
        failCount += r.fails.length;
        for (const f of r.fails) console.log(`  ✗ ${f}`);
      } else console.log('  ✓ lulus');
    }
    if (srcIssues.length) console.log(`✗ sumber: ${srcIssues.join(', ')}`);
    if (errors.length) console.log(`✗ browser: ${errors.join(', ')}`);
    console.log(`\nHASIL: ${failCount === 0 ? 'LULUS 100%' : `${failCount} masalah`} (${results.length} preset)`);
    process.exitCode = failCount ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    if (srv) srv.kill();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
