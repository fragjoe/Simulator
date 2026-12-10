// Skrip QC Playwright aset GP Pos Uji Sampel Truk / Grain Probe (grain-probe).
// Pemakaian: node tools/qc/qc-grain-probe.mjs [port]
// Menguji semua preset (standar, tiangSaja, ganda):
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, 0 Major faceting, deterministik (R-DET-01).
// 2. minY = 0 (±2 cm) dan Box3 cepat vs presisi ≤ 2 cm (statis & sepanjang demo).
// 3. Joint boomSlew, trolleyReach, probePlunge (parkir y ≥ 3,85 m), signalLight (merah/hijau).
// 4. Socket lengkap & bertipe (truckLane: truck_lane, samplePoint: grain_intake dinamis).
// 5. demo(t) berjalan mulus tanpa NaN dan vacuumHose kontinu.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5212);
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
  const dir = 'src/assets/alat/grain-probe';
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
      const { arcInfo } = await import('/src/core/helpers.js');
      const def = (await import('/src/assets/alat/grain-probe/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const statsOf = (root) => {
        let tris = 0, meshes = 0, nan = 0, zeroN = 0, majorFacet = 0;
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
          const checkArc = (info) => {
            if (info && info.stepDeg > 15 && info.chord > 0.06) majorFacet++;
          };
          if (o.userData?.mergedParts?.length) {
            for (const mp of o.userData.mergedParts) checkArc(mp.arc);
          } else {
            const ws = new THREE.Vector3();
            o.getWorldScale(ws);
            checkArc(arcInfo(g, Math.max(Math.abs(ws.x), Math.abs(ws.y), Math.abs(ws.z))));
          }
        });
        return { tris: Math.round(tris), meshes, nan, zeroN, majorFacet };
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
        if (st.majorFacet) fails.push(`majorFaceting=${st.majorFacet}`);
        if (st.tris > 120000) fails.push(`tris ${st.tris} > 120000`);
        if (st.meshes > 120) fails.push(`mesh ${st.meshes} > 120`);

        const a2 = def.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('geometri tidak deterministik');

        // Box3 & minY statis
        const m0 = measure(a.root);
        const size = m0.exact.getSize(new THREE.Vector3());
        if (Math.abs(m0.exact.min.y) > tol) fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ 0`);
        if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);

        // Sockets
        const needSockets = { truckLane: 'truck_lane', samplePoint: 'grain_intake' };
        for (const [sn, stype] of Object.entries(needSockets)) {
          const sock = a.sockets[sn];
          if (!sock) fails.push(`socket ${sn} hilang`);
          else if (sock.userData.socketType !== stype) fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
        }
        if (a.sockets.truckLane) {
          const wp = a.sockets.truckLane.getWorldPosition(new THREE.Vector3());
          if (Math.abs(wp.y) > 0.01) fails.push(`socket truckLane y=${wp.y.toFixed(3)} ≠ 0`);
          if (wp.z < 3.0) fails.push(`socket truckLane z=${wp.z.toFixed(2)} < 3.0`);
        }

        // Joints: boomSlew, trolleyReach, probePlunge, signalLight
        for (const jn of ['boomSlew', 'trolleyReach', 'probePlunge', 'signalLight']) {
          if (!a.joints[jn]) fails.push(`joint ${jn} hilang`);
        }

        // Cek probePlunge parkir >= 3.85 m dan tusuk turun penuh
        a.set('boomSlew', 0);
        a.set('trolleyReach', 3.20);
        a.set('probePlunge', 0);
        a.root.updateMatrixWorld(true);
        const spPark = a.sockets.samplePoint.getWorldPosition(new THREE.Vector3());
        if (spPark.y < 3.85) fails.push(`ujung probe parkir y=${spPark.y.toFixed(2)} < 3.85 m`);

        const plungeMin = a.joints.probePlunge.min;
        a.set('probePlunge', plungeMin);
        a.root.updateMatrixWorld(true);
        const spLow = a.sockets.samplePoint.getWorldPosition(new THREE.Vector3());
        if (Math.abs((spPark.y - spLow.y) - Math.abs(plungeMin)) > 0.02) {
          fails.push(`langkah probePlunge tidak sesuai (${(spPark.y - spLow.y).toFixed(2)} m)`);
        }

        // Cek boomSlew & trolleyReach menggerakkan samplePoint
        a.set('probePlunge', 0);
        a.set('boomSlew', 45);
        a.set('trolleyReach', a.joints.trolleyReach.max);
        a.root.updateMatrixWorld(true);
        const spSlew = a.sockets.samplePoint.getWorldPosition(new THREE.Vector3());
        if (Math.abs(spSlew.x) < 2.0) fails.push(`boomSlew 45° tidak memutar samplePoint (x=${spSlew.x.toFixed(2)})`);

        // Cek vacuumHose terpasang & tanpa NaN
        const hose = a.root.getObjectByName('vacuumHose');
        if (!hose || !hose.geometry?.attributes?.position?.count) fails.push('vacuumHose kosong/hilang');

        // Cek signalLight (0 merah, 1 hijau)
        const redLens = a.root.getObjectByName('signalRedLens');
        const greenLens = a.root.getObjectByName('signalGreenLens');
        a.set('signalLight', 0);
        if (!redLens || redLens.material.emissiveIntensity < 1.5) fails.push('signalLight=0 merah tidak menyala');
        if (!greenLens || greenLens.material.emissiveIntensity > 0.3) fails.push('signalLight=0 hijau masih menyala');
        a.set('signalLight', 1);
        if (greenLens.material.emissiveIntensity < 1.5) fails.push('signalLight=1 hijau tidak menyala');
        if (redLens.material.emissiveIntensity > 0.3) fails.push('signalLight=1 merah masih menyala');

        // Cek keberadaan pos grading sesuai preset
        const hasBoothObj = Boolean(a.root.getObjectByName('gradingBooth'));
        if (params.hasBooth && !hasBoothObj) fails.push('gradingBooth hilang padahal hasBooth=true');
        if (!params.hasBooth && hasBoothObj) fails.push('gradingBooth muncul padahal hasBooth=false');

        // demo(t) & Box3 sepanjang animasi
        let worstGap = m0.gap;
        let worstMinY = m0.exact.min.y;
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          a.demo(t);
          for (const jn of ['boomSlew', 'trolleyReach', 'probePlunge', 'signalLight']) {
            if (!Number.isFinite(a.get(jn))) fails.push(`demo ${jn} NaN pada t=${t}`);
          }
          const m = measure(a.root);
          if (m.gap > worstGap) worstGap = m.gap;
          if (Math.abs(m.exact.min.y) > Math.abs(worstMinY)) worstMinY = m.exact.min.y;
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
    console.log('=== QC GP Pos Uji Sampel Truk (Grain Probe) ===');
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
