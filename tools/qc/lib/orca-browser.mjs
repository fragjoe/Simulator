// Driver tunggal browser bawaan Orca untuk seluruh QC PortSim (menggantikan Playwright/Chromium terpisah).
// Membuka tab latar belakang di browser Orca tanpa mengganggu tab viewer milik user, lalu menutupnya saat selesai.
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const TMP_DIR = path.join(ROOT, 'out', 'qc');
let evalSeq = 0;

function orcaExe() {
  return process.env.ORCA_CLI_COMMAND || 'orca';
}

export async function runOrca(args, { timeout = 120000 } = {}) {
  const exe = orcaExe();
  try {
    const { stdout } = await execFileAsync(exe, args, {
      cwd: ROOT,
      timeout,
      maxBuffer: 32 * 1024 * 1024,
      windowsHide: true,
    });
    const text = stdout.trim();
    if (!text) return null;
    const data = JSON.parse(text);
    if (data && data.ok === false) {
      throw new Error(data.error?.message || data.error?.code || JSON.stringify(data.error));
    }
    return data?.result ?? data;
  } catch (err) {
    if (err.stdout) {
      try {
        const parsed = JSON.parse(String(err.stdout).trim());
        if (parsed?.error) {
          throw new Error(`Orca CLI (${args[0]}): ${parsed.error.message || parsed.error.code || JSON.stringify(parsed.error)}`);
        }
      } catch (e2) {
        if (e2.message.startsWith('Orca CLI')) throw e2;
      }
    }
    throw new Error(`Gagal menjalankan Orca CLI (${exe} ${args.slice(0, 2).join(' ')}): ${err.message}`);
  }
}

