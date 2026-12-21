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
