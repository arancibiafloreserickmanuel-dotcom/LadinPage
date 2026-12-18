# SONIDOS — guía de prompts para ElevenLabs (versión líquida)

> Los tiempos entre paréntesis en los títulos (0.4 s, 1.0 s…) son el **campo Duration** que pones en ElevenLabs, no van en el texto del prompt.

Objetivo: que cada componente tenga un sonido corto con **sentido** (el oído entiende qué pasó sin mirar) y que todos suenen a la misma familia que nuestra UI: **gooey (gota / burbuja / elástico mojado) + liquid glass (cristal limpio, brillante, suave)**.

> Los prompts van en **inglés** porque ElevenLabs entiende mejor los términos de sonido en inglés. Cada uno viene listo para pegar.

---

## 1. Cómo se genera en ElevenLabs

**Sound Effects** → https://elevenlabs.io/app/sound-effects
**Music** → https://elevenlabs.io/app/music

### La duración NO va en el prompt
La duración es un **campo aparte** (slider "Duration" / `duration_seconds`, de 0.1 a 30 s). El modelo apenas obedece números dentro del texto, así que:
- Pon la duración en el **campo** (columna "Campo duración" de cada sonido).
- En el texto solo pon una pista de largo: *very short*, *short*, *medium*. Ya no hay "0.4 seconds" en los prompts.

| Ajuste | Valor | Por qué |
|---|---|---|
| Duración (campo) | la indicada en cada sonido (0.5–1.5 s) | Sin ella el modelo alarga y mete cola |
| Prompt influence | **alta (0.6–0.8)** | Más literal. Confírmalo en el panel |
| Variaciones | genera **4** y elige | Elegir es parte del trabajo |

### Lo que suena a "agua" y lo que no
El primer intento sonó a pizarra porque pedí *glass tick, tap, click, crisp*. Esas palabras dan sonidos **duros y secos**. Para que suene líquido:
- **Usa**: `water droplet`, `bloop`, `plip`, `wet`, `watery`, `bubble`, `viscous`, `liquid`, `smooth`, `round`, `fluid`, `underwater`, `resonant`.
- **Evita**: `click`, `tick`, `tap`, `crisp`, `dry`, `mechanical`, `glass tink`. El cristal solo como un brillo suave al final, nunca como golpe.
- Empuja lo líquido con: `natural water sound, soft rounded attack, smooth, no hard transients, no scratching, no clicking`.
- No pidas "reverb tail"; usa `no long echo` para que corte limpio.

### Los 5 botones deben sonar distintos
Todos son agua, pero cada uno es **un tipo de líquido/acción diferente**: gota liviana (hover) → líquido espeso aplastado (press) → burbuja que sube (click) → splash grande con resonancia (CTA) → líquido viscoso oscuro tipo aceite/jarabe (goey negro).

**Después**: recorta silencios, normaliza a -3 dB, exporta mp3 128 kbps, nombre como en la tabla.

---

## 2. Botones ✅ LISTOS

> **Estado: terminados y conectados** (`public/sfx/btn-*.mp3` + `lib/sfx.ts` + `components/SfxProvider.tsx`).
>
> | Sonido | Estado | Dónde suena |
> |---|---|---|
> | `btn-hover` | ✅ listo | cursor entra a cualquier botón |
> | `btn-press` | ✅ listo | al pulsar un botón normal |
> | `btn-click` | ✅ listo | al soltar un botón normal |
> | `btn-cta` | ✅ listo | click en "Demo gratis" |
> | `btn-goey` | ✅ listo | click en botones negros gooey |
>
> Quedan aquí los prompts usados, solo como referencia. **No hace falta volver a generar nada de esta sección.**

### Referencia: burbuja diminuta (medido en Lusion)

**Lo que realmente son los sonidos de Lusion** (análisis de tono y volumen de sus archivos):
- **hover**: ~30 ms, ataque **suave** (sube en ~10 ms, no es golpe) y el **tono SUBE** rápido, por ejemplo 720 → 860 Hz, 980 → 1190 Hz o 1030 → 1300 Hz (≈ +20 %). Un "blup" ascendente diminuto: eso es lo que se oye como **burbuja**.
- **click**: **dos blips** muy seguidos (~25 ms entre sí), cada uno subiendo de tono, ~1.3 kHz → 2.1 kHz.
- Volumen muy bajo y sin cola.

**Por qué fallaron mis prompts anteriores:** "pip", "pure tone", "tick", "tap" y "click" producen **bips sintéticos secos**. Para una burbuja hay que pedir *burbuja*: `water bubble`, `bloop`, `blip`, `wet`, `liquid`, `rising pitch`, `soft attack`. Y a la vez cortar lo que lo hace invasivo: `no splash, no drip, no reverb, no tail`.

