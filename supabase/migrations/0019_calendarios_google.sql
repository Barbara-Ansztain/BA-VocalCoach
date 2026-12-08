-- Calendarios de Google (u otro .ics) de cada profe: la app los lee para mostrar sus eventos
-- en la Agenda y no ofrecer horarios de clase que se pisen. El link es secreto: solo la profe lo ve.
create table public.calendarios_externos (
  id uuid primary key default gen_random_uuid(),
  profe_id uuid not null,
  nombre text not null default 'Google Calendar',
  url text not null,
  created_at timestamptz not null default now()
);
create index calendarios_externos_profe_idx on public.calendarios_externos (profe_id);
create trigger completar_profe before insert on public.calendarios_externos for each row execute function private.completar_profe();
alter table public.calendarios_externos enable row level security;
grant select, insert, update, delete on public.calendarios_externos to authenticated, service_role;
create policy admin_all on public.calendarios_externos for all using (private.is_admin() and profe_id = private.mi_profe()) with check (private.is_admin() and profe_id = private.mi_profe());
