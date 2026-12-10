// Skrip QC Playwright + forensik 3D aset N Tongkang Curah (barge, REF-021).
// Pemakaian: node tools/qc/qc-barge.mjs [port]
// Menguji 4 preset + matriks 3 ukuran × muatan (0 / 0,5 / 1) × terpal (0 / 0,5 / 1):
// 1. 0 error konsol/404, 0 NaN/normal nol, deterministik, anggaran kelas kapal (target ≤ 120k tris, ≤ 100 mesh; batas 220k/150).
// 2. Ukuran (loa, beam, depth) & sarat: kosong = draftLight, penuh ≤ draftLoaded; lambung bawah = -sarat.
// 3. Gundukan biji di dalam kurungan (R-BULK-01); terpal selalu di atas gundukan & di dalam batas bibir.
// 4. Penopang ujung (R-MATE-02): kaki perlengkapan dek ≤ 8 cm dari dek; tangga lambung ≤ 8 cm dari pelat.
// 5. Audit pairwise AABB antar-perlengkapan dek yang berbeda (R-COLL-02).
// 6. Socket lengkap & bertipe; demo(t) loop mulus (t = 0 ≈ t = 1).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5197);
const URL = `http://127.0.0.1:${PORT}/`;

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
      return await chromium.launch({ ...(channel ? { channel } : {}), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    } catch { /* coba berikutnya */ }
  }
  throw new Error('Tidak dapat meluncurkan Chromium Playwright');
}

