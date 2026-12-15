# ROADMAP MAESTRO — PLATAFORMA SAAS MULTI-EMPRESA
## De landing page a plataforma completa: cuentas, pagos, distribución de software, IA, admin

> **Este documento es la hoja de ruta para Claude Code de aquí en adelante.**
> Organiza todo el trabajo restante en **BLOQUES** (grandes etapas del producto)
> y cada bloque en **FASES** (unidades de trabajo ejecutables una por una,
> igual que veníamos haciendo con la landing).
>
> **No se ejecuta todo de una vez.** Se cierra un bloque completo, se prueba,
> se corrige, y recién se abre el siguiente. Dentro de un bloque, las fases
> son secuenciales salvo que se indique lo contrario.
>
> Documento hermano: `LANDING_BUILD_PLAN.md` (F0–F7, ya completado hasta F5,
> F6 en progreso). Este documento **continúa** donde ese termina.

---

## 0. MAPA GENERAL DE BLOQUES

| Bloque | Nombre | Qué resuelve |
|---|---|---|
| **B0** | Landing (ya en marcha) | F0–F7 del documento hermano. Cierra con la landing pública lista. |
| **B1** | Cuentas, Precios y Pagos | Login, dos categorías de precios (Empresas/Personal), formulario de venta, pago QR real, entrega del producto (web o descarga .exe), bloque de IA en la página de precios. |
| **B2** | Pulido y 3D | Interfaz refinada, animaciones 3D responsivas, rendimiento, mejor diseño visual general. |
| **B3** | Integración con el Admin | Conectar la landing/cuentas con el panel de control interno que ya existe parcialmente. |
| **B4** | Seguridad y Base de Datos | Hardening de nivel bancario, revisión final. |
| **B5** | Lanzamiento | Deploy a servidor real, dominio, monitoreo. |
| **B6+** | Futuro (no ejecutar aún) | IA de voz (Jarvis), IA que lee fotos/documentos, apps desktop, menú digital 3D, más verticales de IA. Se detalla al final como *backlog*, no como fases activas. |

**Regla de oro:** no se toca B2 hasta que B1 esté cerrado y probado. No se toca
B3 hasta que B2 esté cerrado. Así sucesivamente. Esto evita que Claude Code
mezcle capas de trabajo a medio terminar (que es justo lo que generó los
bugs de timing en la landing).

---

## BLOQUE B1 — CUENTAS, PRECIOS Y PAGOS

### Objetivo del bloque
Que un visitante pueda: elegir su categoría (Empresa o Personal) → elegir su
negocio → ver precios reales → pagar con QR boliviano → recibir su producto
(acceso web con dominio propio, o descarga del .exe) → y que su cuenta original
(login con Google) sea la puerta de entrada permanente a lo que compró.

### B1-F1 — Autenticación (Login con Google)
- Integrar NextAuth (Auth.js) con proveedor Google OAuth.
- Al iniciar sesión por primera vez: se crea el registro del usuario
  (nombre, email, foto) en la base de datos — **sin plan asignado todavía**.
- Si el usuario YA tiene una compra activa: el login lo lleva **directo**
  a su negocio (si es producto web) o a su panel de descargas (si es .exe).
- Si el usuario NO tiene compra: el login lo lleva a la vista de
  "Mi cuenta" mostrando qué compró (nada aún) y un CTA para explorar categorías.
- Botón "Iniciar sesión" reemplaza el placeholder en el Navbar flotante
  (recordar: ya existe un botón ahí, ver `LANDING_BUILD_PLAN.md`).
- Diseño del botón: estilo pill como el de la imagen de referencia que
  compartió Erick ("SUBSCRIBE" con fondo blanco) — adaptado a la paleta
  de la landing (fondo Soft White, texto Space Black, icono de flecha).

### B1-F2 — Dos categorías de pricing: Empresas vs Personal
Hasta ahora `pricing.ts` tenía una sola estructura. Se expande a dos ramas:

```
content/pricing.ts
├── empresas: { ... planes que ya definimos (F5) ... }
└── personal: { ... planes nuevos para negocios independientes ... }
```

**Rama EMPRESAS** (lo que ya existe, con la estructura de 3 opciones
reformulada según lo que pidió Erick):
1. **Plan Web** — desde Bs. 150/mes. Incluye el sistema completo funcionando
   en la nube, con dominio/subdominio propio.
2. **Plan IA** — agentes de IA propios conectados por API, con créditos de
   uso incluidos (se consumen y se recargan).
