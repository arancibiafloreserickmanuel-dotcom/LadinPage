-- B1-F8 — Pendiente 1: subir foto del comprobante en el checkout
-- El bucket privado 'comprobantes' ya se creó vía la Storage API (no es DDL,
-- se hizo con la service role key: POST /storage/v1/bucket). Esta migración
-- solo cubre lo que sí requiere SQL: la columna nueva en orders y las RLS
-- policies de storage.objects (RLS ya viene habilitado por Supabase en esa
-- tabla, no hace falta el ALTER TABLE ... ENABLE ROW LEVEL SECURITY acá).

alter table public.orders
  add column if not exists comprobante_url text;

-- Guardamos el PATH del objeto en Storage (ej. '<user_id>/1699999999-foto.png'),
-- no una signed URL — las signed URLs expiran y una guardada en la fila se
-- volvería un link roto con el tiempo. /admin/orders genera una signed URL
-- fresca (1h) en cada carga de la página a partir de este path, con el
-- cliente autenticado del propio admin (no service role).

-- El usuario solo puede subir su propio comprobante, dentro de una carpeta
-- con su propio user_id (evita que un usuario autenticado pueda escribir en
-- la carpeta de otro con solo adivinar el nombre del archivo).
drop policy if exists "Users can upload their own comprobantes" on storage.objects;
create policy "Users can upload their own comprobantes"
  on storage.objects for insert
  with check (
    bucket_id = 'comprobantes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Solo el admin puede leer/generar signed URLs de los comprobantes — el
-- usuario que sube su comprobante no necesita (ni debe) poder reabrirlo
-- después; según lo pedido, las URLs "solo las ve Erick desde el admin".
drop policy if exists "Admins can read all comprobantes" on storage.objects;
create policy "Admins can read all comprobantes"
  on storage.objects for select
  using (
    bucket_id = 'comprobantes'
    and exists (select 1 from public.users where id = auth.uid() and is_admin = true)
  );
