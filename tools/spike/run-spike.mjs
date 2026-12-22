// Skrip uji spike WebGPU + TSL (lintas Mac & Windows, tanpa dependensi npm).
// Jalankan: node tools/spike/run-spike.mjs [port]
// Pastikan server lokal berjalan dulu: python3 serve.py 5173
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve('out/spike');
fs.mkdirSync(OUT_DIR, { recursive: true });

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
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Browser Chromium/Chrome/Edge tidak ditemukan.');
}

async function waitForJson(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch { /* tunggu */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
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
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`JS Exception: ${desc}`);
    }
    return res.result?.value;
  }
  close() {
    try { this.ws?.close(); } catch { /* abaikan */ }
  }
}

async function launchChrome(extraFlags = []) {
  const chromePath = findChrome();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portsim-spike-'));
  const debugPort = 9222 + Math.floor(Math.random() * 400);
  const args = [
    '--headless=new',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1280,720',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    ...extraFlags,
    'about:blank',
  ];
  const proc = spawn(chromePath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', (d) => { stderr += d.toString(); });
  try {
    const ver = await waitForJson(`http://127.0.0.1:${debugPort}/json/version`, 15000);
    const pages = await waitForJson(`http://127.0.0.1:${debugPort}/json/list`, 10000);
    const page = pages.find((p) => p.type === 'page');
    if (!page?.webSocketDebuggerUrl) throw new Error('Tab CDP tidak ditemukan');
    const cdp = new CdpClient(page.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });
    return {
      cdp,
      browserVersion: ver.Browser,
      close() {
        cdp.close();
        proc.kill('SIGTERM');
        try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* abaikan */ }
      },
    };
  } catch (err) {
    proc.kill('SIGTERM');
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* abaikan */ }
    throw new Error(`${err.message}\nChrome stderr:\n${stderr.slice(-1000)}`);
  }
}

