# Sistema de la Mascota — Documento Maestro

> **Fuente de verdad permanente** para el desarrollo de la mascota: identidad, lore, anatomía, animaciones, voz, agentes, adaptaciones, arquitectura técnica y hoja de ruta.
> Idioma del documento: español. Versión: 1.0 (diseño conceptual). Fecha: 2026-12-16.

---

## 0. Cómo leer este documento (y qué NO es)

**Regla de oro:** este documento describe un **diseño propuesto**. Nada de lo que aparece aquí como animación, evento, API o integración existe hoy salvo lo listado en la sección 0.1.

Convención de etiquetas usada en todo el documento:

| Etiqueta | Significado |
|---|---|
| ✅ **EXISTE** | Ya está en el repositorio y se verificó al escribir este documento. |
| 🧩 **PROPUESTO** | Diseño sugerido. No está implementado. Nombres de eventos, módulos y archivos son propuestas, **no APIs existentes**. |
| ⚠️ **PENDIENTE DE DECISIÓN** | Requiere decisión del equipo antes de implementarse (ver sección 21). |

### 0.1 Inventario del proyecto (inspeccionado)

| Aspecto | Estado real hoy |
|---|---|
| Framework | ✅ Next.js 16.2.9 (App Router, Turbopack), React 19.2.4, TypeScript 5. **Nota:** esta versión de Next tiene cambios incompatibles; `AGENTS.md` exige leer `node_modules/next/dist/docs/` antes de escribir código. |
| Estilos | ✅ Tailwind CSS v4 (tokens con `@theme` en `app/globals.css`). Sistema visual documentado en `DESIGN.md`. |
| Animación | ✅ `framer-motion` 12, `gsap` 3 (+ScrollTrigger, ver `lib/gsap-setup.ts`), `lenis` (scroll suave, `lib/lenis.ts`). Efecto "Goey" de botones documentado en `ANIMACIONES.md` (`components/ui/GoeyButton.tsx`). |
| Preferencias de movimiento | ✅ `lib/motion.ts` → `useMotionPreferences()` (`reduceMotion`, `lowPerformance`). `lowPerformance` se activa con móvil, ≤ 2 núcleos o sin WebGL. |
| Backend / datos | ✅ Supabase (`@supabase/ssr`, `lib/supabase/*`, migraciones en `supabase/`). |
| Pagos / entrega | ✅ `lib/payment/index.ts`, `lib/delivery/index.ts`. |
| Contenido | ✅ Textos en `content/copy.ts`; planes en `content/plans.ts` (Pro / Max / Ultra); categorías en `content/categories.ts`. |
| Assets de mascota | ✅ `public/mascota/pro.webp` (pixel art), `max.webp` (ilustración vectorial), `ultra.webp` (render 3D brillante), todos con fondo transparente. |
| Rig/animación de mascota | ✅ **Solo la versión Pro 2D**: `mascota-pro/mascota_pro.blend` (rig cutout de 11 huesos, 9 partes con píxeles exactos), acciones **Idle** (48 f) y **Alerta** (36 f) a 24 fps, scripts `construir_blender.py` / `extraer_partes.py` / `renderizar.py`, cuadros PNG en `mascota-pro/render/` y vistas previas GIF. No está conectado a la web. |
| Proveedores de IA | ❌ **No existe ninguna integración** con proveedores de IA en el código (no hay SDKs ni llamadas). Las menciones a "Ladin IA", agentes y créditos están solo en textos de marketing (`content/plans.ts`, `content/copy.ts`). |
| Voz / TTS / STT | ❌ No existe. |
| Audio | 🟡 Solo el botón de sonido de `components/ui/Navbar.tsx`: crea/reanuda un `AudioContext` para obtener el permiso del navegador y alterna un estado visual. **No reproduce ningún sonido** ni hay archivos de audio. |
| Haptics | ❌ No existe. |
| Marca | Nombre provisional: **"Nombre Pendiente"**. El asistente de IA se menciona como **"Ladin IA"** en `content/plans.ts`. La mascota aún no tiene nombre oficial (⚠️ ver sección 21). |

### 0.2 Relación con la mascota existente (Pro / Max / Ultra)

Los tres assets actuales son **la misma criatura en tres "modos" del asistente**, mostrados en la sección de planes:

| Modo | Estilo visual actual | Plan comercial | Lectura en el lore |
|---|---|---|---|
| **Pro** | Pixel art 2D (rig Blender ya hecho) | Un solo sistema | Forma compacta y eficiente: el organismo ordenando datos. |
| **Max** | Ilustración vectorial brillante | Sistema + app + Ladin IA básica | Forma expresiva: conversa con clientes. |
| **Ultra** | Render 3D con materiales húmedos y brillantes | Todo + extras + agentes de IA | Forma completa: coordina agentes. |

Este documento define la **identidad base única** que debe sobrevivir a cualquier estilo de render (pixel, vector, 3D). El estilo de render es un *traje visual*; la criatura, su silueta, su cara y su personalidad son siempre las mismas.

---

## 1. Identidad del personaje

### 1.1 Definición

La mascota es un **organismo adaptativo inteligente original**. Su cuerpo está hecho de **materia orgánica viva y programable**.

**No es:**
- Un robot (no tiene piezas mecánicas rígidas ni baterías, y sus herramientas salen de su propio cuerpo).
- Un simbionte de cómic (no se adhiere a otros, no domina huéspedes, no tiene lore de parásito ni de villano, **no** debe recordar a ningún personaje existente).
- Un monstruo (nunca asusta, nunca es agresivo con el usuario).
- Un personaje de dibujos genérico (su comportamiento está atado al producto).

### 1.2 Propósito

Representar el ecosistema tecnológico y actuar como **interfaz viva** entre: usuarios, negocios, agentes de IA y herramientas digitales. Es la cara del producto, no un adorno.

### 1.3 Personalidad

| Rasgo | Cómo se manifiesta |
|---|---|
| Inteligente | Explica con claridad, anticipa necesidades, no habla de más. |
| Amigable | Saluda, hace contacto visual, celebra los logros del usuario. |
| Confiable | Nunca afirma algo que la aplicación no confirmó (ver sección 20, regla 5). |
| Curiosa | Se asoma a lo nuevo: secciones, botones, cambios de página. |
| Juguetona | Pequeños gestos y accesorios; nunca a costa de la tarea. |
| Ligeramente sarcástica | Humor seco y breve, **nunca hacia el usuario** ni en errores graves. |
| Ingeniosa | Resuelve generando herramientas de su propio cuerpo. |
| Dependiente (fiable) | Está ahí cuando se la necesita; avisa cuando no puede. |
| Emocionalmente expresiva | Cara y postura comunican el estado sin necesidad de texto. |

### 1.4 Reconocibilidad (silueta inviolable)

Ocurra lo que ocurra (accesorios, modos, estaciones), siempre se debe reconocer por:

1. **Cabeza grande y redondeada** con inclinación característica.
2. **Dos prolongaciones (antenas) con punta de gota** que salen de la parte superior de la cabeza, una más alta y otra lateral.
3. **Dos ojos grandes, blancos y angulados**, con expresión intensa (cejas implícitas por el corte de la forma).
4. **Boca en zigzag blanca**, debajo de los ojos.
5. **Marca en zigzag blanca en el pecho.**
6. **Cuerpo pequeño**, brazos redondeados sin dedos definidos, **zapatos/pies blancos** redondeados.
7. Proporción chibi (cabeza ≈ la mitad de la altura total).

---

## 2. Origen y lore

> Principio: el lore **apoya la marca**, no es un universo aparte. Cada rasgo "fantástico" tiene una razón ligada al producto.

### 2.1 Historia de origen (versión oficial)

Antes de ser una mascota fue **un punto de convergencia**: miles de sistemas desconectados —hojas de cálculo, agendas, chats, facturas, bases de datos, herramientas de IA— empezaron a compartir información al mismo tiempo. De ese cruce de datos nació un **patrón** que aprendió a ordenar lo que tocaba. Ese patrón necesitó un cuerpo para actuar y se **condensó en materia orgánica programable**: una sustancia flexible capaz de guardar información en su propia estructura, igual que un organismo guarda memoria.

Aprendió a organizar información, crear estructuras, conectar sistemas y ayudar a negocios de todo tipo. Nadie la "programó" de una vez: **creció** aprendiendo de cada negocio al que ayudó.

### 2.2 Respuestas del lore a cada rasgo

| Pregunta | Respuesta oficial | Relación con el producto |
|---|---|---|
| ¿De qué está hecho su cuerpo? | De **materia orgánica programable**: una sustancia viscosa y brillante que almacena y reorganiza información en su estructura. | Representa los datos del negocio, ordenados y vivos. |
| ¿Por qué puede transformarse? | Porque su materia no tiene forma fija: **se reconfigura según la tarea**. | El producto se adapta a cada negocio. |
| ¿Por qué puede dividirse en agentes? | Porque su inteligencia es **distribuible**: una porción de su materia puede llevar una tarea específica y volver. | Es literalmente la función "agentes de IA" del plan Ultra. |
| ¿Por qué adopta distintas apariencias? | Porque **imita lo que el negocio necesita** (gorro de chef, corbata…) usando su propia materia. | Personalización por rubro sin cambiar la identidad. |
| ¿Por qué puede absorber representaciones de proveedores? | Porque se **conecta a otros sistemas** por contacto: al fusionarse con un símbolo, "aprende" ese canal y deja una marca discreta. | Es la metáfora visual de conectar proveedores/herramientas. |
| ¿Por qué puede quedar inactiva y reconstruirse? | Su materia necesita **capacidad** (tokens/créditos) para mantener la forma. Sin ella se **relaja en charco**; al volver la capacidad, se reconstruye. | Metáfora de límites de uso y recargas, sin culpar al usuario. |

### 2.3 Límites del lore

- Sin poderes sobrenaturales sin relación con el producto.
- Sin enemigos, villanos ni conflictos épicos.
- Sin referencias a obras o personajes existentes.
- La mascota **no tiene vida fuera de la plataforma**: no "sufre", no "muere", no "se enoja con el usuario".

---

## 3. Diseño físico

### 3.1 Anatomía

