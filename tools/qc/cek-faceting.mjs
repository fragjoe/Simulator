// Cek faceting / resolusi lengkung (R-SMOOTH-01) tanpa screenshot.
// Pemakaian:  node tools/qc/cek-faceting.mjs [kodeAset|semua] [port]
//   contoh:   node tools/qc/cek-faceting.mjs T      → hanya Truk Curah
//             node tools/qc/cek-faceting.mjs        → semua aset di REGISTRY
// Keluaran: laporan teks ringkas + out/qc/faceting.json (rincian per bagian).
//
// Cara kerja:
// - "Lengkung kasar": dari data resolusi tiap bentuk lengkung (arcInfo di helpers.js, ikut tersimpan saat mesh
//   digabung): sudut per potongan > SMOOTH.maxStepDeg + 2° dan panjang potongan ≥ SMOOTH.minChord
//   → siluet terlihat bersudut (contoh: ban 16 segmen = 22,5°/potongan).
// - "Pita bayangan": dari geometri asli: rusuk berbayang tajam dengan 4° ≤ θ < 30° dan muka ≥ SMOOTH.minChord
//   → lengkung terlihat berpita-pita karena normal datar (contoh: extrude tanpa normal halus).
//   Material flatShading (batu pemecah ombak) dilewati karena memang disengaja.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const want = (process.argv[2] || 'semua').toUpperCase();
const PORT = Number(process.argv[3] || 5191);
const URL = `http://127.0.0.1:${PORT}/`;

const viewerSrc = fs.readFileSync('src/viewer/viewer.js', 'utf8');
const modules = [...viewerSrc.matchAll(/^import \w+ from '\.\.\/(assets\/[^']+)';/gm)].map((m) => `/src/${m[1]}`);

async function waitForUrl(url, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch { /* tunggu */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ ...(channel ? { channel } : {}), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
    } catch { /* coba berikutnya */ }
  }
  throw new Error('Tidak dapat meluncurkan browser Playwright.');
}

