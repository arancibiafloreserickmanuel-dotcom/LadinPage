// content/copy.ts — Textos editables de la landing
// TODO: reemplazar placeholders con textos reales antes de F2

import type { PricingBranch } from './pricing'

export const brandName = 'Nombre Pendiente'

export const seoCopy = {
  title: `${brandName} — Software de gestión con IA para negocios en Bolivia`,
  description:
    'La plataforma que tu negocio necesita. Gestión, ventas, IA y automatización en un solo lugar, hecha para el mercado boliviano.',
  // TODO F7/B1: reemplazar por una imagen og:image real (1200x630) cuando exista
  image: '/og-image.png',
}

export const heroCopy = {
  /** Textos sincronizados con el scroll del hero (clip1→clip4) */
  beats: [
    'Millones de negocios.',
    'Una sola plataforma.',
    'Impulsada por inteligencia artificial.',
    'Todo lo que necesitas, en un lugar.',
  ],
  ctaLabel: 'Empieza gratis',
  ctaSubLabel: 'Sin tarjeta de crédito',
}

export const introCopy = {
  tagline: 'La plataforma que tu negocio necesita',
}

export const claimCopy = {
  headline: 'Tu negocio, potenciado.',
  subheadline:
    'Gestiona, automatiza y crece con inteligencia artificial diseñada para el mercado latinoamericano.',
}

export const categoriesCopy = {
  sectionTitle: 'ELIGE TU ÁREA',
  nextBlockLabel: 'Continuar explorando',
  nextBlockHint: 'Scroll para continuar',
}

export const navbarCopy = {
  back:      '← Atrás',
  sound:     '∿',
  menu:      '☰',
  signIn:    'Iniciar sesión',
  categorias: 'Categorías',
  precios:    'Precios',
  contacto:   'Contacto',
}

export const cuentaCopy = {
  title: 'Mi cuenta',
  noPurchasesTitle: 'Todavía no tienes compras',
  noPurchasesBody: 'Explora las categorías y encuentra el sistema pensado para tu negocio.',
  exploreCta: 'Explorar categorías',
  signOut: 'Cerrar sesión',

  ordersTitle: 'Tus pedidos',
  orderDateLabel: 'Fecha',
  orderAmountLabel: 'Monto',
  statusPending: 'Pendiente',
  statusConfirmed: 'Activo',
  statusRejected: 'Rechazado',

  pendingMessage: 'Verificando tu pago — esto puede tomar hasta 24 horas.',

  webActiveTitle: 'Tu sistema está activo',
  webAccessLabel: 'Tu acceso',
  webAccessPlaceholder: 'pendiente de configuración',

  exeDownloadTitle: 'Descarga tu instalador',
  exeDownloadCta: 'Descargar instalador →',
  exeVideoIncluded: 'Incluye video tutorial de instalación paso a paso',
  exeVideoPlaceholder: '[ Video tutorial — próximamente ]',

  agentBeingConfigured: 'Tu agente está siendo configurado — te contactaremos pronto.',
}

export const adminOrdersCopy = {
  title: 'Órdenes',
  columnDate: 'Fecha',
  columnCustomer: 'Cliente',
  columnPlan: 'Plan',
  columnAmount: 'Monto',
  columnComprobante: 'Comprobante',
  viewPhotoLink: 'Ver foto →',
  columnStatus: 'Estado',
  columnActions: 'Acciones',
  confirmAction: 'Confirmar',
  rejectAction: 'Rechazar',
  empty: 'Todavía no hay órdenes.',
  updateError: 'No se pudo actualizar la orden. Intenta de nuevo.',
}

export const adminNavCopy = {
  orders: 'Órdenes',
  messages: 'Mensajes',
}

