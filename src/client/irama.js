// Irama frame: pilih laju yang sanggup dijaga (60, 40, 30, ... sesuai layar) daripada naik turun.
// Kerja = waktu dari awal menggambar sampai kartu grafis selesai.
const WINDOW = 45;

export function createPace(device) {
  const gaps = [], works = [];
  let period = 1000 / 60, step = 1, last = 0, skipped = 0, calm = 0;
  const middle = (list, at) => list.slice().sort((a, b) => a - b)[Math.floor(list.length * at)];

  function decide() {
    if (works.length < WINDOW) return;
    const work = middle(works, 0.85);
    works.length = 0;
    // Jangan lebih lambat dari sekitar 30 gambar per detik karena pilihan ini.
    const slowest = Math.max(1, Math.round(1000 / 30 / period));
    const fit = Math.min(slowest, Math.max(1, Math.ceil(work / (period * 0.95))));
    if (fit > step) { step = fit; calm = 0; }
    // ❓ asumsi: naik hanya setelah tiga kali berturut-turut ada sisa waktu 20%.
    else if (step > 1 && work < (step - 1) * period * 0.8) {
      if (++calm >= 3) { step--; calm = 0; }
    } else calm = 0;
  }

  return {
    // true bila frame layar ini perlu digambar
    ready(now) {
      const gap = now - last;
      last = now;
      if (gap > 3 && gap < 60) {
        gaps.push(gap);
        if (gaps.length >= 90) { period = Math.min(1000 / 30, middle(gaps, 0.2)); gaps.length = 0; }
      }
      if (++skipped < step) return false;
      skipped = 0;
      return true;
    },
    begin() {
      const start = performance.now();
      return () => {
        const cpu = performance.now() - start;
        const done = () => { works.push(Math.max(cpu, Math.min(performance.now() - start, 100))); decide(); };
        if (device) device.queue.onSubmittedWorkDone().then(done, () => {});
        else done();
      };
    },
    reset() { works.length = 0; calm = 0; skipped = step; last = 0; },
    get step() { return step; },
    get period() { return period; },
  };
}
