// §170 uji lalu lintas terencana (permanen; dulu out/qc/cek-lalin.mjs). Satu run = satu skenario kepadatan × mode × seed.
//   Diukur: tumpang-tindih badan (OBB/SAT), berhenti > 3 dtk di kotak simpang, lingkaran saling-tunggu, diam terlama,
//   anggaran slot tujuan, pintu gudang tembus. Simulasi dijalankan per potongan 60 dtk (batas waktu eval Orca ±3 menit).
//   Kecepatan 1× (langkah lalu lintas tetap 1/20 dtk; sim.update(0,1) × kecepatan dalam 2). Jangan ubah file .js saat uji jalan
//   (live reload memutus uji).
// Pemakaian: DEN=Ramai MODE=muat SEED=7 T=900 node tools/qc/lalin/cek-lalin.mjs   → baris terakhir: HASIL {json}
//   BATAL=420 (§171): di detik itu mode lalu lintas → suasana (= Hentikan / Selesaikan): truk R1 dialihkan ke Z-46 (cancelN),
//   truk R1 yang masih masuk apron setelahnya (apronAfter) & yang sudah di apron saat batal (apronAtStop)
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';

const DEN = process.env.DEN || 'Ramai';
const MODE = process.env.MODE || 'suasana';
const T = Number(process.env.T || 900);
const SEED = Number(process.env.SEED || 7);
const CHUNK = 60;
const BATAL = Number(process.env.BATAL || 0);

