// Bulwark (dinding pagar lambung 1,05 m) Kapal Tunda Pelabuhan ASD (HT):
// pelat luar-dalam mengikuti lengkung dek, lubang buang air (freeing port) tembus, topi rel, dan pengaku di sisi dalam.
import * as THREE from 'three';
import { applyBoxUV, extrude, nm, smoothCreased } from '../../../core/helpers.js';
import { meshOf, sstep } from './hull-form.js';

const BW_T = 0.14;
// ❓ asumsi: 5 lubang buang air per sisi (0,86 × 0,24 m, di antara pengaku dan bollard) + 3 lubang tali tambat + 1 ceruk jangkar
const PORT_Y = [0.05, 0.29];
const CHOCK_Y = [0.52, 0.76];
// ❓ asumsi: bukaan ceruk jangkar 0,92 × 0,87 m tepat di belakang ujung fender silinder (rumahnya di anchor.js)
export const ANCHOR_BAY = { u: 0.69, w: 0.92, y0: PORT_Y[0], y1: 0.92 };
const OPENINGS = [
  ...[0.20, 0.28, 0.36, 0.44, 0.60].map((u) => ({ u, w: 0.86, row: 1 })),
  ...[0.12, 0.52, 0.655].map((u) => ({ u, w: 0.46, row: 3 })),
  { u: ANCHOR_BAY.u, w: ANCHOR_BAY.w, row: 1, to: 5 },
];

const topH = (spec, u) => spec.bulwarkH * (1 + 0.12 * sstep(0.75, 1, u));

// Titik muka luar bulwark sisi kanan pada tinggi h di atas tepi dek (miring masuk ke arah haluan)
export function bulwarkOuter(spec, F) {
  return (u, h) => {
    const p = F.P(u, 1);
    const f = Math.max(0, h) / topH(spec, u);
    const inset = 0.04 + 0.16 * sstep(0.55, 0.92, u);
    return new THREE.Vector3(
      p.x - inset * sstep(0.82, 1, u) * 0.8 * f,
      p.y + h,
      Math.max(0, p.z - (p.z > 0.1 ? inset * f : 0))
    );
  };
}

// Normal mendatar tepi dek (sisi kanan), menghadap keluar
export function edgeNormal(F, u) {
  if (u >= 0.9999) return new THREE.Vector3(1, 0, 0);
  const d = Math.min(0.002, (1 - u) * 0.5);
  const t = F.P(u + d, 1).sub(F.P(Math.max(0, u - d), 1));
  return new THREE.Vector3(-t.z, 0, t.x).normalize();
}

