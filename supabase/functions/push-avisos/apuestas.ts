// Resultado de las apuestas, igual que en la app (betResult): cuotas FIJAS. 1X2 = cantidad × la cuota guardada en la apuesta si aciertas; exacto = cantidad × 10.
// bet: data.bet ("jornada.partido.jugador.r|e" = [1X2, apuesta, cuota] o [goles local, goles visitante, apuesta]). res: data.res ("jornada.partido" = [goles local, goles visitante]).
// Una apuesta 1X2 sin cuota guardada (formato antiguo de bote) se ignora: la app ya no las crea.
// Devuelve { "jornada.partido|jugador": { neto, devuelto } } solo de partidos con resultado. neto = lo cobrado − lo apostado. devuelto ya no ocurre (se deja por compatibilidad).
export function netoApuestas(bet, res) {
  const out = {};
  for (const k in bet || {}) {
    const [j, i, x, t] = k.split("."), v = bet[k];
    if (!Array.isArray(v)) continue;
    const m = j + "." + i, r = (res || {})[m]; if (!r) continue;
    let stake, pay;
    if (t === "r" && [0, 1, 2].includes(v[0]) && v[1] > 0 && v[2] > 1) {
      stake = v[1];
      const o = r[0] > r[1] ? 0 : r[0] === r[1] ? 1 : 2;
      pay = v[0] === o ? Math.floor(stake * v[2]) : 0;
    } else if (t === "e" && v.length === 3 && v[2] > 0) {
      stake = v[2];
      pay = v[0] === r[0] && v[1] === r[1] ? stake * 10 : 0;
    } else continue;
    const key = m + "|" + x, e = out[key] || (out[key] = { neto: 0, devuelto: false });
    e.neto += pay - stake;
  }
  return out;
}
