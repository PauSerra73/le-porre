#!/usr/bin/env python3
"""Genera las colecciones de Escudos (k="esc") y Estadios (k="est") y las añade a datos/cromos.json (quita antes las que ya hubiera: se puede repetir).
Sin rareza real: todas son r="Especial" y valen lo mismo. Salen 1 por sobre. y = año de fundación del club (escudo) o de inauguración del estadio (estadio).
Si existe datos/estadios/<código>.webp se usa como foto del estadio (campo f)."""
import json, re, os
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
RAR = {"RMA":"Ídolo","BAR":"Ídolo","ATM":"Crack","ATH":"Crack","SEV":"Crack","VAL":"Crack","BET":"Estrella","RSO":"Estrella","VIL":"Estrella","CEL":"Estrella",
       "ESP":"Titular","GET":"Titular","OSA":"Titular","RAY":"Titular","ALA":"Titular","DEP":"Titular","ELC":"Rotación","LEV":"Rotación","MGA":"Rotación","RAC":"Rotación"}
FUND = {"ALA":1921,"ATH":1898,"ATM":1903,"BAR":1899,"BET":1907,"CEL":1923,"DEP":1906,"ELC":1923,"ESP":1900,"GET":1983,"LEV":1909,"MGA":1948,"OSA":1920,"RAC":1913,"RAY":1924,"RMA":1902,"RSO":1909,"SEV":1890,"VAL":1919,"VIL":1923}
EST = {"ALA":("Mendizorrotza","Vitoria",1924),"ATH":("San Mamés","Bilbao",2013),"ATM":("Metropolitano","Madrid",1994),"BAR":("Camp Nou","Barcelona",1957),
       "BET":("La Cartuja","Sevilla",1999),"CEL":("Balaídos","Vigo",1928),"DEP":("Riazor","A Coruña",1944),"ELC":("Martínez Valero","Elche",1976),
       "ESP":("RCDE Stadium","Cornellà",2009),"GET":("Coliseum","Getafe",1998),"LEV":("Ciutat València","Valencia",1969),"MGA":("La Rosaleda","Málaga",1941),
       "OSA":("El Sadar","Pamplona",1967),"RAC":("El Sardinero","Santander",1988),"RAY":("Vallecas","Madrid",1976),"RMA":("Bernabéu","Madrid",1947),
       "RSO":("Reale Arena","San Sebastián",1993),"SEV":("Sánchez-Pizjuán","Sevilla",1958),"VAL":("Mestalla","Valencia",1923),"VIL":("La Cerámica","Vila-real",1923)}
html = open(os.path.join(RAIZ, "index.html"), encoding="utf-8").read()
K = dict((c, (a, b)) for c, a, b in re.findall(r"(\w{3}):\['(#\w+)','(#\w+)'", html[html.index("const K={"):html.index("const K={")+1500]))
T = dict(re.findall(r"(\w{3}):'([^']+)'", html[html.index("const T={"):html.index("const T={")+500]))
col = lambda c: {"VAL":"#e9801c"}.get(c) or (K[c][1] if K[c][0].lower() in ("#fff", "#ffffff") else K[c][0])
p = os.path.join(RAIZ, "datos", "cromos.json"); d = [c for c in json.load(open(p, encoding="utf-8")) if c.get("k") not in ("esc", "est", "ent", "mvp", "esp", "ido", "leg")]
for c in sorted(RAR, key=lambda c: T[c]):
    d.append({"id": f"esc-{c.lower()}", "n": T[c], "eq": T[c], "c": c.lower(), "k": "esc", "r": "Especial", "t": [], "y": FUND[c], "col": col(c)})
for c in sorted(RAR, key=lambda c: T[c]):
    n, ciu, y = EST[c]
    d.append({"id": f"est-{c.lower()}", "n": n, "eq": T[c], "c": c.lower(), "k": "est", "r": "Especial", "t": [], "y": y, "ciu": ciu, "col": col(c)})
    if os.path.exists(os.path.join(RAIZ, "datos", "estadios", f"{c.lower()}.webp")): d[-1]["f"] = f"datos/estadios/{c.lower()}.webp"
CORTO = {"ALA":"Quique S. Flores","ATM":"Diego Simeone","RSO":"P. Matarazzo","SEV":"García Plaza","RAC":"José Alberto","BET":"M. Pellegrini"}
# Entrenadores actuales (uno por club) desde datos/cromos_equipos.csv; foto si existe cromos/<id>.webp
import csv
for r in csv.DictReader(open(os.path.join(RAIZ, "datos", "cromos_equipos.csv"), encoding="utf-8-sig"), delimiter=";"):
    if r["tipo"] != "Entrenador" or r["detalle"] != "actual": continue
    e = {"id": "ent-" + r["codigo"].lower(), "n": CORTO.get(r["codigo"], r["nombre"]), "eq": T[r["codigo"]], "c": r["codigo"].lower(), "k": "ent", "r": "Especial", "t": [], "col": col(r["codigo"])}
    if os.path.exists(os.path.join(RAIZ, "cromos", r["id"] + ".webp")): e["f"] = "cromos/" + r["id"] + ".webp"
    d.append(e)
