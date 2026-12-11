"""Local-only static fixture, with Astro file-format extensionless paths."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit, unquote
import sys
from functools import partial
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        result=super().translate_path(path)
        candidate=Path(result)
        if not candidate.exists() and not candidate.suffix:
            html=candidate.with_suffix(".html")
            if html.is_file():
                return str(html)
        return result
ThreadingHTTPServer(("127.0.0.1",int(sys.argv[1])),partial(Handler,directory=sys.argv[2])).serve_forever()
