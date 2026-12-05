"""Serve the build folder for local testing.

Like python3 -m http.server, but sends Cache-Control: no-cache so browsers
(phones included) check for changed files on every load.
Usage: python3 web/serve.py dist 8080
"""
import functools
import http.server
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


folder, port = sys.argv[1], int(sys.argv[2])
server = http.server.ThreadingHTTPServer(("", port), functools.partial(Handler, directory=folder))
print("Serving %s on port %d (all interfaces)" % (folder, port))
server.serve_forever()