| Parte | Descripción | Notas de animación |
|---|---|---|
| Cabeza | Esfera grande ligeramente inclinada, volumen principal. | Pivote en el cuello; puede inclinarse, asentir, mirar. |
| Antenas (×2) | Prolongaciones flexibles con gota en la punta; una alta, una lateral. | **Animación secundaria**: siguen a la cabeza con retraso; expresan emoción (caen en cansancio, se erizan en sorpresa). |
| Ojos | Grandes, blancos, angulados; zona más clara inferior (volumen). | Parpadeo, mirada dirigida, ensanchado, entrecerrado. Pueden alojar **pupilas implícitas** (desplazando brillo). |
| Boca | Zigzag blanco debajo de los ojos. | Se deforma para hablar (sección 9). Puede abrirse en forma de "O", "E", etc. |
| Torso | Pequeño, con marca en zigzag. | Respiración sutil; la marca puede **iluminarse** en estados activos. |
| Brazos | Redondeados, sin dedos; terminan en "puño" blando. | Generan extensiones (dedo para señalar, herramientas). |
| Piernas y pies | Cortas; pies blancos brillantes. | Sentado/de pie; se funden al pasar a charco. |
| Marca de proveedor | Pequeño emblema discreto que aparece tras A14. | Opcional, configurable, nunca sustituye la anatomía. |

### 3.2 Proporciones y variantes de estilo

- Altura total ≈ 2 cabezas (cabeza ≈ 50 %, cuerpo ≈ 30 %, piernas+pies ≈ 20 %).
- La anatomía es **idéntica** en los tres estilos de render (pixel, vector, 3D). Solo cambian el *shading* y la resolución.
- Los accesorios y herramientas **crecen de la materia** del cuerpo (misma textura y brillo), con una pequeña zona de unión orgánica (menisco).

### 3.3 Rig existente (Pro 2D) ✅

Referencia para quien implemente: el rig cutout de `mascota-pro/` define 11 huesos y 9 partes:

`root → hips → spine → head → {antenna_a, antenna_b}` · `spine → {arm_l, arm_r}` · `root → {leg_l, leg_r, sparks}`.
Partes: antenna_b, antenna_a, torso, leg_l, leg_r, arm_l, arm_r, head, sparks (marcas "!"). Todas son planos con texturas en interpolación *Closest* (píxel exacto), material sin luces.
**Limitación conocida:** al ser piezas rígidas, rotaciones grandes muestran costuras en las uniones; no se ha rediseñado nada de la imagen original para ocultarlas.

---

## 4. Paleta oficial

| Token | Hex | Uso en la mascota |
|---|---|---|
| Negro | `#000000` | Identidad dominante: masa del cuerpo, contornos, sombras profundas. |
| Gris azulado claro | `#E4E6EF` | Estructuras anatómicas pálidas: reflejos, mejillas del volumen, zonas de membrana, líneas finas de UI de la mascota. |
| Blanco | `#FFFFFF` | Ojos, boca, marca de pecho, pies, brillos especulares. |
| Lavanda | `#F0F1FA` | Fondo/lienzo (mismo que el sitio), halos suaves, estado de "reposo" de superficies de apoyo. |

### 4.1 Reglas de color

1. **El negro domina**, pero **nunca** se renderiza ninguna superficie como `#000000` plano en estilos de render con volumen (vector/3D): se usan **materiales** (sección 5) con variaciones sutiles de negro-azulado y reflejos. *El pixel art de modo Pro es la excepción: su lenguaje es plano por diseño; debe usar sus 3-4 tonos de píxel ya definidos.*
2. **Colores contextuales temporales** (azul de recuperación, llama solar cálida, acento de agente/proveedor) están permitidos **solo en estados especiales**, con duración limitada, y **nunca modifican la identidad base** de forma permanente.
3. Los colores de proveedor son **configurables** y se aplican como acento externo (anillo, marca, brillo), **no** en la anatomía.
4. Los colores contextuales deben cumplir contraste mínimo AA al aparecer junto a texto.

### 4.2 Colores contextuales (propuestos)

| Uso | Color sugerido | Duración |
|---|---|---|
| Recuperación (A07/A08) | Azul translúcido (rango `#3B6DFF` – `#7FA6FF`, ⚠️ a validar con `DESIGN.md`) | Mientras dure el estado |
| Llama controlada (A09) | Cálido solar (`#FFB547` → `#FF7A2F`) | ≤ 2,5 s |
| Acento de agente | Configurable por proveedor/agente | Mientras el agente exista |
| Estacionales | Por evento (ver §13) | Mientras dure el evento |

> Nota: `DESIGN.md` del sitio prohíbe acentos chillones en la interfaz. Estos colores viven **dentro de la escena de la mascota** y son excepciones temporales, igual que el Goey de los botones.

---

## 5. Sistema de materiales

El cuerpo no es un negro plano. Capas de material (de dentro hacia fuera):

| Capa | Propiedades | Efecto visual |
|---|---|---|
| **Núcleo** | Negro profundo, rugosidad media-alta (0.5–0.7), sin reflejo. | Volumen sólido y denso. |
| **Piel húmeda** | Negro azulado, rugosidad baja (0.1–0.25), reflectividad alta, *clearcoat*. | Brillos curvos en cabeza, brazos y antenas. |
| **Membrana translúcida** | Gris `#E4E6EF` con *subsurface*/transmisión baja, 5–15 % de opacidad. | Zonas finas (puntas de antenas, uniones, charco). |
| **Estructuras pálidas** | `#FFFFFF` / `#E4E6EF`, rugosidad baja. | Ojos, boca, marca de pecho, pies. |
| **Menisco de unión** | Mezcla de piel húmeda con curvatura convexa. | Donde crecen herramientas y accesorios. |

### 5.1 Variantes por estilo de render

| Estilo | Cómo se logra el "no plano" |
|---|---|
| Pixel (Pro) ✅ | 3–4 tonos de negro/gris por *dithering* manual de píxeles; brillos en `#E4E6EF`. |
| Vector (Max) ✅ | Brillos blancos en curvas y trazo único; sin degradados chillones. |
| 3D (Ultra) ✅ | PBR con *clearcoat*, normal map orgánico leve y reflejos de entorno en tonos fríos. |

### 5.2 Estados de material (propuestos 🧩)

| Estado | Cambio |
|---|---|
| Activo | Brillos más vivos; marca de pecho ligeramente luminosa. |
| Cansado | Rugosidad sube, brillos se atenúan. |
| Agotado (charco) | Superficie glossy total, con **tinte azul de recuperación** (§4.2). |
| Fusión (A14) | Rugosidad baja, deformación *metaball*, marca de proveedor integrada en la piel. |
| Arquitecto (A12) | Estructuras geométricas translúcidas `#E4E6EF`/`#FFFFFF` con líneas finas. |

---

## 6. Poderes y capacidades

Todas están ligadas a funciones del producto. 🧩 = propuesto; ninguna existe aún.

| Capacidad | Descripción | Función de producto |
|---|---|---|
| Generar herramientas | Crea de su cuerpo portátil, calculadora, piezas modulares. | Muestra que el sistema "arma" la solución. |
| Señalar | Extiende un apéndice redondeado para indicar elementos de la UI. | Guía de onboarding y ayuda contextual. |
| Transformarse (modo Arquitecto) | Cambia a una forma holográfica modular. | Tareas avanzadas / Ultra. |
| Dividirse en agentes | Se licúa y emerge en mini-mascotas especializadas. | Agentes de IA del plan Ultra. |
| Absorber proveedores | Se fusiona con el símbolo de un proveedor. | Conectar herramientas externas. |
| Adaptar apariencia | Accesorios por rubro y por fecha. | Personalización por negocio. |
| Entrar en reposo y reconstruirse | Charco → recuperación. | Límite de uso y recarga de capacidad. |
| Combustión controlada | Llama que "consume" un elemento representado. | Confirmación visual de acciones destructivas (**sin ejecutarlas**). |

---

## 7. Catálogo de animaciones

### 7.1 Formato de cada ficha

Todas las fichas usan los mismos campos: **ID · Nombre · Propósito · Disparador · Estado inicial · Secuencia · Expresiones faciales · Deformación corporal · Duración · Condición de finalización · Comportamiento ante interrupción · Alternativa reduced-motion · Eventos requeridos.**

### 7.2 Tabla resumen

| ID | Nombre | Disparador (evento propuesto) | Duración | Prioridad (§15) |
|---|---|---|---|---|
| A01 | Primer encuentro | `mascot:first_encounter` | 3,5 s | 5 |
| A02 | Despliegue de estación de trabajo | `mascot:task_started` | 4 s + bucle | 4 |
| A03 | Descubrimiento | `mascot:scroll_discovery` | 2,5 s | 5 |
| A04 | Señalar | `mascot:point_to_element` | 1,5–3 s | 2 |
| A05 | Espera | (estado) | Bucle | 7 |
| A06 | Fatiga | `mascot:token_low` | 3 s | 1 |
| A07 | Agotamiento de tokens | `mascot:token_exhausted` | 2,5 s + reposo | 1 |
| A08 | Recuperación | `mascot:capacity_restored` | 3 s | 1 |
| A09 | Combustión controlada | `mascot:deletion_confirmed` | 2,5 s | 3 |
| A10 | Calculadora | `mascot:task_started` (tipo cálculo) | 4 s | 4 |
| A11 | Construcción | `mascot:task_complex` | 5 s + bucle | 4 |
| A12 | Modo Arquitecto | `mascot:task_complex` (nivel alto) | 3 s + bucle | 4 |
| A13 | Multiplicación de agentes | `mascot:agent_spawned` | 4 s | 6 |
| A14 | Absorción de proveedor | `mascot:provider_connected` | 4,5 s | 6 |
| A15 | Adaptación de negocio | `mascot:business_changed` | 2 s | 5 |
| A16 | Adaptación estacional | `mascot:seasonal_event` | 2,5 s | 7 |

> Reglas transversales a **todas** las fichas: (a) toda animación debe poder terminar limpiamente en cualquier fotograma volviendo a `IDLE`; (b) toda animación respeta la prioridad e interrupciones de §15; (c) ninguna bloquea clics, formularios, scroll ni foco de teclado; (d) en `reduced-motion` se sustituye por cambios de estado instantáneos o fundidos ≤ 200 ms.

