// Sub-modul petikemas: pintu belakang (+X), engsel luar 270°, batang pengunci, cam keeper, & marka.
// Dirancang kinematic-first (§17, R-KIN-01, R-MATE-01, R-COLL-01):
// - Pivot engsel berada di luar sudut tiang belakang agar pintu + batang pengunci melipat 270° tanpa tembus dinding.
// - Batang pengunci berputar keluar menjauhi daun pintu saat dibuka (0° → 90°).
// - Cam keeper menempel langsung pada ambang bawah (bottomSill) & balok atas (topHeader) tanpa celah melayang.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, at, nm, pivot, canvasTexture, decal } from '../../../core/helpers.js';

function markingTexture(code, iso, light) {
  return canvasTexture(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = light ? '#1d1d1f' : '#f4f4f0';
    c.font = 'bold 64px Helvetica, Arial, sans-serif';
    c.textBaseline = 'top';
    c.fillText(code.owner, 18, 20);
    c.font = 'bold 64px Helvetica, Arial, sans-serif';
    c.fillText(code.serial, 18, 92);
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 5;
    c.strokeRect(296, 92, 52, 64);
    c.fillText(code.check, 306, 92);
    c.font = 'bold 48px Helvetica, Arial, sans-serif';
    c.fillText(iso, 18, 176);
  });
}

function sideLogoTexture(text, light) {
  return canvasTexture(1024, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = light ? '#1d1d1f' : '#f4f4f0';
    c.font = 'bold 150px Helvetica, Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 8);
  });
}

