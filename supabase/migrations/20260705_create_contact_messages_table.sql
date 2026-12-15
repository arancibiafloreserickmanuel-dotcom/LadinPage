-- B1-F6 — Formulario de contacto
-- Mensajes de contacto: preguntas antes de comprar, modificaciones de plan,
-- problemas de pago/acceso, demos o cotizaciones especiales. Puede venir
-- de un usuario logueado (user_id) o de un visitante anónimo (user_id null).

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read', 'answered')),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

-- Cada usuario ve solo sus propios mensajes (los anónimos, con user_id
-- null, no son visibles para nadie vía RLS excepto los admins — no hay
-- auth.uid() que pueda coincidir con null).
drop policy if exists "Users can view their own messages" on public.contact_messages;
create policy "Users can view their own messages"
  on public.contact_messages for select
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all messages" on public.contact_messages;
create policy "Admins can view all messages"
  on public.contact_messages for select
  using (
    exists (select 1 from public.users where users.id = auth.uid() and users.is_admin = true)
  );

-- Insert: el propio usuario logueado insertando su mensaje, o cualquiera
-- (incluyendo anon) insertando un mensaje sin user_id (visitante sin cuenta).
drop policy if exists "Anyone can insert a contact message" on public.contact_messages;
create policy "Anyone can insert a contact message"
  on public.contact_messages for insert
  with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Admins can update all messages" on public.contact_messages;
create policy "Admins can update all messages"
  on public.contact_messages for update
  using (
    exists (select 1 from public.users where users.id = auth.uid() and users.is_admin = true)
  );
