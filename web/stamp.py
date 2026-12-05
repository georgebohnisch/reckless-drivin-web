"""Tag the game's file references with a build id.

Replaces __BUILD__ in index.html and adds ?v=<id> to the index.js script tag,
where <id> is a hash of the built files. Browsers then fetch a new build as a
whole instead of mixing cached files from an older build with new ones.
Usage: python3 web/stamp.py dist
"""
import hashlib
import os
import re
import sys

out = sys.argv[1]
h = hashlib.sha256()
for name in ("index.js", "index.wasm", "index.data", "touch.js", "touch.css"):
    with open(os.path.join(out, name), "rb") as f:
        h.update(f.read())
build = h.hexdigest()[:10]
path = os.path.join(out, "index.html")
with open(path) as f:
    text = f.read()
text = text.replace("__BUILD__", build)
text, n = re.subn(r'src="?index\.js"?(?=[\s>])', 'src="index.js?v=%s"' % build, text)
assert n == 1, "index.js script tag not found"
with open(path, "w") as f:
    f.write(text)
print("build", build)
