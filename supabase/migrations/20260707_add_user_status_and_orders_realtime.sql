-- B1-F7 — Bloqueo de cuentas por no pago / suspensión
-- Agrega el campo status a public.users para poder suspender cuentas sin
-- borrar datos (ver ROADMAP_MAESTRO.md B1-F7). Lectura ya cubierta por la
-- policy "Users can view their own record" (20260703): status es una
-- columna más de esa misma fila, no hace falta policy nueva para leerla.

alter table public.users
  add column if not exists status text not null default 'active'
  check (status in ('active', 'suspended'));

-- Escritura: la policy "Users can update their own record" (20260703) no
-- restringe columnas, lo que ya dejaba que un usuario se reasignara
-- is_admin=true a sí mismo. Con status ese mismo hueco permitiría que un
-- usuario suspendido se auto-reactive. Se cierra con un trigger que congela
-- status/is_admin a su valor anterior salvo que quien hace el UPDATE sea
-- admin — más robusto que separar policies por columna, y corrige de paso
-- el hueco preexistente con is_admin.
--
-- El chequeo se limita a auth.role() = 'authenticated' (una request real de
-- un usuario vía PostgREST) a propósito: auth.uid() es NULL tanto para un
-- usuario no-admin como para service_role o una conexión directa del SQL
-- Editor (sin JWT de sesión) — sin este filtro, el trigger también revierte
-- silenciosamente los cambios hechos por service_role o SQL directo, que es
-- exactamente el mismo nivel de confianza que ya tiene bypass de RLS en el
-- resto del esquema.
create or replace function public.prevent_self_privilege_escalation()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.role() = 'authenticated' and not exists (
    select 1 from public.users where id = auth.uid() and is_admin = true
  ) then
    new.status := old.status;
    new.is_admin := old.is_admin;
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_self_privilege_escalation on public.users;
create trigger prevent_self_privilege_escalation
  before update on public.users
  for each row execute function public.prevent_self_privilege_escalation();

-- Permite al admin escribir status (u otro campo) en la fila de CUALQUIER
-- usuario, no solo la propia — mismo patrón que orders/contact_messages.
drop policy if exists "Admins can update any user" on public.users;
create policy "Admins can update any user"
  on public.users for update
  using (
    exists (select 1 from public.users u where u.id = auth.uid() and u.is_admin = true)
  );

-- B1-F7 (Parte 5) — Realtime en orders para que /cuenta reciba el UPDATE
-- cuando el admin confirma un pago, sin que el usuario recargue. Sin esto
-- el canal de Realtime se suscribe pero nunca recibe eventos porque la
-- tabla no está en la publicación por defecto de Supabase.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
