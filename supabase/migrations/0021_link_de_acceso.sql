-- Link propio para entrar a la app (reemplaza la invitación de Supabase, que vencía en una hora
-- y la "gastaban" los antivirus del mail al abrirla). Dura 7 días y se usa una sola vez.
alter table public.profiles add column acceso_token uuid unique, add column acceso_vence timestamptz;
