// lib/delivery — punto único de acceso a "cómo se entrega el producto".
// Mismo patrón que lib/payment/index.ts: hoy todo es manual (Erick activa
// los planes a mano), pero ningún componente decide la lógica de entrega
// por su cuenta — todos pasan por getDeliveryInfo(). El día que se
// automatice (link real al .exe, subdominios provisionados solos), solo
// cambia el interior de esta función.

export type DeliveryType = 'web' | 'exe' | 'agent' | 'generic'

export interface DeliveryInfo {
  type: DeliveryType
  accessUrl: string | null
  downloadUrl: string | null
  message: string | null
}

// planId viene en formato `${branch}-${plan.id}` (ver content/pricing.ts),
// ej. 'empresas-web', 'empresas-programa', 'personal-agenda'.
export async function getDeliveryInfo(planId: string, orderId: string): Promise<DeliveryInfo> {
  void orderId // no se usa todavía — queda para cuando la entrega se automatice por orden

  if (planId === 'empresas-web') {
    return {
      type: 'web',
      // TODO: URL real del subdominio cuando se asigne
      accessUrl: null,
      downloadUrl: null,
      message: null,
    }
  }

  if (planId === 'empresas-programa') {
    return {
      type: 'exe',
      accessUrl: null,
      // TODO: enlace real al .exe cuando esté listo
      downloadUrl: '#',
      message: null,
    }
  }

  if (planId === 'empresas-ia' || planId === 'empresas-whatsapp') {
    return { type: 'agent', accessUrl: null, downloadUrl: null, message: null }
  }

  // Planes de la rama Personal (agenda, profesional, profesional-ia): mismo
  // trato que un agente en configuración hasta que tengan su propia entrega.
  return { type: 'generic', accessUrl: null, downloadUrl: null, message: null }
}
