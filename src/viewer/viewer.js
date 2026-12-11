// Asset Viewer: pilih aset, ubah parameter, gerakkan joint, putar demo looping.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import GUI from 'lil-gui';
import { setupQc, onBuild, updateQc, pickInfoAt, pickStackInfoAt, pickPanelText, tipOn, ic } from './qc.js';
import { createRng } from '../core/rng.js';
import { setupEditor, editorOnBuild, updateEditor, isEditing, exitEdit, editorDebug } from './editor.js';

import container from '../assets/muatan/container/index.js';
import bollard from '../assets/tambat/bollard/index.js';
import fender from '../assets/tambat/fender/index.js';
import quay from '../assets/infrastruktur/quay/index.js';
import breakwater from '../assets/infrastruktur/breakwater/index.js';
import ecoHopper from '../assets/alat/eco-hopper/index.js';
import grabCrane from '../assets/alat/grab-crane/index.js';
import bulkTruck from '../assets/kendaraan/bulk-truck/index.js';
import bulkCarrier from '../assets/kapal/bulk-carrier/index.js';
import enclosedConveyor from '../assets/angkut/enclosed-conveyor/index.js';
import grainSilo from '../assets/simpan/grain-silo/index.js';
import bucketElevator from '../assets/angkut/bucket-elevator/index.js';
import barge from '../assets/kapal/barge/index.js';
import tugboat from '../assets/kapal/tugboat/index.js';
import weighbridge from '../assets/infrastruktur/weighbridge/index.js';
import shipUnloader from '../assets/alat/ship-unloader/index.js';
import shiploader from '../assets/alat/shiploader/index.js';
import transferTower from '../assets/angkut/transfer-tower/index.js';
import highMastLight from '../assets/properti/high-mast-light/index.js';
import railBuffer from '../assets/properti/rail-buffer/index.js';
import receivingPit from '../assets/angkut/receiving-pit/index.js';
import wheelLoader from '../assets/kendaraan/wheel-loader/index.js';
import grainProbe from '../assets/alat/grain-probe/index.js';
import gatehouse from '../assets/properti/gatehouse/index.js';
import controlBuilding from '../assets/infrastruktur/control-building/index.js';
import baggingUnit from '../assets/alat/bagging-unit/index.js';
import floatingCrane from '../assets/kapal/floating-crane/index.js';
import forklift from '../assets/kendaraan/forklift/index.js';
import flatbedTruck from '../assets/kendaraan/flatbed-truck/index.js';
import navBuoy from '../assets/tambat/nav-buoy/index.js';
import pilotBoat from '../assets/kapal/pilot-boat/index.js';
import harborTug from '../assets/kapal/harbor-tug/index.js';
import vtsTower from '../assets/infrastruktur/vts-tower/index.js';
import { createTerminalWorld } from '../dunia/index.js';
import { ScenarioRunner, SCENARIOS, QUICK_VIEWS } from '../adegan/index.js';

const REGISTRY = [
  container, bollard, fender, quay, breakwater, ecoHopper, grabCrane, bulkTruck,
  bulkCarrier, enclosedConveyor, grainSilo, bucketElevator, transferTower,
  barge, weighbridge, shipUnloader, shiploader, tugboat, highMastLight, railBuffer,
  receivingPit, wheelLoader, grainProbe, gatehouse,
  controlBuilding, baggingUnit, floatingCrane, forklift, flatbedTruck, navBuoy,
  pilotBoat, harborTug, vtsTower,
];

// ---------- Renderer, scene, cahaya ----------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const SKY = new THREE.Color(0xcfe1ec);
scene.background = SKY;
scene.fog = new THREE.Fog(SKY, 80, 400);

// Lingkungan pantulan pelabuhan luar ruang dibuat dari kode (langit maritim + cakrawala + matahari + refleksi dermaga).
function buildPortEnvironment(pmremGen) {
  const envScene = new THREE.Scene();

  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 64;
  skyCanvas.height = 256;
  const ctx = skyCanvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#4f88c2');  // puncak langit biru maritim
  grad.addColorStop(0.36, '#9fc7e4'); // langit tengah
  grad.addColorStop(0.49, '#e7eff5'); // pita kabut cakrawala terang (memberi garis pantul logam)
  grad.addColorStop(0.52, '#7d8a92'); // permukaan laut/beton di cakrawala
  grad.addColorStop(0.75, '#596168'); // refleksi dermaga bawah
  grad.addColorStop(1.0, '#3e4449');  // nadir gelap alami
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  envScene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(50, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    )
  );

  // Cakram matahari searah directional sun light (0.7, 0.85, 0.45) untuk specular highlight tajam di tepi bevel
  const sunDir = new THREE.Vector3(0.7, 0.85, 0.45).normalize();
  const sunMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff5e0').multiplyScalar(4.5) });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), sunMat);
  sunDisc.position.copy(sunDir).multiplyScalar(36);
  envScene.add(sunDisc);

  // Pita pantulan awan terang di sisi berlawanan untuk mengisi kilap sisi bayangan logam
  const cloudMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e8f2fc').multiplyScalar(1.6) });
  const cloud = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), cloudMat);
  cloud.position.set(-22, 18, -16);
  cloud.lookAt(0, 0, 0);
  envScene.add(cloud);

  const rt = pmremGen.fromScene(envScene, 0.03);
  skyTex.dispose();
  envScene.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  return rt.texture;
}

