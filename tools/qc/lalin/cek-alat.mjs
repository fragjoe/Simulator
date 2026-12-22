// Skenario + lalu lintas per potongan 5 dtk (hindari batas waktu eval Orca): tabrakan alat×kendaraan, alat menunggu, keadaan akhir
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';
const SC = process.env.SC || 'A'; const DEN = process.env.DEN || 'Ramai'; const SEED = Number(process.env.SEED || 11); const SPD = Number(process.env.SPD || 8); const DT = Number(process.env.DT || 0.1);
const browser = await launchOrcaBrowser({ port: 5173 });
try {
  const page = await browser.newPage({ url: `${browser.baseUrl}/studio/index.html` });
  for (let i = 0; i < 140; i++) { let ok = false; try { ok = await page.evaluate(() => Boolean(window.__viewer)); } catch {} if (ok) break; await page.waitForTimeout(250); }
  await page.evaluate(async ({ SC, DEN, SEED, SPD }) => { const v = window.__viewer; v.loadWorld({ play: false, traffic: true }); const sim = v.world.sim; sim.traffic.setSeed(SEED); sim.traffic.setDensity(DEN); sim.setSpeed(SPD); sim.director.start(SC); window.__q = { hits: {}, hitAt: [], p8: null, fin: false, done: null }; }, { SC, DEN, SEED, SPD });
  let last = null;
  for (let c = 0; c < 500; c++) {
    const r = await page.evaluate(async ({ DT }) => {
      const sim = window.__viewer.world.sim; const d = sim.director; const E = d._equip; const q = window.__q; const t1 = sim.time + 5;
      const segD = (px, pz, x1, z1, x2, z2) => { const dx = x2 - x1, dz = z2 - z1; const L = dx * dx + dz * dz || 1e-9; const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / L)); return Math.hypot(px - x1 - t * dx, pz - z1 - t * dz); };
      const inPoly = (pt, poly) => { let c = false; for (let k = 0, j = poly.length - 1; k < poly.length; j = k++) { const [x1, z1] = poly[j], [x2, z2] = poly[k]; if (((z1 > pt[1]) !== (z2 > pt[1])) && pt[0] < x1 + ((pt[1] - z1) * (x2 - x1)) / ((z2 - z1) || 1e-9)) c = !c; } return c; };
      while (sim.time < t1) {
        const st = d.state();
        if (st.phase === 8 && st.scenario) { q.p8 ??= sim.time; if (sim.time - q.p8 > 60 && !q.fin) { q.fin = true; d.finish(); } }
        if (q.fin && !st.scenario && !E.busy() && q.done === null) q.done = +sim.time.toFixed(1);
        sim.update(DT);
        { const ag = sim.traffic.agents.filter((a) => a.active && a.body.length && a.pose.z > -213);
          const obbs = (a) => { const out = []; const P = a.body; const hw = a.veh.prof.halfW * 0.9; for (let k = 0; k + 1 < P.length; k++) { const dx = P[k + 1][0] - P[k][0], dz = P[k + 1][1] - P[k][1]; const L = Math.hypot(dx, dz) || 1e-6; out.push({ cx: (P[k][0] + P[k + 1][0]) / 2, cz: (P[k][1] + P[k + 1][1]) / 2, ux: dx / L, uz: dz / L, hl: L / 2, hw }); } return out; };
          const sat = (p1, p2) => { for (const [ax, az] of [[p1.ux, p1.uz], [-p1.uz, p1.ux], [p2.ux, p2.uz], [-p2.uz, p2.ux]]) { const r1 = p1.hl * Math.abs(p1.ux * ax + p1.uz * az) + p1.hw * Math.abs(-p1.uz * ax + p1.ux * az); const r2 = p2.hl * Math.abs(p2.ux * ax + p2.uz * az) + p2.hw * Math.abs(-p2.uz * ax + p2.ux * az); if (Math.abs((p2.cx - p1.cx) * ax + (p2.cz - p1.cz) * az) > r1 + r2) return false; } return true; };
          const O = ag.map(obbs);
          for (let x = 0; x < ag.length; x++) for (let y = x + 1; y < ag.length; y++) { if (Math.abs(ag[x].pose.x - ag[y].pose.x) + Math.abs(ag[x].pose.z - ag[y].pose.z) > 40) continue; if (O[x].some((p) => O[y].some((qq) => sat(p, qq)))) { q.vOvl = (q.vOvl || 0) + 1; if ((q.vAt ||= []).length < 6) q.vAt.push([ag[x].label, ag[y].label, Math.round(ag[x].pose.x), Math.round(ag[x].pose.z), +sim.time.toFixed(1)]); } } }
        for (const o of E.obstacles().list) for (const a of sim.traffic.agents) { if (!a.active || !a.body.length) continue; const hw = a.veh.prof.halfW;
          if (a.body.some(([x, z]) => inPoly([x, z], o.poly) || o.poly.some((A, j) => { const B = o.poly[(j + 1) % o.poly.length]; return segD(x, z, A[0], A[1], B[0], B[1]) < hw * 0.8; }))) { q.hits[o.id] = (q.hits[o.id] || 0) + 1; if (q.hitAt.length < 10) q.hitAt.push([o.id, a.label, Math.round(a.pose.x), Math.round(a.pose.z), +sim.time.toFixed(1), a.state]); } }
      }
      const st = d.state();
      return { t: +sim.time.toFixed(1), phase: st.phase, sc: Boolean(st.scenario), fin: q.fin, done: q.done, hits: q.hits, vOvl: q.vOvl || 0 };
    }, { DT });
    last = r;
    if (r.done !== null || r.t > 2600) break;
  }
  const end = await page.evaluate(async () => {
    const sim = window.__viewer.world.sim; const E = sim.director._equip; const q = window.__q; const zones = E.obstacles().zones;
    return { q, waits: E.waits(), ts: sim.traffic.stats().equipPass, eq: Object.fromEntries(Object.entries(E._units).map(([k, u]) => [k, [u.state, u.requesting, u.drive ? `${Math.round(u.drive.s)}/${Math.round(u.drive.path.totalLen)}` : '-', u.blockedBy]])),
      zones: zones.map((z) => z.id),
      inZone: sim.traffic.agents.filter((a) => a.active && a.body.length && zones.some((z) => a.body.some(([x, zz]) => z.pts.some(([px, pz]) => Math.hypot(px - x, pz - zz) < z.r + a.veh.prof.halfW)))).map((a) => [a.label, a.state, +a.v.toFixed(1), Math.round(a.pose.x), Math.round(a.pose.z), a.zoneHold ? 'hold' : '', a.blockedByEquip || '', a.blockedBy?.label || '', a.jInfo ? `${a.jInfo.why}@${a.jInfo.at}` : '', sim.traffic.info(a).status]).slice(0, 20) };
  });
  console.log(JSON.stringify({ last, ...end }, null, 0));
} finally { await browser.close(); }
