// Skrip QC Playwright + forensik 3D aset A Kapal Tunda (tugboat, REF-022).
// Pemakaian: node tools/qc/qc-tugboat.mjs [port]
// Menguji semua preset (3 kelas × skema warna):
// 1. 0 error konsol/404, 0 NaN/normal nol, deterministik, anggaran kelas kapal (target ≤ 120k tris, batas 220k; ≤ 150 mesh).
// 2. Ukuran (loa, beam) & sarat: lunas = -draft; dek terendah di atas air; normal lambung & dinding menghadap keluar.
// 3. Propeler berjarak ≥ 0,15 m dari lambung; ujung daun di dalam Kort nozzle; kemudi ±35° tidak menyentuh propeler/nozzle/lambung.
// 4. Kait tunda ±80° tidak menabrak rumah/winch & tetap di dalam bulwark.
// 5. Penopang (R-MATE-02): alas perlengkapan ≤ 8 cm dari dek / dek anjungan / atap.
// 6. Audit pairwise AABB antar-perlengkapan berbeda (R-COLL-02).
// 7. Tali tunda (60 m, ayun 0/±30/±80°): > 1,6 m dari kait setinggi ≥ 0,85 m di atas dek, tidak menembus rumah & perlengkapan.
// 8. Socket lengkap & bertipe (towHook ↔ N.towPoint tow_line); demo(t) loop mulus (t = 0 ≈ t = 1).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5199);
const URL = `http://127.0.0.1:${PORT}/`;