// Tekstur lantai beton pelabuhan prosedural (deterministik, pola sambungan blok beton 6×6 m).
function buildApronTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8c4b9';
  ctx.fillRect(0, 0, 512, 512);
  const rng = createRng(707);
  // Butiran mineral halus beton
  for (let i = 0; i < 6500; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const v = Math.round(176 + (rng() - 0.5) * 34);
    ctx.fillStyle = `rgb(${v},${v - 2},${v - 7})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Garis dilatasi (expansion joint) slab beton pelabuhan
  ctx.strokeStyle = 'rgba(72, 70, 64, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);
  ctx.beginPath();
  ctx.moveTo(256, 0); ctx.lineTo(256, 512);
  ctx.moveTo(0, 256); ctx.lineTo(512, 256);
  ctx.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(66, 66);
  t.anisotropy = 8;
  return t;
}

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = buildPortEnvironment(pmrem);
scene.environmentIntensity = 0.65;

const hemi = new THREE.HemisphereLight(0xd6e8fb, 0x7d766b, 0.78);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e4, 2.75);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 3.5;
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.016;
scene.add(sun, sun.target);

// Cahaya pengisi langit lembut dari sisi bayangan agar detail H-beam & mekanisme tetap terbaca jernih
const fillLight = new THREE.DirectionalLight(0xb8d5f0, 0.45);
fillLight.position.set(-18, 12, -20);
scene.add(fillLight);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(400, 96),
  new THREE.MeshStandardMaterial({ map: buildApronTexture(), roughness: 0.94, metalness: 0.0 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.autoRotateSpeed = 0.6;

// Pipeline post-processing: GTAO (bayangan sudut kontak halus) + OutputPass (tone mapping + sRGB), fallback aman bila gagal.
let composer = null;
let gtaoPass = null;
try {
  const pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(innerWidth * pr)), Math.max(1, Math.floor(innerHeight * pr)), {
    type: THREE.HalfFloatType,
    samples: renderer.capabilities.isWebGL2 ? 4 : 0,
  });
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pr);
  composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));

  gtaoPass = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtaoPass.output = GTAOPass.OUTPUT.Default;
  gtaoPass.blendIntensity = 0.52;
  gtaoPass.updateGtaoMaterial({
    radius: 0.55,
    distanceExponent: 1.4,
    thickness: 1.2,
    scale: 1.0,
    samples: 12,
    distanceFallOff: 1.0,
  });
  gtaoPass.updatePdMaterial({
    lumaPhi: 10,
    depthPhi: 2,
    normalPhi: 3,
    radius: 3,
    radiusExponent: 1,
    rings: 2,
    samples: 12,
  });
  composer.addPass(gtaoPass);
  composer.addPass(new OutputPass());
} catch (err) {
  console.warn('GTAO nonaktif, fallback ke render standar:', err);
  composer = null;
  gtaoPass = null;
}

function renderFrame() {
  if (composer && state.ao && !state.wireframe) composer.render();
  else renderer.render(scene, camera);
}

// ---------- State ----------
const isMobile = () => innerWidth <= 768;
const state = {
  id: REGISTRY[0].id,
  mode: 'Satu aset',
  play: true,
  speed: 1,
  phase: 0,
  autoRotate: false, // orbit otomatis mati secara default
  listHidden: isMobile(),
  dockHidden: isMobile(),
  wireframe: false,
  ao: false,
  water: true,
  pivots: false,
  sockets: false,
  worldScenario: null, // null ('Jelajah Dunia') | 'unloading' | 'loading' | 'rainStop'
  worldPreset: 'penuh',
  worldShipClass: 'Panamax',
  worldCargoType: 'Gandum',
  worldCutawaySilo2: true,
  worldAutoCamera: true,
  worldTide: 0,
  worldRain: 0,
};
const isWorldMode = () => state.mode === 'Dunia';
const SPEED_STEPS = [0.25, 0.5, 1, 1.5, 2];
const WATER_NAMES = new Set(['seaWater', 'seaBed', 'waterContext']);
const STORAGE_KEY = 'portsim.viewer.v1';
const CUSTOM_PRESETS_URL = './src/assets/custom-presets.json';
const paramsById = Object.fromEntries(
  REGISTRY.map((d) => [d.id, Object.fromEntries(Object.entries(d.params).map(([k, v]) => [k, v.value]))])
);
let customPresets = {}; // { [assetId]: { [presetName]: { ...params } } }

function mergedPresets(def) {
  return { ...(def.presets || {}), ...(customPresets[def.id] || {}) };
}

// Nama preset yang cocok persis dengan parameter saat ini (atau 'Kustom').
function matchedPresetName(def) {
  const p = paramsById[def.id];
  const all = mergedPresets(def);
  return Object.keys(all).find((name) => Object.entries(all[name]).every(([pk, pv]) => p[pk] === pv)) ?? 'Kustom';
}

function showNotice(text) {
  let el = document.getElementById('viewerNotice');
  if (!el) {
    el = document.createElement('div');
    el.id = 'viewerNotice';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2600);
}

async function loadCustomPresets() {
  try {
    const res = await fetch(CUSTOM_PRESETS_URL, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data && typeof data.presets === 'object' && data.presets !== null) {
      customPresets = data.presets;
    }
  } catch { /* abaikan bila file belum tersedia */ }
}

async function persistCustomPresets({ silent = false } = {}) {
  try {
    const res = await fetch('/__save-presets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presets: customPresets }),
    });
    if (res.ok) {
      if (!silent) showNotice('Preset tersimpan ke src/assets/custom-presets.json');
      return { savedToFile: true };
    }
  } catch { /* fallback untuk mode statis (mis. GitHub Pages) */ }
  // Fallback unduh JSON bila berjalan tanpa serve.py
  if (!silent) {
    const blob = new Blob([`${JSON.stringify({ presets: customPresets }, null, 2)}\n`], { type: 'application/json' });
    const a = document.createElement('a');
    a.download = 'custom-presets.json';
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    showNotice('Server lokal nonaktif — file custom-presets.json diunduh');
  }
  return { savedToFile: false };
}

async function savePresetFor(id, name, { silent = false } = {}) {
  const def = REGISTRY.find((d) => d.id === id);
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!def || !cleanName || cleanName === 'Kustom') return false;
  const snapshot = {};
  for (const k of Object.keys(def.params)) snapshot[k] = paramsById[id][k];
  if (!customPresets[id]) customPresets[id] = {};
  customPresets[id][cleanName] = snapshot;
  const out = await persistCustomPresets({ silent });
  if (state.mode === 'Satu aset' && state.id === id) buildGui();
  return out;
}

async function deletePresetFor(id, name, { silent = false } = {}) {
  if (!customPresets[id] || !(name in customPresets[id])) return false;
  delete customPresets[id][name];
  if (!Object.keys(customPresets[id]).length) delete customPresets[id];
  const out = await persistCustomPresets({ silent });
  if (state.mode === 'Satu aset' && state.id === id) buildGui();
  return out;
}

let sessionReady = false;
let saveTimer = null;

function isVec3Arr(a) {
  return Array.isArray(a) && a.length === 3 && a.every((n) => typeof n === 'number' && Number.isFinite(n));
}

function saveSession() {
  if (!sessionReady || (!actives.length && !activeWorld)) return;
  try {
    const joints = {};
    if (state.mode === 'Satu aset' && actives[0]) {
      for (const j of Object.values(actives[0].asset.joints)) joints[j.name] = j.value;
    }
    const payload = {
      id: state.id,
      mode: state.mode,
      world: {
        scenario: state.worldScenario,
        preset: state.worldPreset,
        shipClass: state.worldShipClass,
        cargoType: state.worldCargoType,
        cutawaySilo2: state.worldCutawaySilo2,
        autoCamera: state.worldAutoCamera,
      },
      paramsById,
      display: {
        ao: state.ao,
        water: state.water,
        autoRotate: state.autoRotate,
        wireframe: state.wireframe,
        pivots: state.pivots,
        sockets: state.sockets,
      },
      anim: {
        play: state.play,
        speed: state.speed,
        phase: state.phase,
      },
      joints,
      cam: {
        pos: camera.position.toArray(),
        target: controls.target.toArray(),
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch { /* abaikan bila localStorage diblokir */ }
}

function scheduleSave(delay = 180) {
  if (!sessionReady) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveSession, delay);
}

function clearSession() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* abaikan */ }
}

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;

    if (data.mode === 'Satu aset' || data.mode === 'Galeri' || data.mode === 'Dunia') state.mode = data.mode;
    if (typeof data.id === 'string' && REGISTRY.some((d) => d.id === data.id)) state.id = data.id;
    if (data.world && typeof data.world === 'object') {
      if (data.world.scenario === null || SCENARIOS.some((s) => s.id === data.world.scenario)) {
        state.worldScenario = data.world.scenario;
      }
      if (data.world.preset === 'penuh' || data.world.preset === 'fokusDermaga') state.worldPreset = data.world.preset;
      if (['Panamax', 'Supramax', 'Handysize', 'Barge'].includes(data.world.shipClass)) state.worldShipClass = data.world.shipClass;
      if (['Gandum', 'Jagung'].includes(data.world.cargoType)) state.worldCargoType = data.world.cargoType;
      if (typeof data.world.cutawaySilo2 === 'boolean') state.worldCutawaySilo2 = data.world.cutawaySilo2;
      if (typeof data.world.autoCamera === 'boolean') state.worldAutoCamera = data.world.autoCamera;
    }

    if (data.paramsById && typeof data.paramsById === 'object') {
      for (const def of REGISTRY) {
        const saved = data.paramsById[def.id];
        if (!saved || typeof saved !== 'object') continue;
        for (const [k, spec] of Object.entries(def.params)) {
          if (!(k in saved)) continue;
          const v = saved[k];
          if (spec.options) {
            const allowed = Array.isArray(spec.options) ? spec.options : Object.values(spec.options);
            if (allowed.includes(v)) paramsById[def.id][k] = v;
          } else if (typeof spec.value === 'number') {
            if (typeof v === 'number' && Number.isFinite(v)) {
              const clamped = Math.max(spec.min ?? -Infinity, Math.min(spec.max ?? Infinity, v));
              paramsById[def.id][k] = clamped;
            }
          } else if (typeof spec.value === typeof v) {
            paramsById[def.id][k] = v;
          }
        }
      }
    }

    if (data.display && typeof data.display === 'object') {
      for (const key of ['ao', 'water', 'autoRotate', 'wireframe', 'pivots', 'sockets']) {
        if (typeof data.display[key] === 'boolean') state[key] = data.display[key];
      }
    }

    if (data.anim && typeof data.anim === 'object') {
      if (typeof data.anim.play === 'boolean') state.play = data.anim.play;
      if (typeof data.anim.speed === 'number' && SPEED_STEPS.includes(data.anim.speed)) state.speed = data.anim.speed;
      if (typeof data.anim.phase === 'number' && Number.isFinite(data.anim.phase)) {
        state.phase = Math.max(0, Math.min(1, data.anim.phase));
      }
    }

    const cam = data.cam && isVec3Arr(data.cam.pos) && isVec3Arr(data.cam.target) ? data.cam : null;
    const joints = data.joints && typeof data.joints === 'object' ? data.joints : null;
    return { cam, joints };
  } catch {
    return null;
  }
}

function restoreCamera(cam) {
  const box = sceneBox();
  const size = box.getSize(new THREE.Vector3());
  const sceneR = Math.max(size.x, size.y, size.z, 1) * 0.5;
  camera.position.set(...cam.pos);
  controls.target.set(...cam.target);
  const dist = Math.max(0.2, camera.position.distanceTo(controls.target));
  camera.near = Math.max(0.02, Math.min(dist / 200, sceneR / 100));
  camera.far = Math.max(dist * 20, sceneR * 40, 2000);
  camera.updateProjectionMatrix();
  const fogBase = Math.max(dist, sceneR * 2);
  scene.fog.near = fogBase * 2;
  scene.fog.far = fogBase * 8;
  controls.update();
}

let actives = []; // [{ def, asset }]
let activeWorld = null;
let worldKey = '';
let scenarioRunner = null;
let worldElapsed = 0;
const helpers = new THREE.Group();
scene.add(helpers);
// Penanda QC (pivot, socket) yang ditempel ke bagian aset. Dicatat di sini supaya bisa dihapus bersih.
const markers = [];

function formatTimeMMSS(sec) {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function worldOptionsSignature() {
  return JSON.stringify({
    worldPreset: state.worldPreset,
    shipClass: state.worldShipClass,
    cargoType: state.worldCargoType,
    cutawaySilo2: state.worldCutawaySilo2,
  });
}

function updateScenarioBanner() {
  let el = document.getElementById('scenarioBanner');
  if (!isWorldMode() || !state.worldScenario || !scenarioRunner) {
    if (el) el.classList.remove('show');
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'scenarioBanner';
    el.className = 'ui-panel';
    document.body.appendChild(el);
  }
  const st = scenarioRunner.getState();
  const ch = st.chapter;
  if (!ch) {
    el.classList.remove('show');
    return;
  }
  const timeStr = `${formatTimeMMSS(st.time)} / ${formatTimeMMSS(st.duration)}`;
  el.innerHTML = `<span class="sb-time">${timeStr}</span><span class="sb-title">${ch.label}</span>${ch.caption ? `<span class="sb-cap">${ch.caption}</span>` : ''}`;
  el.classList.add('show');
}

function clearWorld() {
  if (scenarioRunner) {
    scenarioRunner.dispose();
    scenarioRunner = null;
  }
  if (activeWorld) {
    activeWorld.lighting?.restoreScene?.();
    scene.remove(activeWorld.root);
    activeWorld.dispose?.();
    activeWorld = null;
    worldKey = '';
  }
  worldElapsed = 0;
  updateScenarioBanner();
}

function applyWorldCameraOverview() {
  const ov = QUICK_VIEWS[0] ?? { cam: [165, 95, 135], target: [0, 8, -35] };
  camera.position.set(...ov.cam);
  controls.target.set(...ov.target);
  camera.near = 0.5;
  camera.far = 4000;
  camera.updateProjectionMatrix();
  controls.update();
}

function applyWorldQuickView(viewId) {
  const v = QUICK_VIEWS.find((q) => q.id === viewId) ?? QUICK_VIEWS[0];
  if (!v) return false;
  state.worldAutoCamera = false;
  state.autoRotate = false;
  if (scenarioRunner) {
    scenarioRunner.applyQuickView(v.id);
  } else {
    camera.position.set(...v.cam);
    controls.target.set(...v.target);
    camera.near = 0.5;
    camera.far = 4000;
    camera.updateProjectionMatrix();
    controls.update();
  }
  gui?.controllersRecursive().forEach((c) => c.updateDisplay());
  return true;
}

function ensureWorld({ forceRebuild = false } = {}) {
  const sig = worldOptionsSignature();
  if (forceRebuild || !activeWorld || worldKey !== sig) {
    clearWorld();
    activeWorld = createTerminalWorld({
      worldPreset: state.worldPreset,
      shipClass: state.worldShipClass,
      cargoType: state.worldCargoType,
      cutawaySilo2: state.worldCutawaySilo2,
    });
    scene.add(activeWorld.root);
    activeWorld.lighting?.applyToScene?.(scene, sun, hemi);
    worldKey = sig;
    worldElapsed = 0;
  }
  ground.visible = false;
  camera.near = 0.5;
  camera.far = 4000;
  camera.updateProjectionMatrix();
  return activeWorld;
}

function syncScenarioRunner({ resetTime = true, time = 0 } = {}) {
  if (!activeWorld) return;
  if (state.worldScenario) {
    if (!scenarioRunner) {
      scenarioRunner = new ScenarioRunner({
        world: activeWorld,
        camera,
        controls,
        scene,
        cargoType: state.worldCargoType,
        autoCamera: state.worldAutoCamera,
      });
    } else {
      scenarioRunner.setCargoType(state.worldCargoType);
    }
    const targetTime = resetTime ? time : scenarioRunner.time;
    scenarioRunner.load(state.worldScenario, { time: targetTime, autoCamera: state.worldAutoCamera });
    updateScenarioBanner();
  } else {
    if (scenarioRunner) {
      scenarioRunner.dispose();
      scenarioRunner = null;
    }
    activeWorld.setTide?.(state.worldTide);
    activeWorld.setWeather?.(state.worldRain);
    updateScenarioBanner();
  }
}

// ---------- Bangun scene ----------
function clearScene() {
  for (const { asset } of actives) {
    scene.remove(asset.root);
    asset.dispose();
  }
  actives = [];
  helpers.clear();
  markers.length = 0; // penanda ikut terbuang bersama aset lama
}

function build({ reframe = true, forceWorldRebuild = false } = {}) {
  document.body.classList.toggle('world-mode', isWorldMode());
  if (isWorldMode()) {
    clearScene();
    ensureWorld({ forceRebuild: forceWorldRebuild });
    syncScenarioRunner({ resetTime: reframe });
    applyDisplay();
    if (!state.worldScenario && reframe) applyWorldCameraOverview();
    buildGui();
    updateInfo();
    onBuild();
    scheduleSave();
    return;
  }
  clearWorld();
  clearScene();
  if (state.mode === 'Galeri') {
    let x = 0;
    // Aset lingkungan/perairan besar (dengan laut sendiri) tidak ikut galeri darat
    const defs = REGISTRY.filter((d) => !['quay', 'breakwater', 'bulkCarrier', 'barge', 'tugboat'].includes(d.id));
    for (const def of defs) {
      // Di galeri, konteks besar (kapal, laut) dimatikan supaya semua aset berdiri di lantai yang sama.
      const extra = def.id === 'bollard' ? { showRope: false } : {};
      const asset = def.create({ ...paramsById[def.id], ...extra });
      const box = new THREE.Box3().setFromObject(asset.root);
      const w = box.max.x - box.min.x;
      asset.root.position.x = x - box.min.x;
      x += w + 3;
      scene.add(asset.root);
      actives.push({ def, asset });
    }
    for (const { asset } of actives) asset.root.position.x -= x / 2;
  } else {
    const def = REGISTRY.find((d) => d.id === state.id);
    const asset = def.create({ ...paramsById[def.id] });
    scene.add(asset.root);
    actives.push({ def, asset });
  }
  applyDisplay();
  fitShadow();
  if (reframe) frame();
  buildGui();
  updateInfo();
  onBuild();
  editorOnBuild();
  scheduleSave();
}

function sceneBox() {
  const box = new THREE.Box3();
  for (const { asset } of actives) box.expandByObject(asset.root);
  return box;
}

// ---------- Area terlihat (dikurangi panel kiri & kanan) ----------
// Saat panel terbuka, titik tengah gambar digeser ke tengah area yang tidak tertutup panel.
const listWidth = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--list-w')) || 220;
const dockWidth = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-w')) || 248;
const leftPanelPx = () => (state.listHidden || isMobile() ? 0 : listWidth());
const rightPanelPx = () => (state.dockHidden || isMobile() ? 0 : dockWidth());
const panelShiftPx = () => rightPanelPx() - leftPanelPx();
let viewShift = null; // pergeseran saat ini (dianimasikan mengikuti panel)

function applyViewShift(px) {
  viewShift = px;
  if (Math.abs(px) < 0.5) camera.clearViewOffset();
  else camera.setViewOffset(innerWidth, innerHeight, px / 2, 0, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}

// Jarak kamera agar objek berjari-jari r muat di area terlihat (lebar & tinggi).
function fitDist(r, pad = 1.25) {
  const tanV = Math.tan((camera.fov * Math.PI) / 360);
  const visW = Math.max(200, innerWidth - leftPanelPx() - rightPanelPx());
  const tanH = tanV * (visW / innerHeight);
  return Math.max(r / tanV, r / tanH) * pad;
}

function frame() {
  if (isWorldMode()) {
    applyWorldCameraOverview();
    scheduleSave();
    return;
  }
  // Aset boleh menentukan bagian yang dibingkai kamera (asset.focus), mis. bollard tanpa konteks kapal.
  const f = state.mode === 'Satu aset' && actives[0]?.asset.focus;
  const box = !f ? sceneBox() : f.isBox3 ? f.clone() : new THREE.Box3().setFromObject(f).expandByScalar(0.6);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const r = Math.max(size.x, size.y * 1.4, size.z) * 0.5;
  const dist = fitDist(r, 1.15);
  const dir = new THREE.Vector3(1, 0.55, 1.1).normalize();
  // aset dengan bagian di bawah air (dermaga): bidik sedikit di atas pusat
  center.y = Math.max(center.y, Math.min(box.max.y * 0.5, 2));
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(dir, dist);
  camera.near = dist / 200;
  camera.far = dist * 20;
  camera.updateProjectionMatrix();
  scene.fog.near = dist * 2;
  scene.fog.far = dist * 8;
  scheduleSave();
}

function fitShadow() {
  const f = state.mode === 'Satu aset' && actives[0]?.asset.focus;
  const box = f?.isBox3 ? f.clone() : sceneBox();
  ground.visible = !(state.mode === 'Satu aset' && actives[0]?.asset.hideGround);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const r = Math.max(size.x, size.z, size.y) * 0.75 + 2;
  const cam = sun.shadow.camera;
  cam.left = cam.bottom = -r;
  cam.right = cam.top = r;
  cam.near = 0.1;
  cam.far = r * 6;
  cam.updateProjectionMatrix();
  sun.target.position.copy(center);
  sun.position.copy(center).add(new THREE.Vector3(0.7, 0.85, 0.45).normalize().multiplyScalar(r * 2.5));
  ground.position.y = Math.min(0, box.min.y) - 0.002;
  if (gtaoPass) {
    const aoRadius = Math.max(0.18, Math.min(2.2, Math.max(size.x, size.y, size.z) * 0.042));
    gtaoPass.updateGtaoMaterial({ radius: aoRadius });
  }
}

// Penanda pivot: sumbu warna (X merah, Y hijau, Z biru) + busur kuning berpanah = arah putar saat nilai joint naik.
const AXIS_ROT = { x: [0, Math.PI / 2, 0], y: [-Math.PI / 2, 0, 0], z: [0, 0, 0] }; // memetakan sumbu Z lokal busur ke sumbu putar
function pivotMarker({ axis = 'y', sign = 1 }, label) {
  const g = new THREE.Group();
  g.name = `penanda:pivot ${label}`;
  const ax = new THREE.AxesHelper(0.45);
  ax.material.depthTest = false;
  ax.renderOrder = 10;
  g.add(ax);
  const r = 0.3;
  const span = 2.1 * sign;
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * span;
    pts.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0));
  }
  const mat = new THREE.LineBasicMaterial({ color: 0xffc400, depthTest: false });
  const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
  arc.renderOrder = 10;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 10), new THREE.MeshBasicMaterial({ color: 0xffc400, depthTest: false }));
  tip.renderOrder = 10;
  tip.position.copy(pts[pts.length - 1]);
  const tan = new THREE.Vector3(-Math.sin(span), Math.cos(span), 0).multiplyScalar(sign);
  tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan.normalize());
  const rotG = new THREE.Group();
  rotG.rotation.set(...AXIS_ROT[axis]);
  rotG.add(arc, tip);
  g.add(rotG);
  g.traverse((o) => (o.raycast = () => {})); // penanda pivot tidak ikut terpilih saat klik-identifikasi
  return g;
}

function socketMarker(name) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2bd6, depthTest: false }));
  m.renderOrder = 11;
  m.name = `penanda:socket ${name}`; // klik bola → nama socket muncul di breadcrumb
  return m;
}

function clearMarkers() {
  for (const m of markers) {
    m.removeFromParent();
    m.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }
  markers.length = 0;
}

function hasWater() {
  for (const { asset } of actives) {
    let found = false;
    asset.root.traverse((o) => {
      if (o.isMesh && WATER_NAMES.has(o.name)) found = true;
    });
    if (found) return true;
  }
  return false;
}

function applyDisplay() {
  helpers.clear();
  clearMarkers();
  if (isWorldMode() && activeWorld) {
    activeWorld.root.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m && 'wireframe' in m) m.wireframe = state.wireframe;
      }
    });
    return;
  }
  for (const { asset } of actives) {
    asset.root.traverse((o) => {
      if (o.isMesh && o.material && 'wireframe' in o.material) o.material.wireframe = state.wireframe;
      if (o.isMesh && WATER_NAMES.has(o.name)) o.visible = state.water;
    });
    asset.root.updateMatrixWorld(true);
    if (state.pivots) {
      for (const j of Object.values(asset.joints)) {
        (j.pivots || []).forEach((pv, i) => {
          const mk = pivotMarker(pv, j.pivots.length > 1 ? `${j.name} ${i + 1}` : j.name);
          pv.obj.add(mk);
          markers.push(mk);
        });
      }
    }
    if (state.sockets) {
      for (const [name, s] of Object.entries(asset.sockets)) {
        const mk = socketMarker(name);
        s.add(mk);
        markers.push(mk);
      }
    }
  }
}

// ---------- Daftar aset (sidebar kiri, bisa di-hide) ----------
const WORLD_ENTRIES = [
  { scenario: null, label: 'Jelajah Dunia', code: '3D' },
  { scenario: 'unloading', label: 'Mode 1: Bongkar', code: 'M1' },
  { scenario: 'loading', label: 'Mode 2: Muat', code: 'M2' },
  { scenario: 'rainStop', label: 'Mode 3: Hujan', code: 'M3' },
];
const LIST_GROUPS = [
  { id: 'kapal', label: 'Kapal', icon: 'ship', ids: ['bulkCarrier', 'barge', 'tugboat'] },
  { id: 'alat', label: 'Alat Bongkar Muat', icon: 'crane', ids: ['ecoHopper', 'grabCrane', 'shipUnloader', 'shiploader'] },
  { id: 'angkut', label: 'Angkut & Simpan', icon: 'building-warehouse', ids: ['enclosedConveyor', 'bucketElevator', 'transferTower', 'grainSilo', 'bulkTruck'] },
  { id: 'dermaga', label: 'Dermaga & Tambat', icon: 'anchor', ids: ['quay', 'breakwater', 'weighbridge', 'bollard', 'fender'] },
  { id: 'properti', label: 'Properti', icon: 'bulb', ids: ['highMastLight', 'railBuffer'] },
  { id: 'muatan', label: 'Muatan', icon: 'box', ids: ['container'] },
];
const list = document.getElementById('list');
let listQuery = '';
const listCollapsed = new Set();

const listToggleBtn = document.createElement('button');
listToggleBtn.id = 'listToggle';
listToggleBtn.type = 'button';
listToggleBtn.className = 'ui-btn ui-panel';
document.body.appendChild(listToggleBtn);
listToggleBtn.onclick = () => {
  state.listHidden = !state.listHidden;
  if (isMobile() && !state.listHidden) {
    state.dockHidden = true;
    applyDock();
  }
  applyListDock();
};

function applyListDock() {
  document.body.classList.toggle('list-open', !state.listHidden);
  list.classList.toggle('list-hidden', state.listHidden);
  listToggleBtn.classList.toggle('hidden', state.listHidden);
  listToggleBtn.innerHTML = ic(state.listHidden ? 'layout-sidebar-left-expand' : 'layout-sidebar-left-collapse');
  tipOn(listToggleBtn, state.listHidden ? 'tampilkan daftar aset' : 'sembunyikan daftar aset');
}

function renderListItems() {
  const items = document.getElementById('listItems');
  if (!items) return;
  items.innerHTML = '';
  const q = listQuery.trim().toLowerCase();
  const byId = new Map(REGISTRY.map((d) => [d.id, d]));
  const groupedIds = new Set(LIST_GROUPS.flatMap((g) => g.ids));
  const extra = REGISTRY.filter((d) => !groupedIds.has(d.id));
  const groups = extra.length
    ? [...LIST_GROUPS, { id: 'lainnya', label: 'Lainnya', icon: 'dots', ids: extra.map((d) => d.id) }]
    : LIST_GROUPS;

  let shown = 0;

  // Seksi Dunia & Adegan (Terminal Curah Kering) di bagian atas sidebar
  const worldMatches = WORLD_ENTRIES.filter((e) =>
    !q || e.label.toLowerCase().includes(q) || 'terminal curah kering dunia adegan'.includes(q)
  );
  if (worldMatches.length) {
    shown += worldMatches.length;
    const sec = document.createElement('div');
    const isClosed = !q && listCollapsed.has('dunia');
    sec.className = `list-cat list-cat-world${isClosed ? ' closed' : ''}`;

    const head = document.createElement('div');
    head.className = 'list-cat-head';
    head.setAttribute('role', 'button');
    head.tabIndex = 0;
    head.setAttribute('aria-expanded', String(!isClosed));
    head.innerHTML = `<i class="ti ti-chevron-down list-chev"></i>${ic('world')}<span class="list-cat-lbl">Dunia & Adegan</span><span class="list-cat-cnt">${worldMatches.length}</span>`;
    const toggleCat = () => {
      if (q) return;
      const closed = sec.classList.toggle('closed');
      if (closed) listCollapsed.add('dunia');
      else listCollapsed.delete('dunia');
      head.setAttribute('aria-expanded', String(!closed));
    };
    head.onclick = toggleCat;
    head.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleCat();
      }
    };
    sec.appendChild(head);

    const body = document.createElement('div');
    body.className = 'list-cat-body';
    for (const entry of worldMatches) {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<span class="list-lbl">${entry.label}</span><span class="list-code">${entry.code}</span>`;
      b.className = `ui-btn list-item${state.mode === 'Dunia' && state.worldScenario === entry.scenario ? ' on' : ''}`;
      b.onclick = () => {
        if (isMobile()) {
          state.listHidden = true;
          applyListDock();
        }
        if (isEditing()) exitEdit({ rebuild: false });
        state.mode = 'Dunia';
        state.worldScenario = entry.scenario;
        if (entry.scenario) {
          state.play = true;
          state.worldAutoCamera = true;
        }
        buildList();
        build({ reframe: true });
      };
      body.appendChild(b);
    }
    sec.appendChild(body);
    items.appendChild(sec);
  }

  for (const grp of groups) {
    const defs = grp.ids
      .map((id) => byId.get(id))
      .filter((def) => def && (!q || def.label.toLowerCase().includes(q) || (def.code || '').toLowerCase().includes(q)));
    if (!defs.length) continue;
    shown += defs.length;

    const sec = document.createElement('div');
    const isClosed = !q && listCollapsed.has(grp.id);
    sec.className = `list-cat${isClosed ? ' closed' : ''}`;

    const head = document.createElement('div');
    head.className = 'list-cat-head';
    head.setAttribute('role', 'button');
    head.tabIndex = 0;
    head.setAttribute('aria-expanded', String(!isClosed));
    head.innerHTML = `<i class="ti ti-chevron-down list-chev"></i>${ic(grp.icon)}<span class="list-cat-lbl">${grp.label}</span><span class="list-cat-cnt">${defs.length}</span>`;
    const toggleCat = () => {
      if (q) return;
      const closed = sec.classList.toggle('closed');
      if (closed) listCollapsed.add(grp.id);
      else listCollapsed.delete(grp.id);
      head.setAttribute('aria-expanded', String(!closed));
    };
    head.onclick = toggleCat;
    head.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleCat();
      }
    };
    sec.appendChild(head);

    const body = document.createElement('div');
    body.className = 'list-cat-body';
    for (const def of defs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<span class="list-lbl">${def.label}</span>${def.code ? `<span class="list-code">${def.code}</span>` : ''}`;
      b.className = `ui-btn list-item${state.mode === 'Satu aset' && state.id === def.id ? ' on' : ''}`;
      b.onclick = () => {
        if (isMobile()) {
          state.listHidden = true;
          applyListDock();
        }
        state.id = def.id;
        state.mode = 'Satu aset';
        state.phase = 0;
        buildList();
        build();
      };
      body.appendChild(b);
    }
    sec.appendChild(body);
    items.appendChild(sec);
  }
  if (!shown) {
    items.innerHTML = '<div class="list-empty">Tidak ditemukan.</div>';
  }
}

function buildList() {
  if (!list.querySelector('.list-bar')) {
    list.innerHTML = '';
    const bar = document.createElement('div');
    bar.className = 'list-bar';
    bar.innerHTML = `${ic('folders')}<span>Aset</span><span class="list-total">${REGISTRY.length}</span>`;
    list.appendChild(bar);

    const sw = document.createElement('div');
    sw.className = 'list-search-wrap';
    sw.innerHTML = ic('search');
    const inp = document.createElement('input');
    inp.type = 'search';
    inp.className = 'list-search';
    inp.placeholder = 'Cari aset…';
    inp.value = listQuery;
    inp.oninput = () => {
      listQuery = inp.value;
      renderListItems();
    };
    sw.appendChild(inp);
    list.appendChild(sw);

    const items = document.createElement('div');
    items.id = 'listItems';
    list.appendChild(items);

    const foot = document.createElement('div');
    foot.className = 'list-foot';
    const g = document.createElement('button');
    g.type = 'button';
    g.className = 'ui-btn list-gallery';
    g.innerHTML = `${ic('layout-grid')}<span>Galeri</span>`;
    tipOn(g, 'semua aset berjajar');
    g.onclick = () => {
      if (isMobile()) {
        state.listHidden = true;
        applyListDock();
      }
      if (isEditing()) exitEdit({ rebuild: false }); // Mode Edit hanya untuk satu aset
      state.mode = 'Galeri';
      buildList();
      build();
    };
    foot.appendChild(g);
    list.appendChild(foot);
  }
  renderListItems();
  list.querySelector('.list-gallery')?.classList.toggle('on', state.mode === 'Galeri');
  applyListDock();
}

// ---------- Panel kontrol ----------
let gui;
let animUi = null;
let animUiCache = null;
let scenarioUi = null;
let scenarioUiCache = null;

function formatSpeed(s) {
  return `${Number.isInteger(s) ? s : String(s).replace('.', ',')}×`;
}

function syncAnimUi(force = false) {
  if (!animUi) return;
  const { playBtn, slowerBtn, fasterBtn, speedBtn, scrub } = animUi;
  const phasePct = Math.round(Math.max(0, Math.min(1, state.phase)) * 1000) / 10;
  if (force || !animUiCache || animUiCache.play !== state.play) {
    playBtn.innerHTML = ic(state.play ? 'player-pause' : 'player-play');
    playBtn.classList.toggle('on', state.play);
    playBtn.setAttribute('aria-label', state.play ? 'Jeda animasi' : 'Putar animasi');
    tipOn(playBtn, state.play ? 'jeda animasi' : 'putar animasi');
  }
  if (force || !animUiCache || animUiCache.speed !== state.speed) {
    speedBtn.textContent = formatSpeed(state.speed);
    slowerBtn.disabled = state.speed <= SPEED_STEPS[0];
    fasterBtn.disabled = state.speed >= SPEED_STEPS[SPEED_STEPS.length - 1];
  }
  if (!animUi.dragging && (force || !animUiCache || animUiCache.phasePct !== phasePct)) {
    scrub.value = String(state.phase);
    scrub.style.setProperty('--pct', `${phasePct}%`);
  }
  animUiCache = { play: state.play, speed: state.speed, phasePct };
}

function buildAnimPlayer(container) {
  const wrap = document.createElement('div');
  wrap.className = 'anim-player';

  const scrub = document.createElement('input');
  scrub.type = 'range';
  scrub.className = 'anim-scrub';
  scrub.min = '0';
  scrub.max = '1';
  scrub.step = '0.001';
  scrub.value = String(state.phase);
  scrub.setAttribute('aria-label', 'Posisi animasi');
  tipOn(scrub, 'posisi animasi (0–1)');

  const bar = document.createElement('div');
  bar.className = 'anim-bar';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'ui-btn anim-btn';
  resetBtn.innerHTML = ic('refresh');
  resetBtn.setAttribute('aria-label', 'Pose awal');
  tipOn(resetBtn, 'pose awal (reset)');
  resetBtn.onclick = () => resetPose();

  const slowerBtn = document.createElement('button');
  slowerBtn.type = 'button';
  slowerBtn.className = 'ui-btn anim-btn';
  slowerBtn.innerHTML = ic('player-track-prev');
  slowerBtn.setAttribute('aria-label', 'Perlambat');
  tipOn(slowerBtn, 'lebih lambat');
  slowerBtn.onclick = () => {
    const idx = SPEED_STEPS.findIndex((v) => v >= state.speed - 1e-6);
    const nextIdx = Math.max(0, (idx === -1 ? SPEED_STEPS.length : idx) - 1);
    state.speed = SPEED_STEPS[nextIdx];
    syncAnimUi();
    scheduleSave();
  };

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'ui-btn anim-btn play';
  playBtn.onclick = () => {
    state.play = !state.play;
    syncAnimUi();
    scheduleSave();
  };

  const fasterBtn = document.createElement('button');
  fasterBtn.type = 'button';
  fasterBtn.className = 'ui-btn anim-btn';
  fasterBtn.innerHTML = ic('player-track-next');
  fasterBtn.setAttribute('aria-label', 'Percepat');
  tipOn(fasterBtn, 'lebih cepat');
  fasterBtn.onclick = () => {
    const idx = SPEED_STEPS.findIndex((v) => v > state.speed + 1e-6);
    state.speed = idx === -1 ? SPEED_STEPS[SPEED_STEPS.length - 1] : SPEED_STEPS[idx];
    syncAnimUi();
    scheduleSave();
  };

  const speedBtn = document.createElement('button');
  speedBtn.type = 'button';
  speedBtn.className = 'ui-btn anim-speed';
  tipOn(speedBtn, 'laju animasi (klik untuk 1×)');
  speedBtn.onclick = () => {
    state.speed = 1;
    syncAnimUi();
    scheduleSave();
  };

  bar.append(resetBtn, slowerBtn, playBtn, fasterBtn, speedBtn);
  wrap.append(scrub, bar);
  container.appendChild(wrap);

  animUi = { playBtn, slowerBtn, fasterBtn, speedBtn, scrub, dragging: false };
  scrub.addEventListener('pointerdown', () => { animUi.dragging = true; });
  const endDrag = () => { if (animUi) animUi.dragging = false; };
  scrub.addEventListener('pointerup', endDrag);
  scrub.addEventListener('pointercancel', endDrag);
  scrub.addEventListener('change', endDrag);
  scrub.addEventListener('input', () => {
    const v = parseFloat(scrub.value);
    state.phase = Number.isFinite(v) ? v : 0;
    state.play = false;
    scrub.style.setProperty('--pct', `${(state.phase * 100).toFixed(1)}%`);
    syncAnimUi();
    scheduleSave();
  });
  syncAnimUi(true);
}

function syncScenarioUi(force = false) {
  if (!scenarioUi || !scenarioRunner) return;
  const st = scenarioRunner.getState();
  const dur = Math.max(1e-3, st.duration || 1);
  const t = st.time ?? 0;
  const pct = Math.round(Math.max(0, Math.min(1, t / dur)) * 1000) / 10;
  const timeText = `${formatTimeMMSS(t)} / ${formatTimeMMSS(dur)}`;
  const chapId = st.chapter?.id ?? '';

  const { playBtn, slowerBtn, fasterBtn, speedBtn, scrub, timeEl, chapEl, chapterBtns } = scenarioUi;
  if (force || !scenarioUiCache || scenarioUiCache.play !== state.play) {
    playBtn.innerHTML = ic(state.play ? 'player-pause' : 'player-play');
    playBtn.classList.toggle('on', state.play);
    playBtn.setAttribute('aria-label', state.play ? 'Jeda adegan' : 'Putar adegan');
    tipOn(playBtn, state.play ? 'jeda adegan' : 'putar adegan');
  }
  if (force || !scenarioUiCache || scenarioUiCache.speed !== state.speed) {
    speedBtn.textContent = formatSpeed(state.speed);
    slowerBtn.disabled = state.speed <= SPEED_STEPS[0];
    fasterBtn.disabled = state.speed >= SPEED_STEPS[SPEED_STEPS.length - 1];
  }
  if (!scenarioUi.dragging && (force || !scenarioUiCache || scenarioUiCache.pct !== pct)) {
    scrub.value = String(t);
    scrub.style.setProperty('--pct', `${pct}%`);
  }
  if (force || !scenarioUiCache || scenarioUiCache.timeText !== timeText) {
    timeEl.textContent = timeText;
  }
  if (force || !scenarioUiCache || scenarioUiCache.chapId !== chapId) {
    chapEl.textContent = st.chapter?.label ?? '';
    for (const [cid, btn] of chapterBtns) {
      btn.classList.toggle('on', cid === chapId);
    }
    updateScenarioBanner();
  } else if (scenarioUiCache.timeText !== timeText) {
    updateScenarioBanner();
  }
  scenarioUiCache = { play: state.play, speed: state.speed, pct, timeText, chapId };
}

function buildScenarioPlayer(container) {
  if (!scenarioRunner) return;
  const st = scenarioRunner.getState();
  const dur = Math.max(1, st.duration || 60);
  const chapters = scenarioRunner.getChapters();

  const wrap = document.createElement('div');
  wrap.className = 'anim-player scenario-player';

  const meta = document.createElement('div');
  meta.className = 'sc-meta';
  const timeEl = document.createElement('span');
  timeEl.className = 'sc-time';
  const chapEl = document.createElement('span');
  chapEl.className = 'sc-chap';
  meta.append(timeEl, chapEl);

  const scrub = document.createElement('input');
  scrub.type = 'range';
  scrub.className = 'anim-scrub';
  scrub.min = '0';
  scrub.max = String(dur);
  scrub.step = '0.05';
  scrub.value = String(st.time ?? 0);
  scrub.setAttribute('aria-label', 'Garis waktu adegan');
  tipOn(scrub, 'geser waktu adegan (MM:SS)');

  const bar = document.createElement('div');
  bar.className = 'anim-bar';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'ui-btn anim-btn';
  resetBtn.innerHTML = ic('refresh');
  resetBtn.setAttribute('aria-label', 'Mulai dari awal');
  tipOn(resetBtn, 'kembali ke 00:00');
  resetBtn.onclick = () => resetPose();

  const slowerBtn = document.createElement('button');
  slowerBtn.type = 'button';
  slowerBtn.className = 'ui-btn anim-btn';
  slowerBtn.innerHTML = ic('player-track-prev');
  slowerBtn.setAttribute('aria-label', 'Perlambat');
  tipOn(slowerBtn, 'lebih lambat');
  slowerBtn.onclick = () => {
    const idx = SPEED_STEPS.findIndex((v) => v >= state.speed - 1e-6);
    const nextIdx = Math.max(0, (idx === -1 ? SPEED_STEPS.length : idx) - 1);
    state.speed = SPEED_STEPS[nextIdx];
    syncScenarioUi();
    scheduleSave();
  };

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'ui-btn anim-btn play';
  playBtn.onclick = () => {
    state.play = !state.play;
    syncScenarioUi();
    scheduleSave();
  };

  const fasterBtn = document.createElement('button');
  fasterBtn.type = 'button';
  fasterBtn.className = 'ui-btn anim-btn';
  fasterBtn.innerHTML = ic('player-track-next');
  fasterBtn.setAttribute('aria-label', 'Percepat');
  tipOn(fasterBtn, 'lebih cepat');
  fasterBtn.onclick = () => {
    const idx = SPEED_STEPS.findIndex((v) => v > state.speed + 1e-6);
    state.speed = idx === -1 ? SPEED_STEPS[SPEED_STEPS.length - 1] : SPEED_STEPS[idx];
    syncScenarioUi();
    scheduleSave();
  };

  const speedBtn = document.createElement('button');
  speedBtn.type = 'button';
  speedBtn.className = 'ui-btn anim-speed';
  tipOn(speedBtn, 'laju adegan (klik untuk 1×)');
  speedBtn.onclick = () => {
    state.speed = 1;
    syncScenarioUi();
    scheduleSave();
  };

  bar.append(resetBtn, slowerBtn, playBtn, fasterBtn, speedBtn);
  wrap.append(meta, scrub, bar);

  const chapterBtns = new Map();
  if (chapters.length) {
    const clist = document.createElement('div');
    clist.className = 'sc-chapters';
    chapters.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ui-btn sc-chap-btn';
      btn.innerHTML = `<span class="sc-chap-t">${formatTimeMMSS(ch.start)}</span><span class="sc-chap-l">${ch.label}</span>`;
      tipOn(btn, ch.caption ? `${ch.label}\n${ch.caption}` : ch.label);
      btn.onclick = () => {
        scenarioRunner?.jumpToChapter(idx);
        syncScenarioUi(true);
      };
      chapterBtns.set(ch.id, btn);
      clist.appendChild(btn);
    });
    wrap.appendChild(clist);
  }

  container.appendChild(wrap);
  scenarioUi = { playBtn, slowerBtn, fasterBtn, speedBtn, scrub, timeEl, chapEl, chapterBtns, dragging: false };

  scrub.addEventListener('pointerdown', () => { scenarioUi.dragging = true; });
  const endDrag = () => { if (scenarioUi) scenarioUi.dragging = false; };
  scrub.addEventListener('pointerup', endDrag);
  scrub.addEventListener('pointercancel', endDrag);
  scrub.addEventListener('change', endDrag);
  scrub.addEventListener('input', () => {
    const v = parseFloat(scrub.value);
    state.play = false;
    if (scenarioRunner && Number.isFinite(v)) {
      scenarioRunner.setTime(v);
      scrub.style.setProperty('--pct', `${((v / dur) * 100).toFixed(1)}%`);
      syncScenarioUi(true);
    }
  });
  syncScenarioUi(true);
}

function buildGui() {
  if (gui) gui.destroy();
  animUi = null;
  animUiCache = null;
  scenarioUi = null;
  scenarioUiCache = null;
  gui = new GUI({ title: 'Kontrol' });
  gui.$title.innerHTML = `${ic('adjustments-horizontal')}Kontrol`;
  // Info aset sebagai deskripsi di bawah judul Kontrol (diisi oleh updateInfo)
  const infoEl = document.createElement('div');
  infoEl.id = 'info';
  gui.$children.prepend(infoEl);
  // label = ikon (+ kata singkat); keterangan lengkap muncul di tooltip
  const t = (ctrl, icon, label, tip) => {
    ctrl.$name.innerHTML = `${ic(icon)}${label}`;
    tipOn(ctrl.domElement, tip);
    return ctrl;
  };
  const tf = (folder, icon, label, tip) => {
    folder.$title.innerHTML = `${ic(icon)}${label}`;
    tipOn(folder.$title, tip);
    return folder;
  };

  if (isWorldMode()) {
    if (state.worldScenario && scenarioRunner) {
      const ft = tf(gui.addFolder(''), 'movie', 'Timeline Adegan', 'kontrol pemutar skenario & loncat babak');
      buildScenarioPlayer(ft.$children);
    }

    const fw = tf(gui.addFolder(''), 'world', 'Dunia & Skenario', 'pengaturan Terminal Curah Kering');
    const modeProxy = { mode: state.worldScenario ?? '' };
    fw.add(modeProxy, 'mode', {
      'Jelajah Dunia': '',
      'Mode 1: Bongkar': 'unloading',
      'Mode 2: Muat': 'loading',
      'Mode 3: Hujan': 'rainStop',
    }).name('Mode').onChange((val) => {
      state.worldScenario = val || null;
      if (state.worldScenario) {
        state.play = true;
        state.worldAutoCamera = true;
      }
      buildList();
      build({ reframe: true });
    });

    fw.add(state, 'worldPreset', {
      'Penuh (16 aset)': 'penuh',
      'Fokus Dermaga': 'fokusDermaga',
    }).name('Kepadatan').onChange(() => {
      build({ reframe: false, forceWorldRebuild: true });
    });

    fw.add(state, 'worldShipClass', ['Panamax', 'Supramax', 'Handysize', 'Barge'])
      .name('Kelas Kapal')
      .onChange(() => {
        build({ reframe: false, forceWorldRebuild: true });
      });

    fw.add(state, 'worldCargoType', ['Gandum', 'Jagung'])
      .name('Jenis Biji')
      .onChange(() => {
        build({ reframe: false, forceWorldRebuild: true });
      });

    fw.add(state, 'worldCutawaySilo2')
      .name('Belah Silo 2')
      .onChange(() => {
        build({ reframe: false, forceWorldRebuild: true });
      });

    if (!state.worldScenario) {
      fw.add(state, 'play').name('Ombak & Radar').listen();
      fw.add(state, 'worldTide', -1.2, 1.2, 0.05).name('Pasang Surut (m)').listen().onChange((v) => {
        activeWorld?.setTide?.(v);
      });
      fw.add(state, 'worldRain', 0, 1, 0.02).name('Cuaca Hujan').listen().onChange((v) => {
        activeWorld?.setWeather?.(v);
      });
    }

    const fc = tf(gui.addFolder(''), 'camera', 'Kamera', 'kamera sutradara & sudut cepat');
    if (state.worldScenario) {
      t(fc.add(state, 'worldAutoCamera').listen().onChange((v) => {
        scenarioRunner?.setAutoCamera(v);
        scheduleSave();
      }), 'video', 'otomatis', 'Kamera Sutradara otomatis (matikan untuk Orbit Bebas)');
    }
    for (const qv of QUICK_VIEWS) {
      fc.add({ go: () => applyWorldQuickView(qv.id) }, 'go').name(qv.label);
    }

    const fv = tf(gui.addFolder(''), 'eye', 'Tampilan', 'tampilan');
    t(fv.add(state, 'autoRotate').listen().onChange(() => scheduleSave()), 'rotate-360', 'orbit', 'kamera berputar otomatis');
    t(fv.add(state, 'ao').onChange(() => scheduleSave()), 'shadow', 'ambient occlusion', 'Ground-Truth Ambient Occlusion (GTAO)');
    t(fv.add(state, 'wireframe').onChange(() => { applyDisplay(); scheduleSave(); }), 'grid-pattern', 'wireframe', 'lihat segitiga penyusun');
    t(fv.add({ f: frame }, 'f'), 'maximize', 'default', 'kembalikan kamera ke tampak udara');
    t(fv.add({ s: screenshot }, 's'), 'photo-down', '.PNG', 'simpan gambar (.PNG)');
    applyDock();
    return;
  }

  const fd = tf(gui.addFolder(''), 'player-play', 'Animation', 'kontrol animasi');
  buildAnimPlayer(fd.$children);

  if (state.mode === 'Satu aset') {
    const { def, asset } = actives[0];
    const p = paramsById[def.id];
    const fp = tf(gui.addFolder(''), 'settings', 'Parameter', 'parameter aset');
    const allPresets = mergedPresets(def);
    const presetNames = Object.keys(allPresets);
    const matched = presetNames.find((name) =>
      Object.entries(allPresets[name]).every(([pk, pv]) => p[pk] === pv)
    );
    if (presetNames.length) {
      const presetState = { preset: matched ?? 'Kustom' };
      const pc = fp.add(presetState, 'preset', ['Kustom', ...presetNames]).name('Preset');
      pc.onChange((name) => {
        if (name === 'Kustom' || !allPresets[name]) return;
        Object.assign(p, allPresets[name]);
        build({ reframe: false });
      });
    }
    for (const [k, spec] of Object.entries(def.params)) {
      if (k === 'showSea') continue; // dipindahkan ke grup Tampilan sebagai "water"
      let c;
      if (spec.options) c = fp.add(p, k, spec.options);
      else if (typeof spec.value === 'number') c = fp.add(p, k, spec.min, spec.max, spec.step);
      else c = fp.add(p, k);
      c.name(spec.label ?? k);
      c.onFinishChange(() => build({ reframe: false }));
    }
    // Simpan / hapus preset parameter ke file proyek (§51; ID kode tidak diubah dari preview)
    t(fp.add({
      save: () => {
        const isCustom = matched && customPresets[def.id]?.[matched];
        const suggested = isCustom ? matched : `${def.label} kustom`;
        const name = prompt('Nama preset yang akan disimpan ke file proyek:', suggested);
        if (name && name.trim()) savePresetFor(def.id, name);
      },
    }, 'save'), 'device-floppy', 'simpan preset', 'simpan parameter saat ini ke src/assets/custom-presets.json');
    if (matched && customPresets[def.id]?.[matched]) {
      t(fp.add({
        del: () => {
          if (confirm(`Hapus preset kustom "${matched}"?`)) deletePresetFor(def.id, matched);
        },
      }, 'del'), 'trash', 'hapus preset', `hapus preset kustom "${matched}"`);
    }

    const joints = Object.values(asset.joints);
    if (joints.length) {
      const fj = tf(gui.addFolder(''), 'rotate-clockwise-2', 'Joint', 'joint: gerak manual (animasi berhenti)');
      const subFolders = new Map();
      for (const j of joints) {
        let targetFolder = fj;
        if (j.group) {
          if (!subFolders.has(j.group)) {
            const sf = fj.addFolder(j.group);
            sf.close();
            subFolders.set(j.group, sf);
          }
          targetFolder = subFolders.get(j.group);
        }
        const step = j.max - j.min > 10 ? 1 : 0.01;
        targetFolder.add(j, 'value', j.min, j.max, step)
          .decimals(step < 1 ? 2 : 0)
          .name(`${j.label ?? j.name}${j.unit ? ` (${j.unit})` : ''}`)
          .listen()
          .onChange((v) => {
            state.play = false;
            asset.set(j.name, v);
            gui.controllersRecursive().forEach((c) => c.updateDisplay());
            syncAnimUi();
            scheduleSave();
          });
      }
    }
  }

  const fv = tf(gui.addFolder(''), 'eye', 'Tampilan', 'tampilan');
  t(fv.add(state, 'autoRotate').listen().onChange(() => scheduleSave()), 'rotate-360', 'orbit', 'kamera berputar otomatis');
  t(fv.add(state, 'ao').onChange(() => scheduleSave()), 'shadow', 'ambient occlusion', 'Ground-Truth Ambient Occlusion (GTAO): bayangan kontak halus di sudut & celah');
  if (hasWater()) {
    t(fv.add(state, 'water').onChange(() => { applyDisplay(); scheduleSave(); }), 'ripple', 'water', 'tampilkan permukaan air');
  }
  t(fv.add(state, 'wireframe').onChange(() => { applyDisplay(); scheduleSave(); }), 'grid-pattern', 'wireframe', 'lihat segitiga penyusun');
  t(fv.add(state, 'pivots').onChange(() => { applyDisplay(); scheduleSave(); }), 'axis-x', 'pivot', 'tampilkan pivot (titik engsel)');
  t(fv.add(state, 'sockets').onChange(() => { applyDisplay(); scheduleSave(); }), 'plug-connected', 'socket', 'tampilkan socket (titik sambung)');
  t(fv.add({ f: frame }, 'f'), 'maximize', 'default', 'kembalikan kamera ke posisi default');
  t(fv.add({ s: screenshot }, 's'), 'photo-down', '.PNG', 'simpan gambar (.PNG)');
  applyDock();
}

// Panel kontrol menempel di kanan; tombol di tepinya untuk menyembunyikan / menampilkan.
const dockBtn = document.createElement('button');
dockBtn.id = 'dockToggle';
dockBtn.className = 'ui-btn ui-panel';
document.body.appendChild(dockBtn);
dockBtn.onclick = () => {
  state.dockHidden = !state.dockHidden;
  if (isMobile() && !state.dockHidden) {
    state.listHidden = true;
    applyListDock();
  }
  applyDock();
};
function applyDock() {
  document.body.classList.toggle('dock-open', !state.dockHidden);
  gui?.domElement.classList.toggle('dock-hidden', state.dockHidden);
  document.getElementById('editPanel')?.classList.toggle('dock-hidden', state.dockHidden);
  dockBtn.classList.toggle('hidden', state.dockHidden);
  dockBtn.innerHTML = ic(state.dockHidden ? 'layout-sidebar-right-expand' : 'layout-sidebar-right-collapse');
  tipOn(dockBtn, state.dockHidden ? 'tampilkan panel' : 'sembunyikan panel');
}

function resetPose() {
  state.play = false;
  if (isWorldMode()) {
    if (scenarioRunner) {
      scenarioRunner.reset();
      syncScenarioUi(true);
    } else {
      state.worldTide = 0;
      state.worldRain = 0;
      activeWorld?.setTide?.(0);
      activeWorld?.setWeather?.(0);
    }
    gui?.controllersRecursive().forEach((c) => c.updateDisplay());
    scheduleSave();
    return;
  }
  state.phase = 0;
  for (const { asset } of actives) {
    asset.resetPose();
    asset.onReset?.();
  }
  gui?.controllersRecursive().forEach((c) => c.updateDisplay());
  syncAnimUi();
  scheduleSave();
}

function screenshot() {
  renderFrame();
  const a = document.createElement('a');
  const name = isWorldMode()
    ? (state.worldScenario || 'terminal-curah-kering')
    : (state.mode === 'Galeri' ? 'galeri' : state.id);
  a.download = `${name}.png`;
  a.href = renderer.domElement.toDataURL('image/png');
  a.click();
}

// ---------- Info ----------
function updateInfo() {
  const info = document.getElementById('info');
  if (!info) return;
  const k = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`);
  if (isWorldMode() && activeWorld) {
    let tris = 0, meshes = 0, instances = 0;
    activeWorld.root.traverse((o) => {
      if (!o.isMesh || o.name.startsWith('penanda:')) return;
      meshes++;
      const g = o.geometry;
      if (!g?.attributes?.position) return;
      const per = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const n = o.isInstancedMesh ? o.count : 1;
      if (o.isInstancedMesh) instances += n;
      tris += per * n;
    });
    const assetCount = Object.keys(activeWorld.assets || {}).length;
    const title = state.worldScenario && scenarioRunner?.scenario?.label
      ? scenarioRunner.scenario.label
      : 'Terminal Curah Kering';
    info.innerHTML = `<b>${title}</b>
      <div class="stats">
        <span class="stat s">${ic('building-factory-2')}${assetCount} aset</span>
        <span class="stat m">${ic('box-multiple')}${meshes} mesh</span>
        <span class="stat t">${ic('triangle')}${k(tris)} segitiga</span>
      </div>`;
    tipOn(info.querySelector('.s'), `${assetCount} aset terpasang (${state.worldPreset})`);
    tipOn(info.querySelector('.m'), instances ? `${meshes} mesh\ntermasuk ${instances.toLocaleString('id-ID')} instancing` : `${meshes} mesh`);
    tipOn(info.querySelector('.t'), `${Math.round(tris).toLocaleString('id-ID')} segitiga`);
    return;
  }
  const f = state.mode === 'Satu aset' && actives[0]?.asset.focus;
  const box = f?.isBox3 ? f.clone() : sceneBox();
  const s = box.getSize(new THREE.Vector3());
  let tris = 0, meshes = 0, instances = 0;
  for (const { asset } of actives)
    asset.root.traverse((o) => {
      if (!o.isMesh || o.name.startsWith('penanda:')) return; // penanda QC tidak dihitung
      meshes++;
      const g = o.geometry;
      const per = (g.index ? g.index.count : g.attributes.position.count) / 3;
      // InstancedMesh: satu bentuk digambar sebanyak o.count kali → segitiga dikalikan jumlahnya
      const n = o.isInstancedMesh ? o.count : 1;
      if (o.isInstancedMesh) instances += n;
      tris += per * n;
    });
  const name = state.mode === 'Galeri' ? 'Galeri' : actives[0].def.label;
  info.innerHTML = `<b>${name}</b>
    <div class="stats">
      <span class="stat s">${ic('ruler-measure')}${s.x.toFixed(2)} × ${s.z.toFixed(2)} × ${s.y.toFixed(2)} m</span>
      <span class="stat m">${ic('box-multiple')}${meshes} mesh</span>
      <span class="stat t">${ic('triangle')}${k(tris)} segitiga</span>
    </div>`;
  tipOn(info.querySelector('.s'), `ukuran\nP ${s.x.toFixed(2)} × L ${s.z.toFixed(2)} × T ${s.y.toFixed(2)} m`);
  tipOn(info.querySelector('.m'), instances ? `${meshes} mesh (bagian)\ntermasuk ${instances.toLocaleString('id-ID')} salinan lewat instancing` : `${meshes} mesh (bagian)`);
  tipOn(info.querySelector('.t'), `${Math.round(tris).toLocaleString('id-ID')} segitiga`);
}

