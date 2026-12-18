# ANIMACIONES.md — Catálogo de animaciones de LadinPage

Complemento de [DESIGN.md](DESIGN.md). Aquí se documentan las animaciones que van más allá de las transiciones de opacidad básicas.

---

## 1. Efecto Goey (botones negros)

**Dónde se usa:** *exclusivamente* en los botones negros (píldora de acción principal). Ningún otro elemento lleva este efecto.

| Botón | Efecto |
|---|---|
| Botón píldora principal (`PrimaryButton` variante `filled`) | Goey |
| «HABLEMOS» del encabezado | Goey |
| «Iniciar sesión» / «Mi cuenta» del panel del menú | Goey |
| Botones secundarios (borde negro), «CERRAR», círculo de sonido, interruptores de plan | **Sin** efecto |

### Color del botón
- Relleno: **negro puro `#000000`** (el mismo del pie de página). Reemplaza al antiguo grafito `#2b2e3a` en los botones.
- Texto: blanco, 13px, peso 500, MAYÚSCULAS, tracking -0.02em.

### Paleta del efecto — variante **amarillo + azul**
Es la única variante permitida. **No se usa la variante rosa/morado.**

| Variable | Valor | Rol |
|---|---|---|
| `--lightest` | `#ffd986` | Centro de la luz (amarillo claro) |
| `--light` | `#fdbb2d` | Amarillo |
| `--dark` | `#b21f1f` | Transición cálida |
| `--darkest` | `#1a2a6c` | Borde de la luz (azul marino) |

> Excepción a la regla «sin colores chillones» de DESIGN.md: estos colores **solo aparecen dentro del botón negro, al pasar el cursor**. En reposo el botón es negro liso.

### Comportamiento
1. **Reposo:** píldora negra lisa (radio 87.5px).
2. **Hover:** el botón se «derrite» — brotan gotas negras por arriba y por abajo que siguen al cursor (se funden con la píldora, efecto *gooey*) y aparece una luz amarillo→rojo→azul que sigue al mouse dentro del botón.
3. **Click (`:active`):** las gotas se aprietan contra la píldora y la luz se concentra (`background-size: 35% 60%`).
4. **Salida:** todo vuelve a la píldora lisa con easing elástico.

### Cómo funciona (técnica)
- **Contenedor** `.goey` con `overflow: hidden` y `mix-blend-mode: darken`: el blanco del efecto se vuelve transparente sobre la página y solo queda el negro.
- **Masa** `.goey__blob`: fondo blanco con `filter: blur() contrast(25)`. Dentro, la píldora negra (`::after`) y las gotas (`::before`, círculo con `box-shadow` blancos que se agrandan al hover). El blur + contraste funde las formas.
- **Luz** `.goey__inner::before`: gradiente radial (paleta de arriba) con `mix-blend-mode: lighten`; solo se ve sobre el negro. Sigue al cursor con `--x` / `--y`.
- **Máscara** `--mask`: color del fondo detrás del botón. `#f0f1fa` por defecto; **`#ffffff` cuando el botón está sobre una tarjeta blanca**.
- **Easing:** `--elastic: cubic-bezier(0.175, 0.885, 0.32, 1.275)`.
- **Escala:** el efecto original está pensado para botones enormes; aquí `--r: 0.3rem` reduce todas las medidas a tamaño de botón (píldora de ~40–50px de alto).

### Reglas de uso
- El botón con Goey debe estar sobre un fondo **claro** (lavanda o blanco). Sobre fondos oscuros el `darken` oculta el texto: por eso el encabezado tiene su franja lavanda encima del contenedor 3D.
- Si el fondo no es lavanda, pasar `mask` con el color real (`<PrimaryButton mask="#ffffff">`).
- Los botones `position: fixed` deben ser el propio `.goey` (`wrapperStyle`), no hijos de un contenedor fijo: un contenedor fijo aísla el `mix-blend-mode` y deja un recuadro blanco.
- `prefers-reduced-motion`: se desactivan las gotas y la luz; queda la píldora negra.

### Implementación
- Componente: `components/ui/GoeyButton.tsx` (polimórfico: `<button>` o `<a>` si lleva `href`; props `size`, `mask`, `block`, `wrapperStyle`).
- Estilos: bloque «Efecto Goey» al final de `app/globals.css` (`.goey`, `.goey__inner`, `.goey__btn`, `.goey__blob`).
- `PrimaryButton` (variante `filled`) delega en `GoeyButton`.

