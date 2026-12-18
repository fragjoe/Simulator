// Skrip QC Browser Orca aset OB Gedung Kantor Staf Pelabuhan (portOffice).
// Pemakaian: node tools/qc/aset/port-office.mjs [port]
// Menguji:
// 1. Seluruh 4 preset (adminModern, opsIndustrial, modularOffice, crewFacility) + konfigurasi ekstrem
//    (floors 1..4, width 12..42 m, depth 8..20 m, 4 parkingMode × parkingCanopy).
// 2. 0 error browser, 0 NaN/normal nol/skala negatif, deterministik (R-DET-01).
// 3. minY = 0 (±2 cm) & selisih Box3 cepat vs presisi ≤ 2 cm (statis & sepanjang demo).
// 4. 0 Major faceting (R-SMOOTH-01), anggaran segitiga/mesh terkendali (R-PERF-01).
// 5. Semua 4 joint (mainDoor, panelDoor, acFanSpin, lighting) & 4 socket wajib.
// 6. Cek proporsionalitas parameter: floors menaikkan tinggi, width melebarkan, parkingMode menambah area parkir.
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';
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

function checkDeterminismSource() {
  const dir = 'src/assets/infrastruktur/port-office';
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
    srv = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-u', 'serve.py', String(PORT)], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    await waitForUrl(URL);
  }
  let browser;
  try {
    browser = await launchOrcaBrowser({ port: PORT });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(URL, { waitUntil: 'networkidle' });

    const results = await page.evaluate(async (tol) => {
      const THREE = await import('three');
      const { arcInfo } = await import('/src/core/helpers.js');
      const def = (await import('/src/assets/infrastruktur/port-office/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const statsOf = (root) => {
        root.updateMatrixWorld(true);
        let tris = 0, meshes = 0, nan = 0, zeroN = 0, negScale = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          meshes += 1;
          if (o.matrixWorld.determinant() < -1e-6) negScale++;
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
        return { tris: Math.round(tris), meshes, nan, zeroN, negScale };
      };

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

      const measure = (root) => {
        root.updateMatrixWorld(true);
        const fast = new THREE.Box3().setFromObject(root);
        const exact = new THREE.Box3().setFromObject(root, true);
        return { fast, exact, gap: exact.min.y - fast.min.y };
      };

      const cases = [
        ...Object.entries(def.presets).map(([label, pr]) => ({
          label,
          params: { ...defaults, ...pr },
          maxTris: (pr.floors ?? defaults.floors) >= 5 ? 150000 : 90000,
          maxMeshes: 100,
        })),
        {
          label: 'Ekstrem 4 Lt · 42×20 m · Parkir L + Kanopi',
          params: { ...defaults, officeType: 'adminModern', floors: 4, width: 42, depth: 20, parkingMode: 'Depan & Samping', parkingCanopy: true },
          maxTris: 150000,
          maxMeshes: 120,
        },
        {
          label: 'Kompak 1 Lt · 12×8 m · Tanpa Parkir',
          params: { ...defaults, officeType: 'opsIndustrial', floors: 1, width: 12, depth: 8, parkingMode: 'Tanpa Parkir', parkingCanopy: false },
          maxTris: 60000,
          maxMeshes: 80,
        },
      ];

      for (const c of cases) {
        const a = def.create(c.params);
        const fails = [];
        const st = statsOf(a.root);
        if (st.nan) fails.push(`NaN=${st.nan}`);
        if (st.zeroN) fails.push(`zeroNormal=${st.zeroN}`);
        if (st.negScale) fails.push(`negScale=${st.negScale}`);
        if (st.tris > c.maxTris) fails.push(`tris ${st.tris} > ${c.maxTris}`);
        if (st.meshes > c.maxMeshes) fails.push(`mesh ${st.meshes} > ${c.maxMeshes}`);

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

        const a2 = def.create(c.params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('geometri tidak deterministik');

        const m0 = measure(a.root);
        const size = m0.exact.getSize(new THREE.Vector3());
        if (Math.abs(m0.exact.min.y) > tol) fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ 0`);
        if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);

        // Cek 4 socket wajib
        const needSockets = {
          groundBase: 'ground_pad',
          mainEntrance: 'pedestrian_access',
          powerIn: 'power_feed',
          parkingAccess: 'vehicle_access',
        };
        for (const [sn, stype] of Object.entries(needSockets)) {
          const sock = a.sockets[sn];
          if (!sock) fails.push(`socket ${sn} hilang`);
          else if (sock.userData.socketType !== stype) fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
        }

        // Cek semua 4 joint
        for (const jn of ['mainDoor', 'panelDoor', 'acFanSpin', 'lighting']) {
          if (!a.joints[jn]) fails.push(`joint ${jn} hilang`);
        }
        a.set('mainDoor', 90);
        const pL = a.root.getObjectByName('mainDoorPivotL');
        const pR = a.root.getObjectByName('mainDoorPivotR');
        if (!pL || !pR || Math.abs(pL.rotation.y + Math.PI / 2) > 1e-3 || Math.abs(pR.rotation.y - Math.PI / 2) > 1e-3) {
          fails.push('mainDoor tidak membuka simetris ±90°');
        }
        a.set('panelDoor', 100);
        if (Math.abs((a.joints.panelDoor?.obj?.rotation.y ?? 0) - (100 * Math.PI) / 180) > 1e-3) {
          fails.push('panelDoor tidak berputar ke 100°');
        }
        a.set('acFanSpin', 0.25);
        const fanPivs = a.joints.acFanSpin?.pivots ?? [];
        if (fanPivs.length < 2) fails.push(`acFanSpin pivots=${fanPivs.length} < 2`);
        a.set('lighting', 0);
        const lamp0 = a.root.getObjectByName('ceilingLights');
        const lowI = lamp0?.material?.emissiveIntensity ?? 0;
        a.set('lighting', 1);
        const highI = lamp0?.material?.emissiveIntensity ?? 0;
        if (!(highI > lowI + 1.0)) fails.push(`lighting tidak menaikkan emisif (${lowI} -> ${highI})`);
        a.resetPose();

        // Cek demo(t) & Box3 sepanjang animasi
        let worstGap = m0.gap;
        let worstMinY = m0.exact.min.y;
        for (let i = 0; i <= 16; i++) {
          a.demo(i / 16);
          const m = measure(a.root);
          if (m.gap > worstGap) worstGap = m.gap;
          if (Math.abs(m.exact.min.y) > Math.abs(worstMinY)) worstMinY = m.exact.min.y;
        }
        if (worstGap > tol) fails.push(`selisih Box3 demo ${worstGap.toFixed(3)} > ${tol}`);
        if (Math.abs(worstMinY) > tol) fails.push(`minY demo ${worstMinY.toFixed(3)} ≠ 0`);

        out.push({
          label: c.label,
          stats: st,
          size: { x: +size.x.toFixed(2), y: +size.y.toFixed(2), z: +size.z.toFixed(2) },
          minY: +worstMinY.toFixed(3),
          boxGap: +worstGap.toFixed(3),
          fails,
        });
      }

      // Cek respons parameter: floors naik → tinggi naik; width naik → lebar naik; parkingMode aktif → area meluas
      const sz1 = measure(def.create({ ...defaults, officeType: 'opsIndustrial', floors: 1, width: 16, parkingMode: 'Tanpa Parkir' }).root).exact.getSize(new THREE.Vector3());
      const sz3 = measure(def.create({ ...defaults, officeType: 'opsIndustrial', floors: 3, width: 32, parkingMode: 'Depan & Samping' }).root).exact.getSize(new THREE.Vector3());
      const paramFails = [];
      if (!(sz3.y > sz1.y + 5.5)) paramFails.push(`floors 1→3 tidak menaikkan tinggi (${sz1.y.toFixed(2)} -> ${sz3.y.toFixed(2)})`);
      if (!(sz3.x > sz1.x + 20.0)) paramFails.push(`width 16→32 + parkir samping tidak melebarkan (${sz1.x.toFixed(2)} -> ${sz3.x.toFixed(2)})`);
      if (!(sz3.z > sz1.z + 10.0)) paramFails.push(`parkir depan tidak menambah panjang Z (${sz1.z.toFixed(2)} -> ${sz3.z.toFixed(2)})`);
      out.push({
        label: 'Cek Skalabilitas Parameter (floors + width + parkir)',
        stats: { tris: 0, meshes: 0 },
        size: { x: +sz3.x.toFixed(2), y: +sz3.y.toFixed(2), z: +sz3.z.toFixed(2) },
        minY: 0,
        boxGap: 0,
        fails: paramFails,
      });

      return out;
    }, TOL);

    let failCount = srcIssues.length + errors.length;
    console.log('=== QC OB Gedung Kantor Staf Pelabuhan ===');
    for (const r of results) {
      const dim = r.stats.tris ? ` | tris ${r.stats.tris}, mesh ${r.stats.meshes}` : '';
      console.log(`• ${r.label}${dim} | ukuran ${r.size.x}×${r.size.y}×${r.size.z} m | minY ${r.minY} | gap Box3 ${r.boxGap} m`);
      if (r.fails.length) {
        failCount += r.fails.length;
        for (const f of r.fails) console.log(`  ✗ ${f}`);
      } else {
        console.log('  ✓ lulus');
      }
    }
    if (srcIssues.length) console.log(`✗ sumber: ${srcIssues.join(', ')}`);
    if (errors.length) console.log(`✗ error browser:\n  ${errors.slice(0, 10).join('\n  ')}`);
    console.log(`\nHASIL: ${failCount === 0 ? 'LULUS 100%' : `${failCount} masalah`} (${results.length} skenario)`);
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
