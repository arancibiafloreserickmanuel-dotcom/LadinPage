# Cómo explicar un proyecto en la página (guía para otro chat)

Este archivo sirve para que un chat que **conoce el negocio** (por ejemplo, el chat de **Micelio**,
el sistema de cafetería con IA) escriba toda la información que la página necesita.
Después se pega en `content/projects.ts` y se ve en `/proyectos/<id>`.

## 1. Qué se muestra en la página del proyecto

Todo va en horizontal, en este orden:

1. **Logo + nombre + resumen** y un botón «Solicitar demo».
2. **Qué se hizo** (lista corta) y **Diseño** (un párrafo).
3. **Video** de introducción (si hay), en su formato original.
4. **Cada imagen en grande, con su texto al lado** (el texto se revela palabra por palabra al leer).
5. Botón «Ver proyecto en vivo» y paso a la página siguiente.

## 2. Qué tiene que entregar el chat (rellenar la plantilla de la sección 4)

- **name**: nombre del proyecto.
- **tags**: 2 a 4 etiquetas (ej.: `Web app`, `IA`, `Diseño`).
- **summary**: 2 a 3 frases. Qué es, para quién, qué problema resuelve. Sin tecnicismos.
- **services**: 3 a 6 puntos de «Qué se hizo» (ej.: Diseño de interfaz, Sistema de pedidos, Asistente con IA, Panel de administración).
- **design**: un párrafo sobre el diseño aplicado (colores, tema, estilo, para qué dispositivo está pensado).
- **url**: dirección del proyecto en vivo (si no hay, se deja vacío).
- **texts**: un texto por cada imagen, **en el mismo orden que las imágenes**. 1 o 2 frases cada uno, que expliquen lo que se ve y para qué sirve esa pantalla.
- Opcional: **logo** y **video** (anuncio corto). Si el video pesa más de 10 MB, comprimirlo (540 px de ancho, unos 4 MB).

## 3. Información que conviene reunir sobre el negocio

Para Micelio (cafetería) y cualquier otro proyecto, el chat debe responder:

1. ¿Qué negocio es y a quién atiende? (cafetería, clientes, personal, dueño)
2. ¿Qué hace el sistema? Módulos: pedidos, mesas, caja, inventario, recetas, proveedores, reportes, clientes, etc.
3. ¿Qué hace la **IA**? Ejemplos: sugerir compras, leer facturas de proveedores, predecir ventas, asistente por chat, atender pedidos.
4. **IA de cualquier proveedor**: explicar que el sistema no está atado a una sola empresa. Se puede conectar a distintos modelos (por ejemplo Claude, OpenAI o Gemini) y cambiar de uno a otro sin rehacer el sistema.
5. ¿Con quién se usa? (dueño, mozo, cajero, cocina) y desde qué dispositivo (celular, tablet, PC).
6. ¿Qué datos guarda y qué reportes entrega?
7. Resultados o ventajas: tiempo ahorrado, menos errores, control de stock, etc. (solo datos reales, no inventar cifras).
8. Tecnologías usadas (opcional, una línea).
9. Enlace en vivo y, si hay, video de demostración.

## 4. Plantilla para pegar en `content/projects.ts`

```ts
{
  id: 'micelio',
  name: 'Micelio',
  tags: ['Web app', 'IA', 'Diseño'],
  summary: '...',                       // 2-3 frases
  url: 'https://...',                   // opcional
  cover: '/proyectos/micelio/cover.webp',
  logo: '/proyectos/micelio/logo.png',  // opcional
  video: '/proyectos/micelio/anuncio.mp4',          // opcional
  poster: '/proyectos/micelio/anuncio-poster.jpg',  // opcional
  services: ['...', '...', '...'],
  design: '...',
  images: ['01','02','03','04','05','06','07','08','09','10','11','12','13']
    .map((n) => `/proyectos/micelio/${n}.webp`),
  texts: [
    '...', // texto de 01.webp
    '...', // texto de 02.webp
    // ... uno por imagen, hasta 13
  ],
},
```

## 5. Estado actual de Micelio

- Hay **13 imágenes** (`public/proyectos/micelio/01.webp` a `13.webp`) y `cover.webp`.
- Faltan: `summary` real (hoy dice «Aquí irá la descripción del proyecto.»), `design`, `url`, `logo`, `video` y los **13 textos** en `texts`.
- `services` hoy solo tiene `Diseño web` y `Desarrollo web`; hay que ampliarlo.

## 6. Ejemplo ya terminado: Batmon Crowd

Ver el bloque `batmon-crowd` en `content/projects.ts`. Estilo de los textos:

- «Running con GPS en vivo: ruta, distancia, ritmo y tiempo, con pausa automática.»
- «Club: actividades compartidas con foto y mapa, «me gusta» y comentarios.»

Reglas de estilo: español claro, frases cortas, empezar por el nombre de la pantalla, decir qué hace y para qué sirve.
