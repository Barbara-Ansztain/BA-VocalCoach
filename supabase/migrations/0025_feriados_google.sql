-- Feriados de Argentina cargados solos desde el calendario público de Google (se actualizan todos los días
-- con el bot diario). Los que la profe quita a mano quedan en feriados_ignorados para no volver a cargarse.
alter table public.holidays add column origen text not null default 'manual';
create table public.feriados_ignorados (
  profe_id uuid not null,
  date date not null,
  primary key (profe_id, date)
);
create trigger completar_profe before insert on public.feriados_ignorados for each row execute function private.completar_profe();
alter table public.feriados_ignorados enable row level security;
grant select, insert, update, delete on public.feriados_ignorados to authenticated, service_role;
create policy admin_all on public.feriados_ignorados for all using (private.is_admin() and profe_id = private.mi_profe()) with check (private.is_admin() and profe_id = private.mi_profe());
