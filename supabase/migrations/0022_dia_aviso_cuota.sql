-- Desde qué día del mes la cuota impaga aparece como alerta (al alumno y en Hoy).
alter table public.settings add column dia_aviso int not null default 1 check (dia_aviso between 1 and 28);

-- Recargo por pagar con Mercado Pago (los precios son para transferencia o efectivo).
alter table public.settings add column recargo_mp_pct int not null default 15 check (recargo_mp_pct between 0 and 100);
