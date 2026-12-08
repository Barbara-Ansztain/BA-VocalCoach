-- El bot diario de Zoom pasa de Netlify a Supabase (pg_cron + pg_net), así funciona en cualquier hosting.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Clave del bot (al azar, nunca sale de la base) y dirección de la página.
-- Si la página cambia de dirección (por ejemplo al pasar a Render), actualizar 'cron_url':
--   select vault.update_secret((select id from vault.secrets where name = 'cron_url'), 'https://NUEVA/api/cron/zoom');
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_token', 'Clave del bot diario de Zoom');
select vault.create_secret('https://ba-vocalcoach.netlify.app/api/cron/zoom', 'cron_url', 'Dirección que llama el bot diario de Zoom');

create or replace function public.cron_token_valido(t text) returns boolean
language sql security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'cron_token' and decrypted_secret = t);
$$;
revoke execute on function public.cron_token_valido(text) from public, anon, authenticated;
grant execute on function public.cron_token_valido(text) to service_role;

-- Todos los días a las 7:00 de Argentina (10:00 UTC).
select cron.schedule('zoom-diario', '0 10 * * *', $job$
  select net.http_get(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'cron_url'),
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_token')),
    timeout_milliseconds := 120000
  );
$job$);
