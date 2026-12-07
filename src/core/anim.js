// Fungsi bantu gerak untuk demo looping. Semua menerima t = 0..1.

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, s) => a + (b - a) * s;

// Ease in-out halus
export const smooth = (x) => {
  x = clamp01(x);
  return x * x * (3 - 2 * x);
};

// Naik lalu turun dalam satu siklus (0 → 1 → 0), mulus di ujung → loop tanpa patah.
export const pingpong = (t) => 0.5 - 0.5 * Math.cos(t * Math.PI * 2);

// Bagian siklus: 0 sebelum a, naik halus a..b, 1 setelahnya.
export const seg = (t, a, b) => smooth((t - a) / (b - a));

// Naik di [a,b], tahan, turun di [c,d]. Cocok untuk "buka → tahan → tutup".
export const hold = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));

// Pantulan pegas teredam (untuk fender, tali). x = 0..1
export const spring = (x, k = 4, damp = 5) => 1 - Math.exp(-damp * x) * Math.cos(k * Math.PI * x);
