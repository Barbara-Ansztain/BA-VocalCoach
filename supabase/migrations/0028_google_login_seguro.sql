-- Ingreso con Google: solo se vincula a un alumno (o profe) que ya tenga ese mail cargado.
-- Si el mail no está, no se crea un alumno nuevo solo (la app le muestra que pida acceso).
create or replace function private.handle_new_user()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  update public.profiles set user_id = new.id
   where user_id is null and lower(email) = lower(new.email);
  if not found and coalesce(new.raw_app_meta_data->>'provider', 'email') = 'email' then
    insert into public.profiles (user_id, email, full_name, plan, profe_id)
    values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), 'suelta', private.profe_principal());
  end if;
  return new;
end $function$;