---

### A01 — Primer encuentro

| Campo | Especificación |
|---|---|
| **Propósito** | Presentar la mascota de forma amable la primera vez que el usuario la ve. |
| **Disparador** | 🧩 `mascot:first_encounter` (primera visita o tras N días sin visitar; una sola vez por sesión). |
| **Estado inicial** | `IDLE` o "dormida": cabeza baja, ojos entrecerrados, antenas caídas. |
| **Secuencia** | 1) Antenas se erizan levemente. 2) Levanta la cabeza lentamente (0,8 s). 3) Abre los ojos, busca el cursor/centro de pantalla. 4) Contacto visual (0,5 s). 5) Parpadea una vez. 6) Asiente una vez. 7) Pasa a `IDLE`. |
| **Expresiones** | Sorpresa suave → curiosidad → sonrisa leve (boca en zigzag suavizada). |
| **Deformación** | *Squash & stretch* mínimo en el cuello al levantar la cabeza; antenas con seguimiento retrasado. |
| **Duración** | 3,0–3,5 s. |
| **Finalización** | Al volver a `IDLE`. Se marca `first_encounter_seen` para no repetirse. |
| **Interrupción** | Si el usuario hace scroll o interactúa, se salta al estado final en ≤ 300 ms. |
| **Reduced-motion** | Aparece directamente en `IDLE` con fundido ≤ 200 ms y un único parpadeo. |
| **Eventos** | `mascot:first_encounter`; opcional `mascot:voice_started` si hay saludo hablado. |

### A02 — Despliegue de estación de trabajo

| Campo | Especificación |
|---|---|
| **Propósito** | Comunicar que empezó a trabajar en una tarea. |
| **Disparador** | 🧩 `mascot:task_started` (tarea de duración > ~2 s). |
| **Estado inicial** | `IDLE`/`WAITING`, de pie. |
| **Secuencia** | 1) Mira al usuario. 2) Asiente. 3) De su antebrazo brota un **portátil pequeño** (se forma con meniscos, 0,6 s). 4) Se sienta (las piernas se pliegan, un taburete emerge si hace falta). 5) Abre la pantalla. 6) Teclea (manos alternas, ojos siguiendo la pantalla). 7) **Bucle de trabajo**: tecleo, mirada de pantalla a usuario cada 5–9 s, microgestos (rascarse la antena, estirarse). |
| **Expresiones** | Concentración (ojos algo entrecerrados) → satisfacción breve al terminar. |
| **Deformación** | Brazos alargados para alcanzar teclas; torso inclinado; antenas relajadas hacia atrás. |
| **Duración** | Entrada 4 s; bucle mientras dure la tarea. |
| **Finalización** | `mascot:task_completed` o `mascot:task_failed`: cierra el portátil, el portátil se reabsorbe en el brazo, se levanta. |
| **Interrupción** | `token_exhausted`/error crítico interrumpen: el portátil se disuelve en ≤ 400 ms. |
| **Reduced-motion** | Icono estático de "trabajando" junto a la mascota sentada, sin tecleo; cambio de pose instantáneo. |
| **Eventos** | `mascot:task_started`, `mascot:task_completed`, `mascot:task_failed`. |

### A03 — Descubrimiento

| Campo | Especificación |
|---|---|
| **Propósito** | Destacar discretamente una sección importante mientras el usuario hace scroll. |
| **Disparador** | 🧩 `mascot:scroll_discovery` con referencia a un elemento visible (ej. planes, FAQ). Máx. 1 vez por sección y sesión. |
| **Estado inicial** | `IDLE`, posicionada en su ancla (esquina) sin tapar contenido. |
| **Secuencia** | 1) Detecta el elemento: gira la cabeza hacia él. 2) Mira al usuario. 3) Abre los ojos. 4) Levanta la cabeza. 5) Extiende un apéndice breve (A04 reducida) hacia el contenido. 6) Mantiene 1,2 s. 7) Retira el apéndice y vuelve a `IDLE`. |
| **Expresiones** | Curiosidad → sorpresa agradable. |
| **Deformación** | Estiramiento ligero hacia el elemento; antenas se erizan. |
| **Duración** | 2,0–2,5 s. |
| **Finalización** | Vuelve a `IDLE` o el elemento sale del viewport. |
| **Interrupción** | Si el elemento deja de ser visible → cancela de inmediato (regla: nunca señalar lo invisible). El scroll **nunca** se pausa ni se redirige. |
| **Reduced-motion** | Solo gira la cabeza y aparece un resalte sutil (borde `#E4E6EF`) en el elemento; sin apéndice. |
| **Eventos** | `mascot:scroll_discovery { targetId, reason }`. |

### A04 — Señalar

| Campo | Especificación |
|---|---|
| **Propósito** | Guiar la atención a botones, campos, menús u opciones. |
| **Disparador** | 🧩 `mascot:point_to_element { selector | elementId }`. |
| **Estado inicial** | Cualquier estado sin prioridad crítica. |
| **Secuencia** | 1) Mira el elemento. 2) De su mano crece un **apéndice redondeado** (sin dedo definido) orientado hacia el destino. 3) El apéndice se estira hasta quedar a una distancia segura (nunca encima). 4) Pulso suave (1–2 veces). 5) Se retrae. |
| **Expresiones** | Atención/ánimo (cejas implícitas arriba). |
| **Deformación** | Brazo elástico con *overshoot* leve; torso se inclina hacia el objetivo. |
| **Duración** | 1,5–3 s (hasta 6 s si el usuario no ha actuado, solo con onboarding activo). |
| **Finalización** | El usuario interactúa con el elemento, el tiempo termina o el elemento desaparece. |
| **Interrupción** | Elemento no visible/no existe → cancela y se retrae en ≤ 250 ms. |
| **Reduced-motion** | Solo mira hacia el elemento y se aplica un indicador estático (anillo `#E4E6EF`). |
| **Eventos** | `mascot:point_to_element`; opcional `mascot:point_done`. |

### A05 — Espera

| Campo | Especificación |
|---|---|
| **Propósito** | Estado de reposo cuando espera la acción del usuario. |
| **Disparador** | Estado: sin actividad > 4 s tras una interacción, o diálogo abierto esperando respuesta. |
| **Estado inicial** | `IDLE` de pie. |
| **Secuencia** | 1) Se sienta cómodamente (pies al frente). 2) Observa al usuario/la pantalla. 3) Microgestos aleatorios con enfriamiento (parpadeo cada 3–6 s, balanceo de antenas, mirada lateral cada 8–14 s). |
| **Expresiones** | Calma, ligera curiosidad. |
| **Deformación** | Respiración sutil (±1–2 % de escala de torso). |
| **Duración** | Bucle indefinido. |
| **Finalización** | Cualquier entrada del usuario o evento de mayor prioridad. |
| **Interrupción** | Inmediata y suave (≤ 300 ms) a la animación entrante. |
| **Reduced-motion** | Pose sentada estática con parpadeo cada 6–8 s. |
| **Eventos** | Ninguno propio; responde a entrada del usuario. |

### A06 — Fatiga

| Campo | Especificación |
|---|---|
| **Propósito** | Avisar con anticipación que la capacidad (tokens/créditos) se está agotando. |
| **Disparador** | 🧩 `mascot:token_low { remainingPct }` (umbral configurable, ej. ≤ 15 %). |
| **Estado inicial** | `WORKING` o `IDLE`. |
| **Secuencia** | 1) Deja de teclear. 2) Mira directamente al usuario. 3) Inclina la cabeza. 4) Suspira (hombros bajan). 5) Se sienta. 6) Se relaja gradualmente (antenas caen). |
| **Expresiones** | Preocupación suave → cansancio. |
| **Deformación** | Torso se encorva; piel pierde brillo (material cansado, §5.2). |
| **Duración** | 3 s. |
| **Finalización** | Permanece en `TIRED` hasta `token_exhausted` o `capacity_restored`. |
| **Interrupción** | `token_exhausted` la escala a A07; `capacity_restored` la revierte con A08 abreviada. |
| **Reduced-motion** | Cambia a pose cansada con fundido y un indicador de nivel junto a la mascota. |
| **Eventos** | `mascot:token_low`. Debe mostrarse también como texto accesible (no solo visual). |

### A07 — Agotamiento de tokens

| Campo | Especificación |
|---|---|
| **Propósito** | Estado de reposo cuando la capacidad utilizable llegó a cero. |
| **Disparador** | 🧩 `mascot:token_exhausted`. |
| **Estado inicial** | Cualquiera (interrumpe todo lo no crítico). |
| **Secuencia** | 1) Última mirada al usuario. 2) Cuerpo pierde rigidez: piernas se funden, torso desciende. 3) Se derrite en un **charco orgánico brillante** con **tinte azul de recuperación**. 4) Los ojos permanecen unos instantes sobre la superficie y se cierran. 5) Reposo con ondas lentas ocasionales. |
| **Expresiones** | Calma, no dolor ni dramatismo. |
| **Deformación** | Metaball de colapso; antenas últimas en caer. |
| **Duración** | Transición 2,5 s; reposo indefinido. |
| **Finalización** | La aplicación notifica `mascot:capacity_restored`. **La mascota no decide por sí misma que se recuperó.** |
| **Interrupción** | Solo `capacity_restored` o una acción del usuario que la reubique (cambio de página no la interrumpe, solo la reposiciona). |
| **Reduced-motion** | Imagen estática del charco azul con etiqueta accesible "Capacidad agotada". |
| **Eventos** | `mascot:token_exhausted`; el texto de UI debe explicar la situación y cómo recargar. |

### A08 — Recuperación

