import type { Permission } from '@expense/shared/permissions'
import { useAuth } from './AuthContext'

/**
 * Thin wrapper around useAuth().permissions exposing a typed has() check.
 * Single API for "should I show / route this user?" — consumed by
 * PermissionGate and the SideMenu.
 */
export function usePermissions(): { permissions: Permission[]; has: (perm: Permission) => boolean } {
  const { permissions } = useAuth()
  return {
    permissions,
    has: (perm: Permission) => permissions.includes(perm),
  }
}