```tsx
<GoeyButton size="md">Agendar demo</GoeyButton>
<GoeyButton href="/contacto" mask="#ffffff">Contacto</GoeyButton>
```

---

## 2. Controles líquidos (botón de alternancia y barra deslizante)

Adaptados de los controles «liquid» de Jhey (CodePen). Color: **azul mar oscuro `#0b2a4a`** (ver DESIGN.md → Colores). **Regla:** si se pide una barra de movimiento (slider), un botón de alternancia (toggle), un interruptor on/off o un checkbox de sí/no, se usan estos componentes, no `<input type="range">`, `<input type="checkbox">` ni interruptores propios.

| Control | Componente | Dónde se usa |
|---|---|---|
| Botón de alternancia | `components/ui/LiquidToggle.tsx` (`<LiquidToggle>` suelto, o `<LiquidChoice>` con etiquetas a los lados) | Pago único / Suscripción (`PlansSection`), Empresas / Personal (`/pricing/[slug]`), interruptores del brief (tamaño compacto `width={84} height={38} border={3}`) |
| Barra deslizante | `components/ui/LiquidSlider.tsx` | Presupuesto y equipo del brief (`BriefWizard`) |

```tsx
<LiquidToggle pressed={model === 'suscripcion'} onChange={(p) => setModel(p ? 'suscripcion' : 'unico')} label="Cambiar modelo de pago" />
<LiquidSlider value={budget} min={500} max={30000} step={100} onChange={setBudget} ariaLabel="Presupuesto" />
```

### Cómo funcionan (técnica)
- **Filtros SVG:** `goo` (`feGaussianBlur stdDeviation=2` + `feColorMatrix` alpha `16 -10`) funde las gotas; `remove-black` (matriz `-255 -255 -255 0 1` + `feMorphology dilate 0.5`) recorta la «ventana» negra por donde se ve el riel. Los ids son únicos por componente (`lt-*` toggle, `ls-*` slider).
- **Estructura:** `.knockout` (riel + máscara negra) detrás, `.indicator__liquid` (perilla de vidrio: `.shadow`, `.wrapper > .liquids--track/.liquids--fill`, `.cover`) delante. Al presionar, `.cover` se desvanece y la perilla se agranda (`scale 1.4–1.65`) revelando el líquido; el `--ease` pasa a un `linear(...)` con rebote (0.6 s).
- **Variables CSS que mueven todo:** toggle → `--complete` (0–100, animada con GSAP); slider → `--slider-complete` (0–100 = posición) y `--slider-liquid` (0→50 hasta 10 %, 50 hasta 80 %, 50→100 hasta 100 %), más `--delta` (velocidad del arrastre, tope 5, deforma la gota).
- **Color:** toggle → `--checked: hsl(209, (8 + p/85·66)%, (81 − p/85·65)%)` (gris → azul mar oscuro al completar); slider → `--checked: #0b2a4a`, riel `--track: #d6d8e3`.
- **Toggle (JS):** GSAP `Draggable` (import dinámico) con un proxy: toque corto (<150 ms) ⇒ timeline que anima `--complete` a 0/100; arrastre ⇒ mapea el desplazamiento a 0–100 y, al soltar, ajusta al lado más cercano (≥50 %). Teclado: Enter / Espacio. Es controlado (`pressed` / `onChange`) y reacciona a cambios externos.
- **Slider (JS):** el `<input type=range>` real va invisible encima (accesible, teclado y táctil); React calcula `--slider-complete`/`--slider-liquid` a partir del valor y `--width` con `ResizeObserver`. `data-active` se activa en `pointerdown` y se limpia en `pointerup/cancel`.
- **Capas CSS:** el CSS usa `@layer` y se acota con `.lt-root` / `.ls-root` para no chocar con Tailwind.
- Requiere un navegador con `round()`, `@container` (`cqi`) y `:has()` (Chrome/Edge/Safari recientes).

