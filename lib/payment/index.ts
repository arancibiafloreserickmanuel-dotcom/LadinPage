// lib/payment — punto único de acceso a "cómo se cobra".
// El checkout NUNCA debe hablar con un proveedor de pagos directamente:
// siempre pasa por getPaymentQR(). Hoy devuelve el QR estático; el día que
// se active BNB Commerce API, solo cambia el interior de esta función —
// la firma y lo que devuelve a los componentes no cambia.

export interface PaymentQR {
  type: 'static' | 'bnb'
  qrImagePath: string
  amount: number
  planId: string
}

const STATIC_QR_PATH = '/QR.png'

// TODO: reemplazar con BNB Commerce API cuando se active
export async function getPaymentQR(amount: number, planId: string): Promise<PaymentQR> {
  return {
    type: 'static',
    qrImagePath: STATIC_QR_PATH,
    amount,
    planId,
  }
}