export const contactoCopy = {
  title: 'Contáctanos',
  subtitle: 'Preguntas, cambios de plan, problemas de pago o una cotización especial — escríbenos.',
  nameLabel: 'Nombre completo',
  emailLabel: 'Email',
  phoneLabel: 'Teléfono / WhatsApp (opcional)',
  subjectLabel: 'Asunto',
  subjectOptions: [
    'Tengo una pregunta antes de comprar',
    'Quiero modificar mi plan',
    'Tengo un problema con mi pago',
    'Quiero una demo o cotización especial',
    'Otro',
  ],
  messageLabel: 'Mensaje',
  messagePlaceholder: 'Cuéntanos en qué te podemos ayudar...',
  submitButton: 'Enviar mensaje →',
  submitting: 'Enviando...',
  submitError: 'No pudimos enviar tu mensaje. Intenta de nuevo.',
  successTitle: '¡Mensaje recibido!',
  successBody: 'Te respondemos en menos de 24 horas por email o WhatsApp.',
  successCta: 'Volver al inicio',
  footerLink: 'Contacto',
  checkoutHelpLink: '¿Necesitas ayuda?',
  accountSupportLink: 'Contactar a soporte',
}

export const adminMessagesCopy = {
  title: 'Mensajes',
  columnDate: 'Fecha',
  columnName: 'Nombre',
  columnEmail: 'Email',
  columnSubject: 'Asunto',
  columnStatus: 'Estado',
  statusUnread: 'No leído',
  statusRead: 'Leído',
  statusAnswered: 'Respondido',
  markRead: 'Marcar como leído',
  markAnswered: 'Marcar como respondido',
  empty: 'Todavía no hay mensajes.',
  updateError: 'No se pudo actualizar el mensaje. Intenta de nuevo.',
  phoneLabel: 'Teléfono',
  messageLabel: 'Mensaje',
}

export const businessCopyFallback = {
  description:
    'Gestiona tu negocio con inteligencia artificial. Automatiza tareas, conecta con tus clientes y escala sin esfuerzo desde un solo panel.',
  features: [
    'Gestión de citas y reservas online',
    'Panel de control en tiempo real',
    'Automatización de recordatorios y confirmaciones',
    'Base de datos de clientes integrada',
    'Reportes de ventas y rendimiento',
    'Integración con redes sociales',
  ],
  ctaLabel: 'Ver precios',
  backToGrid: '← Negocios',
  backToHome: '← Volver',
  verDetalle: 'Ver detalle',
  verPrecios: 'Precios',
}

export const ctaCopy = {
  primary: 'Ver demo',
  secondary: 'Empieza gratis',
}

export const pricingCopy = {
  title: 'Elige tu plan',
  subtitle: 'Sin contratos. Sin sorpresas. Cancela cuando quieras.',
  popularBadge: 'Más popular',
  priceFallback: 'Consultar precio',
  periodPrefix: '/',
  branchTabs: {
    empresas: 'Empresas',
    personal: 'Personal',
  } as Record<PricingBranch, string>,
  selectPlanLabel: 'Seleccionar este plan →',
  faq: [
    { q: '¿Puedo cambiar de plan después?', a: 'Sí, puedes cambiar en cualquier momento.' },
    { q: '¿Hay contrato de permanencia?', a: 'No. Puedes cancelar cuando quieras.' },
    { q: '¿Cómo se factura?', a: 'Mensualmente. Aceptamos transferencia y QR.' },
    { q: '¿Mis datos están seguros?', a: 'Sí. Cifrado AES-256, backups diarios, servidores dedicados.' },
    { q: '¿Tienen soporte en español?', a: 'Sí. Soporte en español 24/7 para planes Business y Empresa.' },
    { q: '¿Puedo probar antes de pagar?', a: 'Sí. Agenda una demo gratuita sin compromiso.' },
  ],
  ctaTitle: '¿Listo para empezar?',
  ctaSubtitle: 'Agenda una demo gratuita. Sin compromiso.',
  ctaButton: 'Agendar demo',
  backToCategory: '← Volver a',
  viewPricingPrefix: 'Ver precios de',
}