const py = process.platform === 'win32' ? 'python' : 'python3';
const srv = spawn(py, ['serve.py', String(PORT)], { stdio: 'ignore' });
let browser;
try {
  await waitForUrl(URL);
  browser = await launchBrowser();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL, { waitUntil: 'networkidle' });

  const report = await page.evaluate(async ({ modules, want }) => {
    const THREE = await import('three');
    const H = await import('/src/core/helpers.js');
    const S = H.SMOOTH || { maxStepDeg: 10, minChord: 0.04 };
    const LIMIT = S.maxStepDeg + 2;
    const out = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();

    function analyzeMesh(mesh, parts) {
      const g = mesh.geometry;
      const pos = g.attributes.position, nor = g.attributes.normal;
      if (!pos || !nor) return;
      const idx = g.index;
      const triCount = idx ? idx.count / 3 : pos.count / 3;
      const sc = new THREE.Vector3();
      mesh.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
      const scale = Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z)) || 1;
      const vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
      const key = (i) => `${Math.round(pos.getX(i) * 2e3)},${Math.round(pos.getY(i) * 2e3)},${Math.round(pos.getZ(i) * 2e3)}`;
      const fN = new Float32Array(triCount * 3);
      const fA = new Float32Array(triCount);
      const edges = new Map();
      const partOf = (t) => {
        if (!parts) return mesh.name || '(tanpa nama)';
        for (const p of parts) if (t >= p.startFace && t < p.endFace) return p.name;
        return mesh.name || '(tanpa nama)';
      };
      for (let t = 0; t < triCount; t++) {
        const i0 = vi(t, 0), i1 = vi(t, 1), i2 = vi(t, 2);
        a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
        e1.subVectors(b, a); e2.subVectors(c, a);
        const n = e1.clone().cross(e2);
        const area2 = n.length();
        fA[t] = area2;
        if (area2 > 1e-12) n.divideScalar(area2);
        fN[t * 3] = n.x; fN[t * 3 + 1] = n.y; fN[t * 3 + 2] = n.z;
        const ids = [i0, i1, i2];
        for (let k = 0; k < 3; k++) {
          const p = ids[k], q = ids[(k + 1) % 3];
          const kp = key(p), kq = key(q);
          const ek = kp < kq ? `${kp}|${kq}` : `${kq}|${kp}`;
          const rec = edges.get(ek);
          if (!rec) edges.set(ek, { t, p, q, kp, n: 1 });
          else if (rec.n === 1) { rec.n = 2; rec.t2 = t; rec.p2 = p; rec.q2 = q; rec.kp2 = kp; }
          else rec.n++;
        }
      }
      const stats = new Map();
      const nA = new THREE.Vector3(), nB = new THREE.Vector3();
      for (const r of edges.values()) {
        if (r.n !== 2 || fA[r.t] < 1e-12 || fA[r.t2] < 1e-12) continue;
        const dot = fN[r.t * 3] * fN[r.t2 * 3] + fN[r.t * 3 + 1] * fN[r.t2 * 3 + 1] + fN[r.t * 3 + 2] * fN[r.t2 * 3 + 2];
        const theta = (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI;
        if (theta < 1) continue;
        a.fromBufferAttribute(pos, r.p); b.fromBufferAttribute(pos, r.q);
        const len = a.distanceTo(b);
        if (len < 1e-6) continue;
        const w = (Math.min(fA[r.t], fA[r.t2]) / len) * scale; // tinggi segitiga terpendek ke rusuk
        if (w < S.minChord) continue;
        // halus jika normal titik di kedua ujung sama untuk kedua segitiga
        const sameP = r.kp2 === r.kp ? [r.p, r.p2, r.q, r.q2] : [r.p, r.q2, r.q, r.p2];
        nA.fromBufferAttribute(nor, sameP[0]); nB.fromBufferAttribute(nor, sameP[1]);
        const s1 = nA.dot(nB) > 0.9994;
        nA.fromBufferAttribute(nor, sameP[2]); nB.fromBufferAttribute(nor, sameP[3]);
        const smooth = s1 && nA.dot(nB) > 0.9994;
        if (smooth || theta < 4 || theta >= 30) continue;
        const kind = 'pita';
        const name = partOf(r.t);
        const st = stats.get(name) || { kasar: 0, pita: 0, maxDeg: 0, maxW: 0 };
        st[kind]++;
        st.maxW = Math.max(st.maxW, w);
        stats.set(name, st);
      }
      return stats;
    }

    for (const m of modules) {
      const def = (await import(m)).default;
      if (want !== 'SEMUA' && def.code !== want) continue;
      const defaults = Object.fromEntries(Object.entries(def.params || {}).map(([k, v]) => [k, v.value]));
      const presets = Object.entries(def.presets || {});
      const configs = presets.length ? presets.map(([n, p]) => [n, { ...defaults, ...p }]) : [['default', defaults]];
      const seenGeo = new Set();
      const partStats = new Map();
      let tris = 0;
      const perConfig = [];
      for (const [cname, params] of configs) {
        const asset = def.create(params);
        asset.root.updateMatrixWorld(true);
        let ct = 0;
        const meshes = [];
        asset.root.traverse((o) => {
          if (!o.isMesh || !o.visible) return;
          const g = o.geometry;
          const n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
          ct += n * (o.isInstancedMesh ? o.count : 1);
          meshes.push(o);
        });
        perConfig.push({ preset: cname, tris: Math.round(ct) });
        tris = Math.max(tris, ct);
        for (const o of meshes) {
          if (o.material?.transparent && o.material.opacity < 0.5) continue;
          const gk = o.geometry.uuid;
          if (seenGeo.has(gk)) continue;
          seenGeo.add(gk);
          const parts = o.userData?.mergedParts;
          const sc = new THREE.Vector3();
          o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
          const scale = Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z)) || 1;
          const arcs = parts?.length ? parts.map((p) => [p.name, p.arc && { ...p.arc, chord: p.arc.chord * scale }]) : [[o.name || '(tanpa nama)', H.arcInfo ? H.arcInfo(o.geometry, scale) : null]];
          for (const [name, arc] of arcs) {
            if (!arc || arc.stepDeg <= LIMIT || arc.chord < S.minChord) continue;
            const prev = partStats.get(name) || { kasar: 0, pita: 0, maxDeg: 0, maxW: 0 };
            prev.kasar++;
            if (arc.stepDeg > prev.maxDeg) { prev.maxDeg = arc.stepDeg; prev.maxW = Math.max(prev.maxW, arc.chord); }
            partStats.set(name, prev);
          }
          if (o.material?.flatShading) continue;
          const st = analyzeMesh(o, parts);
          if (!st) continue;
          for (const [name, s] of st) {
            const prev = partStats.get(name) || { kasar: 0, pita: 0, maxDeg: 0, maxW: 0 };
            prev.pita += s.pita;
            partStats.set(name, prev);
          }
        }
      }
      const findings = [...partStats.entries()].map(([name, s]) => {
        const sev = (s.maxDeg >= 25 && s.maxW >= 0.1) || s.pita >= 200 ? 'Major' : s.kasar || s.pita >= 20 ? 'Minor' : 'Note';
        return { name, sev, ...s, maxDeg: +s.maxDeg.toFixed(1), maxW: +s.maxW.toFixed(3) };
      }).sort((x, y) => (x.sev === y.sev ? y.maxDeg - x.maxDeg || y.pita - x.pita : x.sev === 'Major' ? -1 : y.sev === 'Major' ? 1 : x.sev === 'Minor' ? -1 : 1));
      out.push({ code: def.code, id: def.id, maxTris: Math.round(tris), perConfig, findings });
    }
    return out;
  }, { modules, want });

  fs.mkdirSync('out/qc', { recursive: true });
  fs.writeFileSync(path.join('out/qc', 'faceting.json'), JSON.stringify(report, null, 2));
  for (const r of report) {
    const maj = r.findings.filter((f) => f.sev === 'Major').length;
    const min = r.findings.filter((f) => f.sev === 'Minor').length;
    console.log(`QC faceting ${r.code} (${r.id})  maks ${r.maxTris.toLocaleString('id-ID')} segitiga  Major ${maj}  Minor ${min}`);
    for (const f of r.findings.filter((f) => f.sev !== 'Note').slice(0, 8)) {
      const why = [f.kasar ? `lengkung kasar ${f.maxDeg}°/potongan (panjang ${f.maxW} m)` : '', f.pita ? `pita bayangan ${f.pita} rusuk` : ''].filter(Boolean).join(', ');
      console.log(`  [${f.sev}] ${r.code}:${f.name} ${why}`);
    }
    const rest = r.findings.filter((f) => f.sev !== 'Note').length - 8;
    if (rest > 0) console.log(`  … +${rest} bagian lain (lihat out/qc/faceting.json)`);
  }
  if (errors.length) console.log('Error halaman:', errors.slice(0, 3).join(' | '));
} finally {
  if (browser) await browser.close();
  srv.kill();
}
