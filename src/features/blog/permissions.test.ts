import { describe, expect, it } from 'vitest'
import { canCommentIn, canPostIn, canSee, memberStatusFor } from './permissions'
import { makeCategory } from './test/fixtures'

const member = { isAdmin: false, isVip: false }
const vip = { isAdmin: false, isVip: true }
const admin = { isAdmin: true, isVip: true }

describe('permisos del blog (espejo de las reglas)', () => {
  it('una categoría VIP no existe para los no VIP', () => {
    const sala = makeCategory({ audience: 'vip' })
    expect(canSee(sala, member)).toBe(false)
    expect(canSee(sala, vip)).toBe(true)
    expect(canSee(sala, admin)).toBe(true)
  })

  it('quién publica', () => {
    expect(canPostIn(makeCategory({ whoPosts: 'admin' }), member)).toBe(false)
    expect(canPostIn(makeCategory({ whoPosts: 'admin' }), admin)).toBe(true)
    expect(canPostIn(makeCategory({ whoPosts: 'vip' }), member)).toBe(false)
    expect(canPostIn(makeCategory({ whoPosts: 'vip' }), vip)).toBe(true)
    expect(canPostIn(makeCategory({ whoPosts: 'members' }), member)).toBe(true)
    // Aunque publiquen «todos», en una categoría VIP un no VIP ni la ve
    expect(canPostIn(makeCategory({ whoPosts: 'members', audience: 'vip' }), member)).toBe(false)
  })

  it('quién comenta', () => {
    expect(canCommentIn(makeCategory({ whoComments: 'members' }), member)).toBe(true)
    expect(canCommentIn(makeCategory({ whoComments: 'vip' }), member)).toBe(false)
    expect(canCommentIn(makeCategory({ whoComments: 'vip' }), vip)).toBe(true)
    expect(canCommentIn(makeCategory({ whoComments: 'nobody' }), vip)).toBe(false)
    expect(canCommentIn(makeCategory({ whoComments: 'nobody' }), admin)).toBe(true)
    expect(canCommentIn(undefined, member)).toBe(true)
  })

  it('con revisión, lo de un miembro entra pendiente; sin ella, publicado', () => {
    expect(memberStatusFor(makeCategory({ review: true }))).toBe('pending')
    expect(memberStatusFor(makeCategory({ review: false }))).toBe('published')
  })
})
