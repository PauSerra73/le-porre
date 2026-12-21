-- ============================================================
-- Le Porre: permitir guardar CROMOS (sobres y ventas)
-- Donde: Supabase > SQL Editor > New query > pega esto > Run
-- Se puede ejecutar varias veces sin problema. Hay que ejecutarlo
-- ANTES de usar la nueva version de index.html con apuestas.
-- Solo cambia una cosa respecto a la version anterior: ademas de
-- 'pred', 'res' y 'ed', ahora tambien acepta 'bet' (apuestas) y 'cro' (cromos).
-- ============================================================

create or replace function public.porra_set(p_sec text, p_k text, p_v jsonb)
returns void
language plpgsql
set search_path = public
as $$
declare n int;
begin
  if p_sec not in ('pred', 'res', 'ed', 'bet', 'cro') then
    raise exception 'seccion_invalida';
  end if;

  update porra_estado
     set data = jsonb_set(
                  jsonb_set(coalesce(data, '{}'::jsonb), array[p_sec], coalesce(data -> p_sec, '{}'::jsonb), true),
                  array[p_sec, p_k], p_v, true),
         updated_at = now()
   where id = 'main';

  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'sin_fila';
  end if;
end;
$$;

create or replace function public.porra_del(p_sec text, p_k text)
returns void
language plpgsql
set search_path = public
as $$
declare n int;
begin
  if p_sec not in ('pred', 'res', 'ed', 'bet', 'cro') then
    raise exception 'seccion_invalida';
  end if;

  update porra_estado
     set data = coalesce(data, '{}'::jsonb) #- array[p_sec, p_k],
         updated_at = now()
   where id = 'main';

  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'sin_fila';
  end if;
end;
$$;

grant execute on function public.porra_set(text, text, jsonb) to anon, authenticated;
grant execute on function public.porra_del(text, text) to anon, authenticated;