**Con el mínimo de 0.6 s:** se pide el sonido al inicio y silencio el resto; el código recorta el silencio.

Duration **0.6 s**, prompt influence alta. Las 3 variantes de hover cambian solo los Hz (así rotan sin repetirse).

| Archivo | Cuándo | Variantes | Carácter |
|---|---|---|---|
| `btn-hover` | Cursor entra | 3 (graves, medio, agudo) | una burbuja diminuta que sube |
| `btn-press` | Mouse baja | 1 | burbuja más grave y apagada |
| `btn-click` | Click | 2 | dos burbujitas seguidas, subiendo |
| `btn-cta` | "Demo gratis" | 1 | burbuja redonda + burbujita aguda |
| `btn-goey` | Botón negro | 1 | burbuja gruesa, oscura, brillante |

**btn-hover — variante 1 (grave)**
```
A single tiny soft water bubble sound: one very short quiet liquid "bloop" rising quickly in pitch from about 720 Hz up to 860 Hz, smooth and rounded with a soft gentle attack, wet and round like a small air bubble rising in water. Subtle minimal premium interface sound. The bubble lasts only a few hundredths of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no hard click, no reverb, no echo, no tail, no background noise, no repetition
```
**variante 2 (medio)** — cambia solo los Hz:
```
A single tiny soft water bubble sound: one very short quiet liquid "bloop" rising quickly in pitch from about 980 Hz up to 1190 Hz, smooth and rounded with a soft gentle attack, wet and round like a small air bubble rising in water. Subtle minimal premium interface sound. The bubble lasts only a few hundredths of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no hard click, no reverb, no echo, no tail, no background noise, no repetition
```
**variante 3 (agudo)**:
```
A single tiny soft water bubble sound: one very short quiet liquid "bloop" rising quickly in pitch from about 1030 Hz up to 1300 Hz, smooth and rounded with a soft gentle attack, wet and round like a small air bubble rising in water. Subtle minimal premium interface sound. The bubble lasts only a few hundredths of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no hard click, no reverb, no echo, no tail, no background noise, no repetition
```

**btn-press**
```
A single tiny muffled water bubble sound: one very short quiet liquid "blup" rising slightly in pitch from about 450 Hz up to 550 Hz, soft gentle attack, round and wet like pressing a small soft bubble, subtle minimal premium interface sound. The bubble lasts only a few hundredths of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no hard click, no reverb, no echo, no tail, no background noise, no repetition
```

**btn-click**
```
Two tiny soft water bubble sounds in very quick succession, about twenty-five milliseconds apart: two short liquid "blip blip" bubbles, each rising quickly in pitch from about 1300 Hz up to 2100 Hz, the second slightly brighter than the first, smooth rounded soft attack, wet and round, subtle minimal premium interface sound. The pair lasts only a few hundredths of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no hard click, no reverb, no echo, no tail, no background noise
```

**btn-cta**
```
A small soft water bubble followed immediately by a tinier brighter bubble: a round liquid "bloop" rising in pitch from about 400 Hz up to 900 Hz, then a tiny quick "blip" rising from 1500 Hz up to 2000 Hz, smooth rounded soft attack, wet and warm, subtle minimal premium interface sound. The whole sound lasts about a tenth of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no hard click, no reverb, no echo, no tail, no background noise
```

**btn-goey** (botón negro)
```
A single thick round water bubble sound, dark and glossy: one soft liquid "bloop" rising in pitch from about 200 Hz up to 350 Hz with a very slight wobble, like a heavy blob of liquid bubbling up, smooth and rounded soft attack, wet and deep, subtle minimal premium interface sound. The bubble lasts about a tenth of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no hard click, no reverb, no echo, no tail, no background noise
```

> Si sale con cola, ruido o muy seco, repite y añade: `Make it softer, wetter and even shorter`.

---

## 3. Interruptores, casillas y selección

**toggle-on** (0.4 s) — liquid toggle activado
```
A liquid blob sliding smoothly to the side and settling with a bright rising watery "bloop", a small droplet splash at the end, fluid and positive, natural water sound, soft rounded attack, no clicking, isolated, no background noise
```

**toggle-off** (0.35 s) — el mismo gesto pero **más grave y descendente**
```
A liquid blob sliding smoothly back and settling with a soft low watery "blop", falling pitch, quieter and rounder than a switch-on sound, natural water sound, soft rounded attack, no clicking, isolated, no background noise
```

**check-on** (0.4 s) — casilla/radio líquida marcada (la gota con el tilde)
```
A small gooey water drop swelling and popping into place, a soft round bubble "bloop" with a bright tiny droplet at the end, rising pitch, fluid and satisfying, natural water sound, no clicking, isolated, no background noise
```

