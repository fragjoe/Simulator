// Skrip QC Browser Orca + forensik 3D khusus aset U Ship Unloader (shipUnloader, REF-018).
// Menguji 4 preset + 2 varian gauge 30,48 m (rantai & sekrup):
// 1. Alas tepat y = 0, 0 error/404/NaN/normal nol, determinisme, anggaran (<= 150k tris, <= 150 mesh).
// 2. Socket rel tepat di z = ±gauge/2 & y = puncak kepala rel; outChute di atas feedIn V (1,20 m).
// 3. Sapuan pose (slew × luff × kick × teleskopik): lengan tidak menembus portal/turret,
//    boom tidak menembus turret/portal, lengan tidak menembus girder boom (R-COLL-02/03).
// 4. Silinder luffing tetap tersambung & panjang rod masuk akal di seluruh luff (R-KIN-02).
// 5. demo(t) aman lantai (minY >= 0) di 101 sampel.
// 6. Jangkauan ke palka kapal K (Panamax/Supramax/Handysize, kosong & penuh): lolos coaming saat
//    naik, sampai dasar palka kosong, cakupan lebar palka (spek §2.3).
import { launchOrcaBrowser, isUrlReachable } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;

async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* tunggu */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}
async function launchBrowser() {
  return await launchOrcaBrowser({ port: PORT });
}
function checkDeterminism() {
  const dir = 'src/assets/alat/ship-unloader';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const t = fs.readFileSync(path.join(dir, fn), 'utf8');
    if (/\bMath\.random\s*\(/.test(t)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(t)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

const py = process.platform === 'win32' ? 'python' : 'python3';
const det = checkDeterminism();
const srv = (await isUrlReachable(URL)) ? null : spawn(py, ['-u', 'serve.py', String(PORT)], { stdio: 'ignore' });
let browser;
let exitCode = 0;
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
    const def = (await import('/src/assets/alat/ship-unloader/index.js')).default;
    const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
    const configs = [
      ...Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } })),
      { label: 'Rantai · Rel Dermaga 30,48 m', params: { ...defaults, unloaderType: 'chainLeg', railGauge: 30.48 } },
      { label: 'Sekrup · Rel Dermaga 30,48 m', params: { ...defaults, unloaderType: 'screw', railGauge: 30.48 } },
    ];

    // 📐 data kapal K (spek/bulk-carrier.md) + ❓ tata letak dermaga: lantai 3,5 m di atas air, rel laut 2,5 m dari bibir, fender 1,8 m
    const SHIPS = {
      Panamax: { beam: 32.26, depth: 20.15, dL: 14.5, dB: 7.5, coam: 1.25, wid: 15.0 },
      Supramax: { beam: 32.26, depth: 18.5, dL: 13.3, dB: 6.8, coam: 1.25, wid: 16.0 },
      Handysize: { beam: 28.4, depth: 15.2, dL: 10.4, dB: 5.5, coam: 1.2, wid: 14.5 },
    };
    const DOUBLE_BOTTOM = 2.2; // 📐 spek K
    const WATER_Y = -(3.5 + 0.09 - 0.065); // muka air dalam koordinat aset (y = 0 = bawah flens roda)

    const worldVerts = (root, step = 4, filter = null) => {
      const pts = [];
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.visible) return;
        if (filter && !filter(o)) return;
        const pos = o.geometry.attributes.position;
        if (!pos) return;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          pts.push(v.x, v.y, v.z);
        }
      });
      return pts;
    };
    // Kotak bagian dalam rangka lokal `root` (AABB tidak melar karena rotasi grup induk).
    const partBoxes = (root, exclude = [], skip = []) => {
      const boxes = [];
      root.updateMatrixWorld(true);
      const inv = root.matrixWorld.clone().invert();
      boxes.frame = root;
      const under = (o) => { for (let q = o; q; q = q.parent) if (skip.includes(q)) return true; return false; };
      root.traverse((o) => {
        if (!o.isMesh || under(o)) return;
        const parts = o.userData.mergedParts;
        if (parts) {
          for (const p of parts) {
            if (exclude.some((e) => p.name.startsWith(e))) continue;
            boxes.push({ name: p.name, box: p.box.clone().applyMatrix4(o.matrixWorld.clone().premultiply(inv)).expandByScalar(-0.01) });
          }
        }
      });
      return boxes;
    };
    const hits = (ptsW, boxes) => {
      const found = new Map();
      let pts = ptsW;
      if (boxes.frame) {
        const inv = boxes.frame.matrixWorld.clone().invert();
        const e = inv.elements;
        pts = new Array(ptsW.length);
        for (let i = 0; i < ptsW.length; i += 3) {
          const x = ptsW[i], y = ptsW[i + 1], z = ptsW[i + 2];
          pts[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
          pts[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
          pts[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        }
      }
      for (const b of boxes) {
        const { min, max } = b.box;
        for (let i = 0; i < pts.length; i += 3) {
          const x = pts[i], y = pts[i + 1], z = pts[i + 2];
          if (x > min.x && x < max.x && y > min.y && y < max.y && z > min.z && z < max.z) {
            found.set(b.name, (found.get(b.name) ?? 0) + 1);
            break;
          }
        }
      }
      return [...found.keys()];
    };

    const out = [];
    for (const cfg of configs) {
      const a = def.create(cfg.params);
      const Q = a._qc;
      const S = Q.S;
      a.root.updateMatrixWorld(true);
      const issues = [];
      const notes = [];

      // ---- 1. dasar ----
      const box = new THREE.Box3().setFromObject(a.root);
      let tris = 0, meshes = 0, nan = 0, zeroN = 0;
      a.root.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        meshes++;
        const g = o.geometry, pos = g.attributes.position;
        tris += ((g.index ? g.index.count : pos.count) / 3) * (o.isInstancedMesh ? o.count : 1);
        for (let i = 0; i < pos.count; i++) if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) nan++;
        const n = g.attributes.normal;
        if (n) for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 1e-4) zeroN++;
      });
      if (Math.abs(box.min.y) > 0.02) issues.push(`minY=${box.min.y.toFixed(3)}`);
      if (nan) issues.push(`NaN=${nan}`);
      if (zeroN) issues.push(`zeroNormal=${zeroN}`);
      if (tris > 150000) issues.push(`tris=${Math.round(tris)} > 150000`);
      if (meshes > 150) issues.push(`meshes=${meshes} > 150`);

      // ---- 2. socket ----
      const sp = (n) => a.sockets[n].getWorldPosition(new THREE.Vector3());
      const rs = sp('railContactSea'), rl = sp('railContactLand');
      if (Math.abs(rs.z - S.gauge / 2) > 0.01 || Math.abs(rl.z + S.gauge / 2) > 0.01) issues.push('socket rel tidak di ±gauge/2');
      // roda: titik terendah tapak = puncak rel
      let wheelMinY = Infinity;
      for (const w of Q.gantry.update.wheels) {
        const b = new THREE.Box3().setFromObject(w.parent, true);
        wheelMinY = Math.min(wheelMinY, b.min.y);
      }
      if (Math.abs(wheelMinY) > 0.01) issues.push(`flens roda minY=${wheelMinY.toFixed(3)} (harus 0)`);
      const oc = sp('outChute');
      if (oc.y < S.outY + 0.5) issues.push(`outChute terlalu rendah (${oc.y.toFixed(2)} m)`);

      // ---- 3. sapuan pose ----
                        const collide = new Set();
      const slews = [-120, -60, 0, 60, 120];
      const luffs = [-15, 0, 15, 30];
      const kicks = [-15, 0, 20];
      const teles = S.type === 'pneumatic' ? [0, 6] : [0];
      let poses = 0;
      for (const sl of slews) for (const lf of luffs) for (const kk of kicks) for (const tl of teles) {
        a.set('slew', sl); a.set('luff', lf); a.set('armKick', kk);
        if (a.joints.armTelescope) a.set('armTelescope', tl);
        a.root.updateMatrixWorld(true);
        const armPts = worldVerts(Q.arm.root, 6, (o) => !o.name.startsWith('armNeck') && !o.userData.mergedParts?.every?.((p) => p.name === 'armNeck'));
        const pB = partBoxes(Q.gantry.root);
        const tB = partBoxes(Q.tur.root, ['boomPivotLug', 'boomPivotPin', 'anemometer'], [Q.boom.root]);
        for (const n of [...hits(armPts, pB), ...hits(armPts, tB)]) collide.add(`lengan×${n} @slew${sl}/luff${lf}/kick${kk}/tele${tl}`);
        // lengan vs girder boom (dalam rangka boom)
        const bB = partBoxes(Q.boom.root, ['boomGirder', 'boomNosePlate', 'boomTipHead', 'armPivotPin', 'boomPipeElbow', 'boomChainTransfer', 'boomScrewTransfer', 'auxHoist'], [Q.arm.root]);
        const armLow = worldVerts(Q.arm.root, 6, (o) => !(o.userData.mergedParts?.length === 1 && o.userData.mergedParts[0].name === 'armNeck'));
        // buang titik leher (0..1,3 m di bawah engsel) karena memang di dalam kepala swivel
        const piv = Q.arm.root.getWorldPosition(new THREE.Vector3());
        const filtered = [];
        for (let i = 0; i < armLow.length; i += 3) {
          const d = Math.hypot(armLow[i] - piv.x, armLow[i + 1] - piv.y, armLow[i + 2] - piv.z);
          if (d > 1.3) filtered.push(armLow[i], armLow[i + 1], armLow[i + 2]);
        }
        for (const n of hits(filtered, bB)) collide.add(`lengan×boom:${n} @luff${lf}/kick${kk}`);
        // girder meruncing: uji analitik (AABB girder memakai tinggi pangkal 1,8 m di sepanjang boom → positif palsu)
        {
          const B = S.boom;
          const inv = Q.boom.root.matrixWorld.clone().invert();
          const v = new THREE.Vector3();
          for (let i = 0; i < filtered.length; i += 3) {
            v.set(filtered[i], filtered[i + 1], filtered[i + 2]).applyMatrix4(inv);
            if (v.z < B.girderStart || v.z > B.girderEnd) continue;
            const t = (v.z - B.girderStart) / (B.girderEnd - B.girderStart);
            const h = B.h0 + (B.h1 - B.h0) * t, w = B.w0 + (B.w1 - B.w0) * t;
            if (Math.abs(v.x) < w / 2 && v.y < B.top && v.y > B.top - h) { collide.add(`lengan×boom:boomGirder(analitik) @luff${lf}/kick${kk}`); break; }
          }
        }
        poses++;
      }
      // boom vs turret & portal (s > 1,5 m dari engsel)
      for (const lf of [-15, -10, -5, 0, 10, 20, 30]) for (const sl of slews) {
        a.set('luff', lf); a.set('slew', sl); a.set('armKick', 0);
        a.root.updateMatrixWorld(true);
        const piv = Q.boom.root.getWorldPosition(new THREE.Vector3());
        const underArm = (o) => { for (let q = o; q; q = q.parent) if (q === Q.arm.root || q.name === 'auxHoistHang') return true; return false; };
        const bp = worldVerts(Q.boom.root, 3, (o) => !underArm(o));
        const far = [];
        for (let i = 0; i < bp.length; i += 3) if (Math.hypot(bp[i] - piv.x, bp[i + 1] - piv.y, bp[i + 2] - piv.z) > 1.6) far.push(bp[i], bp[i + 1], bp[i + 2]);
        for (const n of [...hits(far, partBoxes(Q.tur.root, ['boomPivotLug', 'boomPivotPin', 'anemometer', 'luffCylinderLug'], [Q.boom.root])), ...hits(far, partBoxes(Q.gantry.root))]) collide.add(`boom×${n} @luff${lf}/slew${sl}`);
      }
      // turret (tanpa boom) berputar vs portal (pagar lantai, tangga) & silinder luffing vs turret/kabin
      for (let sl = -120; sl <= 120; sl += 15) {
        a.set('slew', sl); a.set('luff', 0);
        a.root.updateMatrixWorld(true);
        const underBoom = (o) => { for (let q = o; q; q = q.parent) if (q === Q.boom.root) return true; return false; };
        const tp = worldVerts(Q.tur.root, 3, (o) => !underBoom(o) && o.name !== 'flexHose');
        for (const n of hits(tp, partBoxes(Q.gantry.root, ['transferChute']))) collide.add(`turret×${n} @slew${sl}`);
      }
      for (const lf of [-15, 0, 15, 30]) {
        a.set('luff', lf);
        a.root.updateMatrixWorld(true);
        const cp = [];
        for (const c of Q.tur.cyls) {
          const v = worldVerts(c.g, 2);
          // buang 0,5 m di kedua ujung (mata silinder di dalam lug)
          const base = c.g.getWorldPosition(new THREE.Vector3());
          for (let i = 0; i < v.length; i += 3) {
            const d = Math.hypot(v[i] - base.x, v[i + 1] - base.y, v[i + 2] - base.z);
            if (d > 0.5 && d < c.len - 0.6) cp.push(v[i], v[i + 1], v[i + 2]);
          }
        }
        for (const n of hits(cp, partBoxes(Q.tur.root, ['luffCylinderLug'], [Q.boom.root, ...Q.tur.cyls.map((c) => c.g)]))) collide.add(`silinder×${n} @luff${lf}`);
        for (const n of hits(cp, partBoxes(Q.boom.root, ['luffCylinderBoomLug', 'luffCylinderPin', 'boomGirder'], [Q.arm.root]))) collide.add(`silinder×boom:${n} @luff${lf}`);
      }
      if (collide.size) issues.push(`tabrakan: ${[...collide].slice(0, 6).join('; ')}${collide.size > 6 ? ` (+${collide.size - 6})` : ''}`);

      // ---- 4. silinder luffing ----
      let cylMin = Infinity, cylMax = 0, cylGap = 0;
      for (let lf = -15; lf <= 30; lf += 1) {
        a.set('luff', lf);
        a.root.updateMatrixWorld(true);
        for (const c of Q.tur.cyls) {
          cylMin = Math.min(cylMin, c.len); cylMax = Math.max(cylMax, c.len);
          // ujung rod harus tepat di pin boom
          const rodEnd = new THREE.Vector3(0, c.len, 0).applyMatrix4(c.g.matrixWorld);
          const pinIdx = Q.tur.cyls.indexOf(c);
          const pin = Q.boom.pinAt(pinIdx === 0 ? -1 : 1).applyMatrix4(Q.boom.root.matrixWorld);
          cylGap = Math.max(cylGap, rodEnd.distanceTo(pin));
        }
      }
      const exposedMin = cylMin - S.cylBarrel, overlapMin = S.cylBarrel + S.cylRod - cylMax;
      if (cylGap > 0.02) issues.push(`rod silinder lepas dari pin (${cylGap.toFixed(3)} m)`);
      if (exposedMin < 0.15) issues.push(`rod silinder terlalu masuk (${exposedMin.toFixed(2)} m)`);
      if (overlapMin < 0.3) issues.push(`rod silinder hampir lepas dari barrel (sisa ${overlapMin.toFixed(2)} m)`);

      // ---- 4b. pipa teleskopik tidak lepas dari pipa luar (R-KIN-02) ----
      if (a.joints.armTelescope) {
        const boxOf = (name) => { // kotak bagian di rangka lengan
          const out = new THREE.Box3(); const inv = Q.arm.root.matrixWorld.clone().invert();
          Q.arm.root.traverse((o) => {
            if (!o.isMesh) return;
            const m = inv.clone().multiply(o.matrixWorld);
            for (const p of o.userData.mergedParts ?? []) if (p.name === name) out.union(p.box.clone().applyMatrix4(m));
            if (!o.userData.mergedParts && o.name === name) { o.geometry.computeBoundingBox(); out.union(o.geometry.boundingBox.clone().applyMatrix4(m)); }
          });
          return out;
        };
        const J = a.joints.armTelescope;
        for (const tl of [J.min, (J.min + J.max) / 2, J.max]) {
          a.set('armTelescope', tl);
          a.root.updateMatrixWorld(true);
          const lap = boxOf('armInnerPipe').max.y - boxOf('armOuterPipe').min.y;
          if (!(lap >= 1)) issues.push(`pipa teleskopik lepas di ${tl} m (tumpang ${lap.toFixed(2)} m, min 1 m)`);
        }
        a.set('armTelescope', 0);
      }

      // ---- 5. demo aman lantai ----
      let demoMinY = Infinity;
      for (let i = 0; i <= 100; i++) {
        a.demo(i / 100);
        a.root.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(a.root, true);
        demoMinY = Math.min(demoMinY, b.min.y);
      }
      if (demoMinY < -0.02) issues.push(`demo menembus lantai (minY=${demoMinY.toFixed(2)})`);

      // ---- 6. jangkauan ke palka K ----
      const reach = [];
      a.set('slew', 0);
      const sample = () => { a.root.updateMatrixWorld(true); return a.sockets.intakeHead.getWorldPosition(new THREE.Vector3()); };
      // tabel posisi kepala ambil untuk grid pose
      const grid = [];
      const teleSet = a.joints.armTelescope ? [0, 2, 4, 6] : [0];
      for (let lf = -15; lf <= 30; lf += 1) for (let kk = -15; kk <= 20; kk += 2.5) for (const tl of teleSet) {
        a.set('luff', lf); a.set('armKick', kk);
        if (a.joints.armTelescope) a.set('armTelescope', tl);
        const p = sample();
        grid.push({ lf, kk, tl, y: p.y, z: p.z });
      }
      a.set('luff', 30); a.set('armKick', 0); if (a.joints.armTelescope) a.set('armTelescope', 0);
      const raisedY = sample().y;
      for (const [cls, k] of Object.entries(SHIPS)) {
        for (const lvl of [0, 1]) {
          const draft = lvl ? k.dL : k.dB;
          const zc = S.gauge / 2 + 2.5 + 1.8 + k.beam / 2;
          const coamTop = WATER_Y + (k.depth - draft) + k.coam;
          const holdBot = WATER_Y - draft + DOUBLE_BOTTOM;
          const z0 = zc - k.wid / 2 + 0.8, z1 = zc + k.wid / 2 - 0.8; // jarak aman kepala 0,8 m dari coaming
          const clear = raisedY - coamTop;
          // Kepala ambil dicapai lewat kombinasi putar (slew) + jalan rel (travel ≤ 20 m):
          // target berjarak dz = z − turretZ di depan sumbu putar terjangkau bila ada pose dengan radius r,
          // dz ≤ r ≤ √(dz² + 20²) (sisa jarak ditutup jalan rel sepanjang X).
          const TR = 20;
          const okR = (g, z) => { const dz = z - S.turretZ; const r = g.z - S.turretZ; return r >= dz - 0.3 && r <= Math.hypot(dz, TR); };
          const center = grid.filter((g) => okR(g, zc));
          const deepest = center.length ? Math.min(...center.map((g) => g.y)) : Infinity;
          // cakupan lebar palka pada kedalaman 3 m di bawah coaming
          const depthY = coamTop - 3;
          const atDepth = grid.filter((g) => g.y <= depthY + 0.5 && g.y >= holdBot);
          let okN = 0, totN = 0;
          for (let z = z0; z <= z1 + 1e-6; z += 0.25) { totN++; if (atDepth.some((g) => okR(g, z))) okN++; }
          const cover = totN ? okN / totN : 0;
          const okBottom = lvl === 1 || deepest <= holdBot + 0.3;
          const ok = clear >= 0.5 && okBottom && cover >= 0.95;
          reach.push({ cls, lvl: lvl ? 'penuh' : 'kosong', clear: +clear.toFixed(2), deepest: +deepest.toFixed(2), holdBot: +holdBot.toFixed(2), cover: Math.round(cover * 100), ok });
          if (!ok) issues.push(`jangkauan ${cls} ${lvl ? 'penuh' : 'kosong'}: lolos coaming ${clear.toFixed(2)} m, terdalam ${deepest.toFixed(2)} vs dasar ${holdBot.toFixed(2)}, cakupan ${Math.round(cover * 100)}%`);
        }
      }

      out.push({ label: cfg.label, tris: Math.round(tris), meshes, H: +box.max.y.toFixed(2), poses, cyl: [+exposedMin.toFixed(2), +overlapMin.toFixed(2)], demoMinY: +demoMinY.toFixed(2), reach, issues, notes });
    }
    return out;
  });

  console.log('=== QC SHIP UNLOADER (U) ===');
  console.log(`Determinisme: ${det.length ? 'GAGAL ' + det.join(', ') : 'OK (0 Math.random / Date.now)'}`);
  console.log(`Browser/Network: ${errors.length ? 'GAGAL\n  ' + errors.join('\n  ') : 'OK (0 error / 404)'}`);
  let pass = 0;
  for (const r of results) {
    const ok = r.issues.length === 0;
    if (ok) pass++;
    const rc = r.reach.map((x) => `${x.cls[0]}${x.lvl === 'kosong' ? 'k' : 'p'}:${x.ok ? 'ok' : 'X'}(${x.clear}/${x.cover}%)`).join(' ');
    console.log(`[${ok ? 'LULUS' : 'GAGAL'}] ${r.label} | ${r.tris} tris, ${r.meshes} mesh | H=${r.H}m | ${r.poses} pose | rod min ${r.cyl[0]} m, sisa ${r.cyl[1]} m | demo minY ${r.demoMinY} | jangkauan ${rc}`);
    for (const i of r.issues) console.log(`   - ${i}`);
  }
  console.log(`Ringkasan: ${pass}/${results.length} LULUS`);
  if (det.length || errors.length || pass !== results.length) exitCode = 1;
} catch (e) {
  console.error(e);
  exitCode = 1;
} finally {
  await browser?.close();
  srv?.kill();
}
process.exit(exitCode);
