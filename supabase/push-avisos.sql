-- Le Porré: avisos (notificaciones push). Las claves VAPID reales NO están aquí: se generan con web-push y se guardan solo en la base de datos.

create table if not exists public.porra_push(
  id bigserial primary key, player int not null, endpoint text not null unique, p256dh text not null, auth text not null,
  prefs jsonb not null default '{"sobre":true,"dia":true,"hora":true}', created_at timestamptz not null default now());
create table if not exists public.porra_push_log(player int not null, kind text not null, ref text not null, sent_at timestamptz not null default now(), primary key(player,kind,ref));
create table if not exists public.porra_push_cfg(k text primary key, v text not null);
alter table public.porra_push enable row level security;
alter table public.porra_push_log enable row level security;
alter table public.porra_push_cfg enable row level security;
revoke all on public.porra_push, public.porra_push_log, public.porra_push_cfg from anon, authenticated;
insert into public.porra_push_cfg(k,v) values ('vapid_public','<CLAVE_PUBLICA_VAPID>'),('vapid_private','<CLAVE_PRIVADA_VAPID>'),('vapid_subject','https://pauserra73.github.io/le-porre/') on conflict (k) do nothing;

create or replace function public.push_clave() returns text language sql security definer set search_path=public as $$ select v from porra_push_cfg where k='vapid_public' $$;
create or replace function public.push_guardar(p_player int, p_endpoint text, p_p256dh text, p_auth text, p_prefs jsonb)
returns void language plpgsql security definer set search_path=public as $$
begin
  if p_player is null or p_player<0 or p_player>7 then raise exception 'jugador_invalido'; end if;
  insert into porra_push(player,endpoint,p256dh,auth,prefs) values (p_player,p_endpoint,p_p256dh,p_auth,coalesce(p_prefs,'{"sobre":true,"dia":true,"hora":true}'::jsonb))
  on conflict (endpoint) do update set player=excluded.player,p256dh=excluded.p256dh,auth=excluded.auth,prefs=excluded.prefs;
end $$;
create or replace function public.push_quitar(p_endpoint text) returns void language sql security definer set search_path=public as $$ delete from porra_push where endpoint=p_endpoint $$;
create or replace function public.push_estado(p_endpoint text) returns jsonb language sql security definer set search_path=public as $$ select prefs||jsonb_build_object('player',player) from porra_push where endpoint=p_endpoint $$;
grant execute on function public.push_clave() , public.push_guardar(int,text,text,text,jsonb), public.push_quitar(text), public.push_estado(text) to anon, authenticated;
create extension if not exists pg_net;
create extension if not exists pg_cron;
