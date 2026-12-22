// Cek sapuan badan kendaraan simulasi terhadap rintangan (trotoar, kanstin, median, bangunan, properti).
// 1) peta grid 0,25 m dari segitiga dunia di pita tinggi (Y_DECK+0,12 .. +3,2 m)
// 2) panggang semua rute (truk, ATRET, patroli, staf) lalu uji isi badan + trailer tiap 1 m
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';
const preset = process.argv[2] || 'P1';
const browser = await launchOrcaBrowser({ port: 5173 });
try {
  const page = await browser.newPage({ url: `${browser.baseUrl}/studio/index.html` });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (let i = 0; i < 140; i++) { let ok = false; try { ok = await page.evaluate(() => Boolean(window.__viewer)); } catch {} if (ok) break; await page.waitForTimeout(250); }
  const groups = await page.evaluate((preset) => {
    const v = window.__viewer; v.loadWorld({ layoutPreset: preset, play: false });
    const w = v.world; w.root.updateMatrixWorld(true);
    const G = { x0: -262, z0: -242, cell: 0.25, nx: 2260, nz: 2200 };
    G.data = new Uint8Array(G.nx * G.nz);
    G.who = new Map();
    window.__grid = G;
    return w.root.children.map((c) => c.name);
  }, preset);
  for (const gName of groups) {
    const res = await page.evaluate(async (gName) => {
      const THREE = await import('three');
      const v = window.__viewer; const w = v.world; const G = window.__grid;
      const YD = 3.5, LO = YD + 0.12, HI = YD + 3.2;
      const grp = w.root.children.find((c) => c.name === gName);
      if (!grp || /^(dunia:perairan|penanda:|sim:)/.test(gName)) return { gName, skipped: true };
      const exName = /^(buildingFootSlab|doorRamp|interiorWarehouseFloor|interiorSafetyLine|guideRail|loadCell|deckEdge|approachRamp|approachCoping|approachEdgeLine|rampEdgeLine|rampStopLine|endCleanout|foundationSlab|foundationGroutPad|grateBar|grateTieBar|apronSlab|drainTrench|wheelCurbStripe|pitCollarWall|road_|roadMark_|sidewalk_drain|landBaseSlab|.*ConcretePad$|roadPad$|laneLine$|laneArrow|barrierBoom$|barrierBumper$|barrierArm$|barrierHub$|wheelStop|barrierCounterweight$|mainQuayDeck$|westIntegratedPier$|.*RailTrack|bayParkir|berthChainageMarks$|inst:PD_roadSpeedBumps)/;
      const exAncestor = (o) => { for (let p = o; p && p !== w.root; p = p.parent) { if (p.name === 'bulkTruck' || p.name === 'flatbedTruck' || /^sim:/.test(p.name)) return true; } return false; };
      const lowSkipAnc = (o) => { for (let p = o; p && p !== w.root; p = p.parent) if (p.name === 'weighbridge' || p.name === 'receivingPit') return true; return false; };
      const box = new THREE.Box3(); const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(); const im = new THREE.Matrix4(), mm = new THREE.Matrix4();
      let tris = 0, marked = 0;
      const mark = (x, z, id) => { const i = Math.floor((x - G.x0) / G.cell), k = Math.floor((z - G.z0) / G.cell); if (i < 0 || k < 0 || i >= G.nx || k >= G.nz) return; const idx = k * G.nx + i; if (!G.data[idx]) { G.data[idx] = 1; marked++; } if (!G.who.has(idx)) G.who.set(idx, id); };
      // sampel barisentrik tiap ±0,2 m; hanya titik yang berada DI DALAM pita tinggi yang ditandai (lereng/dinding akurat)
      const raster = (a, b, c, id) => {
        const L = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
        if (L > 120) return;
        const n = Math.max(1, Math.ceil(L / 0.2));
        for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
          const u = i / n, v = j / n;
          const y = a.y + (b.y - a.y) * u + (c.y - a.y) * v;
          if (y < LO || y > HI) continue;
          mark(a.x + (b.x - a.x) * u + (c.x - a.x) * v, a.z + (b.z - a.z) * u + (c.z - a.z) * v, id);
        }
      };
      const ids = window.__gridIds || (window.__gridIds = []);
      grp.traverse((o) => {
        if (!o.isMesh || !o.visible || exName.test(o.name) || exAncestor(o)) return;
        let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const pos = o.geometry.attributes.position; if (!pos) return;
        const idx = o.geometry.index; const nT = (idx ? idx.count : pos.count) / 3;
        const count = o.isInstancedMesh ? o.count : 1;
        const label = `${o.parent?.name || ''}/${o.name}`;
        let id = ids.indexOf(label); if (id < 0) { ids.push(label); id = ids.length - 1; }
        const low = lowSkipAnc(o);
        for (let n = 0; n < count; n++) {
          mm.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(n, im); mm.multiply(im); }
          box.copy(o.geometry.boundingBox).applyMatrix4(mm);
          if (box.max.y < LO || box.min.y > HI) continue;
          if (low && box.max.y < YD + 0.7) continue;
          for (let t = 0; t < nT; t++) {
            const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
            va.fromBufferAttribute(pos, i0).applyMatrix4(mm); vb.fromBufferAttribute(pos, i1).applyMatrix4(mm); vc.fromBufferAttribute(pos, i2).applyMatrix4(mm);
            const ymin = Math.min(va.y, vb.y, vc.y), ymax = Math.max(va.y, vb.y, vc.y);
            if (ymax < LO || ymin > HI) continue;
            tris++; raster(va, vb, vc, id);
          }
        }
      });
      return { gName, tris, marked };
    }, gName);
    console.error(JSON.stringify(res));
  }
  const configs = process.env.TURNS ? JSON.parse(process.env.TURNS) : [process.env.TURN ? JSON.parse(process.env.TURN) : null];
  for (const cfg of configs) {
  const r = await page.evaluate(async (turnOff) => {
    const J = await import('/src/sim/jaringan-lajur.js');
    const P = await import('/src/sim/pengemudi.js');
    const K = await import('/src/sim/kendaraan-profil.js');
    if (turnOff) J.setTurnOffsets(turnOff);
    const G = window.__grid; const ids = window.__gridIds;
    const hit = (x, z) => { const i = Math.floor((x - G.x0) / G.cell), k = Math.floor((z - G.z0) / G.cell); if (i < 0 || k < 0 || i >= G.nx || k >= G.nz) return -1; const idx = k * G.nx + i; return G.data[idx] ? G.who.get(idx) : -1; };
    const routes = [];
    // §164: rute navigasi terencana (sama dengan spawnTruck di lalu-lintas.js)
    const N = await import('/src/sim/navigasi.js'); const PJ = await import('/src/sim/peta-jalan.js');
    const SHED_DOORS = PJ.DESTINATIONS.filter((d) => d.kind === 'shedDoor'); const BU_EDGE = PJ.DESTINATIONS.find((d) => d.id === 'BU').edge;
    for (const proc of ['R1', 'R3', 'R4', 'R6']) for (const wIn of ['inQueue', 'inSouth']) for (const type of (proc === 'R6' ? ['flatbed'] : ['hopper', 'tipper'])) {
      if (type === 'hopper' && !(proc === 'R1' || proc === 'R3')) continue;
      if (type === 'hopper' && wIn !== 'inQueue') continue; // artic → inQueue (pickWIn)
      const artic = type === 'hopper';
      const dests = proc === 'R6' ? SHED_DOORS.map((d) => d.edge) : [{ R1: 'apron', R3: 'rpLane', R4: BU_EDGE }[proc]];
      for (const dest of dests) { const trip = N.planTrip({ wIn, dest }); const zones = proc === 'R6' ? [N.shedZone(dest)] : J.navLaneZones(proc, { artic });
        routes.push({ name: `${proc}/${wIn}/${type}${proc === 'R6' ? '/' + dest : ''}`, type, pts: J.laneifyRoute(trip.center, { extraZones: zones, swingWide: artic, laneOk: J.TRUCK_LANE_PICK ? N.laneOkFor(trip.edges) : null }) }); }
      // §171 lintasan pengganti R1 tanpa apron (lewat Z-46) saat muat hopper dibatalkan (+ versi kantong untuk rigid W_in_2)
      if (proc === 'R1') for (const hold of (wIn === 'inSouth' && !artic ? [false, true] : [false])) { const t = N.planTrip({ wIn, dest: N.NO_APRON_DEST, hold }); const zones = J.navLaneZones(proc, { artic });
        routes.push({ name: `R1-Z46/${hold ? 'HOLD' : wIn}/${type}`, type, pts: J.laneifyRoute(t.center, { extraZones: zones, swingWide: artic, laneOk: J.TRUCK_LANE_PICK ? N.laneOkFor(t.edges) : null }) }); }
      // §169 lintasan kantong X-198 (rigid R1/R3 dari W_in_2)
      if (wIn === 'inSouth' && !artic && (proc === 'R1' || proc === 'R3')) { const dest = { R1: 'apron', R3: 'rpLane' }[proc]; const tH = N.planTrip({ wIn, dest, hold: true }); const zones = J.navLaneZones(proc, { artic });
        routes.push({ name: `${proc}/HOLD/${type}`, type, pts: J.laneifyRoute(tH.center, { extraZones: zones, laneOk: J.TRUCK_LANE_PICK ? N.laneOkFor(tH.edges) : null }) }); }
    }
    for (const bay of J.SH_ATRET_BAYS) for (const wIn of ['inQueue', 'inSouth']) {
      const exitZ = Math.max(bay.z + 10.5, Math.min(bay.z + 16, -56));
      const { segApproach, segReverse, segExit } = J.buildAtretSegments(bay, { spawn: true, nav: N.planAtret({ wIn, pullPastZ: bay.pullPastZ, exitZ }) });
      const prof = K.PROFILES.tipper;
      const approach = P.bakeTrack(segApproach, prof, { exactEnd: true });
      const reverse = P.bakeTrack(segReverse, prof, { reverse: true, exactEnd: true });
      const exit = P.bakeTrack(segExit, prof);
      for (const [prev, next] of [[approach, reverse], [reverse, exit]]) {
        const end = P.poseAt(prev, prev.len);
        const start = P.poseAt(next, 0);
        if (Math.hypot(end.x - start.x, end.z - start.z) > 0.001) {
          throw new Error(`R2 ${bay.id}/${wIn}: sambungan manuver tidak berimpit`);
        }
      }
      routes.push(
        { name: `R2-${bay.id}/${wIn}/maju`, type: 'tipper', track: approach },
        { name: `R2-${bay.id}/${wIn}/mundur`, type: 'tipper', track: reverse },
        { name: `R2-${bay.id}/${wIn}/keluar`, type: 'tipper', track: exit },
      );
    }
    routes.push({ name: 'patroli', type: 'pickup', pts: J.PATROL_PTS }, { name: 'patroli-tanpa-apron', type: 'pickup', pts: J.PATROL_PTS_NOAPRON });
    // §167 jalur salip patroli (lajur kiri, −4,3 m) pada ruas sah passMap
    { const P = J.PATROL_PTS; const RG = [[-110, 55, -9, -3], [131, 214, -157, -150], [-111, -63, -135, -129]]; let cur = null; let k = 0;
      for (let i = 1; i + 1 < P.length; i++) { const [x, z] = P[i]; const h = Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0]);
        const ok = RG.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
        if (ok) { (cur ??= []).push([x + Math.sin(h) * 4.3, z - Math.cos(h) * 4.3]); } else if (cur) { if (cur.length > 10) routes.push({ name: `patroli-salip-${++k}`, type: 'pickup', pts: cur }); cur = null; } } }
    for (const st of J.STAFF_ROUTES) { routes.push({ name: st.id, type: 'suv', pts: st.pts, exact: true }); if (st.rev) routes.push({ name: `${st.id}/mundur`, type: 'suv', pts: st.rev, reverse: true, exact: true }); } // §171 parkir mundur
    const out = { routes: {}, clusters: {}, first: {} };
    let clamps = {};
    for (const rt of routes) {
      const prof = K.PROFILES[rt.type];
      const tr = rt.track ?? P.bakeTrack(rt.pts, prof, { reverse: !!rt.reverse, exactEnd: !!rt.exact });
      clamps[rt.name] = { steer: tr.steerClamp, artic: tr.articClamp, maxArtic: +Math.max(...Array.from(tr.artic).map(Math.abs)).toFixed(1) };
      let bad = 0; const pose = {};
      for (let s = 0; s <= tr.len; s += 1) {
        P.poseAt(tr, s, pose);
        if (pose.z < -212) continue;
        const fx = Math.cos(pose.h), fz = Math.sin(pose.h), rx = -fz, rz = fx;
        const ox = pose.x - fx * prof.rearX, oz = pose.z - fz * prof.rearX;
        const hw = prof.halfW - 0.08;
        const units = [];
        if (prof.kind === 'artic') {
          units.push({ cx: ox, cz: oz, fx, fz, x0: 1.3, x1: prof.front, part: 'traktor' });
          const ht = pose.h - pose.artic * Math.PI / 180; const kx = ox + fx * prof.kingpinX, kz = oz + fz * prof.kingpinX;
          units.push({ cx: kx, cz: kz, fx: Math.cos(ht), fz: Math.sin(ht), x0: -prof.trailerTail, x1: prof.trailerFront ?? 1.2, part: 'trailer' });
        } else units.push({ cx: ox, cz: oz, fx, fz, x0: prof.rear, x1: prof.front, part: 'badan' });
        let found = null;
        for (const u of units) {
          const ux = -u.fz, uz = u.fx;
          for (let a = u.x0 + 0.1; a <= u.x1 - 0.1 && !found; a += 0.5) for (let b = -hw; b <= hw + 1e-6 && !found; b += hw / 2) {
            const px = u.cx + u.fx * a + ux * b, pz = u.cz + u.fz * a + uz * b;
            const id = hit(px, pz);
            if (id >= 0) found = { part: u.part, obj: ids[id], x: px, z: pz };
          }
          if (found) break;
        }
        if (found) {
          bad++;
          const key = `${rt.name} · ${found.part} × ${found.obj} @ ${Math.round(found.x / 5) * 5},${Math.round(found.z / 5) * 5}`;
          if (!(key in out.first)) out.first[key] = Math.round(s);
          out.clusters[key] = (out.clusters[key] || 0) + 1;
        }
      }
      out.routes[rt.name] = bad;
    }
    out.clamps = clamps;
    out.totalBad = Object.values(out.routes).reduce((a, b) => a + b, 0);
    out.clusterList = Object.entries(out.clusters).sort((a, b) => b[1] - a[1]).slice(0, 400).map(([k, n]) => [k + ` s0=${out.first[k]}`, n]);
    delete out.first;
    delete out.clusters;
    return out;
  }, cfg);
  if (configs.length > 1) console.log('CFG ' + JSON.stringify(cfg) + ' total=' + r.totalBad + ' ' + Object.entries(r.routes).filter(([k, v]) => v).map(([k, v]) => k + ':' + v).join(' '));
  else console.log(JSON.stringify({ errors, ...r }, null, 1));
  }
} finally { await browser.close(); }
