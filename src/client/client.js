import { lightTerminal } from './lighting.js';
import { createClientDetail } from './detail.js';
import { createPace } from './irama.js';
import { cullInstances, mergeStaticWorld } from './gabung.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildWorldSteps, WORLD_QUICK_VIEWS } from '../dunia/index.js';
import { DEFAULT_WAVES_PERCENT } from '../dunia/gelombang.js';

const $ = selector => document.querySelector(selector);
// ❓ asumsi: beri dua frame untuk mengecat indikator. Saat browser menahan
// requestAnimationFrame, lanjutkan pembangunan setelah paling lama 120 ms.
function nextPaint() {
  return new Promise(resolve => {
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(done); });
    const timer = setTimeout(done, 120);
    function done() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      resolve();
    }
  });
}
const levels = ['low', 'medium', 'high'];
// ❓ asumsi awal: batasi jumlah piksel, termasuk layar Retina. Turunkan lebih cepat dari naik.
const budgets = [1500000, 2400000, 4200000];
const scales = [1, 1.25, 2];

export async function start() {
  const canvas = $('canvas');
  const renderer = new THREE.WebGPURenderer({
    canvas, antialias: true,
    forceWebGL: new URLSearchParams(location.search).get('forceWebGL') === '1',
  });
  await renderer.init();
  function reportLoss() {
    renderer.setAnimationLoop(null);
    $('#stage').textContent = 'Koneksi grafis terputus. Muat ulang untuk memulai kembali.';
    $('#boot button').hidden = false;
    $('#boot').hidden = false;
  }
  canvas.addEventListener('webglcontextlost', reportLoss);
  renderer.backend.device?.lost.then(info => { if (info.reason !== 'destroyed') reportLoss(); });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 4500);
  const controls = new OrbitControls(camera, canvas);
  controls.screenSpacePanning = false;
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.minDistance = 10;
  controls.maxDistance = 1050;

  const steps = buildWorldSteps({ liveTrafficOnly: true });
  let result = steps.next();
  while (!result.done) {
    $('#stage').textContent = 'Menyiapkan ' + result.value.toLowerCase() + '…';
    $('progress').value++;
    await nextPaint();
    result = steps.next();
  }
  const world = result.value;
  const { sim } = world;
  const sea = world.modules.perairan;
  sea.setCalmDistance(true);
  scene.add(world.root, sea.sky);
  const effects = $('#wakeEffects');
  effects.onclick = () => {
    const on = effects.getAttribute('aria-pressed') !== 'true';
    effects.setAttribute('aria-pressed', String(on));
    effects.textContent = on ? 'Gerak dan jejak kapal aktif' : 'Gerak dan jejak kapal mati';
    sea.setWakeEffects(on);
    dirty = true;
  };
  const waves = $('#waves');
  waves.defaultValue = waves.value = String(DEFAULT_WAVES_PERCENT);
  $('#waveValue').textContent = waves.value + '%';
  waves.oninput = () => {
    sea.setWaves(Number(waves.value));
    $('#waveValue').textContent = waves.value + '%';
    dirty = true;
  };
  $('#stage').textContent = 'Menyiapkan kendaraan dan kamera…';
  $('progress').value = 9;
  await nextPaint();
  sim.traffic.setDensity('Sepi');
  sim.traffic.setEnabled(true);
  // ❓ asumsi: mulai dengan 3,4 detik lalu lintas yang sudah berjalan.
  // Pemunculan pertama tetap melalui antrean normal agar urutan acak sama.
  for (let i = 0; i < 17; i++) sim.update(0.1);
  const director = sim.director;
  mergeStaticWorld(world);
  cullInstances(world);
  const updateDetail = createClientDetail(world.root);
  const compact = matchMedia('(pointer: coarse)').matches;
  const shadows = lightTerminal(scene, renderer, world, compact);
  const shade = $('#moveShadows');
  shade.onclick = () => {
    const on = shade.getAttribute('aria-pressed') !== 'true';
    shade.setAttribute('aria-pressed', String(on));
    shade.textContent = on ? 'Bayangan benda bergerak aktif' : 'Bayangan benda bergerak mati';
    shadows.setMoving(on);
    dirty = true;
  };
  let level = compact ? 0 : 1;
  let auto = true, paused = false, follow = false, finishing = false;
  let first = true; // gambar pertama membekukan bayangan bangunan, jadi memakai bentuk lengkap
  let dirty = true, elapsed = 0, last = 0, frames = 0, total = 0, fast = 0, count = 0;
  const pace = createPace(renderer.backend.device);
  const target = new THREE.Vector3(), offset = new THREE.Vector3();
  function resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const ratio = Math.min(devicePixelRatio, scales[level], Math.sqrt(budgets[level] / (w * h)));
    renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
    total = frames = fast = 0;
  }
  function adapt(ms) {
    if (!auto || paused) return;
    total += ms;
    frames++;
    if (total < 2500) return;
    const avg = total / frames;
    fast = avg < 23 ? fast + 1 : 0;
    total = frames = 0;
    if (avg > 42 && level > 0) { level--; resize(); }
    else if (fast >= 4 && level < 2) { level++; resize(); }
  }
  function view(id) {
    follow = id === 'follow';
    if (!follow) {
      const shot = WORLD_QUICK_VIEWS.find(v => v.id === id);
      controls.target.set(...shot.target);
      camera.position.set(...shot.cam);
      if (camera.aspect < 1) {
        camera.position.sub(controls.target).multiplyScalar(Math.min(1.8, 1 / camera.aspect)).add(controls.target);
      }
      controls.update();
    }
    dirty = true;
  }
  resize();
  view('overview');
  addEventListener('resize', resize);
  controls.addEventListener('start', () => { follow = false; });
  controls.addEventListener('change', () => { dirty = true; });
  const menus = [...document.querySelectorAll('[aria-controls]')];
  function menu(id) {
    for (const button of menus) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      panel.hidden = id !== panel.id;
      button.setAttribute('aria-expanded', String(!panel.hidden));
    }
  }
  menu(null);
  for (const button of menus) button.onclick = () =>
    menu(button.getAttribute('aria-expanded') === 'true' ? null : button.getAttribute('aria-controls'));
  canvas.addEventListener('pointerdown', () => menu(null));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(null); });
  for (const button of document.querySelectorAll('[data-view]')) button.onclick = () => {
    view(button.dataset.view);
    menu(null);
  };
  const modes = document.querySelectorAll('[data-mode]');
  for (const button of modes) button.onclick = () => {
    auto = button.dataset.mode === 'auto';
    level = auto ? (compact ? 0 : 1) : levels.indexOf(button.dataset.mode);
    for (const item of modes) item.setAttribute('aria-pressed', String(item === button));
    resize();
    menu(null);
  };
  const full = $('#full');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { full.hidden = true; }
  };
  function status() {
    const state = director.state();
    if (!state.scenario) finishing = false;
    $('#unload').disabled = $('#load').disabled = !!state.scenario || state.sailing;
    $('#finish').disabled = !state.scenario || finishing || state.phase >= 9;
    const label = state.scenario || state.sailing ? state.phaseName : 'Terminal siap';
    const message = (paused ? 'Dijeda · ' : '') + (finishing && state.phase < 9 ? 'Keberangkatan diminta' : label);
    if ($('#phase').textContent !== message) $('#phase').textContent = message;
  }
  function pause(value) {
    paused = value;
    last = 0;
    dirty = true;
    $('#pause').setAttribute('aria-label', paused ? 'Lanjutkan simulasi' : 'Jeda simulasi');
    $('#pause path').setAttribute('d', paused ? 'M7 4L19 12L7 20Z' : 'M8 5V19M16 5V19');
    menu(null);
    status();
  }
  $('#pause').onclick = () => pause(!paused);
  function callShip(id) {
    director.start(id);
    view('follow');
    pause(false);
  }
  $('#unload').onclick = () => callShip('A');
  $('#load').onclick = () => callShip('B');
  $('#finish').onclick = () => {
    director.finish();
    finishing = true;
    pause(false);
  };
  document.addEventListener('visibilitychange', () => { last = 0; dirty = true; });

  function draw(dt) {
    if (follow) {
      const shot = director.cameraShot(sim.time);
      target.set(...shot.target);
      const k = paused || !dt ? 1 : 1 - Math.exp(-dt * 2.2);
      controls.target.lerp(target, k);
      camera.position.lerp(offset.set(...shot.offset).multiplyScalar(camera.aspect < 1 ? 1.45 : 1).add(target), k);
      controls.update();
    }
    const near = THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) * 0.02, 0.35, 12);
    if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
    if (paused || count % 4 === 0 || !count || !dt) {
      if (!dt || paused) world.root.updateMatrixWorld();
      const factor = canvas.height / (2 * Math.tan(camera.fov * Math.PI / 360));
      world.updateDetailCull(camera, factor * [0.7, 1, 1.25][level]);
      updateDetail(camera, factor / [2, 1, 0.5][level], sim.traffic.agents, first);
      first = false;
    }
    shadows.update(sim.traffic.agents, {
      paused, detail: level > 0, target: controls.target,
      distance: camera.position.distanceTo(controls.target),
    });
    if (count) sea.reflect(renderer, camera, world, level);
    renderer.render(scene, camera);
    dirty = false;
  }
  function tick(now) {
    if (document.hidden || (paused && !dirty)) { last = 0; pace.reset(); return; }
    if (!pace.ready(now)) return;
    const finish = pace.begin();
    const ms = last ? now - last : 0;
    last = now;
    if (ms && ms < 1000) adapt(ms);
    const dt = Math.min(ms / 1000, 0.1);
    if (!paused && dt) {
      elapsed += dt;
      world.update(elapsed, dt);
      sim.update(dt);
    }
    if (++count % 6 === 0) status();
    draw(dt);
    finish();
  }
  // Persiapkan kedua lambung di balik layar pemuatan sebelum dipanggil.
  // Kembalikan visibilitas tanpa mengubah keadaan skenario kapal.
  $('#stage').textContent = 'Menyiapkan tampilan dermaga…';
  await nextPaint();
  const ships = [world.assets.SHIP_main.root, world.assets.SHIP_load.root];
  for (const ship of ships) ship.visible = true;
  try {
    draw(0);
    await renderer.backend.device?.queue.onSubmittedWorkDone();
  } finally {
    for (const ship of ships) ship.visible = false;
  }
  draw(0);
  await renderer.backend.device?.queue.onSubmittedWorkDone();
  status();
  $('progress').value = 10;
  await nextPaint();
  $('#boot').hidden = true;
  $('main').hidden = false;
  await renderer.setAnimationLoop(tick);
}
