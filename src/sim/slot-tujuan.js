// §169 tahap 4: slot tujuan + kantong antrean (👤 ide user: kantong antre di jalan putar X-198, tidak antre di simpang).
//   Area tujuan berantrean panjang (apron hopper R1, lubang RP R3) punya ANGGARAN PANJANG ANTREAN (m): jumlah (panjang badan +
//   jarak) semua truk yang sudah memegang slot ≤ ruas antre di depan simpang terdekat → antrean penuh tidak sampai ke kotak
//   simpang (e46/e110 untuk apron, jTengah untuk RP). Slot dipesan saat timbang masuk selesai, dilepas saat muat/bongkar selesai.
//   Tanpa slot: truk W_in_2 (Z-166, rigid) masuk kantong HOLD_E (jalan putar X-198) & menunggu di ujungnya; truk W_in (Z-152,
//   termasuk semua truk gandeng — tak bisa ke Z-166 di dalam kotak eSel) menunggu di atas timbangan. Urut datang per area.
import { bodyLen } from './lalu-lintas-konflik.js';

export const SLOT_AREAS = {
  // ❓ apron: H1 (x 25) mundur lewat sudut (-152,-8) ke tepi kotak e46 (z -41,8) ≈ 211 m − cadangan 40 m (patroli ikut antre di
  //   apron + jarak diam 6 m di ruas salip; uji §169 bongkar s7: 190 m → ekor di kotak e46; 155 m bersih tapi tonase −15 % → patroli lewat Z-46 saat ada truk hopper)
  R1: { budget: 170, label: 'hopper' },
  // ❓ RP: rpLane sampai RP2 ±60 m + trunk Z-134 sebelum j96 ±80 m = 140 m, dikurangi celah tunggu sebelum kotak j96/j124 &
  //   garis tunggu jRpIn (uji §169 muat s7: 140 m → ekor antre di kotak jTengah) → 110 m
  //   §170: kepala antrean nyata di depan j96 (x ±88: j96+j124+jRpIn dipesan sekaligus, butuh ruang keluar di jalan RP 1 lajur)
  //   → ruang Z-134 j96 → jTengah ±86 m + 1 truk dilayani; pilih lajur truk menaikkan laju datang → ekor sampai kotak jTengah
  //   (cek-lalin muat s7/s11) → 95 m
  R3: { budget: 95, label: 'RP' },
};
export const HOLD = { budget: 100, label: 'kantong X-198' }; // ❓ m: lajur jalan putar dari titik tunggu (x -159) ke tepi eSel ±110 m
export const SLOT_GAP = 2.5; // m jarak antar badan dalam anggaran (≈ jarak diam antre 2 m + longgar)

export function createSlots({ agents }) {
  const used = {}; let holdUsed = 0;
  const reset = () => { for (const k of Object.keys(SLOT_AREAS)) used[k] = 0; holdUsed = 0; };
  reset();
  const len = (a) => bodyLen(a.veh.prof) + SLOT_GAP;
  const need = (a) => a.kind === 'truck' && Boolean(SLOT_AREAS[a.proc]) && !a.slot && !a.slotDone;
  // pesan slot: muat anggaran & tidak ada penunggu yang lebih dulu untuk area yang sama (urut datang)
  function tryGrant(a, t) {
    const ar = a.proc; const A = SLOT_AREAS[ar];
    if (!A || a.slot) return true; // sudah memegang slot (titik tunggu kantong memanggil tiap langkah)
    if (a.slotReq === undefined) a.slotReq = t;
    if (used[ar] + len(a) > A.budget) return false;
    if (agents.some((b) => b !== a && b.active && b.proc === ar && !b.slot && b.slotReq !== undefined && b.slotReq < a.slotReq)) return false;
    used[ar] += len(a); a.slot = ar; a.slotReq = undefined; a.slotWait = false;
    return true;
  }
  const holdFits = (a) => holdUsed + len(a) <= HOLD.budget;
  function enterHold(a) { if (!a.holding) { holdUsed += len(a); a.holding = true; } }
  function leaveHold(a) { if (a.holding) { holdUsed -= len(a); a.holding = false; } }
  // muat/bongkar selesai (atau titik layanan dilewati) / truk keluar peta
  function release(a) {
    if (a.slot) { used[a.slot] -= len(a); a.slot = null; a.slotDone = true; }
    leaveHold(a); a.slotReq = undefined; a.slotWait = false;
  }
  // akan muat? (truk yang sudah datang tetapi belum memesan slot ikut dihitung) — dipakai di gerbang untuk memilih jenis truk
  function wouldFit(proc, extra) {
    const A = SLOT_AREAS[proc]; if (!A) return true;
    const pend = agents.reduce((t, b) => t + (b.active && b.kind === 'truck' && b.proc === proc && !b.slot && !b.slotDone ? len(b) : 0), 0);
    return used[proc] + pend + extra <= A.budget;
  }
  const load = (proc) => used[proc] ?? 0;
  const tight = (proc, frac = 0.8) => Boolean(SLOT_AREAS[proc]) && used[proc] >= SLOT_AREAS[proc].budget * frac;
  const stats = () => ({ ...Object.fromEntries(Object.entries(SLOT_AREAS).map(([k, A]) => [k, [Math.round(used[k]), A.budget]])), hold: [Math.round(holdUsed), HOLD.budget] });
  return { need, tryGrant, wouldFit, load, holdFits, enterHold, leaveHold, release, tight, stats, reset };
}
