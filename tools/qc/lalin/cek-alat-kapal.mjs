// Alat dermaga × kapal sepanjang skenario: datang → sandar → alat ke posisi kerja → bongkar/muat → berangkat.
//   Dunia dibangun tanpa render. Kulit kapal dipetakan ke kisi 0,25 m di rangka kapal (tutup palka punya kisi sendiri
//   karena bergerak), lalu titik permukaan alat (jarak ±0,3 m) diuji tiap DT dtk.
//   "tembus" = titik alat di sel kulit kapal; "dekat" = di sel 1 m yang sama. Tidak diuji: biji (muatan), terpal tongkang
//   (bentuknya berubah), kabel & puli crane kapal.
//   SC=A|B  SHIP=Panamax|Supramax|Handysize|Barge  WORK=detik fase 8  DT=langkah uji (dtk)  TRAFFIC=1 (lalu lintas ikut)  BATAL=fase (Hentikan 5 dtk setelah fase itu mulai)
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';

const SC = process.env.SC || 'B'; const SHIP = process.env.SHIP || 'Panamax';
const WORK = Number(process.env.WORK || 100); const DT = Number(process.env.DT || 0.5); const TRAFFIC = process.env.TRAFFIC === '1'; const BATAL = Number(process.env.BATAL || 0);
const browser = await launchOrcaBrowser({ port: 5173 });
let ok = false;
try {
  const page = await browser.newPage();
  const info = await page.evaluate(async ({ SC, SHIP, TRAFFIC }) => {
    const t0 = performance.now();
    const THREE = await import('three');
    const { createDryBulkWorld } = await import('/src/dunia/index.js');
    const w = createDryBulkWorld({ shipClass: SHIP, liveTrafficOnly: true });
    const sim = w.sim; const A = w.assets; const t1 = performance.now();
    sim.traffic.setEnabled(TRAFFIC); if (TRAFFIC) { sim.traffic.setSeed(11); sim.traffic.setDensity('Ramai'); }
    w.root.updateMatrixWorld(true);
    const names = ['']; const nameId = (n) => { let i = names.indexOf(n); if (i < 0) { names.push(n); i = names.length - 1; } return i; };
    const partIds = (o) => { // muka → id nama bagian
      const P = o.userData.mergedParts; if (!P) { const id = nameId(o.name || o.parent?.name || '?'); return () => id; }
      const L = P.map((p) => [p.startFace, p.endFace, nameId(p.name)]).sort((a, b) => a[0] - b[0]); let k = 0;
      return (f) => { while (k < L.length - 1 && f >= L[k][1]) k++; return L[k][2]; };
    };
    // titik permukaan tiap segitiga, sudah dikali matriks m
    const surface = (o, m, step, fn) => {
      const pos = o.geometry.attributes.position; const idx = o.geometry.index; const n = (idx ? idx.count : pos.count) / 3; const e = m.elements;
      const V = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); V[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; V[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; V[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      const pid = partIds(o);
      for (let t = 0; t < n; t++) {
        const a = (idx ? idx.getX(t * 3) : t * 3) * 3, b = (idx ? idx.getX(t * 3 + 1) : t * 3 + 1) * 3, c = (idx ? idx.getX(t * 3 + 2) : t * 3 + 2) * 3;
        const abx = V[b] - V[a], aby = V[b + 1] - V[a + 1], abz = V[b + 2] - V[a + 2], acx = V[c] - V[a], acy = V[c + 1] - V[a + 1], acz = V[c + 2] - V[a + 2];
        const nu = Math.max(1, Math.ceil(Math.hypot(abx, aby, abz) / step)), nv = Math.max(1, Math.ceil(Math.hypot(acx, acy, acz) / step)); const id = pid(t);
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; if (u + v > 1.0001) break; fn(V[a] + abx * u + acx * v, V[a + 1] + aby * u + acy * v, V[a + 2] + abz * u + acz * v, id); }
      }
    };
    class Grid { // kisi padat di rangka `frame`
      constructor(frame, box, cell) { this.frame = frame; this.c = cell; this.m = box.min.clone().subScalar(cell); const s = box.getSize(new THREE.Vector3()); this.nx = Math.ceil(s.x / cell) + 3; this.ny = Math.ceil(s.y / cell) + 3; this.nz = Math.ceil(s.z / cell) + 3; this.d = new Uint16Array(this.nx * this.ny * this.nz); }
      at(x, y, z) { const i = Math.floor((x - this.m.x) / this.c), j = Math.floor((y - this.m.y) / this.c), k = Math.floor((z - this.m.z) / this.c); return i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz ? -1 : i + this.nx * (j + this.ny * k); }
      set(x, y, z, id) { const q = this.at(x, y, z); if (q >= 0 && !this.d[q]) this.d[q] = id; }
      get(x, y, z) { const q = this.at(x, y, z); return q < 0 ? 0 : this.d[q]; }
    }
    // ---- kapal → kisi ----
    const S = A[SC === 'A' ? 'SHIP_main' : 'SHIP_load']; const Y0 = 2.5; // di bawah lantai dermaga (3,5 m) tidak ada bagian alat
    const frames = new Map(); const im = new THREE.Matrix4(); const mm = new THREE.Matrix4();
    S.root.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position || /^sea|wake|grain|cargo|buih|^tarp|^crane(Wires|TopSheave|TipSheave|Grab(LowerBeam|Cargo|Pour))|^craneFloodlightLens/i.test(o.name) || /grainPile/.test(o.parent?.name || '')) return;
      let f = S.root; for (let p = o; p && p !== S.root; p = p.parent) if (f === S.root && p.isGroup && /^(hatchCover|fold(Hinge|Inner)|deckCrane(Slew|Luff)|craneHookBlock|craneGrab)/.test(p.name)) f = p;
      if (!frames.has(f)) frames.set(f, []); frames.get(f).push(o);
    });
    const grids = [];
    for (const [f, list] of frames) {
      const inv = f.matrixWorld.clone().invert(); const box = new THREE.Box3(); const b = new THREE.Box3();
      for (const o of list) { b.setFromObject(o); b.applyMatrix4(inv); box.union(b); }
      if (f === S.root) box.min.y = Math.max(box.min.y, Y0);
      const fine = new Grid(f, box, 0.25), coarse = new Grid(f, box, 1);
      for (const o of list) for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
        mm.copy(inv).multiply(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(n, im); mm.multiply(im); }
        surface(o, mm, 0.24, (x, y, z, id) => { if (f === S.root && y < Y0) return; fine.set(x, y, z, id); coarse.set(x, y, z, id); });
      }
      grids.push({ f, fine, coarse, box: box.clone().expandByScalar(0.3), inv: new THREE.Matrix4() });
    }
    // ---- alat → titik contoh di rangka mesh ----
    const tools = []; let pts = 0; const I = new THREE.Matrix4(); const sc = new THREE.Vector3();
    for (const [id, k] of Object.entries({ L: 'L_loader', U: 'U_unloader', G: 'G_mhc', G2: 'G2_mhc', H1: 'H1_hopper', H2: 'H2_hopper' })) A[k]?.root.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position || o.userData.noCollide || /grain|pour/i.test(o.name)) return;
      sc.setFromMatrixScale(o.matrixWorld); const st = 0.3 / Math.max(0.05, sc.x, sc.y, sc.z); const seen = new Set(); const P = []; const F = [];
      surface(o, I, st, (x, y, z, pid) => { const q = `${Math.round((x / st) * 2)},${Math.round((y / st) * 2)},${Math.round((z / st) * 2)}`; if (seen.has(q)) return; seen.add(q); P.push(x, y, z); F.push(pid); });
      o.geometry.computeBoundingBox(); pts += F.length; tools.push({ id, o, P: new Float32Array(P), F });
    });
    const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const Q = window.__ak = { w, sim, hits: {}, near: {}, over: {}, log: [], lastPh: 0, next: 0, p8: null, fin: false };
    const add = (bag, k, t, ph, x, y, z) => { const h = bag[k] || (bag[k] = { n: 0, t0: t, phs: [], at: [x, y, z].map((q) => +q.toFixed(1)) }); h.n++; h.t1 = t; if (!h.phs.includes(ph)) h.phs.push(ph); };
    const tb = new THREE.Box3(); const all = new THREE.Box3(); const m2 = new THREE.Matrix4();
    Q.test = (t, ph) => {
      if (!S.root.visible) return; S.root.updateMatrixWorld(true);
      all.makeEmpty(); for (const g of grids) { g.inv.copy(g.f.matrixWorld).invert(); g.wb = g.box.clone().applyMatrix4(g.f.matrixWorld); all.union(g.wb); }
      const upd = new Set();
      for (const T of tools) {
        const root = A[{ L: 'L_loader', U: 'U_unloader', G: 'G_mhc', G2: 'G2_mhc', H1: 'H1_hopper', H2: 'H2_hopper' }[T.id]].root; if (!upd.has(T.id)) { upd.add(T.id); root.updateMatrixWorld(true); }
        if (!shown(T.o)) continue;
        for (let n = 0; n < (T.o.isInstancedMesh ? T.o.count : 1); n++) {
          mm.copy(T.o.matrixWorld); if (T.o.isInstancedMesh) { T.o.getMatrixAt(n, im); mm.multiply(im); }
          tb.copy(T.o.geometry.boundingBox).applyMatrix4(mm); if (!tb.intersectsBox(all)) continue;
          for (const g of grids) {
            if (!g.wb.intersectsBox(tb)) continue; m2.copy(g.inv).multiply(mm); const e = m2.elements;
            for (let i = 0, p = 0; i < T.F.length; i++, p += 3) {
              const x = T.P[p], y = T.P[p + 1], z = T.P[p + 2]; const lx = e[0] * x + e[4] * y + e[8] * z + e[12], ly = e[1] * x + e[5] * y + e[9] * z + e[13], lz = e[2] * x + e[6] * y + e[10] * z + e[14];
              if (g.f === S.root && g.fine.at(lx, ly, lz) >= 0) Q.over[T.id] = (Q.over[T.id] || 0) + 1; const c = g.coarse.get(lx, ly, lz); if (!c) continue; const a = g.fine.get(lx, ly, lz); const M = mm.elements;
              add(a ? Q.hits : Q.near, `${T.id}:${names[T.F[i]]} × ${names[a || c]}`, t, ph, M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]);
            }
          }
        }
      }
    };
    sim.setSpeed(2); sim.director.start(SC);
    return { grids: grids.length, tools: tools.length, pts, build: Math.round(t1 - t0), prep: Math.round(performance.now() - t1) };
  }, { SC, SHIP, TRAFFIC });
  console.log(`=== ALAT × KAPAL · skenario ${SC} · ${SHIP}${TRAFFIC ? ' · lalu lintas' : ''}${BATAL ? ` · batal fase ${BATAL}` : ''} === ${info.grids} kisi kapal · ${info.pts} titik / ${info.tools} mesh alat · bangun ${info.build} ms, siap ${info.prep} ms`);
  let last = null;
  for (let c = 0; c < 200; c++) {
    last = await page.evaluate(async ({ DT, WORK, BATAL }) => {
      const Q = window.__ak; const sim = Q.sim; const d = sim.director; const E = d._equip; const end = performance.now() + 15000;
      while (performance.now() < end) {
        const st = d.state();
        if (st.phase !== Q.lastPh) { Q.lastPh = st.phase; Q.phT = sim.time; Q.log.push([+sim.time.toFixed(0), st.phase, Object.fromEntries(Object.entries(E._units).map(([k, u]) => [k, u.state]).filter(([, s]) => s !== 'park'))]); }
        if (BATAL && st.phase === BATAL && !Q.fin && sim.time - Q.phT > 5) { Q.fin = true; d.stop(); }
        if (st.phase === 8) { Q.p8 ??= sim.time; if (sim.time - Q.p8 > WORK && !Q.fin) { Q.fin = true; d.finish(); } }
        if (Q.fin && !st.scenario && !E.busy()) { Q.done = +sim.time.toFixed(0); break; }
        if (sim.time > 3000) break;
        sim.update(0.05);
        if (sim.time >= Q.next) { Q.next = sim.time + DT; Q.test(+sim.time.toFixed(1), st.phase); }
      }
      return { t: +sim.time.toFixed(0), done: Q.done ?? null };
    }, { DT, WORK, BATAL });
    if (last.done !== null || last.t > 3000) break;
  }
  const r = await page.evaluate(() => { const Q = window.__ak; return { hits: Q.hits, near: Q.near, log: Q.log, over: Q.over }; });
  for (const [t, p, u] of r.log) console.log(`  fase ${p} @${t} dtk · ${JSON.stringify(u)}`);
  const show = (bag, title, max) => {
    const list = Object.entries(bag).sort((a, b) => a[1].t0 - b[1].t0); console.log(`\n${title}: ${list.length}`);
    for (const [k, h] of list.slice(0, max)) console.log(`  ${k} · fase ${h.phs.join(',')} · ${h.t0}–${h.t1} dtk · ${h.n} titik · di ${h.at.join(', ')}`);
  };
  console.log(`  titik alat yang teruji di dalam kotak kapal: ${JSON.stringify(r.over)}`); // 0 = uji hampa
  show(r.hits, 'TEMBUS (alat × badan kapal)', 60);
  show(r.near, 'Dekat < ±1 m', 40);
  ok = Object.keys(r.hits).length === 0 && last.done !== null;
  console.log(`\nselesai @${last.t} dtk · alat pulang ${last.done !== null ? 'ya' : 'TIDAK'}\nHASIL ALAT × KAPAL ${SC} ${SHIP}: ${ok ? 'LULUS' : 'GAGAL'}`);
} finally { await browser.close(); }
process.exit(ok ? 0 : 1);
