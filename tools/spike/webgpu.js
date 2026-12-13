// Spike Tahap A.2: uji coba Three.js terbaru (0.187) + WebGPURenderer + TSL
// Terpisah dari index.html / src/viewer.js agar viewer WebGL utama tidak terganggu.
import * as THREE from 'three';
import { WebGPURenderer, MeshStandardNodeMaterial } from 'three/webgpu';
import { Fn, instancedArray, instanceIndex, positionLocal, color, float, vec3, sin, uniform } from 'three/tsl';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import GUI from 'lil-gui';
import { setupQc, onBuild, updateQc, pickInfoAt, pickPanelText, tipOn, ic } from '../../src/viewer/qc.js';

import container from '../../src/assets/muatan/container/index.js';
import bollard from '../../src/assets/tambat/bollard/index.js';
import fender from '../../src/assets/tambat/fender/index.js';
import quay from '../../src/assets/infrastruktur/quay/index.js';
import breakwater from '../../src/assets/infrastruktur/breakwater/index.js';

const REGISTRY = [container, bollard, fender, quay, breakwater];
const qs = new URLSearchParams(location.search);
const forceWebGL = qs.get('forceWebGL') === '1';

const app = document.getElementById('app');
const badge = document.getElementById('backendBadge');

// ---------- PRNG deterministik (mulberry32) ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Renderer, scene, cahaya ----------
const t0 = performance.now();
const renderer = new WebGPURenderer({ antialias: true, forceWebGL });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

await renderer.init();
const initMs = performance.now() - t0;

const isWebGPU = Boolean(renderer.backend?.isWebGPUBackend);
const backendName = isWebGPU ? 'WebGPU' : (renderer.backend?.isWebGLBackend ? 'WebGL2 (fallback)' : 'Tidak dikenal');

let adapterInfo = null;
if (isWebGPU && navigator.gpu) {
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (adapter?.info) {
      adapterInfo = {
        vendor: adapter.info.vendor || '',
        architecture: adapter.info.architecture || '',
        device: adapter.info.device || '',
        description: adapter.info.description || '',
      };
    }
  } catch { /* abaikan */ }
}

badge.textContent = `Three r${THREE.REVISION} · ${backendName}${adapterInfo?.description ? ` (${adapterInfo.description})` : ''}`;
badge.classList.add(isWebGPU ? 'gpu' : 'gl');

const scene = new THREE.Scene();
const SKY = new THREE.Color(0xcfe1ec);
scene.background = SKY;
scene.fog = new THREE.Fog(SKY, 80, 400);

// Uji PMREMGenerator + RoomEnvironment di WebGPURenderer
const tPmrem = performance.now();
const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.35;
const pmremMs = performance.now() - tPmrem;

const hemi = new THREE.HemisphereLight(0xe3f0ff, 0x9c8f7c, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3e0, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); // disamakan dengan src/viewer.js agar uji banding adil
sun.shadow.radius = 4;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(400, 96),
  new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.autoRotateSpeed = 0.6;

// ---------- State ----------
const state = {
  id: REGISTRY[0].id,
  mode: 'Satu aset',
  play: true,
  speed: 1,
  phase: 0,
  autoRotate: false,
  dockHidden: false,
  wireframe: false,
  pivots: false,
  sockets: false,
};
const paramsById = Object.fromEntries(
  REGISTRY.map((d) => [d.id, Object.fromEntries(Object.entries(d.params).map(([k, v]) => [k, v.value]))])
);

let actives = [];
let tslDemo = null;

function clearScene() {
  for (const { asset } of actives) {
    scene.remove(asset.root);
    asset.dispose();
  }
  actives = [];
  if (tslDemo) {
    scene.remove(tslDemo.group);
    tslDemo.dispose();
    tslDemo = null;
  }
}

