-- Perfil público de cada cuenta. No guarda el correo: cualquiera puede leer la tabla.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Z0-9_]{3,10}$'),
  constraint profiles_username_reserved check (username <> 'INVITADO')
);

alter table public.profiles enable row level security;

-- Los permisos no dependen de los valores por defecto del proyecto.
revoke all on table public.profiles from public, anon, authenticated, service_role;
grant select on table public.profiles to anon, authenticated, service_role;

create policy "Cualquiera puede leer los perfiles"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- Esquema que la API no expone.
create schema private;
revoke all on schema private from public, anon, authenticated, service_role;

-- Crea el perfil junto con la cuenta. Si el usuario no es válido o ya existe,
-- la inserción falla y la cuenta tampoco se crea.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, upper(btrim(new.raw_user_meta_data ->> 'username')));
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated, service_role;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();