**check-off** (0.25 s)
```
Checkbox unchecked, a small water droplet retracting with a soft muted wet "blip", falling pitch, very quiet, isolated, no background noise
```

**radio-select** (0.4 s) — elegir una opción única (chips / Empresa vs Independiente)
```
Radio option selected, a round liquid bubble inflating with a soft pop and a clean glass ring expanding outward, gentle ripple shimmer, rising pitch, isolated, no background noise
```

---

## 4. Barra / slider (Liquid Slider)

Un slider necesita **3 sonidos** y se maneja con código (ver sección 8):

**slider-grab** (0.25 s) — agarras el knob
```
Pinching a drop of water, a gentle squishy wet press with a small round bubble, smooth and fluid, natural liquid sound, no clicking, isolated, no background noise
```

**slider-tick** (0.1 s) — **una sola gotita**; el código lo repite al arrastrar y le cambia el tono según el valor (más a la derecha = más agudo)
```
A single very short tiny water droplet "plip", round and soft, neutral pitch, natural water sound, no clicking, no long echo, isolated, no background noise
```

**slider-release** (0.4 s) — sueltas y el knob "se asienta"
```
Liquid glass slider knob released, the droplet settles with a soft elastic wobble and a small bright glass ping, isolated, no background noise
```

---

## 5. Selectores de color

**color-pick** (0.3 s) — Blossom: tocar un color
```
Color selected in a color wheel, a soft watery pluck, a bright glass marimba-like bubble note, short and cheerful, gentle ripple, isolated, no background noise
```

**color-save** (0.7 s) — ColorSaver (negro glass/gooey): el color cae a la paleta guardada
```
A drop of paint falling into a black glossy glass jar, a deep soft gooey plop followed by a tiny glass chime that confirms it was saved, dark and smooth, no voice, isolated, no background noise
```

**color-remove** (0.3 s)
```
A small liquid droplet being pulled out and popping, soft wet pop with falling pitch, quiet, isolated, no background noise
```

---

## 6. Formulario / selectores del brief

**wizard-open** (1.0 s) — se abre el brief a pantalla completa
```
Full-screen panel opening, a soft liquid whoosh like water spreading across glass, rising airy sweep ending in a clean glass chime, premium and calm, no voice, isolated, no background noise
```

**step-next** (0.5 s) — Continuar
```
Next step transition, a short smooth liquid swish moving forward, rising pitch, ending in a soft bubble "blip", isolated, no background noise
```

**step-back** (0.4 s) — Volver (espejo del anterior, descendente)
```
Previous step transition, a short smooth liquid swish moving backward, falling pitch, ending in a soft muted "blup", quieter, isolated, no background noise
```

**choose-area** (0.6 s) — "Elegir" en el selector de áreas (FluidDockPicker) y negocio (WheelPicker)
```
Selection confirmed, a gooey droplet snapping into place with a satisfying low plop, then a clean bright glass ding with a short sparkle, warm and decisive, isolated, no background noise
```

**dock-move** (0.12 s) — pasar de un ícono a otro en el dock
```
Tiny soft gooey slide tick, a liquid blob gliding to the next slot with a faint watery "blip", very short, quiet, isolated, no background noise
```

**wheel-tick** (0.1 s) — cada nombre que pasa en la rueda (WheelPicker). El código lo dispara por cada ítem y puede variar el tono ±4 %
```
A single very short soft water droplet "plip" like a rotating wheel passing a notch, tiny, round and smooth, natural water sound, no clicking, no long echo, isolated, no background noise
```

**form-error** (0.35 s) — campo inválido / falta algo
```
Gentle UI error, two soft muted glass knocks falling in pitch, not harsh, not alarming, friendly "not yet" feeling, isolated, no background noise
```

**form-sent** (1.6 s) — enviar la demo / éxito
```
Success celebration for a UI, a gooey water bloop rising into a sparkling cascade of glass chimes and tiny bubbles, warm, magical, uplifting, premium, no voice, no drums, isolated, no background noise
```

---

## 7. Importar archivos, planes, proyectos, rostro

**import-generate** (1.6 s) — animación de "generar" al subir imagen
```
AI generating shimmer, a soft glassy rising sweep with tiny liquid bubbles and sparkling granular texture, gentle building energy, no voice, isolated, no background noise
```

**import-done** (0.5 s)
```
Image import finished, a clean bright glass ping with a small liquid pop, satisfying completion, isolated, no background noise
```

