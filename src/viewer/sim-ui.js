// UI Simulasi Lalu Lintas & Skenario Kapal untuk mode Dunia (§ rencana simulasi di blueprint.html).
// - Folder lil-gui: lalu lintas, kepadatan, kecepatan, seed, tombol skenario, Mode Pameran, mode kamera.
// - HUD HTML: timeline fase (klik = lompat maju), jam simulasi, penghitung, notifikasi, kartu kendaraan diikuti.
// - Kamera: Bebas (OrbitControls biasa) · Ikuti (klik kendaraan) · Sinematik (sudut dari sutradara).
import * as THREE from 'three';

// 👤 §160: laju lama "2×" terasa paling nyaman → dijadikan "1×" (normal) yang baru
const SPEEDS = { 'Jeda': 0, '1×': 2, '2×': 4, '4×': 8 };

// Pilihan user bertahan walau Dunia dibangun ulang (ganti preset / kelas kapal)
const simState = {
  traffic: true,
  density: 'Normal',
  speed: '1×',
  seed: 7,
  camMode: 'Bebas',
  exhibition: false,
};

export function setupSimUi({ camera, controls, renderer, refreshShadow, isBlocked = () => false, onChange = () => {} }) {
  let world = null;
  let sim = null;
  let follow = null; // agen yang diikuti
  const lastFollowPos = new THREE.Vector3();
  let cineHint = false; // sinematik diputus oleh user → tampilkan tombol "Lanjut"
  let shadowT = 0;
  let lastPhaseKey = '';
  let lastEventAt = 0;
  let hudT = 0;
  let guiCtrls = [];

  // ---------- HUD ----------
  const hud = document.createElement('div');
  hud.id = 'simHud';
  hud.innerHTML = `
    <div class="sim-bar ui-panel">
      <span class="sim-clock" title="jam simulasi (waktu dipadatkan)">--:--</span>
      <span class="sim-phase"></span>
      <div class="sim-chips"></div>
      <span class="sim-count"></span>
    </div>
    <div class="sim-toasts"></div>
    <button class="sim-cine ui-btn ui-panel" type="button" hidden>▶ Lanjut sinematik</button>`;
  document.body.appendChild(hud);
  const elClock = hud.querySelector('.sim-clock');
  const elPhase = hud.querySelector('.sim-phase');
  const elChips = hud.querySelector('.sim-chips');
  const elCount = hud.querySelector('.sim-count');
  const elToasts = hud.querySelector('.sim-toasts');
  const elCine = hud.querySelector('.sim-cine');
  elCine.addEventListener('click', () => setCamMode('Sinematik'));

  const card = document.createElement('div');
  card.id = 'simCard';
  card.className = 'ui-panel';
  card.hidden = true;
  document.body.appendChild(card);

  elChips.addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (b && sim) sim.director.jumpTo(Number(b.dataset.n));
  });

  function toast(text) {
    const d = document.createElement('div');
    d.className = 'sim-toast ui-panel';
    d.textContent = text;
    elToasts.prepend(d);
    while (elToasts.children.length > 3) elToasts.lastChild.remove();
    setTimeout(() => d.classList.add('out'), 4200);
    setTimeout(() => d.remove(), 4800);
  }

  // ---------- Kamera ----------
  function setCamMode(m) {
    simState.camMode = m;
    cineHint = false;
    elCine.hidden = true;
    if (m !== 'Ikuti') follow = null;
    if (m === 'Ikuti' && !follow) {
      // belum ada yang dipilih: ikuti truk pertama yang sedang bergerak
      const a = sim?.traffic.agents.find((x) => x.active && x.kind === 'truck' && x.veh.holder.visible);
      if (a) startFollow(a);
      else simState.camMode = 'Bebas';
    }
    guiCtrls.forEach((c) => c.updateDisplay());
    card.hidden = !follow;
  }

  function startFollow(a) {
    follow = a;
    simState.camMode = 'Ikuti';
    a.veh.holder.getWorldPosition(lastFollowPos);
    const off = camera.position.clone().sub(controls.target);
    const d = Math.min(Math.max(off.length(), 18), 45);
    off.setLength(d);
    if (off.y < d * 0.35) off.y = d * 0.45;
    controls.target.copy(lastFollowPos);
    camera.position.copy(lastFollowPos).add(off);
    controls.update();
    card.hidden = false;
    guiCtrls.forEach((c) => c.updateDisplay());
  }

  const _p = new THREE.Vector3();
  const _t = new THREE.Vector3();
  const _c = new THREE.Vector3();
  function updateCamera(dt) {
    if (simState.camMode === 'Ikuti') {
      if (!follow || !follow.active) {
        follow = null;
        card.hidden = true;
        simState.camMode = 'Bebas';
        guiCtrls.forEach((c) => c.updateDisplay());
        return;
      }
      follow.veh.holder.getWorldPosition(_p);
      _t.copy(_p).sub(lastFollowPos);
      camera.position.add(_t);
      controls.target.add(_t);
      lastFollowPos.copy(_p);
    } else if (simState.camMode === 'Sinematik' && sim) {
      const shot = sim.director.cameraShot(sim.time);
      _t.set(...shot.target);
      _c.copy(_t).add(_p.set(...shot.offset));
      const k = 1 - Math.exp(-dt * 0.9);
      controls.target.lerp(_t, k);
      camera.position.lerp(_c, k);
    }
  }

  // input user memutus sinematik (kamera bebas lagi) + tombol lanjut
  controls.addEventListener('start', () => {
    if (simState.camMode === 'Sinematik') {
      simState.camMode = 'Bebas';
      cineHint = true;
      elCine.hidden = !sim;
      guiCtrls.forEach((c) => c.updateDisplay());
    }
  });

  // klik kendaraan = ikuti
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;
  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, b: e.button }; });
  dom.addEventListener('pointerup', (e) => {
    if (!sim || !sim.traffic.enabled || !down || down.b !== 0 || isBlocked()) { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > (e.pointerType === 'touch' ? 10 : 4)) return;
    const r = dom.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const holders = sim.traffic.agents.filter((a) => a.active && a.veh.holder.visible).map((a) => a.veh.holder);
    const hit = ray.intersectObjects(holders, true)[0];
    const a = hit ? sim.traffic.pick(hit.object) : null;
    if (a) startFollow(a);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && follow) setCamMode('Bebas');
  });

  // ---------- HUD isi ----------
  function renderHud(force = false) {
    if (!sim) return;
    const st = sim.director.state();
    const key = `${st.scenario}|${st.phase}|${st.exhibition}`;
    if (force || key !== lastPhaseKey) {
      lastPhaseKey = key;
      elChips.innerHTML = st.scenario
        ? st.phases.map((p) => `<button type="button" data-n="${p.n}" class="sim-chip${p.n === st.phase ? ' on' : ''}${p.n < st.phase ? ' done' : ''}" title="${p.t}${p.n > st.phase ? ' — klik untuk lompat' : ''}">${p.n}</button>`).join('')
        : '';
      refreshShadow(); // kapal/tunda berpindah fase → perbarui bayangan statis
    }
    elClock.textContent = st.scenario ? st.clock : '—';
    elPhase.textContent = st.scenario ? `${st.scenario === 'A' ? 'Bongkar' : 'Muat RP'} · ${st.phaseName}` : st.phaseName;
    const s = sim.traffic.stats();
    elCount.textContent = sim.traffic.enabled
      ? `🚚 ${s.trucks} · antre ${s.queue} · layan ${s.servicing} · 🚓 ${s.patrols} · ${Math.round(s.tons)} t`
      : 'lalu lintas mati';
    // notifikasi baru
    for (const ev of sim.events) {
      if (ev.at > lastEventAt) {
        lastEventAt = ev.at;
        if (ev.type === 'phase') toast(ev.text);
      }
    }
    if (follow && follow.active) {
      const i = sim.traffic.info(follow);
      card.innerHTML = `<b>${i.label}</b>
        <div>${i.vehicle}</div>
        <div>${i.procedure}</div>
        <div class="sim-status">${i.status}</div>
        <div class="sim-num">${i.speedKmh.toFixed(0)} km/j${i.cargoT > 0.05 ? ` · muatan ${i.cargoT.toFixed(1)} t` : ''}</div>
        <button type="button" class="ui-btn" data-act="free">✕ Lepas</button>`;
    }
  }
  card.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="free"]')) setCamMode('Bebas');
  });

  // ---------- API ----------
  function attach(w, { traffic } = {}) {
    world = w;
    sim = w?.sim ?? null;
    follow = null;
    card.hidden = true;
    lastEventAt = performance.now();
    if (!sim) return;
    if (typeof traffic === 'boolean') simState.traffic = traffic;
    sim.traffic.setDensity(simState.density);
    if (sim.traffic.seed !== simState.seed) sim.traffic.setSeed(simState.seed);
    sim.traffic.setEnabled(simState.traffic);
    sim.setSpeed(SPEEDS[simState.speed]);
    sim.director.setExhibition(simState.exhibition);
    if (simState.camMode === 'Ikuti') simState.camMode = 'Bebas';
    document.body.classList.add('sim-on');
    renderHud(true);
    refreshShadow();
  }

  function detach() {
    world = null;
    sim = null;
    follow = null;
    card.hidden = true;
    elCine.hidden = true;
    document.body.classList.remove('sim-on');
  }

  function buildGui(gui, tf, t) {
    guiCtrls = [];
    if (!sim) return;
    const f = tf(gui.addFolder(''), 'truck', 'Simulasi', 'lalu lintas truk & patroli, skenario sandar kapal');
    const add = (c) => { guiCtrls.push(c); return c; };
    add(f.add(simState, 'traffic').name('Lalu Lintas').onChange((v) => {
      sim.traffic.setEnabled(v);
      if (!v) setCamMode(simState.camMode === 'Ikuti' ? 'Bebas' : simState.camMode);
      refreshShadow();
      onChange();
    }));
    add(f.add(simState, 'density', ['Sepi', 'Normal', 'Ramai']).name('Kepadatan').onChange((v) => sim.traffic.setDensity(v)));
    add(f.add(simState, 'speed', Object.keys(SPEEDS)).name('Kecepatan').onChange((v) => sim.setSpeed(SPEEDS[v])));
    add(f.add(simState, 'seed', 1, 999, 1).name('Seed Acak').onFinishChange((v) => sim.traffic.setSeed(v)));
    t(f.add({ r: () => {
      simState.seed = 1 + Math.floor(Math.random() * 998); // pilihan seed oleh user (bukan geometri)
      sim.traffic.setSeed(simState.seed);
      guiCtrls.forEach((c) => c.updateDisplay());
    } }, 'r'), 'dice', 'acak ulang', 'ulang lalu lintas dengan seed baru');
    t(f.add({ a: () => { sim.director.start('A'); renderHud(true); } }, 'a'), 'anchor', 'Kapal + Bongkar', 'skenario A: pilot & tunda sandarkan kapal di Dermaga Utama, lalu bongkar ke hopper (truk R1/R2)');
    t(f.add({ b: () => { sim.director.start('B'); renderHud(true); } }, 'b'), 'ship', 'Kapal + Muat RP', 'skenario B: kapal sandar di Dermaga Timur, truk curah bongkar di Receiving Pit → shiploader');
    t(f.add({ fin: () => sim.director.finish() }, 'fin'), 'flag', 'Selesaikan & Berangkat', 'akhiri bongkar/muat: lepas tali, tunda bantu, kapal berangkat');
    t(f.add({ stop: () => { sim.director.stop(); renderHud(true); refreshShadow(); } }, 'stop'), 'x', 'Hentikan', 'hentikan skenario & kembalikan kapal ke posisi preset');
    add(f.add(simState, 'exhibition').name('Mode Pameran').onChange((v) => {
      sim.director.setExhibition(v);
      if (v) setCamMode('Sinematik');
      renderHud(true);
    }));
    add(f.add(simState, 'camMode', ['Bebas', 'Ikuti', 'Sinematik']).name('Kamera').onChange((v) => setCamMode(v)));
  }

  function update(dt) {
    if (!sim) return;
    sim.update(dt);
    updateCamera(dt);
    // Bayangan ikut benda bergerak (kapal, tunda, truk, alat) tiap frame selama simulasi berjalan → tidak patah-patah.
    // Diukur S160: perbarui peta bayangan 4096 tiap frame hanya +0,3–1 ms/frame (WebGPU). Saat Jeda/diam tetap beku (hemat).
    const s = sim.director.state();
    const moving = sim.speed > 0 && (s.scenario || s.sailing || sim.traffic?.enabled || sim.director._equip?.busy?.());
    if (moving) refreshShadow();
    else if (shadowT > 0) { shadowT = 0; refreshShadow(); } // satu kali lagi setelah berhenti agar posisi akhir tepat
    if (moving) shadowT = 1;
    hudT += dt;
    if (hudT > 0.25) { hudT = 0; renderHud(); }
  }

  return {
    attach,
    detach,
    buildGui,
    update,
    get sim() { return sim; },
    get state() { return { ...simState, following: follow?.label ?? null }; },
    follow: (a) => (a ? startFollow(a) : setCamMode('Bebas')),
    setCamMode,
  };
}
