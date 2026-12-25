#!/usr/bin/env python3
"""Build every site into dist/.

dist/index.html             landing page
dist/assets/core.css|js     shared styles and engine
dist/<sport>/index.html     one site per sport (loads ../assets/core.* and ./sport.js)
dist/standalone/<sport>.html  the same site as a single self-contained file
"""
import hashlib, json, pathlib, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
CORE_JS = "sport util charts data ui stats home player team lab compare extras today game market season main".split()
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600;700&display=swap">'

SPORTS = json.loads((ROOT / "sports" / "sports.json").read_text())


def read(p):
    # normalise "sports/epl/../soccer/x.js" so a site can borrow files from a shared folder that has no directory of its own
    import os
    return pathlib.Path(os.path.normpath(ROOT / p)).read_text()


def core_js():
    return "\n".join(read(f"core/js/{n}.js") for n in CORE_JS)


def sport_js(s):
    files = SPORTS[s]["files"]
    return "\n".join(read(f"sports/{s}/{f}.js") for f in files) + "\nboot();\n"


SITE_URL = "https://ian-ressler2.github.io/sports-index"


def share_tags(title, desc, path, image):
    """what a chat or social app reads to draw a preview of a shared link; it needs full addresses"""
    return (f'<meta property="og:type" content="website">\n<meta property="og:site_name" content="Sports Index">\n<meta property="og:title" content="{title}">\n'
            f'<meta property="og:description" content="{desc}">\n<meta property="og:url" content="{SITE_URL}/{path}">\n'
            f'<meta property="og:image" content="{SITE_URL}/assets/img/{image}.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
            '<meta name="twitter:card" content="summary_large_image">')


def app_tags(up):
    """lets a phone add the site to its home screen and open it full screen; `up` is the way back to the site's root"""
    return (f'<link rel="manifest" href="{up}manifest.webmanifest">\n<link rel="apple-touch-icon" href="{up}assets/img/icon-180.png">\n'
            '<meta name="theme-color" content="#0d1318">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Sports Index">')


def manifest():
    icons = [{"src": f"assets/img/icon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png", "purpose": p} for n in (192, 512) for p in ("any", "maskable")]
    return json.dumps({"name": "Sports Index", "short_name": "Sports Index", "description": "Stats, standings and playoff odds.", "start_url": "./", "scope": "./",
                       "display": "standalone", "background_color": "#0d1318", "theme_color": "#0d1318", "icons": icons}, indent=1)


def page(title, desc, sport, body_css, head_extra, scripts_html, icon):
    return f"""<!doctype html>
<html lang="en" data-sport="{sport}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="icon" href="{icon}">
{FONTS}
{head_extra}
</head>
<body>
{scripts_html}
</body>
</html>
"""


def stamp(text):
    """a short content hash for asset addresses, so a browser never pairs a new page with a cached old script"""
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]


def theme_css(meta):
    t = meta.get("theme")
    if not t:
        return ""
    def blk(d):
        return ";".join(f"--{k}:{v}" for k, v in d.items())
    return (f':root{{{blk(t["light"])}}}\n@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{{blk(t["dark"])}}}}}\n'
            f':root[data-theme="dark"]{{{blk(t["dark"])}}}\n')


def icon(color):
    c = color.replace("#", "%23")
    return f"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230d1318'/%3E%3Cpath d='M16 5l11 11-11 11L5 16z' fill='none' stroke='{c}' stroke-width='2.4'/%3E%3C/svg%3E"


def build():
    DIST.mkdir(exist_ok=True)
    (DIST / "assets").mkdir(exist_ok=True)
    (DIST / "manifest.webmanifest").write_text(manifest())
    base_css = read("core/css/base.css") + read("core/css/design.css")
    (DIST / "assets" / "core.css").write_text(base_css)
    cj = core_js()
    (DIST / "assets" / "core.js").write_text(cj)
    shutil.copytree(ROOT / "landing" / "img", DIST / "assets" / "img", dirs_exist_ok=True)
    for s, meta in SPORTS.items():
        d = DIST / s
        d.mkdir(exist_ok=True)
        if meta.get("static"):
            # a hand-written page that does not use the stats engine; it still gets the shared stylesheet and the theme tokens
            (d / "index.html").write_text(read(f"sports/{s}/{meta['static']}").replace("<!--THEME-->", theme_css(meta)).replace("../assets/core.css", f"../assets/core.css?v={stamp(base_css)}")
                                          .replace("</head>", share_tags(f'{meta["name"]} · {meta["short"]}', meta["desc"], f"{s}/", f"og-{s}") + "\n" + app_tags("../") + "\n</head>", 1))
            print(f"{s}: static page")
            continue
        sj = sport_js(s)
        (d / "sport.js").write_text(sj)
        theme = theme_css(meta)
        title = f'{meta["name"]} · {meta["short"]} stats'
        html = page(title, meta["desc"], s, "", share_tags(title, meta["desc"], f"{s}/", f"og-{s}") + "\n" + app_tags("../") + f'\n<link rel="stylesheet" href="../assets/core.css?v={stamp(base_css)}">\n<style>\n{theme}\n</style>',
                    f'<script src="../assets/core.js?v={stamp(cj)}"></script>\n<script src="sport.js?v={stamp(sj)}"></script>', icon(meta["accent"]))
        (d / "index.html").write_text(html)
        single = page(title, meta["desc"], s, "", f"<style>\n{base_css}\n{theme}\n</style>", f"<script>\n{cj}\n</script>\n<script>\n{sj}\n</script>", icon(meta["accent"]))
        (DIST / "standalone").mkdir(exist_ok=True)
        (DIST / "standalone" / f"{s}.html").write_text(single)
        print(f"{s}: {len(single)//1024} KB standalone")
    land = ROOT / "landing"
    if land.exists():
        lcss = read("landing/landing.css")
        ljs = read("landing/landing.js")
        sports_json = json.dumps({k: {**{x: v[x] for x in ("name", "short", "desc", "accent", "tagline")}, "light": (v.get("theme") or {}).get("light", {}).get("acc", v["accent"])} for k, v in SPORTS.items()})
        html = page("Sports Index · stats for every sport", "Leaderboards, percentiles, charts and a stat lab for baseball, hockey, basketball, football and more.", "landing", "",
                    share_tags("Sports Index · stats for every sport", "Leaderboards, percentiles, charts and playoff odds for eleven sports sites.", "", "og") + "\n" + app_tags("") + f"\n<style>\n{base_css}\n{lcss}\n</style>", f"<script>const SPORTS_META = {sports_json};</script>\n<script>\n{ljs}\n</script>", icon("#ff8a4c"))
        (DIST / "index.html").write_text(html)
        print("landing built")


if __name__ == "__main__":
    build()
