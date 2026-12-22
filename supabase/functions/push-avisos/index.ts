// Le Porré · avisos push. Se ejecuta cada 10 minutos (pg_cron) y manda:
//  · "sobre": a partir de las 12:00 (Madrid), si aún no has abierto el sobre diario de hoy.
//  · "dia":   la víspera del primer partido pendiente de la jornada (19:00), si te faltan porras.
//  · "apuesta": cuando un partido con tu apuesta ya tiene resultado: "Has ganado X monedas" / "Has perdido X monedas" (solo partidos de las últimas 24 h).
//  · "oferta": cuando otro jugador te ofrece un cromo (regalo, cambio o venta) y aún no has respondido (últimas 48 h).
//  · "hora":  1 hora antes de ese primer partido, si aún te faltan porras.
// Cada aviso se manda una sola vez (tabla porra_push_log). ?dry=1&now=2026-12-23T18:30:00Z → solo enseña qué mandaría, sin enviar ni apuntar nada.
import webpush from "npm:web-push@3.6.7";
import { netoApuestas } from "./apuestas.ts";
const SB = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const PAGES = "https://pauserra73.github.io/le-porre/index.html";
const FIRST_FX_J = 16; // FXRAW[0] es la jornada 17 → posición 16 en J
const rest = async (p: string, init: RequestInit = {}) => {
  const r = await fetch(`${SB}/rest/v1/${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
  if (!r.ok) throw new Error(`${p}: ${r.status} ${await r.text()}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
};
// Hora de Madrid → instante UTC (Madrid = UTC+1 en invierno, +2 en verano).
const mad = (d: string, h: string) => {
  const guess = new Date(`${d}T${h}:00Z`);
  const off = (t: Date) => { const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23" }).format(t); return (+p - t.getUTCHours() + 24 + 12) % 24 - 12; };
  return new Date(guess.getTime() - off(guess) * 3600000);
};
const madParts = (t: Date) => {
  const f = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t);
  return { day: f.slice(0, 10), hm: f.slice(11, 16), h: +f.slice(11, 13) };
};
const EQ: Record<string, string> = { ALA: "Alavés", ATH: "Athletic", ATM: "Atlético", BAR: "Barcelona", BET: "Betis", CEL: "Celta", DEP: "Deportivo", ELC: "Elche", ESP: "Espanyol", GET: "Getafe", LEV: "Levante", MGA: "Málaga", OSA: "Osasuna", RAC: "Racing", RAY: "Rayo", RMA: "Real Madrid", RSO: "Real Sociedad", SEV: "Sevilla", VAL: "Valencia", VIL: "Villarreal" };
const PLAYERS = ["AaronBTA", "Gloomy", "Metriqueo", "NRK", "Panto VI", "Pautist", "Sati", "Shettou"];
const dayShift = (d: string, n: number) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

Deno.serve(async (req) => {
  const u = new URL(req.url), dry = u.searchParams.get("dry") === "1";
  const now = u.searchParams.get("now") ? new Date(u.searchParams.get("now")!) : new Date();
  const out: any[] = [];
  try {
    const [cfgRows, subs, logRows, st] = await Promise.all([
      rest("porra_push_cfg?select=k,v"), rest("porra_push?select=id,player,endpoint,p256dh,auth,prefs"),
      rest("porra_push_log?select=player,kind,ref"), rest("porra_estado?id=eq.main&select=data"),
    ]);
    const cfg = Object.fromEntries(cfgRows.map((r: any) => [r.k, r.v]));
    const data = (st[0] && st[0].data) || {}, pred = data.pred || {}, res = data.res || {}, cro = data.cro || {};
    const sent = new Set(logRows.map((r: any) => `${r.player}|${r.kind}|${r.ref}`));
    // calendario: se lee de la propia web (FXRAW en index.html) para no duplicarlo
    const html = await (await fetch(PAGES, { cache: "no-store" })).text();
    const raw = html.slice(html.indexOf("const FXRAW=["), html.indexOf("];", html.indexOf("const FXRAW=[")));
    const blocks = [...raw.matchAll(/`([^`]*)`/g)].map((m) => m[1]);
    const jornadas = blocks.map((b, bi) => ({
      j: FIRST_FX_J + bi, ms: b.split("\n").map((l, i) => {
        const m = l.trim().match(/^(\w+)-(\w+) (\S+) (\S+)/);
        return m ? { i, home: m[1], away: m[2], d: m[3], h: m[4] === "-" ? null : m[4] } : null;
      }).filter(Boolean) as any[],
    }));
    // calendario actualizado desde la API (datos/calendario.json): pisa fecha y hora; los aplazados se ignoran hasta que tengan fecha
    try {
      const cj = await (await fetch(PAGES.replace("index.html", "datos/calendario.json") + "?t=" + Date.now(), { cache: "no-store" })).json();
      for (const jr of jornadas) {
        const lista = (cj.j || {})[String(jr.j + 1)] || [];
        for (const m of jr.ms) { const c = lista[m.i]; if (c && c.l === m.home && c.v === m.away) { m.d = c.d; m.h = c.h || null; m.ap = !!c.ap; } }
        jr.ms = jr.ms.filter((m: any) => !m.ap);
      }
    } catch (_) { /* sin calendario.json se usa el de index.html */ }
    const today = madParts(now);
    const plan: { sub: any; kind: string; ref: string; title: string; body: string; url: string }[] = [];
    // partidos aún abiertos de una jornada: sin resultado y que no han empezado (si no hay hora, cuenta el día entero)
    const openOf = (jr: any) => jr.ms.filter((m: any) => !res[`${jr.j}.${m.i}`] && (m.h ? mad(m.d, m.h) > now : m.d >= today.day));
    // jornada "activa": la primera que aún tiene partidos abiertos
    const act = jornadas.find((jr) => openOf(jr).length);
    const neto = netoApuestas(data.bet, res);
    const answered = new Set(Object.keys(cro).filter((k) => k.startsWith("u.")).map((k) => k.split(".").slice(2).join(".")));
    for (const sub of subs) {
      const pr = sub.prefs || {}, x = sub.player;
      // 0) apuestas ya repartidas
      if (pr.apuesta !== false) for (const key in neto) {
        const [m, px] = key.split("|"); if (+px !== x) continue;
        const [j, i] = m.split(".").map(Number), mt = jornadas[j - FIRST_FX_J]?.ms.find((q: any) => q.i === i);
        if (!mt || sent.has(`${x}|apuesta|${m}`)) continue;
        const kick = mad(mt.d, mt.h || "12:00"); if (now < kick || now.getTime() - kick.getTime() > 24 * 3600000) continue;
        const r = neto[key], n = Math.abs(r.neto), fmt = (v: number) => v.toLocaleString("es-ES"), partido = `${EQ[mt.home] || mt.home}–${EQ[mt.away] || mt.away}`;
        if (r.neto > 0) plan.push({ sub, kind: "apuesta", ref: m, title: "¡Apuesta ganada!", body: `${partido}: has ganado ${fmt(n)} monedas.`, url: "?t=apuestas" });
        else if (r.neto < 0) plan.push({ sub, kind: "apuesta", ref: m, title: "Apuesta perdida", body: `${partido}: has perdido ${fmt(n)} monedas.`, url: "?t=apuestas" });
        else if (r.devuelto) plan.push({ sub, kind: "apuesta", ref: m, title: "Apuesta devuelta", body: `${partido}: nadie acertó el 1X2, te devolvemos tus monedas.`, url: "?t=apuestas" });
      }
      // 0b) ofertas de cromos pendientes (t.<x>.<uid> = [tipo, y, da, pide|precio, ts]; sin ningún u.*.<uid> = sin responder)
      if (pr.oferta !== false) for (const k in cro) {
        const p = k.split("."); if (p[0] !== "t" || p.length < 3) continue;
        const v = cro[k], uid = p.slice(2).join("."), from = +p[1];
        if (!Array.isArray(v) || +v[1] !== x || from === x || answered.has(uid) || sent.has(`${x}|oferta|${uid}`)) continue;
        const ts = +v[4] || 0; if (!ts || now.getTime() - ts > 48 * 3600000 || ts > now.getTime() + 3600000) continue;
        const quien = PLAYERS[from] || "Alguien";
        const body = v[0] === "dar" ? `${quien} te quiere regalar un cromo.` : v[0] === "cambio" ? `${quien} te propone un cambio de cromos.` : `${quien} te ofrece un cromo por ${(+v[3]).toLocaleString("es-ES")} monedas.`;
        plan.push({ sub, kind: "oferta", ref: uid, title: "Nueva oferta de cromo", body, url: "?t=cromos" });
      }
      // 1) sobre diario
      if (pr.sobre !== false && today.h >= 12 && !cro[`d.${x}.${today.day}`] && !sent.has(`${x}|sobre|${today.day}`))
        plan.push({ sub, kind: "sobre", ref: today.day, title: "Tu sobre diario te espera", body: "Ábrelo hoy para no perder la racha: monedas y 3 cromos gratis.", url: "?t=cromos" });
      // 2) porras de la jornada activa
      if (act) {
        const open = openOf(act);
        const falta = open.filter((m) => !pred[`${act.j}.${m.i}.${x}`]);
        const first = open.length ? open.reduce((a, b) => ((a.d + (a.h || "23:59")) <= (b.d + (b.h || "23:59")) ? a : b)) : null;
        if (falta.length && first) {
          const t1 = first.h ? mad(first.d, first.h) : mad(first.d, "12:00");
          const dayBefore = mad(dayShift(first.d, -1), "19:00");
          const nom = `jornada ${act.j + 1}`;
          const cuando = first.d === today.day ? "hoy" : first.d === dayShift(today.day, 1) ? "mañana" : first.d;
          const body = `Te ${falta.length === 1 ? "falta 1 porra" : `faltan ${falta.length} porras`} de la ${nom}. El primer partido es ${cuando}${first.h ? " a las " + first.h : ""}.`;
          if (pr.dia !== false && now >= dayBefore && now < t1 && !sent.has(`${x}|dia|${act.j}`))
            plan.push({ sub, kind: "dia", ref: String(act.j), title: "No olvides tu porra", body, url: "?t=porra" });
          if (pr.hora !== false && first.h && now >= new Date(t1.getTime() - 3600000) && now < t1 && !sent.has(`${x}|hora|${act.j}`))
            plan.push({ sub, kind: "hora", ref: String(act.j), title: "¡Queda 1 hora! Haz tu porra", body, url: "?t=porra" });
        }
      }
    }
    // si el mismo jugador recibe "dia" y "hora" a la vez (se activó tarde), solo la más urgente
    const keep = plan.filter((p) => !(p.kind === "dia" && plan.some((q) => q.sub.player === p.sub.player && q.kind === "hora" && q.ref === p.ref)));
    if (!dry) {
      webpush.setVapidDetails(cfg.vapid_subject, cfg.vapid_public, cfg.vapid_private);
      for (const p of keep) {
        try {
          await webpush.sendNotification({ endpoint: p.sub.endpoint, keys: { p256dh: p.sub.p256dh, auth: p.sub.auth } },
            JSON.stringify({ title: p.title, body: p.body, tag: `${p.kind}-${p.ref}`, url: p.url }), { TTL: 3600 });
          await rest("porra_push_log?on_conflict=player,kind,ref", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify({ player: p.sub.player, kind: p.kind, ref: p.ref }) });
          out.push({ ok: true, player: p.sub.player, kind: p.kind });
        } catch (e: any) {
          if (e.statusCode === 404 || e.statusCode === 410) await rest(`porra_push?id=eq.${p.sub.id}`, { method: "DELETE" });
          out.push({ ok: false, player: p.sub.player, kind: p.kind, err: e.statusCode || String(e) });
        }
      }
    } else keep.forEach((p) => out.push({ dry: true, player: p.sub.player, kind: p.kind, title: p.title, body: p.body }));
    return new Response(JSON.stringify({ now: now.toISOString(), madrid: today, subs: subs.length, jornadaActiva: act ? act.j + 1 : null, avisos: out }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
