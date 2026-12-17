# DESIGN.md — Sistema de diseño de LadinPage

> Galería de esculturas 3D sobre un plano lavanda esmerilado. Cada elemento de la interfaz es un objeto táctil apoyado sobre un suelo de galería pálido y ligeramente frío. El contenido 3D (frames del planeta) hace todo el trabajo dramático; la interfaz es acromática y silenciosa.

**Tema:** claro. Referencia de estilo: Lusion (lusion.co).
**Animaciones:** ver [ANIMACIONES.md](ANIMACIONES.md) (incluye el efecto Goey de los botones negros).

> **Regla de color:** la interfaz es acromática (lavanda, blanco, negro, grises) con **un único color de marca: azul mar oscuro `#0b2a4a`** (controles interactivos) y el rojo sol `#e5412d` solo como acento puntual. **No se usan colores chillones** — ni azul eléctrico, ni verde lima, ni violeta. *(Única excepción: el efecto Goey de los botones negros, que muestra una luz amarillo/azul solo al pasar el cursor — ver [ANIMACIONES.md](ANIMACIONES.md).)* Los únicos colores saturados permitidos viven *dentro* de las imágenes/frames 3D, nunca en la interfaz. Los estados (éxito/error) se resuelven con texto, iconos y peso tipográfico, no con colores de marca.

---

## 1. Colores

| Nombre | Valor | Token | Uso |
|---|---|---|---|
| Lavender Mist | `#f0f1fa` | `--color-lavender-mist` | Lienzo de **todas** las páginas. Nunca blanco puro como base. |
| Paper White | `#ffffff` | `--color-paper-white` | Tarjetas, superficies elevadas, texto sobre fondos oscuros |
| Ink | `#000000` | `--color-ink` | Todo el texto, títulos, iconos, enlaces |
| Black | `#000000` | `--color-ink` | **Relleno de los botones** y fondo del pie de página (mismo negro puro que el texto) |
| Graphite | `#2b2e3a` | `--color-graphite` | Etiquetas secundarias y superficies oscuras que no son botones |
| Haze | `#e4e6ef` | `--color-haze` | Bordes, divisores, estados deshabilitados |
| Slate Hollow | `#34393f` | `--color-slate-hollow` | Bandas oscuras, overlays, modales |
| Muted | `#6b6f7b` | `--color-muted` | Placeholder y texto de apoyo muy secundario (único gris de texto permitido) |
| **Azul mar oscuro** | `#0b2a4a` | `--color-sea-navy` (hsl 209 74% 16%) | **Color de marca para controles interactivos**: botón de alternancia líquido y barra deslizante líquida (estado activo/relleno). También en las caras laterales de los cubos Rubik de precios. Ver [ANIMACIONES.md → Controles líquidos](ANIMACIONES.md). |
| Rojo sol | `#e5412d` | `--color-sun-red` | Acento puntual: caras de los cubos Rubik, tachado del precio «normal» (marketing «GRATIS»). Nunca como fondo de interfaz. |
| Gris riel | `#d6d8e3` | `--color-rail` | Riel/pista inactiva de la barra líquida y del botón de alternancia apagado |

### Superficies

| Nivel | Nombre | Valor | Propósito |
|---|---|---|---|
| 0 | Lavender Canvas | `#f0f1fa` | Fondo de página |
| 1 | Paper Surface | `#ffffff` | Tarjetas y bloques |
| 2 | Haze Edge | `#e4e6ef` | Bordes y divisores |
| 3 | Black Plate | `#000000` | Botones, pie de página |
| 4 | Slate Hollow | `#34393f` | Fondo de carga del contenedor 3D, overlays (ya no se usa en botones) |

### Qué NO hacer con el color
- Sin azul eléctrico, sin lima, sin violeta, sin degradados decorativos, sin glassmorphism ni blur, sin glow/sombras de color.
- El foco de teclado y los inputs en foco usan **borde negro** (Ink), no color.
- Los estados de error/éxito usan texto + icono en Ink; nunca rojo/verde de marca.

---

## 2. Tipografía

**Familia:** Aeonik (sustitutos: **Inter**, Satoshi, General Sans, DM Sans). En este proyecto se usa **Inter**.
**Pesos:** solo `400` y `500`. Nunca negrita. `400` es el caballo de batalla; `500` para navegación, etiquetas y botones.
**Tracking:** `-0.02em` uniforme en todos los tamaños.
**Color de texto:** siempre `#000000` (sobre fondos oscuros, `#ffffff`).

| Rol | Tamaño | Line-height | Tracking | Token |
|---|---|---|---|---|
| caption | 12px | 1.5 | -0.24px | `--text-caption` |
| body-sm | 14px | 1.4 | -0.28px | `--text-body-sm` |
| body | 16px | 1.4 | -0.32px | `--text-body` |
| subheading | 20px | 1.2 | -0.4px | `--text-subheading` |
| heading-sm | 26px | 1.2 | -0.52px | `--text-heading-sm` |
| heading | 38px | 1.15 | -0.76px | `--text-heading` |
| heading-lg | 50px | 1.1 | -1px | `--text-heading-lg` |
| display | 144px | 0.9 | -2.88px | `--text-display` |

