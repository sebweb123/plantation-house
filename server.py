#!/usr/bin/env python3
"""Minimal static file server for local preview of the Plantation House homepage.
Reads PORT from the environment (falls back to 8123) and serves this file's
directory. Avoids `python -m http.server`, whose argparse default calls
os.getcwd() at import and can fail under a sandboxed launcher."""
import functools
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "8123"))

handler = functools.partial(SimpleHTTPRequestHandler, directory=ROOT)
httpd = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
print(f"Serving {ROOT} on http://127.0.0.1:{PORT}")
httpd.serve_forever()