**cube-turn** ⏳ *(corregido: sonido REAL de cubo de Rubik, nada líquido; Duration 0.6 s)* — tarjetas de planes al armarse
El cubo hace **10 giros de capa** (5 al desordenar + 5 al ordenar, uno cada 0.44 s). Se genera **un solo giro** y el código lo repite en cada giro, sincronizado con la animación, con tono y volumen un poco distintos cada vez para que no suene a copia.
```
One single real Rubik's cube layer twist, recorded up close: a quick dry plastic ratcheting whirr as one layer rotates, ending in a crisp soft plastic "click-clack" as the layer snaps into place. Hard ABS plastic speedcube, light and precise, very short, natural and realistic. Only one twist, then complete silence for the rest. No water, no liquid, no bubbles, no music, no voice, no reverb, no echo, no background noise
```
> Si sale con varios giros o ruido de manos, repite y añade: `exactly one single twist only, no hand noise, no table noise`. Si suena muy fuerte, no importa: el código lo baja a nivel de fondo.

**project-open** y **project-close** ✅ LISTOS Y CONECTADOS (`public/sfx/project-open.mp3` / `project-close.mp3`; solo queda aquí el prompt como referencia) *(estilo burbuja Lusion, Duration 0.6 s)*

Cuándo suenan (ya revisado en el código):
- **`project-open`**: al hacer click en una tarjeta de "Elige tu área" (`CategoriesSection`) o de Proyectos, cuando la imagen empieza a crecer hasta llenar la pantalla (1.8 s, arranque rápido).
- **`project-close`**: al pulsar "volver" en la barra, cuando la imagen se encoge de vuelta a su tarjeta (1.4 s).
- Mismo carácter, **dirección opuesta**: entrar = el tono **sube** ("se abre"), salir = el tono **baja** ("se cierra"). Son un poco más largos que un click, pero igual de bajitos: ~0.2 s de sonido y el resto silencio (yo lo recorto).

**project-open** — entrar (burbujas que suben)
```
Two soft water bubbles rising in quick succession, a gentle upward liquid "bloop-bloop": the first rounder bubble rises in pitch from about 500 Hz up to 800 Hz, immediately followed by a second slightly brighter and smaller bubble rising from about 900 Hz up to 1500 Hz, smooth rounded soft attack, wet and airy, like something opening and floating up, subtle minimal premium interface sound. The whole sound lasts about two tenths of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no whoosh, no hard click, no reverb, no echo, no tail, no background noise, no music
```

**project-close** — salir (burbujas que bajan)
```
Two soft water bubbles sinking in quick succession, a gentle downward liquid "blup-blup": the first brighter bubble falls in pitch from about 1400 Hz down to 900 Hz, immediately followed by a second rounder and softer bubble falling from about 800 Hz down to 450 Hz, smooth rounded soft attack, wet and muted, like something closing and settling back, subtle minimal premium interface sound. The whole sound lasts about two tenths of a second at the very beginning, followed by complete silence for the rest. No splash, no drip, no whoosh, no hard click, no reverb, no echo, no tail, no background noise, no music
```

> Si sale con cola o muy "agua grande": añade `Make it softer, smaller and even shorter`. Si suena a bip seco: repite y cambia `bubbles` por `liquid blips`.

**project-hover** (0.2 s) — cursor sobre una tarjeta de proyecto
```
Soft hover over a card, a faint liquid glass shimmer, tiny rising airy tone, very quiet, isolated, no background noise
```

**face-hover / face-scatter / face-gather** ✅ LISTOS Y CONECTADOS (`public/sfx/face-sand.mp3` bucle, `face-scatter.mp3` al entrar el cursor, `face-gather.mp3` al salir y al formarse la cara). Prompt de la arena usado:
**face-hover** *(ARENA seca, nada líquido)* — cursor moviéndose sobre tu cara en partículas (`ParticlePortrait3D`, página Nosotros). **El código sube/baja el volumen según la velocidad del mouse** (quieto = silencio), y lo repite en bucle mientras el cursor pasa por la cara.
Duration **2 s** (es un ruido continuo; yo lo uno en bucle sin salto; así gastas pocos créditos).
```
Fine dry sand being brushed and swept across a surface, a soft continuous dry granular hiss, thousands of tiny sand grains sliding and trickling, gentle and airy, very even and steady texture with no rhythm and no pulses, slightly sandy and papery, subtle and quiet. Natural close recording of sand, completely dry. No water, no liquid, no bubbles, no wind, no voice, no music, no melody, no impacts, no reverb, no background noise
```
> Si suena a viento o a lluvia: repite y añade `like sand grains dragged by a hand across a wooden table`. Si suena a golpes: añade `perfectly smooth and continuous, no individual taps`.

**face-scatter** (0.7 s) — cuando las partículas se dispersan al pasar el cursor/click
```
Particles scattering, a soft airy burst of tiny glass beads and water droplets spraying outward then drifting, delicate, no voice, isolated, no background noise
```