- Etiquetas, navegación y botones: **MAYÚSCULAS**, 14px, peso 500.
- Los titulares display comprimen el interlineado a 0.9: se sienten esculpidos, no compuestos.
- La jerarquía la crea el **tamaño**, no el color ni el peso.
- En móvil, el display se reduce con `clamp()` (mín. ~56px).

---

## 3. Espaciado, forma y elevación

**Unidad base:** 4px · **Densidad:** espaciosa.

| Token | Valor |
|---|---|
| `--spacing-4` | 4px |
| `--spacing-12` | 12px |
| `--spacing-16` | 16px |
| `--spacing-24` | 24px |
| `--spacing-72` | 72px |
| `--spacing-80` | 80px |
| `--spacing-168` | 168px |
| `--spacing-216` | 216px |

### Layout
- Ancho máximo de contenido: **1400px**, centrado.
- Separación entre secciones: **72px** (en desktop se permiten 168–216px alrededor de bloques hero).
- Padding de tarjeta: **24px** · Gap entre elementos: **16px**.
- Toda la página vive sobre el **mismo lienzo lavanda**: nada de bandas de color alternas. La separación viene del espacio en blanco y del contenido 3D.
- Pilas de texto centradas; imágenes a sangre completa. Sin layouts asimétricos de dos columnas ni zig-zag.

### Radios (solo estos valores)

| Elemento | Radio |
|---|---|
| Detalles pequeños | 3px |
| Tarjetas | 15px |
| Inputs | 18px |
| Botones (píldora) | 87.5px |
| Contenedores de imagen / hero | 100px |

> Prohibido 8px, 12px y 20px en tarjetas, botones o contenedores.

### Sombra (única)
`rgba(0,0,0,0.04) 0 6px 10px 0, rgba(0,0,0,0.04) 0 2px 4px 0` — un susurro del 4 %. Sin elevaciones apiladas ni sombras de color. La profundidad la da el contenido 3D, no la interfaz.

---

## 4. Componentes

### Botón píldora (acción principal)
Fondo **negro puro `#000000`** (igual que el pie de página), texto blanco, Inter 13–14px/500, MAYÚSCULAS, tracking -0.02em. Radio 87.5px, padding `14px 24px`. Sin borde ni sombra. **Lleva el efecto Goey en hover** (exclusivo de estos botones; amarillo + azul; ver [ANIMACIONES.md](ANIMACIONES.md)). Sobre fondo claro; si está sobre una tarjeta blanca, usar `mask="#ffffff"`.

### Botón secundario (píldora fantasma)
Fondo transparente, borde 1px `#000000`, texto negro, mismo radio y tipografía. Hover: opacidad.

### Enlace de navegación
Texto negro, 14–16px/500, MAYÚSCULAS, sin subrayado ni fondo. Hover: opacidad o subrayado.

### Menú (círculo de sonido + HABLEMOS)
Dos controles simples arriba a la derecha: un círculo blanco con guion que activa/desactiva el sonido (al tocarlo concede el permiso de audio) y la píldora negra «HABLEMOS •» (Goey) que abre un panel blanco de 15px de radio con los enlaces en MAYÚSCULAS 22px. Al abrirse, la píldora pasa a «CERRAR».

### Contenedor hero (3D)
Ancho completo, **radio 100px**, sin padding interior (el render llega a los bordes), sin sombra ni borde. El contraste entre la escena oscura y el lienzo pálido es la única separación. Aquí viven los frames del planeta (intro y hero).

### Tarjeta
Fondo `#ffffff`, radio 15px, padding 24px, sin sombra (o la sombra única). Borde opcional 1px `#e4e6ef`. Título 22px/500, cuerpo 16px/400, ambos negros.

### Input
Fondo `#ffffff` o lavanda, radio 18px, borde 1px `#e4e6ef`, texto 16px/400, placeholder `#6b6f7b`, padding `14px 18px`. **Foco:** el borde pasa a `#000000`. Sin glow, sin sombra, sin cambio de fondo.

### Cabecera
Transparente sobre el lienzo, 24–32px de padding vertical. Logo (wordmark) a la izquierda, línea descriptiva corta al centro, acción (píldora) + `MENU` a la derecha. Sin fondo, sin borde, sin sombra: es tipográfica, no arquitectónica.

### Controles líquidos (alternancia y barra)
Botón de alternancia y barra deslizante con efecto «gota de líquido», en **azul mar oscuro `#0b2a4a`** sobre riel gris `#d6d8e3` y perilla blanca de vidrio. Componentes: `components/ui/LiquidToggle.tsx` (p. ej. Pago único / Suscripción) y `components/ui/LiquidSlider.tsx` (p. ej. presupuesto, equipo). **Siempre que se pida una barra de movimiento o un botón de alternancia, usar estos dos**; el código y su funcionamiento están en [ANIMACIONES.md → Controles líquidos](ANIMACIONES.md).

### Indicador de scroll
`SCROLL PARA EXPLORAR` centrado, 12–14px/500, MAYÚSCULAS, flanqueado por signos `+`. Sin fondo.

