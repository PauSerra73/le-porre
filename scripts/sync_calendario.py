#!/usr/bin/env python3
"""Le Porré · sincronizador de calendario. Actualiza fecha y hora (y aplazados) en datos/calendario.json con football-data.org.
Solo cambia partidos que ya están en el archivo (mismo orden), emparejados por local-visitante. Opciones: --dry
Reglas: TIMED → fecha y hora de la API (hora de Madrid) · SCHEDULED → no se toca (la API pone una hora de relleno) · POSTPONED → "ap":1 (porra abierta, sin fecha)."""
import json, os, sys, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sync_resultados import code, http

CAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "datos", "calendario.json")
MAD = ZoneInfo("Europe/Madrid")

def aplicar(cal, partidos):
    idx = {}
    for j, ms in cal["j"].items():
        for c in ms: idx[(c["l"], c["v"])] = c
    cambios = []
    for m in partidos:
        h, a = code(m["homeTeam"]), code(m["awayTeam"]); c = idx.get((h, a))
        if not c: continue
        st = m.get("status")
        if st == "POSTPONED":
            if not c.get("ap"): c["ap"] = 1; cambios.append(f"{h}-{a}: aplazado")
        elif st == "TIMED" and m.get("utcDate"):
            t = datetime.fromisoformat(m["utcDate"].replace("Z", "+00:00")).astimezone(MAD)
            d, hh = t.strftime("%Y-%m-%d"), t.strftime("%H:%M")
            if (c["d"], c["h"], bool(c.get("ap"))) != (d, hh, False):
                cambios.append(f"{h}-{a}: {c['d']} {c['h'] or '-'} → {d} {hh}"); c["d"], c["h"] = d, hh; c.pop("ap", None)
    return cambios

def main():
    dry = "--dry" in sys.argv; token = os.environ.get("FOOTBALL_DATA_TOKEN")
    if not token: sys.exit("Falta FOOTBALL_DATA_TOKEN")
    cal = json.load(open(CAL, encoding="utf-8"))
    partidos = http("https://api.football-data.org/v4/competitions/PD/matches?status=SCHEDULED,TIMED,POSTPONED", {"X-Auth-Token": token}).get("matches", [])
    cambios = aplicar(cal, partidos)
    for c in cambios: print(("[dry] " if dry else "") + c)
    if not cambios: print("Calendario sin cambios."); return
    if not dry:
        cal["actualizado"] = datetime.now(MAD).isoformat(timespec="minutes")
        json.dump(cal, open(CAL, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

if __name__ == "__main__":
    main()