export const pricingIntakeCopy = {
  title: 'Antes de ver tus planes',
  subtitle: 'Unas preguntas rápidas para mostrarte los planes correctos.',
  categoryLabel: '¿A qué te dedicas?',
  categoryPlaceholder: 'Elige tu rubro',
  businessLabel: '¿Qué tipo de negocio tienes?',
  businessPlaceholder: 'Elige tu tipo de negocio',
  audienceLabel: '¿Es para tu empresa o para ti como profesional independiente?',
  audienceOptions: {
    empresas: 'Empresa',
    personal: 'Profesional independiente',
  } as Record<PricingBranch, string>,
  submitButton: 'Ver mis planes →',
  requiredError: 'Responde todas las preguntas para continuar.',
}

export const checkoutCopy = {
  // Resumen del pedido
  orderSummaryTitle: 'Resumen de tu pedido',
  planLabel: 'Plan',
  priceLabel: 'Precio',
  billingMonthly: 'Mensual',
  billingOneTime: 'Pago único',

  // Instrucciones de pago
  paymentTitle: 'Escanea el QR con tu app bancaria',
  paymentAmountLabel: 'Monto a transferir',
  paymentCompatible: 'Compatible con todos los bancos de Bolivia',

  // Plan sin precio definido (a consultar) — no hay monto que cobrar por QR
  noPriceTitle: 'Este plan lo coordinamos directamente contigo',
  noPriceBody: 'Escríbenos por WhatsApp y te confirmamos el monto exacto antes de cobrar nada.',
  noPriceCta: 'Hablar por WhatsApp',

  // Formulario de confirmación
  formTitle: 'Confirma tu pago',
  comprobanteLabel: 'Número de comprobante de transferencia',
  comprobantePlaceholder: 'Ej: 123456789',
  comprobanteFileLabel: 'Foto del comprobante (opcional)',
  comprobanteFileHint: 'jpg, png, webp o pdf — máx. 5MB',
  comprobanteFileSelected: 'Archivo seleccionado',
  comprobanteFileRemove: 'Quitar',
  comprobanteFileTypeError: 'Formato no permitido. Usa jpg, png, webp o pdf.',
  comprobanteFileSizeError: 'El archivo supera los 5MB.',
  comprobanteFileUploadError: 'No pudimos subir la foto. Intenta de nuevo o continúa solo con el número de comprobante.',
  nameLabel: 'Tu nombre completo',
  emailLabel: 'Tu email',
  submitButton: 'Confirmar pago →',
  submitting: 'Enviando...',
  submitError: 'No pudimos guardar tu confirmación. Intenta de nuevo.',

  // Éxito
  successTitle: '¡Recibimos tu pago!',
  successBody: 'Te contactaremos en menos de 24 horas para activar tu plan.',

  // Sin plan elegido
  noPlanTitle: 'No has seleccionado ningún plan',
  noPlanCta: 'Ver planes',
}

export const pricingAiCopy = {
  title: 'Potenciado por Inteligencia Artificial',
  subtitle: 'Nuestros agentes de IA trabajan 24/7 por tu negocio: atienden, agendan y responden mientras tú te enfocas en lo tuyo.',
  videoPlaceholder: '[ Video de Eva — próximamente ]',
}

