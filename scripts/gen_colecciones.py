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
    ("esp-bdo-figo", "Luís Figo", "RMA", "MED", "10", "esp", "Balón de Oro", "oro"),
    ("esp-bdo-ronaldo", "Ronaldo Nazário", "RMA", "DEL", "9", "esp", "Balón de Oro", "oro"),
    ("ido-sadiq", "O'Rei Sadiq", "VAL", "DEL", "", "esp", "Especial", "rosa"),
    ("esp-vinicius", "Vinícius Jr", "RMA", "DEL", "7", "esp", "Balón de Playa", "rosa"),
    ("esp-arbeloa-cono", "Arbeloa Cono", "RMA", "DEF", "17", "esp", "Especial", "rosa"),
]
for id_, n, c, pos, dor, k, m, th in ESPECIALES:
    e = {"id": id_, "n": n, "eq": T[c], "c": c.lower(), "pos": pos, "r": "Ídolo", "t": [], "k": k, "m": m, "th": th}
    if id_ == "esp-vinicius": e["h"] = 1  # easter egg: en el álbum sale como ??? hasta que se consigue
    if id_ == "esp-arbeloa-cono": e["h"] = 1  # también oculto (???) hasta conseguirlo
    if id_ == "ido-sadiq": e["h"] = 1  # especial oculto como Vinícius: en el álbum sale como ??? hasta que se consigue
    if th == "rosa": e["h"] = 1  # todos los especiales sin categoría (tema rosa) salen como ??? hasta conseguirlos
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
    ("valeron", "Valerón", "DEP", "MED", "21"), ("munitis", "Munitis", "RAC", "DEL", "10"), ("navas", "Jesús Navas", "SEV", "DEL", "16"), ("joaquin", "Joaquín", "BET", "DEL", "17"),
    ("griezmann", "Griezmann", "ATM", "DEL", "7"),
    ("senna", "Marcos Senna", "VIL", "MED", "8"), ("capdevila", "Joan Capdevila", "VIL", "DEF", "3"), ("falcao", "Radamel Falcao", "ATM", "DEL", "9"),
    ("silva", "David Silva", "VAL", "MED", "21"), ("busquets", "Sergio Busquets", "BAR", "MED", "5"), ("lewandowski", "Lewandowski", "BAR", "DEL", "9"),
    ("roberto-carlos", "Roberto Carlos", "RMA", "DEF", "3"),
    ("etoo", "Samuel Eto'o", "BAR", "DEL", "9"), ("hierro", "Fernando Hierro", "RMA", "DEF", "4"),
    ("beckham", "David Beckham", "RMA", "MED", "23"), ("marcelo", "Marcelo", "RMA", "DEF", "12"), 
    ("figo", "Luís Figo", "BAR", "MED", "7"),
]
T.update({"LEG": "Leganés", "BRA": "Brasil", "AND": "Andorra", "MAR": "Marruecos", "SPG": "Sporting", "ARS": "Arsenal"})  # escudos extra solo para cartas especiales (no son equipos de la porra)
# Mitos: subrango de las leyendas (k leg, m Mito, tema morado y plata). Se añaden si existe cromos/mito-<id>.webp.
MITOS = [
    ("juanfran", "Juanfran", "ATM", "DEF", "20"), ("jordi-alba", "Jordi Alba", "BAR", "DEF", "18"), ("javi-martinez", "Javi Martínez", "ATH", "MED", "8"),
    ("punal", "Puñal", "OSA", "MED", "10"), ("nino", "Nino", "ELC", "MED", "7"), ("duda", "Duda", "MGA", "MED", "14"), ("godin", "Diego Godín", "ATM", "DEF", "2"),
    ("casemiro", "Casemiro", "RMA", "MED", "14"), ("manu-garcia", "Manu García", "ALA", "MED", "19"), ("pedro", "Pedro", "BAR", "DEL", "17"),
    ("xabi-alonso", "Xabi Alonso", "RMA", "MED", "14"), ("soldado", "Roberto Soldado", "VAL", "DEL", "9"),
    ("bale", "Gareth Bale", "RMA", "DEL", "11"), ("cazorla", "Santi Cazorla", "MGA", "MED", "8"), ("canizares", "Cañizares", "VAL", "POR", "1"),
    ("gabi", "Gabi", "ATM", "MED", "14"), ("kameni", "Carlos Kameni", "ESP", "POR", "1"), ("kanoute", "Kanouté", "SEV", "DEL", "4"),
    ("mata", "Juan Mata", "VAL", "MED", "10"), ("henry", "Thierry Henry", "BAR", "DEL", "14"), ("valdes", "Víctor Valdés", "BAR", "POR", "1"), ("mendieta", "Gaizka Mendieta", "VAL", "MED", "8"),
]
for id_, n, c, pos, dor in MITOS:
    f = os.path.join(RAIZ, "cromos", "mito-" + id_ + ".webp")
    if not os.path.exists(f): continue
    e = {"id": "mito-" + id_, "n": n, "eq": T[c], "c": c.lower(), "pos": pos, "r": "Ídolo", "t": [], "k": "leg", "m": "Mito", "th": "mito", "f": "cromos/mito-" + id_ + ".webp"}
    if dor: e["d"] = dor
    d.append(e)
