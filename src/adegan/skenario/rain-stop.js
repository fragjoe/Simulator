// Mode 3 — Skenario Hujan (Rain Stop) — durasi 50 detik (❓ spek/adegan-dan-render.md §3.3).
// Prosedur ketat: mulai dalam mode BONGKAR SAJA (U_unloader + G_mhc aktif; L_loader parkir cargoFlow=0 sepanjang skenario) ->
// awan & hujan turun -> aliran alat dermaga langsung berhenti (t=10.5) -> lengan U & G ditarik ke parkir aman (t=13..29.5) ->
// tutup palka K menutup rapat (t=29.5..39.5) -> jalur tertutup (V_unload, E_1, S) tetap aman berjalan.
import * as THREE from 'three';
import { lerp, window01, evalTrack } from '../timeline.js';

const _pFrom = new THREE.Vector3();
const _pTo = new THREE.Vector3();

export default {
  id: 'rainStop',
  label: 'Mode 3 — Skenario Hujan',
  duration: 50,
  defaults: {
    shipClass: 'Panamax',
    cargoType: 'Gandum',
    seed: 303,
  },
  chapters: [
    { id: 'normal', label: '1. Bongkar Normal & Mendung', start: 0, end: 10, caption: 'Operasi bongkar berjalan normal saat awan gelap mulai mendekati terminal.' },
    { id: 'rainHit', label: '2. Hujan Turun & Stop Aliran', start: 10, end: 18, caption: 'Hujan turun! Aliran biji di Ship Unloader dan Grab Crane langsung dihentikan.' },
    { id: 'retract', label: '3. Tarik Lengan ke Parkir Aman', start: 18, end: 30, caption: 'Ship Unloader dan Grab Crane menarik lengan bersih ke atas dermaga.' },
    { id: 'closeHatch', label: '4. Tutup Palka Kapal Rapat', start: 30, end: 40, caption: 'Tutup palka kapal menutup rapat agar biji-bijian tetap kering di tengah hujan.' },
    { id: 'enclosedSafe', label: '5. Jalur Tertutup Tetap Aman', start: 40, end: 50, caption: 'Conveyor tertutup, Bucket Elevator E_1, dan Silo tetap beroperasi aman terlindung air.' },
  ],
  shots: [
    {
      id: 'shot_normal',
      start: 0, end: 10, transition: 'glide',
      fromCam: [120, 48, 86], toCam: [78, 34, 62],
      fromTarget: [16, 12, 4], toTarget: [22, 12, 8],
    },
    {
      id: 'shot_rain_stop',
      start: 10, end: 18, transition: 'glide',
      fromCam: [42, 26, 52], toCam: [54, 28, 46],
      fromTarget: [12, 12, 12], toTarget: [24, 12, 6],
    },
    {
      id: 'shot_retract',
      start: 18, end: 30, transition: 'glide',
      fromCam: [64, 36, 56], toCam: [96, 40, 68],
      fromTarget: [24, 16, 2], toTarget: [32, 16, -4],
    },
    {
      id: 'shot_close_hatch',
      start: 30, end: 40, transition: 'glide',
      fromCam: [68, 30, 48], toCam: [36, 26, 48],
      fromTarget: [28, 10, 17], toTarget: [14, 10, 17],
    },
    {
      id: 'shot_enclosed_safe',
      start: 40, end: 50, transition: 'glide',
      fromCam: [24, 22, -46], toCam: [44, 34, -36],
      fromTarget: [-16, 12, -74], toTarget: [-10, 16, -94],
    },
  ],

  evaluate(tSec, ctx) {
    const { world, set, cargoFlow, placeTruck } = ctx;

    // --- 1. Intensitas hujan: cerah -> mendung (0..10) -> hujan deras (10..18..50) ---
    const rain = evalTrack([
      { t: 0, v: 0.0 },
      { t: 8, v: 0.25 },
      { t: 13, v: 0.85 },
      { t: 18, v: 1.0 },
      { t: 50, v: 1.0 },
    ], tSec);
    ctx.setWeather(rain);

    // --- 2. Shiploader L_loader PARKIR PENUH sepanjang skenario (TIDAK PERNAH muat sambil bongkar) ---
    set('L_loader', 'travel', -1.0);
    set('L_loader', 'slew', 90);
    set('L_loader', 'luff', 70);
    set('L_loader', 'boomShuttle', 0);
    set('L_loader', 'chuteTelescope', 0);
    set('L_loader', 'chuteKick', 0);
    set('L_loader', 'cargoFlow', 0);

    // --- 3. Aliran alat bongkar terbuka berhenti segera saat hujan turun (t = 10.5..12.2) ---
    const openFlow = 1 - window01(tSec, 10.5, 12.2);

    // Ship Unloader U_unloader (hold_4, x=+4.25): hentikan hisap -> tarik pipa -> angkat boom -> putar parkir
    set('U_unloader', 'travel', 0);
    set('U_unloader', 'armTelescope', lerp(5.0, 0, window01(tSec, 13.0, 18.5)));
    set('U_unloader', 'armKick', lerp(-12, 0, window01(tSec, 13.0, 18.0)) + Math.sin(tSec * 0.45) * 2.5 * openFlow);
    set('U_unloader', 'luff', lerp(8, 28, window01(tSec, 17.5, 24.5)));
    set('U_unloader', 'slew', lerp(0, 92, window01(tSec, 22.5, 29.5)));
    set('U_unloader', 'intakeRun', openFlow);
    set('U_unloader', 'cargoFlow', openFlow * 0.85);
    set('U_unloader', 'statusBeacon', 1); // lampu peringatan tetap menyala saat prosedur hujan

    // Grab Crane G_mhc (hold_2, x=+62): angkat grab bersih dari palka #2 -> naikkan luff -> putar ke darat
    set('G_mhc', 'outriggerSwing', 1);
    set('G_mhc', 'outriggerJack', 1);
    set('G_mhc', 'wheelTravel', 0);
    set('G_mhc', 'hoist', lerp(56.0, 42.0, window01(tSec, 13.0, 19.0)));
    set('G_mhc', 'luff', lerp(58.5, 70.0, window01(tSec, 17.5, 24.5)));
    set('G_mhc', 'slew', lerp(-19.53, 145.0, window01(tSec, 21.5, 29.0)));
    set('G_mhc', 'grabOpen', 0);
    set('G_mhc', 'grabPayload', 0);

    // Eco-Hopper & Truk: tutup sirip & tutup terpal segera
    set('H_eco', 'flexFlap', 0);
    set('H_eco', 'dischargeGate', 0);
    set('H_eco', 'spoutExtend', lerp(1.2, 0, window01(tSec, 11.5, 15.0)));
    set('H_eco', 'trafficLight', 0);

    placeTruck('T_1', 82, -18, Math.PI);
    set('T_1', 'steerAngle', 0);
    set('T_1', 'articulation', 0);
    set('T_1', 'wheelTravel', 0);
    set('T_1', 'tarpOpen', 1 - window01(tSec, 12.0, 16.0)); // terpal truk langsung menutup!
    set('T_1', 'cargoLevel', 0.65);

    placeTruck('T_2', 48, -96, 0);
    set('T_2', 'steerAngle', 0);
    set('T_2', 'wheelTravel', 0);
    set('T_2', 'tarpOpen', 0);
    set('T_2', 'cargoLevel', 0.35);
    set('T_2', 'tipAngle', 0);

    // --- 4. Tutup palka kerja K_main (#2 & #4) menutup rapat setelah alat aman (t = 29.5..39.5) ---
    for (let i = 1; i <= 7; i++) {
      const isWorking = i === 2 || i === 4;
      const shift = i === 4 ? 1.0 : 0.0;
      const openVal = 1 - window01(tSec, 29.5 + shift, 38.0 + shift);
      set('K_main', `hatchHold${i}`, isWorking ? openVal : 0);
      set('K_main', `cargoHold${i}`, 0.72);
    }
    // Tongkang N_barge tetap tertutup rapat sepanjang skenario
    set('N_barge', 'tarpCover', 1);
    set('N_barge', 'cargoLevel', 0.82);

    // --- 5. Jalur bongkar TERTUTUP tetap aman berjalan (V_unload, E_1, S); jalur muat & E_2 diam ---
    const enclosedBelt = (tSec * 0.48) % 1;
    for (const vKey of ['V_unload_apron', 'V_unload_rise', 'V_unload_gal']) {
      set(vKey, 'beltRun', enclosedBelt);
      set(vKey, 'cargoFlow', 0.72);
      set(vKey, 'dischargeGate', 1);
      set(vKey, 'statusBeacon', 1);
    }
    for (const vKey of ['V_load_rise', 'V_load_gal', 'V_load_apron']) {
      set(vKey, 'beltRun', 0);
      set(vKey, 'cargoFlow', 0);
      set(vKey, 'dischargeGate', 0);
      set(vKey, 'statusBeacon', 0);
    }

    set('E_1', 'beltRun', (tSec * 0.56) % 1);
    set('E_1', 'cargoFlow', 0.72);
    set('E_1', 'diverterValve', 0.85);
    set('E_1', 'statusBeacon', 1);

    set('E_2', 'beltRun', 0);
    set('E_2', 'cargoFlow', 0);
    set('E_2', 'diverterValve', 0);
    set('E_2', 'statusBeacon', 0);

    set('S_flat_2', 'cargoLevel', lerp(0.45, 0.72, window01(tSec, 0, 50)));

    // --- 6. Curahan visual bongkar hanya aktif sebelum hujan menghentikan aliran (t < 12.2) ---
    if (openFlow > 0.02 && world?.getSocketWorldPos) {
      const a = world.getSocketWorldPos('U_unloader', 'outChute', _pFrom);
      const b = world.getSocketWorldPos('V_unload_apron', 'feedIn', _pTo);
      if (a && b) {
        cargoFlow.setStream('unloaderToConveyor', a, b, openFlow * 0.85, tSec, { radius: 0.55, dust: 0.15 });
      }
    }
  },
};