// ---------- Loop ----------
const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(clock.getDelta(), 0.1);
  const time = clock.elapsedTime;
  // geser titik tengah kamera mengikuti panel (halus, seirama animasi panel)
  const shiftTarget = panelShiftPx();
  if (viewShift === null) applyViewShift(shiftTarget);
  else if (Math.abs(viewShift - shiftTarget) > 0.5) applyViewShift(viewShift + (shiftTarget - viewShift) * Math.min(1, dt * 14));
  else if (viewShift !== shiftTarget) applyViewShift(shiftTarget);

  if (isWorldMode()) {
    if (scenarioRunner) {
      if (state.play) scenarioRunner.step(dt, { play: true, speed: state.speed, loop: true });
      syncScenarioUi();
    } else if (activeWorld) {
      if (state.play) worldElapsed += dt * state.speed;
      activeWorld.update?.(worldElapsed, dt);
    }
  } else {
    const scrubbed = state.phase !== state._lastPhase;
    if (state.mode === 'Galeri') {
      // Di galeri setiap aset berjalan dengan durasi siklusnya sendiri.
      for (const a of actives) {
        if (state.play) a.phase = ((a.phase ?? 0) + (dt * state.speed) / a.asset.demoDuration) % 1;
        if (a.asset.demo && (state.play || scrubbed)) a.asset.demo(state.play ? a.phase : state.phase);
      }
      if (state.play) state.phase = actives[0]?.phase ?? 0;
    } else if (actives.length) {
      const { asset } = actives[0];
      if (state.play) state.phase = (state.phase + (dt * state.speed) / asset.demoDuration) % 1;
      // Saat dijeda, demo hanya dipanggil bila posisi siklus digeser → slider joint manual tidak tertimpa.
      if (asset.demo && (state.play || scrubbed)) asset.demo(state.phase);
    }
    state._lastPhase = state.phase;
    syncAnimUi();
    for (const { asset } of actives) asset.update(time, dt);
  }
  updateQc();
  updateEditor();
  controls.autoRotate = state.autoRotate;
  controls.update();
  renderFrame();
  requestAnimationFrame(tick);
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  composer?.setSize(innerWidth, innerHeight);
  gtaoPass?.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  applyViewShift(panelShiftPx());
});

