#!/usr/bin/env python3
"""Genera fuentes/fuentes.css y fuentes/fuentes.json a partir de las tipografías de fuentes/ (sin tocar los archivos de fuente).
Para que todas se vean parecidas y no cambien el tamaño de ningún recuadro:
 - size-adjust: iguala el "tamaño visual" (media de altura de mayúsculas y de x) y limita la anchura media de los nombres.
 - ascent-override / descent-override / line-gap-override: misma caja de línea para todas, así no cambia la altura.
Uso: python3 scripts/gen_fuentes.py  (lee fuentes/lista.json: [id, nombre, archivo, solo_mayusculas])"""
import json, os
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fuentes")
LISTA = json.load(open(os.path.join(R, "lista.json"), encoding="utf-8"))
NOMBRES = ["AaronBTA", "Gloomy", "Metriqueo", "NRK", "Panto VI", "Pautist", "Sati", "Shettou"]
REF_VIS, REF_AVG = 0.72, 0.56   # tamaño visual y anchura media (em) de la letra normal (Barlow Condensed)
BOOST = {'ethnocentric': 1.15}   # ajuste manual por fuente (tamaño visual)
ASC, DESC = 0.95, 0.27          # caja de línea común (em)
css, meta = [], []
for i, n, f, up in LISTA:
    t = TTFont(os.path.join(R, f)); gs = t.getGlyphSet(); cm = t.getBestCmap(); upm = t["head"].unitsPerEm
    def top(ch):
        for c in (ch, ch.upper(), ch.lower()):
            if ord(c) in cm:
                bp = BoundsPen(gs); gs[cm[ord(c)]].draw(bp); return bp.bounds[3] / upm
        return 0.7
    cap, xh = top("H"), top("x")
    vis = (cap + xh) / 2
    hm = t["hmtx"]; txt = "".join(NOMBRES)
    avg = sum(hm[cm[ord(c)]][0] for c in txt if ord(c) in cm) / upm / len(txt)
    sa = min(REF_VIS / vis, REF_AVG * 1.15 / avg, 1.5)
    sa = max(sa, 0.5) * BOOST.get(i, 1)
    fmt = "opentype" if f.lower().endswith(".otf") else "truetype"
    css.append('@font-face{font-family:"pf-%s";src:url("%s") format("%s");font-display:swap;size-adjust:%d%%;ascent-override:%d%%;descent-override:%d%%;line-gap-override:0%%}' % (i, f, fmt, round(sa * 100), round(ASC / sa * 100), round(DESC / sa * 100)))
    meta.append({"id": i, "n": n, "up": up, "sa": round(sa, 2)})
open(os.path.join(R, "fuentes.css"), "w").write("\n".join(css) + "\n")
json.dump(meta, open(os.path.join(R, "fuentes.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(meta), "fuentes;", "size-adjust min/max", min(m["sa"] for m in meta), max(m["sa"] for m in meta))