### Código base (fragmentos)
Variables y colores del botón (`LiquidToggle`):
```css
.lt-root[data-mapped=false] .liquid-toggle {
  --progress: round(down, var(--complete), 85);
  --checked: hsl(var(--hue, 209),
    calc((8 + (var(--progress) / 85 * 66)) * 1%),
    calc((81 - (var(--progress) / 85 * 65)) * 1%));
}
.lt-root .liquid-toggle { --border: 5px; --width: 132; --height: 56; border-radius: 100px; container-type: inline-size; }
```
Posición de la perilla y la gota (`LiquidSlider`):
```css
.ls-root .indicator__liquid { translate: calc((var(--slider-complete) / 100) * (100cqi - 100%)) -50%; }
.ls-root .liquid__track     { translate: calc(-100% + (var(--slider-liquid) / 100) * 100cqi) -50%; }
.ls-root .slider[data-active='true'] .indicator__liquid {
  scale: calc(1.4 + (var(--delta, 0) * 0.05)) calc(1.4 - (var(--delta, 0) * 0.05));
}
```
Lógica de arrastre del toggle (`LiquidToggle`):
```ts
Draggable.create(proxy, { handle: toggle,
  onDrag() { const c = gsap.utils.clamp(0, 100, pressed
      ? gsap.utils.mapRange(this.dragBounds, 0, 0, 100, this.x - this.startX)
      : gsap.utils.mapRange(0, this.dragBounds, 0, 100, this.x - this.startX));
    gsap.set(toggle, { '--complete': c, '--delta': Math.min(Math.abs(this.deltaX), 12) }) },
  onDragEnd() { gsap.fromTo(toggle, { '--complete': this.complete }, { '--complete': this.complete >= 50 ? 100 : 0, duration: 0.15 }) },
  onRelease() { if (Date.now() - this.__pressTime <= 150) toggleState() } })
```
El código completo y vigente está en los dos componentes citados arriba (son la fuente de verdad).

---

## 3. Botón «Agendar demo» (rostro + TÚ → ¡Hablemos!)

Mismo diseño que los botones negros (píldora `#000`, Inter, mayúsculas, radio 87.5px) pero **sin Goey**. Componente: `components/ui/DemoButton.tsx` (framer-motion), usado en `FinalCTASection`.

- **Reposo:** texto «AGENDAR DEMO».
- **Hover / foco** (fases `idle → start → end`, el paso a `end` ocurre a los 460 ms): el texto sube 28px y se desenfoca; entran con resorte el **rostro** (circular, `/demo/rostro.webp`, gira desde -180°) y el círculo blanco **«TÚ»** (gira desde 180°) con un «+» en medio; luego el «+» se cierra, los círculos se **fusionan** (margen -12px) y aparece «¡Hablemos!».
- **Resortes:** avatares `stiffness 460 / damping 26 / mass 0.8`; fusión `540 / 32`; deslizamiento del grupo `360 / 17 / 0.9`; textos `0.24 s cubic-bezier(.2,0,0,1)`.
- `prefers-reduced-motion`: salta directo al estado final sin animar.
- Cambiar el rostro: reemplazar `public/demo/rostro.webp` (cuadrado, ~192px).

---

## 4. Otras animaciones del sitio

| Animación | Dónde | Descripción |
|---|---|---|
| Scroll-scrubbing de frames | Intro y Hero | Los frames del planeta avanzan con el scroll dentro del contenedor de 100px de radio. |
| Aparición de títulos | Títulos de sección | Palabra por palabra, desde abajo (GSAP), **sin glow**. |
| Entrada de tarjetas | Categorías, seguridad, por qué nosotros | Fade + desplazamiento vertical escalonado al entrar al viewport. |
| Zoom de categoría | Categorías → página de categoría | La imagen crece a pantalla completa (overlay con radio 100px → 0). |
| Acordeón FAQ | Preguntas frecuentes | Despliegue por `max-height`, 350ms. |
| Hover de enlaces | Navegación, pie | Solo opacidad. |

Todas respetan `prefers-reduced-motion`.

## 5. Importar archivos — animación de «generar» (`components/ui/ImportCard.tsx`)

Para subir logo, fotos o archivos en el brief (y donde haga falta importar imágenes). Se usa `ImportZone` (default export: `files, onChange, accept, label, hint`). Las imágenes importadas aparecen como tarjetas con `ImportedImage`, que "se generan": 

- **Manchas → forma → detalle:** un `<filter>` SVG (`feTurbulence` + `feDisplacementMap` + `feGaussianBlur` + `feComponentTransfer`) empieza con mucho desenfoque y contraste y se va aflojando; el detalle nítido entra en el último 30 %.
- **Contador con ritmo propio** (esquina inferior izquierda): curva de nudos aleatoria (arranque rápido, frenazo, ráfaga, atasco, final lento); se mantiene en 100 % durante 650 ms.
- `prefers-reduced-motion`: sin filtro, solo un fundido corto.
- Archivos que no son imagen (PDF, Excel…) salen como chips con ×.
- Parámetros de `ImportedImage`: `pace` (s, 4), `ripple` (0–100, 50), `corner` (px, 18).
- Ojo: la URL del archivo (`URL.createObjectURL`) se crea dentro de `useEffect`; crearla en `useMemo` se rompe con StrictMode.

