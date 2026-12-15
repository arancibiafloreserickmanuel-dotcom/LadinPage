-- B1-F1 — Autenticación con Google
-- Tabla de usuarios de la plataforma. Se llena automáticamente vía trigger
-- en auth.users (patrón recomendado por Supabase) al primer login — nunca
-- desde el cliente, y sin depender de que el código de la app lo haga bien.
-- Sin plan asignado todavía (columna `plan` queda null hasta B1-F2/F3).

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  avatar_url text,
  plan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users enable row level security;

-- Cada usuario solo puede leer/actualizar su propio registro. No hay policy
-- de insert para anon/authenticated: el insert lo hace únicamente el trigger
-- de abajo, que corre con `security definer` (se salta RLS).
drop policy if exists "Users can view their own record" on public.users;
create policy "Users can view their own record"
  on public.users for select
  using (auth.uid() = id);

drop policy if exists "Users can update their own record" on public.users;
create policy "Users can update their own record"
  on public.users for update
  using (auth.uid() = id);

-- Trigger: cada vez que Supabase Auth crea un usuario nuevo (primer login de
-- Google), se crea automáticamente su fila en public.users con nombre/email/
-- foto tomados de los metadatos que devuelve el provider de Google.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
