import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import sync_resultados as s
html = open(s.INDEX, encoding="utf-8").read()
cal = s.calendario(html); assert cal[("SEV","RAC")][:2] == (16, 0) and cal[("RAY","ATM")][:2] == (17, 0), cal[("SEV","RAC")]
assert cal[("SEV","RAC")][2].isoformat() == "2026-12-19T13:00:00+00:00"
nombres = {"ALA":"Deportivo Alavés","ATH":"Athletic Club","ATM":"Club Atlético de Madrid","BAR":"FC Barcelona","BET":"Real Betis Balompié","CEL":"RC Celta de Vigo","DEP":"RC Deportivo de La Coruña","ELC":"Elche CF","ESP":"RCD Espanyol de Barcelona","GET":"Getafe CF","LEV":"Levante UD","MGA":"Málaga CF","OSA":"CA Osasuna","RAC":"Real Racing Club de Santander","RAY":"Rayo Vallecano de Madrid","RMA":"Real Madrid CF","RSO":"Real Sociedad de Fútbol","SEV":"Sevilla FC","VAL":"Valencia CF","VIL":"Villarreal CF"}
for c, n in nombres.items(): assert s.code({"name": n}) == c, (c, n, s.code({"name": n}))
mk = lambda h, a, x, y, st="FINISHED": {"status": st, "homeTeam": {"name": nombres[h]}, "awayTeam": {"name": nombres[a]}, "score": {"fullTime": {"home": x, "away": y}}}
guardados = {}
res = {"16.1": [9, 9]}  # ya existente: no se pisa
n = s.sincronizar(html, res, [mk("SEV","RAC",2,1), mk("VAL","ESP",0,0), mk("OSA","VIL",1,1,"IN_PLAY"), mk("BAR","RSO",None,None), mk("RMA","GET",3,0), mk("ESP","VAL",1,0)], guardar_fn=lambda k, v: guardados.update({k: v}))
assert guardados == {"16.0": [2, 1], "17.5": [3, 0], "35.3": [1, 0]}, guardados
print("guardados", guardados); print("OK")

# ---- calendario ----
import json, sync_calendario as c
cal = json.load(open(c.CAL, encoding="utf-8"))
mt = lambda h, a, st, utc=None: {"status": st, "utcDate": utc, "homeTeam": {"name": nombres[h]}, "awayTeam": {"name": nombres[a]}}
ch = c.aplicar(cal, [mt("RAY","ATM","TIMED","2027-01-02T13:00:00Z"),   # igual: sin cambios
                     mt("LEV","VAL","TIMED","2027-01-03T20:00:00Z"),   # cambia a 3 ene 21:00 Madrid
                     mt("RSO","OSA","POSTPONED"),                       # aplazado
                     mt("ALA","RSO","TIMED","2027-01-10T19:30:00Z")])   # jornada sin hora → 20:30
print(ch)
assert len(ch) == 3 and any("21:00" in x and "LEV-VAL" in x for x in ch) and any("RSO-OSA: aplazado" in x for x in ch) and any("ALA-RSO" in x and "20:30" in x for x in ch)
assert [x for x in cal["j"]["18"] if x["l"] == "RSO"][0]["ap"] == 1
print("OK calendario")

cj = s.calendario_json(s.os.path.join(s.os.path.dirname(s.INDEX), "datos", "calendario.json"))
assert cj[("SEV","RAC")][:2] == (16, 0) and cj[("SEV","RAC")][2] == s.calendario(html)[("SEV","RAC")][2]
print("OK json")
