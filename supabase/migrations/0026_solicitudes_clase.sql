-- Pedidos de clase: los alumnos ya no reservan ni reprograman directo; mandan un pedido
-- y la profe elige a quién se lo da. Recién ahí se crea la clase en la agenda.
create table public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  profe_id uuid not null,
  student_id uuid not null references public.profiles(id) on delete cascade,
  starts_at timestamptz not null,
  tipo text not null check (tipo in ('reserva', 'reprogramacion')),
  lesson_id uuid references public.lessons(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada', 'retirada')),
  motivo text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index solicitudes_profe_estado_idx on public.solicitudes (profe_id, estado, starts_at);
create unique index solicitudes_una_pendiente on public.solicitudes (student_id, starts_at) where estado = 'pendiente';
create trigger completar_profe before insert on public.solicitudes for each row execute function private.completar_profe();
alter table public.solicitudes enable row level security;
grant select, insert, update, delete on public.solicitudes to authenticated, service_role;
create policy admin_all on public.solicitudes for all using (private.is_admin() and profe_id = private.mi_profe()) with check (private.is_admin() and profe_id = private.mi_profe());
create policy alumno_ve_las_suyas on public.solicitudes for select using (student_id = private.my_profile_id());
