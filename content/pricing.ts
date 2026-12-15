// content/pricing.ts — Planes de precios, en dos ramas: Empresas y Personal.
// Los precios reales van acá, nunca hardcodeados en componentes.

export type PricingBranch = 'empresas' | 'personal'

export interface PricingPlan {
  id: string
  name: string
  description: string
  price: number | null
  pricePrefix?: string
  period: string
  highlight: boolean
  features: string[]
}

export const pricingPlansByBranch: Record<PricingBranch, PricingPlan[]> = {
  empresas: [
    {
      id: 'web',
      name: 'Plan Web',
      description: 'Sistema completo en la nube con subdominio propio',
      price: 150,
      pricePrefix: 'Desde',
      period: 'mes',
      highlight: true,
      features: [
        'Subdominio propio (turubro.tudominio.com)',
        'Acceso desde cualquier dispositivo, sin instalar nada',
        'Actualizaciones automáticas incluidas',
        'Soporte por WhatsApp',
      ],
    },
    {
      id: 'ia',
      name: 'Plan IA',
      description: 'Agentes de inteligencia artificial trabajando para tu negocio',
      price: null,
      period: 'mes',
      highlight: false,
      features: [
        'Créditos de uso de IA incluidos',
        'Recarga de créditos cuando los necesites',
        'Automatiza atención, ventas y seguimiento',
        'Se integra con tu Plan Web',
      ],
    },
    {
      id: 'whatsapp',
      name: 'Plan WhatsApp Business',
      description: 'Automatiza tu WhatsApp sin tocar una línea de código',
      price: null,
      period: 'mes',
      highlight: false,
      features: [
        'Configuración incluida',
        'Automatizaciones desde el celular',
        'Respuestas y recordatorios automáticos',
        'Sin conocimientos técnicos',
      ],
    },
    {
      id: 'programa',
      name: 'Plan Programa',
      description: 'Tu sistema instalado directo en la PC de tu negocio',
      price: 3000,
      pricePrefix: 'Desde',
      period: 'pago único',
      highlight: false,
      features: [
        'Entrega como ejecutable (.exe) para instalar',
        'Video tutorial de uso incluido',
        'Sin mensualidad',
        'Soporte para la instalación',
      ],
    },
  ],

  personal: [
    {
      id: 'agenda',
      name: 'Plan Agenda',
      description: 'Para empezar a ordenar tu agenda y tus clientes',
      price: 60,
      pricePrefix: 'Desde',
      period: 'mes',
      highlight: false,
      features: [
        'Agenda de citas online',
        'Recordatorios automáticos por WhatsApp',
        'Lista de clientes',
        'Acceso desde tu celular',
      ],
    },
    {
      id: 'profesional',
      name: 'Plan Profesional',
      description: 'Agenda, cobros e historial, todo en un solo lugar',
      price: 100,
      pricePrefix: 'Desde',
      period: 'mes',
      highlight: true,
      features: [
        'Todo lo de Plan Agenda',
        'Registro de cobros y pagos pendientes',
        'Historial por cliente',
        'Soporte por WhatsApp',
      ],
    },
    {
      id: 'profesional-ia',
      name: 'Plan Profesional + IA',
      description: 'Tu asistente de IA responde y agenda por ti',
      price: 140,
      pricePrefix: 'Desde',
      period: 'mes',
      highlight: false,
      features: [
        'Todo lo de Plan Profesional',
        'Asistente de IA en tu WhatsApp',
        'Agenda citas automáticamente',
        'Responde preguntas frecuentes de tus clientes',
      ],
    },
  ],
}

export function getPricingPlans(branch: PricingBranch): PricingPlan[] {
  return pricingPlansByBranch[branch]
}

// Rubros de referencia para la rama Personal — profesionales independientes
// que gestionan su negocio solos (agenda, clientes, cobros).
export const personalRubros = [
  'Entrenador personal',
  'Nutricionista',
  'Asesor de imagen',
  'Fotógrafo',
  'Community manager',
  'Contador independiente',
  'Profesor particular',
  'Masajista / terapeuta',
  'DJ / eventos',
  'Uñas / cejas a domicilio',
]