3. **Soporte y WhatsApp Business** — ayuda a configurar WhatsApp Business
   API para que el negocio controle sus automatizaciones desde el celular.
4. **Plan Programa (compra única)** — desde Bs. 3000. El sistema se entrega
   como ejecutable (.exe) para instalar en su propia computadora, sin
   depender de la nube. Incluye video tutorial paso a paso de instalación
   y configuración.

**Rama PERSONAL** (nueva — para profesionales independientes):
Ejemplos de rubros a listar (Erick pidió pensar cuáles): entrenador
personal, nutricionista independiente, asesor de imagen freelance,
fotógrafo, community manager, contador independiente, profesor particular,
masajista/terapeuta, DJ/eventos, uñas/cejas a domicilio. Precios más bajos
que el plan Empresa — pensados para una sola persona gestionando su agenda,
clientes y cobros, no un equipo completo.

**Ambas ramas**, al fondo de la página de precios, tienen la sección de IA
(ver B1-F5) — Erick pidió explícitamente que el bloque de IA vaya **debajo**
de los planes, no arriba.

### B1-F3 — Flujo de compra: dos entradas posibles
Hay dos caminos para llegar a comprar, y ambos deben funcionar:

**Camino A — Explorando (como ya existe):**
Categorías → Negocio → "Ver precios" → Precios de ESA categoría/negocio
→ Selecciona plan → Checkout.

**Camino B — Directo a precios:**
Si el usuario entra directo a la sección de precios (desde el CTA final
de la landing, por ejemplo) sin haber elegido categoría/negocio antes,
debe aparecer un **formulario corto** antes de mostrar los planes:
- "¿A qué te dedicas?" — select con las categorías reales (de `categories.ts`)
- "¿Es para tu empresa o para ti como profesional independiente?"
  (Empresa / Personal)
- Este formulario es **obligatorio** en este camino (a diferencia del
  formulario de contacto de B1-F6, que es opcional) porque sin saber el
  rubro no se puede mostrar el pricing correcto.
- Al enviarlo, lleva a los precios correspondientes a esa categoría/negocio.

### B1-F4 — Checkout y pago QR (BNB / OpenBCB)
Investigación confirmada (julio 2026): en Bolivia hay dos rutas reales
para generar QR dinámico de cobro:
1. **BNBCommerce API** — API del Banco Nacional de Bolivia, con soporte
   para desarrolladores, generación de QR por venta, reportes y gestión
   de sucursales. Requiere cuenta comercial con BNB.
2. **OpenBCB** — herramienta gratuita del Banco Central de Bolivia
   (lanzada octubre 2025), con generación de QR estandarizado
   interoperable con TODOS los bancos, consulta de estado en tiempo
   real y notificación automática de pago. Sin costo.

**Decisión a validar con Erick antes de implementar:** dado que OpenBCB
es gratuito e interoperable con cualquier banco (no solo BNB), puede ser
la opción más flexible para empezar. BNBCommerce puede ser mejor si
Erick ya tiene o planea tener cuenta comercial específicamente en BNB.
Esto se confirma en una fase de investigación previa a la implementación,
no se asume.

**Flujo de checkout (independiente de cuál API se use):**
1. Usuario selecciona plan → pantalla de checkout.
2. Formulario de datos: nombre, NIT/CI (para factura si aplica), email,
   teléfono, nombre del negocio.
3. Se genera un QR dinámico con el monto exacto de esa compra.
4. El usuario paga desde su app bancaria.
5. El sistema recibe notificación automática de pago (webhook de la API).
6. Al confirmarse: se activa la cuenta con el plan comprado.
7. Pantalla de éxito con los siguientes pasos según el tipo de plan
   (ver B1-F5 y B1-F6 más abajo).

**Seguridad del pago:** nunca se maneja el dinero directamente en el
frontend — el flujo es: frontend pide QR al backend → backend llama a
la API bancaria → backend recibe webhook de confirmación → backend
activa el plan. El frontend solo muestra estado ("pendiente" /
"confirmado"), nunca procesa el pago él mismo.

### B1-F5 — Entrega del producto según el tipo de plan
**Si compró Plan Web:**
- Se le asigna un subdominio (ej. `nombrenegocio.laplataforma.com`) o,
  si corresponde, dominio propio.
- Su cuenta (login de Google) queda vinculada a ese negocio.
- La próxima vez que inicie sesión, entra **directo** a trabajar en su
  sistema — no vuelve a ver la landing.

**Si compró Plan Programa (.exe):**
- Pantalla de descarga con el instalador.
- Video tutorial embebido: paso a paso de instalación y configuración
  (esto reutiliza la lógica de producción de video que ya usamos en
  Higgsfield, pero como screen recording real, no cinematográfico).
