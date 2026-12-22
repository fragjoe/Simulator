// Perekam error untuk QC. Dimuat buka.html sebelum skrip halaman mana pun, jadi error saat memuat ikut tercatat.
// `orca console` saja tidak cukup: ia baru merekam setelah dipanggil dan melewatkan error yang dilempar langsung (HISTORI §200).
(() => {
  if (window.__qcDrain) return;
  const MAX = 300;
  let log = [], extra = 0;
  const add = (kind, text) => { if (log.length < MAX) log.push({ kind, text: String(text).slice(0, 2000) }); else extra++; };
  const show = (v) => {
    if (v instanceof Error) return v.stack || `${v.name}: ${v.message}`;
    if (v && typeof v === 'object') { try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } }
    return String(v);
  };
  for (const [name, kind] of [['error', 'error'], ['warn', 'warning']]) {
    const original = console[name];
    console[name] = function (...args) {
      add(kind, args.map(show).join(' '));
      return original.apply(this, args);
    };
  }
  addEventListener('error', (e) => {
    const from = e.target;
    if (from && from !== window && from.tagName) add('uncaught', `gagal memuat <${from.tagName.toLowerCase()}> ${from.src || from.href || ''}`);
    else add('uncaught', e.error ? show(e.error) : `${e.message} (${e.filename}:${e.lineno})`);
  }, true);
  addEventListener('unhandledrejection', (e) => add('uncaught', `unhandledrejection: ${show(e.reason)}`));
  // fetch dicatat langsung: daftar 'resource' baru memuatnya setelah isi jawaban dibaca.
  const fetchOriginal = window.fetch;
  window.fetch = async function (...args) {
    const res = await fetchOriginal.apply(this, args);
    if (res.status >= 400) add('http', `${res.status} ${res.url}`);
    return res;
  };
  const responses = (list) => {
    for (const r of list) if (r.responseStatus >= 400 && r.initiatorType !== 'fetch') add('http', `${r.responseStatus} ${r.name}`);
  };
  const observer = new PerformanceObserver((list) => responses(list.getEntries()));
  observer.observe({ type: 'resource', buffered: true });
  window.__qcDrain = () => {
    responses(observer.takeRecords());
    if (extra) log.push({ kind: 'error', text: `${extra} pesan lain tidak dicatat (batas ${MAX})` });
    const out = log;
    log = []; extra = 0;
    return out;
  };
})();
