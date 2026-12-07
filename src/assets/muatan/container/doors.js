// Sub-modul petikemas: pintu belakang (+X), batang pengunci, serta tempelan marka & logo.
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
  const ow = W - 2 * post + 0.02; // lebar bukaan
  const lw = ow / 2; // lebar satu daun pintu
  const dh = H - 0.42; // tinggi daun pintu
  const dy = 0.2;
  const xDoor = L / 2 - 0.02;
  const bars = [];

  function makeLeaf(side) {
    // side = -1 → engsel di -Z (pintu kanan dilihat dari belakang), +1 → engsel di +Z
    const hinge = pivot(side < 0 ? 'rightDoor' : 'leftDoor', xDoor, dy, side * (ow / 2));
    const leaf = new THREE.Group();
    const zc = -side * (lw / 2); // pusat daun relatif engsel
    leaf.add(nm('doorPanel', at(rbox(0.05, dh, lw - 0.01, body), 0, dh / 2, zc)));
    for (const y of [0.35, 0.95, 1.55]) {
      if (y < dh - 0.2) leaf.add(nm('doorRib', at(rbox(0.03, 0.22, lw - 0.12, body), 0.035, y + 0.11, zc)));
    }
    for (const y of [0.25, dh / 2, dh - 0.25]) {
      leaf.add(nm('doorHinge', at(rbox(0.08, 0.12, 0.06, M.darkSteel), 0.03, y, -side * 0.02)));
    }
    // 2 batang pengunci per daun
    for (const f of [0.28, 0.72]) {
      const z = -side * lw * f;
      const bar = new THREE.Group();
      bar.name = 'lockBar';
      bar.position.set(0.1, 0, z);
      bar.add(nm('lockRod', at(cyl(0.022, 0.022, dh + 0.24, M.steel, 12), 0, dh / 2, 0)));
      for (const y of [-0.08, dh + 0.08]) {
        bar.add(nm('lockCam', at(rbox(0.06, 0.06, 0.09, M.steel, { bevel: 0.006 }), 0.02, y, 0.03)));
      }
      const handle = new THREE.Group();
      handle.name = 'lockHandle';
      handle.position.set(0, dh * 0.42, 0);
      const hb = rbox(0.035, 0.035, 0.32, M.steel, { bevel: 0.008 });
      hb.position.set(0.04, 0, -0.16 * side);
      handle.add(hb);
      bar.add(handle);
      leaf.add(bar);
      bars.push({ bar, side });
      for (const y of [0.4, dh - 0.4]) {
        leaf.add(nm('rodBracket', at(rbox(0.06, 0.05, 0.08, M.darkSteel, { bevel: 0.006 }), 0.07, y, z)));
      }
      for (const y of [dy - 0.08, dy + dh + 0.08]) {
        root.add(nm('camKeeper', at(rbox(0.06, 0.05, 0.1, frame, { bevel: 0.006 }), xDoor + 0.11, y, hinge.position.z + z)));
      }
    }
    hinge.add(leaf);
    root.add(hinge);
    return hinge;
  }

  const doorR = makeLeaf(-1);
  const doorL = makeLeaf(1);

  // Marka kode di pintu kanan, logo di kedua dinding samping
  const code = { owner: `${(ownerCode || 'PRTU').toUpperCase().slice(0, 4).padEnd(4, 'U')}`, serial: '123456', check: '7' };
  const mk = decal(0.9, 0.45, markingTexture(code, iso, light));
  mk.rotation.y = Math.PI / 2;
  mk.position.set(0.062, dh - 0.38, lw / 2);
  mk.name = 'codeMarking';
  doorR.children[0].add(mk);

  for (const sz of [-1, 1]) {
    const logo = decal(Math.min(L * 0.55, 4.2), Math.min(L * 0.55, 4.2) / 4, sideLogoTexture(logoText || '', light));
    logo.position.set(0, H * 0.52, sz * (W / 2 + 0.005));
    if (sz < 0) logo.rotation.y = Math.PI;
    logo.name = 'sideLogo';
    root.add(logo);
  }

  return { doorR, doorL, bars };
}
