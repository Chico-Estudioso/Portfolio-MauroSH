import { useAuth } from '@/features/auth/useAuth'
import { useMembership } from '@/features/auth/useMembership'
import type { BlogAccess } from '../permissions'

/** ¿Admin? ¿VIP (rol memberEsp o marcado por el admin)? */
export function useBlogAccess(): BlogAccess {
  const { role } = useAuth()
  const membership = useMembership()
  const isAdmin = role === 'admin'
  const vipFlag = 'member' in membership && membership.member.vip
  return { isAdmin, isVip: isAdmin || role === 'memberEsp' || vipFlag }
}
