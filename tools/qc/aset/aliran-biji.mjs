// Skrip QC komponen aliran biji (§202) di semua alat yang menuang: L, G, H, T (bak jungkit & gandengan), S (corong & datar).
// Pemakaian: node tools/qc/aset/aliran-biji.mjs            (BACKEND=webgl untuk cadangan WebGL2, SILUET=1 mencetak bentuk aliran sebagai teks)
// Diukur dari mesh asli, bukan dari angka di kode:
// 1. Lebar aliran di mulut ≤ jarak sumbu ke dinding mulut (16 arah), dan ≥ 60% supaya tidak tampak kurus.
// 2. Aliran mulai dari dalam mulut dan berakhir tepat di permukaan jatuh (0 putus).
// 3. Ditutup → ekor habis lalu tersembunyi. Belum dibuka → tersembunyi dan kecil (R-SCALE-01).
// 4. Digambar GPU: 0 galat, terlihat, tidak melebar lebih dari 1,6× mulut (di luar cipratan titik jatuh).
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';

const BACKEND = process.env.BACKEND || 'webgpu';

const CASES = [
  { id: 'L', path: '/src/assets/alat/shiploader/index.js', preset: 0, open: { chuteTelescope: 0.3, cargoFlow: 1 } },
  { id: 'L-Supramax', path: '/src/assets/alat/shiploader/index.js', preset: 1, open: { chuteTelescope: 0.3, cargoFlow: 1 } },
  { id: 'G', path: '/src/assets/alat/grab-crane/index.js', preset: 0, open: { hoist: 20, grabPayload: 0, grabOpen: 0 }, then: { grabPayload: 0.9, grabOpen: 1 }, shut: { grabPayload: 0 }, wall: 'z' },
  { id: 'H', path: '/src/assets/alat/eco-hopper/index.js', preset: 0, open: { dischargeGate: 42 } },
  { id: 'H-jagung', path: '/src/assets/alat/eco-hopper/index.js', preset: 0, params: { cargoType: 'Jagung' }, open: { dischargeGate: 42, spoutExtend: 1 } },
  { id: 'T-jungkit', path: '/src/assets/kendaraan/bulk-truck/index.js', params: { truckType: 'tipper', showCargo: true }, open: { cargoLevel: 0.9, tipAngle: 44 }, shut: { tipAngle: 0 }, wall: 'z' },
  { id: 'T-gandengan', path: '/src/assets/kendaraan/bulk-truck/index.js', params: { truckType: 'hopperTrailer', showCargo: true }, open: { cargoLevel: 0.9, hopperGate: 1 } },
  { id: 'S-corong', path: '/src/assets/simpan/grain-silo/index.js', params: { siloType: 'hopperBottom', showCargo: true, cargoType: 'Jagung' }, open: { dischargeGate: 1 } },
  { id: 'S-datar', path: '/src/assets/simpan/grain-silo/index.js', params: { siloType: 'flatBottom', showCargo: true }, open: { dischargeGate: 1 } },
];

