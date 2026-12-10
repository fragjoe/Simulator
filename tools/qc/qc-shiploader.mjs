// Skrip QC Playwright + forensik 3D khusus aset L Shiploader (shiploader, REF-019).
// Menguji semua preset:
// 1. Roda tepat di kepala rel y = 0, 0 error/404/NaN/normal nol, determinisme, anggaran (<= 140k tris, <= 140 mesh).
// 2. Chute selalu tegak di luff -12 / 0 / 15 / 45 / 70° (kick = 0).
// 3. Silinder luffing: batang tetap masuk barel (tidak lepas) di seluruh rentang luff.
// 4. Tabrakan berpasangan (R-COLL-02) di slew x luff: boom/ujung/chute vs conveyor penghubung & rumah kepala;
//    pemberat/rumah hidrolik vs menara umpan & conveyor penghubung; kabin vs boom.
// 5. Jangkauan: ujung chute (luff 8°, slew 0) melewati garis tengah kapal (>= 18 m dari bibir dermaga) & sisi jauh Panamax.
// 6. demo(t) aman (minY >= -0.03) dan parkir biji (cargoFlow = 0 → aliran tersembunyi).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5197);
const URL = `http://127.0.0.1:${PORT}/`;

async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* tunggu */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ ...(channel ? { channel } : {}), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    } catch { /* coba berikutnya */ }
  }
  throw new Error('Tidak dapat meluncurkan Chromium Playwright');
}

