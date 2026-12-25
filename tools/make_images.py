"""Draw the link-preview cards (1200x630) and the home-screen icons into landing/img/. Run by hand after a site is added or renamed; the PNGs are committed.
Usage: python3 tools/make_images.py   (needs playwright, and a network for the fonts)"""
import json, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "landing" / "img"
FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=Geist:wght@500&display=swap">'

def card(eyebrow, title, line, color):
    return f"""<!doctype html>{FONT}<body style="margin:0;width:1200px;height:630px;background:linear-gradient(150deg,color-mix(in srgb,{color} 34%,#0d1318),#0d1318 62%);color:#f2f5f7;font-family:Geist,sans-serif;position:relative;overflow:hidden">
<div style="position:absolute;left:80px;top:70px;font:700 40px 'Barlow Condensed',sans-serif;letter-spacing:.04em">SPORTS<span style="color:#ff8a4c">INDEX</span></div>
<div style="position:absolute;left:80px;right:80px;bottom:80px">
<div style="font:700 34px 'Barlow Condensed',sans-serif;letter-spacing:.16em;color:{color};text-transform:uppercase">{eyebrow}</div>
<div style="font:700 150px/.95 'Barlow Condensed',sans-serif;text-transform:uppercase;margin:14px 0 24px">{title}</div>
<div style="font-size:34px;color:#aab6bf;max-width:900px">{line}</div></div>
<svg style="position:absolute;right:-40px;top:-40px;opacity:.5" width="460" height="460" viewBox="0 0 32 32" fill="none"><path d="M16 4l12 12-12 12L4 16z" stroke="{color}" stroke-width=".5"/><path d="M16 9l7 7-7 7-7-7z" stroke="{color}" stroke-width=".5"/></svg></body>"""

def icon(size):
    return f"""<!doctype html><body style="margin:0;width:{size}px;height:{size}px;background:#0d1318"><svg width="{size}" height="{size}" viewBox="0 0 32 32" fill="none"><path d="M16 6l10 10-10 10L6 16z" stroke="#ff8a4c" stroke-width="2.6"/><circle cx="16" cy="16" r="2.6" fill="#ff8a4c"/></svg></body>"""

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    sports = json.loads((ROOT / "sports" / "sports.json").read_text(encoding="utf-8"))
    shots = [("og", card("Stats for every sport", "Every stat,<br>ranked", "Leaderboards, percentiles, charts and playoff odds.", "#ff8a4c"), 1200, 630)]
    shots += [(f"og-{k}", card(v["short"], v["name"], v["tagline"], v["accent"]), 1200, 630) for k, v in sports.items()]
    shots += [(f"icon-{n}", icon(n), n, n) for n in (180, 192, 512)]
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page()
        for name, html, w, h in shots:
            pg.set_viewport_size({"width": w, "height": h}); pg.set_content(html, wait_until="networkidle"); pg.evaluate("document.fonts.ready")
            photo = name.startswith("og")  # JPEG for the big gradient cards, a fifth of the size
            pg.screenshot(path=str(OUT / (name + (".jpg" if photo else ".png"))), **({"type": "jpeg", "quality": 86} if photo else {}))
        b.close()
    print(len(shots), "images in", OUT)

if __name__ == "__main__": main()
