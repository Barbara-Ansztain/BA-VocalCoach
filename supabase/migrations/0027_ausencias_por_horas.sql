-- Días sin clases con franja horaria opcional (ej. vacaciones pero trabaja de 14 a 18; o solo la mañana libre).
-- Sin horas = el día entero, como antes.
alter table public.ausencias add column hora_desde time, add column hora_hasta time;
-- generate_lessons: saltea solo las clases que caen dentro de la franja (ver la definición aplicada en la base).

-- «Solo doy clases de … a …»: bloquea todo lo que queda fuera de la franja.
alter table public.ausencias add column solo_franja boolean not null default false;
create or replace function private.ausencia_pisa(a public.ausencias, d date, ini time, dur int) returns boolean
language sql immutable set search_path = '' as $$
  select d between a.desde and a.hasta and case
    when a.solo_franja then not ((a.hora_desde is null or ini >= a.hora_desde) and (a.hora_hasta is null or ini + make_interval(mins => dur) <= a.hora_hasta))
    else (a.hora_hasta is null or ini < a.hora_hasta) and (a.hora_desde is null or ini + make_interval(mins => dur) > a.hora_desde)
  end
$$;
-- generate_lessons usa private.ausencia_pisa(a, d, r.start_time, r.duration_min) para saltear clases.
