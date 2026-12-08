# Server lokal untuk viewer.
# - Tanpa cache: setiap muat ulang selalu memakai file terbaru.
# - Live reload: memantau file .js/.css/.html; jika ada yang berubah,
#   halaman diberi tahu lewat /__live (Server-Sent Events) lalu memuat ulang sendiri.
import http.server, json, os, sys, threading, time

ROOT = os.path.dirname(os.path.abspath(__file__))
PRESETS_FILE = os.path.join(ROOT, 'src', 'assets', 'custom-presets.json')
WATCH_EXT = ('.js', '.css', '.html')
version = 0


def snapshot():
    files = {}
    for base, dirs, names in os.walk(ROOT):
        dirs[:] = [d for d in dirs if not d.startswith('.')]
        for n in names:
            if n.endswith(WATCH_EXT):
                p = os.path.join(base, n)
                try:
                    files[p] = os.stat(p).st_mtime
                except OSError:
                    pass
    return files


def watcher():
    global version
    last = snapshot()
    while True:
        time.sleep(0.4)
        now = snapshot()
        if now != last:
            last = now
            version += 1


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *a):
        pass

    def do_GET(self):
        if self.path != '/__live':
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream')
        self.end_headers()
        seen = version
        try:
            while True:
                if version != seen:
                    self.wfile.write(b'event: reload\ndata: 1\n\n')
                    self.wfile.flush()
                    return
                self.wfile.write(b': ping\n\n')
                self.wfile.flush()
                time.sleep(0.5)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != '/__save-presets':
            return self._send_json(404, {'ok': False, 'error': 'Endpoint tidak dikenal'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length <= 0 or length > 262144:
                return self._send_json(400, {'ok': False, 'error': 'Ukuran data tidak valid'})
            raw = self.rfile.read(length)
            data = json.loads(raw.decode('utf-8'))
            presets = data.get('presets') if isinstance(data, dict) else None
            if not isinstance(presets, dict):
                return self._send_json(400, {'ok': False, 'error': 'Format harus { "presets": { ... } }'})
            clean = {}
            for asset_id, items in presets.items():
                if not isinstance(asset_id, str) or not isinstance(items, dict):
                    continue
                valid_items = {k: v for k, v in items.items() if isinstance(k, str) and k.strip() and isinstance(v, dict)}
                if valid_items:
                    clean[asset_id] = valid_items
            os.makedirs(os.path.dirname(PRESETS_FILE), exist_ok=True)
            tmp = PRESETS_FILE + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump({'presets': clean}, f, indent=2, ensure_ascii=False)
                f.write('\n')
            os.replace(tmp, PRESETS_FILE)
            return self._send_json(200, {'ok': True, 'path': 'src/assets/custom-presets.json'})
        except Exception as err:
            return self._send_json(400, {'ok': False, 'error': str(err)})


port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
threading.Thread(target=watcher, daemon=True).start()
http.server.ThreadingHTTPServer.allow_reuse_address = True
http.server.ThreadingHTTPServer.daemon_threads = True
with http.server.ThreadingHTTPServer(('', port), Handler) as httpd:
    httpd.serve_forever()
