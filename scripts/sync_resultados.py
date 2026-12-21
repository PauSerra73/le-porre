#!/usr/bin/env python3
"""Le Porré · sincronizador de resultados.
Pide a football-data.org los partidos TERMINADOS de LaLiga y guarda en Supabase (porra_set, sección "res") el resultado
de los que aún no tienen. Nunca pisa un resultado ya guardado (ni el que puso el admin a mano).
Variables: FOOTBALL_DATA_TOKEN (secreto de GitHub; nunca en el repositorio).  Opciones:  --dry  (solo enseña qué guardaría)  --now ISO (para pruebas)
"""
import json, os, re, sys, unicodedata, urllib.request, urllib.error
from datetime import datetime, timedelta, timezone

SB_URL = "https://eoldqjfjglyhhgsrnbik.supabase.co"
SB_KEY = "sb_publishable_bbPQH2u_qhtcsNVXwDQUxA_MzkwudVB"  # clave pública (la misma que lleva la web)
FIRST_J = 16  # FXRAW[0] es la jornada 17 → posición 16
INDEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "index.html")

# Nombre del equipo en la API → código de 3 letras de la web. El primer patrón que encaje gana (orden importa: "deportivo alaves" es ALA y "espanyol de barcelona" es ESP).
TEAMS = [("ALA", r"alav"), ("ATH", r"athletic"), ("ATM", r"atletico|atl\.? madrid"), ("BET", r"betis"),
         ("CEL", r"celta"), ("DEP", r"coru|depor"), ("ELC", r"elche"), ("ESP", r"espanyol|espanol"), ("BAR", r"barcelona|barca"), ("GET", r"getafe"), ("LEV", r"levante"),
         ("MGA", r"malaga"), ("OSA", r"osasuna"), ("RAC", r"racing"), ("RAY", r"rayo"), ("RMA", r"real madrid"), ("RSO", r"real sociedad|sociedad"),
         ("SEV", r"sevilla"), ("VAL", r"valencia"), ("VIL", r"villarreal")]

def norm(s):
    return re.sub(r"[^a-z. ]", "", unicodedata.normalize("NFD", (s or "").lower()).encode("ascii", "ignore").decode())

def code(team):
    for n in (team.get("name"), team.get("shortName")):
        n = norm(n)
        for c, pat in TEAMS:
            if re.search(pat, n):
                return c
    return None

def calendario(html):
    """FXRAW de index.html → {(local, visitante): (jornada, partido, instante UTC del inicio o None)}."""
    i = html.index("const FXRAW=["); raw = html[i:html.index("];", i)]
    out = {}
    for bi, b in enumerate(re.findall(r"`([^`]*)`", raw)):
        for k, l in enumerate(b.strip().split("\n")):
            m = re.match(r"^(\w+)-(\w+) (\S+) (\S+)", l.strip())
            if not m: continue
            h, a, d, t = m.groups(); ini = None
            if t != "-":
                off = 2 if d >= "2027-03-28" else 1
                ini = datetime.fromisoformat(f"{d}T{t}:00").replace(tzinfo=timezone(timedelta(hours=off))).astimezone(timezone.utc)
            out[(h, a)] = (FIRST_J + bi, k, ini)
    return out

def calendario_json(path):
    """datos/calendario.json → mismo formato que calendario(). Los aplazados no tienen inicio."""
    d = json.load(open(path, encoding="utf-8")); out = {}
    for jn, ms in d["j"].items():
        for k, c in enumerate(ms):
            ini = None
            if c.get("h") and not c.get("ap"):
                off = 2 if c["d"] >= "2027-03-28" else 1
                ini = datetime.fromisoformat(f"{c['d']}T{c['h']}:00").replace(tzinfo=timezone(timedelta(hours=off))).astimezone(timezone.utc)
            out[(c["l"], c["v"])] = (int(jn) - 1, k, ini)
    return out

def cargar_calendario(html):
    p = os.path.join(os.path.dirname(INDEX), "datos", "calendario.json")
    try: return calendario_json(p)
    except Exception: return calendario(html)

def http(url, headers=None, data=None):
    req = urllib.request.Request(url, data=data, headers=headers or {})
    with urllib.request.urlopen(req, timeout=30) as r:
        t = r.read().decode()
        return json.loads(t) if t else None

def estado_res():
    d = http(f"{SB_URL}/rest/v1/porra_estado?id=eq.main&select=data", {"apikey": SB_KEY})
    return ((d or [{}])[0].get("data") or {}).get("res") or {}

def guardar(clave, v):
    http(f"{SB_URL}/rest/v1/rpc/porra_set", {"apikey": SB_KEY, "Content-Type": "application/json"},
         json.dumps({"p_sec": "res", "p_k": clave, "p_v": v}).encode())

def api_terminados(token):
    return http("https://api.football-data.org/v4/competitions/PD/matches?status=FINISHED", {"X-Auth-Token": token}).get("matches", [])

def sincronizar(html, res, partidos, dry=False, guardar_fn=guardar):
    cal = cargar_calendario(html); nuevos = []
    for m in partidos:
        if m.get("status") != "FINISHED": continue
        h, a = code(m["homeTeam"]), code(m["awayTeam"])
        ft = (m.get("score") or {}).get("fullTime") or {}
        if not h or not a or ft.get("home") is None or ft.get("away") is None: continue
        if (h, a) not in cal: continue
        j, i, _ = cal[(h, a)]; k = f"{j}.{i}"
        if k in res: continue  # ya hay resultado: no se pisa
        nuevos.append((k, [ft["home"], ft["away"]], f"{h}-{a}"))
    for k, v, n in nuevos:
        print(("[dry] " if dry else "") + f"{n}  jornada {int(k.split('.')[0])+1}  →  {v[0]}-{v[1]}")
        if not dry: guardar_fn(k, v)
    return nuevos

def main():
    dry = "--dry" in sys.argv
    now = datetime.fromisoformat(sys.argv[sys.argv.index("--now") + 1].replace("Z", "+00:00")) if "--now" in sys.argv else datetime.now(timezone.utc)
    html = open(INDEX, encoding="utf-8").read(); res = estado_res(); cal = cargar_calendario(html)
    # Sin llamar a la API si no hay ningún partido que debiera haber acabado ya (inicio + 105 min) y siga sin resultado.
    pend = [1 for (h, a), (j, i, ini) in cal.items() if f"{j}.{i}" not in res and ini and now >= ini + timedelta(minutes=105)]
    if not pend:
        print("Nada pendiente: no hace falta llamar a la API."); return
    token = os.environ.get("FOOTBALL_DATA_TOKEN")
    if not token: sys.exit("Falta FOOTBALL_DATA_TOKEN")
    try: partidos = api_terminados(token)
    except urllib.error.HTTPError as e: sys.exit(f"La API respondió {e.code}: {e.read().decode()[:200]}")
    n = sincronizar(html, res, partidos, dry)
    print(f"{len(pend)} partido(s) esperaban resultado; guardados {len(n)}." if not dry else f"{len(n)} resultado(s) nuevo(s) (dry).")

if __name__ == "__main__":
    main()