function checkDeterminism() {
  const dir = 'src/assets/alat/shiploader';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8');
    if (/\bMath\.random\s*\(/.test(text)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(text)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

async function run() {
  const determinismIssues = checkDeterminism();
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

    const results = await page.evaluate(async () => {
      const THREE = await import('three');
      const def = (await import('/src/assets/alat/shiploader/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const configs = Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } }));
      const find = (root, name) => { let f = null; root.traverse((o) => { if (!f && o.name === name) f = o; }); return f; };
      const worldVerts = (objs, stride = 3) => {
        const out = [];
        const v = new THREE.Vector3();
        for (const o of objs) {
          o.updateMatrixWorld(true);
          o.traverse((m) => {
            if (!m.isMesh || m.isInstancedMesh || !m.geometry || m.userData.noCollide || !m.visible) return;
            const pos = m.geometry.attributes.position;
            for (let i = 0; i < pos.count; i += stride) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); out.push(v.x, v.y, v.z); }
          });
        }
        return out;
      };
      const countInBox = (verts, inv, min, max) => {
        let n = 0;
        const v = new THREE.Vector3();
        for (let i = 0; i < verts.length; i += 3) {
          v.set(verts[i], verts[i + 1], verts[i + 2]).applyMatrix4(inv);
          if (v.x > min.x && v.x < max.x && v.y > min.y && v.y < max.y && v.z > min.z && v.z < max.z) n++;
        }
        return n;
      };

      const out = [];
      for (const cfg of configs) {
        const a = def.create(cfg.params);
        const S = a.spec;
        a.root.updateMatrixWorld(true);
        const issues = [];
        const info = {};
        let tris = 0, meshes = 0, nan = 0, zeroN = 0;
        a.root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          meshes++;
          const g = o.geometry;
          const pos = g.attributes.position;
          tris += (g.index ? g.index.count / 3 : pos.count / 3) * (o.isInstancedMesh ? o.count : 1);
          for (let i = 0; i < pos.count; i++) if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) nan++;
          const n = g.attributes.normal;
          if (n) for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 1e-4) zeroN++;
        });
        const box = new THREE.Box3().setFromObject(a.root);
        if (box.min.y < -0.03) issues.push(`minY=${box.min.y.toFixed(3)}`);
        if (nan) issues.push(`NaN=${nan}`);
        if (zeroN) issues.push(`zeroNorm=${zeroN}`);
        if (tris > 140000) issues.push(`tris=${Math.round(tris)} > 140000`);
        if (meshes > 140) issues.push(`meshes=${meshes} > 140`);
        info.tris = Math.round(tris);
        info.meshes = meshes;
        info.height = +(box.max.y).toFixed(2);

        // 1. roda di y = 0: titik terendah bagian travelWheel
        const portal = find(a.root, 'portal');
        let wheelMin = Infinity, wheelCount = 0;
        portal.traverse((m) => {
          for (const p of m.userData?.mergedParts ?? []) if (p.name === 'travelWheel') { wheelMin = Math.min(wheelMin, p.box.min.y); wheelCount++; }
        });
        if (wheelCount !== 8) issues.push(`roda rel = ${wheelCount} (harus 8)`);
        if (Math.abs(wheelMin) > 0.03) issues.push(`roda minY=${wheelMin.toFixed(3)}`);

        const hang = find(a.root, 'chuteHang');
        const up = new THREE.Vector3();
        const q = new THREE.Quaternion();
        a.set('chuteKick', 0);
        // 2. chute tegak & 3. silinder
        const barrel = find(a.root, 'luffCylinderBarrel');
        const rod = find(a.root, 'luffCylinderRod');
        for (const lf of [-12, 0, 15, 45, 70]) {
          a.set('luff', lf);
          a.root.updateMatrixWorld(true);
          hang.getWorldQuaternion(q);
          up.set(0, 1, 0).applyQuaternion(q);
          if (up.y < 0.9995) issues.push(`chute miring di luff ${lf}° (up.y=${up.y.toFixed(4)})`);
          const rodLen = rod.userData.length;
          const overlap = 0.4;
          if (rodLen > S.cyl.barrel - 0.2 + overlap) issues.push(`batang silinder lepas di luff ${lf}° (rod ${rodLen.toFixed(2)} m > barel)`);
          if (rodLen < 0.3) issues.push(`silinder terlalu pendek di luff ${lf}° (rod ${rodLen.toFixed(2)} m)`);
        }

        // 4. tabrakan berpasangan
        const gantry = find(a.root, 'gantryConveyor');
        const slew = find(a.root, 'slewing');
        const boomPivot = find(a.root, 'boomPivot');
        const machine = find(a.root, 'machine');
        const cw = [];
        const slewStatic = find(a.root, 'slewStatic');
        const pairHits = new Map();
        const addHit = (k) => pairHits.set(k, (pairHits.get(k) || 0) + 1);
        a.set('chuteTelescope', 0);
        for (const sl of [0, 30, 60, 90, 100]) {
          for (const lf of [-12, 0, 15, 45, 70]) {
            a.set('slew', sl);
            a.set('luff', lf);
            if (a.joints.boomShuttle) a.set('boomShuttle', 6);
            a.root.updateMatrixWorld(true);
            const boomV = worldVerts([boomPivot], 2);
            if (gantry) {
              const inner = gantry.children[0];
              inner.updateMatrixWorld(true);
              const inv = inner.matrixWorld.clone().invert();
              const n = countInBox(boomV, inv, new THREE.Vector3(-1.25, -1.1, -0.6), new THREE.Vector3(2.2, 1.4, S.feed.length + 0.6));
              if (n) addHit(`boom×conveyorPenghubung @slew${sl}/luff${lf}: ${n}`);
              // rumah kepala & corong pusat (kotak tegak di koordinat mesin)
              const invM = machine.matrixWorld.clone().invert();
              const hx = S.feed.headX + 0.35;
              const nh = countInBox(boomV, invM, new THREE.Vector3(hx - 0.95, S.feed.headY - 1.15, S.slewZ - 1.0), new THREE.Vector3(hx + 0.95, S.feed.headY + 1.15, S.slewZ + 1.0));
              if (nh) addHit(`boom×rumahKepalaPenghubung @slew${sl}/luff${lf}: ${nh}`);
              // corong pusat putar (silinder r 0,44 m) — dicek sebagai kotak di sumbu putar
              const nd = countInBox(boomV, invM, new THREE.Vector3(-0.44, S.feed.dropBottomY, S.slewZ - 0.44), new THREE.Vector3(0.44, S.feed.headY - 1.15, S.slewZ + 0.44));
              if (nd) addHit(`boom×corongPusat @slew${sl}/luff${lf}: ${nd}`);
              // pemberat & rumah hidrolik vs menara umpan & conveyor penghubung
              const slewV = worldVerts([slewStatic], 1);
              for (const dz of [-S.feedTower.halfZ, S.feedTower.halfZ]) {
                const nt = countInBox(slewV, invM, new THREE.Vector3(S.feedTower.x - 0.25, S.girderTop + 0.05, S.slewZ + dz - 0.25), new THREE.Vector3(S.feedTower.x + 0.25, S.feedTower.topY, S.slewZ + dz + 0.25));
                if (nt) addHit(`rumahPutar×menaraUmpan @slew${sl}: ${nt}`);
              }
              const ng = countInBox(slewV, inv, new THREE.Vector3(-1.25, -1.1, -0.6), new THREE.Vector3(2.2, 1.4, S.feed.length + 0.6));
              if (ng) addHit(`rumahPutar×conveyorPenghubung @slew${sl}: ${ng}`);
            }
            // kabin vs boom (kotak kabin di koordinat slew)
            const invS = slew.matrixWorld.clone().invert();
            const C = S.cab;
            const nc = countInBox(boomV, invS, new THREE.Vector3(C.x - C.w / 2, C.y - C.h / 2, C.z - C.d / 2), new THREE.Vector3(C.x + C.w / 2, C.y + C.h / 2, C.z + C.d / 2));
            if (nc) addHit(`boom×kabin @luff${lf}: ${nc}`);
          }
        }
        for (const k of pairHits.keys()) issues.push(`tabrakan ${k}`);
        if (a.joints.boomShuttle) a.set('boomShuttle', 0);

        // 5. jangkauan (luff 8°, slew 0, shuttle maks, chute separuh)
        a.set('slew', 0); a.set('luff', 8); a.set('chuteTelescope', 0.5);
        if (a.joints.boomShuttle) a.set('boomShuttle', 6);
        a.root.updateMatrixWorld(true);
        const outlet = new THREE.Vector3();
        a.sockets.chuteOutlet.getWorldPosition(outlet);
        const quayEdgeZ = 2.5; // 📐 seaRail dermaga 2,5 m dari bibir
        info.reachBeyondEdge = +(outlet.z - quayEdgeZ).toFixed(2);
        info.outletY = +outlet.y.toFixed(2);
        const need = S.hasShuttle ? 2 + 32.26 * 0.75 : 2 + 32.26 / 2; // fender 2 m + Panamax ¾ lebar / Supramax tengah
        if (outlet.z - quayEdgeZ < need) issues.push(`jangkauan ${info.reachBeyondEdge} m < ${need.toFixed(1)} m`);
        if (a.joints.boomShuttle) a.set('boomShuttle', 0);

        // 6. demo & parkir biji
        for (const t of [0, 0.2, 0.35, 0.5, 0.6, 0.75, 0.9, 0.99]) {
          a.demo(t);
          a.root.updateMatrixWorld(true);
          const bd = new THREE.Box3().setFromObject(a.root);
          if (bd.min.y < -0.03) issues.push(`demo(${t}) minY=${bd.min.y.toFixed(3)}`);
          const sp = new THREE.Vector3();
          a.sockets.chuteOutlet.getWorldPosition(sp);
          if (sp.y < 0.5) issues.push(`demo(${t}) ujung chute terlalu rendah y=${sp.y.toFixed(2)}`);
        }
        a.set('cargoFlow', 0);
        const pour = find(a.root, 'grainPour');
        if (pour.visible) issues.push('aliran biji tidak tersembunyi saat cargoFlow = 0');
        out.push({ label: cfg.label, ok: issues.length === 0, ...info, issues });
        a.dispose();
      }
      return out;
    });

    let allOk = determinismIssues.length === 0 && errors.length === 0;
    console.log('=== QC L Shiploader ===');
    for (const r of results) {
      allOk = allOk && r.ok;
      console.log(`${r.ok ? 'LULUS' : 'GAGAL'}  ${r.label}  tris=${r.tris} mesh=${r.meshes} tinggi=${r.height} m jangkauan=${r.reachBeyondEdge} m (y ${r.outletY})`);
      for (const i of r.issues) console.log(`   - ${i}`);
    }
    if (determinismIssues.length) console.log('Determinisme:', determinismIssues);
    if (errors.length) console.log('Error halaman:', errors.slice(0, 10));
    fs.mkdirSync('out/qc', { recursive: true });
    fs.writeFileSync('out/qc/qc-shiploader.json', JSON.stringify({ results, errors, determinismIssues }, null, 2));
    console.log(allOk ? 'HASIL: LULUS 100%' : 'HASIL: ADA YANG GAGAL');
    process.exitCode = allOk ? 0 : 1;
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
}
run();