export function buildBulwark(spec, F, mats, us) {
  const g = new THREE.Group();
  g.name = 'bulwarkGroup';
  const outer = bulwarkOuter(spec, F);
  const half = (o) => o.w / 2 / spec.loa;
  const edges = OPENINGS.flatMap((o) => [o.u - half(o), o.u + half(o)]);
  const uu = [...us.filter((u) => edges.every((e) => Math.abs(e - u) > 0.002)), ...edges].sort((a, b) => a - b);

  const cols = uu.map((u) => {
    const inward = edgeNormal(F, u).multiplyScalar(-BW_T);
    // kaki dinding tertanam 8 cm di dek: dek naik ke haluan, jadi alas rata akan bercelah
    const hs = [-0.08, ...PORT_Y, ...CHOCK_Y, ANCHOR_BAY.y1, topH(spec, u)];
    const O = hs.map((h) => outer(u, h));
    const I = O.map((p) => {
      const q = p.clone().add(inward);
      q.z = Math.max(0, q.z);
      return q;
    });
    return { u, O, I };
  });

  const out = [], inn = [], cap = [];
  const quad = (list, a, b, c, d) => {
    for (const t of [[a, b, c], [a, c, d]]) {
      if (t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).lengthSq() < 1e-14) continue;
      list.push(...t);
      list.push(...[t[0], t[2], t[1]].map((p) => new THREE.Vector3(p.x, p.y, -p.z))); // sisi kiri: urutan dibalik
    }
  };
  const N = cols[0].O.length - 1; // jumlah baris tinggi
  for (let i = 0; i < cols.length - 1; i++) {
    const A = cols[i], B = cols[i + 1];
    const mid = (A.u + B.u) / 2;
    const open = OPENINGS.find((o) => Math.abs(mid - o.u) < half(o));
    for (let k = 0; k < N; k++) {
      if (open && k >= open.row && k < (open.to ?? open.row + 1)) continue;
      quad(out, A.O[k], B.O[k], B.O[k + 1], A.O[k + 1]);
      quad(inn, A.I[k], A.I[k + 1], B.I[k + 1], B.I[k]);
    }
    quad(cap, A.O[N], B.O[N], B.I[N], A.I[N]);
    if (!open) continue;
    const [lo, hi, uo, hu] = [open.row, open.to ?? open.row + 1, open.u, half(open)];
    // Tebal pelat di keempat tepi lubang
    quad(out, A.O[lo], B.O[lo], B.I[lo], A.I[lo]);
    quad(out, A.O[hi], A.I[hi], B.I[hi], B.O[hi]);
    if (Math.abs(A.u - (uo - hu)) < 1e-6) quad(out, A.O[lo], A.I[lo], A.I[hi], A.O[hi]);
    if (Math.abs(B.u - (uo + hu)) < 1e-6) quad(out, B.O[lo], B.O[hi], B.I[hi], B.I[lo]);
  }

  // Transom: setengah kanan (quad menambah cerminannya), memakai titik sudut yang sama dengan dinding sisi
  // sehingga luar, dalam, dan topi bertemu tanpa celah
  {
    const { O, I } = cols[0];
    const mid = (p) => p.clone().setZ(0);
    for (let k = 0; k < N; k++) {
      quad(out, mid(O[k]), O[k], O[k + 1], mid(O[k + 1]));
      quad(inn, mid(I[k]), mid(I[k + 1]), I[k + 1], I[k]);
    }
    quad(cap, mid(O[N]), O[N], I[N], mid(I[N]));
  }
  for (const [list, mat] of [[out, mats.hull], [inn, mats.bulwarkIn], [cap, mats.bulwarkCap]]) {
    let geo = new THREE.BufferGeometry().setFromPoints(list);
    geo = smoothCreased(geo, 35);
    applyBoxUV(geo, 2.0);
    g.add(meshOf(geo, mat, 'bulwark'));
  }

  // Lubang tali tambat (chock): bibir baja membulat menembus lubang dinding, sejajar bollard
  for (const o of OPENINGS.filter((q) => q.row === 3)) {
    const oval = (P, w, h) => {
      const s = new P();
      const x = (w - h) / 2;
      s.moveTo(-x, -h / 2);
      s.lineTo(x, -h / 2);
      s.absarc(x, 0, h / 2, -Math.PI / 2, Math.PI / 2, false);
      s.lineTo(-x, h / 2);
      s.absarc(-x, 0, h / 2, Math.PI / 2, 1.5 * Math.PI, false);
      return s;
    };
    const ring = oval(THREE.Shape, o.w + 0.2, CHOCK_Y[1] - CHOCK_Y[0] + 0.16);
    ring.holes.push(oval(THREE.Path, o.w - 0.08, CHOCK_Y[1] - CHOCK_Y[0] - 0.08));
    const depth = BW_T + 0.08;
    const hMid = (CHOCK_Y[0] + CHOCK_Y[1]) / 2;
    const n = edgeNormal(F, o.u);
    const c = outer(o.u, hMid).addScaledVector(n, -BW_T / 2);
    const up = outer(o.u, 1).sub(outer(o.u, 0)).normalize();
    for (const side of [-1, 1]) {
      const m = (v) => new THREE.Vector3(v.x, v.y, side * v.z);
      const X = new THREE.Vector3().crossVectors(m(up), m(n)).normalize();
      const Z = new THREE.Vector3().crossVectors(X, m(up));
      const lip = extrude(ring, depth, mats.darkSteel, { bevel: 0.025, bevelSegments: 2 });
      lip.geometry.translate(0, 0, -depth / 2);
      lip.position.copy(m(c));
      lip.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, m(up), Z));
      g.add(nm('mooringChock', lip));
    }
  }

  // Pengaku segitiga: tepi luarnya mengikuti kemiringan muka dalam (tertanam 3 cm), jadi tidak bisa menembus keluar
  const T = 0.04;
  for (let k = 1; k <= 11; k++) {
    const u = k * 0.08;
    const p = F.P(u, 1);
    const n = edgeNormal(F, u);
    const h = topH(spec, u) * 0.9;
    const lean = p.clone().sub(outer(u, h)).dot(n);
    const d0 = BW_T - 0.03;
    const sh = new THREE.Shape();
    sh.moveTo(d0, 0);
    sh.lineTo(d0 + 0.32, 0);
    sh.lineTo(d0 + lean + 0.10, h);
    sh.lineTo(d0 + lean, h);
    sh.closePath();
    for (const side of [-1, 1]) {
      const stay = extrude(sh, T, mats.bulwarkIn, { bevel: 0.006, curveSegments: 1, bevelSegments: 1 });
      stay.geometry.translate(0, 0, -T / 2);
      const pivot = new THREE.Group();
      pivot.position.set(p.x, p.y, side * p.z);
      pivot.rotation.y = Math.atan2(side * n.z, -n.x);
      pivot.add(nm('bulwark', stay));
      g.add(pivot);
    }
  }
  return g;
}