// content/copy.ts — descripciones por negocio (clave = slug del nombre, sin tildes)
export function slugifyBusinessName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const businessDescriptions: Record<string, string> = {
  // Belleza & Estilo
  'asesoria-de-imagen': 'Gestiona citas, portafolios de clientes y servicios de asesoría de imagen desde un solo lugar. Automatiza recordatorios y haz crecer tu cartera de clientes.',
  'barberia': 'Agenda cortes y turnos sin llamadas ni WhatsApp cruzado. Controla caja, comisiones de barberos y fideliza clientes con recordatorios automáticos.',
  'depilacion': 'Organiza sesiones, paquetes y seguimiento de tratamientos. Los recordatorios automáticos reducen las ausencias y llenan tu agenda.',
  'estetica': 'Centraliza citas, historiales de tratamientos y ventas de productos. Reportes claros para saber qué servicios realmente generan ingresos.',
  'manicura': 'Agenda tus turnos de manicura y pedicura, gestiona clientas frecuentes y evita huecos en tu agenda con recordatorios automáticos.',
  'maquillaje-profesional': 'Gestiona reservas para eventos, sesiones y paquetes de maquillaje. Un portafolio digital de tus trabajos, siempre a mano para tus clientas.',
  'salon-de-belleza': 'Control total de tu salón: agenda, inventario, facturación y fidelización de clientes en una plataforma diseñada para ti.',
  'spa': 'Administra reservas de tratamientos, paquetes de bienestar y ocupación de cabinas en tiempo real. Menos llamadas, más clientes atendidos.',
  'taller-de-moda': 'Organiza pedidos, medidas de clientes y fechas de entrega de tus diseños. Automatiza el seguimiento de cada encargo, del boceto a la entrega.',
  'tienda-de-ropa': 'Controla inventario, ventas y clientes frecuentes desde un solo panel. Automatiza reportes de stock y mantén tu tienda siempre surtida.',

  // Construcción, Industria & Hogar
  'ferreteria': 'Controla inventario, precios y proveedores en tiempo real. Evita quiebres de stock y automatiza tus pedidos de reposición.',

  // Educación & Formación
  'academia-de-idiomas': 'Gestiona horarios de clases, niveles de alumnos y pagos mensuales sin planillas manuales. Automatiza recordatorios de clase y matrícula.',
  'centro-de-formacion-profesional': 'Administra cursos, certificaciones y asistencia de alumnos desde un solo panel. Reportes de avance listos para tus estudiantes.',
  'clases-particulares': 'Agenda tus clases, cobra por sesión y lleva el progreso de cada alumno sin depender de cuadernos ni hojas de cálculo.',
  'cursos-online': 'Vende y entrega tus cursos digitales, automatiza certificados y da seguimiento al avance de cada estudiante en un solo lugar.',
  'escuela-de-artes': 'Gestiona matrículas, horarios de taller y materiales por alumno. Automatiza cobros y recordatorios de clase para llenar cada cupo.',
  'escuela-de-danza': 'Organiza niveles, horarios de ensayo y pagos mensuales. Controla asistencia y comunica presentaciones a padres y alumnos al instante.',
  'escuela-de-idioma-especializada': 'Administra grupos, niveles y certificaciones especializadas. Automatiza el seguimiento de progreso de cada estudiante.',
  'escuela-de-musica': 'Agenda clases de instrumento, controla pagos mensuales y comparte el progreso de cada alumno con sus padres automáticamente.',
  'preparacion-de-examenes': 'Gestiona grupos de preparación, simulacros y seguimiento de resultados. Automatiza recordatorios antes de cada examen clave.',
  'programacion': 'Administra cohortes, proyectos y evaluaciones de tus estudiantes. Automatiza certificados y seguimiento de avance.',

  // Gastronomía & Retail
  'bar': 'Controla mesas, comandas y stock de bebidas en tiempo real. Reportes de ventas por turno para tomar mejores decisiones cada noche.',
  'cafeteria': 'Gestiona pedidos, inventario de insumos y programas de fidelidad. Automatiza reportes diarios de ventas y rotación de productos.',
  'comida-rapida': 'Administra pedidos, delivery y stock desde un solo panel. Reduce tiempos de espera y automatiza reportes de ventas por hora.',
  'eventos': 'Coordina reservas, proveedores y cronogramas de cada evento. Automatiza cotizaciones y da seguimiento desde la consulta hasta el día del evento.',
  'heladeria': 'Controla stock de insumos, sabores más vendidos y ventas por temporada. Automatiza reportes para anticipar la demanda.',
  'licoreria': 'Gestiona inventario, proveedores y ventas. Reportes automáticos de rotación para nunca quedarte sin tus productos estrella.',
  'panaderia': 'Controla producción diaria, insumos y mermas. Automatiza pedidos a proveedores y reportes de ventas por producto.',
  'restaurante': 'Gestiona mesas, comandas, cocina y delivery desde una sola plataforma. Reportes en tiempo real para optimizar cada turno de servicio.',
  'supermercado-pequeno': 'Controla inventario, precios y proveedores de tu tienda. Automatiza alertas de stock bajo y reportes de ventas diarias.',
  'tienda-de-barrio': 'Administra ventas, fiados y stock desde tu celular. Automatiza el control de inventario y recordatorios de cobro.',

  // Salud & Bienestar
  'centro-de-bienestar': 'Gestiona agendas de terapias, paquetes de bienestar y seguimiento de clientes. Automatiza recordatorios y reduce las inasistencias.',
  'centro-medico': 'Administra citas médicas, historiales clínicos y facturación en una sola plataforma segura, con recordatorios automáticos para tus pacientes.',
  'entrenador-personal': 'Agenda sesiones, planes de entrenamiento y seguimiento de progreso de cada cliente. Automatiza recordatorios y pagos mensuales.',
  'farmacia': 'Controla inventario, vencimientos y ventas en tiempo real. Automatiza alertas de stock crítico y reposición.',
  'fisioterapia': 'Gestiona citas, planes de rehabilitación y evolución de cada paciente. Recordatorios automáticos para no perder ninguna sesión.',
  'gimnasio': 'Administra membresías, clases grupales y control de acceso. Automatiza cobros recurrentes y recordatorios de vencimiento.',
  'nutricionista': 'Agenda consultas, planes alimenticios y seguimiento de progreso de cada paciente desde un solo panel.',
  'odontologia': 'Gestiona citas, historiales dentales y tratamientos en curso. Automatiza recordatorios de cita y control de pagos por sesión.',
  'salud-mental': 'Agenda sesiones, notas clínicas confidenciales y seguimiento de pacientes. Recordatorios automáticos que respetan la privacidad de cada consulta.',
  'veterinaria': 'Administra historiales clínicos de mascotas, citas y recordatorios de vacunas. Automatiza el seguimiento de cada paciente peludo.',

  // Servicios Profesionales
  'arquitectura': 'Gestiona proyectos, planos y cronogramas de obra desde un solo panel. Automatiza reportes de avance para tus clientes.',
  'asesoria-financiera': 'Administra carteras de clientes, seguimiento de planes financieros y reportes automáticos de rendimiento.',
  'asesoria-legal': 'Gestiona casos, expedientes y plazos legales sin perder ningún vencimiento. Automatiza recordatorios de audiencias y entregas.',
  'consultoria-de-estrategia-empresarial': 'Administra proyectos de consultoría, entregables y cronogramas con tus clientes en un solo lugar.',
  'consultoria-de-negocios': 'Gestiona clientes, propuestas y seguimiento de proyectos de consultoría. Reportes automáticos de resultados.',
  'consultoria-de-recursos-humanos': 'Administra procesos de selección, capacitaciones y seguimiento de clientes corporativos desde un solo panel.',
  'contabilidad': 'Gestiona clientes, vencimientos tributarios y documentación contable. Automatiza recordatorios para nunca perder una fecha límite.',
  'diseno-grafico': 'Organiza proyectos, revisiones y entregables con tus clientes. Un portafolio siempre actualizado y recordatorios de entrega automáticos.',
  'ingenieria-consultora': 'Administra proyectos técnicos, cronogramas y documentación de obra. Reportes de avance automáticos para tus clientes.',
  'marketing': 'Gestiona campañas, clientes y reportes de resultados desde un solo panel. Automatiza entregables y seguimiento de cada cuenta.',

  // Tecnología & Ingeniería
  'centro-de-capacitacion-ti': 'Administra cursos, certificaciones y avance de alumnos en tecnología. Automatiza certificados y seguimiento de cada cohorte.',
  'ciberseguridad': 'Gestiona auditorías, incidentes y clientes de seguridad informática. Reportes automáticos de vulnerabilidades y seguimiento.',
  'cloud-services': 'Administra clientes, contratos y tickets de soporte en la nube desde un solo panel. Automatiza reportes de uso y facturación.',
  'consultoria-de-it': 'Gestiona proyectos tecnológicos, tickets y clientes. Automatiza reportes de avance y seguimiento de soporte.',
  'data-science': 'Administra proyectos de datos, entregables y clientes desde un solo panel. Reportes automáticos de resultados y avances.',
  'desarrollo-de-software': 'Gestiona proyectos, sprints y clientes de desarrollo. Automatiza reportes de avance y seguimiento de entregables.',
  'empresa-de-redes': 'Administra instalaciones, mantenimientos y tickets de soporte de redes. Automatiza recordatorios de mantenimiento preventivo.',
  'soporte-tecnico': 'Gestiona tickets, clientes y tiempos de respuesta de soporte técnico. Reportes automáticos de resolución y satisfacción.',
  'tecnico-electronica': 'Administra órdenes de reparación, repuestos y clientes. Automatiza el seguimiento de cada equipo en taller.',
  'telecomunicaciones': 'Gestiona clientes, instalaciones y soporte de telecomunicaciones desde un solo panel. Automatiza recordatorios de mantenimiento y facturación.',

  'default': 'Gestiona tu negocio con inteligencia artificial. Automatiza procesos, atiende clientes y crece sin límites.',
}