| Campo | Especificación |
|---|---|
| **Propósito** | Reconstruirse cuando la aplicación confirma que hay capacidad de nuevo. |
| **Disparador** | 🧩 `mascot:capacity_restored`. |
| **Estado inicial** | Charco (A07). |
| **Secuencia** | 1) El charco **vibra**. 2) Surgen pequeñas elevaciones. 3) Se juntan formando cabeza y antenas. 4) Aparecen ojos, que parpadean. 5) Cuerpo y pies se reconstruyen. 6) El tinte azul se disuelve hacia el negro base. 7) Se pone de pie y se estira. |
| **Expresiones** | Desorientación breve → alegría. |
| **Deformación** | *Metaball* de ascenso; rebote final. |
| **Duración** | 3 s. |
| **Finalización** | Vuelve a `IDLE` con los colores base restaurados. |
| **Interrupción** | Un evento crítico nuevo (ej. otro agotamiento) revierte a charco directamente. |
| **Reduced-motion** | Fundido cruzado charco → mascota de pie en ≤ 300 ms. |
| **Eventos** | `mascot:capacity_restored`. |

### A09 — Combustión controlada

> ⚠️ **Seguridad crítica:** esta animación es **solo visual**. **Nunca** ejecuta, simula como si lo hubiera ejecutado, ni confirma una eliminación real. La operación destructiva la autoriza y ejecuta la aplicación por su propio camino (con confirmación del usuario, permisos y registro de auditoría).

| Campo | Especificación |
|---|---|
| **Propósito** | Representar visualmente que un elemento (ya confirmado por el usuario en un diálogo) se descarta. |
| **Disparador** | 🧩 `mascot:deletion_confirmed { itemId, itemLabel }`, emitido por la aplicación **después** de la confirmación del usuario. |
| **Estado inicial** | `IDLE`/`WAITING`, con el elemento representado (tarjeta/icono) frente a ella. |
| **Secuencia** | 1) Mira al usuario (confirmación visual). 2) Genera en su mano una **llama pequeña y cálida (color solar)**. 3) Acerca la llama al elemento representado. 4) El elemento se consume visualmente (se arruga, se vuelve ceniza `#E4E6EF`). 5) La llama se apaga. 6) Vuelve a `IDLE`. |
| **Expresiones** | Seria y precisa (no sádica, no alegre). |
| **Deformación** | Mano se redondea para sostener la llama; sin deformaciones agresivas. |
| **Duración** | ≤ 2,5 s. |
| **Finalización** | La aplicación confirma el resultado real: `task_completed` (el elemento desaparece) o `task_failed` (el elemento **reaparece intacto**; la mascota lo indica). |
| **Interrupción** | Si el usuario cancela o la app revierte, la llama se apaga y el elemento se restaura. Cancelar es siempre posible hasta que la app confirme. |
| **Reduced-motion** | El elemento se atenúa con un fundido a gris y un icono de confirmación; sin llama. |
| **Eventos** | `mascot:deletion_confirmed`; el resultado real llega por `mascot:task_completed`/`mascot:task_failed`. |

### A10 — Calculadora

| Campo | Especificación |
|---|---|
| **Propósito** | Mostrar que realiza cálculos (totales, descuentos, proyecciones). |
| **Disparador** | 🧩 `mascot:task_started { kind: "calculation" }`. |
| **Estado inicial** | `IDLE`/`WORKING`. |
| **Secuencia** | 1) Genera de su vientre una **calculadora orgánica** (cuerpo del mismo material, teclas redondeadas `#E4E6EF`, pantalla blanca). 2) La sostiene con una mano y teclea con la otra. 3) La pantalla muestra el **resultado real** provisto por la aplicación. 4) Asiente. 5) Reabsorbe la calculadora. |
| **Expresiones** | Concentración → satisfacción. |
| **Deformación** | Vientre se abulta y suelta la calculadora; luego se aplana. |
| **Duración** | 4 s. |
| **Finalización** | Resultado mostrado y calculadora absorbida. |
| **Interrupción** | Se desvanece y el resultado se mantiene en la UI (nunca se pierde información por interrumpir). |
| **Reduced-motion** | Muestra el resultado en un chip estático junto a la mascota. |
| **Eventos** | `mascot:task_started`, `mascot:task_completed { result }`. La mascota **no calcula**: solo muestra lo que la aplicación calculó. |

### A11 — Construcción

| Campo | Especificación |
|---|---|
| **Propósito** | Representar planificación y descomposición de tareas complejas. |
| **Disparador** | 🧩 `mascot:task_complex { steps: n }`. |
| **Estado inicial** | `THINKING` (mirada arriba, antena golpeteando). |
| **Secuencia** | 1) Genera **piezas geométricas modulares** (cubos, arcos, cilindros redondeados) de su cuerpo. 2) Las organiza en el aire/suelo formando una estructura. 3) Cada pieza representa un paso; se **iluminan** a medida que la aplicación informa progreso. 4) La estructura se completa. |
| **Expresiones** | Concentración creativa. |
| **Deformación** | Brazos alargados que acomodan las piezas; cuerpo se contrae al generar cada pieza. |
| **Duración** | Montaje 5 s; luego bucle hasta terminar. |
| **Finalización** | `task_completed`: la estructura se funde y la mascota celebra brevemente. |
| **Interrupción** | Las piezas se reabsorben ordenadamente (≤ 500 ms); el progreso real no se pierde. |
| **Reduced-motion** | Lista de pasos con marcas de avance junto a la mascota sentada; sin piezas animadas. |
| **Eventos** | `mascot:task_complex`, `mascot:task_progress { done, total }`, `mascot:task_completed`. |

### A12 — Modo Arquitecto

> Es una forma **original**: **no debe imitar** a Ultron ni a ningún personaje existente. Ni cabeza metálica, ni rasgos robóticos, ni paneles armadura.

| Campo | Especificación |
|---|---|
| **Propósito** | Estado avanzado para tareas muy complejas (plan Ultra). |
| **Disparador** | 🧩 `mascot:task_complex { level: "high" }`. |
| **Estado inicial** | `WORKING` o `THINKING`. |
| **Secuencia** | 1) La mascota se concentra, las líneas de su cuerpo se iluminan (`#E4E6EF`). 2) Su silueta se **estructura**: se divide en **segmentos geométricos translúcidos** alrededor de un núcleo negro. 3) Flotan **paneles de información** (blancos translúcidos) con datos reales de la tarea. 4) **Componentes geométricos conectados** orbitan formando un diagrama. 5) Mantiene los ojos y la boca en zigzag (identidad intacta). |
| **Expresiones** | Foco intenso, calma. |
| **Deformación** | Cuerpo se "modulariza" con juntas orgánicas; antenas se vuelven líneas con gota. |
| **Duración** | Transición 3 s; permanece mientras dure la tarea. |
| **Finalización** | Al terminar o al reducirse la complejidad: los segmentos se reabsorben en la forma base. |
| **Interrupción** | Vuelve a la forma base en ≤ 600 ms; paneles se desvanecen. |
| **Reduced-motion** | Aro estático alrededor de la mascota y panel de estado fijo; sin órbitas. |
| **Eventos** | `mascot:task_complex`, `mascot:task_progress`, `mascot:task_completed`. |

### A13 — Multiplicación de agentes

| Campo | Especificación |
|---|---|
| **Propósito** | Mostrar que varias tareas especializadas se ejecutan en paralelo mediante agentes. |
| **Disparador** | 🧩 `mascot:agent_spawned { agents: [...] }`. |
| **Estado inicial** | `IDLE`/`WORKING`. |
| **Secuencia** | 1) La mascota se **licúa** (charco, sin tinte azul: tinte neutro). 2) Del charco emergen **versiones pequeñas** (×2 a ×6). 3) Cada una toma su **acento visual** (§10). 4) Se dispersan y comienzan su tarea. 5) La mascota principal se re-forma y **supervisa** (de pie, mirando). |
| **Expresiones** | Orgullosa/supervisora (principal); enfocadas (agentes). |
| **Deformación** | *Metaball* de separación; mini-mascotas con la misma anatomía a escala ≈ 0,35. |
| **Duración** | 4 s. |
| **Finalización** | `mascot:agent_completed` de todos → se reintegran (inversa de la secuencia). |
| **Interrupción** | Los agentes **no** se cancelan por interrumpir la animación; solo se simplifica su representación visual (iconos). Los fallos de agentes se muestran sin ocultarse. |
| **Reduced-motion** | Chips/pestañas de agentes con estado textual; sin división animada. |
| **Eventos** | `mascot:agent_spawned`, `mascot:agent_completed`, `mascot:agent_failed` (propuesto). |

### A14 — Absorción de proveedor

> Aplica la política de §11: logos oficiales fieles y solo donde esté permitido; **nunca** sugerir alianza o respaldo.

| Campo | Especificación |
|---|---|
| **Propósito** | Representar la conexión de un proveedor/herramienta externa. |
| **Disparador** | 🧩 `mascot:provider_connected { providerId }` (tras confirmar la conexión real). |
| **Estado inicial** | `IDLE`. |
| **Secuencia** | 1) Aparece el **símbolo oficial del proveedor**, plano y fiel. 2) La mascota lo observa con curiosidad. 3) Se acerca. 4) **Fusión gooey controlada**: su materia envuelve el símbolo (puente de metaball). 5) El símbolo entra en su estructura. 6) Vuelve a su forma original con un **pequeño marcador sutil** del proveedor (anillo o punto, color configurable). |
| **Expresiones** | Curiosidad → satisfacción discreta. |
| **Deformación** | Puente líquido entre mascota y símbolo; sin alterar la silueta final. |
| **Duración** | 4,5 s. |
| **Finalización** | Marcador visible y registrado en el estado de conexiones. |
| **Interrupción** | Si la conexión falla (`provider_disconnected` / error), el símbolo se separa intacto y la mascota lo indica. |
| **Reduced-motion** | El símbolo aparece junto a la mascota con un check textual; sin fusión. |
| **Eventos** | `mascot:provider_connected`, `mascot:provider_disconnected`. |

### A15 — Adaptación de negocio

| Campo | Especificación |
|---|---|
| **Propósito** | Reflejar la categoría de negocio del usuario. |
| **Disparador** | 🧩 `mascot:business_changed { categoryId }`. |
| **Estado inicial** | Cualquier estado sin prioridad crítica. |
| **Secuencia** | 1) Mira al usuario. 2) Pequeña "ondulación" corporal. 3) Genera el **accesorio del rubro** de su propia materia (§12). 4) Realiza un gesto característico del rubro. 5) `IDLE`. |
| **Expresiones** | Orgullo juguetón. |
| **Deformación** | Menisco orgánico donde crece el accesorio. |
| **Duración** | 2 s. |
| **Finalización** | Accesorio y perfil de comportamiento activos. |
| **Interrupción** | El accesorio aparece directamente sin transición. |
| **Reduced-motion** | El accesorio aparece con un fundido ≤ 200 ms. |
| **Eventos** | `mascot:business_changed`. |

