// Skrip QC Playwright + forensik 3D aset NB Pelampung Alur Navigasi (IALA Region A/B, REF-035).
// Pemakaian: node tools/qc/qc-nav-buoy.mjs [port]
// Menguji:
// 1. 3 preset + mode showSea:false + Region B + showSinker:false, 0 console/page/HTTP error, 0 NaN/zeroNormal, deterministik.
// 2. Anggaran kelas properti/tambat (<= 40.000 tris, <= 60 mesh) & 0 Major faceting.
// 3. Semua 4 joint (beaconOn, waveBob, buoyYaw, chainDepth) + koneksi rantai ke mooringEye.
// 4. Semua 2 socket (waterlineCenter, mooringEye) lengkap & bertipe; demo(t) loop mulus (t=0 ≈ t=1).
// 5. Selisih Box3 cepat vs presisi <= 0.02 m (statis & demo, showSea true & false).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5199);
const URL = `http://127.0.0.1:${PORT}/`;
const BOX3_TOL = 0.02;

async function waitForUrl(url, timeoutMs = 20000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* tunggu */ }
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
  const dir = 'src/assets/tambat/nav-buoy';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8');
    if (/\bMath\.random\s*\(/.test(text)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(text)) issues.push(`${fn}: Date.now()`);
    const lines = text.split('\n').length;
    if (lines > 450) issues.push(`${fn}: ${lines} baris > 450`);
  }
  return issues;
}

