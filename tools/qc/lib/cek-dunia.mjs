// Audit otomatis Dunia Terminal Curah Kering (Tahap 2) di browser bawaan Orca.
// Menguji backend WebGPU default serta fallback WebGL2 (?forceWebGL=1), 136 objek, R-COORD-01,
// 7 preset, Mode Edit Pelabuhan, dan performa 30 frame tanpa membuka Chrome/Playwright terpisah.
import { launchOrcaBrowser } from './orca-browser.mjs';

export async function runWorldQc({ port = 5173 } = {}) {
  let failures = 0;
  const check = (ok, msg) => {
    console.log(`${ok ? '  [OK]  ' : '  [FAIL]'} ${msg}`);
    if (!ok) failures++;
  };

  const browser = await launchOrcaBrowser({ port });
  try {
    const runPass = async (label, query = '') => {
      console.log(`\n=== QC DUNIA CURAH KERING (Browser Orca): ${label} ===`);
      const page = await browser.newPage({ url: `${browser.baseUrl}/index.html${query}` });
      const errors = [];
      const warnings = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
        if (m.type() === 'warning') warnings.push(m.text());
      });

      try {
        const end = Date.now() + 35000;
        let ready = false;
        while (Date.now() < end) {
          if (errors.length > 0) break;
          try {
            if (await page.evaluate(() => Boolean(window.__viewer && (window.__viewer.actives.length > 0 || window.__viewer.world)))) {
              ready = true;
              break;
            }
          } catch {}
          await page.waitForTimeout(200);
        }
        if (!ready) {
          throw new Error(`Viewer gagal inisialisasi! Errors=${JSON.stringify(errors)} Warnings=${JSON.stringify(warnings)}`);
        }

        const res1 = await page.evaluate(async () => {
          const THREE = await import('three');
          const v = window.__viewer;
          const backend = v.backend;

          // 1. Muat P1 (Panamax U) & audit geometri penuh
          v.loadWorld({ layoutPreset: 'P1', play: false });
          const w = v.world;
          w.root.updateMatrixWorld(true);

          let nanCount = 0, meshCount = 0, totalTris = 0;
          w.root.traverse((o) => {
            if (!o.isMesh) return;
            meshCount++;
            const pos = o.geometry?.attributes?.position;
            if (pos) {
              const per = (o.geometry.index ? o.geometry.index.count : pos.count) / 3;
              totalTris += per * (o.isInstancedMesh ? o.count : 1);
            }
            const m = o.matrixWorld.elements;
            for (let i = 0; i < 16; i++) if (!Number.isFinite(m[i])) { nanCount++; break; }
          });

          const worldBox = (asset) => {
            asset.root.updateMatrixWorld(true);
            const b = new THREE.Box3();
            asset.root.traverse((o) => {
              if (!o.isMesh || !o.visible || o.name.startsWith('penanda:') || ['seaWater', 'seaBed', 'landContext'].includes(o.name)) return;
              const ob = new THREE.Box3().setFromObject(o);
              if (!ob.isEmpty()) b.union(ob);
            });
            return b;
          };

          const sockW = (asset, name) => {
            const sc = asset.sockets?.[name];
            if (!sc) return null;
            const p = new THREE.Vector3();
            sc.getWorldPosition(p);
            return [Number(p.x.toFixed(2)), Number(p.y.toFixed(2)), Number(p.z.toFixed(2))];
          };

          const uSea = sockW(w.assets.U_unloader, 'railContactSea');
          const uLand = sockW(w.assets.U_unloader, 'railContactLand');
          const lSea = sockW(w.assets.L_loader, 'seaRailWheel');
          const lLand = sockW(w.assets.L_loader, 'landRailWheel');

          const shipBox = worldBox(w.assets.SHIP_main);
          const laybyBox = worldBox(w.assets.SHIP_layby);

          const serviceMinZ = Math.min(
            worldBox(w.assets.PB_1).min.z,
            worldBox(w.assets.HT_1).min.z,
            worldBox(w.assets.HT_2).min.z,
            worldBox(w.assets.A_tug).min.z,
            worldBox(w.assets.FC_1).min.z,
          );

          // Audit R-COORD-01 (anti-mirror 2D <-> 3D)
          v.applyWorldView('overview');
          v.camera.updateMatrixWorld(true);
          const ndcOf = (obj) => {
            const p = new THREE.Vector3();
            obj.getWorldPosition(p);
            p.project(v.camera);
            return { x: Number(p.x.toFixed(3)), y: Number(p.y.toFixed(3)) };
          };
          const screenCheck = {
            vt: ndcOf(w.assets.VT_main.root),
            s1: ndcOf(w.assets.S1.root),
            wh: ndcOf(w.assets.S_warehouse.root),
            ship: ndcOf(w.assets.SHIP_main.root),
            gh: ndcOf(w.assets.GH_main.root),
            wIn: ndcOf(w.assets.W_in.root),
            wOut: ndcOf(w.assets.W_out.root),
            ghIn: ndcOf(w.assets.GH_main.sockets.laneIn),
            ghOut: ndcOf(w.assets.GH_main.sockets.laneOut),
          };

          const sh1Out = sockW(w.assets.SH1, 'bottomOutlet');
          const galIn = sockW(w.assets.V_pier_approach, 'inlet');
          const galBox = worldBox(w.assets.V_pier_approach);
          const galFootMinY = Number(galBox.min.y.toFixed(2));
          const eInH = sockW(w.assets.E_in, 'headOutAlt') || sockW(w.assets.E_in, 'headOut');
          const rOldIn = sockW(w.assets.V_silo_roof_old, 'feedIn');
          const eWestH = sockW(w.assets.E_west, 'headOut');
          const rWestIn = sockW(w.assets.V_silo_roof_west, 'feedIn');
          const elevMateErr = Math.max(
            Math.hypot(eInH[0] - rOldIn[0], eInH[2] - rOldIn[2]),
            Math.hypot(eWestH[0] - rWestIn[0], eWestH[2] - rWestIn[2]),
          );

          const ray = new THREE.Raycaster();
          const roadProbes = [
            ['apronAsphalt', 0, -6.5],
            ['apronMark', 0, -8.0],
            ['inGate', -21.4, -195],
            ['outLane', 75, -152],
            ['materialYardRoad', 35, -106],
          ];
          const roadHits = roadProbes.map(([lbl, rx, rz]) => {
            ray.set(new THREE.Vector3(rx, 20, rz), new THREE.Vector3(0, -1, 0));
            const hits = ray.intersectObject(w.root, true).filter((h) => h.object.visible && !h.object.name.startsWith('penanda:'));
            const top = hits[0];
            const hitRoad = hits.find((h) => h.object.name.startsWith('road_') || h.object.name.startsWith('roadMark_'));
            return {
              label: lbl,
              topName: top?.object?.name || null,
              topY: top ? Number(top.point.y.toFixed(3)) : null,
              ok: Boolean(hitRoad && top && (top.object.name.startsWith('road_') || top.object.name.startsWith('roadMark_'))),
            };
          });

          // Audit anti-inside-out trotoar Dunia (R-MESH-02): volume positif, sisi atas +Y > 0, & 0 sisi atas terbalik
          const swAudit = {};
          const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), cr = new THREE.Vector3();
          w.root.traverse((o) => {
            if (!o.isMesh || !['sidewalk_curb', 'sidewalk_deck', 'sidewalk_edging'].includes(o.name)) return;
            o.geometry.computeBoundingBox();
            const yMax = o.geometry.boundingBox.max.y;
            const p = o.geometry.attributes.position;
            const n = o.geometry.attributes.normal;
            let vol = 0, topUp = 0, topDown = 0;
            for (let i = 0; i < p.count; i += 3) {
              vA.fromBufferAttribute(p, i);
              vB.fromBufferAttribute(p, i + 1);
              vC.fromBufferAttribute(p, i + 2);
              vol += vA.dot(cr.crossVectors(vB, vC)) / 6;
              const avgY = (vA.y + vB.y + vC.y) / 3;
              if (Math.abs(avgY - yMax) < 0.005) {
                if (n.getY(i) > 0.9) topUp++;
                else if (n.getY(i) < -0.9) topDown++;
              }
            }
            swAudit[o.name] = { vol: Number(vol.toFixed(1)), topUp, topDown };
          });

          const rp1Out = sockW(w.assets.RP_pit, 'conveyorOut');
          const rp2Out = sockW(w.assets.RP_pit_2, 'conveyorOut');
          const rpTowardSilo = Boolean(
            rp1Out && rp2Out &&
            rp1Out[2] > w.assets.RP_pit.root.position.z + 5 &&
            rp2Out[2] > w.assets.RP_pit_2.root.position.z + 5,
          );

          const bldgKeys = [
            'S1', 'S2', 'S3', 'S4', 'SE1', 'SE2', 'SE3', 'SE4',
            'SH1', 'SH2', 'SH3', 'SH4', 'RP_pit', 'RP_pit_2',
            'E_in', 'E_west', 'E_reclaim_south', 'E_reclaim_north',
            'X_reclaim_south', 'X_reclaim_north', 'X_load', 'X_west', 'X_pier', 'X_pier_unload', 'X_west_unload', 'X_inbound_sw', 'X_rp_junction',
            'S_warehouse', 'WH_hub', 'WH_transit', 'WH_transit_wide', 'BU1', 'BU2', 'W_in', 'W_in_2', 'W_out', 'CB_main', 'OB_control', 'GH_main', 'VT_main',
            'C_40_block', 'C_20_block',
            ...Object.keys(w.assets).filter((k) => k.startsWith('MS_')),
          ];
          const bBoxes = bldgKeys.map((k) => ({ k, b: worldBox(w.assets[k]) }));
          const SILO_KEYS = new Set(['S1', 'S2', 'S3', 'S4', 'SE1', 'SE2', 'SE3', 'SE4']);
          const DOCKED_PAIRS = new Set([
            'E_reclaim_south|X_reclaim_south', 'X_reclaim_south|E_reclaim_south',
            'E_reclaim_north|X_reclaim_north', 'X_reclaim_north|E_reclaim_north',
          ]);
          const overlaps = [];
          for (let i = 0; i < bBoxes.length; i++) {
            for (let j = i + 1; j < bBoxes.length; j++) {
              const ka = bBoxes[i].k, kb = bBoxes[j].k;
              if (DOCKED_PAIRS.has(`${ka}|${kb}`)) continue;
              const A = bBoxes[i].b, B = bBoxes[j].b;
              const ox = Math.min(A.max.x, B.max.x) - Math.max(A.min.x, B.min.x);
              const oz = Math.min(A.max.z, B.max.z) - Math.max(A.min.z, B.min.z);
              if (ox > 0.25 && oz > 0.25) {
                const siloKey = SILO_KEYS.has(ka) ? ka : (SILO_KEYS.has(kb) ? kb : null);
                const otherBox = siloKey === ka ? B : A;
                if (siloKey && !SILO_KEYS.has(siloKey === ka ? kb : ka)) {
                  const sp = w.assets[siloKey].root.position;
                  const cx = Math.max(otherBox.min.x, Math.min(sp.x, otherBox.max.x));
                  const cz = Math.max(otherBox.min.z, Math.min(sp.z, otherBox.max.z));
                  if (Math.hypot(cx - sp.x, cz - sp.z) >= 8.9) continue;
                }
                overlaps.push({ a: ka, b: kb, ox: Number(ox.toFixed(2)), oz: Number(oz.toFixed(2)) });
              }
            }
          }

          return {
            backend,
            assetCount: Object.values(w.assets).reduce((s, a) => s + (a?.instanceCount ?? 1), 0),
            meshCount,
            totalTris: Math.round(totalTris),
            nanCount,
            rails: { uSea, uLand, lSea, lLand },
            shipMinZ: Number(shipBox.min.z.toFixed(2)),
            laybyMinZ: Number(laybyBox.min.z.toFixed(2)),
            serviceMinZ: Number(serviceMinZ.toFixed(2)),
            screenCheck,
            sh1OutY: sh1Out ? Number((sh1Out[1] - 3.5).toFixed(2)) : null,
            galInY: galIn ? Number((galIn[1] - 3.5).toFixed(2)) : null,
            galFootMinY,
            elevMateErr: Number(elevMateErr.toFixed(3)),
            roadHits,
            swAudit,
            rpTowardSilo,
            overlaps,
          };
        });

        // 2. Uji 7 Preset P1..P7 (per preset 1 eval agar tidak melewati batas waktu eval di WebGL2)
        const presetChecks = {};
        let p7Simultan = null;
        for (const pid of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']) {
          const rP = await page.evaluate(async (pId) => {
            const THREE = await import('three');
            const v = window.__viewer;
            const worldBox = (asset) => {
              asset.root.updateMatrixWorld(true);
              const b = new THREE.Box3();
              asset.root.traverse((o) => {
                if (!o.isMesh || !o.visible || o.name.startsWith('penanda:') || ['seaWater', 'seaBed', 'landContext'].includes(o.name)) return;
                const ob = new THREE.Box3().setFromObject(o);
                if (!ob.isEmpty()) b.union(ob);
              });
              return b;
            };
            v.loadWorld({ layoutPreset: pId, play: false });
            const cw = v.world;
            cw.root.updateMatrixWorld(true);
            let p7 = null;
            if (pId === 'P7') {
              const loadShipBox = worldBox(cw.assets.SHIP_load);
              const unloadShipBox = worldBox(cw.assets.SHIP_unload);
              p7 = {
                mainVis: cw.assets.SHIP_main.root.visible,
                loadVis: cw.assets.SHIP_load.root.visible,
                unloadVis: cw.assets.SHIP_unload.root.visible,
                loadMaxX: Number(loadShipBox.max.x.toFixed(2)),
                loadMinX: Number(loadShipBox.min.x.toFixed(2)),
                unloadMinX: Number(unloadShipBox.min.x.toFixed(2)),
                unloadMaxX: Number(unloadShipBox.max.x.toFixed(2)),
              };
            }
            const h1Pos = cw.assets.H1_hopper.root.position;
            const h2Pos = cw.assets.H2_hopper.root.position;
            const uPos = cw.assets.U_unloader.root.position;
            const lPos = cw.assets.L_loader.root.position;
            const fcPos = cw.assets.FC_1.root.position;
            const craneReachDist = pId === 'P2'
              ? Number(Math.abs(cw.assets.SHIP_main.root.position.z - h1Pos.z).toFixed(2))
              : null;
            return {
              p7,
              info: {
                uX: uPos.x, lX: lPos.x,
                h1: [h1Pos.x, h1Pos.z], h2: [h2Pos.x, h2Pos.z],
                fcZ: fcPos.z, transVis: cw.assets.N_transship.root.visible,
                craneReachDist,
              },
            };
          }, pid);
          presetChecks[pid] = rP.info;
          if (rP.p7) p7Simultan = rP.p7;
        }
        const res2 = { presetChecks, p7Simultan };

        const res3 = await page.evaluate(async () => {
          const v = window.__viewer;
          // 3. Performa 30 frame pada P1
          v.loadWorld({ layoutPreset: 'P1', play: false });
          const bench = async (aoOn) => {
            v.state.ao = aoOn;
            const gpuDev = v.renderer.backend?.device;
            const glCtx = v.renderer.backend?.gl;
            const sync = async () => {
              if (gpuDev?.queue?.onSubmittedWorkDone) await gpuDev.queue.onSubmittedWorkDone();
              else if (glCtx?.finish) glCtx.finish();
            };
            for (let i = 0; i < 4; i++) v.applyWorldView('overview');
            await sync();
            const t0 = performance.now();
            for (let i = 0; i < 30; i++) v.applyWorldView('overview');
            await sync();
            const ms = (performance.now() - t0) / 30;
            return { ms: Number(ms.toFixed(2)), fps: Number((1000 / ms).toFixed(1)) };
          };
          const perfAoOff = await bench(false);
          const perfAoOn = await bench(true);

          // 4. Uji Mode Edit Pelabuhan
          const we = v.worldEditor;
          we.enter();
          const weItemsCount = we.items().length;
          const weSelOk = we.selectById('GH_main');
          we.moveById('GH_main', 4, 0, -2, 90);
          const wePrompt = we.buildPrompt();
          const weChangedAfterMove = we.changed().length;
          we.undo();
          const weChangedAfterUndo = we.changed().length;
          we.redo();
          const weChangedAfterRedo = we.changed().length;
          we.revertAll();
          const weChangedAfterRevert = we.changed().length;
          we.exit();
          const weTest = {
            itemsCount: weItemsCount,
            selOk: weSelOk,
            promptOk: wePrompt.includes('GH_main') && wePrompt.includes('+4.00 m') && wePrompt.includes('-2.00 m') && wePrompt.includes('+90.0°'),
            undoRedoOk: weChangedAfterMove === 1 && weChangedAfterUndo === 0 && weChangedAfterRedo === 1 && weChangedAfterRevert === 0,
            exitedOk: !we.isEditing(),
          };

          // 5. Kembali ke single asset
          v.show('ecoHopper');
          const returnOk = v.actives.length === 1 && v.actives[0].def.id === 'ecoHopper' && v.world === null;
          return { perfAoOff, perfAoOn, weTest, returnOk };
        });

        const res = { ...res1, ...res2, ...res3 };

        console.log(`  Backend: ${res.backend.name} (Three r${res.backend.threeVersion}) | Objek: ${res.assetCount} | Mesh: ${res.meshCount} | Tris: ${res.totalTris.toLocaleString('id-ID')}`);
        check(errors.length === 0 && warnings.length === 0, `0 JS error / 0 warning (err=${errors.length}, warn=${warnings.length})`);
        if (errors.length) console.log('   ERR:', errors);
        if (warnings.length) console.log('   WARN:', warnings);
        check(res.nanCount === 0, `0 objek NaN (nan=${res.nanCount})`);
        check(res.assetCount >= 90, `Seluruh instans 32 tipe aset terpasang (count=${res.assetCount})`);

        const uRailErr = Math.max(Math.abs(res.rails.uSea[0] - 261.5), Math.abs(res.rails.uLand[0] - 249.5));
        const lRailErr = Math.max(Math.abs(res.rails.lSea[0] - 213.5), Math.abs(res.rails.lLand[0] - 225.5));
        check(uRailErr < 0.05 && lRailErr < 0.05, `Roda U & L tepat di rel 12 m (uErr=${uRailErr.toFixed(3)}m, lErr=${lRailErr.toFixed(3)}m)`);
        check(res.shipMinZ > 0.5 && res.shipMinZ < 2.0, `Lambung kapal utama menempel fender tanpa tembus dermaga (minZ=${res.shipMinZ}m)`);
        check(
          res.p7Simultan.mainVis && res.p7Simultan.loadVis && res.p7Simultan.unloadVis &&
          res.p7Simultan.loadMaxX < 210.0 && res.p7Simultan.loadMinX > 170.0 && res.p7Simultan.unloadMinX > 265.0,
          `P7 Simultan: Kapal Muat (+210) & Kapal Bongkar (+265) bebas dinding`,
        );
        check(res.laybyMinZ > 340.0, `Kapal tunggu (Anchorage) bebas di luar breakwater (minZ=${res.laybyMinZ}m)`);
        check(res.serviceMinZ > 0.5, `Kapal layanan bebas dinding dermaga Z=0 (minZ=${res.serviceMinZ}m)`);
        const sc = res.screenCheck;
        const coordOk = sc.vt.x > sc.wh.x && sc.s1.x < sc.wh.x && sc.wOut.x < sc.wIn.x && sc.ghOut.x < sc.ghIn.x && sc.ship.y > sc.gh.y;
        check(coordOk, `R-COORD-01 Anti-Mirror 2D=3D (VT=${sc.vt.x}>WH=${sc.wh.x}, S1=${sc.s1.x}<WH=${sc.wh.x}, W_out=${sc.wOut.x}<W_in=${sc.wIn.x}, LautY=${sc.ship.y}>GateY=${sc.gh.y})`);
        check(res.sh1OutY >= 4.4, `Kolong Silo Corong SH1 >= 4,4 m (kolong=${res.sh1OutY}m)`);
        check(res.galInY >= 6.4 && Math.abs(res.galFootMinY - 3.5) < 0.05, `Galeri Layang V >= 6,4 m & tapak menapak Y=3,50 m (tinggi=${res.galInY}m, minY=${res.galFootMinY}m)`);
        check(res.elevMateErr < 0.05, `Bucket Elevator 1-arah menempel socket conveyor atap (err=${res.elevMateErr}m)`);
        check(res.roadHits.every((r) => r.ok), `Jalan aspal menghadap +Y di atas plat beton`);
        const swKeys = ['sidewalk_curb', 'sidewalk_deck', 'sidewalk_edging'];
        const swOk = swKeys.every((k) => res.swAudit[k] && res.swAudit[k].vol > 0 && res.swAudit[k].topUp > 100 && res.swAudit[k].topDown === 0);
        check(swOk, `Trotoar Dunia padat & tidak terbalik R-MESH-02 (${swKeys.map((k) => `${k}:vol=${res.swAudit[k]?.vol ?? '?'},up=${res.swAudit[k]?.topUp ?? 0},down=${res.swAudit[k]?.topDown ?? '?'}`).join(' | ')})`);
        check(res.rpTowardSilo, `2× Receiving Pit (RP1 & RP2) menghadap silo (+Z)`);
        check(res.overlaps.length === 0, `0 overlap antar bangunan utama (overlaps=${JSON.stringify(res.overlaps)})`);
        const p2 = res.presetChecks.P2;
        check(p2.h1[1] === -8 && p2.h2[1] === -8 && p2.craneReachDist <= 26.5, `P2 Supramax Geared: H1 & H2 dalam jangkauan crane (dist=${p2.craneReachDist}m)`);
        check(res.presetChecks.P5.transVis === true && res.presetChecks.P5.fcZ === 49, `P5 Transshipment: FC di Z=+49 m & Tongkang N tampil`);
        check(res.presetChecks.P6.uX === 255.5 && res.presetChecks.P6.lX === 213.5, `P6 Hujan: U & L parkir aman di ujung rel`);
        const wt = res.weTest;
        check(wt.itemsCount >= 40 && wt.selOk && wt.promptOk && wt.undoRedoOk && wt.exitedOk, `Mode Edit Pelabuhan: ${wt.itemsCount} objek, geser/putar, prompt, undo/redo OK (sel=${wt.selOk}, prompt=${wt.promptOk}, undoRedo=${wt.undoRedoOk}, exit=${wt.exitedOk})`);
        check(res.returnOk, `Kembali ke Viewer single-asset (ecoHopper) & dispose bersih`);
        console.log(`  Performa 30 frame: AO OFF = ${res.perfAoOff.ms} ms (${res.perfAoOff.fps} fps) | AO ON = ${res.perfAoOn.ms} ms (${res.perfAoOn.fps} fps)`);
      } finally {
        await page.close();
      }
    };

    await runPass('WebGPU (Default)', '');
    await runPass('WebGL2 (Fallback ?forceWebGL=1)', '?forceWebGL=1');
  } finally {
    await browser.close();
  }

  console.log('\n=== RINGKASAN QC DUNIA ===');
  if (failures === 0) console.log('SEMUA AUDIT DUNIA LULUS 100% (0 kegagalan).');
  else console.error(`ADA ${failures} KEGAGALAN AUDIT DUNIA.`);
  return failures === 0;
}