setupQc({ renderer, camera, controls, scene, state, getActives: () => actives, fitDist });
setupEditor({
  renderer, camera, controls, scene, state, fitDist,
  getActives: () => actives,
  assetInfo: () => {
    const def = actives[0]?.def ?? REGISTRY.find((d) => d.id === state.id);
    return { id: def.id, code: def.code ?? def.id, label: def.label, params: { ...paramsById[def.id] }, preset: matchedPresetName(def), phase: state.phase };
  },
  // Masuk/keluar Mode Edit: aset dibangun ulang (Mode Edit tanpa penggabungan mesh).
  onModeChange: () => {
    if (state.mode === 'Galeri' || state.mode === 'Dunia') state.mode = 'Satu aset';
    buildList();
    build({ reframe: false });
  },
});
await loadCustomPresets();
const restored = loadSession();
buildList();
build({ reframe: !restored?.cam });
if (restored?.cam && !isWorldMode()) restoreCamera(restored.cam);
if (restored && !state.play && actives.length && !isWorldMode()) {
  for (const { asset } of actives) asset.demo?.(state.phase);
  if (state.mode === 'Satu aset' && restored.joints) {
    const { asset } = actives[0];
    for (const [k, v] of Object.entries(restored.joints)) {
      if (asset.joints[k] && typeof v === 'number' && Number.isFinite(v)) asset.set(k, v);
    }
  }
  gui?.controllersRecursive().forEach((c) => c.updateDisplay());
  syncAnimUi(true);
}
state._lastPhase = state.phase;
sessionReady = true;
// Bila user menggeser mouse/sentuh saat Kamera Otomatis aktif di mode Adegan, beralih mulus ke Orbit Bebas.
controls.addEventListener('start', () => {
  if (isWorldMode() && state.worldScenario && state.worldAutoCamera) {
    state.worldAutoCamera = false;
    scenarioRunner?.setAutoCamera(false);
    gui?.controllersRecursive().forEach((c) => c.updateDisplay());
  }
});
controls.addEventListener('change', () => scheduleSave(250));
addEventListener('pagehide', saveSession);
addEventListener('beforeunload', saveSession);
tick();
// Frame pertama sudah tergambar: sembunyikan penanda "Memuat…"
document.getElementById('loading')?.classList.add('hide');