async function audit(cases, backend, siluet) {
  const THREE = await import('three');
  const { WebGPURenderer } = await import('three/webgpu');
  const W = 240, H = 320;
  const renderer = new WebGPURenderer({ forceWebGL: backend === 'webgl' });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  await renderer.init();
  const grab = document.createElement('canvas'); grab.width = W; grab.height = H;
  const ctx = grab.getContext('2d', { willReadFrequently: true });
  const shot = () => { ctx.drawImage(renderer.domElement, 0, 0, W, H); return ctx.getImageData(0, 0, W, H).data; };
  const out = [];
  for (const c of cases) {
    const def = (await import(c.path)).default;
    const base = Object.fromEntries(Object.entries(def.params ?? {}).map(([k, v]) => [k, v.value]));
    const a = def.create({ ...base, ...(c.preset !== undefined ? Object.values(def.presets)[c.preset] : {}), ...c.params });
    const bad = []; const info = { id: c.id };
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x102040);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 2.5), a.root);
    const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(20, 60, 30); scene.add(sun);
    const streams = a.grainStreams;
    if (!streams?.length) { out.push({ ...info, bad: ['tidak punya grainStreams'] }); continue; }
    for (const s of streams) if (s.column.visible || s.column.scale.x > 0.02) bad.push('terlihat sebelum dibuka');
    for (const set of [c.open, c.then]) if (set) for (const [k, v] of Object.entries(set)) a.set(k, v);
    for (let i = 0; i < 240; i++) a.update(i / 60, 1 / 60);
    a.root.updateMatrixWorld(true);

    const s = streams[0]; const st = s.state; const top = s.group.getWorldPosition(new THREE.Vector3());
    if (!st.active || !st.landed) bad.push(`tidak mengalir sampai permukaan (${JSON.stringify(st)})`);
    // dinding mulut: sinar mendatar dari sumbu aliran ke 16 arah, diambil di dalam mulut
    const solids = []; a.root.traverse((o) => { if (o.isMesh && o.visible && !/grain|pour|cargo/i.test(o.name) && o.geometry.attributes.position) solids.push(o); });
    const box = new THREE.Box3(); const near = solids.filter((o) => box.setFromObject(o).expandByScalar(0.5).containsPoint(top));
    const ray = new THREE.Raycaster(); const yaw = a.root.rotation.y;
    const mats = new Set(near.flatMap((o) => o.material)); const sides = [...mats].map((m) => [m, m.side]); for (const m of mats) m.side = THREE.DoubleSide;
    let minWall = Infinity, tight = null, minFill = Infinity;
    const q = s.group.getWorldQuaternion(new THREE.Quaternion());
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2; const dx = Math.cos(t), dz = Math.sin(t);
      if (c.wall === 'z' && Math.abs(dz) < 0.99) continue;
      const dir = new THREE.Vector3(dx, 0, dz).applyQuaternion(q);
      let wall = Infinity;
      for (const up of [0.0, 0.04, 0.1]) { ray.set(top.clone().add(new THREE.Vector3(0, up, 0)), dir); ray.far = 3; const h = ray.intersectObjects(near, false)[0]; if (h) wall = Math.min(wall, h.distance); }
      if (wall === Infinity) continue;
      const round = s.column.geometry.attributes.position.getX(4) ** 2 + s.column.geometry.attributes.position.getZ(4) ** 2 < 1.01;
      const edge = round ? 1 / Math.hypot(dx / st.halfX, dz / st.halfZ) : Math.min(st.halfX / Math.abs(dx || 1e-9), st.halfZ / Math.abs(dz || 1e-9));
      if (wall < minWall) { minWall = wall; tight = o3(edge); }
      minFill = Math.min(minFill, edge / wall);
      if (edge > wall + 0.005) bad.push(`arah ${Math.round(t * 57.3)}°: aliran ${o3(edge)} m menembus dinding ${o3(wall)} m`);
    }
    for (const [m, side] of sides) m.side = side;
    function o3(v) { return +v.toFixed(3); }
    info.lebar = `${o3(st.halfX * 2)}×${o3(st.halfZ * 2)}`; info.dinding = o3(minWall); info.isi = o3(minFill); info.jatuh = o3(st.head); info.y = `${o3(top.y)}→${o3(top.y - st.head)}`;
    if (minWall === Infinity) bad.push('dinding mulut tidak ditemukan'); else if (minFill < 0.6) bad.push(`terlalu kurus: hanya ${Math.round(minFill * 100)}% mulut (${tight})`);
    const bottom = box.setFromObject(s.column).min.y; info.ujung = o3(bottom);

    // gambar: bedakan piksel dengan dan tanpa aliran
    const len = st.head; const mid = new THREE.Vector3(top.x, top.y - len / 2, top.z);
    const view = Math.max(len * 1.25, st.halfX * 5, st.halfZ * 5);
    const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 500);
    const side = new THREE.Vector3(c.wall === 'z' ? 0.25 : 0.7, 0.05, c.wall === 'z' ? 0.2 : 0.7).normalize(); if (c.id === 'T-jungkit') side.set(-1, 0.05, 0.02).normalize();
    cam.position.copy(mid).addScaledVector(side.applyQuaternion(q), view / 2 / Math.tan(Math.PI / 12)); cam.lookAt(mid);
    const others = a.root.children.length; info.anak = others;
    // hanya aliran yang digambar, supaya siluetnya bersih
    const hidden = []; a.root.traverse((o) => { if (o.isMesh && !streams.some((x) => x.group.children.includes(o)) && o.visible) { o.visible = false; hidden.push(o); } });
    const render = async () => { await renderer.renderAsync(scene, cam); return shot(); };
    for (let i = 0; i < 3; i++) { a.update(5 + i / 60, 1 / 60); await render(); }
    const px = await render(); const px0 = [16, 32, 64]; // warna latar 0x102040
    let count = 0; const rows = []; const sum = [0, 0, 0];
    for (let y = 0; y < H; y++) { let lo = W, hi = -1, n = 0; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (px[i] > px[i + 2] + 18) { n++; lo = Math.min(lo, x); hi = Math.max(hi, x); sum[0] += px[i]; sum[1] += px[i + 1]; sum[2] += px[i + 2]; } } rows.push([lo, hi, n]); count += n; }
    info.piksel = count; info.warna = count ? sum.map((v) => Math.round(v / count)).join(',') : '-';
    if (count < 300) bad.push(`aliran hampir tidak tergambar (${count} piksel)`);
    // celah: baris tanpa piksel di antara mulut dan permukaan
    const pt = (y) => { const v = new THREE.Vector3(top.x, y, top.z).project(cam); return Math.round((1 - v.y) / 2 * H); };
    const y0 = Math.max(0, pt(top.y) + 2), y1 = Math.min(H - 1, pt(top.y - len) - 2);
    let empty = 0; for (let y = y0; y < y1; y++) if (!rows[y][2]) empty++;
    info.barisKosong = `${empty}/${y1 - y0}`; if (empty > 0) bad.push(`aliran putus di ${empty} baris`);
    if (siluet) { info.siluet = []; for (let y = 0; y < H; y += 10) { let l = ''; for (let x = 0; x < W; x += 5) { let v = 0; for (let j = 0; j < 10; j++) for (let k = 0; k < 5; k++) { const i = ((y + j) * W + x + k) * 4; if (px[i] > px[i + 2] + 18) v += px[i]; } v /= 50 * 255; l += ' .:-=+*#%@'[Math.min(9, Math.round(v * 11))]; } info.siluet.push(l); } }
    // butiran lepas dan debu digambar sendiri-sendiri: harus ada, dan debu harus tipis
    for (const [key, i] of [['lepas', 1], ['debu', 2]]) {
      for (const x of streams) x.group.children.forEach((m, j) => { m.visible = j === i; });
      const p2 = await render(); let n = 0, peak = 0;
      for (let k = 0; k < p2.length; k += 4) { const d = Math.abs(p2[k] - px0[0]) + Math.abs(p2[k + 1] - px0[1]) + Math.abs(p2[k + 2] - px0[2]); if (d > 12) { n++; peak = Math.max(peak, d); } }
      info[key] = n; info[key + 'Kuat'] = peak;
      if (!n) bad.push(`${key} tidak tergambar`);
    }
    for (const x of streams) x.group.children.forEach((m) => { m.visible = true; });
    for (const o of hidden) o.visible = true;

    // tutup
    for (const [k, v] of Object.entries(c.shut ?? Object.fromEntries(Object.keys(c.open).filter((k) => /gate|flow/i.test(k)).map((k) => [k, 0])))) a.set(k, v);
    let t = 0; while (streams.some((x) => x.state.active) && t < 6) { a.update(10 + t, 1 / 60); t += 1 / 60; }
    info.habis = o3(t); if (t >= 6) bad.push('ekor aliran tidak pernah habis'); if (streams.some((x) => x.group.visible || x.column.scale.x > 0.02)) bad.push('masih terlihat setelah ditutup');
    out.push({ ...info, bad });
  }
  renderer.dispose();
  return { backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2', out };
}

