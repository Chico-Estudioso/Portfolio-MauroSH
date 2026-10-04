import { describe, expect, it } from 'vitest'
import { hasRole, roleFromClaims } from './roles'

describe('roleFromClaims', () => {
  it('sin claim role es member (registro por defecto)', () => {
    expect(roleFromClaims({})).toBe('member')
  })

  it('lee admin, memberEsp y member', () => {
    expect(roleFromClaims({ role: 'admin' })).toBe('admin')
    expect(roleFromClaims({ role: 'memberEsp' })).toBe('memberEsp')
    expect(roleFromClaims({ role: 'member' })).toBe('member')
  })

  it('un rol desconocido no da ningún rol', () => {
    expect(roleFromClaims({ role: 'superadmin' })).toBeNull()
    expect(roleFromClaims({ role: 1 })).toBeNull()
    expect(roleFromClaims({ role: 'memberesp' })).toBeNull()
  })

  it('ignora un claim admin booleano (solo cuenta role)', () => {
    expect(roleFromClaims({ admin: true })).toBe('member')
  })
})

describe('hasRole', () => {
  it('admin incluye member', () => {
    expect(hasRole('admin', 'member')).toBe(true)
    expect(hasRole('admin', 'admin')).toBe(true)
  })

  it('memberEsp incluye member pero no es admin', () => {
    expect(hasRole('memberEsp', 'member')).toBe(true)
    expect(hasRole('memberEsp', 'memberEsp')).toBe(true)
    expect(hasRole('memberEsp', 'admin')).toBe(false)
  })

  it('admin incluye memberEsp', () => {
    expect(hasRole('admin', 'memberEsp')).toBe(true)
  })

  it('member no es memberEsp', () => {
    expect(hasRole('member', 'memberEsp')).toBe(false)
  })

  it('member no es admin', () => {
    expect(hasRole('member', 'member')).toBe(true)
    expect(hasRole('member', 'admin')).toBe(false)
  })

  it('sin rol no tiene nada', () => {
    expect(hasRole(null, 'member')).toBe(false)
  })
})