// ---------- Demo TSL + Compute Shader (simulasi 10.000 butir curah sederhana) ----------
// ❓ asumsi: uji kecil 10.000 partikel jatuh melingkar untuk membuktikan TSL material & GPU compute berjalan
function createTslBulkTest(count = 10000) {
  const group = new THREE.Group();
  group.name = 'spikeTslCurah';

  const rand = mulberry32(20261207);
  const posArr = new Float32Array(count * 3);
  const velArr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(rand()) * 2.4;
    const a = rand() * Math.PI * 2;
    posArr[i * 3 + 0] = Math.cos(a) * r;
    posArr[i * 3 + 1] = 0.3 + rand() * 5.0;
    posArr[i * 3 + 2] = Math.sin(a) * r;
    velArr[i * 3 + 0] = (rand() - 0.5) * 0.4;
    velArr[i * 3 + 1] = -(1.2 + rand() * 1.8);
    velArr[i * 3 + 2] = (rand() - 0.5) * 0.4;
  }

  const posBuf = instancedArray(posArr, 'vec3');
  const velBuf = instancedArray(velArr, 'vec3');
  const uDt = uniform(1 / 60);
  const uPhase = uniform(0);

  let computeNode = null;
  if (isWebGPU) {
    const updateFn = Fn(() => {
      const p = posBuf.element(instanceIndex);
      const v = velBuf.element(instanceIndex);
      p.addAssign(v.mul(uDt));
      // Bila jatuh di bawah y = 0.15, kembalikan ke atas (corong sederhana)
      p.y.assign(p.y.lessThan(0.15).select(float(5.2), p.y));
    });
    computeNode = updateFn().compute(count);
  }

  const geo = new THREE.IcosahedronGeometry(0.045, 0);
  const mat = new MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0.05 });
  const baseA = color(0x6e5a44);
  const baseB = color(0x9c8263);
  // TSL: variasi warna per-butir + posisi dari storage buffer
  const shade = sin(float(instanceIndex).mul(12.9898).add(uPhase)).mul(0.5).add(0.5);
  mat.colorNode = baseA.mix(baseB, shade);
  mat.positionNode = positionLocal.add(posBuf.toAttribute());

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'butirCurahTSL';
  mesh.frustumCulled = false;
  // Set matriks identitas tanpa updateMatrix berulang (cepat untuk 100k-500k partikel)
  const idMat = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, idMat);
  }
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);

  // Landasan uji (material TSL procedural tanpa GLSL)
  const padGeo = new THREE.CylinderGeometry(3.2, 3.4, 0.2, 32);
  const padMat = new MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0.0 });
  padMat.colorNode = color(0x9c968b);
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.y = 0.05;
  pad.receiveShadow = true;
  group.add(pad);

  return {
    group,
    count,
    computeNode,
    uDt,
    uPhase,
    async step(dt = 1 / 60) {
      uDt.value = dt;
      uPhase.value += dt;
      if (computeNode) renderer.compute(computeNode);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      padGeo.dispose();
      padMat.dispose();
    },
  };
}

function sceneBox() {
  if (tslDemo) {
    return new THREE.Box3(new THREE.Vector3(-3.5, 0, -3.5), new THREE.Vector3(3.5, 5.5, 3.5));
  }
  const box = new THREE.Box3();
  for (const { asset } of actives) box.expandByObject(asset.root);
  return box;
}

const dockWidth = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-w')) || 248;
const panelPx = () => (state.dockHidden ? 0 : dockWidth());
let viewShift = null;

