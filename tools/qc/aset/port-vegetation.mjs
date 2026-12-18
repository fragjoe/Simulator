// Skrip QC Browser Orca aset TR Tumbuhan Jalan & Kantor Pelabuhan (port-vegetation).
// Pemakaian: node tools/qc/qc.mjs aset port-vegetation
// Menguji:
// 1. Seluruh 6 preset spesies + seluruh 4 tipe alas/planter + variasi parameter (height/spread/lean/density/tone/seed).
// 2. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, deterministik (R-DET-01).
// 3. minY = 0 (±2 cm) & Box3 cepat vs presisi ≤ 2 cm saat statis dan sepanjang demo(t).
// 4. Joint windSway (-1..1) & windDir (0..360°) benar-benar mengubah orientasi tajuk.
// 5. Socket groundBase (ground_mount) tepat di y = 0.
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
  const dir = 'src/assets/properti/port-vegetation';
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
    browser = await launchOrcaBrowser({ port: PORT });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(URL, { waitUntil: 'networkidle' });

    const results = await page.evaluate(async (tol) => {
      const THREE = await import('three');
      const def = (await import('/src/assets/properti/port-vegetation/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const cases = [
        ...Object.entries(def.presets).map(([name, ov]) => ({ name, params: { ...defaults, ...ov } })),
        {
          name: 'Uji Pot Beton Kotak (Tabebuya Pink)',
          params: { ...defaults, species: 'Tabebuya', height: 5.4, canopySpread: 1.25, trunkLean: 0.16, leafDensity: 1.2, foliageTone: 'Bunga Pink', baseType: 'Pot Beton Kotak', seed: 88 },
        },
        {
          name: 'Uji Semak Tanah Bebas (Hijau Segar)',
          params: { ...defaults, species: 'Semak & Pot Kantor', height: 1.0, canopySpread: 1.2, trunkLean: 0.12, leafDensity: 0.8, foliageTone: 'Hijau Segar', baseType: 'Tanah / Bebas', seed: 105 },
        },
      ];

      for (const tc of cases) {
        const a = def.create(tc.params);
        const a2 = def.create(tc.params);
        const fails = [];

        let tris = 0, meshes = 0, nan = 0, zeroN = 0, negScale = 0;
        a.root.updateMatrixWorld(true);
        a.root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          meshes++;
          const g = o.geometry;
          const pos = g.attributes.position;
          const nor = g.attributes.normal;
          tris += (g.index ? g.index.count / 3 : pos.count / 3);
          for (let i = 0; i < pos.count; i++) {
            if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) nan++;
          }
          if (nor) {
            for (let i = 0; i < nor.count; i++) {
              const l = Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i));
              if (!Number.isFinite(l) || l < 0.01) zeroN++;
            }
          }
          if (o.matrixWorld.determinant() < -1e-6) negScale++;
        });

        const exact1 = new THREE.Box3().setFromObject(a.root, true);
        const fast1 = new THREE.Box3().setFromObject(a.root);
        const exact2 = new THREE.Box3().setFromObject(a2.root, true);
        const sz = new THREE.Vector3();
        exact1.getSize(sz);

        if (nan > 0) fails.push(`NaN vertex: ${nan}`);
        if (zeroN > 0) fails.push(`normal nol: ${zeroN}`);
        if (negScale > 0) fails.push(`skala negatif: ${negScale}`);

        // Cek anti-inside-out (R-MESH-02) untuk setiap mesh satu sisi (FrontSide)
        const _v0 = new THREE.Vector3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
        const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _fn = new THREE.Vector3(), _vn = new THREE.Vector3();
        a.root.traverse((o) => {
          if (!o.isMesh || !o.geometry || o.material?.side !== THREE.FrontSide) return;
          const pos = o.geometry.attributes.position;
          const nor = o.geometry.attributes.normal;
          const idx = o.geometry.index;
          const nTris = idx ? idx.count / 3 : pos.count / 3;
          let vol = 0, negN = 0;
          for (let t = 0; t < nTris; t++) {
            const i0 = idx ? idx.getX(t * 3) : t * 3;
            const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
            const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
            _v0.fromBufferAttribute(pos, i0); _v1.fromBufferAttribute(pos, i1); _v2.fromBufferAttribute(pos, i2);
            vol += _v0.dot(_fn.crossVectors(_v1, _v2)) / 6;
            _e1.subVectors(_v1, _v0); _e2.subVectors(_v2, _v0);
            _fn.crossVectors(_e1, _e2);
            if (_fn.lengthSq() > 1e-12 && nor) {
              _vn.fromBufferAttribute(nor, i0).add(_e1.fromBufferAttribute(nor, i1)).add(_e2.fromBufferAttribute(nor, i2));
              if (_fn.dot(_vn) < 0) negN++;
            }
          }
          if (vol < -1e-4) fails.push(`mesh terbalik (inside-out): ${o.name} (vol=${vol.toFixed(3)})`);
          if (negN > 0) fails.push(`normal terbalik: ${o.name} (${negN} tris)`);
        });
        if (Math.abs(exact1.min.y) > tol) fails.push(`minY=${exact1.min.y.toFixed(3)} m ≠ 0`);
        if (Math.abs(exact1.min.y - exact2.min.y) > 1e-6 || Math.abs(exact1.max.y - exact2.max.y) > 1e-6) {
          fails.push('tidak deterministik');
        }

        let worstGap = exact1.min.y - fast1.min.y;
        for (let i = 0; i <= 10; i++) {
          a.demo(i / 10);
          a.root.updateMatrixWorld(true);
          const f = new THREE.Box3().setFromObject(a.root);
          const ex = new THREE.Box3().setFromObject(a.root, true);
          worstGap = Math.max(worstGap, ex.min.y - f.min.y);
        }
        if (worstGap > tol) fails.push(`Box3 gap=${worstGap.toFixed(3)} m > ${tol}`);

        // Uji joint windSway & windDir benar-benar menggerakkan tajuk
        a.set('windDir', 0);
        a.set('windSway', 0);
        const swayPivot = a.joints.windSway?.pivots?.[0]?.obj;
        const rot0 = swayPivot ? swayPivot.rotation.z : 0;
        a.set('windSway', 1);
        const rot1 = swayPivot ? swayPivot.rotation.z : 0;
        if (!swayPivot || Math.abs(rot1 - rot0) < 0.01) fails.push('joint windSway tidak memutar tajuk');
        a.set('windDir', 90);
        const rotX = swayPivot ? swayPivot.rotation.x : 0;
        if (!swayPivot || Math.abs(rotX) < 0.01) fails.push('joint windDir tidak mengubah sumbu ayun');

        // Cek anti-melayang antar-subbagian (mergedParts) di semua 6 spesies & 4 tipe alas
        const subBoxes = [];
        const tv = new THREE.Vector3();
        a.root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          const pos = o.geometry.attributes.position;
          const idx = o.geometry.index;
          const mps = o.userData?.mergedParts;
          if (mps?.length) {
            for (const mp of mps) {
              const b = new THREE.Box3();
              for (let t = mp.startFace; t < mp.endFace; t++) {
                for (let k = 0; k < 3; k++) {
                  const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
                  tv.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
                  b.expandByPoint(tv);
                }
              }
              if (!b.isEmpty()) subBoxes.push({ name: mp.name, box: b });
            }
          } else {
            subBoxes.push({ name: o.name || 'mesh', box: new THREE.Box3().setFromObject(o, true) });
          }
        });
        for (let i = 0; i < subBoxes.length; i++) {
          let minG = Infinity;
          for (let j = 0; j < subBoxes.length; j++) {
            if (i === j) continue;
            const A = subBoxes[i].box, B = subBoxes[j].box;
            const dx = Math.max(0, A.min.x - B.max.x, B.min.x - A.max.x);
            const dy = Math.max(0, A.min.y - B.max.y, B.min.y - A.max.y);
            const dz = Math.max(0, A.min.z - B.max.z, B.min.z - A.max.z);
            const g = Math.hypot(dx, dy, dz);
            if (g < minG) minG = g;
            if (minG <= 0.04) break;
          }
          if (minG > 0.04) fails.push(`bagian melayang: ${subBoxes[i].name} (${(minG * 100).toFixed(1)} cm)`);
        }

        // Cek socket groundBase
        const sb = a.sockets.groundBase;
        if (!sb) fails.push('socket groundBase hilang');
        else {
          const wp = new THREE.Vector3();
          sb.getWorldPosition(wp);
          if (Math.abs(wp.y) > 1e-4) fails.push(`socket groundBase y=${wp.y}`);
        }

        a.dispose();
        a2.dispose();
        out.push({
          name: tc.name,
          tris: Math.round(tris),
          meshes,
          size: [Number(sz.x.toFixed(2)), Number(sz.y.toFixed(2)), Number(sz.z.toFixed(2))],
          worstGap: Number(worstGap.toFixed(4)),
          fails,
        });
      }
      return out;
    }, TOL);

    let failed = srcIssues.length + errors.length;
    console.log('=== QC MENDALAM TR (Tumbuhan Jalan & Kantor) ===');
    for (const r of results) {
      const ok = r.fails.length === 0;
      if (!ok) failed++;
      console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${r.name.padEnd(36)}  ${(r.tris / 1000).toFixed(1)}k tris  ${r.meshes} mesh  uk ${r.size.join('×')} m  gap ${r.worstGap.toFixed(3)} m`);
      for (const f of r.fails) console.log(`  [FAIL] ${f}`);
    }
    for (const s of srcIssues) console.log(`[FAIL] Determinisme sumber: ${s}`);
    for (const e of errors) console.log(`[FAIL] ${e}`);
    console.log(`\nHASIL QC TR: ${failed === 0 ? 'LULUS' : 'GAGAL'}`);
    process.exitCode = failed === 0 ? 0 : 1;
  } finally {
    if (browser) await browser.close();
    if (srv) srv.kill();
  }
}

run();