# Especiales con foto recortada (k esp, tema rosa). (id sin prefijo, nombre, club, posición, dorsal, texto de la barra)
ESPECIALES2 = [
    ("aupa-athletic", "Aupa Athletic", "ATH", "MED", "2", "Especial"), ("llorente-sol", "Llorente", "ATM", "MED", "14", "Tomando el sol"),
    ("alves-predicador", "Dani Alves", "BAR", "DEF", "2", "Predicador"), ("charlie-kirk", "Charlie Kirk", "BRA", "MED", "10", "Especial"),
    ("greenwood", "Greenwood", "GET", "DEL", "12", "Especial"), ("ruben-castro", "Rubén Castro", "BET", "DEL", "9", "Especial"),
    ("morata-sueno", "Morata", "LEG", "DEL", "21", "Cumpliendo su sueño"),
    ("figo-traidor", "Luís Figo", "RMA", "MED", "10", "El traidor"), ("xavi-camara", "Xavi Hernández", "BAR", "MED", "6", "Mirando a cámara"),
    ("owono-balon", "Jesús Owono", "AND", "POR", "25", "Balón"), ("hustle-hard", "Hustle Hard", "MAR", "DEL", "11", "Especial"),
    ("ranks", "Ranks", "SPG", "MED", "17", "Especial"),
    ("david-raya", "David Raya", "ARS", "POR", "1", "Especial"),
]
for id_, n, c, pos, dor, m in ESPECIALES2:
    f = os.path.join(RAIZ, "cromos", "esp-" + id_ + ".webp")
    if not os.path.exists(f): continue
    e = {"id": "esp-" + id_, "n": n, "eq": T[c], "c": c.lower(), "pos": pos, "r": "Ídolo", "t": [], "k": "esp", "m": m, "th": "rosa", "h": 1, "f": "cromos/esp-" + id_ + ".webp"}
    if dor: e["d"] = dor
    d.append(e)

# Cartas FUNDADOR: los 10 fundadores del grupo (8 jugadores + Lykan y Escrupulillo). Foto a sangre con su fondo, escudo propio (escudos/fun.png).
# k esp: salen como cualquier especial (mismo ratio que una secreta). Sin dorsal de momento. Visibles en el álbum (tienen categoría).
FUNDADORES = [("aaronbta", "AaronBTA"), ("gloomy", "Gloomy"), ("metriqueo", "Metriqueo"), ("nrk", "NRK"), ("panto-vi", "Panto VI"),
              ("pautist", "Pautist"), ("sati", "Sati"), ("shettou", "Shettou"), ("lykan", "Lykan"), ("escrupulillo", "Escrupulillo")]
for id_, n in FUNDADORES:
    f = os.path.join(RAIZ, "cromos", "fun-" + id_ + ".webp")
    if not os.path.exists(f): continue
    d.append({"id": "fun-" + id_, "n": n, "eq": "Fundadores", "c": "fun", "pos": "", "r": "Ídolo", "t": [], "k": "esp", "m": "Fundador", "th": "fun", "f": "cromos/fun-" + id_ + ".webp"})
# Leyendas que pasan a Mito: idolos de club. Se conserva su id leg-<id> para no romper cromos ya conseguidos.
MITO_DE_LEYENDA = {"toquero", "aduriz", "valeron", "tamudo", "joaquin", "riquelme", "senna", "capdevila", "munitis"}
for id_, n, c, pos, dor in LEYENDAS:
    f = os.path.join(RAIZ, "cromos", "leg-" + id_ + ".webp")
    if not os.path.exists(f): continue
    e = {"id": "leg-" + id_, "n": n, "eq": T[c], "c": c.lower(), "pos": pos, "r": "Ídolo", "t": [], "k": "leg", "m": "Leyenda", "th": "plata", "f": "cromos/leg-" + id_ + ".webp"}
    if id_ in MITO_DE_LEYENDA: e["m"], e["th"] = "Mito", "mito"  # mismo id (no se tocan los inventarios), solo cambia el rango
    if dor: e["d"] = dor
    d.append(e)

