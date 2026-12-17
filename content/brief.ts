// Contenido del brief "Demo personalizada gratis" (BriefWizard).
// Las preguntas se adaptan a la categoría del negocio: módulos sugeridos,
// etiqueta del equipo y una pista de lo que normalmente necesitamos saber.

export const briefCopy = {
  eyebrow: 'Demo personalizada',
  regularPrice: 'Bs. 500', // TODO: precio "normal" real que se tacha (marketing)
  free: 'GRATIS',
  welcomeTitle: 'Armemos una demo hecha a la medida de tu negocio.',
  welcomeBody:
    'Respóndenos un pequeño brief para conocer tu negocio. Con eso preparamos y te mostramos una demo totalmente personalizada, sin costo y sin compromiso. Después afinamos los detalles contigo en persona.',
  start: 'Empezar',
  successTitle: '¡Listo! Recibimos tu brief.',
  successBody:
    'Preparamos tu demo personalizada y te escribimos pronto para coordinar la reunión. Si indicaste archivos, te diremos cómo enviarlos.',
  errorMsg: 'No pudimos enviar el brief. Revisa tu conexión e inténtalo de nuevo.',
}

export interface CategoryBrief {
  /** Qué cuenta el campo "equipo" (para la pregunta del deslizador) */
  teamLabel: string
  /** Funciones que normalmente piden los negocios de esta categoría */
  modules: string[]
}

const generic: CategoryBrief = {
  teamLabel: 'personas trabajan en tu negocio',
  modules: [
    'Clientes y contactos',
    'Ventas y cobros',
    'Inventario o catálogo',
    'Reportes y estadísticas',
    'Recordatorios por WhatsApp',
    'Facturación',
    'Control de empleados',
    'Página o tienda en línea',
  ],
}

export const categoryBriefs: Record<string, CategoryBrief> = {
  'belleza-estilo': {
    teamLabel: 'profesionales atienden en tu local',
    modules: [
      'Agenda de citas',
      'Recordatorios por WhatsApp',
      'Ficha y historial del cliente',
      'Caja y cobros',
      'Inventario de productos',
      'Comisiones por empleado',
      'Paquetes y promociones',
      'Reservas en línea',
    ],
  },
  'construccion-industria-hogar': {
    teamLabel: 'personas trabajan en obra y oficina',
    modules: [
      'Cotizaciones y presupuestos',
      'Seguimiento de proyectos',
      'Control de materiales e inventario',
      'Control de personal y horas',
      'Compras y proveedores',
      'Facturación',
      'Cobros por avance',
      'Reportes de costos',
    ],
  },
  'educacion-formacion': {
    teamLabel: 'docentes y administrativos hay',
    modules: [
      'Inscripciones y matrícula',
      'Alumnos y asistencia',
      'Horarios y aulas',
      'Pagos y mensualidades',
      'Notas y certificados',
      'Comunicación con padres o alumnos',
      'Cursos en línea',
      'Reportes académicos',
    ],
  },
  'gastronomia-retail': {
    teamLabel: 'personas atienden y producen',
    modules: [
      'Punto de venta (caja)',
      'Inventario y stock',
      'Pedidos y delivery',
      'Mesas y comandas',
      'Proveedores y compras',
      'Facturación',
      'Fidelización de clientes',
      'Tienda o menú en línea',
    ],
  },
  'salud-bienestar': {
    teamLabel: 'profesionales atienden',
    modules: [
      'Agenda de citas',
      'Historia clínica / ficha del paciente',
      'Recordatorios por WhatsApp',
      'Caja y cobros',
      'Inventario de insumos',
      'Recetas e indicaciones',
      'Seguimiento de tratamientos',
      'Reservas en línea',
    ],
  },
  'servicios-profesionales': {
    teamLabel: 'profesionales forman el equipo',
    modules: [
      'Clientes y casos',
      'Agenda y reuniones',
      'Cotizaciones y contratos',
      'Facturación y cobros',
      'Gestión de documentos',
      'Seguimiento de tareas',
      'Control de horas',
      'Reportes',
    ],
  },
  'tecnologia-ingenieria': {
    teamLabel: 'personas forman el equipo',
    modules: [
      'Clientes y proyectos',
      'Órdenes de servicio / tickets',
      'Inventario de equipos y repuestos',
      'Cotizaciones',
      'Facturación y cobros',
      'Control de técnicos',
      'Contratos y soporte',
      'Reportes',
    ],
  },
}

export function getCategoryBrief(id: string): CategoryBrief {
  return categoryBriefs[id] ?? generic
}

export const flagQuestions: { id: string; label: string; hint: string }[] = [
  { id: 'facturacion', label: 'Emites facturas o recibos', hint: 'Facturación electrónica o comprobantes' },
  { id: 'online', label: 'Quieres vender o recibir reservas en línea', hint: 'Tienda, catálogo o agenda pública' },
  { id: 'cobros', label: 'Quieres cobrar con QR, tarjeta o transferencia', hint: 'Pagos dentro del sistema' },
  { id: 'sucursales', label: 'Tienes más de una sucursal', hint: 'Datos separados o unificados' },
  { id: 'ia', label: 'Te interesa un asistente con IA', hint: 'Responder clientes, resumir, sugerir' },
  { id: 'movil', label: 'Lo usarías desde el celular', hint: 'Tú o tu equipo, sobre la marcha' },
]

export const exportOptions = ['Excel / CSV', 'Base de datos', 'PDF o reportes', 'API / integración', 'No se puede exportar', 'No sé']

export const fontList = [
  'Inter', 'Poppins', 'Montserrat', 'Roboto', 'Open Sans', 'Lato', 'Nunito', 'Raleway', 'Rubik', 'DM Sans',
  'Manrope', 'Work Sans', 'Outfit', 'Plus Jakarta Sans', 'Space Grotesk', 'Sora', 'Urbanist', 'Barlow', 'Mulish', 'Quicksand',
  'Playfair Display', 'Merriweather', 'Lora', 'Cormorant Garamond', 'DM Serif Display', 'Libre Baskerville', 'Crimson Text',
  'Bebas Neue', 'Oswald', 'Anton', 'Archivo Black', 'Abril Fatface', 'Lobster', 'Pacifico', 'Dancing Script', 'Caveat',
  'Roboto Mono', 'JetBrains Mono', 'Space Mono',
]
