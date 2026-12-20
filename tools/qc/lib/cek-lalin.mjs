// §170 tahap 5 — QC lalu lintas per aturan (tabel src/sim/tabel-aturan.js). Menjalankan uji di tools/qc/lalin/ berurutan
//   (satu tab Orca per uji) lalu menilai tiap aturan LL-xx: LULUS / GAGAL / tidak diuji.
//   cepat (±6 menit)  : 2 run cek-lalin (Ramai muat s7, Ramai bongkar s11) — dipakai selama memperbaiki
//   penuh (±40 menit) : 9 run cek-lalin (Ramai/Normal × suasana/muat/bongkar × seed 7/11) + cek-alat A/B Ramai 4× + cek-sapuan
//                       + cek-salip — wajib sekali di akhir (R-SIM-02)
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { TRAFFIC_RULES, TRAFFIC_LIMITS } from '../../../src/sim/tabel-aturan.js';

const ROOT = process.cwd();
const LALIN = path.join(ROOT, 'tools/qc/lalin');

const MATRIX = {
  cepat: [['Ramai', 'muat', 7], ['Ramai', 'bongkar', 11]],
  penuh: [
    ['Ramai', 'suasana', 7], ['Ramai', 'suasana', 11], ['Ramai', 'muat', 7], ['Ramai', 'muat', 11], ['Ramai', 'bongkar', 7],
    ['Ramai', 'bongkar', 11], ['Normal', 'suasana', 7], ['Normal', 'muat', 7], ['Normal', 'bongkar', 11],
  ],
};

function runNode(file, env, args = []) {
  const res = spawnSync(process.execPath, [path.join(LALIN, file), ...args], {
    cwd: ROOT, env: { ...process.env, ...env }, encoding: 'utf8', timeout: 1500000, maxBuffer: 64 * 1024 * 1024,
  });
  return (res.stdout || '') + (res.stderr || '');
}
const firstJson = (out) => { const i = out.indexOf('{'); if (i < 0) return null; try { return JSON.parse(out.slice(i, out.lastIndexOf('}') + 1)); } catch { return null; } };
const lineJson = (out, prefix) => { const l = out.split(/\r?\n/).find((x) => x.startsWith(prefix)); try { return l ? JSON.parse(l.slice(prefix.length)) : null; } catch { return null; } };

