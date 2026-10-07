/**
 * Lógica pura del freno de gasto (sin red): se prueba con Vitest desde la raíz.
 * Ver docs/COSTES.md.
 */

/** Proporción del presupuesto a la que se corta: antes de pasarse, no después */
export const UMBRAL_CORTE = 0.9

/** Lo que manda el presupuesto de Google Cloud por Pub/Sub (solo lo que usamos) */
export interface Aviso {
  nombre: string
  gasto: number
  presupuesto: number
  moneda: string
}

/** Lee el mensaje del presupuesto. Devuelve null si no tiene el formato esperado. */
export function leerAviso(json: string): Aviso | null {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null) return null
  const d = data as Record<string, unknown>
  const gasto = d.costAmount
  const presupuesto = d.budgetAmount
  if (typeof gasto !== 'number' || !Number.isFinite(gasto) || gasto < 0) return null
  if (typeof presupuesto !== 'number' || !Number.isFinite(presupuesto) || presupuesto <= 0) {
    return null
  }
  return {
    nombre: typeof d.budgetDisplayName === 'string' ? d.budgetDisplayName : '(sin nombre)',
    gasto,
    presupuesto,
    moneda: typeof d.currencyCode === 'string' ? d.currencyCode : '',
  }
}

export type Decision = 'cortar' | 'vigilar' | 'desarmado'

export function decidir(aviso: Aviso, armado: boolean): Decision {
  if (aviso.gasto / aviso.presupuesto < UMBRAL_CORTE) return 'vigilar'
  return armado ? 'cortar' : 'desarmado'
}

/** El freno nace armado: solo se desarma con FRENO_ACTIVO=false explícito */
export function estaArmado(valor: string | undefined): boolean {
  return valor?.trim().toLowerCase() !== 'false'
}

export function porcentaje(aviso: Aviso): string {
  return `${((aviso.gasto / aviso.presupuesto) * 100).toFixed(1)} %`
}

/**
 * Cada fallo dice si es «no he podido saberlo» (red, Google caído) o «esto está roto»
 * (falta permiso o la API está apagada): lo segundo hay que arreglarlo ya.
 */
export type TipoFallo = 'api-desactivada' | 'sin-permiso' | 'desconocido'

export function clasificarFallo(status: number | undefined, mensaje: string): TipoFallo {
  if (/has not been used|is disabled|SERVICE_DISABLED/i.test(mensaje)) return 'api-desactivada'
  if (status === 403 || /permission|PERMISSION_DENIED/i.test(mensaje)) return 'sin-permiso'
  return 'desconocido'
}

export function explicarFallo(tipo: TipoFallo, cuenta: string, cuentaFacturacion: string): string {
  switch (tipo) {
    case 'api-desactivada':
      return 'La API cloudbilling.googleapis.com está desactivada: actívala en la biblioteca de APIs del proyecto.'
    case 'sin-permiso':
      return `Falta el rol «Administrador de cuenta de facturación» (roles/billing.admin) para ${cuenta} en la cuenta de facturación ${cuentaFacturacion} (Facturación → Gestión de la cuenta → Agregar principal), no en el IAM del proyecto.`
    case 'desconocido':
      return 'No he podido saberlo (fallo de red o de Google). Se vuelve a comprobar con el siguiente aviso.'
  }
}
