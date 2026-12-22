// §167 uji terkendali patroli menyalip: truk pertama yang lewat kotak (X0..X1, Z0..Z1) dihentikan paksa (dwell) DW detik,
//   lalu diamati: jejak salip, tumpang-tindih badan (SAT), jarak terdekat patroli ke truk, lat maks. env: DEN MODE SEED T BOX DW
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';
const DEN = process.env.DEN || 'Normal'; const MODE = process.env.MODE || 'suasana'; const SEED = Number(process.env.SEED || 7); const T = Number(process.env.T || 700);
const BOX = (process.env.BOX || '170,200,-157,-150').split(',').map(Number); const DW = Number(process.env.DW || 400);
const browser = await launchOrcaBrowser({ port: 5173 }); const errors = [];
try {
  const page = await browser.newPage({ url: `${browser.baseUrl}/studio/index.html` });
  page.on('pageerror', (e) => errors.push(e.message));
  for (let i = 0; i < 140; i++) { let ok = false; try { ok = await page.evaluate(() => Boolean(window.__viewer)); } catch {} if (ok || errors.length) break; await page.waitForTimeout(250); }
  const r = await page.evaluate(async ({ DEN, MODE, SEED, T, BOX, DW }) => {
    const v = window.__viewer; v.loadWorld({ play: false, traffic: false });
    const tr = v.world.sim.traffic; tr.setSeed(SEED); tr.setDensity(DEN); tr.setMode(MODE); tr.setEnabled(true);
    const obbs = (a) => { const out = []; const P = a.body; const hw = a.veh.prof.halfW * 0.9; for (let i = 0; i + 1 < P.length; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1]; const L = Math.hypot(dx, dz) || 1e-6; out.push({ cx: (P[i][0] + P[i + 1][0]) / 2, cz: (P[i][1] + P[i + 1][1]) / 2, ux: dx / L, uz: dz / L, hl: L / 2, hw }); } return out; };
    const sat = (p1, p2) => { for (const [ax, az] of [[p1.ux, p1.uz], [-p1.uz, p1.ux], [p2.ux, p2.uz], [-p2.uz, p2.ux]]) { const r1 = p1.hl * Math.abs(p1.ux * ax + p1.uz * az) + p1.hw * Math.abs(-p1.uz * ax + p1.ux * az); const r2 = p2.hl * Math.abs(p2.ux * ax + p2.uz * az) + p2.hw * Math.abs(-p2.uz * ax + p2.ux * az); if (Math.abs((p2.cx - p1.cx) * ax + (p2.cz - p1.cz) * az) > r1 + r2) return false; } return true; };
    const dSeg = (P, Q) => { let b = Infinity; for (const [x, z] of P) for (const [u, w] of Q) b = Math.min(b, Math.hypot(x - u, z - w)); return b; };
    let forced = null; let tF = 0; const ov = []; let maxLat = 0; let minD = Infinity; const trace = []; let passed = 0;
    for (let i = 0; i < T * 10; i++) {
      v.world.sim.update(0.1);
      const t = i / 10;
      if (!forced) {
        const c = tr.agents.find((a) => a.kind === 'truck' && a.active && a.state === 'drive' && a.v > 1 && a.pose.x > BOX[0] && a.pose.x < BOX[1] && a.pose.z > BOX[2] && a.pose.z < BOX[3]);
        if (c) { forced = c; tF = t; c.state = 'dwell'; c.dwell = DW; c.dwellT = 0; c.v = 0; c.acc = 0; c.stop = { kind: 'gear', label: 'Uji: berhenti paksa', done: false }; }
      }
      const ag = tr.agents.filter((a) => a.active && a.body.length);
      for (const a of ag) if (a.kind === 'patrol') {
        maxLat = Math.max(maxLat, Math.abs(a.lat || 0));
        if (forced) minD = Math.min(minD, dSeg(a.body, forced.body));
        if ((a.ot || Math.abs(a.lat || 0) > 0.01) && i % 5 === 0) trace.push([t, a.label, Math.round(a.pose.x), Math.round(a.pose.z), a.ot, +(a.lat || 0).toFixed(2), +a.v.toFixed(1)]);
      }
      if (i % 2 === 0) for (let p = 0; p < ag.length; p++) for (let q = p + 1; q < ag.length; q++) {
        const A = ag[p], B = ag[q]; if (Math.abs(A.pose.x - B.pose.x) + Math.abs(A.pose.z - B.pose.z) > 40) continue;
        if (A.kind !== 'patrol' && B.kind !== 'patrol') continue;
        const oa = obbs(A), ob = obbs(B); if (oa.some((x) => ob.some((y) => sat(x, y)))) ov.push([t, A.label, B.label, Math.round(A.pose.x), Math.round(A.pose.z)]);
      }
      if (forced && forced.state !== 'dwell') { passed = t; break; }
    }
    const st = tr.stats();
    return { forced: forced && [forced.label, forced.veh.prof.kind, Math.round(forced.pose.x), Math.round(forced.pose.z), tF], overtakes: st.overtakes, otN: st.overtakeN, ov: ov.slice(0, 10), ovN: ov.length, maxLat: +maxLat.toFixed(2), minD: +minD.toFixed(2), trace: trace.slice(0, 80), endT: passed };
  }, { DEN, MODE, SEED, T, BOX, DW });
  console.log(JSON.stringify({ ...r, trace: undefined }, null, 0)); for (const l of r.trace) console.log(JSON.stringify(l)); console.log('errors:', errors);
} finally { await browser.close(); }
