// Mode 1 — Skenario Bongkar (Unloading) — durasi 72 detik (❓ spek/adegan-dan-render.md §3.1).
// Alur: Kapal K buka palka #2 & #4 -> Jalur A (Grab G -> Eco-Hopper H -> Truk T1 -> Jembatan Timbang W)
//       + Jalur B (Ship Unloader U -> Conveyor V_unload -> Bucket Elevator E_1 -> Silo S).
import * as THREE from 'three';
import { lerp, window01, holdSec, loopCycles, evalTrack } from '../timeline.js';
import { createVehiclePath, evalDistanceProfile } from '../vehicle-path.js';

const _pFrom = new THREE.Vector3();
const _pTo = new THREE.Vector3();

// Lintasan mulus truk T_1 (lurus + busur R = 12 m) dari kolong H_eco (+82,-18)
// melalui 2 belokan kanan 90° ke jalan Zona 3 (z=-56) menuju Jembatan Timbang W_main (x=124, rotY=0) & gerbang timur.
const TRUCK_PATH = createVehiclePath([
  { type: 'line', x0: 82, z0: -18, x1: 78, z1: -18 },
  { type: 'arc', cx: 78, cz: -30, r: 12, startAngle: Math.PI * 0.5, endAngle: Math.PI },
  { type: 'line', x0: 66, z0: -30, x1: 66, z1: -44 },
  { type: 'arc', cx: 78, cz: -44, r: 12, startAngle: Math.PI, endAngle: Math.PI * 1.5 },
  { type: 'line', x0: 78, z0: -56, x1: 158, z1: -56 },
]);

// Profil jarak tempuh s(t) deterministik:
// s=0: H_eco (82,-18) | s=4..55.7: dua busur R=12 (4,5 m/s -> |Δyaw|<=5,4°/0,25s) |
// s=78.03: roadEntry W_main (100.33,-56) | s=101.70: deckCenter W_main (124,-56, berhenti 3,5s) |
// s=125.37: roadExit W_main (147.67,-56) | s=135.70: gerbang timur (158,-56).
const TRUCK_PROFILE = [
  { t: 0.0,  s: 0.0 },
  { t: 33.2, s: 0.0 },
  { t: 35.0, s: 4.05, ease: 'in' },
  { t: 46.5, s: 55.80, ease: 'linear' },
  { t: 51.0, s: 88.20, ease: 'linear' },
  { t: 54.0, s: 101.70, ease: 'out' },
  { t: 57.5, s: 101.70, ease: 'linear' },
  { t: 59.5, s: 108.50, ease: 'in' },
  { t: 64.0, s: 135.70, ease: 'out' },
  { t: 72.0, s: 135.70 },
];

