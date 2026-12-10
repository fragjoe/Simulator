// Skrip QC Playwright aset BU Mobile Bagging Unit (bagging-unit).
// Pemakaian: node tools/qc/qc-bagging-unit.mjs [port]
// Menguji semua 3 preset (Compac M140, Compac XL 120, Mode Transport):
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, deterministik (R-DET-01), <= 450 baris/file.
// 2. Anggaran kelas Sedang (<= 50.000 tris, <= 100 mesh), 0 faceting Major (R-SMOOTH-01).
// 3. minY = 0 (±2 cm) dan Box3 cepat vs presisi <= 2 cm (statis & sepanjang demo).
// 4. Semua 6 joint (outriggerDeploy, sideCanopy, conveyorExtend, beltRun, hopperGate, travel) berfungsi mulus.
// 5. Semua 4 socket (hopperIntake, bagOutLeft, bagOutRight, groundContact) lengkap, bertipe, & dinamis.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5217);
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

function checkSourceRules() {
  const dir = 'src/assets/alat/bagging-unit';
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
      const H = await import('/src/core/helpers.js');
      const def = (await import('/src/assets/alat/bagging-unit/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];
      const S = H.SMOOTH || { maxStepDeg: 10, minChord: 0.04 };
      const LIMIT = S.maxStepDeg + 2;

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
          const checkArc = (arc) => {
            if (arc && arc.stepDeg > LIMIT && arc.chord >= S.minChord) majorFacet++;
          };
          if (o.userData?.mergedParts) {
            for (const p of o.userData.mergedParts) checkArc(p.arc);
          } else {
            const ws = new THREE.Vector3();
            o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), ws);
            checkArc(H.arcInfo(g, Math.max(Math.abs(ws.x), Math.abs(ws.y), Math.abs(ws.z))));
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

        a.root.updateMatrixWorld(true);
        const st = statsOf(a.root);
        if (st.nan) fails.push(`NaN=${st.nan}`);
        if (st.zeroN) fails.push(`zeroNormal=${st.zeroN}`);
        if (st.majorFacet) fails.push(`majorFaceting=${st.majorFacet}`);
        if (st.tris > 50000) fails.push(`tris ${st.tris} > 50000`);
        if (st.meshes > 100) fails.push(`mesh ${st.meshes} > 100`);

        const a2 = def.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('geometri tidak deterministik');

        // Box3 & minY statis
        const m0 = measure(a.root);
        const size = m0.exact.getSize(new THREE.Vector3());
        if (Math.abs(m0.exact.min.y) > tol) fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ 0`);
        if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);

        // Socket wajib (4 buah)
        const needSockets = {
          hopperIntake: 'grain_intake',
          bagOutLeft: 'bag_discharge',
          bagOutRight: 'bag_discharge',
          groundContact: 'ground_pad',
        };
        for (const [sn, stype] of Object.entries(needSockets)) {
          const sock = a.sockets[sn];
          if (!sock) fails.push(`socket ${sn} hilang`);
          else if (sock.userData.socketType !== stype) fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
        }
        if (a.sockets.groundContact) {
          const gp = a.sockets.groundContact.getWorldPosition(new THREE.Vector3());
          if (Math.abs(gp.y) > 0.01) fails.push(`socket groundContact y=${gp.y.toFixed(3)} ≠ 0`);
        }

        // Joint wajib (6 buah)
        const needJoints = ['outriggerDeploy', 'sideCanopy', 'conveyorExtend', 'beltRun', 'hopperGate', 'travel'];
        for (const jn of needJoints) {
          if (!a.joints[jn]) fails.push(`joint ${jn} hilang`);
        }

        // Uji outriggerDeploy = 1 telapak tepat di y = 0 & tidak tembus tanah (R-KIN-02)
        a.set('outriggerDeploy', 1);
        a.root.updateMatrixWorld(true);
        const padBoxes = [];
        a.root.traverse((o) => {
          if (o.isMesh && o.name === 'outriggerPad') {
            padBoxes.push(new THREE.Box3().setFromObject(o, true));
          }
        });
        if (padBoxes.length !== 4) fails.push(`jumlah outriggerPad ${padBoxes.length} ≠ 4`);
        for (let i = 0; i < padBoxes.length; i++) {
          if (Math.abs(padBoxes[i].min.y) > 0.005) {
            fails.push(`outriggerPad[${i}] minY=${padBoxes[i].min.y.toFixed(3)} ≠ 0 saat deploy=1`);
          }
        }

        // Uji conveyorExtend menggerakkan socket bagOutLeft/Right secara dinamis
        a.set('conveyorExtend', 0);
        a.root.updateMatrixWorld(true);
        const tipFold = a.sockets.bagOutLeft.getWorldPosition(new THREE.Vector3());
        a.set('conveyorExtend', 1);
        a.root.updateMatrixWorld(true);
        const tipExt = a.sockets.bagOutLeft.getWorldPosition(new THREE.Vector3());
        if (tipExt.x - tipFold.x < 2.5) fails.push(`conveyorExtend kurang menjulur (${(tipExt.x - tipFold.x).toFixed(2)} m)`);

        // Uji semua joint ekstrem tidak mematahkan Box3 / minY
        a.set('sideCanopy', 95);
        a.set('hopperGate', 45);
        a.set('beltRun', 0.5);
        a.set('outriggerDeploy', 0);
        a.set('travel', 2.5);
        const mExt = measure(a.root);
        if (Math.abs(mExt.exact.min.y) > tol) fails.push(`minY ekstrem ${mExt.exact.min.y.toFixed(3)} ≠ 0`);
        if (mExt.gap > tol) fails.push(`selisih Box3 ekstrem ${mExt.gap.toFixed(3)} > ${tol}`);

        // Uji demo(t) sepanjang 21 frame
        let worstGap = Math.max(m0.gap, mExt.gap);
        let worstMinY = m0.exact.min.y;
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          a.demo(t);
          for (const jn of needJoints) {
            const v = a.get(jn);
            if (!Number.isFinite(v)) fails.push(`demo ${jn} NaN pada t=${t}`);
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
    console.log('=== QC BU Mobile Bagging Unit ===');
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