## 6. Selector de color «Blossom» + paleta guardada

- `components/ui/BlossomPicker.tsx` (`value` hex, `onChange(hex)`, `initialExpanded`, `coreSize`, `petalSize`): el núcleo (color actual) florece en 6 pétalos internos + 12 externos con el easing `BLOOM` (`linear(...)` con rebote) y escalonado de 20 ms; un aro toma el tono elegido y un arco a la derecha ajusta la luminosidad (arrastre o flechas). Clic en el núcleo abre/cierra.
- `components/ui/ColorSaver.tsx` (`selected, onSelectedChange, saved, onSavedChange, max=6`): panel negro con vidrio líquido (degradado, brillo interior, blur) y efecto gooey (filtro SVG `feGaussianBlur` + `feColorMatrix` alfa 20/-9) donde los colores guardados se funden y el nuevo brota del vecino. Textos: «Paleta de colores guardados», «Color seleccionado», botón «Guardar». Clic en un guardado lo vuelve a seleccionar; × lo quita.
- Se usan juntos en el paso de colores del brief (`ColorStep` en `BriefWizard.tsx`); lo guardado es `palette`.

## 7. Casillas líquidas (`components/ui/LiquidCheck.tsx`)

Regla: toda selección múltiple (módulos, formatos de exportación…) usa `CheckList` (o `LiquidCheck` suelto), no chips de texto.
- **Reposo:** gota gooey (gris → azul `#0b2a4a`), palomita que se dibuja con `stroke-dashoffset`.
- **Al marcar:** una gota crece desde el centro y dos burbujas salen y se funden de vuelta (filtro SVG gooey `blur 3.2` + matriz alfa `20 -9`).
- **Al presionar (`:active`):** cristal líquido del toggle (sombras internas blancas, escala estirada, easing `BOUNCE`).
- **Toggle en reposo (`LiquidToggle`):** pista gris más marcada (`l 68%`) y perilla con degradado y relieve; el estado activo de cristal líquido no se tocó.

### Actualización: aplicado globalmente
- `RadioList` (misma casilla líquida, `role="radio"`) reemplaza a TODOS los chips de selección única del brief y a los botones «Empresa / Profesional independiente» de `/pricing`. Selección múltiple = `CheckList`. No usar botones/chips negros para elegir.
- La casilla ahora suelta 4 burbujas gooey, un aro que se expande al marcar, y la fila entera se aplasta y muestra el cristal líquido mientras se presiona.
- Toggle en reposo: se oculta la capa `.wrapper` (desenfoque) para que el borde quede nítido; la perilla blanca tiene un borde fino y sombra apretada. Con `:active`/arrastre vuelve el cristal líquido de siempre.

## 8. Selector de área con carrusel «Fluid Dock» (`components/ui/FluidDockPicker.tsx`)

Usado en la pregunta «¿En qué área está tu negocio?» del brief. Props: `items [{id,image,title}]`, `chosen`, `onChoose(id)`, `autoplayMs` (3600), `height` (380).
- Fondo: las fotos de cada área pasan solas (slide con spring `180/24`) hasta que el usuario interactúa o elige.
- Dock negro gooey (blur 4.5 + matriz alfa 20/-9) con miniaturas; la activa crece (40→58) y una gota negra la sigue con spring.
- Debajo: nombre del área y botón «Elegir» (vidrio). Nada queda elegido hasta pulsarlo; solo entonces se habilita «Continuar» (el paso valida `categoryId`). Al elegir se muestra «Elegido ✓».

## 9. Rueda de nombres con foto (`components/ui/WheelPicker.tsx`)

Usada en «¿Qué tipo de negocio es dentro de …?» del brief. Props: `items [{id,label,image?}]`, `chosen`, `onChoose(id)`, `height` (420).
- A la derecha los nombres giran sobre un arco (arrastre con inercia, rueda del ratón, flechas, clic en un nombre, snap con resorte); el activo va en negro con marcador `›`.
- A la izquierda la foto del nombre activo cambia con desenfoque (entra con blur 12px → nítido; la anterior se encoge y se desvanece). «Otro» no tiene foto y muestra un panel negro con el nombre.
- Botón «Elegir «nombre»» (negro, vidrio): nada queda elegido hasta pulsarlo; luego «Elegido ✓». Lleva `data-lenis-prevent` para que la rueda del ratón no desplace la página.
