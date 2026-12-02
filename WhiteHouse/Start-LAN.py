from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
from urllib.parse import urlsplit


HERE = Path(__file__).resolve().parent
DIST = HERE / "dist"
ROOT = DIST if (DIST / "index.html").is_file() else HERE
INDEX = ROOT / ("index.html" if (ROOT / "index.html").is_file() else "White-House.html")
DOWNLOADS = ROOT / "downloads" if (ROOT / "downloads").is_dir() else ROOT
ROUTES = {"/": INDEX, "/index.html": INDEX, "/White-House.html": INDEX}
for name in ("White-House.glb", "White-House-ThreeJS.zip"):
    ROUTES["/downloads/" + name] = DOWNLOADS / name


class ModelHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return str(ROUTES[urlsplit(path).path])

    def send_head(self):
        resource = ROUTES.get(urlsplit(self.path).path)
        if resource is None or not resource.is_file():
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        return super().send_head()


if __name__ == "__main__":
    if not INDEX.is_file():
        raise SystemExit("Place this file beside White-House.html, or run npm run build first.")
    port = 43170
    try:
        server = ThreadingHTTPServer(("0.0.0.0", port), partial(ModelHandler, directory=ROOT))
    except OSError as error:
        raise SystemExit(f"Could not start the preview on port {port}: {error}")
    addresses = {info[4][0] for info in socket.getaddrinfo(socket.gethostname(), port, socket.AF_INET)}
    for address in sorted(addresses):
        print(f"http://{address}:{port}/", flush=True)
    print("Keep this window open. Press Ctrl+C to stop.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