# Cartas de jugador con foto a sangre (k mvp / esp). th = tema de color: mvp granate y negro, oro (Balon de Oro), rosa. m = texto de la barra. Rareza Ídolo (valen como Ídolo).
ESPECIALES = [
    ("mvp-raphinha", "Raphinha", "BAR", "DEL", "11", "mvp", "MVP Ago-Sep", "mvp"),
    ("mvp-mbappe", "Kylian Mbappé", "RMA", "DEL", "10", "mvp", "MVP Octubre", "mvp"),
    ("mvp-zabiri", "Yassir Zabiri", "RAC", "DEL", "21", "mvp", "MVP Noviembre", "mvp"),
    ("esp-rodri", "Rodri", "BAR", "MED", "16", "esp", "Balón de Oro", "oro"),
    ("esp-bdo-messi", "Lionel Messi", "BAR", "DEL", "10", "esp", "Balón de Oro", "oro"),
    ("esp-bdo-cristiano", "Cristiano", "RMA", "DEL", "7", "esp", "Balón de Oro", "oro"),
    ("esp-bdo-ronaldinho", "Ronaldinho", "BAR", "DEL", "10", "esp", "Balón de Oro", "oro"),
    ("esp-bdo-benzema", "Karim Benzema", "RMA", "DEL", "9", "esp", "Balón de Oro", "oro"),
    ("esp-bdo-modric", "Luka Modric", "RMA", "MED", "10", "esp", "Balón de Oro", "oro"),
    ("esp-bdo-dembele", "Ousmane Dembélé", "BAR", "DEL", "7", "esp", "Balón de Oro", "oro"),
    ("ido-sadiq", "Umar Sadiq", "VAL", "DEL", "", "ido", "Ídolo", "rosa"),
    ("esp-vinicius", "Vinícius Jr", "RMA", "DEL", "7", "esp", "Balón de Playa", "rosa"),
]
for id_, n, c, pos, dor, k, m, th in ESPECIALES:
    e = {"id": id_, "n": n, "eq": T[c], "c": c.lower(), "pos": pos, "r": "Ídolo", "t": [], "k": k, "m": m, "th": th}
    if id_ == "esp-vinicius": e["h"] = 1  # easter egg: oculta en el álbum hasta que se consigue
    if id_ == "ido-sadiq": e["h"] = 1  # colección Ídolos congelada: oculta y fuera de los sobres hasta que exista el sobre ídolo
    if dor: e["d"] = dor
    if os.path.exists(os.path.join(RAIZ, "cromos", id_ + ".webp")): e["f"] = "cromos/" + id_ + ".webp"
    d.append(e)
# Leyendas (históricos de LaLiga, k leg): jugadores recortados sobre negro y plata. SOLO se añade la carta si existe su foto cromos/leg-<id>.webp.
# (id, nombre en la carta, club, posición, dorsal)
LEYENDAS = [
    ("messi", "Lionel Messi", "BAR", "DEL", "10"), ("xavi", "Xavi Hernández", "BAR", "MED", "6"), ("iniesta", "Andrés Iniesta", "BAR", "MED", "8"),
    ("puyol", "Carles Puyol", "BAR", "DEF", "5"), ("ronaldinho", "Ronaldinho", "BAR", "DEL", "10"), ("suarez", "Luis Suárez", "BAR", "DEL", "9"),
    ("cristiano", "Cristiano", "RMA", "DEL", "7"), ("ramos", "Sergio Ramos", "RMA", "DEF", "4"), ("casillas", "Iker Casillas", "RMA", "POR", "1"),
    ("benzema", "Karim Benzema", "RMA", "DEL", "9"), ("modric", "Luka Modric", "RMA", "MED", "10"), ("kroos", "Toni Kroos", "RMA", "MED", "8"),
    ("raul", "Raúl", "RMA", "DEL", "7"), ("zidane", "Zinedine Zidane", "RMA", "MED", "5"),
    ("torres", "Fernando Torres", "ATM", "DEL", "9"), ("forlan", "Diego Forlán", "ATM", "DEL", "7"),
    ("toquero", "Toquero", "ATH", "DEL", "2"), ("aduriz", "Aritz Aduriz", "ATH", "DEL", "20"),
    ("villa", "David Villa", "VAL", "DEL", "7"), ("riquelme", "Riquelme", "VIL", "MED", "8"), ("tamudo", "Raúl Tamudo", "ESP", "DEL", "9"),
    ("valeron", "Valerón", "DEP", "MED", "21"), ("munitis", "Munitis", "RAC", "DEL", ""), ("navas", "Jesús Navas", "SEV", "DEL", "16"), ("joaquin", "Joaquín", "BET", "DEL", "17"),
    ("griezmann", "Griezmann", "ATM", "DEL", "7"),
]
for id_, n, c, pos, dor in LEYENDAS:
    f = os.path.join(RAIZ, "cromos", "leg-" + id_ + ".webp")
    if not os.path.exists(f): continue
    e = {"id": "leg-" + id_, "n": n, "eq": T[c], "c": c.lower(), "pos": pos, "r": "Ídolo", "t": [], "k": "leg", "m": "Leyenda", "th": "plata", "f": "cromos/leg-" + id_ + ".webp"}
    if dor: e["d"] = dor
    d.append(e)
json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(sum(1 for c in d if c.get("k")=="leg"), "leyendas;", sum(1 for c in d if c.get("k")=="ent"), "entrenadores,", sum(1 for c in d if c.get("k")=="ent" and c.get("f")), "con foto;", sum(1 for c in d if c.get("k")=="est" and c.get("f")), "estadios con dibujo;", sum(1 for c in d if c.get("k") == "esc"), "escudos;", sum(1 for c in d if c.get("k") == "est"), "estadios")