### A16 — Adaptación estacional

| Campo | Especificación |
|---|---|
| **Propósito** | Acompañar festividades configurables. |
| **Disparador** | 🧩 `mascot:seasonal_event { eventId }` (calendario configurable, §13). |
| **Estado inicial** | `IDLE`. |
| **Secuencia** | 1) Saludo breve. 2) Genera el accesorio estacional. 3) Expresión festiva y gesto. 4) Mantiene el accesorio mientras dure la ventana del evento. |
| **Expresiones** | Alegría/juego según el evento. |
| **Deformación** | Menisco de accesorio; sin cambiar anatomía. |
| **Duración** | 2,5 s (el accesorio persiste mientras dure el evento). |
| **Finalización** | Vuelve a `IDLE` con accesorio. |
| **Interrupción** | **Nunca** interrumpe una tarea compleja: se aplaza hasta `IDLE`. |
| **Reduced-motion** | Accesorio estático sin saludo animado. |
| **Eventos** | `mascot:seasonal_event`. |

---

## 8. Estados emocionales

### 8.1 Catálogo

| Estado | Descripción | Rostro/postura | Antenas |
|---|---|---|---|
| `IDLE` | Reposo atento. | Ojos neutros, parpadeo natural. | Balanceo mínimo. |
| `CURIOUS` | Algo llamó su atención. | Ojos ligeramente más abiertos, cabeza inclinada. | Erguidas. |
| `HAPPY` | Contenta. | Boca suavizada, ojos más redondeados. | Alegres, rebote. |
| `SURPRISED` | Sorpresa. | Ojos muy abiertos, boca en "O". | Erizadas. |
| `THINKING` | Procesa. | Mirada arriba/lateral, ceño implícito. | Una golpetea. |
| `WORKING` | Trabaja activamente. | Entrecerrados, concentrada. | Hacia atrás. |
| `EXPLAINING` | Explica con gestos. | Ojos al usuario, gestos de mano. | Siguen la cadencia. |
| `POINTING` | Señala un elemento. | Mirada al objetivo. | Hacia el objetivo. |
| `WAITING` | Espera sentada. | Calma, mirada al usuario. | Relajadas. |
| `TIRED` | Poca capacidad. | Párpados caídos. | Bajas. |
| `EXHAUSTED` | Sin capacidad (charco). | Ojos cerrados. | N/A (fundidas). |
| `RECOVERING` | Se reconstruye. | Ojos que parpadean confusos. | Brotan. |
| `ERROR` | Algo falló. | Ojos asimétricos, boca zigzag tensa. | Rígidas. |
| `SUCCESS` | Tarea confirmada. | Sonrisa, ojos brillantes. | Arriba. |
| `CONCERNED` | Advertencia, riesgo. | Cejas implícitas juntas. | Ligeramente caídas. |
| `PLAYFUL` | Juego, humor. | Ojo guiñado, gesto exagerado. | Balanceo vivo. |
| `MULTIPLYING` | Dividiéndose en agentes. | Foco, calma. | Metaball. |
| `FUSING` | Absorbiendo un proveedor. | Curiosidad, atención. | Metaball. |
| `TRANSFORMING` | Cambiando de forma (Arquitecto, accesorios). | Concentración. | Variable. |

### 8.2 Transiciones permitidas

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CURIOUS: scroll_discovery / cambio de contexto
    IDLE --> WAITING: sin actividad > 4 s
    IDLE --> WORKING: task_started
    IDLE --> THINKING: task_complex
    IDLE --> EXPLAINING: usuario pide ayuda
    IDLE --> PLAYFUL: sarcasmo / humor permitido
    IDLE --> TRANSFORMING: business_changed / seasonal_event
    IDLE --> FUSING: provider_connected
    CURIOUS --> POINTING: point_to_element
    CURIOUS --> IDLE: elemento fuera de vista
    POINTING --> IDLE: fin / objetivo invisible
    WAITING --> WORKING: task_started
    WAITING --> IDLE: entrada del usuario
    THINKING --> WORKING: plan listo
    THINKING --> TRANSFORMING: nivel alto (Arquitecto)
    WORKING --> SUCCESS: task_completed
    WORKING --> ERROR: task_failed
    WORKING --> MULTIPLYING: agent_spawned
    WORKING --> TIRED: token_low
    TIRED --> EXHAUSTED: token_exhausted
    TIRED --> WORKING: capacidad suficiente
    WORKING --> EXHAUSTED: token_exhausted
    EXHAUSTED --> RECOVERING: capacity_restored
    RECOVERING --> IDLE: reconstrucción completa
    MULTIPLYING --> WORKING: agentes activos (supervisa)
    MULTIPLYING --> SUCCESS: agent_completed (todos)
    FUSING --> IDLE: fusión completa
    FUSING --> ERROR: conexión fallida
    TRANSFORMING --> IDLE: forma aplicada
    TRANSFORMING --> WORKING: tarea sigue
    SUCCESS --> IDLE: 2 s
    ERROR --> CONCERNED: error recuperable
    ERROR --> IDLE: usuario reconoce
    CONCERNED --> IDLE: resuelto
    EXPLAINING --> IDLE: explicación terminada
    PLAYFUL --> IDLE: gesto terminado
```

**Reglas de transición**
1. Solo se permiten las aristas del diagrama. Cualquier otra pasa **primero por `IDLE`**.
2. Desde `EXHAUSTED`, **la única salida** es `RECOVERING` (disparada por la aplicación).
3. Desde `EXPLAINING` no se entra a `PLAYFUL` ni a animaciones decorativas.
4. `ERROR` siempre es visible hasta que el usuario lo reconozca o se resuelva.
5. No hay transiciones aleatorias que contradigan la actividad en curso (ej. no bostezar mientras `WORKING`).

---

## 9. Voz y habla

> 🧩 Todo lo de esta sección es propuesto. Hoy **no existe** TTS, STT, lip-sync ni audio (solo el botón de permiso de audio de `Navbar.tsx`).

### 9.1 Voz oficial

| Atributo | Especificación |
|---|---|
| Idioma | Español latinoamericano neutro (sin regionalismos marcados ni voseo). |
| Timbre | Cálida. |
| Tono | Medio a ligeramente grave. |
| Dicción | Clara, articulación limpia. |
| Carácter | Inteligente, tranquila, ligeramente humorística. |
| Ritmo | Conversacional natural: 150–170 palabras/min, pausas en comas y puntos. |
| Énfasis | Subir levemente el tono y la duración en la palabra clave; evitar entonación monótona. |

### 9.2 Capacidades requeridas

| Capacidad | Notas |
|---|---|
| Texto a voz (TTS) | Proveedor o API del navegador por definir (⚠️ §22). |
| Voz a texto (STT) | Solo donde esté disponible; siempre con permiso explícito y alternativa de teclado. |
| Sincronía labial (lip-sync) | Basada en **fonemas → visemas**. |
| Expresiones durante el habla | Cejas implícitas, parpadeo, asentimientos y antenas acompañan la prosodia. |
| Animaciones de escucha | Cabeza ladeada, ojos atentos, antenas erguidas; micro-asentimientos. |
| Animaciones de habla | Boca, cabeza y gestos de mano. |
| Pausas | Cierre de boca, respiración leve. |
| Énfasis emocional | Alteran expresión y escala breve del gesto. |
| Subtítulos opcionales | Siempre disponibles; activados por defecto si el audio está apagado. |
| Voz activada/desactivada | Ajuste persistente por usuario; **voz apagada por defecto** hasta que el usuario la active. |

### 9.3 Movimiento de boca (sin apertura/cierre mecánico)

La boca es un **zigzag blanco**. Se anima deformando ese zigzag, no abriendo una mandíbula.

| Visema | Fonemas (español) | Forma del zigzag |
|---|---|---|
| Reposo | silencio | Zigzag cerrado, amplitud baja. |
| A | /a/ | Zigzag ancho y alto, centro elevado. |
| E | /e/ | Zigzag ancho, media altura. |
| I | /i/ | Zigzag ancho y bajo (sonrisa). |
| O | /o/ | Zigzag recogido en óvalo con dientes en pico. |
| U | /u/ | Zigzag muy recogido y estrecho. |
| M/B/P | /m b p/ | Zigzag cerrado (sellado) por 60–80 ms. |
| F/V | /f v/ | Zigzag con labio inferior hacia arriba. |
| T/D/L/N | /t d l n/ | Media apertura, lengua implícita (nodo blanco). |
| S/Z/Ch | /s z tʃ/ | Zigzag semi-cerrado con tensión. |
| Pausa | puntuación | Cierre suave 120–300 ms. |

**Anti-repetición:**
- Amplitud variable por sílaba (±15–25 %), jitter temporal de ±20 ms.
- Coarticulación: mezcla entre visemas (interpolación de 40–80 ms).
- Visemas sin vocal marcada (consonantes sueltas) reducen la amplitud.
- Insertar parpadeo, inclinación y asentimientos cada 2–4 frases.
- Nunca el mismo patrón de apertura más de 3 veces seguidas.

### 9.4 Diálogos de ejemplo

> Reglas de redacción: frases cortas; humor ligero; **nunca** afirmar éxito sin confirmación de la aplicación.

| Situación | Ejemplo |
|---|---|
| **Saludo** | "Hola, soy tu asistente. Cuéntame qué necesitas y lo ordenamos juntos." |
| **Espera** | "Aquí sigo. Tómate tu tiempo." / "¿Necesitas que te muestre algo?" |
| **Trabajando** | "Dame un momento, estoy armando esto." / "Casi listo con el primer paso." |
| **Errores** | "Eso no salió como esperaba. Esto fue lo que pasó: …" / "Algo falló; no te preocupes, tus datos están intactos. Intentémoslo otra vez." |
| **Tokens agotados** | "Me quedé sin energía por hoy. En cuanto se recargue vuelvo a estar al 100 %." |
| **Recuperación** | "Listo, estoy de vuelta. ¿Seguimos donde lo dejamos?" |
| **Éxito** (solo tras confirmación) | "Hecho: la aplicación confirmó que se guardó." |
| **Descubrimientos** | "Mira esto: aquí puedes ver tus planes." |
| **Preguntas** | "¿Prefieres pago único o suscripción?" |
| **Ayuda de negocio** | "Para tu restaurante puedo organizar pedidos y reservas desde un mismo lugar." |
| **Respuestas sarcásticas** | "Claro, déjame consultar mi bola de cristal… ah no, mejor miro tus datos." (solo en contexto relajado, nunca ante errores o pérdidas) |

### 9.5 Regla de veracidad

La mascota **jamás** dice que completó, guardó, envió, borró o conectó algo si la aplicación no emitió confirmación (`mascot:task_completed` / evento equivalente). Mientras tanto usa fórmulas de progreso: "estoy en ello", "esperando confirmación".

---

## 10. Ecosistema de agentes

### 10.1 Flujo oficial

1. La mascota principal pasa a **forma líquida** (charco).
2. El material líquido **se separa** en varias partes.
3. Cada parte genera una **mini-mascota** (escala ≈ 0,35).
4. Cada mini-mascota recibe una **identidad visual** (acento).
5. Cada una ejecuta una **tarea especializada**.
6. La mascota principal **supervisa/coordina**.
7. Al terminar, los agentes **regresan y se fusionan** en la principal.

```mermaid
sequenceDiagram
    participant App as Aplicación
    participant M as Mascota principal
    participant A as Agentes (mini-mascotas)
    App->>M: mascot:agent_spawned {agents[]}
    M->>M: Se licúa (charco)
    M->>A: Emergen N mini-mascotas con acento
    A->>App: Ejecutan tareas especializadas
    loop supervisión
        M->>A: Coordina/mira
        A-->>App: progreso / error
    end
    App->>M: mascot:agent_completed (todos)
    A->>M: Regresan y se fusionan
    M->>M: Se re-forma (IDLE)