**face-gather** (0.8 s) — las partículas vuelven a formar la cara
```
Particles gathering back together, tiny glass beads and droplets pulled inward with a soft rising swirl ending in a gentle liquid settle, no voice, isolated, no background noise
```

---

## 8. Menú, FAQ, ondas, transición de página

**menu-open** (0.5 s) / **menu-close** (0.4 s)
```
Menu opening, a soft liquid glass slide with a gentle rising swish and a tiny bubble pop at the end, isolated, no background noise
```
```
Menu closing, a soft liquid glass slide with a gentle falling swish and a muted watery "blup" at the end, isolated, no background noise
```

**faq-open** (0.35 s) / **faq-close** (0.3 s)
```
Accordion expanding, a small soft liquid stretch with a rising glass pluck, isolated, no background noise
```
```
Accordion collapsing, a small soft liquid squeeze with a falling muted pluck, isolated, no background noise
```

**ripple-drop** (0.8 s) — las ondas de agua del fondo (WaterRipples) al hacer click
```
A single water drop falling on a calm surface, clear "plip" with a soft expanding ripple shimmer, minimal, pure, no music, isolated, no background noise
```

**page-transition** (1.0 s) — Home → Nosotros → Proyectos…
```
Soft page transition, a wide liquid wave sweeping across glass left to right with an airy rising tone and a clean soft landing, elegant, no voice, isolated, no background noise
```

**sound-on** (0.7 s) — al activar el botón de sonido de la barra (confirma que ya suena)
```
Sound activated chime, three soft ascending glass droplet notes in a pentatonic scale, warm and welcoming, isolated, no background noise
```

---

## 9. Música de fondo (método Lusion)

### 9.1 Cómo lo hace Lusion (analizado en lusion.co)

**Estructura.** Solo **5 pistas** en total, todas cortas y en **loop**:

| Pista | Duración | Dónde suena |
|---|---|---|
| `generic` | **12 s** | Home, Proyectos y páginas de proyecto (la base de todo el sitio) |
| `cinematic_0` | 7 s | Escena especial |
| `cinematic_2` | 5.6 s | Túnel negro / sección inmersiva |
| `cinematic_3` | 11.3 s | Túnel blanco / otra escena inmersiva |
| `generic_end` | 25.6 s | Final del sitio (la más larga) |

**Cómo suenan** (medido con FFT):
- **Graves y oscuros:** 55 – 84 % de la energía está por debajo de 250 Hz; casi sin agudos (0–4 %; solo la pista inmersiva tiene 17 %). Centro tonal entre 185 y 416 Hz.
- **Son acordes tenidos, sin melodía ni ritmo**: notas largas en Do mayor (C2·E2·G2 abajo, C4·E4·G4·B4·D5 arriba, es decir un acorde Cmaj7/9) y Sol mayor en la pista de túnel. Un "pad" con un bajo profundo (54 Hz ≈ La/Do muy grave).
- **Muy bajos de volumen:** nivel de -30 a -36 dB RMS, picos de 0.11–0.13 (los efectos de botón están en 0.02–0.07).
- **Respiran:** `generic` sube y baja unos 8–10 dB cada ~3 s (como una marea lenta), así no se siente estático.
- **Estéreo medio:** correlación 0.1–0.76: ancho pero sin efectos raros.

**El truco técnico (esto es lo que hay que copiar):**
1. **Un loop corto, repetido para siempre** (HTML `<audio loop>`). El oído no nota la repetición porque no hay melodía ni evento reconocible.
2. **Crossfade de 0.5 – 1 s entre pistas** según la sección (`fadeBgMusic`): al entrar al túnel cambia a `cinematic_2`, luego a `cinematic_3`, al final a `generic_end`.
3. **Filtro pasa-bajos controlado por scroll.** Las pistas inmersivas pasan por un filtro que va de 22 050 Hz (abierto) a **300 Hz** (apagado). Mientras el usuario avanza en la escena, el filtro **se abre o se cierra** (`setFilterFrequencyViaRatio`): la misma pista suena "lejana y sorda" y se va **revelando** brillante. Por eso suena inmersivo sin usar más archivos.
4. **El sonido no empieza hasta el primer click** del usuario; el botón de sonido sube/baja el volumen general con fade (~1 s), nunca corta de golpe.
5. **Los efectos (hover, click) van por encima** de la música, que se mantiene muy baja.

### 9.2 Cómo lo replicamos