- Su cuenta guarda el registro de qué programa compró, versión, fecha,
  para soporte futuro.

**Si compró créditos de IA:**
- Panel simple mostrando créditos disponibles, consumo, y opción de
  recargar. Los agentes de IA se conectan por API (como ya está definido
  en el proyecto FORJA — reutilizar esa arquitectura de agentes donde
  aplique).

### B1-F6 — Contacto para modificaciones o desarrollo a medida
Debajo del pricing (o accesible desde ahí), dos CTAs claramente diferenciados:

1. **"¿Quieres modificar o mejorar este programa?"** — el cliente ya
   compró algo pero quiere cambios. Lleva a un formulario corto
   (opcional, puede saltarse) + número de WhatsApp de contacto directo.
2. **"¿Quieres un programa 100% personalizado?"** — desde cero, sin
   partir de un plan existente. Mismo patrón: formulario opcional +
   WhatsApp directo.

Ambos casos se marcan internamente como **prioridad máxima** en el
sistema de gestión de leads (esto es un campo/etiqueta en la base de
datos, no necesita UI especial todavía — se conecta con el admin en B3).

### B1-F7 — Bloqueo de cuentas por falta de pago (suscripciones)
Para los planes web (recurrentes, no la compra única del .exe):
- Sistema de recordatorio: notificación (email + WhatsApp si está
  configurado) unos días antes del vencimiento.
- Si no se paga: la cuenta entra en estado "suspendido" — el usuario
  puede iniciar sesión pero ve una pantalla de "renovar tu plan" en
  vez de su sistema, con el QR de pago listo para regularizar.
- No se borran datos al suspender — se preservan hasta que el cliente
  decida cancelar definitivamente (esto también es un acuerdo tipo
  "términos de servicio" a redactar, similar a cómo las empresas de
  hosting manejan la suspensión por impago).

### B1-F8 — Verificación completa del bloque
Antes de pasar a B2:
- Flujo completo probado: login → explorar → comprar (QR de prueba/sandbox)
  → recibir acceso → simular vencimiento → ver bloqueo → renovar.
- Ambas ramas de pricing (Empresas y Personal) revisadas.
- Los dos caminos de compra (A y B) probados.
- Formularios de contacto (modificación / personalizado) probados.

---

## BLOQUE B2 — PULIDO E INTERFAZ 3D

> No se abre hasta que B1 esté cerrado y aprobado por Erick.

### Objetivo del bloque
Elevar el nivel visual de todo lo construido: mejores animaciones,
elementos 3D responsivos y fluidos, refinamiento de detalles que quedaron
"funcionales pero no perfectos" durante B0 y B1.

### Áreas a revisar (se detalla más cuando se llegue a este bloque)
- Introducir Three.js / React Three Fiber donde aporte valor real
  (no decorativo porque sí) — candidatos naturales: el zoom de categorías
  podría evolucionar a algo con profundidad 3D real en vez de solo CSS
  transition; el organismo de Eva/IA (pendiente desde la landing).
- Revisión de todas las animaciones existentes para que sean uniformes
  en timing y easing (actualmente cada corrección fue puntual — conviene
  una pasada de consistencia).
- Rendimiento: todo el 3D debe degradar con gracia en dispositivos
  de gama baja (igual que ya hacemos con `lib/motion.ts`).
- Diseño responsive real en todos los breakpoints, no solo desktop/móvil
  como hasta ahora.

*(Este bloque se planifica en detalle con su propio prompt cuando se
llegue a él — no tiene sentido detallar fases de diseño antes de ver
cómo quedó B1 terminado.)*

---

## BLOQUE B3 — INTEGRACIÓN CON EL ADMIN

> No se abre hasta que B2 esté cerrado.

### Objetivo del bloque
Conectar esta landing/plataforma de cuentas con el **panel de administración
interno** que Erick ya tiene parcialmente construido en otro proyecto/chat.
Ese admin es el centro de control de Erick (nunca se mezcla con lo que ve
el cliente final — esto ya quedó establecido desde el inicio del proyecto:
"no pondrás lo de admin porque eso es para nuestro centro de control").

### Qué implica (a alto nivel, se detalla al llegar)
- Definir el contrato de datos entre la landing/cuentas (B1) y el admin:
  qué lee el admin (ventas, leads prioritarios de B1-F6, cuentas activas,
  vencimientos) y qué escribe (activación manual de planes, ajustes).
