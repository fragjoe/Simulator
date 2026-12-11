// Skrip QC Playwright aset VT Menara Radar VTS (vtsTower).
// Pemakaian: node tools/qc/qc-vts-tower.mjs [port]
// Menguji semua 3 preset (VTS Utama 27 m (Putih-Biru), VTS Sedang 22 m (Merah-Putih), VTS Pelabuhan Besar 32 m (Beton)):
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, deterministik (R-DET-01).
// 2. minY = 0 (±2 cm) dan Box3 cepat vs presisi ≤ 2 cm (statis & sepanjang demo).
// 3. Anggaran kelas Sedang (≤ 60.000 segitiga, ≤ 90 mesh), 0 Major faceting.
// 4. Semua 6 joint (radarSpin, obstructionBeacon, ptzCameraPan, lobbyDoor, galleryDoor, controlRoomLight).
// 5. Semua 4 socket (groundBase, entryAccess, powerConduitIn, radarSightline).
// 6. demo(t) berjalan mulus tanpa NaN.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5228);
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
  const dir = 'src/assets/infrastruktur/vts-tower';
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

    let results;
    try {
      results = await page.evaluate(async (tol) => {
        const THREE = await import('three');
        const { arcInfo } = await import('/src/core/helpers.js');
        const def = (await import('/src/assets/infrastruktur/vts-tower/index.js')).default;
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

        const expectedH = {
          'VTS Utama 27 m (Putih-Biru)': 31.5,
          'VTS Sedang 22 m (Merah-Putih)': 26.0,
          'VTS Pelabuhan Besar 32 m (Beton)': 37.0,
        };
        for (const pn of Object.keys(expectedH)) {
          if (!def.presets[pn]) throw new Error(`Preset wajib hilang: ${pn}`);
        }

        for (const [label, pr] of Object.entries(def.presets)) {
          const params = { ...defaults, ...pr };
          const a = def.create(params);
          const fails = [];

          const st = statsOf(a.root);
          if (st.nan) fails.push(`NaN=${st.nan}`);
          if (st.zeroN) fails.push(`zeroNormal=${st.zeroN}`);
          if (st.tris > 60000) fails.push(`tris ${st.tris} > 60000`);
          if (st.meshes > 90) fails.push(`mesh ${st.meshes} > 90`);

          // Cek faceting Major (stepDeg > 15 && chord > 0.06)
          let majorFacet = 0;
          a.root.updateMatrixWorld(true);
          a.root.traverse((o) => {
            if (!o.isMesh || !o.geometry) return;
            if (o.userData?.mergedParts) {
              for (const p of o.userData.mergedParts) {
                if (p.arc && p.arc.stepDeg > 15 && p.arc.chord > 0.06) majorFacet++;
              }
            } else {
              const ws = new THREE.Vector3();
              o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), ws);
              const info = arcInfo(o.geometry, Math.max(Math.abs(ws.x), Math.abs(ws.y), Math.abs(ws.z)));
              if (info && info.stepDeg > 15 && info.chord > 0.06) majorFacet++;
            }
          });
          if (majorFacet > 0) fails.push(`majorFaceting=${majorFacet}`);

          const a2 = def.create(params);
          if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('geometri tidak deterministik');

          const m0 = measure(a.root);
          const size = m0.exact.getSize(new THREE.Vector3());
          if (Math.abs(m0.exact.min.y) > tol) fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ 0`);
          if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);
          if (expectedH[label] && Math.abs(size.y - expectedH[label]) > 0.35) {
            fails.push(`tinggi total ${size.y.toFixed(2)} ≠ target ${expectedH[label]}`);
          }

          // Cek 4 socket wajib
          const needSockets = {
            groundBase: 'ground_pad',
            entryAccess: 'pedestrian_access',
            powerConduitIn: 'power_feed',
            radarSightline: 'view_point',
          };
          for (const [sn, stype] of Object.entries(needSockets)) {
            const sock = a.sockets[sn];
            if (!sock) fails.push(`socket ${sn} hilang`);
            else if (sock.userData.socketType !== stype) {
              fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
            }
          }
          if (a.sockets.groundBase) {
            const gp = a.sockets.groundBase.getWorldPosition(new THREE.Vector3());
            if (Math.abs(gp.y) > 0.01) fails.push(`groundBase y=${gp.y.toFixed(3)} ≠ 0`);
          }
          if (a.sockets.entryAccess) {
            const ep = a.sockets.entryAccess.getWorldPosition(new THREE.Vector3());
            if (Math.abs(ep.y) > 0.01) fails.push(`entryAccess y=${ep.y.toFixed(3)} ≠ 0`);
          }

          // Cek semua 6 joint wajib
          const needJoints = ['radarSpin', 'obstructionBeacon', 'ptzCameraPan', 'lobbyDoor', 'galleryDoor', 'controlRoomLight'];
          for (const jn of needJoints) {
            if (!a.joints[jn]) fails.push(`joint ${jn} hilang`);
          }

          // Uji radarSpin
          a.set('radarSpin', 0.25);
          const radarPiv = a.joints.radarSpin?.pivots?.[0]?.obj;
          if (!radarPiv || Math.abs(radarPiv.rotation.y - Math.PI / 2) > 1e-3) {
            fails.push('radarSpin tidak memutar radar ke 90° saat 0.25');
          }

          // Uji obstructionBeacon
          const beaconGlobe = a.root.getObjectByName('beaconGlobe_R');
          a.set('obstructionBeacon', 0);
          const bLow = beaconGlobe?.material?.emissiveIntensity ?? 0;
          a.set('obstructionBeacon', 1);
          const bHigh = beaconGlobe?.material?.emissiveIntensity ?? 0;
          if (!(bHigh > bLow + 2.0)) {
            fails.push(`obstructionBeacon tidak mengubah emisif (low=${bLow}, high=${bHigh})`);
          }

          // Uji ptzCameraPan
          a.set('ptzCameraPan', 120);
          if (Math.abs((a.joints.ptzCameraPan?.obj?.rotation.y ?? 0) - (120 * Math.PI) / 180) > 1e-3) {
            fails.push('ptzCameraPan tidak berputar ke 120°');
          }
          a.set('ptzCameraPan', -180);
          if (Math.abs((a.joints.ptzCameraPan?.obj?.rotation.y ?? 0) + Math.PI) > 1e-3) {
            fails.push('ptzCameraPan tidak berputar ke -180°');
          }

          // Uji lobbyDoor & galleryDoor
          a.set('lobbyDoor', 95);
          if (Math.abs((a.joints.lobbyDoor?.obj?.rotation.y ?? 0) - (95 * Math.PI) / 180) > 1e-3) {
            fails.push('lobbyDoor tidak berputar ke 95°');
          }
          a.set('galleryDoor', 95);
          if (Math.abs((a.joints.galleryDoor?.obj?.rotation.y ?? 0) - (95 * Math.PI) / 180) > 1e-3) {
            fails.push('galleryDoor tidak berputar ke 95°');
          }

          // Uji controlRoomLight
          const ceilLight = a.root.getObjectByName('cabCeilingLight_0');
          a.set('controlRoomLight', 0);
          const cLow = ceilLight?.material?.emissiveIntensity ?? 0;
          a.set('controlRoomLight', 1);
          const cHigh = ceilLight?.material?.emissiveIntensity ?? 0;
          if (!(cHigh > cLow + 1.5)) {
            fails.push(`controlRoomLight tidak menaikkan emisif (low=${cLow}, high=${cHigh})`);
          }

          a.resetPose();

          // Cek demo(t) & Box3 sepanjang animasi
          let worstGap = m0.gap;
          let worstMinY = m0.exact.min.y;
          for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            a.demo(t);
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
    } catch (err) {
      if (errors.length) console.error('Browser errors:\n  ' + errors.join('\n  '));
      throw err;
    }

    let failCount = srcIssues.length + errors.length;
    console.log('=== QC VT Menara Radar VTS ===');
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