export function getBusinessDescription(name: string): string {
  return businessDescriptions[slugifyBusinessName(name)] ?? businessDescriptions.default
}

// ── F6 — Confianza y cierre ──────────────────────────────────────────────────
// Nota: la sección "Prueba social" (Proyectos reales) se retiró del orden
// final de la landing por pedido explícito de esta fase — SocialProofSection.tsx
// y socialProofCopy quedan en el repo sin usar, no se borraron (ver CHANGELOG).

export const howItWorksTitle = 'CÓMO FUNCIONA'

export const howItWorksSteps = [
  {
    number: '01',
    title: 'Elige tu rubro',
    description: 'Explora las categorías y encuentra el sistema diseñado exactamente para tu tipo de negocio.',
  },
  {
    number: '02',
    title: 'Activa tu plan',
    description: 'Elige entre web, escritorio o con IA integrada. Paga con QR desde cualquier banco boliviano.',
  },
  {
    number: '03',
    title: 'Empieza a operar',
    description: 'Tu sistema listo en menos de 24 horas. Sin instalaciones complejas, sin conocimientos técnicos.',
  },
] as { number: string; title: string; description: string }[]

export const securityTitle = 'TU INFORMACIÓN, PROTEGIDA'

export const securityPoints = [
  {
    icon: '🔒',
    title: 'Cifrado AES-256',
    description: 'Tus datos encriptados de extremo a extremo, igual que los bancos más grandes del mundo.',
  },
  {
    icon: '☁️',
    title: 'Backups automáticos',
    description: 'Copias de seguridad diarias de toda tu información. Nunca pierdas un dato.',
  },
  {
    icon: '🔐',
    title: 'Datos aislados',
    description: 'Tu información nunca se mezcla con la de otros negocios. Aislamiento total garantizado.',
  },
] as { icon: string; title: string; description: string }[]

