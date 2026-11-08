#!/usr/bin/env python3
"""App-Symbol aus der Druckseite (#icon) als PNG/ICO und Android-Mipmaps erzeugen.
Voraussetzung: npx vite build --config vite.druck.config.js"""
import pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent
O = R / "app" / "icon"
O.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(device_scale_factor=1024 / 378, viewport={"width": 600, "height": 600})
    pg.goto((R / "dist-druck/index.html").as_uri() + "#icon")
    pg.wait_for_function("window.__fertig")
    pg.locator("#icon").screenshot(path=str(O / "icon-1024.png"), omit_background=True)
im = Image.open(O / "icon-1024.png").convert("RGBA").resize((1024, 1024), Image.LANCZOS)
im.save(O / "icon-1024.png")
im.save(O / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
res = R / "app" / "android" / "app" / "src" / "main" / "res"
for d, n in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
    (res / f"mipmap-{d}").mkdir(parents=True, exist_ok=True)
    im.resize((n, n), Image.LANCZOS).save(res / f"mipmap-{d}" / "ic_launcher.png")
print("Icon fertig:", O)