| Concepto | Lusion | Nosotros |
|---|---|---|
| Pista base | `generic` 12 s | **`bg-home`** 12 s loop |
| Formulario | (misma pista) | **`bg-brief`** 12 s loop, más quieta |
| Escena espacial / planeta | `cinematic_2/3` + filtro por scroll | **2 capas** (`bg-space-void` + `bg-space-glow`, 24 s loop) mezcladas por scroll + filtro, y `sfx-sunrise` (único) |
| Cambio entre pistas | crossfade 0.5–1 s | igual (1 s) |
| Volumen | -30…-36 dB | igual, y el efecto manda |

**Mismo ADN musical para que los crossfades no desafinen:** todas en **Do mayor** (C · E · G · B · D), bajo en Do. Así `bg-home` → `bg-brief` → `bg-space` suenan a una sola música.

### 9.3 Cuánto pedir en ElevenLabs Music (para gastar poco)

| Pista | Duración a generar | Se usa | Por qué |
|---|---|---|---|
| `bg-home` | **20 s** | el tramo central de ~12 s | Lusion usa 12 s; pides algo más para poder cortar un tramo limpio |
| `bg-brief` | **24 s** | los 24 s completos (8 compases a 80 BPM) | ritmo por compases: se empalma mejor entera |
| `bg-space-void` y `bg-space-glow` | **24 s** cada una | ~16–20 s limpios en loop | dos capas que el scroll mezcla; más larga para que no se note el bucle |
| `sfx-sunrise` | **5 s** | completo, una vez | el golpe de calor del amanecer |

Genera **una sola versión por pista** (no 4). Si el panel no te deja menos de cierto mínimo, usa el mínimo. El empalme del loop lo hago yo en código (crossfade de 1 s al final), así que **no hace falta que ElevenLabs lo dé perfecto**.

**Ajustes:** Instrumental activado. Si te deja, que no tenga letra ni voz.

> **Estado:** `bg-home` ✅ **listo y conectado** (`public/music/bg-home.mp3` + `lib/music.ts`). `bg-brief` ✅ **listo y conectado** (suena al abrir el formulario, vuelve a `bg-home` al cerrarlo). El **espacio** ✅ **listo y conectado**: `bg-space-void`, `bg-space-glow` y `sfx/sunrise` (mezcla por scroll en `PhoneWorldSection`, lógica en `lib/music.ts`).

### 9.4 Los prompts

Reglas que están dentro de cada prompt y por qué:
- **Sin melodía, sin ritmo, sin percusión:** si no, el loop se nota.
- **Nivel constante, sin crescendo ni final:** que no crezca ni cierre; es un fondo.
- **Graves dominantes y casi sin agudos:** igual que Lusion; menos saturado.
- **Respiración lenta cada ~3 s:** el único movimiento.
- **Do mayor:** para que todas encajen.

**bg-home** — Home (20 s)
```
Instrumental ambient background drone for a premium creative studio website. A single sustained warm pad chord in C major (C, E, G, B, D) with a deep soft sub bass on C around 55 to 65 Hz, gentle mid harmonics between 250 and 600 Hz, almost no high frequencies. A very slow subtle breathing swell every three seconds, like a calm tide. Spacious, dark, elegant, quiet and unsaturated. No melody, no drums, no percussion, no rhythm, no vocals, no beat, no build up, no climax, no fade in, no fade out, constant volume and constant texture, seamless loop with the same energy at the start and at the end
```

**bg-brief** — formulario / "conversación" (24 s)

Objetivo: que se sienta como **hablar con alguien curioso y amable**, no como música de ascensor. Lusion consigue interés con un **latido muy lento + respiración** (≈3 s); aquí añadimos solo un poco más: un pulso grave suave y **notas sueltas de pregunta-y-respuesta** muy espaciadas (dos notas, pausa, una respuesta), sobre un pad. Sigue siendo ambiental, sin batería ni melodía larga, así que el loop no cansa.

- **Por qué 24 s:** a 80 BPM son exactamente **8 compases** (8 × 4 × 0,75 s). Con un patrón por compases el bucle cae en el tiempo y se nota menos.
- **Qué lo hace "vivo" sin saturar:** pulso grave que respira, notas de marimba/cristal con mucho silencio entre ellas, pad suave debajo. Poco volumen, sin agudos duros, dinámica natural.
- **Qué evita lo aburrido:** hay conversación (pregunta → respuesta → pausa), no un acorde plano.

```
Instrumental modern ambient electronic background music for a friendly, curious conversation, premium and intimate. 80 BPM, key of C major, exactly 8 bars. A soft warm sub-bass pulse on C that gently breathes, like a slow heartbeat, under a quiet airy pad (C, G, D, E). On top, very sparse soft glassy marimba and gentle pluck notes from the C major pentatonic scale (C, D, E, G, A) that play like a question and an answer: two short notes, a long pause, then one answering note, then silence, with lots of space and silence between notes. Subtle, thoughtful, warm, inviting and playful but calm, never boring, never elevator music. Low and mid frequencies dominant, soft high end, no harsh or bright highs, quiet, unsaturated, natural dynamics. No drums, no percussion, no vocals, no big melody, no build up, no climax, no riser, no fade in, no fade out, constant gentle energy, seamless loop ending exactly on the last bar so it repeats cleanly
```