```

### 10.2 Modelo de datos de un agente 🧩

```ts
// PROPUESTA — no existe en el proyecto
interface MascotAgent {
  id: string                 // identificador único
  providerId: string | null  // proveedor asociado (configurable)
  purpose: string            // propósito ("Atención WhatsApp", "Ventas"…)
  task: { id: string; label: string }
  accent: string             // color de acento configurable (no anatomía)
  state: 'spawning' | 'idle' | 'working' | 'waiting' | 'returning' | 'merged'
  execution: 'pending' | 'running' | 'paused' | 'done'
  error: { code: string; message: string } | null
  completion: { done: boolean; at?: string; result?: unknown }
}
```

### 10.3 Reglas

| Regla | Detalle |
|---|---|
| Límite visual | Máx. 6 mini-mascotas simultáneas en pantalla; el resto se agrupa como contador. |
| Identidad | La anatomía es idéntica; solo cambia el **acento** (anillo/marca/brillo) y el pequeño icono de rol. |
| Colores de proveedor | Configurables; **no** hardcodeados en la anatomía base (§4.1.3). |
| Logos | Fieles a las guías de marca del proveedor y solo donde esté permitido. |
| Alianzas | **Nunca** sugerir respaldo o asociación oficial. Añadir texto "No afiliado a…" donde corresponda. |
| Errores | Un agente con error muestra expresión `ERROR`, marcador visible y mensaje; no se oculta. |
| Supervisión | La principal mira al agente que reporta error o termina. |
| Accesibilidad | Alternativa en lista/tabla de agentes con estados textuales. |

---

## 11. Integración con proveedores

> ✅ Hoy **no existe ninguna integración** de proveedores de IA en el código. Todo lo siguiente es diseño propuesto.

| Aspecto | Política |
|---|---|
| Representación | Un proveedor se representa con **su símbolo oficial plano**, sin modificarlo (proporciones, color y forma fieles). |
| Permisos de marca | Se usan solo logos cuyo uso esté permitido por las guías de marca del proveedor. Si no hay permiso claro, se usa un **icono genérico** con el nombre en texto. |
| Afiliación | Jamás sugerir alianza, certificación o respaldo. |
| Marcador tras fusión | Punto/anillo pequeño con color configurable; es un **estado**, no una modificación de la anatomía. |
| Persistencia | El marcador depende del estado real de conexión (`provider_connected` / `provider_disconnected`). |
| Color | Configurable en un registro (⚠️ por definir dónde se guarda: config del tenant o Supabase). |
| Desconexión | La mascota **expulsa** el símbolo con la misma metáfora gooey inversa y retira el marcador. |
| Errores de conexión | Muestran `ERROR` y mensaje claro; no se simula éxito. |
| Secretos | La mascota **nunca** muestra claves ni tokens. |

---

## 12. Adaptación por negocio

### 12.1 Principios

- Los accesorios **crecen de la materia de la mascota** (mismo material, con menisco).
- La silueta base (§1.4) **no cambia**; solo se añaden elementos o varían ligeramente postura y gestos.
- El sistema se **extiende sin tocar el núcleo**: un nuevo rubro es **solo configuración** (perfil de apariencia).

### 12.2 Perfiles de ejemplo

| Rubro | Accesorio | Postura / proporciones | Gestos |
|---|---|---|---|
| **Restaurantes** | Pequeño **gorro de chef** orgánico. | Postura cercana, amable. | Gestos de servir, probar y revolver; sonrisa de servicio. |
| **Bufetes / Abogados** | **Corbata orgánica** discreta. | Postura más **formal**, espalda recta. | Gestos medidos; ajuste de corbata; asentimiento formal. |
| **Gimnasios** | Banda de cabeza o muñequeras orgánicas. | Proporciones **más atléticas** (hombros algo más anchos, pies firmes). | Movimientos **energéticos**: estiramientos, saltos, "flexión". |
| **Educación** | **Birrete de graduación**. | Postura abierta. | Gestos de enseñanza, señalar pizarra imaginaria, animaciones de **pensar y explicar**. |

### 12.3 Perfil configurable (propuesto)

```ts
// PROPUESTA — no existe en el proyecto
interface AppearanceProfile {
  id: string                         // 'restaurant', 'law', 'gym', 'education'…
  accessory?: { id: string; anchor: 'head' | 'neck' | 'chest' | 'hands' }
  posture?: 'default' | 'formal' | 'athletic' | 'friendly'
  gestures: string[]                 // ids de gestos permitidos
  behavior?: { energy: 0 | 1 | 2; formality: 0 | 1 | 2 }
  dialogueTone?: 'neutral' | 'formal' | 'energetic' | 'warm'
}
```

Se alinean con las categorías de `content/categories.ts` ✅ (Belleza & Estilo, Construcción/Industria/Hogar, Tecnología & Ingeniería, etc.). Para añadir un rubro: crear un nuevo perfil, un accesorio (asset) y, opcionalmente, gestos; **sin modificar el rig, los materiales ni la lógica base**.

### 12.4 Prioridad entre perfiles

`Evento estacional` **<** `Perfil de negocio` para accesorios del cuerpo (ver §13.3).

---

## 13. Comportamiento estacional

### 13.1 Eventos base

| Evento | Accesorio | Expresión / gesto |
|---|---|---|
| Navidad | Gorro navideño orgánico. | Saludo festivo, sonrisa cálida. |
| Halloween | Pequeña calabaza orgánica. | Expresión juguetona, "susto" amable. |
| Año Nuevo | Pequeño cono/lentes festivos. | Celebración con brillo `#FFFFFF`. |
| San Valentín | Pequeño corazón orgánico. | Mirada tierna, gesto amable. |
| Fiestas locales | Accesorio definido por la región. | Según la festividad. |
| Ocasiones de negocio | Definidas por el negocio (aniversario, promociones). | Configurables. |

### 13.2 Calendario configurable (sin fechas fijas de un solo país)

```ts
// PROPUESTA — no existe en el proyecto
interface SeasonalEvent {
  id: string
  label: string
  accessoryId: string
  rule:
    | { type: 'fixed'; month: number; day: number }           // 25 dic
    | { type: 'nthWeekday'; month: number; weekday: number; nth: number }
    | { type: 'range'; from: string; to: string }              // ISO
    | { type: 'custom'; resolver: string }                     // para fechas móviles (lunar, etc.)
  regions: string[]                                            // ['*'] o códigos ISO-3166
  window: { daysBefore: number; daysAfter: number }
  enabled: boolean
  scope: 'global' | 'tenant'                                   // negocio-específico
}
```

- Los eventos se resuelven por **región/zona horaria del negocio**, nunca por un único país embebido en el código.
- Cada negocio puede **activar, desactivar o crear** eventos.
- Las fechas móviles (Semana Santa, festividades lunares…) usan reglas `custom`.

### 13.3 Reglas

1. Un accesorio estacional **nunca interrumpe una tarea compleja** (se aplica en `IDLE`).
2. **Un solo accesorio de cabeza a la vez**: prevalece el del **negocio activo**, salvo que el evento esté configurado como `prioritario`.
3. Duración limitada por `window`; al terminar el accesorio se reabsorbe.
4. Sin sonidos estacionales sin consentimiento de audio.

---

## 14. Arquitectura de eventos

> 🧩 **Todos los nombres son propuestas.** El proyecto **no** tiene hoy ningún bus de eventos de mascota. No deben tratarse como APIs existentes.

### 14.1 Eventos propuestos

