// Aliran biji di Dunia (§202) sepanjang skenario + lalu lintas, tanpa render.
//   Tiap langkah diperiksa: ujung aliran menyentuh penerimanya, tidak ada biji jatuh ke dermaga, isi bak/palka naik bersama
//   aliran, chute shiploader mengikuti tumpukan, dan truk hopper baru jalan setelah aliran habis.
//   SC=A|B  WORK=detik fase kerja  SHIP=Panamax|Supramax|Handysize|Barge
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';

const SC = process.env.SC || 'B'; const WORK = Number(process.env.WORK || (SC === 'B' ? 380 : 200)); const SHIP = process.env.SHIP || 'Panamax';
const browser = await launchOrcaBrowser({ port: 5173 });
let ok = false;
try {
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.evaluate(async ({ SC, SHIP }) => {
    const THREE = await import('three');
    const { createDryBulkWorld } = await import('/src/dunia/index.js');
    const { Y_DECK } = await import('/src/dunia/layout.js');
    const w = createDryBulkWorld({ shipClass: SHIP, liveTrafficOnly: true });
    const sim = w.sim; const A = w.assets; const d = sim.director;
    sim.traffic.setEnabled(true); sim.traffic.setSeed(11); sim.traffic.setDensity('Ramai');
    const Q = window.__al = { sim, bad: {}, st: {}, log: [], p8: null, fin: false, lastPh: 0, cargo: new Map(), ms: 0, n: 0 };
    const v = new THREE.Vector3(); const r2 = (x) => +x.toFixed(2);
    const bad = (k, info) => { const b = Q.bad[k] || (Q.bad[k] = { n: 0, t0: r2(sim.time), info }); b.n++; };
    const seen = (k, dropped, width) => { const s = Q.st[k] || (Q.st[k] = { mulai: 0, dtk: 0, jatuhMin: 1e9, jatuhMaks: 0, lebar: 0, on: false }); if (!s.on) { s.mulai++; s.on = true; } s.dtk += 0.1; if (dropped) { s.jatuhMin = Math.min(s.jatuhMin, dropped); s.jatuhMaks = Math.max(s.jatuhMaks, dropped); } s.lebar = Math.max(s.lebar, width); };
    const list = { L: 'L_loader', G: 'G_mhc', G2: 'G2_mhc', H1: 'H1_hopper', H2: 'H2_hopper', SH1: 'SH1', SH2: 'SH2', SH3: 'SH3', SH4: 'SH4' };
    Q.check = () => {
      for (const [id, k] of Object.entries(list)) {
        const s = A[k].grainStreams[0]; const st = s.state;
        if (!st.active) { if (Q.st[id]) Q.st[id].on = false; continue; }
        s.group.getWorldPosition(v); const end = v.y - st.head;
        const drip = id.startsWith('G') && st.flow < 0.23;
        seen(drip ? `${id} tetes` : id, st.landed ? st.head : 0, Math.max(st.halfX, st.halfZ) * 2);
        if (st.landed && !drip && end < Y_DECK + 0.3 && !(id === 'L' || id.startsWith('G'))) bad(`${id} jatuh ke tanah, bukan ke bak`, { end: r2(end) });
        if (st.landed && !drip && id.startsWith('G') && Math.abs(end - Y_DECK) < 0.05) bad(`${id} menuang ke dermaga`, { x: r2(v.x), z: r2(v.z), fase: d.state().phase });
        if (id.startsWith('G') && st.landed && st.head > 30) bad(`${id} mengalir terlalu jauh`, { fase: d.state().phase, y: r2(v.y), ujung: r2(end), buka: r2(A[k].get('grabOpen')), isi: r2(A[k].get('grabPayload')), hoist: r2(A[k].get('hoist')), flow: r2(st.flow) });
        if (id === 'L' && st.landed) { const top = A.SHIP_load.cargoVolume(3).surfaceAt(v); if (Math.abs(end - top) > 0.12) bad('ujung aliran L tidak di tumpukan', { ujung: r2(end), tumpukan: r2(top), fase: d.state().phase }); }
      }
      const L = A.L_loader; const ls = L.grainStreams[0].state;
      if (SC === 'B' && ls.active && Math.round(sim.time * 10) % 400 === 0) { L.sockets.chuteOutlet.getWorldPosition(v); Q.log.push(`   L @${Math.round(sim.time)}: isi palka ${r2(A.SHIP_load.get('cargoHold3'))} · chute ${r2(L.get('chuteTelescope'))} · mulut Y ${r2(v.y)} · jatuh ${r2(ls.head)} m · alir ${r2(ls.flow)}`); }
      for (const a of sim.traffic.agents) {
        const prev = Q.cargo.get(a.id); Q.cargo.set(a.id, a.cargo);
        for (const s of a.veh.asset.grainStreams ?? []) {
          const st = s.state; if (!st.active || !a.active) continue;
          s.group.getWorldPosition(v); seen(`T ${a.veh.type}`, st.landed ? st.head : 0, Math.max(st.halfX, st.halfZ) * 2);
          if (a.state !== 'dwell' && a.v > 0.3) bad('truk jalan sambil menuang', { id: a.id, tail: r2(st.tail) });
        }
        if (prev !== undefined && a.cargo > prev + 1e-4) {
          const hop = a.stop?.hopper ? list[a.stop.hid] : a.bay; const st = hop && A[hop]?.grainStreams[0].state;
          if (a.cargo - prev > 0.05) bad('isi bak melompat', { id: a.id, dari: r2(prev), ke: r2(a.cargo) });
          if (st && !st.active && a.cargo - prev > 0.02 && a.cargo > 0.05 && a.cargo < 0.8) bad('bak terisi tanpa aliran', { id: a.id, hop, isi: r2(a.cargo) });
        }
      }
      for (const [hid, k] of [['H1', 'H1_hopper'], ['H2', 'H2_hopper']]) { const st = A[k].grainStreams[0].state; if (st.active && st.tail < 0.5 && !sim.traffic.agents.some((a) => a.active && a.state === 'dwell' && a.stop?.hid === hid)) bad(`${hid} menuang setelah truk jalan`, { tail: r2(st.tail) }); }
    };
    sim.setSpeed(2); d.start(SC);
  }, { SC, SHIP });
  let last;
  for (let c = 0; c < 200; c++) {
    last = await page.evaluate(({ WORK }) => {
      const Q = window.__al; const { sim } = Q; const d = sim.director; const end = performance.now() + 15000;
      while (performance.now() < end) {
        const st = d.state();
        if (st.phase !== Q.lastPh) { Q.lastPh = st.phase; Q.log.push(`fase ${st.phase} @${Math.round(sim.time)} dtk`); }
        if (st.phase === 8) { Q.p8 ??= sim.time; if (sim.time - Q.p8 > WORK && !Q.fin) { Q.fin = true; d.finish(); } }
        if ((Q.fin && !st.scenario && !d._equip.busy()) || sim.time > 3000) { Q.done = true; break; }
        sim.update(0.05); Q.check();
      }
      return { t: Math.round(sim.time), done: Boolean(Q.done) };
    }, { WORK });
    if (last.done) break;
  }
  const r = await page.evaluate(() => { const Q = window.__al; return { bad: Q.bad, st: Q.st, log: Q.log }; });
  console.log(`=== ALIRAN BIJI DUNIA · skenario ${SC} · ${SHIP} ===`);
  for (const l of r.log) console.log(l);
  for (const [k, s] of Object.entries(r.st)) console.log(`${k.padEnd(16)} ${s.mulai}× · ${s.dtk.toFixed(1)} dtk · jatuh ${s.jatuhMin === 1e9 ? '-' : s.jatuhMin.toFixed(2)}–${s.jatuhMaks.toFixed(2)} m · lebar maks ${s.lebar.toFixed(2)} m`);
  for (const [k, b] of Object.entries(r.bad)) console.log(`❌ ${k}: ${b.n} langkah, pertama @${b.t0} dtk ${JSON.stringify(b.info)}`);
  for (const e of [...new Set(errors)]) console.log(`❌ ${e}`);
  const need = SC === 'A' ? ['G', 'G2', 'H1', 'H2'] : ['L'];
  const missing = need.filter((k) => !r.st[k]); if (missing.length) console.log(`❌ tidak pernah mengalir: ${missing}`);
  ok = !Object.keys(r.bad).length && !errors.length && !missing.length && last.t < 3000;
  console.log(`HASIL ALIRAN ${SC} ${SHIP}: ${ok ? 'LULUS' : 'GAGAL'} (selesai @${last.t} dtk)`);
} finally { await browser.close(); }
process.exit(ok ? 0 : 1);
