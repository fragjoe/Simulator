// Skrip QC teknis berbasis teks untuk aset H (Eco-Hopper) — tanpa screenshot, tanpa npm.
// Menjalankan Chrome headless terpisah (CDP) dan mengecek geometri, joint, socket, winding,
// ruang kolong truk, dan anggaran performa (R-PERF-01) pada semua preset.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5181);
const BASE_URL = `http://127.0.0.1:${PORT}`;

function findChrome() {
  const candidates = process.platform === 'darwin'
    ? [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      ]
    : process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  for (const p of candidates) if (fs.existsSync(p)) return p;
  throw new Error('Browser Chromium/Chrome/Edge tidak ditemukan.');
}

async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch { /* tunggu */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalAsync(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${expr} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result.value;
  }
}

async function main() {
  // 1. Jalankan server sementara di port khusus agar tidak mengganggu tab/server user
  const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
  const server = spawn(pyCmd, ['serve.py', String(PORT)], { stdio: 'ignore' });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qc-hopper-'));
  let chrome;

  try {
    await waitForUrl(`${BASE_URL}/index.html`, 10000);

    const cdpPort = 9229;
    chrome = spawn(
      findChrome(),
      [
        '--headless=new',
        `--remote-debugging-port=${cdpPort}`,
        `--user-data-dir=${tmpDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--window-size=1280,800',
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    const verRes = await waitForUrl(`http://127.0.0.1:${cdpPort}/json/list`, 15000);
    const targets = await verRes.json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });

    const cdp = new CDP(ws);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Console.enable');

    const errors = [];
    cdp.on('Runtime.exceptionThrown', (p) => errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text));
    cdp.on('Console.messageAdded', (p) => {
      if (p.message.level === 'error') errors.push(`console.error: ${p.message.text}`);
    });

    // Muat halaman viewer utama dan tunggu sampai daftar aset (#list button) selesai dimuat
    await cdp.send('Page.navigate', { url: `${BASE_URL}/index.html` });
    await cdp.evalAsync(`
      const deadline = Date.now() + 10000;
      while (Date.now() < deadline) {
        if (document.querySelectorAll('#list button').length > 0) break;
        await new Promise((r) => setTimeout(r, 150));
      }
      // Klik tombol Eco-hopper anti-debu di viewer untuk verifikasi render langsung
      const btn = [...document.querySelectorAll('#list button')].find((b) => b.textContent.includes('Eco-hopper'));
      if (btn) btn.click();
      await new Promise((r) => setTimeout(r, 400));
    `);

    // Jalankan suite QC teknis langsung pada modul eco-hopper melalui import browser
    const report = await cdp.evalAsync(`
      const THREE = await import('three');
      const def = (await import('/src/assets/alat/eco-hopper/index.js')).default;

      function statsOf(root) {
        let tris = 0;
        let meshes = 0;
        let instances = 0;
        root.traverse((o) => {
          if (o.isMesh) {
            meshes++;
            const g = o.geometry;
            const c = o.isInstancedMesh ? o.count : 1;
            instances += c;
            const t = g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
            tris += t * c;
          }
        });
        return { tris: Math.round(tris), meshes, instances };
      }

      // Cek arah normal (winding) pada frustum outer (harus menghadap keluar dari pusat X=0,Z=0) dan inner (ke dalam)
      function checkFrustumWinding(root) {
        const issues = [];
        root.updateMatrixWorld(true);
        const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
        const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), ctr = new THREE.Vector3();
        root.traverse((o) => {
          if (!o.isMesh) return;
          const isOuter = /^(hopperCone|flexSection|topShroud)Outer$/.test(o.name);
          const isInner = /^(hopperCone|flexSection|topShroud)Inner$/.test(o.name);
          if (!isOuter && !isInner) return;
          const pos = o.geometry.attributes.position;
          let bad = 0, total = 0;
          for (let i = 0; i < pos.count; i += 3) {
            vA.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
            vB.fromBufferAttribute(pos, i + 1).applyMatrix4(o.matrixWorld);
            vC.fromBufferAttribute(pos, i + 2).applyMatrix4(o.matrixWorld);
            e1.subVectors(vB, vA);
            e2.subVectors(vC, vA);
            n.crossVectors(e1, e2).normalize();
            ctr.copy(vA).add(vB).add(vC).multiplyScalar(1 / 3);
            // Lewati cincin datar atas/bawah (|n.y| > 0.95)
            if (Math.abs(n.y) > 0.95) continue;
            total++;
            const radialDot = n.x * ctr.x + n.z * ctr.z;
            if (isOuter && radialDot <= 0) bad++;
            if (isInner && radialDot >= 0) bad++;
          }
          if (bad > 0) issues.push(o.name + ': ' + bad + '/' + total + ' muka terbalik');
        });
        return issues;
      }

      // Cek ruang bebas kolong truk berbasis segitiga aktual (akurat meski mesh sudah di-merge):
      // Koridor truk: |x| <= halfSpan, |z| <= 2.4, y in [0.05, 4.46]
      function checkTruckLaneClearance(root, halfSpan) {
        root.updateMatrixWorld(true);
        const laneBox = new THREE.Box3(
          new THREE.Vector3(-halfSpan, 0.05, -2.4),
          new THREE.Vector3(halfSpan, 4.46, 2.4)
        );
        const hits = [];
        const tri = new THREE.Triangle();
        const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
        const instM = new THREE.Matrix4();
        const worldM = new THREE.Matrix4();
        root.traverse((o) => {
          if (!o.isMesh) return;
          const pos = o.geometry.attributes.position;
          const idx = o.geometry.index;
          const count = o.isInstancedMesh ? o.count : 1;
          let hit = false;
          for (let c = 0; c < count && !hit; c++) {
            if (o.isInstancedMesh) {
              o.getMatrixAt(c, instM);
              worldM.multiplyMatrices(o.matrixWorld, instM);
            } else {
              worldM.copy(o.matrixWorld);
            }
            const nTri = idx ? idx.count / 3 : pos.count / 3;
            for (let t = 0; t < nTri; t++) {
              const i0 = idx ? idx.getX(t * 3) : t * 3;
              const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
              const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
              vA.fromBufferAttribute(pos, i0).applyMatrix4(worldM);
              vB.fromBufferAttribute(pos, i1).applyMatrix4(worldM);
              vC.fromBufferAttribute(pos, i2).applyMatrix4(worldM);
              tri.set(vA, vB, vC);
              if (laneBox.intersectsTriangle(tri)) {
                hit = true;
                hits.push(o.name);
                break;
              }
            }
          }
        });
        return hits;
      }

      // Uji semua preset + 1 konfigurasi statis
      const cases = [
        ...Object.entries(def.presets).map(([name, params]) => ({ name, params })),
        { name: 'Statis EH 7.5 (Truk)', params: { sizeClass: 'EH 7.5', mobility: 'static', dischargeMode: 'truck', color: 'Biru', operatorCabin: true } },
      ];

      const results = [];
      for (const c of cases) {
        const asset = def.create(c.params);
        asset.root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(asset.root);
        const st = statsOf(asset.root);
        const windingIssues = checkFrustumWinding(asset.root);
        const halfSpan = (({ 'EH 6': 6, 'EH 7.5': 7.5, 'EH 9': 9 })[c.params.sizeClass] + 0.5) / 2;
        const laneHits = c.params.dischargeMode === 'truck' ? checkTruckLaneClearance(asset.root, halfSpan) : [];

        // Uji joint min / tengah / maks
        const jointCheck = {};
        if (asset.joints.flexFlap) {
          const leafBounds = [];
          for (const v of [0, 27.5, 55]) {
            asset.set('flexFlap', v);
            asset.root.updateMatrixWorld(true);
            let minY = Infinity, maxAbsZ = 0;
            asset.root.traverse((o) => {
              if (o.name === 'flexFlapLeaf') {
                const lb = new THREE.Box3().setFromObject(o);
                minY = Math.min(minY, lb.min.y);
                maxAbsZ = Math.max(maxAbsZ, Math.abs(lb.min.z), Math.abs(lb.max.z));
              }
            });
            leafBounds.push({ deg: v, minY: +minY.toFixed(3), maxAbsZ: +maxAbsZ.toFixed(3) });
          }
          asset.set('flexFlap', 0);
          jointCheck.flexFlap = leafBounds;
        }

        if (asset.joints.spoutExtend) {
          const spoutTrace = [];
          const wp = new THREE.Vector3();
          for (const v of [0, 0.9, 1.8]) {
            asset.set('spoutExtend', v);
            asset.root.updateMatrixWorld(true);
            asset.sockets.dischargeChute.getWorldPosition(wp);
            spoutTrace.push({ ext: v, socketY: +wp.y.toFixed(3) });
          }
          asset.set('spoutExtend', 0);
          jointCheck.spoutExtend = spoutTrace;
        }

        if (asset.joints.dischargeGate) {
          const gateTrace = [];
          for (const v of [0, 22.5, 45]) {
            asset.set('dischargeGate', v);
            asset.root.updateMatrixWorld(true);
            const jawZs = [];
            asset.root.traverse((o) => {
              if (o.name === 'clamshellJaw') {
                const jb = new THREE.Box3().setFromObject(o);
                jawZs.push([+jb.min.z.toFixed(3), +jb.max.z.toFixed(3), +jb.min.y.toFixed(3)]);
              }
            });
            gateTrace.push({ deg: v, jaws: jawZs });
          }
          asset.set('dischargeGate', 0);
          jointCheck.dischargeGate = gateTrace;
        }

        if (asset.joints.travel) {
          asset.set('travel', 3.0);
          asset.root.updateMatrixWorld(true);
          const wp = new THREE.Vector3();
          asset.sockets.intakeMouth.getWorldPosition(wp);
          jointCheck.travelAt3m = { intakeX: +wp.x.toFixed(3) };
          asset.set('travel', 0);
        }

        // Uji demo(t) sepanjang siklus
        for (const t of [0, 0.12, 0.32, 0.52, 0.78, 0.95]) asset.demo(t);

        // Cek tabrakan operatorCabin vs accessStair
        let cabinStairOverlap = null;
        const cabObj = asset.root.getObjectByName('operatorCabin');
        const stairObj = asset.root.getObjectByName('accessStair');
        if (cabObj && stairObj) {
          const cb = new THREE.Box3().setFromObject(cabObj);
          const sb = new THREE.Box3().setFromObject(stairObj);
          const ix = Math.min(cb.max.x, sb.max.x) - Math.max(cb.min.x, sb.min.x);
          const iy = Math.min(cb.max.y, sb.max.y) - Math.max(cb.min.y, sb.min.y);
          const iz = Math.min(cb.max.z, sb.max.z) - Math.max(cb.min.z, sb.min.z);
          if (ix > 0.02 && iy > 0.02 && iz > 0.02) {
            cabinStairOverlap = { ix: +ix.toFixed(3), iy: +iy.toFixed(3), iz: +iz.toFixed(3) };
          }
        }

        // Cek apakah Flex-Flap tetap di atas/dalam dinding pada 55 deg
        const mouthW = ({ 'EH 6': 6, 'EH 7.5': 7.5, 'EH 9': 9 })[c.params.sizeClass];
        const yConeTop = 6.3 + ((mouthW - 1.0) / 2) * Math.tan((50 * Math.PI) / 180);
        const f55 = jointCheck.flexFlap?.[2];
        const flexFlapWallClearance = f55
          ? {
              minYMinusConeTop: +(f55.minY - yConeTop).toFixed(3),
              wallMarginZ: +((mouthW / 2 - 0.14) - f55.maxAbsZ).toFixed(3),
            }
          : null;

        results.push({
          name: c.name,
          bbox: {
            sizeX: +(box.max.x - box.min.x).toFixed(3),
            sizeY: +(box.max.y - box.min.y).toFixed(3),
            sizeZ: +(box.max.z - box.min.z).toFixed(3),
            minY: +box.min.y.toFixed(4),
            maxY: +box.max.y.toFixed(3),
          },
          info: asset.info,
          stats: st,
          budgetOk: st.tris <= 50000 && st.meshes <= 100,
          sockets: Object.fromEntries(Object.entries(asset.sockets).map(([k, s]) => [k, s.userData.socketType])),
          windingIssues,
          laneHits,
          cabinStairOverlap,
          flexFlapWallClearance,
          jointCheck,
        });
        asset.dispose();
      }

      // Cek viewer utama benar-benar menampilkan tombol Eco-hopper di daftar aset
      const viewerButtons = [...document.querySelectorAll('#list button')].map((b) => b.textContent.trim());
      return { viewerButtons, results };
    `);

    // Cek tidak ada Math.random() atau Date.now() di file aset
    const assetFiles = [
      'src/assets/alat/eco-hopper/index.js',
      'src/assets/alat/eco-hopper/undercarriage.js',
      'src/assets/alat/eco-hopper/mechanisms.js',
    ];
    const detIssues = [];
    for (const f of assetFiles) {
      const txt = fs.readFileSync(f, 'utf8');
      if (txt.includes('Math.random') || txt.includes('Date.now')) detIssues.push(f);
    }

    console.log(JSON.stringify({ errors, detIssues, ...report }, null, 2));
    ws.close();
    if (errors.length > 0 || detIssues.length > 0) process.exitCode = 1;
  } finally {
    if (chrome) {
      const closed = new Promise((r) => chrome.once('close', r));
      chrome.kill();
      await Promise.race([closed, new Promise((r) => setTimeout(r, 1500))]);
    }
    server.kill();
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* abaikan sisa lock tmp */ }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