> Si sale muy "musical" o llena, repite añadiendo: `Even sparser, even quieter, fewer notes, more silence`.

### 9.4b Los frames del mundo — qué se ve y cómo debe sonar

Vi los 171 frames del hero (600 vh de scroll) y los 73 del intro. Esto es lo que ocurre, y por eso **un solo loop no alcanza**: la escena cuenta una historia en 4 tiempos, y el sonido debe acompañarla.

| Scroll | Frames | Lo que se ve | Texto en pantalla | Lo que debe sentirse |
|---|---|---|---|---|
| 0 – 25 % | 1 – 45 | **Oscuridad total.** Un hilo finísimo de luz naranja, el borde de un planeta, va creciendo | "Millones de negocios." | vacío, silencio, **algo se acerca**; casi solo graves y un brillo diminuto |
| 35 – 45 % | 55 – 75 | **Amanecer:** el sol revienta detrás del planeta, destello dorado con rayos y flare | | el **"wow"**: una floración cálida y luminosa |
| 45 – 65 % | 75 – 110 | El planeta se revela azul, con **luces de ciudades** en el lado oscuro, borde dorado | "Una sola plataforma." | asombro tranquilo, calidez, lucecitas que titilan (cada ciudad = un negocio) |
| 65 – 100 % | 110 – 171 | La Tierra completa, luego la cámara **se aleja** hasta ser un punto con la Vía Láctea | "Impulsada por inteligencia artificial." | inmensidad, calma, expansión, el "estamos conectados" |

**Intro (73 frames):** una **línea de luz azul** horizontal que se enciende en el centro y se ensancha, tipo destello anamórfico sobre fondo negro. Pide un sonido corto de "energía que se carga" (opcional, abajo).

**Qué transmite nuestra página** (creatividad + ayudar a negocios): no es ciencia ficción fría. El sonido debe ser **cálido, humano y curioso**, no amenazante: el vacío es respetuoso, el amanecer es esperanza, las luces de ciudad son gente. Mismo Do mayor y mismo ADN que `bg-home` y `bg-brief` para que se sienta una sola obra.

#### Cómo lo montamos (técnica de Lusion + 2 capas)

En lugar de una pista que "intenta" contar todo, **dos capas en loop** que el scroll mezcla, más un golpe único en el amanecer:

1. **`bg-space-void`** (capa oscura): sub profundo + vacío. Suena sola al inicio, se apaga hacia el 55 %.
2. **`bg-space-glow`** (capa luminosa): pad cálido + armónicos que titilan. Entra desde el 35 %, y su **filtro pasa-bajos se abre con el scroll** (300 Hz → 22 kHz), igual que Lusion: el mundo "se ilumina" al ritmo del scroll del usuario.
3. **`sfx-sunrise`** (único, ~5 s): el pulso de calor justo cuando el sol reventa detrás del planeta (progreso ≈ 0.40). Es el momento "wow".
4. Al final del scroll (alejarse) la capa glow gana reverb/anchura y baja volumen; al volver al contenido normal el audio cruza de vuelta a `bg-home` en 1.5 s.

Genera **3 audios** (los dos loops de 24 s y el golpe de 5 s). Sin rítmica fija en las capas, así el loop no se nota.

**bg-space-void** — capa oscura (24 s, loop)
```
Instrumental cinematic ambient drone of empty deep space, vast silence with a quiet sense of something approaching. A very deep soft sub-bass on C around 45 to 55 Hz, a wide sustained dark pad in C major with open fifths (C and G), and a single thin shimmer of a tiny distant glassy light very high and very quiet, appearing and disappearing slowly, like a distant star. Slow breathing swell every four seconds, huge spacious reverb, restrained, respectful and mysterious but warm, never scary, never horror. Quiet, low and mid frequencies dominant, soft unsaturated highs. No melody, no drums, no percussion, no rhythm, no vocals, no riser, no build up, no climax, no fade in, no fade out, constant volume and constant texture, seamless loop with the same energy at the start and at the end
```

