-- Datos que completa cada alumno (privados: solo los ve él y su profe)
alter table public.profiles add column datos jsonb not null default '{}'::jsonb;
alter table public.profiles add column datos_actualizados_at timestamptz;
