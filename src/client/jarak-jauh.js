import { BufferAttribute } from 'three';

// Hanya untuk Client. Buat versi sederhana dari bentuk asli untuk dilihat dari jauh: titik yang berdekatan
// disatukan, jadi tepi membulat, baut dan flens menyusut menjadi bentuk dasarnya. Hasilnya ditaruh di belakang
// data asli, dan detail.js cukup memilih rentang yang digambar.
// ❓ asumsi: ukuran petak penyatuan titik (meter). Dipakai hanya bila satu petak tampil paling besar sekitar satu piksel.
export const FAR_CELLS = [0.06, 0.12, 0.24];
// ❓ asumsi: potongan yang luas permukaannya berubah lebih dari ini tetap memakai bentuk sebelumnya,
// agar pagar, rangka dan pipa tipis tidak hilang.
const AREA_MIN = 0.85, AREA_MAX = 1.15;
const WELD = 2000; // titik berjarak di bawah 0,5 mm dianggap menempel

class Grow {
  constructor(Type, size) { this.data = new Type(size); this.length = 0; }
  room(extra) {
    if (this.length + extra <= this.data.length) return;
    const next = new this.data.constructor(Math.max(this.data.length * 2, this.length + extra));
    next.set(this.data);
    this.data = next;
  }
}

// Tabel titik: empat bilangan bulat -> nomor urut. Jauh lebih cepat daripada Map bertulisan.
class Table {
  constructor(size) {
    let cap = 64;
    while (cap < size * 2) cap *= 2;
    this.slots = new Int32Array(cap);
    this.keys = new Int32Array(size * 4);
    this.used = new Int32Array(size);
    this.count = 0;
  }
  id(a, b, c, d) {
    const { slots, keys } = this, mask = slots.length - 1;
    let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791) ^ Math.imul(d, 50331653);
    h = (h ^ h >>> 15) & mask;
    for (;; h = (h + 1) & mask) {
      const at = slots[h] - 1;
      if (at < 0) {
        const i = this.count++;
        slots[h] = i + 1;
        this.used[i] = h;
        keys[i * 4] = a; keys[i * 4 + 1] = b; keys[i * 4 + 2] = c; keys[i * 4 + 3] = d;
        return i;
      }
      const k = at * 4;
      if (keys[k] === a && keys[k + 1] === b && keys[k + 2] === c && keys[k + 3] === d) return at;
    }
  }
  clear() {
    for (let i = 0; i < this.count; i++) this.slots[this.used[i]] = 0;
    this.count = 0;
  }
}

