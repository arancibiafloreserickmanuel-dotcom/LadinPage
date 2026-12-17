// content/plans.ts — Planes de la landing: Pro / Max / Ultra (la mascota de Ladin IA).
// Dos modelos de cobro: pago único (programa tuyo para siempre) y suscripción mensual.
// Los precios son de referencia: se editan SOLO acá, nunca en el componente.

export type PlanModel = 'unico' | 'suscripcion'
export type PlanTier = 'pro' | 'max' | 'ultra'

export interface PlanOffer {
  /** Precio en Bs. */
  price: number
  /** "pago único" | "/ mes" */
  period: string
  /** Frase de valor bajo el precio (reencuadre del precio) */
  anchor: string
  /** Lista incremental: "Todo lo de X, más:" + items */
  includes: string[]
}

export interface PlanTierInfo {
  id: PlanTier
  name: string
  /** Nombre del "modo" de la mascota / asistente */
  mode: string
  image: string
  imageAlt: string
  /** Para quién es — el cliente se identifica antes de mirar el precio */
  forWho: string
  /** Cuánto "trae" el modo: la mascota evoluciona */
  tagline: string
  badge?: string
  cta: string
  offers: Record<PlanModel, PlanOffer>
}

export const plansCopy = {
  eyebrow: 'Planes',
  title: 'Elige tu plan',
  subtitle: 'Empieza con lo que necesitas hoy. Sube de nivel cuando tu negocio crezca.',
  toggle: {
    unico: 'Pago único',
    suscripcion: 'Suscripción',
  },
  toggleHint: {
    unico: 'Págalo una vez y es tuyo. Sin mensualidades.',
    suscripcion: 'Sin gran inversión inicial. Cancela cuando quieras.',
  },
  upgradeNote: 'Empieza en Pro y sube a Max o Ultra cuando quieras: solo pagas la diferencia.',
  footnote: 'Precios en Bs. Los créditos de IA se recargan según tu uso.',
  trust: ['Instalación y configuración incluidas', 'Soporte en español', 'Sin contratos de permanencia'],
  assistant: {
    label: 'Ladin IA',
    body: 'Tu asistente de IA cambia de modo según el plan: de ordenar tus datos, a hablar con tus clientes, a trabajar solo por ti.',
  },
}

export const planTiers: PlanTierInfo[] = [
  {
    id: 'pro',
    name: 'Pro',
    mode: 'Modo Pro',
    image: '/mascota/pro.webp',
    imageAlt: 'Mascota de Ladin en modo Pro, estilo pixel art',
    forWho: 'Para quien solo necesita un sistema que funcione.',
    tagline: 'El sistema completo, sin vueltas.',
    cta: 'Empezar con Pro',
    offers: {
      unico: {
        price: 3000,
        period: 'pago único',
        anchor: 'Menos de Bs. 100 por mes durante tus primeros 3 años.',
        includes: [
          'Sistema de gestión para tu negocio (ventas, clientes, inventario)',
          'Instalado en la PC de tu negocio (.exe)',
          'Video tutorial de uso',
          'Soporte durante la instalación',
          'Sin mensualidad, nunca',
        ],
      },
      suscripcion: {
        price: 150,
        period: '/ mes',
        anchor: 'Unos Bs. 5 al día por tener tu negocio ordenado.',
        includes: [
          'Sistema completo en la nube con subdominio propio',
          'Acceso desde cualquier dispositivo',
          'Actualizaciones automáticas',
          'Soporte por WhatsApp',
        ],
      },
    },
  },
  {
    id: 'max',
    name: 'Max',
    mode: 'Modo Max',
    image: '/mascota/max.webp',
    imageAlt: 'Mascota de Ladin en modo Max, estilo ilustración',
    forWho: 'Para el negocio que quiere vender y atender desde el celular.',
    tagline: 'Sistema + app + tu asistente Ladin IA.',
    badge: 'Más completo para empezar',
    cta: 'Elegir Max',
    offers: {
      unico: {
        price: 5500,
        period: 'pago único',
        anchor: 'Por solo Bs. 2.500 más que Pro: app propia y asistente de IA.',
        includes: [
          'Todo lo de Pro, más:',
          'App móvil para ti y tu equipo',
          'Ladin IA básica: responde preguntas frecuentes de tus clientes',
          'Sincronización entre PC y celular',
          'Créditos de IA de bienvenida',
          'Soporte prioritario durante 6 meses',
        ],
      },
      suscripcion: {
        price: 290,
        period: '/ mes',
        anchor: 'Por Bs. 140 más que Pro: app y asistente trabajando todo el mes.',
        includes: [
          'Todo lo de Pro, más:',
          'App móvil para ti y tu equipo',
          'Ladin IA básica en tu WhatsApp',
          'Agenda y recordatorios automáticos',
          'Créditos de IA incluidos cada mes',
        ],
      },
    },
  },
  {
    id: 'ultra',
    name: 'Ultra',
    mode: 'Modo Ultra',
    image: '/mascota/ultra.webp',
    imageAlt: 'Mascota de Ladin en modo Ultra, render 3D brillante',
    forWho: 'Para el negocio que quiere que la IA trabaje por él.',
    tagline: 'Todo, más agentes de IA que trabajan solos.',
    cta: 'Ir a Ultra',
    offers: {
      unico: {
        price: 9500,
        period: 'pago único',
        anchor: 'Agentes que trabajan 24/7 y una sola inversión, sin cuotas.',
        includes: [
          'Todo lo de Max, más:',
          'Agentes de IA: atención, ventas y seguimiento',
          'Extras y automatizaciones a medida',
          'Tu marca en el sistema y la app',
          'Créditos de IA ampliados',
          'Soporte prioritario durante 12 meses',
        ],
      },
      suscripcion: {
        price: 590,
        period: '/ mes',
        anchor: 'Menos de Bs. 20 al día por un equipo de agentes 24/7.',
        includes: [
          'Todo lo de Max, más:',
          'Agentes de IA: atención, ventas y seguimiento',
          'Automatizaciones y extras a medida',
          'Tu marca en el sistema y la app',
          'Créditos de IA ampliados cada mes',
          'Soporte prioritario',
        ],
      },
    },
  },
]

/** Dato para reencuadrar: la suscripción de Pro equivale a N meses del pago único. */
export function monthsToBreakEven(tier: PlanTier): number {
  const t = planTiers.find((p) => p.id === tier)!
  return Math.round(t.offers.unico.price / t.offers.suscripcion.price)
}
