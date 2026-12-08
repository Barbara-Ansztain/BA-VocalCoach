-- Link privado para suscribirse a las clases desde Google Calendar (u otro calendario)
alter table public.profiles add column calendario_token uuid not null default gen_random_uuid();
create unique index profiles_calendario_token_idx on public.profiles (calendario_token);