// Akses debug dari konsol browser: __viewer.state, __viewer.camera, dll.
window.__viewer = {
  state, camera, controls, scene, renderer, paramsById, frame, pickInfoAt, pickStackInfoAt, pickPanelText, clearSession,
  savePreset: (id, name, opts) => savePresetFor(id, name, opts),
  deletePreset: (id, name, opts) => deletePresetFor(id, name, opts),
  getCustomPresets: () => structuredClone(customPresets),
  get actives() { return actives; },
  get world() { return activeWorld; },
  get scenarioRunner() { return scenarioRunner; },
  editor: editorDebug,
  // Bangun ulang aset tertentu (dipakai untuk pemeriksaan otomatis)
  show(id, params = {}) {
    if (isEditing()) exitEdit({ rebuild: false });
    state.mode = 'Satu aset';
    state.id = id;
    Object.assign(paramsById[id], params);
    buildList();
    build();
  },
  applyPreset(id, presetName) {
    const def = REGISTRY.find((d) => d.id === id);
    const all = def ? mergedPresets(def) : null;
    if (!all?.[presetName]) return false;
    if (isEditing()) exitEdit({ rebuild: false });
    state.mode = 'Satu aset';
    state.id = id;
    Object.assign(paramsById[id], all[presetName]);
    buildList();
    build();
    return true;
  },
  // Muat Dunia Terminal (mode Jelajah Dunia) untuk pemeriksaan headless / konsol
  loadWorld(opts = {}) {
    if (isEditing()) exitEdit({ rebuild: false });
    if (opts.worldPreset) state.worldPreset = opts.worldPreset;
    if (opts.shipClass) state.worldShipClass = opts.shipClass;
    if (opts.cargoType) state.worldCargoType = opts.cargoType;
    if (typeof opts.cutawaySilo2 === 'boolean') state.worldCutawaySilo2 = opts.cutawaySilo2;
    state.mode = 'Dunia';
    state.worldScenario = null;
    state.play = opts.play ?? false;
    buildList();
    build({ reframe: true, forceWorldRebuild: Boolean(opts.forceRebuild) });
    renderFrame();
    return activeWorld;
  },
  // Muat Skenario Adegan ('unloading' | 'loading' | 'rainStop') pada Dunia Terminal
  loadScenario(scenarioId, opts = {}) {
    if (isEditing()) exitEdit({ rebuild: false });
    if (opts.worldPreset) state.worldPreset = opts.worldPreset;
    if (opts.shipClass) state.worldShipClass = opts.shipClass;
    if (opts.cargoType) state.worldCargoType = opts.cargoType;
    if (typeof opts.cutawaySilo2 === 'boolean') state.worldCutawaySilo2 = opts.cutawaySilo2;
    if (typeof opts.autoCamera === 'boolean') state.worldAutoCamera = opts.autoCamera;
    state.mode = 'Dunia';
    state.worldScenario = scenarioId;
    state.play = opts.play ?? false;
    buildList();
    build({ reframe: true, forceWorldRebuild: Boolean(opts.forceRebuild) });
    if (typeof opts.time === 'number' && Number.isFinite(opts.time)) {
      scenarioRunner?.setTime(opts.time, { applyCamera: state.worldAutoCamera });
      syncScenarioUi(true);
    }
    controls.update();
    renderFrame();
    return scenarioRunner?.getState() ?? null;
  },
  setScenarioTime(tSec, opts = {}) {
    if (!scenarioRunner) return null;
    state.play = false;
    const res = scenarioRunner.setTime(tSec, opts);
    syncScenarioUi(true);
    controls.update();
    renderFrame();
    return res;
  },
  renderScenarioFrame(tSec) {
    if (!scenarioRunner) return null;
    state.play = false;
    const res = scenarioRunner.setTime(tSec, { applyCamera: state.worldAutoCamera });
    syncScenarioUi(true);
    controls.update();
    renderFrame();
    return res;
  },
  jumpToChapter(idOrIndex) {
    if (!scenarioRunner) return null;
    const res = scenarioRunner.jumpToChapter(idOrIndex);
    syncScenarioUi(true);
    controls.update();
    renderFrame();
    return res;
  },
  applyQuickView(viewId) {
    const ok = applyWorldQuickView(viewId);
    renderFrame();
    return ok;
  },
  getWorldSummary() {
    return {
      mode: state.mode,
      worldPreset: state.worldPreset,
      shipClass: state.worldShipClass,
      cargoType: state.worldCargoType,
      cutawaySilo2: state.worldCutawaySilo2,
      assetKeys: activeWorld ? Object.keys(activeWorld.assets || {}) : [],
      scenarioState: scenarioRunner ? scenarioRunner.getState() : null,
    };
  },
  // Pose + kamera tertentu, lalu render satu frame (tanpa menunggu loop)
  pose(phase, cam, target) {
    state.play = false;
    state.autoRotate = false;
    state.phase = phase;
    for (const { asset } of actives) asset.demo?.(phase);
    if (cam) camera.position.set(...cam);
    if (target) controls.target.set(...target);
    controls.update();
    renderFrame();
  },
};