async function openAndWait(cdp, url, waitExpr, timeoutMs = 45000) {
  const logs = [];
  const errors = [];
  cdp.on('Runtime.consoleAPICalled', (p) => {
    const text = (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
    if (p.type === 'error' || p.type === 'warning') logs.push({ type: p.type, text });
  });
  cdp.on('Runtime.exceptionThrown', (p) => {
    errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Unknown exception');
  });

  await cdp.send('Page.navigate', { url });
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const ok = await cdp.eval(`Boolean(${waitExpr})`);
      if (ok) return { logs, errors };
    } catch { /* halaman masih memuat */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timeout memuat ${url}. Errors: ${JSON.stringify(errors)}, Logs: ${JSON.stringify(logs)}`);
}

async function captureAndVerifyPng(cdp, filename) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const buf = Buffer.from(data, 'base64');
  const outPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(outPath, buf);

  // Verifikasi lewat JS (tanpa membaca gambar): apakah hasil render punya variasi warna (bukan layar kosong/hitam)
  const check = await cdp.eval(`(async () => {
    const img = new Image();
    img.src = 'data:image/png;base64,${data}';
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 160; c.height = 90;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 160, 90);
    const d = g.getImageData(0, 0, 160, 90).data;
    let sum = 0, sq = 0, n = d.length / 4;
    const uniq = new Set();
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      sum += lum; sq += lum * lum;
      uniq.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4));
    }
    const mean = sum / n;
    const std = Math.sqrt(Math.max(0, sq / n - mean * mean));
    return { width: img.width, height: img.height, meanLum: Number(mean.toFixed(1)), stdLum: Number(std.toFixed(1)), uniqueBins: uniq.size };
  })()`);
  return { file: outPath, bytes: buf.length, ...check };
}

const ASSETS = ['container', 'bollard', 'fender', 'quay', 'breakwater', 'Galeri'];
const BENCH_FRAMES = 120;

async function runWebGLTest(flags) {
  const session = await launchChrome(flags);
  try {
    const { logs, errors } = await openAndWait(session.cdp, `${BASE_URL}/studio/index.html`, 'window.__viewer && window.__viewer.actives.length > 0');
    const glInfo = await session.cdp.eval(`(() => {
      const r = window.__viewer.renderer;
      const gl = r.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        version: gl.getParameter(gl.VERSION),
      };
    })()`);

    const results = [];
    for (const id of ASSETS) {
      const res = await session.cdp.eval(`(async () => {
        const v = window.__viewer;
        v.state.play = false;
        v.state.ao = false; // nonaktifkan GTAO agar setara dengan spike WebGPU (tanpa post-processing)
        const tBuild = performance.now();
        if ('${id}' === 'Galeri') {
          const btns = [...document.querySelectorAll('#list button')];
          btns.find((b) => b.textContent.includes('Galeri')).click();
        } else {
          v.show('${id}');
        }
        const buildMs = performance.now() - tBuild;
        const gl = v.renderer.getContext();

        // Warmup 10 frame
        const tWarm = performance.now();
        for (let i = 0; i < 10; i++) v.pose(0.25);
        gl.finish();
        const warmupMs = performance.now() - tWarm;

        // Hitung draw call untuk tepat 1 frame (reset dulu agar tidak kumulatif)
        v.renderer.info.reset();
        v.pose(0.25);
        const callsPerFrame = v.renderer.info.render.calls;
        gl.finish();

        // Ukur batch N frame tanpa jeda gl.finish() di tengah, lalu 1x gl.finish() di akhir
        const frames = ${BENCH_FRAMES};
        const tStart = performance.now();
        for (let i = 0; i < frames; i++) {
          v.pose(i / frames);
        }
        const submitTotalMs = performance.now() - tStart;
        gl.finish();
        const batchTotalMs = performance.now() - tStart;

        let tris = 0, meshes = 0, instances = 0;
        for (const { asset } of v.actives) {
          asset.root.traverse((o) => {
            if (!o.isMesh || o.name.startsWith('penanda:')) return;
            meshes++;
            const g = o.geometry;
            const per = (g.index ? g.index.count : g.attributes.position.count) / 3;
            const n = o.isInstancedMesh ? o.count : 1;
            if (o.isInstancedMesh) instances += n;
            tris += per * n;
          });
        }
        const submitAvgMs = submitTotalMs / frames;
        const batchAvgMs = batchTotalMs / frames;
        const fps = batchAvgMs > 0 ? 1000 / batchAvgMs : 0;
        return {
          id: '${id}',
          frames,
          meshes, instances, tris: Math.round(tris),
          buildMs: Number(buildMs.toFixed(1)),
          warmupMs: Number(warmupMs.toFixed(1)),
          submitAvgMs: Number(submitAvgMs.toFixed(3)),
          batchAvgMs: Number(batchAvgMs.toFixed(3)),
          fps: Number(fps.toFixed(1)),
          calls: callsPerFrame,
        };
      })()`);
      results.push(res);
    }

    // Render 1 frame headless untuk breakwater
    await session.cdp.eval(`window.__viewer.show('breakwater'); window.__viewer.pose(0.25);`);
    const framePng = await captureAndVerifyPng(session.cdp, 'webgl-breakwater.png');
    return { browserVersion: session.browserVersion, glInfo, results, framePng, logs, errors };
  } finally {
    session.close();
  }
}

async function runWebGPUTest(flags, query = '') {
  const session = await launchChrome(flags);
  try {
    const url = `${BASE_URL}/tools/spike/webgpu.html${query}`;
    const { logs, errors } = await openAndWait(session.cdp, url, 'window.__spike && window.__spike.info');
    const info = await session.cdp.eval('window.__spike.info');

    const targets = query.includes('forceWebGL=1') ? ['breakwater'] : [...ASSETS, 'TSL'];
    const results = [];
    for (const id of targets) {
      const res = await session.cdp.eval(`window.__spike.benchmarkAsset('${id}', ${BENCH_FRAMES})`);
      results.push(res);
    }

    const dataUrlTest = await session.cdp.eval('window.__spike.testDataUrl()');
    await session.cdp.eval(`window.__spike.benchmarkAsset('breakwater', 3)`);
    const breakwaterPng = await captureAndVerifyPng(session.cdp, query ? 'webgpu-fallback-breakwater.png' : 'webgpu-breakwater.png');

    let tslPng = null;
    if (!query) {
      await session.cdp.eval(`window.__spike.benchmarkAsset('TSL', 5)`);
      tslPng = await captureAndVerifyPng(session.cdp, 'webgpu-tsl-10k.png');
    }

    return { browserVersion: session.browserVersion, info, results, dataUrlTest, breakwaterPng, tslPng, logs, errors };
  } finally {
    session.close();
  }
}

async function main() {
  // Pastikan server lokal merespons
  const ping = await fetch(`${BASE_URL}/studio/index.html`).catch(() => null);
  if (!ping?.ok) {
    throw new Error(`Server lokal belum aktif di ${BASE_URL}. Jalankan: python3 serve.py ${PORT}`);
  }

  const gpuFlags = [
    '--enable-unsafe-webgpu',
    '--ignore-gpu-blocklist',
  ];

  console.log('1/4 Uji WebGL (index.html, Three.js 0.160)...');
  const webgl = await runWebGLTest(gpuFlags);

  console.log('2/4 Uji WebGPU + TSL (tools/spike/webgpu.html, Three.js 0.187, flags GPU)...');
  const webgpu = await runWebGPUTest(gpuFlags);

  console.log('3/4 Uji WebGPU headless TANPA flag khusus (cek perilaku default)...');
  const webgpuDefault = await runWebGPUTest([], '?forceWebGL=0');

  console.log('4/4 Uji WebGPURenderer mode fallback WebGL2 (?forceWebGL=1)...');
  const webgpuFallback = await runWebGPUTest(gpuFlags, '?forceWebGL=1');

  const report = {
    platform: `${os.platform()} ${os.arch()} (${os.release()})`,
    timestamp: new Date().toISOString(),
    webgl,
    webgpu,
    webgpuDefault: {
      info: webgpuDefault.info,
      errors: webgpuDefault.errors,
      logsCount: webgpuDefault.logs.length,
    },
    webgpuFallback: {
      info: webgpuFallback.info,
      breakwater: webgpuFallback.results[0],
      breakwaterPng: webgpuFallback.breakwaterPng,
      errors: webgpuFallback.errors,
    },
  };

  fs.writeFileSync(path.join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 2));
  console.log('\n=== RINGKASAN SPIKE ===');
  console.log('Platform:', report.platform);
  console.log('Browser :', webgl.browserVersion);
  console.log('WebGL   :', webgl.glInfo.renderer);
  console.log('WebGPU (flags GPU):', webgpu.info.backend, '| adapter:', JSON.stringify(webgpu.info.adapterInfo), `| init=${webgpu.info.initMs}ms | pmrem=${webgpu.info.pmremMs}ms`);
  console.log('WebGPU (default)  :', webgpuDefault.info.backend, '| adapter:', JSON.stringify(webgpuDefault.info.adapterInfo));
  console.log('WebGPU (fallback) :', webgpuFallback.info.backend, `| breakwater batch=${webgpuFallback.results[0]?.batchAvgMs}ms (submit=${webgpuFallback.results[0]?.submitAvgMs}ms, calls=${webgpuFallback.results[0]?.calls})`);

  console.log(`\n--- Perbandingan Rata-rata Render per Frame (${BENCH_FRAMES} frame batch, 1x sync akhir; submit=tanpa jeda GPU) ---`);
  for (const id of ASSETS) {
    const a = webgl.results.find((r) => r.id === id);
    const b = webgpu.results.find((r) => r.id === id);
    console.log(
      `${id.padEnd(12)} | tris GL=${String(a.tris).padStart(7)} GPU=${String(b.tris).padStart(7)} | calls GL=${String(a.calls).padStart(4)} GPU=${String(b.calls).padStart(4)} | WebGL(0.160) batch=${String(a.batchAvgMs).padStart(6)}ms (sub=${String(a.submitAvgMs).padStart(6)}ms) | WebGPU(0.187) batch=${String(b.batchAvgMs).padStart(6)}ms (sub=${String(b.submitAvgMs).padStart(6)}ms)`
    );
  }
  const tsl = webgpu.results.find((r) => r.id === 'TSL');
  console.log(`${'TSL 10k'.padEnd(12)} | tris=${String(tsl.tris).padStart(7)} | calls=${String(tsl.calls).padStart(4)} | WebGPU+Compute batch=${String(tsl.batchAvgMs).padStart(6)}ms (sub=${String(tsl.submitAvgMs).padStart(6)}ms, ${tsl.fps} fps)`);

  console.log('\n--- Cek Frame Headless PNG & toDataURL ---');
  console.log('WebGL breakwater PNG :', webgl.framePng);
  console.log('WebGPU breakwater PNG:', webgpu.breakwaterPng);
  console.log('WebGPU TSL 10k PNG   :', webgpu.tslPng);
  console.log('WebGPU toDataURL()   :', webgpu.dataUrlTest);
  console.log('\n--- Error / Warning ---');
  console.log('WebGL errors/logs    :', webgl.errors.length, '/', webgl.logs.length);
  console.log('WebGPU errors/logs   :', webgpu.errors.length, '/', webgpu.logs.length);
  if (webgpu.errors.length) console.log('WebGPU errors detail :', webgpu.errors);
  if (webgpu.logs.length) console.log('WebGPU logs detail   :', webgpu.logs.slice(0, 10));
}

main().catch((err) => {
  console.error('SPIKE GAGAL:', err);
  process.exit(1);
});