# ---- Reverso de la carta: b = año de nacimiento, pa = país, v = valor de mercado (M€), can = cantera (club donde se formó), pe = posición exacta ----
# Jugadores actuales: nacimiento, país y valor salen de datos/cromos_jugadores.csv; cantera = el club solo si lleva la etiqueta "Canterano".
fila = {r["id"]: r for r in csv.DictReader(open(os.path.join(RAIZ, "datos", "cromos_jugadores.csv"), encoding="utf-8-sig"), delimiter=";")}
for c in d:
    if c.get("k") in (None, "jug"):
        r = fila.get(c["id"])
        if r:
            c["b"] = int(r["nacimiento"]); c["pa"] = r["pais"]
            if r["valor_meur"]: c["v"] = float(r["valor_meur"])
            if "Canterano" in c.get("t", []): c["can"] = c["eq"]
# Datos de Transfermarkt (scripts/reverso_tm.py → datos/reverso_tm.json): pisan los del CSV (año, país, valor) y añaden posición exacta y cantera (último club juvenil antes del debut con el primer equipo).
TM = json.load(open(os.path.join(RAIZ, "datos", "reverso_tm.json"), encoding="utf-8")) if os.path.exists(os.path.join(RAIZ, "datos", "reverso_tm.json")) else {}
for c in d:
    t = TM.get(c["id"])
    if t and c.get("k") in (None, "jug"):
        for k in ("b", "pa", "v", "pe", "can"):
            if k in t: c[k] = t[k]
# Especiales (MVP, Balón de Oro, Ídolo) de jugadores actuales: copian los datos de su ficha normal.
BASE = {"mvp-raphinha": "bar-raphinha", "mvp-mbappe": "rma-kylian-mbappe", "mvp-zabiri": "rac-yassir-zabiri", "esp-rodri": "bar-rodri", "esp-vinicius": "rma-vinicius-junior", "ido-sadiq": "val-umar-sadiq"}
PE = {"mvp-raphinha": "Extremo derecho", "mvp-mbappe": "Delantero centro", "esp-rodri": "Pivote", "esp-vinicius": "Extremo izquierdo", "ido-sadiq": "Delantero centro"}
CAN = {"esp-rodri": "Villarreal CF", "esp-vinicius": "Flamengo"}
# Leyendas y Balones de Oro de históricos (datos propios): id -> (nacimiento, país, posición exacta, cantera o "")
HIST = {"messi": (1987, "Argentina", "Extremo derecho", "FC Barcelona"), "xavi": (1980, "España", "Mediocentro", "FC Barcelona"),
        "iniesta": (1984, "España", "Interior", "FC Barcelona"), "puyol": (1978, "España", "Defensa central", "FC Barcelona"),
        "ronaldinho": (1980, "Brasil", "Mediapunta", "Grêmio"), "suarez": (1987, "Uruguay", "Delantero centro", "Nacional"),
        "cristiano": (1985, "Portugal", "Delantero centro", "Sporting CP"), "ramos": (1986, "España", "Defensa central", "Sevilla FC"),
        "casillas": (1981, "España", "Portero", "Real Madrid"), "benzema": (1987, "Francia", "Delantero centro", "Olympique de Lyon"),
        "modric": (1985, "Croacia", "Mediocentro", "Dinamo Zagreb"), "kroos": (1990, "Alemania", "Mediocentro", "Hansa Rostock"),
        "raul": (1977, "España", "Delantero centro", "Atlético de Madrid"), "zidane": (1972, "Francia", "Mediapunta", "AS Cannes"),
        "torres": (1984, "España", "Delantero centro", "Atlético de Madrid"), "forlan": (1979, "Uruguay", "Delantero centro", "Independiente"),
        "toquero": (1983, "España", "Delantero centro", ""), "aduriz": (1981, "España", "Delantero centro", ""), "villa": (1981, "España", "Delantero centro", ""),
        "riquelme": (1978, "Argentina", "Mediapunta", "Argentinos Juniors"), "tamudo": (1977, "España", "Delantero centro", "RCD Espanyol"),
        "valeron": (1975, "España", "Mediapunta", "UD Las Palmas"), "navas": (1985, "España", "Extremo derecho", "Sevilla FC"),
        "joaquin": (1981, "España", "Extremo derecho", "Real Betis"), "griezmann": (1991, "Francia", "Segundo delantero", "Real Sociedad"),
        "dembele": (1997, "Francia", "Extremo derecho", "Stade Rennais")}
