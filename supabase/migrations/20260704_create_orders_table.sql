-- B1-F4 — Checkout con QR de pago
-- Tabla de órdenes (pago manual por QR, a confirmar por Erick en <24h) y
-- flag de superadmin para que Erick pueda ver todas las órdenes vía RLS.

alter table public.users add column if not exists is_admin boolean not null default false;

-- Cuenta real ya usada para probar el login de Google en B1-F1.
update public.users set is_admin = true where email = 'erickarancibia77@gmail.com';

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  plan_id text not null,
  amount numeric,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  comprobante text not null,
  customer_name text not null,
  customer_email text not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

drop policy if exists "Users can view their own orders" on public.orders;
create policy "Users can view their own orders"
  on public.orders for select
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all orders" on public.orders;
create policy "Admins can view all orders"
  on public.orders for select
  using (
    exists (select 1 from public.users where users.id = auth.uid() and users.is_admin = true)
  );

drop policy if exists "Users can insert their own orders" on public.orders;
create policy "Users can insert their own orders"
  on public.orders for insert
  with check (auth.uid() = user_id);

-- Para cuando exista un panel de admin que use el cliente autenticado
-- normal (no la service role) para marcar confirmed/rejected y dejar notes.
drop policy if exists "Admins can update all orders" on public.orders;
create policy "Admins can update all orders"
  on public.orders for update
  using (
    exists (select 1 from public.users where users.id = auth.uid() and users.is_admin = true)
  );