function applyViewShift(px) {
  viewShift = px;
  if (px < 0.5) camera.clearViewOffset();
  else camera.setViewOffset(innerWidth, innerHeight, px / 2, 0, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}

function fitDist(r, pad = 1.25) {
  const tanV = Math.tan((camera.fov * Math.PI) / 360);
  const visW = Math.max(200, innerWidth - panelPx());
  const tanH = tanV * (visW / innerHeight);
  return Math.max(r / tanV, r / tanH) * pad;
}

function frame() {
  const f = state.mode === 'Satu aset' && actives[0]?.asset.focus;
  const box = !f ? sceneBox() : f.isBox3 ? f.clone() : new THREE.Box3().setFromObject(f).expandByScalar(0.6);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const r = Math.max(size.x, size.y * 1.4, size.z) * 0.5;
  const dist = fitDist(r, 1.15);
  const dir = new THREE.Vector3(1, 0.55, 1.1).normalize();
  center.y = Math.max(center.y, Math.min(box.max.y * 0.5, 2));
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(dir, dist);
  camera.near = Math.max(0.05, dist / 200);
  camera.far = dist * 20;
  camera.updateProjectionMatrix();
  scene.fog.near = dist * 2;
  scene.fog.far = dist * 8;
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
}

function build({ reframe = true, particleCount = 10000 } = {}) {
  clearScene();
  if (state.mode === 'TSL') {
    tslDemo = createTslBulkTest(particleCount);
    scene.add(tslDemo.group);
    ground.visible = true;
  } else if (state.mode === 'Galeri') {
    let x = 0;
    const defs = REGISTRY.filter((d) => !['quay', 'breakwater'].includes(d.id));
    for (const def of defs) {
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
  fitShadow();
  if (reframe) frame();
  buildGui();
  onBuild();
}

const list = document.getElementById('list');
function buildList() {
  list.innerHTML = '';
  for (const def of REGISTRY) {
    const b = document.createElement('button');
    b.innerHTML = `${ic(def.icon ?? 'cube')}<span>${def.label}</span>`;
    b.className = `ui-btn${state.mode === 'Satu aset' && state.id === def.id ? ' on' : ''}`;
    b.onclick = () => {
      state.id = def.id;
      state.mode = 'Satu aset';
      state.phase = 0;
      buildList();
      build();
    };
    list.appendChild(b);
  }
  list.insertAdjacentHTML('beforeend', '<span class="ui-sep" style="height:1px;width:auto;margin:3px 4px"></span>');
  for (const [mode, icon, label] of [
    ['Galeri', 'layout-grid', 'Galeri'],
    ['TSL', 'sparkles', 'TSL 10k'],
  ]) {
    const g = document.createElement('button');
    g.innerHTML = `${ic(icon)}<span>${label}</span>`;
    g.className = `ui-btn${state.mode === mode ? ' on' : ''}`;
    g.onclick = () => {
      state.mode = mode;
      buildList();
      build();
    };
    list.appendChild(g);
  }
}

let gui;
function buildGui() {
  if (gui) gui.destroy();
  gui = new GUI({ title: 'Spike WebGPU' });
  const fd = gui.addFolder('Demo');
  fd.add(state, 'play').listen();
  fd.add(state, 'phase', 0, 1, 0.01).listen();
  const fv = gui.addFolder('Tampilan');
  fv.add({ reset: frame }, 'reset');
}

// ---------- Loop ----------
let lastNow = performance.now();
let autoLoop = true;

async function renderOneFrame(dt = 1 / 60) {
  const shiftTarget = panelPx();
  if (viewShift !== shiftTarget) applyViewShift(shiftTarget);
  if (tslDemo) {
    await tslDemo.step(dt);
  } else if (state.mode === 'Galeri') {
    for (const a of actives) {
      if (state.play) a.phase = ((a.phase ?? 0) + (dt * state.speed) / a.asset.demoDuration) % 1;
      a.asset.demo?.(state.play ? a.phase : state.phase);
      a.asset.update(performance.now() * 0.001, dt);
    }
  } else if (actives.length) {
    const { asset } = actives[0];
    if (state.play) state.phase = (state.phase + (dt * state.speed) / asset.demoDuration) % 1;
    asset.demo?.(state.phase);
    asset.update(performance.now() * 0.001, dt);
  }
  updateQc();
  controls.update();
  renderer.render(scene, camera);
}

let rafBusy = false;
function tick(now) {
  requestAnimationFrame(tick);
  if (!autoLoop || rafBusy) return;
  rafBusy = true;
  const dt = Math.min((now - lastNow) / 1000, 0.1);
  lastNow = now;
  renderOneFrame(dt).finally(() => {
    rafBusy = false;
  });
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  applyViewShift(panelPx());
});

setupQc({ renderer, camera, controls, scene, state, getActives: () => actives, fitDist });
buildList();
build();
await renderOneFrame(0.016);
document.getElementById('loading')?.classList.add('hide');
requestAnimationFrame(tick);

function countStats() {
  let tris = 0, meshes = 0, instances = 0;
  const roots = tslDemo ? [tslDemo.group] : actives.map((a) => a.asset.root);
  for (const r of roots) {
    r.traverse((o) => {
      if (!o.isMesh || o.name.startsWith('penanda:')) return;
      meshes++;
      const g = o.geometry;
      const per = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const n = o.isInstancedMesh ? o.count : 1;
      if (o.isInstancedMesh) instances += n;
      tris += per * n;
    });
  }
  return { meshes, instances, tris: Math.round(tris) };
}

// ---------- API Uji Otomatis ----------
window.__spike = {
  info: {
    threeVersion: THREE.REVISION,
    backend: backendName,
    isWebGPU,
    adapterInfo,
    initMs: Number(initMs.toFixed(1)),
    pmremMs: Number(pmremMs.toFixed(1)),
  },
  async benchmarkAsset(id, frames = 120) {
    autoLoop = false;
    while (rafBusy) await new Promise((r) => setTimeout(r, 10));
    state.play = false;
    state.phase = 0.25;
    if (id === 'Galeri' || id === 'TSL') {
      state.mode = id;
    } else {
      state.mode = 'Satu aset';
      state.id = id;
    }
    buildList();
    const tBuild = performance.now();
    build({ reframe: true });
    const buildMs = performance.now() - tBuild;

    const gpuDevice = renderer.backend?.device;
    const glCtx = renderer.backend?.gl;
    const syncGpu = async () => {
      if (gpuDevice?.queue?.onSubmittedWorkDone) await gpuDevice.queue.onSubmittedWorkDone();
      else if (glCtx?.finish) glCtx.finish();
    };

    // Warmup 10 frame (kompilasi pipeline/shader + stabilisasi boost GPU)
    const tWarm = performance.now();
    for (let i = 0; i < 10; i++) await renderOneFrame(1 / 60);
    await syncGpu();
    const warmupMs = performance.now() - tWarm;

    // Hitung draw call untuk tepat 1 frame (tidak kumulatif)
    const readCalls = () => renderer.info?.render?.drawCalls ?? renderer.info?.render?.calls ?? 0;
    if (typeof renderer.info?.reset === 'function') renderer.info.reset();
    const callsBefore = readCalls();
    await renderOneFrame(1 / 60);
    const callsAfter = readCalls();
    const callsPerFrame = callsAfter >= callsBefore ? (callsAfter - callsBefore) : callsAfter;
    await syncGpu();

    // Ukur batch N frame tanpa jeda sync di tengah (menghindari stall pipeline yang tak sebanding)
    const tStart = performance.now();
    for (let i = 0; i < frames; i++) {
      state.phase = (i / frames);
      await renderOneFrame(1 / 60);
    }
    const submitTotalMs = performance.now() - tStart;
    await syncGpu();
    const batchTotalMs = performance.now() - tStart;

    const submitAvgMs = submitTotalMs / frames;
    const batchAvgMs = batchTotalMs / frames;
    const fps = batchAvgMs > 0 ? 1000 / batchAvgMs : 0;
    const stats = countStats();
    return {
      id,
      frames,
      ...stats,
      buildMs: Number(buildMs.toFixed(1)),
      warmupMs: Number(warmupMs.toFixed(1)),
      submitAvgMs: Number(submitAvgMs.toFixed(3)),
      batchAvgMs: Number(batchAvgMs.toFixed(3)),
      fps: Number(fps.toFixed(1)),
      calls: callsPerFrame,
    };
  },
  async benchmarkParticles(count = 100000, frames = 120) {
    autoLoop = false;
    while (rafBusy) await new Promise((r) => setTimeout(r, 10));
    state.play = false;
    state.mode = 'TSL';
    buildList();
    const tBuild = performance.now();
    build({ reframe: true, particleCount: count });
    const buildMs = performance.now() - tBuild;

    const gpuDevice = renderer.backend?.device;
    const glCtx = renderer.backend?.gl;
    const syncGpu = async () => {
      if (gpuDevice?.queue?.onSubmittedWorkDone) await gpuDevice.queue.onSubmittedWorkDone();
      else if (glCtx?.finish) glCtx.finish();
    };

    const tWarm = performance.now();
    for (let i = 0; i < 10; i++) await renderOneFrame(1 / 60);
    await syncGpu();
    const warmupMs = performance.now() - tWarm;

    const readCalls = () => renderer.info?.render?.drawCalls ?? renderer.info?.render?.calls ?? 0;
    if (typeof renderer.info?.reset === 'function') renderer.info.reset();
    const callsBefore = readCalls();
    await renderOneFrame(1 / 60);
    const callsAfter = readCalls();
    const callsPerFrame = callsAfter >= callsBefore ? (callsAfter - callsBefore) : callsAfter;
    await syncGpu();

    const tStart = performance.now();
    for (let i = 0; i < frames; i++) {
      await renderOneFrame(1 / 60);
    }
    const submitTotalMs = performance.now() - tStart;
    await syncGpu();
    const batchTotalMs = performance.now() - tStart;

    const submitAvgMs = submitTotalMs / frames;
    const batchAvgMs = batchTotalMs / frames;
    const fps = batchAvgMs > 0 ? 1000 / batchAvgMs : 0;
    const stats = countStats();
    return {
      id: `TSL:${count}`,
      count,
      frames,
      ...stats,
      buildMs: Number(buildMs.toFixed(1)),
      warmupMs: Number(warmupMs.toFixed(1)),
      submitAvgMs: Number(submitAvgMs.toFixed(3)),
      batchAvgMs: Number(batchAvgMs.toFixed(3)),
      fps: Number(fps.toFixed(1)),
      calls: callsPerFrame,
    };
  },
  async testDataUrl() {
    autoLoop = false;
    while (rafBusy) await new Promise((r) => setTimeout(r, 10));
    await renderOneFrame(1 / 60);
    const url = renderer.domElement.toDataURL('image/png');
    return { ok: url.startsWith('data:image/png;base64,'), bytes: url.length, prefix: url.slice(0, 32) };
  },
};