for c in d:
    i = c["id"]
    if i in BASE and BASE[i] in fila:
        r = fila[BASE[i]]; c["b"] = int(r["nacimiento"]); c["pa"] = r["pais"]
        if r["valor_meur"]: c["v"] = float(r["valor_meur"])
        for k, v in TM.get(BASE[i], {}).items():
            if k in ("b", "pa", "v", "pe", "can"): c[k] = v
        if i in PE: c["pe"] = PE[i]
        if i in CAN: c["can"] = CAN[i]
    else:
        h = HIST.get(i.split("-")[-1]) if i.startswith(("leg-", "esp-bdo-")) else None
        if h:
            c["b"], c["pa"], c["pe"] = h[0], h[1], h[2]
            if h[3]: c["can"] = h[3]

# Posición exacta (pe) y otras posiciones posibles (ps) de MVP, Balones de Oro, Mitos, Leyendas y especiales de personas reales, para el XI.
# Fuente: datos/posiciones.csv (id;posicion_exacta;otras_posiciones separadas por |;revisar). Una posición vacía respeta la que ya tuviera la carta.
# También vale para jugadores actuales (ps = segundas posiciones de Transfermarkt).
_ptm = os.path.join(RAIZ, "datos", "posiciones_tm.json")
if os.path.exists(_ptm):
    _T = json.load(open(_ptm, encoding="utf-8"))["datos"]
    for c in d:
        if _T.get(c["id"]): c["ps"] = list(_T[c["id"]])
_pm = os.path.join(RAIZ, "datos", "posiciones_manual.json")
if os.path.exists(_pm):
    _M = json.load(open(_pm, encoding="utf-8"))["datos"]
    for c in d:
        m = _M.get(c["id"])
        if m:
            c["pe"] = m[0]
            if m[1:]: c["ps"] = m[1:]
            else: c.pop("ps", None)
_pos = os.path.join(RAIZ, "datos", "posiciones.csv")
if os.path.exists(_pos):
    _P = {r["id"]: r for r in csv.DictReader(open(_pos, encoding="utf-8-sig"), delimiter=";")}
    for c in d:
        r = _P.get(c["id"])
        if not r: continue
        if r["posicion_exacta"]: c["pe"] = r["posicion_exacta"]
        if r["otras_posiciones"]: c["ps"] = [x for x in r["otras_posiciones"].split("|") if x]
# El juego no tiene "Interior" ni "Segundo delantero": se funden con Mediocentro y Delantero centro.
_FUS = {"Interior": "Mediocentro", "Segundo delantero": "Delantero centro"}
for c in d:
    if c.get("pe") in _FUS: c["pe"] = _FUS[c["pe"]]
    if c.get("ps"):
        _ps = []
        for x in c["ps"]:
            x = _FUS.get(x, x)
            if x != c.get("pe") and x not in _ps: _ps.append(x)
        if _ps: c["ps"] = _ps
        else: c.pop("ps", None)
# Los MVP conservan toda la ficha de su carta de jugador (posición exacta, otras posiciones, etiquetas, nacimiento, país, valor, cantera) para el dorso y para el XI.
_ix = {c["id"]: c for c in d}
for c in d:
    if c.get("k") == "mvp" and BASE.get(c["id"]) in _ix:
        b = _ix[BASE[c["id"]]]
        for k in ("pe", "ps", "t", "b", "pa", "v", "can"):
            if k in b: c[k] = b[k]
            else: c.pop(k, None)
json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(sum(1 for c in d if c.get("k")=="leg"), "leyendas;", sum(1 for c in d if c.get("k")=="ent"), "entrenadores,", sum(1 for c in d if c.get("k")=="ent" and c.get("f")), "con foto;", sum(1 for c in d if c.get("k")=="est" and c.get("f")), "estadios con dibujo;", sum(1 for c in d if c.get("k") == "esc"), "escudos;", sum(1 for c in d if c.get("k") == "est"), "estadios")