export default {
  id: 'unloading',
  label: 'Mode 1 — Bongkar Muatan',
  duration: 72,
  defaults: {
    shipClass: 'Panamax',
    cargoType: 'Gandum',
    seed: 101,
  },
  chapters: [
    { id: 'open', label: '1. Pembuka & Buka Palka', start: 0, end: 10, caption: 'Kapal curah bersandar penuh; tutup palka kerja (#2 & #4) dibuka sebelum bongkar.' },
    { id: 'grab', label: '2. Jalur Grab & Eco-Hopper', start: 10, end: 28, caption: 'Grab Crane menyendok biji dari palka #2 ke Eco-Hopper anti-debu (Flex-Flap & filter).' },
    { id: 'truck', label: '3. Muat Truk & Jembatan Timbang', start: 28, end: 58, caption: 'Biji turun ke Truk Curah lewat belalai teleskopik, lalu berbelok mulus menuju Jembatan Timbang gerbang timur.' },
    { id: 'unloader', label: '4. Ship Unloader & Conveyor', start: 58, end: 65, caption: 'Ship Unloader menyedot kontinu dari palka #4 ke terowongan Conveyor tertutup.' },
    { id: 'silo', label: '5. Naik ke Silo Penyimpanan', start: 65, end: 72, caption: 'Bucket Elevator E_1 mengangkat biji ke galeri atas menuju puncak Silo penyimpanan tertutup.' },
  ],
  shots: [
    {
      id: 'shot_intro',
      start: 0, end: 10, transition: 'glide',
      fromCam: [175, 92, 138], toCam: [122, 48, 84],
      fromTarget: [10, 10, -28], toTarget: [35, 11, 4],
    },
    {
      id: 'shot_grab',
      start: 10, end: 28, transition: 'glide',
      fromCam: [112, 32, 36], toCam: [108, 22, 10],
      fromTarget: [64, 14, 0], toTarget: [80, 12, -17],
    },
    {
      id: 'shot_hopper_truck',
      start: 28, end: 40, transition: 'glide',
      fromCam: [106, 13, 2], toCam: [92, 18, -28],
      fromTarget: [82, 6, -18], toTarget: [70, 5, -34],
    },
    {
      id: 'shot_weighbridge',
      start: 40, end: 58, transition: 'glide',
      fromCam: { follow: { asset: 'T_1', offset: [-22, 12, 22] }, fallback: [98, 16, -34] },
      toCam: { follow: { asset: 'T_1', offset: [20, 11, 20] }, fallback: [144, 15, -36] },
      fromTarget: { follow: { asset: 'T_1', offset: [0, 3, 0] }, fallback: [124, 5, -56] },
      toTarget: { follow: { asset: 'T_1', offset: [0, 3, 0] }, fallback: [124, 5, -56] },
    },
    {
      id: 'shot_unloader',
      start: 58, end: 65, transition: 'glide',
      fromCam: [46, 28, 34], toCam: [18, 24, -18],
      fromTarget: [4, 13, -4], toTarget: [-14, 10, -48],
    },
    {
      id: 'shot_silo',
      start: 65, end: 72, transition: 'glide',
      fromCam: [26, 20, -56], toCam: [58, 52, -32],
      fromTarget: [-12, 16, -96], toTarget: [-6, 18, -94],
    },
  ],

  evaluate(tSec, ctx) {
    const { world, set, cargoFlow, placeTruck } = ctx;

    // --- 0. Cuaca cerah & alat muat L dalam posisi parkir rapi (cargoFlow = 0) ---
    ctx.setWeather(0);
    set('L_loader', 'travel', -1.0);
    set('L_loader', 'slew', 90);
    set('L_loader', 'luff', 70);
    set('L_loader', 'chuteTelescope', 0);
    set('L_loader', 'chuteKick', 0);
    set('L_loader', 'boomShuttle', 0);
    set('L_loader', 'cargoFlow', 0);

    // --- 1. Kapal K_main: buka HANYA palka kerja (#2 untuk G_mhc & #4 untuk U_unloader) ---
    const hatchOpen = window01(tSec, 1.5, 8.5);
    const unloadProgress = window01(tSec, 12, 68);
    const holdLevel = lerp(0.86, 0.34, unloadProgress);

    for (let i = 1; i <= 7; i++) {
      const isWorking = i === 2 || i === 4;
      set('K_main', `hatchHold${i}`, isWorking ? hatchOpen : 0);
      set('K_main', `cargoHold${i}`, isWorking ? holdLevel : 0.85);
    }
    // Tongkang N_barge tidak dibongkar pada mode ini -> terpal tetap tertutup rapat & isi konstan
    set('N_barge', 'tarpCover', 1);
    set('N_barge', 'cargoLevel', 0.82);

    // --- 2. Grab Crane G_mhc (62, 3.5, -12): 2 siklus penuh hold_2 (51.55, 17.46) -> H_eco (82, 17.62, -18) ---
    set('G_mhc', 'outriggerSwing', 1);
    set('G_mhc', 'outriggerJack', 1);
    set('G_mhc', 'wheelTravel', 0);

    const grabCyc = loopCycles(tSec, 9.5, 39.5, 15.0);
    let grabDumpFlow = 0;
    let flexOpen = 0;

    // Sudut & hoist terverifikasi Playwright (#23):
    // hold_2: slew=-19.53°, luff=58.5°, hoist=60.0m -> grabMouth ≈ (51.56, 2.15, 17.45), >6.5m clearance coaming
    // carry : hoist=42.0m -> grabMouth.y ≈ 20.15m (bersih di atas coaming & bibir H_eco)
    // H_eco : slew=+106.7°, luff=70.7°, hoist=47.9m -> grabMouth ≈ (82.00, 19.20, -18.00), <1cm error horizontal
    const slewShip = -19.53;
    const slewHopper = 106.7;
    const luffShip = 58.5;
    const luffHopper = 70.7;
    const hoistCarry = 42.0;
    const hoistHold = 60.0;
    const hoistHopper = 47.9;

    if (grabCyc.active) {
      const u = grabCyc.u;
      // 0..0.18 turun ke palka #2 | 0.18..0.28 tutup grab & isi | 0.28..0.46 angkat |
      // 0.46..0.64 putar ke H_eco | 0.64..0.78 buka & tuang | 0.78..1.00 putar balik ke palka #2
      const slew = evalTrack([
        { t: 0.00, v: slewShip }, { t: 0.46, v: slewShip },
        { t: 0.64, v: slewHopper }, { t: 0.80, v: slewHopper },
        { t: 0.98, v: slewShip }, { t: 1.00, v: slewShip },
      ], u);
      const luff = evalTrack([
        { t: 0.00, v: luffShip }, { t: 0.46, v: luffShip },
        { t: 0.64, v: luffHopper }, { t: 0.80, v: luffHopper },
        { t: 0.98, v: luffShip }, { t: 1.00, v: luffShip },
      ], u);
      const hoist = evalTrack([
        { t: 0.00, v: hoistCarry }, { t: 0.18, v: hoistHold },
        { t: 0.28, v: hoistHold }, { t: 0.46, v: hoistCarry },
        { t: 0.64, v: hoistHopper }, { t: 0.78, v: hoistHopper },
        { t: 0.86, v: hoistCarry }, { t: 1.00, v: hoistCarry },
      ], u);
      const grabOpen = evalTrack([
        { t: 0.00, v: 0.85 }, { t: 0.18, v: 0.85 },
        { t: 0.28, v: 0.00 }, { t: 0.64, v: 0.00 },
        { t: 0.75, v: 0.95 }, { t: 1.00, v: 0.85 },
      ], u);
      const payload = evalTrack([
        { t: 0.00, v: 0.0 }, { t: 0.18, v: 0.0 },
        { t: 0.28, v: 1.0 }, { t: 0.64, v: 1.0 },
        { t: 0.75, v: 0.0 }, { t: 1.00, v: 0.0 },
      ], u);

      set('G_mhc', 'slew', slew);
      set('G_mhc', 'luff', luff);
      set('G_mhc', 'hoist', hoist);
      set('G_mhc', 'grabOpen', grabOpen);
      set('G_mhc', 'grabPayload', payload);

      grabDumpFlow = holdSec(u, 0.64, 0.67, 0.74, 0.78);
      flexOpen = 50 * holdSec(u, 0.65, 0.68, 0.76, 0.82);
    } else {
      // Pose siaga bersih di atas palka #2
      set('G_mhc', 'slew', slewShip);
      set('G_mhc', 'luff', luffShip);
      set('G_mhc', 'hoist', hoistCarry);
      set('G_mhc', 'grabOpen', 0.2);
      set('G_mhc', 'grabPayload', 0);
    }

    // --- 3. Eco-Hopper H_eco & Truk T_1 ---
    set('H_eco', 'flexFlap', flexOpen);
    const truckLoading = holdSec(tSec, 27.5, 29.0, 31.8, 32.8);
    const spoutDown = holdSec(tSec, 26.0, 27.5, 32.2, 33.2);
    set('H_eco', 'trafficLight', tSec >= 25.5 && tSec <= 33.3 ? 0 : 1); // merah saat muat
    set('H_eco', 'spoutExtend', 1.45 * spoutDown);
    set('H_eco', 'dischargeGate', 42 * truckLoading);

    // Posisi, belok mulus, kemudi, artikulasi & putaran roda T_1 sepanjang lintasan busur
    const sTruck = evalDistanceProfile(TRUCK_PROFILE, tSec);
    const trk = TRUCK_PATH.evalAtDistance(sTruck);
    placeTruck('T_1', trk.x, trk.z, trk.yaw);
    set('T_1', 'steerAngle', trk.steerAngle);
    set('T_1', 'articulation', trk.articulation);
    set('T_1', 'wheelTravel', trk.wheelTravel);
    set('T_1', 'tarpOpen', 1 - window01(tSec, 33.0, 35.0)); // buka saat diisi, tutup sebelum jalan
    set('T_1', 'cargoLevel', lerp(0.08, 0.92, window01(tSec, 27.5, 32.2)));
    set('T_1', 'hopperGate', 0);
    set('T_1', 'landingGear', 0);

    // Truk T_2 parkir siaga di kolong S_hop_1
    placeTruck('T_2', 48, -96, 0);
    set('T_2', 'steerAngle', 0);
    set('T_2', 'wheelTravel', 0);
    set('T_2', 'tarpOpen', 0);
    set('T_2', 'cargoLevel', 0.35);
    set('T_2', 'tipAngle', 0);

    // --- 4. Jembatan Timbang W_main (gerbang timur x = 124, z = -56, rotY = 0) ---
    const entryOpen = holdSec(tSec, 47.5, 48.8, 53.0, 54.0);
    const onScale = holdSec(tSec, 53.2, 54.0, 57.5, 58.6);
    const exitOpen = holdSec(tSec, 57.0, 58.2, 62.5, 63.8);
    set('W_main', 'entryBarrier', 85 * entryOpen);
    set('W_main', 'entryLight', entryOpen > 0.5 ? 1 : 0);
    set('W_main', 'exitBarrier', 85 * exitOpen);
    set('W_main', 'exitLight', exitOpen > 0.5 ? 1 : 0);
    set('W_main', 'weightReading', 42.6 * onScale); // 📐 bobot truk hopper penuh ~42,6 t

    // --- 5. Ship Unloader U_unloader (x=+4.25 -> hold_4) -> Conveyor V_unload -> Elevator E_1 -> Silo S ---
    // Putar slew dulu (6..10.5s), baru turunkan boom & teleskop ke tengah hold_4 setelah tutup palka terbuka (9.5..13.5s)
    const uSlew = window01(tSec, 6.0, 10.5);
    const uLower = window01(tSec, 9.5, 13.5);
    const uFlow = window01(tSec, 13.5, 15.5);
    set('U_unloader', 'travel', 0);
    set('U_unloader', 'slew', lerp(85, 0, uSlew));
    set('U_unloader', 'luff', lerp(28, 8, uLower));
    set('U_unloader', 'armKick', lerp(0, -12, uLower) + Math.sin(tSec * 0.45) * 2.5 * uFlow);
    set('U_unloader', 'armTelescope', lerp(0, 5.0, uLower));
    set('U_unloader', 'intakeRun', uFlow);
    set('U_unloader', 'cargoFlow', uFlow * 0.9);
    set('U_unloader', 'statusBeacon', uFlow > 0.1 ? 1 : 0);

    const beltPhase = (tSec * 0.45) % 1;
    for (const vKey of ['V_unload_apron', 'V_unload_rise', 'V_unload_gal']) {
      set(vKey, 'beltRun', beltPhase);
      set(vKey, 'cargoFlow', uFlow * 0.9);
      set(vKey, 'dischargeGate', uFlow > 0.1 ? 1 : 0);
      set(vKey, 'statusBeacon', uFlow > 0.1 ? 1 : 0);
    }
    // Jalur muat diam total
    for (const vKey of ['V_load_rise', 'V_load_gal', 'V_load_apron']) {
      set(vKey, 'beltRun', 0);
      set(vKey, 'cargoFlow', 0);
      set(vKey, 'dischargeGate', 0);
      set(vKey, 'statusBeacon', 0);
    }

    // Hanya E_1 yang menerima pasokan dari jalur bongkar; E_2 tetap siaga (idle)
    const eFlow = window01(tSec, 16.0, 18.0);
    set('E_1', 'beltRun', (tSec * 0.55) % 1);
    set('E_1', 'cargoFlow', eFlow * 0.9);
    set('E_1', 'diverterValve', 0.85);
    set('E_1', 'statusBeacon', eFlow > 0.1 ? 1 : 0);

    set('E_2', 'beltRun', 0);
    set('E_2', 'cargoFlow', 0);
    set('E_2', 'diverterValve', 0);
    set('E_2', 'statusBeacon', 0);

    // Silo S_flat_1..3 terisi bertahap (S_flat_2 dalam mode cutaway menampilkan kenaikan tumpukan!)
    const siloFill = window01(tSec, 18.0, 71.0);
    set('S_flat_1', 'cargoLevel', lerp(0.35, 0.72, siloFill));
    set('S_flat_2', 'cargoLevel', lerp(0.22, 0.84, siloFill));
    set('S_flat_3', 'cargoLevel', lerp(0.40, 0.68, siloFill));
    for (const sKey of ['S_flat_1', 'S_flat_2', 'S_flat_3']) {
      set(sKey, 'dischargeGate', 0);
    }

    // --- 6. Curahan visual biji deterministik antar-socket ---
    if (grabDumpFlow > 0.02 && world?.getSocketWorldPos) {
      const a = world.getSocketWorldPos('G_mhc', 'grabMouth', _pFrom);
      const b = world.getSocketWorldPos('H_eco', 'intakeMouth', _pTo);
      if (a && b) cargoFlow.setStream('grabToHopper', a, b, grabDumpFlow, tSec, { radius: 1.35, dust: 0.85 });
    }
    if (truckLoading > 0.02 && world?.getSocketWorldPos) {
      const a = world.getSocketWorldPos('H_eco', 'dischargeChute', _pFrom);
      const b = world.getSocketWorldPos('T_1', 'cargoBedIn', _pTo);
      if (a && b) cargoFlow.setStream('hopperToTruck', a, b, truckLoading, tSec, { radius: 0.75, dust: 0.25 });
    }
    if (uFlow > 0.05 && world?.getSocketWorldPos) {
      const a = world.getSocketWorldPos('U_unloader', 'outChute', _pFrom);
      const b = world.getSocketWorldPos('V_unload_apron', 'feedIn', _pTo);
      if (a && b) cargoFlow.setStream('unloaderToConveyor', a, b, uFlow * 0.85, tSec, { radius: 0.55, dust: 0.15 });
    }
  },
};