// Sumbu utama potongan (Jacobi 3×3), agar balok miring ikut dihitung menurut arah panjangnya.
const A = new Float64Array(9), V = new Float64Array(9);
function mainAxes(list, from, to, px, py, pz) {
  let x = 0, y = 0, z = 0;
  const n = to - from;
  for (let i = from; i < to; i++) { const p = list[i]; x += px[p]; y += py[p]; z += pz[p]; }
  x /= n; y /= n; z /= n;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let i = from; i < to; i++) {
    const p = list[i], a = px[p] - x, b = py[p] - y, c = pz[p] - z;
    xx += a * a; xy += a * b; xz += a * c; yy += b * b; yz += b * c; zz += c * c;
  }
  A.set([xx, xy, xz, xy, yy, yz, xz, yz, zz]);
  V.set([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const small = (xx + yy + zz) * 1e-7;
  for (let turn = 0; turn < 12; turn++) {
    let p = 0, q = 1;
    if (Math.abs(A[2]) > Math.abs(A[1])) q = 2;
    if (Math.abs(A[5]) > Math.abs(A[p * 3 + q])) { p = 1; q = 2; }
    const off = A[p * 3 + q];
    if (Math.abs(off) <= small) break;
    const angle = 0.5 * Math.atan2(2 * off, A[q * 3 + q] - A[p * 3 + p]), c = Math.cos(angle), s = Math.sin(angle);
    for (let k = 0; k < 3; k++) {
      const a = A[k * 3 + p], b = A[k * 3 + q];
      A[k * 3 + p] = c * a - s * b; A[k * 3 + q] = s * a + c * b;
    }
    for (let k = 0; k < 3; k++) {
      const a = A[p * 3 + k], b = A[q * 3 + k];
      A[p * 3 + k] = c * a - s * b; A[q * 3 + k] = s * a + c * b;
      const v = V[k * 3 + p], w = V[k * 3 + q];
      V[k * 3 + p] = c * v - s * w; V[k * 3 + q] = s * v + c * w;
    }
  }
}

// geometry harus berindeks. counts = batas indeks per tingkat ukuran (detail.js), owner = nomor benda asal tiap titik.
// Mengembalikan daftar { cell, start, counts } untuk dipilih detail.js, atau null bila tidak ada yang bisa dihemat.
export function addFarShapes(g, counts, limits, owner) {
  const index = g.index.array, total = index.length;
  if (total < 900) return null;
  const { position, normal } = g.attributes, points = position.count;
  const P = position.array, N = normal.array;
  const rest = Object.entries(g.attributes).filter(([name]) => name !== 'position' && name !== 'normal');
  const newP = new Grow(Float32Array, 3000), newN = new Grow(Float32Array, 3000), from = new Grow(Uint32Array, 1000);
  const levels = FAR_CELLS.map(cell => ({ cell, index: new Grow(Uint32Array, total >> 2), counts: [] }));

  let widest = 0;
  for (let b = 0; b < counts.length; b++) widest = Math.max(widest, counts[b] - (counts[b - 1] ?? 0));
  const weld = new Table(widest), cells = new Table(widest), corners = new Table(widest);
  const id = new Int32Array(widest), parent = new Int32Array(widest);
  const px = new Float64Array(widest), py = new Float64Array(widest), pz = new Float64Array(widest);
  const cellOf = new Int32Array(widest), nearest = new Float64Array(widest), rep = new Int32Array(widest);
  const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };

  for (let b = 0; b < counts.length; b++) {
    const first = counts[b - 1] ?? 0, n = counts[b] - first;
    if (n) simplifyBin(first, n, limits[b - 1] ?? Infinity);
    for (const level of levels) level.counts.push(level.index.length);
  }

  function simplifyBin(first, n, biggest) {
    weld.clear();
    for (let i = 0; i < n; i++) {
      const v = index[first + i], x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], before = weld.count;
      const w = weld.id(Math.round(x * WELD), Math.round(y * WELD), Math.round(z * WELD), owner ? owner[v] : 0);
      if (w === before) { parent[w] = w; px[w] = x; py[w] = y; pz[w] = z; }
      id[i] = w;
      if (i % 3) parent[find(w)] = find(id[i - i % 3]);
    }
    // Kumpulkan titik dan segitiga per potongan yang saling menempel.
    const pieces = new Int32Array(weld.count).fill(-1);
    let amount = 0;
    for (let w = 0; w < weld.count; w++) { const r = find(w); if (pieces[r] < 0) pieces[r] = amount++; }
    const triStart = new Int32Array(amount + 1), ptStart = new Int32Array(amount + 1);
    for (let i = 0; i < n; i += 3) triStart[pieces[find(id[i])] + 1]++;
    for (let w = 0; w < weld.count; w++) ptStart[pieces[find(w)] + 1]++;
    for (let i = 0; i < amount; i++) { triStart[i + 1] += triStart[i]; ptStart[i + 1] += ptStart[i]; }
    const tris = new Int32Array(n / 3), pts = new Int32Array(weld.count);
    const a = triStart.slice(), c = ptStart.slice();
    for (let i = 0; i < n; i += 3) tris[a[pieces[find(id[i])]]++] = i;
    for (let w = 0; w < weld.count; w++) pts[c[pieces[find(w)]]++] = w;
    for (let k = 0; k < amount; k++) simplifyPiece(first, tris, triStart[k], triStart[k + 1], pts, ptStart[k], ptStart[k + 1], biggest);
  }

  function area(a, b, c) {
    const ax = px[b] - px[a], ay = py[b] - py[a], az = pz[b] - pz[a], bx = px[c] - px[a], by = py[c] - py[a], bz = pz[c] - pz[a];
    face[0] = ay * bz - az * by; face[1] = az * bx - ax * bz; face[2] = ax * by - ay * bx;
    return Math.hypot(face[0], face[1], face[2]);
  }

  function simplifyPiece(first, tris, t0, t1, pts, p0, p1, biggest) {
    // Bentuk yang dipakai tingkat sebelumnya; mulai dari bentuk asli.
    let last = null;
    const keep = level => {
      const out = level.index;
      if (last) {
        const n = last.to - last.from;
        out.room(n);
        out.data.set(last.list.data.subarray(last.from, last.to), out.length);
        out.length += n;
        return;
      }
      out.room((t1 - t0) * 3);
      for (let t = t0; t < t1; t++) for (let k = 0; k < 3; k++) out.data[out.length++] = index[first + tris[t] + k];
    };
    const simple = t1 - t0 <= 12; // kotak dan pelat sudah paling sederhana
    let whole = 0, ready = false, now = t1 - t0;
    const low = [0, 0, 0], span = [0, 0, 0];
    for (const level of levels) {
      if (biggest <= level.cell) continue; // sudah tidak digambar pada jarak ini
      if (simple) { keep(level); continue; }
      if (!ready) {
        ready = true;
        mainAxes(pts, p0, p1, px, py, pz);
        for (let k = 0; k < 3; k++) {
          let min = Infinity, max = -Infinity;
          for (let i = p0; i < p1; i++) {
            const w = pts[i], d = px[w] * V[k] + py[w] * V[k + 3] + pz[w] * V[k + 6];
            if (d < min) min = d;
            if (d > max) max = d;
          }
          low[k] = min; span[k] = max - min;
        }
        for (let t = t0; t < t1; t++) whole += area(id[tris[t]], id[tris[t] + 1], id[tris[t] + 2]);
      }
      // Paling sedikit dua petak per sumbu: balok tetap balok dan pipa menjadi segi delapan.
      const steps = span.map(s => s < 1e-4 ? 0 : Math.max(2, Math.ceil(s / level.cell)));
      cells.clear();
      for (let i = p0; i < p1; i++) {
        const w = pts[i];
        let far = 0;
        q[0] = q[1] = q[2] = 0;
        for (let k = 0; k < 3; k++) {
          if (!steps[k]) continue;
          const d = (px[w] * V[k] + py[w] * V[k + 3] + pz[w] * V[k + 6] - low[k]) / span[k] * steps[k];
          const near = Math.floor(d + 0.5), gap = (d - near) * span[k] / steps[k];
          q[k] = near;
          far += gap * gap;
        }
        const before = cells.count, cell = cells.id(q[0], q[1], q[2], 0);
        if (cell === before || far < nearest[cell] - 1e-9) { nearest[cell] = far; rep[cell] = w; }
        cellOf[w] = cell;
      }
      let count = 0, sum = 0;
      for (let t = t0; t < t1; t++) {
        const a = cellOf[id[tris[t]]], b = cellOf[id[tris[t] + 1]], c = cellOf[id[tris[t] + 2]];
        if (a === b || b === c || a === c) continue;
        const s = area(rep[a], rep[b], rep[c]);
        if (s > 1e-9) { count++; sum += s; }
      }
      if (count > now * 0.8 || sum < whole * AREA_MIN || sum > whole * AREA_MAX) { keep(level); continue; }
      now = count;
      corners.clear();
      const base = from.length, out = level.index, start = out.length;
      out.room(count * 3); newP.room(count * 9); newN.room(count * 9); from.room(count * 3);
      for (let t = t0; t < t1; t++) {
        const a = cellOf[id[tris[t]]], b = cellOf[id[tris[t] + 1]], c = cellOf[id[tris[t] + 2]];
        if (a === b || b === c || a === c) continue;
        const s = area(rep[a], rep[b], rep[c]);
        if (s <= 1e-9) continue;
        // Titik dipisah per arah permukaan, agar sudut tegas tetap tegas.
        const side = (Math.round(face[0] / s * 8) + 8) * 289 + (Math.round(face[1] / s * 8) + 8) * 17 + Math.round(face[2] / s * 8) + 8;
        for (let k = 0; k < 3; k++) {
          const cell = k === 0 ? a : k === 1 ? b : c, v = index[first + tris[t] + k];
          const before = corners.count, at = corners.id(cell, side, 0, 0);
          if (at === before) {
            const w = rep[cell];
            newP.data[newP.length++] = px[w]; newP.data[newP.length++] = py[w]; newP.data[newP.length++] = pz[w];
            newN.data[newN.length++] = 0; newN.data[newN.length++] = 0; newN.data[newN.length++] = 0;
            from.data[from.length++] = v;
          }
          const to = (base + at) * 3;
          for (let j = 0; j < 3; j++) newN.data[to + j] += N[v * 3 + j] * s; // sisi luas menentukan, agar dinding tetap rata
          out.data[out.length++] = points + base + at;
        }
      }
      last = { list: out, from: start, to: out.length };
    }
  }

  const useful = levels.filter((level, i) => level.index.length < (levels[i - 1]?.index.length ?? total) * 0.9);
  if (!useful.length) return null;
  const grow = (attribute, extra) => {
    const { array, itemSize, normalized } = attribute;
    const next = new array.constructor(array.length + from.length * itemSize);
    next.set(array);
    extra(next, array.length, itemSize, array);
    return new BufferAttribute(next, itemSize, normalized);
  };
  for (let i = 0; i < newN.length; i += 3) {
    const l = Math.hypot(newN.data[i], newN.data[i + 1], newN.data[i + 2]) || 1;
    for (let k = 0; k < 3; k++) newN.data[i + k] /= l;
  }
  g.setAttribute('position', grow(position, (next, at) => next.set(newP.data.subarray(0, newP.length), at)));
  g.setAttribute('normal', grow(normal, (next, at) => next.set(newN.data.subarray(0, newN.length), at)));
  for (const [name, attribute] of rest) {
    g.setAttribute(name, grow(attribute, (next, at, size, old) => {
      for (let i = 0; i < from.length; i++) for (let k = 0; k < size; k++) next[at + i * size + k] = old[from.data[i] * size + k];
    }));
  }
  const all = new (points + from.length > 65535 ? Uint32Array : Uint16Array)(useful.reduce((sum, l) => sum + l.index.length, total));
  all.set(index);
  let start = total;
  const far = useful.map(({ cell, index: list, counts: ends }) => {
    all.set(list.data.subarray(0, list.length), start);
    const level = { cell, start, counts: ends.map(end => start + end) };
    start += list.length;
    return level;
  });
  g.setIndex(new BufferAttribute(all, 1));
  return far;
}
const face = new Float64Array(3), q = new Int32Array(3);
