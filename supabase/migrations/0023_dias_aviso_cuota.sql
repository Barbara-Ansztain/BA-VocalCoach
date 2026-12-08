-- La alerta de la cuota se configura en días antes del vencimiento (ej. 7 = una semana antes),
-- así puede empezar a fin del mes anterior.
alter table public.settings add column dias_aviso int not null default 7 check (dias_aviso between 0 and 31);
update public.settings set dias_aviso = greatest(dia_vencimiento - dia_aviso, 0);
alter table public.settings drop column dia_aviso;
