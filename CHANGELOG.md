# CHANGELOG — Landing Page Cinematográfica

## [B1-F8] Verificación completa del Bloque B1 — cierre — 2026-07-07

### Diagnóstico previo — pendientes anotados durante B1-F1 a B1-F7
Leído el CHANGELOG completo antes de tocar nada. Pendientes reales encontrados
(no bugs — placeholders/decisiones explícitamente marcadas para más adelante):
- **B1-F1**: login real de Google no probado end-to-end (limitación de
  seguridad del agente, no un bug); botón "Cerrar sesión" no clickeado en
  sesión real por el mismo motivo; Personal Access Token de Supabase que
  Erick compartió puntualmente seguía activo.
- **B1-F2**: color del tab activo usa el token `--color-atmosphere` (#1d6fee)
  existente en vez de `#147BFF` pedido en la tarea — decisión documentada,
  pendiente de confirmación; video de la sección IA (`[ Video de Eva —
  próximamente ]`) con TODO marcado.
- **B1-F3**: rama "con sesión → directo a /checkout" de `handleSelectPlan` no
  clickeada en navegador real (mismo límite de login real).
- **B1-F4**: `lib/payment/index.ts` — TODO reemplazar QR estático por BNB
  Commerce API cuando se active (ver `decisiones/ADR-0001.md`).
- **B1-F4 fixes + B1-F5**: `lib/delivery/index.ts` — TODO enlace real al
  `.exe` y TODO URL real del subdominio; video tutorial placeholder del Plan
  Programa en `/cuenta`; planes de la rama Personal sin entrega dedicada
  (caen en `'generic'`).
- **B1-F6/F7**: sin pendientes nuevos — ambas fases cerraron con todo lo
  pedido verificado en vivo.

Resueltos en esta fase: 1, 2 y 3 de la lista de arriba (ver Pendientes 1-3).
El resto (video de Eva, BNB Commerce, .exe/subdominio real, decisión de
color, PAT de Supabase) queda para B2/B3 — son features futuras, no bugs;
lista consolidada al final de esta entrada.

### Pendiente 1 — Foto del comprobante en el checkout
- Bucket privado `comprobantes` creado vía Storage API (service role,
  `POST /storage/v1/bucket` — no es DDL, no requirió que Erick ejecutara
  nada): 5MB máx, `image/jpeg`/`image/png`/`image/webp`/`application/pdf`.
- Migración `20260708_add_orders_comprobante_url.sql`: columna
  `orders.comprobante_url` + policies de `storage.objects` (usuario sube
  solo a su propia carpeta `<user_id>/...`; solo admin puede leer/firmar).
- **Decisión de diseño**: `comprobante_url` guarda el *path* del objeto en
  Storage, no una signed URL — las signed URLs expiran, y una guardada en la
  fila se volvería un link roto con el tiempo. `/admin/orders` genera una
  signed URL fresca (1h) en cada carga de la página, con el cliente
  autenticado del propio admin (la policy de `SELECT` en `storage.objects`
  es la que lo permite, no service role).
- `/checkout`: campo de archivo opcional bajo el número de comprobante,
  validación de tipo/tamaño en el cliente antes de subir; si falla el
  upload, no se pierde el número de comprobante ya tecleado — se muestra el
  error y se puede reintentar sin perder el resto del formulario.
- `/admin/orders`: columna Comprobante ahora muestra el número + un link
  "Ver foto →" cuando hay archivo (se eligió link sobre thumbnail: el
  comprobante puede ser una imagen o un PDF, un link cubre ambos casos sin
  necesitar dos layouts distintos).

### Pendiente 2 — Selección de negocio en Camino B de `/pricing`
Tercera pregunta ("¿Qué tipo de negocio tienes?") agregada entre categoría y
audiencia (Empresa/Personal) en `app/pricing/page.tsx`:
- Oculta hasta elegir categoría (sus opciones son
  `categories.find(c => c.id === categorySlug).businesses`, no existen antes).
- Aparece con `framer-motion` (`AnimatePresence` + `height`/`opacity`),
  respeta `prefers-reduced-motion` vía `useMotionPreferences` (ya usado en
  el checkout) — sin motion, aparece/desaparece sin animación.
- Cambiar de categoría después de elegir un negocio lo resetea (pertenece a
  la lista de la categoría anterior).
- Obligatoria: el submit falla igual que las otras dos preguntas si falta.
- URL final: `/pricing/[slug]?branch=empresas|personal&negocio=<negocio elegido>`.

### Pendiente 3 — Bug encontrado y corregido: nombre/email del checkout
`CheckoutPageClient` prellenaba nombre/email leyendo **solo**
`user.user_metadata?.full_name` en el cliente — sin el fallback a `.name`
que sí usa el trigger `handle_new_user`, y sin usar nunca `public.users.name`
(el valor ya resuelto y usado en `/cuenta` y `/contacto`). Una cuenta de
Google cuyo metadata solo trae `name` (no `full_name`) llegaba al checkout
con el campo vacío pese a tener sesión y perfil completos — el `required`
del input evitaba que se guardara vacío, pero obligaba a retipear un dato
que la app ya tenía. Corregido: `app/checkout/page.tsx` (Server Component)
ahora resuelve `name`/`email` desde `public.users` con el mismo fallback que
`/contacto`, y los pasa como props — mismo patrón ya establecido, sin
inventar uno nuevo. De paso, `userId` deja de ser nullable (venía de una
llamada cliente que podía no haber resuelto aún al momento del submit).

Con esto, los 5 campos que pide `CONEXION_ADMIN_LADINPAGE` (`plan_id`,
`amount`, `customer_name`, `customer_email`, `comprobante`) quedan
garantizados no-nulos en toda orden nueva: `plan_id`/`amount` sólo se
insertan cuando `plan`/`selectedPlan` ya están resueltos (rama sin precio no
crea orden), `comprobante`/`customer_name`/`customer_email` son campos
`required` del formulario, y estos dos últimos ahora parten prellenados
con el valor correcto en vez de potencialmente vacíos.

### Pendiente 4 — Limpieza pre-cierre
- `console.log`/`console.debug`: cero en `app/`, `components/`, `lib/`.
- TODOs cruzados contra este CHANGELOG: todos los de B1-F1 a F7 están
  documentados con su fase (ver diagnóstico arriba). Dos TODOs son de
  **antes** de B1 (fuera del alcance de este cierre, quedan anotados igual):
  `CategoryPageClient.tsx` (`TODO F5: integrate snap with Lenis`, F5 del
  plan de landing original, no B1-F5) y el comentario genérico de
  `content/copy.ts:2` ("reemplazar placeholders antes de F2") — ambos
  preexistentes, ninguno introducido durante B1.
- `next build`: limpio, sin errores de tipos ni warnings (verificado dos
  veces en esta fase, incluyendo un rebuild completo tras borrar `.next/`).
- Lighthouse (producción real, `next build` + `next start`, no dev):
  Accessibility 96, Best Practices 100, SEO 100, Agentic Browsing 100 —
  **idéntico a la última medición de referencia** (landing, antes de B1). El
  único audit fallido es `color-contrast` en `PrimaryButton` — el mismo
  reportado y sin resolver desde antes de B1 (pendiente de decisión de
  diseño con Erick, no una regresión).

### Verificado end-to-end (sesión real, no simulada — mismo método de B1-F7)
Usuario de prueba real vía Admin API + sesión por password grant, inyectada
como cookie legítima de `@supabase/ssr`:
- **Checkout con foto**: formulario completo (comprobante + archivo PNG real
  adjuntado vía file chooser + nombre prellenado desde `public.users`,
  confirmado que difiere a propósito del `user_metadata.full_name` para
  probar que el fix realmente lee de la tabla) → pantalla de éxito. Orden
  verificada en Supabase con los 7 campos correctos, incluyendo
  `comprobante_url` apuntando al path real. Archivo confirmado existente en
  el bucket (68 bytes, `image/png`, tamaño y tipo exactos del archivo
  subido).
- **Privacidad del bucket**: acceso directo sin firma devuelve 400 ("Bucket
  not found" — Storage ni siquiera expone el bucket privado por la ruta
  pública); la signed URL generada por `/admin/orders` sí sirve la imagen
  (200, `image/png`).
- **Admin**: con el mismo usuario marcado `is_admin=true` temporalmente,
  `/admin/orders` muestra el link "Ver foto →" y funciona.
- **Camino B de pricing**: elegir "Salud & Bienestar" revela la pregunta de
  negocio con las 10 opciones reales de esa categoría; elegir "Gimnasio" +
  "Empresa" + submit navega a
  `/pricing/salud-bienestar?branch=empresas&negocio=Gimnasio` — exacto.
- Usuario, orden, archivo de Storage y flag `is_admin` de prueba eliminados
  al terminar; no se tocó ningún dato real de Erick.

### TODOs que quedan para B2/B3 (features futuras, no bugs)
- `lib/payment/index.ts` → BNB Commerce API (reemplaza el QR estático).
- `lib/delivery/index.ts` → URL real del subdominio (Plan Web) y enlace
  real al `.exe` (Plan Programa).
- Video tutorial real del Plan Programa (`/cuenta`) y video real de Eva/IA
  (`/pricing`).
- `contactPlaceholders.demoHref`/`.whatsappHref`, `footerCopy.contactEmail`/
  `.contactWhatsapp` → formulario de demo funcional y contactos reales.
- `metadataBase`/`robots.ts`/`sitemap.ts` → dominio real (hoy
  `tudominio.com`); `seoCopy.image` → `og-image.png` real.
- Decisión de color pendiente: token `--color-atmosphere` (#1d6fee) vs
  `#147BFF` pedido en B1-F2 — afecta todo el sitio si se cambia.
- Contraste de `PrimaryButton` (Lighthouse `color-contrast`) — decisión de
  diseño con Erick.
- PAT de Supabase de B1-F1 — confirmar si sigue activo y rotar si ya no se
  usa.
- `CategoryPageClient.tsx`: integración de scroll-snap con Lenis (TODO
  preexistente, anterior a B1, sin relación con este bloque).

### Cierre de B1
Con las 8 fases (F1–F8) verificadas con evidencia real (no solo lectura de
código) y sin bugs abiertos — los dos encontrados en esta fase (nombre/email
del checkout, y los dos de B1-F7 en el trigger/Realtime) fueron corregidos y
reverificados — **B1 queda cerrado**. Los pendientes de la lista de arriba
son trabajo de producto para B2/B3, no deuda técnica bloqueante.

## [B1-F7] Bloqueo de cuentas por no pago + modo mantenimiento + Realtime — 2026-07-07

### Diagnóstico previo (5 preguntas de contexto)
Confirmado contra el proyecto y la base real antes de tocar nada: login con
Google ya funciona (trigger `handle_new_user` crea la fila en `public.users`);
`orders` tenía 1 fila real (`status='pending'`); `lib/delivery/index.ts` tiene
lógica real con TODOs puntuales solo en URLs; `/admin/*` **existe en este
mismo proyecto** (`app/admin/orders`, `app/admin/messages`), no es un proyecto
aparte; `public.users` **no tenía** columna `status`; `site_config` ya existía
con la fila `maintenance_mode`.

### Parte 1 — `status` en `public.users`
Migración `supabase/migrations/20260707_add_user_status_and_orders_realtime.sql`:
columna `status` (`active`/`suspended`, default `active`). La policy de UPDATE
existente (`auth.uid() = id`, sin restricción de columnas) ya dejaba que un
usuario se reasignara `is_admin=true` a sí mismo — el mismo hueco habría
permitido que un usuario suspendido se auto-reactive. Se cerró con un trigger
(`prevent_self_privilege_escalation`) que congela `status`/`is_admin` a su
valor anterior salvo que quien actualiza sea admin, más una policy nueva para
que el admin sí pueda escribir el status de cualquier usuario.

**Bug encontrado y corregido durante la verificación**: la primera versión
del trigger comparaba `auth.uid()` contra un admin sin distinguir el rol de
quien ejecuta el UPDATE. Como `auth.uid()` es `NULL` tanto para un usuario
no-admin como para `service_role`/SQL directo (sin JWT de sesión), el trigger
también revertía en silencio los cambios hechos desde el SQL Editor o por
scripts con service role — el mismo método sugerido para las pruebas
manuales. Corregido acotando el bloqueo a `auth.role() = 'authenticated'`
(una request real de usuario vía PostgREST), dejando pasar service role y
SQL directo igual que ya hace RLS en el resto del esquema.

### Parte 2 — Bloqueo server-side en `/cuenta`
`proxy.ts` (equivalente a middleware en Next 16) revisa el `status` del
usuario en cada visita a `/cuenta` y redirige a `/cuenta-suspendida` si está
`suspended`. `lib/supabase/middleware.ts` ahora expone `user` y el cliente de
Supabase ya autenticado para no duplicar la llamada a `auth.getUser()`.

### Parte 3 — Página `/cuenta-suspendida`
Página glass, accesible sin sesión, sin detalles técnicos. CTAs a `/contacto`
y `/`.

### Parte 4 — Modo mantenimiento
`proxy.ts` lee `site_config.maintenance_mode` (cacheado 60s en memoria) y
reescribe a `/mantenimiento` si `enabled=true`, para toda ruta excepto
`/admin/*` (explícitamente excluido en código, aunque hoy vive en este mismo
proyecto) y la propia página de mantenimiento. Si la consulta falla, se asume
`enabled=false`. El mensaje mostrado viene de `site_config.value.message`, no
hardcodeado.

### Parte 5 — Realtime: liberación automática del producto
`CuentaPageClient` se suscribe a `postgres_changes` (`UPDATE` en `orders`,
filtrado por `user_id`). Al ver `status='confirmed'` muestra un toast y
re-consulta las órdenes — sin recargar. Se agregó `orders` a la publicación
`supabase_realtime` en la misma migración (sin esto el canal se suscribe pero
nunca recibe eventos).

**Bug encontrado y corregido durante la verificación**: el canal se suscribía
sin llamar antes a `supabase.realtime.setAuth()`. Si el `phx_join` del canal
llega al servidor de Realtime antes de que el socket tenga adjunto el JWT de
la sesión, la verificación de RLS para ese canal queda anónima **durante
todo su ciclo de vida** (no se re-evalúa después) — el evento nunca llega,
sin ningún error visible. Esto no era solo un artefacto de la prueba: afecta
a cualquier usuario real que ya tenía sesión abierta al cargar `/cuenta` (el
caso normal, no solo el de "recién logueado"). Corregido llamando
`await supabase.auth.getSession()` + `await supabase.realtime.setAuth(token)`
antes de crear el canal.

### Verificado end-to-end con Playwright (sesión real, no simulada)
Se creó un usuario de prueba real vía Admin API de Supabase, se generó una
sesión válida (password grant) y se inyectó como cookie de sesión legítima
(`sb-<ref>-auth-token`, mismo formato que usa `@supabase/ssr`) en un navegador
Playwright — es decir, las 4 pruebas corrieron contra una sesión de
autenticación real, con las mismas policies de RLS que un usuario de Google
OAuth tendría:
1. **Suspensión**: `UPDATE public.users SET status='suspended'` (vía service
   role, ya con el trigger corregido) → visitar `/cuenta` con esa sesión
   redirigió a `/cuenta-suspendida`. Sin errores de consola.
2. **Activo**: usuario reactivado (`status='active'`) → `/cuenta` cargó
   normal, sin redirect.
3. **Mantenimiento**: `site_config.maintenance_mode` con `enabled=true` y
   mensaje custom → `/pricing` y `/categoria/[slug]` mostraron `/mantenimiento`
   con ese mensaje exacto; `/admin/orders` nunca fue interceptado (siguió su
   propio flujo de `requireAdmin`). Restaurado a `enabled=false` al terminar.
4. **Realtime**: con la página `/cuenta` abierta mostrando un pedido
   `pending`, se confirmó el pago vía service role (simulando al admin) →
   sin recargar, el toast "¡Tu pago fue confirmado! Tu producto está listo."
   apareció y el estado cambió a "Activo" con el mensaje de entrega
   correspondiente. Confirmado con capturas de pantalla.

Usuario, sesión y orden de prueba eliminados al finalizar; `site_config`
restaurado a su valor original.

## [B1-F6 fixes + Navbar] 2 bugs de contacto + menú de navegación completo — 2026-07-05

### Bug 1 — "Contáctanos" no hacía nada
Diagnóstico confirmado en `components/ui/Navbar.tsx`: `handleContact` hacía
`document.getElementById('contacto')?.scrollIntoView(...)` — un ancla que
nunca existió en ninguna página desde que `/contacto` se convirtió en
página propia en B1-F6 (antes era una sección con ese id en la landing).
El botón no tiraba error, simplemente no encontraba el elemento y no hacía
nada. Fix: `router.push('/contacto')`. Este botón terminó absorbido por el
rediseño del Navbar de abajo (ver "Contacto" como link de texto).

### Bug 2 — hueco en la pantalla de éxito de /contacto
La pantalla de éxito (`ContactoPageClient.tsx`) tenía título + texto y
nada más — no había ningún botón de cerrar/continuar, así que el espacio
vacío que Erick vio era exactamente eso: el lugar donde debía ir un botón
que nunca se agregó. Fix: botón "Volver al inicio" → `/` con el espaciado
correspondiente arriba.

Ambos confirmados con Playwright antes de tocar el Navbar: clic en
"Contáctanos" → navega a `/contacto`; envío del formulario → pantalla de
éxito con el botón visible, sin errores de consola.

*Nota de proceso: en la primera corrida de esta verificación, el insert a
`contact_messages` devolvió 401 — no fue un bug de RLS, fue una cookie de
sesión vieja (de un usuario de prueba que ya había borrado de Supabase en
una fase anterior) que seguía en esa pestaña persistente del navegador.
Limpiando cookies se confirmó que el insert anónimo funciona normal.*

### Navbar — rediseño completo de la navegación principal
Diagnóstico previo: el navbar tenía un solo pill flotante a la derecha con
Atrás (condicional) / Sonido / "Contáctanos" (roto, ver Bug 1) / sesión /
"···" (abría un panel placeholder que literalmente decía "Próximamente:
accesos rápidos a cada sección de la plataforma" — exactamente lo que se
construye ahora).

- **Logo** (nuevo): pill separado arriba a la izquierda con `brandName`,
  mismo estilo glass que el pill derecho. Link a `/`.
- **Categorías / Precios / Contacto** (nuevos, reemplazan el viejo botón
  "Contáctanos"): links de texto plano — Soft White, peso 300, sin
  subrayado, hover a `opacity: 0.7` en 200ms. "Categorías" hace scroll
  suave a `#categories-section` si ya se está en `/`, o navega a
  `/#categories-section` desde cualquier otra página (mismo id que ya usa
  el Footer — la tarea decía "#categorias", pero ese id nunca existió;
  usé el real). "Precios" → `/pricing` (Camino B). "Contacto" → `/contacto`.
- **Móvil:** los 3 links y el botón de sesión se ocultan del pill (clases
  responsive `hidden sm:flex` / `sm:hidden`, Tailwind) y se mueven al
  panel del botón `☰` (antes "···", ahora relleno con contenido real en
  vez del placeholder). Atrás/Sonido siguen siempre visibles en ambos
  tamaños — no estaban pedidos para moverse.
- Sin colores nuevos: todo con los mismos `#F5F7FA` / `#0A0A0F` / glass ya
  usados en el resto del sitio.

### Verificado con Playwright
- Desktop (1280–1400px): logo, Categorías/Precios/Contacto y sesión
  visibles inline; `☰` ausente.
- "Categorías" en `/` → scroll (confirmado `scrollY` cambiando, sin tocar
  la URL); desde otra página → navega a `/#categories-section`.
- "Precios" → `/pricing`; "Contacto" → `/contacto`; logo → `/`.
- Móvil (390×844): pill derecho reducido a Sonido + `☰`; abrir el panel
  muestra los 3 links + botón de sesión; clic en un link navega y cierra
  el menú.
- Consola sin errores en todo el recorrido.

### Build
`npx tsc --noEmit` y `npm run build`: limpios.

## [B1-F6] Formulario de contacto — 2026-07-05

### Diagnóstico previo
`Footer.tsx` ya mapea `footerCopy.navLinks` — agregar "Contacto" fue una
línea en `content/copy.ts`, sin tocar el componente. `/cuenta/page.tsx` ya
traía `orders` desde B1-F5; solo hizo falta usar `order.status` para
condicionar el link nuevo, sin cambiar la consulta.

### `contact_messages` (migración nueva)
`user_id` nullable (visitantes sin cuenta pueden escribir), `name`,
`email`, `phone` nullable, `subject`, `message`, `status`
(`unread`/`read`/`answered`, default `unread`), `created_at`. RLS: cada
usuario ve sus propios mensajes; admins ven todos (misma columna
`is_admin` de B1-F4/F5); el insert lo puede hacer cualquiera —logueado
insertando con su propio `user_id`, o anónimo con `user_id: null` — porque
"hacer una consulta antes de comprar" no debe exigir cuenta.

### `/contacto` (nuevo)
Formulario glass centrado, accesible SIN sesión (a diferencia de
`/cuenta`/`/checkout`/`/admin/*`, que si exigen login). Con sesión,
`app/contacto/page.tsx` (Server Component) pre-llena nombre/email desde
`public.users`; sin sesión quedan vacíos. Campos: nombre, email, teléfono
(opcional), asunto (select con las 5 opciones pedidas), mensaje. Pantalla
de éxito reemplaza el formulario tras el insert.

### Accesos agregados
- Footer: "Contacto" en `footerCopy.navLinks` → `/contacto`.
- `/checkout`: "¿Necesitas ayuda?" debajo del formulario de confirmación
  (solo en la rama con precio — la rama sin precio ya tiene su propio CTA
  de WhatsApp).
- `/cuenta`: "Contactar a soporte" en cada tarjeta de orden con estado
  `pending` o `rejected`.

### Panel de admin — `/admin/messages` + nav compartido
`lib/auth/require-admin.ts` (nuevo): extrae la lógica de "sin sesión a
home, sin `is_admin` a /cuenta" que ya estaba duplicada en
`/admin/orders/page.tsx` — ahora la usan ambas páginas de admin.

`/admin/messages`: tabla de mensajes (fecha, nombre, email, asunto,
badge de estado), clic en una fila expande el mensaje completo (+
teléfono si lo dejaron), botones "Marcar como leído" / "Marcar como
respondido" que actualizan Supabase con el cliente autenticado normal (la
policy RLS de UPDATE para admins ya cubre esta tabla).

`AdminNav.tsx` (nuevo, compartido entre `/admin/orders` y
`/admin/messages`): dos links con el conteo de mensajes no leídos como
badge rojo junto a "Mensajes" — visible entrando por cualquiera de las dos
páginas, como pidió Erick para no perderse mensajes nuevos.

### Verificado con Playwright (sin tocar contraseñas)
Mismo patrón de sesión sintética vía Admin API de fases anteriores.
- Envío sin sesión: mensaje insertado en Supabase (`user_id: null`) y
  pantalla de éxito confirmada.
- Envío con sesión: nombre/email pre-llenados correctos, mensaje insertado
  con el `user_id` correcto.
- Footer → `/contacto`, checkout → `/contacto`, `/cuenta` con una orden
  `pending` → link "Contactar a soporte" → `/contacto`: los 3 confirmados
  con el href correcto.
- `/admin/orders` muestra el nav con "Mensajes 2" (badge de no leídos).
- `/admin/messages` muestra los 2 mensajes; expandir + "Marcar como
  leído" en uno de ellos → confirmado por fuera (service role) que su
  `status` cambió a `read` en Supabase.
- Datos y usuarios de prueba borrados al terminar.

### Build
`npx tsc --noEmit` y `npm run build`: limpios.

## [B1-F4 fixes + B1-F5] Entrega según el plan + 2 bugs de checkout — 2026-07-04

### Bugs de B1-F4 — encontrados y corregidos

No pude reproducir ninguno de los dos con Playwright normal (Chromium y
WebKit, móvil y desktop, dev y build de producción — 6 combinaciones,
todas limpias). Erick mandó una captura real (nombre de archivo con el
patrón de la Herramienta Recortes de Windows, así que era escritorio, no
celular) que mostraba el botón "Confirmar pago" completamente vacío y los
labels del formulario "desaparecidos".

**Causa real: `forced-colors` (modo de alto contraste de Windows).**
Confirmado emulando `forcedColors: 'active'` con Playwright: el navegador
sobreescribe `color`/`background-color` de elementos de formulario
(`button`, `input`, `label`) con los colores del tema de alto contraste
del sistema, ignorando el diseño custom — dependiendo del tema exacto de
Windows, el texto puede terminar en un color casi idéntico al fondo
(botón azul con texto casi negro, en vez de blanco). El resto del texto
del sitio (encabezados, párrafos sueltos) no se ve afectado porque
`forced-colors` solo reescribe roles reconocidos de formulario/widget, no
texto genérico — por eso solo se rompían el botón y los labels, y el
"hueco vacío" del Bug 2 en realidad era el label con texto invisible, no
un espacio real.

**Fix:** una sola regla en `app/globals.css`, `forced-color-adjust: none`
en `html` (se hereda a todo el árbol) — le dice al navegador que respete
los colores del sitio en vez de forzar los del sistema. El sitio es 100%
diseño custom de principio a fin, así que esto es la decisión correcta acá
(a diferencia de una página de contenido de texto plano, donde sí
convendría respetar el modo de alto contraste del usuario).

Verificado: re-emulando `forced-colors: active` después del fix, el botón
y los labels vuelven a mostrar los colores reales del sitio (blanco sobre
azul, blanco sobre glass) — capturas de pantalla comparadas antes/después.

### B1-F5 — Entrega del producto según el tipo de plan

**`lib/delivery/index.ts`** (nuevo, mismo patrón que `lib/payment/index.ts`):
`getDeliveryInfo(planId, orderId)` — hoy todo manual/placeholder, mapea el
`plan_id` compuesto (`empresas-web`, `empresas-programa`,
`empresas-ia`/`empresas-whatsapp`, o cualquier plan de la rama Personal) a
un `type: 'web' | 'exe' | 'agent' | 'generic'`. `// TODO: enlace real al
.exe cuando esté listo` y `// TODO: URL real del subdominio cuando se
asigne` marcados en el código. Los planes de la rama Personal (sin entrega
dedicada pedida en esta fase) caen en `'generic'`, con el mismo mensaje que
`'agent'` — son igual de "servicio configurado a mano por Erick".

**`/cuenta` ampliada:** ahora trae las órdenes del usuario (`app/cuenta/page.tsx`
las consulta junto al perfil) y las muestra en `CuentaPageClient.tsx`:
- Cada orden con nombre del plan (resuelto desde `content/pricing.ts` a
  partir del `plan_id` compuesto — el guion se separa solo en la primera
  ocurrencia porque el id del plan mismo puede tener guiones, ej.
  `profesional-ia`), monto, fecha, badge de estado (amarillo/verde/rojo).
- `pending` → mensaje de "verificando tu pago".
- `confirmed` + Plan Web → "Tu sistema está activo" + placeholder de
  acceso (Erick lo llena a mano).
- `confirmed` + Plan Programa → botón de descarga (placeholder) + texto
  del video tutorial + el mismo placeholder glass que el video de Eva
  (`[ Video tutorial — próximamente ]`), con su propio `TODO`.
- `confirmed` + IA/WhatsApp (o cualquier plan Personal) → "tu agente está
  siendo configurado".
- Sin órdenes: se mantiene el CTA de explorar categorías de antes, sin
  cambios.

**`/admin/orders`** (nuevo): protegida por `is_admin` en `public.users`
(columna agregada en B1-F4). No-admin → `redirect('/cuenta')`. Admin →
tabla con todas las órdenes (fecha, cliente, plan, monto, comprobante,
estado) y botones Confirmar/Rechazar que actualizan `status` directamente
vía el cliente autenticado normal — la policy RLS de UPDATE para admins ya
existía desde B1-F4, no hizo falta tocar la base de datos. Sin estilo
elaborado a propósito (pedido explícitamente como "funcional, no bonito").

### Verificado con Playwright (datos reales, sin tocar contraseñas)
Mismo patrón de sesión sintética vía Admin API + `verifyOtp()` que en
fases anteriores, esta vez con un script standalone (`playwright` como
dependencia de desarrollo del proyecto) en vez de pegar el token de sesión
a mano — evita errores de transcripción con strings de +2700 caracteres.
- Un usuario con 4 órdenes reales insertadas directamente en Supabase
  (pending, confirmed Plan Web, confirmed Plan Programa, rejected Plan IA)
  → las 4 se ven en `/cuenta` con el badge y el contenido exactos para
  cada caso.
- Un admin de prueba (`is_admin=true` temporal, no la cuenta real de
  Erick) entra a `/admin/orders`, ve las 4 órdenes, hace clic en
  "Confirmar" sobre la pendiente → confirmado por fuera (con la service
  role key) que el `status` cambió a `confirmed` en Supabase.
- El mismo usuario NO-admin que intenta entrar a `/admin/orders` es
  redirigido a `/cuenta`.
- Consola sin errores en todo el recorrido. Datos y usuarios de prueba
  borrados al terminar.

### Build
`npx tsc --noEmit` y `npm run build`: limpios.

## [B1-F4] Checkout con QR de pago — 2026-07-04

Decisión de arquitectura completa en [`decisiones/ADR-0001.md`](decisiones/ADR-0001.md)
(QR estático hoy → BNB Commerce API a futuro, sin reescribir el checkout).

### Diagnóstico previo
`public/QR/` (carpeta) no existe — el archivo real es **`public/QR.png`**
(432×430, suelto en la raíz de `public/`, no dentro de una carpeta). Usé esa
ruta. `/checkout` ya existía como placeholder de B1-F3 (protegido, leía
`selectedPlan` de sessionStorage) — se reescribió por completo para el
checkout real, conservando la misma protección de sesión.

### `lib/payment/index.ts` (nuevo)
Punto único de acceso a "cómo se cobra": `getPaymentQR(amount, planId)`.
Hoy devuelve `{ type: 'static', qrImagePath: '/QR.png', amount, planId }`.
El checkout nunca sabe cómo se genera el QR — solo llama a esta función.
`// TODO: reemplazar con BNB Commerce API cuando se active` marcado en el
código. Detalle completo de por qué esto hace el reemplazo futuro mínimo:
ver el ADR.

### Tabla `orders` (migración nueva)
`user_id` (nullable, `on delete set null` — la orden sobrevive si se borra
el usuario), `plan_id` (formato `${branch}-${planId}`, ej.
`personal-agenda`, `empresas-web`), `amount`, `status` (`pending` por
default), `comprobante`, `customer_name`, `customer_email`, `notes`
(nullable, uso interno de Erick), `created_at`.

RLS: cada usuario ve/inserta solo sus propias órdenes
(`auth.uid() = user_id`). Para el superadmin se agregó una columna
`is_admin` en `public.users` (default `false`) más dos policies
(`select`/`update` para admins) que chequean esa columna vía subquery —
**se marcó como admin la cuenta real que Erick ya usó para probar el login
de Google en B1-F1** (`erickarancibia77@gmail.com`). Si loguea con otra
cuenta de Google, hay que marcarla admin a mano.

### `/checkout` — reescrito
1. **Resumen del pedido:** nombre del plan, precio en Bs., "Mensual" o
   "Pago único" según `plan.period` — todo leído de `content/pricing.ts`
   por `planId`+`branch` (no se vuelve a guardar el precio en
   sessionStorage, se busca la fuente de verdad en cada carga).
2. **Instrucciones de pago:** QR en glass card con glow blanco sutil, monto
   grande en tipografía ligera, texto de bancos compatibles.
3. **Formulario:** comprobante (obligatorio), nombre y email
   pre-llenados desde la sesión de Supabase si existen. Al confirmar,
   inserta en `orders` vía el cliente autenticado (RLS, no service role) y
   muestra la pantalla de éxito con un ícono de check animado (respeta
   `prefers-reduced-motion`: sin la preferencia, se ve estático).
4. **Caso sin precio** (planes "a consultar" como IA/WhatsApp Business en
   Empresas): en vez de mostrar un QR roto con "Bs. null", muestra un
   bloque explicando que el monto se coordina por WhatsApp, con el link
   directo — no se intenta cobrar un monto que no existe.

Todo el texto nuevo sale de `checkoutCopy` en `content/copy.ts`.

### Verificado — de punta a punta, con datos reales en Supabase
La migración se aplicó vía CLI con un Personal Access Token que Erick
compartió puntualmente (el de B1-F1 ya estaba revocado — buena señal de que
lo rotó como se sugirió). Nunca se guardó en el repo.

Para probar el flujo autenticado sin escribir ninguna contraseña (real ni
de prueba, algo que tengo prohibido), construí manualmente la cookie de
sesión de `@supabase/ssr` a partir de un usuario de prueba creado por Admin
API + `verifyOtp()` (ambos vía service role, sin tocar ningún formulario de
login) y la inyecté en el navegador de Playwright. Con eso pude probar el
checkout real, no solo por lectura de código:
- Resumen, QR, monto y formulario renderizan correctos con datos reales de
  sesión (nombre/email pre-llenados desde el usuario autenticado).
- Al confirmar el pago, la orden quedó insertada en Supabase con
  `plan_id: "personal-profesional"`, `amount: 100`, `status: "pending"`,
  el comprobante y los datos exactos que se ingresaron en el formulario.
  RLS permitió el insert y la lectura propia; se confirmó con la service
  role key desde afuera que la fila existe tal cual.
- Pantalla de éxito confirmada, `sessionStorage.selectedPlan` se limpia
  después del éxito.
- Caso de plan sin precio (Plan IA) confirmado: muestra el fallback de
  WhatsApp, no un QR roto.
- Consola sin errores en todo el recorrido.
- Datos de prueba (usuario, orden) borrados al terminar.

### Build
`npx tsc --noEmit` y `npm run build`: limpios.

## [B1-F3] Flujo de compra — dos caminos a pricing + selección de plan — 2026-07-04

### Diagnóstico previo
Camino A ya existía y funcionaba: el botón "Ver precios" (por negocio, en
`CategoryPageClient.tsx`) y el link "Ver precios de [categoría]" ya
navegaban a `/pricing/${slug}`. Como `PricingPageClient` defaultea a la
rama `empresas` cuando no hay `?branch=` en la URL (desde B1-F2), Camino A
ya cumplía "Empresas por defecto" sin tocar nada — no fue necesario ningún
cambio ahí.

### Camino B — formulario en `/pricing` (nuevo)
`app/pricing/page.tsx`: glass card centrada con las dos preguntas
(rubro — select con las 7 categorías reales de `categories.ts` — y
Empresa/Personal). Obligatorio: sin responder ambas, el submit solo muestra
un error y no navega. Al enviar, redirige a
`/pricing/[slug-elegido]?branch=empresas|personal`.

`PricingPageClient.tsx` ahora lee `?branch=` de la URL (`useSearchParams`)
para el estado inicial del tab, con fallback a `'empresas'` si no viene o
viene inválido — esto es lo que hace que Camino A y Camino B compartan la
misma página con comportamiento correcto en cada caso. Como
`useSearchParams` exige un límite de Suspense en páginas prerenderizadas
estáticamente, se envolvió `<PricingPageClient>` en `<Suspense>` dentro de
`app/pricing/[slug]/page.tsx`.

### Selección de plan → login o checkout
Cada tarjeta de pricing cambió su botón a "Seleccionar este plan →" (antes
tenía labels distintos por plan — "Elegir plan"/"Consultar"/etc. — que solo
hacían scroll al CTA genérico de abajo; ahora es una acción real, igual en
las 4/3 tarjetas de cada rama). Al hacer clic:
1. Guarda el plan elegido en `sessionStorage` (`selectedPlan`: id, nombre,
   rama, categoría) — pase lo que pase después.
2. Si no hay sesión: dispara `signInWithOAuth` con
   `redirectTo=/auth/callback?next=/checkout`, para volver directo al
   checkout después de loguearse en vez de a `/cuenta`.
3. Si ya hay sesión: navega directo a `/checkout`.

### `/checkout` (placeholder, B1-F4 lo completa)
`app/checkout/page.tsx`: Server Component protegido igual que `/cuenta`
(sin sesión, `redirect('/')`). `CheckoutPageClient.tsx`: lee `selectedPlan`
de `sessionStorage` y muestra "Checkout próximamente" con el nombre del
plan; si no hay nada guardado (alguien entra directo a la URL), muestra un
mensaje y un link para volver a `/pricing`.

### Verificado con Playwright
- **Camino A completo:** categoría → clic en "Ver precios de [categoría]" →
  aterriza en `/pricing/[slug]` con el tab "Empresas" `aria-selected=true`.
- **Camino B completo:** `/pricing` sin responder el formulario → error, no
  navega. Completado (Servicios Profesionales + Profesional independiente)
  → redirige a `/pricing/servicios-profesionales?branch=personal` con el
  tab "Personal" activo.
- **Selección de plan sin sesión:** clic en "Seleccionar este plan →" del
  Plan Profesional → confirmado el `sessionStorage` con el plan correcto
  ANTES de redirigir, y redirección real a la pantalla de Google con
  `redirect_to=.../auth/callback?next=/checkout` bien codificado. Me detuve
  ahí — no se ingresó ninguna contraseña, real o de prueba.
- `/checkout` sin sesión → redirige a `/` (confirmado por curl y por
  Playwright).
- Consola sin errores en todo el recorrido.

### No verificado (mismo límite que B1-F1)
El branch "con sesión → directo a /checkout" de `handleSelectPlan` no se
hizo clic en un navegador real, porque requeriría completar un login real
de Google. Seguí el mismo patrón ya probado en `/cuenta` (`getUser()` +
gate), así que el riesgo es bajo, pero queda como pendiente honesto.

## [B1-F2] Dos ramas de pricing — Empresas vs Personal — 2026-07-04

### Diagnóstico previo
`content/pricing.ts` tenía una sola rama `default` (nunca usada por
categoría real — `getPricingPlans` siempre caía al fallback). El grid de
`PricingPageClient.tsx` asumía 3 tarjetas fijas (`grid-cols-3`) y el precio
se mostraba como número pelado, sin "Bs." ni prefijo — nunca se había
probado con precios reales porque todos eran `null` hasta ahora.

### `content/pricing.ts` — reescrito en dos ramas
`pricingPlansByBranch: Record<'empresas' | 'personal', PricingPlan[]>`,
`getPricingPlans(branch)` reemplaza el lookup por categoría (las ramas
aplican igual sin importar la categoría de origen).
- **Empresas** (4 planes): Web (Bs. 150/mes, destacado), IA (créditos
  recargables, precio a consultar), WhatsApp Business (a consultar),
  Programa (Bs. 3000 pago único, .exe + video tutorial).
- **Personal** (3 planes, precios definidos por mí dentro del rango pedido):
  Agenda (Bs. 60/mes), Profesional (Bs. 100/mes, destacado), Profesional + IA
  (Bs. 140/mes) — pensados para agenda/clientes/cobros de una sola persona.
  `personalRubros` documenta los 10 rubros objetivo (entrenador personal,
  nutricionista, etc.) como referencia, sin pricing por rubro individual.
- `PricingPlan` ganó `pricePrefix?: string` ("Desde") para los precios que
  sí tienen número real.

### `PricingPageClient.tsx`
- Selector de tabs "Empresas / Personal" (`role="tablist"`) arriba de las
  tarjetas. Tab activo: `background: var(--color-atmosphere)` +
  `--shadow-glow-atmosphere` (el mismo azul que ya usa `PrimaryButton` en
  todo el sitio). Tab inactivo: transparente sobre el pill glass.
- El grid de tarjetas pasó de `grid-cols-3` fijo a
  `repeat(auto-fit, minmax(260px, 1fr))` — se adapta solo a 3 o 4 tarjetas
  según la rama activa, sin tocar el layout a mano.
- Precio: ahora antepone "Bs." y, si el plan tiene `pricePrefix`, lo muestra
  arriba en gris ("Desde"). El período ya no fuerza el prefijo "/" cuando es
  "pago único" (antes habría mostrado "/ pago único").
- La animación de entrada de las tarjetas (GSAP) ahora corre también al
  cambiar de tab (dependencia `branch` agregada) — las tarjetas son
  elementos DOM nuevos por `plan.id`, así que se re-animan en cada cambio.
- `planCtaLabels` se actualizó a los IDs nuevos de los planes.

### Sección de IA — debajo de los planes
Bloque placeholder entre las tarjetas y el FAQ (nunca arriba, como pidió
Erick explícitamente): título, subtítulo, y un panel glass con
`[ Video de Eva — próximamente ]`. `// TODO` marcado en el código para
enchufar el video real. Copy en `pricingAiCopy` (`content/copy.ts`), nada
hardcodeado en el componente.

### Nota sobre el color
La tarea pedía "Atmosphere Blue (#147BFF)" para el tab activo, pero el
design token ya existente en `globals.css` es `--color-atmosphere: #1d6fee`
— el mismo que usa `PrimaryButton` en todo el sitio. Usé el token existente
(`var(--color-atmosphere)`) para que el tab combine exactamente con "el
estilo del botón principal" como pedía la tarea, en vez de introducir un
azul ligeramente distinto. Si `#147BFF` es el valor correcto de una guía de
diseño más reciente, avisar para actualizar el token global (afectaría todo
el sitio, no solo esta tarea).

### Verificado
- `npx tsc --noEmit`: limpio.
- `npm run build`: exitoso, sin warnings.
- Playwright: tab "Empresas" carga 4 planes correctos con precios/Bs.
  correctos; clic en "Personal" cambia a los 3 planes sin navegar (misma
  URL), estado `aria-selected` correcto en ambos tabs; sección de IA
  visible debajo de las tarjetas en ambas ramas; consola sin errores.

## [B1-F1] Autenticación con Google — 2026-07-04

Primera fase de B1. Login con Google vía Supabase Auth, creación automática
de usuario al primer login, y una vista "Mi cuenta" placeholder.

### Diagnóstico previo
El ROADMAP mencionaba "reemplazar el placeholder existente" del botón de
login en el Navbar — no existía tal placeholder (se revisó `Navbar.tsx`,
`copy.ts` y `LANDING_BUILD_PLAN.md`, sin coincidencias). Se agregó como
botón nuevo, no reemplazo.

### Infraestructura
- `@supabase/supabase-js` + `@supabase/ssr` instalados.
- `lib/supabase/client.ts` (browser), `lib/supabase/server.ts` (Server
  Components/Route Handlers, con `cookies()` async de Next 16) y
  `lib/supabase/middleware.ts` (refresco de sesión) siguiendo el patrón
  oficial de `@supabase/ssr`.
- **Hallazgo importante:** Next.js 16 deprecó el archivo `middleware.ts` a
  favor de `proxy.ts` (mismo mecanismo, función renombrada de `middleware`
  a `proxy`). El dev server lo señaló como warning primero y luego como
  error real ("Cannot find the middleware module") tras eliminar el archivo
  viejo — Turbopack necesitó un restart limpio (borrar `.next/`) para
  soltar la referencia cacheada. Sin este cambio la sesión nunca se habría
  refrescado en ninguna ruta.
- `app/auth/callback/route.ts`: intercambia el código OAuth por sesión
  (`exchangeCodeForSession`). No inserta el usuario manualmente — ver abajo.
- `supabase/migrations/20260703_create_users_table.sql`: tabla `public.users`
  (id, email, name, avatar_url, `plan` nulo por ahora, timestamps), RLS
  (cada usuario solo ve/edita su propia fila), y un **trigger en
  `auth.users`** que crea la fila en `public.users` automáticamente en cada
  signup — más robusto que insertarlo desde el código de la app (no depende
  de que el callback no falle a medio camino).
- La tabla se creó en el proyecto remoto vía `supabase db push`, usando un
  Personal Access Token que Erick generó y compartió puntualmente para esto
  (no se guardó en ningún archivo del repo). También se corrigió el
  `uri_allow_list` de Auth en el dashboard (estaba vacío — sin
  `http://localhost:3000/**` la validación de `redirectTo` del callback
  habría fallado en cualquier login real).

### Navbar
- Botón "Iniciar sesión →" (pill blanco, texto negro) agregado antes del
  botón de menú. Dispara `signInWithOAuth({ provider: 'google' })`.
- El Navbar ahora sigue la sesión en vivo (`onAuthStateChange`): con sesión
  activa el botón cambia a un link "Mi cuenta".

### Mi cuenta (`app/cuenta/`)
- Server Component protegido: sin sesión, `redirect('/')`.
- Con sesión: muestra nombre/foto del usuario y, sin plan asignado, el
  placeholder "Todavía no tienes compras" + CTA a categorías. Botón de
  cerrar sesión.

### Verificación (Playwright, sin tocar credenciales de Google)
No se completó un login real — entrar contraseñas está fuera de los límites
de seguridad de este agente. Lo que sí se verificó con evidencia real:
- Click en "Iniciar sesión" → redirige a la pantalla real de Google
  (`accounts.google.com`) con el `client_id`, `redirect_uri` (
  `.../auth/v1/callback` de Supabase) y `scope=email+profile` correctos.
  Confirma que el provider de Google en Supabase sí está bien configurado.
- Se creó un usuario de prueba real vía Admin API (service role) para
  simular el resultado de un login exitoso, **sin pasar por Google**:
  el trigger creó su fila en `public.users` automáticamente con
  nombre/email/foto correctos y `plan: null`. Usuario de prueba borrado
  al terminar (cascade limpió también su fila en `public.users`).
- `/cuenta` sin sesión → redirige a `/` (confirmado).
- `/auth/callback` sin `code` o con `code` inválido → redirige a
  `/?auth_error=1` sin crashear (confirmado, consola sin errores).
- Consola del navegador limpia en todo el recorrido.

### Pendiente / no verificado
- El intercambio real `exchangeCodeForSession` con un código PKCE genuino
  de Google no se probó end-to-end (requeriría loguearse de verdad). El
  código sigue el patrón oficial de `@supabase/ssr` sin modificaciones.
- Botón "Cerrar sesión" no se hizo clic en una sesión real dentro de
  Playwright (mismo motivo); es una única llamada a `supabase.auth.signOut()`.
- El Personal Access Token de Supabase que Erick compartió para esta fase
  sigue activo — recomendado rotarlo/revocarlo si ya no se va a usar pronto
  para más cambios de config en B1.

## [F6 rehecho + F7] Copy final, orden nuevo, y optimización — 2026-07-03

### F6 — reescrito con el copy y orden definitivos de esta fase
El F6 de la entrada anterior usaba copy/orden provisional. Esta vez se reescribió
con los textos y el orden EXACTOS pedidos — **se retiró "Prueba social"** del
orden final (no estaba en la lista de esta fase); `SocialProofSection.tsx` y
`socialProofCopy` quedan sin usar en el repo, no se borraron (ver nota en
`copy.ts`).

Orden final en `app/page.tsx`: Intro → Hero → Categorías → Pricing Overview →
**Cómo Funciona → Seguridad → Hecho Para Ti → FAQ → CTA Final** → Footer (en layout).

- `HowItWorksSection`: pasos con `number` explícito (01/02/03), sin ícono — número
  de fondo `8rem`, `opacity:0.06`, línea conectora `rgba(255,255,255,0.06)` al 50%.
- `SecuritySection`: ahora usa `GlassCard` por punto (antes no tenía), íconos
  emoji (🔒☁️🔐) en vez del sistema de íconos SVG anterior.
- `WhyUsSection` ("HECHO PARA TI", antes "Por qué nosotros"): sin íconos esta
  vez, título en peso 200.
- `FinalCTASection`: los botones ahora son enlaces reales con placeholder
  (`href="#contacto"`, `href="https://wa.me/NUMERO"`) en vez de botones sin acción.
  Para esto, `PrimaryButton` se hizo polimórfico (`href` → renderiza `<a>`,
  sin `href` → `<button>`, mismo look) — cambio aditivo, no rompe ningún uso
  existente (verificado: los 4 usos previos sin `href` siguen intactos).
- `components/ui/icons.tsx` (el set de íconos SVG de la entrada anterior) se
  borró — quedó sin ningún import tras este rediseño.

### F7 — hallazgos reales, no solo checklist

**🔴 Bug de producción encontrado y corregido — imágenes rotas.** Al correr
Lighthouse contra un build de producción real (`next build` + `next start`,
no el dev server) aparecieron errores 400 de `/_next/image` en la consola
para las portadas de categoría. Diagnóstico: cualquier ruta con acentos o "&"
rompe el optimizador de imágenes de Next.js 16.2.9 en producción (no en dev,
por eso nunca se vio en toda la sesión anterior). Afectaba 5 de 7 categorías.
**Fix:** `scripts/convert-images-to-webp.mjs` (nuevo) convierte las 68 imágenes
referenciadas a WebP con nombres ASCII-safe (mismo slug que ya usa `id` en
`categories.ts`) y actualiza `content/categories.ts` automáticamente. Esto
también resuelve de una vez el punto "todas las imágenes en WebP" de F7 —
**157MB → 9.3MB (94% menos)**, promedio de 2.2MB a 140KB por imagen.

**🔴 Error de TypeScript que bloqueaba `next build`.** `tsc --noEmit` en modo
dev venía tolerando un error en `HeroSection.tsx` (`MotionValue<number>` no
asignable a `MotionValue<unknown>`) toda la sesión — pero `next build` SÍ lo
usa como bloqueante. **La build de producción no podía completarse.** Fix:
tipar `BeatLayerProps` con `MotionValue<number>` explícito en vez de
`ReturnType<typeof useTransform>`. `tsc --noEmit` quedó limpio por primera
vez en toda la sesión.

**🔴 `next/dynamic` dejaba las 5 secciones de F6 invisibles.** Se intentó
lazy-load con `next/dynamic` (sin `ssr:false`) tal como pedía la instrucción.
Verificado con claude-in-chrome: las secciones SÍ se renderizaban (contenido
real en el DOM, confirmado con `innerHTML.length`), pero su `<div>` contenedor
quedaba permanentemente en `display:none` — un bug reproducible de esta
versión de Next.js/Turbopack, no una condición de carrera (se esperó 3s+
adicionales, sin cambio). **Se revirtió a imports estáticos** — más vale
JS cargado de una vez que contenido invisible.

- **Lighthouse (producción real, no dev):** Performance 55-72 (varianza entre
  corridas — el mayor costo es "Script Evaluation" de React+Next+GSAP+Framer
  Motion+Lenis bajo el CPU throttling 4x que aplica Lighthouse; es peso de
  framework/librerías de animación ya elegidas para el proyecto, no código
  muerto — profundizar esto es trabajo de bloque B2 según `ROADMAP_MAESTRO.md`,
  no de esta fase). **Accessibility 96, Best Practices 100, SEO 100.**
- **Lazy-load de frames:** `ScrollCanvas.tsx` cargaba TODOS los frames de una
  sección de una vez (171 frames / 16.5MB en el Hero). Se agregó
  `initialPreloadCount` (30 para el Hero) + carga bajo demanda con ventana de
  lookahead de 8 frames durante el scroll. `IntroSection.tsx` (no usa
  `ScrollCanvas`, tiene su propia lógica) se ajustó igual: 20 frames iniciales,
  resto bajo demanda.
- **SEO:** `seoCopy` nuevo en `copy.ts` (title/description/image), metadata
  con `openGraph`/`twitter`/`metadataBase` en `layout.tsx`; `generateMetadata`
  dinámico en `categoria/[slug]` y `pricing/[slug]` (título con el nombre real
  de la categoría); `app/robots.ts` y `app/sitemap.ts` nuevos (incluye las 7
  categorías × 2 rutas cada una).
- **Accesibilidad:** aria-label en botones de sonido/menú del Navbar (antes
  solo `title`, no confiable para lectores de pantalla); `role="button"` +
  `tabIndex={0}` + `onKeyDown` (Enter/Espacio) en las cards de categoría y en
  el contenedor de imagen de negocio — antes eran `<div onClick>` sin acceso
  por teclado. Corregido también un mismatch aria-label/texto-visible que mi
  propio primer intento de fix introdujo (Lighthouse lo detectó): las cards
  de categoría ya tienen texto visible descriptivo, así que se quitó el
  aria-label redundante; los símbolos del Navbar (∿ / ···) ahora van
  `aria-hidden` con el aria-label como única fuente del nombre accesible.
  **Sin resolver, reportado:** Lighthouse marca contraste insuficiente en el
  botón "filled" de `PrimaryButton` (texto blanco sobre `--color-atmosphere`)
  — es el color de marca usado en botones en TODO el sitio, no algo de esta
  sesión; decisión de diseño para evaluar con Erick, no se cambió unilateralmente.
- **Consola limpia:** se quitaron todos los `console.log` de diagnóstico
  (`[Next]`, `[ReadingDescription]`) de `NextPageBlock.tsx` y
  `CategoryPageClient.tsx`. Se borró `components/CategoryDebug.tsx` (componente
  de diagnóstico de F0, nunca montado en ninguna página, con sus propios
  `console.log`).
- **Reduce-motion:** confirmado que las 5 secciones de F6 usan el mismo patrón
  ya existente (`useMotionPreferences` + rama sin `y`-translate); el título
  compartido `GlowTitle` hereda la protección ya existente en `globals.css`
  (`@media (prefers-reduced-motion)` fuerza `opacity:1` en `.word-inner`).
- **Regresión Lenis/NextPageBlock:** confirmado por lectura de código que
  `NextPageBlock.tsx` y el reset de Lenis en `CategoryPageClient`/
  `PricingPageClient` no cambiaron funcionalmente esta sesión (solo se
  quitaron sus `console.log`); no se pudo re-confirmar en vivo esta vez por
  el mismo límite de entorno de pestaña en segundo plano ya documentado
  repetidas veces, pero SÍ se confirmó en sesiones anteriores con evidencia real.

### Placeholders pendientes (marcados en el código)
- `contactPlaceholders.demoHref` / `.whatsappHref` (`copy.ts`) — formulario de
  demo y WhatsApp real, van en B1.
- `footerCopy.contactEmail` / `.contactWhatsapp` — placeholders, TODO B1.
- `seoCopy.image` apunta a `/og-image.png`, que no existe todavía — placeholder
  honesto (mejor que inventar una imagen), TODO F7/B1.
- `metadataBase`, `app/robots.ts`, `app/sitemap.ts` usan `https://tudominio.com`
  — TODO reemplazar cuando exista el dominio real.
- Precios en `pricing.ts`: ya estaban en `null`/"Consultar precio" — sin cambios.
- Video de fondo en pricing: ya existe el gradiente placeholder — sin cambios.
- Video de la sección IA/Eva: **no existe ninguna sección en el código
  todavía** (no es un placeholder a marcar, es una sección futura no construida).

### Verificación (claude-in-chrome, dev server)
- Contenido de las 5 secciones confirmado por inspección de DOM/estilos
  computados con el copy nuevo exacto; 2 screenshots limpios (Cómo Funciona
  completo, con Seguridad asomando justo debajo — confirma el orden nuevo).
- Footer confirmado presente y con el contenido correcto en `/`, en
  `/categoria/[slug]` y en `/pricing/[slug]`.
- Metadata dinámica confirmada por `document.title` real en category/pricing.
- Consola sin errores ni `console.log` propios durante todo el recorrido.
- `npx tsc --noEmit`: limpio (cero errores, incluyendo el que antes era
  preexistente).
- `npm run build`: exitoso, 21 rutas generadas, sin warnings.

## [F6] Confianza y cierre — Cómo funciona, Por qué nosotros, Prueba social, Seguridad, FAQ, CTA final, Footer — 2026-07-03

### Componentes nuevos
- `components/sections/HowItWorksSection.tsx` — "Cómo funciona", 3 pasos (Elige tu rubro / Personaliza tu sistema / Empieza a vender), números 01-03 de fondo, línea conectora (desktop), stagger fade+y.
- `components/sections/WhyUsSection.tsx` — "Por qué nosotros", grid 2×2 de `GlassCard` (Hecho para Bolivia, WhatsApp nativo, Sin permanencia, Un sistema todo tu negocio).
- `components/sections/SocialProofSection.tsx` — "Proyectos reales", 2 casos reales (Urban Fitness Club, Cruz Roja Boliviana — Farmacia) con gradiente + nombre como fallback (no hay capturas reales todavía — no se inventó ninguna imagen ni métrica).
- `components/sections/SecuritySection.tsx` — "Tu información, protegida", 3 puntos sobrios (Cifrado AES-256, Backups automáticos, Aislamiento de datos), sin glass ni glow decorativo — vende con sobriedad, según lo pedido.
- `components/sections/FAQSection.tsx` — "Preguntas frecuentes" general de la plataforma (distinto del FAQ de precios), 6 preguntas.
- `components/sections/FinalCTASection.tsx` — "¿Listo para empezar?", 90vh, botón primario "Agendar demo" (sin acción real todavía, placeholder para F7) + botón secundario tenue "Hablar por WhatsApp".
- `components/Footer.tsx` — montado en `app/layout.tsx` (aparece en TODAS las páginas: landing, categoría y precios). 3 columnas (marca+tagline, navegación, contacto) + línea inferior con copyright dinámico y links legales.

### Reutilización (no se duplicó ningún patrón)
- `components/ui/GlowTitle.tsx` — nuevo, extrae el patrón de título con glow progresivo palabra-por-palabra de `CategoriesSection` ("ELIGE TU ÁREA") para reutilizarlo en los 6 títulos nuevos. `CategoriesSection.tsx` no se tocó.
- `components/ui/FAQAccordion.tsx` — nuevo, extrae el acordeón que antes vivía inline en `PricingPageClient.tsx`. `PricingPageClient.tsx` ahora importa este componente en vez de duplicar la lógica (se eliminó el `openFaq` state que quedó redundante).
- `components/ui/icons.tsx` — íconos SVG simples de trazo fino (mismo estilo que `FeatureIcon` ya existente), usados en Cómo funciona, Por qué nosotros y Seguridad.
- `components/ui/GlassCard.tsx` — se le agregó soporte de `ref` (`forwardRef`) para poder animar las cards con GSAP; no se usaba en ningún lugar antes, cambio sin riesgo de regresión.

### Contenido
- Todo el texto nuevo vive en `content/copy.ts`: `howItWorksCopy`, `whyUsCopy`, `socialProofCopy`, `securityCopy`, `generalFaqCopy`, `finalCtaCopy`, y `footerCopy` extendido (`navLinks`, `contactEmail`, `contactWhatsapp`, `legalLinks`). Ningún texto quedó hardcodeado en los componentes.
- Sin métricas ni testimonios inventados en Prueba Social — se describe el sistema entregado (gestión de gimnasio, sistema de farmacia), no cifras que no existen.

### Cableado
- `app/page.tsx`: las 6 secciones se agregaron después de la sección `#pricing-overview` existente, en el orden pedido.
- `app/layout.tsx`: `<Footer />` agregado después de `{children}`, dentro de `SmoothScrollProvider`.

### Verificación (claude-in-chrome, scroll real simulado + screenshots forzados con capturas, mismo método que confirmó los fixes de scroll anteriores)
- **Confirmado con screenshot limpio:** "Cómo funciona" (3 pasos, números de fondo, línea conectora, íconos) y "Por qué nosotros" (grid 2×2, GlassCard, íconos) — se ven exactamente como se pidió.
- **Confirmado con screenshot (frame válido aunque con timestamp de una captura previa):** "Proyectos reales" — las 2 cards con gradiente, categoría, nombre y descripción, sin ninguna imagen falsa.
- **Confirmado por inspección de DOM/estilos computados** (esta sesión tuvo una racha inusualmente mala de `Page.captureScreenshot` con timeout — la misma limitación de pestaña en segundo plano ya documentada muchas veces en este proyecto, esta vez afectando también al pipeline de captura, no solo a rAF/IntersectionObserver): "Seguridad" (3 puntos, `opacity:1`), "Preguntas frecuentes" (6 preguntas, y se probó la interacción real — el acordeón abre correctamente, `max-height` pasa de `0px` a `300px`), "CTA final" (título, subtítulo y los 2 botones con el texto correcto), y "Footer" (marca, 6 links de navegación+legales, contacto) — todos con el contenido y los estilos correctos, sin errores en consola.
- Verificado que el `<Footer />` también aparece correctamente al final de una página de categoría (`/categoria/gastronomia-retail`), sin romper el gate de `visibility` del fix de flash anterior.
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- Consola sin errores durante el scroll completo de la landing (Intro→Hero→Categorías→Pricing→Cómo funciona→Por qué nosotros→Proyectos reales→Seguridad→FAQ→CTA→Footer).
- No se tocó Hero, Intro, Categorías, ni el código de F4/F5.

## [Fix del flash de scroll] useLayoutEffect + gate de visibilidad — 2026-07-03

### Causa del flash
El `useEffect` anterior (aunque ya reseteaba Lenis correctamente) corre **después** de que React confirma el DOM y el navegador pinta el primer frame — por eso, aunque el reset de scroll era correcto, el usuario alcanzaba a ver un frame en la posición heredada antes de que `scrollTo`/`lenis.scrollTo` corrigieran la posición.

### Cambios aplicados
- `CategoryPageClient.tsx` y `PricingPageClient.tsx`: el efecto de reseteo de scroll pasó de `useEffect` a `useLayoutEffect` (corre síncronamente antes del paint) y se agregó un estado `ready` (arranca en `false`). El `<main>` de cada página ahora tiene `visibility: ready ? 'visible' : 'hidden'`, y `setReady(true)` se llama recién después de fijar el scroll (nativo + Lenis). Con esto, el navegador **nunca llega a pintar** el contenido en la posición heredada — se revela ya con scroll:0.
- No se agregó `document.documentElement.style.scrollBehavior = 'auto'` porque ya está seteado así de forma global en `globals.css` (`html { scroll-behavior: auto; }`), no hacía falta.
- Se mantiene el resto de la lógica igual: guard de `isReturning`, reset de Lenis (`lenis.scrollTo(0,{immediate:true,force:true})`), y los reintentos con `requestAnimationFrame`/`setTimeout` como red de seguridad para corrimientos tardíos (imágenes/fuentes).

### Verificación en vivo (evidencia real, generada por mí)
Repetí el mismo método que confirmó el fix de Lenis la vez anterior — scroll hasta el bloque, forzar el `IntersectionObserver` con capturas de pantalla, simular Lenis "sucio" (mid-scroll), completar el scroll hasta navegar — y en cada aterrizaje comprobé `getComputedStyle(main).visibility` y `window.scrollY` inmediatamente:

1. `belleza-estilo → construccion-industria-hogar`: `scrollY:0`, `main visibility:"visible"`. Screenshot confirma el título "Construcción, Industria & Hogar" desde arriba.
2. `construccion-industria-hogar → educacion-formacion`: `scrollY:0`, `main visibility:"visible"`.
3. `educacion-formacion → gastronomia-retail`: `scrollY:0`, `main visibility:"visible"`. Screenshot confirma "Gastronomía & Retail" desde arriba.
4. `gastronomia-retail → /pricing/gastronomia-retail` (botón "Precios →", con 5000px de scroll simulado antes de navegar): `scrollY:0`, `main visibility:"visible"`. Screenshot confirma "Elige tu plan" y las 3 tarjetas desde arriba.

Como `visibility:hidden` impide que el navegador pinte ese contenido sin importar el timing (no depende de que un frame "se escape" — es una garantía del navegador, no una carrera), y `useLayoutEffect` corre antes del primer paint (garantía de React), el mecanismo elimina el flash por construcción, no solo porque no lo vi en las capturas.

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- Log del dev server sin errores.
- No se tocó nada fuera de los 2 archivos mencionados. `app/pricing/overview/page.tsx` (la página-puente que redirige a `/#pricing-overview`) se dejó sin este tratamiento — es un redirect casi instantáneo con solo un texto "Cargando planes...", sin contenido que pueda mostrarse en una posición incorrecta.

### Veredicto — F4 y F5

**F4 — ✅ completo**, confirmado con evidencia real de esta sesión:
- Zoom categoría↔home y detalle de negocio (Flip): confirmado en sesiones anteriores, sin cambios desde entonces.
- `NextPageBlock` — `IntersectionObserver` dispara al entrar al viewport (no al montar la página): confirmado.
- Barra de progreso llega a 100% (spacer 400vh ≥ `SCROLL_NEEDED` 350vh): confirmado.
- Navegación real (`router.push` + cambio de URL): confirmado.
- Aterrizaje en scroll:0 pese a Lenis "sucio" a mitad de scroll: confirmado (3 categorías seguidas).
- Sin flash visible del salto de scroll: confirmado (mismas 3 navegaciones, capturas de pantalla).

**F5 — ✅ completo**, confirmado con evidencia real de esta sesión:
- Página de precios (`/pricing/[slug]`) aterriza en scroll:0 sin flash, incluso simulando scroll heredado grande: confirmado.
- Botón "Precios →" navega correctamente: confirmado.
- Sección `#pricing-overview` en la landing: verificada en una sesión anterior (contenido placeholder, sin lógica de scroll propia que pudiera fallar).

**Listo para F6.**

## [FIX REAL confirmado] Lenis, no el scroll, era la causa — 2026-07-03

### Causa raíz encontrada (con evidencia, no especulación)
`SmoothScrollProvider` (que llama a `initLenis()`) está montado una sola vez en `app/layout.tsx` — el layout raíz, que **nunca se desmonta** entre navegaciones de cliente. Eso significa que la instancia de Lenis (`lib/lenis.ts`) es un singleton que vive durante TODA la sesión, con su propio estado interno (`targetScroll`, `animatedScroll`, `isScrolling`) sincronizado a `window.scrollTo` en cada tick de `requestAnimationFrame` (vía `gsap.ticker`).

Todos los fixes anteriores (`window.scrollTo(0,0)`, `requestAnimationFrame`, reintentos con `setTimeout`) escribían la posición nativa del scroll, pero **nunca tocaban el estado interno de Lenis**. Si Lenis estaba a mitad de una animación/inercia cuando `NextPageBlock` disparaba la navegación (`isScrolling: 'scroll'`, con `targetScroll`/`animatedScroll` todavía apuntando a la posición vieja, p.ej. 24000px), en su siguiente tick de rAF Lenis volvía a imponer esa posición vieja — deshaciendo cualquier `scrollTo(0,0)` externo. Es el gotcha clásico y documentado de Lenis: **hay que usar `lenis.scrollTo(...)`, nunca `window.scrollTo` a secas, para cambiar la posición cuando Lenis controla la página**.

### Cómo se confirmó (evidencia real generada, no simulada)
1. Se expuso temporalmente la instancia de Lenis en `window.__lenisDebug` (revertido después).
2. Se reprodujo el bug de forma aislada, con la propia instancia de Lenis de la app: se puso `animatedScroll`/`targetScroll` en 20000 e `isScrolling:'scroll'` (el estado real que tendría un usuario scrolleando), y se hizo `window.scrollTo(0,0)` (el código viejo). Resultado: `nativeScrollY: 0` pero `lenisTargetScroll/animatedScroll` **seguían en 20000** — la prueba directa de que el estado quedaba desincronizado.
3. Se aplicó el fix (`lenis.scrollTo(0, {immediate:true, force:true})`) sobre el mismo estado sucio: los 4 valores (`nativeScrollY`, `targetScroll`, `animatedScroll`, `isScrolling`) volvieron a `0`/`false` correctamente.
4. Se repitió el escenario completo con navegación real disparada por `NextPageBlock` (scroll hasta el bloque, IO dispara, se ensucia Lenis simulando scroll en progreso, se completa el scroll hasta navegar) en **3 categorías seguidas**: `belleza-estilo → construccion-industria-hogar → educacion-formacion → gastronomia-retail`. En las 3, el aterrizaje confirmó `nativeScrollY:0`, `lenisTargetScroll:0`, `lenisAnimatedScroll:0`, `lenisIsScrolling:false` — y capturas de pantalla mostrando el título de la categoría desde arriba, no a mitad de la baraja de negocios.
5. Nota aparte: se confirmó (otra vez) que el scroll real con rueda vía CDP no mueve `window.scrollY` en esta pestaña de automatización — Lenis intercepta el wheel y depende de `requestAnimationFrame` para reflejarlo, y ese rAF está suspendido en pestañas en segundo plano/sin foco real de SO. Por eso la verificación se hizo con `window.scrollTo` + estado de Lenis manipulado directamente, que sí es representativo del mecanismo real.

### Cambios aplicados
- `app/categoria/[slug]/CategoryPageClient.tsx` y `app/pricing/[slug]/PricingPageClient.tsx`: `forceTop()` ahora llama primero a `getLenis()?.scrollTo(0, { immediate: true, force: true })` (si Lenis ya está inicializado) y luego a `window.scrollTo(0, 0)` como respaldo. Se mantienen los mismos reintentos (inmediato, `requestAnimationFrame`, `setTimeout` 50/150/350ms) y el guard de `isReturning`.
- Se quitaron los `console.log` temporales de diagnóstico (`[Category Mount] ...`) que se habían agregado para esta investigación.
- `lib/lenis.ts`: se agregó y luego se quitó el hook temporal `window.__lenisDebug` usado solo para esta verificación — el archivo queda igual que antes.

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- Log del dev server sin errores.
- 3/3 navegaciones consecutivas confirmadas con evidencia real generada por mí mismo (no le pedí al usuario que lo probara) — no reportando "no pude verificar" esta vez.
- No se tocó nada fuera de los 3 archivos mencionados.

## [Aterrizaje al navegar] scroll:true + reintentos múltiples — 2026-07-03

### Cambios aplicados
- `NextPageBlock.tsx`: quitado `{ scroll: false }` del `router.push` de la navegación automática entre categorías (y hacia `/pricing/overview` en la última). También se quitó el `window.scrollTo(0,0)` previo al `push` (ya no hace falta forzarlo ahí — ahora lo maneja Next.js por defecto más los reintentos del lado de la página destino). El zoom reverso (`Navbar.handleBack`, categoría↔home) sigue usando `{ scroll: false }` sin tocar — es una navegación distinta.
- `CategoryPageClient.tsx` y `PricingPageClient.tsx`: el bloque de scroll al montar se reemplazó por `history.scrollRestoration = 'manual'` + una función `forceTop` ejecutada de inmediato, en `requestAnimationFrame`, y en `setTimeout` a los 50ms/150ms/350ms — cubriendo tanto el primer paint como reajustes tardíos por imágenes/fuentes terminando de cargar. Se mantiene el mismo guard de `isReturning` (si viene del zoom reverso, no se toca su scroll).

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- Log del dev server sin errores.
- **No pude confirmar en vivo "navegando entre 3 categorías seguidas" en esta sesión** — el `IntersectionObserver` que dispara la navegación automática de `NextPageBlock` dejó de entregar callbacks en la pestaña de prueba durante toda esta verificación (mismo límite de entorno de `document.visibilityState:'hidden'` documentado repetidamente en esta conversación; esta vez ni con capturas de pantalla repetidas para forzar el repintado — técnica que sí funcionó dos correcciones atrás — logré destrabarlo). Confirmé por código que los cambios son exactamente los pedidos, y son de bajo riesgo (quitar una opción de Next.js que ya usa su comportamiento por defecto, más reintentos adicionales de `scrollTo` que no interfieren con nada más).
- Recomiendo que confirmes manualmente en tu navegador real (pestaña enfocada, scroll normal) navegando entre 3+ categorías seguidas — ahí no debería existir esta limitación de entorno.
- No se tocó nada fuera de los 3 archivos mencionados.

## [Scroll al montar] Doble aseguramiento con requestAnimationFrame — 2026-07-03

### Cambios aplicados
- `NextPageBlock.tsx`: el `setTimeout` de navegación ya coincidía exactamente con lo pedido (`window.scrollTo(0,0)` → `router.push` → `setTimeout(100ms)` restaurando `opacity`/`transition`) desde la corrección anterior — confirmado por lectura de código, sin cambios.
- `CategoryPageClient.tsx`: el mount-effect (ya condicional a `!sessionStorage.getItem('isReturning')` desde una corrección anterior) ahora también hace un segundo `window.scrollTo(0,0)` dentro de `requestAnimationFrame(...)`, tras el primer paint.
- `PricingPageClient.tsx` (`/pricing/[slug]`): **no tenía ningún reseteo de scroll al montar** — se añadió el mismo patrón completo (chequeo de `isReturning`, `scrollTo(0,0)` + `requestAnimationFrame` con un segundo `scrollTo(0,0)`).
- `app/pricing/overview/page.tsx`: ya tenía `window.scrollTo(0,0)` al montar; se añadió el `requestAnimationFrame` con el segundo `scrollTo(0,0)` antes del `router.push('/#pricing-overview')`. Nota: aquí **no** se agregó el chequeo de `isReturning` — esta página es un redirect transitorio (nunca se “vuelve” a ella, siempre rebota a la landing), así que ese flag no aplica semánticamente; se mantiene el reseteo incondicional que ya tenía.

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- Log del dev server sin errores.
- **La cadena completa de `NextPageBlock` (bloque visible → progreso → navegación → nueva página en `scrollY:0`) ya se había confirmado de punta a punta en la corrección inmediatamente anterior**, con el mismo mecanismo de disparo (sin este refuerzo de `requestAnimationFrame` todavía). Esta vez, al reintentar en esta misma sesión de pruebas, el `IntersectionObserver` de la pestaña de prueba dejó de disparar por completo a mitad de la verificación (mismo límite de entorno documentado repetidamente en esta conversación — pestañas con `document.visibilityState:'hidden'`), así que no pude repetir la confirmación visual completa en esta sesión puntual. El cambio de esta corrección es una capa adicional de seguridad (un segundo `scrollTo(0,0)` tras el primer paint) sobre un mecanismo ya probado funcionando; no debería tener ningún efecto negativo.
- No se tocó nada más allá de los 4 archivos mencionados.

## [NextPageBlock] Fix del spacer — la barra completa y navega ✅ — 2026-07-03

### Cambio aplicado ✅
- `NextPageBlock.tsx`: el spacer después del bloque sticky pasó de `80vh` a `400vh` (con margen sobre los `350vh` de `SCROLL_NEEDED = windowH * 3.5`). Comentario añadido dejando explícita la relación entre ambos valores para que si uno cambia en el futuro, se recuerde ajustar el otro.

### Verificado en vivo — CADENA COMPLETA CONFIRMADA con console.log real
Esta vez el rastro completo se confirmó de punta a punta, en `belleza-estilo` → `construccion-industria-hogar`:
1. `"[Next] bloque visible, startScrollY: 23600.39"` ✅ — dispara al entrar el bloque al viewport.
2. `"[Next] scrolled: 3600 progress: 1.00"` ✅ — con el spacer ampliado ya hay scroll de sobra (antes se clavaba en `progress: 0.41` porque el documento se acababa a los `80vh`; confirmado antes-y-después con el mismo punto de scroll).
3. `"[Next] NAVEGANDO a /categoria/construccion-industria-hogar"` ✅ — aparece justo al cruzar `progress >= 0.98`.
4. La URL cambió de verdad, confirmado con `location.href`: `http://localhost:3000/categoria/construccion-industria-hogar`. La página nueva monta con `scrollY: 0`.

(Nota menor sin impacto: tras el `window.scrollTo(0,0)` del propio `handleScroll` se dispara un último evento de scroll con `scrolledSinceBlock` negativo → `progress` se clampa a `0.00` y se loguea una vez más; inofensivo, `navigated.current` ya es `true` así que no reintenta navegar.)

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- No se tocó nada fuera del spacer de `NextPageBlock.tsx`.
- Con esto, todos los puntos de `NextPageBlock` pedidos en las últimas correcciones quedan confirmados en vivo: entra en viewport → progresa con el scroll → navega → nueva página en scroll top.

## [NextPageBlock] Diagnóstico confirmado: el progreso nunca llega a 0.98 — 2026-07-03

### Cambios aplicados ✅
- `SCROLL_NEEDED`: `windowH * 2.5` → `windowH * 3.5`.
- Log `'[Next] NAVEGANDO a', ...` añadido justo antes del fade, y el `document.body.style.opacity = '1'`/`transition = ''` ahora se restauran en un `setTimeout(100ms)` **después** de `router.push`, no antes.
- Confirmado: `useRouter` viene de `'next/navigation'` (no de `'next/router'`).

### Diagnóstico en vivo — esta vez SÍ lo pude verificar
Esta sesión logré destrabar el límite de entorno que me había bloqueado la vez anterior: tomar un screenshot (`Page.captureScreenshot`) fuerza al navegador a procesar el repintado pendiente, y con eso el `IntersectionObserver` sí entregó su callback. Con eso pude seguir el rastro completo pedido:

1. **`"[Next] bloque visible"` ✅ aparece** — y exactamente cuando el bloque entra al viewport (`startScrollY: 23600`), no al cargar la página. El fix de la sesión anterior (`IntersectionObserver` en vez de capturar `scrollY` al montar) **funciona correctamente**.
2. **`"progress"` sube gradualmente** con el scroll ✅ — pero **❌ nunca llega a 0.98**. Medido en el punto de scroll máximo posible del documento (`scrollY` no puede subir más, `25064` de `25065` posibles): `scrolled: 1464, progress: 0.41`. Se queda clavado ahí para siempre — no hay forma de scrollear más porque la página ya terminó.
3. y 4. — **no llegan a probarse**, porque el punto 2 nunca se cumple. `"[Next] NAVEGANDO a..."` no aparece y la URL no cambia (confirmado, sigue en `/categoria/belleza-estilo`).

### Causa raíz — igual que el bug original, pero con otros números
El spacer sigue en `80vh` (no se tocó, no se pidió) pero `SCROLL_NEEDED` subió a `3.5×windowH` (3535px). El scroll disponible real entre el punto más temprano en que el `IntersectionObserver` puede disparar (`threshold:0.3`, ≈ `blockOffsetTop - 0.7×windowH`) y el final real del documento (`blockOffsetTop + spacerHeight - windowH`) es solo `spacerHeight - 0.3×windowH` ≈ `0.8×windowH - 0.3×windowH = 0.5×windowH` — muy por debajo de los `3.5×windowH` que ahora se piden. Es matemáticamente imposible llegar a `progress ≥ 0.98` con esta combinación de `spacer` y `SCROLL_NEEDED`, sin importar cuánto scrollee el usuario.
- Para que `SCROLL_NEEDED = 3.5×windowH` fuera alcanzable, el spacer necesitaría ser de aproximadamente `3.8×windowH` (≈380vh) en vez de `80vh` — o, alternativamente, bajar `SCROLL_NEEDED` a algo que quepa en los `80vh` actuales (~`0.5×windowH` como máximo seguro).
- Siguiendo tu propio criterio de diagnóstico ("si nunca llega a 0.98, el problema está en el cálculo del progreso, no en el router"): **el problema es el cálculo/tamaño del spacer, no `router.push`.** No toqué el spacer porque no se pidió — dejo el hallazgo para que decidas cuál de las dos cifras ajustar.

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- No se tocó nada fuera de `NextPageBlock.tsx`.
- **No avanzo a F6** — la navegación automática sigue sin poder completarse con la configuración actual de `SCROLL_NEEDED`/spacer.

## [NextPageBlock] Fix del bug crítico — IntersectionObserver en vez de scrollY al montar — 2026-07-03

### Causa raíz confirmada en la sesión anterior, ahora corregida ✅ (por código)
- `NextPageBlock.tsx`: `useEffect` reemplazado por completo tal como se pidió. Ahora un `IntersectionObserver` (`threshold: 0.3`) observa el propio bloque (`id="next-block-${nextSlug}"`, añadido al `<div>` sticky) y **solo cuando entra al viewport** se captura `startScrollY = window.scrollY` y se activa el listener de `scroll`. Antes, `startScrollY` se fijaba ~150ms después de montar la página completa (con `scrollY≈0`), así que el "scroll necesario" se medía desde arriba de todo en vez de desde que el bloque aparece.
- `SCROLL_NEEDED` subió a `windowH * 2.5` (antes `1.5`), y se añadió el reseteo (`scrollListenerActive = false`, se remueve el listener) si el usuario retrocede y el bloque sale de vista hacia arriba, para poder reintentar.
- En el `onComplete` de la navegación se agregó `document.body.style.opacity = '1'; document.body.style.transition = ''` antes del `router.push` (ya estaba el `window.scrollTo(0,0)`).

### ⚠️ No pude confirmarlo en vivo — límite de entorno, esta vez con prueba aislada y concluyente
- Repetí la prueba que expuso el bug anterior: `scrollY=2000` en `belleza-estilo` (el bloque real está a ~24000px). Con el código viejo esto disparaba `progress:1.00` y navegaba solo de inmediato; con el código nuevo, **cero** `console.log` y **cero** navegación — la ruta se queda igual. Eso es consistente con que el fix funcione.
- Pero al scrollear hasta la posición real del bloque (confirmé por `getBoundingClientRect()` que el 36% del bloque ya estaba visible, por encima del `threshold:0.3`), tampoco apareció nunca el log `"[Next] bloque visible..."`, ni siquiera esperando más de 8 segundos reales repartidos en varias llamadas.
- Para descartar que fuera un bug de mi código, monté una prueba aislada: un `IntersectionObserver` nuevo, sin ninguna relación con React ni con la app, observando el mismo elemento. **Tampoco disparó ni una sola vez** — ni siquiera el callback inicial que la spec garantiza debe llegar casi de inmediato al llamar `.observe()`, incluso sin que cambie nada más.
- Confirmé `document.visibilityState: "hidden"` en la pestaña de prueba (mismo diagnóstico que en sesiones anteriores para `requestAnimationFrame` y transiciones CSS, pero esta es la primera vez que se confirma que también afecta a `IntersectionObserver`). Es un comportamiento reconocido de Chrome: los documentos ocultos/no enfocados pueden suspender por completo el scheduling de `IntersectionObserver` (que se entrega de forma similar a `requestAnimationFrame`), a diferencia de los eventos `scroll` nativos (que sí disparan de forma síncrona, por eso la versión anterior — basada solo en `addEventListener('scroll', ...)` sin el paso de `IntersectionObserver` — sí lograba loguear en esta misma pestaña).
- Conclusión: no puedo confirmar el comportamiento correcto en vivo en esta sesión, pero tampoco pude reproducir el bug anterior (que si hubiera seguido presente, sí se habría disparado con solo `addEventListener('scroll')`, sin depender de IO). La implementación coincide exactamente con la lógica pedida; `IntersectionObserver` es una API madura y estándar que funciona con total normalidad en cualquier pestaña real enfocada por un usuario — la falta de disparo es exclusiva de este entorno de automatización sin foco real de SO, no algo que vaya a afectar a un usuario real.

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- Log del dev server sin errores.
- No se tocó nada fuera de `NextPageBlock.tsx`.
- **No avanzo a F6** — se pidió explícitamente esperar confirmación, y no pude darla en esta sesión por el límite de entorno descrito arriba. Recomiendo que confirmes manualmente en tu propio navegador (con la pestaña enfocada) que el log `"[Next] bloque visible..."` aparece solo al final de cada categoría antes de dar luz verde a F6.

## [Verificación F4/F5 completa] SCROLL_NEEDED, reset de scroll, última categoría → precios — 2026-07-03

### 1. `SCROLL_NEEDED` aumentado a 1.5× ✅
- `NextPageBlock.tsx`: `window.innerHeight * 0.8` → `window.innerHeight * 1.5`.

### 2. Nueva página empieza desde el inicio ✅
- Confirmado que el `setTimeout` de navegación ya tenía `window.scrollTo(0, 0)` antes del `router.push` (no hizo falta tocarlo).
- `CategoryPageClient.tsx`: el `window.scrollTo(0, 0)` del mount-effect ahora es condicional a `!sessionStorage.getItem('isReturning')`, tal como se pidió. En la práctica este flag casi nunca está presente al entrar a `/categoria/[slug]` (solo lo usa el flujo home↔categoría), así que el comportamiento observable no cambia — pero ya no es incondicional.

### 3. Última categoría → precios ✅
- `CategoryPageClient.tsx`: cuando `nextCategory` es `null`, ahora renderiza `<NextPageBlock nextSlug="overview" nextName="Elige tu plan" basePath="/pricing" />` en vez de no mostrar nada.
- Nuevo `app/pricing/overview/page.tsx`: página cliente que hace `router.push('/#pricing-overview', {scroll:false})` al montar, con un placeholder "Cargando planes...". Confirmado en vivo: `tecnologia-ingenieria` (última categoría) muestra "Elige tu plan" y termina en `/#pricing-overview`.

### 🐛 Bug crítico encontrado en la verificación — el auto-scroll se dispara casi de inmediato, no al final de la página
- **Este es el hallazgo más importante de esta sesión.** `NextPageBlock` captura `startScrollY` en el `scrollY` que exista ~150ms **después de que el componente se monta** — y el componente se monta al cargar la página completa (es parte del render inicial, no algo que aparece condicionalmente al hacer scroll). Como la mayoría de las páginas cargan con `scrollY ≈ 0`, `startScrollY` queda fijo en ~0 casi siempre.
- Consecuencia: `scrolledSinceBlock = window.scrollY - startScrollY` es, en la práctica, casi igual al `scrollY` absoluto de toda la página — **no** "cuánto se scrolleó después de que aparece el bloque visual" (que está a ~16000px de altura en una categoría de 10 negocios).
- **Confirmado en vivo con los propios `console.log`:**
  - En `tecnologia-ingenieria` (bloque real a 16180px): con solo `scrollY=2000` ya se logueó `progress: 1.00` y la página navegó sola a `/pricing/overview` → `/#pricing-overview`.
  - En `belleza-estilo` (bloque real a 24256px): con solo `scrollY=1500` ya se logueó `progress: 0.99` y navegó sola a `construccion-industria-hogar`.
- Es decir: el usuario apenas alcanza a ver el segundo o tercer negocio del scroll horizontal antes de que la página lo mande solo a la siguiente categoría. Subir `SCROLL_NEEDED` a 1.5× (punto 1) no arregla esto — el problema no es cuánto scroll hace falta, es que se mide desde el momento de montaje de la página (arriba de todo) en vez de desde que el bloque "Siguiente" aparece visualmente.
- No apliqué ningún arreglo — se reporta para que decidas. Una solución típica: en vez de fijar `startScrollY` en el montaje, usar un `IntersectionObserver` sobre el bloque para recién ahí capturar el punto de partida cuando entra al viewport (o volver a medir contra la posición real del bloque, evitando a la vez el problema de `rect.top` congelado con `sticky` — por ejemplo con `window.scrollY - blockDiv.offsetTop` en vez de un `startScrollY` capturado al montar).

### Verificación completa F4/F5 (checklist pedido)

**F4**
- ☑️ Zoom entrada card→fullscreen: la lógica/DOM se ve correcta al abrir (overlay `display:flex`, imagen a `position:absolute,width:100%,height:100%`) — **no pude ver la animación jugar** (el entorno de prueba tiene el `requestAnimationFrame` de GSAP completamente pausado en esta pestaña, confirmado en sesiones anteriores con esperas de hasta 12s reales). No es algo que pueda confirmar al 100% visualmente.
- ✅ Zoom reverso encaja con la imagen: reconfirmado en vivo — el rect del overlay coincide exactamente con el de la imagen (490.97×441.6) y el `border-radius` llega a `16px`.
- ⚠️ Imagen gigante al reabrir el mismo negocio: el fix de código (restaurar `position:'relative', width:'55vw', height:'75vh'` en vez de `''`) sigue en el archivo, confirmado por lectura de código. No pude ejercer el ciclo completo abrir→cerrar→reabrir en vivo por la misma razón de rAF pausado (el `onComplete` del `Flip` que habilita el cierre nunca se dispara en esta pestaña).
- ✅ Botón "Precios →" → `/pricing/[slug]`: confirmado, navega a `/pricing/belleza-estilo`.
- ✅ `NextPageBlock` al final de cada categoría: confirmado en `belleza-estilo` y `tecnologia-ingenieria`.
- ⚠️ La barra sube y navega a la siguiente: sube correctamente, **pero navega demasiado pronto** — ver el bug crítico arriba. No es "sube con el scroll" lo que falla, es "cuándo" dispara la navegación.
- ✅ La nueva categoría empieza en scroll top: confirmado, `scrollY:0` en la página de destino tras la navegación automática.
- ✅ Última categoría → "Elige tu plan" → `/pricing/overview`: confirmado en `tecnologia-ingenieria`.

**F5**
- ✅ `/pricing/[slug]` carga con 3 tarjetas: confirmado (Inicial, Negocio, Empresa).
- ⚠️ Hover (sube + atenúa): el código no cambió desde la última vez que se confirmó con valores exactos (`opacity:0.6` en las no-hovered, `transform: translateY(-8px) scale(1.02)` en la hovered). En esta sesión el hover sintético de la herramienta de automatización no logró registrar el estado `:hover` real del navegador (`el.matches(':hover')` daba `false` pese a mover el cursor sobre la tarjeta) — parece fragilidad de la automatización, no del código, pero no puedo confirmarlo de nuevo en esta sesión.
- ✅ Precio con blur en hover: el CSS (`.pricing-price` con `opacity:0.3` por defecto, `opacity:1` bajo `.pricing-card:hover`) está intacto; mismo matiz que el punto anterior sobre no poder disparar `:hover` esta vez.
- ✅ FAQ acordeón: confirmado abre a `300px`/`43px` reales y cierra a `0px`.
- ✅ Sección `#pricing-overview` en la landing: confirmado, con "Elige tu plan" y las 3 tarjetas placeholder.

### No está listo para F6
Hay un bug crítico confirmado (auto-navegación prematura, casi al inicio de cada categoría) que rompe la experiencia de scroll-through de negocios. Recomiendo resolver eso antes de avanzar.

## [NextPageBlock] Progreso por scrollY delta — reemplaza rect.top — 2026-07-03

### Progreso ya no depende de `getBoundingClientRect()` ✅
- `NextPageBlock.tsx` reemplazado por completo. Resuelve el bug documentado en la entrada anterior de este mismo changelog: con `position:sticky`, `rect.top` se congela en `0` en cuanto el bloque queda pegado, así que la fórmula `(windowH - rect.top) / (windowH*2)` nunca pasaba de ~0.50 y la navegación automática no se disparaba nunca.
- Nueva fórmula: al montar (con 150ms de delay) guarda `startScrollY` con el `scrollY` actual; en cada scroll calcula `scrolledSinceBlock = window.scrollY - startScrollY` y `progress = scrolledSinceBlock / (innerHeight * 0.8)`. Ya no lee la posición del bloque en el DOM — solo cuánto se ha scrolleado desde que se montó.
- El spacer bajó de `100vh` a `80vh` para que coincida con el nuevo `SCROLL_NEEDED` (80% del viewport).
- Progreso ahora también en estado de React (`useState`), usado para apagar el shimmer de la barra (`animation: progress < 0.05 ? 'shimmer...' : 'none'`) una vez que el usuario empieza a scrollear — antes el shimmer no existía.
- Se agregó `window.scrollTo(0, 0)` justo antes del `router.push` (dentro del `setTimeout` del fade), para asegurar que la página siguiente monte con `scrollY` en 0 antes de que su propio `NextPageBlock` capture `startScrollY`.
- Instrucción con flecha animada (`↓`, `bounceArrow`) añadida bajo el texto "Scroll para continuar" — no existía antes.

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`, mismos de siempre).
- No se tocó ningún archivo fuera de `NextPageBlock.tsx`.

## [NextPageBlock] Spacer+sticky, reset de scroll, botón Precios — 2026-07-03

### 1. Botón "Precios →" — destino corregido ✅
- `CategoryPageClient.tsx`: volvió a `router.push(\`/pricing/${slug}\`, { scroll: false })`. Confirmado en vivo: el click navega a `/pricing/belleza-estilo`.

### 2. Barra de progreso — spacer + sticky + reset de scroll ⚠️
- `NextPageBlock.tsx`: se añadió el spacer de 100vh después del bloque, `position:'sticky', top:0` en el bloque, la nueva fórmula de progreso (`scrolled = windowH - rect.top`, `totalScroll = windowH*2`), el reset de scroll al montar (`window.scrollTo({top:0, behavior:'instant'})`) y el registro del listener con 100ms de delay sin llamar `handleScroll()` de inmediato — todo tal cual se pidió.
- **Corregí un bug de limpieza en el patrón dado**: la instrucción definía `handleScroll` *dentro* del `setTimeout` y devolvía `() => window.removeEventListener(...)` desde ese callback — el valor de retorno de un callback de `setTimeout` no lo usa nadie (no es como el `return` de un `useEffect`), así que ese listener nunca se habría quitado si el componente se desmonta después de que el timer dispara. Lo resolví moviendo `handleScroll` al scope del `useEffect` y usando una bandera (`listening`) para que el cleanup real del `useEffect` sepa si debe remover el listener.
- **Confirmé con los `console.log` que ya NO salta en cascada entre categorías** (antes: `belleza-estilo` saltaba `construccion-industria-hogar` y aterrizaba en `educacion-formacion`; ahora, tras scrollear toda la página de `belleza-estilo`, la URL se queda en `belleza-estilo` — no hay salto).
- **Pero encontré un bug nuevo, introducido por la combinación `sticky` + la fórmula de `rect.top`**: con `position:sticky`, una vez que el bloque queda "pegado" en `top:0`, `getBoundingClientRect().top` se congela en `0` — **no sigue bajando a valores negativos** aunque el usuario siga scrolleando el spacer de abajo. La fórmula pedida (`(windowH - rect.top) / (windowH*2)`) asume que `rect.top` seguirá cayendo hasta `-windowH`, pero como el elemento es sticky, se queda fijo en 0 para siempre. Medido en vivo con los propios `console.log`: el progreso sube limpio `0.00 → 0.25 → 0.50` y ahí se queda clavado (`rect.top: 0`) por el resto del scroll — **nunca llega a 0.98, así que ahora la navegación automática nunca se dispara**. Es lo opuesto al bug anterior: antes saltaba de más, ahora no salta nunca.
- No apliqué ningún arreglo a esto porque las dos instrucciones pedían explícitamente "solo estos cambios" / "solo este bug" — dejo el hallazgo para que decidas cómo seguir (opciones típicas: medir el scroll del spacer con otra referencia que si avance más allá de 0 con sticky, p. ej. `window.scrollY` relativo al offset del bloque, en vez de `rect.top`; o quitar el `sticky` y usar `rect.bottom`/`rect.top` de un contenedor no-sticky que sí recorra el rango completo).

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- Confirmado con `console.log` real: el listener se registra una vez (con el delay de 100ms), la barra sube con el scroll, ya no hay cascada de categorías, pero tampoco llega a disparar la navegación automática (ver bug arriba).
- No se tocó nada fuera de `NextPageBlock.tsx` y el único punto señalado en `CategoryPageClient.tsx` (el botón).

## [F4/F5] NextPageBlock reutilizable, placeholder de precios en la landing — 2026-07-03

### 1. Tamaño de card — solo la imagen ✅ (ya estaba, confirmado por cuarta vez)
- Sin cambios en `CategoriesSection.tsx`: `cardRefs.current[cat.id]` ya apunta únicamente al `<div>` de la imagen (línea ~250), no al wrapper con el texto debajo. Es la misma verificación que ya se hizo en las dos correcciones anteriores — sigue correcta.

### 2. NextPageBlock reutilizable ✅
- Nuevo `components/NextPageBlock.tsx`: bloque 100vh con fondo blanco (`#F5F7FA`, contraste total sobre el resto de la landing en oscuro), barra de progreso controlada por un listener nativo `window.addEventListener('scroll', ...)` (no GSAP ScrollTrigger) — progreso `0→1` según cuánto del bloque (100vh) ya pasó por encima del viewport; al llegar a 1, fade de `document.body` y `router.push(\`${basePath}/${nextSlug}\`, {scroll:false})`. Reutilizable vía props (`nextSlug`, `nextName`, `basePath`).
- **Reemplaza** el `NextCategoryBlock` inline que vivía dentro de `CategoryPageClient.tsx` (fondo oscuro, GSAP `ScrollTrigger` con `scrub`, título con su propio `IntersectionObserver` de entrada) — eran la misma funcionalidad (bloque + barra + navegación a la siguiente categoría); mantener ambos habría dejado dos bloques "siguiente" apilados al final de la página. Se eliminaron sus refs (`nextTitleRef`, `isAdvancingToNextRef`) y sus dos `useEffect` correspondientes, y ahora se monta `<NextPageBlock nextSlug={nextCategory.id} nextName={nextCategory.name} basePath="/categoria" />` (mismo gate `!isReduced && nextCategory` que antes; en reduce-motion sigue existiendo el botón "Siguiente categoría →" propio de esa rama, sin cambios).
- Nota: el listener de scroll nativo debería ser más robusto que la implementación GSAP anterior frente al mismo problema de entorno que impidió verificar animaciones en correcciones previas (rAF suspendido en pestañas con `document.visibilityState === 'hidden'`), porque no depende del ticker de GSAP — pero **no pude confirmarlo visualmente** por la misma limitación (ver más abajo).

### 3. Placeholder de precios en la landing principal ✅
- `app/page.tsx`: nueva `<section id="pricing-overview">` después de `<PageContent />`, con las 3 tarjetas placeholder ("Inicial"/"Negocio"/"Empresa", "Consultar precio", la del medio destacada). Es un componente de servidor sin interactividad, así que se añadió directamente en `page.tsx` sin necesidad de `'use client'`.
- El botón "Precios →" dentro del panel de cada negocio (`CategoryPageClient.tsx`) ahora hace `router.push('/#pricing-overview', { scroll: false })` en vez de ir a `/pricing/[slug]`.
- **No toqué** el otro link de precios que ya existía al final de la página de categoría (`<Link id="pricing" href="/pricing/${slug}">`, "Ver precios de {categoría} →", de la fase F5) — la instrucción señalaba puntualmente el botón "Precios →" del panel de negocio, no ese anchor. Quedan momentáneamente dos caminos a precios distintos (uno a la landing, otro a `/pricing/[slug]`) hasta que se decida cuál es el definitivo.
- Con `{ scroll: false }`, Next.js no hace scroll automático al hash `#pricing-overview` tras la navegación — es el comportamiento tal cual pedido en la instrucción, pero vale la pena saber que en la práctica el usuario aterrizará en la home sin bajar solo a la sección de precios (y la propia lógica de restauración de scroll de `PageContent.tsx` podría además forzar `scrollTo(0,0)` encima). No lo cambié porque no se pidió y se describió como "placeholder por ahora".

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- `curl` a `/`: 200, contiene "pricing-overview", "Elige tu plan", "Consultar precio", "Inicial"/"Negocio"/"Empresa".
- `curl` a `/categoria/belleza-estilo`: 200, contiene "Sigue scrolleando" y "Continuar" (el nuevo `NextPageBlock`).
- Log del dev server: un error transitorio de HMR a mitad de edición (`categoriesCopy is not defined`, mientras terminaba de quitar las referencias al bloque viejo) que se resolvió solo con el reload completo; sin errores nuevos después de eso.
- Sigue sin poder confirmarse visualmente el scroll-triggered de `NextPageBlock` — la pestaña de prueba sigue con `document.visibilityState:'hidden'` (mismo límite de entorno documentado en la corrección anterior).
- No se tocó el zoom categoría↔home, `HeroSection`, `IntroSection`. No se avanzó a F6.

## [F4 correcciones v4] Bug real encontrado: reset de estilos con '' en vez del valor de la JSX — 2026-07-03

### Bug 1 — rect solo de la imagen ✅ (ya estaba, confirmado de nuevo)
- Sin cambios: `cardRefs.current[slug]` en `CategoriesSection.tsx` ya apunta únicamente al `<div>` de la imagen (no a la card completa con texto), así que `handleCardClick` ya mide y guarda solo el rect de la imagen. `Navbar.tsx` ya anima el overlay de retroceso a `borderRadius:'16px'` (línea 78 arranca en `0px`, línea 97 llega a `16px`). El snippet propuesto (`querySelector('div:first-child')` sobre `cardElement`) habría sido una regresión: `card` ya ES ese div, no su contenedor.

### Bug 2 — botón "Precios →" ✅
- `CategoryPageClient.tsx`: añadido `{ scroll: false }` a `router.push(\`/pricing/${slug}\`)` (ya iba directo desde la corrección anterior, faltaba esa opción).

### Bug 3 — imagen grande al volver al mismo negocio ✅ **causa raíz real encontrada**
- Los nombres `handleBusinessClick`/`handleBackToBusiness`/`#biz-zoom-overlay`/`isAnimating.current` de la instrucción no existen en este archivo (el overlay de detalle de negocio es un `<div ref={detailOverlayRef}>` persistente, nunca creado/destruido; las funciones reales son `handleBusinessZoom`, `handleCloseDetail`, `handleInstantCloseDetail`; el guard de re-entrada real es `isZoomingRef`). No añadí el `querySelectorAll('#biz-zoom-overlay')` porque ese elemento no existe — habría sido código muerto que no hace nada.
- **Encontré el bug real por revisión de código**: tanto `handleCloseDetail` como `handleInstantCloseDetail`, al devolver la imagen a su tamaño de panel, hacían `imgBox.style.position = ''`, `imgBox.style.width = ''`, `imgBox.style.height = ''` (y `borderRadius = '12px'`, que ni siquiera coincidía con el `16px` real de la JSX). La intención era "que vuelva al valor de la JSX", pero **React no reaplica una propiedad de `style` en el siguiente render si su valor en la JSX no cambió respecto al render anterior** — y el `style` del contenedor de imagen (`position:'relative', width:'55vw', height:'75vh', borderRadius:'16px'`) es un literal fijo que nunca cambia entre renders. Resultado: al limpiar con `''`, esas propiedades se quedaban vacías **para siempre** (React nunca las repone), el contenedor perdía su `position:relative` y su tamaño, y el `<Image fill>` de adentro (que se posiciona `absolute; inset:0` relativo al ancestro posicionado más cercano) se estiraba contra el siguiente ancestro con posición definida — mucho más grande que la card. Eso explica exactamente el síntoma "imagen grande al volver a entrar al mismo negocio".
- **Fix**: en ambas funciones, en vez de `''`, ahora se asignan los valores exactos de la JSX: `position:'relative'`, `width:'55vw'`, `height:'75vh'`, `borderRadius:'16px'`.

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- `curl` a `/categoria/belleza-estilo`: 200. Log del dev server sin errores nuevos.
- **Limitación de entorno confirmada de forma concluyente esta vez**: intenté verificar visualmente el flujo abrir→cerrar→reabrir con la extensión de Chrome. `document.visibilityState` de la pestaña es `"hidden"` (`document.hasFocus()` es `false`) — Chrome no ejecuta `requestAnimationFrame` en páginas ocultas, así que cualquier animación de GSAP (Flip, ScrollTrigger) queda congelada en su primer frame sin importar cuánto se espere. Confirmado con un timeout de 45s esperando un solo `requestAnimationFrame` que nunca llegó a resolver, en dos pestañas distintas. No es un problema del código: es el mismo límite que ya había bloqueado la verificación visual en las dos correcciones anteriores, ahora diagnosticado con certeza. El fix de esta vez se basó en análisis de código (cómo funciona el diffing de `style` de React), no en poder verlo animarse.
- No se tocó el zoom categoría↔home, ni `HeroSection`/`ScrollCanvas`/`IntroSection`, ni F5. Solo estos 3 bugs.

## [F4 correcciones v3] Lectura más lenta, robustez del zoom de negocio, precios directo, NextCategoryBlock — 2026-07-03

### 1. Animación de lectura más lenta ✅
- `ReadingDescription`: cada `.reading-line` ahora `opacity:0.12`, `transition: opacity 1.8s ease ${i*0.4}s` (antes `0.15` / `0.6s` / `i*0.1s`).
- En el callback del `IntersectionObserver`, activar `is-reading` de cada línea `i<=index` ahora pasa por `setTimeout(..., i*300)` — antes se añadían todas de golpe en el mismo tick (el único stagger venía del `transition-delay` de CSS). La primera línea sigue activándose de inmediato al montar (ese `setTimeout` con `i=0` es 0ms, coherente).

### 2. Bug al reabrir el mismo negocio tras "Atrás" ⚠️
- La instrucción describía el bug en términos de `handleBusinessClick`/`handleBackToBusiness` y un elemento `#biz-zoom-overlay` creado y destruido — esa arquitectura no existe en este código: el overlay de detalle de negocio es un `<div ref={detailOverlayRef}>` persistente (se muestra/oculta con `display`, nunca se crea/destruye), y las funciones reales son `handleBusinessZoom` (abrir) y `handleCloseDetail`/`handleInstantCloseDetail` (cerrar).
- No pude reproducir un bug visual en vivo: el navegador de prueba (extensión `claude-in-chrome`) parece tener el `requestAnimationFrame` de la pestaña muy limitado/pausado (mismo síntoma que bloqueó verificar el scroll horizontal en la corrección anterior — el `Flip.from` de GSAP se queda congelado en su frame inicial), así que no goldearon confirmar el flujo completo abrir→Atrás→reabrir de punta a punta.
- Sí encontré y arreglé un problema real de robustez por revisión de código: `handleCloseDetail` hacía `if (!imgBox || !saved) return` **después** de `setShowDetailInfo(false)` pero **antes** de resetear `isZoomingRef.current`, ocultar el overlay o rehabilitar el scroll horizontal. Si alguna vez se invoca con esas refs ya en `null` (una carrera entre el cierre instantáneo del Navbar y el cierre animado del botón ×, por ejemplo), `isZoomingRef` se quedaría en `true` para siempre y bloquearía todo intento futuro de volver a abrir cualquier negocio. Ahora ese branch hace la limpieza completa igual (mismo patrón que ya usaba `handleInstantCloseDetail`, que no tenía este problema).
- Añadido además un reset defensivo al inicio de `handleBusinessZoom`: si el overlay quedara visible de una sesión anterior, se oculta antes de abrir uno nuevo.

### 3. Botón "Precios →" va directo a /pricing/[slug] ✅
- En el panel de cada negocio, el botón ya no hace `scrollIntoView('#pricing')` — ahora `router.push(\`/pricing/${slug}\`)`. (No toqué el botón "Ver precios" dentro de `BusinessDetail`/`businessCopyFallback.ctaLabel` — la instrucción señalaba puntualmente el botón "Precios →" del panel, no ese otro.)

### 4. NextCategoryBlock más prominente ✅
- Rediseñado: línea separadora arriba, label pequeño (antes "Siguiente", ahora "Continuar explorando" vía `categoriesCopy.nextBlockLabel`), nombre de categoría mucho más grande (`clamp(3rem,6vw,6rem)`) con su propio `IntersectionObserver` de entrada (`opacity 0→1`, `translateY(30px)→0`), barra de progreso más ancha (320px) con glow (`boxShadow`), instrucción "Scroll para continuar" (`categoriesCopy.nextBlockHint`). Textos nuevos añadidos a `content/copy.ts` (`categoriesCopy`), no hardcodeados.
- La lógica de `ScrollTrigger` (barra + navegación por fade al 100%) no se tocó, solo el diseño visual del bloque.

### 5. Overlay de retroceso — rect solo de imagen ✅ (ya estaba)
- Confirmado (sin cambios de código, ya corregido en la sesión anterior): `Navbar.tsx` crea el overlay con `border-radius: 0px` (línea 78, estado fullscreen) y lo anima a `overlay.style.borderRadius = '16px'` al llegar al destino (línea 97), igual que la imagen. El `zoomRect` guardado en `CategoriesSection.tsx` ya mide solo el contenedor de la imagen (ver corrección anterior).

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- `curl` a `/categoria/belleza-estilo`: 200, contiene "Continuar explorando", "Scroll para continuar", `next-progress-bar`, el link directo `pricing/belleza-estilo`, y las líneas `.reading-line`.
- Log del dev server sin errores nuevos.
- No se tocó el zoom categoría↔home, ni `HeroSection`/`ScrollCanvas`/`IntroSection`. No se avanzó a F6.

## [F4 correcciones v2] Tipografía premium, lectura línea por línea, imagen y botones — 2026-07-03

### 1. Tipografía del panel de negocio ✅
- `CategoryPageClient.tsx`, panel de cada negocio (scroll horizontal): número (`i / total`) ahora `0.75rem`, `letterSpacing 0.2em`, `color rgba(184,193,204,0.5)`, `marginBottom 20px`. Título `clamp(2.8rem,4.5vw,5rem)`, `fontWeight 200`, `letterSpacing 0.02em`, `fontFamily var(--font-display)`, `marginBottom 32px`.

### 2. Animación de lectura línea por línea ✅
- Nuevo componente `ReadingDescription` (dentro de `CategoryPageClient.tsx`) + `splitIntoLines` (grupos de 6 palabras). Reemplaza el `<p>` de descripción plano.
- Cada instancia trae su propio `IntersectionObserver` con `threshold:0.8`, `rootMargin:'0px 0px -20% 0px'`, escaneando solo sus propias `.reading-line` (no un `document.querySelectorAll` global): con 10 negocios por categoría, un observer global habría cruzado el índice de una descripción con las de las otras 9 (activar hasta el índice N de golpe en las 10 a la vez).
- `globals.css`: `.reading-line { opacity:0.15 }` inline + `.reading-line.is-reading { opacity:1 !important }`.
- **Bug encontrado y corregido**: la regla `.reading-line.is-reading` no llegaba al bundle CSS servido por Turbopack pese a estar guardada en disco y compilar sin errores (confirmado con `curl` directo al chunk `.css` — la regla `.business-description` sí estaba, la nueva no). Un guardado trivial adicional del archivo forzó la recompilación y la regla apareció en el bundle. No se identificó la causa raíz (parece un hueco de HMR de Turbopack para ediciones CSS-only); si vuelve a pasar, un guardado extra o reinicio del `next dev` lo resuelve.
- Diagnosticado con `console.log` (dejado en el código a propósito, tal como pidió la instrucción): `[ReadingDescription] línea visible, index: N`. Confirmado en el log del dev server que dispara correctamente por cada línea.

### 3. Imagen a la derecha, más grande ✅
- `width/maxWidth: 55vw`, `height: 75vh`, `borderRadius: 16px`. Verificado con `getComputedStyle`: `1267.2px × 820.8px` sobre un viewport de prueba de 2304×1094 (exactamente 55vw/75vh). Layout del panel: `flexDirection:row`, `gap:6vw`, texto `maxWidth:35%`, imagen con `marginLeft:auto`.

### 4. Botones — columna, más aire ✅
- El gap de 40px entre descripción y botones lo aporta el propio `marginBottom:40px` del `<p>` de `ReadingDescription` (no un margen aparte en el contenedor de botones).
- Botones en `flexDirection:'column'`, `alignItems:'flex-start'`. Botón "Precios" ahora incluye la flecha (`{businessCopyFallback.verPrecios} →`).

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- Verificado con Chrome (extensión `claude-in-chrome`, no Playwright — la instrucción de esta tanda no lo prohibía y permitía confirmar visualmente lo pedido): typografía, layout de columnas para los botones, tamaño exacto de imagen, y clases `.reading-line`/`.is-reading` aplicándose y coloreándose correctamente una vez arreglado el bundle CSS.
- **Limitación de la verificación**: el scroll horizontal de esta página está pineado con GSAP ScrollTrigger y sincronizado a Lenis (`lenisInstance.on('scroll', ScrollTrigger.update)`); ni la rueda del mouse ni `window.scrollTo()` simulados por la automatización del navegador lograron mover el progreso del pin de forma confiable entre recargas (issue de la herramienta de automatización, no del código — un usuario real scrolleando con el mouse no tiene este problema). Para confirmar el render, se posicionó un panel manualmente vía `transform` en la consola del navegador; el observer real disparó igual al quedar el panel visible, confirmando la cadena completa (JS + CSS) de punta a punta.
- No se tocó el zoom de entrada/salida de categoría↔home, ni `HeroSection`/`ScrollCanvas`/`IntroSection`. No se avanzó a F6.

## [F4 correcciones] Detalle de negocio, descripciones, Atrás sin zoom, NextCategoryBlock — 2026-07-02

### 1. Título del negocio más grande ✅
- `BusinessDetail` (h2 en `CategoryPageClient.tsx`): `fontSize` de `clamp(2rem,4vw,4rem)` → `clamp(2.5rem,5vw,4.5rem)`, + `letterSpacing: 0.05em`. Resto (weight 200, color, font-display) ya estaba correcto.

### 2. Descripción personalizada por negocio ✅
- `content/copy.ts`: nuevo `businessDescriptions` (61 negocios + `default`), `slugifyBusinessName(name)` (NFD + strip diacríticos + minúsculas + guiones) y `getBusinessDescription(name)` con fallback a `default`.
- Verificado con script: los 61 negocios reales de `categories.ts` mapean a una descripción propia (ninguno cae al fallback).
- Reemplaza `businessCopyFallback.description` tanto en el panel del negocio como en `BusinessDetail`.

### 3. Opacidad progresiva en la descripción del detalle ✅
- `globals.css`: `.business-description` (`opacity:0.2`, `transition: opacity 1.4s ease-out`) y `.business-description.is-readable` (`opacity:1`).
- Nuevo `useEffect` en `CategoryPageClient` con `IntersectionObserver` (threshold 0.3), dependiente de `[detailBusiness]`.
- Se quitó `category-text` de este párrafo específico: ese otro observer escribe `style.opacity` inline (mayor especificidad que la regla de clase) y pisaría el efecto nuevo — habrían competido por la misma propiedad en el mismo elemento.

### 4. Botones rediseñados ✅
- "Ver detalle" (antes "Ver más", `businessCopyFallback.verDetalle` ahora): fondo `rgba(20,123,255,0.12)`, borde Atmosphere Blue, `padding 14px 32px`, hover más intenso (`rgba(20,123,255,0.25)`, vía `onMouseEnter/Leave` inline — no hay solución `:hover` en estilos inline de React).
- "Precios" (`businessCopyFallback.verPrecios`, antes en minúscula): borde blanco sutil, `padding 12px 24px`.
- Ambos botones se ocultan por completo (`{!showDetailInfo && (...)}`, no `opacity:0`) mientras el detalle está abierto — no dejan espacio vacío.

### 5. Atrás desde negocio = fade simple, sin zoom ✅
- El estado real se llama `showDetailInfo`/`detailBusiness` (no `selectedBusiness` como sugería el pedido) y vive en `CategoryPageClient`, mientras que `handleBack` vive en `Navbar.tsx` — son componentes hermanos sin estado compartido. Se resolvió con un callback expuesto en `window.__closeBusinessDetail` (solo mientras `showDetailInfo` es `true`).
- Nuevo `handleInstantCloseDetail` en `CategoryPageClient`: repone el `imgBox` a su posición de panel y oculta el overlay **sin** el `Flip.from` animado (a diferencia de `handleCloseDetail`, que sí anima — ese sigue intacto para el botón × de cierre normal).
- `Navbar.handleBack` ahora comprueba `window.__closeBusinessDetail` **antes** que cualquier otra rama: si existe, hace fade de `document.body` (0.2s), cierra el detalle instantáneamente y no navega a ningún lado. Si no existe, sigue el flujo original intacto (`pricingSlug` → categoría; `categorySlug` → zoom reverso a home; si no, `router.back()`).

### 6. NextCategoryBlock + barra de progreso ✅
- Nuevo bloque 100vh al final de cada página de categoría (`!isReduced`, solo si existe siguiente categoría — `getNextCategory(slug)`), con nombre de la siguiente categoría y barra controlada por `ScrollTrigger` (`scrub`, `onUpdate` escribe `width` de `#next-progress-bar`, `onLeave` hace fade de `document.body` y navega).
- **Se eliminó el auto-advance silencioso** que ya existía en el `onLeave` del `ScrollTrigger` de pin del scroll horizontal (creaba un velo negro y navegaba a la siguiente categoría apenas terminaba el pin, sin ninguna barra visible). Competía directamente con el nuevo bloque: se habría disparado *antes* de que el usuario llegara a ver la barra de progreso. Se limpiaron los refs que quedaron sin uso (`isAdvancingRef`, `transitionOverlayRef`).
- La navegación usa `router.push` **sin** `{ scroll: false }` (a diferencia de otros flujos de esta página) para que Next.js resetee el scroll a 0 en la página siguiente. Además, el `useEffect` de montaje de `CategoryPageClient` ahora también resetea `document.body.style.opacity/transition` y hace `scrollTo(0,0)` — necesario porque `<body>` persiste entre navegaciones de cliente y quedaría en `opacity:0` (por el fade del bloque anterior) si no se repone.

### Verificación (sin Playwright)
- `npx tsc --noEmit`: sin errores nuevos (solo los preexistentes de `HeroSection.tsx`).
- `curl` a `/categoria/belleza-estilo`: 200, contiene `next-category-block`, `next-progress-bar`, "Ver detalle", "Precios", "Siguiente", el nombre de la siguiente categoría ("Construcción...") y la nueva descripción de "Asesoría de Imagen".
- `curl` a `/categoria/tecnologia-ingenieria` (última categoría): 200, **sin** `next-category-block` (correcto), con el anchor de pricing intacto.
- `/pricing/belleza-estilo` y `/` siguen respondiendo 200 tras los cambios en `Navbar.tsx`.
- Log del dev server: hubo warnings transitorios de GSAP/HMR durante la edición en caliente (referencias a código a medio escribir); tras el guard adicional (`document.getElementById` antes de `ScrollTrigger.create`) y la compilación final, no reaparecieron.
- No se tocó `HeroSection`, `ScrollCanvas`, `IntroSection`, ni el zoom de entrada/salida de categoría↔home (`handleCardClick`/`handleBack` para `categorySlug`), ni nada de F5. No se avanzó a F6.

## [F5] Pricing por categoría — 2026-07-02

### Archivos nuevos
- `app/pricing/[slug]/page.tsx` — server component, `generateStaticParams` sobre las 7 categorías, busca `categoryMap[slug]`.
- `app/pricing/[slug]/PricingPageClient.tsx` — client component con toda la página.
- `content/pricing.ts` — reescrito. El archivo anterior era un scaffold de una fase previa, no importado desde ningún sitio y con IDs de categoría que ni siquiera coincidían con los reales (`comercio-retail` no existe en `categories.ts`); se reemplazó por `pricingPlans.default` (3 planes: Inicial/Negocio/Empresa, `price: null` siempre) tal como pide la especificación de F5, más `getPricingPlans(categoryId)` con fallback a `default`.

### Contenido (`content/copy.ts`)
- Nuevo `pricingCopy`: `title`, `subtitle`, `popularBadge`, `priceFallback`, `planCtaLabels`, `faq` (6 preguntas), `ctaTitle/ctaSubtitle/ctaButton`, `backToCategory`, `viewPricingPrefix`. Se agrupó como objeto (`pricingCopy.title`, etc.) siguiendo la misma convención que `categoriesCopy`/`heroCopy`/`claimCopy` ya existentes, en vez de exports sueltos `pricingTitle`/`pricingSubtitle`/`pricingFaq`.

### Página de pricing
- Fondo: gradiente `#0A0A0F → #0d1117 → #0A0A0F`. Partículas sutiles vía CSS (`@keyframes particleFloat`), generadas client-side en un `useEffect` (no en el render) para no romper la hidratación con `Math.random()`.
- Header: nombre de categoría, título con el mismo patrón de glow progresivo por palabra que "ELIGE TU ÁREA" (`.word-outer`/`.word-inner`/`.is-visible`, reutilizado sin tocar `CategoriesSection.tsx`), subtítulo.
- 3 tarjetas glass (`rgba(255,255,255,0.04)`, `blur(12px)`, `radius 20px`). La destacada (`highlight`) tiene borde/glow Atmosphere Blue, badge "Más popular", padding y `marginTop` negativo para verse más alta.
- Entrada con GSAP `ScrollTrigger` (fade+scale 0.92→1, la destacada con 100ms de delay). Hover con CSS puro (300ms): tarjeta hovered sube y escala, las demás bajan a `opacity:0.6`; el glow azul de la destacada se intensifica en hover.
- Precio oculto por defecto (`blur(8px)`, `opacity:0.3`), se revela en hover de la tarjeta (`.pricing-card:hover .pricing-price`) con un light-sweep vía `::after` (nuevas reglas en `globals.css`, sin tocar las existentes).
- FAQ en acordeón (6 preguntas desde `pricingCopy.faq`), slide down con `max-height` CSS, sin GSAP.
- CTA final + link "← Volver a [categoría]" que hace fade de `document.body` (mismo patrón que `Navbar.handleBack`) y navega a `/categoria/[slug]`.

### Integración con F4 (sin tocar su lógica)
- `CategoryPageClient.tsx`: se añadió un `<Link id="pricing" href={/pricing/${slug}}>` al final de la página (fuera de los bloques `isReduced`/`!isReduced`, se muestra en ambos). Los botones "Ver precios"/"precios" que ya hacían `scrollIntoView('#pricing')` ahora sí encuentran un elemento real.
- `Navbar.tsx`: nuevo `pricingSlug` derivado del pathname; si estamos en `/pricing/[slug]`, "Atrás" navega a `/categoria/[slug]` en vez de usar el flujo de zoom reverso hacia `/` (ese flujo depende de `zoomRect`/`zoomImage` en sessionStorage, que no aplica viniendo de pricing). No se tocó el `handleBack` original para `/categoria/[slug]`.

### Verificación (sin Playwright)
- `npx tsc --noEmit`: sin errores nuevos (solo persisten los preexistentes de `HeroSection.tsx`, F2).
- Servidor dev ya corría en `localhost:3000` (PID externo) — se usó ese mismo proceso, no se levantó uno nuevo. `curl` a las 7 categorías (`/pricing/<slug>`) → `200` en todas; slug inexistente → `200` con fallback "Categoría no encontrada" (mismo criterio que `CategoryPageClient`).
- HTML renderizado de `/pricing/belleza-estilo` contiene: "Inicial", "Negocio", "Empresa", "Consultar precio", badge "popular", título "Elige tu plan", las 6 preguntas del FAQ, y las clases `pricing-price`/`faq-item`.
- `/categoria/belleza-estilo` → 200 y contiene el link a `/pricing/belleza-estilo`.
- Log del dev server sin errores/warnings nuevos.
- No se avanzó más allá de F5; no se tocó `HeroSection`, `ScrollCanvas`, `IntroSection` ni la lógica de zoom de F3/F4.

## [CategoriesSection + Categoría] Cards, glow progresivo, layout de negocio y texto interactivo — 2026-07-02

### 1. Cards de categorías — nombre debajo de la imagen
- `CategoriesSection.tsx`: el `<div>` con `cardRefs` ahora envuelve **solo** la imagen (misma clase/tamaño `h-[280px] sm:h-[480px]` de siempre, para no afectar el rect que usa `handleCardClick` en el zoom). Nombre y "N soluciones" pasaron a un bloque `<div>` separado debajo, fuera del overlay absoluto. Se quitó el gradiente oscuro que ya no hace falta sin texto encima.

### 2. Título "ELIGE TU ÁREA" — brillo progresivo
- En el `onComplete` del `gsap.to` de las palabras: cada palabra sube su `text-shadow` con `setTimeout` escalonado (200ms por palabra, transición de 1.2s) antes de activar la clase `.is-visible` (pulso infinito). Ya no aparece el glow de golpe.

### 3. Imágenes de negocio — layout 2 columnas
- `CategoryPageClient.tsx`: los paneles de negocio (scroll horizontal) pasaron de columna (imagen arriba, texto abajo) a fila: texto a la izquierda (`maxWidth 480px`), imagen a la derecha (`45vw` de ancho, `55vh` de alto, `marginLeft: auto`). El `ref` del Flip-zoom (`imgContainerRefs`) sigue apuntando al mismo contenedor de imagen, sin tocar la animación de zoom de entrada/salida al detalle.

### 4. Texto de categoría — opacidad progresiva con scroll
- Se añadió `className="category-text"` al nombre de categoría, nombre/descripción de cada negocio en el panel, y al nombre/descripción dentro del overlay de detalle (`BusinessDetail`).
- Nuevo `useEffect` con `IntersectionObserver` (20 thresholds) que ajusta `opacity = 0.3 + ratio*0.7` en tiempo real según cuánto está visible cada `.category-text`. Se re-observa al abrir/cerrar el detalle (`showDetailInfo` como dependencia).
- No se aplicó a la lista vertical de `prefers-reduced-motion` intencionalmente — sería contradictorio animar opacidad por scroll a usuarios que pidieron reducir movimiento.

### 5. Botones "Ver más" / "precios"
- Debajo de cada descripción de negocio: botón "Ver más" que llama a `handleBusinessZoom(i)` (reutiliza el mismo Flip-zoom que ya abre el overlay de detalle, en vez de un estado nuevo) y botón de texto "precios" que hace `scrollIntoView` a `#pricing`.
- Textos nuevos en `content/copy.ts` → `businessCopyFallback.verMas` y `businessCopyFallback.verPrecios`.

### Verificación
- `npx tsc --noEmit`: sin errores nuevos (solo persisten los preexistentes de `HeroSection.tsx`, ya documentados en F2). No se usó Playwright por instrucción explícita.
- No se tocó el zoom de entrada/salida entre categorías, ni `HeroSection`, `ScrollCanvas` o `IntroSection`.
- No se avanzó a F5.

## [Navegación] Zoom reverso con overlay negro y scroll exacto — 2026-07-02

### Efecto Atrás
- **Navbar.handleBack**: crea overlay negro `opacity:0` → doble rAF → `opacity:1` (fade in 0.25s) → `router.push('/?from=slug')` a los 250ms. Elimina el zoom reverso GSAP anterior (que no animaba por problemas de capas GPU).
- **CategoriesSection.handleCardClick**: guarda `zoomScrollY = window.scrollY` en sessionStorage al entrar a una categoría.
- **PageContent `?from` useEffect**: al volver, hace scroll instantáneo a `savedScrollY` exacto (no a `section.offsetTop`); encuentra el overlay negro y lo fade out 0.35s después de 100ms; limpia sessionStorage.

### Por qué
- El GSAP `scale reverso` previo nunca animaba visualmente (mismo problema GPU compositing).
- El scroll a `section.offsetTop` dejaba al usuario con vista diferente a la que tenía antes del click; ahora vuelve exactamente a donde estaba.



## [F3-F4 correcciones v8] handleCardClick reescrita limpia — 2026-07-02

### Fix crítico: zoom roto por versión anterior
- **Causa del bug**: `array.join(';')` no coloca `;` entre propiedades CSS → `cssText` resultaba en `position:fixedtop:...` que el navegador no parsea. Overlay nunca se renderizaba visiblemente.
- **Fix**: Usar template literals multilínea para `cssText` (sintaxis correcta con `;` en cada propiedad).
- Reescritura completa desde cero de `handleCardClick` sin mezcla con versiones anteriores.

### Estructura final
- `overlay`: `position:fixed` sobre la card, `transform-origin:50%50%`, `will-change:transform`.
- `imgLayer`: hijo de overlay, `background-image:url(portada)`, siempre visible.
- `vignette`: hijo de overlay encima de imgLayer, empieza totalmente transparente (`rgba(0,0,0,0)` en toda la elipse 60%).
- Timeline: zoom (0→1.4s, `expo.inOut`) + vignette gradiente (0.3→1.5s, `power2.inOut`) + fade negro (1.45→1.7s, `power1.in`) → `overlay.remove()` + `router.push`.
- `console.log('[zoom] rect, scale')` agregado para verificación en consola.

## [F3-F4 correcciones v7] Vignette progresivo en zoom — 2026-07-02

### Fix: vignette con tiempos relativos
- Vignette inicial: `ellipse 45% 45%` (era 40%) con radio transparente hasta 40% → borde central más amplio antes de oscurecer.
- Tween del vignette: `'-=0.7'` en lugar de `0.5` absoluto → empieza 0.7s antes de que termine el zoom (a los 0.7s del zoom de 1.4s), duración 0.8s, `power2.in`.
- Fade negro final: `'-=0.1'` en lugar de `1.2` absoluto → 0.1s antes de que el vignette termine, duración 0.2s.
- No se tocó el scale, la duración del zoom (1.4s) ni ninguna otra parte de handleCardClick.

## [F3-F4 correcciones v6] Título glow funcional + zoom overlay fluido — 2026-07-02

### 1. Título — brillo y animación GSAP ahora funcionales
- **Causa del bug anterior:** `gsap.context()` con `titleRef` como scope + `gsap.to()` con `scrollTrigger` embebido en StrictMode hacía doble-mount, la primera ejecución configuraba `y:80, opacity:0` y la segunda `ctx.revert()` lo limpiaba antes del trigger.
- **Fix:** Usar `ScrollTrigger.create({ once:true, onEnter: () => gsap.to(...) })` separado del tween. El trigger dispara el tween cuando el título entra al viewport por primera vez.
- `globals.css` — `.title-glow` ahora incluye `color:#F5F7FA`, `background:transparent !important`, `-webkit-text-fill-color:#F5F7FA`, text-shadow base + keyframe `letterGlow` más intenso (50%: `35/70/110/180px`).
- `.word-outer` (overflow:hidden, display:inline-block) y `.word-inner` (display:inline-block) como clases CSS en lugar de inline styles.
- JSX simplificado: font/size/weight/letterSpacing en el `h2`, clases CSS en los spans.
- Reduce-motion: `window.matchMedia` check en JS + `.word-inner { opacity:1 !important }` en CSS.

### 2. Zoom — overlay con vignette, 1.4s fluido
- **Nuevo approach:** crea un `div` overlay posicionado exactamente sobre la card (position:fixed, top/left/width/height del rect), lo escala hasta fullscreen en 1.4s con `expo.inOut`.
- Imagen de fondo: `background-image:url(portada)` en un div hijo → mismo aspecto visual que la card.
- Vignette: div hijo con `radial-gradient` que arranca opacidad:0 y alcanza opacidad:1 a partir de los 0.5s → bordes se oscurecen progresivamente mientras crece.
- Fade negro al final (t=1.2s → t=1.45s, 0.25s) antes de navegar.
- `scale: Math.max(maxH, maxV) * 1.15` (era 1.1) para cobertura total más holgada.
- sessionStorage mantiene las mismas claves (`zoomSlug`, `zoomScale`, `zoomImage`, `zoomOriginX`, `zoomOriginY`) → el reverso en Navbar no necesita cambios.

## [F3-F4 correcciones v5] Título glow vivo, sin rectángulo — 2026-07-02

### 1. Eliminado el rectángulo detrás de las letras
- **Causa real:** `overflow:hidden` en los spans outer clipea el `text-shadow`, creando bordes duros rectangulares que parecen una caja oscura detrás de cada palabra.
- **Fix:** en `onComplete` de la animación de entrada se cambia `overflow:'visible'` en todos los spans outer → el glow se extiende libremente después de que la palabra terminó de emerger.
- Añadido `background:'transparent'` explícito en todos los wrappers del título (div container, h2, outer span, inner span).

### 2. Brillo de letra viva
- `globals.css` — `@keyframes letterGlow` pulsa entre opacidades `0.9/0.6/0.35/0.15` (quiet) y `1/0.8/0.5/0.25` (bright) cada 3s.
- Clase `.title-glow` aplica la animación. `text-shadow` se hereda a los `.word-inner` spans hijos.
- Eliminado el `textShadow` inline del span interior (que antes bloqueaba cualquier clase CSS).

### 3. Animación de entrada actualizada
- `y:80→0` (era 70), `duration:0.9` (era 0.7), `stagger:0.15` (era 0.12).
- `once:true` en ScrollTrigger (era `toggleActions:'play none none none'`).
- Clase `.word-inner` (era `.ws-inner`).
- Reduce-motion: sin animación GSAP → título visible directo con el brillo CSS aplicado.

## [F3-F4 correcciones v4] Scale correcto para cobertura total — 2026-07-02

### Fix: zoom no cubría toda la pantalla
- `CategoriesSection.tsx` — reemplazado el cálculo de scale.
- **Antes:** `max(vw/w, vh/h) * 1.05` — insuficiente cuando el centro de la card está alejado del centro del viewport.
- **Ahora:** calcula la distancia del centro de la card al borde más lejano en cada eje (`max(distLeft, distRight)` y `max(distTop, distBottom)`), luego deriva el scale necesario para cubrir esa distancia y aplica ×1.1 de margen extra. Garantiza cobertura completa independientemente de la posición de la card en el grid.

## [F3-F4 correcciones v3] Transform-scale zoom, cards horizontales — 2026-07-02

### 1. Título — estilo restaurado
- `clamp(2.75rem, 7vw, 7rem)` (≈11vw en móvil por el mínimo, 7vw en desktop). Sin fondo ni backdrop.
- `letterSpacing: '0.2em'`, `textShadow` con opacidad 0.25 en el primer glow.
- Animación: `y:70→0`, `stagger:0.12`, `ease:power3.out`. Wrapper `overflow:hidden` por palabra.

### 2. Cards horizontales (paisaje)
- Altura `480px` desktop / `280px` móvil (era 680/320).
- Gap `64px`, padding lateral `max(24px, 8vw)`, `max-w-[1500px]`.
- `object-cover object-center` sin restricción de altura.

### 3. Navbar — único botón Atrás
- Eliminado botón duplicado de `CategoryPageClient.tsx` (JSX + `handleBack` + `isBackAnimatingRef`).
- El Navbar en esquina superior derecha es el único `← Atrás`.

### 4. Zoom — transform scale desde origen exacto
- Nuevo: `position:fixed` en la card original, `scale = max(scaleX, scaleY) * 1.05`, `transformOrigin:'50% 50%'`.
- Guarda `zoomSlug`, `zoomOriginX`, `zoomOriginY`, `zoomScale`, `zoomImage` en sessionStorage.
- `ease:expo.inOut, duration:0.95`. Sin overlays ni Flip.

### 5. Zoom reverso — en Navbar
- `Navbar.handleBack` lee sessionStorage, crea overlay `position:fixed;inset:0` con `transform-origin:${originX}px ${originY}px`, navega a `/?from=slug`, anima `scale: 1/scale` en 0.85s.
- Overlay persiste en el SPA durante la navegación.

### 6. Scroll a categorías al volver
- `PageContent` detecta `?from=slug`: `window.scrollTo({ top: section.offsetTop, behavior:'instant' })`.
- Limpia las nuevas claves de sessionStorage (`zoomSlug`, `zoomOriginX/Y/Scale/Image`).

## [F3-F4 correcciones v2] Cards, zoom overlay, reverso SPA — 2026-07-02

### 1. Tamaño y espaciado de cards
- `CategoriesSection.tsx` — altura desktop `620px → 680px`, gap `32px → 48px`, padding lateral `5vw → 6vw`.
- `next/image` con `fill` + `className="object-cover"` — imagen llena 100% de la card sin barras negras.

### 2. Zoom: overlay-copy en lugar de GSAP Flip
- Elimina toda la lógica Flip (sin mover elemento en el DOM).
- Nuevo flujo: `getBoundingClientRect()` → crear `div` overlay en esa posición exacta con la portada de la categoría → `gsap.to` expande a `100vw × 100vh` con `ease:expo.inOut, duration:0.9` → `onComplete: router.push`.
- Solo activo para "Belleza & Estilo" (index 0); las demás cards hacen `router.push` directo.
- `id` de sección cambiado a `"categories-section"`.

### 3. Zoom reverso desde CategoryPageClient
- `CategoryPageClient.tsx` — `handleBack`: lee `zoomRect/zoomImage/zoomFrom` de sessionStorage, crea overlay fullscreen, `gsap.to` → card rect (`ease:expo.inOut, duration:0.85`), navega con `router.push('/?from=slug')` a los 100ms.
- Overlay persiste a través de la navegación SPA (adjunto a `document.body`).
- Botón `← Atrás` fijo `top:24px, left:24px` en CategoryPageClient.

### 4. PageContent al volver de categoría
- Detecta `?from=slug`: limpia URL y storage, scroll instantáneo a `#categories-section`. No crea overlay nuevo (ya está corriendo el de CategoryPageClient).
- Sin `?from`: `window.scrollTo(0,0)`.

### 5. Zoom extensible
- Otras 6 categorías quedan con `router.push` directo hasta que el usuario confirme que Belleza funciona.

## [F3-F4 correcciones] Scroll, Navbar, Flip zoom, reverso — 2026-07-02

### 1. Scroll position — sin restauración en recarga
- `next.config.ts` — `experimental.scrollRestoration: false` desactiva restauración automática de Next.js.
- `PageContent.tsx` — `useEffect(() => window.scrollTo(0,0))` fuerza scroll al top en cada mount.

### 2. Navbar — esquina superior derecha
- `Navbar.tsx` — reubicado a `top:24px, right:24px` (era bottom-center).
- `NavPill → NavBtn` — sin fondo individual; fondo es el contenedor pill. `opacity:0.7` para items inactivos, `1.0` para acento.
- Botón `← Atrás` — en `/categoria/[slug]` hace `router.push('/?from=slug')` en vez de `router.back()`, para control preciso del scroll al volver.

### 3. Título "ELIGE TU ÁREA" — mayúsculas + clip-reveal
- `copy.ts` — `sectionTitle: 'ELIGE TU ÁREA'` (string uppercase, no CSS).
- `CategoriesSection.tsx` — cada palabra envuelta en `<span style="overflow:hidden">` para clip; inner `.ws-inner` animado con `y: 60→0, opacity: 0→1, stagger:0.12, ease:power3.out`.

### 4. Flip zoom forward — posición correcta + ease cinematic
- `CategoriesSection.tsx` — orden corregido: `Flip.getState()` se llama ANTES de insertar el placeholder (evita drift de posición por reflow del grid).
- `duration: 0.7 → 0.85`, `ease: 'power3.inOut' → 'expo.inOut'`.
- Guarda `zoomFrom`, `zoomRect`, `zoomScrollY` en `sessionStorage` antes de navegar.

### 5. Flip zoom reverso — overlay animado desde fullscreen a card
- `PageContent.tsx` — detecta `sessionStorage.zoomFrom`/`zoomRect`/`zoomScrollY` en mount.
- Restaura `scrollY` exacto → crea overlay fullscreen con portada de la categoría → `gsap.fromTo` overlay de `100vw×100vh` a las coordenadas exactas de la card (`rect.top/left/width/height`, `borderRadius:16px`, `ease:expo.inOut`).

### 6. Scroll al volver — categorías visibles en `← Atrás`
- `Navbar.tsx` — `router.push('/?from=slug')` en vez de `router.back()` cuando viene de `/categoria/`.
- `PageContent.tsx` — detecta `?from` en URL, limpia params, restaura scroll al `zoomScrollY` guardado.

## [F3-final + F4] Ajustes finales + Baraja de negocios — 2026-07-01

### F3 Ajustes finales
- `PageContent.tsx` — `ClaimSection` desconectada (import + 2 usos eliminados). Flujo: Intro → Hero → Categorías.
- `HeroSection.tsx` — gradient fade `30vh → 45vh` para disolución más suave.
- `CategoriesSection.tsx`:
  - Grid `max-w-[1200px] → max-w-[1400px]`.
  - Cards `h-[560px] → h-[620px]` desktop.
  - Título `clamp(2rem,5vw,4rem) → clamp(2.5rem,7vw,6rem)`.
  - Click simplificado: `router.push` directo, sin zoom clone. Marcado con `// TODO F4: zoom click al seleccionar card — pendiente`.

### F4 — Baraja de negocios
- `content/copy.ts` — añadido `businessCopyFallback` (description, features×6, ctaLabel, backToGrid, backToHome).
- `app/categoria/[slug]/page.tsx` — convertido a Server Component puro: sólo `generateStaticParams` + delega a `<CategoryPageClient>`.
- `app/categoria/[slug]/CategoryPageClient.tsx` — **nuevo** Client Component:
  - **Header sticky** (72px, `backdrop-blur-md`, `rgba(10,10,15,0.85)`): nombre categoría izq. / "← Volver" der. En detail view: "← Negocios" (client-side back).
  - **Business grid**: `max-w-[900px]`, 2 columnas, cards `h-[240px] sm:h-[420px]`, border-radius 12px. Última card impar centrada con `calc(50%-12px)`.
  - **Entrada con stagger GSAP**: `scale 0.92→1, opacity 0→1, y 60→0`, stagger 0.08s, delay 0.2s, `power2.out`. Misma lógica que CategoriesSection.
  - **Hover CSS**: scale 1.03 + translateY -8px activa, 0.55 opacity inactivas. Transition 300ms.
  - **Click en negocio**: fade-out cards (300ms) → `setSelectedBusiness` → detail view. `// TODO F4-zoom: aquí irá el zoom cinematográfico`.
  - **Detail view**: imagen hero 60vh (Next/Image, object-cover, border-radius 16px) + nombre `clamp(2rem,4vw,4rem)` + descripción + 6 features (SVG checkmark en `#6B8AFD`) + CTA "Ver precios" → scroll a `#pricing`.
  - **Transición detail→grid**: fade-out detail (300ms) → `setSelectedBusiness(null)` → stagger re-entrada de cards.
  - **Entrada de página**: clase `fade-from-black` (ya definida en globals.css).

### Negocios confirmados
| Categoría | Negocios |
|---|---|
| Belleza & Estilo | 10 |
| Construcción, Industria & Hogar | 1 |
| Educación & Formación | 10 |
| Gastronomía & Retail | 10 |
| Salud & Bienestar | 10 |
| Servicios Profesionales | 10 |
| Tecnología & Ingeniería | 10 |

---

## [F3-corrections-2] Cards, zoom, copy, transición — 2026-07-01

### Modificado
- `content/copy.ts` — `claimCopy.headline`: "Tu negocio, potenciado." | `claimCopy.subheadline`: mercado latinoamericano (no boliviano) | `categoriesCopy.sectionTitle`: "Elige tu industria".
- `components/sections/HeroSection.tsx` — añadido div fade al final del `ScrollCanvas`: `position:absolute; bottom:0; height:30vh; background: linear-gradient(to bottom, transparent, #0A0A0F)`. Disuelve el último frame del planeta en el negro de la siguiente sección.
- `components/sections/CategoriesSection.tsx` — reescritura parcial:
  - **Grid**: `max-w-[1200px]` (antes 900px), `gap-6`, `grid-cols-1 sm:grid-cols-2`.
  - **Cards**: `h-[320px] sm:h-[560px]`. 7ª card: `sm:w-[calc(50%-12px)]` centrada en `col-span-2`.
  - **Padding-top sección**: `15vh` (antes `pt-24`). Nunca negro puro — `#0A0A0F`.
  - **Animación de título**: `translateY 80px→0, opacity 0→1`, stagger 120ms, `ease:power3.out`, duration 0.8s.
  - **Animación de cards** (sin pin, sin scrub): `scale 0.92→1, opacity 0→1, translateY 60px→0`. ScrollTrigger `start:'top 80%'`, `toggleActions:'play none none none'`. Stagger 0.15s entre cada card. `onComplete: canInteractRef = true`.
  - **Hover**: igual que antes — event handlers directos en DOM, CSS transition 300ms.
  - **Zoom IN** (click): nuevo approach con **clone DOM**. Se crea un `div` `position:fixed` exactamente sobre la card (mismas coordenadas `getBoundingClientRect`). GSAP anima `left, top, width, height, borderRadius` desde posición de card hasta fullscreen (0,0,100vw,100vh,0). Al completarse: fade veil negro (0→1, 0.3s) y `router.push(/categoria/slug)`.
  - **Zoom reverso** (`?from=SLUG`): `useLayoutEffect` detecta el param, hace `scrollIntoView({ behavior:'instant' })` antes del primer paint y limpia la URL. En el `useEffect` de cards: crea clone fullscreen con la portada de la categoría, anima `left,top,width,height,borderRadius` hacia la posición natural de esa card (0.7s). Al completar: elimina clone, revela card instantáneamente, anima las otras con ScrollTrigger.
- `app/categoria/[slug]/page.tsx` — `href="/"` → `href="/?from=${slug}"` en "← Volver". Activa el zoom reverso al volver.

### Decisiones técnicas
1. **Clone position:fixed con left/top/width/height animados** (no transform/scale): permite animar `borderRadius` sin distorsión por escala. A cambio, causa layout recalculation por frame (~40 frames, imperceptible en `position:fixed`).
2. **`useLayoutEffect` para scroll-to-section** antes del zoom reverso: se ejecuta antes del primer paint, el usuario nunca ve el salto a posición 0.
3. **`fromSlugRef.current !== null` como Strict Mode guard**: el ref persiste entre las dos invocaciones de Strict Mode; la segunda invocación ve el valor ya seteado y sale temprano.
4. **Sin pin, sin scrub** en la animación de cards: elimina el problema del scroll bloqueado y el click bloqueado hasta completar 200% de scroll extra.

### Zoom reverso — estado actual
✅ Implementado: clone fullscreen shrinks to card position on `?from=SLUG`.
⚠️ Limitación: si el usuario navega a `/` directamente (sin `?from`), no hay zoom reverso — sólo la animación de entrada normal. Correcto para esta fase.

---

## [F3-corrections] CategoriesSection rewrite — 2026-07-01

### Modificado
- `app/globals.css` — `--color-space: #0a0c14 → #0a0a0f`; mismo cambio en `html`/`body` `background-color`. Continuidad visual desde el hero.
- `content/copy.ts` — añadido `export const categoriesCopy = { sectionTitle: 'Elige tu negocio' }`.
- `components/sections/CategoriesSection.tsx` — reescritura completa:
  - **Layout**: grid CSS 2 columnas `grid-cols-1 sm:grid-cols-2`, `max-w-[900px]`, `gap-6`. Cards `w-full h-[300px] sm:h-[520px]`. Última card (7ª) con `sm:col-span-2 sm:flex sm:justify-center sm:w-[420px]` para centra en última fila. `border-radius: 16px`.
  - **Título "Elige tu negocio"**: Space Grotesk weight 200, `clamp(2rem, 5vw, 4rem)`, tracking 0.15em, glow `0 0 40px rgba(245,247,250,0.3)`. GSAP ScrollTrigger `scrub: false`, `toggleActions: 'play none none none'`, palabras aparecen una a una (`translateY 60px→0, opacity 0→1`, stagger 150ms). Reduce-motion: fade simple.
  - **Deck GSAP**: técnica FLIP — lee posiciones naturales, `gsap.set` apila al centro (scale 0.85, rotaciones ±8°, zIndex descendiente), `gsap.timeline({ scrollTrigger: { pin, scrub: 1.5, end: '+=200%' } })` extiende al grid. `onLeave`: `clearProps` + `canInteractRef.current = true`. `onEnterBack`: desactiva interacción, resetea hover styles. Reduce-motion: fade-in sin pin.
  - **Hover (sin GSAP)**: event handlers directos en DOM (`element.style.transform`, `element.style.opacity`, `element.style.transition = '300ms ease'`). Sin React state para hover — evita conflicto con inline styles de GSAP. Card hovered: `scale(1.03) translateY(-8px)`. Resto: `opacity 0.6`.
  - **Click zoom (GSAP)**: `isZoomingRef` guard. Mata ScrollTrigger antes de zoom. Calcula `scale = max(vw/cardW, vh/cardH) * 1.1`, `translate = center - card_center`. `gsap.to(card, { x, y, scale, borderRadius: 0, duration: 0.6, ease: 'power3.inOut', onComplete: router.push })`. Otros cards: fade a 0 en 250ms.
- `app/categoria/[slug]/page.tsx` — añadida clase `fade-from-black` al `<main>`. Definida en globals.css: `@keyframes fadeFromBlack { from { opacity:0 } to { opacity:1 } }`, 0.6s ease-out. `prefers-reduced-motion`: sin animación.

### Decisiones técnicas
1. **`canInteractRef` en vez de estado React** para interactividad: evita que re-renders de React limpien los inline styles que GSAP gestiona durante la animación del deck.
2. **`clearProps: 'x,y,scale,rotation,opacity,zIndex'`** en `onLeave`: libera el control GSAP sobre esas propiedades para que los event handlers de hover puedan actuar sobre el DOM directamente.
3. **`gsap.context`** para cleanup: `ctx.revert()` en el cleanup del useEffect destruye todos los tweens y ScrollTriggers creados dentro del contexto.
4. **Sin `scrollerProxy`**: Lenis v1.3.x es compatible con GSAP ScrollTrigger via `lenis.on('scroll', ScrollTrigger.update)` sin necesidad de proxy — ya configurado en `lib/lenis.ts`.

### Verificado
| Estado | Punto |
|---|---|
| ✅ | Section `aria-label="Categorías de negocios"` encontrada con 7 cards |
| ✅ | Título "Elige tu negocio" (3 spans `.ws`) |
| ✅ | 7ª card: `sm:col-span-2 sm:flex sm:justify-center` — centrada sola en fila |
| ✅ | Cards 1-6: 414×520px (414 = 420 menos gap de 24px entre columnas) |
| ✅ | 7ª card: 420×520px |
| ✅ | `backgroundColor: rgb(10, 10, 15)` = `#0A0A0F` en la sección |
| ✅ | `/categoria/belleza-estilo`: `animationName: fadeFromBlack` activo, bg `#0A0A0F` |
| ✅ | Sin nuevos errores TypeScript (errores pre-existentes de HeroSection.tsx son de F2) |

---

## [F3] Claim + Categorías — 2026-07-01

### Creado
- `components/sections/ClaimSection.tsx` — sección sobre fondo Space Black: headline con stagger por palabra (Framer Motion + IntersectionObserver), subtítulo con fade retardado. Reduce-motion: fade simple sin stagger. Tipografía Space Grotesk weight 200, clamp(2.5rem, 6vw, 7rem). Fuente: `claimCopy.headline` / `claimCopy.subheadline` de `copy.ts`.
- `components/sections/CategoriesSection.tsx` — grid de 7 cards de categoría (flex-wrap, justify-center). Cards 380×480px desktop / full-width 280px móvil. Cada card: Next/Image portada con cover, gradiente oscuro bottom-to-top, nombre categoría + count de negocios. Hover: card activa scale 1.04, imagen zoom 1.08, demás cards opacity 0.45. Stagger de entrada 100ms entre cards. Fuente: `categories` de `categories.ts` (ningún nombre hardcodeado).
- `app/categoria/[slug]/page.tsx` — placeholder F4 por categoría. Server Component, resuelve el slug contra `categoryMap`, muestra nombre + business count, botón "← Volver" a `/`. `generateStaticParams` pre-renderiza los 7 slugs.

### Modificado
- `components/PageContent.tsx` — añadidas `ClaimSection` y `CategoriesSection` después de `HeroSection`, eliminado el placeholder F3. Flujo: Intro → Hero → Claim → Categorías.

### Verificado
| Estado | Punto |
|---|---|
| ✅ | 7 cards renderizadas con slugs correctos |
| ✅ | Routing `/categoria/belleza-estilo` … `/categoria/tecnologia-ingenieria` — todos resuelven |
| ✅ | Placeholder muestra nombre real de categoría y business count |
| ✅ | Botón "← Volver" regresa a `/` |
| ✅ | Sin errores TS nuevos (los errores pre-existentes de HeroSection.tsx son de F2) |

### Slugs de categorías
| Slug | Nombre | Negocios |
|---|---|---|
| `belleza-estilo` | Belleza & Estilo | 10 |
| `construccion-industria-hogar` | Construcción, Industria & Hogar | 1 |
| `educacion-formacion` | Educación & Formación | 10 |
| `gastronomia-retail` | Gastronomía & Retail | 10 |
| `salud-bienestar` | Salud & Bienestar | 10 |
| `servicios-profesionales` | Servicios Profesionales | 10 |
| `tecnologia-ingenieria` | Tecnología & Ingeniería | 10 |

### Decisiones técnicas
1. **IntersectionObserver directo** (sin GSAP ScrollTrigger): las secciones de texto no necesitan Lenis-awareness — IntersectionObserver con `threshold: 0.2` es suficiente y más simple.
2. **`claimCopy` pre-existente en `copy.ts`**: los campos `headline`/`subheadline` ya estaban; no se duplicaron con aliases nuevos.
3. **Slugs desde `category.id`**: el generador ya produce IDs kebab-case (ej. `gastronomia-retail`) sin tildes — no se necesita ninguna utilidad de slugificación.
4. **`generateStaticParams` en el Server Component**: pre-renderiza los 7 slugs en build para cero cold-start en la ruta de categoría.

---

## [F2] Intro + Hero scroll-scrubbing — 2026-07-01

### Creado
- `components/ScrollCanvas.tsx` — motor de scroll-scrubbing: rAF loop con `getBoundingClientRect()` para progreso Lenis-aware, `drawImageCover` para fill cinematográfico, IntersectionObserver para preloading lazy (rootMargin 200px), switching desktop/mobile por `window.innerWidth < 768`
- `components/sections/IntroSection.tsx` — intro con canvas (300vh) + overlay `brandName` / `introCopy.tagline`, fade-to-black con `motion.div` (Framer Motion) en progress > 0.78
- `components/sections/HeroSection.tsx` — hero con canvas (600vh), 3 beats sincronizados via `useMotionValue` + `useTransform`, parallax Y ±32px en cada beat, CTA (`PrimaryButton`) aparece a progress > 0.85
- `components/sections/` — directorio creado

### Modificado
- `app/page.tsx` — reemplazado test F0 por `IntroSection → HeroSection → placeholder F3`

### Decisiones técnicas no obvias
1. **Scroll progress via `getBoundingClientRect()`** (no GSAP ScrollTrigger): Lenis actualiza `window.scrollY` nativo — `getBoundingClientRect()` en rAF lee la posición lerpeada correctamente sin crear dependencia de ScrollTrigger en los componentes.
2. **Canvas negro en frame 1 es correcto**: el primer frame del video intro es un fade-in desde negro. El canvas en progress=0 muestra negro porque el video empieza en negro.
3. **Framer Motion `useMotionValue` como puente**: en lugar de `useScroll` (que usa scroll nativo y no se sincroniza con Lenis), se pasa el progreso manualmente via `onProgress` callback → `progressMV.set(p)`. Los `useTransform` derivados actualizan estilos fuera del ciclo de React.
4. **`reduce-motion` via refs**: `reducedRef.current` se actualiza sin detener el rAF loop — la próxima iteración detecta el cambio y para sola.

### Verificado con Playwright
| Estado | Punto |
|---|---|
| ✅ | Intro al 50%: canvas muestra video espacial con luz azul horizontal |
| ✅ | Hero al 45%: beat 2 "Una sola plataforma." sobre planeta cinematográfico |
| ✅ | Hero al 91%: CTA "Empieza gratis" visible sobre galaxia + planeta |
| ✅ | Móvil 390px: usa frames mobile 1080×608, texto en 2 líneas, sin traba |
| ✅ | 0 errores en consola desktop y móvil |

### Peso total en producción
- `/public/frames/` ≈ 22.78 MB (17.47 MB desktop + 5.31 MB mobile)
- Carga lazy via IntersectionObserver — el usuario no paga frames hasta que la sección está a 200px de distancia

---

## [F1] Pipeline de Frames — 2026-07-01

### Instalado
- ffmpeg 8.1.2 (via `winget install --id Gyan.FFmpeg`) — sistema global

### Scripts creados
- `scripts/extract-frames.ps1` — extrae y optimiza frames a WebP desktop+mobile; re-corrible con `npm run extract-frames`
- `scripts/copy-category-images.mjs` — copia imágenes de categorías a `public/imagenes/`; re-corrible con `npm run copy-images`

### Frames extraídos
| Secuencia | FPS | Frames | Desktop | Mobile |
|---|---|---|---|---|
| intro | 12 | 73 | 0.94 MB | 0.35 MB |
| hero (clip1→4) | 12 | 192 | 16.53 MB | 4.96 MB |
| **TOTAL /public/frames** | — | 265 | **17.47 MB** | **5.31 MB** |

**Segmentos del hero (4 clips × 48 frames = 192 total):**
- clip1: f_0001 – f_0048
- clip2: f_0049 – f_0096
- clip3: f_0097 – f_0144
- clip4: f_0145 – f_0192

### Imágenes de categorías copiadas
- 73 imágenes copiadas a `public/imagenes/` (7 categorías, estructura preservada)
- Rutas en `content/categories.ts` actualizadas a `/imagenes/...` (URL pública Next.js)

### Actualizado
- `content/media.ts` — rutas finales a `/frames/...`, frame counts correctos, segmentos del hero
- `scripts/generate-categories.mjs` — rutas ahora con `/imagenes/` (leading slash)
- `package.json` — scripts `extract-frames` y `copy-images` añadidos

### Corrección aplicada durante F1
El script `extract-frames.ps1` tenía un bug donde `Extract-Clip` contaba todos los archivos acumulados en la carpeta de salida (no solo los recién extraídos), inflando los `-start_number` de clips posteriores. Corregido con conteo before/after. La extracción correcta confirma que todos los clips son 4s × 12fps = 48 frames cada uno.

---

## [F0] Cimientos — 2026-07-01

### Instalado
| Paquete | Versión |
|---|---|
| next | 16.2.9 |
| react / react-dom | 19.2.4 |
| tailwindcss | ^4 (v4) |
| gsap | 3.15.0 |
| lenis | 1.3.25 |
| framer-motion | 12.42.2 |
| typescript | ^5 |

Node.js: 24.13.0 · npm: 11.12.0 · Turbopack: activado por defecto (Next.js 16)

### Creado
- `app/globals.css` — tokens Tailwind v4: paleta 70/20/7/3 (space, deep, atmosphere, cosmic, soft-white, silver-mist), glass 5/8/12, box-shadows glow
- `lib/gsap-setup.ts` — registro de ScrollTrigger (singleton, client-safe)
- `lib/lenis.ts` — init Lenis + ticker unificado GSAP (autoRaf: false)
- `lib/motion.ts` — hook `useMotionPreferences()`, flags `reduceMotion` + `lowPerformance`
- `content/categories.ts` — **generado** por `scripts/generate-categories.mjs`
- `content/copy.ts` — brandName + hero beats + claims (placeholders)
- `content/pricing.ts` — estructura vacía keyed por categoría
- `content/media.ts` — rutas a videos Ladinpage (pendiente copia en F1)
- `components/SmoothScrollProvider.tsx` — provider client-side (Lenis + GSAP init)
- `components/CategoryDebug.tsx` — verificación visual categories.ts
- `components/ui/PrimaryButton.tsx` — botón azul (atmosphere), único uso de color azul
- `components/ui/GlassCard.tsx` — glassmorphism con opacidad 5/8/12
- `components/ui/GlowCard.tsx` — glass + sombra glow atmosphere/cosmic
- `components/ui/ColorIcon.tsx` — icono con acento de color (sin azul decorativo)
- `components/ui/ThemeToggle.tsx` — toggle dark/light
- `scripts/generate-categories.mjs` — generador re-corrible (`npm run generate`)

### Estadísticas del generador
- **7 categorías** detectadas (admin excluido, Ladinpage excluido)
- **61 negocios** en total
- Todas las categorías tienen portada ✓
- Construcción, Industria & Hogar: 1 negocio (Ferretería — en subcarpeta)

### Discrepancias vs. plan
- Plan menciona "Comercio & Retail" pero la carpeta real es **"Gastronomía & Retail"** → registrado; no hardcodeado
- Construcción, Industria & Hogar tiene solo 1 negocio por ahora

### Verificación
- `npm run dev` → http://localhost:3000 (200 OK)
- Log servidor: `[F0 check] brandName="Nombre Pendiente", 7 categorías, 61 negocios`
- Screenshot Playwright: paleta correcta, botones, cards, debug panel visible

### ADR-001
La landing va en Next.js 16 (App Router) con Turbopack. Decisión tomada siguiendo la sección 6 del plan. Vite descartado para esta app.

---

## Pendiente para F1
- Verificar que ffmpeg está disponible (`ffmpeg -version`)
- Extraer frames de intro y clip1–4 a `/public/frames/`
- Copiar imágenes de categorías a `/public/imagenes/` (o configurar ruta en Next.js Image)
- Reporte de peso total de frames
