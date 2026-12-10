// Skrip QC Playwright aset X Menara Transfer Conveyor (transfer-tower).
// Pemakaian: node tools/qc/qc-transfer-tower.mjs [port]
// Menguji semua preset:
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, deterministik (R-DET-01).
// 2. minY = 0 (±2 cm) dan Box3 cepat vs presisi ≤ 2 cm (statis & sepanjang demo).
// 3. Joint diverterFlap (0..1) & serviceDoor (0..105°) bekerja sesuai rentang.
// 4. Socket lengkap & bertipe (inletTop, inletSide, outletBottom di y=1,20 m, outletSide).
// 5. demo(t) berjalan mulus tanpa NaN dan loop (t=0 ≈ t=1).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5201);
const URL = `http://127.0.0.1:${PORT}/`;
const TOL = 0.02;

async function isReachable(url) {
  try {
    const r = await fetch(url);
    return r.ok;
  } catch {
    return false;
  }
}

async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await isReachable(url)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({
        ...(channel ? { channel } : {}),
        headless: true,
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
      });
    } catch { /* coba berikutnya */ }
  }
  throw new Error('Tidak dapat meluncurkan Chromium Playwright');
}

function checkDeterminismSource() {
  const dir = 'src/assets/angkut/transfer-tower';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8')
      .split(/\r?\n/)
      .map((l) => l.replace(/\/\/.*$/, ''))
      .join('\n');
    if (/\bMath\.random\s*\(/.test(text)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(text)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

async function run() {
  const srcIssues = checkDeterminismSource();
  let srv = null;
  if (!(await isReachable(URL))) {
    srv = spawn('python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
    await waitForUrl(URL);
  }
  let browser;
  try {
    browser = await launchBrowser();
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(URL, { waitUntil: 'networkidle' });

    const results = await page.evaluate(async (tol) => {
      const THREE = await import('three');
      const def = (await import('/src/assets/angkut/transfer-tower/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const statsOf = (root) => {
        let tris = 0, meshes = 0, nan = 0, zeroN = 0;
        root.traverse((o) => {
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
        });
        return { tris: Math.round(tris), meshes, nan, zeroN };
      };

      const hashGeo = (root) => {
        let h = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i += 7) {
            h = (h * 31 + Math.round(p.getX(i) * 1000) + Math.round(p.getY(i) * 1000) * 3 + Math.round(p.getZ(i) * 1000) * 7) % 1000000007;
          }
        });
        return h;
      };

      const measure = (root) => {
        root.updateMatrixWorld(true);
        const fast = new THREE.Box3().setFromObject(root);
        const exact = new THREE.Box3().setFromObject(root, true);
        return { fast, exact, gap: exact.min.y - fast.min.y };
      };

      for (const [label, pr] of Object.entries(def.presets)) {
        const params = { ...defaults, ...pr };
        const a = def.create(params);
        const fails = [];

        const st = statsOf(a.root);
        if (st.nan) fails.push(`NaN=${st.nan}`);
        if (st.zeroN) fails.push(`zeroNormal=${st.zeroN}`);
        if (st.tris > 120000) fails.push(`tris ${st.tris} > 120000`);
        if (st.meshes > 120) fails.push(`mesh ${st.meshes} > 120`);

        const a2 = def.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('geometri tidak deterministik');

        // Box3 & minY statis
        const m0 = measure(a.root);
        const size = m0.exact.getSize(new THREE.Vector3());
        if (Math.abs(m0.exact.min.y) > tol) fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ 0`);
        if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);

        // Socket
        const needSockets = {
          inletTop: 'grain_intake',
          inletSide: 'conveyor_link',
          outletBottom: 'grain_drop',
          outletSide: 'conveyor_link',
        };
        for (const [sn, stype] of Object.entries(needSockets)) {
          const sock = a.sockets[sn];
          if (!sock) fails.push(`socket ${sn} hilang`);
          else if (sock.userData.socketType !== stype) fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
        }
        if (a.sockets.outletBottom) {
          const wp = a.sockets.outletBottom.getWorldPosition(new THREE.Vector3());
          if (Math.abs(wp.y - 1.2) > 0.02) fails.push(`outletBottom y=${wp.y.toFixed(3)} ≠ 1.20`);
        }

        // Joint diverterFlap (0..1)
        const flapPivot = a.root.getObjectByName('diverterPivot');
        const actRod = a.root.getObjectByName('actuatorRod');
        if (!flapPivot || !actRod) {
          fails.push('diverterPivot atau actuatorRod tidak ditemukan');
        } else {
          a.set('diverterFlap', 0);
          const rot0 = flapPivot.rotation.z;
          const rod0 = actRod.position.y;
          a.set('diverterFlap', 1);
          const rot1 = flapPivot.rotation.z;
          const rod1 = actRod.position.y;
          if (Math.abs(rot1 - rot0) < 0.8) fails.push(`diverterFlap tidak berputar cukup (${rot0.toFixed(2)}→${rot1.toFixed(2)} rad)`);
          if (rod1 <= rod0 + 0.1) fails.push(`actuatorRod tidak naik (${rod0.toFixed(2)}→${rod1.toFixed(2)})`);
          a.set('diverterFlap', 0);
        }

        // Joint serviceDoor (0..105°)
        const doorPivot = a.root.getObjectByName('serviceDoorPivot');
        if (!doorPivot) {
          fails.push('serviceDoorPivot tidak ditemukan');
        } else {
          a.set('serviceDoor', 0);
          const d0 = doorPivot.rotation.y;
          a.set('serviceDoor', 105);
          const d1 = doorPivot.rotation.y;
          if (Math.abs(d1 - d0) < 1.5) fails.push(`serviceDoor tidak membuka penuh (${d0.toFixed(2)}→${d1.toFixed(2)} rad)`);
          a.set('serviceDoor', 0);
        }

        // demo(t) & Box3 sepanjang animasi
        let worstGap = m0.gap;
        let worstMinY = m0.exact.min.y;
        a.demo(0);
        const j0 = { flap: a.get('diverterFlap'), door: a.get('serviceDoor') };
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          a.demo(t);
          if (!Number.isFinite(a.get('diverterFlap')) || !Number.isFinite(a.get('serviceDoor'))) {
            fails.push(`demo NaN pada t=${t}`);
            break;
          }
          const m = measure(a.root);
          if (m.gap > worstGap) worstGap = m.gap;
          if (Math.abs(m.exact.min.y) > Math.abs(worstMinY)) worstMinY = m.exact.min.y;
        }
        const j1 = { flap: a.get('diverterFlap'), door: a.get('serviceDoor') };
        if (Math.abs(j0.flap - j1.flap) > 1e-4 || Math.abs(j0.door - j1.door) > 1e-4) {
          fails.push(`demo tidak loop (flap ${j0.flap}→${j1.flap}, door ${j0.door}→${j1.door})`);
        }
        if (worstGap > tol) fails.push(`selisih Box3 demo ${worstGap.toFixed(3)} > ${tol}`);
        if (Math.abs(worstMinY) > tol) fails.push(`minY demo ${worstMinY.toFixed(3)} ≠ 0`);

        out.push({
          label,
          stats: st,
          size: { x: +size.x.toFixed(2), y: +size.y.toFixed(2), z: +size.z.toFixed(2) },
          minY: +worstMinY.toFixed(3),
          boxGap: +worstGap.toFixed(3),
          fails,
        });
      }
      return out;
    }, TOL);

    let failCount = srcIssues.length + errors.length;
    console.log('=== QC X Menara Transfer Conveyor ===');
    for (const r of results) {
      console.log(`• ${r.label} | tris ${r.stats.tris}, mesh ${r.stats.meshes} | ukuran ${r.size.x}×${r.size.y}×${r.size.z} m | minY ${r.minY} | gap Box3 ${r.boxGap} m`);
      if (r.fails.length) {
        failCount += r.fails.length;
        for (const f of r.fails) console.log(`  ✗ ${f}`);
      } else {
        console.log('  ✓ lulus');
      }
    }
    if (srcIssues.length) console.log(`✗ sumber: ${srcIssues.join(', ')}`);
    if (errors.length) console.log(`✗ error browser:\n  ${errors.slice(0, 10).join('\n  ')}`);
    console.log(`\nHASIL: ${failCount === 0 ? 'LULUS 100%' : `${failCount} masalah`} (${results.length} preset)`);
    process.exitCode = failCount ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    if (srv) srv.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