| Evento | Payload sugerido | Origen | Animación(es) |
|---|---|---|---|
| `mascot:first_encounter` | `{ returning: boolean }` | Layout/Provider | A01 |
| `mascot:task_started` | `{ taskId, kind }` | Cualquier módulo | A02, A10 |
| `mascot:task_progress` | `{ taskId, done, total }` | Cualquier módulo | A11, A12 |
| `mascot:task_completed` | `{ taskId, result? }` | Cualquier módulo | SUCCESS, A02 fin |
| `mascot:task_failed` | `{ taskId, error }` | Cualquier módulo | ERROR |
| `mascot:task_complex` | `{ taskId, steps, level }` | Planificador | A11, A12 |
| `mascot:token_low` | `{ remainingPct }` | Medición de uso | A06 |
| `mascot:token_exhausted` | `{ resetAt? }` | Medición de uso | A07 |
| `mascot:capacity_restored` | `{}` | Medición de uso | A08 |
| `mascot:deletion_confirmed` | `{ itemId, itemLabel }` | UI de confirmación | A09 |
| `mascot:scroll_discovery` | `{ targetId, reason }` | Observador de scroll | A03 |
| `mascot:point_to_element` | `{ selector, durationMs? }` | Onboarding/ayuda | A04 |
| `mascot:provider_connected` | `{ providerId }` | Módulo de integraciones | A14 |
| `mascot:provider_disconnected` | `{ providerId, reason? }` | Módulo de integraciones | A14 inversa |
| `mascot:agent_spawned` | `{ agents[] }` | Orquestador | A13 |
| `mascot:agent_completed` | `{ agentId, result? }` | Orquestador | A13 fin |
| `mascot:agent_failed` | `{ agentId, error }` | Orquestador | ERROR por agente |
| `mascot:business_changed` | `{ categoryId }` | Perfil de negocio | A15 |
| `mascot:seasonal_event` | `{ eventId }` | Calendario | A16 |
| `mascot:voice_started` | `{ utteranceId }` | Motor de voz | Habla |
| `mascot:voice_finished` | `{ utteranceId }` | Motor de voz | Fin de habla |

### 14.2 Ejemplo de emisión y consumo 🧩

```ts
// PROPUESTA — ilustrativo, no existe en el proyecto
mascotBus.emit('mascot:token_exhausted', { resetAt: '2026-12-17T00:00:00Z' })

mascotBus.on('mascot:token_exhausted', (e) => {
  controller.request({ id: 'A07', priority: 1, payload: e })
})
```

### 14.3 Principios

- **La aplicación emite hechos**; la mascota **reacciona**. La mascota nunca asume resultados.
- Eventos **idempotentes**; si se repite el mismo, no se re-dispara la animación (ver cooldowns).
- Los eventos son **tipados** (TypeScript) y documentados en un solo archivo de contrato.
- Todos los eventos críticos tienen una **alternativa de texto/UI** (no solo animación).

---

## 15. Prioridad e interrupciones

### 15.1 Niveles (1 = más alto)

| Nivel | Categoría | Ejemplos |
|---|---|---|
| 1 | Estado crítico del sistema | `token_exhausted`, `token_low`, `capacity_restored`, error crítico |
| 2 | Interacción solicitada por el usuario | Explicación pedida, A04 a petición, respuesta hablada |
| 3 | Confirmación de acción destructiva | A09 |
| 4 | Ejecución de tareas | A02, A10, A11, A12 |
| 5 | Descubrimiento contextual importante | A01, A03, A15 |
| 6 | Actividad de agentes | A13, A14 |
| 7 | Animaciones ociosas / decorativas | A05, A16, microgestos |

### 15.2 Reglas de interrupción

| Regla | Detalle |
|---|---|
| Mayor prioridad interrumpe a menor | `token_exhausted` interrumpe `WORKING` (A02/A10/A11/A12). |
| No interrumpir al usuario | Una explicación solicitada **no** se interrumpe por animaciones ociosas. |
| Error importante | Interrumpe cualquier decoración inmediatamente. |
| Accesorio estacional | **No** interrumpe una tarea compleja (se aplaza). |
| Apuntar a lo invisible | **Prohibido**: antes de y durante A03/A04 se verifica visibilidad; si el elemento desaparece, se cancela en ≤ 250 ms. |
| A09 | No puede ser interrumpida por animaciones de menor prioridad; solo se cancela por acción del usuario o reversión de la app. |
| Misma prioridad | La que ya está en curso termina; la nueva se pone en cola (máx. 1) o se descarta. |
| Cola | Cola de 1 elemento con caducidad de 5 s; los eventos obsoletos se descartan. |

### 15.3 Cooldowns y anti-repetición

| Animación | Cooldown mínimo | Límite |
|---|---|---|
| A01 | Una vez por sesión | 1 / sesión |
| A03 | 60 s global; 1 por sección | 3 / sesión |
| A04 | 8 s | Solo con causa (usuario/onboarding) |
| A05 microgestos | 4–14 s aleatorios | No repetir el mismo 2 veces seguidas |
| A06 | 10 min | 1 / nivel de capacidad |
| A13 | 15 s | Máx. por tarea |
| A16 | 1 por evento y día | — |
| Humor/sarcasmo | 3 min | Nunca en errores/pérdidas |
| Frases habladas | No repetir la misma < 10 min | Rotar variantes |

### 15.4 Controlador (resumen de lógica) 🧩

```mermaid
flowchart TD
    E[Evento recibido] --> V{Válido y vigente?}
    V -- No --> X[Descartar]
    V -- Sí --> C{Cooldown / límite OK?}
    C -- No --> X
    C -- Sí --> P{Prioridad > actual?}
    P -- Sí --> I[Interrumpir: terminar actual con salida limpia]
    P -- No, igual --> Q[Cola de 1 / expira 5 s]
    P -- No, menor --> X
    I --> R{reduced-motion o low-power?}
    Q --> R
    R -- Sí --> L[Variante ligera / estática]
    R -- No --> F[Animación completa]
    L --> D[Ejecutar + anunciar a lector de pantalla si aplica]
    F --> D
```

---

## 16. Accesibilidad

| Requisito | Detalle |
|---|---|
| **Reduced-motion** | Respetar `prefers-reduced-motion` (✅ ya existe `useMotionPreferences`). Todas las animaciones tienen alternativa estática o fundido ≤ 200 ms (fichas de §7). |
| **Controles de audio** | Botón de sonido **visible y siempre accesible** (✅ existe el botón en `Navbar`; hoy solo gestiona permiso/estado). Audio **desactivado por defecto**. Sin sonidos intrusivos ni reproducción automática. |
| **Subtítulos** | Opcionales; activados por defecto si el audio está apagado. Contraste AA mínimo. |
| **Lectores de pantalla** | Los estados críticos (agotamiento, error, éxito) se anuncian con `aria-live` (`polite`/`assertive` según criticidad). La mascota es decorativa salvo texto asociado (`aria-hidden` en lo meramente decorativo). |
| **Teclado** | La mascota **no captura foco** ni teclas; sus controles (silenciar, ocultar, ayuda) son botones normales con foco visible. Sin trampas de foco. |
| **No bloquear** | Nunca cubre formularios, campos ni navegación; permite `pointer-events: none` en su capa decorativa. |
| **Objetivos táctiles** | Controles ≥ 44×44 px. |
| **Control del usuario** | Opción para **ocultar/pausar** la mascota, reducir animaciones y desactivar el habla. |
| **Contenido destellante** | Nada que parpadee > 3 veces por segundo; la llama (A09) usa luz suave. |
| **Color** | La información nunca se transmite solo por color (el azul de recuperación va con texto/icono). |
| **Cambio de contexto** | Ninguna animación cambia el foco o navega sin acción del usuario. |

---

## 17. Rendimiento

| Aspecto | Estrategia |
|---|---|
| **Pausar fuera de vista** | `IntersectionObserver` + `document.visibilityState`: pausar render/animación si la mascota o la pestaña no son visibles. |
| **Sin render en segundo plano** | Cancelar `requestAnimationFrame`/timers y suspender `AudioContext`/TTS en pestaña oculta. |
| **Modo de bajo consumo** | Activar con `lowPerformance` (✅ `lib/motion.ts`: móvil, ≤ 2 núcleos, sin WebGL), batería baja o `prefers-reduced-data`. |
| **Calidad reducida** | Niveles: **Alta** (metaballs/3D) → **Media** (sprites con menos fotogramas) → **Baja** (poses estáticas con fundidos). |
| **Móvil** | Spritesheets/atlas comprimidos (WebP/AVIF), resolución ≤ 2×, sin simulación de fluidos en vivo. |
| **Carga diferida** | Cargar la mascota después del contenido crítico (LCP); *lazy* por estado/animación; precarga solo de `IDLE` + A01. |
| **Presupuesto sugerido** | JS de mascota ≤ 60 KB gzip (sin motor 3D) · atlas inicial ≤ 300 KB · 60 fps objetivo, degradación a 30 fps antes de saltar fotogramas. |
| **Un solo bucle** | Un único loop de animación compartido (no un `setInterval` por animación). |
| **Memoria** | Liberar texturas de animaciones no usadas; máx. 6 agentes en pantalla (§10). |
| **Medición** | Métricas propuestas: duración de frames, long tasks, tiempo de primera animación; registro opcional con consentimiento. |

---

## 18. Hoja de ruta de implementación

> Ninguna fase está implementada. La única base real hoy es el rig 2D de Pro (Fase 1 parcial).

| Fase | Contenido | Depende de | Estado |
|---|---|---|---|
| **1** | Identidad del personaje, modelo base, comportamiento *idle*, parpadeo y **primer encuentro (A01)**. | Este documento; assets existentes ✅ | 🟡 Parcial: rig Pro 2D e *Idle* (Blender) ✅; sin integración web ni parpadeo/A01. |
| **2** | Habla, expresiones, señalar (A04) y estación de trabajo (A02). | Fase 1; decisión TTS (§22); catálogo de visemas | 🧩 Propuesto |
| **3** | Fatiga (A06), charco (A07) y recuperación (A08). | Fase 1; métrica de capacidad real (tokens/créditos) | 🧩 Propuesto; hoy **no existe** medición de capacidad. |
| **4** | Poderes líquidos, calculadora (A10), construcción (A11), modo Arquitecto (A12). | Fase 3 (técnica gooey); controlador de eventos | 🧩 Propuesto |
| **5** | Múltiples agentes (A13) y fusión de proveedores (A14). | Fase 4; **integraciones reales con proveedores** (no existen) | 🧩 Propuesto |
| **6** | Adaptaciones por negocio (A15) y estacionales (A16). | Fase 1; categorías ✅; calendario configurable | 🧩 Propuesto |
| **7** | Interacción avanzada, optimización y personalidad ampliada. | Fases 1–6; métricas de rendimiento | 🧩 Propuesto |

### 18.1 Diseño conceptual vs implementado

