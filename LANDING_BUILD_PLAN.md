# PLAN DE CONSTRUCCIÓN — LANDING PAGE CINEMATOGRÁFICA

> **Este documento es la orden de trabajo para Claude Code.** Describe QUÉ construir, CON QUÉ archivos, EN QUÉ orden (por fases) y con QUÉ reglas. Se construye por fases; no todo de golpe.
>
> **Ubicación del proyecto:** `D:\Saas\LadinPage\`
> **Documentos hermanos:** `CONTEXTO_MAESTRO.md` (plataforma completa) y `CONTEXTO_LANDING_PAGE.md` (visión cinematográfica y sistema de color). Si algo contradice esos documentos, se avisa y se decide con Erick.

---

## 0. CÓMO USA CLAUDE CODE ESTE DOCUMENTO

1. Leer este documento completo + los dos hermanos antes de escribir código.
2. Construir **por fases** (sección 9). No pasar de fase sin que la anterior corra y esté verificada (Playwright + revisión de Erick).
3. Todo el contenido (textos, nombre de marca, categorías, precios) sale de archivos de configuración, **nunca incrustado** en componentes ni quemado en los videos.
4. Reglas de rendimiento y accesibilidad de la sección 8 son **obligatorias desde el primer commit** de cada sección.
5. Registrar cada fase en `CHANGELOG.md`.

---

## 1. ARCHIVOS Y RUTAS (materia prima ya existente)

### 1.1 Videos (ya generados con Higgsfield)
Carpeta: `D:\Saas\imagenes\Ladinpage\`

| Archivo | Uso | Orden |
|---|---|---|
| `intro.*` | Sección INTRO (con nombre de marca en overlay) | — |
| `clip1.*` | Hero — beat 1 (misterio, sol naciendo en el borde) | 1 |
| `clip2.*` | Hero — beat 2 (revelación + luces de ciudad) | 2 |
| `clip3.*` | Hero — beat 3 | 3 |
| `clip4.*` | Hero — beat 4 (escala / alejamiento) | 4 |

> `clip1→clip4` forman **una sola secuencia continua** de descenso/recorrido para el scroll-scrubbing (sección 3). Concatenar en ese orden.

### 1.2 Imágenes de categorías
Carpeta raíz: `D:\Saas\imagenes\`

Estructura esperada por categoría (leer dinámicamente, no hardcodear nombres):
```
D:\Saas\imagenes\
├── Salud & Bienestar\
│   ├── Salud & Bienestar.*      ← PORTADA de la categoría (mismo nombre que la carpeta)
│   ├── <negocio 1>.*            ← ~10 imágenes de negocios/subcategorías
│   ├── <negocio 2>.*
│   └── ...
├── Gastronomía\ ...
├── Comercio & Retail\ ...
├── Educación & Formación\ ...
├── Tecnología & Ingeniería\ ...
├── Servicios Profesionales\ ...
├── Belleza & Estilo\ ...
└── Construcción, Industria & Hogar\ ...
```

**Reglas de lectura:**
- La imagen cuyo nombre coincide EXACTO con el nombre de la carpeta = **portada de categoría** (la que se anima en la sección de categorías).
- Las demás imágenes de la carpeta = **negocios/subcategorías** (la baraja de cartas dentro de la categoría).
- **EXCLUIR cualquier imagen/carpeta de "admin"** o panel de control: eso es del centro de control interno, NO va en la landing.
- Generar automáticamente un `content/categories.ts` a partir de esta estructura de carpetas (id, nombre, ruta de portada, lista de negocios con sus rutas). Si se agrega una carpeta nueva, se regenera el config; nada hardcodeado.

---

## 2. PENDIENTES (no bloquean la landing)

| Elemento | Estado | Placeholder mientras tanto |
|---|---|---|
| Video de la IA ("Eva" / organismo cósmico) | ⏳ en espera (la IA aún no está construida) | Dejar sección con imagen estática o fondo de color + texto; marcar `TODO: video IA` |
| Video de Pricing (ascenso/atmósfera) | ⏳ en espera | Fondo estático o gradiente cinematográfico detrás de las tarjetas de precio |

La landing se construye completa con lo que hay; estos dos videos se enchufan después sin rehacer nada (sus secciones ya quedan maquetadas).

---

## 3. EL EFECTO SCROLL (cómo se hace técnicamente)

**No es un `<video>` reproduciéndose.** Es *scroll-scrubbing*: el scroll controla qué fotograma se muestra. Pipeline:

1. **Extraer frames** de cada video con ffmpeg (Claude Code lo corre en la máquina):
   ```
   ffmpeg -i intro.mp4      -vf fps=24 frames/intro/f_%04d.webp
   ffmpeg -i clip1.mp4      -vf fps=24 frames/hero/a_%04d.webp
   ffmpeg -i clip2.mp4      -vf fps=24 frames/hero/b_%04d.webp
   ffmpeg -i clip3.mp4      -vf fps=24 frames/hero/c_%04d.webp
   ffmpeg -i clip4.mp4      -vf fps=24 frames/hero/d_%04d.webp
   ```
   (Los frames del hero quedan en orden a→b→c→d = secuencia continua.)
2. **Optimizar** a WebP/AVIF, 2 tamaños (desktop ~1920px, móvil ~1080px). Comprimir fuerte.
3. **Precargar** la secuencia de la sección al acercarse (con indicador de progreso).
4. **Scroll-scrubbing con GSAP ScrollTrigger:** mapear `scroll progress (0→1)` a `frame index (0→N)` y dibujar el frame en un `<canvas>`. El texto/overlay aparece sincronizado con el mismo progress.
5. **Fallback:** en móvil de gama baja o `prefers-reduced-motion`, mostrar 1 frame estático (o el `<video>` en loop suave) + fade del texto. Nunca trabar el scroll.

> Nota: si el número de frames es muy alto, submuestrear (fps 12–15 basta para scroll; el "tiempo" lo pone el usuario). Medir peso total y ajustar.

---

## 4. ESTRUCTURA DE LA LANDING (secciones en orden)

> Orden pensado para que primero enamore (cine) y luego convenza (confianza + claridad), siguiendo el modelo de decisión: orientación → credibilidad → esfuerzo → acción.

### 4.1 INTRO — Activación
- Fondo: frames de `intro` (scroll-scrubbing corto) o video en loop.
- **Nombre de marca en overlay** (texto encima, NO en el video). Sale de `content/copy.ts → brandName`. Ahora se pone en tipografía normal, centrado; la animación de aparición se refina después.
- Al terminar → transición a Hero.

### 4.2 HERO — El planeta (el "wow")
- Fondo: secuencia `clip1→clip4` con scroll-scrubbing (el descenso/recorrido cinematográfico).
- **Texto sincronizado con el scroll** (durante y después). Sale de `copy.ts`. Ejemplo de beats (editable):
  - *"Millones de negocios."*
  - *"Una sola plataforma."*
  - *"Impulsada por inteligencia artificial."*
- CTA principal aparece al final del hero (glow Atmosphere Blue).

### 4.3 CLAIM / PROPUESTA DE VALOR
- Una sola frase potente (H1 corto, <8 palabras idealmente) que diga QUÉ cambia para el usuario, no qué es el producto.
- Subtítulo con el beneficio concreto.
- Contenido desde `copy.ts`.

### 4.4 CATEGORÍAS — exploración
- Cards ENORMES, una por categoría, usando la **portada** de cada carpeta (sección 1.2).
- Animación de entrada al hacer scroll (parallax + profundidad; la card activa crece, las demás se atenúan). Filosofía Lusion: se mueve la información, no la cámara.
- Cada card muestra: imagen de portada, nombre de la categoría, nº de negocios.
- Al hacer click en una categoría → sección 4.5.

### 4.5 DENTRO DE UNA CATEGORÍA — baraja + zoom + scroll horizontal
Flujo (esto es el corazón interactivo, estilo Lusion "entrar a un proyecto"):

1. **Baraja de cartas:** al entrar a la categoría, aparecen los ~10 negocios como una baraja/mazo de cartas (las imágenes de negocios de esa carpeta).
2. **Selección:** el usuario elige un negocio. La carta seleccionada **viaja al centro**, las demás se apartan/atenúan.
3. **Zoom de entrada:** la carta central hace zoom + blur + profundidad (transición cinematográfica en Three.js/GSAP, en tiempo real, partiendo de la posición donde se hizo click — NO un video pre-grabado).
4. **Scroll horizontal (estilo lusion.co):** dentro del negocio, un recorrido horizontal muestra: capturas/imágenes del sistema, features, la IA trabajando, datos moviéndose, automatizaciones. Demo viva, no capturas estáticas donde se pueda.
5. **Salida:** zoom-out de regreso a la baraja / a las categorías.

> El scroll horizontal se hace con GSAP (translateX atado al scroll vertical) + Lenis. Cada negocio lee su contenido de `content/`.

### 4.6 PRICING — por categoría
- **Cada categoría tiene su propio pricing** (los precios difieren por rubro; no es lo mismo una ferretería que una clínica).
- Desde la sección de una categoría (y desde su vista de negocio) hay un acceso "Ver precios" que lleva al pricing **de esa categoría**.
- Estructura de planes en tarjetas de cristal (glassmorphism), 3–4 planes. Fondo: video de ascenso (pendiente) o gradiente cinematográfico por ahora.
- **Los precios NUNCA se hardcodean ni van en el video.** Salen de `content/pricing.ts`, keyed por categoría (y a futuro, del servidor). Cambiar un precio = editar config, no regenerar nada.
- Interacción: hover eleva la tarjeta + glow + revela el precio con light-sweep. Las otras se atenúan. El usuario compara y elige.
- Colocar una prueba/valor junto a las tarjetas (cuando exista) para reducir fricción.

### 4.7 SECCIONES DE CONFIANZA Y CIERRE (profesionales — ver sección 5)
Cómo funciona → Por qué nosotros → Prueba social → Seguridad → FAQ → CTA final → Footer.

---

## 5. QUÉ MÁS DEBE TENER PARA SER PROFESIONAL (investigado)

Además del espectáculo cinematográfico, una landing SaaS que convierte necesita responder cuatro preguntas del visitante: *¿estoy en el lugar correcto? ¿esto resuelve mi problema? ¿puedo confiar? ¿por qué ustedes?*. Secciones a incluir (maquetar ahora, poblar cuando haya datos reales):

1. **Propuesta de valor única y clara** — un solo objetivo por página. Titular corto y orientado al beneficio, no a la feature. (Ej. estilo Notion "Meet the night shift": la IA como equipo, no como función.)
2. **Cómo funciona** — 3 pasos simples. Reduce el "¿qué tan difícil es adoptarlo?".
3. **Por qué nosotros / diferenciadores** — tabla o bloques comparativos con la ventaja real (WhatsApp-native, español, mercado local, IA que atiende 24/7). Feature → beneficio concreto ("IA que responde a tus clientes a las 3am, sin que contrates a nadie").
4. **Prueba social** (cuando existan clientes): logos de clientes, testimonios con resultados concretos ("+X% ventas"), casos. Ubicarla cerca de los CTA y del pricing (reduce la fricción justo antes de decidir). *Mientras sean pre-lanzamiento: usar resultados de los proyectos reales ya entregados (Urban Fitness, Cruz Roja, etc.) como casos, con permiso.* No mostrar números que no impresionen.
5. **Seguridad / confianza** — mencionar cifrado, aislamiento de datos (RLS), backups. Badges cuando apliquen. Importante para decisiones B2B.
6. **FAQ** — 6 a 8 preguntas concretas en acordeón (mejor en móvil). Quita las últimas dudas.
7. **CTA final** — una sola acción dominante, alto contraste, visible. Texto que diga el resultado ("Empieza gratis", "Ver demo"). Se puede ofrecer una ruta secundaria (demo) sin competir con la principal.
8. **Footer** — enlaces, contacto, legal.

**Reglas transversales que salen de la investigación:**
- **Mobile-first de verdad:** la gran mayoría del tráfico llega por móvil; CTAs al alcance del pulgar, formularios cortos. La claridad en móvil impacta hasta la conversión posterior en desktop.
- **Velocidad:** cargar rápido pesa en conversión. El espectáculo no puede costar el rendimiento (sección 8).
- **Un solo foco por página / un CTA dominante.** No dividir la atención.
- **Consistencia visual y de tono** entre secciones (la marca se siente confiable cuando no hay saltos de estilo).
- **Precios adaptados al contexto local:** moneda en Bs., normas de impuestos/facturación Bolivia, expectativas locales.

---

## 6. STACK TÉCNICO (resumen; detalle en `CONTEXTO_LANDING_PAGE.md`)

- Next.js (App Router) · Tailwind (tokens de color 70/20/7/3) · Lenis (scroll suave) · GSAP + ScrollTrigger (scrubbing y timelines) · Framer Motion (microinteracciones) · React Three Fiber + Three.js + postprocessing (zoom de cartas, efectos) · Howler (sonido, más adelante, sólo tras interacción).
- MCP recomendados en Claude Code: **Context7** (docs de versión actualizadas de GSAP/Three/R3F), **Playwright** (verificar la UI por screenshot).
- ⚠️ Decisión pendiente Next.js vs Vite del `CONTEXTO_MAESTRO.md`: la landing va en Next.js como app aparte (`apps/landing` o esta carpeta). Confirmar con Erick y registrar como ADR.

---

## 7. SISTEMA DE CONTENIDO EDITABLE

```
content/
├── categories.ts   # generado desde las carpetas de D:\Saas\imagenes (portada + negocios)
├── copy.ts         # brandName, titulares, beats del hero, claims, CTAs, FAQ
├── pricing.ts      # planes POR categoría (sin precios reales hardcodeados → config/servidor)
└── media.ts        # rutas a videos/frames por sección
```
Los componentes LEEN de aquí. Cambiar nombre de marca, textos, categorías, precios o imágenes = editar estos archivos, nunca los componentes.

---

## 8. REGLAS DE RENDIMIENTO Y ACCESIBILIDAD (obligatorias)

1. `prefers-reduced-motion`: servir versión sin scrubbing pesado ni shaders.
2. Fallback en móvil/GPU baja: desactivar 3D pesado y liquid; usar frames estáticos o video en loop simple.
3. 60fps objetivo; el scroll **nunca** se traba por una animación.
4. Lazy-load de frames/imágenes/videos por sección; preload sólo lo crítico del Hero e Intro.
5. Sin audio auto-play.
6. Accesibilidad: foco visible, navegación por teclado, contraste (Soft White sobre Space Black cumple), `alt` en imágenes; los CTA y formularios funcionan aunque fallen los efectos.
7. Imágenes/frames en WebP/AVIF, bien dimensionados (desktop vs móvil).

---

## 9. PLAN POR FASES (así se lo pedimos a Claude Code)

> Una fase por tanda. No avanzar sin verificar la anterior con Playwright + ojo de Erick. Cada fase = commit + entrada en CHANGELOG.

- **F0 — Cimientos:** proyecto Next.js en `D:\Saas\LadinPage`, Tailwind con paleta 70/20/7/3, Lenis + GSAP global, estructura `content/`, generador de `categories.ts` desde las carpetas de imágenes (excluyendo admin). Entregable: sitio navegable, estático, con identidad de color. Sin efectos aún.
- **F1 — Pipeline de frames:** script ffmpeg que extrae y optimiza frames de `intro` y `clip1–4`; verificar peso y orden. Entregable: carpetas de frames listas + reporte de tamaño.
- **F2 — Intro + Hero (scrubbing):** Intro con nombre en overlay (desde `copy.ts`) + Hero con scroll-scrubbing de `clip1→clip4` y texto sincronizado. Con fallback y reduce-motion. Entregable: el "wow" funcionando en desktop y móvil.
- **F3 — Claim + Categorías:** propuesta de valor + sección de categorías con cards animadas (parallax/profundidad) leyendo portadas. Entregable: exploración de categorías fluida.
- **F4 — Entrar a categoría (baraja + zoom + scroll horizontal):** baraja de negocios → selección → zoom cinematográfico en R3F/GSAP → recorrido horizontal con contenido del negocio. Entregable: el flujo estilo Lusion completo para 1 categoría, luego replicado a todas por config.
- **F5 — Pricing por categoría:** tarjetas glass, interacción hover/reveal, precios desde `pricing.ts` por categoría, acceso desde cada categoría. Fondo estático (video de pricing pendiente). Entregable: pricing funcional y editable.
- **F6 — Confianza y cierre:** Cómo funciona, Por qué nosotros, Prueba social (con casos reales entregados), Seguridad, FAQ, CTA final, Footer.
- **F7 — Optimización y deploy:** presupuesto de performance, Lighthouse, lazy-load, WebP/AVIF, pulido de microinteracciones, deploy (Vercel o VPS+NGINX). Enchufar aquí el video de IA y el de pricing cuando existan.

---

## 10. RESUMEN DEL ESTADO ACTUAL

- ✅ Videos listos: `intro`, `clip1`, `clip2`, `clip3`, `clip4`.
- ✅ Imágenes de categorías y negocios: en `D:\Saas\imagenes\` (portada = nombre de carpeta; resto = negocios; admin excluido).
- ⏳ Pendientes (no bloquean): video IA, video pricing.
- ▶️ Siguiente acción: F0 (cimientos) → F1 (frames) → F2 (Intro + Hero).

---

*Cualquier cambio grande (stack, nº de categorías, técnica del scroll) se registra en `CHANGELOG.md` y, si aplica, como ADR.*
