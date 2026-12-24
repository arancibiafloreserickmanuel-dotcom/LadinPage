// Proyectos del portafolio. Las imágenes (capturas) se añaden en `images`
// (rutas en /public/proyectos/<id>/...). Si está vacío se muestran paneles de relleno.
export interface Project {
  id: string
  name: string
  tags: string[]
  summary: string
  url?: string
  cover?: string
  images: string[]
  /** Capas para el efecto 3D de la sala (scripts/bake-mural.mjs). `fit`: ancho y alto que siempre se ven, de 1600; `sharp`: radio nítido alrededor del logo, 0…1 */
  mural?: { fit: [number, number]; sharp: number }
  /** Qué se hizo / diseño aplicado (primer panel) */
  services?: string[]
  design?: string
  /** Logo e intro en video (se muestran antes de las capturas) */
  logo?: string
  video?: string
  poster?: string
  /** Videos adicionales (se muestran justo después de `video`, mismo comportamiento) */
  moreVideos?: string[]
  /** Ancho y alto de las capturas: reserva su sitio antes de que carguen. Más altas que anchas = en celular se pasan de lado */
  shape: [number, number]
  /** Foto de una mesa de fondo dentro del proyecto: lo demás se ve apoyado encima, con letras claras */
  table?: string
  /** Texto junto a cada imagen (mismo orden que images); vacío = espacio reservado */
  texts?: string[]
}

export const projects: Project[] = [
  {
    id: 'batmon-crowd',
    name: 'Batmon Crowd',
    tags: ['Web app', 'Diseño', 'Desarrollo'],
    summary: 'La app propia de un club de running y pliometría: los socios entrenan con GPS, comparten sus logros, se enteran de los eventos y pagan su membresía por QR, todo desde el celular y con la marca del club.',
    url: 'https://batmon-crowd.onrender.com/',
    cover: '/proyectos/batmon-crowd/cover.webp',
    mural: { fit: [1000, 950], sharp: 0.3 },
    logo: '/proyectos/batmon-crowd/logo.png',
    video: '/proyectos/batmon-crowd/anuncio.mp4',
    poster: '/proyectos/batmon-crowd/anuncio-poster.jpg',
    services: ['Diseño de interfaz', 'Web app', 'Mapas y GPS', 'Video publicitario 3D'],
    design: 'Tema oscuro (o claro) con el logo y los colores del club, pensada para usarse con una mano desde el celular.',
    shape: [600, 1370],
    images: ['inicio', 'running', 'ruta-mapa-48', 'baja2', 'ses3', 'club', 'eventos', 'evento'].map((n) => `/proyectos/batmon-crowd/app/${n}.webp`),
    texts: [
      'Inicio: saludo, plan semanal, calendario y el resumen de la semana de cada socio.',
      'Running con GPS en vivo: ruta, distancia, ritmo y tiempo, con pausa automática.',
      'La ruta se dibuja calle a calle y funciona aunque se caiga el internet: se guarda y se sube sola.',
      'Pliometría: sesión con series, descanso con cuenta regresiva, notas y récords.',
      'Cada ejercicio con sus series, contactos, distancia y descansos, serie por serie.',
      'Club: actividades compartidas con foto y mapa, «me gusta» y comentarios.',
      'Eventos con mapa y ruta publicados por el club, y retos con premio e insignia.',
      'Cada evento con hora, lugar y botones para confirmar asistencia (VOY / NO VOY).',
    ],
  },
  {
    id: 'micelio',
    name: 'Micelio',
    tags: ['Web app', 'IA', 'Diseño'],
    summary: 'El sistema completo de una cafetería: mesas, pedidos, barra y cocina, caja, inventario, recetas, proveedores y equipo, todo en una libreta dibujada a mano que se usa desde el celular. Cada persona ve solo lo suyo, funciona aunque se caiga el internet y un asistente con IA responde sobre el negocio con los datos reales.',
    url: 'https://micelio-cafe-sucre.pages.dev',
    cover: '/proyectos/micelio/cover.webp',
    mural: { fit: [950, 1180], sharp: 0.17 },
    logo: '/proyectos/micelio/logo.png',
    video: '/proyectos/micelio/anuncio.mp4',
    moreVideos: ['/proyectos/micelio/anuncio-dueno.mp4'],
    services: ['Diseño de interfaz', 'Web app instalable (PWA)', 'Pedidos, caja e inventario', 'Recetas y modo voz', 'Asistente con IA', 'Panel de administración'],
    design: 'Una libreta de café: papel, trazos de bolígrafo, resaltadores y notas pegadas, con hojas que se pasan al cambiar de pantalla. Está pensada para el personal que trabaja de pie y con prisa, sobre todo desde el celular, así que lo importante se ve grande y se toca fácil.',
    shape: [1274, 816],
    table: '/proyectos/micelio/mesa.webp',
    images: ['/proyectos/micelio/01.webp','/proyectos/micelio/02.webp','/proyectos/micelio/03.webp','/proyectos/micelio/04.webp','/proyectos/micelio/05.webp','/proyectos/micelio/06.webp','/proyectos/micelio/07.webp','/proyectos/micelio/08.webp','/proyectos/micelio/09.webp','/proyectos/micelio/10.webp','/proyectos/micelio/11.webp','/proyectos/micelio/12.webp','/proyectos/micelio/13.webp'],
    texts: [
      'Resumen del dueño: lo que hay que atender hoy, cuánto se vendió y gastó, la plata por cobrar y las ventas de los últimos 7 días.',
      'Finanzas: ingresos, gastos y resultado del mes, y un cierre diario como planilla con lo que debería haber en caja contra lo contado.',
      'Equipo: el calendario semanal de turnos, quién está trabajando ahora y dónde (barra o mesas).',
      'Venta en caja: la carta con fotos, el cobro por QR, tarjeta o efectivo, y el cambio calculado al instante.',
      'Cada producto se arma a pedido: tamaño, ingredientes que se pueden quitar y extras con su precio.',
      'El precio se ajusta solo con lo que se elige, y una nota como «poco hielo» llega tal cual a quien lo prepara.',
      'Mesas: el plano real del local con el estado de cada mesa (libre, llama, pide cuenta, demora, pedido listo) para tomar el pedido de un toque.',
      'Avisos y demoras: quién pide la cuenta o llama, y los pedidos atrasados para apurarlos.',
      'Listos: lo que ya salió de la barra y de la cocina, para recogerlo y entregarlo en la mesa correcta.',
      'Barra: el tablero con los pedidos nuevos, en preparación y listos, con un modo voz para manejarlo sin tocar la pantalla.',
      'Recetas: cada preparación con sus cantidades, los pasos y cómo debe quedar, para que el sabor sea siempre el mismo.',
      'El paso a paso marca cada paso hecho y muestra la cantidad justa de cada ingrediente en ese momento.',
      'Asistente con IA: responde al instante con los datos reales del negocio (la caja del día, lo más vendido, stock, proveedores), también por voz, y puede conectarse a distintos modelos de IA sin rehacer el sistema.',
    ],
  },
]

export const projectMap: Record<string, Project> = Object.fromEntries(projects.map((p) => [p.id, p]))