- Decidir si comparten la misma base de datos o se comunican por API.
- Traer el estado real del admin (qué está construido, qué falta) antes
  de planificar esta integración — Erick debe aportar ese contexto
  cuando se llegue a este bloque.

---

## BLOQUE B4 — SEGURIDAD Y BASE DE DATOS

> No se abre hasta que B3 esté cerrado.

### Objetivo del bloque
Seguridad de nivel bancario/empresarial real, no solo lo básico.

### Líneas de trabajo (se detalla al llegar)
- Diseño de base de datos con Row-Level Security (Erick ya tiene esta
  práctica del proyecto NexBiz/multi-tenant — se reutiliza el criterio).
- Cifrado en tránsito y en reposo, gestión de secretos (nunca API keys
  en el frontend ni en el repositorio).
- Auditoría de la integración de pagos (B1-F4) — es la superficie más
  sensible de todo el proyecto.
- Investigación de qué estándares siguen plataformas de pago/SaaS serias
  (revisar prácticas de PCI-DSS aunque no se procese tarjeta directamente,
  dado que si en el futuro se acepta tarjeta esto ya debe estar previsto).
- **Revisión final de seguridad por Claude Fable 5** (según pidió Erick)
  antes de considerar este bloque cerrado — Fable 5 es el modelo de
  Anthropic pensado para este tipo de revisión de mayor profundidad.

---

## BLOQUE B5 — LANZAMIENTO

> No se abre hasta que B4 esté cerrado.

### Objetivo del bloque
Poner todo en producción de forma real y estable.

### Líneas de trabajo (se detalla al llegar)
- Elección de servidor/hosting (Erick ya tiene experiencia con
  infraestructura VPS de sus labs de SIS313 — puede reutilizar ese
  criterio o usar Vercel según corresponda al stack final).
- Dominio propio, certificados SSL, DNS.
- Monitoreo y logs (reutilizar patrones ya usados en n8n/Claude Code
  setup de Erick).
- Plan de backups (ya es una práctica constante en los proyectos de
  Erick — se mantiene la misma disciplina aquí).

---

## BACKLOG FUTURO (NO EJECUTAR — solo referencia para no perder la idea)

Estas ideas se mencionan en la landing como "vendrá pronto" pero **no se
construyen hasta que B0–B5 estén completos**. Se listan aquí para que
no se pierdan y para que el copy de la landing pueda insinuarlas sin
prometer fechas:

- **IA de voz tipo Jarvis** — asistente que controla el programa por voz.
- **IA que lee documentos/fotos** — por ejemplo, escanear una hoja escrita
  a mano con productos y cargarlos automáticamente al inventario.
- **App de escritorio real** (más allá del .exe de instalación única) —
  modelo tipo Claude: disponible en web Y en desktop, con el desktop
  funcionando sin internet como respaldo.
- **Menú digital 3D** — no solo para restaurantes, adaptable a cualquier
  rubro que necesite mostrar su catálogo en 3D.
- **Más conectores de IA** — expandir las integraciones API de agentes.
- **Acuerdos de dominio tipo empresas grandes** — cuando el cliente
  compra el plan Programa, poder aceptar un acuerdo de uso de dominio
  similar a como lo hacen otras empresas de software.

Cuando se llegue a planificar estos ítems, se investiga cada uno a fondo
en su momento (no se diseña de antemano sin datos actualizados).

---

## CÓMO SE USA ESTE DOCUMENTO CON CLAUDE CODE

1. Se trabaja **un bloque a la vez**, y dentro del bloque, **una fase a
   la vez** — exactamente el mismo patrón que funcionó con la landing
   (prompt específico por fase, corrección iterativa, verificación con
   evidencia real antes de avanzar).
2. Antes de abrir B1-F1, confirmar con Erick el stack de autenticación
   y de base de datos si no está ya decidido (esto es una dependencia
   técnica real, no una preferencia estética).
3. Cada fase termina con verificación **real** (no supuesta) antes de
   pasar a la siguiente — la lección más cara de todo el trabajo de la
   landing fue que "el código está bien por lectura" no es lo mismo que
   "funciona verificado en pantalla".
4. Este documento se actualiza (como el hermano de la landing) a medida
   que las fases se completan, marcando ✅ y registrando decisiones
   técnicas tomadas en el camino.

---

## ESTADO ACTUAL (referencia rápida)

- B0 (Landing): F0–F5 ✅, F6 🔄 en progreso, F7 ⏳ pendiente.
- B1–B5: ⏳ no iniciados, planificados en este documento.
- Backlog futuro: registrado, no iniciado.