export async function runTrafficQc(level = 'cepat', { T = 900 } = {}) {
  const full = level === 'penuh';
  const runs = [];
  console.log(`=== QC LALU LINTAS (${full ? 'penuh' : 'cepat'}) — kecepatan 1×, ${T} dtk waktu sim per run ===`);
  for (const [DEN, MODE, SEED] of MATRIX[full ? 'penuh' : 'cepat']) {
    const out = runNode('cek-lalin.mjs', { DEN, MODE, SEED: String(SEED), T: String(T) });
    const r = lineJson(out, 'HASIL ');
    if (!r) { console.log(`  [FAIL] ${DEN} ${MODE} s${SEED}: keluaran tidak terbaca\n${out.slice(-600)}`); runs.push({ DEN, MODE, SEED, broken: true }); continue; }
    runs.push(r);
    console.log(`  ${DEN.padEnd(6)} ${MODE.padEnd(7)} s${String(SEED).padEnd(2)} · ${String(r.tons).padStart(5)} t · tumpang-tindih ${r.overlaps} · berhenti di kotak ${r.boxStops} · saling-tunggu ${Object.keys(r.cycles).length} · diam terlama ${r.maxStill.t} dtk (${r.maxStill.who ?? '-'}) · kantong ${r.holdN}× · salip ${r.overtakeN}${r.errors.length ? ' · ERROR ' + r.errors[0] : ''}`);
  }
  let alat = null; let sapuan = null; let salip = null;
  if (full) {
    alat = ['A', 'B'].map((SC) => ({ SC, r: firstJson(runNode('cek-alat.mjs', { SC, DEN: 'Ramai', SEED: '11', SPD: '8' })) }));
    for (const { SC, r } of alat) console.log(`  cek-alat ${SC} Ramai 4× · alat×kendaraan ${r ? Object.keys(r.last.hits).length : '?'} · kendaraan×kendaraan ${r?.last.vOvl ?? '?'} · alat pulang parkir ${r?.last.done != null ? 'ya' : 'TIDAK'}`);
    { const m = runNode('cek-sapuan.mjs', {}).match(/^\{\s*$[\s\S]*?^\}\s*$/m); try { sapuan = m ? JSON.parse(m[0]) : null; } catch { sapuan = null; } } // JSON berlapis + log grup (stderr)
    console.log(`  cek-sapuan · gesekan ${sapuan?.totalBad ?? '?'} (lama ${TRAFFIC_LIMITS.sweepBase})`);
    if (sapuan?.totalBad) for (const [k, n] of sapuan.clusterList.slice(0, 8)) console.log(`    ${n}× ${k}`);
    salip = firstJson(runNode('cek-salip.mjs', {}));
    console.log(`  cek-salip · salip ${salip?.otN ?? '?'} · tumpang-tindih ${salip?.ovN ?? '?'}`);
  }

  const ok = runs.filter((r) => !r.broken);
  const all = (f) => ok.length === runs.length && ok.every(f);
  const alatOk = alat && alat.every(({ r }) => r && Object.keys(r.last.hits).length === 0 && r.last.done != null);
  const verdict = {
    noOverlap: all((r) => r.overlaps === 0) && (!full || (alat.every(({ r }) => r?.last.vOvl === 0) && salip?.ovN === 0)),
    noBoxStop: all((r) => r.boxStops === 0),
    noWaitCycle: all((r) => Object.keys(r.cycles).length === 0),
    noForcedPass: full ? alatOk : null,
    flowAlive: all((r) => r.maxStill.t < TRAFFIC_LIMITS.maxStill && r.tons > 0),
    slotBudget: all((r) => r.slotOver.length === 0),
    serviceInOrder: all((r) => Object.keys(r.cycles).length === 0),
    laneByTurn: all((r) => r.overlaps === 0 && r.articLeft.found.every((id) => r.articLeft.listed.includes(id))) && (!full || (sapuan?.totalBad ?? 99) <= TRAFFIC_LIMITS.sweepBase),
    overtakeLegal: full ? (salip?.otN ?? 0) >= 1 && salip?.ovN === 0 : null,
    routeClear: full ? (sapuan?.totalBad ?? 99) <= TRAFFIC_LIMITS.sweepBase : null,
    shedDoorOpen: ok.some((r) => r.shedTrips > 0) ? all((r) => r.shedTrips === 0 || Math.min(r.doorMin.WHL, r.doorMin.WHS) >= TRAFFIC_LIMITS.doorMin) : null,
  };
  console.log('\n--- Hasil per aturan (src/sim/tabel-aturan.js) ---');
  let fail = 0;
  for (const rule of TRAFFIC_RULES) {
    const v = verdict[rule.key];
    if (v === false) fail++;
    console.log(`  [${v === null ? '----' : v ? ' OK ' : 'FAIL'}] ${rule.id} ${rule.label}${v === null ? ' (tidak diuji di mode cepat)' : ''}`);
  }
  for (const r of ok) {
    if (r.overlaps) console.log(`  tumpang-tindih ${r.DEN} ${r.MODE} s${r.SEED}: ${JSON.stringify(r.ovS.slice(0, 3))}`);
    if (r.boxStops) console.log(`  berhenti di kotak ${r.DEN} ${r.MODE} s${r.SEED}: ${JSON.stringify(r.boxS.slice(0, 3))}`);
    if (Object.keys(r.cycles).length) console.log(`  saling-tunggu ${r.DEN} ${r.MODE} s${r.SEED}: ${JSON.stringify(Object.entries(r.cycles).slice(0, 2))}`);
    if (r.articLeft.found.some((id) => !r.articLeft.listed.includes(id))) console.log(`  truk gandeng belok kiri di simpang belum terdaftar ARTIC_LEFT_JUNCTIONS: ${r.articLeft.found.join(', ')} (terdaftar: ${r.articLeft.listed.join(', ')})`);
    if (r.slotOver.length) console.log(`  slot lewat anggaran ${r.DEN} ${r.MODE} s${r.SEED}: ${JSON.stringify(r.slotOver)}`);
  }
  console.log(`\nHASIL QC LALU LINTAS: ${fail === 0 ? 'LULUS' : `GAGAL (${fail} aturan)`}`);
  return fail === 0;
}
