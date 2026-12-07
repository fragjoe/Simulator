# Server lokal untuk viewer.
# - Tanpa cache: setiap muat ulang selalu memakai file terbaru.
# - Live reload: memantau file .js/.css/.html; jika ada yang berubah,
#   halaman diberi tahu lewat /__live (Server-Sent Events) lalu memuat ulang sendiri.
import http.server, os, sys, threading, time

ROOT = os.path.dirname(os.path.abspath(__file__))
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


port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
threading.Thread(target=watcher, daemon=True).start()
http.server.ThreadingHTTPServer.allow_reuse_address = True
http.server.ThreadingHTTPServer.daemon_threads = True
with http.server.ThreadingHTTPServer(('', port), Handler) as httpd:
    httpd.serve_forever()