export async function isUrlReachable(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

export async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await isUrlReachable(url)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

export async function ensureServer(preferredPort = 5173) {
  const host = `http://localhost:${preferredPort}`;
  if (await isUrlReachable(`${host}/studio/index.html`)) {
    return { baseUrl: host, port: preferredPort, ownsServer: false, close() {} };
  }
  const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
  const proc = spawn(pyCmd, ['-u', 'serve.py', String(preferredPort)], {
    cwd: ROOT,
    stdio: 'ignore',
    windowsHide: true,
  });
  await waitForUrl(`${host}/studio/index.html`, 15000);
  return {
    baseUrl: host,
    port: preferredPort,
    ownsServer: true,
    close() {
      try { proc.kill(); } catch {}
    },
  };
}

// Alamat pembuka yang memasang perekam error sebelum halaman tujuan dimuat (lihat buka.html).
function recordedUrl(url) {
  const u = new URL(url);
  return `${u.origin}/tools/qc/lib/buka.html?ke=${encodeURIComponent(u.pathname + u.search + u.hash)}`;
}

function makeLocator(page, steps) {
  const resolveExpr = `((steps) => {
    let nodes = [document];
    for (const s of steps) {
      let next = [];
      if (s.type === 'query') {
        for (const n of nodes) next.push(...n.querySelectorAll(s.selector));
        if (s.hasText) {
          next = next.filter((el) => (el.textContent || '').includes(s.hasText));
        }
      } else if (s.type === 'nth') {
        next = next.length ? next : nodes;
        next = next[s.index] ? [next[s.index]] : [];
      }
      nodes = next;
    }
    return nodes;
  })`;

  return {
    locator(selector, opts = {}) {
      return makeLocator(page, [...steps, { type: 'query', selector, hasText: opts.hasText || null }]);
    },
    first() {
      return makeLocator(page, [...steps, { type: 'nth', index: 0 }]);
    },
    nth(index) {
      return makeLocator(page, [...steps, { type: 'nth', index }]);
    },
    async count() {
      return await page.evaluate((st, src) => eval(src)(st).length, steps, resolveExpr);
    },
    async innerText() {
      return await page.evaluate((st, src) => {
        const el = eval(src)(st)[0];
        return el ? (el.innerText ?? el.textContent ?? '') : '';
      }, steps, resolveExpr);
    },
    async allTextContents() {
      return await page.evaluate((st, src) => eval(src)(st).map((el) => el.textContent ?? ''), steps, resolveExpr);
    },
    async isVisible() {
      return await page.evaluate((st, src) => {
        const el = eval(src)(st)[0];
        if (!el) return false;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0 && r.width > 0 && r.height > 0;
      }, steps, resolveExpr);
    },
    async boundingBox() {
      return await page.evaluate((st, src) => {
        const el = eval(src)(st)[0];
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      }, steps, resolveExpr);
    },
    async click() {
      const ok = await page.evaluate((st, src) => {
        const el = eval(src)(st)[0];
        if (!el) return false;
        el.scrollIntoView({ block: 'center' });
        el.click();
        return true;
      }, steps, resolveExpr);
      if (!ok) throw new Error(`Elemen tidak ditemukan untuk klik: ${JSON.stringify(steps)}`);
    },
    async selectOption(val) {
      const label = typeof val === 'string' ? val : (val?.label ?? val?.value ?? '');
      const ok = await page.evaluate((st, src, target) => {
        const el = eval(src)(st)[0];
        if (!el || el.tagName !== 'SELECT') return false;
        const opt = [...el.options].find((o) => o.value === target || o.textContent.trim() === target);
        if (!opt) return false;
        el.value = opt.value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }, steps, resolveExpr, label);
      if (!ok) throw new Error(`Opsi select '${label}' tidak ditemukan: ${JSON.stringify(steps)}`);
    },
    async check() {
      await page.evaluate((st, src) => {
        const el = eval(src)(st)[0];
        if (el && !el.checked) el.click();
      }, steps, resolveExpr);
    },
    async uncheck() {
      await page.evaluate((st, src) => {
        const el = eval(src)(st)[0];
        if (el && el.checked) el.click();
      }, steps, resolveExpr);
    },
    async isChecked() {
      return await page.evaluate((st, src) => {
        const el = eval(src)(st)[0];
        return Boolean(el && el.checked);
      }, steps, resolveExpr);
    },
  };
}

class OrcaPage {
  constructor(pageId, baseUrl) {
    this.pageId = pageId;
    this.baseUrl = baseUrl;
    this.listeners = { console: [], pageerror: [], response: [] };
    this.initScripts = [];
    this.seenConsole = 0;
    this.recorded = new Set(); // teks yang sudah dicatat perekam, agar tidak terhitung dua kali dari konsol Orca
    this.unheard = []; // error tanpa pendengar
    this.closed = false;
    this.mouse = {
      click: async (x, y) => {
        await runOrca(['mouse', 'click', '--page', this.pageId, '--x', String(Math.round(x)), '--y', String(Math.round(y)), '--json']);
      },
    };
  }

  on(event, fn) {
    if (!this.listeners[event]) return;
    this.listeners[event].push(fn);
    // Error yang datang sebelum pendengar dipasang tetap disampaikan.
    const early = this.unheard.filter((m) => m.event === event);
    this.unheard = this.unheard.filter((m) => m.event !== event);
    for (const m of early) fn(m.payload);
  }

  async addInitScript(fn) {
    this.initScripts.push(fn);
  }

  _emit(event, payload, text, isError = true) {
    const fns = this.listeners[event];
    if (fns.length && !this.closing) for (const fn of fns) fn(payload);
    else if (isError) this.unheard.push({ event, payload, text });
  }

  _emitConsole(type, text) {
    this._emit('console', { type: () => type, text: () => text }, text, type === 'error');
  }

  // Teruskan catatan perekam di halaman. null = perekam hilang karena halaman memuat ulang sendiri (live reload).
  async _deliver(log) {
    if (!log) {
      const text = 'Halaman memuat ulang sendiri saat QC (ada berkas yang berubah). Error di awalnya mungkin terlewat, ulangi QC.';
      this._emit('pageerror', new Error(text), text);
      await runOrca(['eval', '--page', this.pageId, '--expression', "import('/tools/qc/lib/perekam-error.js').then(() => 1)", '--json']);
      return;
    }
    for (const { kind, text } of log) {
      this.recorded.add(text.slice(0, 80));
      if (kind === 'uncaught') this._emit('pageerror', new Error(text), text);
      else if (kind === 'http') {
        const [status, url] = text.split(' ');
        this._emit('response', { status: () => Number(status), url: () => url }, `HTTP ${text}`);
      } else this._emitConsole(kind, text);
    }
  }

  async _syncRecorder() {
    if (this.closed) return;
    const res = await runOrca(['eval', '--page', this.pageId, '--expression', 'JSON.stringify(window.__qcDrain?.() ?? null)', '--json']);
    await this._deliver(JSON.parse(res?.result ?? 'null'));
  }

  // Konsol Orca melengkapi perekam dengan pesan dari browser sendiri, misalnya peringatan GPU.
  async _syncConsole() {
    if (this.closed) return;
    try {
      const res = await runOrca(['console', '--page', this.pageId, '--limit', '100', '--json']);
      const entries = res?.entries || [];
      if (entries.length < this.seenConsole) this.seenConsole = 0;
      for (let i = this.seenConsole; i < entries.length; i++) {
        const e = entries[i];
        const level = String(e.level || e.type || 'log').toLowerCase();
        const text = e.text || e.message || JSON.stringify(e);
        if (this.recorded.has(text.slice(0, 80))) continue;
        this._emitConsole(level === 'warn' ? 'warning' : level, text);
      }
      this.seenConsole = entries.length;
    } catch {
      /* abaikan bila tab sedang memuat */
    }
  }

  async getConsoleEntries() {
    const res = await runOrca(['console', '--page', this.pageId, '--limit', '200', '--json']);
    return res?.entries || [];
  }

  async _runInitScripts() {
    for (const fn of this.initScripts) {
      await this.evaluate(fn);
    }
  }

  async goto(url) {
    // Normalisasi 127.0.0.1 -> localhost bila port sama dengan baseUrl agar origin seragam
    const normUrl = url.replace(/^http:\/\/127\.0\.0\.1:/, 'http://localhost:');
    await this._syncRecorder(); // jangan sampai error halaman sebelumnya hilang
    await runOrca(['goto', '--page', this.pageId, '--url', recordedUrl(normUrl), '--json']);
    await runOrca(['wait', '--page', this.pageId, '--load', 'load', '--json']);
    this.seenConsole = 0;
    await this._syncRecorder();
    await this._runInitScripts();
    await this._syncConsole();
  }

  async reload() {
    const res = await runOrca(['eval', '--page', this.pageId, '--expression', 'location.href', '--json']);
    await this.goto(res.result);
  }

  async waitForTimeout(ms) {
    await new Promise((r) => setTimeout(r, ms));
  }

  async waitForSelector(selector, { timeout = 15000 } = {}) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const found = await this.evaluate((sel) => Boolean(document.querySelector(sel)), selector);
      if (found) return;
      await this.waitForTimeout(150);
    }
    throw new Error(`Timeout menunggu selector '${selector}'`);
  }

  locator(selector, opts = {}) {
    return makeLocator(this, [{ type: 'query', selector, hasText: opts.hasText || null }]);
  }

  async evalExpression(expression, { timeout = 120000 } = {}) {
    // Beri satu giliran setelah perintah selesai, supaya error yang menyusul ikut terbaca sebelum hasil dinilai.
    const wrapped = `(async () => {
      let __r;
      try {
        const __v = await (${expression});
        __r = { ok: true, value: __v === undefined ? null : __v };
      } catch (e) {
        __r = { ok: false, error: e?.stack || e?.message || String(e) };
      }
      await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
      __r.log = window.__qcDrain?.() ?? null;
      return JSON.stringify(__r);
    })()`;
    const res = await runOrca(['eval', '--page', this.pageId, '--expression', wrapped, '--json'], { timeout });
    const raw = res?.result;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : null;
    if (parsed) await this._deliver(parsed.log);
    await this._syncConsole();
    if (!parsed) return raw;
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.value;
  }

  async evaluate(fn, ...args) {
    fs.mkdirSync(TMP_DIR, { recursive: true });
    const name = `.eval-${process.pid}-${++evalSeq}.mjs`;
    const filePath = path.join(TMP_DIR, name);
    const body = typeof fn === 'function'
      ? `export default async function __qcEval() {\n  const __fn = ${fn.toString()};\n  const __args = ${JSON.stringify(args)};\n  return await __fn(...__args);\n}\n`
      : `export default async function __qcEval() {\n  return await (${fn});\n}\n`;
    fs.writeFileSync(filePath, body, 'utf8');
    try {
      return await this.evalExpression(`import('/out/qc/${name}').then((m) => m.default())`);
    } finally {
      try { fs.unlinkSync(filePath); } catch {}
    }
  }

  async screenshot(destPath) {
    const res = await runOrca(['screenshot', '--page', this.pageId, '--format', 'png', '--json']);
    const srcPath = res?.path || res?.file || res?.screenshotPath || (typeof res === 'string' ? res : null);
    if (!srcPath || !fs.existsSync(srcPath)) {
      throw new Error(`orca screenshot tidak mengembalikan path valid: ${JSON.stringify(res)}`);
    }
    if (destPath) {
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.copyFileSync(srcPath, destPath);
      return destPath;
    }
    return srcPath;
  }

  async close() {
    if (this.closed) return;
    this.closing = true; // hasil sudah dinilai: error yang tersisa dicetak sendiri dan menggagalkan QC
    try {
      await this._syncRecorder();
    } catch (err) {
      this.unheard.push({ event: 'pageerror', text: `Perekam error tidak terbaca: ${err.message}` });
    }
    await this._syncConsole();
    this.closed = true;
    if (this.unheard.length) {
      console.log(`[FAIL] ${this.unheard.length} error halaman di luar penilaian QC:`);
      for (const m of this.unheard.slice(0, 10)) console.log(`  - ${m.text}`);
      process.exitCode = 1;
    }
    try {
      await runOrca(['tab', 'close', '--page', this.pageId, '--json']);
    } catch {
      /* tab mungkin sudah ditutup */
    }
  }
}

export async function launchOrcaBrowser({ port = 5173 } = {}) {
  const server = await ensureServer(port);
  const pages = [];
  return {
    baseUrl: server.baseUrl,
    port: server.port,
    async newPage({ url } = {}) {
      const target = url || `${server.baseUrl}/tools/qc/runner.html`;
      const created = await runOrca(['tab', 'create', '--url', recordedUrl(target), '--json']);
      const pageId = created?.browserPageId || created?.tab?.browserPageId || created?.pageId;
      if (!pageId) throw new Error(`Gagal membaca browserPageId dari orca tab create: ${JSON.stringify(created)}`);
      await runOrca(['wait', '--page', pageId, '--load', 'load', '--json']);
      const page = new OrcaPage(pageId, server.baseUrl);
      pages.push(page);
      return page;
    },
    async close() {
      for (const p of pages) await p.close();
      server.close();
    },
  };
}