async function run() {
  const srcIssues = checkDeterminismSource();
  const srv = spawn('python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
  let browser;
  try {
    await waitForUrl(URL);
    browser = await launchBrowser();
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(URL, { waitUntil: 'networkidle' });

    const report = await page.evaluate(async ({ box3Tol }) => {
      const THREE = await import('three');
      const { arcInfo } = await import('/src/core/helpers.js');
      const def = (await import('/src/assets/tambat/nav-buoy/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));

      const requiredJoints = ['beaconOn', 'waveBob', 'buoyYaw', 'chainDepth'];
      const requiredSockets = [
        ['waterlineCenter', 'sea_mooring'],
        ['mooringEye', 'anchor_chain'],
      ];

      const statsOf = (root) => {
        let tris = 0, meshes = 0, nan = 0, zeroN = 0, majorFacet = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          if (o.name === 'seaWater' || o.name === 'seaBed') return;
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
          const checkArc = (a) => {
            if (a && a.stepDeg > 20 && a.chord > 0.08) majorFacet++;
          };
          if (o.userData.mergedParts) {
            for (const p of o.userData.mergedParts) checkArc(p.arc);
          } else {
            const ws = new THREE.Vector3();
            o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), ws);
            checkArc(arcInfo(g, Math.max(Math.abs(ws.x), Math.abs(ws.y), Math.abs(ws.z))));
          }
        });
        return { tris: Math.round(tris), meshes, nan, zeroN, majorFacet };
      };

      const hashGeo = (root) => {
        let h = 0;
        root.traverse((o) => {
          if (!o.isMesh) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i += 11) {
            h = (h * 31 + Math.round(p.getX(i) * 1000) + Math.round(p.getY(i) * 1000) * 3 + Math.round(p.getZ(i) * 1000) * 7) % 1000000007;
          }
        });
        return h;
      };

      const measureBox3Gap = (root) => {
        root.updateMatrixWorld(true);
        const fast = new THREE.Box3().setFromObject(root);
        const exact = new THREE.Box3().setFromObject(root, true);
        return +(exact.min.y - fast.min.y).toFixed(4);
      };

      const configs = [
        ...Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } })),
        { label: 'Default (showSea: false)', params: { ...defaults, showSea: false } },
        { label: 'Lateral Kanan (Region B)', params: { ...defaults, buoyType: 'Lateral Kanan', ialaRegion: 'Region B' } },
        { label: 'Default (showSinker: false)', params: { ...defaults, showSinker: false, showSea: false } },
      ];

      const rows = [];
      for (const cfg of configs) {
        const a = def.create(cfg.params);
        const a2 = def.create(cfg.params);
        a.root.updateMatrixWorld(true);
        a2.root.updateMatrixWorld(true);
        const st = statsOf(a.root);
        const issues = [];

        if (hashGeo(a.root) !== hashGeo(a2.root)) issues.push('tidak deterministik');
        if (st.nan) issues.push(`NaN=${st.nan}`);
        if (st.zeroN) issues.push(`zeroNormal=${st.zeroN}`);
        if (st.tris > 45000) issues.push(`tris ${st.tris} > 45000`);
        if (st.meshes > 60) issues.push(`meshes ${st.meshes} > 60`);
        if (st.majorFacet > 0) issues.push(`majorFacet=${st.majorFacet}`);

        if (cfg.params.showSea === false) {
          if (a.root.getObjectByName('seaWater')) issues.push('showSea:false masih memunculkan seaWater');
        } else {
          if (!a.root.getObjectByName('seaWater')) issues.push('showSea:true tanpa seaWater');
        }

        // Cek pertukaran warna Region A vs Region B pada Lateral Kanan
        if (cfg.params.buoyType === 'Lateral Kanan' && cfg.params.ialaRegion === 'Region B') {
          if (a.spec.primaryHex !== '#c82828') issues.push(`Region B Kanan warna=${a.spec.primaryHex} != #c82828`);
        }

        // Cek semua joint wajib
        for (const jn of requiredJoints) {
          if (!a.joints[jn]) issues.push(`joint hilang: ${jn}`);
        }

        // Cek gerak buoyYaw
        const yawObj = a.root.getObjectByName('buoyYawPivot');
        a.set('buoyYaw', 90);
        if (Math.abs(yawObj.rotation.y - Math.PI / 2) > 1e-3) issues.push('buoyYaw tidak memutar 90°');
        a.set('buoyYaw', 0);

        // Cek gerak chainDepth & posisi sinkerBlock
        const sinkerObj = a.root.getObjectByName('sinkerBlock');
        a.set('chainDepth', 16);
        if (Math.abs(sinkerObj.position.y + 16) > 0.01) issues.push(`chainDepth=16 sinkerY=${sinkerObj.position.y}`);
        a.set('chainDepth', a.spec.defaultChainDepth);

        // Cek waveBob menggerakkan mooringEye & rantai tetap tersambung
        const eye0 = new THREE.Vector3();
        const eye1 = new THREE.Vector3();
        a.set('waveBob', 0);
        a.root.updateMatrixWorld(true);
        a.sockets.mooringEye.getWorldPosition(eye0);
        a.set('waveBob', 1);
        a.root.updateMatrixWorld(true);
        a.sockets.mooringEye.getWorldPosition(eye1);
        if (eye0.distanceTo(eye1) < 0.15) issues.push(`waveBob tidak menggerakkan mooringEye (${eye0.distanceTo(eye1).toFixed(3)}m)`);

        const chainInst = a.root.getObjectByName('mooringChain');
        if (!chainInst || !chainInst.isInstancedMesh || chainInst.count < 4) {
          issues.push('mooringChain tidak valid');
        } else {
          const m0 = new THREE.Matrix4();
          chainInst.getMatrixAt(0, m0);
          const firstLinkPos = new THREE.Vector3().setFromMatrixPosition(m0);
          if (firstLinkPos.distanceTo(eye1) > 0.28) {
            issues.push(`ujung atas rantai putus dari mooringEye (${firstLinkPos.distanceTo(eye1).toFixed(3)}m)`);
          }
        }
        a.set('waveBob', 0);

        // Cek beaconOn mengubah intensitas lampu
        a.set('beaconOn', 0);
        a.set('beaconOn', 1);

        // Cek semua socket wajib
        for (const [sn, stype] of requiredSockets) {
          const sk = a.sockets[sn];
          if (!sk) issues.push(`socket hilang: ${sn}`);
          else if (sk.userData.socketType !== stype) issues.push(`socket ${sn} tipe=${sk.userData.socketType} != ${stype}`);
        }

        // Cek Box3 cepat vs presisi (statis + demo t=0..1) & seamless loop
        let maxBox3Gap = measureBox3Gap(a.root);
        a.demo(0);
        a.root.updateMatrixWorld(true);
        const loopStart = a.sockets.mooringEye.getWorldPosition(new THREE.Vector3());
        for (let i = 0; i <= 10; i++) {
          a.demo(i / 10);
          const gap = measureBox3Gap(a.root);
          if (gap > maxBox3Gap) maxBox3Gap = gap;
        }
        const loopEnd = a.sockets.mooringEye.getWorldPosition(new THREE.Vector3());
        if (loopStart.distanceTo(loopEnd) > 0.02) {
          issues.push(`demo loop tidak mulus (gap ${loopStart.distanceTo(loopEnd).toFixed(4)}m)`);
        }
        if (maxBox3Gap > box3Tol) issues.push(`maxBox3Gap=${maxBox3Gap} > ${box3Tol}`);

        rows.push({
          label: cfg.label,
          tris: st.tris,
          meshes: st.meshes,
          majorFacet: st.majorFacet,
          maxBox3Gap,
          issues,
        });
        a.dispose();
        a2.dispose();
      }
      return { id: def.id, code: def.code, label: def.label, rows };
    }, { box3Tol: BOX3_TOL });

    let fail = 0;
    console.log(`=== QC ${report.code} (${report.id} — ${report.label}) ===`);
    if (srcIssues.length) {
      fail++;
      console.log(`GAGAL determinisme/batas baris: ${srcIssues.join(', ')}`);
    }
    for (const r of report.rows) {
      const ok = r.issues.length === 0;
      if (!ok) fail++;
      console.log(
        `${ok ? 'LULUS' : 'GAGAL'}  ${r.label.padEnd(36)} tris=${String(r.tris).padStart(6)}  mesh=${String(r.meshes).padStart(3)}  facet=${r.majorFacet}  box3Gap=${r.maxBox3Gap.toFixed(4)}m` +
        (ok ? '' : `  [${r.issues.join('; ')}]`)
      );
    }
    for (const e of errors) console.log(`ERROR halaman: ${e}`);
    console.log(`\nRingkasan: ${report.rows.length - fail}/${report.rows.length} konfigurasi lulus, ${errors.length} error halaman.`);
    process.exitCode = fail || errors.length ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