### Marca de ritmo `+`
Pequeños signos `+` negros como puntuación decorativa en los bordes de sección (16px). Firma visual del sistema.

### Acordeón (FAQ)
Filas sobre lienzo, separadas por línea 1px `#e4e6ef`; pregunta 20px/500; indicador `+` que rota a `×`. Sin fondos de color.

---

## 5. Espacios (secciones de la landing)

Orden de la página principal. Todas sobre `#f0f1fa`, ritmo vertical de 72px, ancho máx. 1400px.

| # | Sección | Composición |
|---|---|---|
| 0 | **Cabecera** | Wordmark pequeño sin contenedor · círculo de sonido · píldora negra «HABLEMOS» (Goey) que abre un panel blanco con los enlaces. Transparente. |
| 1 | **Intro** | Contenedor 3D a 100px de radio con los frames de intro; marca centrada en blanco sobre la escena. Se salta con scroll/tecla. |
| 2 | **Hero** | Titular corto (máx. 3 líneas) sobre contenedor 3D de 100px que se "scrubea" con el scroll (frames del planeta). Tres beats de texto blanco sobre la escena. Indicador de scroll debajo. |
| 3 | **Categorías** | Rejilla de tarjetas blancas (15px), 3 columnas, gap 24–32px. Imagen con radio 15px, título 22px/500. |
| 4 | **Planes** | Tres tarjetas blancas centradas; la recomendada se distingue por borde negro 1px, no por color. Botón píldora. |
| 5 | **Cómo funciona** | Pasos numerados `01 02 03` en 50px/400, texto 16px, separadores `+`. |
| 6 | **Seguridad** | Pila centrada, tarjetas blancas con icono lineal negro. |
| 7 | **Por qué nosotros** | Titular 38px + lista de puntos en tarjetas blancas. |
| 8 | **FAQ** | Acordeón (ver componente). |
| 9 | **CTA final** | Titular display + una sola píldora. Contenedor negro `#000000` de 100px de radio permitido como única banda invertida. |
| 10 | **Footer** | **Negro puro `#000000`**, texto blanco y gris claro `#a3a6b3`. |

Páginas internas (precios, categoría, contacto, checkout, cuenta, admin) usan los mismos tokens: lienzo lavanda, tarjetas blancas, botones píldora, inputs de 18px.

---

## 6. Imágenes

Los frames del planeta (intro/hero) son el sistema visual: renders cinematográficos dentro de contenedores de 100px de radio, flotando sobre el lienzo sin marco. Sin fotografía decorativa adicional, sin iconografía ilustrada. Iconos mínimos: `+`, guiones y flechas en negro, trazo fino (1.5px).

---

## 7. Movimiento

- Transiciones suaves de opacidad (200–400ms). Sin rebotes, sin glow, sin parallax agresivo.
- Se respeta `prefers-reduced-motion`.
- El scroll suave (Lenis) y el scroll-scrubbing de frames se mantienen.

---

## 8. Do's y Don'ts

### Do
- Lienzo `#f0f1fa` en toda página; texto negro puro, Inter 400–500, tracking -0.02em.
- Píldora (87.5px) en botones; 100px en contenedores de imagen/hero.
- Una sola sombra susurro (4 %) o ninguna.
- Ritmo vertical de 72px; dejar respirar el contenido 3D.
- Jerarquía por tamaño tipográfico.

### Don't
- No introducir pesos > 500.
- No usar blanco puro como fondo de página.
- **No usar ningún color de marca saturado (azul, verde, lima, violeta) en la interfaz.**
- No degradados decorativos, glassmorphism, blur ni glow.
- No radios de 8, 12 o 20px.
- No hovers que cambien el color de fondo; solo opacidad/subrayado.
- No bandas de color alternas entre secciones.

---

## 9. Tokens (Tailwind v4)

```css
@theme {
  --color-lavender-mist: #f0f1fa;
  --color-paper-white: #ffffff;
  --color-ink: #000000;
  --color-graphite: #2b2e3a;
  --color-haze: #e4e6ef;
  --color-slate-hollow: #34393f;
  --color-muted: #6b6f7b;

  --font-sans: var(--font-inter), system-ui, sans-serif;

  --text-caption: 12px;     --tracking-caption: -0.24px;
  --text-body-sm: 14px;     --tracking-body-sm: -0.28px;
  --text-body: 16px;        --tracking-body: -0.32px;
  --text-subheading: 20px;  --tracking-subheading: -0.4px;
  --text-heading-sm: 26px;  --tracking-heading-sm: -0.52px;
  --text-heading: 38px;     --tracking-heading: -0.76px;
  --text-heading-lg: 50px;  --tracking-heading-lg: -1px;
  --text-display: 144px;    --tracking-display: -2.88px;

  --radius-sm: 3px;
  --radius-card: 15px;
  --radius-input: 18px;
  --radius-button: 87.5px;
  --radius-container: 100px;

  --shadow-md: rgba(0,0,0,0.04) 0 6px 10px 0, rgba(0,0,0,0.04) 0 2px 4px 0;
}
```
