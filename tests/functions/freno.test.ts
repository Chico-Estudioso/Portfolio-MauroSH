import { describe, expect, it } from 'vitest'
import {
  clasificarFallo,
  decidir,
  estaArmado,
  explicarFallo,
  leerAviso,
  porcentaje,
} from '../../functions/src/freno.ts'

const aviso = (gasto: number, presupuesto = 5) => ({
  nombre: 'prueba',
  gasto,
  presupuesto,
  moneda: 'EUR',
})

describe('leerAviso', () => {
  it('lee el formato de los avisos del presupuesto', () => {
    expect(
      leerAviso(
        '{"budgetDisplayName":"prueba","costAmount":0.6,"budgetAmount":5,"currencyCode":"EUR"}',
      ),
    ).toEqual({ nombre: 'prueba', gasto: 0.6, presupuesto: 5, moneda: 'EUR' })
  })

  it.each([
    ['no es JSON', 'hola'],
    ['sin gasto', '{"budgetAmount":5}'],
    ['gasto de texto', '{"costAmount":"4","budgetAmount":5}'],
    ['presupuesto cero', '{"costAmount":1,"budgetAmount":0}'],
    ['gasto negativo', '{"costAmount":-1,"budgetAmount":5}'],
    ['null', 'null'],
  ])('devuelve null si %s', (_caso, json) => {
    expect(leerAviso(json)).toBeNull()
  })
})

describe('decidir', () => {
  it('vigila por debajo del 90 %', () => {
    expect(decidir(aviso(4.49), true)).toBe('vigilar')
    expect(decidir(aviso(0), true)).toBe('vigilar')
  })

  it('corta al llegar al 90 % (4,50 € de 5 €) y por encima', () => {
    expect(decidir(aviso(4.5), true)).toBe('cortar')
    expect(decidir(aviso(12), true)).toBe('cortar')
  })

  it('desarmado no corta aunque se pase', () => {
    expect(decidir(aviso(5), false)).toBe('desarmado')
  })
})

describe('estaArmado', () => {
  it('nace armado: solo «false» lo desarma', () => {
    expect(estaArmado(undefined)).toBe(true)
    expect(estaArmado('true')).toBe(true)
    expect(estaArmado('')).toBe(true)
    expect(estaArmado(' FALSE ')).toBe(false)
  })
})

describe('fallos', () => {
  it('distingue API apagada, falta de permiso y «no he podido saberlo»', () => {
    expect(
      clasificarFallo(
        403,
        'Cloud Billing API has not been used in project 1 before or it is disabled',
      ),
    ).toBe('api-desactivada')
    expect(clasificarFallo(403, 'The caller does not have permission')).toBe('sin-permiso')
    expect(clasificarFallo(undefined, 'PERMISSION_DENIED')).toBe('sin-permiso')
    expect(clasificarFallo(503, 'Service Unavailable')).toBe('desconocido')
    expect(clasificarFallo(undefined, 'ECONNRESET')).toBe('desconocido')
  })

  it('el aviso de permiso dice a qué cuenta y dónde', () => {
    const texto = explicarFallo('sin-permiso', 'sa@x.iam', 'billingAccounts/123')
    expect(texto).toContain('sa@x.iam')
    expect(texto).toContain('billingAccounts/123')
    expect(texto).toContain('roles/billing.admin')
  })

  it('porcentaje legible', () => {
    expect(porcentaje(aviso(0.6))).toBe('12.0 %')
  })
})