**bg-space-glow** — capa luminosa (24 s, loop)
```
Instrumental cinematic ambient pad of a planet seen from space at sunrise, warm, hopeful and awe-inspiring, gentle and human. A warm wide sustained pad in C major (C, E, G, B, D) with a soft bright glow in the upper mid range, and delicate tiny glassy bell and marimba-like twinkles floating sparsely high above like distant city lights coming on one by one, each twinkle soft and unpredictable, never a melody. A soft deep sub on C underneath. Slow breathing swell every four seconds, wide stereo, lush spacious reverb, elegant, quiet and unsaturated, soft not harsh highs. No drums, no percussion, no rhythm, no vocals, no melody, no riser, no build up, no climax, no fade in, no fade out, constant volume and constant texture, seamless loop with the same energy at the start and at the end
```

**sfx-sunrise** — el "wow" del amanecer (5 s, único, sin loop)
```
A single cinematic sunrise bloom, the sun igniting behind a planet seen from space. Starts from near silence with a deep soft sub swell, then a warm luminous chord in C major blooms and opens up with soft glassy shimmering overtones and a gentle golden wash of sound, peaking softly at about two seconds, then slowly decaying into a long airy reverb tail. Warm, awe-inspiring and emotional but restrained, elegant and unsaturated, not loud, not harsh. No drums, no percussion, no vocals, no melody, no explosion, no whoosh, no riser noise
```

**intro-flare** — opcional, la línea azul del intro (2 s)
```
A short elegant energy charge, a thin line of blue light igniting at the center of darkness and stretching wide: a soft airy shimmering tone that opens quickly from a pure glassy hum into a wide warm chord, smooth and clean, restrained, premium, unsaturated. No drums, no percussion, no vocals, no explosion, no harsh noise
```

> Para Music pide **24 s** en las dos capas y **5 s** (o el mínimo) en el `sunrise`; el `intro-flare` va en Sound Effects con Duration 2 s (o el mínimo permitido; lo recorta el código).
> Si una capa sale con melodía reconocible, repite añadiendo `Even more abstract, only sustained textures, no recognizable tune`.

### 9.5 Cómo lo implementaré (cuando tengas los 3 archivos)

1. `public/music/bg-home.mp3`, `bg-brief.mp3`, `bg-space.mp3`.
2. Recorto el tramo central de cada uno y lo empalmo en loop con **crossfade de 1 s** (dos fuentes que se solapan; sin cortes).
3. Módulo `lib/music.ts`: Web Audio, un `GainNode` por pista y un filtro pasa-bajos (22 050 → 300 Hz) en `bg-space-glow`.
4. `fadeTo('home' | 'brief' | 'space', 1s)` por página/sección: Home y Nosotros = `bg-home`; wizard del brief = `bg-brief`; escena de frames = `bg-space-void` + `bg-space-glow` mezcladas por el progreso del scroll (ver 9.4b), con el filtro de `glow` abriéndose (luz → planeta completo) y `sfx-sunrise` al ≈ 40 % del scroll.
5. Volumen general **muy bajo (≈ -32 dB)**; sin sonido hasta el primer click; el botón de sonido de la barra hace fade 1 s al encender/apagar.
6. Los efectos (hover, click) siguen sobre la música, igual que Lusion.

---

## 10. Cómo lo conectamos (cuando tengas los archivos)

Ya existe el botón de **sonido** en la barra (`Navbar.tsx`) y dispara el evento `ladin:sound`. Todo lo nuevo debe obedecerlo: **sonido apagado por defecto** (los navegadores no dejan sonar sin un click del usuario).

Plan de implementación:
1. Archivos en `public/sfx/*.mp3` y `public/music/*.mp3` (nombres de esta guía).
2. Un módulo único `lib/sfx.ts` con Web Audio API: precarga todo, `play('btn-click')`, volumen global, silenciado cuando el sonido está apagado o `prefers-reduced-motion`.
3. Variación para que no canse: tono aleatorio ±4 % y volumen ±10 % en cada disparo; **hover con límite de 1 cada 80 ms**; en celular no hay hover.
4. Slider: `slider-tick` con `playbackRate` según el valor. Rueda: un `wheel-tick` por ítem. Cara: `face-hover` en loop con volumen = velocidad del cursor.
5. Música: entra con fade-in de 2 s al activar sonido; baja 30 % (ducking) cuando suena un efecto grande; crossfade entre `bg-home` y `bg-brief` según la página.
6. Todos los componentes (botones, toggle, checks, sliders, pickers, wizard) llaman a `play(...)` en el mismo lugar donde ya hacemos las animaciones, para que sonido y movimiento salgan en el mismo frame.

Fuentes consultadas: [Sound effects – ElevenLabs docs](https://elevenlabs.io/docs/overview/capabilities/sound-effects), [Music best practices – ElevenLabs docs](https://elevenlabs.io/docs/overview/capabilities/music/best-practices), [Eleven Music prompt guide – fal.ai](https://fal.ai/learn/biz/eleven-music-prompt-guide).
