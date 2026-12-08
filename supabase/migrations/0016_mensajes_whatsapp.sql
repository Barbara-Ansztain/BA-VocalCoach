-- Mensajes de WhatsApp ya escritos, editables por cada profe.
-- Variables: {nombre}, {dia}, {hora}, {zoom}, {mes}, {monto}, {deuda}, {vencimiento}
create table public.mensajes_whatsapp (
  id uuid primary key default gen_random_uuid(),
  profe_id uuid not null,
  titulo text not null,
  texto text not null,
  orden int not null default 0,
  created_at timestamptz not null default now()
);
create index mensajes_whatsapp_profe_idx on public.mensajes_whatsapp (profe_id);
create trigger completar_profe before insert on public.mensajes_whatsapp for each row execute function private.completar_profe();
alter table public.mensajes_whatsapp enable row level security;
grant select, insert, update, delete on public.mensajes_whatsapp to authenticated, service_role;
create policy admin_all on public.mensajes_whatsapp for all using (private.is_admin() and profe_id = private.mi_profe()) with check (private.is_admin() and profe_id = private.mi_profe());

alter table public.profiles add column acepta_whatsapp boolean not null default true;
-- (Los 7 mensajes iniciales se cargaron para cada profe al aplicar la migración.)