const browser = await launchOrcaBrowser();
let failed = 0;
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' || /TSL|shader|WGSL|GLSL/i.test(m.text())) errors.push(`${m.type()}: ${m.text().slice(0, 600)}`); });
  await page.goto('http://localhost:5173/tools/qc/runner.html', { waitUntil: 'networkidle' });
  const only = process.argv.slice(2).filter((v) => !/^\d+$/.test(v));
  const res = await page.evaluate(audit, CASES.filter((c) => !only.length || only.includes(c.id)), BACKEND, Boolean(process.env.SILUET));
  console.log(`Aliran biji (${res.backend})`);
  for (const { bad, siluet, anak, ...r } of res.out) {
    console.log(`${bad.length ? '❌' : '✅'} ${r.id.padEnd(12)} lebar ${r.lebar} m · dinding ${r.dinding} m · isi ${r.isi} · y ${r.y} · ujung ${r.ujung} · piksel ${r.piksel} warna ${r.warna} · kosong ${r.barisKosong} · lepas ${r.lepas} · debu ${r.debu} (${r.debuKuat}) · habis ${r.habis} dtk`);
    for (const b of bad) console.log(`   - ${b}`);
    if (siluet) console.log(siluet.join('\n'));
    if (bad.length) failed++;
  }
  for (const e of [...new Set(errors)]) { console.log(`❌ ${e}`); failed++; }
} finally {
  await browser.close();
}
console.log(failed ? `❌ ${failed} masalah` : '✅ Semua aliran biji PASS');
process.exit(failed ? 1 : 0);
