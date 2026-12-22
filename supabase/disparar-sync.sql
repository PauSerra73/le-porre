-- Lanza el workflow "Sincronizar resultados" de GitHub cada 10 minutos (11:00-23:50 hora de Madrid, en UTC 10-22 / 11-23),
-- porque el cron propio de GitHub Actions se salta ejecuciones. El workflow ya decide solo si hay algo pendiente.
-- Hace falta un token de GitHub (fine-grained, solo repo le-porre, permiso "Actions: Read and write").
-- Guárdalo tú en el SQL Editor de Supabase (nunca en el repo ni en el chat):
--   insert into public.porra_push_cfg(k,v) values ('github_token','TU_TOKEN') on conflict (k) do update set v=excluded.v;
create or replace function public.disparar_sync() returns void language plpgsql security definer set search_path=public as $$
declare t text;
begin
  select v into t from porra_push_cfg where k='github_token';
  if t is null or t='' then return; end if;
  perform net.http_post(
    url:='https://api.github.com/repos/PauSerra73/le-porre/actions/workflows/sync-resultados.yml/dispatches',
    headers:=jsonb_build_object('Authorization','Bearer '||t,'Accept','application/vnd.github+json','X-GitHub-Api-Version','2022-11-28','User-Agent','le-porre-supabase','Content-Type','application/json'),
    body:='{"ref":"main","inputs":{"dry":"false"}}'::jsonb);
end $$;
revoke all on function public.disparar_sync() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname='disparar-sync';
select cron.schedule('disparar-sync','*/10 10-22 * * *','select public.disparar_sync()');
