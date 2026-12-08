-- Mes al que pertenece cada pago (la cuota: su mes; lo demás: el mes en que se cargó),
-- para ver en Pagos solo el mes activo y tener los meses anteriores aparte.
alter table public.payments add column mes text;
create or replace function private.completar_mes_pago() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.mes := coalesce(new.period, to_char(coalesce(new.created_at, now()) at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM'));
  return new;
end $$;
revoke execute on function private.completar_mes_pago() from public, anon, authenticated;
create trigger completar_mes before insert or update of period on public.payments for each row execute function private.completar_mes_pago();
update public.payments set mes = coalesce(period, to_char(created_at at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM'));
create index payments_profe_mes_idx on public.payments (profe_id, mes);
