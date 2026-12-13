// Skrip QC Browser Orca aset RP Lubang Bongkar Truk (receiving-pit).
// Pemakaian: node tools/qc/qc-receiving-pit.mjs [port]
// Menguji semua preset:
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, deterministik (R-DET-01).
// 2. Box3 cepat vs presisi ≤ 2 cm (statis & sepanjang demo), dasar bunker di -pitDepth, kisi rata y = 0.
// 3. Joint pitGate, takeawaySpeed, entryLight, dustHood bekerja sesuai rentang & bebas benturan.
// 4. Socket lengkap & bertipe (truckEntry, truckStop, truckExit, pitIntake, conveyorOut di y=1,20 m).
// 5. demo(t) berjalan mulus tanpa NaN dan loop (t=0 ≈ t=1).
import { launchOrcaBrowser, isUrlReachable } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;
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
  return await launchOrcaBrowser({ port: PORT });
}

function checkDeterminismSource() {
  const dir = 'src/assets/angkut/receiving-pit';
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
    srv = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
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
      const def = (await import('/src/assets/angkut/receiving-pit/index.js')).default;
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

        // Box3 statis: dasar bunker di -pitDepth & selisih Box3 cepat vs presisi <= tol
        const m0 = measure(a.root);
        const size = m0.exact.getSize(new THREE.Vector3());
        if (Math.abs(m0.exact.min.y - (-params.pitDepth)) > tol) {
          fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ -${params.pitDepth}`);
        }
        if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);

        // Permukaan kisi rata y = 0
        const grateBar = a.root.getObjectByName('grateBar');
        if (!grateBar) {
          fails.push('grateBar tidak ditemukan');
        } else {
          const gb = new THREE.Box3().setFromObject(grateBar);
          if (Math.abs(gb.max.y) > 0.01) fails.push(`grateBar maxY=${gb.max.y.toFixed(3)} ≠ 0`);
        }

        // Socket
        const needSockets = {
          truckEntry: 'truck_lane',
          truckStop: 'truck_lane',
          truckExit: 'truck_lane',
          pitIntake: 'grain_intake',
          conveyorOut: 'conveyor_link',
        };
        for (const [sn, stype] of Object.entries(needSockets)) {
          const sock = a.sockets[sn];
          if (!sock) fails.push(`socket ${sn} hilang`);
          else if (sock.userData.socketType !== stype) fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
        }
        if (a.sockets.conveyorOut) {
          const wp = a.sockets.conveyorOut.getWorldPosition(new THREE.Vector3());
          if (Math.abs(wp.y - 1.2) > 0.02) fails.push(`conveyorOut y=${wp.y.toFixed(3)} ≠ 1.20`);
        }

        // Joint 1: pitGate (0..1 -> 0..75° dan bebas benturan grateBar)
        const bPiv = a.root.getObjectByName('pitBafflePivot_0');
        const bGrp = a.root.getObjectByName('pitBaffle');
        if (!bPiv || !bGrp) {
          fails.push('pitBafflePivot_0 tidak ditemukan');
        } else {
          a.set('pitGate', 0);
          const r0 = bPiv.rotation.x;
          a.set('pitGate', 1);
          const r1 = bPiv.rotation.x;
          const bb = new THREE.Box3().setFromObject(bGrp, true);
          if (Math.abs(r1 - r0) < 1.2) fails.push(`pitGate tidak berputar 75° (${r0.toFixed(2)}→${r1.toFixed(2)} rad)`);
          if (bb.max.y > -0.24) fails.push(`pitBaffle terlalu dekat kisi (maxY=${bb.max.y.toFixed(3)})`);
          a.set('pitGate', 0);
        }

        // Joint 2: takeawaySpeed (0..1)
        const pPiv = a.root.getObjectByName('takeawayPulleyPivot');
        const gStream = a.root.getObjectByName('takeawayGrainStream');
        if (!pPiv || !gStream) {
          fails.push('takeawayPulleyPivot atau takeawayGrainStream tidak ditemukan');
        } else {
          a.set('takeawaySpeed', 0);
          const vis0 = gStream.visible;
          const p0 = pPiv.rotation.x;
          a.set('takeawaySpeed', 1);
          const vis1 = gStream.visible;
          const p1 = pPiv.rotation.x;
          if (vis0 || !vis1) fails.push(`takeawayGrainStream visibilitas salah (${vis0}→${vis1})`);
          if (Math.abs(p1 - p0) < 3.0) fails.push(`takeawayPulley tidak berputar (${p0.toFixed(2)}→${p1.toFixed(2)})`);
          a.set('takeawaySpeed', 0);
        }

        // Joint 3: entryLight (0 merah, 1 hijau)
        const redM = a.root.getObjectByName('signalLightRed')?.material;
        const grnM = a.root.getObjectByName('signalLightGreen')?.material;
        if (!redM || !grnM) {
          fails.push('lensa signalLight tidak ditemukan');
        } else {
          a.set('entryLight', 0);
          const redOn = redM.emissiveIntensity > 1.0 && grnM.emissiveIntensity < 0.3;
          a.set('entryLight', 1);
          const grnOn = grnM.emissiveIntensity > 1.0 && redM.emissiveIntensity < 0.3;
          if (!redOn || !grnOn) fails.push(`entryLight tidak berganti merah/hijau (redOn=${redOn}, grnOn=${grnOn})`);
        }

        // Joint 4: dustHood (0..1)
        const dFan = a.root.getObjectByName('dustFanPivot');
        const dFlow = a.root.getObjectByName('dustSuctionFlow');
        if (!dFan || !dFlow) {
          fails.push('dustFanPivot atau dustSuctionFlow tidak ditemukan');
        } else {
          a.set('dustHood', 0);
          const fv0 = dFlow.visible;
          const fr0 = dFan.rotation.y;
          a.set('dustHood', 1);
          const fv1 = dFlow.visible;
          const fr1 = dFan.rotation.y;
          if (fv0 || !fv1) fails.push(`dustSuctionFlow visibilitas salah (${fv0}→${fv1})`);
          if (Math.abs(fr1 - fr0) < 6.0) fails.push(`dustFan tidak berputar (${fr0.toFixed(2)}→${fr1.toFixed(2)})`);
          a.set('dustHood', 0);
        }

        // Audit geometri mendalam pasca revisi (R-MESH-02, R-SURF-02, R-MATE-01, R-DETAIL-01)
        {
          a.root.updateMatrixWorld(true);
          const tv = new THREE.Vector3(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), cr = new THREE.Vector3();
          const boxOf = (name) => {
            const b = new THREE.Box3();
            a.root.traverse((o) => {
              if (!o.isMesh || !o.geometry) return;
              const pos = o.geometry.attributes.position, idx = o.geometry.index;
              for (const mp of (o.userData?.mergedParts || [])) {
                if (mp.name !== name) continue;
                for (let t = mp.startFace; t < mp.endFace; t++) {
                  for (let k = 0; k < 3; k++) {
                    const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
                    tv.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
                    b.expandByPoint(tv);
                  }
                }
              }
            });
            return b.isEmpty() ? null : b;
          };

          // 1. Semua 4 panel pitHopperWall harus outward winding (signedVolume > 0)
          let invHopper = 0;
          a.root.traverse((o) => {
            if (!o.isMesh || !o.geometry) return;
            const pos = o.geometry.attributes.position, idx = o.geometry.index;
            for (const mp of (o.userData?.mergedParts || [])) {
              if (mp.name !== 'pitHopperWall') continue;
              let vol = 0;
              for (let t = mp.startFace; t < mp.endFace; t++) {
                const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
                v0.fromBufferAttribute(pos, i0); v1.fromBufferAttribute(pos, i1); v2.fromBufferAttribute(pos, i2);
                vol += v0.dot(cr.crossVectors(v1, v2)) / 6;
              }
              if (vol <= 0) invHopper++;
            }
          });
          if (invHopper > 0) fails.push(`pitHopperWall normal terbalik (${invHopper} panel)`);

          // 2. grateFrame tidak koplanar dengan apronSlab (maxY > 0.002 & apron berakhir di luar grateFrame)
          const gfB = boxOf('grateFrame');
          if (!gfB || gfB.max.y < 0.002) fails.push(`grateFrame koplanar dengan apronSlab (maxY=${gfB?.max.y.toFixed(4)})`);

          // 3. Detail wajib ada: controlBoxBase, takeawayMotorGusset, dustHoodVane, dustHoodCavity
          for (const req of ['controlBoxBase', 'takeawayMotorGusset', 'dustHoodVane', 'dustHoodCavity']) {
            if (!boxOf(req)) fails.push(`bagian wajib hilang: ${req}`);
          }

          // 4. Cek khusus bila kanopi aktif
          if (params.hasCanopy) {
            const apB = boxOf('apronSlab');
            const cpB = boxOf('canopyBasePlate');
            const clB = boxOf('canopyCladding');
            const dcB = boxOf('dustDuct');
            const rfB = boxOf('canopyRafter');
            const colB = boxOf('dustCollectorBase');
            if (cpB && apB && (cpB.max.z > apB.max.z - 0.02 || cpB.min.z < apB.min.z + 0.02)) {
              fails.push(`canopyBasePlate menggantung di tepi apronSlab (colZ=${cpB.max.z.toFixed(2)} vs apronZ=${apB.max.z.toFixed(2)})`);
            }
            if (dcB && clB && dcB.max.y >= clB.min.y - 0.05) {
              fails.push(`dustDuct menembus/mepet canopyCladding (ductMaxY=${dcB.max.y.toFixed(2)} >= cladMinY=${clB.min.y.toFixed(2)})`);
            }
            if (rfB && clB && rfB.max.z >= clB.max.z - 0.01) {
              fails.push(`canopyRafter menembus keluar canopyCladding (rafterZ=${rfB.max.z.toFixed(2)} >= cladZ=${clB.max.z.toFixed(2)})`);
            }
            if (colB && cpB && colB.max.z > cpB.min.z - 0.10) {
              fails.push(`dustCollectorBase terlalu dekat/tumpuk canopyBasePlate (colMaxZ=${colB.max.z.toFixed(2)} vs cpMinZ=${cpB.min.z.toFixed(2)})`);
            }
          }
        }

        // demo(t) & Box3 sepanjang animasi
        let worstGap = m0.gap;
        let worstMinY = m0.exact.min.y;
        a.demo(0);
        const snap = () => ({
          gate: a.get('pitGate'),
          speed: a.get('takeawaySpeed'),
          light: a.get('entryLight'),
          dust: a.get('dustHood'),
        });
        const j0 = snap();
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          a.demo(t);
          const cur = snap();
          if (!Object.values(cur).every(Number.isFinite)) {
            fails.push(`demo NaN pada t=${t}`);
            break;
          }
          const m = measure(a.root);
          if (m.gap > worstGap) worstGap = m.gap;
          if (Math.abs(m.exact.min.y - (-params.pitDepth)) > Math.abs(worstMinY - (-params.pitDepth))) {
            worstMinY = m.exact.min.y;
          }
        }
        const j1 = snap();
        for (const k of Object.keys(j0)) {
          if (Math.abs(j0[k] - j1[k]) > 1e-4) fails.push(`demo tidak loop (${k}: ${j0[k]}→${j1[k]})`);
        }
        if (worstGap > tol) fails.push(`selisih Box3 demo ${worstGap.toFixed(3)} > ${tol}`);
        if (Math.abs(worstMinY - (-params.pitDepth)) > tol) fails.push(`minY demo ${worstMinY.toFixed(3)} ≠ -${params.pitDepth}`);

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
    console.log('=== QC RP Lubang Bongkar Truk (Receiving Pit) ===');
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
    if (srv) srv?.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