export function buildDoors(root, { L, W, H, post, body, frame, iso, light, ownerCode, logoText }) {
  const ow = W - 2 * post; // lebar bersih bukaan antar tiang sudut (📐 dari ISO W - 2*post)
  const lw = ow / 2; // lebar satu daun pintu
  const dy = 0.205; // ambang bawah y = 0.20 + celah 5 mm
  const dh = H - 0.43; // tinggi bersih daun pintu (celah 5 mm atas & bawah)

  // Koordinat X acuan ceruk belakang (📐 ISO 1496-1: pintu & batang pengunci masuk dalam panjang L)
  const xSillFace = L / 2 - 0.06;   // muka luar bottomSill & topHeader ujung pintu
  const xPanelCenter = L / 2 - 0.088; // tebal panel 0.044 → X ∈ [L/2 - 0.110, L/2 - 0.066]
  const xPanelOuter = xPanelCenter + 0.022;
  const xBarAxis = L / 2 - 0.022;   // sumbu batang pengunci (tetap di dalam L/2)

  // Pivot engsel di luar sudut tiang sudut (📐 desain engsel luar petikemas ISO 270°)
  const hx = L / 2 + 0.024;
  const hz = W / 2 + 0.012;

  const xPanelLoc = xPanelCenter - hx; // -0.112
  const xOuterLoc = xPanelOuter - hx;  // -0.090
  const xBarLoc = xBarAxis - hx;       // -0.046
  const bars = [];

  function makeLeaf(side) {
    // side = -1 → pintu kanan (engsel di -Z), +1 → pintu kiri (engsel di +Z)
    const hinge = pivot(side < 0 ? 'rightDoor' : 'leftDoor', hx, dy, side * hz);
    const leaf = new THREE.Group();

    // Tepi luar daun pintu mundur 5 mm dari muka dalam tiang sudut; tepi tengah mundur 5 mm dari Z = 0
    const zOuterEdge = -side * (hz - (ow / 2 - 0.005));
    const panelW = lw - 0.01;
    const zc = zOuterEdge - side * (panelW / 2);

    leaf.add(nm('doorPanel', at(rbox(0.044, dh, panelW, body, { bevel: 0.008, seg: 1 }), xPanelLoc, dh / 2, zc)));
    for (const y of [0.32, 0.92, 1.52]) {
      if (y < dh - 0.22) {
        leaf.add(nm('doorRib', at(rbox(0.018, 0.20, panelW - 0.12, body, { bevel: 0.006, seg: 1 }), xOuterLoc + 0.009, y + 0.10, zc)));
      }
    }

    // 4 engsel luar: kuping tetap di muka belakang cornerPost + pin di sumbu putar + bilah L ke daun pintu
    const hingeYs = [0.22, dh * 0.36, dh * 0.68, dh - 0.22]; // ❓ asumsi 4 titik engsel standar ISO
    for (const y of hingeYs) {
      // Kuping tetap menempel di muka belakang cornerPost (X = L/2) menuju sumbu pin (hx, side*hz)
      const lugDepth = hx - (L / 2 - 0.01) + 0.012;
      root.add(nm('doorHinge', at(
        rbox(lugDepth, 0.075, 0.048, frame, { bevel: 0.006, seg: 1 }),
        L / 2 - 0.01 + lugDepth / 2,
        dy + y,
        side * (W / 2 - 0.012)
      )));
      // Pin engsel vertikal tepat di sumbu putar (0, y, 0)
      leaf.add(nm('doorHinge', at(cyl(0.012, 0.012, 0.11, M.darkSteel, 12), 0, y, 0)));
      // Bilah engsel (2 segmen membentuk L mengelilingi tepi sudut tiang tanpa menyentuh tiang di 0..270°)
      const zBladeEnd = zOuterEdge - side * 0.11;
      const bladeSpanZ = Math.abs(zBladeEnd);
      leaf.add(nm('doorHinge', at(
        rbox(0.022, 0.056, bladeSpanZ + 0.014, M.darkSteel, { bevel: 0.005, seg: 1 }),
        -0.010,
        y,
        zBladeEnd / 2
      )));
      // Kaki bilah masuk menempel ke muka luar panel pintu
      const legDepth = -0.010 - xOuterLoc;
      leaf.add(nm('doorHinge', at(
        rbox(legDepth, 0.056, 0.06, M.darkSteel, { bevel: 0.005, seg: 1 }),
        xOuterLoc + legDepth / 2,
        y,
        zBladeEnd
      )));
    }

    // 2 batang pengunci per daun + braket + cam keeper menempel di sill & header
    for (const f of [0.28, 0.72]) {
      const zBarLoc = zOuterEdge - side * (panelW * f);
      const zBarWorld = side * hz + zBarLoc;

      const bar = new THREE.Group();
      bar.name = 'lockBar';
      bar.position.set(xBarLoc, 0, zBarLoc);

      // Batang baja vertikal dari cam bawah ke cam atas
      bar.add(nm('lockRod', at(cyl(0.016, 0.016, dh + 0.22, M.steel, 12), 0, dh / 2, 0)));

      // Cam pengunci atas & bawah: saat 0° menjulur ke arah -side*Z masuk ke celah camKeeper;
      // saat dibuka (+90° untuk side=-1, -90° untuk side=+1) berputar ke +X lepas dari camKeeper.
      for (const y of [-0.095, dh + 0.095]) {
        bar.add(nm('lockCam', at(rbox(0.026, 0.042, 0.062, M.steel, { bevel: 0.005, seg: 1 }), 0, y, -side * 0.024)));
      }

      // Pegangan (handle): saat 0° sejajar pintu mengarah ke tengah (-side*Z);
      // saat dibuka 90° mengayun ke +X keluar menjauhi daun pintu (tidak menembus panel).
      const handle = new THREE.Group();
      handle.name = 'lockHandle';
      handle.position.set(0, dh * 0.42, 0);
      const hb = rbox(0.022, 0.032, 0.28, M.steel, { bevel: 0.006, seg: 1 });
      hb.position.set(0.024, 0, -0.14 * side);
      handle.add(hb);
      bar.add(handle);

      leaf.add(bar);
      bars.push({ bar, side });

      // Braket pengikat batang menempel penuh dari muka panel pintu ke sumbu batang (0 celah)
      const brkDepth = xBarLoc - xOuterLoc + 0.018;
      for (const y of [0.36, dh - 0.36]) {
        leaf.add(nm('rodBracket', at(
          rbox(brkDepth, 0.046, 0.056, M.darkSteel, { bevel: 0.005, seg: 1 }),
          xOuterLoc + brkDepth / 2,
          y,
          zBarLoc
        )));
      }

      // Cam keeper menempel rapat pada muka luar bottomSill (y = 0.11) dan topHeader (y = H - 0.11)
      // Terdiri dari pelat dasar di xSillFace + telinga kait di sisi -side*Z batang (mengapit lockCam saat 0°)
      const keeperDepth = (xBarAxis + 0.018) - xSillFace;
      for (const yKeep of [dy - 0.095, dy + dh + 0.095]) {
        const keep = new THREE.Group();
        keep.name = 'camKeeper';
        keep.position.set(xSillFace, yKeep, zBarWorld - side * 0.034);
        // Pelat dasar menempel penuh di muka sill/header
        keep.add(nm('camKeeper', at(rbox(0.016, 0.072, 0.092, frame, { bevel: 0.004, seg: 1 }), 0.008, 0, 0)));
        // Bibir kait atas & bawah menonjol ke luar menyangga cam tanpa menutup jalur keluar ke +X
        for (const sy of [-1, 1]) {
          keep.add(nm('camKeeper', at(
            rbox(keeperDepth, 0.014, 0.044, frame, { bevel: 0.003, seg: 1 }),
            keeperDepth / 2,
            sy * 0.030,
            -side * 0.016
          )));
        }
        // Dinding belakang kait di sisi luar Z
        keep.add(nm('camKeeper', at(
          rbox(keeperDepth, 0.072, 0.016, frame, { bevel: 0.003, seg: 1 }),
          keeperDepth / 2,
          0,
          -side * 0.038
        )));
        root.add(keep);
      }
    }

    hinge.add(leaf);
    root.add(hinge);
    return hinge;
  }

  const doorR = makeLeaf(-1);
  const doorL = makeLeaf(1);

  // Marka kode di pintu kanan (menempel rata di muka luar panel di atas rusuk teratas)
  const code = { owner: `${(ownerCode || 'PRTU').toUpperCase().slice(0, 4).padEnd(4, 'U')}`, serial: '123456', check: '7' };
  const mk = decal(0.84, 0.36, markingTexture(code, iso, light));
  mk.rotation.y = Math.PI / 2;
  const zRightOuter = hz - (ow / 2 - 0.005);
  mk.position.set(xOuterLoc + 0.004, dh - 0.23, zRightOuter + (lw - 0.01) / 2);
  mk.name = 'codeMarking';
  doorR.children[0].add(mk);

  // Logo samping di kedua dinding samping
  for (const sz of [-1, 1]) {
    const logo = decal(Math.min(L * 0.55, 4.2), Math.min(L * 0.55, 4.2) / 4, sideLogoTexture(logoText || '', light));
    logo.position.set(0, H * 0.52, sz * (W / 2 + 0.004));
    if (sz < 0) logo.rotation.y = Math.PI;
    logo.name = 'sideLogo';
    root.add(logo);
  }

  return { doorR, doorL, bars };
}