export const whyUsTitle = 'HECHO PARA TI'

export const whyUsPoints = [
  {
    title: 'Bolivia primero',
    description: 'Precios en bolivianos, soporte en español, diseñado entendiendo el mercado local. No es un producto extranjero adaptado — es nativo.',
  },
  {
    title: 'WhatsApp nativo',
    description: 'Tu sistema se comunica con tus clientes donde ya están. Recordatorios, cobros y atención automática por WhatsApp, sin que hagas nada.',
  },
  {
    title: 'Sin letra pequeña',
    description: 'Sin contratos forzosos, sin permanencia mínima. Cancela cuando quieras. Tu negocio, tus condiciones.',
  },
  {
    title: 'Todo en uno',
    description: 'Gestión, ventas, inventario, IA y automatización. Un solo sistema que crece con tu negocio, sin pagar por 5 apps distintas.',
  },
] as { title: string; description: string }[]

export const faqTitle = 'PREGUNTAS FRECUENTES'

export const generalFaq = [
  { q: '¿Necesito conocimientos técnicos?', a: 'No. Está diseñado para que cualquier negocio lo use desde el primer día, sin experiencia previa.' },
  { q: '¿Cuánto tarda en estar listo?', a: 'La mayoría de negocios están operativos en menos de 24 horas.' },
  { q: '¿Puedo migrar mis datos actuales?', a: 'Sí, te ayudamos a importar tu información existente sin perder nada.' },
  { q: '¿Funciona en celular?', a: 'Sí. El sistema es totalmente responsive y también disponible como app.' },
  { q: '¿Qué pasa si necesito ayuda?', a: 'Soporte directo por WhatsApp en español, todos los días.' },
  { q: '¿Tienen descuento por pago anual?', a: 'Sí. Contáctanos para los planes anuales con descuento.' },
] as { q: string; a: string }[]

