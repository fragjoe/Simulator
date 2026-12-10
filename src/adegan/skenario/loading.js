// Mode 2 — Skenario Muat (Loading) — durasi 56 detik (❓ spek/adegan-dan-render.md §3.2).
// Alur: Silo S -> Conveyor reclaim & Galeri V_load -> Shiploader L -> Palka #5 Kapal K (sarat turun).
import * as THREE from 'three';
import { lerp, window01, holdSec, evalTrack } from '../timeline.js';

const _pFrom = new THREE.Vector3();
const _pTo = new THREE.Vector3();

export default {
  id: 'loading',
  label: 'Mode 2 — Muat ke Kapal',
  duration: 56,
  defaults: {
    shipClass: 'Panamax',
    cargoType: 'Gandum',
    seed: 202,
  },
  chapters: [
    { id: 'siloOut', label: '1. Keluar dari Silo', start: 0, end: 14, caption: 'Katup bawah Silo membuka; sweep auger mendorong biji ke jalur conveyor muat tertutup.' },
    { id: 'conveyor', label: '2. Koridor Conveyor ke Dermaga', start: 14, end: 24, caption: 'Biji mengalir di dalam galeri conveyor muat melintasi Zona 3 menuju dermaga.' },
    { id: 'position', label: '3. Penempatan Shiploader', start: 24, end: 36, caption: 'Shiploader memutar boom ke pusat palka #5 dan menurunkan chute teleskopik anti-debu.' },
    { id: 'pour', label: '4. Pengisian Palka & Sarat Turun', start: 36, end: 56, caption: 'Biji dituang pelan merata (trimming) di palka #5; palka terisi dan sarat kapal turun alami.' },
  ],
  shots: [
    {
      id: 'shot_silo_out',
      start: 0, end: 14, transition: 'glide',
      fromCam: [24, 28, -56], toCam: [-22, 24, -62],
      fromTarget: [-8, 14, -98], toTarget: [-34, 12, -92],
    },
    {
      id: 'shot_gallery',
      start: 14, end: 24, transition: 'glide',
      fromCam: [-24, 24, -76], toCam: [-14, 26, -18],
      fromTarget: [-56, 11, -68], toTarget: [-54, 11, -24],
    },
    {
      id: 'shot_loader_pos',
      start: 24, end: 36, transition: 'glide',
      fromCam: [14, 32, 48], toCam: [6, 26, 52],
      fromTarget: [-32, 13, 4], toTarget: [-20, 11, 16],
    },
    {
      id: 'shot_chute_closeup',
      start: 36, end: 47, transition: 'glide',
      fromCam: [6, 22, 40], toCam: [-2, 18, 36],
      fromTarget: [-19.4, 10, 17.5], toTarget: [-19.4, 9, 17.5],
    },
    {
      id: 'shot_wide_end',
      start: 47, end: 56, transition: 'glide',
      fromCam: [4, 28, 62], toCam: [110, 62, 118],
      fromTarget: [-22, 10, 12], toTarget: [-15, 10, -18],
    },
  ],

  evaluate(tSec, ctx) {
    const { world, set, cargoFlow, placeTruck } = ctx;

    // --- 0. Cuaca cerah; seluruh alat bongkar (G_mhc, H_eco, U_unloader) parkir aman & idle ---
    ctx.setWeather(0);
    set('G_mhc', 'outriggerSwing', 1);
    set('G_mhc', 'outriggerJack', 1);
    set('G_mhc', 'slew', 160);
    set('G_mhc', 'luff', 68);
    set('G_mhc', 'hoist', 42);
    set('G_mhc', 'grabOpen', 0);
    set('G_mhc', 'grabPayload', 0);

    set('H_eco', 'flexFlap', 0);
    set('H_eco', 'dischargeGate', 0);
    set('H_eco', 'spoutExtend', 0);
    set('H_eco', 'trafficLight', 0);

    set('U_unloader', 'travel', 0);
    set('U_unloader', 'slew', 95);
    set('U_unloader', 'luff', 28);
    set('U_unloader', 'armKick', 0);
    set('U_unloader', 'armTelescope', 0);
    set('U_unloader', 'intakeRun', 0);
    set('U_unloader', 'cargoFlow', 0);
    set('U_unloader', 'statusBeacon', 0);

    // Truk parkir diam rapi di lajurnya
    placeTruck('T_1', 82, -18, Math.PI);
    set('T_1', 'steerAngle', 0);
    set('T_1', 'articulation', 0);
    set('T_1', 'wheelTravel', 0);
    set('T_1', 'tarpOpen', 0);
    set('T_1', 'cargoLevel', 0.2);

    placeTruck('T_2', 48, -96, 0);
    set('T_2', 'steerAngle', 0);
    set('T_2', 'wheelTravel', 0);
    set('T_2', 'tarpOpen', 0);
    set('T_2', 'cargoLevel', 0.35);
    set('T_2', 'tipAngle', 0);

    // --- 1. Silo S_flat_1..3: katup bawah buka, sweep auger berputar, level turun ---
    const siloDrain = window01(tSec, 2.0, 54.0);
    const gateOpen = window01(tSec, 1.0, 3.0);
    set('S_flat_1', 'cargoLevel', lerp(0.86, 0.52, siloDrain));
    set('S_flat_2', 'cargoLevel', lerp(0.88, 0.34, siloDrain)); // cutaway memperlihatkan turunnya isi!
    set('S_flat_3', 'cargoLevel', lerp(0.84, 0.62, siloDrain));
    for (const sKey of ['S_flat_1', 'S_flat_2', 'S_flat_3']) {
      set(sKey, 'dischargeGate', gateOpen);
      set(sKey, 'sweepAuger', (tSec * 24) % 360);
    }

    // --- 2. Conveyor Jalur Muat aktif; Elevator E_1/E_2 & Jalur Bongkar diam total ---
    const convFlow = window01(tSec, 4.0, 7.0);
    const beltPhase = (tSec * 0.5) % 1;

    for (const vKey of ['V_load_rise', 'V_load_gal', 'V_load_apron']) {
      set(vKey, 'beltRun', beltPhase);
      set(vKey, 'cargoFlow', convFlow * 0.9);
      set(vKey, 'dischargeGate', 1);
      set(vKey, 'statusBeacon', 1);
    }
    for (const vKey of ['V_unload_apron', 'V_unload_rise', 'V_unload_gal']) {
      set(vKey, 'beltRun', 0);
      set(vKey, 'cargoFlow', 0);
      set(vKey, 'dischargeGate', 0);
      set(vKey, 'statusBeacon', 0);
    }
    for (const eKey of ['E_1', 'E_2']) {
      set(eKey, 'beltRun', 0);
      set(eKey, 'cargoFlow', 0);
      set(eKey, 'statusBeacon', 0);
    }

    // --- 3. Shiploader L_loader (-45, 3.6, -2.5) -> pusat hold_5 (-19.40, 17.46) ---
    // Sudut terverifikasi Playwright (#23): travel=-1.0, slew=50.5°, luff=4°, boomShuttle=0,
    // chuteTelescope=0.72->0.25, chuteKick=±6° -> chuteOutlet=(-19.4, 4.5..10.5, 17.46), >7.9m margin coaming.
    const travel = -1.0;
    const slew = evalTrack([
      { t: 0, v: 90 }, { t: 22, v: 90 }, { t: 30, v: 50.5 }, { t: 56, v: 50.5 },
    ], tSec);
    const luff = evalTrack([
      { t: 0, v: 70 }, { t: 24, v: 70 }, { t: 32, v: 4.0 }, { t: 56, v: 4.0 },
    ], tSec);
    const shuttle = 0.0;
    // Chute memanjang mendekati dasar palka lalu pelan-pelan naik mengikuti tingginya tumpukan biji
    const tele = evalTrack([
      { t: 0, v: 0 }, { t: 30, v: 0 }, { t: 36, v: 0.72 }, { t: 55, v: 0.25 }, { t: 56, v: 0.25 },
    ], tSec);
    const pourFlow = holdSec(tSec, 35.5, 37.0, 54.5, 56.0);
    const kick = pourFlow * 6.0 * Math.sin((tSec - 35.5) * 0.75);

    set('L_loader', 'travel', travel);
    set('L_loader', 'slew', slew);
    set('L_loader', 'luff', luff);
    set('L_loader', 'boomShuttle', shuttle);
    set('L_loader', 'chuteTelescope', tele);
    set('L_loader', 'chuteKick', kick);
    set('L_loader', 'cargoFlow', pourFlow * 0.9);

    // --- 4. Kapal K_main: buka HANYA hold_5 yang sedang dimuat ---
    const fillProg = window01(tSec, 36.0, 55.5);
    const holdFill = lerp(0.10, 0.88, fillProg);
    for (let i = 1; i <= 7; i++) {
      const isTarget = i === 5;
      set('K_main', `hatchHold${i}`, isTarget ? 1 : 0);
      set('K_main', `cargoHold${i}`, isTarget ? holdFill : 0.25);
    }
    // Tongkang N_barge tidak dimuat pada mode ini -> terpal tertutup rapat & isi konstan
    set('N_barge', 'tarpCover', 1);
    set('N_barge', 'cargoLevel', 0.82);

    // --- 5. Curahan biji visual dari L_loader.chuteOutlet menuju permukaan palka #5 ---
    if (pourFlow > 0.02 && world?.getSocketWorldPos) {
      const a = world.getSocketWorldPos('L_loader', 'chuteOutlet', _pFrom);
      if (a) {
        _pTo.set(a.x, Math.max(0.5, a.y - lerp(5.5, 2.5, fillProg)), a.z);
        cargoFlow.setStream('loaderToHold', a, _pTo, pourFlow * 0.9, tSec, { radius: 0.7, dust: 0.2 });
      }
    }
  },
};