const browser = await launchOrcaBrowser({ port: 5173 });
const errors = [];
try {
  const page = await browser.newPage({ url: `${browser.baseUrl}/studio/index.html` });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  for (let i = 0; i < 140; i++) { let ok = false; try { ok = await page.evaluate(() => Boolean(window.__viewer)); } catch {} if (ok || errors.length) break; await page.waitForTimeout(250); }
  await page.evaluate(async ({ DEN, MODE, SEED, BATAL }) => {
    const v = window.__viewer; v.loadWorld({ play: false, traffic: false });
    const tr = v.world.sim.traffic;
    const PJ = await import('/src/sim/peta-jalan.js');
    // LL-08: simpang tempat rute truk gandeng belok kiri (dari lajur kanan) harus terdaftar di ARTIC_LEFT_JUNCTIONS
    const JL = await import('/src/sim/jaringan-lajur.js'); const NV = await import('/src/sim/navigasi.js');
    const found = new Set();
    for (const dest of ['apron', 'rpLane']) for (const t of JL.junctionTurns(JL.densePts(NV.planTrip({ wIn: 'inQueue', dest }).center, 1.0))) if (t.sign < 0) for (const id of t.ids) found.add(id);
    const articLeft = { found: [...found].sort(), listed: [...JL.ARTIC_LEFT_JUNCTIONS].sort() };
    tr.setSeed(SEED); tr.setDensity(DEN); tr.setMode(MODE); tr.setEnabled(true);
    window.__L = { articLeft, batalAt: BATAL, batal: null,
      i: 0, PJ, boxes: Object.entries(PJ.ROAD_NODES).filter(([, n]) => n.box),
      overlaps: 0, ovS: [], boxStops: 0, boxS: {}, still: new Map(), maxStill: { t: 0 }, cycles: {}, procs: {}, seen: new Set(),
      doorMin: { WHL: 9, WHS: 9 }, shedTrips: 0, shedSeen: new Set(), slotOver: [], holdMax: 0,
    };
  }, { DEN, MODE, SEED, BATAL });

  for (let t0 = 0; t0 < T; t0 += CHUNK) {
    await page.evaluate(({ n }) => {
      const v = window.__viewer; const w = v.world; const sim = w.sim; const tr = sim.traffic; const L = window.__L;
      const obbs = (a) => { const out = []; const P = a.body; const hw = a.veh.prof.halfW * 0.9; for (let k = 0; k + 1 < P.length; k++) { const dx = P[k + 1][0] - P[k][0], dz = P[k + 1][1] - P[k][1]; const len = Math.hypot(dx, dz) || 1e-6; out.push({ cx: (P[k][0] + P[k + 1][0]) / 2, cz: (P[k][1] + P[k + 1][1]) / 2, ux: dx / len, uz: dz / len, hl: len / 2, hw }); } return out; };
      const sat = (p1, p2) => { for (const [ax, az] of [[p1.ux, p1.uz], [-p1.uz, p1.ux], [p2.ux, p2.uz], [-p2.uz, p2.ux]]) { const r1 = p1.hl * Math.abs(p1.ux * ax + p1.uz * az) + p1.hw * Math.abs(-p1.uz * ax + p1.ux * az); const r2 = p2.hl * Math.abs(p2.ux * ax + p2.uz * az) + p2.hw * Math.abs(-p2.uz * ax + p2.ux * az); if (Math.abs((p2.cx - p1.cx) * ax + (p2.cz - p1.cz) * az) > r1 + r2) return false; } return true; };
      const inBox = (b, x, z) => x > b[0] && x < b[1] && z > b[2] && z < b[3];
      for (let s = 0; s < n; s++) {
        const i = L.i++; const tt = i / 10;
        sim.update(0.1);
        const onApron = (b) => b.pose.z > -41 && b.pose.x > -157 && b.pose.x < 101;
        if (L.batalAt && !L.batal && tt >= L.batalAt) { tr.setMode('suasana'); L.batal = { atStop: new Set(tr.agents.filter((b) => b.active && b.proc === 'R1' && onApron(b))), after: new Set(), r1: tr.agents.filter((b) => b.active && b.proc === 'R1').length }; }
        if (L.batal && i % 10 === 0) for (const b of tr.agents) if (b.active && b.proc === 'R1' && onApron(b) && !L.batal.atStop.has(b)) L.batal.after.add(b.label);
        const ag = tr.agents.filter((a) => a.active && a.body.length && a.pose.z > -213);
        for (const a of ag) {
          if (!L.seen.has(a)) { L.seen.add(a); if (a.proc) L.procs[a.proc] = (L.procs[a.proc] || 0) + 1; }
          const st = a.state === 'drive' && a.v < 0.1;
          const t0 = L.still.get(a) ?? null;
          if (st) {
            if (t0 === null) L.still.set(a, tt);
            else if (tt - t0 > L.maxStill.t) L.maxStill = { t: +(tt - t0).toFixed(1), who: a.label, kind: a.kind, at: [Math.round(a.pose.x), Math.round(a.pose.z)], why: a.jInfo ? `${a.jInfo.why}@${a.jInfo.at}:${a.jInfo.who?.label ?? ''}` : (a.blockedBy ? `ikut ${a.blockedBy.label}` : (a.zoneHold ? 'alat' : 'lain')), status: tr.info(a).status };
          } else L.still.delete(a);
          if (st && t0 !== null && tt - t0 > 3 && i % 10 === 0) {
            for (const [id, nd] of L.boxes) if (a.body.some(([x, z]) => inBox(nd.box, x, z))) { L.boxStops++; const k = `${id}:${a.label}`; L.boxS[k] ??= { at: [Math.round(a.pose.x), Math.round(a.pose.z)], why: a.blockedBy?.label ?? (a.jInfo?.why ?? (a.zoneHold ? 'alat' : '-')), t: Math.round(tt) }; break; }
          }
          if (a.shed && a.door) {
            const sh = L.PJ.SHEDS.find((q) => q.id === a.shed);
            if (a.body.some(([, z]) => Math.abs(z - sh.zS) < 0.6 || Math.abs(z - sh.zN) < 0.6) && a.body.some(([x]) => Math.abs(x - sh.cx) < sh.lenX / 2)) {
              const asset = w.assets[a.shed === 'WHL' ? 'WH_transit_wide' : 'WH_transit']; L.doorMin[a.shed] = Math.min(L.doorMin[a.shed], asset.get('doorOpen'));
            }
            if (!L.shedSeen.has(a) && a.state === 'dwell' && a.stop?.label?.includes('dalam')) { L.shedSeen.add(a); L.shedTrips++; }
          }
        }
        if (i % 10 !== 0) continue;
        for (let p = 0; p < ag.length; p++) for (let q = p + 1; q < ag.length; q++) {
          const A = ag[p], B = ag[q];
          if (Math.abs(A.pose.x - B.pose.x) + Math.abs(A.pose.z - B.pose.z) > 40) continue;
          const oa = obbs(A), ob = obbs(B);
          if (oa.some((x) => ob.some((y) => sat(x, y)))) { L.overlaps++; if (L.ovS.length < 8) L.ovS.push([A.label, B.label, Math.round(A.pose.x), Math.round(A.pose.z), Math.round(tt), tr.info(A).status, tr.info(B).status]); }
        }
        for (const a of ag) {
          const chain = [a]; let cur = a;
          for (let k = 0; k < 8; k++) {
            const nx = cur.jInfo?.who || cur.blockedBy; if (!nx || !nx.active) break;
            if (nx === a) { if (chain.every((c) => c.v < 0.1 && L.still.has(c) && tt - L.still.get(c) > 5)) { const key = chain.map((c) => c.label).sort().join('>'); L.cycles[key] ??= { at: [Math.round(a.pose.x), Math.round(a.pose.z)], t: Math.round(tt), why: chain.map((c) => c.jInfo ? `${c.label}:${c.jInfo.why}@${c.jInfo.at}` : `${c.label}:ikut`).join(' ') }; } break; }
            if (chain.includes(nx)) break; chain.push(nx); cur = nx;
          }
        }
        const sl = tr.stats().slots;
        for (const [k, [u, b]] of Object.entries(sl)) if (u > b + 1e-6 && L.slotOver.length < 5) L.slotOver.push([k, +u.toFixed(1), b, Math.round(tt)]);
        L.holdMax = Math.max(L.holdMax, sl.hold?.[0] ?? 0);
      }
    }, { n: Math.min(CHUNK, T - t0) * 10 });
    if (errors.length) break;
  }
  const res = await page.evaluate(() => {
    const L = window.__L; const st = window.__viewer.world.sim.traffic.stats();
    return { tons: Math.round(st.tons), overlaps: L.overlaps, ovS: L.ovS, boxStops: L.boxStops, boxS: Object.entries(L.boxS).slice(0, 6), maxStill: L.maxStill,
      cycles: L.cycles, procs: L.procs, doorMin: L.doorMin, shedTrips: L.shedTrips, slotOver: L.slotOver, holdMax: +L.holdMax.toFixed(1),
      holdN: st.holdSwitchN, batal: L.batal ? { r1AtStop: L.batal.r1, apronAtStop: L.batal.atStop.size, cancelN: st.cancelN, apronAfter: [...L.batal.after] } : null, articLeft: L.articLeft, overtakeN: st.overtakeN, equipHeld30: st.equipPassN };
  });
  console.log('HASIL ' + JSON.stringify({ DEN, MODE, SEED, T, ...res, errors: errors.slice(0, 5) }));
} finally { await browser.close(); }
