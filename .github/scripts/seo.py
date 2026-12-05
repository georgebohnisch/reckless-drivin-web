"""Add search and link-preview tags to the published pages.

Run by the Pages workflow only when the SITE_URL repository variable is set
(for example https://recklessdrivin.com), so forks and local builds get none
of this. Edits dist/ in place and writes dist/robots.txt.
"""
import html
import json
import os
import shutil

site = os.environ["SITE_URL"].rstrip("/")
image = site + "/social-preview.png"
shutil.copy("assets/social-preview.png", "dist/social-preview.png")

PAGES = {
    "dist/index.html": {
        "url": site + "/",
        "title": "Reckless Drivin' for the Web",
        "description": ("Play Reckless Drivin', the 2000 Mac shareware game by Jonas Echterhoff, "
                        "in your browser. Free, open source, and works with keyboard, gamepad or touch."),
        "game": True,
    },
    "dist/about.html": {
        "url": site + "/about.html",
        "title": "About Reckless Drivin' for the Web",
        "description": ("Credits and license for the web port of Reckless Drivin', built from the "
                        "original source code released under the MIT License."),
        "game": False,
    },
}

for path, page in PAGES.items():
    with open(path) as f:
        text = f.read()
    e = lambda s: html.escape(s, quote=True)
    tags = [
        '<meta name="description" content="%s">' % e(page["description"]),
        '<link rel="canonical" href="%s">' % e(page["url"]),
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Reckless Drivin\' for the Web">',
        '<meta property="og:title" content="%s">' % e(page["title"]),
        '<meta property="og:description" content="%s">' % e(page["description"]),
        '<meta property="og:url" content="%s">' % e(page["url"]),
        '<meta property="og:image" content="%s">' % e(image),
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
        '<meta name="twitter:title" content="%s">' % e(page["title"]),
        '<meta name="twitter:description" content="%s">' % e(page["description"]),
        '<meta name="twitter:image" content="%s">' % e(image),
    ]
    if page["game"]:
        data = {
            "@context": "https://schema.org",
            "@type": "VideoGame",
            "name": "Reckless Drivin'",
            "alternateName": page["title"],
            "url": page["url"],
            "description": page["description"],
            "image": image,
            "genre": "Racing",
            "gamePlatform": "Web browser",
            "applicationCategory": "Game",
            "operatingSystem": "Any",
            "author": {"@type": "Person", "name": "Jonas Echterhoff"},
            "isAccessibleForFree": True,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        }
        tags.append('<script type="application/ld+json">%s</script>'
                    % json.dumps(data, ensure_ascii=False).replace("</", "<\\/"))
    # Replace the page title, then add the tags before </head>.
    start, end = text.index("<title>"), text.index("</title>") + len("</title>")
    text = text[:start] + "<title>%s</title>" % html.escape(page["title"], quote=False) + text[end:]
    assert "</head>" in text, path
    text = text.replace("</head>", "".join(tags) + "</head>", 1)
    with open(path, "w") as f:
        f.write(text)

with open("dist/robots.txt", "w") as f:
    f.write("User-agent: *\nAllow: /\n")
print("SEO tags added for", site)