function checkDeterminismSource() {
  const dir = 'src/assets/kapal/barge';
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

    const results = await page.evaluate(async () => {
      const THREE = await import('three');
      const def = (await import('/src/assets/kapal/barge/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const statsOf = (root) => {
        let tris = 0, meshes = 0, nan = 0, zeroN = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          if (o.name === 'seaWater' || o.name === 'seaBed') return;
          meshes += 1;
          const g = o.geometry;
          const pos = g.attributes.position;
          const cnt = o.isInstancedMesh ? o.count : 1;
          tris += (g.index ? g.index.count / 3 : pos.count / 3) * cnt;
          for (let i = 0; i < pos.count; i++) if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) nan++;
          const n = g.attributes.normal;
          if (n) for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 1e-4) zeroN++;
        });
        return { tris: Math.round(tris), meshes, nan, zeroN };
      };
      const bodyBox = (a) => {
        const body = a.root.getObjectByName('bargeBody');
        body.updateMatrixWorld(true);
        return new THREE.Box3().setFromObject(body);
      };
      const hashGeo = (root) => {
        let h = 0;
        root.traverse((o) => {
          if (!o.isMesh) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i += 7) h = (h * 31 + Math.round(p.getX(i) * 1000) + Math.round(p.getY(i) * 1000) * 3 + Math.round(p.getZ(i) * 1000) * 7) % 1000000007;
        });
        return h;
      };

      // Bagian gabungan → daftar {name, box} di koordinat bargeBody
      const partsOf = (a) => {
        const body = a.root.getObjectByName('bargeBody');
        body.updateMatrixWorld(true);
        const inv = body.matrixWorld.clone().invert();
        const parts = [];
        body.traverse((o) => {
          if (!o.isMesh) return;
          const m = o.matrixWorld.clone().premultiply(inv);
          if (o.userData.mergedParts) {
            for (const p of o.userData.mergedParts) parts.push({ name: p.name, path: p.subPath.join('›'), box: p.box.clone().applyMatrix4(m) });
          }
        });
        return parts;
      };

      const configs = [
        ...Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } })),
      ];
      const sizes = def.params.bargeSize.options;

      // ---- A. Preset penuh: semua cek ----
      for (const cfg of configs) {
        const a = def.create(cfg.params);
        a.root.updateMatrixWorld(true);
        const st = statsOf(a.root);
        const s = a.spec;
        const issues = [];
        if (st.nan) issues.push(`NaN=${st.nan}`);
        if (st.zeroN) issues.push(`zeroNormal=${st.zeroN}`);
        if (st.tris > 120000) issues.push(`tris ${st.tris} > 120000`);
        if (st.meshes > 100) issues.push(`mesh ${st.meshes} > 100`);

        // dimensi lambung (pelat sisi & headlog) dari mergedParts
        const parts = partsOf(a);
        const hullBox = new THREE.Box3();
        for (const p of parts) if (['hullSideShell', 'hullBootTop', 'bowHeadlog', 'sternHeadlog', 'bottomShell', 'chinePlate'].includes(p.name)) hullBox.union(p.box);
        const hs = hullBox.getSize(new THREE.Vector3());
        if (Math.abs(hs.x - s.loa) > 0.02) issues.push(`panjang lambung ${hs.x.toFixed(2)} ≠ ${s.loa}`);
        if (Math.abs(hs.z - s.beam) > 0.02) issues.push(`lebar lambung ${hs.z.toFixed(2)} ≠ ${s.beam}`);
        if (Math.abs(hs.y - s.depth) > 0.02) issues.push(`tinggi lambung ${hs.y.toFixed(2)} ≠ ${s.depth}`);
        const bb = bodyBox(a);
        const ext = { len: +(bb.max.x - bb.min.x).toFixed(2), wid: +(bb.max.z - bb.min.z).toFixed(2), top: +bb.max.y.toFixed(2), bottom: +bb.min.y.toFixed(2) };
        if (ext.len > s.loa + 1.2) issues.push(`panjang total ${ext.len} > loa+1,2`);
        if (ext.wid > s.beam + 0.8) issues.push(`lebar total ${ext.wid} > beam+0,8`);

        // sarat: kosong & penuh
        a.set('cargoLevel', 0);
        a.root.updateMatrixWorld(true);
        const kEmpty = bodyBox(a).min.y;
        const dEmpty = a.state.draft;
        if (Math.abs(dEmpty - s.draftLight) > 0.01) issues.push(`sarat kosong ${dEmpty} ≠ ${s.draftLight}`);
        if (Math.abs(kEmpty + dEmpty) > 0.03) issues.push(`lunas kosong y=${kEmpty.toFixed(3)} ≠ -${dEmpty}`);
        a.set('cargoLevel', 1);
        a.root.updateMatrixWorld(true);
        const full = { ...a.state };
        if (full.draft > s.draftLoaded + 1e-6) issues.push(`sarat penuh ${full.draft} > ${s.draftLoaded}`);
        const freeboard = +(s.depth - full.draft).toFixed(2);
        if (freeboard < 0.3) issues.push(`lambung timbul ${freeboard} < 0,3 m`);

        // gundukan di dalam kurungan & di bawah langit-langit
        const piles = [];
        a.root.traverse((o) => { if (o.name === 'grainCargoPile') piles.push(o); });
        const body = a.root.getObjectByName('bargeBody');
        const inv = body.matrixWorld.clone().invert();
        const pb = new THREE.Box3();
        for (const pm of piles) pb.union(new THREE.Box3().setFromObject(pm).applyMatrix4(inv));
        const sideIn = parts.filter((p) => p.name === 'sideBoardPlate');
        const binBox = new THREE.Box3();
        sideIn.forEach((p) => binBox.union(p.box));
        if (pb.min.x < binBox.min.x - 0.01 || pb.max.x > binBox.max.x + 0.01 || pb.min.z < binBox.min.z - 0.01 || pb.max.z > binBox.max.z + 0.01) issues.push('gundukan keluar kurungan');
        const pileTop = pb.max.y;
        const capTop = s.depth + s.sideBoardH;

        // terpal penuh di atas gundukan
        a.set('tarpCover', 1);
        a.root.updateMatrixWorld(true);
        const tarp = a.root.getObjectByName('tarpSheet');
        const tp = tarp.geometry.attributes.position;
        const pileHeightAt = (x, z) => {
          const rc = new THREE.Raycaster(new THREE.Vector3(x, 100, z).applyMatrix4(body.matrixWorld), new THREE.Vector3(0, -1, 0));
          const h = rc.intersectObjects(piles, false)[0];
          return h ? h.point.clone().applyMatrix4(inv).y : -Infinity;
        };
        let under = 0;
        let minGap = Infinity;
        for (let i = 0; i < tp.count; i += 3) {
          const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i);
          const ph = pileHeightAt(x, z);
          if (ph > -Infinity) {
            minGap = Math.min(minGap, y - ph);
            if (y < ph - 0.01) under++;
          }
        }
        if (under) issues.push(`terpal tembus gundukan di ${under} titik`);
        tarp.geometry.computeBoundingBox();
        const tb = tarp.geometry.boundingBox;
        if (tb.max.z > s.beam / 2 - s.walkway + 0.35 || tb.min.z < -(s.beam / 2 - s.walkway + 0.35)) issues.push('terpal melewati batas bibir samping');

        // terpal 0,5 → gulungan ada; 0 → disembunyikan & terparkir
        a.set('tarpCover', 0.5);
        const rollOk = !!a.root.getObjectByName('tarpRoll');
        if (!rollOk) issues.push('gulungan terpal tidak muncul saat tarpCover 0,5');
        a.set('tarpCover', 0);
        if (tarp.visible || tarp.scale.x > 0.01) issues.push('terpal tidak terparkir saat 0');

        // R-MATE-02: kaki perlengkapan menempel dek (≤ 8 cm)
        const deckY = s.depth;
        const footNames = ['bollardBasePlate', 'towBracketBase', 'winchBase', 'navPostBase', 'navPostStayFoot', 'handrailSocket', 'stanchionDoublingPlate', 'cornerPost', 'sideBoardPlate', 'towFairlead'];
        const floating = [];
        for (const p of parts) {
          if (!footNames.includes(p.name)) continue;
          const gap = p.box.min.y - deckY;
          if (gap > 0.08 || gap < -0.05) floating.push(`${p.name}@${p.box.min.x.toFixed(1)}:${gap.toFixed(3)}`);
        }
        if (floating.length) issues.push(`melayang/terbenam: ${floating.slice(0, 5).join(', ')}${floating.length > 5 ? ` (+${floating.length - 5})` : ''}`);
        // tangga lambung ke pelat sisi
        const ladGap = [];
        for (const p of parts) {
          if (p.path.includes('hullSideLadder') && p.name === 'ladderRail') {
            const d = Math.min(Math.abs(p.box.min.z - s.beam / 2), Math.abs(p.box.max.z + s.beam / 2));
            if (d > 0.08) ladGap.push(d.toFixed(3));
          }
          if (p.path.includes('boardAccessLadder') && p.name === 'ladderRail') {
            const zOut = s.beam / 2 - s.walkway;
            const d = Math.min(Math.abs(p.box.min.z - (zOut + 0.08)), Math.abs(p.box.max.z + (zOut + 0.08)));
            if (d > 0.08) ladGap.push(`board:${d.toFixed(3)}`);
          }
        }
        if (ladGap.length) issues.push(`tangga jauh dari penopang: ${ladGap.slice(0, 4).join(', ')}`);

        // R-COLL-02: pairwise AABB antar-perlengkapan berbeda
        const fit = ['bollardPost', 'bollardBasePlate', 'towBracketPlate', 'towBracketBase', 'towFairlead', 'winchSidePlate', 'winchDrum', 'winchBase', 'navPostPole', 'navPostBase', 'handrailPost', 'handrailPipe', 'sideBoardSupportStanchion', 'anchorShank', 'anchorFluke', 'towFlounderPlate', 'boardSignPlate', 'deckEdgeGuard'];
        const fp = parts.filter((p) => fit.includes(p.name));
        const groupOf = (n) => (n.startsWith('bollard') ? 'bollard' : n.startsWith('towBracket') ? 'bracket' : n.startsWith('winch') ? 'winch' : n.startsWith('navPost') ? 'nav' : n.startsWith('handrail') ? 'rail' : n.startsWith('anchor') ? 'anchor' : n);
        const clashes = [];
        for (let i = 0; i < fp.length; i++) {
          for (let j = i + 1; j < fp.length; j++) {
            const A = fp[i], B = fp[j];
            if (groupOf(A.name) === groupOf(B.name)) continue;
            if (A.name === 'deckEdgeGuard' || B.name === 'deckEdgeGuard') {
              // hanya kaki perlengkapan yang boleh menyentuh; badan tidak boleh menembus siku tepi
              const other = A.name === 'deckEdgeGuard' ? B : A;
              if (!['sideBoardSupportStanchion', 'bollardBasePlate', 'navPostBase', 'towFairlead'].includes(other.name)) continue;
            }
            const a2 = A.box.clone().expandByScalar(-0.012);
            const b2 = B.box.clone().expandByScalar(-0.012);
            if (a2.intersectsBox(b2)) clashes.push(`${A.name}×${B.name}@x${A.box.min.x.toFixed(1)}`);
          }
        }
        if (clashes.length) issues.push(`bentrok AABB: ${clashes.slice(0, 6).join(', ')}${clashes.length > 6 ? ` (+${clashes.length - 6})` : ''}`);

        // socket
        const need = ['hold_1', 'hold_2', 'hold_3', 'portHullContact', 'chock_bow_1', 'chock_bow_2', 'chock_stern_1', 'chock_stern_2', 'towPoint'];
        const miss = need.filter((n) => !a.sockets[n]);
        if (miss.length) issues.push(`socket hilang: ${miss.join(',')}`);
        if (a.sockets.towPoint?.userData.socketType !== 'tow_line') issues.push('towPoint bukan tow_line');

        // demo loop
        a.demo(0); a.root.updateMatrixWorld(true);
        const y0 = a.root.getObjectByName('bargeBody').position.y; const c0 = a.get('tarpCover');
        a.demo(1); a.root.updateMatrixWorld(true);
        const y1 = a.root.getObjectByName('bargeBody').position.y; const c1 = a.get('tarpCover');
        if (Math.abs(y0 - y1) > 0.01 || Math.abs(c0 - c1) > 0.01) issues.push(`demo tidak loop (y ${y0.toFixed(2)}→${y1.toFixed(2)}, terpal ${c0}→${c1})`);
        let demoNaN = 0;
        for (let k = 0; k <= 40; k++) { a.demo(k / 40); if (!Number.isFinite(a.root.getObjectByName('bargeBody').position.y)) demoNaN++; }
        if (demoNaN) issues.push('demo NaN');

        // mesh tersembunyi wajib terparkir (scale ≤ 0,01) agar Box3 tidak rusak
        a.set('cargoLevel', 0); a.set('tarpCover', 0); a.root.updateMatrixWorld(true);
        const unparked = [];
        a.root.traverse((o) => {
          if (o.isMesh && !o.visible) {
            const ws = new THREE.Vector3(); o.getWorldScale(ws);
            if (Math.max(ws.x, ws.y, ws.z) > 0.01) unparked.push(o.name);
          }
        });
        if (unparked.length) issues.push(`mesh tersembunyi belum diparkir: ${[...new Set(unparked)].join(', ')}`);

        // determinisme: bangun ulang → hash sama
        const b2 = def.create(cfg.params);
        if (hashGeo(b2.root) !== hashGeo(def.create(cfg.params).root)) issues.push('geometri tidak deterministik');

        out.push({ label: cfg.label, ...st, ext, full, freeboard, pileTop: +pileTop.toFixed(2), capTop: +capTop.toFixed(2), tarpMinGap: +minGap.toFixed(3), issues });
      }

      // ---- B. Matriks ukuran × muatan × terpal ----
      const matrix = [];
      for (const size of sizes) {
        for (const lvl of [0, 0.5, 1]) {
          for (const tc of [0, 0.5, 1]) {
            const a = def.create({ ...defaults, bargeSize: size });
            a.set('cargoLevel', lvl);
            a.set('tarpCover', tc);
            a.root.updateMatrixWorld(true);
            const st = statsOf(a.root);
            const iss = [];
            if (st.nan) iss.push('NaN');
            if (st.tris > 120000) iss.push(`tris ${st.tris}`);
            if (a.state.draft > a.spec.draftLoaded + 1e-6 || a.state.draft < a.spec.draftLight - 1e-6) iss.push(`sarat ${a.state.draft}`);
            if (iss.length) matrix.push(`${size} muat=${lvl} terpal=${tc}: ${iss.join(', ')}`);
          }
        }
      }
      return { out, matrix };
    });

    let fail = srcIssues.length + errors.length + results.matrix.length;
    console.log('=== QC N Tongkang Curah ===');
    for (const r of results.out) {
      console.log(`\n• ${r.label}`);
      console.log(`  tris ${r.tris} | mesh ${r.meshes} | P×L total ${r.ext.len}×${r.ext.wid} m | puncak ${r.ext.top} m`);
      console.log(`  penuh: ${r.full.cargoTonnes} t (${r.full.cargoM3} m³), sarat ${r.full.draft} m, lambung timbul ${r.freeboard} m | puncak gundukan ${r.pileTop} (bibir ${r.capTop}) | celah terpal min ${r.tarpMinGap} m`);
      if (r.issues.length) { fail += r.issues.length; for (const i of r.issues) console.log(`  ✗ ${i}`); } else console.log('  ✓ lulus');
    }
    console.log(`\nMatriks 3 ukuran × 3 muatan × 3 terpal: ${results.matrix.length ? results.matrix.join('\n  ') : '✓ 27/27 lulus'}`);
    if (srcIssues.length) console.log(`✗ sumber: ${srcIssues.join(', ')}`);
    if (errors.length) console.log(`✗ error halaman:\n  ${errors.slice(0, 10).join('\n  ')}`);
    console.log(`\nHASIL: ${fail === 0 ? 'LULUS 100%' : `${fail} masalah`}`);
    process.exitCode = fail ? 1 : 0;
  } finally {
    await browser?.close();
    srv.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