export const ctaTitle = '¿LISTO PARA EMPEZAR?'
export const ctaSubtitle = 'Agenda una demo gratuita. Sin compromiso, sin tarjeta.'

// Placeholders — se actualizan en B1 (ver ROADMAP_MAESTRO.md)
export const contactPlaceholders = {
  demoHref: '#contacto', // TODO B1: formulario de "Agendar demo" funcional
  whatsappHref: 'https://wa.me/NUMERO', // TODO B1: número de WhatsApp real
}

// ── Legacy — sin usar en el orden actual, ver nota arriba ────────────────────
export const socialProofCopy = {
  title: 'Proyectos reales',
  caseStudies: [
    {
      name: 'Urban Fitness Club',
      category: 'Gimnasio',
      description: 'Gestión de gimnasio completa: membresías, clases y control de acceso en una sola plataforma.',
      image: null,
    },
    {
      name: 'Cruz Roja Boliviana — Farmacia',
      category: 'Farmacia',
      description: 'Sistema de farmacia con control de inventario, vencimientos y ventas en tiempo real.',
      image: null,
    },
  ] as { name: string; category: string; description: string; image: string | null }[],
}

export const cuentaSuspendidaCopy = {
  title: 'Tu cuenta está suspendida',
  subtitle: 'Si crees que esto es un error o quieres regularizar tu situación, contáctanos.',
  contactCta: 'Contactar soporte →',
  homeCta: 'Volver al inicio',
}

export const mantenimientoCopy = {
  title: 'Estamos en mantenimiento',
  defaultMessage: 'Volvemos en breve. Gracias por tu paciencia.',
}

export const realtimeCopy = {
  paymentConfirmedTitle: '¡Tu pago fue confirmado!',
  paymentConfirmedBody: 'Tu producto está listo.',
}

export const footerCopy = {
  tagline: 'Construido para Bolivia.',
  navLinks: [
    { label: 'Categorías', href: '/#categories-section' },
    { label: 'Precios', href: '/#pricing-overview' },
    { label: 'Cómo funciona', href: '/#como-funciona' },
    { label: 'FAQ', href: '/#faq' },
    { label: 'Contacto', href: '/contacto' },
  ],
  contactEmail: 'hola@tudominio.com', // TODO B1: email de contacto real
  contactWhatsapp: '+591 000 00000', // TODO B1: WhatsApp real
  legalLinks: [
    { label: 'Términos', href: '/terminos' },
    { label: 'Privacidad', href: '/privacidad' },
  ],
}
