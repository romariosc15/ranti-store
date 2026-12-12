// MercadoPago.js, loaded only on the payment page. It turns the card or the
// Yape code into a single-use token, so card data never reaches our server.

export interface CardFormData {
  token: string
  payment_method_id: string
  installments: number
  payer?: { identification?: { type?: string, number?: string } }
}

interface MercadoPago {
  bricks: () => {
    create: (brick: 'cardPayment', containerId: string, settings: Record<string, unknown>) => Promise<{ unmount: () => void }>
  }
  yape: (data: { otp: string, phoneNumber: string }) => { create: () => Promise<{ id: string }> }
}

declare global {
  interface Window { MercadoPago?: new (publicKey: string, options: { locale: string }) => MercadoPago }
}

let instance: Promise<MercadoPago> | undefined

export function useMercadoPago(): () => Promise<MercadoPago> {
  const { mercadopagoPublicKey } = useRuntimeConfig().public

  return () => {
    instance ??= new Promise<MercadoPago>((resolve, reject) => {
      const fail = () => {
        instance = undefined
        reject(new Error('MercadoPago.js could not load'))
      }
      const script = document.createElement('script')
      script.src = 'https://sdk.mercadopago.com/js/v2'
      script.async = true
      script.onload = () => window.MercadoPago ? resolve(new window.MercadoPago(mercadopagoPublicKey, { locale: 'es-PE' })) : fail()
      script.onerror = fail
      document.head.appendChild(script)
    })
    return instance
  }
}