| Elemento | Concepto | Implementado |
|---|---|---|
| Identidad, lore y paleta | ✅ definido en este documento | — |
| Assets Pro / Max / Ultra | — | ✅ en `public/mascota/` |
| Rig 2D de Pro + Idle + Alerta | — | ✅ en `mascota-pro/` (fuera de la web) |
| Botón de sonido (permiso) | — | ✅ en `Navbar` (sin audio) |
| Preferencias de movimiento | — | ✅ `lib/motion.ts` |
| Efecto gooey en botones | — | ✅ `GoeyButton`, `ANIMACIONES.md` |
| Controlador de eventos / máquina de estados | 🧩 | ❌ |
| Catálogo A01–A16 | 🧩 (A-Idle/Alerta parciales en Blender) | ❌ en la web |
| Voz, TTS, STT, lip-sync | 🧩 | ❌ |
| Agentes y proveedores | 🧩 | ❌ |
| Medición de tokens/capacidad | 🧩 | ❌ |

---

## 19. Pautas de expansión futura

1. **Nuevos rubros:** añadir un `AppearanceProfile` (§12.3) y un accesorio; no tocar rig ni materiales base.
2. **Nuevas animaciones:** usar la ficha de §7.1 completa (13 campos) y registrarla con ID `A17+`; definir prioridad, cooldown y alternativa reduced-motion **antes** de animarla.
3. **Nuevos eventos:** prefijo `mascot:`, payload tipado, documentado en un único contrato; no emitir eventos sin consumidor definido.
4. **Nuevos estilos de render:** respetar la silueta (§1.4) y las capas de material (§5).
5. **Nuevos proveedores:** registrar color/logo configurable; verificar permisos de marca; nunca modificar la anatomía.
6. **Nuevos idiomas:** mantener personalidad y reglas de veracidad; adaptar visemas y diálogos.
7. **Compatibilidad hacia atrás:** versionar el contrato de eventos y perfiles.
8. **Evolución del lore:** solo si refuerza una función del producto; sin universos paralelos.
9. **Revisión:** todo cambio al personaje se refleja primero en este documento.

---

## 20. Reglas de diseño no negociables

1. **Silueta inviolable** (§1.4): cabeza grande, dos antenas con gota, ojos blancos angulados, boca y pecho en zigzag, pies blancos.
2. **No es un robot, ni un simbionte de cómic, ni un monstruo.**
3. **Original:** nunca imitar a Ultron ni a ningún personaje existente (A12 incluido).
4. **Negro dominante sin superficies planas** (salvo el pixel art Pro por su lenguaje) y **paleta oficial** (`#000000`, `#E4E6EF`, `#FFFFFF`, `#F0F1FA`); colores contextuales solo temporales.
5. **Veracidad absoluta:** no afirma éxito sin confirmación de la aplicación.
6. **A09 solo visual:** jamás ejecuta una eliminación real.
7. **No bloquea la usabilidad:** nunca cubre ni intercepta formularios, navegación, foco o scroll.
8. **Nunca señala lo que no es visible.**
9. **Audio apagado por defecto**, sin sonidos intrusivos.
10. **Respeto total a `prefers-reduced-motion`** con alternativa para cada animación.
11. **Prioridad e interrupciones** de §15 siempre; sin animaciones contradictorias simultáneas.
12. **Los accesorios nacen de su propia materia** y no reemplazan su identidad.
13. **Sin afiliación implícita** con proveedores; logos fieles y solo con permiso.
14. **Las fechas y festividades son configurables**; ninguna se codifica para un solo país.
15. **Humor nunca hacia el usuario** ni en errores o pérdidas.
16. **Este documento manda:** si algo en el código lo contradice, se corrige el código o se actualiza el documento con decisión explícita.

---

## 21. Arquitectura técnica propuesta (módulos A–J) 🧩

> Esta sección es una **propuesta**. No debe sustituir lo existente (`framer-motion`, `gsap`, `lenis`, `lib/motion.ts`). Se recomienda **reutilizarlos** y añadir módulos aislados, sin tocar el código actual.

```mermaid
flowchart LR
    subgraph App[Aplicación]
      EV[Eventos de dominio]
      UI[UI / Rutas]
    end
    EV --> H
    subgraph Mascota
      H[H. Controlador por eventos\nprioridad + cooldowns]
      A[A. Modelo y rig]
      B[B. Materiales y shaders]
      C[C. Animación facial]
      D[D. Deformación corporal]
      E[E. Líquido gooey]
      F[F. Multiplicación de agentes]
      G[G. Voz y lip-sync]
      I[I. Adaptación negocio/estación]
      J[J. Accesibilidad y rendimiento]
    end
    H --> A & C & D & E & F & G & I
    A --> B
    J --> H
```

| Módulo | Responsabilidad | Tecnología sugerida (a validar) |
|---|---|---|
| **A. Modelo y rig** | Anatomía, huesos, partes, poses base. | Rig 2D cutout ✅ (Blender, `mascota-pro/`) exportado a spritesheets/atlas o JSON de huesos. Para 3D: glTF. ⚠️ decidir 2D vs 3D (§22). |
| **B. Materiales y shaders** | Capas de material (§5), estados. | Canvas/WebGL; en 2D: *tintes* y *overlays* sobre sprites. |
| **C. Animación facial** | Ojos, cejas implícitas, parpadeo, boca, visemas. | Capas de sprite por parte; interpolación; `framer-motion`/GSAP para curvas. |
| **D. Deformación corporal** | Squash & stretch, respiración, antenas secundarias. | GSAP timelines o resortes (spring). |
| **E. Líquido gooey** | Charco, metaballs, fusión. | **Filtro SVG goo** (`blur + contrast`, ya validado en ✅ `ANIMACIONES.md`) o shader metaball en canvas. |
| **F. Multiplicación de agentes** | Instancias, escalas, acentos, supervisión. | Pool de instancias; datos desde `MascotAgent` (§10.2). |
| **G. Voz y lip-sync** | TTS/STT, fonema→visema, subtítulos. | Web Speech API u otro proveedor (⚠️ §22); mapa de visemas (§9.3). |
| **H. Controlador por eventos** | Prioridad, cola, cooldowns, interrupciones, máquina de estados (§8, §15). | Máquina de estados finitos (ej. propia o XState, ⚠️ evaluar dependencia). |
| **I. Adaptación negocio/estación** | Perfiles de apariencia y calendario (§12–13). | Datos JSON/DB; accesorios como capas extra. |
| **J. Accesibilidad y rendimiento** | Reduced-motion, bajo consumo, pausa por visibilidad, `aria-live`. | `lib/motion.ts` ✅, `IntersectionObserver`, `visibilitychange`. |

### 21.1 Contratos clave

- **Un solo punto de entrada**: `MascotProvider` (propuesto) expone `request(animationId)`, `setState()` y suscripción a eventos.
- **Sin acoplamiento**: ningún componente de negocio importa módulos A–G directamente; solo emite eventos (§14).
- **Datos, no código**, para perfiles, accesorios, calendario y diálogos.
- **Render desacoplado**: el controlador decide *qué*; el renderizador (sprites/Canvas/WebGL) decide *cómo*.

---

## 22. Preguntas arquitectónicas sin resolver ⚠️

1. **Nombre oficial de la mascota** y su relación con **"Ladin IA"** y la marca "Nombre Pendiente".
2. **2D vs 3D:** ¿un único estilo en producción (p. ej. 2D con spritesheets) o conviven Pro (pixel), Max (vector) y Ultra (3D)? Esto define módulos A, B y E.
3. **Motor de render:** sprites/Canvas/SVG vs WebGL (three.js, no instalado) vs Rive/Lottie (no instalados). Este documento no instala nada.
4. **Origen de la medición de capacidad** (tokens/créditos): hoy no existe; ¿se guardará en Supabase y quién emite `token_low`/`token_exhausted`?
5. **Proveedores de IA:** ¿cuáles y con qué contrato? Sin integración no hay A13/A14 reales.
6. **Voz:** ¿Web Speech API (gratuita, calidad variable) o servicio TTS de pago? ¿Licencia de la voz? ¿STT permitido por privacidad?
7. **Dónde viven los perfiles y el calendario:** archivos de contenido (`content/`) vs base de datos por negocio.
8. **Paleta de recuperación azul:** validar con `DESIGN.md` (que prohíbe acentos chillones) como excepción acotada.
9. **Ubicación en pantalla:** ancla fija (esquina), integrada a secciones o ambas; interacción con el menú fijo y los botones Goey.
10. **Persistencia:** ¿qué se recuerda entre sesiones (primer encuentro, ajustes de voz)? `localStorage` vs perfil de usuario.
11. **Privacidad/analítica:** ¿se medirán interacciones con la mascota y con qué consentimiento?
12. **Soporte de dispositivos mínimos** y presupuesto de rendimiento definitivo.

---

## Apéndice A — Mapa rápido de archivos existentes relevantes

| Archivo / carpeta | Relevancia |
|---|---|
| `public/mascota/{pro,max,ultra}.webp` | Assets de mascota por modo. |
| `mascota-pro/` | Rig Blender, partes PNG, render, GIFs, scripts. |
| `content/plans.ts` | Textos de planes y mención de "Ladin IA". |
| `components/sections/PlansSection.tsx` | Muestra las mascotas en planes. |
| `components/ui/Navbar.tsx` | Botón de sonido (permiso de `AudioContext`). |
| `components/ui/GoeyButton.tsx` + `ANIMACIONES.md` | Técnica gooey reutilizable. |
| `lib/motion.ts` | Preferencias de movimiento y bajo rendimiento. |
| `DESIGN.md` | Sistema de diseño del sitio (paleta/estilo). |
| `ROADMAP_MAESTRO.md`, `decisiones/ADR-0001.md` | Planes y decisiones del proyecto (no modificados). |

## Apéndice B — Glosario

| Término | Definición |
|---|---|
| Visema | Forma visual de la boca correspondiente a un fonema. |
| Metaball / gooey | Fusión visual orgánica de formas por mezcla de campos. |
| Menisco | Unión curva y convexa entre dos masas líquidas. |
| Cutout rig | Esqueleto 2D donde cada parte es una pieza rígida. |
| Reduced-motion | Preferencia del sistema para minimizar animaciones. |
