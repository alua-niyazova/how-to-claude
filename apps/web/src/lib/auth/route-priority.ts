import type { Permission } from '@expense/shared/permissions'

export function defaultRouteFor(perms: Permission[] | readonly Permission[]): string {
  const has = (p: Permission) => perms.includes(p)
  if (has('CLAIM_APPROVE')) return '/approvals'
  if (has('CLAIM_VIEW_APPROVED_ALL')) return '/finance/claims'
  if (has('USER_MANAGE')) return '/admin/dashboard'
  if (has('CLAIM_SUBMIT')) return '/claims'
  return '/login'
}
