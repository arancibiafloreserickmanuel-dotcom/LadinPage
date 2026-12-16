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

## 2. Otras animaciones del sitio

| Animación | Dónde | Descripción |
|---|---|---|
| Scroll-scrubbing de frames | Intro y Hero | Los frames del planeta avanzan con el scroll dentro del contenedor de 100px de radio. |
| Aparición de títulos | Títulos de sección | Palabra por palabra, desde abajo (GSAP), **sin glow**. |
| Entrada de tarjetas | Categorías, seguridad, por qué nosotros | Fade + desplazamiento vertical escalonado al entrar al viewport. |
| Zoom de categoría | Categorías → página de categoría | La imagen crece a pantalla completa (overlay con radio 100px → 0). |
| Acordeón FAQ | Preguntas frecuentes | Despliegue por `max-height`, 350ms. |
| Hover de enlaces | Navegación, pie | Solo opacidad. |

Todas respetan `prefers-reduced-motion`.
