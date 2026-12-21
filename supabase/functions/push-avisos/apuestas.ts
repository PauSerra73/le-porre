// Resultado de las apuestas, igual que en la app (betResult): 1X2 = bote repartido entre quienes aciertan (si nadie acierta se devuelve); exacto = cantidad × 10.
// bet: data.bet ("jornada.partido.jugador.r|e" = [1X2, apuesta] o [goles local, goles visitante, apuesta]). res: data.res ("jornada.partido" = [goles local, goles visitante]).
// Devuelve { "jornada.partido|jugador": { neto, devuelto } } solo de partidos con resultado. neto = lo cobrado − lo apostado.
export function netoApuestas(bet, res) {
  const pot = {}, bl = [];
  for (const k in bet || {}) {
    const [j, i, x, t] = k.split("."), v = bet[k];
    if (!Array.isArray(v)) continue;
    if (t === "r" && v.length === 2 && [0, 1, 2].includes(v[0]) && v[1] > 0) {
      const m = j + "." + i, p = pot[m] || (pot[m] = { s: [0, 0, 0], tot: 0 });
      p.s[v[0]] += v[1]; p.tot += v[1]; bl.push({ m, x: +x, t, v, stake: v[1] });
    } else if (t === "e" && v.length === 3 && v[2] > 0) bl.push({ m: j + "." + i, x: +x, t, v, stake: v[2] });
  }
  const out = {};
  for (const b of bl) {
    const r = (res || {})[b.m]; if (!r) continue;
    let pay = 0, devuelto = false;
    if (b.t === "e") pay = b.v[0] === r[0] && b.v[1] === r[1] ? b.stake * 10 : 0;
    else {
      const o = r[0] > r[1] ? 0 : r[0] === r[1] ? 1 : 2, p = pot[b.m], W = p.s[o];
      if (W === 0) { pay = b.stake; devuelto = true; } else pay = b.v[0] === o ? Math.floor(b.stake * p.tot / W) : 0;
    }
    const key = b.m + "|" + b.x, e = out[key] || (out[key] = { neto: 0, devuelto: false });
    e.neto += pay - b.stake; if (devuelto) e.devuelto = true;
  }
  return out;
}