async function waitForUrl(url, timeoutMs = 20000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch { /* tunggu */ }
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
  const dir = 'src/assets/kapal/tugboat';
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
      const def = (await import('/src/assets/kapal/tugboat/index.js')).default;
      const { hullForm } = await import('/src/assets/kapal/tugboat/hull.js');
      const { deckAt } = await import('/src/assets/kapal/tugboat/deck.js');
      const barge = (await import('/src/assets/kapal/barge/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const statsOf = (root) => {
        let tris = 0, meshes = 0, nan = 0, zeroN = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry || o.name === 'seaWater' || o.name === 'seaBed') return;
          meshes += 1;
          const g = o.geometry;
          const pos = g.attributes.position;
          tris += (g.index ? g.index.count / 3 : pos.count / 3) * (o.isInstancedMesh ? o.count : 1);
          for (let i = 0; i < pos.count; i++) if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) nan++;
          const n = g.attributes.normal;
          if (n) for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 1e-4) zeroN++;
        });
        return { tris: Math.round(tris), meshes, nan, zeroN };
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
      const bodyOf = (a) => { const b = a.root.getObjectByName('tugBody'); b.updateMatrixWorld(true); return b; };
      // Bagian (gabungan & tunggal) → {name, box} di koordinat tugBody
      const partsOf = (a) => {
        const body = bodyOf(a);
        const inv = body.matrixWorld.clone().invert();
        const parts = [];
        body.traverse((o) => {
          if (!o.isMesh || o.isInstancedMesh) return;
          const m = o.matrixWorld.clone().premultiply(inv);
          if (o.userData.mergedParts) {
            for (const p of o.userData.mergedParts) parts.push({ name: p.name, path: p.subPath.join('›'), box: p.box.clone().applyMatrix4(m) });
          } else {
            o.geometry.computeBoundingBox();
            parts.push({ name: o.name, path: o.name, box: o.geometry.boundingBox.clone().applyMatrix4(m) });
          }
        });
        return parts;
      };
      // verteks (koordinat tugBody) dari sebuah objek bernama
      const vertsOf = (a, obj) => {
        const body = bodyOf(a);
        const inv = body.matrixWorld.clone().invert();
        const vs = [];
        obj.updateMatrixWorld(true);
        obj.traverse((o) => {
          if (!o.isMesh) return;
          const m = o.matrixWorld.clone().premultiply(inv);
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) vs.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m));
        });
        return vs;
      };

      for (const [label, pr] of Object.entries(def.presets)) {
        const params = { ...defaults, ...pr };
        const a = def.create(params);
        const s = a.spec;
        const F = hullForm(s);
        const res = { label, fails: [], notes: [] };
        const fail = (m) => res.fails.push(m);
        const st = statsOf(a.root);
        res.stats = st;
        if (st.nan) fail(`NaN ${st.nan}`);
        if (st.zeroN) fail(`normal nol ${st.zeroN}`);
        if (st.tris > 220000) fail(`tris ${st.tris} > batas 220k`);
        else if (st.tris > 120000) res.notes.push(`tris ${st.tris} > target 120k (≤ batas 220k)`);
        if (st.meshes > 150) fail(`mesh ${st.meshes} > 150`);
        const a2 = def.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fail('tidak deterministik');

        // 2. ukuran & sarat
        const body = bodyOf(a);
        const box = new THREE.Box3().setFromObject(body, true);
        res.box = { L: +(box.max.x - box.min.x).toFixed(2), B: +(box.max.z - box.min.z).toFixed(2), minY: +box.min.y.toFixed(3), topY: +box.max.y.toFixed(2) };
        if (Math.abs(box.min.y + s.draft) > 0.03) fail(`lunas ${box.min.y.toFixed(3)} ≠ -sarat ${-s.draft}`);
        const hullOnly = a.root.getObjectByName('hullAssembly');
        let hx0 = Infinity, hx1 = -Infinity, hz = 0;
        hullOnly.traverse((o) => {
          if (!o.isMesh || !o.userData.mergedParts) return;
          for (const p of o.userData.mergedParts) if (['hullTopsides', 'hullBootTop', 'hullBottom'].includes(p.name)) { hx0 = Math.min(hx0, p.box.min.x); hx1 = Math.max(hx1, p.box.max.x); hz = Math.max(hz, p.box.max.z); }
        });
        res.hull = { loa: +(hx1 - hx0).toFixed(2), beam: +(2 * hz).toFixed(2) };
        if (Math.abs(hx1 - hx0 - s.loa) > 0.05) fail(`loa lambung ${(hx1 - hx0).toFixed(2)} ≠ ${s.loa}`);
        if (Math.abs(2 * hz - s.beam) > 0.05) fail(`beam lambung ${(2 * hz).toFixed(2)} ≠ ${s.beam}`);
        let fbMin = Infinity;
        for (let u = 0; u <= 1; u += 0.01) fbMin = Math.min(fbMin, F.sheer(u) - s.draft);
        res.freeboardMin = +fbMin.toFixed(2);
        if (fbMin < 0.3) fail(`lambung timbul ${fbMin.toFixed(2)} < 0,3 m`);
        // normal keluar (sisi lambung & dinding rumah)
        {
          let good = 0, tot = 0;
          a.root.traverse((o) => {
            if (!o.isMesh || !o.userData.mergedParts) return;
            const names = new Set(o.userData.mergedParts.map((p) => p.name));
            if (!['hullTopsides', 'hullBootTop', 'hullBottom', 'deckHouseWall', 'wheelhouseLowerWall', 'bulwarkOuter'].some((n) => names.has(n))) return;
            const pos = o.geometry.attributes.position, nor = o.geometry.attributes.normal;
            for (const p of o.userData.mergedParts) {
              if (!['hullTopsides', 'hullBootTop', 'deckHouseWall', 'wheelhouseLowerWall', 'bulwarkOuter'].includes(p.name)) continue;
              for (let f = p.startFace; f < p.endFace; f += 3) {
                const i = f * 3;
                const z = pos.getZ(i);
                if (Math.abs(z) < 0.6) continue;
                tot++;
                if (Math.sign(nor.getZ(i)) === Math.sign(z) || Math.abs(nor.getZ(i)) < 0.05) good++;
              }
            }
          });
          res.normalsOut = tot ? +(good / tot).toFixed(3) : null;
          if (tot && good / tot < 0.97) fail(`normal keluar hanya ${(100 * good / tot).toFixed(1)}%`);
        }

        // 3. propeler, nozzle, kemudi
        const P = s.prop;
        const props = ['propellerStbd', 'propellerPort'].map((n) => a.root.getObjectByName(n));
        let minClr = Infinity, maxTipR = 0;
        for (const pp of props) {
          for (const v of vertsOf(a, pp)) {
            minClr = Math.min(minClr, F.bottomY(v.x, v.z) - v.y);
            maxTipR = Math.max(maxTipR, Math.hypot(v.y - P.y, Math.abs(v.z) - P.z));
          }
        }
        res.propClearance = +minClr.toFixed(3);
        if (minClr < 0.15) fail(`propeler ↔ lambung ${minClr.toFixed(3)} m < 0,15`);
        if (s.nozzle) {
          res.nozzleTipGap = +(P.R + 0.03 - maxTipR).toFixed(3);
          if (maxTipR > P.R + 0.03 - 0.01) fail(`ujung daun ${maxTipR.toFixed(3)} menyentuh nozzle`);
        }
        let rudMin = Infinity, rudHull = Infinity;
        for (const ang of [-35, -20, 0, 20, 35]) {
          a.set('rudderAngle', ang);
          for (const n of ['rudderStbd', 'rudderPort']) {
            const rp = a.root.getObjectByName(n);
            for (const v of vertsOf(a, rp.getObjectByName('rudderBlade'))) {
              const radial = Math.hypot(v.y - P.y, Math.abs(v.z) - P.z);
              const aftFace = P.x - (s.nozzle ? 0.5 * P.R : 0.32 * P.R);
              if (radial < (s.nozzle ? P.R * 1.35 : P.R)) rudMin = Math.min(rudMin, aftFace - v.x);
              rudHull = Math.min(rudHull, F.bottomY(v.x, v.z) - v.y);
            }
          }
        }
        a.set('rudderAngle', 0);
        res.rudderToProp = +rudMin.toFixed(3);
        res.rudderToHull = +rudHull.toFixed(3);
        if (rudMin < 0.08) fail(`kemudi ↔ propeler/nozzle ${rudMin.toFixed(3)} m`);
        if (rudHull < 0.05) fail(`daun kemudi ↔ lambung ${rudHull.toFixed(3)} m`);

        // 4. kait tunda ±80°
        {
          const hp = a.root.getObjectByName('towHookPivot');
          const winchParts = partsOf(a).filter((p) => p.name.startsWith('winch'));
          let worst = null;
          for (let ang = -80; ang <= 80; ang += 10) {
            a.set('towHookSwing', ang);
            const vs = vertsOf(a, hp);
            const hb = new THREE.Box3().setFromPoints(vs);
            if (hb.max.x > s.xH0 - 0.1) worst = `kait ${ang}° menyentuh rumah (x ${hb.max.x.toFixed(2)})`;
            for (const w of winchParts) if (hb.clone().expandByScalar(-0.01).intersectsBox(w.box)) worst = `kait ${ang}° ↔ ${w.name}`;
            for (const v of vs) if (Math.abs(v.z) > F.bd(F.uAtX(v.x)) - 0.2) worst = `kait ${ang}° keluar bulwark`;
          }
          a.set('towHookSwing', 0);
          if (worst) fail(worst);
        }

        // 5. penopang (R-MATE-02)
        const parts = partsOf(a);
        const yBD = (() => { const b = parts.find((p) => p.name === 'bridgeDeck'); return b ? b.box.max.y : null; })();
        const yRoofTop = (() => { const b = parts.find((p) => p.name === 'wheelhouseRoof'); return b ? b.box.max.y : null; })();
        const deckItems = ['bollardBase', 'hBittBasePlate', 'winchSkid', 'windlassBedPlate', 'towHookBasePlate', 'towQuadrantFoot', 'mushroomVentStem', 'gooseneckVentCoaming', 'escapeHatchCoaming', 'hawseDeckPipe'];
        const mate = [];
        for (const p of parts) {
          let ref = null;
          if (deckItems.includes(p.name)) ref = Math.min(deckAt(F, p.box.min.x).y, deckAt(F, p.box.max.x).y);
          else if (['funnelFoundation', 'liferaftCradleLeg'].includes(p.name)) ref = yBD;
          else if (['mastBasePlate', 'radarPedestal', 'searchlightPedestal', 'fireMonitorPedestal', 'gpsPost'].includes(p.name)) ref = yRoofTop;
          if (ref === null) continue;
          const gap = p.box.min.y - ref;
          if (Math.abs(gap) > 0.08) mate.push(`${p.name} ${gap.toFixed(3)}`);
        }
        if (mate.length) fail(`penopang > 8 cm: ${mate.slice(0, 6).join('; ')}`);

        // 6. pairwise AABB antar-perlengkapan berbeda
        const groupOf = (n) => {
          const map = [
            ['hook', /^towHook(Base|Post|Gusset)|^towQuadrant/], ['winch', /^winch/], ['stair', /^stair/], ['bollard', /^bollard/],
            ['hBitt', /^hBitt/], ['mush', /^mushroomVent/], ['goose', /^gooseneckVent/], ['hatch', /^escapeHatch/],
            ['windlass', /^windlass|^chainSpurling/], ['hawse', /^hawseDeckPipe/], ['intake', /^airIntake/], ['raft', /^liferaft/],
            ['funnel', /^funnel|^exhaust/], ['radar', /^radarPedestal/], ['mast', /^mast|^radarMast/], ['search', /^searchlight/],
            ['fire', /^fireMonitor/], ['gps', /^gps/], ['stern', /^sternLight|^towingLight/],
          ];
          for (const [g, re] of map) if (re.test(n)) return g;
          return null;
        };
        const fit = parts.map((p) => ({ ...p, g: groupOf(p.name) })).filter((p) => p.g);
        const clashes = new Set();
        for (let i = 0; i < fit.length; i++) {
          for (let j = i + 1; j < fit.length; j++) {
            if (fit[i].g === fit[j].g) continue;
            const A = fit[i].box.clone().expandByScalar(-0.01);
            if (A.intersectsBox(fit[j].box)) clashes.add([fit[i].name, fit[j].name].sort().join(' ↔ '));
          }
        }
        if (clashes.size) fail(`tabrakan AABB: ${[...clashes].slice(0, 6).join('; ')}`);

        // 7. tali tunda
        {
          const bad = [];
          for (const ang of [0, 30, -30, 80, -80]) {
            a.set('towHookSwing', ang);
            a.set('towLineOut', 60);
            const line = a.root.getObjectByName('towLine');
            if (!line) { bad.push(`tali tidak muncul (${ang}°)`); continue; }
            const eye = a.sockets.towHook.getWorldPosition(new THREE.Vector3());
            body.worldToLocal(eye);
            const lv = vertsOf(a, line);
            // tali tidak boleh menembus perlengkapan dek (AABB bagian)
            const hitPart = fit.find((p) => p.g !== 'hook' && lv.some((v) => p.box.containsPoint(v)));
            if (hitPart) bad.push(`tali menembus ${hitPart.name} (${ang}°)`);
            for (const v of lv) {
              const u = F.uAtX(v.x);
              const inside = v.x > F.xS + 0.05 && Math.abs(v.z) < F.bd(u) - 0.05;
              if (!inside || v.distanceTo(eye) < 1.6) continue;
              if (v.y < F.sheer(u) + 0.85) { bad.push(`tali rendah di dek (${ang}°, x ${v.x.toFixed(1)})`); break; }
              if (v.x > s.xH0 - 0.05) { bad.push(`tali menembus rumah (${ang}°)`); break; }
            }
          }
          a.set('towLineOut', 0);
          a.set('towHookSwing', 0);
          if (bad.length) fail(bad.slice(0, 3).join('; '));
        }

        // 8. socket & demo
        const need = { towHook: 'tow_line', portHullContact: 'hull_fender', chock_bow: 'mooring_line', chock_stern: 'mooring_line' };
        for (const [n, t] of Object.entries(need)) if (a.sockets[n]?.userData.socketType !== t) fail(`socket ${n} ≠ ${t}`);
        const b = barge.create(Object.fromEntries(Object.entries(barge.params).map(([k, v]) => [k, v.value])));
        if (b.sockets.towPoint?.userData.socketType !== a.sockets.towHook.userData.socketType) fail('towHook tidak berpasangan dengan N.towPoint');
        a.demo(0);
        const v0 = Object.fromEntries(Object.keys(a.joints).map((k) => [k, a.get(k)]));
        a.demo(0.5);
        a.demo(1);
        for (const k of Object.keys(a.joints)) if (Math.abs((a.get(k) ?? 0) - (v0[k] ?? 0)) > 1e-6) fail(`demo tidak loop: ${k}`);
        res.prop = { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), R: P.R };
        out.push(res);
      }
      return out;
    });

    let failCount = 0;
    for (const r of results) {
      console.log(`\n■ ${r.label}`);
      console.log(`  tris ${r.stats.tris}, mesh ${r.stats.meshes}, ukuran lambung ${r.hull.loa} × ${r.hull.beam} m, total ${r.box.L} × ${r.box.B} m, lunas ${r.box.minY}, puncak +${r.box.topY} m, lambung timbul min ${r.freeboardMin} m`);
      console.log(`  propeler x ${r.prop.x} y ${r.prop.y} R ${r.prop.R} → jarak ke lambung ${r.propClearance} m${r.nozzleTipGap !== undefined ? `, celah ujung daun–nozzle ${r.nozzleTipGap} m` : ''}; kemudi ↔ propeler ${r.rudderToProp} m, ↔ lambung ${r.rudderToHull} m; normal keluar ${r.normalsOut}`);
      for (const n of r.notes) console.log(`  catatan: ${n}`);
      if (r.fails.length) { failCount += r.fails.length; for (const f of r.fails) console.log(`  ✗ ${f}`); } else console.log('  ✓ lulus semua cek');
    }
    if (srcIssues.length) { failCount += srcIssues.length; console.log(`\n✗ sumber tidak deterministik: ${srcIssues.join(', ')}`); }
    if (errors.length) { failCount += errors.length; console.log(`\n✗ error browser:\n  ${errors.slice(0, 10).join('\n  ')}`); }
    console.log(`\nHASIL: ${failCount ? `${failCount} masalah` : 'LULUS 100%'} (${results.length} preset)`);
    process.exitCode = failCount ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
}
run();
