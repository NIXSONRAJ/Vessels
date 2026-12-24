#!/usr/bin/env python3
"""
VESSELS — Multi-threaded HTTP server with Byte-Range (206) support and clean MIME types.
Ensures instant parallel loading of WebP manga panels, atmospheric score (.ogg), and
all 27 chapters of neural female voice MP3 narration.
"""
import mimetypes
import os
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/json", ".json")

WEB_DIR = Path(__file__).resolve().parents[1]


class RangeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            return super().send_head()
        if not os.path.exists(path):
            self.send_error(404, "File not found")
            return None
        range_hdr = self.headers.get("Range")
        if not range_hdr:
            return super().send_head()

        m = re.match(r"bytes=(\d*)-(\d*)", range_hdr)
        if not m:
            return super().send_head()
        size = os.path.getsize(path)
        start = int(m.group(1)) if m.group(1) else 0
        end = int(m.group(2)) if m.group(2) else size - 1
        end = min(end, size - 1)
        if start >= size or start > end:
            self.send_error(416, "Requested Range Not Satisfiable")
            return None

        f = open(path, "rb")
        f.seek(start)
        length = end - start + 1
        ctype = self.guess_type(path)
        self.send_response(206)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(length))
        self.end_headers()
        self._range_remaining = length
        return f

    def copyfile(self, source, outputfile):
        rem = getattr(self, "_range_remaining", None)
        if rem is None:
            return super().copyfile(source, outputfile)
        bufsize = 64 * 1024
        while rem > 0:
            data = source.read(min(bufsize, rem))
            if not data:
                break
            outputfile.write(data)
            rem -= len(data)
        self._range_remaining = None


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
    srv = ThreadingHTTPServer(("127.0.0.1", port), RangeHandler)
    print(f"Serving VESSELS at http://127.0.0.1:{port} from {WEB_DIR}", flush=True)
    srv.serve_forever()
